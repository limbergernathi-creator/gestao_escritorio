/* projetos.js - Feriados, tarefas, projetos e página do projeto. Trecho movido do index.html original, sem mudança de lógica. */
function vCfg(){
const y=new Date().getFullYear(),ex=db.holidays.slice().sort((a,b)=>(a.data||'').localeCompare(b.data||''));
return `<div class="top"><div><h1>Feriados</h1><p class="lead" style="text-transform:none">Usados com sábados e domingos no cálculo dos prazos das etapas.</p></div><button class="btn" onclick="openF('holidays')">Novo feriado</button></div>
<div class="cols"><section><h2>Feriados extras</h2>${ex.length?ex.map(h=>`<div class="row" style="cursor:pointer" onclick="openF('holidays','${h.id}')"><span>${esc(h.nome)}</span><span>${fd(h.data)}</span></div>`).join(''):'<p class="empty">Nenhum ainda. Adicione feriados municipais, Carnaval, Corpus Christi ou recessos.</p>'}</section>
<section><h2>Já considerados em ${y}</h2>${natList(y).sort().map(h=>`<div class="row"><span>${h[1]}</span><span>${fd(h[0])}</span></div>`).join('')}</section></div>`;
}
function weekHtml(off,pf){
const t=new Date(),s=new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay()+off*7);
const WD=['dom.','seg.','ter.','qua.','qui.','sex.','sáb.'];
return `<div class="g7">${[...Array(7)].map((_,i)=>{const d=new Date(s.getFullYear(),s.getMonth(),s.getDate()+i),k=iso(d),ev=db.events.filter(e=>e.data===k&&(!pf||e.resp===pf)).sort((a,b)=>(a.hora||'').localeCompare(b.hora||'')),tk=pf?db.tasks.filter(x=>x.resp===pf&&x.prazo===k&&!dn(x)):[],hh=pf?sumH(db.hours.filter(h=>h.pessoa===pf&&h.data===k)):0;return `<div class="day${k===iso(t)?' today':''}"><h3>${WD[i]} ${d.getDate()}${hh?`<span class="dh">${fh(hh)}</span>`:''}</h3>${ev.map(e=>`<div class="ev" onclick="openF('events','${e.id}')"><b>${esc(e.hora)} ${esc(e.titulo)}</b><small>${esc(cn(e.cid)||e.tipo)}${e.resp&&!pf?' · '+esc(e.resp):''}</small></div>`).join('')}${tk.map(x=>`<div class="ev tk"><b>${esc(x.txt)}</b><small>prazo · ${esc(pn(x.pid))||'sem projeto'}</small></div>`).join('')}</div>`}).join('')}</div>`;
}
function ed(k,id,f,v){const it=db[k].find(x=>x.id===id);if(!it)return;
if(k==='quotes'&&f==='status'&&v!==it.status&&typeof quoteFechamento==='function'){const stAnt=it.status;it.status=v;if(v==='Aprovado')quoteFechamento(it);else if(stAnt==='Aprovado'&&typeof quoteDesaprovar==='function')quoteDesaprovar(it);save();render();return}
if(k==='apr'&&f==='status'&&typeof marcoFecharRef==='function'){
  if(v==='Aguardando'&&it.status!=='Aguardando'&&typeof marcoCriar==='function'){
    const proj=db.projects.find(x=>x.id===it.pid);
    if(proj&&!marcosDe(proj).some(m=>m.refId===it.id&&marcoAberto(m))){
      const m=marcoCriar(proj,{tipo:it.tipo==='Aprovação'?'Aprovação de etapa':'Documento',titulo:it.titulo||'Retorno do cliente',prazoDias:Number(it.prazoDias)||5,origem:'aprovacao',refId:it.id});
      it.prazo=m.prazo;it.marcoId=m.id}
  }else if(v!=='Aguardando'){marcoFecharRef(it.pid,it.id);
    if(it.entId&&(v==='Aprovado'||v==='Ajustes solicitados')){const proj=db.projects.find(x=>x.id===it.pid),ent=proj&&(proj.entregas||[]).find(x=>x.id===it.entId);
      if(ent&&ent.status==='aguardando')setTimeout(()=>entSet(it.pid,it.entId,'status',v==='Aprovado'?'aprovado':'ajustes'),0)}}
}if(k==='hours'){if(!OW()&&(it.pessoa!==ME()||f==='pessoa'))return;if(f==='pid'){it.tid='';it.etapa='';it.amb=''}}it[f]=v;save();render()} /* etapa 4: colaborador so edita as proprias horas; trocar projeto limpa a etapa */
function delRow(k,id,btn){if(k==='hours'&&!OW()){const h=db.hours.find(x=>x.id===id);if(!h||h.pessoa!==ME())return}if(!sure(btn,k+id))return;db[k]=db[k].filter(x=>x.id!==id);save();render()}
const rsel=v=>'<option value="">—</option>'+people().map(n=>`<option${n===v?' selected':''}>${esc(n)}</option>`).join('');
const psel=v=>'<option value="">—</option>'+db.projects.map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${esc(p.nome)}</option>`).join('');
const vtog=()=>`<button class="btn ghost${tv!=='pessoa'?' on':''}" onclick="tv='board';render()">Por status</button><button class="btn ghost${tv==='pessoa'?' on':''}" onclick="tv='pessoa';render()">Por pessoa</button>`;
const kcard=(t,o)=>{o=o||{};const late=t.prazo&&t.prazo<iso(new Date())&&!dn(t);const subN=t.sub&&t.sub.length?`<span class="mu" style="white-space:nowrap">${t.sub.filter(x=>typeof subFeita==='function'?subFeita(x):x.done).length}/${t.sub.length} subtarefas</span>`:'';
return `<div class="kd" draggable="true" style="border-left-color:${pcol(t.pid)}" ondragstart="event.dataTransfer.setData('text','${t.id}')" onclick="openF('tasks','${t.id}')">${o.fin?`<button class="cko" style="float:right" title="Marcar como finalizada" onclick="event.stopPropagation();tgS('${t.id}')">✓</button>`:''}<b>${esc(t.txt)}</b>${t.pid?`<small><i class="dot" style="background:${pcol(t.pid)}"></i>${esc(pn(t.pid))}${!o.min&&t.gp?' · '+esc(etNome(t.gp)):''}</small>`:(o.min?'<small>Avulsa</small>':'')}${o.min?((subN||t.prazo)?`<div class="km"><span>${subN}</span>${t.prazo?`<span class="${late?'late':''}">${fd(t.prazo)}</span>`:''}</div>`:'')+(t.obs?`<small class="ob">${esc(t.obs)}</small>`:''):`<div class="km"><span style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap">${o.who?(t.resp?`<span style="display:flex;align-items:center;gap:6px;min-width:0">${bub(t.resp)}<span>${esc(t.resp)}</span></span>`:'<span class="mu">Sem responsável</span>'):(t.resp?bub(t.resp):'<span class="mu">Sem responsável</span>')}${subN}</span>${t.prazo?`<span class="${late?'late':''}">${fd(t.prazo)}</span>`:''}</div>${t.obs?`<small class="ob">${esc(t.obs)}</small>`:''}`}${tkDate(t)&&t.bi?`<small>${fdS(tkDate(t))} · ${t.bi}–${t.bf||''}</small>`:''}</div>`};
function dropK(ev,st){ev.preventDefault();const x=anyTask(ev.dataTransfer.getData('text'));if(x){x.status=st;save();render()}}
function addTaskS(txt,st,pid,resp,gp){txt=txt.trim();if(!txt)return;db.tasks.push({id:'i'+Date.now(),txt,resp:resp||'',pid:pid||'',gp:gp||'',status:st,prazo:'',obs:''});save();render()}
function board(list,o){o=o||{};
return `<div class="kb" style="grid-template-columns:repeat(${(o.cols||ST).length},minmax(240px,1fr))">${(o.cols||ST).map(st=>{const l=list.filter(t=>(t.status||ST[0])===st);return `<div class="kc" ondragover="event.preventDefault()" ondragenter="this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="dropK(event,'${st}')"><h3 class="kh ${stc(st)}">${st}<span>${l.length}</span></h3>${(o.lim&&st==='Finalizada'?l.slice(-o.lim):l).map(t=>kcard(t,o)).join('')}${o.lim&&st==='Finalizada'&&l.length>o.lim?`<small class="more">+ ${l.length-o.lim} finalizadas anteriores</small>`:''}${o.noadd?'':`<input class="add" placeholder="+ Nova tarefa" onkeydown="if(event.key==='Enter')addTaskS(this.value,'${st}','${o.pid||''}','${esc(o.resp||'')}','${o.gp||''}')">`}</div>`}).join('')}</div>`}
function vTasks(){
if(!ap)ap=ME()||people()[0]||'';
let l=db.tasks.filter(t=>t.resp&&!dn(t)&&qm('tk',t.txt,t.obs,pn(t.pid),t.resp,t.gp));if(tfp!=='*')l=l.filter(t=>(t.resp||'')===tfp);if(tfj!=='*')l=l.filter(t=>t.pid===tfj);
const fl=`<select class="ci" aria-label="Pessoa" onchange="tfp=this.value;render()"><option value="*">Todas as pessoas</option>${people().map(n=>`<option${n===tfp?' selected':''}>${esc(n)}</option>`).join('')}</select><select class="ci" aria-label="Projeto" onchange="tfj=this.value;render()"><option value="*">Todos os projetos</option>${db.projects.map(p=>`<option value="${p.id}"${p.id===tfj?' selected':''}>${esc(p.nome)}</option>`).join('')}</select>`;
const body=tv!=='pessoa'?board(l,{resp:tfp==='*'?'':tfp,pid:tfj==='*'?'':tfj,noadd:tfp==='*',cols:ST.slice(0,3),fin:1}):`<div class="kbp">${people().filter(r=>tfp==='*'||tfp===r).map(r=>{const ll=l.filter(t=>(t.resp||'')===r);return `<div class="kc"><h3 class="kh">${esc(r)}<span>${ll.length}</span></h3>${ll.map(t=>kcard(t,{fin:1})).join('')}<input class="add" placeholder="+ Nova tarefa" onkeydown="if(event.key==='Enter')addTask(this.value,'${esc(r)}','${tfj==='*'?'':tfj}','')"></div>`}).join('')}</div>`;
return `<div class="top"><div><h1>Agenda</h1></div><div class="tools"><button class="btn ghost" onclick="openF('people')">Novo membro</button><button class="btn" onclick="openF('tasks','',{resp:'${tfp==='*'?'':esc(tfp)}',pid:'${tfj==='*'?'':tfj}'})">Nova tarefa</button></div></div>${agTabs()}<div class="tools" style="margin-bottom:20px">${vtog()}${fl}${sbar('tk','Buscar tarefa…')}</div>${body}`;
}
const CORES=[['Marrom','#815d46'],['Verde','#6f8f83'],['Azul','#7b86a8'],['Terracota','#c0805a'],['Ameixa','#a1738f'],['Petróleo','#5f93a6'],['Mostarda','#a38a3c'],['Vinho','#a35f60']];
const colOf=n=>{const m=db.people.find(p=>p.nome===n);return (m&&m.cor)||PAL[[...n].reduce((a,ch)=>a+ch.charCodeAt(0),0)%PAL.length]};
const pill=n=>bub(n);
const ABR=['Levant.','Estudo','Criativo','Executivo','Obra'];
function projGroups(list){
const hoje=iso(new Date());
return [...new Set([...ET,...list.map(p=>p.etapa).filter(Boolean)])].map(e=>[e,list.filter(p=>(p.etapa||ET[0])===e)]).filter(g=>g[1].length).map(([e,l])=>`<h3 class="pgh">${e}<span class="cnt">${l.length}</span></h3><div class="tw"><table class="ptb"><tr><th>Projeto</th><th>Responsáveis</th><th>Andamento</th><th>Etapas</th><th>Entrega prevista</th></tr>${l.map(p=>{const tk=db.tasks.filter(t=>t.pid===p.id),d=tk.filter(dn).length,pr2=tk.length?Math.round(d/tk.length*100):0,rs=[...new Set(tk.map(t=>t.resp).filter(Boolean))],ix=etOf(p).indexOf(p.etapa),en=projEnd(p);return `<tr><td><button class="nm" onclick="nav('project','${p.id}')">${esc(p.nome)}</button><small>${esc(cn(p.cid))}${tiposTxt(p)?' · '+esc(tiposTxt(p)):''}</small>${projTagsHtml(p)}${agPill(p)}</td><td>${rs.map(pill).join('')||'<span class="mu">—</span>'}</td><td><div class="sp"><div class="pb"><i style="width:${pr2}%"></i></div>${d}/${tk.length} · ${pr2}%</div></td><td>${stgN(p).map((n,j)=>`<span class="chip ${j<ix?'cd2':j===ix?'cu':''}">${esc(abr(n))}</span>`).join('')}</td><td class="${en&&en<hoje&&p.etapa!=='Entregue'?'late':''}">${fd(en)}</td></tr>`}).join('')}</table></div>`).join('')}

function vProjects(){
const total=db.projects.length,entN=db.projects.filter(p=>p.etapa==='Entregue').length;
let pl=db.projects.filter(p=>(typeof can!=='function'||can('projVerTodos')||(can('projAtua')&&projAtua(p)))&&qm('pj',p.nome,cn(p.cid),tiposTxt(p),escopoProj(p),p.cidade,p.etapa,p.endereco,projTagList(p).map(t=>t.nome).join(' ')));
if(pjEnt)pl=pl.filter(p=>p.etapa==='Entregue');
if(pjEtapa!=='*')pl=pl.filter(p=>(p.etapa||ET[0])===pjEtapa);
if(pjEsc!=='*')pl=pl.filter(p=>escopoProj(p)===pjEsc||(pjEsc!=='Arquitetônico + interiores'&&escopoProj(p)==='Arquitetônico + interiores'));
pl=pl.slice().sort((a,b)=>(projParado(a)?1:0)-(projParado(b)?1:0)||(pjOrd==='nome'?(a.nome||'').localeCompare(b.nome||''):pjOrd==='entrega'?((projEnd(a)||'9999')<(projEnd(b)||'9999')?-1:1):((b.contrato||'')<(a.contrato||'')?-1:(b.contrato||'')>(a.contrato||'')?1:(a.nome||'').localeCompare(b.nome||''))));
const etapas=[...new Set([...ET,...db.projects.map(p=>p.etapa).filter(Boolean)])];
const body=!total?'<p class="empty">Nenhum projeto ainda. Crie o primeiro e monte o cronograma.</p>':!pl.length?qnone('pj'):pjView==='lista'?projGroups(pl):pjView==='tl'?tlHtml(allItems(pl)):galeria(pl);
return `<div class="top"><div><p class="pj-eyebrow">Gestão</p><h1>Projetos</h1></div>${(typeof can!=='function'||can('projCriar'))?`<button class="btn" onclick="openF('projects')">+ Novo projeto</button>`:''}</div>
<div class="pj-bar"><button class="pj-pill${!pjEnt&&pjEtapa==='*'&&pjEsc==='*'?' on':''}" onclick="pjEnt=false;pjEtapa='*';pjEsc='*';render()">Todos <span class="n">${total}</span></button>${sbar('pj','Buscar projeto por nome, cliente, cidade…')}<button class="pj-pill${pjFilt?' on':''}" onclick="pjFilt=!pjFilt;render()">Filtros</button><label class="pj-ord">Ordenar <select class="ci" onchange="pjOrd=this.value;render()" aria-label="Ordenar projetos"><option value="recentes"${pjOrd==='recentes'?' selected':''}>Mais recentes</option><option value="nome"${pjOrd==='nome'?' selected':''}>Nome (A–Z)</option><option value="entrega"${pjOrd==='entrega'?' selected':''}>Entrega prevista</option></select></label><button class="pj-pill${pjEnt?' on':''}" onclick="pjEnt=!pjEnt;render()">Entregues (${entN})</button><span class="pj-sep"></span><div class="tabs2" style="margin:0"><button class="${pjView==='cards'?'on':''}" onclick="pjView='cards';render()">Cards</button><button class="${pjView==='lista'?'on':''}" onclick="pjView='lista';render()">Lista</button><button class="${pjView==='tl'?'on':''}" onclick="pjView='tl';render()">Linha do tempo</button></div></div>
${pjFilt?`<div class="tools" style="margin-bottom:14px"><select class="ci" onchange="pjEtapa=this.value;render()" aria-label="Etapa"><option value="*">Todas as etapas</option>${etapas.map(e=>`<option${e===pjEtapa?' selected':''}>${esc(e)}</option>`).join('')}</select><select class="ci" onchange="pjEsc=this.value;render()" aria-label="Tipo de projeto"><option value="*">Todos os tipos</option>${ESCOPOS.map(e=>`<option${e===pjEsc?' selected':''}>${esc(e)}</option>`).join('')}</select><button class="btn ghost" onclick="pjEtapa='*';pjEsc='*';pjEnt=false;render()">Limpar filtros</button></div>`:''}
${body}`;}
const isO=(p,n)=>so[p.id+n]!==undefined?so[p.id+n]:n===p.etapa;
function tgO(pid,n){const p=db.projects.find(x=>x.id===pid);so[pid+n]=!isO(p,n);render()}
const IC={sun:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg>',moon:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14A8 8 0 1110 4a7 7 0 0010 10z"/></svg>'};
function toggleSb(){document.body.classList.toggle('sbc');try{localStorage.setItem('nl-sb2',document.body.classList.contains('sbc')?'1':'0')}catch(e){}}
function drawFav(){} /* etapa 1: projetos fora do menu lateral */
const fdS=d=>d?parse(d).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.',''):'';
const initials=n=>n.split(' ').filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('');
/* etapa atual muda clicando na tag do topo, igual ao status; a lista
   separa arquitetônico e interiores quando o projeto tem os dois, e o
   nome sai sem sufixo (o sufixo fica só no dado interno) */
function etapaTagHtml(p){const ed=typeof canEditProj!=='function'||canEditProj(p);const lb=esc(etNome(p.etapa));return ed?`<button type="button" class="pill" style="background:var(--chip);color:var(--brand);margin:0;border:0;cursor:pointer;font:inherit" title="Alterar etapa atual" onclick="event.stopPropagation();etapaOpen('${p.id}',this)">${lb}</button>`:`<span class="pill" style="background:var(--chip);color:var(--brand);margin:0">${lb}</span>`}
function etapaOpen(pid,btn){const p=db.projects.find(x=>x.id===pid);if(!p)return;const secs=stgSections(p);
$('#pop').innerHTML=`<div class="ptt" style="cursor:default;font-size:14px">Etapa atual</div><small style="display:block;color:var(--muted);margin:-4px 0 8px">Clique para trocar a etapa atual do projeto.</small>${secs.map(([t,l])=>`${t?`<div class="mu" style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:8px 4px 2px">${esc(t.replace('Etapas ',''))}</div>`:''}${l.map(x=>`<button type="button" class="rpk" onclick="etapaSet('${p.id}',${x[2]})" aria-pressed="${p.etapa===x[1]}"><span style="width:16px;text-align:center;color:var(--brand);font-weight:700">${p.etapa===x[1]?'✓':''}</span><span>${esc(etNome(x[1]))}</span></button>`).join('')}`).join('')}<button type="button" class="rpk" onclick="etapaSet('${p.id}',-1)" aria-pressed="${p.etapa==='Entregue'}"><span style="width:16px;text-align:center;color:var(--brand);font-weight:700">${p.etapa==='Entregue'?'✓':''}</span><span>Entregue</span></button>`;
pops={id:pid,kind:'etapa'};popPlace(btn.getBoundingClientRect())}
function etapaSet(pid,j){const p=db.projects.find(x=>x.id===pid);if(!p)return;p.etapa=j<0?'Entregue':(stgL(p)[j]||{}).n||p.etapa;save();popClose();render()}
const avatar=n=>`<span class="av" title="${esc(n)}" style="background:${colOf(n)}">${esc(initials(n))}</span>`;
/* calendário único da tarefa e da subtarefa, na estética da referência:
   mês e ano roxos no topo, dia escolhido em círculo roxo, hoje com
   contorno e "Hoje" roxo no rodapé. Junto vai a seleção de horário
   (início e fim), igual nas duas. Só o ícone na linha, com data e
   horário discretos ao lado quando definidos. */
const calSvg='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
function dataBtnHtml(prazo,late,titulo,aria,abrir,limpar,extra){return `<span class="sdata${prazo?' tem':''}${late?' late':''}"><button type="button" class="sdata-b" title="${titulo}" aria-label="${aria}" onclick="${abrir}">${calSvg}${prazo?`<span>${fd(prazo).slice(0,5)}${extra||''}</span>`:''}</button>${prazo?`<button type="button" class="sdata-x" title="Limpar data e horário" aria-label="Limpar data e horário" onclick="${limpar}">×</button>`:''}</span>`}
const statusTagHtml=(st,onchange,aria)=>`<select class="ci status-tag ${stc(st)}" aria-label="${aria||'Status'}" onchange="${onchange}">${opts(ST,st)}</select>`;
let calSel=null;
const CAL_MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function calAbrir(kind,tid,sid,btn){
  const t=typeof anyTask==='function'?anyTask(tid):db.tasks.find(x=>x.id===tid);
  const o=kind==='sub'?(t&&(t.sub||[]).find(x=>x.id===sid)):t;
  if(!o)return;
  const data=o.prazo||o.bd||'',base=data?parse(data):new Date();
  calSel={kind,tid,sid,data,ini:o.bi||'',fim:o.bf||'',y:base.getFullYear(),m:base.getMonth(),rect:btn.getBoundingClientRect()};
  pops={id:tid,kind:'cal'};calRender(false);popPlace(calSel.rect);
}
function calLerHora(){if(!calSel)return;const a=document.getElementById('cal_ini'),b=document.getElementById('cal_fim');if(a)calSel.ini=a.value;if(b)calSel.fim=b.value}
function calRender(ler){
  if(!calSel)return;if(ler!==false)calLerHora();
  const {y,m,data}=calSel,hoje=iso(new Date()),primeiro=new Date(y,m,1),inicio=new Date(y,m,1-primeiro.getDay());
  const dias=[...Array(42)].map((_,i)=>{const d=new Date(inicio.getFullYear(),inicio.getMonth(),inicio.getDate()+i),k=iso(d);
    return `<button type="button" class="cal-d${d.getMonth()!==m?' fora':''}${k===data?' sel':''}${k===hoje?' hoje':''}" onclick="calDia('${k}')" aria-label="${fd(k)}" aria-pressed="${k===data}">${d.getDate()}</button>`}).join('');
  const anos=[...Array(21)].map((_,i)=>y-10+i);
  $('#pop').innerHTML=`<div class="calpop">
    <div class="cal-h"><button type="button" class="cal-nav" onclick="calMes(-1)" aria-label="Mês anterior">‹</button>
    <select class="cal-mes" onchange="calSel.m=Number(this.value);calRender()" aria-label="Mês">${CAL_MESES.map((n,i)=>`<option value="${i}"${i===m?' selected':''}>${n}</option>`).join('')}</select>
    <select class="cal-ano" onchange="calSel.y=Number(this.value);calRender()" aria-label="Ano">${anos.map(a=>`<option${a===y?' selected':''}>${a}</option>`).join('')}</select>
    <button type="button" class="cal-nav" onclick="calMes(1)" aria-label="Próximo mês">›</button></div>
    <div class="cal-sem">${['dom','seg','ter','qua','qui','sex','sáb'].map(d=>`<span>${d}</span>`).join('')}</div>
    <div class="cal-grid">${dias}</div>
    <div class="cal-hora"><span>Horário</span><input type="time" id="cal_ini" value="${calSel.ini||''}" aria-label="Horário de início"><span class="cal-ate">–</span><input type="time" id="cal_fim" value="${calSel.fim||''}" aria-label="Horário de fim"></div>
    <div class="cal-pe"><button type="button" class="cal-hoje" onclick="calHoje()">Hoje</button><span><button type="button" class="btn ghost" onclick="calLimpar()">Limpar</button> <button type="button" class="btn" onclick="calSalvar()">Salvar</button></span></div>
  </div>`;
}
function calMes(d){if(!calSel)return;const dt=new Date(calSel.y,calSel.m+d,1);calSel.y=dt.getFullYear();calSel.m=dt.getMonth();calRender()}
function calDia(k){if(!calSel)return;calSel.data=k;const d=parse(k);calSel.y=d.getFullYear();calSel.m=d.getMonth();calRender()}
function calHoje(){calDia(iso(new Date()))}
function calAlvo(){if(!calSel)return null;const t=typeof anyTask==='function'?anyTask(calSel.tid):db.tasks.find(x=>x.id===calSel.tid);if(!t)return null;return calSel.kind==='sub'?(t.sub||[]).find(x=>x.id===calSel.sid)||null:t}
function calSalvar(){
  if(!calSel)return;calLerHora();const o=calAlvo();if(!o){popClose();return}
  if(!calSel.data&&(calSel.ini||calSel.fim))calSel.data=iso(new Date());
  o.prazo=calSel.data||'';if(calSel.kind==='task')o.bd=calSel.data||'';
  o.bi=calSel.data?calSel.ini||'':'';
  o.bf=o.bi?(calSel.fim&&calSel.fim>o.bi?calSel.fim:(typeof tm==='function'&&typeof mins==='function'?tm(Math.min(mins(o.bi)+60,1439)):'')):'';
  calSel=null;save();popClose();render();
}
function calLimpar(){const o=calAlvo();if(o){o.prazo='';if(calSel.kind==='task')o.bd='';o.bi='';o.bf=''}calSel=null;save();popClose();render()}
function taskDataHtml(t,hoje){const late=t.prazo&&t.prazo<hoje&&!dn(t),hor=t.bi?' '+t.bi:'';
return dataBtnHtml(t.prazo,late,t.prazo?'Prazo '+fd(t.prazo)+(t.bi?' · '+t.bi+(t.bf?'–'+t.bf:''):'')+' (clique para trocar)':'Definir data e horário da tarefa',t.prazo?'Trocar data e horário da tarefa, atual '+fd(t.prazo):'Definir data e horário da tarefa',`calAbrir('task','${t.id}','',this)`,`setTkDate('${t.id}','')`,hor)}
const trow0=(t,hoje)=>`<div class="tr${dn(t)?' dn':''}" ondragstart="event.dataTransfer.setData('text','mv:${t.id}')" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondragend="this.removeAttribute('draggable')" ondrop="dropMv(event,'${t.id}')"><div class="lc"><span class="hd" title="Arrastar para reordenar" onmousedown="this.closest('.tr').setAttribute('draggable','true')">⠿</span><button class="cko" onclick="tgS('${t.id}')" aria-label="Concluir">${dn(t)?'✓':''}</button></div><div class="tmain"><div class="tnrow"><input class="ti" value="${esc(t.txt)}" onchange="ed('tasks','${t.id}','txt',this.value)" aria-label="Tarefa"><input class="to" placeholder="Observação…" value="${esc(t.obs||'')}" onchange="ed('tasks','${t.id}','obs',this.value)" aria-label="Observação"></div><div class="sl2"><button class="lnk" style="margin:0;text-decoration:none" onclick="tgT('${t.id}')">${tOp[t.id]?'▾':'▸'} Subtarefas ${(t.sub||[]).filter(x=>typeof subFeita==='function'?subFeita(x):x.done).length}/${(t.sub||[]).length}</button><select class="ci" style="font-size:12px;padding:2px 6px;margin-left:8px" onchange="ed('tasks','${t.id}','tipo',this.value)" aria-label="Tipo na agenda" title="Tipo na agenda (cor no calendário)">${opts(TAGT,t.tipo||'Tarefa')}</select></div></div>${taskDataHtml(t,hoje)}${statusTagHtml(t.status,`ed('tasks','${t.id}','status',this.value)`)}${rb(t)}<span style="display:flex"><button class="x" title="Duplicar tarefa com subtarefas" onclick="dupTask('${t.id}')">⧉</button><button class="x" title="Editar" onclick="openF('tasks','${t.id}')">✎</button><button class="x" title="Excluir tarefa" onclick="delRow('tasks','${t.id}',this)" aria-label="Excluir tarefa">×</button></span></div>`;
function addHP(pid){db.hours.push({id:'i'+Date.now(),pessoa:OW()?'':ME(),data:iso(new Date()),ini:'',fim:'',pid,tid:'',etapa:'',amb:''});save();render()}
const bub=n=>{const m=db.people.find(p=>p.nome===n);return m&&m.foto?`<span class="bub" title="${esc(n)}" style="background:url('${m.foto}') center/cover"></span>`:`<span class="bub" title="${esc(n)}" style="background:${colOf(n)}">${esc(initials(n))}</span>`};
const rbResp=(resp,onclick)=>`<button class="rbtn" title="${resp?esc(resp):'Atribuir responsável'}" aria-label="${resp?'Responsável: '+esc(resp):'Atribuir responsável'}" onclick="${onclick}">${resp?bub(resp):'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.5-3.6 3-5.5 6.5-5.5M18 8v6M15 11h6"/></svg>'}</button>`;
const rb=t=>rbResp(t.resp,`resOpen('${t.id}',this)`);
function resOpen(id,btn){const r=btn.getBoundingClientRect();pops={id,kind:'r'};$('#pop').innerHTML=`<div class="ptt" style="cursor:default;font-size:14px">Responsável</div>${people().map(n=>`<button class="rpk" onclick="resSet('${id}','${esc(n)}')">${bub(n)}<span>${esc(n)}</span></button>`).join('')}<button class="rpk" onclick="resSet('${id}','')"><span style="color:var(--muted)">Sem responsável</span></button>`;popPlace(r)}
function resSet(id,n){popClose();ed('tasks',id,'resp',n)}
function dropMv(ev,dst){ev.preventDefault();const r=ev.dataTransfer.getData('text')||'';if(r.indexOf('mv:')!==0)return;moveTask(r.slice(3),dst)}
function moveTask(sid,did){if(sid===did)return;const a=db.tasks.find(x=>x.id===sid),b=db.tasks.find(x=>x.id===did);if(!a||!b||a.pid!==b.pid||a.gp!==b.gp)return;db.tasks.splice(db.tasks.indexOf(a),1);db.tasks.splice(db.tasks.indexOf(b),0,a);delete a._o;ordFix(db.tasks.filter(x=>x&&x.id));save();render()}
function afterNew(k,it){
/* enviar aprovação pro cliente cria marco (fonte única, visão geral) */
if(k==='apr'&&it.pid&&typeof marcoCriar==='function'){
  const proj=db.projects.find(x=>x.id===it.pid);
  if(proj){const dias=Math.max(1,Math.floor(Number(it.prazoDias)||5));
    const m=marcoCriar(proj,{tipo:it.tipo==='Aprovação'?'Aprovação de etapa':it.tipo==='Formulário'?'Briefing':'Documento',
      titulo:it.titulo||'Retorno do cliente',prazoDias:dias,prazo:it.prazo||'',origem:'aprovacao',refId:it.id});
    it.prazo=m.prazo;it.prazoDias=dias;it.marcoId=m.id}
  return}
if(k==='opp')return oppNew(it);if(k==='clients'){view='client';cur=it.id;return}if(k!=='projects')return;const n=Math.floor(Number(it.parcelas)),v=Number(it.valor),d1=it.venc1;delete it.parcelas;delete it.venc1;applyEtapasTipo(it);addTpl(it.id);if(n>=1&&v>0)db.fin.push(...mkParcs(it,n,v,d1))}
function mkParcs(p,n,v,d1){const out=[],cents=Math.round(v*100),base=Math.floor(cents/n),d0=d1||'',[y,m,dd]=d0?d0.split('-').map(Number):[0,0,0];for(let i=0;i<n;i++){const dt=d0?iso(new Date(y,m-1+i,dd)):'',val=(i===n-1?cents-base*(n-1):base)/100;out.push({id:uid(),desc:'Parcela '+(i+1)+'/'+n,pid:p.id,cid:p.cid||'',tipo:'Parcela',valor:val,data:dt,forma:'',pago:false})}return out}
function genParc(pid){const p=db.projects.find(x=>x.id===pid);if(!p)return;const n=Math.max(1,Math.floor(Number((document.getElementById('gpn')||{}).value)||1)),d1=(document.getElementById('gpd')||{}).value||'',rest=(Number(p.valor)||0)-db.fin.filter(f=>f.pid===pid&&f.tipo!=='Custo').reduce((a,f)=>a+Number(f.valor||0),0);if(rest<=0){toast('O valor do projeto já está todo distribuído em receitas.');return}db.fin.push(...mkParcs(p,n,rest,d1));save();render();toast('Parcelas criadas no financeiro.')}
function rhItem(mid){return db.rh.find(x=>x.id===mid)}
function rhSet(mid,f,v){let r=rhItem(mid);if(!r){r={id:mid,salario:'',horas:160};db.rh.push(r)}r[f]=v;save();render()}
function rhCell(m){const r=rhItem(m.id)||{},ch=Number(r.salario)>0&&Number(r.horas)>0?Number(r.salario)/Number(r.horas):0;return `<input type="number" min="0" class="ci" style="width:92px" placeholder="Salário/mês" value="${r.salario||''}" onchange="rhSet('${m.id}','salario',this.value)" aria-label="Salário mensal"> <input type="number" min="1" class="ci" style="width:64px" value="${r.horas||160}" onchange="rhSet('${m.id}','horas',this.value)" aria-label="Horas por mês" title="Horas de trabalho por mês"><small>${ch?brl(ch)+' por hora':'sem custo-hora'}</small>`}
const custoH=n=>{const m=db.people.find(p=>p.nome===n),r=m&&rhItem(m.id);return r&&Number(r.salario)>0&&Number(r.horas)>0?Number(r.salario)/Number(r.horas):null};
function projCost(p){let c=0;const miss=new Set();db.hours.filter(h=>h.pid===p.id).forEach(h=>{const hr=hrs(h),ch=custoH(h.pessoa);if(ch==null){if(hr>0&&h.pessoa)miss.add(h.pessoa)}else c+=hr*ch});return {c,miss:[...miss]}}
const stageOfH=h=>{if(h.etapa)return h.etapa;const t=h.tid&&db.tasks.find(x=>x.id===h.tid);return t&&t.gp?t.gp:''}; /* etapa 4: h.etapa (nome da etapa do projeto); tid antigo segue valendo como reserva */
function setHE(pid,g,v){const p=db.projects.find(x=>x.id===pid);if(p){p.hetapa=p.hetapa||{};p.hetapa[g]=Number(v)||0;save();render()}}
let crv='cal',hcv='cal',fsub='rec',fdE='',fdA='',fst='*',hpf='*';

/* etapa 5: projetos e portal - escopo do projeto, etapas padrao por tipo, entregas (R00) e linha do tempo.
   Dados novos dentro do proprio projeto (p.escopo, p.etp[].g, p.entregas[]), sem apagar nada antigo. */
const ESCOPOS=['Arquitetônico','Interiores','Arquitetônico + interiores'];
/* tipo de projeto unificado: p.tipos[] (seleção múltipla). p.tipo/p.escopo antigos
   seguem gravados como resumo, pra compatibilidade, e são migrados na leitura. */
const TIPO_PROJ=['Arquitetônico','Interiores',...TP];
const tipoGrupo=t=>/^Arquitet/.test(t||'')||['Paisagismo','Urbanismo'].includes(t)?'arq':/^Interiores/.test(t||'')?'int':'';
const normTipos=l=>{const u=[...new Set((l||[]).filter(Boolean))];return u.filter(t=>!(t==='Arquitetônico'&&u.some(x=>x!==t&&tipoGrupo(x)==='arq'))&&!(t==='Interiores'&&u.some(x=>x!==t&&tipoGrupo(x)==='int')))};
const projTipos=p=>{if(!p)return [];if(Array.isArray(p.tipos))return normTipos(p.tipos);const l=[];if(p.tipo)l.push(p.tipo);if((p.escopo==='Arquitetônico'||p.escopo==='Arquitetônico + interiores')&&!l.some(t=>tipoGrupo(t)==='arq'))l.unshift('Arquitetônico');if((p.escopo==='Interiores'||p.escopo==='Arquitetônico + interiores')&&!l.some(t=>tipoGrupo(t)==='int'))l.push('Interiores');return normTipos(l)};
const tiposTxt=p=>projTipos(p).join(' + ');
const escopoDeTipos=l=>{const a=l.some(t=>tipoGrupo(t)==='arq'),i=l.some(t=>tipoGrupo(t)==='int');return a&&i?'Arquitetônico + interiores':a?'Arquitetônico':i?'Interiores':''};
const escopoProj=p=>p?escopoDeTipos(projTipos(p)):'';
const syncProjTipos=(p,l)=>{p.tipos=normTipos(l);p.tipo=p.tipos.join(' + ');p.escopo=escopoDeTipos(p.tipos);return p};
const tplOk=(tp,p)=>{const e=escopoProj(p);if(!tp.tipo)return true;if(!e)return false;return e==='Arquitetônico + interiores'||e===tp.tipo}; /* modelos por tipo: sem arquitetonico/interiores no projeto, so os comuns entram */
const baseEtapa=n=>String(n||'').replace(/ \((arquitetônico|interiores)\)$/,'');
const ETAPAS_ARQ=[['lev','Levantamento'],['est','Estudo preliminar'],['cri','Projeto criativo'],['exe','Projeto executivo'],['leg','Projeto legal'],['orc','Orçamentos'],['obr','Obra']];
function etapasPadrao(esc){
if(esc==='Arquitetônico')return ETAPAS_ARQ.map(([k,n])=>({k,n,g:'arq'}));
if(esc==='Interiores')return STG.map(([k,n])=>({k,n,g:'int'}));
if(esc==='Arquitetônico + interiores')return ETAPAS_ARQ.map(([k,n])=>({k:'a-'+k,n:n+' (arquitetônico)',g:'arq'})).concat(STG.map(([k,n])=>({k:'i-'+k,n:n+' (interiores)',g:'int'})));
return STG.map(([k,n])=>({k,n}));}
function applyEtapasTipo(p){const e=escopoProj(p);p.etp=etapasPadrao(e);if(!p.etp.some(x=>x.n===p.etapa))p.etapa=p.etp[0].n;return true}
/* Trocar o tipo com tarefas ja criadas: mantem etapas, tarefas, datas e
   entregas existentes (nada duplica nem some) e so acrescenta as etapas
   padrao que faltam do novo tipo, arquitetonico antes de interiores.
   As tarefas modelo que faltam entram pelo addTpl, que ja deduplica. */
function mergeEtapasTipo(p){
  const esc=escopoProj(p);if(!esc)return false;
  const pad=etapasPadrao(esc),cur=Array.isArray(p.etp)&&p.etp.length?p.etp.slice():[];
  const usados=new Set(),out=[];
  pad.forEach(d=>{
    const base=baseEtapa(d.n);
    const ex=cur.find(x=>!usados.has(x)&&baseEtapa(x.n)===base&&(!x.g||!d.g||x.g===d.g));
    if(ex){usados.add(ex);if(d.g&&!ex.g)ex.g=d.g;out.push(ex)}else out.push(d);
  });
  /* etapas criadas por ela fora do padrao ficam, no fim do bloco do tipo delas */
  cur.filter(x=>!usados.has(x)).forEach(x=>{
    if(x.g==='arq'){let pos=0;out.forEach((y,j)=>{if(y.g==='arq')pos=j+1});out.splice(pos,0,x)}
    else out.push(x);
  });
  p.etp=out;
  if(p.etapa!=='Entregue'&&!p.etp.some(x=>x.n===p.etapa))p.etapa=p.etp[0].n;
  return true;
}
/* etapa do projeto onde o modelo cai: casa pelo nome base e pelo tipo,
   entao funciona com etapa sem sufixo (projeto antigo ou tipo trocado)
   e com sufixo (arquitetonico + interiores) sem duplicar tarefa. */
function tplEtapaNome(tp,p){
  const esc=escopoProj(p),g=tp.tipo==='Interiores'?'int':'arq';
  const cand=stgL(p).filter(x=>baseEtapa(x.n)===tp.etapa);
  if(!cand.length)return '';
  if(esc==='Arquitetônico + interiores'){
    const m=cand.find(x=>x.g===g)||cand.find(x=>x.n.endsWith(g==='int'?' (interiores)':' (arquitetônico)'));
    return m?m.n:'';
  }
  return cand[0].n;
}
/* secoes do planejamento: quando arquitetonico+interiores, separa os dois conjuntos de etapas */
function stgSections(p){const l=stgL(p).map((x,j)=>[x.k,x.n,j,x.g||'']);
if(escopoProj(p)!=='Arquitetônico + interiores')return [['',l]];
const out=[['Etapas arquitetônico',l.filter(x=>x[3]==='arq')],['Etapas interiores',l.filter(x=>x[3]==='int')]];
const resto=l.filter(x=>x[3]!=='arq'&&x[3]!=='int');if(resto.length)out.push(['Outras etapas',resto]);
return out.filter(s=>s[1].length)}
/* entregas por etapa: p.entregas=[{id,etapaK,nome,status,data,dataAjustes,dataAprov,diasRev,revAplicado}]
   status: '' (nasce vazia)|desenvolvimento|aguardando|ajustes|aprovado.
   Sem subetapas na tela: o prazo cadastrado da etapa vale até a primeira
   entrega (R00), com a data real preenchida por ela ao entregar; depois
   entra o tempo de aprovação do cliente (marco ligado, 5 dias úteis
   editáveis). Solicitado ajustes fecha o ciclo do cliente e sugere a
   revisão R01, cujos dias reajustam a entrega da etapa e empurram as
   seguintes, porque o prazo inicial não considera ajustes. Aprovado
   fecha o marco e a etapa, e a próxima conta do dia útil seguinte. */
const ENT_ST=[['desenvolvimento','Em desenvolvimento'],['aguardando','Entregue · aguardando aprovação'],['ajustes','Solicitado ajustes'],['aprovado','Aprovado']];
const fdAA=d=>d&&d.length>=10?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4):'';
const entStatusTxt=e=>e.status==='aprovado'?('Aprovado'+((e.dataAprov||e.data)?' em '+fdAA(e.dataAprov||e.data):'')+(e.aprovPor?' por '+e.aprovPor:''))
  :e.status==='ajustes'?('Solicitado ajustes'+(e.dataAjustes?' em '+fdAA(e.dataAjustes):'')+(e.ajustesPor?' por '+e.ajustesPor:''))
  :e.status==='aguardando'?((e.data?'Entregue em '+fdAA(e.data)+' · ':'Entregue · ')+'aguardando aprovação')
  :e.status==='desenvolvimento'?'Em desenvolvimento':'A entregar';
