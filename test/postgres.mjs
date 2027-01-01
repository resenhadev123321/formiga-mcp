import EmbeddedPostgres from 'embedded-postgres'
import os from 'node:os'
import {randomBytes} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const pgClient=createRequire(new URL('../../src/db.js',import.meta.url))('pg')
const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-pg-')
const password=randomBytes(12).toString('hex')
const pg=new EmbeddedPostgres({databaseDir:dir+'/data',user:'postgres',password,port:15473,persistent:false,postgresFlags:['-c','listen_addresses=127.0.0.1']})
Object.assign(process.env,{FORMIGA_HOME:dir,PG_TLS:'off',STORE:'postgres',DATABASE_URL:'postgresql://postgres:'+password+'@127.0.0.1:15473/postgres'})
const {openStore}=await import('../../src/db.js')
await pg.initialise()
await pg.start()
try{
 const db=await openStore()
 try{
  const f=await db.save({title:'Postgres',active:true,questions:[{type:'text',label:'Pergunta'}]})
  await db.submit(f.id,{revision:f.revision,answers:['OK']})
  assert.equal((await db.forms())[0].count,1)
  assert.equal((await db.responses(f.id))[0].answers[0].value,'OK')
  // Simulate another process editing the form after this process has read it,
  // but before the conditional INSERT executes.
  const original=pgClient.Pool.prototype.query
  let revised
  pgClient.Pool.prototype.query=async function(sql,args){
   if(!revised&&sql.startsWith('INSERT INTO formiga_responses SELECT')){
    revised=await db.save({...f,title:'Postgres revisado'},f.id)
   }
   return original.call(this,sql,args)
  }
  try{await assert.rejects(db.submit(f.id,{revision:f.revision,answers:['stale']}),/formulário mudou/i)}
  finally{pgClient.Pool.prototype.query=original}
  assert.equal((await db.forms())[0].count,1)
  console.log('PostgreSQL integrado OK')
  process.env.PUBLIC_URL='https://forms.example.com'
  const {applyConfig}=await import('../../src/config.js')
  applyConfig({PUBLIC_URL:process.env.PUBLIC_URL,HOSTING_MODE:'cloud'})
  const link=await db.createUrl(f.id,process.env.PUBLIC_URL,'cloud-test')
  const {startCloud}=await import('../../server.js')
  const cloud=await startCloud({port:0,host:'127.0.0.1'})
  try{
   const url='http://127.0.0.1:'+cloud.port
   const health=await fetch(url+'/health')
   assert.equal(health.status,200)
   assert.equal((await fetch(url+'/health',{method:'HEAD'})).status,200)
   const publicForm=await (await fetch(url+'/form/'+link.slug)).json()
   assert.equal(publicForm.id,f.id)
   assert.equal((await fetch(url+'/form/'+link.slug,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:publicForm.revision,answers:['Resposta da nuvem']})})).status,201)
   assert.equal((await db.forms())[0].count,2)
   assert.equal((await fetch(url+'/api/responses')).status,404)
   // An untrusted direct client cannot evade rate limiting with spoofed headers.
   let status
   for(let i=0;i<60;i++)status=(await fetch(url+'/form/missing',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':'203.0.113.'+(i+1)},body:'{}'})).status
   assert.equal(status,429)
   console.log('Servidor em nuvem + PostgreSQL integrado OK (sem painel desktop)')
  }finally{await cloud.close()}
  const proxied=await startCloud({port:0,host:'127.0.0.1',trustedProxies:'127.0.0.1'})
  try{
   const url='http://127.0.0.1:'+proxied.port
   let status
   for(let i=0;i<61;i++)status=(await fetch(url+'/form/missing',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':'203.0.113.'+(i+1)},body:'{}'})).status
   assert.equal(status,404)
   console.log('Rate limit da nuvem: proxy confiável e cabeçalho não confiável OK')
  }finally{await proxied.close()}
  await db.setVisibility(f.id,"telegram",false)
  await assert.rejects(db.submit(f.id,{revision:revised.revision,answers:["x"]},"telegram"))
  await db.deleteForms([f.id])
  assert.equal((await db.responses(f.id)).length,0)
  assert.equal((await db.urls(f.id)).length,0)
  console.log("PostgreSQL: exclusão e visibilidade OK")
 }finally{await db.close()}
}finally{await pg.stop();fs.rmSync(dir,{recursive:true,force:true})}