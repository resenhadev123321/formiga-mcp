import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {once,EventEmitter} from 'node:events'
import {createRequire} from 'node:module'

test('Fechar o painel preserva o servidor. Bandeja e segunda instância reabrem o painel',async t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-tray-')
 Object.assign(process.env,{FORMIGA_HOME:dir,PORT:'14790',PUBLIC_PORT:'14791',PUBLIC_URL:'http://127.0.0.1:14791',STORE:'sqlite',AUTO_TUNNEL:'off',AUTO_UPDATE:'off',DISCORD_TOKEN:'',TELEGRAM_TOKEN:''})
 const require=createRequire(import.meta.url)
 const app=new EventEmitter()
 let tray,win,exits=0
 app.requestSingleInstanceLock=()=>true
 app.whenReady=async()=>{}
 app.quit=()=>{exits++;app.emit('before-quit')}
 class BrowserWindow extends EventEmitter{
  constructor(){
   super();win=this
   this.webContents=Object.assign(new EventEmitter(),{setWindowOpenHandler(){},session:{setPermissionRequestHandler(){}}})
  }
  loadURL(){app.emit('ready-window')}
  close(){this.emit('closed');app.emit('window-all-closed')}
 }
 class Tray extends EventEmitter{
  constructor(){super();tray=this}
  setToolTip(){}
  setContextMenu(menu){this.menu=menu}
  destroy(){this.destroyed=true}
 }
 const electron=require.resolve('electron')
 const original=require.cache[electron]
 require.cache[electron]={loaded:true,exports:{app,shell:{},BrowserWindow,Tray,nativeImage:{createFromPath:()=>({resize(){}})},Menu:{setApplicationMenu(){},buildFromTemplate:m=>m},dialog:{showErrorBox(){app.emit('error',Error('Falha ao abrir o painel'))}}}}
 t.after(()=>{
  if(!exits)app.quit()
  if(original)require.cache[electron]=original
  else delete require.cache[electron]
  fs.rmSync(dir,{recursive:true,force:true})
 })
 const ready=once(app,'ready-window')
 require('../desktop.cjs')
 await ready
 for(const reopen of [()=>app.emit('second-instance'),()=>tray.menu[0].click()]){
  const previous=win
  win.close()
  assert.equal(exits,0)
  assert.equal((await fetch('http://127.0.0.1:14790/api/session')).status,200)
  assert.equal((await fetch('http://127.0.0.1:14791/api/session')).status,404)
  reopen()
  assert.notEqual(previous,win)
 }
 tray.menu.at(-1).click()
 assert.equal(exits,1)
 assert.equal(tray.destroyed,true)
})