/* ponto do fluxo em uma linha curta, na etapa expandida */
function entFluxo(p,x,ents,fo){
  const e=ents[ents.length-1];
  if(!e)return fo?'Prazo da etapa até a R00 · entrega prevista '+fd(fo):'';
  const mcs=typeof marcosDe==='function'?marcosDe(p,x.k):[];
  const aberto=mcs.find(m=>m.refId==='ent:'+e.id&&marcoAberto(m));
  const fechado=mcs.filter(m=>m.refId==='ent:'+e.id&&!marcoAberto(m)).pop();
  const acum=ents.slice(1).reduce((a,y)=>a+(Number(y.revAplicado)||0),0);
  const prazoRev=ents.length>1&&fo?shiftBiz(fo,acum):'';
  if(e.status==='aguardando')return '◆ Aguardando cliente'+(aberto&&aberto.prazo?' até '+fd(aberto.prazo)+(aberto.prazo<iso(new Date())?' · vencido':''):'');
  if(e.status==='ajustes')return 'Ajustes solicitados'+(e.dataAjustes?' em '+fd(e.dataAjustes):'')+' · criar a revisão R'+String(ents.length).padStart(2,'0');
  if(e.status==='aprovado')return e.nome+' aprovada'+((e.dataAprov||(fechado&&fechado.resolvidoEm))?' em '+fd(e.dataAprov||fechado.resolvidoEm):'')+' · etapa fechada';
  if(ents.length>1)return 'Revisão '+e.nome+' em andamento'+(prazoRev?' · prazo '+fd(prazoRev):'');
  return e.nome+(e.status==='desenvolvimento'?' em desenvolvimento':' a entregar')+(fo?' · prazo da etapa '+fd(fo):'');
}
const entregasDe=(p,k)=>(p.entregas||[]).filter(e=>e.etapaK===k);
/* entrega original (R00) e reajustada (com revisão) da etapa */
const fimOrig=(p,k)=>{const c=(p.cr||{})[k]||{};return fim(c.ini,baseDias(c))};
const fimReaj=(p,k)=>stFim(p,k);
/* migração uma vez: subetapa antiga sai da tela sem apagar dado nem mudar
   prazo (soma vira dias base da etapa, lista fica em c.subsAntigas);
   entrega que já existia não reajusta nada sozinha (diasRev nasce 0). */
