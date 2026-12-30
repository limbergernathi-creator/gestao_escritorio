/* orcamentos.js - Configuração de custos, CRM e modelos de tarefas. Trecho movido do index.html original, sem mudança de lógica. */
function defCfg(){const r=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
return {cf:[],pess:1,hd:6,dm:21,ap:70,prol:0,seg:10,luc:30,imp:6,modo:'margem',cx:[{id:r(),nome:'Normal',m:1},{id:r(),nome:'Média',m:1.3},{id:r(),nome:'Alta',m:1.6}],ex:[],acts:[['Levantamento','Visita e medição no local',6],['Estudo preliminar','Programa de necessidades e layout',16],['Projeto criativo','Modelagem 3D (por ambiente)',8],['Projeto criativo','Renders (por ambiente)',4],['Projeto criativo','Revisões',8],['Projeto executivo','Caderno executivo',24],['Projeto executivo','Detalhamento de marcenaria',12],['Projeto executivo','Listas de compras',6],['Obra','Visitas de acompanhamento',12]].map(a=>({id:r(),etapa:a[0],desc:a[1],h:a[2]}))}}
const cfg=()=>db.cfg,rid=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hProd=()=>db.people.reduce((a,m)=>{const r=rhItem(m.id);return a+(r&&Number(r.salario)>0?Number(r.horas||0)*(Number(cfg().ap||0)||100)/100:0)},0);
const fxTot=()=>(db.fixas||[]).filter(f=>!f.pausada).reduce((a,f)=>a+Number(f.valor||0),0);
const salTot=()=>db.people.reduce((a,m)=>{const r=rhItem(m.id);return a+(r?Number(r.salario||0):0)},0);
const cfTot=()=>cfg().cf.reduce((a,x)=>a+Number(x.valor||0),0)+fxTot()+salTot();
const vHora=()=>{const h=hProd();return h>0?cfTot()/h:0};
function calcO(o){const cx=(cfg().cx.find(x=>x.id===o.cx)||{m:1}).m||1,hl=o.acts.reduce((a,x)=>a+Number(x.h||0),0),hs=ohSum(o),hb=hl+hs.h,ha=hb*cx,custoH=(hl*Number(o.vh||0)+hs.c)*cx,seg=custoH*Number(o.seg||0)/100,ex=o.extras.reduce((a,x)=>a+Number(x.valor||0),0),custo=custoH+seg+ex,L=Number(o.luc||0)/100,pre=o.modo==='markup'?custo*(1+L):(L<1?custo/(1-L):custo),I=Number(o.imp||0)/100,fin=I<1?pre/(1-I):pre;return {cx,hb,ha,custoH,seg,ex,custo,lucro:pre-custo,pre,imp:fin-pre,fin,pm2:Number(o.area)>0?fin/Number(o.area):0,pvh:ha>0?fin/ha:0}}
function toast(m){const t=document.getElementById('toast');if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>{t.hidden=true},4200)}
function cSet(f,v){cfg()[f]=v;save();render()}
function cL(k,id,f,v){const x=cfg()[k].find(y=>y.id===id);if(x){x[f]=v;save();render()}}
function cAdd(k){const n={cf:{desc:'',valor:''},ex:{desc:'',valor:''},cx:{nome:'',m:1},acts:{etapa:GN[0],desc:'',h:0}}[k];cfg()[k].push(Object.assign({id:rid()},n));save();render()}
function cDel(k,id,btn){if(!sure(btn,'c'+id))return;cfg()[k]=cfg()[k].filter(x=>x.id!==id);save();render()}
function oNew(){const o=oMk();db.orc.push(o);save();ot='list';oc=o.id;render()}
const oF=id=>db.orc.find(x=>x.id===id);
function oSet(id,f,v){const o=oF(id);if(o){o[f]=v;if(f==='status'&&v==='Enviado')o.enviadoEm=iso(new Date());if(f==='status')oStatusSync(o,v);if(f==='tipo'){const op=db.opp.find(x=>x.orc===id);if(op)op.tipo=v}if(f==='cid'&&o.pid){const p=db.projects.find(x=>x.id===o.pid);if(p&&p.cid!==v)o.pid=''}save();render()}}
function oAct(id,aid,f,v){const a=(oF(id)||{acts:[]}).acts.find(x=>x.id===aid);if(a){a[f]=v;save();render()}}
function oAddA(id,etapa,txt){txt=txt.trim();const o=oF(id);if(!o||!txt)return;o.acts.push({id:rid(),etapa,desc:txt,h:0});save();render()}
function oDelA(id,aid,btn){if(!sure(btn,'a'+aid))return;const o=oF(id);o.acts=o.acts.filter(x=>x.id!==aid);save();render()}
function oAddX(id,desc,valor){const o=oF(id);if(!o)return;o.extras.push({id:rid(),desc:desc||'',valor:valor||''});save();render()}
function oX(id,xid,f,v){const x=(oF(id)||{extras:[]}).extras.find(y=>y.id===xid);if(x){x[f]=v;save();render()}}
function oDelX(id,xid,btn){if(!sure(btn,'x'+xid))return;const o=oF(id);o.extras=o.extras.filter(x=>x.id!==xid);save();render()}
function oDup(id){const o=oF(id);if(!o)return;const n=JSON.parse(JSON.stringify(o));n.id=rid();n.nome=o.nome+' (cópia)';n.status='Rascunho';const mp={};n.acts.forEach(a=>{mp[a.id]=rid();a.id=mp[a.id]});n.hh=Object.fromEntries(Object.entries(n.hh||{}).map(([k,v])=>{const [i,...r]=k.split('|');return [(mp[i]||i)+'|'+r.join('|'),v]}));n.extras.forEach(x=>{x.id=rid()});db.orc.push(n);save();oc=n.id;render()}
function oDel(id,btn){if(!sure(btn,'o'+id))return;db.orc=db.orc.filter(x=>x.id!==id);oc='';save();render()}
function oApply(id){const o=oF(id),p=o&&db.projects.find(x=>x.id===o.pid);if(!p){toast('Escolha o projeto do orçamento primeiro.');return}p.valor=Math.round(calcO(o).fin*100)/100;save();toast('Valor aplicado ao projeto '+p.nome+'.');render()}
const addM=(d,n)=>{const [y,m,dd]=d.split('-').map(Number),t=new Date(y,m-1+n,1);t.setDate(Math.min(dd,new Date(y,m+n,0).getDate()));return iso(t)};
function oParc(id,btn){const o=oF(id);if(!o)return;if(!o.pid||!o.d1){toast('Escolha o projeto e a data da entrada para gerar as parcelas.');return}if(!sure(btn,'pc'+id,'Confirmar: criar parcelas'))return;const k=calcO(o),pj=db.projects.find(x=>x.id===o.pid),n=Math.max(0,Math.floor(Number(o.parc||0))),ent=n===0?k.fin:k.fin*Number(o.ent||0)/100,rest=k.fin-ent;
const add=(desc,v,dt)=>db.fin.push({id:rid(),desc,pid:o.pid,cid:pj?pj.cid||'':'',tipo:'Parcela',valor:Math.round(v*100)/100,data:dt,forma:'',pago:false});
if(ent>0)add('Entrada — '+o.nome,ent,o.d1);for(let i=1;i<=n;i++)add('Parcela '+i+'/'+n+' — '+o.nome,rest/n,addM(o.d1,i));save();toast('Parcelas criadas no financeiro do projeto.');render()}
const OST=['Rascunho','Enviado','Aprovado','Recusado'];
const num=(l,v,fn,st,stp)=>`<input type="number" min="0" step="${stp||'0.01'}" class="ci" style="width:${st||'130px'}" value="${v}" onchange="${fn}" aria-label="${l}">`;
let osel='';
function vOrc(){
const head=`<div class="top"><div><h1>CRM</h1><p class="lead" style="text-transform:none">Oportunidades, orçamentos e o valor da hora do escritório em um só lugar.</p></div>${ot==='base'||ot==='opp'?'':`<button class="btn" onclick="oNew()">Novo orçamento</button>`}</div><div class="tabs2"><button class="${ot==='opp'?'on':''}" onclick="ot='opp';oc='';render()">Oportunidades</button><button class="${ot==='list'?'on':''}" onclick="ot='list';oc='';render()">Orçamentos</button><button class="${ot==='base'?'on':''}" onclick="ot='base';render()">Informações base</button></div>`;
if(ot==='base')return head+vBase();
if(ot==='opp'&&!oc)return head+vOpp();
const o=oc&&oF(oc);if(o)return head+vOEd(o);
const vn=vHora();
return head+(vn<=0?`<p class="bn">Antes de criar orçamentos, preencha as <button class="lnk" style="margin:0" onclick="ot='base';render()">informações base</button> (custos fixos) e o salário e as horas de cada pessoa em Equipe para o sistema calcular o valor da hora.</p>`:`<p class="more" style="margin-bottom:14px">Valor da hora atual do escritório: <b>${brl(vn)}</b></p>`)+(db.orc.length?`<div class="tools" style="margin-bottom:14px">${sbar('oc','Buscar orçamento por nome, cliente, projeto…')}</div><div class="tw"><table style="min-width:640px"><tr><th>Orçamento</th><th>Cliente / projeto</th><th>Área</th><th>Horas</th><th>Valor final</th><th>Status</th></tr>${db.orc.slice().reverse().filter(x=>qm('oc',x.nome,cn(x.cid),pn(x.pid),x.status)).map(x=>{const k=calcO(x);return `<tr><td><button class="nm" onclick="oc='${x.id}';render()">${esc(x.nome)}</button><small>${fd(x.data)}</small></td><td>${esc(cn(x.cid))||'—'}<small>${esc(pn(x.pid))}</small></td><td>${x.area?x.area+' m²':'—'}</td><td>${fh(k.ha)}</td><td><b>${brl(k.fin)}</b></td><td>${esc(x.status)}</td></tr>`}).join('')}</table></div>`:'<p class="empty">Nenhum orçamento ainda. Clique em “Novo orçamento”: ele já começa com as atividades, margens e valor da hora das informações base.</p>')}
const uid=()=>'i'+Date.now()+Math.random().toString(36).slice(2,6);
const lines=x=>(x||'').split('\n').map(l=>l.trim()).filter(Boolean);
let tOp={},pfa='*',usrOpen=false,cft='ap',phT='';
const FONTS=['DM Sans','Inter','Poppins','Montserrat','Lora','Playfair Display','Quicksand'];
const modoOf=t=>t.modo!=null?t.modo:(t.amb?'amb':'');
function seedTpl(){if(db.tpl&&db.tpl.some(x=>x.v>=2))return;if(CL.on&&!CL.owner)return;db.tpl=[
{etapa:GN[0],nome:'Levantamento e medição',modo:'',subs:''},
{etapa:GN[1],nome:'Layout',modo:'',subs:''},
{etapa:GN[2],nome:'3D | R00',modo:'sub',subs:''},
{etapa:GN[2],nome:'Render | R00',modo:'sub',subs:''},
{etapa:GN[2],nome:'Montagem apresentação',modo:'',subs:''},
{etapa:GN[2],nome:'Marcar reunião',modo:'',subs:''},
{etapa:GN[2],nome:'Apresentação 3D',modo:'',subs:''},
{etapa:GN[2],nome:'Inserir documentos no portal',modo:'',subs:''},
{etapa:GN[2],nome:'Solicitar aprovação cliente pelo portal',modo:'',subs:''},
{etapa:GN[3],nome:'Projeto Executivo',modo:'sub',subs:''},
{etapa:GN[3],nome:'Lista de compras',modo:'sub',subs:''},
{etapa:GN[3],nome:'Inserir documentos no portal',modo:'',subs:''},
{etapa:GN[3],nome:'Solicitar aprovação cliente',modo:'',subs:''},
{etapa:GN[5]||'Obra',nome:'Acompanhamento de obra',modo:'',subs:''}].map(x=>Object.assign({id:uid(),v:2},x));save()}
const subProxima=t=>(t.sub||[]).find(x=>!x.done);
const subChave=t=>{const x=subProxima(t);return x?x.id+'|'+(x.resp||''):''};
/* subtarefa com responsável próprio: a bola da tarefa segue a próxima
   subtarefa aberta e, quando ela muda de pessoa, a pessoa é avisada */
