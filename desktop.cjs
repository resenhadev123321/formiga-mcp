const {app,BrowserWindow,dialog,Menu,shell,Tray,nativeImage}=require('electron')
const path=require('node:path')
const ALLOWED_EXTERNAL='https://github.com/resenhadev123321/formiga-mcp/'
let svc,win,tray,quitting=false,quitReady=false
async function showPanel(){
  if(!svc||quitting)return
  if(win&&!win.isDestroyed()){
   if(win.isMinimized())win.restore()
   win.show()
   win.focus()
   return
  }
  win=new BrowserWindow({width:1340,height:890,minWidth:760,minHeight:590,backgroundColor:'#F6F3EA',icon:path.join(__dirname,'public','logo.webp'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}})
  win.once('closed',()=>{win=null})
  win.webContents.setWindowOpenHandler(({url})=>{
   try{
    const u=new URL(url)
    const allowed=url.startsWith(ALLOWED_EXTERNAL)||
     (u.pathname==='/health'&&u.origin===svc.publicUrl()&&u.protocol==='https:')||
     (u.pathname.startsWith('/f/')&&(u.origin===svc.origin||u.origin===svc.publicUrl()||/^[a-z0-9-]+\.trycloudflare\.com$/i.test(u.hostname)))
    if(allowed&&['http:','https:'].includes(u.protocol))shell.openExternal(url)
   }catch{}
   return {action:'deny'}
  })
  win.webContents.on('will-navigate',(event,url)=>{try{if(new URL(url).origin!==svc.origin)event.preventDefault()}catch{event.preventDefault()}})
  win.webContents.session.setPermissionRequestHandler((_,p,cb)=>cb(false))
  await win.loadURL(svc.origin)
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',showPanel)
 app.whenReady().then(async()=>{
  const {home,envFile,cfg}=await import('./src/config.js')
  const fs=require('node:fs')
  if(!fs.existsSync(envFile))fs.copyFileSync(path.join(__dirname,'.env.example'),envFile,fs.constants.COPYFILE_EXCL)
  if(process.platform!=='win32')fs.chmodSync(envFile,0o600)
  if(app.isPackaged){
   const target=path.join(home,'formiga-mcp.cjs')
   fs.copyFileSync(path.join(process.resourcesPath,'formiga-mcp.cjs'),target)
   cfg.FORMIGA_MCP_SCRIPT=target
  }
  svc=await (await import('./server.js')).start({
   onUpdateRestart:()=>setTimeout(()=>{app.relaunch();app.quit()},400),
   onUpdateExit:()=>setTimeout(()=>app.quit(),400)
  })
  Menu.setApplicationMenu(null)
  const icon=path.join(app.isPackaged?process.resourcesPath:path.join(__dirname,'build'),'icon.png')
  try{
   tray=new Tray(nativeImage.createFromPath(icon).resize({width:24,height:24}))
   tray.setToolTip('Formiga MCP')
   tray.setContextMenu(Menu.buildFromTemplate([
    {label:'Abrir Formiga MCP',click:showPanel},
    {type:'separator'},
    {label:'Encerrar Formiga MCP e parar o túnel',click:()=>app.quit()}
   ]))
   tray.on('click',showPanel)
  }catch{console.warn('Bandeja indisponível. Abra o Formiga MCP novamente para acessar o painel.')}
  app.on('activate',showPanel)
  await showPanel()
 }).catch(err=>{console.error(err.code||err.name);dialog.showErrorBox('Formiga MCP',err.code==='EADDRINUSE'?'Porta em uso. Feche outra instância ou ajuste PORT no .env.':'Confira o banco e o arquivo .env em ~/.formiga-mcp.');app.quit()})
 app.on('window-all-closed',()=>{if(!svc?.keepRunning())app.quit()})
 app.on('before-quit',event=>{
  if(quitReady)return
  event?.preventDefault?.()
  if(quitting)return
  quitting=true
  tray?.destroy()
  // Electron normally exits immediately. Let database writes and tunnel cleanup finish.
  Promise.resolve(svc?.close()).catch(()=>console.warn('Falha ao encerrar serviços.')).finally(()=>{
   quitReady=true
   if(event?.preventDefault)app.quit()
  })
 })
}