function etapasMigra(p){
  if(!p)return false;let mudou=false;
  Object.values(p.cr||{}).forEach(c=>{
    if(c&&Array.isArray(c.subs)&&c.subs.length){
      c.dias=c.subs.reduce((a,x)=>a+(Number(x.dias)||0),0); /* era a soma que valia no prazo */
      c.subsAntigas=[...(c.subsAntigas||[]),...c.subs];delete c.subs;mudou=true;
    }
  });
  (p.entregas||[]).forEach(e=>{if(e.diasRev==null){e.diasRev=0;e.revAplicado=0;mudou=true}});
  if(mudou&&typeof save==='function')save();
  return mudou;
}
/* empurra (ou volta) etapas seguintes, tarefas e obra pelo delta da revisão.
   Só mexe no que começa depois da entrega original: o que já estava
   planejado antes dela não anda. */
function revShift(p,k,delta){
  if(!p||!delta)return;
  const L=stgL(p),ix=L.findIndex(x=>x.k===k),lim=fimOrig(p,k);
  const depois=d=>d&&(!lim||d>lim);
  p.cr=p.cr||{};
  L.forEach((x,j)=>{if(j<=ix)return;const c=p.cr[x.k];if(c&&depois(c.ini))c.ini=shiftBiz(c.ini,delta)});
  (db.tasks||[]).forEach(t=>{if(t.pid===p.id&&!dn(t)&&depois(t.prazo)){t.prazo=shiftBiz(t.prazo,delta);if(t.bd)t.bd=t.prazo}});
  (db.obra||[]).forEach(o=>{if(o.pid===p.id&&depois(o.ini)&&o.status!=='Concluído')o.ini=shiftBiz(o.ini,delta)});
}
/* aplica a diferença entre dias de revisão pedidos e já aplicados */
function revAplica(p,e){
  p.cr=p.cr||{};const c=p.cr[e.etapaK]=p.cr[e.etapaK]||{};
  const alvo=Math.max(0,Math.floor(Number(e.diasRev)||0)),ja=Number(e.revAplicado)||0,delta=alvo-ja;
  if(!delta)return 0;
  c.revDias=Math.max(0,(Number(c.revDias)||0)+delta);
  revShift(p,e.etapaK,delta);
  e.revAplicado=alvo;
  return delta;
}
function entAdd(pid,k){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  etapasMigra(p);
  p.entregas=p.entregas||[];
  const n=entregasDe(p,k).length;
  /* nasce vazia: sem data e sem status forçado; ela preenche a data
     real ao entregar e escolhe o status na lista */
  const e={id:uid(),etapaK:k,nome:'R'+String(n).padStart(2,'0'),status:'',data:'',dataAjustes:'',dataAprov:'',diasRev:n?3:0,revAplicado:0};
  p.entregas.push(e);
  etOpen[pid+k]=true;
  if(n){const d=revAplica(p,e);save();render();
    toast(e.nome+' criada com '+d+' dias úteis de revisão: entrega da etapa e etapas seguintes reajustadas. Ajuste os dias na linha da entrega se precisar.');return}
  save();render();
}
/* aprovado: fecha a etapa e a próxima conta do dia útil seguinte à
   aprovação. O que vem depois da próxima anda só a diferença que o
   fechamento do marco ainda não empurrou (tempo do cliente, sem dobrar). */