function subSyncResp(t,avisar,antes){if(!t)return;const prox=subProxima(t);
if((t.sub||[]).some(x=>x.resp))t.resp=prox?(prox.resp||''):(((t.sub||[])[t.sub.length-1]||{}).resp||t.resp||'');
const me=typeof ME==='function'?ME():'';
if(avisar&&prox&&prox.resp&&prox.resp!==me&&subChave(t)!==antes&&typeof notify==='function')notify(prox.resp,'Sua vez: '+prox.txt+' em “'+t.txt+'”',t.pid,'project:'+t.pid)}
function seed3dTpl(){if(typeof CL!=='undefined'&&CL.on&&!CL.owner)return;db.tpl=db.tpl||[];db.look=db.look||{};let limpou=false;db.tpl.forEach(x=>{if('subResp' in x){delete x.subResp;limpou=true}if('resp' in x){delete x.resp;limpou=true}});if(db.look.tpl3dV){if(limpou)save();return}
const subs='Modelagem\nRevisão interna\nAjustes\nRender',norm=x=>String(x||'').trim().toLowerCase();
['R00','R01'].forEach(r=>{const nome='3D '+r+' {ambiente}';let x=db.tpl.find(y=>norm(y.nome)===norm(nome))||(r==='R00'?db.tpl.find(y=>norm(y.nome)==='3d | r00'):null);
if(x){x.nome=nome;x.modo='amb';x.subs=subs;x.tag=x.tag||'Tarefa'}
else{x={id:uid(),v:3,etapa:GN[2],nome,modo:'amb',subs,tag:'Tarefa',tipo:''};const i=db.tpl.findIndex(y=>norm(y.nome)==='3d r00 {ambiente}');if(r==='R01'&&i>=0)db.tpl.splice(i+1,0,x);else db.tpl.push(x)}});
db.look.tpl3dV=1;save()}
function mkTask(pid,tp,a){const sub=lines(tp.subs).map(txt=>({id:uid(),txt,done:false,resp:'',prazo:''}));return {id:uid(),txt:tp.nome.replace(/\{ambiente\}/g,a||'').trim(),resp:'',pid,gp:tp.etapa,status:ST[0],prazo:'',obs:'',amb:a||'',tipo:(typeof TAGT!=='undefined'&&TAGT.includes(tp.tag))?tp.tag:'Tarefa',sub}}

