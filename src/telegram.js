import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {cfg,home,publicUrl} from './config.js'
import {draftAI,summarizeAI,aiSettings} from './ai.js'
import {targets,targetStore} from './bot-targets.js'
import {validateAnswer,visibleTo} from './db.js'
import {csvCell} from './csv.js'
const descriptions={formiga_visibilidade:'Listar ou alterar visibilidade: ID mostrar ou ID ocultar (admin)',formiga:'Responder formulário',formiga_dados:'Consultar respostas',formiga_criar:'Criar formulário',formiga_ia:'Gerar formulário com IA',formiga_listar:'Listar formulários',formiga_resumo:'Resumir respostas',formiga_exportar:'Exportar JSON ou CSV',formiga_publicar:'Publicar formulário',formiga_fechar:'Fechar formulário',formiga_status:'Estado do bot',formiga_config:'Consultar configuração',formiga_ajuda:'Exibir ajuda',formiga_regra:'Criar regra de advertência',formiga_regras:'Listar regras',formiga_regra_remover:'Remover regra',cancelar:'Cancelar resposta'}
const publicNames=new Set(['formiga','formiga_listar','formiga_ajuda','cancelar','start'])
export function telegram(store,{request=fetch,config=cfg,aiDraft=draftAI,aiSummary=summarizeAI,poll=true}={}){
 const state={status:'Desligado',notify:async()=>{},close:()=>{},handle:async()=>{}}
 const token=config.TELEGRAM_TOKEN
 if(!token)return state
 if(!/^\d+:[A-Za-z0-9_-]+$/.test(token)){state.status='Token inválido';return state}
 const chats=targets(config,'telegram').map(c=>({...c,admins:new Set((c.TELEGRAM_ADMINS||'').split(',').map(s=>s.trim()).filter(Boolean))}))
 const choices=new Map()
 const commandsForBot=chats.length>1?{...descriptions,formiga_chat:'Escolher o chat pelo ID ou voltar ao principal'}:descriptions
 const sessions=new Map(),busy=new Set(),controller=new AbortController()
 async function api(method,body={},multipart=false){
  const response=await request('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',...(multipart?{body}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(40000)]),redirect:'error'})
  const result=await response.json()
  if(!response.ok||!result.ok)throw Error('Telegram API: '+response.status)
  return result.result
 }
 let syncing
 state.sync=()=>{
  if(syncing)return syncing
  const commands=Object.entries(commandsForBot).map(([command,description])=>({command,description}))
  syncing=(async()=>{
   try{
    if(await api('setMyCommands',{commands})!==true)throw Error('Registro não confirmado')
    return commands.length
   }catch{throw Error('Não foi possível sincronizar os comandos do Telegram. Confira o token e a conexão.')}
  })().finally(()=>{syncing=undefined})
  return syncing
 }
 const send=(chat,text,extra={})=>api('sendMessage',{chat_id:chat,text:String(text).slice(0,3900),...extra})
 const ask=(chat,s)=>{const q=s.form.questions[s.answers.length];return send(chat,(s.answers.length+1)+'/'+s.form.questions.length+' • '+q.label+(q.required?'':' (opcional: /pular)'),q.type==='choice'?{reply_markup:{keyboard:q.options.map(x=>[{text:x}]),resize_keyboard:true,one_time_keyboard:true}}:{reply_markup:{remove_keyboard:true}})}
 state.notify=async(row,config=chats[0])=>{if(!config.TELEGRAM_CHAT_ID)return;try{await send(config.TELEGRAM_CHAT_ID,'Nova resposta • '+row.title+' • '+row.source)}catch{state.status='Erro ao notificar'}}
 state.handle=async update=>{
  const m=update.message;if(!m?.from||m.from.is_bot||typeof m.text!=='string')return
  const chat=m.chat.id,user=String(m.from.id),privateChat=m.chat.type==='private'
  const match=m.text.match(/^\/([a-z_]+)(?:@([A-Za-z0-9_]+))?(?:\s+([\s\S]*))?$/i)
  const name=match?.[1]?.toLowerCase(),arg=match?.[3]?.trim()||''
  if(match?.[2]&&match[2].toLowerCase()!==state.username?.toLowerCase())return
  if(!privateChat){
   const target=chats.find(c=>c.TELEGRAM_CHAT_ID===String(chat))
   if(chats.length>1&&!target)return
   const link=state.username&&target&&chats.length>1?' https://t.me/'+state.username+'?start=chat_'+chat:''
   if(name==='formiga'||name==='start')await send(chat,'Abra uma conversa privada com o bot para responder.'+link)
   return
  }
  if(busy.has(user))return
  busy.add(user)
  try{
   const managed=chats.filter(c=>c.admins.has(user))
   if(chats.length>1&&(name==='formiga_chat'||(name==='start'&&arg.startsWith('chat_')))){
    const requested=name==='start'?arg.slice(5):arg
    if(!requested)return await send(chat,'Use /formiga_chat ID ou /formiga_chat principal.'+managed.map(c=>'\n'+(c.TELEGRAM_CHAT_ID||'principal')).join(''))
    const target=requested==='principal'?chats[0]:chats.find(c=>c.TELEGRAM_CHAT_ID===requested)
    if(!target)return await send(chat,'Chat não configurado.')
    if(choices.size>=5000&&!choices.has(user))choices.delete(choices.keys().next().value)
    choices.set(user,target)
    sessions.delete(user)
    return await send(chat,'Chat selecionado: '+(target.TELEGRAM_CHAT_ID||'principal')+'. Use /formiga para listar formulários.',{reply_markup:{remove_keyboard:true}})
   }
   const config=choices.get(user)||sessions.get(user)?.target||managed[0]||chats[0]
   const admins=config.admins,admin=admins.has(user)
   const db=targetStore(store,config)
   const list=async()=> (await db.forms()).filter(f=>visibleTo(f,'telegram'))
   const ruleFile=path.join(home,config.scope?'telegram-rules-'+config.TELEGRAM_CHAT_ID+'.json':'telegram-rules.json')
   const rules=()=>fs.existsSync(ruleFile)?JSON.parse(fs.readFileSync(ruleFile,'utf8')):[]
   const saveRules=r=>{const tmp=ruleFile+'.'+randomUUID();try{fs.writeFileSync(tmp,JSON.stringify(r),{flag:'wx',mode:0o600});fs.renameSync(tmp,ruleFile)}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}}
   if(name==='cancelar'){sessions.delete(user);return await send(chat,'Resposta cancelada.',{reply_markup:{remove_keyboard:true}})}
   const s=sessions.get(user)
   if(s&&Date.now()-s.time>1800000)sessions.delete(user)
   if(sessions.has(user)&&(!name||name==='pular'||!Object.hasOwn(commandsForBot,name))){
    const current=await db.get(s.form.id)
    if(!visibleTo(current,'telegram')||current.revision!==s.form.revision){
     sessions.delete(user)
     return await send(chat,'Formulário indisponível ou alterado.',{reply_markup:{remove_keyboard:true}})
    }
    const q=s.form.questions[s.answers.length]
    let value;try{value=validateAnswer(q,name==='pular'?'':m.text)}catch(e){return await send(chat,e.publicMessage||'Resposta inválida.')}
    s.answers.push(value);s.time=Date.now()
    if(s.answers.length<s.form.questions.length)return await ask(chat,s)
    sessions.delete(user)
    const row=await db.submit(s.form.id,{revision:s.form.revision,answers:s.answers},'telegram')
    const notices=rules().filter(r=>r.formId===s.form.id&&r.revision===s.form.revision&&row.answers[r.question-1]?.value===r.answer)
    await send(chat,'Resposta salva.'+(notices.length?'\nAviso: sua resposta acionou uma regra do formulário.':''),{reply_markup:{remove_keyboard:true}})
    await state.notify(row,config);return
   }
   if(!name)return
   if(!publicNames.has(name)&&!admin)return await send(chat,'Sem permissão.')
   const [id,...rest]=arg.split(/\s+/)
   const get=async()=>{const f=await db.get(id);if(!f)throw Error('Formulário inexistente.');return f}
   switch(name){
    case 'start':case 'formiga_ajuda':return await send(chat,Object.entries(commandsForBot).filter(([n])=>admin||publicNames.has(n)).map(([n,d])=>'/'+n+' — '+d).join('\n')+'\nUse /formiga ID para responder.')
    case 'formiga_visibilidade':{
     if(!id){
      let message='Use /formiga_visibilidade ID mostrar ou /formiga_visibilidade ID ocultar.'
      for(const f of await db.forms()){
       const line='\n\n'+f.title+' — '+(f.hiddenFrom?.includes('telegram')?'oculto':'visível')+(f.active?'':' (pausado)')+'\n'+f.id
       if(message.length+line.length>3900){await send(chat,message);message=''}
       message+=line
      }
      return await send(chat,message)
     }
     if(rest.length!==1||!['mostrar','ocultar'].includes(rest[0]))return await send(chat,'Use /formiga_visibilidade ID mostrar ou ID ocultar.')
     const show=rest[0]==='mostrar'
     const updated=await db.setVisibility(id,'telegram',show)
     return await send(chat,updated.title+' — '+(!show?'Oculto no Telegram.':updated.active?'Visível no Telegram.':'Será visível no Telegram quando ativado.'))
    }
    case 'formiga_listar':return await send(chat,(await list()).map(f=>f.title+'\n/formiga '+f.id).join('\n\n')||'Nenhum formulário ativo.')
    case 'formiga':{if(!id)return await send(chat,(await list()).map(f=>f.title+'\n/formiga '+f.id).join('\n\n')||'Nenhum formulário ativo.');const f=await db.get(id);if(!visibleTo(f,'telegram'))return await send(chat,'Formulário indisponível.');for(const [key,value] of sessions)if(Date.now()-value.time>1800000)sessions.delete(key);if(sessions.size>=500&&!sessions.has(user))throw Error('Limite de sessões.');const session={target:config,form:f,answers:[],time:Date.now()};sessions.set(user,session);return await ask(chat,session)}
    case 'formiga_dados':await get();return await send(chat,JSON.stringify(await db.responses(id,3),null,2))
    case 'formiga_criar':{const [title,label]=arg.split('|').map(x=>x.trim());const f=await db.save({title,active:false,questions:[{label,type:'text'}]});return await send(chat,'Rascunho: '+f.id)}
    case 'formiga_ia':{const f=await db.save(await aiDraft(arg));return await send(chat,'Rascunho: '+f.id)}
    case 'formiga_resumo':await get();return await send(chat,await aiSummary(await db.responses(id,30)))
    case 'formiga_exportar':{await get();const format=rest[0];if(!['json','csv'].includes(format))throw Error('Use ID json ou ID csv.');const rows=[];for(let offset=0;offset<10000;offset+=100){const batch=await db.responses(id,100,offset);rows.push(...batch);if(batch.length<100)break}const data=format==='json'?JSON.stringify(rows,null,2):['id,data,origem,pergunta,resposta',...rows.flatMap(r=>r.answers.map(a=>[r.id,r.created,r.source,a.question,a.value].map(csvCell).join(',')))].join('\n');if(Buffer.byteLength(data)>20e6)throw Error('Exportação muito grande.');const body=new FormData();body.set('chat_id',String(chat));body.set('document',new Blob([data]),'formiga.'+format);return await api('sendDocument',body,true)}
    case 'formiga_publicar':{const f=await get();if(config.scope&&!f.active)return await send(chat,'Ative o formulário no painel antes de publicar.');if(f.hiddenFrom?.includes('telegram'))return await send(chat,'Mostre o formulário antes de publicar.');if(!config.TELEGRAM_CHAT_ID)throw Error('Configure o chat de notificações.');if(!f.active){const next=await db.save({...f,active:true},id);saveRules(rules().map(r=>r.formId===id&&r.revision===f.revision?{...r,revision:next.revision}:r))}await send(config.TELEGRAM_CHAT_ID,f.title+'\nResponda no privado: /formiga '+id+(state.username?'\nhttps://t.me/'+state.username+(chats.length>1?'?start=chat_'+config.TELEGRAM_CHAT_ID:''):''));return await send(chat,'Publicado.')}
    case 'formiga_fechar':{const f=await get();if(config.scope){await db.setVisibility(id,'telegram',false);return await send(chat,'Oculto neste chat.')}const next=await db.save({...f,active:false},id);saveRules(rules().map(r=>r.formId===id&&r.revision===f.revision?{...r,revision:next.revision}:r));return await send(chat,'Formulário fechado.')}
    case 'formiga_status':return await send(chat,'Telegram: '+state.status+' | Banco: '+db.kind+' | IA: '+(aiSettings().active||'desativada'))
    case 'formiga_config':return await send(chat,'Chat: '+(config.TELEGRAM_CHAT_ID||'não configurado')+' | Administradores: '+admins.size+' | Altere credenciais no painel local.')
    case 'formiga_regra':{const f=await get();const [question,answer,confirm]=rest.join(' ').split('|').map(x=>x.trim());const q=Number(question);if(!Number.isInteger(q)||!f.questions[q-1]||!answer||confirm!=='confirmar')throw Error('Use ID número|resposta|confirmar.');const normalized=validateAnswer(f.questions[q-1],answer);const rows=rules();if(rows.length>=100)throw Error('Limite de regras.');const r={id:randomUUID(),formId:id,revision:f.revision,question:q,answer:normalized};rows.push(r);saveRules(rows);return await send(chat,'Regra de advertência: '+r.id)}
    case 'formiga_regras':await get();return await send(chat,JSON.stringify(rules().filter(r=>r.formId===id),null,2))
    case 'formiga_regra_remover':saveRules(rules().filter(r=>r.id!==id));return await send(chat,'Regra removida.')
    default:return await send(chat,'Use /formiga_ajuda.')
   }
  }catch(e){await send(chat,e.publicMessage||'Não foi possível concluir. Confira os parâmetros e permissões.').catch(()=>{})}finally{busy.delete(user)}
 }
 state.close=()=>{controller.abort();sessions.clear();choices.clear()}
 state.status='Conectando'
 if(poll)void(async()=>{
  let offset=0
  try{const me=await api('getMe');state.username=me.username;state.status='Conectado'}catch{state.status='Falha de conexão';return}
  // A falha no menu de comandos não deve interromper o recebimento de mensagens.
  void state.sync().catch(()=>{})
  while(!controller.signal.aborted){
   try{const updates=await api('getUpdates',{offset,timeout:25,allowed_updates:['message']});for(const u of updates){offset=u.update_id+1;await state.handle(u)}state.status='Conectado'}catch{if(controller.signal.aborted)break;state.status='Erro de conexão';await new Promise(r=>setTimeout(r,3000))}
  }
 })()
 return state
}
