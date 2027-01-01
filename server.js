import express from 'express'
import dotenv from 'dotenv'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {scrypt,timingSafeEqual,randomUUID} from 'node:crypto'
import {promisify} from 'node:util'
import {cfg,applyConfig,home,origin,publicUrl,localPort,envFile} from './src/config.js'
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
 return new Promise((resolve,reject)=>{const s=a.listen(port,host,err=>err?reject(err):resolve(s));s.requestTimeout=30000;s.headersTimeout=10000;s.maxHeadersCount=100;s.on('error',reject)})
}
export async function start(options={}){
 let db=await openStore()
 let bot=discord(db,{...cfg})
 let tg=telegram(db,{config:{...cfg}})
 const upd=updater({autoCheck:options.autoUpdate??(!process.env.NODE_TEST_CONTEXT&&cfg.AUTO_UPDATE!=='off'),onRestart:options.onUpdateRestart,onExit:options.onUpdateExit})
 const autoTunnel=options.autoTunnel??(!process.env.NODE_TEST_CONTEXT&&cfg.AUTO_TUNNEL!=='off')
 let tunnelWanted=autoTunnel&&!cfg.PUBLIC_URL
 let publicServer,tunnelServer,adminServer,closing=false,saving=false
 const tun=options.tunnel||cloudflareTunnel({
  enabled:tunnelWanted,
  reconnect:true,
  onUrl:async url=>{await db.syncTunnelUrls(url)}
 })
 const tunnelStatus=()=>({...tun.status(),wanted:tunnelWanted})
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
 async function submit(id,body,source){
  const current=db
  const row=await current.submit(id,body,source)
  if(current===db){
   void bot.notify(row)
   void tg.notify(row)
  }
 }
 function intake(a,clientIp){
  a.get('/f/:id',(req,res)=>res.sendFile('index.html',{root:assets}))
  a.use('/assets',express.static(assets,{index:false}))
  a.get('/form/:id',limit(180,clientIp),async(req,res)=>{
   const f=await db.resolveForm(req.params.id)
   if(!f?.active)fail('Formulário fechado ou indisponível.',404)
   res.json(f)
  })
  a.post('/form/:id',limit(60,clientIp),async(req,res)=>{
   await submit(req.params.id,req.body,'web')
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
 admin.post('/api/config/reveal-database',limit(15),(req,res)=>{
  res.json({DATABASE_URL:readEnvConfig().get('DATABASE_URL')})
 })
 admin.post('/api/config',async(req,res)=>{
  if(saving)fail('Aguarde a configuração em andamento.',409)
  const values=req.body
  if(!values||!['sqlite','json','postgres'].includes(values.STORE))fail('Banco inválido.')
  const {raw:existing,get}=readEnvConfig()
  const changes={}
  const next={}
  for(const k of configKeys){
   let v=values[k]??(k.startsWith('TELEGRAM_')?get(k):undefined)
   if(k==='DATABASE_URL'&&typeof v==='string'&&v.trim())v=normalizeDbUrl(v)
   if(typeof v!=='string'||v.length>4096||/[\r\n"'#\\\x00-\x1f\x7f]/.test(v))fail('Valor inválido: '+k)
   if(!v&&secretKeys.has(k)){next[k]=get(k);continue}
   if(k==='PUBLIC_PORT'&&v&&(!/^\d+$/.test(v)||Number(v)<1024||Number(v)>65535))fail('Porta inválida.')
   if(k==='PUBLIC_URL'&&v){let u;try{u=new URL(v)}catch{fail('URL inválida.')}if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=='/')fail('Use somente a origem HTTP ou HTTPS pública.')}
   next[k]=changes[k]=v
  }
  if(next.STORE==='postgres'&&!next.DATABASE_URL)fail('Informe a URL PostgreSQL.')
  const changed=k=>next[k]!==String(cfg[k]||'')
  const replaceDb=next.STORE!==db.kind||(next.STORE==='postgres'&&changed('DATABASE_URL'))
  const replacePort=changed('PUBLIC_PORT')
  const replaceDiscord=replaceDb||configKeys.some(k=>k.startsWith('DISCORD_')&&changed(k))
  const replaceTelegram=replaceDb||configKeys.some(k=>k.startsWith('TELEGRAM_')&&changed(k))
  let candidate,listener
  saving=true
  try{
   // Check resources first. Keep the running service and .env intact on failure.
   if(replaceDb){
    try{
     candidate=await openStore(next.STORE,next.DATABASE_URL)
     await candidate.forms()
    }catch{fail('Não foi possível abrir o banco. Confira a conexão e as permissões.',422)}
   }
   if(replacePort&&next.PUBLIC_PORT){
    try{listener=await listenForms(Number(next.PUBLIC_PORT),cfg.PUBLIC_HOST||'127.0.0.1')}
    catch{fail('Porta pública indisponível.',409)}
   }
   if(closing||readEnvConfig().raw!==existing)fail('A configuração mudou. Atualize e tente novamente.',409)
   const keys=Object.keys(changes)
   const kept=existing.split(/\r?\n/).filter(line=>!keys.some(k=>new RegExp('^\\s*(?:export\\s+)?'+k+'\\s*=').test(line)))
   const output=[kept.join('\n').trimEnd(),...keys.map(k=>k+'="'+changes[k]+'"')].join('\n').trimStart()+'\n'
   const temp=envFile+'.'+randomUUID()
   try{fs.writeFileSync(temp,output,{mode:0o600,flag:'wx'});fs.renameSync(temp,envFile)}finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}

   const previous=db,wasCustom=Boolean(cfg.PUBLIC_URL)
   applyConfig(next)
   if(candidate){db=candidate;candidate=null}
   if(replacePort){publicServer?.close();publicServer=listener;listener=null}
   if(replaceDiscord){void bot.close();bot=discord(db,{...cfg})}
   if(replaceTelegram){tg.close();tg=telegram(db,{config:{...cfg}})}
   if(replaceDb)void previous.close()
   if(!wasCustom&&cfg.PUBLIC_URL){tunnelWanted=false;tun.stop()}
   if(wasCustom&&!cfg.PUBLIC_URL&&autoTunnel){tunnelWanted=true;void ensureTunnelIfAuto()}
   if(replaceDb&&tun.status().url&&!cfg.PUBLIC_URL){
    try{await db.syncTunnelUrls(tun.status().url)}catch{console.warn('Falha ao atualizar URLs do túnel.')}
   }
  }finally{
   saving=false
   listener?.close()
   if(candidate)await candidate.close()
  }
  const after=readEnvConfig()
  res.json({ok:true,_saved:{DATABASE_URL:maskDbUrl(after.get('DATABASE_URL')),DISCORD_TOKEN:Boolean(after.get('DISCORD_TOKEN')),TELEGRAM_TOKEN:Boolean(after.get('TELEGRAM_TOKEN'))}})
 })
 admin.post('/api/pair',async(req,res)=>res.json(await link.start()))
 admin.post('/api/stop',(req,res)=>{link.stop();res.json({ok:true})})
 admin.get('/api/update',(req,res)=>res.json(upd.status()))
 admin.post('/api/update/check',limit(10),async(req,res)=>res.json(await upd.check()))
 admin.post('/api/update/install',limit(3),async(req,res)=>res.json(await upd.install()))
 // The tunnel always targets its own loopback listener. Changing PUBLIC_PORT
 // or switching databases must not restart cloudflared or change its URL.
 function listenForms(port,host){
  const formsOnly=base()
  intake(formsOnly,tunnelClientIp);finish(formsOnly)
  return listen(formsOnly,port,host)
 }
 let opening
 async function tunnelPort(){
  if(!tunnelServer){
   opening??=listenForms(0,'127.0.0.1').finally(()=>{opening=null})
   tunnelServer=await opening
  }
  if(closing){tunnelServer.close();fail('Servidor encerrado.',503)}
  return tunnelServer.address().port
 }
 async function ensureTunnelIfAuto(){
  if(!tunnelWanted||tun.status().url)return
  try{const port=await tunnelPort();if(tunnelWanted)await tun.ensure(port)}catch{}
 }
 for(const a of [admin,phone]){
  a.get('/api/ai', (req,res)=>res.json(aiSettings()))
  a.post('/api/ai',limit(15),(req,res)=>res.json(saveAI(req.body)))
  a.post('/api/ai/test',limit(5),async(req,res)=>res.json(await testAI(req.body)))
  a.post('/api/ai/draft',limit(5),async(req,res)=>res.json(await draftAI(req.body?.prompt)))
  a.get('/api/tunnel',(req,res)=>res.json(tunnelStatus()))
  a.post('/api/tunnel/start',limit(6),async(req,res)=>{tunnelWanted=true;const p=await tunnelPort();res.json(tunnelWanted?await tun.start(p):tun.status())})
  a.post('/api/tunnel/stop',limit(10),(req,res)=>{tunnelWanted=false;res.json(tun.stop())})
  a.get('/api/overview',async(req,res)=>{const current=db;const [forms,urls]=await Promise.all([current.forms(),current.urls()]);res.json({forms,urls,store:current.kind,discord:bot.status,telegram:tg.status,mobile:link.status(),publicUrl:activePublicUrl(),tunnel:tunnelStatus(),ai:aiSettings().active,update:upd.status(),...(a===admin?{envFile,mcp:cfg.FORMIGA_MCP_SCRIPT||fileURLToPath(new URL('./mcp.js',import.meta.url))}:{})})})
  a.post('/api/forms',async(req,res)=>{await ensureTunnelIfAuto();res.json(await db.save(req.body))})
  a.put('/api/forms/:id',async(req,res)=>res.json(await db.save(req.body,req.params.id)))
  a.get('/api/urls',async(req,res)=>res.json(await db.urls(String(req.query.formId||''))))
  a.post('/api/urls',limit(60),async(req,res)=>{await ensureTunnelIfAuto();res.status(201).json(await db.createUrl(String(req.body?.formId||''),activePublicUrl(),String(req.body?.slug||'')))})
  a.post('/api/urls/delete',limit(60),async(req,res)=>res.json(await db.deleteUrl(String(req.body?.slug||''))))
  a.get('/api/responses',async(req,res)=>res.json(await db.responses(String(req.query.id||''),req.query.limit,req.query.offset)))
 }
 phone.post('/api/submit/:id',limit(60),async(req,res)=>{
  await submit(req.params.id,req.body,'android')
  res.json({ok:true})
 })
 finish(admin);finish(phone)
 async function close(){
  if(closing)return
  closing=true;tunnelWanted=false
  tun.close();upd.close();link.stop();void bot.close();tg.close()
  for(const s of [adminServer,publicServer,tunnelServer]){s?.close();s?.closeAllConnections()}
  await db.close()
 }
 try{
  adminServer=await listen(admin,localPort,'127.0.0.1')
  if(cfg.PUBLIC_PORT)publicServer=await listenForms(Number(cfg.PUBLIC_PORT),cfg.PUBLIC_HOST||'127.0.0.1')
  if(tunnelWanted)void ensureTunnelIfAuto()
 }catch(e){await close();throw e}
 return {origin,publicUrl:activePublicUrl,tunnel:tun,keepRunning:()=>tunnelWanted||Boolean(publicServer&&cfg.PUBLIC_URL),close}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {origin}=await start()
 console.log('Formiga MCP • '+origin)
}
