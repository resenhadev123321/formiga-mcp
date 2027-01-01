import {fail} from './db.js'
import {isIP} from 'node:net'

export function validateCloudSettings(config){
 if(config.STORE!=='postgres'||!config.DATABASE_URL)fail('A hospedagem em nuvem exige PostgreSQL (Neon ou Supabase).')
 let url
 try{url=new URL(config.PUBLIC_URL)}catch{fail('Informe uma URL HTTPS do servidor na nuvem.')}
 const ip=url.hostname.replace(/^\[|\]$/g,'')
 const octets=isIP(ip)===4?ip.split('.').map(Number):null
 const privateIp=octets&&(octets[0]===10||octets[0]===127||octets[0]===0||octets[0]===169&&octets[1]===254||octets[0]===172&&octets[1]>=16&&octets[1]<=31||octets[0]===192&&octets[1]===168||octets[0]===100&&octets[1]>=64&&octets[1]<=127||octets[0]>=224)
 if(privateIp||url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!url.hostname.includes('.')||/(^|\.)(localhost|local|trycloudflare\.com)$/.test(url.hostname)||/^127\.|^0\./.test(url.hostname))fail('Informe uma URL HTTPS estável do servidor na nuvem, sem caminho.')
 return url.origin
}