function entFechaEtapa(p,e,aprovEm,jaEmpurrado,origIni){
  const L=stgL(p),ix=L.findIndex(x=>x.k===e.etapaK);if(ix<0)return;
  const curIx=L.findIndex(x=>x.n===p.etapa);
  const prox=L[ix+1];
  if(curIx<=ix)p.etapa=prox?prox.n:'Entregue';
  if(!prox||!aprovEm)return;
  p.cr=p.cr||{};const c=p.cr[prox.k]=p.cr[prox.k]||{};
  const alvo=nextBiz(aprovEm),antes=c.ini||'',origem=origIni||antes;
  if(origem&&origem!==alvo&&typeof bizCount==='function'){
    const delta=alvo>origem?bizCount(origem,alvo):-bizCount(alvo,origem);
    const resto=delta-(Number(jaEmpurrado)||0);
    if(resto){
      L.forEach((x,j)=>{if(j<=ix+1)return;const cc=p.cr[x.k];if(cc&&cc.ini&&cc.ini>antes)cc.ini=shiftBiz(cc.ini,resto)});
      (db.tasks||[]).forEach(t=>{if(t.pid===p.id&&!dn(t)&&t.prazo&&t.prazo>antes){t.prazo=shiftBiz(t.prazo,resto);if(t.bd)t.bd=t.prazo}});
      (db.obra||[]).forEach(o=>{if(o.pid===p.id&&o.ini&&o.ini>antes&&o.status!=='Concluído')o.ini=shiftBiz(o.ini,resto)});
    }
  }
  c.ini=alvo;
}
function entSet(pid,id,f,v){
  const p=db.projects.find(x=>x.id===pid),e=p&&(p.entregas||[]).find(x=>x.id===id);if(!e)return;
  if(f==='diasRev'){e.diasRev=Math.max(0,Math.floor(Number(v)||0));const d=revAplica(p,e);
    save();render();
    if(d)toast('Revisão '+e.nome+': prazos '+(d>0?'empurrados em +'+d:'voltados em '+d)+' dia(s) útil(eis).');
    return}
  if(f!=='status'){e[f]=v;save();render();return}
  /* status escolhido na lista, nunca girando sozinho. Data da entrega é
     a real, preenchida por ela: nada é preenchido automático aqui. */
  if(v==='aguardando'&&!e.data){toast('Preenche a data real da entrega '+e.nome+' antes de marcar aguardando aprovação.');render();return}
  const antes=e.status,hoje=iso(new Date());
  e.status=v;
  if(v==='aguardando'&&typeof marcoCriar==='function'){
    /* guarda o início/dias planejados da próxima etapa na primeira ida
       pra aprovação, pra aprovação final não empurrar além do tempo do
       cliente mais a revisão */
    const L0=stgL(p),ix0=L0.findIndex(x=>x.k===e.etapaK),prox0=L0[ix0+1];
    p.cr=p.cr||{};const c0=p.cr[e.etapaK]=p.cr[e.etapaK]||{};
    if(prox0&&c0.proxIniOrig===undefined&&p.cr[prox0.k]){c0.proxIniOrig=p.cr[prox0.k].ini||'';c0.proxDiasOrig=p.cr[prox0.k].dias}
    /* marco do cliente: 5 dias úteis a partir da entrega, editável nos
       Prazos do cliente da visão geral */
    marcoCriar(p,{tipo:'Aprovação de etapa',titulo:'Aprovar entrega '+e.nome,etapaK:e.etapaK,criado:e.data||hoje,prazoDias:5,origem:'aprovacao',refId:'ent:'+e.id});
  }else if(v==='ajustes'){
    e.dataAjustes=hoje;
    /* fecha o ciclo do cliente (atraso dele empurra e fica registrado);
       a revisão R01 é sugerida na etapa, com dias editáveis ao criar */
    if(typeof marcoFecharRef==='function')marcoFecharRef(pid,'ent:'+e.id);
  }else if(v==='aprovado'){
    e.dataAprov=hoje;
    const mAberto=typeof marcosDe==='function'?marcosDe(p).find(m=>m.refId==='ent:'+e.id&&marcoAberto(m)):null;
    const diasAntes=mAberto?Number(mAberto.diasAjustados)||0:0;
    const L=stgL(p),ix=L.findIndex(x=>x.k===e.etapaK),prox=L[ix+1];
    const proxAntes=prox&&p.cr&&p.cr[prox.k]?{ini:p.cr[prox.k].ini||'',dias:p.cr[prox.k].dias}:null;
    if(typeof marcoFecharRef==='function')marcoFecharRef(pid,'ent:'+e.id);
    const cEt=(p.cr||{})[e.etapaK]||{},origIni=cEt.proxIniOrig||'';
    /* já empurrado nas etapas seguintes: revisão aplicada mais atrasos
       do cliente registrados nos marcos das entregas desta etapa */
    const jaEmpurrado=origIni
      ?entregasDe(p,e.etapaK).reduce((a,y)=>a+(Number(y.revAplicado)||0),0)
        +(typeof marcosDe==='function'?marcosDe(p,e.etapaK).filter(m=>String(m.refId||'').startsWith('ent:')).reduce((a,m)=>a+(Number(m.diasAjustados)||0),0):0)
      :(mAberto?(Number(mAberto.diasAjustados)||0)-diasAntes:0);
    /* se o marco esticou os dias da próxima etapa em vez de mover o
       início dela, desfaz a esticada: o início novo já conta esse tempo */
    if(prox&&p.cr&&p.cr[prox.k]){
      if(cEt.proxDiasOrig!==undefined)p.cr[prox.k].dias=cEt.proxDiasOrig;
      else if(proxAntes&&p.cr[prox.k].ini===proxAntes.ini&&proxAntes.dias!==undefined)p.cr[prox.k].dias=proxAntes.dias;
    }
    entFechaEtapa(p,e,hoje,jaEmpurrado,origIni);
    delete cEt.proxIniOrig;delete cEt.proxDiasOrig;
  }else if((v==='desenvolvimento'||v==='')&&antes==='aguardando'&&typeof marcosDe==='function'){
    /* voltou atrás antes da resposta: marco aberto da entrega sai */
    p.marcosCli=marcosDe(p).filter(m=>!(m.refId==='ent:'+e.id&&marcoAberto(m)));
    if(p.aguard&&!marcosDe(p).some(m=>m.id===p.aguard.marcoId)){delete p.aguard;if(typeof marcoPromoveAguard==='function')marcoPromoveAguard(p)}
  }
  if(typeof entAprSync==='function')entAprSync(p); /* análise etapa 3: portal acompanha a entrega */
  save();render();
  if(v==='ajustes'&&antes!=='ajustes')toast('Ajustes solicitados na '+e.nome+'. Cria a revisão na etapa pra reajustar os prazos.');
  if(v==='aprovado'&&antes!=='aprovado')toast(e.nome+' aprovada: etapa fechada e a próxima conta do dia útil seguinte.');
}
function entDel(pid,id){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const e=(p.entregas||[]).find(x=>x.id===id);
  if(e&&(Number(e.revAplicado)||0)){e.diasRev=0;revAplica(p,e)}
  if(e&&typeof marcosDe==='function'){p.marcosCli=marcosDe(p).filter(m=>!(m.refId==='ent:'+id&&marcoAberto(m)));
    if(p.aguard&&!marcosDe(p).some(m=>m.id===p.aguard.marcoId)){delete p.aguard;if(typeof marcoPromoveAguard==='function')marcoPromoveAguard(p)}}
  if(Array.isArray(db.apr))db.apr=db.apr.filter(a=>!(a.entId===id&&a.status==='Aguardando'));
  p.entregas=(p.entregas||[]).filter(x=>x.id!==id);save();render();
}
/* linha do tempo solta na página, sem quadro em volta: etapa fechada é
   linha limpa (nome, início, dias úteis, entrega), clicar expande e
   mostra o ponto do fluxo e só as entregas, com status em selo colorido
   que abre a lista pra selecionar. */
