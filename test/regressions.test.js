import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {chromium} from 'playwright-core'
import {EventEmitter} from 'node:events'
import express from 'express'
import {csvCell} from '../src/csv.js'

const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-regressions-')
Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14971',PUBLIC_PORT:'14972',PUBLIC_URL:'',STORE:'sqlite',HOSTING_MODE:'local',ADMIN_PASSWORD:'regression-password',DISCORD_TOKEN:'',TELEGRAM_TOKEN:'',AUTO_TUNNEL:'off'})
const {openStore}=await import('../src/db.js')
const {start}=await import('../server.js')
const {mobile}=await import('../src/mobile.js')
const {cloudflareTunnel,extractTunnelUrl}=await import('../src/tunnel.js')
const {validateCloudSettings}=await import('../src/cloud-config.js')
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))

test('Mantém operação ativa durante encerramento e respeita slugs de 64 caracteres',async()=>{
 for(const kind of ['sqlite','json']){
  const db=await openStore(kind)
  const pending=db.save({title:'Concorrência '+kind,active:true,questions:[{label:'Nome',type:'text'}]})
  const closing=db.close()
  const form=await pending
  await closing
  await assert.rejects(db.forms(),/Banco em atualização/)
  const reopened=await openStore(kind)
  try{
   const slug=kind+'-'+ 'a'.repeat(63-kind.length)
   assert.equal(slug.length,64)
   assert.equal((await reopened.createUrl(form.id,'https://FORMS.example.com:443/',slug)).url,'https://forms.example.com/f/'+slug)
   await assert.rejects(reopened.createUrl(form.id,'https://forms.example.com','b'.repeat(65)),/64/)
   await assert.rejects(reopened.createUrl(form.id,'https://forms.example.com/path','bad-base'),/URL base/)
   await reopened.deleteUrl(slug)
  }finally{await reopened.close()}
 }
})

