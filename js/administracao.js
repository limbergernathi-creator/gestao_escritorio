/* administracao.js - Oportunidades, horas, base de preços, editor de orçamento, lançamentos e aparência. Trecho movido do index.html original, sem mudança de lógica. */
const OPE=['Novo contato','Em conversa','Proposta enviada','Aprovado','Perdido'];
const CLS={'Novo contato':'Lead','Em conversa':'Em conversa','Proposta enviada':'Proposta enviada'};
const tipoProj=p=>tiposTxt(p); /* tipo unificado, seleção múltipla */
S.opp={t:'oportunidade',g:'Nova',f:[['cn','Nome do cliente (novo cadastro automático)','text'],['cid','Ou escolha um cliente existente','client'],['tel','WhatsApp','text'],['tipo','Tipo de projeto','tipo'],['origem','Como chegou até você','orig'],['area','Área estimada (m²)','number'],['obs','Observações','area']]};
function seedTipoTpl(){if(db.tpl.some(x=>x.v>=3)||(CL.on&&!CL.owner)||!db.tpl.some(x=>x.v>=2))return;
db.tpl.forEach(x=>{if(x.tipo===undefined)x.tipo=['3D | R00','Render | R00','Montagem apresentação','Apresentação 3D','Lista de compras'].includes(x.nome)?'Interiores':''});
[[GN[0],'Levantamento topográfico e cadastral'],[GN[1],'Estudo de viabilidade e legislação'],[GN[1],'Estudo de massas e implantação'],[GN[2],'Anteprojeto (plantas, cortes e fachadas)'],[GN[2],'Volumetria 3D'],[GN[2],'Marcar reunião de apresentação'],[GN[3],'Projeto legal (prefeitura)'],[GN[3],'Projeto executivo arquitetônico'],[GN[3],'Compatibilização com complementares'],[GN[3],'Caderno de especificações']].forEach(([e,n])=>db.tpl.push({id:uid(),v:3,etapa:e,nome:n,modo:'',subs:'',tipo:'Arquitetônico'}));save()}
function oMk(x){const c=cfg();return Object.assign({id:rid(),nome:'Novo orçamento',tipo:'',cid:'',pid:'',area:'',cx:c.cx[0]?c.cx[0].id:'',status:'Rascunho',data:iso(new Date()),vh:Math.round(vHora()*100)/100,seg:c.seg,luc:c.luc,imp:c.imp,modo:c.modo,acts:c.acts.map(a=>({id:rid(),etapa:a.etapa,desc:a.desc,h:0,por:a.por!==undefined?a.por:/ambiente/i.test(a.desc)})),amb:[],hh:{},extras:[],ent:30,parc:3,d1:'',obs:''},x||{})}
function oppNew(it){let c=db.clients.find(x=>x.id===it.cid);if(!c){c={id:uid(),nome:(it.cn||'').trim()||'Novo contato',tel:it.tel||'',email:'',origem:it.origem||'',cidade:'',status:'Lead',obs:''};db.clients.push(c);it.cid=c.id}
delete it.cn;delete it.tel;const q=oMk({nome:(it.tipo||'Projeto')+' · '+c.nome,tipo:it.tipo||'',cid:c.id,area:it.area||'',opp:it.id});db.orc.push(q);it.orc=q.id;it.etapa='Novo contato';it.ts=Date.now();it.nome=c.nome;toast('Oportunidade criada: cliente e orçamento já estão prontos.')}
function oStatusSync(o,v){let p=db.opp.find(x=>x.orc===o.id);const m={'Enviado':'Proposta enviada','Recusado':'Perdido','Aprovado':'Aprovado'}[v];
if(v==='Aprovado'&&!o.aprov){if(!p){p={id:uid(),cid:o.cid||'',nome:o.nome,tipo:'',origem:'',orc:o.id,etapa:'Aprovado',ts:Date.now()};db.opp.push(p)}p.etapa='Aprovado';const id=p.id;setTimeout(()=>fecharOpen(id),60)}else if(p&&m&&!p.pid)p.etapa=m}
function dropO(ev,e){ev.preventDefault();const o=db.opp.find(x=>x.id===ev.dataTransfer.getData('text'));if(!o||o.pid&&e!=='Aprovado')return;o.etapa=e;const c=db.clients.find(x=>x.id===o.cid);if(c&&CLS[e])c.status=CLS[e];const q=oF(o.orc);if(q&&!o.pid){q.status=e==='Aprovado'?'Aprovado':e==='Perdido'?'Recusado':e==='Proposta enviada'?'Enviado':q.status;if(q.status==='Enviado'&&!q.enviadoEm)q.enviadoEm=iso(new Date())}save();render();if(e==='Aprovado'&&!o.pid)fecharOpen(o.id)}
function vOpp(){const hj=iso(new Date()),ab=db.opp.filter(o=>o.etapa!=='Perdido'&&!o.pid),tot=ab.reduce((a,o)=>{const q=oF(o.orc);return a+(q?calcO(q).fin:0)},0);
const card=o=>{const c=db.clients.find(x=>x.id===o.cid)||{},q=oF(o.orc),k=q?calcO(q).fin:0;return `<div class="kd" draggable="true" ondragstart="event.dataTransfer.setData('text','${o.id}')" onclick="openF('opp','${o.id}')"><b>${esc(c.nome||o.nome)}</b>${o.tipo?`<small><span class="chip">${esc(o.tipo)}</span></small>`:''}<div class="km"><span>${k?brl(k):'Sem valor'}</span>${o.origem?`<span class="mu">${esc(o.origem)}</span>`:''}</div>${o.pid?`<small><span class="pill" style="background:rgba(111,138,106,.28);color:var(--ink)">Virou ${o.res==='aditivo'?'aditivo':'projeto'}</span></small>`:''}<div class="tcb" onclick="event.stopPropagation()">${q?`<button class="btn ghost" onclick="oc='${q.id}';ot='list';render()">Orçamento</button>`:''}${o.etapa==='Aprovado'&&!o.pid?`<button class="btn" onclick="fecharOpen('${o.id}')">Criar projeto</button>`:''}${o.pid?`<button class="btn ghost" onclick="nav('project','${o.pid}')">Projeto</button>`:''}</div></div>`};
return `<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="openF('opp')">+ Nova oportunidade</button>${sbar('op','Buscar oportunidade…')}</div><p class="more" style="margin-bottom:12px">Ao criar uma oportunidade, o cliente e o orçamento são criados sozinhos. Arraste o cartão entre as colunas; em “Aprovado” abre o fechamento do negócio para criar o projeto.</p><div class="kb" style="grid-template-columns:repeat(5,minmax(230px,1fr))">${OPE.map(e=>{const l=db.opp.filter(o=>(o.etapa||OPE[0])===e&&qm('op',o.nome,(db.clients.find(x=>x.id===o.cid)||{}).nome,o.tipo,o.origem));return `<div class="kc" ondragover="event.preventDefault()" ondragenter="this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="this.classList.remove('ov');dropO(event,'${e}')"><h3 class="kh">${e.toUpperCase()}<span>${l.length}</span></h3>${l.map(card).join('')||'<small class="more">Nenhuma oportunidade</small>'}</div>`}).join('')}</div><p class="more" style="margin-top:14px">${ab.length} oportunidade${ab.length===1?'':'s'} aberta${ab.length===1?'':'s'} · Em aberto: <b>${brl(tot)}</b></p>`}
let fcm=1;
function fcTab(n){fcm=n;[['fc1',1],['fc2',2]].forEach(([i,k])=>document.getElementById(i).classList.toggle('on',n===k));document.getElementById('fcn').style.display=n===1?'':'none';document.getElementById('fca').style.display=n===2?'':'none';document.getElementById('fcb').textContent=n===1?'Confirmar e criar projeto':'Confirmar aditivo'}
function fecharOpen(id){const o=db.opp.find(x=>x.id===id);if(!o)return;const q=oF(o.orc),k=q?Math.round(calcO(q).fin*100)/100:0,c=db.clients.find(x=>x.id===o.cid)||{nome:(q&&(q.cn||q.nome))||o.nome||'Cliente'},act=db.projects.filter(p=>p.etapa!=='Entregue');fcm=1;
$('#frm').innerHTML=`<h2>Fechar negócio</h2><div class="tabs2" style="display:flex"><button type="button" id="fc1" class="on" style="flex:1;justify-content:center" onclick="fcTab(1)">Novo projeto</button><button type="button" id="fc2" style="flex:1;justify-content:center" onclick="fcTab(2)">Aditivo num projeto ativo</button></div><div id="fcn"><p class="more">Os dados da oportunidade serão usados para criar um novo projeto. A oportunidade permanecerá no CRM com status “Virou projeto”.</p><label>Nome do projeto</label><input name="pnome" value="${esc((q&&q.pn)||o.nome||'')}"><label>Cliente</label><input value="${esc(c.nome)}" disabled><label>Tipo de projeto</label><select name="ptipos" multiple size="6" aria-label="Tipo de projeto">${TIPO_PROJ.map(x=>`<option${x===(o.tipo||(q&&q.tipo)||'')?' selected':''}>${esc(x)}</option>`).join('')}</select><p class="more" style="margin:4px 0 0">Pode selecionar mais de um tipo (Ctrl ou Cmd + clique).</p><label>Valor do contrato (R$)</label><input name="pvalor" type="number" min="0" step="0.01" value="${k||''}" placeholder="R$ 0,00"></div><div id="fca" style="display:none"><p class="more">Soma o valor e as horas previstas deste orçamento a um projeto que já está em andamento.</p><label>Projeto ativo</label><select name="pativo"><option value="">Escolha…</option>${act.map(p=>`<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</select><label>Valor do aditivo (R$)</label><input name="avalor" type="number" min="0" step="0.01" value="${k||''}"></div><div class="acts"><span></span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn" id="fcb">Confirmar e criar projeto</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData($('#frm')));let cl=db.clients.find(x=>x.id===o.cid);if(!cl){cl={id:uid(),nome:c.nome,tel:'',email:'',origem:'',cidade:'',status:'Cliente ativo',obs:''};db.clients.push(cl);o.cid=cl.id}else cl.status='Cliente ativo';
const he={},cx=q?calcO(q).cx:1;if(q)q.acts.forEach(a=>{let h=Number(a.h||0);oKeys(q,a).forEach(kk=>Object.values((q.hh||{})[kk]||{}).forEach(v=>{h+=Number(v)||0}));he[a.etapa]=Math.round(((he[a.etapa]||0)+h*cx)*100)/100});let p;
if(fcm===2){p=db.projects.find(x=>x.id===d.pativo);if(!p){toast('Escolha o projeto ativo.');return}p.valor=Math.round(((Number(p.valor)||0)+(Number(d.avalor)||0))*100)/100;p.hetapa=p.hetapa||{};Object.keys(he).forEach(g=>{p.hetapa[g]=Math.round(((Number(p.hetapa[g])||0)+he[g])*100)/100});p.amb=[...new Set([...(p.amb||[]),...((q&&q.amb)||[])])];o.res='aditivo'}
else{if(!(d.pnome||'').trim()){toast('Dê um nome ao projeto.');return}const ptipos=[...document.querySelectorAll('#frm select[name=ptipos] option:checked')].map(x=>x.value);p=syncProjTipos({id:uid(),nome:d.pnome.trim(),cid:cl.id,tipos:ptipos.length?ptipos:(o.tipo?[o.tipo]:[]),cidade:cl.cidade||'',endereco:'',metragem:q?q.area||'':'',valor:Number(d.pvalor)||0,etapa:'Levantamento',contrato:iso(new Date()),obs:'',cr:{},hetapa:he,amb:[...((q&&q.amb)||[])]},ptipos.length?ptipos:(o.tipo?[o.tipo]:[]));db.projects.push(p);applyEtapasTipo(p);addTpl(p.id);o.res='projeto'}
o.pid=p.id;o.etapa='Aprovado';if(q){q.pid=p.id;q.cid=cl.id;q.status='Aprovado';q.aprov=true;if(!q.rt)q.rt=ratesNow();db.fin.push(...parcsFrom(p,q,fcm===2?Number(d.avalor)||0:Number(d.pvalor)||0,fcm===2?'Aditivo · ':''))}save();$('#dlg').close();render();toast(fcm===2?'Aditivo registrado em '+p.nome+'.':'Projeto criado: tarefas padrão, horas previstas e parcelas do financeiro.')};
$('#dlg').className='';$('#dlg').showModal()}
/* aniversários */
function anAdd(cid){const c=db.clients.find(x=>x.id===cid);if(c){c.anivs=[...(c.anivs||[]),{id:uid(),nome:'',data:''}];save();render()}}
function anSet(cid,id,f,v){const c=db.clients.find(x=>x.id===cid),a=c&&(c.anivs||[]).find(x=>x.id===id);if(a){a[f]=v;save();render()}}
function anDel(cid,id){const c=db.clients.find(x=>x.id===cid);if(c){c.anivs=(c.anivs||[]).filter(x=>x.id!==id);save();render()}}
function anivBlock(c){const l=c.anivs||[];return `<h2>Aniversários <button class="lnk" onclick="anAdd('${c.id}')">+ Adicionar</button></h2><div style="margin-bottom:28px">${l.map(a=>`<div class="tctop"><input class="ci" style="width:210px" placeholder="Nome (ex.: Maria)" value="${esc(a.nome)}" onchange="anSet('${c.id}','${a.id}','nome',this.value)" aria-label="Nome"><input type="date" class="ci" value="${a.data||''}" onchange="anSet('${c.id}','${a.id}','data',this.value)" aria-label="Data"><button class="x" onclick="anDel('${c.id}','${a.id}')" aria-label="Remover">×</button></div>`).join('')||'<p class="empty" style="padding:6px 0">Nenhum aniversário. Para casais, adicione os dois aqui, sem precisar de dois cadastros.</p>'}</div>`}
function anivCard(){
/* ajuste 27/12/2026: oculto, card pequeno só com aniversário nos próximos 7 dias */
const hj=new Date();hj.setHours(0,0,0,0);const L=[];
const add=(nome,d,tag)=>{if(!d)return;const[y,m,dd]=d.split('-').map(Number);if(!m||!dd)return;
let prox=new Date(hj.getFullYear(),m-1,dd);if(prox<hj)prox=new Date(hj.getFullYear()+1,m-1,dd);
const dif=Math.round((prox-hj)/864e5);if(dif>6)return;
L.push({dif,prox,nome,tag,ida:y>1900?prox.getFullYear()-y:0})};
db.clients.forEach(c=>(c.anivs||[]).forEach(a=>add(a.nome||c.nome,a.data,'Cliente'+(a.nome&&a.nome!==c.nome?' · '+c.nome:''))));
db.people.forEach(p=>add(p.nome,p.aniv,'Equipe'));L.sort((a,b)=>a.dif-b.dif);
if(!L.length)return '';
return `<div class="tcard hm-aniv"><h3>🎂 Aniversário${L.length>1?'s':''} da semana</h3>${L.map(x=>`<div class="row" style="padding:6px 0"><span><b>${esc(x.nome)}</b><small>${esc(x.tag)}${x.ida?' · faz '+x.ida+' anos':''}</small></span><span>${x.dif===0?'hoje 🎂':x.dif===1?'amanhã':'em '+x.dif+' dias'} · ${fd(iso(x.prox))}</span></div>`).join('')}</div>`}
function dxTag(k,resp){if(!(OW()&&isPe()&&resp&&resp===ME()))return '';const l=db.fin.filter(f=>f.tipo==='Custo'&&f.data===k);if(!l.length)return '';const a=l.filter(f=>!f.pago);
return `<div class="ad" style="background:${a.length?'var(--late)':'var(--ok)'}" title="${esc(l.map(f=>f.desc+' '+brl(f.valor)).join(' · '))}" onclick="fm='${k.slice(0,7)}';lyr='${k.slice(0,4)}';lmo='${k.slice(5,7)}';fgt='lan';nav('fin')">💸 ${l.length} despesa${l.length>1?'s':''} · ${brl(fsum(a.length?a:l))}${a.length?'':' (pagas)'}</div>`}