function expand(pid,tp){const p=db.projects.find(x=>x.id===pid)||{};if(!tplOk(tp,p))return [];
/* modelos por tipo: tarefa padrao cai na etapa do seu tipo (comum fica no
   arquitetonico quando os dois); tplEtapaNome casa com etapa com ou sem
   sufixo, pra trocar o tipo nao duplicar tarefa ja criada */
const gp=typeof tplEtapaNome==='function'?tplEtapaNome(tp,p):tp.etapa;
if(!gp)return [];const have=new Set(db.tasks.filter(t=>t.pid===pid).map(t=>t.gp+'|'+t.txt)),out=[],m=modoOf(tp),amb=p.amb||[];
const mk=a=>{const t=mkTask(pid,tp,a);t.gp=gp;return t};
const push=t=>{const k=t.gp+'|'+t.txt;if(!have.has(k)){have.add(k);out.push(t)}};
if(m==='amb')amb.forEach(a=>push(mk(a)));
else{const t=mk('');if(m==='sub')amb.forEach(a=>t.sub.push({id:uid(),txt:a,done:false,resp:'',prazo:''}));subSyncResp(t,false);push(t)}
return out}
function addTpl(pid){db.tpl.forEach(tp=>db.tasks.push(...expand(pid,tp)));save();render()}
function addFromTpl(pid,id){const tp=db.tpl.find(x=>x.id===id);if(!tp)return;db.tasks.push(...expand(pid,tp));save();render()}
/* ambientes repetir 1: Dormitório/Suíte entram quantas vezes ela quiser;
   repetido ganha sufixo só pra não misturar checklist/tarefas dos dois, e
   ela renomeia no chip. O tipo do checklist fica guardado em p.ambTipo,
   então renomear pra "Ana" continua Quarto e "Casal" continua suíte. */