let vgView='etapas';const etOpen={};
function etToggle(pid,k){const p=db.projects.find(x=>x.id===pid),cur=p&&stgL(p).find(x=>x.k===k);
  const aberto=etOpen[pid+k]!==undefined?etOpen[pid+k]:(cur&&cur.n===p.etapa);
  etOpen[pid+k]=!aberto;render()}
function timelineHtml(p,edit){
const L=stgL(p),ix=etOf(p).indexOf(p.etapa),ambos=escopoProj(p)==='Arquitetônico + interiores';let gAnt='';
const corpo=L.map((x,j)=>{
const c=(p.cr||{})[x.k]||{},f=fimReaj(p,x.k),fo=fimOrig(p,x.k),rev=revDias(c),done=j<ix,cur=j===ix,ents=entregasDe(p,x.k);
const cab=ambos&&x.g&&x.g!==gAnt?(gAnt=x.g,`<div class="etl-g">${x.g==='arq'?'Arquitetônico':'Interiores'}</div>`):'';
const aberto=etOpen[p.id+x.k]!==undefined?etOpen[p.id+x.k]:cur;
const mcs=typeof marcosDe==='function'?marcosDe(p,x.k):[];
const meta=[c.ini?'início '+fdS(c.ini):'',cDias(c)?cDias(c)+' dias úteis':'',
  f?'entrega '+fd(f):''].filter(Boolean).join(' · ');
const reaj=rev>0&&fo&&f&&fo!==f?`<span class="etl-reaj" title="Prazo inicial até a R00: ${fd(fo)}. Reajustado pela revisão.">original ${fd(fo)} · reajustada por revisão (+${rev} dias úteis)</span>`:'';
const nome=edit?`<input class="ci etl-nome-in" value="${esc(etNome(x.n))}" onclick="event.stopPropagation()" onchange="etRename('${p.id}','${x.k}',this.value)" aria-label="Nome da etapa" title="Clique para renomear a etapa">`:`<b>${esc(etNome(x.n))}</b>`;
let det='';
if(aberto){
  const prazos=edit?`<div class="etl-prazos">
    <label>início <input type="date" class="ci" value="${c.ini||''}" onchange="setCr('${p.id}','${x.k}','ini',this.value)" aria-label="Início da etapa ${esc(etNome(x.n))}"></label>
    <label>${ents.length>1||rev?'dias úteis até a R00':'dias úteis'} <input type="number" min="0" class="ci" style="width:70px" value="${baseDias(c)||''}" onchange="setCr('${p.id}','${x.k}','dias',this.value)" aria-label="Dias úteis da etapa ${esc(etNome(x.n))}"></label>
    <span class="mu">${rev>0&&fo?'entrega original '+fd(fo)+' · reajustada '+fd(f)+' (revisão +'+rev+' dias úteis)':'entrega '+fd(f)}</span>
    <span class="etl-acts"><button class="x" onclick="etMove('${p.id}','${x.k}',-1)" title="Subir etapa"${j?'':' disabled'} aria-label="Subir etapa">↑</button><button class="x" onclick="etMove('${p.id}','${x.k}',1)" title="Descer etapa"${j<L.length-1?'':' disabled'} aria-label="Descer etapa">↓</button><button class="x" onclick="etDel('${p.id}','${x.k}',this)" title="Remover etapa. As tarefas dela também serão removidas." aria-label="Remover etapa">×</button></span>
  </div>`:'';
  let acum=0;
  const entsHtml=ents.map((e,i)=>{
    if(i>0)acum+=Number(e.revAplicado)||0;
    const prazoRev=i>0&&fo?shiftBiz(fo,acum):'';
    if(!edit)return `<div class="etl-ent"><span class="etl-nome">${esc(e.nome)}</span><span class="etl-pill ${e.status}">${esc(entStatusTxt(e))}</span>${i>0&&acum?`<small class="mu">revisão · prazo ${fd(prazoRev)}</small>`:''}</div>`;
    return `<div class="etl-ent ed">
      <input class="ci" style="width:84px" value="${esc(e.nome)}" onchange="entSet('${p.id}','${e.id}','nome',this.value)" aria-label="Nome da entrega">
      <select class="etl-pill ${e.status||''}" title="Clique para selecionar o status" onchange="entSet('${p.id}','${e.id}','status',this.value)" aria-label="Status da entrega ${esc(e.nome)}"><option value=""${e.status?'':' selected'}>Selecionar status</option>${ENT_ST.map(([v,t])=>`<option value="${v}"${e.status===v?' selected':''}>${t}</option>`).join('')}</select>
      <input type="date" class="ci" value="${e.data||''}" onchange="entSet('${p.id}','${e.id}','data',this.value)" aria-label="Data real da entrega ${esc(e.nome)}" title="Data real da entrega">
      ${i>0?`<label class="hm-mdias"><input type="number" min="0" class="ci" style="width:62px" value="${e.diasRev||0}" onchange="entSet('${p.id}','${e.id}','diasRev',this.value)" aria-label="Dias úteis de revisão da ${esc(e.nome)}"> dias de revisão${prazoRev?' · prazo '+fd(prazoRev):''}</label>`:''}
      <button class="x" onclick="entDel('${p.id}','${e.id}')" aria-label="Remover entrega">×</button>
    </div>`}).join('');
  const guardadas=(c.subsAntigas||[]).length?`<p class="etl-vazia" title="${esc((c.subsAntigas||[]).map(s=>s.n+' ('+(s.dias||0)+' dias)').join(' · '))}">Subetapas antigas guardadas, sem mostrar (${c.subsAntigas.length}). O prazo da etapa não mudou.</p>`:'';
  const fluxo=entFluxo(p,x,ents,fo),ultima=ents[ents.length-1];
  const sugereRev=edit&&ultima&&ultima.status==='ajustes';
  const fluxoHtml=fluxo?`<p class="etl-fluxo">${esc(fluxo)}${sugereRev?` <button class="lnk" onclick="entAdd('${p.id}','${x.k}')">+ Criar revisão R${String(ents.length).padStart(2,'0')}</button>`:''}</p>`:'';
  det=`<div class="etl-det">${prazos}${fluxoHtml}${mcs.map(m=>marcoRowHtml(p,m,false)).join('')}${entsHtml}
    ${edit&&!sugereRev?`${ents.length?'':'<p class="etl-vazia">Nenhuma entrega nesta etapa ainda.</p>'}<button class="lnk" style="margin:6px 0 0" onclick="entAdd('${p.id}','${x.k}')">+ Entrega ${ents.length?'(revisão R'+String(ents.length).padStart(2,'0')+')':'(R00)'}</button>`:''}${guardadas}</div>`;
}
return cab+`<div class="etl-i${done?' done':cur?' cur':''}${aberto?' op':''}"><span class="etl-dot">${done?'✓':''}</span><div class="etl-b">
  <div class="etl-h" onclick="etToggle('${p.id}','${x.k}')" title="${aberto?'Clique para fechar':'Clique para ver as entregas'}">${nome}${cur?'<span class="etl-atual">etapa atual</span>':''}${meta?`<small>${esc(meta)}</small>`:''}${reaj}<span class="etl-chev">${aberto?'▾':'▸'}</span></div>
  ${det}</div></div>`}).join('');
const rodape=edit?`<div class="etl-add"><input class="ci" style="flex:1;min-width:200px" placeholder="+ Nova etapa do projeto (Enter)" onkeydown="if(event.key==='Enter')etAdd('${p.id}',this.value,'')" aria-label="Nova etapa"><button class="btn ghost" onclick="etReset('${p.id}')">Restaurar etapas padrão</button></div>`:'';
return `<div class="etl">${corpo}</div>${rodape}`}
/* lavabo 1: Lavabo nas opções, repetível e renomeável como Dormitório/Suíte.
   ambientes repetir 1: Dormitório e Suíte sem número nas opções, dá pra
   inserir o mesmo várias vezes (continuam na lista) e renomear o chip pra
   identificar o cômodo, sem perder o tipo do checklist (p.ambTipo).
   Ambientes antigos escritos à mão continuam nos chips. */
