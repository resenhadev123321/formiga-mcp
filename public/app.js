const $=q=>document.querySelector(q),root=$('#root'),android=window.FormigaAndroid
const h=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=name=>`<i data-lucide="${name}"></i>`
const brand=`<div class="brand"><img class="ant" src="/assets/logo.webp" alt="">Formiga <span>MCP</span></div>`
const art=`<div class="art"><img src="/assets/logo.webp" alt=""><div class="cube">{}</div></div>`
const button=(action,ico,label='',cls='line',id='',tip='')=>`<button type="button" class="${cls}" ${action==='choice'?'translate="no"':''} data-action="${action}" data-id="${h(id)}" title="${h(tip||label)}" aria-label="${h(tip||label)}">${ico?icon(ico):''}${h(label)}</button>`
const btn=(a,i,t,id)=>button(a,i,'','icon',id,t)
let state,page='forms',timer,selected='',offset=0,draft,draftSlug='',savingDraft=false,conversation,pairs=[],pairIndex=0,epoch=0
const callbacks=new Map()
let themeChoice='system',formTheme='system'
try{themeChoice=localStorage.getItem(location.pathname.startsWith('/f/')?'formiga-public-theme':'formiga-theme')||'system'}catch{}
const mediaTheme=window.matchMedia('(prefers-color-scheme: dark)')
function applyTheme(){const choice=themeChoice==='system'?formTheme:themeChoice;document.documentElement.dataset.theme=choice==='dark'||(choice==='system'&&mediaTheme.matches)?'dark':'light'}
mediaTheme.addEventListener('change',applyTheme);applyTheme()
const themeButton=()=>window.FormigaI18n.control()+button('theme','moon','Tema','line')