const AMB_REPETE_OK=n=>['Dormitório','Suíte','Lavabo'].includes(n);
function ambUnico(p,nome){if(!(p.amb||[]).includes(nome))return nome;let i=2;while(p.amb.includes(nome+' '+i))i++;return nome+' '+i}
function ambTipoDe(nome){return typeof ckTipoAmb==='function'?ckTipoAmb(nome):''}
function addAmb(pid,txt){const p=db.projects.find(x=>x.id===pid);if(!p)return;const l=(txt||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean);if(!l.length)return;p.amb=p.amb||[];p.ambTipo=p.ambTipo||{};let ultimo=-1;l.forEach(nome=>{if(!AMB_REPETE_OK(nome)&&p.amb.includes(nome))return;const unico=ambUnico(p,nome);p.amb.push(unico);p.ambTipo[unico]=ambTipoDe(nome);ultimo=p.amb.length-1});save();render();setTimeout(()=>{const e=ultimo>=0&&document.querySelector('.ambchip[data-ambi="'+ultimo+'"]');if(e&&l.some(AMB_REPETE_OK)){e.focus();e.select()}else{const m=document.getElementById('ambin');if(m&&m.focus)m.focus()}},0)}
function delAmb(pid,i){const p=db.projects.find(x=>x.id===pid);if(!p)return;p.amb=p.amb||[];const nome=p.amb[i];if(nome===undefined)return;p.amb.splice(i,1);if(p.ambTipo&&!p.amb.includes(nome))delete p.ambTipo[nome];save();render()}
function renameAmb(pid,i,v){const p=db.projects.find(x=>x.id===pid);if(!p)return;p.amb=p.amb||[];const velho=p.amb[i];let novo=(v||'').trim();if(velho===undefined||!novo||novo===velho){render();return}if(p.amb.some((a,j)=>j!==i&&a===novo))novo=ambUnico(p,novo);p.ambTipo=p.ambTipo||{};const tipo=p.ambTipo[velho]||ambTipoDe(velho);delete p.ambTipo[velho];p.ambTipo[novo]=tipo;p.amb[i]=novo;Object.values(p.ckl||{}).forEach(L=>(L||[]).forEach(s=>{if(s.amb===velho)s.amb=novo;if(s.kind==='amb'&&s.t===velho)s.t=novo}));(db.tasks||[]).filter(t=>t.pid===pid).forEach(t=>{if(t.amb===velho){t.amb=novo;if(t.txt&&t.txt.includes(velho))t.txt=t.txt.replace(velho,novo)}(t.sub||[]).forEach(s=>{if(s.txt===velho)s.txt=novo})});(db.compras||[]).forEach(c=>{if(c.pid===pid&&c.amb===velho)c.amb=novo});(db.hours||[]).forEach(h=>{if(h.pid===pid&&h.amb===velho)h.amb=novo});save();render()}
function tgT(id){tOp[id]=!tOp[id];render()}
const tk_=id=>db.tasks.find(x=>x.id===id);
function subToggle(tid,sid){const t=tk_(tid),s=t&&(t.sub||[]).find(x=>x.id===sid);if(s){const antes=subChave(t);s.done=!s.done;subSyncResp(t,true,antes);save();render()}}
function subEdit(tid,sid,v){const t=tk_(tid),s=t&&(t.sub||[]).find(x=>x.id===sid);if(s){s.txt=v;save()}}
function subRespSet(tid,sid,v){const t=tk_(tid),s=t&&(t.sub||[]).find(x=>x.id===sid);if(s){const antes=subChave(t);s.resp=v;subSyncResp(t,true,antes);save();render()}}
function subDel(tid,sid){const t=tk_(tid);if(t){const antes=subChave(t);t.sub=(t.sub||[]).filter(x=>x.id!==sid);subSyncResp(t,true,antes);save();render()}}
/* reordenar subtarefa da tarefa arrastando: só troca dentro da mesma
   tarefa; se a próxima aberta mudar de pessoa, avisa igual às outras
   operações de subtarefa */
