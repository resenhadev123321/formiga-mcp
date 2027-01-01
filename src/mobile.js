import https from 'node:https'
import os from 'node:os'
import {randomBytes,timingSafeEqual,X509Certificate} from 'node:crypto'
import {cfg} from './config.js'
import {fail} from './db.js'
import QRCode from 'qrcode'
export const secret=()=>randomBytes(32).toString('hex')
function safeEq(a,b){
 if(typeof a!=='string'||typeof b!=='string')return false
 const ba=Buffer.from(a),bb=Buffer.from(b)
 return ba.length===bb.length&&timingSafeEqual(ba,bb)
}
export function mobile(app){
 let server,code,until=0,token,expires=0,pin,starting=false,attempts=0
 const port=Number(cfg.MOBILE_PORT||4312)
 const stop=()=>{
  code=token=null
  server?.close()
  server?.closeAllConnections()
  server=null
 }
 const timer=setInterval(()=>{if(server&&Date.now()>(token?expires:until))stop()},10000)
 timer.unref()
 app.post('/pair',(req,res)=>{
  if(++attempts>20)fail('Limite de tentativas. Gere outro código.',429)
  if(!code||Date.now()>until||!safeEq(req.body?.code,code))fail('Pareamento inválido ou expirado.',403)
  code=null
  token=secret()
  expires=Date.now()+12*3600000
  res.json({token})
 })
 app.use((req,res,next)=>{
  if(!token||Date.now()>expires||!safeEq(req.headers.authorization,'Bearer '+token))fail('Conecte novamente ao computador.',401)
  next()
 })
 async function start(){
  if(starting)fail('Aguarde o pareamento.')
  starting=true
  try{
   stop()
   const ips=Object.values(os.networkInterfaces()).flat().filter(i=>!i.internal&&i.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address)
   if(!ips.length)fail('Conecte o PC a uma rede local privada.')
   const {default:selfsigned}=await import('selfsigned')
   const keys=await selfsigned.generate([{name:'commonName',value:'Formiga MCP'}],{keySize:2048,algorithm:'sha256'})
   pin=new X509Certificate(keys.cert).fingerprint256.replaceAll(':','').toLowerCase()
   attempts=0
   code=secret()
   until=Date.now()+180000
   server=https.createServer({key:keys.private,cert:keys.cert,minVersion:'TLSv1.2',requestTimeout:30000,headersTimeout:10000},app)
   await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'0.0.0.0',resolve))
   return await Promise.all(ips.map(async ip=>{
    const value=[ip,port,pin,code].join(':')
    return {ip,value,qr:await QRCode.toDataURL(value,{width:300,margin:2})}
   }))
  }catch(e){stop();throw e}finally{starting=false}
 }
 return {start,stop,status:()=>token?'Conectado':server?'Aguardando':'Desligado'}
}
