/* agenda.js - Agenda, calendário e compromissos. Trecho movido do index.html original, sem mudança de lógica. */
function addH(pessoa,data){db.hours.push({id:'i'+Date.now(),pessoa:OW()?(pessoa||''):(ME()||pessoa||''),data:data||iso(new Date()),ini:'',fim:'',pid:'',tid:'',etapa:'',amb:''});save();render()} /* etapa 4: colaborador so lanca as proprias horas */
function hoursTable(list,o){o=o||{};
const rows=list.slice().sort((a,b)=>((a.data||'')+(a.ini||'')).localeCompare((b.data||'')+(b.ini||''))).map(h=>`<tr>${o.noPe?'':`<td><select class="ci" onchange="ed('hours','${h.id}','pessoa',this.value)">${rsel(h.pessoa)}</select></td>`}<td><input type="date" class="ci" value="${h.data||''}" onchange="ed('hours','${h.id}','data',this.value)" aria-label="Data"></td><td><input type="time" class="ci" value="${h.ini||''}" onchange="ed('hours','${h.id}','ini',this.value)" aria-label="Início"></td><td><input type="time" class="ci" value="${h.fim||''}" onchange="ed('hours','${h.id}','fim',this.value)" aria-label="Fim"></td><td><b>${fh(hrs(h))}</b></td><td><select class="ci" onchange="ed('hours','${h.id}','pid',this.value)">${psel(h.pid)}</select></td><td>${(()=>{const p=db.projects.find(x=>x.id===h.pid),cur=stageOfH(h),l=p?stgN(p):[];if(cur&&!l.includes(cur))l.push(cur);return `<select class="ci" onchange="ed('hours','${h.id}','etapa',this.value)" aria-label="Etapa do projeto"${p?'':' disabled title="Escolha o projeto primeiro"'}><option value="">${p?'—':'— (projeto primeiro)'}</option>${l.map(n=>`<option value="${esc(n)}"${n===cur?' selected':''}>${esc(etNome(n))}</option>`).join('')}</select>`})()}</td><td>${(()=>{const p=db.projects.find(x=>x.id===h.pid),l=p?(p.amb||[]).slice():[];if(h.amb&&!l.includes(h.amb))l.push(h.amb);return `<select class="ci" onchange="ed('hours','${h.id}','amb',this.value)" aria-label="Ambiente trabalhado"${p?'':' disabled title="Escolha o projeto primeiro"'}><option value="">${p?'Sem ambiente':'— (projeto primeiro)'}</option>${l.map(n=>`<option${n===h.amb?' selected':''}>${esc(n)}</option>`).join('')}</select>`})()}</td><td><button class="x" onclick="delRow('hours','${h.id}',this)" aria-label="Excluir">×</button></td></tr>`).join('');
return `<div class="tw"><table class="pt" style="min-width:1020px"><tr>${o.noPe?'':'<th>Pessoa</th>'}<th>Data</th><th>Início</th><th>Fim</th><th>Horas</th><th>Projeto</th><th>Etapa</th><th>Ambiente</th><th></th></tr>${rows}</table></div>${list.length?'':'<p class="empty">Nenhum registro de horas aqui ainda.</p>'}`}
function hmShift(n){const [y,m]=hm.split('-').map(Number);hm=iso(new Date(y,m-1+n,1)).slice(0,7);render()}
const PAL=['#815d46','#6f8f83','#7b86a8','#c0805a','#a1738f','#5f93a6','#a38a3c','#a35f60'];
const pcol=id=>{if(!id)return '#949aa6';let i=db.projects.findIndex(p=>p.id===id);if(i<0){i=db.pessoal.filter(x=>x.k==='fprj').findIndex(p=>p.id===id);i=i<0?0:i+db.projects.length}return PAL[i%PAL.length]};
const HS=7,HE=20,ROW=44;
const mins=x=>{const a=(x||'').split(':').map(Number);return a.length>1&&!isNaN(a[0])?a[0]*60+a[1]:0};
const tm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
function cmShift(n){const [y,m]=cm.split('-').map(Number);cm=iso(new Date(y,m-1+n,1)).slice(0,7);render()}
function monthCal(pf){
const [y,m]=cm.split('-').map(Number),first=new Date(y,m-1,1),st=addD(first,-first.getDay()),nw=Math.ceil((first.getDay()+new Date(y,m,0).getDate())/7),hoje=iso(new Date());
/* legenda etapas 1: arq+interiores, etapa de mesmo nome aparece uma vez
   na legenda e usa a mesma cor nos dois blocos. A cor vem da primeira
   ocorrência da etapa na lista do projeto. */
const etapasCal=pf?stgOf(db.projects.find(x=>x.id===pf)||{}):[];
const corEtapa={},legendaEtapas=[];
etapasCal.forEach(([k,n],j)=>{const nome=etNome(n),chave=nome.trim().toLocaleLowerCase('pt-BR');if(!(chave in corEtapa)){corEtapa[chave]=PAL[j%PAL.length];legendaEtapas.push(nome)}});
const corDaEtapa=(n,j)=>corEtapa[etNome(n).trim().toLocaleLowerCase('pt-BR')]||PAL[j%PAL.length];
const R=[];db.projects.filter(p=>!pf||p.id===pf).forEach(p=>{stgOf(p).forEach(([k,n],j)=>{const c=(p.cr||{})[k]||{},f=fim(c.ini,cDias(c));if(c.ini&&f)R.push({p,n,j,a:c.ini,b:f})});
if(typeof marcosDe==='function')marcosDe(p).forEach(m=>{if(m.criado&&(m.prazo||m.resolvidoEm))R.push({p,n:'◆ Cliente: '+m.titulo,j:0,a:m.criado,b:m.resolvidoEm||m.prazo,cli:true})})});
let out='';
for(let w=0;w<nw;w++){const ws=addD(st,w*7),a=iso(ws),b=iso(addD(ws,6));
const dy=[...Array(7)].map((_,i)=>{const d=addD(ws,i),k=iso(d);return `<div class="cd${k===hoje?' today':''}${d.getMonth()!==m-1?' oth':''}" style="grid-row:1;grid-column:${i+1}">${d.getDate()}</div>`}).join('');
const bars=R.filter(r=>r.a<=b&&r.b>=a).map(r=>`<div class="cb" style="grid-column:${(r.a>a?parse(r.a).getDay():0)+1}/${(r.b<b?parse(r.b).getDay():6)+2};background:${r.cli?(typeof MARCO_COR!=='undefined'?MARCO_COR:'#a38a3c'):pf?corDaEtapa(r.n,r.j):pcol(r.p.id)}" title="${esc(r.p.nome)} · ${esc(etNome(r.n))}: ${fd(r.a)} a ${fd(r.b)}"${pf?'':` onclick="nav('project','${r.p.id}')"`}>${pf?esc(etNome(r.n)):esc(r.p.nome)+' · '+esc(etNome(r.n))}</div>`).join('');
out+=`<div class="cw">${dy}${bars}</div>`}
const lb=first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
return `<div class="tools" style="margin-bottom:12px"><button class="btn ghost" onclick="cmShift(-1)">Anterior</button><button class="btn ghost" onclick="cm=iso(new Date()).slice(0,7);render()">Hoje</button><button class="btn ghost" onclick="cmShift(1)">Próximo</button><b style="align-self:center;text-transform:capitalize;margin-left:8px">${lb}</b></div>
<div class="lg">${pf?legendaEtapas.map(nome=>`<span><i style="background:${corDaEtapa(nome,0)}"></i>${esc(nome)}</span>`).join(''):db.projects.map(p=>`<span><i style="background:${pcol(p.id)}"></i>${esc(p.nome)}</span>`).join('')||'<span style="color:var(--muted)">Cadastre projetos e preencha o cronograma de cada um para vê-los aqui.</span>'}</div>
<div class="tw"><div style="min-width:680px"><div class="cmh">${['dom.','seg.','ter.','qua.','qui.','sex.','sáb.'].map(x=>`<span>${x}</span>`).join('')}</div>${out}</div></div>`;
}
const CAT=['Tarefa','Reunião','Compromisso','Pessoal'];
const CC={'Tarefa':'#815d46','Trabalho':'#815d46','Reunião':'#7b86a8','Compromisso':'#c0805a','Pessoal':'#6f8f83'};
const catOf=e=>(!e.cat||e.cat==='Trabalho')?'Tarefa':e.cat;
const agcRec=()=>db.pessoal.find(x=>x.id==='agc')||{};
const ccol=c=>(agcRec().cores||{})[c]||CC[c]||CC.Tarefa;
function agColor(c,v){let r=db.pessoal.find(x=>x.id==='agc');if(!r){r={id:'agc',k:'agc',cores:{}};db.pessoal.push(r)}if(!c)r.cores={};else r.cores=Object.assign({},r.cores,{[c]:v});save();render()}
const mem=()=>CL.on&&CL.uid?db.people.find(p=>p.uid===CL.uid):null;
const approvedMe=()=>typeof approvedActor==='function'?approvedActor():null;
const prev=()=>approvedMe()||(typeof approvedRevokedLogin==='function'&&approvedRevokedLogin())||(CL.on&&!CL.owner)?null:db.people.find(p=>p.id===db.preview);
const OW=()=>{if(approvedMe()||(typeof approvedRevokedLogin==='function'&&approvedRevokedLogin()))return false;const m=prev();if(m)return m.papel==='Proprietária';if(CL.on)return !!CL.owner||(!!mem()&&mem().papel==='Proprietária');return true};
const ME=()=>{const a=approvedMe();if(a)return a.nome;const m=prev()||mem();if(m)return m.nome;if(CL.on&&!CL.owner)return '';const o=db.people.find(p=>p.papel==='Proprietária');return o?o.nome:''};
const H=()=>OW()?db.hours:db.hours.filter(h=>h.pessoa===ME());
const bn=()=>{const m=prev();return cloudBn()+(m?`<div class="bn">Visualizando como <b>${esc(m.nome)}</b> (${esc(m.papel||'Colaborador')}) · <button class="lnk" style="margin:0" onclick="db.preview='';save();render()">Voltar ao meu acesso</button></div>`:'')};
function tgS(id){const x=anyTask(id);if(x){x.status=dn(x)?ST[0]:ST_DONE;save();render()}}
function layout(list){const L={};let cl=[],end=0;
const fl=()=>{const n=Math.max(1,...cl.map(e=>L[e.id].c+1));cl.forEach(e=>{L[e.id].n=n});cl=[]};
list.forEach(e=>{const a=mins(e.hora),b=Math.max(a+15,e.fim?mins(e.fim):a+60);if(cl.length&&a>=end){fl();end=0}
const used=cl.filter(x=>(x.fim?mins(x.fim):mins(x.hora)+60)>a).map(x=>L[x.id].c);let c=0;while(used.includes(c))c++;L[e.id]={c,n:1};cl.push(e);end=Math.max(end,b)});
fl();return L}
const itOf=id=>{const e=db.events.find(x=>x.id===id);if(e)return {o:e,d:'data',a:'hora',b:'fim'};const q=db.quick.find(x=>x.id===id);if(q)return {o:q,d:'data',a:'hora',b:'fim'};const t=anyTask(id);return t?{o:t,d:'bd',a:'bi',b:'bf'}:null};
function dropT(ev,date,h){ev.preventDefault();const m=itOf(ev.dataTransfer.getData('text'));if(!m)return;const o=m.o,du=o[m.a]&&o[m.b]?mins(o[m.b])-mins(o[m.a]):60;if(window._dup){window._dup=false;const qq=db.quick.includes(o),nw=m.d==='data'?Object.assign({},clone(o),{id:uid()}):{id:uid(),titulo:o.txt,cat:o.tipo||'Tarefa',pid:o.pid||'',cid:'',resp:o.resp||'',off:false};nw.data=date;nw.hora=tm(h*60);nw.fim=tm(Math.min(h*60+du,1439));delete nw.ok;delete nw.gcalId;if(qq)nw.done=false;(qq?db.quick:db.events).push(nw);save();if(!qq&&typeof gcalSync==='function')gcalSync(nw);render();return}o[m.d]=date;if(m.d==='bd')o.prazo=date;o[m.a]=tm(h*60);o[m.b]=tm(Math.min(h*60+du,1439));save();if(db.events.includes(o)&&typeof gcalSync==='function')gcalSync(o);render()}
function rsz(ev,id,edge){ev.stopPropagation();ev.preventDefault();const m=itOf(id);if(!m)return;const x=m.o,blk=ev.target.parentElement;blk.draggable=false;const y0=ev.clientY,s0=mins(x[m.a]),e0=x[m.b]?mins(x[m.b]):s0+60,snap=v=>Math.round(v/15)*15;let a=s0,b=e0;
const mv=e=>{const dm=snap((e.clientY-y0)/ROW*60);a=s0;b=e0;if(edge==='b')b=Math.max(s0+15,Math.min(1439,e0+dm));else a=Math.min(e0-15,Math.max(HS*60,s0+dm));blk.style.top=(a-HS*60)/60*ROW+'px';blk.style.height=Math.max(22,(b-a)/60*ROW-2)+'px'};
const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);rz=Date.now();x[m.a]=tm(a);x[m.b]=tm(b);save();if(db.events.includes(x)&&typeof gcalSync==='function')gcalSync(x);render()};
document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}
const W_=()=>window.innerWidth||1200,H_=()=>window.innerHeight||800;
let pops=null;
function popClose(){const p=$('#pop');if(p){p.hidden=true;p.innerHTML=''}pops=null;document.querySelectorAll('.sel').forEach(x=>x.remove())}
function popPlace(r){const p=$('#pop');p.hidden=false;const w=p.offsetWidth||304,h=p.offsetHeight||360;let x=r.right+10;if(x+w>W_()-8)x=Math.max(8,r.left-w-10);const y=Math.max(8,Math.min(r.top,H_()-h-8));p.style.left=x+'px';p.style.top=y+'px';const t=document.getElementById('pp_t');if(t&&t.focus)t.focus()}
const ctr=()=>({left:W_()/2-152,right:W_()/2+152,top:100});
function openEv(id,pre,rect){
const e=id?db.events.find(x=>x.id===id)||{}:Object.assign({},pre||{}),ow=OW();pops={id:id||'',kind:'e'};
$('#pop').innerHTML=`<input class="ptt" id="pp_t" value="${esc(e.titulo||'')}" placeholder="Nome da tarefa ou bloco" onkeydown="if(event.key==='Enter')popSave()"><div class="ppr"><span>Data</span><input type="date" id="pp_d" value="${e.data||iso(new Date())}"></div><div class="ppr"><span>Horário</span><input type="time" id="pp_a" value="${e.hora||''}"><input type="time" id="pp_b" value="${e.fim||''}"></div><div class="ppr"><span>Tipo</span><select id="pp_c">${opts(CAT,catOf(e))}</select></div>${ow?`<div class="ppr"><span>Quem</span><select id="pp_r"><option value="">Sem responsável</option>${people().map(n=>`<option${n===(e.resp||'')?' selected':''}>${esc(n)}</option>`).join('')}</select></div>`:''}<div class="ppr"><span>Projeto</span><select id="pp_pj"><option value="">Sem projeto</option>${db.projects.map(p=>`<option value="${p.id}"${p.id===e.pid?' selected':''}>${esc(p.nome)}</option>`).join('')}</select></div><label class="ppk"><input type="checkbox" id="pp_o"${e.off!==false?' checked':''}> Mostrar também na agenda do escritório</label><div class="ppa">${id?`<button class="btn ghost" onclick="popDel(this)">Excluir</button>`:'<span></span>'}<div><button class="btn ghost" onclick="popClose()">Cancelar</button><button class="btn" onclick="popSave()">Salvar</button></div></div>`;
pops.resp=e.resp||'';popPlace(rect||ctr());
}
function popSave(){
if(!pops||pops.kind!=='e')return;const g=i=>{const x=document.getElementById(i);return x?x.value:''},tt=g('pp_t').trim();
if(!tt){const x=document.getElementById('pp_t');if(x&&x.focus)x.focus();return}
const d={titulo:tt,data:g('pp_d')||iso(new Date()),hora:g('pp_a'),fim:g('pp_b'),cat:g('pp_c')||'Tarefa',pid:g('pp_pj'),resp:OW()?g('pp_r'):ME(),off:!!(document.getElementById('pp_o')||{}).checked};
if(d.hora&&!d.fim)d.fim=tm(Math.min(mins(d.hora)+60,1439));if(!d.hora)d.fim='';
let salvo=null;if(pops.id){const e=db.events.find(x=>x.id===pops.id);if(e){Object.assign(e,d);salvo=e}}else{salvo=Object.assign({id:'i'+Date.now()},d);db.events.push(salvo)}
save();if(salvo&&typeof gcalSync==='function')gcalSync(salvo);popClose();render()}
function popDel(btn){if(!pops||!sure(btn,'pop'+pops.id))return;const ev=db.events.find(x=>x.id===pops.id);db.events=db.events.filter(x=>x.id!==pops.id);save();if(ev&&typeof gcalRemove==='function')gcalRemove(ev.gcalId);popClose();render()}
function openTk(id,rect){
const t=anyTask(id);if(!t)return;pops={id,kind:'t'};
$('#pop').innerHTML=`<div class="ptt" style="cursor:default">${esc(t.txt)}</div><small style="display:block;color:var(--muted);margin:-4px 0 10px">${t.pid?`<i class="dot" style="background:${pcol(t.pid)}"></i>${esc(pn(t.pid))}`:'Tarefa avulsa'}${t.gp?' · '+esc(etNome(t.gp)):''}</small><div class="ppr"><span>Data</span><input type="date" id="pp_d" value="${t.bd||t.prazo||''}"></div><div class="ppr"><span>Horário</span><input type="time" id="pp_a" value="${t.bi||''}"><input type="time" id="pp_b" value="${t.bf||''}"></div><div class="ppr"><span>Tipo</span><select id="pp_tp">${opts(TAGT,t.tipo||'Tarefa')}</select></div><div class="ppr"><span>Status</span><select id="pp_s">${opts(ST,t.status)}</select></div><div class="ppa"><button class="btn ghost" onclick="popUn()">Tirar do calendário</button><div>${t.pid&&db.projects.some(x=>x.id===t.pid)?`<button class="btn ghost" onclick="popClose();nav('project','${t.pid}')">Projeto</button>`:t.pid?`<button class="btn ghost" onclick="popClose();frp='${t.pid}';frv='proj';frs='tk';nav('frela')">Projeto</button>`:''}<button class="btn" onclick="popSaveT()">Salvar</button></div></div>`;
popPlace(rect||ctr());
}
function popSaveT(){if(!pops||pops.kind!=='t')return;const t=anyTask(pops.id);if(!t)return;const g=i=>(document.getElementById(i)||{}).value||'';t.bd=g('pp_d');t.bi=g('pp_a');t.bf=g('pp_b')||(t.bi?tm(Math.min(mins(t.bi)+60,1439)):'');t.status=g('pp_s')||t.status;t.tipo=g('pp_tp')||'Tarefa';if(t.bd)t.prazo=t.bd;save();popClose();render()}
function popUn(){const t=anyTask((pops||{}).id);if(t){t.bd='';t.bi='';t.bf=''}save();popClose();render()}
function openQk(id,rect){const x=db.quick.find(y=>y.id===id);if(!x)return;pops={id,kind:'q'};
$('#pop').innerHTML=`<input class="ptt" id="pp_t" value="${esc(x.txt)}" placeholder="Item do checklist" onkeydown="if(event.key==='Enter')popSaveQ()"><div class="ppr"><span>Data</span><input type="date" id="pp_d" value="${x.data||''}"></div><div class="ppr"><span>Horário</span><input type="time" id="pp_a" value="${x.hora||''}"><input type="time" id="pp_b" value="${x.fim||''}"></div><div class="ppr"><span>Tipo</span><select id="pp_c">${opts(CAT,x.cat||'Tarefa')}</select></div><small class="mu" style="display:block;margin-bottom:10px">Sem horário, aparece no topo do dia.</small><div class="ppa"><button class="btn ghost" onclick="popQBack()">Ao checklist</button><div><button class="btn ghost" onclick="popQDel(this)">Excluir</button><button class="btn" onclick="popSaveQ()">Salvar</button></div></div>`;popPlace(rect||ctr())}
function popSaveQ(){if(!pops||pops.kind!=='q')return;const x=db.quick.find(y=>y.id===pops.id);if(!x)return;const g=i=>(document.getElementById(i)||{}).value||'',tt=g('pp_t').trim();if(!tt)return;x.txt=tt;x.data=g('pp_d');x.hora=x.data?g('pp_a'):'';x.fim=x.hora?(g('pp_b')||tm(Math.min(mins(x.hora)+60,1439))):'';x.cat=g('pp_c')||'Tarefa';if(!x.data)toast('Sem data, o item volta para o checklist.');save();popClose();render()}
function popQBack(){const x=db.quick.find(y=>y.id===(pops||{}).id);if(x){x.data='';x.hora='';x.fim=''}save();popClose();render()}
function popQDel(btn){if(!pops||!sure(btn,'pq'+pops.id))return;db.quick=db.quick.filter(y=>y.id!==pops.id);save();popClose();render()}
function tgB(id){const m=itOf(id);if(!m)return;if(db.quick.includes(m.o)){if(!m.o.done)tgQ(id);return}if(m.d==='data')m.o.ok=!m.o.ok;else m.o.status=dn(m.o)?(ST[1]||ST[0]):ST_DONE;save();render()}
function colDown(ev,k,resp,off){
if(ev.button||(ev.target.closest&&ev.target.closest('.bk')))return;
const col=ev.currentTarget,cal=col.closest('.cal'),x0=ev.clientX,y0=ev.clientY,snap=v=>Math.round(v/15)*15,mAt=y=>Math.min(1425,Math.max(HS*60,HS*60+snap((y-col.getBoundingClientRect().top)/ROW*60))),a0=mAt(y0);
let mode='',g=null;
const place=(a,z)=>{if(!g){g=document.createElement('div');g.className='sel';col.appendChild(g)}g.style.top=(a-HS*60)/60*ROW+'px';g.style.height=Math.max(8,(z-a)/60*ROW)+'px'};
const mv=e=>{const dx=e.clientX-x0,dy=e.clientY-y0;if(!mode){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;mode=Math.abs(dx)>Math.abs(dy)?'pan':'sel'}
if(mode==='pan'){cal.style.transition='none';cal.style.transform='translateX('+dx+'px)'}else{const b=mAt(e.clientY);place(Math.min(a0,b),Math.max(a0,b,a0+15))}};
const up=e=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);rz=Date.now();
if(mode==='pan'){const dx=e.clientX-x0;if(Math.abs(dx)>70){apo+=dx<0?1:-1;render()}else cal.style.transform='';return}
let a=a0,z=a0+60;if(mode==='sel'){const b=mAt(e.clientY);a=Math.min(a0,b);z=Math.max(a0,b,a+15)}
popClose();place(a,z);openEv('',{data:k,hora:tm(a),fim:tm(Math.min(z,1439)),resp,off,cat:off?'Compromisso':'Tarefa'},g.getBoundingClientRect())};
document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}
function gridWeek(list,showResp,resp,off,ajudaExtra){
const t=new Date(),s=new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay()+apo*7),hoje=iso(t),WD=['dom.','seg.','ter.','qua.','qui.','sex.','sáb.'],days=[...Array(7)].map((_,i)=>addD(s,i));
const hl=[...Array(HE-HS)].map((_,i)=>`<div class="hl">${String(HS+i).padStart(2,'0')}:00</div>`).join('');
const op=x=>x.k==='t'?`openTk('${x.id}',this.getBoundingClientRect())`:x.k==='q'?`openQk('${x.id}',this.getBoundingClientRect())`:`openEv('${x.id}',null,this.getBoundingClientRect())`;
const heads=days.map(d=>{const k=iso(d),ad=list.filter(x=>x.data===k&&!x.hora);return `<div class="ch${k===hoje?' today':''}">${WD[d.getDay()]} <b>${d.getDate()}</b>${dxTag(k,resp)}${ad.map(x=>`<div class="ad${x.ok?' dn':''}" style="background:${x.color};${x.lt?'color:#3b3028':''}" draggable="true" ondragstart="event.dataTransfer.setData('text','${x.id}')" onclick="${op(x)}">${x.k==='q'?`<button class="bck" aria-label="Concluir" onclick="event.stopPropagation();tgB('${x.id}')">${x.ok?'✓':''}</button>`:''}<span style="overflow:hidden;text-overflow:ellipsis">${esc(x.titulo)}</span></div>`).join('')}</div>`}).join('');
const cols=days.map(d=>{const k=iso(d),ev=list.filter(x=>x.data===k&&x.hora).sort((a,b)=>a.hora.localeCompare(b.hora)),L=layout(ev);
const sl=[...Array(HE-HS)].map((_,i)=>`<div class="sl" ondragover="event.preventDefault()" ondrop="dropT(event,'${k}',${HS+i})"></div>`).join('');
const bl=ev.map(x=>{const a=mins(x.hora),b=x.fim?mins(x.fim):a+60,l=L[x.id];return `<div class="bk${x.ok?' dn':''}${x.lt?' lt':''}" style="top:${(a-HS*60)/60*ROW}px;height:${Math.max(22,(b-a)/60*ROW-2)}px;left:calc(${l.c}*100%/${l.n} + 2px);width:calc(100%/${l.n} - 4px);background:${x.color};border-left:5px solid ${x.stripe||'rgba(255,255,255,.5)'};" draggable="true" ondragstart="event.dataTransfer.setData('text','${x.id}');window._dup=event.altKey" ondragend="window._dup=false" onclick="if(Date.now()-rz>300)${op(x)}"><div class="rh t" draggable="false" onpointerdown="rsz(event,'${x.id}','t')"></div><button class="bck" aria-label="Concluir" onclick="event.stopPropagation();tgB('${x.id}')">${x.ok?'✓':''}</button><span class="${x.ok?'dn':''}">${esc(x.titulo)}</span><small style="display:block;opacity:.85">${x.hora}–${tm(b)}${x.sub?' · '+esc(x.sub):''}${showResp&&x.resp?' · '+esc(x.resp):''}</small><div class="rh b" draggable="false" onpointerdown="rsz(event,'${x.id}','b')"></div></div>`}).join('');
return `<div class="dc${k===hoje?' today':''}" onpointerdown="colDown(event,'${k}','${esc(resp||'')}',${off?'true':'false'})">${sl}${bl}</div>`}).join('');
return `<div><div class="lg" style="align-items:center">${CAT.map(c=>`<label class="lgc" title="Clique na bolinha para personalizar a cor"><input type="color" value="${ccol(c)}" onchange="agColor('${c}',this.value)" aria-label="Cor de ${c}"><span>${c}</span></label>`).join('')}${ajuda((ajudaExtra?ajudaExtra+' ':'')+'A cor identifica o tipo do bloco. Clique na bolinha para mudar. Arraste no vazio: para os lados troca de semana; para baixo cria um bloco. Alt + arrastar um bloco duplica.','Ajuda da agenda')}</div><div class="tw"><div class="cal"><div class="ch"></div>${heads}<div>${hl}</div>${cols}</div></div></div>`;
}
const qLate=x=>{if(!x.data||x.done)return false;const h=iso(new Date());if(x.data<h)return true;if(x.data>h)return false;const n=new Date();return !!x.hora&&x.hora<tm(n.getHours()*60+n.getMinutes())};
/* análise etapa 1: ponte do checklist rápido. O item só sai do checklist
   depois de confirmar; cancelar não perde nada e nada é redigitado. */