const AMB_OPCOES=['Living','Sala de estar','Sala de jantar','Cozinha','Área de serviço','Suíte master','Dormitório','Suíte','Lavabo','Escritório','Área gourmet','Área externa'];
const AMB_REPETE=['Dormitório','Suíte','Lavabo'];
const ambRowHtml=p=>{const atuais=p.amb||[],livres=AMB_OPCOES.filter(a=>AMB_REPETE.includes(a)||!atuais.includes(a));return `<div class="amb"><span>Ambientes:</span>${atuais.map((a,i)=>`<span class="chip"><input class="ambchip" data-ambi="${i}" value="${esc(a)}" size="${Math.max(8,a.length)}" style="border:0;background:transparent;font:inherit;color:inherit;padding:0" title="Clique para renomear e identificar o cômodo" aria-label="Nome do ambiente" onchange="renameAmb('${p.id}',${i},this.value)" onkeydown="if(event.key==='Enter')this.blur()"> <button class="x" style="padding:0 2px;font-size:13px" onclick="delAmb('${p.id}',${i})" aria-label="Remover">×</button></span>`).join('')}<select id="ambsel" class="ci" style="width:230px" aria-label="Adicionar ambiente" onchange="if(this.value)addAmb('${p.id}',this.value)"><option value="">+ selecionar ambiente…</option>${livres.map(a=>`<option>${esc(a)}</option>`).join('')}</select><input id="ambin" class="ci" style="width:230px" placeholder="Outro ambiente (Enter; vírgula separa)" onkeydown="if(event.key==='Enter')addAmb('${p.id}',this.value)">${atuais.length?'':'<span>Cadastre para criar as tarefas padrão por ambiente.</span>'}</div>`};
const pgVisible=()=>PG.filter(g=>g[0]!=='ac'||(typeof canView==='function'?(canView('proj:ac')||(typeof can==='function'&&can('projArquivos'))):OW())); /* etapa 6 */ /* etapa 5: colaborador nao ve area do cliente */
let pjView='cards',pjOrd='recentes',pjFilt=false,pjEtapa='*',pjEsc='*',pjEnt=false;

/* Planejamento: etapas e tarefas + cronograma de obra. Cronograma do projeto
   (etapas) mora na visão geral. Área do cliente: orçamentos (com pagamentos a
   fornecedores), lista de compras sozinha, portal, escopo e diário. */
const PG=[['vg','Visão geral',['vg']],['pl','Planejamento',['jr','ob']],['ck','Checklists',['ckl']],['ac','Área do cliente',['doc','orc','compras','portal','escopo','diario']],['rs','Resumo',['lan','hrs']],['nt','Bloco de notas',['nt']]];
const PL={vg:'Visão geral',jr:'Etapas e tarefas',ob:'Cronograma de obra',doc:'Documentos',orc:'Orçamentos',compras:'Lista de compras',ckl:'Checklists',portal:'Portal do cliente',escopo:'Escopo de obra',diario:'Diário de obra',lan:'Financeiro',hrs:'Horas',nt:'Bloco de notas'};
const grp=()=>PG.find(g=>g[2].includes(ptab))||PG[0];
function goG(k){const g=PG.find(x=>x[0]===k);if(!g[2].includes(ptab))ptab=g[2][0];render()}
function crToggle(w){const v=w==='h'?hcv:crv,set=w==='h'?'hcv':'crv';return `<div class="tools" style="margin-bottom:12px"><button class="btn ghost${v==='cal'?' on':''}" onclick="${set}='cal';render()">Calendário</button><button class="btn ghost${v==='tl'?' on':''}" onclick="${set}='tl';render()">Linha do tempo</button></div>`}
function tlHtml(items){const it=items.filter(x=>x.a&&x.b);if(!it.length)return '<p class="empty">Preencha início e dias úteis no cronograma para ver a linha do tempo.</p>';
const PX=18,mn=it.reduce((a,x)=>x.a<a?x.a:a,it[0].a),mx=it.reduce((a,x)=>x.b>a?x.b:a,it[0].b),st=addD(parse(mn),-parse(mn).getDay()),dd=n=>Math.round((parse(n)-st)/864e5),nd=dd(mx)+9,nw=Math.ceil(nd/7),hoje=dd(iso(new Date())),W=nw*7*PX;
return `<div class="tw"><div style="min-width:${190+W}px"><div class="gh">${[...Array(nw)].map((_,w)=>`<span style="width:${7*PX}px">${fdS(iso(addD(st,w*7)))}</span>`).join('')}</div>${it.map(x=>`<div class="gr"><span class="gl" title="${esc(x.l)}">${esc(x.l)}</span><div class="gt2" style="width:${W}px"><i class="gb" title="${esc(x.l)}: ${fd(x.a)} a ${fd(x.b)}" style="left:${dd(x.a)*PX}px;width:${(dd(x.b)-dd(x.a)+1)*PX}px;background:${x.c}"></i>${hoje>=0&&hoje<nw*7?`<i class="gtd" style="left:${hoje*PX}px"></i>`:''}</div></div>`).join('')}</div></div>`}
function allItems(list){const o=[];(list||db.projects).filter(p=>p.etapa!=='Entregue').forEach(p=>{stgOf(p).forEach(([k,n])=>{const c=(p.cr||{})[k]||{},f=fim(c.ini,cDias(c));if(c.ini&&f)o.push({l:p.nome+' · '+etNome(n),a:c.ini,b:f,c:pcol(p.id)})});
/* marcos do cliente na linha do tempo, cor própria */
if(typeof marcosDe==='function')marcosDe(p).forEach(m=>{if(m.criado&&(m.prazo||m.resolvidoEm))o.push({l:'◆ Cliente: '+m.titulo+' · '+p.nome,a:m.criado,b:m.resolvidoEm||m.prazo,c:typeof MARCO_COR!=='undefined'?MARCO_COR:'#a38a3c'})})});return o}

