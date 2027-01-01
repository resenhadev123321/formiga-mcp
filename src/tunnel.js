import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {cfg,home} from './config.js'
import {fail} from './db.js'

const ALLOWED_HOSTS=new Set(['github.com','objects.githubusercontent.com','release-assets.githubusercontent.com'])
const MAX_BIN_BYTES=120*1024*1024
const URL_RE=/https:\/\/[a-z0-9-]{3,63}\.trycloudflare\.com(?=$|[\s|"'<>])/i

function downloadAsset(platform,arch){
 if(platform==='linux'&&arch==='x64')return {name:'cloudflared',url:'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64'}
 if(platform==='linux'&&arch==='arm64')return {name:'cloudflared',url:'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64'}
 if(platform==='win32'&&arch==='x64')return {name:'cloudflared.exe',url:'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe'}
 return null
}

function assertAllowedUrl(raw){
 let u
 try{u=new URL(raw)}catch{fail('URL inválida para baixar o cloudflared.',502)}
 if(u.protocol!=='https:'||!ALLOWED_HOSTS.has(u.hostname)||u.username||u.password)fail('Host não autorizado para download do cloudflared.',502)
 return u.href
}

async function safeFetch(url,request,signal,maxRedirects=5){
 let current=assertAllowedUrl(url)
 for(let i=0;i<=maxRedirects;i++){
  const res=await request(current,{method:'GET',headers:{'User-Agent':'Formiga-MCP-Tunnel'},redirect:'manual',signal:AbortSignal.any([signal,AbortSignal.timeout(120000)])})
  if([301,302,303,307,308].includes(res.status)){
   const loc=res.headers.get('location')
   if(!loc)fail('Redirecionamento inválido ao baixar cloudflared.',502)
   current=assertAllowedUrl(new URL(loc,current).href)
   continue
  }
  return res
 }
 fail('Excesso de redirecionamentos ao baixar cloudflared.',502)
}

function isExecutable(filePath){
 try{
  const st=fs.statSync(filePath)
  if(!st.isFile())return false
  if(process.platform!=='win32')fs.accessSync(filePath,fs.constants.X_OK)
  return true
 }catch{return false}
}

export function findCloudflared({platform=process.platform,binDir=path.join(home,'bin'),env=cfg}={}){
 const name=platform==='win32'?'cloudflared.exe':'cloudflared'
 const candidates=[]
 if(env.CLOUDFLARED_BIN)candidates.push(env.CLOUDFLARED_BIN)
 candidates.push(path.join(binDir,name))
 if(platform!=='win32'){
  const userHome=os.homedir()
  candidates.push(path.join(userHome,'bin',name),path.join(userHome,'.local','bin',name),'/usr/local/bin/'+name,'/usr/bin/'+name)
 }
 for(const dir of String(env.PATH||'').split(path.delimiter).filter(Boolean))candidates.push(path.join(dir,name))
 for(const p of candidates)if(isExecutable(p))return p
 return null
}

export function extractTunnelUrl(chunk){
 const m=String(chunk||'').match(URL_RE)
 return m?m[0].toLowerCase():''
}

export function cloudflareTunnel(options={}){
 const targetPort=Number(options.port||0)
 const platform=options.platform||process.platform
 const arch=options.arch||process.arch
 const binDir=options.binDir||path.join(home,'bin')
 const request=options.request||fetch
 const spawnFn=options.spawn||spawn
 const findBin=options.findBin||(()=>findCloudflared({platform,binDir}))
 const onUrl=options.onUrl||null
 const enabled=options.enabled??(cfg.AUTO_TUNNEL!=='off'&&!cfg.PUBLIC_URL)
 const connectTimeoutMs=options.connectTimeoutMs||25000

 const state={
  enabled,
  status:enabled?'idle':'disabled',
  url:'',
  error:'',
  startedAt:null
 }

 let child=null
 let pending=null
 let generation=0,retry,attempts=0,downloadController
 function reconnect(port,id){
  if(!options.reconnect||id!==generation||retry)return
  const delay=Math.min((options.retryMs||3000)*2**attempts++,60000)
  retry=setTimeout(()=>{
   retry=null
   if(id===generation)void ensure(port)
  },delay)
  retry.unref()
 }

 function snapshot(){
  return {
   enabled:state.enabled,
   status:state.status,
   url:state.url,
   error:state.error,
   startedAt:state.startedAt
  }
 }

 async function ensureBinary(signal){
  const existing=findBin()
  if(existing)return existing
  const asset=downloadAsset(platform,arch)
  if(!asset)fail('Plataforma sem suporte automático ao cloudflared. Instale manualmente e defina CLOUDFLARED_BIN.',500)
  state.status='downloading'
  state.error=''
  fs.mkdirSync(binDir,{recursive:true,mode:0o700})
  const dest=path.join(binDir,asset.name)
  const tmp=path.join(binDir,'.cloudflared-'+randomUUID()+'.tmp')
  try{
   const res=await safeFetch(asset.url,request,signal)
   signal.throwIfAborted()
   if(!res.ok||!res.body)fail('Falha ao baixar cloudflared (HTTP '+res.status+').',502)
   const len=Number(res.headers.get('content-length')||0)
   if(len>MAX_BIN_BYTES)fail('Binário do cloudflared excede o tamanho permitido.',502)
   const fd=fs.openSync(tmp,'wx',0o700)
   let written=0
   try{
    for await (const chunk of res.body){
     signal.throwIfAborted()
     const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk)
     written+=buf.length
     if(written>MAX_BIN_BYTES)fail('Binário do cloudflared excede o tamanho permitido.',502)
     fs.writeSync(fd,buf)
    }
   }finally{fs.closeSync(fd)}
   signal.throwIfAborted()
   if(!written||len>0&&!res.headers.get('content-encoding')&&len!==written)fail('Download incompleto do cloudflared.',502)
   if(platform!=='win32')fs.chmodSync(tmp,0o700)
   fs.renameSync(tmp,dest)
   return dest
  }catch(e){
   if(fs.existsSync(tmp))try{fs.unlinkSync(tmp)}catch{}
   throw e
  }
 }

 function stop(){
  generation++
  downloadController?.abort();downloadController=null
  state.enabled=false
  clearTimeout(retry);retry=null;attempts=0
  pending=null
  if(child){
   const proc=child
   child=null
   try{proc.kill('SIGTERM')}catch{}
   setTimeout(()=>{try{if(proc.exitCode===null&&proc.signalCode===null)proc.kill('SIGKILL')}catch{}},3000).unref()
  }
  state.url=''
  state.error=''
  state.startedAt=null
  state.status='stopped'
  return snapshot()
 }

 async function start(portOverride){
  const port=Number(portOverride||targetPort)
  if(!port||port<1||port>65535)fail('Porta pública inválida para o túnel Cloudflare.')
  if(child&&state.url&&state.status==='connected')return snapshot()
  if(pending)return pending

  clearTimeout(retry);retry=null
  const id=++generation
  state.enabled=true
  const controller=new AbortController()
  downloadController=controller
  pending=(async()=>{
   try{
    const bin=await ensureBinary(controller.signal)
    if(id!==generation)return snapshot()
    state.status='starting'
    state.error=''
    state.url=''

    const proc=spawnFn(bin,['tunnel','--no-autoupdate','--url','http://127.0.0.1:'+port],{
     stdio:['ignore','pipe','pipe'],
     windowsHide:true
    })
    child=proc

    const url=await new Promise((resolve,reject)=>{
     let settled=false
     const finish=(err,found)=>{
      if(settled)return
      settled=true
      clearTimeout(timer)
      if(err)reject(err)
      else resolve(found)
     }
     const timer=setTimeout(()=>finish(Object.assign(new Error('Tempo esgotado ao iniciar o túnel Cloudflare.'),{publicMessage:'Tempo esgotado ao iniciar o túnel Cloudflare.'})),connectTimeoutMs)
     timer.unref()

     const readStream=()=>{
      let tail=''
      return chunk=>{
       if(settled)return
       tail=(tail+chunk.toString('utf8')).slice(-8192)
       const found=extractTunnelUrl(tail)
       if(found)finish(null,found)
      }
     }
     proc.stdout?.on('data',readStream())
     proc.stderr?.on('data',readStream())
     proc.once('error',err=>finish(Object.assign(err,{publicMessage:'Não foi possível executar o cloudflared.'})))
     proc.once('exit',code=>{
      if(child!==proc||id!==generation){finish(null,'');return}
      child=null
      if(!settled)finish(Object.assign(new Error('cloudflared encerrou ('+code+').'),{publicMessage:'O túnel Cloudflare encerrou antes de conectar.'}))
      else{state.url='';state.status='stopped';state.startedAt=null;reconnect(port,id)}
     })
    })

    if(id!==generation||child!==proc)return snapshot()
    attempts=0
    state.url=url
    state.status='connected'
    state.startedAt=new Date().toISOString()
    if(onUrl)try{await onUrl(url)}catch{}
    return snapshot()
   }catch(e){
    if(id!==generation)return snapshot()
    if(child){const proc=child;child=null;try{proc.kill('SIGTERM')}catch{}}
    reconnect(port,id)
    state.url=''
    state.status='error'
    state.error=e.publicMessage||'Falha ao iniciar o túnel Cloudflare.'
    throw e
   }finally{
    if(id===generation){pending=null;downloadController=null;if(!child&&state.status==='stopped'&&state.enabled)reconnect(port,id)}
   }
  })()

  return pending
 }

 async function ensure(portOverride){
  if(state.url&&child&&state.status==='connected')return snapshot()
  try{return await start(portOverride)}catch{return snapshot()}
 }

 return {status:snapshot,start,stop,ensure,close:stop}
}