let qConv=null; /* {id,mode:'cal'}: só bloco no calendário (29/12/2026) */
let qAdding=false; /* checklist 2: card de nova tarefa só aberto ao clicar + Nova tarefa */
function qAddOpen(){qAdding=true;render();setTimeout(()=>{const e=document.getElementById('qin');if(e)e.focus()},0)}
function qAddCancel(){qAdding=false;render();setTimeout(()=>{const e=document.getElementById('qaddbtn');if(e)e.focus()},0)}
function qConvOpen(id,mode){popClose();qConv=qConv&&qConv.id===id&&qConv.mode===mode?null:{id,mode};render()}
function qMenu(id,btn){const x=db.quick.find(y=>y.id===id);if(!x)return;if(pops&&pops.kind==='qmenu'&&pops.id===id){popClose();return}pops={kind:'qmenu',id};$('#pop').innerHTML=`<div class="ptt" style="cursor:default;font-size:14px">${esc(x.txt)}</div><button type="button" class="rpk" onclick="qConvOpen('${x.id}','cal')">→ Bloco no calendário</button>`;popPlace(btn.getBoundingClientRect())}
function qConvCancel(){qConv=null;render()}
/* reordenar checklist rápido (29/12/2026): arrastar pelo ⠿, mouse e
   toque, mesma mecânica das configurações. Só troca com item da mesma
   pessoa e sem data, que é o que aparece no checklist; itens com data
   e de outras pessoas mantêm a posição no db.quick. */
