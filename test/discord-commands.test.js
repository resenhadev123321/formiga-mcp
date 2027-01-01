import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-commands-')
Object.assign(process.env,{FORMIGA_HOME:dir,STORE:'json',DISCORD_ADMINS:'300',AI_PROVIDER:'ollama',OLLAMA_MODEL:'test'})
const {commands,extraCommand,addRule,applyRules,rules}=await import('../src/discord-commands.js')
const {openStore}=await import('../src/db.js')
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
test('Comandos administrativos, exportação, publicação e regras',async t=>{
 const db=await openStore()
 const f=await db.save({title:'Teste',active:true,questions:[{label:'Escolha',type:'text'}]})
 const row=await db.submit(f.id,{revision:f.revision,answers:['sim']},'discord')
 let output,attachment,posted,added=0,removed=0,timed=0
 const role={id:'500',editable:true,permissions:{bitfield:0n}}
 const member={id:'301',user:{bot:false},permissions:{has:()=>false},manageable:true,moderatable:true,roles:{add:async()=>added++,remove:async()=>removed++},timeout:async()=>timed++}
 const guild={id:'100',ownerId:'999',members:{fetch:async()=>member},roles:{fetch:async()=>role}}
 const state={status:'Conectado',getPublicUrl:()=> 'https://connected-ant.trycloudflare.com'}
 const run=async(n,values={})=>{output=null;await extraCommand({commandName:n,user:{id:'300'},guildId:'100',guild,options:{getString:k=>values[k]??null,getInteger:k=>values[k]??null,getBoolean:k=>values[k]??null,getRole:()=>role,getChannel:()=>({guildId:'100',isTextBased:()=>true,send:async msg=>posted=msg.content})},reply:async v=>{attachment=v.files?.[0];output=v.content},deferReply:async()=>{},editReply:async v=>output=v.content??v},db,state,async v=>output=v);return output}
 assert.equal(commands.length,15)
 assert.match(await run('formiga-ajuda'),/formiga-regra/)
 assert.match(await run('formiga-listar'),/Teste/)
 assert.match(await run('formiga-criar',{titulo:'Novo',pergunta:'Pergunta'}),/Rascunho/)
 assert.match(await run('formiga-status'),/Conectado/)
 assert.match(await run('formiga-config'),/Administradores/)
 await run('formiga-exportar',{id:f.id,formato:'csv'});assert.match(attachment.attachment.toString(),/sim/)
 await run('formiga-exportar',{id:f.id,formato:'json'});assert.equal(JSON.parse(attachment.attachment)[0].answers[0].value,'sim')
 await run('formiga-publicar',{id:f.id});assert.ok(posted.includes('https://connected-ant.trycloudflare.com/f/'+f.id))
 for(const acao of ['cargo','remover-cargo','avisar','timeout'])assert.match(await run('formiga-regra',{id:f.id,pergunta:1,resposta:'sim',acao,minutos:5,confirmar:true}),/Regra criada/)
 assert.throws(()=>addRule(f,{question:1,answer:'sim',action:'timeout',minutes:5}),/Confirme/)
 const results=await applyRules({guild,user:{id:'301'}},f,row)
 assert.equal(results.length,4);assert.equal(added,1);assert.equal(removed,1);assert.equal(timed,1)
 assert.deepEqual(await applyRules({guild,user:{id:'301'}},f,{answers:[{value:'não'}]}),[])
 member.permissions.has=()=>true;await applyRules({guild,user:{id:'301'}},f,row);assert.equal(added,1);assert.equal(timed,1)
 assert.match(await run('formiga-regras',{id:f.id}),/timeout/)
 await run('formiga-regra-remover',{regra:rules()[0].id});assert.equal(rules().length,3)
 t.mock.method(globalThis,'fetch',async(url,opts)=>({ok:true,json:async()=>({choices:[{message:{content:JSON.parse(opts.body).messages[0].content.startsWith('Crie')?JSON.stringify({title:'IA',active:false,questions:[{label:'Pergunta',type:'text'}]}):'Resumo teste'}}]})}))
 assert.match(await run('formiga-ia',{tema:'Teste'}),/Rascunho/)
 assert.equal(await run('formiga-resumo',{id:f.id}),'Resumo teste')
 await run('formiga-fechar',{id:f.id});assert.equal((await db.get(f.id)).active,false)
 await db.close()
})
