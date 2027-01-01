import EmbeddedPostgres from 'embedded-postgres'
import os from 'node:os'
import {randomBytes} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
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
  console.log('PostgreSQL integrado OK')
 }finally{await db.close()}
}finally{await pg.stop();fs.rmSync(dir,{recursive:true,force:true})}