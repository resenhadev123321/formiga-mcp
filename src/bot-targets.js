// Additional targets use ID-only records, without duplicating credentials.
export function targets(config,platform){
 const discord=platform==='discord'
 const key=discord?'DISCORD_SERVERS':'TELEGRAM_CHATS'
 const idKey=discord?'DISCORD_GUILD_ID':'TELEGRAM_CHAT_ID'
 const adminKey=discord?'DISCORD_ADMINS':'TELEGRAM_ADMINS'
 const records=[{...config,scope:undefined}]
 const seen=new Set([config[idKey]||''])
 if(!config[key])return records
 for(const row of config[key].split(';')){
  const parts=row.split('|')
  const id=parts[0],channel=discord?parts[1]:'',admins=parts.at(-1)
  if(parts.length!==(discord?3:2)||!(discord?/^[1-9]\d{0,19}$/:/^-?[1-9]\d{0,19}$/).test(id)||
     (channel&&!/^[1-9]\d{0,19}$/.test(channel))||(admins&&!/^[1-9]\d{0,19}(,[1-9]\d{0,19})*$/.test(admins)))
   throw Error(discord?'Confira os IDs do servidor Discord adicional.':'Confira os IDs do chat Telegram adicional.')
  if(seen.has(id))throw Error(discord?'Servidor Discord repetido.':'Chat Telegram repetido.')
  seen.add(id)
  records.push({...config,[idKey]:id,[adminKey]:admins,...(discord?{DISCORD_CHANNEL_ID:channel}:{}),scope:platform+':'+id})
 }
 return records
}

// Extra destinations can manage their own visibility and see their own submissions.
export function targetStore(store,config){
 const scope=config.scope
 if(!scope)return {...store,responses:(id,limit,offset)=>store.responses(id,limit,offset,'')}
 const platform=scope.split(':')[0]
 const local=f=>{
  if(!f)return f
  const hidden=new Set(f.hiddenFrom)
  if(hidden.has(scope)||(!hidden.has('show:'+scope)&&hidden.has(platform)))hidden.add(platform)
  else hidden.delete(platform)
  return {...f,hiddenFrom:[...hidden]}
 }
 return {...store,
  get:async id=>local(await store.get(id)),
  forms:async()=> (await store.forms()).map(local),
  setVisibility:async(id,_,show)=>local(await store.setVisibility(id,scope,show)),
  submit:(id,body)=>store.submit(id,body,platform,scope),
  responses:(id,limit,offset)=>store.responses(id,limit,offset,scope)
 }
}
