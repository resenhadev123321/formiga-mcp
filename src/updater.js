import fs from 'node:fs'
import path from 'node:path'
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto'
import {spawn} from 'node:child_process'
import {cfg,home} from './config.js'
import {fail} from './db.js'

const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'))
const ALLOWED_HOSTS=new Set(['api.github.com','github.com','objects.githubusercontent.com','release-assets.githubusercontent.com'])
const MAX_DOWNLOAD_BYTES=250*1024*1024

export function parseVersion(raw){
 const m=String(raw||'').trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/)
 return m?[Number(m[1]),Number(m[2]),Number(m[3])]:null
}

export function compareVersions(a,b){
 const va=parseVersion(a),vb=parseVersion(b)
 if(!va||!vb)return 0
 for(let i=0;i<3;i++)if(va[i]!==vb[i])return va[i]>vb[i]?1:-1
 return 0
}

function assertAllowedUrl(raw){
 let u
 try{u=new URL(raw)}catch{fail('URL de atualização inválida.',502)}
 if(u.protocol!=='https:'||!ALLOWED_HOSTS.has(u.hostname)||u.username||u.password)fail('Host de atualização não autorizado.',502)
 return u.href
}

async function safeFetch(url,request,headers={},maxRedirects=5){
 let current=assertAllowedUrl(url)
 for(let i=0;i<=maxRedirects;i++){
  const res=await request(current,{method:'GET',headers:{'User-Agent':'Formiga-MCP/'+pkg.version,...headers},redirect:'manual',signal:AbortSignal.timeout(120000)})
  if([301,302,303,307,308].includes(res.status)){
   const loc=res.headers.get('location')
   if(!loc)fail('Redirecionamento inválido na atualização.',502)
   current=assertAllowedUrl(new URL(loc,current).href)
   continue
  }
  return res
 }
 fail('Excesso de redirecionamentos na atualização.',502)
}

export function parseChecksums(text){
 const map=new Map()
 for(const line of String(text||'').split(/\r?\n/)){
  const m=line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/)
  if(m)map.set(m[2].trim(),m[1].toLowerCase())
 }
 return map
}

function selectAsset(assets,platform,arch,tag){
 if(!Array.isArray(assets)||arch!=='x64')return null
 const filename=platform==='linux'?'Formiga-MCP-'+tag+'-x86_64.AppImage':platform==='win32'?'Formiga-MCP-'+tag+'-x64.exe':null
 if(filename)return assets.find(a=>a?.name===filename)||null
 return null
}

function selectChecksumAsset(assets,tag){
 if(!Array.isArray(assets))return null
 return assets.find(a=>a?.name==='SHA256SUMS-'+tag+'.txt')||assets.find(a=>a?.name==='SHA256SUMS.txt')||null
}

