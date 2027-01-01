import {chromium} from 'playwright-core'
import https from 'node:https'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import os from 'node:os'
const dir=mkdtempSync(os.tmpdir()+'/formiga-app-')
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version
const artifact=process.argv[2]||'./dist/'+version+'/Formiga-MCP-'+version+'-x86_64.AppImage'
const args=['--user-data-dir='+dir+'/userdata',...(process.env.FORMIGA_HEADLESS==='1'?['--ozone-platform=headless','--disable-gpu']:[])]
let proc
function phone(path,body,token,pin){
 return new Promise((resolve,reject)=>{
  const r=https.request({hostname:'127.0.0.1',port:14956,path,method:body?'POST':'GET',agent:false,rejectUnauthorized:false,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}},res=>{
   let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,...JSON.parse(data)}))
  })
  r.on('socket',s=>s.once('secureConnect',()=>{
   if(s.getPeerCertificate().fingerprint256.replaceAll(':','').toLowerCase()!==pin)return r.destroy(Error('Pin incorreto'))
   r.end(body?JSON.stringify(body):undefined)
  }))
  r.on('error',reject)
 })
}

const url='http://127.0.0.1:14955/'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
try{
 proc=spawn(artifact,args,{env:{...process.env,PORT:'14955',MOBILE_PORT:'14956',FORMIGA_HOME:dir,AUTO_TUNNEL:'off',AUTO_UPDATE:'off',HOSTING_MODE:'local',STORE:'sqlite',PUBLIC_URL:'',PUBLIC_PORT:'',DATABASE_URL:'',ADMIN_PASSWORD:'',DISCORD_TOKEN:'',TELEGRAM_TOKEN:''},stdio:'inherit',detached:true})
 proc.on('error',err=>console.error('Falha ao iniciar AppImage:',err.code))
 for(let n=0;n<40;n++){
  try{if((await fetch(url)).ok)break}catch{}
  await new Promise(r=>setTimeout(r,400))
 }
 const page=await browser.newPage({locale:"pt-BR",viewport:{width:1280,height:800}})
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(url)
 await page.waitForSelector('#pass')
 await page.evaluate(()=>document.fonts.ready)
 await page.screenshot({path:dir+'/setup.jpg',quality:75})
 await page.fill('#pass','apenas-para-teste')
 await page.fill('#confirm','apenas-para-teste')
 await page.locator('form button').click()
 await page.waitForSelector('[data-action=template]')
 await page.screenshot({path:dir+'/desk.jpg',quality:75})
 await page.locator('[data-action=template]').first().click()
 await page.locator('[data-action=save]').first().click()
 await page.waitForSelector('[data-action=results]')
 await page.locator('[data-id=connections]').click()
 await page.locator('[data-action=pair]').click()
 await page.waitForSelector('.qr')
 const value=await page.evaluate(()=>pairs[0].value)
 const [,,pin,code]=value.split(':')
 let token
 const mobile=await browser.newPage({locale:"pt-BR",viewport:{width:360,height:800}})
 mobile.on('pageerror',e=>console.error(e.message))
 mobile.setDefaultTimeout(6000)
 await mobile.exposeFunction('nativeSend',async(method,path,raw)=>{
  const data=await phone(path,path==='/pair'?{code}:method==='POST'?JSON.parse(raw):null,token,pin)
  if(data.token)token=data.token
  return data
 })
 await mobile.addInitScript(()=>window.FormigaAndroid={request:async(id,method,path,raw)=>{const res=await window.nativeSend(method,path,raw);window.onNative(id,res.status,JSON.stringify(res))}})
 await mobile.goto(url)
 await mobile.fill('#code',value)
 await mobile.click('[data-action=connect]')
 await mobile.waitForSelector('[data-action=talk]')
 await mobile.screenshot({path:dir+'/mobile.jpg',quality:80})
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),360)
 await mobile.click('[data-action=talk]')
 await mobile.locator('.choice').first().click()
 await mobile.click('#submit')
 await mobile.fill('#value','Teste Android')
 await mobile.click('#submit')
 await mobile.click('#submit')
 await mobile.getByText('Resposta recebida!').waitFor()
 await page.locator('[data-id=responses]').click()
 await page.getByText('Teste Android',{exact:true}).waitFor()
 console.log('AppImage: login + modelo + pareamento + interface Android emulada + envio + painel OK')
}finally{
 await browser.close()
 try{if(proc?.pid)process.kill(-proc.pid,'SIGTERM')}catch{}
 await new Promise(r=>setTimeout(r,1500))
 rmSync(dir,{recursive:true,force:true})
}