/* ===== custo por pessoa e orçamento por ambiente ===== */
const apF=()=>(Number(cfg().ap||0)||100)/100;
const ovh=()=>{const h=hProd();return h>0?(fxTot()+cfg().cf.reduce((a,x)=>a+Number(x.valor||0),0))/h:0};
const rateNow=n=>{const cs=custoH(n);return cs!=null?cs/apF()+ovh():vHora()};
const ratesNow=()=>Object.fromEntries(db.people.map(m=>[m.nome,Math.round(rateNow(m.nome)*100)/100]));
const rateOf=(o,n)=>o.rt&&o.rt[n]!=null?o.rt[n]:rateNow(n);
const oKeys=(o,a)=>a.por&&(o.amb||[]).length?o.amb.map(x=>a.id+'|'+x):[a.id+'|'];
function ohSum(o){let h=0,c=0;(o.acts||[]).forEach(a=>oKeys(o,a).forEach(k=>Object.entries((o.hh||{})[k]||{}).forEach(([n,v])=>{v=Number(v)||0;h+=v;c+=v*rateOf(o,n)})));return {h,c}}
const oCols=o=>{const l=o.eq?o.eq.slice():db.people.filter(m=>custoH(m.nome)!=null).map(m=>m.nome),ex=new Set();Object.values(o.hh||{}).forEach(m=>Object.keys(m).forEach(n=>ex.add(n)));ex.forEach(n=>{if(!l.includes(n))l.push(n)});return l.length?l:db.people.map(m=>m.nome)};
function oH(id,key,pn,v){const o=oF(id);if(!o)return;key=decodeURIComponent(key);o.hh=o.hh||{};o.hh[key]=o.hh[key]||{};o.hh[key][decodeURIComponent(pn)]=Number(v)||0;save();render()}
function oAmb(id,txt){const o=oF(id);if(!o)return;const l=(txt||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean);if(!l.length)return;o.amb=[...new Set([...(o.amb||[]),...l])];save();render();setTimeout(()=>{const e=document.getElementById('oambin');if(e)e.focus()},0)}
function oAmbDel(id,i){const o=oF(id);if(o){o.amb.splice(i,1);save();render()}}
function ambHtml(o){return `<h3 class="sec" style="margin-top:0">Ambientes orçados</h3><div class="amb">${(o.amb||[]).map((a,i)=>`<span class="chip">${esc(a)} <button class="x" style="padding:0 2px;font-size:13px" onclick="oAmbDel('${o.id}',${i})" aria-label="Remover">×</button></span>`).join('')}<input id="oambin" class="ci" style="width:260px" placeholder="+ ambiente (Enter; vírgula separa)" onkeydown="if(event.key==='Enter')oAmb('${o.id}',this.value)"></div><p class="more" style="margin-bottom:14px">Cadastre primeiro os ambientes do orçamento. As atividades marcadas “por ambiente” se repetem para cada um, e os ambientes seguem para o projeto quando o negócio for fechado.</p>`}
function hoursGrid(o,k){const cols=oCols(o),amb=o.amb||[],ml=(o.hh||{}),rowT=key=>{let h=0,c=0;Object.entries(ml[key]||{}).forEach(([n,v])=>{v=Number(v)||0;h+=v;c+=v*rateOf(o,n)});return [h,c]},W=cols.length+4;
const cell=(key,n)=>`<td><input type="number" min="0" step="0.5" class="ci" style="width:62px" value="${((ml[key]||{})[n])||''}" onchange="oH('${o.id}','${encodeURIComponent(key)}','${encodeURIComponent(n)}',this.value)" aria-label="Horas de ${esc(n)}"></td>`;
const body=GN.map(e=>{const acts=o.acts.filter(a=>a.etapa===e);let tH=0,tC=0;
const rows=acts.map(a=>{const keys=oKeys(o,a),por=a.por&&amb.length;
const ctl=`<div class="hg-act"><input class="ci hg-name" value="${esc(a.desc)}" onchange="oAct('${o.id}','${a.id}','desc',this.value)" aria-label="Atividade"><label class="hg-por"><input type="checkbox" style="width:auto"${a.por?' checked':''} onchange="oAct('${o.id}','${a.id}','por',this.checked)"> por ambiente</label>${Number(a.h)>0?`<small class="mu">+ ${a.h} h sem pessoa (orçamento antigo)</small>`:''}</div>`;
const del=`<button class="x" onclick="oDelA('${o.id}','${a.id}',this)" aria-label="Excluir">×</button>`;
if(!por){const key=keys[0],[h,c]=rowT(key);tH+=h;tC+=c;return `<tr class="hg-row"><td>${ctl}</td>${cols.map(n=>cell(key,n)).join('')}<td>${h?fh(h):'—'}</td><td>${c?brl(c):'—'}</td><td>${del}</td></tr>`}
let ah=0,ac=0;const ambRows=keys.map((key,i)=>{const [h,c]=rowT(key);ah+=h;ac+=c;return `<tr class="hg-row hg-amb"><td><div class="hg-ambname">↳ ${esc(amb[i])}</div></td>${cols.map(n=>cell(key,n)).join('')}<td>${h?fh(h):'—'}</td><td>${c?brl(c):'—'}</td><td></td></tr>`}).join('');
tH+=ah;tC+=ac;
return `<tr class="hg-head"><td colspan="${W-1}">${ctl}</td><td>${del}</td></tr>${ambRows}`}).join('');
return `<tr class="eh"><td colspan="${W}"><b>${e}</b> <span class="mu">${fh(tH)} · ${brl(tC)}</span></td></tr>${rows}<tr><td colspan="${W}"><input class="add" style="margin:2px 0" placeholder="+ Atividade em ${e} (Enter)" onkeydown="if(event.key==='Enter')oAddA('${o.id}','${e}',this.value)"></td></tr>`}).join('');
const pt={};let all=0;o.acts.forEach(a=>oKeys(o,a).forEach(key=>Object.entries(ml[key]||{}).forEach(([n,v])=>{pt[n]=(pt[n]||0)+Number(v||0);all+=Number(v||0)})));
return `<h3 class="sec">Estimativa de horas por atividade, ambiente e pessoa</h3>${cols.length?'':'<p class="more">Cadastre a equipe, com salário e horas por mês, na aba Equipe.</p>'}<div class="tw"><table class="pt hg" style="min-width:${360+cols.length*74}px"><tr><th>Atividade</th>${cols.map(n=>`<th title="${esc(n)}">${esc(n.split(' ')[0])}<small>${brl(rateOf(o,n))}/h</small></th>`).join('')}<th>Horas</th><th>Custo</th><th></th></tr>${body}<tr class="eh"><td><b>Total por pessoa</b></td>${cols.map(n=>`<td><b>${fh(pt[n]||0)}</b></td>`).join('')}<td><b>${fh(all)}</b></td><td><b>${brl(ohSum(o).c)}</b></td><td></td></tr></table></div><p class="more">O custo por hora de cada pessoa é o salário dividido pelas horas produtivas, mais a parte das despesas fixas. A complexidade multiplica o total. ${o.rt?'Custos congelados na aprovação.':''}</p>`}
function parcsFrom(p,q,v,pre){const out=[];if(!(v>0))return out;const n=Math.max(0,Math.floor(Number(q.parc||0))),d1=q.d1||'',ent=n===0?v:v*Number(q.ent||0)/100,rest=v-ent,mk=(desc,val,dt)=>out.push({id:rid(),desc:(pre||'')+desc,pid:p.id,cid:p.cid||'',tipo:'Parcela',valor:Math.round(val*100)/100,data:dt,forma:'',pago:false});if(ent>0)mk('Entrada',ent,d1);for(let i=1;i<=n;i++)mk('Parcela '+i+'/'+n,rest/n,d1?addM(d1,i):'');return out}
function vBase(){const c=cfg(),vh=vHora(),ov=ovh(),fx=fxTot(),cfs=c.cf.reduce((a,x)=>a+Number(x.valor||0),0),sal=salTot(),hp=hProd(),tx=(k,id,f,v,w)=>`<input class="ci" style="width:${w||'100%'}" value="${esc(v)}" onchange="cL('${k}','${id}','${f}',this.value)">`;
const pp=db.people.map(m=>{const cs=custoH(m.nome),pr=cs!=null?cs/apF():null;return `<tr><td>${bub(m.nome)} ${esc(m.nome)}<small>${esc(typeof roleOf==='function'&&roleOf(m)?roleOf(m).nome:(m.funcao||''))}</small></td><td>${rhCell(m)}</td><td>${pr!=null?brl(pr):'—'}</td><td>${pr!=null?brl(pr+ov):'—'}</td></tr>`}).join('');
return `<p style="color:var(--muted);margin:0 0 18px">O custo de cada pessoa vem do cadastro de Equipe (salário ou retirada e horas por mês, inclusive o seu). Os orçamentos novos usam esses valores; os aprovados ficam congelados.</p><div class="oc"><div>
<h3 class="sec" style="margin-top:0">Equipe: salários e horas <button class="lnk" onclick="nav('team')">Abrir Equipe</button></h3>
${db.people.length?`<div class="tw"><table style="min-width:640px"><tr><th>Pessoa</th><th>Salário/retirada e horas por mês</th><th>Custo por hora produtiva</th><th>Com despesas fixas</th></tr>${pp}</table></div>`:'<p class="empty">Cadastre a equipe na aba Equipe.</p>'}
<h3 class="sec">Custos fixos do escritório</h3><p class="more" style="margin-bottom:8px">Entram automaticamente as despesas fixas do Financeiro (${brl(fx)} por mês). Aqui ficam só os custos que não estão lá.</p>
<div class="tw"><table style="min-width:420px"><tr><th>Descrição</th><th>Valor mensal (R$)</th><th></th></tr>${c.cf.map(x=>`<tr><td>${tx('cf',x.id,'desc',x.desc)}</td><td>${num('Valor',x.valor,`cL('cf','${x.id}','valor',this.value)`)}</td><td><button class="x" onclick="cDel('cf','${x.id}',this)">×</button></td></tr>`).join('')}</table></div><button class="btn ghost" style="margin-top:8px" onclick="cAdd('cf')">+ Adicionar custo fixo</button>
<h3 class="sec">Parâmetros padrão do orçamento</h3>
<div class="ofg"><div><label>Aproveitamento (% das horas faturável)</label>${num('Aproveitamento',c.ap,"cSet('ap',this.value)",'100%','1')}</div><div><label>Margem de segurança (%)</label>${num('Margem de segurança',c.seg,"cSet('seg',this.value)",'100%','1')}</div><div><label>Margem de lucro (%)</label>${num('Margem de lucro',c.luc,"cSet('luc',this.value)",'100%','1')}</div><div><label>Lucro calculado sobre</label><select onchange="cSet('modo',this.value)"><option value="margem"${c.modo==='margem'?' selected':''}>Preço (margem)</option><option value="markup"${c.modo==='markup'?' selected':''}>Custo (markup)</option></select></div><div><label>Impostos sobre o valor (%)</label>${num('Impostos',c.imp,"cSet('imp',this.value)",'100%','0.1')}</div></div>
<p class="more">O aproveitamento desconta o tempo que não vira projeto (reuniões internas, administrativo, propostas). Ajuste os impostos ao seu regime tributário.</p>
<h3 class="sec">Graus de complexidade</h3>
<div class="tw"><table style="min-width:360px"><tr><th>Nome</th><th>Multiplicador de horas</th><th></th></tr>${c.cx.map(x=>`<tr><td>${tx('cx',x.id,'nome',x.nome)}</td><td>${num('Multiplicador',x.m,`cL('cx','${x.id}','m',this.value)`,'110px')}</td><td><button class="x" onclick="cDel('cx','${x.id}',this)">×</button></td></tr>`).join('')}</table></div><button class="btn ghost" style="margin-top:8px" onclick="cAdd('cx')">+ Adicionar grau</button>
<h3 class="sec">Custos extras padrão</h3>
<div class="tw"><table style="min-width:420px"><tr><th>Descrição</th><th>Valor (R$)</th><th></th></tr>${c.ex.map(x=>`<tr><td>${tx('ex',x.id,'desc',x.desc)}</td><td>${num('Valor',x.valor,`cL('ex','${x.id}','valor',this.value)`)}</td><td><button class="x" onclick="cDel('ex','${x.id}',this)">×</button></td></tr>`).join('')}</table></div><button class="btn ghost" style="margin-top:8px" onclick="cAdd('ex')">+ Adicionar custo extra</button>
<h3 class="sec">Atividades padrão (modelo)</h3>
<div class="tw"><table style="min-width:560px"><tr><th>Etapa</th><th>Atividade</th><th>Por ambiente</th><th></th></tr>${c.acts.map(x=>`<tr><td><select class="ci" onchange="cL('acts','${x.id}','etapa',this.value)">${opts(GN,x.etapa)}</select></td><td>${tx('acts',x.id,'desc',x.desc)}</td><td><input type="checkbox"${(x.por!==undefined?x.por:/ambiente/i.test(x.desc))?' checked':''} onchange="cL('acts','${x.id}','por',this.checked)" aria-label="Por ambiente"></td><td><button class="x" onclick="cDel('acts','${x.id}',this)">×</button></td></tr>`).join('')}</table></div><button class="btn ghost" style="margin-top:8px" onclick="cAdd('acts')">+ Adicionar atividade</button><p class="more">Todo orçamento novo começa com esta lista. As horas são estimadas por pessoa dentro de cada orçamento.</p>
</div><div class="ocs"><div class="gv"><small>VALOR MÉDIO DA HORA DO ESCRITÓRIO</small><b>${brl(vh)}</b></div><div class="rw"><span>Salários e retiradas (Equipe)</span><b>${brl(sal)}</b></div><div class="rw"><span>Despesas fixas (Financeiro)</span><b>${brl(fx)}</b></div><div class="rw"><span>Outros custos fixos</span><b>${brl(cfs)}</b></div><div class="rw"><span>Total a cobrir por mês</span><b>${brl(cfTot())}</b></div><div class="rw"><span>Horas produtivas por mês</span><b>${hp.toFixed(1).replace('.',',')} h</b></div><div class="rw"><span>Despesas fixas por hora</span><b>${brl(ov)}</b></div>${hp<=0?'<p class="more">Cadastre salário e horas por mês de cada pessoa em Equipe para calcular.</p>':''}</div></div>`}
/* ===== financeiro pessoal no esquema do escritório ===== */
let pfs='vg',pcs='',pevc='';
const PFT=[['vg','Visão geral'],['lan','Mês a mês'],['fix','Despesas fixas'],['car','Cartões de crédito'],['evf','Evolução das faturas'],['div','Dívida do Du'],['inv','Investimentos'],['cta','Contas']];
const CATB=['Mercado','Transporte','Assinaturas','Moradia','Contas da casa','Saúde','Lazer','Alimentação fora','Educação','Compras','Viagem','Presentes','Outros'];
const RCATB=['Pró-labore','Divisão de lucros','Renda extra','Freelas','Outros'];
const pcats=rec=>rec?[...new Set([...RCATB,...PS('catg').filter(x=>x.tipo==='Receita').map(x=>x.nome),...PS('fin').filter(x=>x.tipo==='Receita').map(x=>x.cat).filter(Boolean)])]:[...new Set([...CATB,...PS('catg').filter(x=>x.tipo!=='Receita').map(x=>x.nome),...PS('fin').filter(x=>x.tipo!=='Receita').map(x=>x.cat).filter(Boolean)])];
const PFS={fin:[['desc','Descrição','text'],['valor','Valor (R$)','number'],['data','Data / vencimento (em receitas, vazio = sem data prevista)','date'],['cat','Categoria','cat'],['cartao','Cartão de crédito','cartao'],['parc','Nº de parcelas (o valor acima é o total da compra; 1 = à vista)','number'],['quem','Pessoa','quem'],['com','Nome da pessoa (para Outro)','text'],['conta','Conta','conta'],['pago','Pago / recebido','chk']],
fixa:[['desc','Descrição','text'],['valor','Valor mensal (R$)','number'],['dia','Dia do vencimento (1 a 31)','number'],['ini','Começa em','date'],['cat','Categoria','cat'],['cartao','Cartão de crédito','cartao'],['quem','Pessoa','quem'],['com','Nome da pessoa (para Outro)','text'],['conta','Conta','conta'],['pausada','Pausada (não cria novos lançamentos)','chk']],
conta:[['nome','Nome da conta','text'],['tipo','Tipo','sel',['Conta corrente','Poupança','Carteira','Investimentos']],['saldo','Saldo inicial (R$)','number']],
card:[['nome','Nome do cartão','text'],['limite','Limite (R$)','number'],['fecha','Dia do fechamento','number'],['vence','Dia do vencimento','number'],['conta','Conta de pagamento da fatura','conta']],
inv:[['nome','Aplicação (ex.: Fundo X)','text'],['instConta','Banco / corretora (conta de investimentos)','invconta'],['valor','Valor aplicado (R$)','number'],['data','Data da aplicação','date'],['conta','Conta de onde saiu o dinheiro','conta'],['rdata','Data do resgate (vazio se ainda aplicado)','date'],['rvalor','Valor resgatado (R$)','number'],['rconta','Conta que recebe o resgate (padrão: a de origem)','conta'],['atual','Valor atual estimado (opcional)','number']],
emp:[['obs','Descrição (opcional)','text'],['valor','Valor (R$)','number'],['data','Data','date'],['orig','Conta de origem do Du (opcional)','contaDu'],['conta','Conta da Nath (opcional)','conta']],
fcli:[['nome','Nome do cliente','text'],['tel','WhatsApp','text'],['email','E-mail','email'],['cidade','Cidade','text'],['origem','Como chegou até você','text'],['obs','Observações','text']],
fprj:[['nome','Nome do projeto','text'],['cid','Cliente','fcli'],['valor','Valor total (R$)','number'],['status','Status','sel',['A iniciar','Em andamento','Aguardando cliente','Pausado','Concluído']],['parcelas','Nº de parcelas (cria as receitas em Freelas no financeiro)','number'],['venc1','Vencimento da 1ª parcela (vazio = sem data prevista)','date'],['obs','Observação (aparece no quadro dos projetos)','area']],
ftask:[['txt','Tarefa','text'],['gp','Etapa','fgp'],['prazo','Prazo / data','date'],['bi','Início','time'],['bf','Fim','time'],['tipo','Tipo na agenda','sel',['Tarefa','Reunião','Compromisso']],['status','Status','sel',ST],['obs','Observação','text']]};
const pfHide=(k,f,it)=>((k==='fin'||k==='fixa')&&it.dono==='Du'&&['cartao','quem','com','parc'].includes(f))||(k==='fin'&&it.tipo==='Receita'&&['cartao','quem','com','parc'].includes(f))||(k==='emp'&&it.tipo==='Empréstimo'&&f==='orig')||(k==='fprj'&&it.id&&['parcelas','venc1'].includes(f));
function pfTog2(){const f=$('#frm').elements,c=f.cartao?f.cartao.value:'',q=f.quem?f.quem.value:'';document.querySelectorAll('#frm .ncd').forEach(e=>{e.style.display=c?'none':''});document.querySelectorAll('#frm .pcd').forEach(e=>{e.style.display=c?'':'none'});document.querySelectorAll('#frm .cmd').forEach(e=>{e.style.display=q==='Outro'?'':'none'})}
function pfOpen(k,id,pre){const base=id?db.pessoal.find(x=>x.id===id):null;if(id&&!base)return;const it=base?Object.assign({},base,pre||{}):Object.assign({data:iso(new Date())},pre||{}),rec=it.tipo==='Receita',ow=(k==='fin'||k==='fixa')?(it.dono||'Nath'):'Nath',T={fin:rec?'receita':'despesa',fixa:'despesa fixa',conta:'conta',card:'cartão',inv:'aplicação',emp:it.tipo==='Pagamento'?'pagamento':'empréstimo',fcli:'cliente',fprj:'projeto freela',ftask:'tarefa'},ttl=(id?'Editar ':(k==='emp'&&it.tipo==='Pagamento'?'Registrar ':(k==='card'||k==='emp'||k==='fcli'||k==='fprj'?'Novo ':'Nova ')))+T[k],cs=PS('conta').filter(c=>(c.dono||'Nath')===ow),cdu=PS('conta').filter(c=>c.dono==='Du'),cd=PS('card'),qv=qOf(it),co=l=>l.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('');
$('#frm').innerHTML=`<h2>${ttl}</h2>${PFS[k].filter(f=>!pfHide(k,f[0],it)&&!(f[0]==='parc'&&base)).map(([f,l,t,o])=>{const v=it[f]==null?'':it[f];let x,cl='',st='';
if(k==='emp'&&f==='conta')l=it.tipo==='Empréstimo'?'Conta de onde saiu o dinheiro (opcional)':'Conta que recebeu o pagamento (opcional)';
if(t==='chk')x=`<input type="checkbox" name="${f}"${v?' checked':''}>`;
else if(t==='sel')x=`<select name="${f}">${opts(o,v||o[0])}</select>`;
else if(t==='quem')x=`<select name="quem" onchange="pfTog2()">${opts(['Nath','Du','Divisão','Outro'],qv)}</select>`;
else if(t==='cat')x=`<select name="cat" onchange="document.getElementById('catn').style.display=this.value==='__new'?'':'none'"><option value="">Sem categoria</option>${pcats(rec).map(c=>`<option${c===v?' selected':''}>${esc(c)}</option>`).join('')}<option value="__new">+ Nova categoria…</option></select><input id="catn" name="catn" placeholder="Nome da nova categoria" style="display:none;margin-top:6px">`;
else if(t==='invconta'){const invs=cs.filter(c=>c.tipo==='Investimentos');x=`<select name="instConta"><option value="">Sem conta vinculada${it.inst&&!it.instConta?' (hoje: '+esc(it.inst)+')':''}</option>${invs.map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>${invs.length?'':'<small class="more">Cadastre uma conta do tipo Investimentos na aba Contas para vincular.</small>'}${it.inst&&!it.instConta?`<small class="more">Aplicação antiga cadastrada como “${esc(it.inst)}”. Escolha a conta para conectar, ou deixe como está.</small>`:''}`}
else if(t==='conta'||t==='contaDu')x=`<select name="${f}"><option value="">Sem conta</option>${(t==='contaDu'?cdu:cs).map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;
else if(t==='cartao')x=`<select name="cartao" onchange="pfTog2()"><option value="">Não é no cartão</option>${cd.map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;
else if(t==='fcli')x=`<select name="${f}"><option value="">Sem cliente</option>${PS('fcli').map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;
else if(t==='fgp'){const pj=PS('fprj').find(y=>y.id===it.pid)||{};x=`<select name="${f}"><option value="">Sem etapa</option>${(pj.etp||[]).map(e=>`<option${e.n===v?' selected':''}>${esc(e.n)}</option>`).join('')}</select>`}
else if(t==='area')x=`<textarea name="${f}" style="min-height:70px">${esc(v)}</textarea>`;
else x=`<input type="${t}" name="${f}" value="${esc(v)}"${t==='number'?' step="0.01"':''}${f==='desc'||f==='nome'?' required':''}>`;
if(k==='fin'&&(f==='conta'||f==='pago')){cl=' class="ncd"';if(it.cartao)st=' style="display:none"'}
if(f==='com'){cl=' class="cmd"';if(qv!=='Outro')st=' style="display:none"'}
if(f==='parc'){cl=' class="pcd"';if(!it.cartao)st=' style="display:none"'}
return `<div${cl}${st}><label>${l}</label>${x}</div>`}).join('')}<div class="acts"><span>${id?`<button type="button" class="btn ghost" onclick="pfDel('${id}',this)">Excluir</button>`:''}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData($('#frm')));PFS[k].forEach(([f,,t])=>{if(t==='chk')d[f]=!!(($('#frm').elements[f])||{}).checked;if(t==='number'&&d[f]!==undefined&&d[f]!=='')d[f]=Number(d[f])});
if(d.cat==='__new'){const nm=(d.catn||'').trim();d.cat=nm;if(nm&&!pcats(rec).includes(nm))db.pessoal.push({id:uid(),k:'catg',nome:nm,tipo:rec?'Receita':'Despesa'})}delete d.catn;
if(k==='fin'||k==='fixa'){if(d.cartao){d.conta='';if(k==='fin')d.pago=false}if(d.quem!=='Outro')d.com='';d.div=''}
if(k==='inv'){const ic=PS('conta').find(c=>c.id===d.instConta);if(ic)d.inst=ic.nome;else if(base)d.inst=base.inst||'';d.status=d.rdata&&Number(d.rvalor)>0?'Resgatado':'Aplicado'}
const np=Math.max(1,Math.floor(Number(d.parc)||1));delete d.parc;if(base)Object.assign(base,d);else if(k==='fprj'){const pj=Object.assign({id:uid(),k},pre||{},d),n2=Math.floor(Number(pj.parcelas)),v2=Number(pj.valor),d1=pj.venc1;delete pj.parcelas;delete pj.venc1;db.pessoal.push(pj);if(n2>=1&&v2>0)frParcs(pj,n2,v2,d1);frp=pj.id;frv='proj';frs='tk'}else if(k==='fcli'){const c2=Object.assign({id:uid(),k},pre||{},d);db.pessoal.push(c2);frc=c2.id;frv='cli'}else if(k==='fin'&&d.cartao&&np>1)pfParc(Object.assign({id:uid(),k},pre||{},d),np);else db.pessoal.push(Object.assign({id:uid(),k},pre||{},d));save();$('#dlg').close();render()};
$('#dlg').className='';$('#dlg').showModal()}
function pfParc(it,n){const cents=Math.round(Number(it.valor||0)*100),bs=Math.floor(cents/n),g=uid(),[y,m,dd]=(it.data||iso(new Date())).split('-').map(Number);for(let i=0;i<n;i++){const last=new Date(y,m+i,0).getDate(),dt=new Date(y,m-1+i,Math.min(dd,last));db.pessoal.push(Object.assign({},it,{id:uid(),desc:it.desc+' ('+(i+1)+'/'+n+')',valor:(i===n-1?cents-bs*(n-1):bs)/100,data:iso(dt),pgrp:g,pi:i+1,pn:n}))}}
function pfDel(id,btn){if(!sure(btn,'pf'+id))return;const it0=db.pessoal.find(x=>x.id===id);if(it0&&it0.k==='fprj'){db.pessoal=db.pessoal.filter(t=>!(t.k==='ftask'&&t.pid===id)&&!(t.k==='fin'&&t.frid===id&&!t.pago)&&!(t.k==='fhr'&&t.pid===id)&&!(t.k==='ftimer'&&t.pid===id));db.pessoal.forEach(t=>{if(t.frid===id)t.frid=''});if(frp===id){frp='';frv='list'}}if(it0&&it0.k==='fcli'){db.pessoal.forEach(t=>{if(t.k==='fprj'&&t.cid===id)t.cid=''});if(frc===id){frc='';frv='list'}}db.pessoal=db.pessoal.filter(x=>x.id!==id);if(pcs===id)pcs='';save();$('#dlg').close();render()}
function genFixasP(){let ch=0;const cm0=iso(new Date()).slice(0,7);PS('fixa').forEach(f=>{if(f.ger===cm0)return;if(f.pausada){f.ger=cm0;ch++;return}if(!Number(f.valor))return;let st=(f.ini||cm0+'-01').slice(0,7);if(f.ger&&nxM(f.ger,1)>st)st=nxM(f.ger,1);if(st>cm0)return;let [y,m]=st.split('-').map(Number);
for(let g=0;g<240;g++){const ym=y+'-'+String(m).padStart(2,'0');if(ym>cm0)break;const id='pfx'+f.id+ym;if(!db.pessoal.some(x=>x.id===id)){const d=Math.min(Math.max(1,Number(f.dia)||1),new Date(y,m,0).getDate());db.pessoal.push({id,k:'fin',dono:f.dono||'Nath',desc:f.desc,valor:Number(f.valor),tipo:'Despesa',data:ym+'-'+String(d).padStart(2,'0'),cat:f.cat||'',conta:f.conta||'',cartao:f.cartao||'',quem:f.quem||(f.dono==='Du'?'Du':'Nath'),com:f.com||'',pago:false,fx:f.id})}if(++m>12){m=1;y++}}f.ger=cm0;ch++});if(ch)save()}
function pfxToggle(id){const f=db.pessoal.find(x=>x.id===id);if(!f)return;f.pausada=!f.pausada;if(!f.pausada)f.ger=nxM(iso(new Date()).slice(0,7),-1);save();render()}
const ctaSaldo=c=>{let v=Number(c.saldo||0);PS('fin').filter(x=>x.conta===c.id&&x.pago&&!x.cartao).forEach(x=>{v+=x.tipo==='Receita'?Number(x.valor||0):-Number(x.valor||0)});faturas().filter(f=>f.c.conta===c.id&&isPF(f.id)).forEach(f=>{v-=f.tot});
PS('inv').forEach(i=>{if(i.conta===c.id)v-=Number(i.valor||0);if(i.instConta===c.id&&i.status!=='Resgatado')v+=Number(i.atual)>0?Number(i.atual):Number(i.valor||0);if(i.status==='Resgatado'&&(i.rconta||i.conta)===c.id)v+=Number(i.rvalor||0)});PS('emp').forEach(e=>{const m=Number(e.valor||0);if(e.tipo==='Empréstimo'){if(e.conta===c.id)v-=m}else{if(e.orig===c.id)v-=m;if(e.conta===c.id)v+=m}});return v};
let pcatsel='',pyr=new Date().getFullYear();
const kf=v=>v>=1000?(v/1000).toFixed(1).replace('.',',')+'k':String(Math.round(v));
const PCOL={Nath:'#815d46',Du:'#7b86a8',Outro:'#b79c8b'};
function pfProp(id,f,v){const x=db.pessoal.find(y=>y.id===id);if(!x)return;x[f]=v;save();render()}
function fatConta(cardId,v){const c=PS('card').find(x=>x.id===cardId);if(!c)return;c.conta=v;save();render()} /* conta de pagamento da fatura, direto na tag do resumo */
function pfinHtml(W){W=W||'Nath';const du=W==='Du',ok=du?['vg','lan','fix','cta']:PFT.map(t=>t[0]);if(pfs==='rec'||pfs==='des')pfs='lan';if(!ok.includes(pfs))pfs='vg';
lyr=pmo.slice(0,4);lmo=pmo.slice(5,7); /* pessoal na mesma configuracao do escritorio: ano/meses em pilulas */
const hoje=iso(new Date()),mes=m=>new Date(m+'-01T12:00').toLocaleDateString('pt-BR',{month:'long'}),lbm=new Date(pmo+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),
mn=`<div class="tools"><button class="btn ghost" onclick="pmShift(-1)" aria-label="Mês anterior">‹</button><b style="align-self:center;text-transform:capitalize;min-width:130px;text-align:center">${lbm}</b><button class="btn ghost" onclick="pmShift(1)" aria-label="Próximo mês">›</button></div>`,
own=x=>x.dono||'Nath',fats=faturas(),pre=du?",dono:'Du'":'',
dir=m=>PS('fin').filter(x=>!x.cartao&&(x.data||'').slice(0,7)===m&&(own(x)===W||(du&&own(x)==='Nath'&&x.tipo!=='Receita'&&shr(x).Du>0))).map(x=>myS(x,W)),
fatM=m=>fats.filter(f=>dueYm(f.c,f.iy)===m&&f.sh[W]>0).map(f=>({id:f.id,valor:f.sh[W],tot:f.tot,data:f.due,pago:isPF(f.id),fat:f,desc:'Fatura '+f.c.nome,tipo:'Despesa'})),
R=dir(pmo).filter(x=>x.tipo==='Receita'),D=[...dir(pmo).filter(x=>x.tipo!=='Receita'),...(du?[]:fatM(pmo))],cn2=id=>(PS('conta').find(c=>c.id===id)||{}).nome||'',myC=PS('conta').filter(c=>own(c)===W);
const pillP=(on,click,lab)=>`<button class="fin-pill${on?' on':''}" onclick="${click}">${lab}</button>`,
bar=`<div class="fin-bar" role="navigation" aria-label="Ano e mês">${yearPill(true)}<span class="fin-sep"></span>${pillP(pfs==='vg',"pfs='vg';pcs='';render()",'Visão geral')}<span class="fin-sep"></span>${monthPills(pfs==='lan',"pfs='lan';pcs='';pmo=lyr+'-'+lmo;")}<span class="fin-sep"></span>${pillP(pfs==='fix',"pfs='fix';pcs='';render()",'Despesas fixas')}</div>`,
tabs=bar+`<div class="tabs2 sub">${PFT.filter(t=>ok.includes(t[0])&&!['vg','lan','fix'].includes(t[0])).map(t=>`<button class="${pfs===t[0]?'on':''}" onclick="pfs='${t[0]}';pcs='';render()">${t[1]}</button>`).join('')}</div>`,
btns=`<div class="tools"><button class="btn" onclick="pfOpen('fin','',{tipo:'Receita'${pre}})">+ Nova receita</button><button class="btn ghost" onclick="pfOpen('fin','',{tipo:'Despesa'${pre}})">+ Nova despesa</button></div>`,
head=(t,m,b)=>`<div class="top"><div><h2 style="margin:0">${t}</h2></div>${m?mn:''}${b||''}</div>`;
const tbl=(l,des)=>l.length?`<div class="tw"><table style="min-width:660px"><tr><th>Vencimento</th><th>Descrição</th><th>Situação</th><th>Valor${des?` (parte ${du?'do Du':'da Nath'})`:''}</th><th>${des?'Pago':'Recebido'}</th><th></th></tr>${l.slice().sort((a,b)=>(a.data||'').localeCompare(b.data||'')).map(f=>`<tr><td>${fd(f.data)}</td><td>${esc(f.desc)}${f.fx?' <span class="chip">fixa</span>':''}${f.fat?' <span class="chip">cartão</span>':''}<small>${[cn2(f.conta),f.cat].filter(Boolean).map(esc).join(' · ')}</small>${f.tot!==undefined&&Math.abs(f.tot-f.valor)>0.004?`<small>${f.fat?'Total da fatura':'Total'} ${brl(f.tot)}${f.fat?'':' · '+esc(qOf(f)==='Outro'?(f.com||'Outro'):qOf(f))}</small>`:''}</td><td class="${fsit(f,hoje)==='Vencido'?'late':''}">${fsit(f,hoje)}</td><td><b>${brl(f.valor)}</b></td><td><input type="checkbox"${f.pago?' checked':''} onchange="${f.fat?`pfTog('${f.id}')`:`tg('pessoal','${f.id}','pago')`}" aria-label="Pago"></td><td>${f.fat?`<button class="btn ghost" onclick="pst='fin';pfs='car';pcs='${f.fat.c.id}';render()">Ver fatura</button>`:`<button class="btn ghost" onclick="pfOpen('fin','${f.id}')">Editar</button>`}</td></tr>`).join('')}<tr><td colspan="3" class="mu">${l.length} lançamento${l.length===1?'':'s'}</td><td colspan="3"><b>${brl(fsum(l))}</b></td></tr></table></div>`:'<p class="empty">Nenhum lançamento neste mês.</p>';
const bars=(ser,col)=>`<div class="evo">${ser.map(e=>`<div class="evc" title="${esc(e.lb)}: ${brl(e.v)}"><div class="evb"><span><em>${e.v?kf(e.v):''}</em><i style="height:${e.v/Math.max(1,...ser.map(z=>z.v))*100}%;background:${col}"></i></span></div><small>${e.lb}</small></div>`).join('')}</div>`;
let b='';
if(pfs==='vg')b=ovView(plan(W),myC,btns);
else if(pfs==='lan')b=lancView(plan(W));
else if(pfs==='rec')b=head('Receitas',1,`<button class="btn" onclick="pfOpen('fin','',{tipo:'Receita'${pre}})">+ Nova receita</button>`)+tbl(R,false);
else if(pfs==='des')b=head('Despesas',1,`<button class="btn" onclick="pfOpen('fin','',{tipo:'Despesa'${pre}})">+ Nova despesa</button>`)+tbl(D,true);
else if(pfs==='fix'){const fx=PS('fixa').filter(f=>(f.dono||'Nath')===W);b=head('Despesas fixas',0,`<button class="btn" onclick="pfOpen('fixa','',{${pre.slice(1)}})">+ Nova despesa fixa</button>`)+`<h3 style="margin:0 0 4px">Despesas fixas: ${brl(fx.filter(f=>!f.pausada).reduce((a,f)=>a+Number(f.valor||0),0))} por mês</h3><p class="more" style="margin-bottom:14px">Cada conta fixa cria sozinha um lançamento em Despesas. Para mudar o valor de um mês, edite o lançamento; para mudar dali em diante, edite a conta fixa.</p><div class="tcard">${fx.map(f=>`<div class="row"><span>${esc(f.desc)}${f.pausada?' <span class="chip">pausada</span>':''}<small>todo dia ${esc(f.dia||1)}${f.cat?' · '+esc(f.cat):''}${f.conta?' · '+esc(cn2(f.conta)):''}</small></span><span><b>${brl(f.valor)}</b> <button class="btn ghost" onclick="pfOpen('fixa','${f.id}')">Editar</button> <button class="btn ghost" onclick="pfxToggle('${f.id}')">${f.pausada?'Reativar':'Pausar'}</button></span></div>`).join('')||'<p class="empty" style="padding:6px 0">Nenhuma despesa fixa ainda.</p>'}</div>`}
else if(pfs==='cta'){b=head('Contas',0,`<button class="btn" onclick="pfOpen('conta','',{${pre.slice(1)}})">+ Nova conta</button>`)+`<p class="more" style="margin-bottom:12px">Informe o saldo inicial. O saldo atual soma receitas recebidas e resgates, e desconta despesas pagas, faturas pagas, aplicações e movimentos da dívida ligados à conta.</p>`+(myC.length?`<div class="gal">${myC.map(c=>`<div class="gc" onclick="pfOpen('conta','${c.id}')"><div class="gcb"><b>${esc(c.nome)}</b><small>${esc(c.tipo||'Conta')} · saldo inicial ${brl(c.saldo||0)}</small><div style="font-size:26px;font-weight:700;margin-top:8px;color:${ctaSaldo(c)<0?'var(--late)':'var(--brand)'}">${brl(ctaSaldo(c))}</div><small>saldo atual</small></div></div>`).join('')}</div><p class="more">Total: <b>${brl(myC.reduce((a,c)=>a+ctaSaldo(c),0))}</b></p>`:'<p class="empty">Nenhuma conta ainda.</p>')}
else if(pfs==='evf'){const cds=PS('card'),ms=[...Array(12)].map((_,i)=>nxM(pmo,i-11)),rows=ms.map(m=>{const sh={Nath:0,Du:0,Outro:0};PS('fin').filter(x=>x.cartao&&(!pevc||x.cartao===pevc)).forEach(x=>{const c=cds.find(y=>y.id===x.cartao);if(c&&invYm(c,x.data||hoje)===m){const s=shr(x);['Nath','Du','Outro'].forEach(p=>{sh[p]+=s[p]})}});return {m,lb:mes(m).slice(0,3),sh,t:sh.Nath+sh.Du+sh.Outro}}),mx=Math.max(1,...rows.map(r=>r.t));
b=head('Evolução das faturas',1,`<select class="ci" aria-label="Cartão" onchange="pevc=this.value;render()"><option value="">Todos os cartões</option>${cds.map(c=>`<option value="${c.id}"${c.id===pevc?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`)+`<div class="tcard"><div class="lg" style="margin-bottom:10px">${['Nath','Du','Outro'].map(p=>`<span><i style="background:${PCOL[p]}"></i>${p}</span>`).join('')}</div><div class="evo">${rows.map(r=>`<div class="evc" title="${esc(r.lb)}: Nath ${brl(r.sh.Nath)} · Du ${brl(r.sh.Du)} · Outro ${brl(r.sh.Outro)}"><div class="evb"><span><em>${r.t?kf(r.t):''}</em><div class="stk" style="width:100%;height:${r.t/mx*100}%">${['Nath','Du','Outro'].map(p=>`<i style="height:${r.t?r.sh[p]/r.t*100:0}%;background:${PCOL[p]}"></i>`).join('')}</div></span></div><small>${r.lb}</small></div>`).join('')}</div></div><div class="tw"><table style="min-width:520px"><tr><th>Mês da fatura</th><th>Total</th><th>Nath</th><th>Du</th><th>Outro</th></tr>${rows.slice().reverse().map(r=>`<tr><td style="text-transform:capitalize">${mes(r.m)} ${r.m.slice(0,4)}</td><td><b>${brl(r.t)}</b></td><td>${brl(r.sh.Nath)}</td><td>${brl(r.sh.Du)}</td><td>${brl(r.sh.Outro)}</td></tr>`).join('')}</table></div>`}
else if(pfs==='div'){const E=PS('emp').slice().sort((a,z)=>(a.data||'').localeCompare(z.data||'')),ld=E.filter(x=>x.tipo==='Empréstimo'),pg=E.filter(x=>x.tipo==='Pagamento'),tl=fsum(ld),tp=fsum(pg),sd=tl-tp,sal=m=>E.filter(x=>(x.data||'').slice(0,7)<=m).reduce((a,x)=>a+(x.tipo==='Empréstimo'?1:-1)*Number(x.valor||0),0);
let ms=[];if(E.length){let m=E[0].data.slice(0,7);while(m<=hoje.slice(0,7)&&ms.length<120){ms.push(m);m=nxM(m,1)}ms=ms.slice(-18)}
const ser=ms.map(m=>({m,lb:mes(m).slice(0,3),v:Math.max(0,sal(m)),em:fsum(ld.filter(x=>x.data.slice(0,7)===m)),pa:fsum(pg.filter(x=>x.data.slice(0,7)===m))}));
b=head('Dívida do Du',0,`<div class="tools"><button class="btn" onclick="pfOpen('emp','',{tipo:'Pagamento'})">+ Registrar pagamento</button><button class="btn ghost" onclick="pfOpen('emp','',{tipo:'Empréstimo'})">+ Novo empréstimo</button></div>`)+`<p class="more" style="margin-bottom:12px">Empréstimos aumentam o que ele deve; pagamentos diminuem. Nada daqui entra nas suas receitas ou despesas, mas, se você informar a conta, o saldo da conta é ajustado (a do Du diminui, a sua aumenta no pagamento; no empréstimo, a sua diminui).</p><div class="kp">${[['Total emprestado',brl(tl)],['Total pago',brl(tp)],['Saldo devedor',brl(sd)]].map(([t,v])=>`<div><small>${t}</small><b class="sm">${v}</b></div>`).join('')}<div><small>Quitado</small><b class="sm">${tl>0?Math.min(100,Math.round(tp/tl*100)):0}%</b><div class="pb" style="margin-top:6px"><i style="width:${tl>0?Math.min(100,tp/tl*100):0}%"></i></div></div></div>`+(ser.length?`<div class="tcard"><h3>Evolução da dívida <span class="cnt">saldo devedor no fim de cada mês</span></h3>${bars(ser,'var(--brand)')}</div><div class="tw"><table style="min-width:520px"><tr><th>Mês</th><th>Emprestado</th><th>Pago</th><th>Saldo devedor</th></tr>${ser.slice().reverse().map(r=>`<tr><td style="text-transform:capitalize">${mes(r.m)} ${r.m.slice(0,4)}</td><td>${r.em?brl(r.em):'—'}</td><td>${r.pa?brl(r.pa):'—'}</td><td><b>${brl(r.v)}</b></td></tr>`).join('')}</table></div>`:'')+`<h4 class="qh">Movimentos <span class="cnt">${E.length}</span></h4>${E.slice().reverse().map(x=>`<div class="row"><span><span class="pill" style="background:${x.tipo==='Pagamento'?'rgba(111,138,106,.28)':'rgba(193,120,80,.2)'};color:var(--ink)">${x.tipo}</span>${esc(x.obs||'')}<small>${fd(x.data)}${x.tipo==='Pagamento'&&x.orig?' · de '+esc(cn2(x.orig)):''}${x.conta?(x.tipo==='Pagamento'?' · para ':' · saiu de ')+esc(cn2(x.conta)):''}</small></span><span><b>${x.tipo==='Pagamento'?'−':'+'}${brl(x.valor)}</b> <button class="btn ghost" onclick="pfOpen('emp','${x.id}')">Editar</button></span></div>`).join('')||'<p class="empty">Nenhum movimento. Cadastre o valor devido hoje como um empréstimo (sem conta) e registre os pagamentos mês a mês.</p>'}`}
else if(pfs==='inv'){const I=PS('inv'),g=i=>Number(i.rvalor||0)-Number(i.valor||0),pc=i=>Number(i.valor)>0?g(i)/Number(i.valor)*100:0,pf=v=>v.toFixed(2).replace('.',',')+'%',dn2=I.filter(i=>i.status==='Resgatado'),open=I.filter(i=>i.status!=='Resgatado'),yd=dn2.filter(i=>(i.rdata||'').slice(0,4)==pyr),ys=[...new Set([pyr,...dn2.map(i=>+(i.rdata||'').slice(0,4)).filter(Boolean)])].sort((a,z)=>z-a),gy=yd.reduce((a,i)=>a+g(i),0),by=yd.reduce((a,i)=>a+Number(i.valor||0),0),est=i=>Number(i.atual)>0?Number(i.atual)-Number(i.valor||0):null;
b=head('Investimentos',0,`<button class="btn" onclick="pfOpen('inv')">+ Nova aplicação</button>`)+`<p class="more" style="margin-bottom:12px">Ao aplicar, o valor sai da conta de origem. Ao informar o resgate, o valor resgatado entra na conta escolhida (padrão: a de origem) e o rendimento fica registrado. Rendimentos não entram nas receitas do mês.</p><div class="tools" style="margin-bottom:12px"><select class="ci" aria-label="Ano" onchange="pyr=+this.value;render()">${ys.map(y=>`<option${y==pyr?' selected':''}>${y}</option>`).join('')}</select></div><div class="kp">${[['Em carteira (aplicado)',brl(fsum(open))],['Rendimentos em '+pyr,brl(gy)],['Rentabilidade em '+pyr,by>0?pf(gy/by*100):'—'],['Resgatado em '+pyr,brl(yd.reduce((a,i)=>a+Number(i.rvalor||0),0))]].map(([t,v])=>`<div><small>${t}</small><b class="sm">${v}</b></div>`).join('')}</div>
<h4 class="qh">Aplicações em aberto <span class="cnt">${open.length}</span></h4>${open.length?(()=>{const grp={};open.forEach(i=>{const k=(i.nome||'').trim().toLowerCase()+'|'+(i.instConta||(i.inst||'').trim().toLowerCase());(grp[k]=grp[k]||[]).push(i)});return Object.values(grp).map(l=>{const i0=l[0],tot=l.reduce((a,i)=>a+Number(i.valor||0),0),atu=l.reduce((a,i)=>a+(Number(i.atual)>0?Number(i.atual):Number(i.valor||0)),0),hist=I.filter(i=>(i.nome||'').trim().toLowerCase()===(i0.nome||'').trim().toLowerCase()&&(i.instConta||(i.inst||'').trim().toLowerCase())===(i0.instConta||(i0.inst||'').trim().toLowerCase())).slice().sort((a,z)=>(a.data||'').localeCompare(z.data||''));return `<div class="tcard" style="margin-bottom:12px"><div class="tctop" style="justify-content:space-between;margin:0"><div><b>${esc(i0.nome)}</b><small class="mu" style="display:block">${esc(cn2(i0.instConta)||i0.inst||'Sem conta vinculada')} · ${l.length} aporte${l.length===1?'':'s'} em aberto</small></div><div style="text-align:right"><b>${brl(tot)}</b><small class="mu" style="display:block">aplicado${atu!==tot?' · atual '+brl(atu)+' ('+(atu-tot>=0?'+':'')+brl(atu-tot)+')':''}</small></div></div><details style="margin-top:8px"><summary style="cursor:pointer;color:var(--brand);font-weight:600">Histórico de aportes (${hist.length})</summary><div class="tw" style="margin-top:8px"><table style="min-width:620px"><tr><th>Data</th><th>Valor</th><th>Conta de origem</th><th>Situação</th><th></th></tr>${hist.map(i=>`<tr><td>${fd(i.data)}</td><td>${brl(i.valor)}${Number(i.atual)>0&&i.status!=='Resgatado'?`<small>atual ${brl(i.atual)}</small>`:''}</td><td>${esc(cn2(i.conta))||'—'}</td><td>${i.status==='Resgatado'?'Resgatado em '+fd(i.rdata)+' · '+brl(i.rvalor):'Aplicado'}</td><td>${i.status!=='Resgatado'?`<button class="btn" onclick="pfOpen('inv','${i.id}',{rdata:'${hoje}',rvalor:${Number(i.atual)||Number(i.valor)||0}})">Resgatar</button> `:''}<button class="btn ghost" onclick="pfOpen('inv','${i.id}')">Editar</button></td></tr>`).join('')}</table></div></details><div style="margin-top:10px"><button class="btn" onclick="pfOpen('inv','',{nome:'${esc(i0.nome).replace(/'/g,"\\'")}',instConta:'${i0.instConta||''}',inst:'${esc(i0.inst||'').replace(/'/g,"\\'")}',conta:'${i0.conta||''}'})">+ Nova aplicação neste fundo</button></div></div>`}).join('')})():'<p class="empty">Nenhuma aplicação em aberto.</p>'}
<h4 class="qh">Resgatadas em ${pyr} <span class="cnt">${yd.length}</span></h4>${yd.length?`<div class="tw"><table style="min-width:700px"><tr><th>Aplicação</th><th>Aplicado em</th><th>Resgatado em</th><th>Aplicado</th><th>Resgatado</th><th>Rendimento</th><th>%</th><th></th></tr>${yd.map(i=>`<tr><td><b>${esc(i.nome)}</b><small>${esc(i.inst)}</small></td><td>${fd(i.data)}</td><td>${fd(i.rdata)}</td><td>${brl(i.valor)}</td><td>${brl(i.rvalor)}</td><td style="color:${g(i)>=0?'var(--ok)':'var(--late)'}"><b>${brl(g(i))}</b></td><td>${pf(pc(i))}</td><td><button class="btn ghost" onclick="pfOpen('inv','${i.id}')">Editar</button></td></tr>`).join('')}<tr><td colspan="3" class="mu">Total</td><td><b>${brl(by)}</b></td><td><b>${brl(yd.reduce((a,i)=>a+Number(i.rvalor||0),0))}</b></td><td><b>${brl(gy)}</b></td><td><b>${by>0?pf(gy/by*100):'—'}</b></td><td></td></tr></table></div>`:'<p class="empty">Nenhum resgate neste ano.</p>'}
<h4 class="qh">Rendimentos por ano</h4>${ys.length?`<div class="tw"><table style="min-width:420px"><tr><th>Ano</th><th>Aplicado (resgatado)</th><th>Rendimento</th><th>Rentabilidade</th></tr>${ys.map(y=>{const l=dn2.filter(i=>(i.rdata||'').slice(0,4)==y),a=l.reduce((x,i)=>x+Number(i.valor||0),0),r=l.reduce((x,i)=>x+g(i),0);return `<tr><td>${y}</td><td>${brl(a)}</td><td><b>${brl(r)}</b></td><td>${a>0?pf(r/a*100):'—'}</td></tr>`}).join('')}</table></div>`:''}`}
else{const cds=PS('card'),c=cds.find(x=>x.id===pcs);
if(c){const pu=PS('fin').filter(x=>x.cartao===c.id&&invYm(c,x.data||hoje)===pmo).sort((a,z)=>(a.data||'').localeCompare(z.data||'')),tot=fsum(pu),fid='pf'+c.id+pmo,pg=isPF(fid),due=dueDt(c,pmo),usado=fats.filter(f=>f.c.id===c.id&&!isPF(f.id)).reduce((a,f)=>a+f.tot,0),sh={Nath:0,Du:0,Outro:0};pu.forEach(x=>{const s=shr(x);['Nath','Du','Outro'].forEach(p=>{sh[p]+=s[p]})});
b=`<button class="lnk" style="margin:0 0 10px" onclick="pcs='';render()">← Cartões</button>`+head(esc(c.nome),1,`<div class="tools"><button class="btn" onclick="pfOpen('fin','',{tipo:'Despesa',cartao:'${c.id}'})">+ Nova compra</button><button class="btn ghost" onclick="pfOpen('card','${c.id}')">Editar cartão</button></div>`)+`<div class="kp">${[['Total da fatura de '+mes(pmo),brl(tot)],['Nath',brl(sh.Nath)],['Du',brl(sh.Du)],...(sh.Outro>0?[['Outro',brl(sh.Outro)]]:[]),['Vencimento',fd(due)],['Limite disponível',Number(c.limite)>0?brl(Number(c.limite)-usado):'—'],['Conta de pagamento',esc(cn2(c.conta))||'—']].map(([t,v])=>`<div><small>${t}</small><b class="sm">${v}</b></div>`).join('')}<div><small>Situação</small><label style="display:flex;gap:6px;align-items:center;margin:8px 0 0;color:var(--ink)"><input type="checkbox" style="width:auto"${pg?' checked':''} onchange="pfTog('${fid}')"> Fatura paga</label></div></div>`
+(pu.length?pgGroups(pu):'<p class="empty">Nenhum gasto nesta fatura.</p>')}
else b=head('Cartões de crédito',1,`<button class="btn" onclick="pfOpen('card')">+ Novo cartão</button>`)+(cds.length?`<div class="gal">${cds.map(c=>{const pl=PS('fin').filter(x=>x.cartao===c.id&&invYm(c,x.data||hoje)===pmo),tot=fsum(pl),sh={Nath:0,Du:0,Outro:0};pl.forEach(x=>{const s=shr(x);['Nath','Du','Outro'].forEach(p=>{sh[p]+=s[p]})});const fid='pf'+c.id+pmo,pg=isPF(fid),due=dueDt(c,pmo),us=fats.filter(f=>f.c.id===c.id&&!isPF(f.id)).reduce((a,f)=>a+f.tot,0),pct=Number(c.limite)>0?Math.min(100,us/c.limite*100):0;return `<div class="gc" onclick="pcs='${c.id}';render()"><div class="gcb"><b>${esc(c.nome)}</b><small style="text-transform:capitalize">Fatura de ${mes(pmo)}</small><div style="font-size:26px;font-weight:700;color:var(--brand);margin:6px 0">${brl(tot)}</div><small>Nath ${brl(sh.Nath)} · Du ${brl(sh.Du)}${sh.Outro>0?' · Outro '+brl(sh.Outro):''}</small><br><small class="${!pg&&tot>0&&due<hoje?'late':''}">Vence ${fd(due)} · ${pg?'Paga':tot>0?'Em aberto':'Sem gastos'}</small>${Number(c.limite)>0?`<div class="pb" style="margin-top:10px"><i style="width:${pct}%"></i></div><small>${brl(us)} de ${brl(c.limite)} do limite</small>`:''}</div></div>`}).join('')}</div>`:'<p class="empty">Cadastre seus cartões com dia de fechamento e vencimento.</p>')}
return tabs+b}

/* ===== orçamento em etapas (assistente) ===== */
const WZ=[['O projeto','Para quem é este orçamento?','Esses dados aparecem no resumo final. A área permite mostrar quanto o projeto sai por m².'],
['Custos fixos','Quanto custa manter o escritório aberto?','O que o escritório paga todo mês, tenha projeto ou não: despesas fixas do Financeiro e outros custos fixos cadastrados.'],
['Equipe','Quem trabalha neste projeto?','Marque quem participa. Salário (ou retirada) e horas por mês vêm do cadastro de Equipe, inclusive o seu.'],
['Hora técnica','Quanto custa a hora de cada pessoa?','Salário dividido pelas horas produtivas, mais a parte das despesas fixas.'],
['Etapas e horas','Quantas horas cada pessoa dedica?','Cadastre os ambientes e estime as horas por atividade, por ambiente e por pessoa.'],
['Margem de segurança','Qual a margem de segurança?','Uma reserva para imprevistos, como revisões extras e atrasos de aprovação.'],
['Custos extras','Há custos além das horas?','Deslocamentos, RRT/ART, impressões, terceirizados.'],
['Lucro e impostos','Quanto de lucro e de imposto?','Defina a margem de lucro, os impostos e as condições de pagamento.'],
['Preço final','Este é o preço do projeto','Revise o resumo e marque o status. Ao aprovar, o negócio vira projeto (ou aditivo).']];
let ostep={};
function oStep(id,n){const o=oF(id);ostep[id]=n;if(o&&n>(o.ms||0)){o.ms=n;save()}render();window.scrollTo(0,0)}
function oEq(id,pn,on){const o=oF(id);if(!o)return;const nm=decodeURIComponent(pn);o.eq=o.eq||oCols(o).slice();o.eq=on?[...new Set([...o.eq,nm])]:o.eq.filter(x=>x!==nm);save();render()}
function vOEd(o){const k=calcO(o),c=cfg(),n=ostep[o.id]||0,w=WZ[n],
inp=(f,t,l,x)=>`<div><label>${l}</label><input type="${t}" ${x||''} value="${esc(o[f])}" onchange="oSet('${o.id}','${f}',this.value)"></div>`,
sel=(f,l,opt)=>`<div><label>${l}</label><select onchange="oSet('${o.id}','${f}',this.value)">${opt}</select></div>`,
cfs=c.cf.reduce((a,x)=>a+Number(x.valor||0),0),fx=(db.fixas||[]).filter(f=>!f.pausada),lk=(t,go)=>`<button class="btn ghost" onclick="${go}">${t}</button>`;
let b='';
if(n===0)b=`<div class="ofg"><div><label>Seu nome ou escritório</label><input value="${esc(LK().idNome||'')}" placeholder="Nathália Limberger · Arquitetura e Interiores" onchange="lookSet('idNome',this.value)"></div>${inp('nome','text','Nome do orçamento')}${sel('cid','Cliente','<option value="">Sem cliente vinculado…</option>'+db.clients.map(x=>`<option value="${x.id}"${x.id===o.cid?' selected':''}>${esc(x.nome)}</option>`).join(''))}${o.cid?'':inp('cn','text','Nome do contato (só no CRM)')}${inp('pn','text','Nome do novo projeto')}${sel('tipo','Tipo de projeto','<option value="">Selecione…</option>'+opts(TP,o.tipo||''))}${inp('area','number','Área do projeto (m²), opcional','min="0" step="0.1"')}${inp('data','date','Data')}</div>`;
else if(n===1)b=`<div class="tw"><table style="min-width:420px"><tr><th>Custo fixo</th><th>Valor por mês</th></tr>${fx.map(f=>`<tr><td>${esc(f.desc)}<small>despesa fixa do Financeiro</small></td><td>${brl(f.valor)}</td></tr>`).join('')}${c.cf.map(x=>`<tr><td>${esc(x.desc)}<small>outro custo fixo</small></td><td>${brl(x.valor)}</td></tr>`).join('')}<tr><td><b>Total por mês</b></td><td><b>${brl(fxTot()+cfs)}</b></td></tr></table></div>${fxTot()+cfs>0?'':'<p class="more" style="margin-top:10px">Nenhum custo fixo cadastrado ainda. Sem eles, o custo da hora fica abaixo do real.</p>'}<div class="tools" style="margin-top:14px">${lk('Editar despesas fixas (Financeiro)',"fgt='fix';nav('fin')")}${lk('Editar outros custos fixos',"ot='base';nav('orc')")}</div>`;
else if(n===2)b=`<div class="tw"><table style="min-width:560px"><tr><th></th><th>Pessoa</th><th>Salário ou retirada · horas por mês</th></tr>${db.people.map(m=>`<tr><td><input type="checkbox" style="width:auto"${oCols(o).includes(m.nome)?' checked':''} onchange="oEq('${o.id}','${encodeURIComponent(m.nome)}',this.checked)" aria-label="Participa"></td><td>${bub(m.nome)} ${esc(m.nome)}<small>${esc(m.funcao)}</small></td><td>${rhCell(m)}</td></tr>`).join('')}</table></div>${db.people.length?'':'<p class="empty">Cadastre a equipe na aba Equipe.</p>'}`;
else if(n===3)b=`<div class="tw"><table style="min-width:640px"><tr><th>Pessoa</th><th>Salário</th><th>Horas por mês</th><th>Horas produtivas</th><th>Por hora produtiva</th><th>+ despesas fixas</th><th>Custo da hora</th></tr>${oCols(o).map(nm=>{const m=db.people.find(p=>p.nome===nm),r=(m&&rhItem(m.id))||{},cs=custoH(nm);return `<tr><td>${esc(nm)}</td><td>${r.salario?brl(r.salario):'—'}</td><td>${r.horas||'—'}</td><td>${cs!=null?(Number(r.horas)*apF()).toFixed(0)+' h':'—'}</td><td>${cs!=null?brl(cs/apF()):'—'}</td><td>${brl(ovh())}</td><td><b>${brl(rateOf(o,nm))}</b></td></tr>`}).join('')}</table></div><div class="ofg" style="margin-top:14px"><div><label>Aproveitamento (% das horas que viram projeto)</label>${num('Aproveitamento',c.ap,"cSet('ap',this.value)",'100%','1')}</div></div><p class="more">Valor médio da hora do escritório: <b>${brl(vHora())}</b>. O aproveitamento desconta reuniões internas, administrativo e propostas. ${o.rt?'Custos congelados na aprovação.':'Os custos acompanham o cadastro de Equipe até a aprovação.'}</p>`;
else if(n===4)b=`<div class="ofg" style="margin-bottom:16px">${sel('cx','Complexidade do projeto',c.cx.map(x=>`<option value="${x.id}"${x.id===o.cx?' selected':''}>${esc(x.nome)} (×${String(x.m).replace('.',',')})</option>`).join(''))}</div>${ambHtml(o)}${hoursGrid(o,k)}`;
else if(n===5)b=`<div class="ofg">${inp('seg','number','Margem de segurança (%)','min="0" step="1"')}</div><div class="rw"><span>Custo das horas</span><b>${brl(k.custoH)}</b></div><div class="rw"><span>Margem de segurança (${o.seg||0}%)</span><b>${brl(k.seg)}</b></div>`;
else if(n===6)b=`<div class="tw"><table style="min-width:420px"><tr><th>Descrição</th><th>Valor (R$)</th><th></th></tr>${o.extras.map(x=>`<tr><td><input class="ci" style="width:100%" value="${esc(x.desc)}" onchange="oX('${o.id}','${x.id}','desc',this.value)" aria-label="Descrição"></td><td>${num('Valor',x.valor,`oX('${o.id}','${x.id}','valor',this.value)`)}</td><td><button class="x" onclick="oDelX('${o.id}','${x.id}',this)">×</button></td></tr>`).join('')}</table></div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn ghost" onclick="oAddX('${o.id}')">+ Linha em branco</button>${c.ex.length?`<select class="ci" aria-label="Extra padrão" onchange="if(this.value){const x=cfg().ex.find(y=>y.id===this.value);oAddX('${o.id}',x.desc,x.valor)}"><option value="">+ Extra padrão…</option>${c.ex.map(x=>`<option value="${x.id}">${esc(x.desc)} · ${brl(x.valor)}</option>`).join('')}</select>`:''}</div><div class="rw" style="margin-top:12px"><span>Total de custos extras</span><b>${brl(k.ex)}</b></div>`;
else if(n===7)b=`<div class="ofg">${inp('luc','number','Margem de lucro (%)','min="0" step="1"')}${sel('modo','Lucro calculado sobre','<option value="margem"'+(o.modo==='margem'?' selected':'')+'>Preço (margem)</option><option value="markup"'+(o.modo==='markup'?' selected':'')+'>Custo (markup)</option>')}${inp('imp','number','Impostos sobre o valor (%)','min="0" step="0.1"')}</div><div class="rw"><span>Lucro (${o.luc||0}%)</span><b>${brl(k.lucro)}</b></div><div class="rw"><span>Impostos (${o.imp||0}%)</span><b>${brl(k.imp)}</b></div><h3 class="sec">Condições de pagamento</h3><div class="ofg">${inp('ent','number','Entrada (%)','min="0" max="100" step="1"')}${inp('parc','number','Nº de parcelas após a entrada','min="0" step="1"')}${inp('d1','date','Data da entrada')}</div><p class="more">Ao aprovar o negócio, essas condições geram as parcelas no financeiro do projeto.</p>`;
else{const ent=o.parc>0?k.fin*Number(o.ent||0)/100:k.fin,np=Math.max(0,Math.floor(Number(o.parc||0))),pt={};o.acts.forEach(a=>oKeys(o,a).forEach(key=>Object.entries((o.hh||{})[key]||{}).forEach(([nm,v])=>{pt[nm]=(pt[nm]||0)+Number(v||0)})));
b=`<div class="gv"><small>VALOR FINAL DO PROJETO</small><b>${brl(k.fin)}</b>${k.pm2?`<small>${brl(k.pm2)} por m²</small>`:''}</div><div class="vgr"><div class="tcard"><h3>Composição</h3><div class="rw"><span>Horas estimadas</span><b>${fh(k.hb)}</b></div><div class="rw"><span>× complexidade (×${String(k.cx).replace('.',',')})</span><b>${fh(k.ha)}</b></div><div class="rw"><span>Custo das horas</span><b>${brl(k.custoH)}</b></div><div class="rw"><span>Margem de segurança (${o.seg||0}%)</span><b>${brl(k.seg)}</b></div><div class="rw"><span>Custos extras</span><b>${brl(k.ex)}</b></div><div class="rw"><span>Custo total</span><b>${brl(k.custo)}</b></div><div class="rw"><span>Lucro (${o.luc||0}%)</span><b>${brl(k.lucro)}</b></div><div class="rw"><span>Impostos (${o.imp||0}%)</span><b>${brl(k.imp)}</b></div><div class="rw t"><span>Valor final</span><b>${brl(k.fin)}</b></div><div class="rw"><span>Valor efetivo por hora</span><b>${brl(k.pvh)}</b></div></div><div class="tcard"><h3>Pagamento</h3><div class="rw"><span>Entrada${o.parc>0?` (${o.ent||0}%)`:''}</span><b>${brl(ent)}</b></div>${np>0?`<div class="rw"><span>${np} parcela${np>1?'s':''} de</span><b>${brl((k.fin-ent)/np)}</b></div>`:''}<h3 style="margin-top:16px">Horas por pessoa</h3>${Object.entries(pt).filter(e=>e[1]>0).map(([nm,h])=>`<div class="rw"><span>${esc(nm)}</span><b>${fh(h)} · ${brl(h*rateOf(o,nm))}</b></div>`).join('')||'<p class="more">Nenhuma hora estimada ainda.</p>'}</div></div><div class="ofg" style="margin-top:16px">${sel('status','Status',opts(OST,o.status))}</div><label>Observações</label><textarea style="width:100%;min-height:70px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit" onchange="oSet('${o.id}','obs',this.value)">${esc(o.obs)}</textarea><p class="more">Ao marcar como Aprovado, abre o fechamento do negócio: novo projeto (com tarefas padrão, horas previstas e parcelas) ou aditivo num projeto ativo.</p>`}
return `<div class="top"><button class="lnk" style="margin:0" onclick="oc='';render()">← Orçamentos</button><div class="tools"><button class="btn ghost" onclick="oDup('${o.id}')">Duplicar</button><button class="btn ghost" onclick="oDel('${o.id}',this)">Excluir</button></div></div>
<div class="wz"><div class="wzn">${WZ.map((x,i)=>`<button class="${i===n?'on':''}" onclick="oStep('${o.id}',${i})"><span>${String(i+1).padStart(2,'0')}</span>${x[0]}${i<(o.ms||0)&&i!==n?'<em>✓</em>':''}</button>`).join('')}<div class="wzp"><small>VALOR FINAL ATUAL</small><b>${brl(k.fin)}</b>${k.pm2?`<small>${brl(k.pm2)} por m²</small>`:''}</div></div>
<div><p class="wze">Pergunta ${n+1} de ${WZ.length}</p><h2 class="wzt">${w[1]}</h2><p class="wzs">${w[2]}</p><div class="wzc">${b}</div><div class="wzf"><span>${n>0?`<button class="btn ghost" onclick="oStep('${o.id}',${n-1})">Voltar</button>`:''}</span><span>${n<WZ.length-1?`<button class="btn" onclick="oStep('${o.id}',${n+1})">Continuar</button>`:''}</span></div></div></div>`}

/* ===== controle mês a mês (escritório, pessoal e Du) ===== */
let lyr=String(new Date().getFullYear()),lmo=String(new Date().getMonth()+1).padStart(2,'0');
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const OCATB=['Aluguel','Softwares e assinaturas','Marketing','Contabilidade','Impostos','Equipe','Deslocamento','Materiais','Terceirizados','Outros'];
const ocats=()=>[...new Set([...OCATB,...db.fin.map(f=>f.cat).filter(c=>c&&!/^invest/i.test(String(c).trim()))])]; /* análise etapa 1: investimento é só do pessoal; categoria antiga com esse nome não é mais oferecida no escritório (lançamento existente não é apagado) */
const cnP=id=>(PS('conta').find(c=>c.id===id)||{}).nome||'';
const lYears=()=>{const cy=new Date().getFullYear(),y=new Set([String(cy),String(cy+1),lyr]);[...db.fin,...db.pessoal].forEach(x=>{const d=(x&&x.data)||'';if(/^\d{4}-/.test(d)&&+d.slice(0,4)<=cy+5)y.add(d.slice(0,4))});return [...y].filter(Boolean).sort()}; /* etapa 3: ano seguinte sempre selecionavel (exemplo dela: 2026/2027) */
const OFF={key:'o',note:'',
get:p=>{const l=db.fin.filter(f=>(f.data||'').startsWith(p)).map(f=>({id:f.id,desc:f.desc,valor:Number(f.valor||0),data:f.data,pago:!!f.pago,cat:f.cat||'',conta:f.conta||'',office:true,sub:[pn(f.pid),cn(f.cid)].filter(Boolean).join(' · '),fx:!!f.fx,des:f.tipo==='Custo'}));return {R:l.filter(x=>!x.des),D:l.filter(x=>x.des)}},
ed:it=>`openF('fin','${it.id}')`,tg:it=>`tg('fin','${it.id}','pago')`,
cats:p=>{const o={};db.fin.filter(f=>f.tipo==='Custo'&&(f.data||'').startsWith(p)).forEach(f=>{const c=f.cat||'Sem categoria';o[c]=(o[c]||0)+Number(f.valor||0)});return Object.entries(o).sort((a,z)=>z[1]-a[1])},
rc:()=>[],dc:()=>ocats(),und:()=>db.fin.filter(f=>f.tipo!=='Custo'&&!f.data).map(f=>({id:f.id,desc:f.desc,valor:Number(f.valor||0),pago:!!f.pago,sub:[pn(f.pid),cn(f.cid)].filter(Boolean).join(' · ')})),undNew:"openF('fin','',{tipo:'Extra'})",undDate:id=>`ed('fin','${id}','data',this.value)`};
function plan(W){const du=W==='Du',own=x=>x.dono||'Nath',mine=x=>own(x)===W||(du&&own(x)==='Nath'&&x.tipo!=='Receita'&&shr(x).Du>0);
return {key:du?'d':'n',note:du?'só a parte do Du':'só a sua parte',
get:p=>{const dr=PS('fin').filter(x=>!x.cartao&&(x.data||'').startsWith(p)&&mine(x)).map(x=>myS(x,W)).map(x=>({id:x.id,desc:x.desc,valor:Number(x.valor||0),tot:x.tot,data:x.data,pago:!!x.pago,cat:x.cat||'',conta:x.conta||'',cartao:x.cartao||'',dono:x.dono||'Nath',autoFat:!!x.autoFat,fatRef:x.fatRef||'',sub:cnP(x.conta),fx:!!x.fx,des:x.tipo!=='Receita'})),
ft=W==='Du'?[]:faturas().filter(f=>dueYm(f.c,f.iy).startsWith(p)&&f.sh[W]>0).map(f=>({id:f.id,desc:'Fatura '+f.c.nome,valor:f.sh[W],tot:f.tot,data:f.due,pago:isPF(f.id),cat:'Cartão',sub:'',fat:f,des:true})),l=[...dr,...ft];return {R:l.filter(x=>!x.des),D:l.filter(x=>x.des)}},
ed:it=>it.fat?`pst='fin';pfs='car';pcs='${it.fat.c.id}';render()`:`pfOpen('fin','${it.id}')`,tg:it=>it.fat?`pfTog('${it.id}')`:it.autoFat?`pfTog('${it.fatRef}')`:`tg('pessoal','${it.id}','pago')`,
cats:p=>{const o={};PS('fin').filter(x=>x.tipo!=='Receita'&&(x.data||'').startsWith(p)&&mine(x)).forEach(x=>{const v=shr(x)[W];if(v>0){const c=x.cat||'Sem categoria';o[c]=(o[c]||0)+v}});return Object.entries(o).sort((a,z)=>z[1]-a[1])},
rc:()=>pcats(true),dc:()=>pcats(false),und:()=>PS('fin').filter(x=>x.tipo==='Receita'&&!x.data&&own(x)===W).map(x=>({id:x.id,desc:x.desc,valor:Number(x.valor||0),pago:!!x.pago,sub:[x.cat,cnP(x.conta)].filter(Boolean).join(' · ')})),undNew:`pfOpen('fin','',{tipo:'Receita',data:''${du?",dono:'Du'":''}})`,undDate:id=>`ed('pessoal','${id}','data',this.value)`}}

/* ===== ícones minimalistas cinza por categoria + barra ano/meses ===== */
const CAT_ICONS=[
[/mercado|supermercado/,'<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 4h2l2.4 11h10.4l2-8H6"/>'],
[/transporte|deslocamento|combust|uber|carro/,'<path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M4 16h16v3h-2.5M4 19h2.5M9 19h6"/><circle cx="7.5" cy="16.5" r="1"/><circle cx="16.5" cy="16.5" r="1"/>'],
[/assinatura|software|streaming/,'<path d="M17 3l4 4-4 4"/><path d="M21 7H9a4 4 0 0 0-4 4v1"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h12a4 4 0 0 0 4-4v-1"/>'],
[/moradia|aluguel|casa|condominio/,'<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'],
[/contas da casa|luz|agua|energia|internet|telefone/,'<path d="M13 2L5 13h5l-1 9 8-11h-5z"/>'],
[/saude|farmacia|medico|plano/,'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>'],
[/lazer|cinema|show|jogo/,'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="10" r=".6"/><circle cx="15" cy="10" r=".6"/>'],
[/alimenta|restaurante|lanche/,'<path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 12v9"/><path d="M17 3c-1.7 1.5-2.5 4-2.5 6.5 0 2 1 3 2.5 3V21"/>'],
[/educa|curso|livro|escola/,'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>'],
[/compra|loja|vestuario|roupa/,'<path d="M6 8h12l1 12H5z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>'],
[/viagem|hotel|passagem/,'<path d="M3 12l18-7-5 7 5 7z"/><path d="M16 12H3"/>'],
[/presente|doa/,'<rect x="4" y="10" width="16" height="10"/><path d="M12 10v10M4 14h16"/><path d="M12 10a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 10a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>'],
[/marketing|publicidade|anuncio/,'<path d="M4 10v4l11 5V5z"/><path d="M15 8a4 4 0 0 1 0 8M7 14v5a2 2 0 0 0 4 0v-3.5"/>'],
[/contabilidade|contador/,'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>'],
[/imposto|taxa|tributo/,'<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/>'],
[/equipe|salario|folha/,'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><path d="M16 5.5a3.5 3.5 0 0 1 0 6M18.5 15.4c1.4.8 2.3 2.3 2.5 4.6"/>'],
[/material|insumo/,'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'],
[/terceiriz|servico|prestador/,'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 3-3h0a3 3 0 0 1 3 3v2M3 13h18"/>'],
[/pro-labore|retirada/,'<path d="M4 7a2 2 0 0 1 2-2h13v3"/><path d="M4 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>'],
[/lucro|dividendo|investimento/,'<path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-5 3 3 5-7"/>'],
[/renda extra|freela/,'<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 20h20"/>'],
[/cartao|fatura/,'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'],
[/receita|venda|honorario/,'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.1 0 1.3-1.3 2.2-3 2.2-1.3 0-2.4-.5-3-1.5"/>'],
];
function catIcon(cat){
  const n=String(cat||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const hit=CAT_ICONS.find(x=>x[0].test(n));
  const d=hit?hit[1]:'<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.3"/>';
  return `<svg class="cat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
/* ano em pílula única clicável + meses em pílulas (escritório e pessoal) */
function yearPill(sync){
  const ys=lYears();
  return `<select class="fin-pill fin-year on" aria-label="Ano (clique para selecionar)" title="Clique para selecionar o ano" onchange="lyr=this.value;${sync?"pmo=lyr+'-'+lmo;":''}render()">${ys.map(y=>`<option value="${y}"${y===lyr?' selected':''}>${y}</option>`).join('')}</select>`;
}
function monthPills(active,sync){
  return MESES.map((m,mi)=>{const v=String(mi+1).padStart(2,'0');
    return `<button class="fin-pill${active&&v===lmo?' on':''}" aria-label="${m}" title="${m}" onclick="lmo='${v}';${sync}render()">${m.slice(0,3)}</button>`}).join('');
}
function donut(es){const t=es.reduce((a,x)=>a+x[1],0);if(!(t>0))return '<p class="empty">Nenhuma despesa categorizada neste período.</p>';const r=54,C=2*Math.PI*r,col=i=>i<PAL.length?PAL[i]:'#949aa6';let off=0;
const sg=es.map(([n,v],i)=>{const l=v/t*C,e=`<circle r="${r}" cx="80" cy="80" fill="none" stroke="${col(i)}" stroke-width="26" stroke-dasharray="${l} ${C-l}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"/>`;off+=l;return e}).join('');
return `<div class="dnt"><svg viewBox="0 0 160 160" width="200" height="200" role="img" aria-label="Gastos por categoria">${sg}<text x="80" y="76" text-anchor="middle" font-size="10" fill="var(--muted)">Total</text><text x="80" y="92" text-anchor="middle" font-size="12" font-weight="600" fill="var(--ink)">${brl(t)}</text></svg><div class="dnl">${es.map(([n,v],i)=>`<div class="row"><span class="cat-lb"><i class="dot" style="background:${col(i)}"></i>${catIcon(n)}${esc(n)}</span><span><b>${brl(v)}</b> <small class="mu">${Math.round(v/t*100)}%</small></span></div>`).join('')}</div></div>`}
function lqSet(t){window._lq.t=t;['R','D'].forEach(x=>{const b=document.getElementById('lq'+x);if(b)b.classList.toggle('on',x===t)});const s=document.getElementById('lqc');if(s){const l=window._lq.c[t]||[];s.style.display=l.length?'':'none';s.innerHTML='<option value="">Categoria…</option>'+l.map(c=>`<option>${esc(c)}</option>`).join('')}}
function lancAdd(ctx){const g=i=>((document.getElementById(i)||{}).value||'').trim(),v=Number(g('lqv')),t=(window._lq||{}).t||'D',d=g('lqd')||iso(new Date()),ds=g('lqs'),cat=g('lqc');if(!ds||!(v>0)){toast('Informe descrição e valor.');return}
if(ctx==='o')db.fin.push({id:uid(),desc:ds,pid:'',cid:'',tipo:t==='R'?'Extra':'Custo',valor:v,data:d,forma:'',cat:t==='D'?cat:'',pago:false});
else db.pessoal.push(Object.assign({id:uid(),k:'fin',desc:ds,valor:v,data:d,tipo:t==='R'?'Receita':'Despesa',cat,conta:'',cartao:'',quem:'Nath',pago:false},ctx==='d'?{dono:'Du'}:{}));save();render()}
function lancView(A,bare){ /* etapa 3: bare = sem titulo/texto/selects proprios (financeiro unificado) */const ys=lYears();if(!ys.includes(lyr))lyr=ys[ys.length-1];if(lmo==='all')lmo=String(new Date().getMonth()+1).padStart(2,'0');const p=lyr+'-'+lmo,hoje=iso(new Date()),{R,D}=A.get(p),rcv=fsum(R.filter(x=>x.pago)),arc=fsum(R.filter(x=>!x.pago)),pg=fsum(D.filter(x=>x.pago)),apg=fsum(D.filter(x=>!x.pago)),tr=rcv+arc,td=pg+apg,sh=tr+td>0?tr/(tr+td)*100:50,dq=p.length===7&&p!==hoje.slice(0,7)?p+'-01':hoje;
window._lq={t:'D',c:{R:A.rc(),D:A.dc()}};
const ic=d=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`,
card=(t,tot,a,av,b,bv,i,bg,fg)=>`<div class="fcd"><span class="fci" style="background:${bg};color:${fg}">${ic(i)}</span><div class="fcx"><div class="fct"><small>${t}</small><b>${brl(tot)}</b></div><div class="fcs2"><div><small>${a}</small><span>${brl(av)}</span></div><div><small>${b}</small><span>${brl(bv)}</span></div></div></div></div>`,
row=it=>{const pers=!it.office&&!it.fat,rec=!it.des,cats=it.office?ocats():pcats(rec),ctas=(pers||it.fat)?PS('conta').filter(c=>(c.dono||'Nath')===(it.dono||'Nath')):[],propCat=it.fat?`<span class="ptag">Cartão</span>`:`<select class="prop" aria-label="Categoria" title="Categoria (clique para editar)" onchange="${it.office?`ed('fin','${it.id}','cat',this.value)`:`pfProp('${it.id}','cat',this.value)`}"><option value="">Sem categoria</option>${[...new Set([...cats,it.cat].filter(Boolean))].map(c=>`<option${c===it.cat?' selected':''}>${esc(c)}</option>`).join('')}</select>`,propConta=it.fat?`<select class="prop" aria-label="Conta de pagamento da fatura" title="Conta de pagamento da fatura (clique para selecionar)" onchange="fatConta('${it.fat.c.id}',this.value)"><option value="">Sem conta de pagamento</option>${ctas.map(c=>`<option value="${c.id}"${c.id===it.fat.c.conta?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`:it.office?`<select class="prop" aria-label="Conta do escritório" title="Conta do escritório (clique para editar)" onchange="ed('fin','${it.id}','conta',this.value)"><option value="">Sem conta</option>${(db.ectas||[]).map(c=>`<option value="${c.id}"${c.id===it.conta?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`:it.cartao?`<span class="ptag">${esc((PS('card').find(c=>c.id===it.cartao)||{}).nome||'Cartão')}</span>`:`<select class="prop" aria-label="Conta" title="Conta (clique para editar)" onchange="pfProp('${it.id}','conta',this.value)"><option value="">Sem conta</option>${ctas.map(c=>`<option value="${c.id}"${c.id===it.conta?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;return `<div class="lrw"><input type="checkbox" style="width:auto"${it.pago?' checked':''} onchange="${A.tg(it)}" aria-label="Pago"><div class="lrb"><div class="lrw-top"><b>${esc(it.desc)}${it.fx?' <span class="chip">fixa</span>':''}${it.fat||it.autoFat?' <span class="chip">cartão</span>':''}</b><span class="props"><span class="prop-wrap">${catIcon(it.cat||'Sem categoria')}${propCat}</span>${propConta}</span></div><small><span class="${!it.pago&&it.data<hoje?'late':''}">${fd(it.data)}</span>${it.office&&it.sub?' · '+esc(it.sub):''}</small></div><span class="lrv">${brl(it.valor)}${it.tot!==undefined&&Math.abs(it.tot-it.valor)>0.004?`<small>de ${brl(it.tot)}</small>`:''}</span>${it.office&&typeof pixBtnHtml==='function'?pixBtnHtml(db.fin.find(x=>x.id===it.id)):''}<button class="x" onclick="${A.ed(it)}" title="Editar" aria-label="Editar">✎</button></div>`},
col=(t,l,tot)=>`<div class="fcard" style="margin:0"><div class="tctop" style="justify-content:space-between;margin:0 0 4px"><h3 style="margin:0;font-size:16px">${t} <span class="cnt">${l.length}</span></h3><b>${brl(tot)}</b></div>${l.filter(x=>qm('fl',x.desc,x.cat,x.sub)).sort((a,z)=>(a.data||'').localeCompare(z.data||'')).map(row).join('')||'<p class="empty" style="padding:14px 0">Nada lançado neste período.</p>'}</div>`;
return `${bare?`<div class="tools" style="justify-content:flex-end;margin-bottom:2px">${sbar('fl','Buscar lançamento…')}</div>`:`<div class="top" style="align-items:flex-end"><div><p class="wze">Finanças</p><h2 class="fin-mes" style="margin:0">${MESES[+lmo-1]} ${lyr}</h2></div><div class="tools">${sbar('fl','Buscar lançamento…')}</div></div>`}
<div class="fcs">${card('Receitas',tr,'Recebido',rcv,'A receber',arc,'<path d="M12 19V5M5 12l7-7 7 7"/>','rgba(111,138,106,.2)','var(--ok)')}${card('Despesas',td,'Pago',pg,'A pagar',apg,'<path d="M12 5v14M19 12l-7 7-7-7"/>','rgba(164,73,61,.16)','var(--late)')}<div class="fcd"><span class="fci" style="background:var(--chip);color:var(--muted)">${ic('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>')}</span><div class="fcx"><div class="fct"><small>Resultado</small><b style="color:${tr-td<0?'var(--late)':'inherit'}">${brl(tr-td)}</b></div><div class="fbar"><i style="width:${sh}%;background:var(--ok)"></i><i style="flex:1;background:var(--late)"></i></div></div></div></div>
${(()=>{const u=A.und().filter(x=>!x.pago);return u.length?`<p class="more" style="margin:-6px 0 14px">${u.length} receita${u.length>1?'s':''} sem data prevista (${brl(fsum(u))}). Veja na Visão geral.</p>`:''})()}<div class="fcard"><div class="tctop" style="margin:0 0 12px;justify-content:space-between"><b>+ Novo lançamento</b><div class="tabs2" style="margin:0"><button id="lqR" onclick="lqSet('R')">↑ Receita</button><button id="lqD" class="on" onclick="lqSet('D')">↓ Despesa</button></div></div><div class="tctop" style="margin:0"><input id="lqd" type="date" class="ci" value="${dq}" aria-label="Data"><input id="lqs" class="ci" style="flex:2;min-width:180px" placeholder="Descrição (ex.: salário, mercado…)" onkeydown="if(event.key==='Enter')lancAdd('${A.key}')"><select id="lqc" class="ci" aria-label="Categoria"><option value="">Categoria…</option>${A.dc().map(c=>`<option>${esc(c)}</option>`).join('')}</select><input id="lqv" type="number" min="0" step="0.01" class="ci" style="width:130px" placeholder="Valor R$" onkeydown="if(event.key==='Enter')lancAdd('${A.key}')"><button class="btn" onclick="lancAdd('${A.key}')">Lançar</button></div><p class="more" style="margin-top:8px">Para conta, cartão, divisão ou outros detalhes, use o lançamento completo (✎ em um item, ou os botões da Visão geral).</p></div>
${A.key==='o'&&typeof pixLembretesHtml==='function'?pixLembretesHtml():''}<div class="vgr" style="align-items:start">${col('Receitas',R,tr)}${col('Despesas',D,td)}</div>
${A.key==='o'?'':`<div class="fcard" style="margin-top:18px"><h3 style="margin:0 0 14px">Gastos por categoria ${A.note?`<span class="cnt">${A.note}</span>`:''}</h3>${donut(A.cats(p))}</div>`}` } /* análise etapa 1: donut fora do financeiro do escritório; no pessoal continua */

/* ===== visão geral (resumo do ano) ===== */
const fIc=d=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function fCards(R,D){const rcv=fsum(R.filter(x=>x.pago)),arc=fsum(R.filter(x=>!x.pago)),pg=fsum(D.filter(x=>x.pago)),apg=fsum(D.filter(x=>!x.pago)),tr=rcv+arc,td=pg+apg,sh=tr+td>0?tr/(tr+td)*100:50,
card=(t,tot,a,av,b,bv,i,bg,fg)=>`<div class="fcd"><span class="fci" style="background:${bg};color:${fg}">${fIc(i)}</span><div class="fcx"><div class="fct"><small>${t}</small><b>${brl(tot)}</b></div><div class="fcs2"><div><small>${a}</small><span>${brl(av)}</span></div><div><small>${b}</small><span>${brl(bv)}</span></div></div></div></div>`;
return `<div class="fcs">${card('Receitas',tr,'Recebido',rcv,'A receber',arc,'<path d="M12 19V5M5 12l7-7 7 7"/>','rgba(111,138,106,.2)','var(--ok)')}${card('Despesas',td,'Pago',pg,'A pagar',apg,'<path d="M12 5v14M19 12l-7 7-7-7"/>','rgba(164,73,61,.16)','var(--late)')}<div class="fcd"><span class="fci" style="background:var(--chip);color:var(--muted)">${fIc('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>')}</span><div class="fcx"><div class="fct"><small>Resultado</small><b style="color:${tr-td<0?'var(--late)':'inherit'}">${brl(tr-td)}</b></div><div class="fbar"><i style="width:${sh}%;background:var(--ok)"></i><i style="flex:1;background:var(--late)"></i></div></div></div></div>`}
function ovView(A,contas,btns,bare){ /* etapa 3: bare = sem titulo/texto/select proprios */const ys=lYears();if(!ys.includes(lyr))lyr=ys[ys.length-1];const {R,D}=A.get(lyr),
ev=[...Array(12)].map((_,i)=>{const g=A.get(lyr+'-'+String(i+1).padStart(2,'0'));return {lb:MESES[i].slice(0,3),r:fsum(g.R),d:fsum(g.D)}}),mx=Math.max(1,...ev.map(e=>Math.max(e.r,e.d))),und=A.und(),pend=und.filter(x=>!x.pago);
const evo=`<div class="fcard" style="margin:0"><h3 style="margin:0 0 12px">Evolução anual <span class="cnt"><i class="dot" style="background:var(--ok)"></i>receitas <i class="dot" style="background:var(--late);margin-left:8px"></i>despesas</span></h3><div class="evo">${ev.map(e=>`<div class="evc" title="${e.lb}: receitas ${brl(e.r)} · despesas ${brl(e.d)}"><div class="evb"><span><em>${e.r?kf(e.r):''}</em><i style="height:${e.r/mx*100}%;background:var(--ok)"></i></span><span><em>${e.d?kf(e.d):''}</em><i style="height:${e.d/mx*100}%;background:var(--late)"></i></span></div><small>${e.lb}</small><small><b>${kf(e.r-e.d)}</b></small></div>`).join('')}</div></div>`;
const ctas=contas?`<div class="fcard" style="margin:0"><h3 style="margin:0 0 10px">Saldo das contas <button class="lnk" onclick="pfs='cta';render()">Gerenciar</button></h3>${contas.map(c=>`<div class="row"><span>${esc(c.nome)}</span><b style="color:${ctaSaldo(c)<0?'var(--late)':'inherit'}">${brl(ctaSaldo(c))}</b></div>`).join('')||'<p class="empty" style="padding:6px 0">Cadastre as contas para ver o saldo.</p>'}${contas.length?`<div class="row"><span><b>Total</b></span><b>${brl(contas.reduce((a,c)=>a+ctaSaldo(c),0))}</b></div>`:''}</div>`:'';
const row=it=>`<div class="lrw"><input type="checkbox" style="width:auto"${it.pago?' checked':''} onchange="${A.tg(it)}" aria-label="Recebido"><div class="lrb"><b>${esc(it.desc)}</b>${it.sub?`<small>${esc(it.sub)}</small>`:''}</div><span class="lrv">${brl(it.valor)}</span><input type="date" class="ci" style="width:140px" title="Definir a data prevista" aria-label="Definir data prevista" onchange="${A.undDate(it.id)}"><button class="x" onclick="${A.ed(it)}" title="Editar" aria-label="Editar">✎</button></div>`;
return `${bare?'':`<div class="top" style="align-items:flex-end"><div><p class="wze">Finanças</p><h2 class="fin-mes" style="margin:0">Visão geral de ${lyr}</h2></div><div class="tools" style="align-items:center">${btns||''}</div></div>`}${fCards(R,D)}<div class="${ctas?'vgr':''}" style="align-items:start">${ctas}${evo}</div>
<div class="fcard" style="margin-top:18px"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><div><h3 style="margin:0">Receitas sem data prevista</h3><small class="mu">Já fechadas, mas ainda sem data para receber.${pend.length?` A receber: <b>${brl(fsum(pend))}</b>`:''}</small></div><button class="btn" onclick="${A.undNew}">+ Nova</button></div>${und.map(row).join('')||'<p class="empty" style="padding:12px 0">Nenhuma receita sem data. Cadastre aqui um trabalho fechado que ainda não tem data para receber; quando souber, escolha a data na linha e ele passa para o Mês a mês.</p>'}</div>`}

/* ===== pagamentos a fornecedores ===== */
const fpL=pid=>db.fpag.filter(x=>x.pid===pid);
const fpT=c=>c.parc.reduce((a,x)=>a+(Number(x.v)||0),0),fpP=c=>c.parc.filter(x=>x.pago).reduce((a,x)=>a+(Number(x.v)||0),0);
const fpTiles=(t,p,a)=>`<div class="fpt"><div><div class="fph">Valor total contratado</div><div class="fpv g">${brl(t)}</div></div><div><div class="fph">Valor pago</div><div class="fpv v">${brl(p)}</div></div><div><div class="fph">Valor em aberto</div><div class="fpv r">${brl(a)}</div></div></div>`;
function fpSet(cid,xid,f,v){const c=db.fpag.find(y=>y.id===cid),x=c&&c.parc.find(z=>z.id===xid);if(x){x[f]=f==='v'?(Number(v)||0):v;if(f==='pago'&&c.quoteId&&typeof quoteSyncItensPago==='function')quoteSyncItensPago(c);save();render()}}
function fpAddP(cid){const c=db.fpag.find(y=>y.id===cid);if(c){const u=c.parc[c.parc.length-1];c.parc.push({id:uid(),v:0,d:u&&u.d?addM(u.d,1):'',pago:false});save();render()}}
function fpDelP(cid,xid){const c=db.fpag.find(y=>y.id===cid);if(c){c.parc=c.parc.filter(x=>x.id!==xid);save();render()}}
function fpDelC(id,btn){if(!sure(btn,'fpc'+id))return;db.fpag=db.fpag.filter(x=>x.id!==id);save();$('#dlg').close();render()}
function fpOpen(pid,id){const c=id?db.fpag.find(x=>x.id===id):null,fo=db.forn.slice().sort((a,b)=>a.nome.localeCompare(b.nome));
$('#frm').innerHTML=`<h2>${c?'Editar':'Nova'} compra fechada</h2><label>Fornecedor</label><select name="forn"><option value="">Escolha…</option>${fo.map(f=>`<option value="${f.id}"${c&&c.forn===f.id?' selected':''}>${esc(f.nome)}</option>`).join('')}</select>${c?'':'<label>Ou digite um fornecedor novo</label><input name="fnew" placeholder="Nome (é adicionado ao cadastro de fornecedores)">'}<label>O que foi comprado</label><input name="desc" value="${esc(c?c.desc:'')}" placeholder="Ex.: Marcenaria da cozinha">${c?'':'<label>Valor total (R$)</label><input name="total" type="number" min="0" step="0.01"><label>Nº de parcelas</label><input name="n" type="number" min="1" step="1" value="1"><label>Vencimento da 1ª parcela (as demais seguem mês a mês)</label><input name="d1" type="date">'}<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="vis" style="width:auto"${!c||c.vis!==false?' checked':''}> Mostrar no portal do cliente</label><div class="acts"><span>${c?`<button type="button" class="btn ghost" onclick="fpDelC('${c.id}',this)">Excluir</button>`:''}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData($('#frm'))),vis='vis' in d;let fid=d.forn;
if(!fid&&(d.fnew||'').trim()){const f={id:uid(),nome:d.fnew.trim(),cat:'Outros',contato:'',tel:'',email:'',site:'',cidade:'',obs:''};db.forn.push(f);fid=f.id}
if(!fid){toast('Escolha ou digite o fornecedor.');return}
if(c){c.forn=fid;c.desc=d.desc||'';c.vis=vis}
else{const tot=Number(d.total)||0,n=Math.max(1,Math.floor(Number(d.n)||1));if(!(tot>0)){toast('Informe o valor total.');return}const cents=Math.round(tot*100),bs=Math.floor(cents/n),[y,m,dd]=(d.d1||'').split('-').map(Number);
db.fpag.push({id:uid(),pid,forn:fid,desc:d.desc||'',vis,parc:[...Array(n)].map((_,i)=>({id:uid(),v:(i===n-1?cents-bs*(n-1):bs)/100,d:d.d1?iso(new Date(y,m-1+i,Math.min(dd,new Date(y,m+i,0).getDate()))):'',pago:false}))})}
save();$('#dlg').close();render()};
$('#dlg').className='';$('#dlg').showModal()}
function fpMeses(l){const hoje=iso(new Date()),g={};l.forEach(c=>c.parc.forEach((x,i)=>{const k=(x.d||'').slice(0,7)||'—';(g[k]=g[k]||[]).push({c,x,i,n:c.parc.length})}));
return Object.keys(g).sort((a,b)=>a==='—'?1:b==='—'?-1:a.localeCompare(b)).map(k=>{const L=g[k].sort((a,b)=>(a.x.d||'').localeCompare(b.x.d||'')),ab=L.filter(o=>!o.x.pago).reduce((a,o)=>a+(Number(o.x.v)||0),0),tt=L.reduce((a,o)=>a+(Number(o.x.v)||0),0);
return `<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 6px"><h3 style="margin:0;text-transform:capitalize">${k==='—'?'Sem data definida':MESES[+k.slice(5,7)-1]+' '+k.slice(0,4)}</h3><span>${ab>0?`A pagar <b>${brl(ab)}</b>`:'<span class="mu">Tudo pago</span>'}<span class="mu"> · total ${brl(tt)}</span></span></div>${L.map(o=>`<div class="lrw"><div class="lrb"><b>${esc(fname(o.c.forn))}</b><small>${esc(o.c.desc)}${o.c.desc?' · ':''}parcela ${o.i+1}/${o.n}${o.x.d?' · vence '+fd(o.x.d):''}</small></div><span class="pill" style="background:${o.x.pago?'rgba(111,138,106,.28)':(o.x.d&&o.x.d<hoje?'rgba(164,73,61,.2)':'var(--chip)')};color:var(--ink);margin:0">${o.x.pago?'Pago':(o.x.d&&o.x.d<hoje?'Atrasada':'Em aberto')}</span><span class="lrv">${brl(o.x.v)}</span></div>`).join('')}</div>`}).join('')}
function fpPorForn(l){const by={};l.forEach(c=>{const o=by[c.forn]=by[c.forn]||{t:0,p:0,n:0,tn:0,nx:''};c.parc.forEach(x=>{o.t+=Number(x.v)||0;o.tn++;if(x.pago)o.p+=Number(x.v)||0;else{o.n++;if(x.d&&(!o.nx||x.d<o.nx))o.nx=x.d}})});
const e=Object.entries(by);return e.length?`<div class="tw"><table class="fpx"><tr><th>Fornecedor</th><th>Valor total</th><th>Valor pago</th><th>Valor em aberto</th><th>Parcelas em aberto</th></tr>${e.map(([f,o])=>`<tr><td><b>${esc(fname(f))}</b></td><td>${brl(o.t)}</td><td>${brl(o.p)}</td><td>${brl(o.t-o.p)}</td><td>${o.n} de ${o.tn}${o.nx?' · próxima '+fdS(o.nx):''}</td></tr>`).join('')}</table></div>`:''}
/* Fluxo orcamento cobre itens (27/12/2026, aprovado por ela):
   ao inserir o orcamento ela seleciona quais itens da lista ele
   cobre (ambiente/categoria inteira de uma vez). Ao aprovar, o
   fornecedor escolhido preenche automatico nesses itens e o status
   vira Aprovado. Pagamentos puxa o VALOR DO ORCAMENTO aprovado
   (fechamento quoteId), nao soma item a item dos cobertos. Item sem
   orcamento aprovado, com fornecedor escolhido, continua entrando
   pelo pedido (compra solta). Orcamento antigo sem itens
   selecionados que ja estava representado na lista (mesmo
   fornecedor/valor/descricao) trata aqueles itens como cobertos,
   pra nao duplicar na troca de fonte. */
const fpNorm=s=>typeof cpNorm==='function'?cpNorm(s):String(s||'').toLowerCase().trim();
function fpQuoteNaLista(q){
  if(!q||!q.pid||typeof cpFechado!=='function')return null;
  const itens=(db.compras||[]).filter(x=>x.pid===q.pid&&cpFechado(x));
  if(Array.isArray(q.itens)&&q.itens.length){const sel=itens.filter(x=>q.itens.includes(x.id));if(sel.length)return{items:sel,motivo:'itens selecionados'}}
  if(q.compraId){const x=itens.find(z=>z.id===q.compraId);if(x)return{items:[x],motivo:'vinculado'}}
  const fornDe=x=>(x.q[x.esc]||{}).f||'';
  const mesmoForn=q.forn?itens.filter(x=>fornDe(x)===q.forn):[];
  const valor=Number(q.valor)||0;
  const fecha=v=>valor>0&&Math.abs(v-valor)<=0.01;
  const desc=fpNorm([q.cat,q.desc].filter(Boolean).join(' '));
  const bateDesc=x=>{const alvo=fpNorm([x.cat,x.item,x.spec].filter(Boolean).join(' '));
    if(!desc||!alvo)return false;
    const toks=t=>t.split(' ').filter(w=>w.length>3);
    const dt=toks(desc),at=toks(alvo);
    return dt.length&&dt.filter(w=>at.includes(w)).length>=Math.min(2,dt.length)};
  if(mesmoForn.length&&fecha(mesmoForn.reduce((a,x)=>a+cpTot(x),0)))
    return{items:mesmoForn,motivo:'pedido do fornecedor fecha o valor'};
  const unico=mesmoForn.find(x=>fecha(cpTot(x))&&(bateDesc(x)||!desc||fpNorm(q.cat)===fpNorm(x.cat)));
  if(unico)return{items:[unico],motivo:'item e valor iguais'};
  const porDesc=mesmoForn.find(x=>bateDesc(x));
  if(porDesc)return{items:[porDesc],motivo:'descricao igual'};
  const semForn=itens.find(x=>fecha(cpTot(x))&&bateDesc(x));
  if(semForn)return{items:[semForn],motivo:'item e valor iguais'};
  return null;
}
/* Itens cobertos por orcamento aprovado: nao somam no pedido. */
function fpCobertos(pid){
  const cob=new Set();
  (db.quotes||[]).filter(q=>q.pid===pid&&q.status==='Aprovado').forEach(q=>{
    if(Array.isArray(q.itens)&&q.itens.length){q.itens.forEach(id=>cob.add(id));return}
    const rep=fpQuoteNaLista(q);
    if(rep)rep.items.forEach(x=>{if(!cob.has(x.id))cob.add(x.id)});
  });
  return cob;
}
function quoteItensDe(q){
  if(!q||!Array.isArray(q.itens))return[];
  return (db.compras||[]).filter(x=>x.pid===q.pid&&q.itens.includes(x.id));
}
/* Ajusta o total do fechamento pro valor do orcamento preservando
   parcelas pagas: a diferenca vai pras parcelas em aberto (ultima
   absorve o resto); tudo pago e valor maior cria parcela da
   diferenca, valor menor reduz da ultima pra primeira. */
function quoteAjustaTotal(c,total){
  const alvo=Math.round((Number(total)||0)*100);
  c.parc=Array.isArray(c.parc)&&c.parc.length?c.parc:[{id:uid(),v:0,d:'',pago:false}];
  let atual=c.parc.reduce((a,x)=>a+Math.round((Number(x.v)||0)*100),0);
  let dif=alvo-atual;
  if(!dif)return c;
  if(dif>0){
    const abertas=c.parc.filter(x=>!x.pago);
    if(abertas.length)abertas[abertas.length-1].v=(Math.round((Number(abertas[abertas.length-1].v)||0)*100)+dif)/100;
    else c.parc.push({id:uid(),v:dif/100,d:'',pago:false});
  }else{
    let falta=-dif;
    for(let i=c.parc.length-1;i>=0&&falta>0;i--){
      const v=Math.round((Number(c.parc[i].v)||0)*100),tira=Math.min(v,falta);
      c.parc[i].v=(v-tira)/100;falta-=tira;
    }
    c.parc=c.parc.filter(x=>Math.round((Number(x.v)||0)*100)>0||x.pago);
    if(!c.parc.length)c.parc=[{id:uid(),v:0,d:'',pago:false}];
  }
  return c;
}
/* Aprovar: preenche fornecedor escolhido + status Aprovado nos
   itens cobertos e cria/atualiza o fechamento com o valor do
   orcamento, que e o que entra em Pagamentos. Item coberto por
   outro orcamento aprovado sai dele, pra nao pagar duas vezes. */
function quoteFechamento(q){
  if(!q||!q.pid)return null;
  db.fpag=db.fpag||[];
  q.itens=Array.isArray(q.itens)?[...new Set(q.itens)]:[];
  const itens=quoteItensDe(q);
  q.itens=itens.map(x=>x.id);
  let tirou=0;
  (db.quotes||[]).forEach(o=>{
    if(o.id!==q.id&&o.status==='Aprovado'&&Array.isArray(o.itens)){
      const antes=o.itens.length;
      o.itens=o.itens.filter(id=>!q.itens.includes(id));
      tirou+=antes-o.itens.length;
    }
  });
  itens.forEach(x=>{
    x.q=Array.isArray(x.q)&&x.q.length?x.q:[{f:'',v:''},{f:'',v:''},{f:'',v:''}];
    if(q.forn){
      let i=x.q.findIndex(z=>z&&z.f===q.forn);
      if(i<0){i=x.q.findIndex(z=>!z||(!z.f&&!(Number(z.v)>0)));if(i<0)i=x.esc>=0?x.esc:0;x.q[i]={f:q.forn,v:(x.q[i]&&x.q[i].v)||''}}
      x.esc=i;
    }
    x.quoteId=q.id;
    if(x.status!=='Pago')x.status='Aprovado';
  });
  let c=db.fpag.find(z=>z.quoteId===q.id);
  if(!c){
    c={id:uid(),pid:q.pid,forn:q.forn||'',quoteId:q.id,vis:true,
      desc:[q.cat,q.desc].filter(Boolean).join(' · ')||'Orçamento aprovado',
      parc:[{id:uid(),v:Number(q.valor)||0,d:'',pago:false}]};
    db.fpag.push(c);
  }else{
    c.pid=q.pid;c.forn=q.forn||c.forn||'';
    c.desc=[q.cat,q.desc].filter(Boolean).join(' · ')||c.desc||'Orçamento aprovado';
    quoteAjustaTotal(c,q.valor);
  }
  if(typeof toast==='function')toast('Orçamento aprovado: '+(itens.length?itens.length+' ite'+(itens.length===1?'m':'ns')+' da lista com fornecedor preenchido e ':'')+'valor entra em Pagamentos pelo orçamento, sem duplicar.'+(tirou?' Item que estava em outro orçamento aprovado saiu dele.':''));
  return c;
}
/* Desaprovar/recusar: fechamento sem parcela paga sai; itens
   cobertos voltam pra Em aberto (Pago fica). Com parcela paga o
   fechamento fica, pra nao apagar pagamento ja feito. */
function quoteDesaprovar(q){
  if(!q)return;
  const c=(db.fpag||[]).find(z=>z.quoteId===q.id);
  const temPago=c&&c.parc.some(x=>x.pago&&(Number(x.v)||0)>0);
  if(c&&!temPago)db.fpag=db.fpag.filter(z=>z.id!==c.id);
  quoteItensDe(q).forEach(x=>{
    if(x.quoteId===q.id){delete x.quoteId;if(x.status==='Aprovado')x.status='Em aberto'}
  });
  if(typeof toast==='function')toast(temPago?'Orçamento saiu de aprovado, mas o fechamento ficou em Pagamentos porque já tem parcela paga.':'Orçamento saiu de aprovado: fechamento removido de Pagamentos e itens voltaram pra Em aberto.');
}
/* Editar orcamento aprovado (itens/fornecedor/valor): reaplica.
   Item que saiu da selecao desvincula e volta pra Em aberto. */
function quoteSyncAprovado(q,itensAntigos){
  if(!q||q.status!=='Aprovado')return null;
  const novos=Array.isArray(q.itens)?q.itens:[];
  (itensAntigos||[]).filter(id=>!novos.includes(id)).forEach(id=>{
    const x=(db.compras||[]).find(z=>z.id===id);
    if(x&&x.quoteId===q.id){delete x.quoteId;if(x.status==='Aprovado')x.status='Em aberto'}
  });
  return quoteFechamento(q);
}
function quoteSyncItensPago(c){
  const q=(db.quotes||[]).find(z=>z.id===c.quoteId);if(!q)return;
  const itens=quoteItensDe(q);if(!itens.length)return;
  const tudo=c.parc.length&&c.parc.every(x=>x.pago);
  itens.forEach(x=>{if(tudo)x.status='Pago';else if(x.status==='Pago')x.status='Aprovado'});
}
function quoteFechamentoBtn(id){const q=db.quotes.find(x=>x.id===id);if(q){quoteFechamento(q);save();render()}}

/* Selecao de itens cobertos no formulario do orcamento: marcar
   ambiente ou categoria inteira de uma vez, ou item a item. */
let quoteSelTmp=null;
function quoteItemsHtml(pid,sel,quoteId){
  const itens=(db.compras||[]).filter(x=>x.pid===pid);
  if(!pid)return '<label>Itens da lista que este orçamento cobre</label><p class="more">Escolha o projeto primeiro pra selecionar os itens.</p>';
  if(!itens.length)return '<label>Itens da lista que este orçamento cobre</label><p class="more">Este projeto ainda não tem itens na lista de compras. Sem selecionar nada, o orçamento aprovado entra em Pagamentos pelo valor dele, como serviço fechado fora da lista.</p>';
  const selSet=new Set(sel||[]);
  const ambDe=x=>(x.amb&&fpNorm(x.amb)!=='geral')?x.amb:'Geral';
  const ambs=[...new Set(itens.map(ambDe))].sort((a,b)=>a==='Geral'?-1:b==='Geral'?1:a.localeCompare(b));
  const cats=[...new Set(itens.map(x=>x.cat||'Outros'))].sort((a,b)=>a.localeCompare(b));
  const grupo=(kind,val,n)=>`<label style="display:inline-flex;gap:6px;align-items:center;margin:0 14px 6px 0;color:var(--ink)"><input type="checkbox" class="qgrp" data-kind="${kind}" data-val="${esc(val)}" style="width:auto" onchange="quoteItemsGrupo(this)"> ${esc(val)} <span class="mu">(${n})</span></label>`;
  const cobertoOutro=x=>(db.quotes||[]).find(o=>o.id!==quoteId&&o.pid===pid&&o.status==='Aprovado'&&Array.isArray(o.itens)&&o.itens.includes(x.id));
  const linha=x=>{const outro=cobertoOutro(x),q=typeof cpQesc==='function'?cpQesc(x):null;
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:0;padding:6px 0;border-bottom:1px solid var(--line);color:var(--ink)"><input type="checkbox" name="qitens" value="${esc(x.id)}" data-amb="${esc(ambDe(x))}" data-cat="${esc(x.cat||'Outros')}" style="width:auto;margin-top:3px"${selSet.has(x.id)?' checked':''} onchange="quoteItemsConta()"><span style="flex:1"><b>${esc(x.item||'Item sem nome')}</b> <span class="mu">${esc(x.cat||'Outros')} · ${esc(ambDe(x))} · ${esc(x.qtd==null?1:x.qtd)} ${esc(x.und||'un')}${x.status?' · '+esc(x.status):''}${q&&q.f?' · '+esc(fname(q.f)):''}${q&&Number(q.v)>0?' '+brl(cpTot(x)):''}</span>${x.spec?`<small class="mu" style="display:block">${esc(String(x.spec).replace(/\n+/g,' · '))}</small>`:''}${outro?`<small style="display:block;color:var(--late)">Já coberto por outro orçamento aprovado${outro.desc?' ('+esc(outro.desc)+')':''}: aprovar este tira o item de lá.</small>`:''}</span></label>`};
  return `<label>Itens da lista que este orçamento cobre <span class="mu" id="qitens-n">${selSet.size} selecionado${selSet.size===1?'':'s'}</span></label>
  <p class="more" style="margin:0 0 8px">Marca o ambiente ou a categoria inteira de uma vez, ou item a item. Ao aprovar, o fornecedor preenche nesses itens e Pagamentos puxa o valor do orçamento, sem somar os itens de novo.</p>
  <div><b>Ambiente</b><div>${ambs.map(a=>grupo('amb',a,itens.filter(x=>ambDe(x)===a).length)).join('')}</div></div>
  <div><b>Categoria</b><div>${cats.map(c=>grupo('cat',c,itens.filter(x=>(x.cat||'Outros')===c).length)).join('')}</div></div>
  <div style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px">${ambs.map(a=>`<div class="mu" style="margin-top:8px;text-transform:uppercase;font-size:11px;letter-spacing:.06em">${esc(a)}</div>${itens.filter(x=>ambDe(x)===a).map(linha).join('')}`).join('')}</div>`;
}
function quoteItemsConta(){
  const boxes=[...document.querySelectorAll('#frm input[name=qitens]')];
  const n=boxes.filter(b=>b.checked).length,el=document.getElementById('qitens-n');
  if(el)el.textContent=n+' selecionado'+(n===1?'':'s');
  document.querySelectorAll('#frm input.qgrp').forEach(g=>{
    const alvo=boxes.filter(b=>b.dataset[g.dataset.kind]===g.dataset.val);
    g.checked=alvo.length>0&&alvo.every(b=>b.checked);
    g.indeterminate=alvo.some(b=>b.checked)&&!g.checked;
  });
}
function quoteItemsGrupo(g){
  document.querySelectorAll('#frm input[name=qitens]').forEach(b=>{
    if(b.dataset[g.dataset.kind]===g.dataset.val)b.checked=g.checked;
  });
  quoteItemsConta();
}
function quoteItemsRefresh(pid){
  const box=document.getElementById('qitens-box');if(!box)return;
  const atual=[...document.querySelectorAll('#frm input[name=qitens]:checked')].map(b=>b.value);
  quoteSelTmp=[...new Set([...(quoteSelTmp||[]),...atual])];
  box.innerHTML=quoteItemsHtml(pid,quoteSelTmp,box.dataset.qid||'');
  quoteItemsConta();
}
/* Pedido por fornecedor (27/12/2026): item com fornecedor escolhido
   (cadastrado ou avulso so do projeto) soma no pedido daquele
   fornecedor. Entrada e parcelas sao do pedido inteiro, configuradas
   aqui na aba de pagamentos, nao item por item. O plano fica no
   projeto (p.fpPedidos[chave do fornecedor]) e as parcelas sao
   geradas do total atual: item novo/valor mudado reajusta as
   parcelas preservando as pagas pela posicao. Plano antigo que
   estava dentro do item (parcPlan/parc) migra na primeira leitura. */
function fpPedidos(pid){
  const by={};
  const cobertos=fpCobertos(pid);
  (db.compras||[]).filter(x=>x.pid===pid&&typeof cpFechado==='function'&&cpFechado(x)&&!cobertos.has(x.id)).forEach(x=>{
    const k=(x.q[x.esc]||{}).f||'';
    const g=by[k]=by[k]||{forn:k,items:[],total:0};
    g.items.push(x);g.total+=cpTot(x);
  });
  return Object.values(by).sort((a,b)=>(fname(a.forn)||'').localeCompare(fname(b.forn)||''));
}
function fpPedidoPlan(p,g){
  p.fpPedidos=p.fpPedidos||{};
  let plan=p.fpPedidos[g.forn];
  if(!plan){
    plan={entrada:0,n:0,d1:'',vis:true};
    const antigo=g.items.find(x=>x.parcPlan&&(Number(x.parcPlan.entrada)>0||Number(x.parcPlan.n)>0||x.parcPlan.d1));
    if(antigo){plan.entrada=Number(antigo.parcPlan.entrada)||0;plan.n=Math.max(0,Math.floor(Number(antigo.parcPlan.n)||0));plan.d1=antigo.parcPlan.d1||'';plan.vis=antigo.parcPlan.vis!==false}
    const pagoAntigo=g.items.reduce((a,x)=>a+(Array.isArray(x.parc)?x.parc.filter(z=>z.pago).reduce((b,z)=>b+(Number(z.v)||0),0):0),0);
    if(pagoAntigo>0)plan.pagoValor=Math.round(pagoAntigo*100)/100;
    else if(g.items.length&&g.items.every(x=>x.status==='Pago'))plan.pagoValor=Math.round(g.total*100)/100;
    p.fpPedidos[g.forn]=plan;
  }
  return plan;
}
function fpPedidoParc(plan,total){
  const tot=Math.round(total*100);
  const ent=Math.min(tot,Math.max(0,Math.round((Number(plan.entrada)||0)*100)));
  const n=Math.max(0,Math.floor(Number(plan.n)||0)),d1=plan.d1||'';
  const out=[];
  if(ent>0)out.push({rot:'Entrada',v:ent/100,d:d1});
  const rest=tot-ent;
  if(rest>0){
    if(n>0){const bs=Math.floor(rest/n);for(let k=0;k<n;k++)out.push({rot:(k+1)+'/'+n,v:(k===n-1?rest-bs*(n-1):bs)/100,d:d1?addM(d1,(ent>0?1:0)+k):''})}
    else out.push({rot:'À vista',v:rest/100,d:d1});
  }
  let acc=0;
  out.forEach((par,i)=>{
    acc+=Math.round(par.v*100);
    par.pago=Array.isArray(plan.pagos)?!!plan.pagos[i]:(Number(plan.pagoValor)>0&&acc<=Math.round(Number(plan.pagoValor)*100)+1);
  });
  plan.pagos=out.map(par=>par.pago);
  return out;
}
function fpPedidoSet(pid,key,f,v){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const g=fpPedidos(pid).find(z=>z.forn===key);if(!g)return;
  const plan=fpPedidoPlan(p,g);
  fpPedidoParc(plan,g.total); /* fixa pagas por posicao antes de mudar */
  if(f==='entrada')plan.entrada=Math.max(0,Number(v)||0);
  else if(f==='n')plan.n=Math.max(0,Math.floor(Number(v)||0));
  else if(f==='d1')plan.d1=v||'';
  else if(f==='vis')plan.vis=!!v;
  save();render();
}
function fpPedidoPago(pid,key,idx,on){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const g=fpPedidos(pid).find(z=>z.forn===key);if(!g)return;
  const plan=fpPedidoPlan(p,g),parc=fpPedidoParc(plan,g.total);
  if(!parc[idx])return;
  plan.pagos[idx]=!!on;delete plan.pagoValor;
  const tudo=parc.length&&plan.pagos.every(Boolean);
  g.items.forEach(x=>{if(tudo)x.status='Pago';else if(x.status==='Pago')x.status='Aprovado'});
  save();render();
}
/* status Pago marcado no item reflete no pedido do fornecedor */
function fpPedidoPagoItem(x,status){
  const cobQ=(db.quotes||[]).find(z=>z.pid===x.pid&&z.status==='Aprovado'&&Array.isArray(z.itens)&&z.itens.includes(x.id));
  if(cobQ){const c=(db.fpag||[]).find(z=>z.quoteId===cobQ.id),itens=quoteItensDe(cobQ);
    if(c&&itens.length){if(itens.every(z=>z.status==='Pago'))c.parc.forEach(par=>par.pago=true);
      else if(c.parc.length&&c.parc.every(par=>par.pago))c.parc[c.parc.length-1].pago=false}
    return}
  const q=typeof cpQesc==='function'?cpQesc(x):null;
  if(!q||!(Number(q.v)>0))return;
  const p=db.projects.find(z=>z.id===x.pid);if(!p)return;
  const g=fpPedidos(x.pid).find(z=>z.forn===(q.f||''));if(!g)return;
  const plan=fpPedidoPlan(p,g),parc=fpPedidoParc(plan,g.total);
  if(status==='Pago')plan.pagos=parc.map(()=>true);
  else if(parc.length&&plan.pagos.every(Boolean))plan.pagos[parc.length-1]=false;
  delete plan.pagoValor;
}
function fpFluxo(pid,portal){
  const out=[];
  const p=db.projects.find(x=>x.id===pid);
  if(p)fpPedidos(pid).forEach(g=>{
    const plan=fpPedidoPlan(p,g);
    if(portal&&plan.vis===false)return;
    fpPedidoParc(plan,g.total).forEach((par,i)=>out.push({fonte:'pedido',cid:pid,pkey:g.forn,pidx:i,forn:g.forn,
      desc:'Pedido · '+g.items.map(x=>x.item||'Item').join(', '),rot:par.rot,v:par.v,d:par.d||'',pago:!!par.pago}));
  });
  const legados=fpL(pid).filter(c=>(!portal||c.vis!==false)&&!(c.quoteId&&!(db.quotes||[]).some(q=>q.id===c.quoteId&&q.status==='Aprovado')));
  legados.forEach(c=>c.parc.forEach((par,i)=>out.push({fonte:'antigo',cid:c.id,parcId:par.id,forn:c.forn,desc:c.desc||'Compra fechada',rot:(i+1)+'/'+c.parc.length,v:Number(par.v)||0,d:par.d||'',pago:!!par.pago,quoteId:c.quoteId||''})));
  (db.quotes||[]).filter(q=>q.pid===pid&&q.status==='Aprovado'&&!(db.fpag||[]).some(c=>c.quoteId===q.id))
    .forEach(q=>out.push({fonte:'orcamento',cid:q.id,parcId:'',forn:q.forn||'',desc:[q.cat,q.desc].filter(Boolean).join(' · ')||'Orçamento aprovado',rot:'À vista',v:Number(q.valor)||0,d:'',pago:false}));
  return out.sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999'));
}
function fpFluxoMeses(l,ed){
  const hoje=iso(new Date()),g={};
  l.forEach(o=>{const k=(o.d||'').slice(0,7)||'—';(g[k]=g[k]||[]).push(o)});
  return Object.keys(g).sort((a,b)=>a==='—'?1:b==='—'?-1:a.localeCompare(b)).map(k=>{
    const L=g[k],ab=L.filter(o=>!o.pago).reduce((a,o)=>a+o.v,0),tt=L.reduce((a,o)=>a+o.v,0);
    return `<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 6px"><h3 style="margin:0;text-transform:capitalize">${k==='—'?'Sem data definida':MESES[+k.slice(5,7)-1]+' '+k.slice(0,4)}</h3><span>${ab>0?`A pagar <b>${brl(ab)}</b>`:'<span class="mu">Tudo pago</span>'}<span class="mu"> · total ${brl(tt)}</span></span></div>${L.map(o=>{
      const chk=ed&&o.fonte==='pedido'?`<input type="checkbox" style="width:auto" ${o.pago?'checked':''} onchange="fpPedidoPago('${o.cid}','${esc(o.pkey)}',${o.pidx},this.checked)" aria-label="Parcela paga"> `
        :ed&&o.fonte==='antigo'?`<input type="checkbox" style="width:auto" ${o.pago?'checked':''} onchange="fpSet('${o.cid}','${o.parcId}','pago',this.checked)" aria-label="Parcela paga"> `:'';
      return `<div class="lrw"><div class="lrb"><b>${chk}${esc(fname(o.forn)||'Fornecedor a definir')}</b><small>${esc(o.desc)} · ${esc(o.rot)}${o.d?' · vence '+fd(o.d):''}${o.fonte==='antigo'?' · cadastro antigo':o.fonte==='orcamento'?' · orçamento aprovado':''}</small></div><span class="pill" style="background:${o.pago?'rgba(111,138,106,.28)':(o.d&&o.d<hoje?'rgba(164,73,61,.2)':'var(--chip)')};color:var(--ink);margin:0">${o.pago?'Pago':(o.d&&o.d<hoje?'Atrasada':'Em aberto')}</span><span class="lrv">${brl(o.v)}</span></div>`}).join('')}</div>`;
  }).join('');
}
function fpFluxoPorForn(l){
  const by={};
  l.forEach(o=>{const k=o.forn||'';const b=by[k]=by[k]||{t:0,p:0,n:0,tn:0,nx:''};b.t+=o.v;b.tn++;if(o.pago)b.p+=o.v;else{b.n++;if(o.d&&(!b.nx||o.d<b.nx))b.nx=o.d}});
  const e=Object.entries(by);
  return e.length?`<div class="tw"><table class="fpx"><tr><th>Fornecedor</th><th>Valor total</th><th>Valor pago</th><th>Valor em aberto</th><th>Parcelas em aberto</th></tr>${e.map(([f,o])=>`<tr><td><b>${esc(fname(f)||'Fornecedor a definir')}</b></td><td>${brl(o.t)}</td><td>${brl(o.p)}</td><td>${brl(o.t-o.p)}</td><td>${o.n} de ${o.tn}${o.nx?' · próxima '+fdS(o.nx):''}</td></tr>`).join('')}</table></div>`:'';
}
function fpgHtml(p){
  const l=fpFluxo(p.id,false),t=l.reduce((a,o)=>a+o.v,0),pg=l.filter(o=>o.pago).reduce((a,o)=>a+o.v,0);
  const antigos=fpL(p.id),pedidos=fpPedidos(p.id);
  const pedidoCard=g=>{
    const plan=fpPedidoPlan(p,g),parc=fpPedidoParc(plan,g.total),pago=parc.filter(z=>z.pago).reduce((a,z)=>a+z.v,0);
    const k=esc(g.forn).replace(/'/g,"\\'");
    return `<div class="tcard fpped"><div class="tctop" style="justify-content:space-between;margin:0">
      <div><b>${esc(fname(g.forn)||'Fornecedor a definir')}</b> <span class="mu">pedido · ${g.items.length} ite${g.items.length===1?'m':'ns'} da lista de compras</span>
      <small class="mu" style="display:block">${g.items.map(x=>esc(x.item||'Item')+' '+brl(cpTot(x))).join(' · ')}</small></div>
      <div style="text-align:right"><b>${brl(g.total)}</b><small class="mu" style="display:block">pago ${brl(pago)} · em aberto ${brl(g.total-pago)}</small></div></div>
      <div class="ofg">
        <div><label>Entrada do pedido (R$)</label><input type="number" min="0" step="0.01" value="${esc(plan.entrada||'')}" placeholder="0,00" onchange="fpPedidoSet('${p.id}','${k}','entrada',this.value)" aria-label="Entrada do pedido"></div>
        <div><label>Parcelas do restante (vezes)</label><input type="number" min="0" step="1" value="${esc(plan.n||'')}" placeholder="À vista" onchange="fpPedidoSet('${p.id}','${k}','n',this.value)" aria-label="Parcelas do restante"></div>
        <div><label>Vencimento da entrada / 1ª parcela</label><input type="date" value="${esc(plan.d1||'')}" onchange="fpPedidoSet('${p.id}','${k}','d1',this.value)" aria-label="Vencimento da entrada ou primeira parcela"></div>
      </div>
      <label style="display:flex;gap:6px;align-items:center;color:var(--ink)"><input type="checkbox" style="width:auto"${plan.vis!==false?' checked':''} onchange="fpPedidoSet('${p.id}','${k}','vis',this.checked)"> Mostrar parcelas no portal do cliente</label>
      <div style="margin-top:8px">${parc.map((par,ix)=>`<label style="display:inline-flex;gap:6px;align-items:center;margin:0 14px 6px 0;color:var(--ink)"><input type="checkbox" style="width:auto"${par.pago?' checked':''} onchange="fpPedidoPago('${p.id}','${k}',${ix},this.checked)"> ${esc(par.rot)} · ${brl(par.v)}${par.d?' · '+fd(par.d):''}</label>`).join('')}</div>
    </div>`};
  const repQuotes=(db.quotes||[]).filter(q=>q.pid===p.id&&q.status==='Aprovado'&&Array.isArray(q.itens)&&q.itens.length);
  return `<div class="top" style="margin-bottom:0;align-items:center"><h2 style="margin:0">Pagamentos a fornecedores</h2>${l.length?`<button class="btn ghost" onclick="fpPdf('${p.id}')">Relatório PDF pro cliente</button>`:''}</div>
  <p class="more" style="margin-top:6px">Orçamento aprovado entra aqui pelo valor dele, cobrindo os itens selecionados da lista sem somar item a item. Item sem orçamento aprovado, com fornecedor escolhido, entra pelo pedido daquele fornecedor, e entrada e parcelas são do pedido inteiro, configuradas aqui. Marcar a parcela paga reflete nos itens. O cliente vê no portal, na aba Pagamentos, e o PDF sai só com o que está visível pra ele.</p>
  ${repQuotes.length?`<p class="more">${repQuotes.length} orçamento${repQuotes.length===1?' aprovado cobre':'s aprovados cobrem'} itens da lista e ${repQuotes.length===1?'entra':'entram'} pelo valor do orçamento, sem somar os itens de novo: ${repQuotes.map(q=>esc([q.cat,q.desc].filter(Boolean).join(' · ')||'Orçamento')+' ('+q.itens.length+' ite'+(q.itens.length===1?'m':'ns')+')').join(', ')}.</p>`:''}
  ${pedidos.length?'<h3 class="sec">Pedidos por fornecedor</h3>'+pedidos.map(pedidoCard).join(''):''}
  ${l.length?fpTiles(t,pg,t-pg)+fpFluxoPorForn(l)+'<h3 class="sec">Pagamentos por mês</h3>'+fpFluxoMeses(l,true)
    :'<p class="empty">Nada fechado ainda. Aprove um orçamento ou escolha o fornecedor e o valor num item da lista de compras e aparece aqui sozinho.</p>'}
  ${antigos.length?`<h3 class="sec">Cadastros antigos</h3><p class="more">Compras cadastradas direto aqui antes do fluxo único. Continuam no fluxo acima, sem duplicar; edite ou exclua se for o caso.</p>${antigos.map(c=>`<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0"><div><b>${esc(fname(c.forn))}</b> <span class="mu">${esc(c.desc)}</span>${c.vis===false?' <span class="chip">oculto no portal</span>':''}${c.quoteId&&(db.quotes||[]).some(q=>q.id===c.quoteId&&q.status==='Aprovado'&&Array.isArray(q.itens)&&q.itens.length)?' <span class="chip">orçamento aprovado · itens cobertos fora do pedido</span>':''}</div><div><b>${brl(fpT(c))}</b> <span class="mu">· pago ${brl(fpP(c))}</span> <button class="btn ghost" onclick="fpOpen('${p.id}','${c.id}')\">Editar</button></div></div></div>`).join('')}`:''}`;
}
/* Relatorio PDF pro cliente (27/12/2026): mesmo padrao de impressao
   do diario e da lista pra lojas. Sai so o visivel no portal, com
   total, pago, em aberto, resumo por fornecedor e parcelas por mes. */
function fpPdf(pid){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const l=fpFluxo(pid,true);
  if(!l.length){toast('Nada visível pro cliente ainda pra gerar o relatório.');return}
  const t=l.reduce((a,o)=>a+o.v,0),pg=l.filter(o=>o.pago).reduce((a,o)=>a+o.v,0),hoje=iso(new Date());
  const by={};l.forEach(o=>{const k=o.forn||'';const b=by[k]=by[k]||{t:0,p:0};b.t+=o.v;if(o.pago)b.p+=o.v});
  const meses={};l.forEach(o=>{const k=(o.d||'').slice(0,7)||'—';(meses[k]=meses[k]||[]).push(o)});
  const d=document.createElement('div');d.className='lpr';
  d.innerHTML=`<div class="pdq"><div class="pdh"><div class="pdl"><div class="brand" role="img" aria-label="Logo"></div></div><div class="pdt">Pagamentos a fornecedores</div></div>
  <table class="pdi"><tr><th>Cliente</th><td>${esc(cn(p.cid))}${p.nome?' · '+esc(p.nome):''}</td></tr>
  <tr><th>Endereço</th><td>${esc(p.endereco||p.cidade||'')||'&nbsp;'}</td></tr>
  <tr><th>Escritório</th><td>${esc((db.look||{}).idNome||'Nathália Limberger · Arquitetura e Interiores')}</td></tr>
  <tr><th>Emitido em</th><td>${fd(hoje)}</td></tr></table>
  <div class="pdb">Resumo</div>
  <table><tr class="pdc"><th>Valor total contratado</th><th>Valor pago</th><th>Valor em aberto</th></tr>
  <tr class="pdr"><td><b>${brl(t)}</b></td><td><b>${brl(pg)}</b></td><td><b>${brl(t-pg)}</b></td></tr></table>
  <div class="pdb">Por fornecedor</div>
  <table><tr class="pdc"><th>Fornecedor</th><th>Valor total</th><th>Valor pago</th><th>Valor em aberto</th></tr>
  ${Object.entries(by).map(([f,b])=>`<tr class="pdr"><td><b>${esc(fname(f)||'Fornecedor a definir')}</b></td><td>${brl(b.t)}</td><td>${brl(b.p)}</td><td>${brl(b.t-b.p)}</td></tr>`).join('')}</table>
  <div class="pdb">Parcelas por mês</div>
  ${Object.keys(meses).sort((a,b)=>a==='—'?1:b==='—'?-1:a.localeCompare(b)).map(k=>`<div class="pdb" style="text-transform:capitalize">${k==='—'?'Sem data definida':MESES[+k.slice(5,7)-1]+' '+k.slice(0,4)}</div>
  <table><tr class="pdc"><th>Fornecedor</th><th>Descrição</th><th>Parcela</th><th>Vencimento</th><th>Situação</th><th>Valor</th></tr>
  ${meses[k].map(o=>`<tr class="pdr"><td><b>${esc(fname(o.forn)||'Fornecedor a definir')}</b></td><td>${esc(o.desc)}</td><td>${esc(o.rot)}</td><td>${o.d?fd(o.d):'—'}</td><td>${o.pago?'Pago':(o.d&&o.d<hoje?'Atrasada':'Em aberto')}</td><td>${brl(o.v)}</td></tr>`).join('')}</table>`).join('')}
  <p class="pdn">Valores pagos direto a cada fornecedor. Dúvida sobre alguma parcela, fala com o escritório.</p></div>`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const done=()=>{d.remove();document.body.classList.remove('pl')};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}};
  go();
}
function fpgPortal(p){
  const l=fpFluxo(p.id,true),t=l.reduce((a,o)=>a+o.v,0),pg=l.filter(o=>o.pago).reduce((a,o)=>a+o.v,0);
  return `<h2>Pagamentos a fornecedores</h2><p class="more" style="margin-bottom:6px">O que você contratou com cada fornecedor, o que já foi pago e o que vence a cada mês.</p>${l.length?fpTiles(t,pg,t-pg)+fpFluxoPorForn(l)+'<h3 class="sec">A pagar por mês</h3>'+fpFluxoMeses(l,false):'<p class="empty">Nenhum pagamento a fornecedor cadastrado ainda.</p>'}`;
}

/* ===== fotos dos itens e filtros de categoria ===== */
let cpf='*',bcf='*';
const cpImgHtml=x=>x.img?`<img class="cpth big" src="${esc(x.img)}" alt="Foto do item"> <button type="button" class="btn ghost" onclick="cpRmImg('${x.id}')">Remover</button>`:'<small class="mu">Sem foto</small>';
function imgResize(file,max,q){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?res({blob:b,url:c.toDataURL('image/jpeg',q)}):rej(new Error('img')),'image/jpeg',q)};im.onerror=()=>rej(new Error('img'));im.src=r.result};r.onerror=()=>rej(new Error('read'));r.readAsDataURL(file)})}
async function imgUp(f){const r=await imgResize(f,900,.75);if(window.NL_UPLOAD){try{return await window.NL_UPLOAD(r.blob)}catch(e){toast('O envio ao armazenamento falhou; a foto ficou guardada dentro do próprio item.')}}return r.url}
/* Foto colada da area de transferencia (27/12/2026): Ctrl+V com o item
   ou o campo de foto focado, e botao Colar foto onde o navegador deixa
   ler a area de transferencia. Entra pelo mesmo imgUp do upload, entao
   redimensiona igual (900px, jpeg) e guarda no mesmo lugar. No celular,
   onde colar nao funciona, o upload normal continua. */
async function cpPhotoFile(id,f){const x=db.compras.find(y=>y.id===id);if(!x||!f)return;if(!/^image\//.test(f.type||'')){toast('Isso que tu colou não é uma imagem.');return}toast('Enviando foto…');try{x.img=await imgUp(f);save();const w=document.getElementById('cpimgw');if(w)w.innerHTML=cpImgHtml(x);render();toast('Foto adicionada.')}catch(e){toast('Não foi possível ler essa imagem.')}}
async function cpPhoto(id,inp){const f=inp.files&&inp.files[0];await cpPhotoFile(id,f);inp.value=''}
function cpRmImg(id){const x=db.compras.find(y=>y.id===id);if(!x)return;x.img='';save();const w=document.getElementById('cpimgw');if(w)w.innerHTML=cpImgHtml(x);render()}
async function bsPhotoFile(id,f){const b=db.base.find(y=>y.id===id);if(!b||!f)return;if(!/^image\//.test(f.type||'')){toast('Isso que tu colou não é uma imagem.');return}toast('Enviando foto…');try{b.img=await imgUp(f);save();render();toast('Foto adicionada.')}catch(e){toast('Não foi possível ler essa imagem.')}}
async function bsPhoto(id,inp){const f=inp.files&&inp.files[0];await bsPhotoFile(id,f);inp.value=''}
const pasteImgFile=ev=>{const items=(ev.clipboardData&&ev.clipboardData.items)||[],it=[...items].find(i=>/^image\//.test(i.type||''));return it?it.getAsFile():null};
function cpPaste(ev,id){const f=pasteImgFile(ev);if(!f)return;ev.preventDefault();ev.stopPropagation();cpPhotoFile(id,f)}
function bsPaste(ev,id){const f=pasteImgFile(ev);if(!f)return;ev.preventDefault();ev.stopPropagation();bsPhotoFile(id,f)}
async function clipImgFile(){if(!navigator.clipboard||!navigator.clipboard.read)throw new Error('sem leitura');const items=await navigator.clipboard.read();for(const it of items){const t=(it.types||[]).find(t=>/^image\//.test(t));if(t)return await it.getType(t)}return null}
async function cpPasteBtn(id){try{const f=await clipImgFile();if(!f){toast('Não tem imagem copiada. Copia a foto e tenta de novo, ou aperta Ctrl+V com o item aberto.');return}cpPhotoFile(id,f)}catch(e){toast('Teu navegador não deixou ler a área de transferência. Clica na foto do item e aperta Ctrl+V.')}}
async function bsPasteBtn(id){try{const f=await clipImgFile();if(!f){toast('Não tem imagem copiada. Copia a foto e tenta de novo, ou aperta Ctrl+V na linha do item.');return}bsPhotoFile(id,f)}catch(e){toast('Teu navegador não deixou ler a área de transferência. Clica na foto do item e aperta Ctrl+V.')}}


/* ===== layout: menu lateral manchado e página em card ===== */
const LAYD={fr:{m:'blot',c:['#d9cdbd','#c8b8d8','#9b7358']},pg:{m:'solid',c:['#f6f1e8','#e9def0','#f0dcc8']}};
const LAYK={fr:['#0e0b09',.82],pg:['#100c08',.9]};
const lum=h=>{const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(n>>16)+.7152*f(n>>8&255)+.0722*f(n&255)};
function lay(k){const lk=db.look||{},x=lk[k]||{},d=LAYD[k],c=[0,1,2].map(i=>hexOk((x.c||[])[i])?x.c[i]:d.c[i]);if(k==='pg'&&!lk.pg&&hexOk(lk.bgl))c[0]=lk.bgl;return {m:x.m==='blot'||x.m==='solid'?x.m:d.m,c}}
function bgGen(m,c,soft){if(m!=='blot')return [c[0],'none'];const b=soft?mixc(c[0],c[1],.6):c[1],d=soft?mixc(c[0],c[2],.6):c[2],e=mixc(c[0],c[1],soft?.3:.45);
return [c[0],`radial-gradient(58% 50% at 8% 10%,${b} 0%,transparent 72%),radial-gradient(50% 55% at 96% 20%,${d} 0%,transparent 72%),radial-gradient(62% 55% at 78% 104%,${b} 0%,transparent 70%),radial-gradient(46% 46% at 0% 94%,${d} 0%,transparent 70%),radial-gradient(36% 32% at 42% 56%,${e} 0%,transparent 70%)`]}
function layCols(k,dark){const L=lay(k);return {m:L.m,c:dark?L.c.map(x=>mixc(x,LAYK[k][0],LAYK[k][1])):L.c}}
const layOut=(k,dark)=>{const L=layCols(k,dark);return bgGen(L.m,L.c,k==='pg')};
function layTone(k,dark){const L=layCols(k,dark),c=L.c;return L.m==='blot'?.5*lum(c[0])+.25*lum(c[1])+.25*lum(c[2]):lum(c[0])}
function layCss(){const mk=dk=>{const f=layOut('fr',dk),p=layOut('pg',dk),fd=layTone('fr',dk)<.22,pd=layTone('pg',dk)<.2,p0=p[0],fi=fd?'#f3ebe2':'#2d241e';
let s=`--frame:${f[0]};--frameimg:${f[1]};--pgc:${p0};--pgimg:${p[1]};--fink:${fi};--fmut:${mixc(fi,f[0],.4)};--logof:${fd?'brightness(0) invert(1)':'none'};--bg:${p0};`;
s+=(dk||pd)?`--surface:${mixc(p0,'#ffffff',.06)};--line:${mixc(p0,'#ffffff',.14)};--chip:${mixc(p0,'#ffffff',.1)};`:`--surface:${mixc(p0,'#ffffff',.55)};--line:${mixc(p0,'#000000',.1)};--chip:${mixc(p0,'#000000',.05)};`;
if(!dk&&pd)s+='--ink:#f1e9df;--muted:#b3a79b;color-scheme:dark;';return s};
return `:root{${mk(false)}}:root[data-theme="dark"]{${mk(true)}}`}
function hex2hsl(x){const n=parseInt(x.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return [h,s,l]}
function hsl2hex(h,s,l){h=((h%360)+360)%360;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return '#'+[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('')}
function laySet(k,f,v,i){db.look=db.look||{};const L=lay(k);if(f==='m')L.m=v;else{v=(v||'').trim();if(v&&v[0]!=='#')v='#'+v;if(!hexOk(v)){toast('Use um código hex válido, como #d9cdbd.');render();return}L.c[i]=v}db.look[k]={m:L.m,c:L.c};save();applyLook();render()}
function layReset(k){if(db.look){delete db.look[k];if(k==='pg'){delete db.look.bgl;delete db.look.bgd}}save();applyLook();render()}
const layLbl=k=>{const L=lay(k);return (L.m==='blot'?'Degradê manchado':'Cor sólida')+' · '+L.c[0].toUpperCase()};
function layBody(k){const L=lay(k),nm=['Cor principal','Complementar 1','Complementar 2'];
return `<div class="tctop"><button class="btn ghost${L.m==='solid'?' on':''}" onclick="laySet('${k}','m','solid')">Cor sólida</button><button class="btn ghost${L.m==='blot'?' on':''}" onclick="laySet('${k}','m','blot')">Degradê manchado</button></div>${[0,1,2].map(i=>`<div class="tctop" style="${i>0&&L.m==='solid'?'opacity:.45':''}"><span style="width:130px">${nm[i]}</span><input type="color" value="${L.c[i]}" onchange="laySet('${k}','c',this.value,${i})" aria-label="${nm[i]}" style="width:46px;height:34px;padding:0;border:0;background:none"><input class="ci" style="width:96px" value="${L.c[i]}" maxlength="7" onchange="laySet('${k}','c',this.value,${i})" aria-label="Código hex"></div>`).join('')}<div class="tctop"><button class="btn ghost" onclick="layReset('${k}')">Restaurar padrão</button></div><p class="more">${k==='fr'?'Cor do menu lateral e da borda ao redor da página. No degradê, as complementares formam as manchas.':'Cor do card grande onde ficam as páginas. O degradê aqui é suave para não atrapalhar a leitura.'}</p>`}

/* ===== busca ===== */