export function updater(options={}){
 const repo=String(options.repo||pkg.repository||'resenhadev123321/formiga-mcp').trim()
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))throw Error('Repositório GitHub inválido.')
 const currentVersion=options.currentVersion||pkg.version
 const request=options.request||fetch
 const spawnFn=options.spawn||spawn
 const platform=options.platform||process.platform
 const arch=options.arch||process.arch
 const updatesDir=options.updatesDir||path.join(home,'updates')
 const appImage=options.appImage??process.env.APPIMAGE??''
 const portableExe=options.portableExe??process.env.PORTABLE_EXECUTABLE_FILE??''
 const onRestart=options.onRestart||null
 const onExit=options.onExit||onRestart||null
 const enabled=options.enabled??(cfg.AUTO_UPDATE!=='off')

 const state={
  enabled,
  repo,
  current:currentVersion,
  latest:null,
  available:false,
  status:enabled?'idle':'disabled',
  releaseUrl:'https://github.com/'+repo+'/releases',
  notes:'',
  assetName:'',
  assetUrl:'',
  checksumUrl:'',
  checkedAt:null,
  savedPath:'',
  error:''
 }

 let busy=false,initialTimer=null,intervalTimer=null

 function snapshot(){
  return {
   enabled:state.enabled,
   repo:state.repo,
   current:state.current,
   latest:state.latest,
   available:state.available,
   status:state.status,
   releaseUrl:state.releaseUrl,
   notes:state.notes,
   assetName:state.assetName,
   checkedAt:state.checkedAt,
   savedPath:state.savedPath,
   error:state.error,
   canAutoInstall:Boolean((platform==='linux'&&appImage)||(platform==='win32'&&portableExe))
  }
 }

 async function check(){
  if(busy)return snapshot()
  busy=true
  state.status='checking'
  state.error=''
  try{
   const res=await safeFetch('https://api.github.com/repos/'+repo+'/releases/latest',request,{Accept:'application/vnd.github+json'})
   if(!res.ok)fail('Não foi possível consultar o GitHub (HTTP '+res.status+').',502)
   const rel=await res.json()
   if(rel.draft||rel.prerelease)fail('Nenhuma versão estável encontrada.',404)
   const tag=String(rel.tag_name||'').replace(/^v/i,'')
   if(!parseVersion(tag))fail('Versão inválida recebida do GitHub.',502)
   const asset=selectAsset(rel.assets,platform,arch,tag)
   const checksum=selectChecksumAsset(rel.assets,tag)
   state.latest=tag
   state.available=compareVersions(tag,state.current)>0
   state.releaseUrl=typeof rel.html_url==='string'&&rel.html_url.startsWith('https://github.com/'+repo+'/')?rel.html_url:'https://github.com/'+repo+'/releases/tag/v'+tag
   state.notes=String(rel.body||'').slice(0,2000)
   state.assetName=asset?.name||''
   state.assetUrl=asset?.browser_download_url||''
   state.checksumUrl=checksum?.browser_download_url||''
   state.checkedAt=new Date().toISOString()
   state.status=state.available?'available':'up-to-date'
   return snapshot()
  }catch(e){
   state.latest=null;state.available=false;state.assetName='';state.assetUrl='';state.checksumUrl=''
   state.status='error'
   state.error=e.publicMessage||'Falha ao verificar atualizações no GitHub.'
   return snapshot()
  }finally{
   busy=false
  }
 }

 async function install(){
  if(busy)fail('Atualização em andamento.',409)
  if(!state.available||!state.latest)await check()
  if(busy)fail('Atualização em andamento.',409)
  if(state.status==='error'&&!state.available)fail(state.error,502)
  if(!state.available)fail('Você já está na versão mais recente.')
  if(!state.assetUrl||!state.assetName)fail('Nenhum instalador compatível encontrado nesta release.',404)
  if(!state.checksumUrl)fail('Arquivo SHA256SUMS ausente na release. Atualização cancelada por segurança.',502)
  busy=true
  state.status='downloading'
  state.error=''
  let tmpFile=''
  try{
   const sumRes=await safeFetch(state.checksumUrl,request)
   if(!sumRes.ok)fail('Falha ao baixar SHA256SUMS da release.',502)
   const sumText=await sumRes.text()
   if(sumText.length>1024*1024)fail('Arquivo SHA256SUMS muito grande.',502)
   const sums=parseChecksums(sumText)
   const expectedHex=sums.get(state.assetName)
   if(!expectedHex)fail('Checksum SHA-256 não encontrado para '+state.assetName+'. Atualização cancelada.',502)

   const binRes=await safeFetch(state.assetUrl,request)
   if(!binRes.ok||!binRes.body)fail('Falha ao baixar atualização do GitHub.',502)
   const contentLength=Number(binRes.headers.get('content-length')||0)
   if(contentLength>MAX_DOWNLOAD_BYTES)fail('Arquivo de atualização excede o limite permitido.',502)

   fs.mkdirSync(updatesDir,{recursive:true,mode:0o700})
   const targetDir=(platform==='linux'&&appImage)?path.dirname(appImage):(platform==='win32'&&portableExe)?path.dirname(portableExe):updatesDir
   tmpFile=path.join(targetDir,'.formiga-update-'+randomUUID()+'.tmp')

   const hash=createHash('sha256')
   const fd=fs.openSync(tmpFile,'wx',0o600)
   let written=0
   try{
    for await (const chunk of binRes.body){
     const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk)
     written+=buf.length
     if(written>MAX_DOWNLOAD_BYTES)fail('Arquivo de atualização excede o limite permitido.',502)
     hash.update(buf)
     fs.writeSync(fd,buf)
    }
   }finally{
    fs.closeSync(fd)
   }

   const actualHex=hash.digest('hex')
   const ok=timingSafeEqual(Buffer.from(actualHex,'hex'),Buffer.from(expectedHex,'hex'))
   if(!ok)fail('Verificação SHA-256 falhou! Arquivo corrompido ou adulterado.',502)

   if(platform==='linux'&&appImage){
    fs.chmodSync(tmpFile,0o755)
    fs.renameSync(tmpFile,appImage)
    tmpFile=''
    state.status='ready'
    state.available=false
    state.savedPath=appImage
    if(onRestart)onRestart()
    return {...snapshot(),restarting:Boolean(onRestart)}
   }

   if(platform==='win32'&&portableExe){
    const staged=portableExe+'.'+randomUUID()+'.new'
    fs.renameSync(tmpFile,staged)
    tmpFile=''
    const script=path.join(updatesDir,'apply-update-'+randomUUID()+'.ps1')
    const ps=[
     'param([int]$TargetPid,[string]$Src,[string]$Dst)',
     'try { Wait-Process -Id $TargetPid -Timeout 30 -ErrorAction SilentlyContinue } catch {}',
     'Start-Sleep -Milliseconds 500',
     'try { Move-Item -LiteralPath $Src -Destination $Dst -Force -ErrorAction Stop; Start-Process -FilePath $Dst -ErrorAction Stop } catch { exit 1 } finally { Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue }'
    ].join('\r\n')
    try{
     fs.writeFileSync(script,ps,{flag:'wx',mode:0o600})
     const child=spawnFn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',script,String(process.pid),staged,portableExe],{detached:true,stdio:'ignore'})
     await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject)})
     child.unref()
    }catch{
     fs.rmSync(staged,{force:true});fs.rmSync(script,{force:true})
     fail('Não foi possível iniciar o instalador do Windows.',502)
    }
    state.status='ready'
    state.available=false
    state.savedPath=portableExe
    if(onExit)onExit()
    return {...snapshot(),restarting:Boolean(onExit)}
   }

   const dest=path.join(updatesDir,path.basename(state.assetName))
   if(platform!=='win32')fs.chmodSync(tmpFile,0o755)
   fs.renameSync(tmpFile,dest)
   tmpFile=''
   state.status='ready'
   state.available=false
   state.savedPath=dest
   return {...snapshot(),restarting:false}
  }catch(e){
   state.status='error'
   state.error=e.publicMessage||'Não foi possível instalar a atualização.'
   throw e
  }finally{
   if(tmpFile&&fs.existsSync(tmpFile))try{fs.unlinkSync(tmpFile)}catch{}
   busy=false
  }
 }

 if(enabled&&options.autoCheck!==false){
  initialTimer=setTimeout(()=>{void check()},5000)
  initialTimer.unref()
  intervalTimer=setInterval(()=>{void check()},6*3600000)
  intervalTimer.unref()
 }

 function close(){
  if(initialTimer)clearTimeout(initialTimer)
  if(intervalTimer)clearInterval(intervalTimer)
 }

 return {status:snapshot,check,install,close}
}
