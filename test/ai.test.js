import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import {chromium} from 'playwright-core'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-ai-'))
Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14861',STORE:'sqlite',ADMIN_PASSWORD:'',DISCORD_TOKEN:'',PUBLIC_PORT:''})
const {aiSettings,saveAI,testAI,draftAI,providers}=await import('../src/ai.js')
const {envFile}=await import('../src/config.js')
const response={choices:[{message:{content:'OK'}}]}
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
test('Sete provedores: salvar, utilizar modelos e proteger chaves',async()=>{
 for(const [id,p] of Object.entries(providers)){
  const input={id,model:'model-test',key:'secret-'+id,account:'a'.repeat(32),url:'http://127.0.0.1:11434'}
  const saved=saveAI(input)
  assert.equal(saved.active,id)
  assert.equal(saved.providers.length,7)
  assert.ok(!JSON.stringify(saved).includes('secret-'))
  await testAI({id},async(url,options)=>{
   const body=JSON.parse(options.body)
   assert.equal(body.model,'model-test')
   assert.equal(options.redirect,'error')
   assert.equal(body.messages.length,1)
   if(id==='ollama')assert.equal(body.reasoning_effort,'none')
   assert.equal(body[id==='openai'?'max_completion_tokens':'max_tokens'],1024)
   if(p.key)assert.equal(options.headers.Authorization,'Bearer secret-'+id)
   else assert.ok(!options.headers.Authorization)
   const expected=id==='cloudflare'?'https://api.cloudflare.com/client/v4/accounts/'+'a'.repeat(32)+'/ai/v1':id==='ollama'?'http://127.0.0.1:11434/v1':p.url
   assert.equal(url,expected+'/chat/completions')
   return {ok:true,json:async()=>response}
  })
 }
 assert.ok(fs.readFileSync(envFile,'utf8').includes('secret-gemini'))
 saveAI({id:'gemini',model:'model-test',key:'',clearKey:true})
 assert.equal(aiSettings().providers.find(p=>p.id==='gemini').configured,false)
 await assert.rejects(testAI({id:'gemini'}),/chave/)
 assert.throws(()=>saveAI({id:'ollama',model:'m',url:'https://example.com'}),/local/)
 saveAI({id:''})
 assert.equal(aiSettings().active,'')
})
test('Ollama local: interface, teste, rascunho e rotas protegidas',async t=>{
 const fake=http.createServer(async(req,res)=>{
  let text=''
  for await(const chunk of req)text+=chunk
  const body=JSON.parse(text)
  assert.equal(req.url,'/v1/chat/completions')
  assert.equal(body.model,'test-local')
  const content=body.messages.length===1?'OK':JSON.stringify({title:'Pesquisa teste IA',description:'Pergunta gerada',active:true,questions:[{label:'Gostou?',type:'text',required:true,options:[]}]})
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content}}]}))
 })
 await new Promise(r=>fake.listen(0,'127.0.0.1',r))
 const {start}=await import('../server.js')
 const app=await start()
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 t.after(async()=>{await browser.close();await app.close();fake.close();fake.closeAllConnections()})
 assert.equal((await fetch(app.origin+'/api/ai')).status,401)
 const page=await browser.newPage({locale:"pt-BR"})
 page.setDefaultTimeout(6000)
 await page.goto(app.origin)
 await page.fill('#pass','teste-local-123')
 await page.fill('#confirm','teste-local-123')
 await page.locator('form button').click()
 await page.locator('[data-id=settings]').click()
 await page.waitForSelector('#ai-provider')
 assert.equal(await page.locator('#ai-provider option').count(),8)
 await page.selectOption('#ai-provider','cloudflare')
 await page.waitForSelector('#ai-account')
 await page.selectOption('#ai-provider','ollama')
 assert.equal(await page.locator('#ai-key').count(),0)
 await page.fill('#ai-model','test-local')
 await page.fill('#ai-url','http://127.0.0.1:'+fake.address().port)
 await page.locator('[data-action=ai-save]').click()
 await page.getByText('Provedor salvo.',{exact:true}).waitFor()
 await page.locator('[data-action=ai-test]').click()
 await page.getByText('Conexão bem-sucedida. O modelo respondeu.',{exact:true}).waitFor()
 await page.locator('[data-id=forms]').click()
 await page.locator('[data-action=ai-draft]').click()
 await page.fill('#ai-prompt','Teste formulário')
 await page.locator('[data-action=ai-generate]').click()
 await page.waitForSelector('#title')
 assert.equal(await page.inputValue('#title'),'Pesquisa teste IA')
 assert.equal(await page.locator('#active').isChecked(),false)
})
