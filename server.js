import express from 'express'
import dotenv from 'dotenv'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {scrypt,timingSafeEqual,randomUUID} from 'node:crypto'
import {promisify} from 'node:util'
import {cfg,home,origin,publicUrl,localPort,envFile} from './src/config.js'
import {openStore,fail} from './src/db.js'
import {mobile,secret} from './src/mobile.js'
import {telegram} from './src/telegram.js'
import {discord} from './src/discord.js'
import {aiSettings,saveAI,testAI,draftAI} from './src/ai.js'
import {updater} from './src/updater.js'
import {cloudflareTunnel} from './src/tunnel.js'
const assets=fileURLToPath(new URL('./public/',import.meta.url))
const derive=promisify(scrypt)
const passwordFile=path.join(home,'admin.json')
function configured(){return Boolean(cfg.ADMIN_PASSWORD||fs.existsSync(passwordFile))}
async function login(password,setup){
 if(typeof password!=='string'||password.length>256)fail('Senha inválida.')
 if(setup){
  if(configured())fail('Senha já definida.')
  if(password.length<10)fail('Use pelo menos 10 caracteres.')
  const salt=secret()
  const hash=(await derive(password,salt,64)).toString('hex')
  fs.writeFileSync(passwordFile,JSON.stringify({salt,hash}),{mode:0o600,flag:'wx'})
  return
 }
 if(!configured())fail('Crie a senha inicial.')
 const stored=cfg.ADMIN_PASSWORD?null:JSON.parse(fs.readFileSync(passwordFile,'utf8'))
 const salt=cfg.ADMIN_PASSWORD?secret():stored.salt
 const expected=cfg.ADMIN_PASSWORD?await derive(cfg.ADMIN_PASSWORD,salt,64):Buffer.from(stored.hash,'hex')
 if(!timingSafeEqual(expected,await derive(password,salt,64)))fail('Senha incorreta.',401)
}
function base(){
 const a=express()
 a.disable('x-powered-by')
 a.use((req,res,next)=>{
  const embed=req.path.startsWith('/f/')
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors "+(embed?'*':"'none'")})
  if(req.method!=='GET'&&!req.is('application/json'))fail('Envie JSON.',415)
  next()
 })
 a.use(express.json({limit:'400kb',strict:true}))
 return a
}
function limit(n,clientIp){
 const hits=new Map()
 setInterval(()=>hits.clear(),60000).unref()
 return (req,res,next)=>{
  const ip=clientIp?clientIp(req):req.socket.remoteAddress
  if(!hits.has(ip)&&hits.size>=10000)fail('Servidor ocupado.',429)
  hits.set(ip,(hits.get(ip)||0)+1)
  if(hits.get(ip)>n)fail('Aguarde um minuto para tentar novamente.',429)
  next()
 }
}
function finish(a){
 a.use((req,res)=>res.status(404).json({error:'Rota indisponível.'}))
 a.use((err,req,res,next)=>{
  if(!err.publicMessage)console.error('Falha:',err.code||err.name)
  res.status(err.status||500).json({error:err.publicMessage||'Não foi possível concluir. Confira a configuração e tente novamente.'})
 })
}
async function listen(a,port,host){
 return new Promise((resolve,reject)=>{const s=a.listen(port,host,()=>resolve(s));s.requestTimeout=30000;s.headersTimeout=10000;s.maxHeadersCount=100;s.on('error',reject)})
}
export async function start(options={}){
 const db=await openStore()
 const bot=discord(db)
 const tg=telegram(db)
 const upd=updater({autoCheck:options.autoUpdate??(!process.env.NODE_TEST_CONTEXT&&cfg.AUTO_UPDATE!=='off'),onRestart:options.onUpdateRestart,onExit:options.onUpdateExit})
 const autoTunnel=options.autoTunnel??(!process.env.NODE_TEST_CONTEXT&&cfg.AUTO_TUNNEL!=='off'&&!cfg.PUBLIC_URL)
 let formsServer=null,formsPort=0
 const tun=options.tunnel||cloudflareTunnel({
  enabled:autoTunnel,
  onUrl:async url=>{await db.syncTunnelUrls(url)}
 })
 const activePublicUrl=()=>cfg.PUBLIC_URL?publicUrl:(tun.status().url||publicUrl)
 const tunnelClientIp=req=>{
  const raw=req.socket.remoteAddress
  const cf=req.headers['cf-connecting-ip']
  if(typeof cf==='string'&&cf&&tun.status().status==='connected'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(raw))return cf.split(',')[0].trim()
  return raw
 }
 const admin=base(),phone=base(),sessions=new Map()
 const link=mobile(phone)
 const now=()=>Date.now()
 const cookie=req=>req.headers.cookie?.match(/(?:^|; )formiga=([a-f0-9]{64})(?:;|$)/)?.[1]
 const authorized=req=>sessions.get(cookie(req))>now()
 admin.use((req,res,next)=>{
  if(req.headers.host!==new URL(origin).host||req.method!=='GET'&&req.headers.origin!==origin)fail('Origem não autorizada.',403)
  next()
 })
 admin.get('/',(req,res)=>res.sendFile('index.html',{root:assets}))
 admin.get('/api/session',(req,res)=>res.json({setup:!configured(),authorized:authorized(req)}))
 admin.post('/api/login',limit(10),async(req,res)=>{
  await login(req.body?.password,req.body?.setup===true)
  const sid=secret()
  for(const [s,t] of sessions)if(t<=now())sessions.delete(s)
  sessions.delete(cookie(req))
  while(sessions.size>=128)sessions.delete(sessions.keys().next().value)
  sessions.set(sid,now()+8*3600000)
  res.cookie('formiga',sid,{sameSite:'strict',httpOnly:true,maxAge:8*3600000}).json({ok:true})
 })
 admin.post('/api/logout',(req,res)=>{sessions.delete(cookie(req));res.clearCookie('formiga').json({ok:true})})
 function intake(a,clientIp){
  a.get('/f/:id',(req,res)=>res.sendFile('index.html',{root:assets}))
  a.use('/assets',express.static(assets,{index:false}))
  a.get('/form/:id',limit(180,clientIp),async(req,res)=>{
   const f=await db.resolveForm(req.params.id)
   if(!f?.active)fail('Formulário fechado ou indisponível.',404)
   res.json(f)
  })
  a.post('/form/:id',limit(60,clientIp),async(req,res)=>{
   const row=await db.submit(req.params.id,req.body)
   void bot.notify(row)
   void tg.notify(row)
   res.status(201).json({ok:true})
  })
 }
 intake(admin)
 admin.use('/api',(req,res,next)=>{if(!authorized(req))fail('Faça login novamente.',401);next()})
 const configKeys=['STORE','DATABASE_URL','PUBLIC_URL','PUBLIC_PORT','DISCORD_TOKEN','DISCORD_GUILD_ID','DISCORD_CHANNEL_ID','DISCORD_ADMINS','TELEGRAM_TOKEN','TELEGRAM_CHAT_ID','TELEGRAM_ADMINS']
 const secretKeys=new Set(['DATABASE_URL','DISCORD_TOKEN','TELEGRAM_TOKEN'])
 function readEnvConfig(){
  const raw=fs.existsSync(envFile)?fs.readFileSync(envFile,'utf8'):''
  const parsed=dotenv.parse(raw)
  const get=k=>Object.hasOwn(parsed,k)?parsed[k]:cfg[k]||''
  return {raw,get}
 }
 function maskDbUrl(raw){
  if(!raw)return ''
  try{const u=new URL(raw);return u.hostname+(u.pathname&&u.pathname!=='/'?u.pathname:'')}catch{return 'configurada'}
 }
 function normalizeDbUrl(raw){
  let v=String(raw??'').trim()
  if(!v)return ''
  v=v.replace(/^psql\s+/i,'').trim()
  if((v.startsWith("'")&&v.endsWith("'"))||(v.startsWith('"')&&v.endsWith('"')))v=v.slice(1,-1).trim()
  let u
  try{u=new URL(v)}catch{fail('URL PostgreSQL inválida. Cole apenas o endereço postgresql://... do Neon ou Supabase.')}
  if(!['postgres:','postgresql:'].includes(u.protocol)||!u.hostname)fail('URL PostgreSQL deve começar com postgresql:// ou postgres://.')
  return v
 }
 admin.get('/api/config',(req,res)=>{
  const {get}=readEnvConfig()
  const out=Object.fromEntries(configKeys.map(k=>[k,secretKeys.has(k)?'':get(k)]))
  out._saved={DATABASE_URL:maskDbUrl(get('DATABASE_URL')),DISCORD_TOKEN:Boolean(get('DISCORD_TOKEN')),TELEGRAM_TOKEN:Boolean(get('TELEGRAM_TOKEN'))}
  res.json(out)
 })
 admin.post('/api/config',(req,res)=>{
  const values=req.body
  if(!values||!['sqlite','json','postgres'].includes(values.STORE))fail('Banco inválido.')
  const {raw:existing,get}=readEnvConfig()
  let output=existing
  let hasDbUrl=Boolean(get('DATABASE_URL'))
  for(const k of configKeys){
   let v=values[k]??(k.startsWith('TELEGRAM_')?get(k):undefined)
   if(k==='DATABASE_URL'&&typeof v==='string'&&v.trim())v=normalizeDbUrl(v)
   if(typeof v!=='string'||v.length>4096||/[\r\n"'#\\\x00-\x1f\x7f]/.test(v))fail('Valor inválido: '+k)
   if(!v&&secretKeys.has(k))continue
   if(k==='DATABASE_URL'&&v)hasDbUrl=true
   if(k==='PUBLIC_PORT'&&v&&(!/^\d+$/.test(v)||Number(v)<1024||Number(v)>65535))fail('Porta inválida.')
   if(k==='PUBLIC_URL'&&v){let u;try{u=new URL(v)}catch{fail('URL inválida.')}if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=='/')fail('Use somente a origem HTTP ou HTTPS pública.')}
   output=output.split(/\r?\n/).filter(line=>!new RegExp('^\\s*(?:export\\s+)?'+k+'\\s*=').test(line)).join('\n')+'\n'+k+'="'+v+'"'
  }
  if(values.STORE==='postgres'&&!hasDbUrl)fail('Informe a URL PostgreSQL.')
  const temp=envFile+'.'+randomUUID()
  try{fs.writeFileSync(temp,output.trimStart()+'\n',{mode:0o600,flag:'wx'});fs.renameSync(temp,envFile)}finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
  const after=readEnvConfig()
  res.json({ok:true,_saved:{DATABASE_URL:maskDbUrl(after.get('DATABASE_URL')),DISCORD_TOKEN:Boolean(after.get('DISCORD_TOKEN')),TELEGRAM_TOKEN:Boolean(after.get('TELEGRAM_TOKEN'))}})
 })
 admin.post('/api/pair',async(req,res)=>res.json(await link.start()))
 admin.post('/api/stop',(req,res)=>{link.stop();res.json({ok:true})})
 admin.get('/api/update',(req,res)=>res.json(upd.status()))
 admin.post('/api/update/check',limit(10),async(req,res)=>res.json(await upd.check()))
 admin.post('/api/update/install',limit(3),async(req,res)=>res.json(await upd.install()))
 const servers=[]
 async function ensureFormsServer(){
  if(formsServer&&formsPort)return formsPort
  const formsOnly=base()
  intake(formsOnly,tunnelClientIp);finish(formsOnly)
  const port=cfg.PUBLIC_PORT?Number(cfg.PUBLIC_PORT):0
  const host=cfg.PUBLIC_PORT?(cfg.PUBLIC_HOST||'127.0.0.1'):'127.0.0.1'
  formsServer=await listen(formsOnly,port,host)
  formsPort=formsServer.address().port
  servers.push(formsServer)
  return formsPort
 }
 async function ensureTunnelIfAuto(){
  if(!autoTunnel||tun.status().url)return
  try{const p=await ensureFormsServer();await tun.ensure(p)}catch{}
 }
 for(const a of [admin,phone]){
  a.get('/api/ai', (req,res)=>res.json(aiSettings()))
  a.post('/api/ai',limit(15),(req,res)=>res.json(saveAI(req.body)))
  a.post('/api/ai/test',limit(5),async(req,res)=>res.json(await testAI(req.body)))
  a.post('/api/ai/draft',limit(5),async(req,res)=>res.json(await draftAI(req.body?.prompt)))
  a.get('/api/tunnel',(req,res)=>res.json(tun.status()))
  a.post('/api/tunnel/start',limit(6),async(req,res)=>{const p=await ensureFormsServer();res.json(await tun.start(p))})
  a.post('/api/tunnel/stop',limit(10),(req,res)=>res.json(tun.stop()))
  a.get('/api/overview',async(req,res)=>res.json({forms:await db.forms(),urls:await db.urls(),store:db.kind,discord:bot.status,telegram:tg.status,mobile:link.status(),publicUrl:activePublicUrl(),tunnel:tun.status(),ai:aiSettings().active,update:upd.status(),...(a===admin?{envFile,mcp:cfg.FORMIGA_MCP_SCRIPT||fileURLToPath(new URL('./mcp.js',import.meta.url))}:{})}))
  a.post('/api/forms',async(req,res)=>{await ensureTunnelIfAuto();res.json(await db.save(req.body))})
  a.put('/api/forms/:id',async(req,res)=>res.json(await db.save(req.body,req.params.id)))
  a.get('/api/urls',async(req,res)=>res.json(await db.urls(String(req.query.formId||''))))
  a.post('/api/urls',limit(60),async(req,res)=>{await ensureTunnelIfAuto();res.status(201).json(await db.createUrl(String(req.body?.formId||''),activePublicUrl(),String(req.body?.slug||'')))})
  a.post('/api/urls/delete',limit(60),async(req,res)=>res.json(await db.deleteUrl(String(req.body?.slug||''))))
  a.get('/api/responses',async(req,res)=>res.json(await db.responses(String(req.query.id||''),req.query.limit,req.query.offset)))
 }
 phone.post('/api/submit/:id',limit(60),async(req,res)=>{
  const row=await db.submit(req.params.id,req.body,'android')
  void bot.notify(row)
   void tg.notify(row)
  res.json({ok:true})
 })
 finish(admin);finish(phone)
 try{
  servers.push(await listen(admin,localPort,'127.0.0.1'))
  if(cfg.PUBLIC_PORT||autoTunnel)await ensureFormsServer()
  if(autoTunnel&&formsPort)void tun.ensure(formsPort)
 }catch(e){servers.forEach(s=>s.close());tun.close();upd.close();bot.close();tg.close();await db.close();throw e}
 return {origin,publicUrl:activePublicUrl,tunnel:tun,close:async()=>{tun.close();upd.close();link.stop();bot.close();tg.close();for(const s of servers){s.close();s.closeAllConnections()}await db.close()}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {origin}=await start()
 console.log('Formiga MCP • '+origin)
}
