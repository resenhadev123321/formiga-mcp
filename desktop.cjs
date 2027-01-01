const {app,BrowserWindow,dialog,Menu,shell}=require('electron')
const path=require('node:path')
const ALLOWED_EXTERNAL='https://github.com/resenhadev123321/formiga-mcp/'
let svc,win
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>{win?.restore();win?.focus()})
 app.whenReady().then(async()=>{
  const {home,envFile}=await import('./src/config.js')
  const fs=require('node:fs')
  if(!fs.existsSync(envFile))fs.copyFileSync(path.join(__dirname,'.env.example'),envFile,fs.constants.COPYFILE_EXCL)
  if(process.platform!=='win32')fs.chmodSync(envFile,0o600)
  if(app.isPackaged){
   const target=path.join(home,'formiga-mcp.cjs')
   fs.copyFileSync(path.join(process.resourcesPath,'formiga-mcp.cjs'),target)
   process.env.FORMIGA_MCP_SCRIPT=target
  }
  svc=await (await import('./server.js')).start({
   onUpdateRestart:()=>setTimeout(()=>{app.relaunch();app.exit(0)},400),
   onUpdateExit:()=>setTimeout(()=>app.exit(0),400)
  })
  Menu.setApplicationMenu(null)
  win=new BrowserWindow({width:1340,height:890,minWidth:760,minHeight:590,backgroundColor:'#F6F3EA',icon:path.join(__dirname,'public','logo.webp'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}})
  win.webContents.setWindowOpenHandler(({url})=>{
   try{
    const u=new URL(url)
    const allowed=url.startsWith(ALLOWED_EXTERNAL)||
     (u.pathname.startsWith('/f/')&&(u.origin===svc.origin||u.origin===svc.publicUrl()||/^[a-z0-9-]+\.trycloudflare\.com$/i.test(u.hostname)))
    if(allowed&&['http:','https:'].includes(u.protocol))shell.openExternal(url)
   }catch{}
   return {action:'deny'}
  })
  win.webContents.on('will-navigate',(event,url)=>{try{if(new URL(url).origin!==svc.origin)event.preventDefault()}catch{event.preventDefault()}})
  win.webContents.session.setPermissionRequestHandler((_,p,cb)=>cb(false))
  await win.loadURL(svc.origin)
 }).catch(err=>{console.error(err.code||err.name);dialog.showErrorBox('Formiga MCP',err.code==='EADDRINUSE'?'Porta em uso. Feche outra instância ou ajuste PORT no .env.':'Confira o banco e o arquivo .env em ~/.formiga-mcp.');app.quit()})
 app.on('window-all-closed',()=>app.quit())
 app.on('before-quit',()=>svc?.close())
}