function subMover(tid,sid,alvoId){const t=tk_(tid);if(!t||sid===alvoId)return;const a=t.sub||[],i=a.findIndex(x=>x.id===sid),j=a.findIndex(x=>x.id===alvoId);if(i<0||j<0)return;const antes=subChave(t);const [it]=a.splice(i,1);a.splice(j,0,it);subSyncResp(t,true,antes);save();render()}
function subAdd(tid,txt){txt=txt.trim();const t=tk_(tid);if(!t||!txt)return;const antes=subChave(t);(t.sub=t.sub||[]).push({id:uid(),txt,done:false,resp:'',prazo:''});subSyncResp(t,true,antes);save();render();setTimeout(()=>{const e=document.getElementById('sa'+tid);if(e&&e.focus)e.focus()},0)}
function applyChk(tid,tplId){const t=tk_(tid),tp=db.tpl.find(x=>x.id===tplId);if(!t||!tp)return;const antes=subChave(t);t.sub=t.sub||[];lines(tp.subs).forEach(l=>{if(!t.sub.find(y=>y.txt===l))t.sub.push({id:uid(),txt:l,done:false,resp:'',prazo:''})});subSyncResp(t,true,antes);save();render()}
function dupTask(id){const t=tk_(id);if(!t)return;const c=JSON.parse(JSON.stringify(t));c.id=uid();c.txt=t.txt+' (cópia)';c.status=ST[0];c.bd='';c.bi='';c.bf='';delete c.gcalId;delete c.gcalSig;c.sub=(c.sub||[]).map(x=>({id:uid(),txt:x.txt,done:false,resp:x.resp||'',prazo:x.prazo||''}));subSyncResp(c,false);db.tasks.splice(db.tasks.indexOf(t)+1,0,c);tOp[c.id]=true;save();render()}
function subDataSet(tid,sid,v){const t=tk_(tid),s=t&&(t.sub||[]).find(x=>x.id===sid);if(s){s.prazo=v||'';save();render()}}
/* data da subtarefa sem poluir a linha: só o ícone de calendário;
   clicando abre o seletor nativo, data definida aparece discreta
   ao lado do ícone e o × limpa. Sem campo dd/mm/aaaa nem horário. */
