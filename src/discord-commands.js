import fs from 'node:fs'
import path from 'node:path'
import {home,cfg,publicUrl} from './config.js'
import {draftAI,summarizeAI,aiSettings} from './ai.js'
import {PermissionFlagsBits,AttachmentBuilder} from 'discord.js'
import {csvCell} from './csv.js'
import {validateAnswer,visibleTo} from './db.js'
const opt=(name,description,type=3,required=true,extra={})=>({name,description,type,required,...extra})
const form=()=>opt('id','Formulário',3,true,{autocomplete:true})
const cmd=(name,description,options=[])=>({name,description,options})
export const commands=[
 cmd('formiga','Responder um formulário ativo',[form()]),cmd('formiga-dados','Consultar respostas (admin)',[form()]),
 cmd('formiga-criar','Criar formulário (admin)',[opt('titulo','Título'),opt('pergunta','Primeira pergunta')]),
 cmd('formiga-ia','Gerar formulário com IA (admin)',[opt('tema','Descrição')]),
 cmd('formiga-visibilidade','Mostrar ou ocultar um formulário no Discord (admin)',[form(),opt('mostrar','Exibir para membros no /formiga?',5)]),
 cmd('formiga-listar','Listar formulários ativos'),
 cmd('formiga-resumo','Resumir respostas com IA (admin)',[form()]),
 cmd('formiga-exportar','Exportar respostas (admin)',[form(),opt('formato','Formato',3,true,{choices:[{name:'JSON',value:'json'},{name:'CSV',value:'csv'}]})]),
 cmd('formiga-publicar','Publicar formulário (admin)',[form(),opt('canal','Canal de texto',7,true,{channel_types:[0,5]})]),
 cmd('formiga-fechar','Fechar formulário (admin)',[form()]),
 cmd('formiga-status','Estado do bot (admin)'),
 cmd('formiga-config','Consultar configuração do bot (admin)'),
 cmd('formiga-ajuda','Exibir comandos'),
 cmd('formiga-regra','Configurar ação por resposta (admin)',[form(),opt('pergunta','Número da pergunta',4),opt('resposta','Resposta exata'),opt('acao','Ação',3,true,{choices:['cargo','remover-cargo','avisar','timeout'].map(value=>({name:value,value}))}),opt('cargo','Cargo alvo',8,false),opt('minutos','Timeout de 1 a 60 minutos',4,false),opt('confirmar','Confirmar ação automática',5,false)]),
 cmd('formiga-regras','Listar regras (admin)',[form()]),cmd('formiga-regra-remover','Remover regra (admin)',[opt('regra','ID da regra')])
]
export const publicCommands=new Set(['formiga','formiga-listar','formiga-ajuda'])
const file=()=>path.join(home,'discord-rules.json')
export function rules(){return fs.existsSync(file())?JSON.parse(fs.readFileSync(file(),'utf8')):[]}
function writeRules(rows){const tmp=file()+'.'+crypto.randomUUID();try{fs.writeFileSync(tmp,JSON.stringify(rows,null,2),{flag:'wx',mode:0o600});fs.renameSync(tmp,file())}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}}
export function addRule(f,input){
 if(!Number.isInteger(input.question)||!f.questions[input.question-1]||!input.answer?.trim()||!['cargo','remover-cargo','avisar','timeout'].includes(input.action))throw Error('Regra inválida.')
 if(input.confirm!==true)throw Error('Confirme a ação automática.')
 if(['cargo','remover-cargo'].includes(input.action)&&!input.role)throw Error('Selecione um cargo.')
 if(input.action==='timeout'&&(!Number.isInteger(input.minutes)||input.minutes<1||input.minutes>60))throw Error('Timeout deve ser de 1 a 60 minutos.')
 const rows=rules();if(rows.length>=100)throw Error('Limite de regras atingido.')
 const row={...input,answer:validateAnswer(f.questions[input.question-1],input.answer),id:crypto.randomUUID(),formId:f.id,revision:f.revision};rows.push(row);writeRules(rows);return row
}
export async function applyRules(i,f,row,scope){
 const results=[]
 for(const r of rules().filter(r=>r.scope===scope&&r.formId===f.id&&r.revision===f.revision&&row.answers[r.question-1]?.value===r.answer)){
  try{
   const member=await i.guild.members.fetch(i.user.id)
   if(member.user.bot||member.permissions.has(PermissionFlagsBits.Administrator)||member.id===i.guild.ownerId)throw Error('Membro protegido')
   if(r.action==='cargo'||r.action==='remover-cargo'){
    const role=await i.guild.roles.fetch(r.role)
    if(!role||role.managed||role.id===i.guild.id||!role.editable||role.permissions.bitfield!==0n||!member.manageable)throw Error('Cargo ou membro protegido')
    await member.roles[r.action==='cargo'?'add':'remove'](role,'Formiga: regra '+r.id)
   }else if(r.action==='timeout'){if(!member.moderatable)throw Error('Membro protegido');await member.timeout(r.minutes*60000,'Formiga: regra '+r.id)}
   results.push(r.action==='avisar'?'Aviso: sua resposta acionou uma regra do formulário.':'Ação aplicada: '+r.action)
  }catch{results.push('Ação não aplicada: '+r.action+' (permissões ou hierarquia).')}
 }
 return results
}
export async function extraCommand(i,db,state,reply){
 const config=state.config||cfg
 const n=i.commandName,o=i.options,id=commands.find(c=>c.name===n)?.options.some(x=>x.name==='id')?o.getString('id'):null,f=id?await db.get(id):null
 if(id&&!f)return reply('Formulário inexistente.')
 switch(n){
 case 'formiga-ajuda':return reply(commands.filter(c=>publicCommands.has(c.name)||(config.DISCORD_ADMINS||'').split(',').map(x=>x.trim()).includes(i.user.id)).map(c=>'/'+c.name+' — '+c.description).join('\n'))
 case 'formiga-visibilidade':{
  const show=o.getBoolean('mostrar')
  const updated=await db.setVisibility(id,'discord',show)
  return reply(updated.title+' — '+(!show?'Oculto no Discord.':updated.active?'Visível no Discord.':'Será visível no Discord quando ativado.'))
 }
 case 'formiga-listar':return reply((await db.forms()).filter(f=>visibleTo(f,'discord')).map(f=>f.title+' — '+f.id).join('\n')||'Nenhum formulário ativo.')
 case 'formiga-criar':{const x=await db.save({title:o.getString('titulo'),active:false,questions:[{label:o.getString('pergunta'),type:'text'}]});return reply('Rascunho criado: '+x.id)}
 case 'formiga-ia':await i.deferReply({flags:64});{const x=await db.save(await draftAI(o.getString('tema')));return i.editReply('Rascunho criado: '+x.id)}
 case 'formiga-resumo':await i.deferReply({flags:64});return i.editReply({content:(await summarizeAI(await db.responses(id,30))).slice(0,1900),allowedMentions:{parse:[]}})
 case 'formiga-exportar':{const rows=[];for(let offset=0;offset<10000;offset+=100){const batch=await db.responses(id,100,offset);rows.push(...batch);if(batch.length<100)break}const format=o.getString('formato');const data=format==='csv'?['id,data,origem,pergunta,resposta',...rows.flatMap(r=>r.answers.map(a=>[r.id,r.created,r.source,a.question,a.value].map(csvCell).join(',')))].join('\n'):JSON.stringify(rows,null,2);return i.reply({flags:64,content:'Exportação (até 10.000 respostas).',files:[new AttachmentBuilder(Buffer.from(data),{name:'formiga.'+format})]})}
 case 'formiga-publicar':{if(config.scope&&!f.active)return reply('Ative o formulário no painel antes de publicar.');if(f.hiddenFrom?.includes('discord'))return reply('Use /formiga-visibilidade para mostrar o formulário antes de publicar.');const channel=o.getChannel('canal');if(!channel?.isTextBased()||channel.guildId!==i.guildId)throw Error('Canal inválido.');if(!f.active){const next=await db.save({...f,active:true},id);writeRules(rules().map(r=>r.formId===id&&r.revision===f.revision?{...r,revision:next.revision}:r))}await channel.send({content:f.title+'\nResponda com /formiga e selecione o formulário.\n'+(state.getPublicUrl?.()||publicUrl)+'/f/'+id,allowedMentions:{parse:[]}});return reply('Publicado.')}
 case 'formiga-fechar':{if(config.scope){await db.setVisibility(id,'discord',false);return reply('Oculto neste servidor.')}const next=await db.save({...f,active:false},id);writeRules(rules().map(r=>r.formId===id&&r.revision===f.revision?{...r,revision:next.revision}:r));return reply('Formulário fechado.')}
 case 'formiga-status':return reply('Discord: '+state.status+' | Banco: '+db.kind+' | IA: '+(aiSettings().active||'desativada'))
 case 'formiga-config':return reply('Servidor: '+config.DISCORD_GUILD_ID+'\nCanal: '+(config.DISCORD_CHANNEL_ID||'não configurado')+'\nAdministradores: '+(config.DISCORD_ADMINS||'nenhum')+'\nAltere credenciais no painel local.')
 case 'formiga-regra':{const action=o.getString('acao'),role=o.getRole('cargo');if(role&&(role.managed||!role.editable||role.permissions.bitfield!==0n||role.id===i.guildId))throw Error('Use um cargo sem permissões especiais e abaixo do bot.');const r=addRule(f,{scope:config.scope,question:o.getInteger('pergunta'),answer:o.getString('resposta'),action,role:role?.id,minutes:o.getInteger('minutos'),confirm:o.getBoolean('confirmar')});return reply('Regra criada: '+r.id)}
 case 'formiga-regras':return reply(JSON.stringify(rules().filter(r=>r.scope===config.scope&&r.formId===id),null,2))
 case 'formiga-regra-remover':{const key=o.getString('regra');writeRules(rules().filter(r=>r.scope!==config.scope||r.id!==key));return reply('Regra removida.')}
 }
}