function visaoGeral(p,tk,eq,ix,hoje){
if(typeof marcosMigra==='function')marcosMigra(p);
etapasMigra(p);
const info=[['Cliente',cn(p.cid)],['Tipo',tiposTxt(p)],['Cidade',p.cidade],['Endereço da obra',p.endereco],['Metragem',p.metragem?p.metragem+' m²':''],['Contrato assinado',p.contrato?fd(p.contrato):'']];
const pills=`<div class="hm-pills" role="tablist" aria-label="Etapas ou calendário do cronograma do projeto" style="margin:0">
  <button class="${vgView!=='cal'?'on':''}" onclick="vgView='etapas';render()">Linha do tempo das etapas</button>
  <button class="${vgView==='cal'?'on':''}" onclick="vgView='cal';render()">Calendário</button></div>`;
return `<div class="vg-grid">
<div class="vg-main">
  <div>
    <div class="top" style="margin-bottom:12px;align-items:center"><h3 style="margin:0">Cronograma do projeto</h3><div class="tools" style="align-items:center">${pills}${OW()?`<button class="lnk" onclick="chain('${p.id}')" title="Cada etapa começa no dia útil seguinte ao fim da anterior">Encadear etapas</button>`:''}</div></div>
    ${vgView==='cal'?monthCal(p.id):timelineHtml(p,OW())}
  </div>
  ${typeof marcosHtml==='function'?marcosHtml(p):''}
</div>
<div class="vg-side">
  <div class="tcard" style="margin:0"><h3>Dados do projeto</h3>${info.map(([l,v])=>`<div class="row"><span style="color:var(--muted)">${l}</span><span>${esc(v)||'—'}${l==='Endereço da obra'&&typeof rotaBtns==='function'?rotaBtns(p):''}</span></div>`).join('')}<div class="row"><span style="color:var(--muted)">Status</span><span>${projTagsHtml(p,true)||'—'}</span></div>${p.obs?`<p class="more" style="margin-top:10px">${esc(p.obs)}</p>`:''}</div>
  <div class="tcard" style="margin:0"><h3>Ambientes</h3>${ambRowHtml(p)}</div>
  <div class="tcard" style="margin:0"><h3>Equipe</h3>${eq.length?eq.map(n=>`<div class="row"><span>${bub(n)} ${esc(n)}</span><span>${tk.filter(t=>t.resp===n&&!dn(t)).length} abertas</span></div>`).join(''):'<p class="empty" style="padding:4px 0">Atribua responsáveis às tarefas para ver a equipe do projeto.</p>'}</div>
</div>
</div>`}
function portalCfg(p){if(typeof marcosMigra==='function')marcosMigra(p);return `<h2>Portal do cliente</h2><p class="more" style="margin-bottom:14px">O que o cliente vê ao abrir o portal deste projeto.</p><div class="vgr"><div class="tcard"><h3>Capa</h3><div style="height:120px;border-radius:10px;margin-bottom:10px;background-color:${pcol(p.id)};background-image:${p.cover?`url('${p.cover}')`:'var(--plan)'};background-size:cover;background-position:center"></div><label class="btn ghost" style="cursor:pointer;display:inline-block">📷 Trocar capa<input type="file" accept="image/*" style="display:none" onchange="setCover('${p.id}',this)"></label>${p.cover?` <button class="btn ghost" onclick="rmCover('${p.id}')">Remover</button>`:''}</div><div class="tcard"><h3>Texto de boas-vindas</h3><textarea class="ci tcs" style="min-height:80px" placeholder="Acompanhe cada etapa, consulte as entregas e encontre os arquivos do projeto…" onchange="ed('projects','${p.id}','portalTxt',this.value)">${esc(p.portalTxt||'')}</textarea><h3 style="margin-top:12px">Recado para o cliente</h3><textarea class="ci tcs" style="min-height:80px" placeholder="Um aviso rápido que aparece no topo do portal…" onchange="ed('projects','${p.id}','recado',this.value)">${esc(p.recado||'')}</textarea><h3 style="margin-top:14px">◆ Prazos do cliente</h3><p class="more" style="margin:0 0 8px">O prazo do cliente nasce num lugar só: o marco na visão geral do projeto (briefing e aprovação enviados criam sozinhos). Aqui e no portal ele só aparece e é respondido.</p>${typeof marcosDe==='function'&&marcosDe(p).filter(marcoAberto).length?marcosDe(p).filter(marcoAberto).map(m=>marcoRowHtml(p,m,false)).join(''):'<p class="empty" style="padding:4px 0">Nenhum prazo aguardando o cliente.</p>'}<button class="lnk" onclick="ptab='vg';render()">Criar ou editar marco na visão geral</button></div></div><div class="tools" style="margin-top:14px"><button class="btn" onclick="pc='${p.cid||''}';ppj='${p.id}';nav('portal')">Abrir visualização do cliente</button></div>${typeof frmProjHtml==='function'?frmProjHtml(p):''}`}

function projFin(p){const hoje=iso(new Date()),all=db.fin.filter(f=>f.pid===p.id),rec=all.filter(f=>f.tipo!=='Custo'),cus=all.filter(f=>f.tipo==='Custo'),sum=l=>l.reduce((a,f)=>a+Number(f.valor||0),0),rcv=sum(rec.filter(f=>f.pago)),aber=sum(rec.filter(f=>!f.pago)),outros=sum(cus),pc=projCost(p),val=Number(p.valor)||sum(rec),lucro=val-pc.c-outros;
const sit=f=>f.pago?'Pago':!f.data?'—':f.data<hoje?'Vencido':f.data===hoje?'Vence hoje':'A vencer';
const list=all.slice().sort((a,b)=>((a.data||'9999-12-31')+(a.tipo==='Custo'?'1':'0')).localeCompare((b.data||'9999-12-31')+(b.tipo==='Custo'?'1':'0')));
const falta=val-sum(rec);
return `<div class="kp">${[['Valor do projeto',brl(val)],['Valor recebido',brl(rcv)],['Valor a receber',brl(aber)],['Custo das horas',pc.c?brl(pc.c):'—'],['Outros custos',brl(outros)],['Lucro previsto',brl(lucro)]].map(([l,v])=>`<div><small>${l}</small><b class="sm">${v}</b></div>`).join('')}</div>${pc.miss.length?`<p class="more">Sem custo-hora cadastrado: ${esc(pc.miss.join(', '))}. Cadastre o salário em Equipe para o custo das horas entrar no resumo.</p>`:''}
${falta>0.009?`<div class="tcard"><div class="tctop"><span>${brl(falta)} do projeto ainda sem recebimento programado. Dividir em</span><input id="gpn" type="number" min="1" value="2" class="ci" style="width:64px"><span>parcelas mensais, a partir de</span><input id="gpd" type="date" class="ci" value="${hoje}"><button class="btn" onclick="genParc('${p.id}')">Programar recebimentos</button></div></div>`:''}
<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Receitas e custos <span class="cnt">${rec.length} receita${rec.length===1?'':'s'} · ${cus.length} custo${cus.length===1?'':'s'}, em ordem cronológica</span></h2><div class="tools"><button class="btn ghost" onclick="openF('fin','',{pid:'${p.id}',cid:'${p.cid||''}',tipo:'Custo'})">+ Novo custo</button><button class="btn" onclick="openF('fin','',{pid:'${p.id}',cid:'${p.cid||''}',tipo:'Parcela'})">+ Nova receita</button></div></div>
${list.length?`<div class="tw"><table style="min-width:620px"><tr><th>Vencimento</th><th>Descrição</th><th>Tipo</th><th>Situação</th><th>Valor</th><th>Pago</th><th></th></tr>${list.map(f=>`<tr><td>${fd(f.data)}</td><td>${esc(f.desc)}</td><td>${esc(f.tipo)}</td><td class="${sit(f)==='Vencido'?'late':''}">${sit(f)}</td><td><b${f.tipo==='Custo'?' style="color:var(--late)"':''}>${f.tipo==='Custo'?'− ':''}${brl(f.valor)}</b></td><td><input type="checkbox"${f.pago?' checked':''} onchange="tg('fin','${f.id}','pago')" aria-label="Pago"></td><td style="white-space:nowrap">${typeof pixBtnHtml==='function'?pixBtnHtml(f):''} <button class="btn ghost" onclick="openF('fin','${f.id}')">Editar</button></td></tr>`).join('')}<tr><td colspan="4" style="color:var(--muted)">Receitas ${brl(sum(rec))} · Custos ${brl(sum(cus))}</td><td colspan="3"><b>${brl(sum(rec)-sum(cus))}</b></td></tr></table></div>`:'<p class="empty">Nenhum lançamento ainda neste projeto.</p>'}`}