function subDataHtml(t,x){const hoje=typeof iso==='function'?iso(new Date()):'',late=x.prazo&&x.prazo<hoje&&!x.done;
return `<span class="sdata${x.prazo?' tem':''}${late?' late':''}"><button type="button" class="sdata-b" title="${x.prazo?'Prazo '+fd(x.prazo)+' (clique para trocar)':'Definir data da subtarefa'}" aria-label="${x.prazo?'Trocar data da subtarefa, atual '+fd(x.prazo):'Definir data da subtarefa'}" onclick="subDataAbrir(this)"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>${x.prazo?`<span>${fd(x.prazo).slice(0,5)}</span>`:''}</button><input type="date" class="sdata-i" value="${x.prazo||''}" tabindex="-1" aria-hidden="true" onchange="subDataSet('${t.id}','${x.id}',this.value)">${x.prazo?`<button type="button" class="sdata-x" title="Limpar data" aria-label="Limpar data da subtarefa" onclick="subDataSet('${t.id}','${x.id}','')">×</button>`:''}</span>`}
function subDataAbrir(btn){const i=btn.parentElement.querySelector('.sdata-i');if(!i)return;try{if(i.showPicker){i.showPicker();return}}catch(e){}i.focus();i.click()}
function subPanel(t){const prox=subProxima(t),ps=typeof people==='function'?people():[];
return `<div class="subs">${(t.sub||[]).map(x=>`<div class="sbr${x.done?' dn':''}" data-cfgdrag="sub" data-cfgid="${x.id}" data-cfgscope="${t.id}"><span class="hd cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar para reordenar a subtarefa ${esc(x.txt)}" title="Arrastar para reordenar" onpointerdown="cfgDrag(event,'sub','${x.id}')" onkeydown="cfgDragKey(event,'sub','${x.id}')">⠿</span><button class="cko" onclick="subToggle('${t.id}','${x.id}')" aria-label="Concluir">${x.done?'✓':''}</button><input class="ti" value="${esc(x.txt)}" onchange="subEdit('${t.id}','${x.id}',this.value)" aria-label="Subtarefa">${prox&&prox.id===x.id?'<span class="chip" title="Próxima subtarefa aberta">agora</span>':''}${subDataHtml(t,x)}<select class="ci sresp" onchange="subRespSet('${t.id}','${x.id}',this.value)" aria-label="Responsável da subtarefa" title="Responsável da subtarefa"><option value="">Sem responsável</option>${[...new Set([...ps,x.resp].filter(Boolean))].map(n=>`<option${n===x.resp?' selected':''}>${esc(n)}</option>`).join('')}</select><button class="x" onclick="subDel('${t.id}','${x.id}')" aria-label="Remover">×</button></div>`).join('')}<input class="add" id="sa${t.id}" placeholder="+ Subtarefa (Enter)" onkeydown="if(event.key==='Enter')subAdd('${t.id}',this.value)"></div>`}
const trow=(t,hoje)=>trow0(t,hoje)+(tOp[t.id]?subPanel(t):'');
