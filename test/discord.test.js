import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {Client,Events} from 'discord.js'
import {setTimeout as sleep} from 'node:timers/promises'

test('Discord simulado: modal, envio, notificação e acesso do administrador',async t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/formiga-bot-')
 Object.assign(process.env,{FORMIGA_HOME:dir,STORE:'json',DISCORD_TOKEN:'teste-sem-rede',DISCORD_GUILD_ID:'100',DISCORD_CHANNEL_ID:'200',DISCORD_ADMINS:'300',DISCORD_INCLUDE_ANSWERS:'false'})
 const {openStore}=await import('../src/db.js')
 const {discord}=await import('../src/discord.js')
 const db=await openStore()
 const form=await db.save({title:'Feedback',active:true,questions:[{type:'text',label:'Ideia'}]})
 let bot,modal,notification,answer
 const registered=[]
 t.mock.method(Client.prototype,'login',async function(){
  bot=this
  bot.guilds.fetch=async id=>({commands:{set:async infos=>{registered.push(...infos.map(info=>info.name));return new Map(infos.map(info=>[info.name,info]))}}})
  bot.channels.fetch=async id=>({guildId:id==='201'?'101':'100',isTextBased:()=>true,send:async data=>notification={...data,channel:id}})
  bot.isReady=()=>true
  bot.emit(Events.ClientReady)
 })
 const state=discord(db,{...process.env,DISCORD_SERVERS:'101|201|301'})
 t.after(async()=>{await state.close();fs.rmSync(dir,{recursive:true,force:true})})
 for(let i=0;i<50&&state.status!=='Conectado';i++)await sleep(30)
 assert.equal(registered.length,32)
 assert.ok(registered.includes('formiga-regra'))
 const base={guildId:'100',isModalSubmit:()=>false,isAutocomplete:()=>false,isChatInputCommand:()=>true,user:{id:'101'},options:{getString:()=>form.id},reply:async data=>answer=data}
 const dispatch=async event=>{
  bot.emit(Events.InteractionCreate,{...base,...event})
  await sleep(100)
 }
 await dispatch({commandName:'formiga',showModal:async m=>modal=m.toJSON()})
 assert.equal(modal.title,'Feedback')
 const hide={commandName:'formiga-visibilidade',options:{getString:()=>form.id,getBoolean:()=>false}}
 await dispatch(hide)
 assert.equal(answer.content,'Sem permissão.')
 await dispatch({...hide,user:{id:'300'}})
 assert.match(answer.content,/Oculto/)
 let choices
 await dispatch({commandName:'formiga',isAutocomplete:()=>true,options:{getFocused:()=>''},respond:async rows=>choices=rows})
 assert.deepEqual(choices,[])
 await dispatch({commandName:'formiga'})
 assert.equal(answer.content,'Indisponível.')
 await dispatch({customId:modal.custom_id,isModalSubmit:()=>true})
 assert.match(answer.content,/fechado/)
 await db.setVisibility(form.id,'discord',true)
 await dispatch({customId:modal.custom_id,isModalSubmit:()=>true,fields:{getTextInputValue:()=>'conteúdo de teste'}})
 assert.equal(answer.content,'Resposta salva.')
 assert.equal((await db.responses(form.id))[0].source,'discord')
 assert.equal(notification.content.includes('conteúdo de teste'),false)
 await dispatch({commandName:'formiga-dados'})
 assert.equal(answer.content,'Sem permissão.')
 await dispatch({commandName:'formiga-dados',user:{id:'300'}})
 assert.match(answer.content,/conteúdo de teste/)
 await dispatch({guildId:'101',commandName:'formiga-dados',user:{id:'300'}})
 assert.equal(answer.content,'Sem permissão.')
 await dispatch({guildId:'101',commandName:'formiga-dados',user:{id:'301'}})
 assert.equal(answer.content,'[]')
 await dispatch({guildId:'101',customId:modal.custom_id,isModalSubmit:()=>true,fields:{getTextInputValue:()=>'segunda resposta'}})
 assert.equal(notification.channel,'201')
 await dispatch({guildId:'101',commandName:'formiga-dados',user:{id:'301'}})
 assert.match(answer.content,/segunda resposta/)
 assert.doesNotMatch(answer.content,/conteúdo de teste/)
 await dispatch({...hide,guildId:'101',user:{id:'301'}})
 await dispatch({guildId:'101',commandName:'formiga'})
 assert.equal(answer.content,'Indisponível.')
 await dispatch({commandName:'formiga',showModal:async()=>{answer='visível'}})
 assert.equal(answer,'visível')
})