function qMover(id,alvoId){
  if(id===alvoId)return;
  const de=db.quick.findIndex(x=>x.id===id),para=db.quick.findIndex(x=>x.id===alvoId);
  if(de<0||para<0)return;
  const a=db.quick[de],b=db.quick[para];
  if(a.pessoa!==b.pessoa||a.data||b.data)return;
  db.quick.splice(de,1);
  db.quick.splice(db.quick.findIndex(x=>x.id===alvoId)+(de<para?1:0),0,a);
  save();render();
}
function qToCal(id){const x=db.quick.find(y=>y.id===id);if(!x)return;
const g=i=>((document.getElementById(i)||{}).value)||'';
const data=g('qcdata_'+id),hora=g('qchora_'+id);
if(!data){toast('Escolha a data do bloco. O item continua no checklist.');return}
const ev={id:uid(),titulo:x.txt,data,hora,fim:hora?tm(Math.min(mins(hora)+60,1439)):'',cat:x.cat||'Tarefa',pid:'',cid:'',resp:x.pessoa||ap||'',off:false};
db.events.push(ev);db.quick=db.quick.filter(y=>y.id!==id);qConv=null;save();
if(typeof gcalSync==='function')gcalSync(ev);
render();toast('Item virou bloco no calendário em '+fd(data)+(hora?' às '+hora:'')+'.')}
const qRow=x=>{const late=qLate(x),cv=qConv&&qConv.id===x.id?qConv.mode:'';
const panel=cv==='cal'?`<div class="qdt" style="margin-top:10px"><input type="date" id="qcdata_${x.id}" class="qdi" value="${x.data||iso(new Date())}" aria-label="Data do bloco"><input type="time" id="qchora_${x.id}" class="qdi" value="${x.hora||''}" aria-label="Horário do bloco (opcional)"><button class="btn" onclick="qToCal('${x.id}')">Confirmar bloco</button><button class="btn ghost" onclick="qConvCancel()">Cancelar</button><small>Sem horário, fica no topo do dia. O item só sai do checklist ao confirmar.</small></div>`:'';
return `<div class="qcard${x.done?' qd':''}" data-cfgdrag="quick" data-cfgid="${x.id}"><span class="hd cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar para reordenar ${esc(x.txt)}" title="Arrastar para reordenar" style="touch-action:none;padding-top:2px" onpointerdown="cfgDrag(event,'quick','${x.id}')" onkeydown="cfgDragKey(event,'quick','${x.id}')">⠿</span><button class="cko qck" onclick="tgQ('${x.id}')" aria-label="Concluir">${x.done?'✓':''}</button><div class="qbd"><input class="qtt" value="${esc(x.txt)}" onchange="setQ('${x.id}','txt',this.value)" aria-label="Item do checklist (clique para editar)"><div class="qdt${late?' late':''}"><svg class="ic" style="width:14px;height:14px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><input type="date" class="qdi" value="${x.data||''}" onchange="setQ('${x.id}','data',this.value)" aria-label="Data"><input type="time" class="qdi" value="${x.hora||''}" onchange="setQ('${x.id}','hora',this.value)" aria-label="Horário">${late?'<small>atrasado</small>':''}</div>${panel}</div><button class="x qmore" style="padding:0 2px" onpointerdown="event.stopPropagation()" onclick="qMenu('${x.id}',this)" aria-label="Mais opções" title="Mais opções">⋯</button><button class="x" style="padding:0 4px" onclick="delRow('quick','${x.id}',this)" aria-label="Excluir">×</button></div>`};
function setQ(id,f,v){const x=db.quick.find(y=>y.id===id);if(!x)return;x[f]=v;if(f==='hora'&&v&&!x.data)x.data=iso(new Date());if(f==='data'&&!v)x.hora='';if(f==='hora')x.fim=v?tm(Math.min(mins(v)+60,1439)):'';if(x.data&&(f==='data'||f==='hora'))toast('Item movido para o calendário em '+fd(x.data)+(x.hora?' às '+x.hora:'')+'.');save();render()}
function tgQ(id){const x=db.quick.find(y=>y.id===id);if(!x)return;x.done=true;save();render();setTimeout(()=>{db.quick=db.quick.filter(y=>y.id!==id);save();render()},900)}
function addQ(txt){txt=txt.trim();if(!txt)return;let d=(document.getElementById('qid')||{}).value||'';const h=(document.getElementById('qit')||{}).value||'';if(h&&!d)d=iso(new Date());db.quick.push({id:'i'+Date.now(),pessoa:ap,txt,done:false,data:d,hora:d?h:'',fim:d&&h?tm(Math.min(mins(h)+60,1439)):''});if(d)toast('Item adicionado ao calendário em '+fd(d)+'.');qAdding=false;save();render();setTimeout(()=>{const e=document.getElementById('qaddbtn');if(e)e.focus()},0)}
/* Despesas vencendo hoje (28/12/2026): card ao lado de Proximos prazos
   na Minha agenda, so pra proprietaria (financeiro pessoal e privado).
   Escritorio (db.fin tipo Custo) + pessoal dela (db.pessoal k fin,
   parte dela) + fatura de cartao vencendo hoje. Compra no cartao nao
   entra solta, so pela fatura, pra nao duplicar. So nao pagas com
   vencimento hoje; sem despesa hoje, card nao aparece. */
