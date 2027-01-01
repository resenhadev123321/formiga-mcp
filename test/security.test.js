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
 const f=await (await post(origin+'/api/forms',{title:'Security',active:true,questions:[{label:'Test',type:'text'}]},auth)).json()
 assert.equal((await post(pub+'/form/'+f.id,[])).status,400)
 assert.equal((await post(pub+'/form/'+f.id,{answers:['test'],revision:'invalid'})).status,409)
 assert.equal((await post(pub+'/form/'+f.id,{answers:['test'],revision:f.revision})).status,201)
 assert.equal((await fetch(pub+'/form/'+encodeURIComponent("' OR 1=1 --"))).status,404)
 for(let i=0;i<57;i++)await post(pub+'/form/'+f.id,[])
 assert.equal((await post(pub+'/form/'+f.id,[])).status,429)
 if(process.platform!=='win32')assert.equal(fs.statSync(dir+'/formiga.sqlite').mode&0o777,0o600)
})
