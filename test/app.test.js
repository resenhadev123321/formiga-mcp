import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import https from 'node:https'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {chromium} from 'playwright-core'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-test-'))
Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14732',PUBLIC_PORT:'14733',MOBILE_PORT:'14734',PUBLIC_HOST:'127.0.0.1',STORE:'sqlite',ADMIN_PASSWORD:'',DISCORD_TOKEN:''})
const {start}=await import('../server.js')
const {openStore}=await import('../src/db.js')
const app=await start()
test.after(async()=>{await app.close();fs.rmSync(dir,{recursive:true,force:true})})
for(const kind of ['sqlite','json']){
 test('Persistência e validação em '+kind,async()=>{
  const db=await openStore(kind)
  const form=await db.save({title:'Teste',active:true,questions:[{type:'choice',label:'A ou B?',options:['A','B']}]})
  await assert.rejects(db.submit(form.id,{revision:form.revision,answers:['C']}))
  await db.submit(form.id,{revision:form.revision,answers:['A']})
  const created=await db.createUrl(form.id,'http://127.0.0.1:14733','meu-link-'+kind)
  assert.equal(created.slug,'meu-link-'+kind)
  assert.equal(created.url,'http://127.0.0.1:14733/f/meu-link-'+kind)
  assert.equal((await db.resolveForm(created.slug)).id,form.id)
  await assert.rejects(db.createUrl(form.id,'http://127.0.0.1:14733','meu-link-'+kind))
  await db.submit(created.slug,{revision:form.revision,answers:['B']})
  assert.equal((await db.urls(form.id)).length,1)
  await db.deleteUrl(created.slug)
  assert.equal((await db.urls(form.id)).length,0)
  await db.save({...form,active:false},form.id)
  await assert.rejects(db.submit(form.id,{revision:form.revision,answers:['A']}))
  await db.close()
  const again=await openStore(kind)
  assert.equal((await again.responses(form.id))[0].answers[0].value,'B')
  await again.close()
 })
}
test('Acesso do painel separado da coleta',async()=>{
 assert.equal((await fetch(app.origin+'/api/overview')).status,401)
 assert.equal((await fetch('http://127.0.0.1:14733/api/overview')).status,404)
})
function phone(path,body,token,pin){
 return new Promise((resolve,reject)=>{
  const r=https.request({hostname:'127.0.0.1',port:14734,path,method:body?'POST':'GET',agent:false,rejectUnauthorized:false,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}},res=>{
   let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(data)}))
  })
  r.on('socket',s=>s.once('secureConnect',()=>{
   if(s.getPeerCertificate().fingerprint256.replaceAll(':','').toLowerCase()!==pin)return r.destroy(Error('Pin incorreto'))
   r.end(body?JSON.stringify(body):undefined)
  }))
  r.on('error',reject)
 })
}
test('Painel, iframe, Android e MCP',async t=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 t.after(()=>browser.close())
 const page=await browser.newPage({locale:"pt-BR"})
 page.setDefaultTimeout(6000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const click=a=>page.locator('[data-action="'+a+'"]').first().click()
 await page.goto(app.origin)
 await page.fill('#pass','teste-local-123')
 await page.fill('#confirm','teste-local-123')
 await page.locator('form button').click()
 await click('new')
 await page.fill('#title','Contato')
 await page.fill('.label','Seu nome?')
 await page.fill('#custom-slug','contato-e2e')
 await click('save-url')
 await page.getByText('Contato',{exact:true}).first().waitFor()
 await page.locator('#db-url-0').waitFor()
 const info=await page.evaluate(async()=>await (await fetch('/api/overview')).json())
 const form=info.forms.find(x=>x.title==='Contato')
 const savedUrl=info.urls.find(u=>u.formId===form.id)
 assert.equal(savedUrl.slug,'contato-e2e')
 const publicPage=await browser.newPage({locale:"pt-BR",viewport:{width:380,height:720}})
 await publicPage.goto('http://127.0.0.1:14733/f/'+savedUrl.slug)
 await publicPage.fill('#value','Caso & teste')
 await publicPage.click('#submit')
 await publicPage.getByText('Resposta recebida!').waitFor({timeout:4000})
 await click('results')
 await page.getByText('Caso & teste',{exact:true}).waitFor()
 await page.locator('[data-id="connections"]').click()
 await click('pair')
 await page.locator('.qr').waitFor()
 const [, ,pin,code]=await page.evaluate(()=>pairs[0].value.split(':'))
 const paired=await phone('/pair',{code},null,pin)
 assert.equal(paired.status,200)
 assert.equal((await phone('/pair',{code},null,pin)).status,403)
 assert.equal((await phone('/api/overview',null,'wrong',pin)).status,401)
 assert.equal((await phone('/api/overview',null,paired.token,pin)).forms.length,2)
 await click('stop')
 await page.waitForSelector('.qr',{state:'detached'})
 await click('logout')
 await page.waitForSelector('#pass')
 assert.deepEqual(errors,[])
 for(const script of ['mcp.js',...(fs.existsSync('build/formiga-mcp.cjs')?['build/formiga-mcp.cjs']:[])]){
  const mcp=new Client({name:'test',version:'1.0.0'})
  try{
   await mcp.connect(new StdioClientTransport({command:process.execPath,args:[script],env:{FORMIGA_HOME:dir}}))
   assert.equal((await mcp.listTools()).tools.length,2)
   const r=await mcp.callTool({name:'listar_respostas',arguments:{formId:form.id}})
   assert.equal(r.structuredContent.items[0].answers[0].value,'Caso & teste')
  }finally{await mcp.close()}
 }
})