function despHojeItens(){
  const hj=iso(new Date()),out=[],vistos=new Set();
  const add=(chave,it)=>{if(vistos.has(chave))return;vistos.add(chave);out.push(it)};
  (db.fin||[]).filter(f=>f.tipo==='Custo'&&f.data===hj&&!f.pago).forEach(f=>{
    const conta=((db.ectas||[]).find(c=>c.id===f.conta)||{}).nome||'';
    add('esc:'+f.id,{origem:'Escritório',desc:f.desc||'Despesa',valor:Number(f.valor||0),cat:f.cat||'Sem categoria',conta:conta||'Sem conta',click:"fgt='lan';lyr='"+hj.slice(0,4)+"';lmo='"+hj.slice(5,7)+"';nav('fin')"});});
  if(typeof PS==='function'){
    PS('fin').filter(x=>x.tipo!=='Receita'&&!x.cartao&&!x.autoFat&&(x.dono||'Nath')==='Nath'&&x.data===hj&&!x.pago).forEach(x=>{
      const v=(typeof myS==='function')?Number(myS(x,'Nath').valor||0):Number(x.valor||0);
      if(!(v>0))return;
      const conta=(PS('conta').find(c=>c.id===x.conta)||{}).nome||'';
      add('pes:'+x.id,{origem:'Pessoal',desc:x.desc||'Despesa',valor:v,cat:x.cat||'Sem categoria',conta:conta||'Sem conta',click:"pst='fin';pfs='lan';pmo='"+hj.slice(0,7)+"';nav('pess')"});});
    if(typeof faturas==='function'&&typeof isPF==='function')
      faturas().filter(f=>f.due===hj&&f.sh.Nath>0&&!isPF(f.id)).forEach(f=>{
        add('fat:'+f.id,{origem:'Pessoal',desc:'Fatura '+f.c.nome,valor:Number(f.sh.Nath||0),cat:'Cartão',conta:f.c.nome,click:"pst='fin';pfs='car';pcs='"+f.c.id+"';nav('pess')"});});
  }
  return out.sort((a,b)=>b.valor-a.valor);
}
function despHojeCard(ap){
  if(typeof PRV!=='function'||!PRV()||ap!==ME())return '';
  if(typeof genFixasP==='function')genFixasP();
  const l=despHojeItens();if(!l.length)return '';
  const tot=l.reduce((a,x)=>a+x.valor,0);
  return `<div class="tcard desp-hoje"><div class="tctop" style="justify-content:space-between;margin:0 0 6px"><h3 style="margin:0">Despesas vencendo hoje</h3><span class="cnt">${l.length} · ${brl(tot)}</span></div>${l.map(x=>`<button class="desp-row" onclick="${x.click}" title="Abrir no financeiro ${x.origem==='Escritório'?'do escritório':'pessoal'}"><span class="desp-main"><b>${esc(x.desc)}</b><small><span class="chip">${x.origem}</span> ${esc(x.cat)} · ${esc(x.conta)}</small></span><b class="desp-val">${brl(x.valor)}</b></button>`).join('')}</div>`;
}
function vAgenda(){
const ow=OW(),me=ME(),ps=people();
if(!ow&&atab==='eq')atab='pe';
if(!ow||atab==='pe')ap=me;
else if(!ap||!ps.includes(ap))ap=(atab==='eq'?ps.find(n=>n!==me):'')||me||ps[0]||'';
if(atab==='tk')return vTasks();
const t=new Date(),s=new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay()+apo*7),e=addD(s,6),sk=iso(s),ek=iso(e);
const toE=x=>deco({id:x.id,k:'e',data:x.data,hora:x.hora,fim:x.fim,titulo:x.titulo,ok:x.ok,resp:x.resp,cat:catOf(x),pid:x.pid,sub:pn(x.pid)||cn(x.cid)});
const toT=x=>deco({id:x.id,k:'t',data:tkDate(x),hora:x.bi,fim:x.bf,titulo:x.txt,ok:dn(x),resp:x.resp,cat:x.tipo||'Tarefa',pid:x.pid,sub:pn(x.pid)});
const toQ=x=>deco({id:x.id,k:'q',data:x.data,hora:x.hora,fim:x.fim,titulo:x.txt,ok:x.done,resp:x.pessoa,cat:x.cat||'Tarefa',pid:'',sub:''});const lbl=ow?'Agenda '+(ap?ap.split(' ')[0]:'de pessoas'):'Minha agenda';
const head=`<div class="top"><div><h1>Agenda</h1></div><div class="tools"><button class="btn ghost" onclick="apo--;render()">Anterior</button><button class="btn ghost" onclick="apo=0;render()">Hoje</button><button class="btn ghost" onclick="apo++;render()">Próxima</button><button class="btn" onclick="openEv('',{data:'${iso(apo===0?t:s)}',resp:'${isPe()?esc(ap):''}',off:${isPe()?'false':'true'},cat:'${isPe()?'Tarefa':'Compromisso'}'})">${isPe()?'Novo bloco':'Novo compromisso'}</button></div></div>${agTabs()}`;
if(atab==='of')return head+gridWeek(db.events.filter(x=>x.cat!=='Pessoal'&&x.off!==false).map(toE).concat(db.tasks.filter(x=>x.resp&&tkDate(x)).map(toT)),true,'',true,'Compromissos e reuniões da equipe, mais as tarefas de projeto que têm responsável e prazo: com horário viram bloco, sem horário ficam no topo do dia do prazo. Blocos de planejamento e itens Pessoais ficam só na agenda de cada pessoa.');
if(!ap)return head+'<p class="empty">Cadastre os membros na aba Equipe para usar a agenda por pessoa.</p>';
const fts=(PRV()&&ap===ME())?PS('ftask').map(t=>Object.assign({},t,{resp:ap})):[];const ents=db.events.filter(x=>x.resp===ap).map(toE).concat(db.tasks.filter(x=>x.resp===ap&&tkDate(x)).map(toT)).concat(fts.filter(x=>tkDate(x)).map(toT)); /* análise etapa 1: prazo sem horário aparece no topo do dia */
const mm=hmod==='mes',[ay,am]=ahm.split('-').map(Number),fk=ahm+'-01',lk=iso(new Date(ay,am,0)),hl=H().filter(h=>h.pessoa===ap&&(mm?(h.data>=fk&&h.data<=lk):(h.data>=sk&&h.data<=ek))),hmo=[...Array(15)].map((_,i)=>{const d=new Date(t.getFullYear(),t.getMonth()-12+i,1);return [iso(d).slice(0,7),d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})]});
const q=db.quick.filter(x=>x.pessoa===ap&&!x.done&&!x.data),qs=db.quick.filter(x=>x.pessoa===ap&&x.data).map(toQ),my=db.tasks.filter(x=>x.resp===ap&&!dn(x)).concat(fts.filter(x=>!dn(x)));
const sel=atab==='eq'?`<div class="tools" style="margin-bottom:14px"><b style="align-self:center">Ver agenda de</b><select class="ci" aria-label="Pessoa" onchange="ap=this.value;render()">${ps.map(n=>`<option${n===ap?' selected':''}>${esc(n)}</option>`).join('')}</select></div>`:'';
return head+sel+`<div class="pzrow">${pzCard(ap,fts)}${despHojeCard(ap)}</div>
<div class="pa"><div class="sbk"><h2 style="display:flex;align-items:center;gap:8px;margin-bottom:12px">Checklist rápido${ajuda('Captura rápida, sem data. Com data, vai para o calendário. Aqui ficam só os itens sem data.','Ajuda do checklist rápido')}</h2>${qAdding?`<div class="qadd"><input id="qin" class="add" style="width:100%" placeholder="Nova tarefa (Enter)" aria-label="Nova tarefa" onkeydown="if(event.key==='Enter')addQ(this.value);if(event.key==='Escape')qAddCancel()"><div class="qdt"><input type="date" id="qid" class="qdi" title="Data (opcional)" aria-label="Data"><input type="time" id="qit" class="qdi" title="Horário (opcional)" aria-label="Horário"><button class="btn" onclick="addQ(document.getElementById('qin').value)">Adicionar</button><button class="btn ghost" onclick="qAddCancel()">Cancelar</button></div></div>`:`<button id="qaddbtn" class="btn" style="margin:0 0 14px" onclick="qAddOpen()">+ Nova tarefa</button>`}${q.map(qRow).join('')||'<small class="more">Nada pendente.</small>'}</div>${gridWeek(ents.concat(qs),false,ap,false)}</div>
<h2 style="margin-top:34px;display:flex;align-items:center;gap:8px">Atividades em andamento <span class="cnt">${my.length} tarefas</span>${ajuda('Tarefas dos projetos em que esta pessoa é responsável (qualquer status, menos finalizada) e tarefas avulsas, sem projeto nem horário. Arraste entre as colunas para mudar o status, ou para o calendário para reservar um horário.','Ajuda das atividades em andamento')}</h2>${board(my,{cols:ST.slice(0,3),fin:1,min:1,resp:ap})}
<div class="top" style="margin:34px 0 10px"><h2 style="margin:0">Horas ${mm?'do mês':'da semana'} <span class="cnt">${fh(sumH(hl))}</span> <button class="lnk" onclick="addH('${esc(ap)}','${mm?(ahm===iso(t).slice(0,7)?iso(t):fk):iso(apo===0?t:s)}')">+ Registrar horas</button></h2><div class="tools"><button class="btn ghost${!mm?' on':''}" onclick="hmod='sem';render()">Semana</button><button class="btn ghost${mm?' on':''}" onclick="hmod='mes';render()">Mês</button>${mm?`<select class="ci" aria-label="Mês" onchange="ahm=this.value;render()">${hmo.map(([v,l])=>`<option value="${v}"${v===ahm?' selected':''}>${l}</option>`).join('')}</select><button class="btn ghost" onclick="ahm=iso(new Date()).slice(0,7);render()">Mês atual</button>`:''}</div></div>${hoursTable(hl,{noPe:1})}`;
}
const CATF=['Marcenaria','Marmoraria','Vidraçaria','Serralheria','Iluminação','Elétrica','Hidráulica','Pintura','Revestimentos','Mobiliário','Decoração','Outros'];
const QS=['Em análise','Aprovado','Recusado'];
const DT=['Apresentação 3D','Caderno executivo','Lista de compras','Memorial descritivo','Contrato','Outro'];
S.quotes={t:'orçamento',f:[['pid','Projeto','project'],['cat','Categoria','sel',CATF],['forn','Fornecedor (cadastre em Fornecedores)','forn'],['desc','O que foi orçado','text'],['valor','Valor (R$)','number'],['status','Status','sel',QS],['link','Link da proposta (Drive, PDF online)','text'],['obs','Observação','area']]};
S.docs={t:'documento',f:[['pid','Projeto','project'],['tipo','Tipo','sel',DT],['titulo','Título','text'],['data','Data','date'],['link','Link do arquivo (Drive, PDF online)','text']]};
const safeUrl=u=>{u=(u||'').trim();return u?(/^https?:\/\//i.test(u)?u:'https://'+u):''};
const qpill=x=>{const c=({'Em análise':'#a38a3c','Aprovado':'#6f8f83','Recusado':'#a35f60'})[x]||'#949aa6';return `<span class="pill" style="background:${c}26;color:${c}">${esc(x)}</span>`};
const lkA=u=>u?`<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener noreferrer" style="color:var(--brand);font-weight:500">Abrir</a>`:'<span class="mu">—</span>';
function qHtml(p,ed){
const qs=db.quotes.filter(q=>q.pid===p.id),cs=[...new Set(qs.map(q=>q.cat))].sort((a,b)=>CATF.indexOf(a)-CATF.indexOf(b));
return cs.map(c=>{const l=qs.filter(q=>q.cat===c);return `<h4 class="qh">${esc(c)}<span class="cnt">${l.length} ${l.length===1?'orçamento':'orçamentos'}</span></h4><div class="tw"><table style="min-width:560px"><tr><th>Fornecedor</th><th>Descrição</th><th>Valor</th><th>Status</th><th>Proposta</th>${ed?'<th></th>':''}</tr>${l.map(q=>`<tr><td>${esc(fname(q.forn))}</td><td>${esc(q.desc)}${q.obs?`<small>${esc(q.obs)}</small>`:''}${Array.isArray(q.itens)&&q.itens.length?`<small>${q.itens.length} ite${q.itens.length===1?'m':'ns'} da lista coberto${q.itens.length===1?'':'s'}</small>`:''}</td><td>${q.valor?brl(q.valor):'—'}</td><td>${qpill(q.status)}${ed&&q.status!=='Aprovado'?` <button class="btn ghost" onclick="ed('quotes','${q.id}','status','Aprovado')" title="Aprovar: preenche o fornecedor nos itens cobertos e entra em Pagamentos pelo valor do orçamento">Aprovar</button>`:''}${ed&&q.status==='Aprovado'&&!(db.fpag||[]).some(c=>c.quoteId===q.id)?` <button class="btn ghost" onclick="quoteFechamentoBtn('${q.id}')">Criar fechamento</button>`:''}</td><td>${lkA(q.link)}</td>${ed?`<td><button class="btn ghost" onclick="openF('quotes','${q.id}')">Editar</button></td>`:''}</tr>`).join('')}</table></div>`}).join('')}
function dHtml(p,ed){
return db.docs.filter(d=>d.pid===p.id).sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(d=>`<div class="row"><span><span class="pill" style="background:var(--chip);color:var(--brand)">${esc(d.tipo)}</span>${esc(d.titulo)}<small>${fd(d.data)}</small></span><span>${lkA(d.link)}${ed?` <button class="btn ghost" onclick="openF('docs','${d.id}')">Editar</button>`:''}</span></div>`).join('')}
function pExtras(p){const ed=pedit,q=qHtml(p,ed),d=dHtml(p,ed);
return `<h3>Orçamentos de fornecedores${ed?` <button class="lnk" onclick="openF('quotes','',{pid:'${p.id}'})">+ Orçamento</button>`:''}</h3>${q||'<p class="empty" style="padding:6px 0">Nenhum orçamento disponível ainda.</p>'}<h3>Projetos e documentos${ed?` <button class="lnk" onclick="openF('docs','',{pid:'${p.id}'})">+ Documento</button>`:''}</h3>${d||'<p class="empty" style="padding:6px 0">Nenhum documento disponível ainda.</p>'}`}
