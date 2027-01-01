import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {updater,compareVersions,parseChecksums} from '../src/updater.js'

function mockResponse(body,status=200,headers={}){
 const buf=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body))
 const map=new Map(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),String(v)]))
 if(!map.has('content-length'))map.set('content-length',String(buf.length))
 return {
  ok:status>=200&&status<300,
  status,
  headers:{get:k=>map.get(k.toLowerCase())??null},
  json:async()=>JSON.parse(buf.toString('utf8')),
  text:async()=>buf.toString('utf8'),
  body:(async function*(){yield buf})()
 }
}

test('Updater: version comparison, checksum parsing, SHA-256 enforcement and atomic AppImage update',async()=>{
 assert.equal(compareVersions('0.5.0','0.4.0'),1)
 assert.equal(compareVersions('0.4.0','0.4.0'),0)
 assert.equal(compareVersions('0.3.9','0.4.0'),-1)
 const sums=parseChecksums('a'.repeat(64)+'  Formiga-MCP-0.5.0-x86_64.AppImage\n')
 assert.equal(sums.get('Formiga-MCP-0.5.0-x86_64.AppImage'),'a'.repeat(64))

 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-upd-'))
 try{
  const appImage=path.join(dir,'Formiga-MCP.AppImage')
  fs.writeFileSync(appImage,'old-binary')
  const newPayload=Buffer.from('new-verified-appimage-binary')
  const validHash=createHash('sha256').update(newPayload).digest('hex')

  const release={
   tag_name:'v0.5.0',
   draft:false,
   prerelease:false,
   html_url:'https://github.com/resenhadev123321/formiga-mcp/releases/tag/v0.5.0',
   body:'Release notes',
   assets:[
    {name:'Formiga-MCP-0.5.0-x86_64.AppImage',browser_download_url:'https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.5.0/Formiga-MCP-0.5.0-x86_64.AppImage'},
    {name:'SHA256SUMS-0.5.0.txt',browser_download_url:'https://github.com/resenhadev123321/formiga-mcp/releases/download/v0.5.0/SHA256SUMS-0.5.0.txt'}
   ]
  }

  let tampered=false,restarted=false
  const request=async url=>{
   if(url.endsWith('/releases/latest'))return mockResponse(release)
   if(url.endsWith('SHA256SUMS-0.5.0.txt'))return mockResponse(validHash+'  Formiga-MCP-0.5.0-x86_64.AppImage\n')
   if(url.endsWith('.AppImage'))return mockResponse(tampered?Buffer.from('evil-tampered-bytes'):newPayload)
   return mockResponse('not found',404)
  }

  const u=updater({currentVersion:'0.4.0',platform:'linux',arch:'x64',appImage,updatesDir:path.join(dir,'updates'),autoCheck:false,request,onRestart:()=>{restarted=true}})
  const st=await u.check()
  assert.equal(st.available,true)
  assert.equal(st.latest,'0.5.0')
  assert.equal(st.canAutoInstall,true)

  // Tampered payload MUST be rejected and original binary untouched
  tampered=true
  await assert.rejects(u.install(),/SHA-256/)
  assert.equal(fs.readFileSync(appImage,'utf8'),'old-binary')
  assert.equal(restarted,false)

  // Valid payload MUST replace AppImage atomically and trigger restart
  tampered=false
  const res=await u.install()
  assert.equal(res.status,'ready')
  assert.equal(res.restarting,true)
  assert.equal(restarted,true)
  assert.deepEqual(fs.readFileSync(appImage),newPayload)
  u.close()
 }finally{
  fs.rmSync(dir,{recursive:true,force:true})
 }
})

test('Updater: blocks redirects to untrusted hosts',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-upd-sec-'))
 try{
  const request=async url=>{
   if(url.endsWith('/releases/latest'))return mockResponse('',302,{location:'https://evil.example.com/fake-release'})
   return mockResponse('should not be reached',200)
  }
  const u=updater({currentVersion:'0.4.0',updatesDir:dir,autoCheck:false,request})
  const st=await u.check()
  assert.equal(st.status,'error')
  assert.match(st.error,/não autorizado/i)
  u.close()
 }finally{
  fs.rmSync(dir,{recursive:true,force:true})
 }
})

test('Updater rejects wrong architecture, clears stale release after failed check and handles Windows launcher failure',async()=>{
 const {EventEmitter}=await import('node:events')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'formiga-upd-win-'))
 try{
  const exe=path.join(dir,'Formiga.exe'),updatesDir=path.join(dir,'updates')
  fs.writeFileSync(exe,'original')
  const version='9.0.0',name='Formiga-MCP-'+version+'-x64.exe',payload=Buffer.from('verified bytes')
  const hash=createHash('sha256').update(payload).digest('hex')
  const base='https://github.com/resenhadev123321/formiga-mcp/releases/download/v'+version+'/'
  const sum='SHA256SUMS-'+version+'.txt'
  let invalid=false
  const request=async url=>{
   if(url.endsWith('/releases/latest'))return invalid?mockResponse('',503):mockResponse({tag_name:'v'+version,assets:[
    {name:'Formiga-MCP-'+version+'-arm64.exe',browser_download_url:base+'wrong.exe'},
    {name,browser_download_url:base+name},{name:sum,browser_download_url:base+sum}
   ]})
   if(url.endsWith(sum))return mockResponse(hash+'  '+name)
   if(url.endsWith(name))return mockResponse(payload)
   throw Error('unexpected asset')
  }
  let exited=false
  const u=updater({currentVersion:'0.7.0',platform:'win32',arch:'x64',portableExe:exe,updatesDir,request,autoCheck:false,onExit:()=>{exited=true},spawn:()=>{
   const child=new EventEmitter();queueMicrotask(()=>child.emit('error',Error('not installed')));return child
  }})
  assert.equal((await u.check()).assetName,name)
  await assert.rejects(u.install(),/instalador do Windows/)
  assert.equal(exited,false)
  assert.equal(fs.readFileSync(exe,'utf8'),'original')
  assert.deepEqual(fs.readdirSync(dir).sort(),['Formiga.exe','updates'])
  assert.deepEqual(fs.readdirSync(updatesDir),[])
  invalid=true
  assert.equal((await u.check()).available,false)
  await assert.rejects(u.install(),/GitHub/)
  u.close()
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