function ambHoursHtml(p,l){const tot=sumH(l),nomes=[...(p.amb||[])];l.forEach(h=>{if(h.amb&&!nomes.includes(h.amb))nomes.push(h.amb)});const rows=nomes.map(n=>[n,sumH(l.filter(h=>h.amb===n))]).filter(e=>e[1]>0||(p.amb||[]).includes(e[0]));const sem=sumH(l.filter(h=>!h.amb));
return `<h2 style="margin-top:28px">Horas por ambiente</h2><div class="tw"><table style="min-width:420px"><tr><th>Ambiente</th><th>Horas</th><th>Parte do total</th></tr>${rows.map(([n,v])=>`<tr><td>${esc(n)}</td><td><b>${fh(v)}</b></td><td>${tot?Math.round(v/tot*100)+'%':'—'}</td></tr>`).join('')}<tr><td>Sem ambiente</td><td><b>${fh(sem)}</b></td><td>${tot?Math.round(sem/tot*100)+'%':'—'}</td></tr></table></div>${nomes.length?'':'<p class="more">Cadastre os ambientes do projeto na Visão geral para escolher o ambiente em cada registro de horas.</p>'}`}
function projHoras(p){const ow=OW();
if(!ow){const l=H().filter(h=>h.pid===p.id&&h.pessoa===ME()),gt=sumH(l);
const rows=stgN(p).map(g=>{const gs=sumH(l.filter(h=>stageOfH(h)===g));return `<tr><td>${esc(etNome(g))}</td><td><b>${fh(gs)}</b></td></tr>`}).join('');
const sem=sumH(l.filter(h=>!stageOfH(h)));
return `<div class="kp"><div><small>Minhas horas neste projeto</small><b class="sm">${fh(gt)}</b><small>${l.length} registro${l.length===1?'':'s'}</small></div></div>
<div class="tw"><table style="min-width:420px"><tr><th>Etapa</th><th>Minhas horas</th></tr>${rows}${sem>0?`<tr><td>Sem etapa</td><td><b>${fh(sem)}</b></td></tr>`:''}</table></div>
${ambHoursHtml(p,l)}<h2 style="margin-top:28px">Meus registros <button class="lnk" onclick="addHP('${p.id}')">+ Registrar horas</button></h2>${hoursTable(l,{noPe:true})}`}
const all=H().filter(h=>h.pid===p.id),l=hpf==='*'?all:all.filter(h=>h.pessoa===hpf),het=p.hetapa||{},prev=stgN(p).reduce((a,g)=>a+Number(het[g]||0),0),gt=sumH(l),pc=projCost(p);
const nomes=[...new Set(all.map(h=>h.pessoa).filter(Boolean))];
const rows=stgN(p).map(g=>{const pv=Number(het[g]||0),ls=l.filter(h=>stageOfH(h)===g),gs=sumH(ls),pct=pv?Math.round(gs/pv*100):0,by={};ls.forEach(h=>{by[h.pessoa||'—']=(by[h.pessoa||'—']||0)+hrs(h)});
return `<tr><td>${esc(etNome(g))}</td><td><input type="number" min="0" step="0.5" class="ci" style="width:84px" placeholder="Prever" value="${pv||''}" onchange="setHE('${p.id}','${g}',this.value)" aria-label="Horas previstas"></td><td><b>${fh(gs)}</b></td><td><div class="sp"><div class="pb"><i style="width:${Math.min(100,pct)}%;background:${pv&&gs>pv?'var(--late)':'var(--brand)'}"></i></div>${pv?pct+'%':'—'}</div></td><td style="font-size:13px;color:var(--muted)">${Object.entries(by).filter(e=>e[1]>0).map(e=>bub(e[0])+fh(e[1])).join(' &nbsp; ')||'—'}</td></tr>`}).join('');
const sem=sumH(l.filter(h=>!stageOfH(h)));
const msg=prev?(gt>prev?`Acima do previsto em ${fh(gt-prev)}.`:`Dentro do previsto: faltam ${fh(prev-gt)}.`):'Defina as horas previstas por etapa para acompanhar o ritmo.';
return `<div class="kp"><div><small>Total do projeto</small><b class="sm">${fh(gt)}</b><small>${l.length} registro${l.length===1?'':'s'}</small></div><div><small>Previsto</small><b class="sm">${prev?fh(prev):'—'}</b><small>soma das etapas</small></div><div><small>Custo das horas</small><b class="sm">${pc.c?brl(pc.c):'—'}</b><small>${pc.c?'conforme custo-hora da equipe':'sem custo-hora cadastrado'}</small></div></div>
<div class="top" style="margin-bottom:8px"><h2 style="margin:0">Previsto × gasto <span class="cnt">${msg}</span></h2>${nomes.length?`<select class="ci" onchange="hpf=this.value;render()" aria-label="Pessoa"><option value="*">Todas as pessoas</option>${nomes.map(n=>`<option${n===hpf?' selected':''}>${esc(n)}</option>`).join('')}</select>`:''}</div>
<div class="tw"><table style="min-width:640px"><tr><th>Etapa</th><th>Previsto (h)</th><th>Gasto</th><th>Andamento</th><th>Por pessoa</th></tr>${rows}${sem>0?`<tr><td>Sem etapa</td><td>—</td><td><b>${fh(sem)}</b></td><td></td><td style="font-size:13px;color:var(--muted)">registros sem etapa ligada</td></tr>`:''}</table></div>
${ambHoursHtml(p,l)}<h2 style="margin-top:28px">Registros <button class="lnk" onclick="addHP('${p.id}')">+ Registrar horas</button></h2>${hoursTable(l,{noPe:false})}`}
function vProject(){
const p=db.projects.find(x=>x.id===cur);if(!p){view='projects';return vProjects()}
if(ptab==='cr')ptab='vg'; /* cronograma do projeto foi pra visão geral */
if(ptab==='fpg')ptab='orc'; /* pagamentos a fornecedores moram em Orçamentos */
if(ptab==='acli')ptab='vg'; /* ações do cliente viraram marco na visão geral */
if(typeof can==='function'&&!can('projVerTodos')&&!(can('projAtua')&&projAtua(p)))return `<div class="top"><div><button class="lnk" style="margin:0" onclick="nav('projects')">← Projetos</button><h1 style="margin-top:10px">Sem acesso a este projeto</h1><p class="lead" style="text-transform:none">Seu papel só permite ver os projetos onde você atua.</p></div></div>`;
if(typeof can==='function'){
  if(ptab==='lan'&&!can('finProjVer'))ptab='hrs';
  if(ptab==='doc'&&!can('projArquivos')&&!can('areaCliente'))ptab='vg';
  if(['orc','compras','portal','escopo','diario'].includes(ptab)&&!can('areaCliente'))ptab='vg';
} /* etapa 6 */ /* etapa 5: colaborador sem area do cliente nem financeiro */
const hoje=iso(new Date()),ix=etOf(p).indexOf(p.etapa),tk=db.tasks.filter(t=>t.pid===p.id),dd=tk.filter(dn).length,pct=tk.length?Math.round(dd/tk.length*100):0;
const nt=tk.filter(t=>!dn(t)&&t.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo))[0],ns=stgOf(p).map(([k,n])=>[n,stFim(p,k)]).filter(x=>x[1]&&x[1]>=hoje).sort((a,b)=>a[1].localeCompare(b[1]))[0];
const code='NL-'+(p.contrato||hoje).slice(0,4)+'-'+String(db.projects.findIndex(x=>x.id===p.id)+1).padStart(3,'0'),eq=[...new Set(tk.map(t=>t.resp).filter(Boolean))];
const flt=tk;
const etapaJr=([k,n],j)=>{const c=(p.cr||{})[k]||{},f=fim(c.ini,cDias(c)),all=tk.filter(t=>t.gp===n),l=all,d=all.filter(dn).length,o=isO(p,n);
const mcAnt=j>0&&typeof marcosDe==='function'?marcosDe(p,stgL(p)[j-1].k).filter(m=>marcoAberto(m)):[];
return `<div class="sg${o?' op':''}"><div class="sh2"><button class="sgt" onclick="tgO('${p.id}','${n}')">${esc(etNome(n))}</button><span class="rg">${c.ini&&f?fdS(c.ini)+' – '+fdS(f):''}${j===ix?'<span class="pill" style="background:var(--chip);color:var(--brand);margin:0">etapa atual</span>':''}${mcAnt.length?'<span class="pill" style="background:rgba(163,138,60,.28);color:var(--ink);margin:0" title="Aguardando prazo do cliente da etapa anterior">◆ aguardando cliente</span>':''}${f?`<span class="${f<hoje&&!(all.length&&d===all.length)?'late':''}">Prazo ${fd(f)}</span>`:''}</span><div class="sp"><span>${d}/${all.length}</span><div class="pb"><i style="width:${all.length?d/all.length*100:0}%;background:${all.length&&d===all.length?'var(--ok)':'var(--brand)'}"></i></div></div></div>${o?`<div class="sb"><div>${l.map(t=>trow(t,hoje)).join('')}</div><input class="add" placeholder="Adicionar tarefa…" onkeydown="if(event.key==='Enter')addTask(this.value,'','${p.id}','${n}')"></div>`:''}</div>`};const jrl=stgSections(p).map(([t,l])=>{const nomes=l.map(x=>x[1]),nt=tk.filter(x=>nomes.includes(x.gp)).length;
const cab=t?`<h3 class="pgh"><span class="pill" style="background:var(--chip);color:var(--brand);margin:0">${esc(t.replace('Etapas ',''))}</span><span class="cnt">${nt} tarefa${nt===1?'':'s'}</span>${t==='Etapas interiores'?'<small class="mu" style="font-weight:400;margin-left:8px">começa depois do arquitetônico</small>':''}</h3>`:'';
return cab+l.map(x=>etapaJr(x,x[2])).join('')}).join('');
let body='';
if(ptab==='vg')body=visaoGeral(p,tk,eq,ix,hoje);
else if(ptab==='jr')body=`<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Etapas e tarefas <span class="cnt">${dd} de ${tk.length} concluídas</span> <button class="lnk" onclick="addTpl('${p.id}')">+ Tarefas padrão</button></h2><div class="tools"><button class="btn ghost${pv==='jr'?' on':''}" onclick="pv='jr';render()">Lista</button><button class="btn ghost${pv==='board'?' on':''}" onclick="pv='board';render()">Quadro</button></div></div>${pv==='board'?board(flt.filter(t=>t.resp),{noadd:1}):jrl}`;
else if(ptab==='ob')body=obraHtml(p);
else if(ptab==='nt')body=ntHtml(p,'notas','Bloco de notas');
else if(ptab==='diario')body=typeof diarioHtml==='function'?diarioHtml(p):ntHtml(p,'diario','Diário de obra');
else if(ptab==='doc')body=`<h2>Arquivos do projeto</h2>${dHtml(p,true)||'<p class="empty">Nenhum arquivo ainda. Envie apresentações, cadernos e listas aqui.</p>'}`;
else if(ptab==='orc')body=`<h2>Orçamentos <button class="lnk" onclick="openF('quotes','',{pid:'${p.id}'})">+ Orçamento</button></h2><p class="more" style="margin-bottom:12px">No orçamento, seleciona quais itens da lista ele cobre, ambiente ou categoria inteira de uma vez. Aprovou, o fornecedor preenche nesses itens e pagamentos puxa o valor do orçamento, sem somar os itens de novo. Item sem orçamento aprovado, com fornecedor escolhido, entra pelo pedido. Não é o financeiro do escritório.</p>${qHtml(p,true)||'<p class="empty">Nenhum orçamento ainda.</p>'}<div style="margin-top:28px">${fpgHtml(p)}</div>`;
else if(ptab==='compras')body=comprasHtml(p);
else if(ptab==='portal')body=portalCfg(p);
else if(ptab==='escopo')body=typeof escopoHtml==='function'?escopoHtml(p):'<p class="empty">Escopo de obra indisponível.</p>';
else if(ptab==='ckl')body=ckPage(p);
else if(ptab==='lan')body=projFin(p);
else body=projHoras(p);
const G=grp(),leaves=G[2].filter(l=>typeof can!=='function'||can('finProjVer')||l!=='lan').filter(l=>typeof can!=='function'||can('areaCliente')||can('projArquivos')||l!=='doc').filter(l=>typeof can!=='function'||can('areaCliente')||!['orc','compras','portal','escopo','diario'].includes(l));
return `<div class="top proj-top"><div class="proj-head-main"><button class="lnk" style="margin:0" onclick="nav('projects')">← Projetos</button><div class="ph2"><div class="pic" style="${p.cover?`background:url('${p.cover}') center/cover`:''}">${p.cover?'':esc((p.nome||'P')[0].toUpperCase())}</div><div class="proj-head-txt"><div class="ttl-wrap"><h1 class="page-title" style="--len:${Math.max(1,(p.nome||'').length+code.length+2)}">${esc(p.nome)} <span class="code">${code}</span></h1></div><div class="meta">${p.cid?`<button class="nm" onclick="nav('client','${p.cid}')">${esc(cn(p.cid))}</button>`:''}${etapaTagHtml(p)}${projTagsHtml(p,true)}${agPill(p)}<span class="meta-info">${[tiposTxt(p),p.cidade,p.metragem?p.metragem+' m²':''].filter(Boolean).map(esc).join(' · ')}</span></div></div></div></div><div class="tools" style="align-items:center"><span class="avs">${eq.map(avatar).join('')}</span>${OW()?`<button class="btn ghost" onclick="pc='${p.cid||''}';ppj='${p.id}';nav('portal')">Portal</button><button class="btn ghost" onclick="openF('projects','${p.id}')">Editar dados</button>`:''}</div></div>
<div class="kp2"><div><small>Progresso</small><div class="pr2"><b>${pct}%</b><div class="pb"><i style="width:${pct}%"></i></div></div><small style="margin-top:4px">${dd} de ${tk.length} tarefas · ${esc(etNome(p.etapa))}</small></div><div><small>Próximo prazo</small>${nt?`<span class="sm">${esc(nt.txt)}</span><small><span class="dchip${nt.prazo<hoje?' late':''}">${fdS(nt.prazo)}</span> ${nt.resp?bub(nt.resp):''}</small>`:ns?`<span class="sm">Fim: ${esc(etNome(ns[0]))}</span><small>${fdS(ns[1])}</small>`:'<span class="sm">—</span>'}</div></div>
<div class="tabs2">${pgVisible().map(g=>`<button class="${g===G?'on':''}" onclick="goG('${g[0]}')">${g[1]}</button>`).join('')}</div>${leaves.length>1?`<div class="stabs">${leaves.map(l=>`<button class="${ptab===l?'on':''}" onclick="ptab='${l}';render()">${PL[l]}</button>`).join('')}</div>`:''}
${body}`;
}
const hrs=h=>{if(!h.ini||!h.fim)return 0;const a=h.ini.split(':').map(Number),b=h.fim.split(':').map(Number),m=b[0]*60+b[1]-a[0]*60-a[1];return m>0?m/60:0};
const fh=n=>{const m=Math.round(n*60);return Math.floor(m/60)+'h'+String(m%60).padStart(2,'0')};
const sumH=l=>l.reduce((a,h)=>a+hrs(h),0);
const tf=id=>db.tasks.find(t=>t.id===id)||{};
