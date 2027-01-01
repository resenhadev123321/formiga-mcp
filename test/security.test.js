import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-sec-')
Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14887',PUBLIC_PORT:'14888',STORE:'sqlite',ADMIN_PASSWORD:'security-test-password',DISCORD_TOKEN:'',TELEGRAM_TOKEN:''})
test('Security: origin, sessions, public isolation, malformed requests and rate limit',async t=>{
 const {start}=await import('../server.js');const app=await start()
 t.after(async()=>{await app.close();fs.rmSync(dir,{recursive:true,force:true})})
 const pub='http://127.0.0.1:14888',origin=app.origin
 const post=(url,body,headers={})=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})
 assert.equal((await fetch(pub+'/api/responses')).status,404)
 assert.equal((await fetch(pub+'/api/update')).status,404)
 assert.equal((await fetch(origin+'/api/responses')).status,401)
 assert.equal((await fetch(origin+'/api/update')).status,401)
 assert.equal((await post(origin+'/api/login',{password:'security-test-password'},{Origin:'https://example.org'})).status,403)
 const login=await post(origin+'/api/login',{password:'security-test-password'},{Origin:origin})
 assert.equal(login.status,200)
 const cookie=login.headers.get('set-cookie').split(';')[0]
 assert.match(login.headers.get('set-cookie'),/HttpOnly/i)
 const next=await post(origin+'/api/login',{password:'security-test-password'},{Origin:origin,Cookie:cookie})
 assert.equal(next.status,200)
 assert.equal((await fetch(origin+'/api/responses',{headers:{Cookie:cookie}})).status,401)
 const auth={Origin:origin,Cookie:next.headers.get('set-cookie').split(';')[0]}
 // Test Neon/Supabase DATABASE_URL normalization (strips psql + quotes), persistence, and masking
 const neonSave=await post(origin+'/api/config',{STORE:'sqlite',DATABASE_URL:"psql 'postgresql://neondb_owner:secret123@ep-demo.aws.neon.tech/neondb?sslmode=require'",PUBLIC_URL:'',PUBLIC_PORT:'14888',DISCORD_TOKEN:'',DISCORD_GUILD_ID:'',DISCORD_CHANNEL_ID:'',DISCORD_ADMINS:'',TELEGRAM_TOKEN:'',TELEGRAM_CHAT_ID:'',TELEGRAM_ADMINS:''},auth)
 assert.equal(neonSave.status,200)
 const neonBody=await neonSave.json()
 assert.equal(neonBody._saved.DATABASE_URL,'ep-demo.aws.neon.tech/neondb')
 const cfgAfter=await (await fetch(origin+'/api/config',{headers:auth})).json()
 assert.equal(cfgAfter.STORE,'sqlite')
 assert.equal(cfgAfter.DATABASE_URL,'')
 assert.equal(cfgAfter._saved.DATABASE_URL,'ep-demo.aws.neon.tech/neondb')
 // Subsequent save with empty DATABASE_URL keeps the saved PostgreSQL URL
 const keepSave=await post(origin+'/api/config',{STORE:'sqlite',DATABASE_URL:'',PUBLIC_URL:'',PUBLIC_PORT:'14888',DISCORD_TOKEN:'',DISCORD_GUILD_ID:'',DISCORD_CHANNEL_ID:'',DISCORD_ADMINS:'',TELEGRAM_TOKEN:'',TELEGRAM_CHAT_ID:'',TELEGRAM_ADMINS:''},auth)
 assert.equal(keepSave.status,200)
 const reveal='/api/config/reveal-database'
 assert.equal((await post(pub+reveal,{},auth)).status,404)
 assert.equal((await post(origin+reveal,{},{Origin:origin})).status,401)
 assert.equal((await post(origin+reveal,{},{...auth,Origin:'https://example.org'})).status,403)
 const secret=await post(origin+reveal,{},auth)
 assert.equal(secret.headers.get('cache-control'),'no-store')
 assert.equal((await secret.json()).DATABASE_URL,'postgresql://neondb_owner:secret123@ep-demo.aws.neon.tech/neondb?sslmode=require')
 const f=await (await post(origin+'/api/forms',{title:'Security',active:true,questions:[{label:'Test',type:'text'}]},auth)).json()
 assert.equal((await post(pub+'/form/'+f.id,[])).status,400)
 assert.equal((await post(pub+'/form/'+f.id,{answers:['test'],revision:'invalid'})).status,409)
 assert.equal((await post(pub+'/form/'+f.id,{answers:['test'],revision:f.revision})).status,201)
 assert.equal((await fetch(pub+'/form/'+encodeURIComponent("' OR 1=1 --"))).status,404)
 for(let i=0;i<57;i++)await post(pub+'/form/'+f.id,[])
 assert.equal((await post(pub+'/form/'+f.id,[])).status,429)
 if(process.platform!=='win32')assert.equal(fs.statSync(dir+'/formiga.sqlite').mode&0o777,0o600)
})
