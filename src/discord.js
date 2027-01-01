import {commands,publicCommands,extraCommand,applyRules} from './discord-commands.js'
import {visibleTo} from './db.js'
import {cfg,publicUrl} from './config.js'
export function discord(db,config=cfg,{getPublicUrl=()=>publicUrl}={}){
 let stopped=false
 const state={status:'Desligado',notify:()=>{},close:()=>{stopped=true},getPublicUrl,config}
 if(!config.DISCORD_TOKEN)return state
 if(!config.DISCORD_GUILD_ID){state.status='Falta DISCORD_GUILD_ID';return state}
 state.status='Conectando'
 const admins=(config.DISCORD_ADMINS||'').split(',').map(x=>x.trim())
 async function connect(){
  const {Client,GatewayIntentBits,Events,MessageFlags,ModalBuilder,TextInputBuilder,TextInputStyle,ActionRowBuilder}=await import('discord.js')
  if(stopped)return
  const bot=new Client({intents:[GatewayIntentBits.Guilds],allowedMentions:{parse:[]}})
  state.close=()=>{stopped=true;state.status='Desligado';return bot.destroy()}
  bot.on('error',()=>{if(!stopped)state.status='Erro de conexão'})
  state.sync=async()=>{
   if(stopped)return
   try{
    const guild=await bot.guilds.fetch(config.DISCORD_GUILD_ID)
    if(stopped)throw Error('Bot desligado')
    const registered=await guild.commands.set(commands)
    if(!stopped)state.status='Conectado'
    return registered.size
   }catch(e){state.status='Erro ao registrar comandos (Discord '+(Number(e.code)||'indisponível')+')';throw Error(state.status)}
  }
  bot.once(Events.ClientReady,()=>{void state.sync().catch(()=>{})})
  state.notify=async row=>{
   if(stopped||!config.DISCORD_CHANNEL_ID||!bot.isReady())return
   try{
    const channel=await bot.channels.fetch(config.DISCORD_CHANNEL_ID)
    if(channel?.guildId!==config.DISCORD_GUILD_ID||!channel.isTextBased())return
    await channel.send({content:('Nova resposta • '+row.title+' • '+row.source+(config.DISCORD_INCLUDE_ANSWERS==='true'?'\n'+JSON.stringify(row.answers):'')).slice(0,1900),allowedMentions:{parse:[]}})
   }catch{state.status='Erro ao notificar'}
  }
  bot.on(Events.InteractionCreate,async i=>{
   if(stopped||i.guildId!==config.DISCORD_GUILD_ID)return
   const reply=content=>i.reply({flags:MessageFlags.Ephemeral,content:content.slice(0,1900),allowedMentions:{parse:[]}})
   try{
    if(i.isModalSubmit()&&i.customId.startsWith('formiga:')){
     const [,id,revision]=i.customId.split(':')
     const form=await db.get(id)
     if(!visibleTo(form,'discord')||form.revision!==revision)return await reply('Formulário alterado ou fechado.')
     const row=await db.submit(id,{revision,answers:form.questions.map((_,k)=>i.fields.getTextInputValue('q'+k))},'discord')
     void state.notify(row)
     const actions=await applyRules(i,form,row)
     return await reply(['Resposta salva.',...actions].join('\n'))
    }
    if(!commands.some(c=>c.name===i.commandName))return
    const read=!publicCommands.has(i.commandName)
    if(read&&!admins.includes(i.user.id))return await (i.isAutocomplete()?i.respond([]):reply('Sem permissão.'))
    if(i.isAutocomplete()){
     const term=i.options.getFocused().toLowerCase()
     return await i.respond((await db.forms()).filter(f=>(read||visibleTo(f,'discord'))&&f.title.toLowerCase().includes(term)).slice(0,25).map(f=>({name:f.title,value:f.id})))
    }
    if(!i.isChatInputCommand())return
    if(!['formiga','formiga-dados'].includes(i.commandName))return await extraCommand(i,db,state,reply)
    const id=i.options.getString('id')
    const f=await db.get(id)
    if(!f||(!visibleTo(f,'discord')&&!read))return await reply('Indisponível.')
    if(read)return await reply(JSON.stringify(await db.responses(id,3),null,2))
    if(f.questions.length>5||f.questions.some(q=>q.options.join(' / ').length>100))return await reply('Este formulário precisa ser respondido pelo link web. '+getPublicUrl()+'/f/'+f.id)
    const modal=new ModalBuilder().setCustomId('formiga:'+id+':'+f.revision).setTitle(f.title.slice(0,45))
    f.questions.forEach((q,k)=>{
     const field=new TextInputBuilder().setCustomId('q'+k).setLabel(q.label.slice(0,45)).setStyle(q.type==='long'?TextInputStyle.Paragraph:TextInputStyle.Short).setRequired(q.required).setMaxLength(q.type==='long'?3000:300)
     if(q.options.length)field.setPlaceholder(q.options.join(' / '))
     modal.addComponents(new ActionRowBuilder().addComponents(field))
    })
    await i.showModal(modal)
   }catch(e){if(i.deferred)await i.editReply(e.publicMessage||'Não foi possível concluir.').catch(()=>{});else if(!i.replied&&!i.isAutocomplete())await reply(e.publicMessage||'Não foi possível concluir. Confira os parâmetros e permissões.').catch(()=>{})}
  })
  await bot.login(config.DISCORD_TOKEN)
 }
 connect().catch(()=>{if(!stopped)state.status='Falha de conexão'})
 return state
}
