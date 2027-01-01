import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-tun-db-'))
process.env.FORMIGA_HOME=dir
const {cloudflareTunnel,extractTunnelUrl}=await import('../src/tunnel.js')
const {openStore}=await import('../src/db.js')
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))

function fakeSpawn(emitText){
 let lastArgs=null,killed=false
 const fn=(bin,args)=>{
  lastArgs={bin,args}
  const proc=new EventEmitter()
  proc.stdout=new EventEmitter()
  proc.stderr=new EventEmitter()
  proc.killed=false
  proc.kill=()=>{killed=true;proc.killed=true;proc.emit('exit',0)}
  setTimeout(()=>proc.stderr.emit('data',Buffer.from(emitText)),20)
  return proc
 }
 return {fn,getArgs:()=>lastArgs,wasKilled:()=>killed}
}

test('Cloudflare Tunnel: extracts URL, passes isolated loopback port, triggers onUrl and stops cleanly',async()=>{
 assert.equal(extractTunnelUrl('INF | https://bright-ant-42.trycloudflare.com |'), 'https://bright-ant-42.trycloudflare.com')
 assert.equal(extractTunnelUrl('https://evil.example.com/trycloudflare.com'), '')

 let synced=''
 const mock=fakeSpawn('2027-01-01 INF +---+\n2027-01-01 INF |  https://cool-formiga-123.trycloudflare.com  |\n')
 const t=cloudflareTunnel({
  findBin:()=>'/usr/bin/cloudflared',
  spawn:mock.fn,
  onUrl:url=>{synced=url}
 })
 const st=await t.start(14999)
 assert.equal(st.status,'connected')
 assert.equal(st.url,'https://cool-formiga-123.trycloudflare.com')
 assert.equal(synced,'https://cool-formiga-123.trycloudflare.com')
 assert.deepEqual(mock.getArgs().args,['tunnel','--no-autoupdate','--url','http://127.0.0.1:14999'])
 const stopped=t.stop()
 assert.equal(stopped.status,'stopped')
 assert.equal(stopped.url,'')
 assert.equal(mock.wasKilled(),true)
})

test('Cloudflare Tunnel: download blocks redirects to untrusted hosts',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-tun-sec-'))
 try{
  const t=cloudflareTunnel({
   platform:'linux',
   arch:'x64',
   binDir:dir,
   findBin:()=>null,
   request:async()=>({status:302,ok:false,headers:{get:k=>k.toLowerCase()==='location'?'https://evil.example.com/malware':null}})
  })
  await assert.rejects(t.start(14999),/não autorizado/i)
  t.close()
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})

test('DB syncTunnelUrls updates local and old trycloudflare URLs while preserving custom domains',async()=>{
 const db=await openStore('sqlite')
 try{
  const f=await db.save({title:'Tunnel DB',active:true,questions:[{label:'Ok?',type:'text'}]})
  await db.createUrl(f.id,'http://127.0.0.1:4310','local-link')
  await db.createUrl(f.id,'https://old-abc.trycloudflare.com','old-cf')
  await db.createUrl(f.id,'https://forms.meudominio.com','custom-dom')
  const changed=await db.syncTunnelUrls('https://new-xyz.trycloudflare.com')
  assert.equal(changed,2)
  const list=await db.urls(f.id)
  const bySlug=Object.fromEntries(list.map(u=>[u.slug,u.url]))
  assert.equal(bySlug['local-link'],'https://new-xyz.trycloudflare.com/f/local-link')
  assert.equal(bySlug['old-cf'],'https://new-xyz.trycloudflare.com/f/old-cf')
  assert.equal(bySlug['custom-dom'],'https://forms.meudominio.com/f/custom-dom')
 }finally{await db.close()}
})

test('Reconecta após queda e cancela novas tentativas ao parar',async t=>{
 const children=[]
 const tunnel=cloudflareTunnel({findBin:()=>'/fake/cloudflared',reconnect:true,retryMs:10,spawn:()=>{
  const proc=new EventEmitter()
  proc.stderr=new EventEmitter()
  proc.kill=()=>proc.emit('exit',0)
  children.push(proc)
  queueMicrotask(()=>proc.stderr.emit('data','https://formiga-'+children.length+'.trycloudflare.com'))
  return proc
 }})
 t.after(()=>tunnel.close())
 await tunnel.start(14999)
 children[0].emit('exit',1)
 await new Promise(resolve=>setTimeout(resolve,50))
 assert.equal(tunnel.status().url,'https://formiga-2.trycloudflare.com')
 children[1].emit('exit',1)
 tunnel.stop()
 await new Promise(resolve=>setTimeout(resolve,50))
 assert.equal(children.length,2)
 assert.equal(tunnel.status().status,'stopped')
})
