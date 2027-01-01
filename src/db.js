import {home,cfg} from './config.js'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs'
import lockfile from 'proper-lockfile'
import {z} from 'zod'
export const fail=(message,status=400)=>{throw Object.assign(new Error(message),{publicMessage:message,status})}
const label=z.string().trim().min(1).max(240)
const field=z.object({label,type:z.enum(['text','email','choice','long','number']),options:z.array(z.string().trim().min(1).max(80)).max(16).default([]),required:z.boolean().default(true)})
export const formSchema=z.object({title:label.max(90),description:z.string().trim().max(300).default(''),active:z.boolean(),theme:z.enum(['light','dark','system']).default('system'),questions:z.array(field).min(1).max(30)})
.refine(f=>f.questions.every(q=>q.type!=='choice'||(q.options.length>=2&&new Set(q.options).size===q.options.length)))
export function validateForm(input){
 const r=formSchema.safeParse(input)
 if(!r.success)fail('Confira o título, as perguntas e as opções. Use pelo menos duas opções diferentes por escolha.')
 return r.data
}
export function validateAnswer(q,value){
 if(typeof value!=='string')fail('Resposta inválida.')
 const v=value.trim()
 if(!v&&!q.required)return ''
 if(!v||v.length>(q.type==='long'?3000:300))fail('Preencha a resposta dentro do limite.')
 if(q.type==='email'&&!z.email().safeParse(v).success)fail('Digite um e-mail válido.')
 if(q.type==='number'&&!/^[+-]?\d+([.,]\d+)?$/.test(v))fail('Digite um número válido.')
 if(q.type==='choice'&&!q.options.includes(v))fail('Selecione uma das opções.')
 return v
}
export async function openStore(kind=cfg.STORE||'sqlite'){
 let query,close=async()=>{},file
 if(kind==='json'){
  file=path.join(home,'dados.json')
  try{fs.writeFileSync(file,'{"forms":[],"responses":[]}',{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
 }else{
  if(kind==='sqlite'){
   const {DatabaseSync}=await import('node:sqlite')
   const dbPath=path.join(home,'formiga.sqlite')
   const fd=fs.openSync(dbPath,'a',0o600);fs.closeSync(fd)
   if(process.platform!=='win32')fs.chmodSync(dbPath,0o600)
   const db=new DatabaseSync(dbPath)
   db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;')
   query=async(sql,args=[])=>db.prepare(sql.replace(/\$\d+/g,'?')).all(...args)
   close=()=>db.close()
  }else if(kind==='postgres'){
   const {default:pg}=await import('pg')
   const url=new URL(cfg.DATABASE_URL)
   if(!['postgres:','postgresql:'].includes(url.protocol))fail('DATABASE_URL inválida.')
   for(const k of [...url.searchParams.keys()])if(/^ssl/i.test(k))url.searchParams.delete(k)
   const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)
   const ssl=local&&cfg.PG_TLS==='off'?false:{rejectUnauthorized:true,...(cfg.PG_CA_FILE?{ca:fs.readFileSync(cfg.PG_CA_FILE,'utf8')}:{})}
   const pool=new pg.Pool({connectionString:url.href,ssl,connectionTimeoutMillis:8000,max:5})
   pool.on('error',()=>console.error('Conexão com Postgres interrompida.'))
   query=async(sql,args)=>(await pool.query(sql,args)).rows
   close=()=>pool.end()
  }else fail('STORE deve ser sqlite, json ou postgres.')
  await query('CREATE TABLE IF NOT EXISTS formiga_forms(id TEXT PRIMARY KEY, stamp TEXT NOT NULL, body TEXT NOT NULL)')
  await query('CREATE TABLE IF NOT EXISTS formiga_responses(id TEXT PRIMARY KEY, form_id TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL)')
  await query('CREATE INDEX IF NOT EXISTS formiga_by_form ON formiga_responses(form_id,stamp)')
 }
 async function data(fn,write=false){
  const release=await lockfile.lock(file,{retries:{retries:20,minTimeout:20,maxTimeout:150}})
  try{
   const obj=JSON.parse(fs.readFileSync(file,'utf8'))
   const res=fn(obj)
   if(write){
    const tmp=file+'.'+randomUUID()
    fs.writeFileSync(tmp,JSON.stringify(obj,null,2),{mode:0o600})
    fs.renameSync(tmp,file)
   }
   return res
  }finally{await release()}
 }
 const forms=async()=>file?data(d=>d.forms.map(f=>({...f,count:d.responses.filter(r=>r.formId===f.id).length}))):
 (await query('SELECT body,(SELECT count(*) FROM formiga_responses r WHERE r.form_id=f.id) AS total FROM formiga_forms f ORDER BY stamp DESC')).map(r=>({...JSON.parse(r.body),count:Number(r.total)}))
 const get=async id=>{
  if(file)return data(d=>d.forms.find(f=>f.id===id))
  const [r]=await query('SELECT body FROM formiga_forms WHERE id=$1',[id])
  return r&&JSON.parse(r.body)
 }
 async function save(input,id){
  const form={...validateForm(input),id:id||randomUUID(),updated:new Date().toISOString(),revision:randomUUID()}
  if(id&&!(await get(id)))fail('Formulário inexistente.',404)
  if(file)await data(d=>{d.forms=[form,...d.forms.filter(f=>f.id!==form.id)]},true)
  else await query('INSERT INTO formiga_forms VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,body=excluded.body',[form.id,form.updated,JSON.stringify(form)])
  return form
 }
 async function submit(id,input,source='web'){
  if(!input||typeof input!=='object'||Array.isArray(input))fail('Respostas inválidas.')
  const {answers,revision}=input
  const f=await get(id)
  if(!f?.active)fail('Este formulário está fechado.',404)
  if(f.revision!==revision)fail('O formulário mudou. Recarregue para responder.',409)
  if(!Array.isArray(answers)||answers.length!==f.questions.length)fail('Respostas incompletas.')
  const row={id:randomUUID(),formId:id,title:f.title,source,created:new Date().toISOString(),answers:f.questions.map((q,i)=>({question:q.label,value:validateAnswer(q,answers[i])}))}
  if(file)await data(d=>d.responses.unshift(row),true)
  else await query('INSERT INTO formiga_responses VALUES($1,$2,$3,$4)',[row.id,id,row.created,JSON.stringify(row)])
  return row
 }
 async function responses(id='',limit=50,offset=0){
  limit=Math.max(1,Math.min(100,Math.floor(Number(limit)||50)))
  offset=Math.min(1e8,Math.max(0,Math.floor(Number(offset)||0)))
  if(file)return data(d=>d.responses.filter(r=>!id||r.formId===id).slice(offset,offset+limit))
  return (await query('SELECT body FROM formiga_responses '+(id?'WHERE form_id=$1 ':'')+'ORDER BY stamp DESC,id DESC LIMIT '+limit+' OFFSET '+offset,id?[id]:[])).map(r=>JSON.parse(r.body))
 }
 return {forms,get,save,submit,responses,kind,close}
}