test('Editor preserva o slug, conflito não duplica formulário e link removido não aceita envio',async t=>{
 const app=await start({autoTunnel:false,autoUpdate:false})
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 t.after(async()=>{await browser.close();await app.close()})
 const p=await browser.newPage({locale:'pt-BR'}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(app.origin)
 await p.fill('#pass','regression-password')
 await p.locator('form button').click()
 await p.locator('[data-action=new]').first().click()
 await p.fill('#title','Primeiro')
 await p.fill('.label','Nome')
 await p.fill('#custom-slug','reservado')
 await p.locator('[data-action=save-url]').click()
 await p.waitForSelector('#db-url-0')
 await p.locator('[data-action=back]').click()
 await p.locator('[data-action=new]').first().click()
 await p.fill('#title','Segundo')
 await p.fill('.label','Nome')
 await p.fill('#custom-slug','reservado')
 await p.locator('[data-action=add]').click()
 assert.equal(await p.inputValue('#custom-slug'),'reservado')
 await p.locator('.label').nth(1).fill('Comentário')
 await p.locator('[data-action=save-url]').click()
 await p.getByText(/Formulário salvo. Não foi possível criar a URL/).waitFor()
 const count=()=>p.evaluate(async()=> (await (await fetch('/api/overview')).json()).forms.filter(f=>f.title==='Segundo').length)
 assert.equal(await count(),1)
 await p.fill('#custom-slug','segundo-link')
 await p.locator('[data-action=save-url]').click()
 await p.waitForSelector('#db-url-0')
 assert.equal(await count(),1)
 const dbUrl=await p.locator('#db-url-0').textContent()
 const v=await browser.newPage({locale:'pt-BR'})
 await v.goto(dbUrl)
 await v.fill('#value','Nome')
 await v.locator('#submit').click()
 await v.fill('#value','Comentário')
 await p.evaluate(()=>fetch('/api/urls/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:'segundo-link'})}))
 await v.locator('#submit').click()
 await v.getByText('Este formulário está fechado.',{exact:true}).waitFor()
 const direct=await p.locator('#url').textContent()
 await v.goto(direct)
 await v.fill('#value','Nome')
 await v.locator('#submit').click()
 await v.fill('#value','Última resposta')
 let requests=0
 await v.route('**/form/**',async route=>{
  if(route.request().method()==='POST'){requests++;await new Promise(r=>setTimeout(r,80))}
  await route.continue()
 })
 await v.evaluate(()=>{const form=document.querySelector('form');form.dispatchEvent(new Event('submit',{cancelable:true}));form.dispatchEvent(new Event('submit',{cancelable:true}))})
 await v.getByText('Resposta recebida!',{exact:true}).waitFor()
 assert.equal(requests,1)
 assert.deepEqual(errors,[])
 // Explicitly change hosting twice and verify the old persisted address follows the current mode.
 const result=await p.evaluate(async()=>{
  const get=async url=>await (await fetch(url)).json()
  const post=(url,body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const cfg=await get('/api/config')
  const a=await post('/api/config',{...cfg,HOSTING_MODE:'custom',PUBLIC_URL:'https://FORMS.example.com:443/'})
  const custom=await get('/api/overview')
  const b=await post('/api/config',{...cfg,HOSTING_MODE:'local',PUBLIC_URL:''})
  const local=await get('/api/overview')
  return {statuses:[a.status,b.status],custom:custom.urls.find(x=>x.slug==='reservado').url,local:local.urls.find(x=>x.slug==='reservado').url}
 })
 assert.deepEqual(result,{statuses:[200,200],custom:'https://forms.example.com/f/reservado',local:'http://127.0.0.1:14972/f/reservado'})
 assert.equal((await fetch('http://127.0.0.1:14972/f/reservado',{method:'HEAD'})).status,200)
})

test('Túnel recebe URL fragmentada e interrompe download em andamento',async()=>{
 assert.equal(extractTunnelUrl('https://valid-ant.trycloudflare.com.evil.example'), '')
 const tunnel=cloudflareTunnel({findBin:()=>'/fake/cloudflared',spawn:()=>{
  const proc=new EventEmitter()
  proc.stdout=new EventEmitter()
  proc.stderr=new EventEmitter()
  proc.kill=()=>proc.emit('exit',0)
  queueMicrotask(()=>{proc.stderr.emit('data','https://split-ant.trycloud');proc.stderr.emit('data','flare.com |\n')})
  return proc
 }})
 assert.equal((await tunnel.start(14999)).url,'https://split-ant.trycloudflare.com')
 tunnel.close()
 let started
 const entered=new Promise(resolve=>{started=resolve})
 const binDir=fs.mkdtempSync(os.tmpdir()+'/formiga-cancel-bin-')
 let aborted=false
 try{
  const downloading=cloudflareTunnel({platform:'linux',arch:'x64',binDir,findBin:()=>null,request:(_,options)=>new Promise((resolve,reject)=>{
   started()
   options.signal.addEventListener('abort',()=>{aborted=true;reject(options.signal.reason)},{once:true})
  })})
  const job=downloading.start(14999)
  await entered
  downloading.stop()
  assert.equal((await job).status,'stopped')
  assert.equal(aborted,true)
  assert.deepEqual(fs.readdirSync(binDir),[])
 }finally{fs.rmSync(binDir,{recursive:true,force:true})}
})

test('Pareamento cancelado durante geração de certificado não reabre o servidor',async t=>{
 t.mock.method(os,'networkInterfaces',()=>({test:[{internal:false,family:'IPv4',address:'192.168.1.2'}]}))
 const link=mobile(express())
 const pending=link.start()
 link.stop()
 await assert.rejects(pending,/Pareamento cancelado/)
 assert.equal(link.status(),'Desligado')
 link.close()
 await assert.rejects(link.start(),/Servidor encerrado/)
})

test('URLs de nuvem rejeitam IP privado e CSV neutraliza fórmulas disfarçadas',()=>{
 const config={STORE:'postgres',DATABASE_URL:'postgresql://x:y@db.example/test'}
 for(const url of ['https://10.1.2.3','https://192.168.1.2','https://172.31.1.2','https://100.64.1.2','https://169.254.1.2','https://ant.trycloudflare.com','https://forms.example.com/path']){
  assert.throws(()=>validateCloudSettings({...config,PUBLIC_URL:url}),/HTTPS estável/)
 }
 assert.equal(validateCloudSettings({...config,PUBLIC_URL:'https://FORMS.example.com:443/'}),'https://forms.example.com')
 assert.equal(csvCell('  =1+1'),'"\'  =1+1"')
 assert.equal(csvCell('\uFEFF+1'),'"\'\uFEFF+1"')
 assert.equal(csvCell('normal "texto"'),'"normal ""texto"""')
})
