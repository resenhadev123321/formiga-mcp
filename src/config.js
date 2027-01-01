import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import dotenv from 'dotenv'
export const home=path.resolve(process.env.FORMIGA_HOME||path.join(os.homedir(),'.formiga-mcp'))
fs.mkdirSync(home,{recursive:true,mode:0o700})
export const envFile=path.join(home,'.env')
if(process.platform!=='win32'){fs.chmodSync(home,0o700);if(fs.existsSync(envFile))fs.chmodSync(envFile,0o600)}
dotenv.config({path:envFile,quiet:true})
export const cfg={...process.env}
export const localPort=Number(cfg.PORT||4310)
export const origin='http://127.0.0.1:'+localPort
const publicOrigin=()=>(cfg.PUBLIC_URL||(cfg.PUBLIC_PORT?'http://127.0.0.1:'+cfg.PUBLIC_PORT:origin)).replace(/\/+$/,'')
export let publicUrl=publicOrigin()
export function applyConfig(values){
 Object.assign(cfg,values)
 publicUrl=publicOrigin()
}
