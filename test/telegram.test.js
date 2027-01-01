import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-tg-')
Object.assign(process.env,{FORMIGA_HOME:dir,STORE:'json'})
const {telegram}=await import('../src/telegram.js')
const {openStore}=await import('../src/db.js')
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
test('Telegram: sincronização manual confirma registro e trata erros sem expor credenciais',async()=>{
 const calls=[]
 let result=true
 const bot=telegram({}, {poll:false,config:{TELEGRAM_TOKEN:'123:mock'},request:async(url,o)=>{
  calls.push({method:url.split('/').at(-1),body:JSON.parse(o.body)})
  if(result==='error')throw Error('Erro interno de transporte')
  return {ok:true,json:async()=>({ok:true,result})}
 }})
 try{
  const [first,second]=await Promise.all([bot.sync(),bot.sync()])
  assert.equal(first,17);assert.equal(second,17)
  assert.equal(calls.length,1);assert.equal(calls[0].method,'setMyCommands')
  assert.equal(calls[0].body.commands.length,17)
  assert.ok(calls[0].body.commands.some(c=>c.command==='formiga_listar'))
  assert.ok(calls[0].body.commands.every(c=>/^[a-z_]+$/.test(c.command)&&c.description))
  result=false;await assert.rejects(bot.sync(),/Confira o token e a conexão/)
  result='error';await assert.rejects(bot.sync(),/Confira o token e a conexão/)
  result=true;assert.equal(await bot.sync(),17)
  assert.equal(telegram({}, {poll:false,config:{TELEGRAM_TOKEN:''}}).sync,undefined)
 }finally{bot.close()}
})
test('Telegram: comandos, formulário, autorização, exportação, regras e notificações',async()=>{
 const db=await openStore()
 const f=await db.save({title:'Teste',active:true,questions:[{label:'Aceita?',type:'choice',options:['Sim','Não']},{label:'Comentário',type:'text',required:false}]})
 const calls=[]
 const bot=telegram(db,{poll:false,config:{TELEGRAM_TOKEN:'123:test',TELEGRAM_ADMINS:'1',TELEGRAM_CHAT_ID:'-100'},request:async(url,o)=>{calls.push({method:url.split('/').at(-1),body:o.body instanceof FormData?o.body:JSON.parse(o.body)});return {ok:true,json:async()=>({ok:true,result:{}})}},aiDraft:async()=>({title:'IA',active:false,questions:[{label:'Teste',type:'text'}]}),aiSummary:async()=> 'Resumo IA'})
 const run=async(text,id=1,type='private')=>{await bot.handle({message:{text,from:{id},chat:{id:type==='private'?id:-100,type}}});return calls.at(-1)?.body}
 assert.match((await run('/formiga_visibilidade '+f.id+' ocultar',2)).text,/Sem permissão/)
 await run('/formiga '+f.id,2)
 assert.match((await run('/formiga_visibilidade '+f.id+' ocultar')).text,/Oculto/)
 assert.match((await run('Sim',2)).text,/indisponível/)
 assert.doesNotMatch((await run('/formiga',2)).text,/Teste/)
 assert.match((await run('/formiga '+f.id,2)).text,/indisponível/)
 assert.match((await run('/formiga_visibilidade')).text,/Teste/)
 await run('/formiga_visibilidade '+f.id+' mostrar')
 assert.match((await run('/formiga_ajuda')).text,/formiga_regra/)
 assert.match((await run('/formiga_listar',2)).text,/Teste/)
 assert.match((await run('/formiga_dados '+f.id,2)).text,/Sem permissão/)
 assert.match((await run('/formiga_regra '+f.id+' 1|Sim|confirmar')).text,/Regra de advertência/)
 assert.match((await run('/formiga_regras '+f.id)).text,/Sim/)
 const rule=JSON.parse(calls.at(-1).body.text)[0]
 assert.match((await run('/formiga '+f.id,2,'group')).text,/privada/)
 assert.ok((await run('/formiga '+f.id,2)).reply_markup.keyboard)
 assert.match((await run('errado',2)).text,/opções/)
 await run('Sim',2);await run('/pular',2)
 assert.equal((await db.responses(f.id))[0].source,'telegram')
 await run('/formiga '+f.id,2);await run('Sim',2);await run('/caminho',2)
 assert.equal((await db.responses(f.id))[0].answers[1].value,'/caminho')
 assert.ok(calls.some(c=>c.body.text?.includes('Aviso:')))
 assert.equal(calls.at(-1).body.chat_id,'-100')
 assert.match((await run('/formiga_dados '+f.id)).text,/Sim/)
 assert.match((await run('/formiga_criar Novo|Pergunta')).text,/Rascunho/)
 assert.match((await run('/formiga_ia tema')).text,/Rascunho/)
 assert.equal((await run('/formiga_resumo '+f.id)).text,'Resumo IA')
 for(const fmt of ['json','csv']){const b=await run('/formiga_exportar '+f.id+' '+fmt);assert.equal(b.get('document').name,'formiga.'+fmt);assert.match(await b.get('document').text(),/Sim/)}
 assert.match((await run('/formiga_publicar '+f.id)).text,/Publicado/)
 assert.match((await run('/formiga_status')).text,/Banco/)
 assert.match((await run('/formiga_config')).text,/Administradores/)
 assert.match((await run('/formiga_regra_remover '+rule.id)).text,/removida/)
 await run('/formiga '+f.id,2);assert.match((await run('/cancelar',2)).text,/cancelada/)
 assert.match((await run('/formiga_fechar '+f.id)).text,/fechado/)
 assert.equal((await db.get(f.id)).active,false)
 bot.close();await db.close()
})

test('Telegram: dois chats com administradores, respostas e notificações separados',async()=>{
 const db=await openStore()
 const f=await db.save({title:'Segundo chat',active:true,questions:[{label:'Nome',type:'text'}]})
 const calls=[]
 const bot=telegram(db,{poll:false,config:{TELEGRAM_TOKEN:'123:mock',TELEGRAM_CHAT_ID:'-100',TELEGRAM_ADMINS:'1',TELEGRAM_CHATS:'-200|2,3'},request:async(url,o)=>{
  calls.push(JSON.parse(o.body));return {ok:true,json:async()=>({ok:true,result:true})}
 }})
 const run=async(id,text)=>{await bot.handle({message:{text,from:{id},chat:{id,type:'private'}}});return calls.at(-1)}
 try{
  assert.equal(await bot.sync(),18)
  assert.match((await run(2,'/formiga_config')).text,/-200/)
  await run(2,'/formiga_chat principal')
  assert.match((await run(2,'/formiga_config')).text,/Sem permissão/)
  await run(4,'/start chat_-200')
  await run(4,'/formiga '+f.id)
  assert.equal((await run(4,'Teste adicional')).chat_id,'-200')
  assert.match((await run(3,'/formiga_dados '+f.id)).text,/Teste adicional/)
  assert.doesNotMatch((await run(1,'/formiga_dados '+f.id)).text,/Teste adicional/)
  await run(3,'/formiga_visibilidade '+f.id+' ocultar')
  assert.match((await run(4,'/formiga '+f.id)).text,/indisponível/)
  assert.match((await run(1,'/formiga '+f.id)).text,/Nome/)
 }finally{bot.close();await db.close()}
})