window.onNative=(id,status,data)=>{
 try{if(typeof data==='string')data=JSON.parse(data)}catch{status=502;data={error:'Resposta inválida do servidor.'}}
 callbacks.get(id)?.({status,data});callbacks.delete(id)
}
async function api(url,body,method=body?'POST':'GET'){
 let status,data
 if(android){
  const id=crypto.randomUUID()
  ;({status,data}=await new Promise(resolve=>{
   const timer=setTimeout(()=>{callbacks.delete(id);resolve({status:504,data:{error:'Tempo esgotado ao conectar ao servidor.'}})},180000)
   callbacks.set(id,result=>{clearTimeout(timer);resolve(result)})
   try{android.request(id,method,url,JSON.stringify(body||{}))}
   catch{callbacks.delete(id);clearTimeout(timer);resolve({status:500,data:{error:'Falha ao conectar ao computador.'}})}
  }))
 }else{
  const response=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined})
  status=response.status
  try{data=await response.json()}catch{throw Error('Resposta inválida do servidor.')}
 }
 if(status===401&&url!=='/api/login')return init().then(()=>{throw Error('Sessão encerrada.')})
 if(status>=400||!status)throw Error(data?.error||'Falha ao conectar ao computador.')
 return data
}
function notify(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3500)}
function render(html){applyTheme();root.innerHTML=html;window.FormigaI18n.localize(root);window.FormigaI18n.refreshMenu();lucide.createIcons();window.scrollTo(0,0)}
function showError(e){const msg=e.message==='Failed to fetch'?'Falha de conexão. Tente novamente.':e.message;if($('#error'))$('#error').textContent=msg;else notify(msg)}
async function init(){
 if(location.pathname.startsWith('/f/')){
  try{const publicId=decodeURIComponent(location.pathname.split('/')[2]);talk(await api('/form/'+encodeURIComponent(publicId)),true,publicId)}catch(e){render(`<div class="center"><div class="panel stack">${brand}${themeButton()}<h2>${h(e.message)}</h2></div></div>`)}
  return
 }
 if(android){pairLogin();return}
 const s=await api('/api/session')
 if(s.authorized)return go('forms')
 auth(s.setup)
}
function frame(html){
 render(`<div class="center"><div class="theme-float">${themeButton()}</div><div class="auth"><section class="poster">${brand}${art}<h1>Formulários conversacionais que viram dados privados para agentes de IA.</h1></section><section class="login stack">${html}</section></div></div>`)
}
function auth(setup){
 frame(`<div class="tag blue">Painel local</div><div><h2>${setup?'Crie sua senha':'Boas-vindas de volta'}</h2><p>${setup?'Essa senha protege seus formulários e respostas neste computador.':'Entre para gerenciar seus formulários.'}</p></div>
 <form class="stack"><label>Senha<input id="pass" required type="password" autocomplete="${setup?'new':'current'}-password" placeholder="${setup?'Pelo menos 10 caracteres':'Sua senha'}" maxlength="256"></label>
 ${setup?'<label>Confirmar senha<input id="confirm" required type="password" autocomplete="new-password" placeholder="Repita a senha"></label>':''}
 <div id="error" class="error"></div><button class="primary">${setup?'Criar senha e entrar':'Entrar no painel'} ${icon('arrow-right')}</button></form><small>${icon('lock-keyhole')} Acesso restrito a este computador</small>`)
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const password=$('#pass').value
  if(setup&&password!==$('#confirm').value)return showError(Error('As senhas precisam ser iguais.'))
  const form=e.currentTarget
  if(form.inert)return
  form.inert=true
  try{await api('/api/login',{password,setup});await go('forms')}catch(e){showError(e)}finally{form.inert=false}
 }
}
function pairLogin(){
 frame(`<div class="tag blue">Android / Pareamento</div><div><h2>Conecte seu PC</h2><p>Na mesma rede Wi-Fi, abra Conexões no computador e clique em Parear celular. Escolha o IP da sua rede.</p></div>
 ${button('scan','scan-line','Ler QR Code','primary')}<label>Ou cole o código de pareamento<textarea id="code" placeholder="IP:porta:certificado:código"></textarea></label>${button('connect','link','Conectar')}<small>O código vale por 3 minutos. Use apenas o código gerado pelo seu computador.</small><div id="error" class="error"></div>`)
}
window.scanned=value=>{if($('#code')){$('#code').value=value;connect().catch(showError)}}
async function connect(){
 await api('/pair',{value:$('#code').value.trim()})
 await go('forms')
}
const pages={forms:['panels-top-left','Formulários'],responses:['inbox','Respostas'],connections:['blocks','Conexões'],settings:['settings-2','Ajustes']}
function shell(content){
 formTheme='system'
 const total=state.forms.reduce((a,b)=>a+b.count,0)
 const u=state.update
 const notice=!android&&u?.available?`<div class="panel between wrap"><div><strong>Nova versão disponível: v${h(u.latest)}</strong> <small>(atual: v${h(u.current)})</small></div><div class="actions">${button('update-install','download','Atualizar agora','primary')} <a class="open-form" href="${h(u.releaseUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a></div></div>`:''
 render(`<aside>${brand}<nav class="nav">${Object.entries(pages).map(([k,[ico,title]])=>button('nav',ico,title,k===page?'active':'',k)).join('')}</nav>
 <div class="base"><div class="row">${icon('database')}<div><strong>${h(state.store.toUpperCase())}</strong><br><small>${total} respostas salvas</small></div></div>${button('logout','log-out','Sair','')}</div></aside>
 <main><header>${brand}<div class="row crumb"><span class="mono">FORMIGA</span>${icon('chevron-right')}${pages[page][1]}</div><div class="row"><span class="dot"></span><span class="mono desktop">${android?'Pareado':'Local'}</span>${themeButton()}${btn('refresh','refresh-cw','Atualizar')}</div></header><section class="content">${notice}${content}</section></main>`)
}
const title=(t,d='',action='',privateText=false)=>`<div class="head between"><div><h1>${h(t)}</h1>${d?'<p'+(privateText?' translate="no"':'')+'>'+h(d)+'</p>':''}</div>${action}</div>`
async function go(p){
 const current=++epoch
 const overview=await api('/api/overview')
 if(current!==epoch)return false
 state=overview;page=p
 if(state.mobile!=='Aguardando')pairs=[]
 if(p==='forms')forms()
 if(p==='connections')connections()
 if(p==='settings'){const config=android?null:await api('/api/config');const aiConfig=await api('/api/ai');if(current!==epoch)return false;state.config=config;state.aiConfig=aiConfig;settings()}
 if(p==='responses')await responses(current)
 return current===epoch
}
const question=(label='',type='text',options=[],required=true)=>({label,type,options,required})
const templates=[
 {title:'Feedback de produto',description:'Conte como foi sua experiência.',questions:[question('O que achou do produto?','choice',['Adorei','Gostei','Pode melhorar']),question('O que mudaria?','long'),question('Qual é seu e-mail?','email',[],false)]},
 {title:'Briefing de projeto',description:'Vamos conhecer sua ideia.',questions:[question('Como você se chama?'),question('O que quer construir?','long'),question('Qual o melhor e-mail para contato?','email')]}
]
function forms(){
 const list=state.forms
 shell(title('Formulários',list.length?list.length+' no total · '+list.filter(f=>f.active).length+' recebendo respostas':'Crie, compartilhe e acompanhe as conversas.',`<div class="actions">${state.ai?button('ai-draft','sparkles','Criar com IA'):''}${button('new','plus','Novo formulário','primary')}</div>`)+
 (list.length?`<div class="between wrap selection-bar"><label class="row"><input type="checkbox" id="all-forms"> Selecionar todos</label>
 <button type="button" class="line danger" data-action="delete-forms" disabled>${icon('trash-2')}<span>Excluir selecionados</span><span id="selection-count"></span></button></div>
 <dialog id="delete-dialog" class="panel" aria-labelledby="delete-heading"><div class="stack">
 <h2 id="delete-heading">Excluir formulários selecionados?</h2><ul translate="no"></ul><p id="delete-summary"></p>
 <p>As respostas e os links também serão excluídos. Esta ação não pode ser desfeita.</p>
 <div class="actions">${button('cancel-delete','x','Cancelar','line')}${button('confirm-delete','trash-2','Excluir definitivamente','line danger')}</div><div role="alert" class="error"></div></div></dialog>
 <div class="grid">${list.map(f=>`<article class="panel stack card">
 <div class="between"><div class="row"><input class="pick-form" type="checkbox" value="${h(f.id)}" aria-label="Selecionar ${h(f.title)}"><span class="badge ${f.active?'':'off'}">${f.active?'Ativo':'Pausado'}</span></div><div class="actions">${btn('edit','pencil','Editar',f.id)}${btn('toggle',f.active?'pause':'play',f.active?'Pausar':'Ativar',f.id)}</div></div>
 <div><h2 translate="no">${h(f.title)}</h2><p>${f.questions.length} perguntas</p></div>
 <div><span class="number">${f.count}</span> respostas</div>
 <div class="foot between"><div class="actions">${button('results','inbox','Ver respostas','line',f.id)}${f.active?button('talk','message-circle','Responder','dark',f.id):''}</div>${btn('share','share-2','Compartilhar',f.id)}</div></article>`).join('')}</div>`:
 `<section class="banner"><div class="stack"><span class="tag">Primeiros passos</span><h2>Uma pergunta<br>de cada vez.</h2><p>Escreva as perguntas. A Formiga organiza cada conversa em uma resposta estruturada.</p><div>${button('new','plus','Começar do zero','dark')}</div></div>${art}</section>
 <h3>Ou comece com um modelo</h3><div class="grid">${templates.map((t,i)=>`<button class="panel template" data-action="template" data-id="${i}"><span class="tile">${icon(i?'clipboard-list':'messages-square')}</span><span class="grow"><b>${t.title}</b><small>${t.questions.length} perguntas · Editável</small></span>${icon('arrow-up-right')}</button>`).join('')}</div>`))
 if(!list.length)return
 const all=$('#all-forms'),boxes=[...document.querySelectorAll('.pick-form')]
 const update=()=>{
  const count=boxes.filter(b=>b.checked).length
  all.checked=count===boxes.length
  all.indeterminate=count>0&&!all.checked
  $('#selection-count').textContent=count?'('+count+')':''
  $('[data-action="delete-forms"]').disabled=!count
 }
 all.onchange=()=>{for(const b of boxes)b.checked=all.checked;update()}
 for(const b of boxes)b.onchange=update
}
function editor(){
 epoch++
 const q=draft.questions
 shell(`<div class="editor"><div class="between">${button('back','arrow-left','Voltar','')}${button('save','check','Salvar formulário','primary')}</div>
 <h2>${draft.id?'Editar formulário':'Novo formulário'}</h2><div class="panel stack"><label>Título<input maxlength="90" id="title" value="${h(draft.title)}" placeholder="Ex. Pesquisa de satisfação"></label><label>Introdução opcional<input maxlength="300" id="desc" value="${h(draft.description)}"></label><label class="check"><input type="checkbox" id="active" ${draft.active?'checked':''}>Receber respostas</label><label>Tema do formulário público<select id="form-theme"><option value="system" ${(draft.theme||'system')==='system'?'selected':''}>Automático</option><option value="light" ${draft.theme==='light'?'selected':''}>Claro</option><option value="dark" ${draft.theme==='dark'?'selected':''}>Escuro</option></select></label></div>
 ${q.map((x,i)=>`<div class="stack panel field"><div class="between"><span class="tag blue">Pergunta ${i+1}</span><div class="actions">${i?btn('up','arrow-up','Subir',i):''}${i<q.length-1?btn('down','arrow-down','Descer',i):''}${q.length>1?btn('remove','trash-2','Remover',i):''}</div></div>
 <input class="label" aria-label="Pergunta ${i+1}" value="${h(x.label)}" maxlength="240" placeholder="Escreva uma pergunta">
 <div class="row wrap"><select aria-label="Tipo de resposta" class="type grow">${Object.entries({text:'Texto curto',long:'Texto longo',email:'E-mail',number:'Número',choice:'Escolha única'}).map(([k,v])=>`<option value="${k}" ${x.type===k?'selected':''}>${v}</option>`).join('')}</select><label class="check"><input type="checkbox" class="required" ${x.required?'checked':''}>Obrigatória</label></div>
 <label class="opts ${x.type==='choice'?'':'hidden'}">Opções, uma por linha (2 a 16)<textarea>${h(x.options.join('\n'))}</textarea></label></div>`).join('')}
 <div class="panel stack"><div class="between"><h3>${icon('link')} URL de acesso</h3><small>Salva no banco de dados</small></div><label>Caminho personalizado opcional<input id="custom-slug" maxlength="64" value="${h(draftSlug)}" placeholder="Ex. pesquisa-satisfacao (vazio gera automático)"></label></div>
 <div class="between wrap">${q.length<30?button('add','plus','Adicionar pergunta'):''}<div class="actions wrap">${button('save','check','Salvar formulário','line')}${button('save-url','link','Criar URL e salvar','primary')}</div></div></div>`)
 document.querySelectorAll('.type').forEach(t=>t.onchange=()=>t.closest('.field').querySelector('.opts').classList.toggle('hidden',t.value!=='choice'))
}
function readDraft(){
 draftSlug=$('#custom-slug')?.value||''
 draft.title=$('#title').value;draft.description=$('#desc').value;draft.active=$('#active').checked;draft.theme=$('#form-theme').value
 draft.questions=Array.from(document.querySelectorAll('.field'),el=>{
  const type=el.querySelector('select').value
  return question(el.querySelector('.label').value,type,type==='choice'?el.querySelector('textarea').value.split('\n').map(s=>s.trim()).filter(Boolean):[],el.querySelector('.required').checked)
 })
}
async function responses(current){
 const rows=await api('/api/responses?id='+encodeURIComponent(selected)+'&limit=20&offset='+offset)
 if(epoch!==current)return
 shell(title('Respostas','As mais recentes aparecem primeiro.',!android?button('export','download','Exportar JSON','primary'):'')+
 `<select id="filter" aria-label="Filtrar por formulário"><option value="">Todos os formulários</option>${state.forms.map(f=>`<option translate="no" value="${f.id}" ${f.id===selected?'selected':''}>${h(f.title)}</option>`).join('')}</select>
 ${rows.length?rows.map(r=>`<article class="panel stack"><div class="between wrap"><h3 translate="no">${h(r.title)}</h3><small>${new Date(r.created).toLocaleString(window.FormigaI18n.lang()==='pt'?'pt-BR':window.FormigaI18n.lang())} · ${h(r.source)}</small></div>${r.answers.map(a=>`<div class="answer"><small translate="no">${h(a.question)}</small><strong translate="no">${h(a.value||'—')}</strong></div>`).join('')}<details><summary class="mono">JSON</summary><pre>${h(JSON.stringify(r,null,2))}</pre></details></article>`).join(''):'<div class="panel stack"><h3>Nenhuma resposta por aqui.</h3><p>Os próximos envios aparecerão nesta tela.</p></div>'}
 <div class="actions">${offset?button('prev','arrow-left','Anterior'):''}${rows.length===20?button('next','arrow-right','Próxima'):''}</div>`)
 $('#filter').onchange=e=>{selected=e.target.value;offset=0;go(page).catch(showError)}
}
async function copy(value){
 if(android)android.copy(value)
 else await navigator.clipboard.writeText(value)
 notify('Copiado.')
}
function tunnelLabel(t){
 if(!t)return 'Desligado'
 if(t.status==='connected')return 'Conectado'
 if(t.status==='starting')return 'Iniciando…'
 if(t.status==='downloading')return 'Baixando cloudflared…'
 if(t.status==='error')return 'Erro'
 return 'Desligado'
}
function share(f,slug=''){
 epoch++
 const savedUrls=(state.urls||[]).filter(u=>u.formId===f.id).map(u=>state.hosting?.mode==='cloud'?{...u,url:state.publicUrl+'/f/'+u.slug}:u)
 const mainUrl=savedUrls[0]?.url||(state.publicUrl+'/f/'+f.id)
 const directUrl=state.publicUrl+'/f/'+f.id
 const t=state.tunnel
 const iframe=`<iframe title="Formulário" src="${h(mainUrl)}" width="100%" height="660" style="border:0"></iframe>`
 shell(`<div class="actions">${button('back','arrow-left','Voltar','')}${button('results','inbox','Ver respostas','line',f.id)}</div>${title('Compartilhar',f.title,'',true)}
 ${!f.active?'<p class="danger">Ative o formulário antes de compartilhar.</p>':''}
 ${state.hosting?.mode==='cloud'?`<div class="panel stack"><strong>${icon('cloud')} Hospedagem em nuvem</strong><small>Os formulários dependem do servidor na nuvem, não do PC. Verifique se o servidor está online.</small></div>`:t?.url?`<div class="panel between wrap"><div><strong>${icon('globe')} Túnel Cloudflare ativo</strong><br><small>Qualquer pessoa com o link pode responder, mesmo com a janela fechada.</small></div><div class="actions">${button('tunnel-stop','square','Parar túnel','line',f.id)}</div></div>`:
 state.hosting?.mode==='tunnel'&&/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(mainUrl)?`<div class="panel between wrap"><div><strong>${t?.status==='starting'||t?.status==='downloading'?'Conectando túnel Cloudflare…':'Endereço apenas local'}</strong><br><small>${h(t?.error||'Inicie o túnel Cloudflare para gerar um link HTTPS público automaticamente.')}</small></div><div class="actions">${button('tunnel-start','globe','Iniciar túnel Cloudflare','primary',f.id)}</div></div>`:''}
 <div class="stack panel"><div class="between wrap"><h3>${icon('link')} URLs salvas no banco de dados</h3><span class="badge ${savedUrls.length?'':'off'}">${savedUrls.length} criada${savedUrls.length===1?'':'s'}</span></div>
 <label>Criar nova URL (opcional: caminho personalizado)<input id="share-slug" maxlength="64" value="${h(slug)}" placeholder="Ex. contato-vendas (vazio gera automático)"></label>
 <div>${button('create-url','link','Criar URL no banco','primary',f.id)}</div>
 ${savedUrls.length?savedUrls.map((u,i)=>`<div class="stack" style="border-top:1px solid var(--line,rgba(128,128,128,.2));padding-top:12px"><code id="db-url-${i}">${h(u.url)}</code><div class="between wrap"><small>${new Date(u.created).toLocaleString(window.FormigaI18n.lang()==='pt'?'pt-BR':window.FormigaI18n.lang())} · /f/${h(u.slug)}</small><div class="actions">${button('copy','copy','Copiar','dark','db-url-'+i)} <a class="open-form" href="${h(u.url)}" target="_blank" rel="noopener noreferrer">Abrir formulário</a> ${button('delete-url','trash-2','Remover','line',u.slug)}</div></div></div>`).join(''):'<small>Nenhuma URL salva ainda. Clique em Criar URL no banco para gerar um endereço persistido.</small>'}</div>
 <div class="stack panel"><h3>Link direto (ID)</h3><code id="url">${h(directUrl)}</code><div>${button('copy','copy','Copiar link','dark','url')} <a class="open-form" href="${h(directUrl)}" target="_blank" rel="noopener noreferrer">Abrir formulário</a></div></div>
 <div class="stack panel"><h3>Incorporar no site</h3><code id="embed">${h(iframe)}</code><div>${button('copy','code','Copiar HTML','dark','embed')}</div></div>`)
 if(t?.wanted&&!t.url&&state.hosting?.mode==='tunnel'){
  const current=epoch
  setTimeout(async()=>{
   if(current!==epoch||!$('#url'))return
   try{
    const next=await api('/api/overview')
    if(current===epoch){
     const input=$('#share-slug'),focused=document.activeElement===input,selection=input?.selectionStart
     state=next;const updated=state.forms.find(x=>x.id===f.id)
     if(updated){share(updated,input?.value||'');if(focused){$('#share-slug')?.focus();$('#share-slug')?.setSelectionRange(selection,selection)}}
    }
   }catch{}
  },2500)
 }
}
function connections(){
 const pair=pairs[pairIndex]
 const t=state.tunnel
 const mcp={mcpServers:{formiga:{command:'node',args:[state.mcp]}}}
 shell(title('Conexões','Integrações do seu computador.')+(state.hosting?.mode==='cloud'?`<section class="panel stack"><h3>${icon('cloud')} Hospedagem em nuvem</h3><code>${h(state.publicUrl)}</code><small>Os formulários dependem do servidor na nuvem, não do PC. Verifique se o servidor está online.</small>${android?'':`<div><a class="open-form" href="${h(state.publicUrl+'/health')}" target="_blank" rel="noopener noreferrer">Verificar servidor</a> ${button('nav','settings-2','Ajustes','line','settings')}</div>`}</section>`:state.hosting?.mode==='local'||state.hosting?.mode==='custom'?`<section class="panel stack"><h3>${icon('globe')} Hospedagem</h3><code>${h(state.publicUrl)}</code>${android?'':`<div>${button('nav','settings-2','Ajustes','line','settings')}</div>`}</section>`:`<section class="panel stack"><div class="between wrap"><h3>${icon('globe')} Túnel Cloudflare (HTTPS público)</h3><span class="badge ${t?.status==='connected'?'':'off'}">${h(tunnelLabel(t))}</span></div>
 <p>Expõe apenas a porta pública de formulários via HTTPS gratuito (trycloudflare.com), mantendo o painel administrativo isolado no computador.</p>
 ${t?.url?`<code id="tunnel-url">${h(t.url)}</code>`:''}
 ${t?.error?`<p class="danger">${h(t.error)}</p>`:''}
 <div class="actions wrap">${t?.url?button('copy','copy','Copiar URL','line','tunnel-url')+button('tunnel-stop','square','Parar túnel','line'):button('tunnel-start','globe','Iniciar túnel Cloudflare','primary')+(t?.wanted?button('tunnel-stop','square','Parar túnel','line'):'')}</div>
 <small>Ao fechar a janela, o túnel continua ativo no PC. Para encerrar, use o menu da bandeja ou pare o túnel aqui.</small></section>`)+`
 <section class="panel stack"><div class="between"><h3>${icon('smartphone')} Android</h3><span class="badge">${h(state.mobile)}</span></div>
 ${android?'<p>Conectado ao painel via rede local. A sessão dura até 12 horas.</p>':`<p>Use a mesma rede Wi-Fi privada. Ao parear, o celular poderá ler respostas e editar formulários. Um novo código encerra o acesso anterior.</p>
 <div class="actions">${button('pair','qr-code','Parear celular','dark')}${button('stop','unlink','Desconectar')}</div>
 ${pair?`<p>Escaneie em até 3 minutos. Mantenha o código em segredo.</p><select id="ip">${pairs.map((p,i)=>`<option value="${i}" ${pairIndex===i?'selected':''}>${h(p.ip)}</option>`).join('')}</select><img class="qr" src="${pair.qr}" alt="QR de pareamento"><div>${button('paircopy','copy','Copiar código')}</div>`:''}`}</section>
 <section class="panel stack"><div class="between"><h3>${icon('blocks')} Servidor MCP</h3><span class="badge">stdio</span></div><p>Adicione o servidor ao cliente de IA de sua confiança. As ferramentas listar_formularios e listar_respostas têm acesso de leitura a todos os formulários.</p>
 ${android?'':`<pre id="mcp">${h(JSON.stringify(mcp,null,2))}</pre><div>${button('copy','copy','Copiar configuração','line','mcp')}</div><small>Requer Node.js 22.18+ e acesso à mesma pasta de dados do usuário.</small>`}</section>
 <section class="panel stack"><div class="between"><h3>${icon('messages-square')} Discord</h3><span class="badge off">${h(state.hosting?.mode==='cloud'?'Gerenciado na nuvem':state.discord)}</span></div><p>${state.hosting?.mode==='cloud'?'Configure os bots no servidor na nuvem, não no PC.':'Use /formiga para responder e /formiga-dados para consultar os últimos envios. Configure o bot e os IDs autorizados no .env do PC.'}</p></section><section class="panel stack"><div class="between"><h3>Telegram</h3><span class="badge off">${h(state.hosting?.mode==='cloud'?'Gerenciado na nuvem':state.telegram||'Desligado')}</span></div><p>Use /formiga e /formiga_ajuda em conversa privada com o bot.</p></section>`)
 if($('#ip'))$('#ip').onchange=e=>{pairIndex=Number(e.target.value);connections()}
}
function aiPanel(){
 const config=state.aiConfig
 return `<section class="panel stack" id="ai-panel"><div class="between"><h3>${icon('sparkles')} Provedores de IA (opcional)</h3><span class="badge ${config.active?'':'off'}">${config.active?'Ativo':'Desativado'}</span></div>
 <p>Selecione o serviço, preencha o modelo e a chave de API. As chaves ficam no computador conectado. Sem IA, o Formiga continua funcionando normalmente.</p>
 <label>Provedor<select id="ai-provider"><option value="">Desativado</option>${config.providers.map(p=>`<option value="${p.id}" ${p.id===config.active?'selected':''}>${h(p.label)}</option>`).join('')}</select></label>
 <div id="ai-fields" class="stack"></div><div class="actions">${button('ai-save','save','Salvar provedor','primary')}${button('ai-test','plug','Testar conexão','line')}</div>
 <div id="ai-status" role="status" aria-live="polite"></div><small>Testar conexão pode usar créditos do provedor. Apenas um texto de teste é enviado. Suas respostas não são transmitidas.</small></section>`
}
function aiFields(){
 const p=state.aiConfig.providers.find(p=>p.id===$('#ai-provider').value)
 $('#ai-fields').innerHTML=p?`<label>ID do modelo<input id="ai-model" maxlength="200" value="${h(p.model)}" placeholder="${p.id==='ollama'?'Ex. qwen3:4b':'ID do modelo no provedor'}"></label>
 ${p.id==='ollama'?`<label>Endereço do Ollama<input id="ai-url" value="${h(p.url)}" placeholder="http://127.0.0.1:11434"></label><small>O Ollama precisa estar aberto no computador e o modelo instalado. Sem chave de API.</small>`:`<label>Chave de API (opcional para salvar)<input id="ai-key" type="password" autocomplete="new-password" maxlength="4096" placeholder="${p.configured?'Chave salva — vazio mantém':'Cole sua chave de API'}"></label>${p.configured?'<label class="check"><input id="ai-clear" type="checkbox">Remover chave salva</label>':''}`}
 ${p.id==='cloudflare'?`<label>Account ID<input id="ai-account" maxlength="32" value="${h(p.account)}" placeholder="ID da conta Cloudflare"></label>`:''}`:'<small>Ative um provedor para usar os recursos de IA.</small>'
 $('#ai-status').textContent=''
 document.querySelector('[data-action="ai-test"]').disabled=!p
}
function aiValues(){return {id:$('#ai-provider').value,model:$('#ai-model')?.value||'',key:$('#ai-key')?.value||'',clearKey:$('#ai-clear')?.checked||false,account:$('#ai-account')?.value||'',url:$('#ai-url')?.value||''}}
function aiDraftPage(){
 epoch++
 shell(`<div class="editor"><div>${button('back','arrow-left','Voltar','')}</div><section class="panel stack"><h2>Criar formulário com IA</h2><p>Descreva o objetivo do formulário. Só esse texto será enviado ao modelo escolhido. Não inclua dados privados.</p><label>Descrição<textarea id="ai-prompt" maxlength="3000" placeholder="Ex. Pesquisa de satisfação com cinco perguntas sobre atendimento."></textarea></label>${button('ai-generate','sparkles','Gerar rascunho','primary')}<div id="ai-status" role="status"></div><small>O rascunho abrirá no editor para revisão e permanecerá pausado até você ativá-lo.</small></section></div>`)
}
function updatePanel(){
 if(android||!state.update)return ''
 const u=state.update
 const label=u.available?'Nova versão v'+u.latest:u.status==='up-to-date'?'Atualizado':u.status==='error'?'Erro':u.status==='ready'?'Pronto':'Automático'
 return `<section class="panel stack"><div class="between wrap"><h3>${icon('download')} Atualizações (GitHub)</h3><span class="badge ${u.available?'':'off'}">${h(label)}</span></div>
 <p>Versão atual: <strong class="mono">v${h(u.current)}</strong>${u.latest?' · Última no GitHub: <strong class="mono">v'+h(u.latest)+'</strong>':''}</p>
 <small>Verifica automaticamente no GitHub e valida o hash SHA-256 oficial antes de instalar. Defina AUTO_UPDATE=off no .env para desativar.</small>
 <div class="actions wrap">${button('update-check','refresh-cw','Verificar atualizações','line')}${u.available?button('update-install','download','Baixar e atualizar','primary'):''} <a class="open-form" href="${h(u.releaseUrl)}" target="_blank" rel="noopener noreferrer">Ver releases</a></div>
 <div id="update-status" role="status" aria-live="polite">${h(u.error||(u.savedPath?'Salvo e verificado em: '+u.savedPath:''))}</div></section>`
}
const botSections={
 discord:{key:'DISCORD_SERVERS',label:'Servidor Discord',add:'Adicionar servidor Discord',fields:['ID do servidor','ID do canal (opcional)','IDs dos administradores (opcional)']},
 telegram:{key:'TELEGRAM_CHATS',label:'Chat Telegram',add:'Adicionar chat Telegram',fields:['ID do chat','IDs dos administradores (opcional)']}
}
function botRow(platform,values=[]){
 const section=botSections[platform]
 return `<fieldset class="bot-row stack"><div class="between"><strong>${section.label}</strong>${button('remove-target','trash-2','Remover','line danger')}</div>
 ${section.fields.map((label,i)=>`<label>${label}<input type="text" autocomplete="off" spellcheck="false" value="${h(values[i])}" placeholder="${i===section.fields.length-1?'123,456':platform==='telegram'?'-100…':'123…'}"></label>`).join('')}</fieldset>`
}
function botRows(platform){
 const section=botSections[platform],saved=state.config[section.key]
 return `<div class="bot-rows" id="${platform}-targets">${saved?saved.split(';').map(row=>botRow(platform,row.split('|'))).join(''):''}</div>${button('add-target','plus',section.add,'line',platform)}`
}
function serverFields(){
 const saved=state.config._saved||{}
 const fields=[

  ['DISCORD_TOKEN','Token Discord (opcional)'],['DISCORD_GUILD_ID','ID servidor Discord (opcional)'],
  ['DISCORD_CHANNEL_ID','ID canal Discord (opcional)'],['DISCORD_ADMINS','IDs administradores Discord (opcional)'],
  ['TELEGRAM_TOKEN','Token Telegram (opcional)'],['TELEGRAM_CHAT_ID','ID chat Telegram (opcional)'],['TELEGRAM_ADMINS','IDs administradores Telegram (opcional)']
 ]
 const field=([k,t])=>{
  const token=k.endsWith('_TOKEN')
  if(token)return `<div><label for="cfg-${k}">${t}</label>
  <div class="database-secret"><input id="cfg-${k}" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" placeholder="${saved[k]?'••••••••••••••••':'Cole o token'}">
  <button type="button" class="icon" data-action="toggle-token" data-id="${k}" aria-controls="cfg-${k}" aria-label="Mostrar token" title="Mostrar token" aria-pressed="false">${icon('eye')}</button></div>
  ${saved[k]?'<small>Vazio mantém o valor atual</small>':''}</div>`
  return `<label>${t}<input id="cfg-${k}" type="text" value="${h(state.config[k])}"></label>`
 }
 const mode=state.config.HOSTING_MODE||''
 const cloud=mode==='cloud'
 const modes=[['','Automático (configuração atual)'],['local','Hospedagem local'],['tunnel','Túnel Cloudflare'],['custom','Domínio próprio / proxy'],['cloud','Hospedagem em nuvem']]
 return `<div class="panel stack" id="server-settings"><h3>Configuração do servidor</h3>
 <div class="panel stack hosting-settings">
 <h3>${icon('cloud')} Hospedagem</h3>
 <label>Modo de hospedagem<select id="cfg-hosting">${modes.map(([k,label])=>`<option value="${k}" ${mode===k?'selected':''}>${label}</option>`).join('')}</select></label>
 <div id="hosting-url" class="stack"><label>URL pública do servidor<input id="cfg-PUBLIC_URL" type="url" value="${h(state.config.PUBLIC_URL)}" placeholder="https://forms.exemplo.com" maxlength="4096"></label></div>
 <div id="hosting-port">${field(['PUBLIC_PORT','Porta pública (opcional)'])}</div>
 <div id="cloud-help" class="stack ${cloud?'':'hidden'}">
 <p>Use este modo para receber respostas mesmo com o PC desligado.</p>
 <small>1. Hospede o projeto em uma VPS ou plataforma compatível com Node.js/Docker.</small>
 <small>2. Configure STORE=postgres, DATABASE_URL com o mesmo banco abaixo e PUBLIC_URL com o domínio HTTPS do servidor.</small>
 <small>3. Use o Dockerfile do projeto ou o comando abaixo (após npm ci --omit=dev).</small>
 <code id="cloud-command">npm run cloud</code><div>${button('copy','copy','Copiar comando','line','cloud-command')}</div>
 <small>Configure os bots no servidor na nuvem, não no PC.</small>
 <small>Salvar não cria uma hospedagem automaticamente. O servidor na nuvem precisa estar online.</small>
 ${cloud&&state.config.PUBLIC_URL?`<div><a class="open-form" href="${h(state.config.PUBLIC_URL.replace(/\/+$/,'')+'/health')}" target="_blank" rel="noopener noreferrer">Verificar servidor</a></div>`:''}
 </div></div>
 <label>Banco de dados<select id="cfg-store">${['sqlite','json','postgres'].map(k=>`<option ${(state.config.STORE||state.store)===k?'selected':''}>${k}</option>`).join('')}</select></label>
 <div><label for="cfg-DATABASE_URL">URL PostgreSQL</label>
 <div class="database-secret"><input id="cfg-DATABASE_URL" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="4096" placeholder="${saved.DATABASE_URL?'••••••••••••••••':'Cole a URL postgresql:// do Neon ou Supabase'}">
 <button type="button" class="icon" data-action="toggle-db" aria-controls="cfg-DATABASE_URL" aria-label="Mostrar URL PostgreSQL" title="Mostrar URL PostgreSQL" aria-pressed="false">${icon('eye')}</button></div>
 ${saved.DATABASE_URL?'<small>URL salva. Deixe em branco para manter.</small>':''}</div>
 <div id="local-bots" class="stack">${fields.filter(([k])=>k.startsWith('DISCORD_')).map(field).join('')}${botRows('discord')}${button('discord-sync','refresh-cw','Sincronizar comandos Discord','line')}<div id="discord-sync-status" role="status" aria-live="polite"></div>
 ${fields.filter(([k])=>k.startsWith('TELEGRAM_')).map(field).join('')}${botRows('telegram')}${button('telegram-sync','refresh-cw','Sincronizar comandos Telegram','line')}<div id="telegram-sync-status" role="status" aria-live="polite"></div></div>
 ${button('configsave','save','Salvar configurações','primary')}
 <div id="cfg-status" role="status" aria-live="polite"></div>
 <small>As alterações são aplicadas ao salvar. Trocar de banco não transfere os dados.</small></div>`
}
function maskDatabase(){
 const input=$('#cfg-DATABASE_URL')
 if(!input)return
 input.type='password'
 if(input.dataset.saved){input.value='';delete input.dataset.saved}
 const eye=$('[data-action="toggle-db"]')
 eye.setAttribute('aria-pressed','false')
 eye.title='Mostrar URL PostgreSQL'
 eye.setAttribute('aria-label',eye.title)
 eye.innerHTML=icon('eye')
 lucide.createIcons()
}
window.addEventListener('blur',maskDatabase)
function setTokenVisibility(k,visible){
 if(!['DISCORD_TOKEN','TELEGRAM_TOKEN'].includes(k))return
 const input=$('#cfg-'+k),eye=$('[data-action="toggle-token"][data-id="'+k+'"]')
 if(!input||!eye)return
 input.type=visible?'text':'password'
 eye.setAttribute('aria-pressed',String(visible))
 eye.title=visible?'Ocultar token':'Mostrar token'
 eye.setAttribute('aria-label',eye.title)
 eye.innerHTML=icon(visible?'eye-off':'eye')
 lucide.createIcons()
}
function maskTokens(){for(const k of ['DISCORD_TOKEN','TELEGRAM_TOKEN'])if($('#cfg-'+k)?.type==='text')setTokenVisibility(k,false)}
window.addEventListener('blur',maskTokens)
document.addEventListener('visibilitychange',()=>{if(document.hidden)maskTokens()})
async function toggleDatabase(){
 const input=$('#cfg-DATABASE_URL')
 if(input.type==='text')return maskDatabase()
 if(!input.value&&state.config._saved?.DATABASE_URL){
  const result=await api('/api/config/reveal-database',{})
  if(!input.isConnected||input.value||document.hidden||$('#server-settings').inert)return
  input.value=result.DATABASE_URL
  input.dataset.saved='true'
  input.oninput=()=>{delete input.dataset.saved}
 }
 input.type='text'
 const eye=$('[data-action="toggle-db"]')
 eye.setAttribute('aria-pressed','true')
 eye.title='Ocultar URL PostgreSQL'
 eye.setAttribute('aria-label',eye.title)
 eye.innerHTML=icon('eye-off')
 lucide.createIcons()
}
function settings(){
 const config=android?'':serverFields()
 shell(title('Ajustes')+updatePanel()+aiPanel()+config+`<div class="panel stack"><h3>${icon('database')} Banco de dados</h3><strong>${h(state.store.toUpperCase())}</strong><p>Cada banco mantém seus próprios dados.</p>
 ${android?'':`<code id="env">${h(state.envFile)}</code><div>${button('copy','copy','Copiar caminho','line','env')}</div>`}
 <h3>Endereço dos formulários</h3><code>${h(state.publicUrl)}</code></div>
 <div class="panel stack"><h3>Sessão</h3><p>${android?'Ao sair, o acesso pelo celular será encerrado neste aparelho.':'O painel local pede sua senha ao iniciar uma nova sessão.'}</p><div>${button('logout','log-out','Sair','line danger')}</div></div>`)
 $('#ai-provider').onchange=aiFields;aiFields()
 if(!android){
  const mode=$('#cfg-hosting')
  const updateHosting=()=>{
   maskTokens()
   const cloud=mode.value==='cloud'
   $('#cloud-help').classList.toggle('hidden',!cloud)
   $('#hosting-url').classList.toggle('hidden',['local','tunnel'].includes(mode.value))
   $('#hosting-port').classList.toggle('hidden',cloud)
   $('#local-bots').classList.toggle('hidden',cloud)
   $('#cfg-store').disabled=cloud
  }
  mode.onchange=()=>{if(mode.value==='cloud')$('#cfg-store').value='postgres';updateHosting()}
  updateHosting()
 }
}
function talk(f,external=false,publicId=f.id){
 epoch++
 formTheme=f.theme||'system'
 conversation={f,external,publicId,values:[],step:0,sending:false}
 draw()
}
function draw(){
 const active=conversation,{f,external,values,step,publicId}=active,q=f.questions[step],v=values[step]||'',last=step===f.questions.length-1
 render(`<div class="center"><section class="talk stack"><div class="between">${brand}<div class="actions">${themeButton()}${external?'':button('back','x','Fechar','')}</div></div><div class="panel stack">
 <div class="stack"><div class="between"><small class="mono">PERGUNTA ${step+1} / ${f.questions.length}</small><small>${q.required?'Obrigatória':'Opcional'}</small></div><div class="progress"><div style="width:${(step+1)/f.questions.length*100}%"></div></div><h1 translate="no">${h(f.title)}</h1>${!step&&f.description?'<p translate="no">'+h(f.description)+'</p>':''}</div>
 ${step&&values[step-1]?`<div class="reply" translate="no">${h(values[step-1].slice(0,150))}</div>`:''}
 <div class="bubble" translate="no">${h(q.label)}</div><form class="stack">
 ${q.type==='choice'?q.options.map((o,k)=>button('choice',v===o?'circle-check':'circle',o,'line choice '+(v===o?'selected':''),k)).join(''):q.type==='long'?`<textarea maxlength="3000" id="value" placeholder="Digite sua resposta…">${h(v)}</textarea>`:`<input id="value" type="${q.type==='email'?'email':'text'}" inputmode="${q.type==='number'?'decimal':q.type==='email'?'email':'text'}" value="${h(v)}" maxlength="300" placeholder="Digite sua resposta…">`}
 <div class="error" id="error"></div><div class="between"><div>${step?button('previous','arrow-left','Voltar',''):''}</div><button class="primary" id="submit">${last?'Enviar':'Continuar'} ${icon(last?'send':'arrow-right')}</button></div></form></div><small>${icon('lock-keyhole')} As respostas serão enviadas ao responsável pelo formulário.</small></section></div>`)
 $('form').onsubmit=async e=>{
  e.preventDefault()
  if(active.sending||active!==conversation)return
  const answer=($('#value')?.value??values[step]??'').trim()
  if(!answer&&q.required)return showError(Error('Responda para continuar.'))
  if(answer&&q.type==='number'&&!/^[+-]?\d+([.,]\d+)?$/.test(answer))return showError(Error('Digite um número válido.'))
  values[step]=answer
  if(!last){conversation.step++;draw();return}
  active.sending=true
  const form=e.currentTarget,current=epoch
  form.inert=true
  $('#submit').disabled=true
  try{
   await api((android?'/api/submit/':'/form/')+encodeURIComponent(publicId),{answers:[...values],revision:f.revision})
   if(active!==conversation||current!==epoch)return
   render(`<div class="center"><div class="panel stack">${brand}${themeButton()}<h2>Resposta recebida!</h2><p>Obrigado pelo seu tempo.</p>${external?'':button('back','arrow-left','Voltar aos formulários','dark')}</div></div>`)
  }catch(e){if(active===conversation&&current===epoch){showError(e);if($('#submit'))$('#submit').disabled=false}}finally{active.sending=false;form.inert=false}
 }
}
async function action(a,id){
 const f=state?.forms.find(f=>f.id===id)
 switch(a){
 case 'theme':{const current=document.documentElement.dataset.theme;themeChoice=current==='dark'?'light':'dark';try{localStorage.setItem(location.pathname.startsWith('/f/')?'formiga-public-theme':'formiga-theme',themeChoice)}catch{}applyTheme();return}
 case 'scan':return android.scan()
 case 'connect':return connect()
 case 'refresh':return go(page)
 case 'nav':selected='';offset=0;return go(id)
 case 'ai-draft':return aiDraftPage()
 case 'ai-generate':{
  const current=epoch,status=$('#ai-status');status.textContent='Gerando rascunho…'
  try{const result=await api('/api/ai/draft',{prompt:$('#ai-prompt').value});if(current===epoch&&status.isConnected){draft=result;draftSlug='';editor()}}
  catch(e){if(status.isConnected)status.textContent=e.message}
  return
 }
 case 'ai-save':{
  const values=aiValues(),status=$('#ai-status')
  try{const config=await api('/api/ai',values);if(status.isConnected){
   state.aiConfig=config;state.ai=config.active
   $('#ai-panel').outerHTML=aiPanel();$('#ai-provider').onchange=aiFields;aiFields()
   window.FormigaI18n.localize($('#ai-panel'));lucide.createIcons()
   $('#ai-status').textContent='Provedor salvo.'
  }}
  catch(e){if(status.isConnected)status.textContent=e.message}
  return
 }
 case 'ai-test':{
  const status=$('#ai-status');status.textContent='Testando conexão…'
  try{await api('/api/ai/test',aiValues());if(status.isConnected)status.textContent='Conexão bem-sucedida. O modelo respondeu.'}
  catch(e){if(status.isConnected)status.textContent=e.message}
  return
 }
 case 'add-target':{
  const group=$('#'+id+'-targets')
  group.insertAdjacentHTML('beforeend',botRow(id))
  window.FormigaI18n.localize(group);lucide.createIcons()
  group.lastElementChild.querySelector('input').focus()
  return
 }
 case 'discord-sync':case 'telegram-sync':{
  const platform=a==='discord-sync'?'discord':'telegram'
  const status=$('#'+a+'-status'),control=$('[data-action="'+a+'"]');control.disabled=true;status.textContent='Sincronizando comandos…';
  try{const result=await api('/api/'+platform+'/sync',{});status.textContent=result.count+' comandos registrados com sucesso.'}catch(e){status.textContent=e.message}finally{control.disabled=false}return
 }
 case 'toggle-db':return toggleDatabase()
 case 'toggle-token':return setTokenVisibility(id,$('#cfg-'+id)?.type==='password')
 case 'configsave':{
  maskDatabase()
  maskTokens()
  const panel=$('#server-settings'),status=$('#cfg-status')
  const values={STORE:$('#cfg-store').value,HOSTING_MODE:$('#cfg-hosting').value}
  for(const input of panel.querySelectorAll('input[id^="cfg-"]'))values[input.id.slice(4)]=input.value.trim()
  for(const [platform,section] of Object.entries(botSections)){
   const rows=[]
   for(const row of panel.querySelectorAll('#'+platform+'-targets .bot-row')){
    const inputs=[...row.querySelectorAll('input')]
    const parts=inputs.map(input=>input.value.trim().replace(/\s*,\s*/g,','))
    const bad=parts.findIndex((v,i)=>i===0?!(platform==='telegram'?/^-?[1-9]\d{0,19}$/:/^[1-9]\d{0,19}$/).test(v):v&&!(i===parts.length-1?/^[1-9]\d{0,19}(,[1-9]\d{0,19})*$/:/^[1-9]\d{0,19}$/).test(v))
    if(bad!==-1){inputs[bad].focus();status.textContent='Confira o ID em '+section.label+'.';return}
    rows.push(parts.join('|'))
   }
   values[section.key]=rows.join(';')
  }
  if(['local','tunnel'].includes(values.HOSTING_MODE))values.PUBLIC_URL=''
  if(values.HOSTING_MODE==='cloud')values.PUBLIC_PORT=''
  panel.inert=true
  status.textContent='Verificando configurações…'
  try{
   await api('/api/config',values)
   if(!panel.isConnected)return
   selected='';offset=0
   const y=window.scrollY
   await go('settings')
   if(page==='settings'&&$('#cfg-status')){
    $('#cfg-status').textContent='Configurações salvas e aplicadas.'
    window.scrollTo(0,y)
   }
   notify('Configurações salvas e aplicadas.')
  }catch(e){status.textContent=e.message;throw e}
  finally{panel.inert=false}
  return
 }
 case 'update-check':{
  const st=$('#update-status');if(st)st.textContent='Verificando atualizações no GitHub…'
  state.update=await api('/api/update/check',{})
  if(page==='settings')settings()
  notify(state.update.available?'Nova versão disponível: v'+state.update.latest:state.update.error||'Você já está na versão mais recente.')
  return
 }
 case 'update-install':{
  const st=$('#update-status');if(st)st.textContent='Baixando e verificando SHA-256…'
  notify('Baixando e verificando atualização…')
  const res=await api('/api/update/install',{})
  state.update=res
  if(res.restarting){notify('Atualização verificada! Reiniciando aplicativo…');return}
  if(page==='settings')settings()
  notify('Atualização verificada e salva em: '+res.savedPath)
  return
 }
 case 'tunnel-start':{
  notify('Iniciando túnel Cloudflare…')
  const current=epoch,status=await api('/api/tunnel/start',{})
  if(current!==epoch)return
  if(status.status!=='connected')return notify('Túnel Cloudflare não conectado.')
  notify('Túnel Cloudflare conectado!')
  if(id){if(!await go('forms'))return;const target=state.forms.find(x=>x.id===id);return target?share(target):forms()}
  return go(page)
 }
 case 'tunnel-stop':{
  const current=epoch;await api('/api/tunnel/stop',{})
  if(current!==epoch)return
  notify('Túnel Cloudflare encerrado.')
  if(id){if(!await go('forms'))return;const target=state.forms.find(x=>x.id===id);return target?share(target):forms()}
  return go(page)
 }
 case 'logout':pairs=[];if(android)android.logout();else await api('/api/logout',{});return init()
 case 'back':return go('forms')
 case 'new':case 'template':case 'edit':
  draftSlug='';draft=structuredClone(f||{active:true,...(a==='template'?templates[id]:{title:'',description:'',questions:[question()]})});return editor()
 case 'toggle':await api('/api/forms/'+id,{...f,active:!f.active},'PUT');return go('forms')
 case 'up':case 'down':case 'add':case 'remove':{
  readDraft()
  const list=draft.questions
  if(a==='add')list.push(question())
  else if(a==='remove')list.splice(+id,1)
  else list.splice(+id+(a==='up'?-1:1),0,list.splice(+id,1)[0])
  const y=window.scrollY
  editor();window.scrollTo(0,a==='add'?document.body.scrollHeight:y);return
 }
 case 'save':case 'save-url':{
  if(savingDraft)return
  savingDraft=true
  const panel=$('.editor'),current=epoch
  let saved
  try{
   readDraft();const slug=draftSlug.trim()
   panel.inert=true
   saved=await api('/api/forms'+(draft.id?'/'+draft.id:''),draft,draft.id?'PUT':'POST')
   // A URL conflict must not turn the next attempt into a second form.
   if(current===epoch)draft=structuredClone(saved)
   if(a==='save-url'){
    try{await api('/api/urls',{formId:saved.id,slug})}
    catch(e){if(current===epoch)notify('Formulário salvo. Não foi possível criar a URL: '+e.message);return}
   }
   if(current!==epoch)return
   notify(a==='save-url'?'Formulário salvo e URL criada no banco.':'Formulário salvo.')
   if(await go('forms'))share(saved)
  }finally{savingDraft=false;if(panel?.isConnected)panel.inert=false}
  return
 }
 case 'create-url':{
  const slug=($('#share-slug')?.value||'').trim()
  await api('/api/urls',{formId:id,slug})
  notify('URL criada no banco de dados.')
  await go('forms');return share(state.forms.find(x=>x.id===id)||f)
 }
 case 'delete-forms':{
  const dialog=$('#delete-dialog')
  const ids=new Set([...document.querySelectorAll('.pick-form:checked')].map(b=>b.value))
  if(!ids.size)return
  if(ids.size>500)return notify('Selecione até 500 formulários por vez.')
  const items=state.forms.filter(f=>ids.has(f.id))
  dialog.querySelector('ul').innerHTML=items.map(f=>'<li>'+h(f.title)+'</li>').join('')
  $('#delete-summary').textContent=items.length+' formulário(s) · '+items.reduce((n,f)=>n+f.count,0)+' resposta(s) · '+state.urls.filter(u=>ids.has(u.formId)).length+' URL(s)'
  dialog.querySelector('.error').textContent=''
  dialog.dataset.ids=JSON.stringify([...ids])
  dialog.showModal()
  return
 }
 case 'cancel-delete':return $('#delete-dialog').close()
 case 'confirm-delete':{
  const dialog=$('#delete-dialog')
  if(!dialog?.open)return
  const cancel=dialog.querySelector('[data-action=cancel-delete]')
  cancel.disabled=true
  dialog.oncancel=e=>e.preventDefault()
  try{
   const result=await api('/api/forms/delete',{ids:JSON.parse(dialog.dataset.ids)})
   dialog.close()
   selected='';offset=0
   await go('forms')
   notify(result.count+' formulário(s) excluído(s).')
  }catch(e){if(dialog.open)dialog.querySelector('.error').textContent=e.message;else throw e}
  finally{cancel.disabled=false;dialog.oncancel=null}
  return
 }
 case 'delete-url':{
  const owner=(state.urls||[]).find(u=>u.slug===id)?.formId
  await api('/api/urls/delete',{slug:id})
  notify('URL removida.')
  await go('forms');const target=state.forms.find(x=>x.id===owner);return target?share(target):forms()
 }
 case 'results':selected=id;offset=0;return go('responses')
 case 'next':case 'prev':offset+=a==='next'?20:-20;return go('responses')
 case 'export':{
  const data=[]
  for(let i=0;;i+=100){const chunk=await api('/api/responses?id='+selected+'&offset='+i+'&limit=100');data.push(...chunk);if(chunk.length<100)break}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download='formiga-respostas.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);return
 }
 case 'share':return share(f)
 case 'talk':return talk(f)
 case 'choice':{
  if(conversation.sending)return
  const {values,step,f}=conversation
  const opt=f.questions[step].options[id]
  values[step]=values[step]===opt?'':opt;return draw()
 }
 case 'previous':if(conversation.sending)return;if($('#value'))conversation.values[conversation.step]=$('#value').value;conversation.step--;return draw()
 case 'copy':return copy($('#'+id).textContent)
 case 'paircopy':return copy(pairs[pairIndex].value)
 case 'pair':pairs=await api('/api/pair',{});pairIndex=0;await go('connections')
  {const session=pairs
   const refresh=setInterval(async()=>{
    if(session!==pairs||!document.querySelector('.qr'))return clearInterval(refresh)
    try{const data=await api('/api/overview');if(data.mobile!=='Aguardando'&&session===pairs&&document.querySelector('.qr')){clearInterval(refresh);pairs=[];state=data;connections()}}catch{clearInterval(refresh)}
   },3000)}
  return
 case 'stop':await api('/api/stop',{});pairs=[];return go('connections')
 }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action]')
 if(!b||b.disabled||b.closest('[inert]'))return
 if(b.dataset.action==='remove-target'){b.closest('.bot-row').remove();return}
 b.disabled=true
 try{await action(b.dataset.action,b.dataset.id)}catch(e){showError(e)}finally{b.disabled=false}
})
init().catch(showError)
