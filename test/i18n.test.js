import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {chromium} from 'playwright-core'
const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-i18n-')
Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14961',PUBLIC_PORT:'14962',PUBLIC_URL:'http://127.0.0.1:14962',STORE:'sqlite',ADMIN_PASSWORD:'',DISCORD_TOKEN:'',TELEGRAM_TOKEN:''})
test('Seven languages, persistence, public form and unchanged user data',async t=>{
 const {start}=await import('../server.js');const app=await start()
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 t.after(async()=>{await browser.close();await app.close();fs.rmSync(dir,{recursive:true,force:true})})
 const p=await browser.newPage({locale:'en-US'});const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(app.origin);await p.getByText('Create your password',{exact:true}).waitFor()
 const change=async(page,lang)=>{await page.locator('.language-trigger').first().click();await page.locator('[data-language="'+lang+'"]').first().click()}
 for(const [lang,expected] of [['es','Crea tu contraseña'],['fr','Créez votre mot de passe'],['de','Passwort erstellen'],['it','Crea la tua password'],['ja','パスワードを作成'],['pt','Crie sua senha'],['en','Create your password']]){
  await change(p,lang);await p.getByText(expected,{exact:true}).waitFor();assert.equal(await p.locator('html').getAttribute('lang'),lang==='pt'?'pt-BR':lang)
 }
 await p.fill('#pass','senha-teste-123');await p.fill('#confirm','senha-teste-123');await change(p,'ja');assert.equal(await p.inputValue('#pass'),'senha-teste-123')
 await p.locator('form button').click();await p.locator('[data-action=new]').first().click()
 await p.fill('#title','Formulários');await p.fill('.label','Tema');await change(p,'en');assert.equal(await p.inputValue('#title'),'Formulários')
 await p.locator('[data-action=save]').first().click();await p.waitForSelector('#url')
 const url=await p.locator('#url').textContent();assert.equal(await p.locator('.head p').textContent(),'Formulários')
 const v=await browser.newPage({locale:'ja-JP',viewport:{width:390,height:844}});v.on('pageerror',e=>errors.push(e.message));await v.goto(url);await v.waitForSelector('.bubble')
 assert.equal(await v.locator('.bubble').textContent(),'Tema');assert.equal(await v.locator('.talk h1').textContent(),'Formulários')
 await v.fill('#value','Copiado.');await change(v,'fr');assert.equal(await v.inputValue('#value'),'Copiado.');await v.locator('#submit').click();await v.getByText('Réponse reçue !',{exact:true}).waitFor()
 await v.reload();await v.waitForSelector('.bubble');assert.equal(await v.locator('html').getAttribute('lang'),'fr')
 await p.locator('[data-action=results]').first().click();await p.getByText('Copiado.',{exact:true}).waitFor()
 await p.locator('[data-id=settings]').click()
 const db=p.locator('#cfg-DATABASE_URL'),eye=p.locator('[data-action=toggle-db]')
 const connection='postgresql://example:mock-password@db.example/test'
 assert.equal(await db.getAttribute('type'),'password')
 assert.equal(await eye.getAttribute('aria-label'),'Show PostgreSQL URL')
 await db.fill(connection)
 await eye.click()
 assert.equal(await db.getAttribute('type'),'text')
 assert.equal(await db.inputValue(),connection)
 await eye.click()
 assert.equal(await db.getAttribute('type'),'password')
 assert.equal(await db.inputValue(),connection)
 await p.selectOption('#cfg-store','json')
 await p.locator('[data-action=configsave]').click()
 await p.getByText('Settings saved and applied.',{exact:true}).first().waitFor()
 assert.equal(await p.locator('aside .base strong').textContent(),'JSON')
 assert.equal(await db.inputValue(),'')
 assert.match(await db.getAttribute('placeholder'),/^•+$/)
 await eye.click()
 await p.waitForSelector('#cfg-DATABASE_URL[type=text]')
 assert.equal(await db.inputValue(),connection)
 await eye.click()
 assert.equal(await db.inputValue(),'')
 assert.deepEqual(errors,[])
})
