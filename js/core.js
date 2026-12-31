/* core.js - Estado, utilidades, navegação e renderização. Trecho movido do index.html original, sem mudança de lógica. */
const KEY='nl-gestao-v2';
let db={clients:[],projects:[],events:[],tasks:[],fin:[],people:[],holidays:[],hours:[],quick:[],timer:null,quotes:[],docs:[],preview:'',obra:[],orc:[],cfg:null,msgs:[],tpl:[],look:{},pdocs:[],pmsgs:[],rh:[],notifs:[],convs:[],cmsg:[],apr:[],fixas:[],forn:[],compras:[],base:[],ckt:[],play:[],pessoal:[],opp:[],contr:[],ectas:[],fpag:[],obq:[],links:[],ftpl:[],pform:[]};
try{const s=localStorage.getItem(KEY);if(s)db=Object.assign(db,JSON.parse(s))}catch(e){}
db.tasks.forEach(t=>{if(!t.status)t.status=t.done?((db.look&&db.look.statusDone)||'Finalizada'):((db.look&&db.look.status&&db.look.status[0])||'Não iniciada')}); /* etapa 6 */
db.quick=(db.quick||[]).filter(q=>!q.done);
db.events.forEach(e=>{if(String(e.id).startsWith('m')&&e.off===undefined)e.off=false});
(()=>{db.events.filter(e=>String(e.id).startsWith('m')).forEach(e=>{const t=db.tasks.find(x=>'m'+x.id===e.id);if(!t)return;if(t.pid){t.bd=e.data;t.bi=e.hora;t.bf=e.fim||'';db.events=db.events.filter(x=>x!==e)}else{db.tasks=db.tasks.filter(x=>x!==t)}})})();
var CL={on:false,db:null,user:null,uid:'',owner:false,snap:{},subs:[],offer:false,err:'',q:Promise.resolve(),seq:0,pend:{},names:{},busy:false};
const save=()=>{if(typeof duMode==='function'&&duMode())return;if(typeof approvedActor==='function'&&approvedActor())return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Não foi possível salvar neste navegador: o armazenamento está cheio (imagens de capa muito pesadas?).')}if(CL.on)cloudSave();if(typeof gcalTarefasCheck==='function')gcalTarefasCheck()}; /* 28/12/2026: tarefa com prazo sincroniza no Google Agenda a cada salvamento, por diferença */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* nome da etapa pra tela: o sufixo (arquitetônico)/(interiores) fica só
   no dado interno, que separa as tarefas dos dois blocos; na tela as
   seções já dizem de qual tipo é, então o nome sai limpo em toda tela */
const etNome=n=>String(n||'').replace(/ \((arquitetônico|interiores)\)$/,'');
/* ajuda discreta: ícone ? no canto, texto só ao passar o mouse ou clicar */
const ajuda=(txt,label)=>`<span class="ajuda"><button type="button" class="ajuda-btn" aria-label="${esc(label||'Ajuda')}" aria-expanded="false" onclick="event.stopPropagation();ajudaToggle(this)">?</button><span class="ajuda-txt" role="tooltip">${esc(txt)}</span></span>`;
function ajudaToggle(btn){const w=btn.parentElement,aberta=w.classList.toggle('aberta');btn.setAttribute('aria-expanded',aberta?'true':'false');document.querySelectorAll('.ajuda.aberta').forEach(x=>{if(x!==w){x.classList.remove('aberta');const b=x.querySelector('.ajuda-btn');if(b)b.setAttribute('aria-expanded','false')}})}
document.addEventListener('click',e=>{if(!(e.target.closest&&e.target.closest('.ajuda')))document.querySelectorAll('.ajuda.aberta').forEach(x=>{x.classList.remove('aberta');const b=x.querySelector('.ajuda-btn');if(b)b.setAttribute('aria-expanded','false')})});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.ajuda.aberta').forEach(x=>x.classList.remove('aberta'))});
/* Reordenar nas configurações (29/12/2026): arrastar por Pointer Events,
   mouse e toque. O HTML5 drag antigo punha ondragstart na alça, mas quem
   ficava draggable era o pai, então o evento nunca disparava na alça e
   arrastar não fazia nada. Aqui a alça captura o ponteiro, o alvo é o
   item sob o dedo/cursor e soltar chama a função de reordenar. */
function cfgDragDispatch(kind,id,alvoId,scope){
  if(kind==='etapa'&&typeof reordenarEtapa==='function')reordenarEtapa(id,alvoId);
  if(kind==='tpl'&&typeof tplMover==='function')tplMover(id,alvoId);
  if(kind==='quick'&&typeof qMover==='function')qMover(id,alvoId);
  if(kind==='tplsub'&&typeof tplSubMover==='function')tplSubMover(scope,id,alvoId);
  if(kind==='sub'&&typeof subMover==='function')subMover(scope,id,alvoId);
  if(kind==='ckln'&&typeof lnMover==='function')lnMover(scope,id,alvoId);
  if(kind==='ckitem'&&typeof ckMover==='function')ckMover(scope,id,alvoId);
  if(kind==='ckdisc'&&typeof ckDiscMover==='function')ckDiscMover(scope,id,alvoId);
  if(kind==='cksec'&&typeof ckSecMover==='function')ckSecMover(scope,id,alvoId);
  if(kind==='ckgrp'&&typeof ckGrpMover==='function')ckGrpMover(scope,id,alvoId);
}
function cfgDrag(ev,kind,id){
  if(ev.isPrimary===false||(ev.pointerType==='mouse'&&ev.button!==0))return;
  const handle=ev.currentTarget,src=handle.closest('[data-cfgdrag]');
  if(!src)return;
  const scope=src.getAttribute('data-cfgscope')||'';
  ev.preventDefault();ev.stopPropagation();
  try{handle.setPointerCapture(ev.pointerId)}catch(e){}
  const semDrag=e=>e.preventDefault();
  document.addEventListener('dragstart',semDrag,true);
  document.addEventListener('selectstart',semDrag,true);
  let alvo=null;
  src.classList.add('cfgdragging');
  const limpar=()=>{document.querySelectorAll('[data-cfgdrag].dov').forEach(x=>x.classList.remove('dov'))};
  const mover=e=>{
    e.preventDefault();
    const el=document.elementFromPoint(e.clientX,e.clientY);
    const cand=el&&el.closest?el.closest('[data-cfgdrag="'+kind+'"]'):null;
    /* subtarefa só troca dentro da mesma tarefa/template (scope) */
    alvo=cand&&cand!==src&&(cand.getAttribute('data-cfgscope')||'')===scope?cand:null;
    limpar();if(alvo)alvo.classList.add('dov');
  };
  const soltar=e=>{
    document.removeEventListener('pointermove',mover);
    document.removeEventListener('pointerup',soltar);
    document.removeEventListener('pointercancel',soltar);
    document.removeEventListener('dragstart',semDrag,true);
    document.removeEventListener('selectstart',semDrag,true);
    try{handle.releasePointerCapture(e.pointerId)}catch(x){}
    src.classList.remove('cfgdragging');limpar();
    if(e.type==='pointerup'&&alvo)cfgDragDispatch(kind,id,alvo.getAttribute('data-cfgid'),scope);
  };
  document.addEventListener('pointermove',mover,{passive:false});
  document.addEventListener('pointerup',soltar);
  document.addEventListener('pointercancel',soltar);
}
function cfgDragKey(ev,kind,id){
  if(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown')return;
  ev.preventDefault();
  const src=ev.currentTarget.closest('[data-cfgdrag]');if(!src)return;
  const scope=src.getAttribute('data-cfgscope')||'';
  const irmaos=[...document.querySelectorAll('[data-cfgdrag="'+kind+'"]')].filter(x=>(x.getAttribute('data-cfgscope')||'')===scope);
  const i=irmaos.indexOf(src),j=i+(ev.key==='ArrowUp'?-1:1);
  if(j<0||j>=irmaos.length)return;
  cfgDragDispatch(kind,id,irmaos[j].getAttribute('data-cfgid'),scope);
}
/* WhatsApp (28/12/2026): numero limpo, 55 na frente se vier so DDD+numero */
const waNum=t=>{let d=String(t||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===10||d.length===11)d='55'+d;return d.length>=12?d:''};
const waHref=t=>{const n=waNum(t);return n?'https://wa.me/'+n:''};
const WA_IC='<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true" style="vertical-align:-2px"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg>';
const waBtn=(t,rot)=>{const h=waHref(t);return h?`<a class="wa-btn" href="${h}" target="_blank" rel="noopener noreferrer" title="Abrir no WhatsApp" aria-label="Abrir no WhatsApp" onclick="event.stopPropagation()">${WA_IC}${rot?' '+esc(rot):''}</a>`:''};
const waTxt=t=>{const h=waHref(t);return h?`<a href="${h}" target="_blank" rel="noopener noreferrer" style="color:var(--brand)" title="Abrir no WhatsApp" onclick="event.stopPropagation()">${esc(t)}</a>`:esc(t||'')};
const brl=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const fd=d=>d?d.split('-').reverse().join('/'):'—';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const CS=['Lead','Em conversa','Proposta enviada','Cliente ativo','Concluído'];
const STG=[['lev','Levantamento'],['est','Estudo preliminar'],['cri','Projeto criativo'],['exe','Projeto executivo'],['orc','Orçamentos'],['obr','Obra']];
const GN=STG.map(x=>x[1]);
const TP=['Arquitetura residencial','Arquitetura comercial','Interiores residencial','Interiores comercial','Reforma','Paisagismo','Urbanismo','Consultoria','Outro'];
const ET=GN.concat(['Entregue']);
const TPL={'Levantamento':['Levantamento e medição'],'Estudo preliminar':['Estudo preliminar'],'Projeto criativo':['Modelagem 3D – ambiente 1','Modelagem 3D – ambiente 2','Revisões'],'Projeto executivo':['Projeto executivo'],'Obra':['Acompanhamento de obra']};
const EV=['Reunião com cliente','Visita à obra','Compras','Equipe','Outro'];
const FT=['Parcela','Extra','Custo'];
const S={
clients:{t:'cliente',f:[['nome','Nome','text'],['tel','WhatsApp','text'],['email','E-mail','email'],['origem','Como chegou até você','orig'],['cidade','Cidade','text'],['status','Status','sel',CS],['obs','Observações','area']]},
projects:{t:'projeto',f:[['nome','Nome do projeto','text'],['cid','Cliente','client'],['tipos','Tipo de projeto','ptipos'],['cidade','Cidade','text'],['endereco','Endereço da obra','text'],['metragem','Metragem (m²)','number'],['valor','Valor do projeto (R$)','number'],['parcelas','Nº de parcelas (criadas no financeiro)','number'],['venc1','Vencimento da 1ª parcela (vazio = sem data prevista)','date'],['contrato','Contrato assinado em','date'],['etapa','Etapa atual','sel',ET],['tags','Status','ptags'],['obs','Observações','area']]},
events:{t:'compromisso',f:[['titulo','Título','text'],['data','Data','date'],['hora','Hora','time'],['tipo','Tipo','sel',EV],['resp','Responsável','person'],['cid','Cliente','client'],['obs','Observações','area']]},
tasks:{t:'tarefa',f:[['txt','Tarefa','text'],['pid','Projeto','project'],['gp','Grupo','sel',GN],['resp','Responsável','person'],['prazo','Prazo','date'],['bi','Horário início','time'],['bf','Horário fim','time'],['obs','Observação','area']]},
fin:{t:'lançamento',f:[['desc','Descrição','text'],['pid','Projeto','project'],['cid','Cliente','client'],['tipo','Tipo','sel',FT],['valor','Valor (R$)','number'],['data','Vencimento (vazio = sem data prevista)','date'],['cat','Categoria da despesa','ocat'],['forma','Forma de pagamento','text'],['conta','Conta do escritório','ectas'],['pago','Pago','chk']]}
};
S.people={t:'membro',f:[['nome','Nome','text'],['funcao','Função','role'],['email','E-mail','email'],['tel','WhatsApp','text'],['aniv','Aniversário','date'],['cor','Cor nas etiquetas','cor']]};
S.holidays={t:'feriado',f:[['nome','Nome','text'],['data','Data','date']]};
const cn=id=>(db.clients.find(c=>c.id===id)||{}).nome||'';
const pn=id=>(db.projects.find(p=>p.id===id)||db.pessoal.find(p=>p.id===id&&p.k==='fprj')||{}).nome||'';
let view='home',cur='',wo=0,fm=iso(new Date()).slice(0,7);
let qa='',rz=0;
let pv='jr',so={};
let tv='board',tfp='*',tfj='*';
let ptab='jr',pfr='*',atab='pe';
let hmod='sem',ahm=iso(new Date()).slice(0,7),ot='opp',oc='';
let pedit=true;
let pc='',cm=iso(new Date()).slice(0,7);
let hv='proj',hm=iso(new Date()).slice(0,7),ap='',apo=0;
function nav(v,id){if(typeof duMode==='function'&&duMode()){render();return}if(typeof inviteNeedsLink==='function'&&inviteNeedsLink()){render();return}if(v==='tasks'){v='agenda';atab='tk'}else if(v==='agenda'){atab='pe';if(typeof ME==='function')ap=ME()}view=v;cur=id||'';Q={};etm=false;if(v==='project')ptab='vg';document.body.classList.remove('menu');render();window.scrollTo(0,0)}
/* Acesso aprovado sem ficha: somente leitura de verdade na tela.
   Navegar, buscar e filtrar continua; campo de edição, botão que grava,
   arrastar, colar imagem e formulário ficam bloqueados. save()/cloudSave()
   já não gravam pra esse acesso; isto impede a edição aparecer na tela. */
const roAtivo=()=>typeof approvedActor==='function'&&!!approvedActor();
const roMutante=/\b(save|cloudSave|cloudPush|openF|openEv|openQk|popSave|popQDel|del|delRow|add[A-Z]|ed|set[A-Z]|tg[A-Z]|approvedAdd|approvedRevoke|approvedDelete|inviteCodeGenerate|inviteCodeCancel|du[A-Z]\w*|pickPhoto|imgUp|ntSave|ntCmd|ntImg|ntPaste|ntDrop|cvSend|cvCreate|cvDel|cvLeave|cvAdd|cvReact|sendMsg|startT|stopT|genFixas|permSet|rolesSave|cloudPush|linkSet|gcalSync|gcalRemove)\s*\(/;
function roHandlerOk(code){
  code=String(code||'').trim(); if(!code)return true;
  if(roMutante.test(code))return false;
  /* só navegação, busca, filtro, abrir/fechar painel e imprimir/copiar */
  return /^(nav\(|render\(\)|qSet\(|NL_LOGOUT\(\)|popClose\(\)|ajudaToggle\(|window\.print\(\)|pdf\w*\(|copy\w*\(|ckTog\w*\(|lkTog\(|scrollChat\(\)|drawUsr\(\)|drawBell\(\)|drawGcal\(\)|event\.stopPropagation\(\);?\s*(nav\(|render\(\))?|[\w.]+\s*(\+\+|--|=[^;]*);\s*render\(\)|[\w.]+\s*(\+\+|--);\s*render\(\)|usrOpen=[^;]+;\s*drawUsr\(\)|bellOpen=[^;]+;\s*drawBell\(\)|gcalOpen=[^;]+;\s*drawGcal\(\)|document\.getElementById\('dlg'\)\.close\(\)|\$\('#dlg'\)\.close\(\))/.test(code);
}
function roCampoOk(el){
  if(!el||!el.tagName)return true;
  if(el.type==='search'||/^q_/.test(el.id||''))return true;
  const code=el.getAttribute&&(el.getAttribute('onchange')||el.getAttribute('oninput')||'');
  return !!code&&roHandlerOk(code);
}
function applyReadOnly(){
  const ro=roAtivo();
  document.body.classList.toggle('readonly',ro);
  if(!ro)return;
  document.querySelectorAll('#main input,#main select,#main textarea,#pop input,#pop select,#pop textarea,#dlg input,#dlg select,#dlg textarea').forEach(el=>{
    if(roCampoOk(el))return;
    el.disabled=true;el.title='Somente leitura';
  });
  document.querySelectorAll('#main [contenteditable="true"],#pop [contenteditable="true"],#dlg [contenteditable="true"]').forEach(el=>{
    el.setAttribute('contenteditable','false');el.title='Somente leitura';
  });
  document.querySelectorAll('#main button,#pop button,#dlg button,#bell button').forEach(b=>{
    const code=b.getAttribute('onclick')||'';
    const txt=(b.textContent||'').trim();
    const mutante=!roHandlerOk(code)||(!code&&b.type==='submit')||
      /^(＋|\+)?\s*(novo|nova|adicionar|editar|excluir|salvar|enviar|aprovar|revogar|gerar|vincular|registrar|iniciar|parar|alterar|trocar|remover|criar|lançar|concluir)\b/i.test(txt);
    if(mutante){b.disabled=true;b.title='Somente leitura'}
  });
}
document.addEventListener('click',e=>{
  if(!roAtivo())return;
  const b=e.target.closest&&e.target.closest('button');
  if(!b||b.closest('aside nav'))return;
  const code=b.getAttribute('onclick')||'';
  if(!roHandlerOk(code)||(!code&&b.type==='submit')){
    e.preventDefault();e.stopPropagation();toast('Acesso somente leitura: dá pra consultar, não editar.');
  }
},true);
['change','input','submit','drop','dragstart'].forEach(ev=>document.addEventListener(ev,e=>{
  if(!roAtivo())return;
  if(ev==='submit'){e.preventDefault();e.stopPropagation();return}
  if(ev==='drop'||ev==='dragstart'){e.preventDefault();e.stopPropagation();return}
  const el=e.target;
  if(el&&el.closest&&el.closest('#login'))return;
  if(!roCampoOk(el)){e.preventDefault();e.stopPropagation()}
},true));
document.addEventListener('paste',e=>{
  if(!roAtivo())return;
  const el=e.target;
  if(el&&(el.type==='search'||/^q_/.test(el.id||'')))return;
  e.preventDefault();e.stopPropagation();
},true);
function render(){
if(typeof duMode==='function'&&duMode()){document.body.classList.add('duguest');$('#main').innerHTML=duGuestView();return}
document.body.classList.remove('duguest');
if(typeof inviteNeedsLink==='function'&&inviteNeedsLink()){document.body.classList.remove('readonly');$('#main').innerHTML=invitePendingView();drawUsr();return}
if(OW())genFixas();if(view==='pess'&&!PRV())view='home';if(view==='frela'&&!PRV())view='home';if(view==='pess'&&PRV()){genFixasP();if(typeof syncFatDu==='function')syncFatDu()}
if(typeof canView==='function'&&!canView(view))view='home'; /* etapa 6: permissões configuráveis */
if(typeof navPerms==='function')navPerms();
document.body.classList.toggle('collab',!OW());
const on=({client:'clients',project:'projects',member:'team',fornpage:'forn',frmedit:'cfg2'})[view]||view;
document.querySelectorAll('nav button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===on));
$('#main').innerHTML=bn()+({obq:()=>(typeof obqView==='function'?obqView():'<h1>Orçamento de obra</h1><p class="empty">Não foi possível carregar o módulo. Confira se o arquivo obra.js foi enviado ao GitHub junto com o index.html.</p>'),pess:vPess,frela:vFrela,forn:vForn,fornpage:typeof vFornPage==='function'?vFornPage:vForn,conv:vConv,team:vTeam,member:typeof vMember==='function'?vMember:vTeam,pad:vPad,cfg2:vCfg2,frmedit:()=>(typeof vFrmEdit==='function'?vFrmEdit():'<p class="empty">Não foi possível carregar o editor de modelos. Confira se o arquivo js/briefing.js foi enviado ao GitHub.</p>'),home:vHome,agenda:vAgenda,clients:vClients,client:vClient,orc:vOrc,hours:vHours,portal:vPortal,projects:vProjects,project:vProject,cfg:vCfg,tasks:vTasks,fin:vFin})[view]();drawT();drawFav();drawUsr();drawBell();if(typeof drawGcal==='function')drawGcal();scrollChat();applyReadOnly();
}
const opts=(l,c)=>l.map(o=>`<option${o===c?' selected':''}>${esc(o)}</option>`).join('');
const ST=['Não iniciada','Em andamento','Em revisão','Finalizada'];
const dn=t=>t.status===(typeof ST_DONE!=='undefined'&&ST_DONE?ST_DONE:'Finalizada'); /* etapa 6 */
S.tasks.f.splice(4,0,['status','Status','sel',ST]);
const TAGT=['Tarefa','Reunião','Compromisso'];
S.tasks.f.push(['tipo','Tipo na agenda','sel',TAGT]); /* etapa 2: bd/bi/bf fora do formulário; dados existentes preservados */
const stc=x=>'st-'+Math.max(0,ST.indexOf(x));
const taskRow=t=>`<div class="task"><span>${esc(t.txt)}<small>${[pn(t.pid),etNome(t.gp),t.prazo?'até '+fd(t.prazo):''].filter(Boolean).map(esc).join(' · ')}</small></span>${typeof statusTagHtml==='function'?statusTagHtml(t.status,`ed('tasks','${t.id}','status',this.value)`):''}</div>`;
const evRow=e=>`<div class="row" style="cursor:pointer" onclick="openF('events','${e.id}')"><span>${esc(e.titulo)}<small>${esc(cn(e.cid)||e.tipo)}</small></span><span>${fd(e.data)} ${esc(e.hora)}</span></div>`;
const seg=c=>{const E=etOf(c),i=E.indexOf(c.etapa);return `<div class="seg" title="${esc(etNome(c.etapa))}">${E.map((_,j)=>`<i class="${j<i?'on':j===i?'cur':''}"></i>`).join('')}</div>`};
