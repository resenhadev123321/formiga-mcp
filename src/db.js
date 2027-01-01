import {home,cfg} from './config.js'
import {randomUUID,randomBytes} from 'node:crypto'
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
function normalizeSlug(raw){
 return String(raw??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
}
function makeSlug(title){
 const base=normalizeSlug(title).slice(0,48).replace(/-+$/,'')||'form'
 return base+'-'+randomBytes(3).toString('hex')
}
function validOrigin(raw){
 let u
 try{u=new URL(raw)}catch{fail('URL base inválida.')}
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=='/')fail('URL base inválida.')
 return u.origin
}
export const visibleTo=(form,platform)=>Boolean(form?.active&&!form.hiddenFrom?.includes(platform))
export async function openStore(kind=cfg.STORE||'sqlite',databaseUrl=cfg.DATABASE_URL){
 let query,sqlite,pool,close=async()=>{},file
 if(kind==='json'){
  file=path.join(home,'dados.json')
  try{fs.writeFileSync(file,'{"forms":[],"responses":[],"urls":[]}',{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
 }else{
  if(kind==='sqlite'){
   const {DatabaseSync}=await import('node:sqlite')
   const dbPath=path.join(home,'formiga.sqlite')
   const fd=fs.openSync(dbPath,'a',0o600);fs.closeSync(fd)
   if(process.platform!=='win32')fs.chmodSync(dbPath,0o600)
   const db=sqlite=new DatabaseSync(dbPath)
   db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;')
   query=async(sql,args=[])=>db.prepare(sql.replace(/\$\d+/g,'?')).all(...args)
   close=()=>db.close()
  }else if(kind==='postgres'){
   const {default:pg}=await import('pg')
   const url=new URL(databaseUrl)
   if(!['postgres:','postgresql:'].includes(url.protocol))fail('DATABASE_URL inválida.')
   for(const k of [...url.searchParams.keys()])if(/^ssl/i.test(k))url.searchParams.delete(k)
   const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)
   const ssl=local&&cfg.PG_TLS==='off'?false:{rejectUnauthorized:true,...(cfg.PG_CA_FILE?{ca:fs.readFileSync(cfg.PG_CA_FILE,'utf8')}:{})}
   pool=new pg.Pool({connectionString:url.href,ssl,connectionTimeoutMillis:8000,statement_timeout:30000,max:5})
   pool.on('error',()=>console.error('Conexão com Postgres interrompida.'))
   query=async(sql,args)=>(await pool.query(sql,args)).rows
   close=()=>pool.end()
  }else fail('STORE deve ser sqlite, json ou postgres.')
  try{
   await query('CREATE TABLE IF NOT EXISTS formiga_forms(id TEXT PRIMARY KEY, stamp TEXT NOT NULL, body TEXT NOT NULL)')
   await query('CREATE TABLE IF NOT EXISTS formiga_responses(id TEXT PRIMARY KEY, form_id TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL)')
   await query('CREATE INDEX IF NOT EXISTS formiga_by_form ON formiga_responses(form_id,stamp)')
   await query('CREATE TABLE IF NOT EXISTS formiga_urls(slug TEXT PRIMARY KEY, form_id TEXT NOT NULL, url TEXT NOT NULL, created TEXT NOT NULL)')
   await query('CREATE INDEX IF NOT EXISTS formiga_urls_by_form ON formiga_urls(form_id,created)')
  }catch(err){await close();throw err}
 }
 async function data(fn,write=false){
  const release=await lockfile.lock(file,{retries:{retries:20,minTimeout:20,maxTimeout:150}})
  try{
   const obj=JSON.parse(fs.readFileSync(file,'utf8'))
   const res=fn(obj)
   if(write){
    const tmp=file+'.'+randomUUID()
    try{fs.writeFileSync(tmp,JSON.stringify(obj,null,2),{flag:'wx',mode:0o600});fs.renameSync(tmp,file)}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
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
 async function updateForm(id,change){
  const update=old=>{
   if(!old)fail('Formulário inexistente.',404)
   return change(old)
  }
  if(file)return data(d=>{
   const next=update(d.forms.find(f=>f.id===id))
   d.forms=[next,...d.forms.filter(f=>f.id!==id)]
   return next
  },true)
  const [record]=await query('SELECT body FROM formiga_forms WHERE id=$1',[id])
  const next=update(record&&JSON.parse(record.body))
  const rows=await query('UPDATE formiga_forms SET stamp=$1,body=$2 WHERE id=$3 AND body=$4 RETURNING id',[next.updated,JSON.stringify(next),id,record.body])
  if(!rows.length)fail('Formulário alterado. Tente novamente.',409)
  return next
 }
 async function save(input,id){
  const form={...validateForm(input),id:id||randomUUID(),updated:new Date().toISOString(),revision:randomUUID()}
  if(id)return updateForm(id,old=>({...form,hiddenFrom:old.hiddenFrom||[]}))
  if(file)await data(d=>d.forms.unshift(form),true)
  else await query('INSERT INTO formiga_forms VALUES($1,$2,$3)',[form.id,form.updated,JSON.stringify(form)])
  return form
 }
 async function setVisibility(id,platform,show){
  if(!/^(discord|telegram)(:-?\d+)?$/.test(platform)||typeof show!=='boolean')fail('Visibilidade inválida.')
  return updateForm(id,old=>{
   const hidden=new Set(old.hiddenFrom)
   if(platform.includes(':')){
    if(show)hidden.add('show:'+platform)
    else hidden.delete('show:'+platform)
   }
   if(show)hidden.delete(platform)
   else hidden.add(platform)
   return {...old,hiddenFrom:[...hidden]}
  })
 }
 async function deleteForms(ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>!z.uuid().safeParse(id).success))fail('Selecione de 1 a 500 formulários.')
  const keys=[...new Set(ids)],selected=new Set(keys)
  const check=count=>{if(count!==keys.length)fail('A lista mudou. Atualize os formulários.',409)}
  if(file)return data(d=>{
   check(d.forms.filter(f=>selected.has(f.id)).length)
   d.forms=d.forms.filter(f=>!selected.has(f.id))
   d.responses=d.responses.filter(r=>!selected.has(r.formId))
   d.urls=(d.urls||[]).filter(u=>!selected.has(u.formId))
   return {count:keys.length}
  },true)
  const params=keys.map((_,i)=>sqlite?'?':'$'+(i+1)).join(',')
  const statements=['DELETE FROM formiga_responses WHERE form_id','DELETE FROM formiga_urls WHERE form_id','DELETE FROM formiga_forms WHERE id'].map(sql=>sql+' IN ('+params+')')
  if(sqlite){
   sqlite.exec('BEGIN IMMEDIATE')
   try{
    for(const sql of statements.slice(0,2))sqlite.prepare(sql).run(...keys)
    check(sqlite.prepare(statements[2]).run(...keys).changes)
    sqlite.exec('COMMIT')
   }catch(e){sqlite.exec('ROLLBACK');throw e}
  }else{
   const client=await pool.connect()
   try{
    await client.query('BEGIN')
    check((await client.query('SELECT id FROM formiga_forms WHERE id IN ('+params+') ORDER BY id FOR UPDATE',keys)).rowCount)
    for(const sql of statements)await client.query(sql,keys)
    await client.query('COMMIT')
   }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
  }
  return {count:keys.length}
 }
 async function urls(formId=''){
  if(file)return data(d=>(d.urls||[]).filter(u=>!formId||u.formId===formId))
  return (await query('SELECT slug,form_id,url,created FROM formiga_urls '+(formId?'WHERE form_id=$1 ':'')+'ORDER BY created DESC,slug ASC',formId?[formId]:[])).map(r=>({slug:r.slug,formId:r.form_id,url:r.url,created:r.created}))
 }
 async function resolveForm(idOrSlug){
  const direct=await get(idOrSlug)
  if(direct)return direct
  if(file){
   const u=await data(d=>(d.urls||[]).find(x=>x.slug===idOrSlug))
   return u&&await get(u.formId)
  }
  const [r]=await query('SELECT form_id FROM formiga_urls WHERE slug=$1',[idOrSlug])
  return r&&await get(r.form_id)
 }
 async function createUrl(formId,baseUrl,customSlug=''){
  const form=await get(formId)
  if(!form)fail('Formulário inexistente.',404)
  const cleanBase=validOrigin(baseUrl)
  let slug=''
  if(customSlug&&String(customSlug).trim()){
   slug=normalizeSlug(customSlug)
   if(slug.length<3||slug.length>64||!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(slug))fail('Use de 3 a 64 letras, números ou hífens para a URL.')
   if(await resolveForm(slug))fail('Essa URL já está em uso. Escolha outra.',409)
  }else{
   for(let i=0;i<5;i++){
    const candidate=makeSlug(form.title)
    if(!(await resolveForm(candidate))){slug=candidate;break}
   }
   if(!slug)fail('Não foi possível gerar uma URL única. Tente novamente.',500)
  }
  const row={slug,formId:form.id,url:cleanBase+'/f/'+slug,created:new Date().toISOString()}
  if(file){
   await data(d=>{
    if(!d.forms.some(f=>f.id===formId))fail('Formulário inexistente.',404)
    d.urls=d.urls||[]
    if(d.urls.some(u=>u.slug===slug))fail('Essa URL já está em uso. Escolha outra.',409)
    d.urls.unshift(row)
   },true)
  }else{
   try{
    const inserted=await query('INSERT INTO formiga_urls(slug,form_id,url,created) SELECT $1,$2,$3,$4 WHERE EXISTS(SELECT 1 FROM formiga_forms WHERE id=$5'+(pool?' FOR KEY SHARE':'')+') RETURNING slug',[row.slug,row.formId,row.url,row.created,row.formId])
    if(!inserted.length)fail('Formulário inexistente.',404)
   }
   catch(e){if(/unique|constraint/i.test(String(e.message||e.code)))fail('Essa URL já está em uso. Escolha outra.',409);throw e}
  }
  return row
 }
 async function deleteUrl(slug){
  if(typeof slug!=='string'||!slug)fail('URL inválida.')
  if(file){
   const removed=await data(d=>{
    d.urls=d.urls||[]
    const before=d.urls.length
    d.urls=d.urls.filter(u=>u.slug!==slug)
    return d.urls.length<before
   },true)
   if(!removed)fail('URL não encontrada.',404)
  }else{
   const [found]=await query('SELECT slug FROM formiga_urls WHERE slug=$1',[slug])
   if(!found)fail('URL não encontrada.',404)
   await query('DELETE FROM formiga_urls WHERE slug=$1',[slug])
  }
  return {ok:true}
 }
 async function syncTunnelUrls(baseUrl,all=false,previousBase=''){
  const cleanBase=validOrigin(baseUrl)
  const previous=previousBase?validOrigin(previousBase):''
  const isReplaceable=u=>all||(previous&&u.startsWith(previous+'/f/'))||/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/f\//i.test(u)||/^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/f\//i.test(u)
  if(file){
   return data(d=>{
    d.urls=d.urls||[]
    let changed=0
    for(const u of d.urls){
     if(isReplaceable(u.url)){
      const next=cleanBase+'/f/'+u.slug
      if(u.url!==next){u.url=next;changed++}
     }
    }
    return changed
   },true)
  }
  const rows=await query('SELECT slug,url FROM formiga_urls')
  let changed=0
  for(const r of rows){
   if(isReplaceable(r.url)){
    const next=cleanBase+'/f/'+r.slug
    if(r.url!==next){
     // Do not overwrite a URL another instance has already changed.
     const result=await query('UPDATE formiga_urls SET url=$1 WHERE slug=$2 AND url=$3 RETURNING slug',[next,r.slug,r.url])
     changed+=result.length
    }
   }
  }
  return changed
 }
 async function submit(id,input,source='web',scope=''){
  if(!input||typeof input!=='object'||Array.isArray(input))fail('Respostas inválidas.')
  const {answers,revision}=input
  const rowFor=f=>{
   if(!visibleTo(f,scope||source)||(scope&&f.hiddenFrom?.includes(source)&&!f.hiddenFrom.includes('show:'+scope)))fail('Este formulário está fechado.',404)
   if(f.revision!==revision)fail('O formulário mudou. Recarregue para responder.',409)
   if(!Array.isArray(answers)||answers.length!==f.questions.length)fail('Respostas incompletas.')
   return {id:randomUUID(),formId:f.id,title:f.title,source,...(scope?{scope}:{}),created:new Date().toISOString(),answers:f.questions.map((q,i)=>({question:q.label,value:validateAnswer(q,answers[i])}))}
  }
  if(file)return data(d=>{
   const form=d.forms.find(f=>f.id===id)||d.forms.find(f=>f.id===(d.urls||[]).find(u=>u.slug===id)?.formId)
   const row=rowFor(form)
   d.responses.unshift(row)
   return row
  },true)
  let [record]=await query('SELECT body FROM formiga_forms WHERE id=$1',[id])
  if(!record)[record]=await query('SELECT f.body FROM formiga_forms f JOIN formiga_urls u ON u.form_id=f.id WHERE u.slug=$1',[id])
  const row=rowFor(record&&JSON.parse(record.body))
  // The revision and active state cannot change between validation and insertion.
  const inserted=await query('INSERT INTO formiga_responses SELECT $1,$2,$3,$4 WHERE EXISTS(SELECT 1 FROM formiga_forms WHERE id=$5 AND body=$6'+(pool?' FOR KEY SHARE':'')+') RETURNING id',[row.id,row.formId,row.created,JSON.stringify(row),row.formId,record.body])
  if(!inserted.length)fail('O formulário mudou. Recarregue para responder.',409)
  return row
 }
 async function responses(id='',limit=50,offset=0,scope=null){
  limit=Math.max(1,Math.min(100,Math.floor(Number(limit)||50)))
  offset=Math.min(1e8,Math.max(0,Math.floor(Number(offset)||0)))
  if(file)return data(d=>d.responses.filter(r=>(!id||r.formId===id)&&(scope===null||(r.scope||'')===scope)).slice(offset,offset+limit))
  if(scope!==null){
   const expr=sqlite?"json_extract(body,'$.scope')":"body::json->>'scope'"
   return (await query("SELECT body FROM formiga_responses WHERE form_id=$1 AND COALESCE("+expr+",'')=$2 ORDER BY stamp DESC,id DESC LIMIT "+limit+" OFFSET "+offset,[id,scope])).map(r=>JSON.parse(r.body))
  }
  return (await query('SELECT body FROM formiga_responses '+(id?'WHERE form_id=$1 ':'')+'ORDER BY stamp DESC,id DESC LIMIT '+limit+' OFFSET '+offset,id?[id]:[])).map(r=>JSON.parse(r.body))
 }
 // Allow in-flight operations to finish when the desktop switches stores.
 let active=0,closing=false,closed
 let idle
 const wrap=fn=>async(...args)=>{
  if(closing)fail('Banco em atualização. Tente novamente.',503)
  active++
  try{return await fn(...args)}finally{if(!--active&&idle)idle()}
 }
 const methods={forms,get,deleteForms,setVisibility,resolveForm,save,submit,responses,urls,createUrl,deleteUrl,syncTunnelUrls,ping:async()=>{if(query)await query('SELECT 1')}}
 const shutdown=()=>{
  if(!closed){
   closing=true
   closed=(async()=>{if(active)await new Promise(resolve=>{idle=resolve});await close()})()
  }
  return closed
 }
 return {...Object.fromEntries(Object.entries(methods).map(([name,fn])=>[name,wrap(fn)])),kind,close:shutdown}
}
