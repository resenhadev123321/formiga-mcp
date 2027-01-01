import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import pg from 'pg'
import {setImmediate as tick} from 'node:timers/promises'

test('Troca de banco ao vivo, URLs, porta pública e parada intencional do túnel',async t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-live-')
 Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14781',PUBLIC_PORT:'14782',PUBLIC_URL:'',STORE:'sqlite',ADMIN_PASSWORD:'test-formiga-live',DISCORD_TOKEN:'',TELEGRAM_TOKEN:''})
 const {start}=await import('../server.js')
 const url='https://test-live.trycloudflare.com'
 let port,starts=0,active=false
 const tunnel={
  status:()=>({url:active?url:'',status:active?'connected':'stopped'}),
  ensure:p=>{port=p;starts++;active=true},
  stop:()=>{active=false;return tunnel.status()},
  close:()=>{active=false}
 }
 const service=await start({autoTunnel:true,autoUpdate:false,tunnel})
 t.after(async()=>{await service.close();fs.rmSync(dir,{recursive:true,force:true})})
 await tick()
 const origin=service.origin,headers={Origin:origin,'Content-Type':'application/json'}
 const request=(path,body,base=origin)=>fetch(base+path,{headers,method:body?'POST':'GET',body:body&&JSON.stringify(body)})
 const login=await request('/api/login',{password:'test-formiga-live'})
 headers.Cookie=login.headers.get('set-cookie').split(';')[0]
 const overview=async()=>await (await request('/api/overview')).json()
 const values={...await (await request('/api/config')).json(),STORE:'json',PUBLIC_PORT:'14783',TELEGRAM_TOKEN:'invalid-token'}
 assert.equal(service.keepRunning(),true)
 assert.notEqual(port,14782)
 const publicBase='http://127.0.0.1:'+port
 assert.equal((await request('/api/overview',null,publicBase)).status,404)
 const form={title:'Teste',active:true,questions:[{type:'text',label:'Nome'}]}
 const old=await (await request('/api/forms',form)).json()
 assert.equal((await request('/api/config',values)).status,200)
 const current=await overview()
 assert.equal(current.store,'json')
 assert.equal(current.telegram,'Token inválido')
 assert.equal(current.publicUrl,url)
 assert.equal(current.forms.length,0)
 const fresh=await (await request('/api/forms',form)).json()
 assert.equal((await request('/form/'+fresh.id,null,'http://127.0.0.1:14783')).status,200)
 assert.equal((await request('/form/'+fresh.id,{revision:fresh.revision,answers:['OK']},publicBase)).status,201)
 assert.equal((await overview()).forms[0].count,1)
 assert.equal((await request('/form/'+old.id,null,publicBase)).status,404)
 const configBefore=fs.readFileSync(dir+'/.env','utf8')
 assert.equal((await request('/api/config',{...values,PUBLIC_PORT:'14781'})).status,409)
 let ended=0
 const queries=[]
 t.mock.method(pg.Pool.prototype,'query',async function(sql){
  if(this.options.connectionString.includes('db.invalid'))throw Error('private detail')
  queries.push({sql,ssl:this.options.ssl,url:this.options.connectionString})
  return {rows:[]}
 })
 t.mock.method(pg.Pool.prototype,'end',async()=>{ended++})
 const failed=await request('/api/config',{...values,STORE:'postgres',DATABASE_URL:'postgresql://test:secret@db.invalid/postgres'})
 assert.equal(failed.status,422)
 assert.doesNotMatch(await failed.text(),/secret|private detail/)
 assert.equal(ended,1)
 assert.equal(fs.readFileSync(dir+'/.env','utf8'),configBefore)
 assert.equal((await overview()).store,'json')
 const pgConfig={...values,STORE:'postgres',DATABASE_URL:"psql 'postgresql://user:secret@pg.example/test?sslmode=require'"}
 assert.equal((await request('/api/config',pgConfig)).status,200)
 assert.equal((await overview()).store,'postgres')
 assert.equal(queries[0].url,'postgresql://user:secret@pg.example/test')
 assert.equal(queries[0].ssl.rejectUnauthorized,true)
 assert.equal((await request('/api/config',{...pgConfig,DATABASE_URL:''})).status,200)
 assert.equal((await overview()).store,'postgres')
 assert.equal((await request('/api/config',{...values,STORE:'sqlite'})).status,200)
 assert.equal(ended,2)
 assert.equal((await overview()).forms[0].id,old.id)
 assert.equal(starts,1)
 await request('/api/tunnel/stop',{})
 assert.equal(service.keepRunning(),false)
 await request('/api/forms',form)
 assert.equal(starts,1)
 assert.equal((await overview()).publicUrl,'http://127.0.0.1:14783')
})
