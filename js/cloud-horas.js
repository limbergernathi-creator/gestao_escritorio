/* cloud-horas.js - Sincronização, links, padrões e controle de horas. Trecho movido do index.html original, sem mudança de lógica. */
const SHARED=['clients','projects','events','tasks','people','holidays','hours','quotes','docs','obra','msgs','tpl','fin','orc','pdocs','pmsgs','rh','notifs','convs','cmsg','apr','fixas','forn','compras','base','ckt','play','opp','prop','contr','propResp','ectas','fpag','obq','links','ftpl','pform','emailFila'];
const stab=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
const clone=o=>JSON.parse(JSON.stringify(o));
function ordFix(arr){let last=null;arr.forEach((x,i)=>{if(x._o!=null){last=x._o;return}let nx=null;for(let j=i+1;j<arr.length;j++)if(arr[j]._o!=null){nx=arr[j]._o;break}x._o=last!=null&&nx!=null?(last+nx)/2:last!=null?last+1:nx!=null?nx-1:Date.now()+(CL.seq++)/1000;last=x._o})}
function cloudBn(){let h='';
if(CL.offer&&CL.owner)h+=`<div class="bn">Seus dados estão <b>só neste navegador</b>. Para ter login, equipe e recados compartilhados, envie-os para a nuvem. <button class="btn" style="margin-left:10px" onclick="cloudPush()"${CL.busy?' disabled':''}>Enviar para a nuvem</button></div>`;
else if(CL.offer)h+=`<div class="bn">A nuvem ainda não foi ativada pela proprietária. Você está vendo uma cópia local deste navegador.</div>`;
if(CL.on&&!CL.owner&&!mem()&&!(typeof duMode==='function'&&duMode()))h+=`<div class="bn">Seu login ainda não está ligado a uma pessoa da equipe. Peça à proprietária para enviar o convite para o seu e-mail na aba Equipe.</div>`;
if(CL.on&&CL.err)h+=`<div class="bn" style="color:var(--late)">Erro de sincronização (${esc(CL.err)}). Algumas alterações podem não ter chegado à nuvem.</div>`;
return h}
function cloudSave(){
if(!CL.on||!CL.db)return;if(typeof duMode==='function'&&duMode())return;const jobs=[];
const put=(key,path,fn,sn)=>jobs.push({key,path,fn,sn});
SHARED.forEach(c=>{const arr=(db[c]||[]).filter(x=>x&&x.id);ordFix(arr);const sn=CL.snap[c]=CL.snap[c]||{},cur={};
 arr.forEach(x=>{cur[x.id]=1;const s=stab(x);if(sn[x.id]!==s){sn[x.id]=s;put(c+'/'+x.id,c+'/'+x.id,()=>CL.db.doc(c+'/'+x.id).set(clone(x)),()=>{delete sn[x.id]})}});
 Object.keys(sn).forEach(id=>{if(!cur[id]){delete sn[id];put(c+'/'+id,c+'/'+id,()=>CL.db.doc(c+'/'+id).delete(),()=>{})}})});
const sm=CL.snap.meta=CL.snap.meta||{};
const meta=(k,val)=>{const s=val==null?'':stab(val);if((sm[k]||'')!==s){sm[k]=s;put('meta/'+k,'meta/'+k,val==null?()=>CL.db.doc('meta/'+k).delete():()=>CL.db.doc('meta/'+k).set(clone(val)),()=>{delete sm[k]})}};
meta('cfg',db.cfg);meta('look',db.look&&Object.keys(db.look).length?db.look:null);if(CL.owner&&typeof duGuestDoc==='function')meta('duGuest',duGuestDoc());
if(CL.uid){const sp=CL.snap.personal=CL.snap.personal||{},base='data/users/'+CL.uid+'/',cur={};
 (db.quick||[]).forEach(x=>{if(!x||!x.id)return;cur[x.id]=1;const s=stab(x);if(sp[x.id]!==s){sp[x.id]=s;put('p/'+x.id,base+x.id,()=>CL.db.doc(base+x.id).set(Object.assign({kind:'quick'},clone(x))),()=>{delete sp[x.id]})}});
 (db.pessoal||[]).forEach(x=>{if(!x||!x.id)return;cur[x.id]=1;const s=stab(x);if(sp[x.id]!==s){sp[x.id]=s;put('p/'+x.id,base+x.id,()=>CL.db.doc(base+x.id).set(Object.assign({kind:'pess'},clone(x))),()=>{delete sp[x.id]})}});Object.keys(sp).forEach(id=>{if(id!=='timer'&&!cur[id]){delete sp[id];put('p/'+id,base+id,()=>CL.db.doc(base+id).delete(),()=>{})}});
 const ts=db.timer?stab(db.timer):'';if((sp.timer||'')!==ts){sp.timer=ts;put('p/timer',base+'timer',db.timer?()=>CL.db.doc(base+'timer').set(Object.assign({kind:'timer'},clone(db.timer))):()=>CL.db.doc(base+'timer').delete(),()=>{delete sp.timer})}}
jobs.forEach(j=>{CL.pend[j.key]=(CL.pend[j.key]||0)+1;CL.q=CL.q.then(j.fn).then(()=>{CL.err=''}).catch(e=>{CL.err=(e&&e.code)||'erro';j.sn()}).then(()=>{CL.pend[j.key]--})})}
let crT=null;
function cloudRender(f){clearTimeout(crT);crT=setTimeout(()=>{const a=document.activeElement,busy=a&&((a.closest&&a.closest('#main')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))||a.isContentEditable);if(busy&&!f){cloudRender();return}applyLook();render()},f?0:350)}
function cloudStart(){return new Promise(res=>{
const names=SHARED.concat(['meta']).concat(CL.uid?['personal']:[]);let left=names.length;
const fin=()=>{if(--left===0){CL.on=true;CL.email=window.NL_USER_EMAIL||CL.email||'';if(typeof inviteAutoLink==='function')inviteAutoLink();if(!db.cfg&&typeof defCfg==='function')db.cfg=defCfg();if(CL.owner){seedTpl();seedCkt();seedCkt2();seedTipoTpl();seedOrcTpl();if(typeof seedFrm==='function')seedFrm();save()}res();cloudRender(true)}};
const sub=(path,apply)=>{let first=true;const done=()=>{if(first){first=false;fin()}};try{CL.subs.push(CL.db.collection(path).onSnapshot(sn=>{const ch=apply(sn,first);if(first){first=false;fin()}else if(ch)cloudRender()},e=>{CL.err=(e&&e.code)||'erro';done()}))}catch(e){CL.err='assinatura';done()}};
SHARED.forEach(c=>sub(c,(sn,first)=>{const sp=CL.snap[c]=first?{}:(CL.snap[c]||{});const arr=first?[]:(db[c]||[]);let ch=first;
 sn.docChanges().forEach(d=>{const id=d.doc.id;if(d.type==='removed'){if(CL.pend[c+'/'+id]>0)return;const i=arr.findIndex(x=>x.id===id);if(i>=0){arr.splice(i,1);ch=true}delete sp[id];return}
  if(CL.pend[c+'/'+id]>0&&!first)return;const o=clone(d.doc.data()),s=stab(o);if(sp[id]===s&&!first)return;sp[id]=s;const i=arr.findIndex(x=>x.id===id);if(i>=0)arr[i]=o;else arr.push(o);ch=true});
 arr.sort((a,b)=>(a._o||0)-(b._o||0)||String(a.id).localeCompare(String(b.id)));db[c]=arr;return ch}));
sub('meta',(sn,first)=>{const sm=CL.snap.meta=first?{}:(CL.snap.meta||{});let ch=false;sn.docChanges().forEach(d=>{const id=d.doc.id;if(id==='sys')return;if(d.type==='removed'){delete sm[id];if(id==='duGuest')CL.duGuest=null;return}const o=clone(d.doc.data());sm[id]=stab(o);if(id==='cfg')db.cfg=o;if(id==='look')db.look=o;if(id==='duGuest')CL.duGuest=o;ch=true});return ch||first});
if(CL.uid)sub('data/users/'+CL.uid,(sn,first)=>{const sp=CL.snap.personal=first?{}:(CL.snap.personal||{});if(first)db.quick=[];let ch=first;sn.docChanges().forEach(d=>{const id=d.doc.id,o=d.type==='removed'?null:clone(d.doc.data());if(d.type==='removed'){db.pessoal=(db.pessoal||[]).filter(x=>x.id!==id);db.quick=db.quick.filter(x=>x.id!==id);if(id==='timer')db.timer=null;delete sp[id];ch=true;return}
 if(CL.pend['p/'+id]>0)return;sp[id]=stab(o);if(o.kind==='pess'){delete o.kind;db.pessoal=db.pessoal||[];const i=db.pessoal.findIndex(x=>x.id===id);if(i>=0)db.pessoal[i]=o;else db.pessoal.push(o);ch=true}else if(o.kind==='timer'){delete o.kind;db.timer=o;ch=true}else{delete o.kind;const i=db.quick.findIndex(x=>x.id===id);if(i>=0)db.quick[i]=o;else db.quick.push(o);ch=true}});return ch})})}
async function cloudInit(){try{
let off=false;try{off=localStorage.getItem('nl-cloud')==='off'}catch(e){}
const c=window.claude;if(off||!c||!c.use)return;
const [d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d)return;
CL.db=d;CL.user=u;CL.uid=u?((await u.id())||''):'';CL.email=window.NL_USER_EMAIL||'';CL.owner=!!(u&&((await u.isOwner())||(await u.canEdit())));
const mk=await d.doc('meta/sys').get();
if(!mk.exists){if(CL.owner){await d.doc('meta/sys').set({v:1,at:Date.now()})}else{CL.offer=true;render();return}}
await cloudStart()}catch(e){CL.err=(e&&e.code)||'inicialização'}}
async function cloudPush(){if(!CL.db||CL.busy)return;CL.busy=true;render();toast('Enviando seus dados para a nuvem…');
try{await CL.db.doc('meta/sys').set({v:1,at:Date.now()});let n=0;
for(const c of SHARED){const arr=(db[c]||[]).filter(x=>x&&x.id);ordFix(arr);for(const x of arr){await CL.db.doc(c+'/'+x.id).set(clone(x));if(++n%20===0)await new Promise(r=>setTimeout(r,150))}}
if(db.cfg)await CL.db.doc('meta/cfg').set(clone(db.cfg));if(db.look&&Object.keys(db.look).length)await CL.db.doc('meta/look').set(clone(db.look));
if(CL.uid)for(const x of (db.quick||[]))await CL.db.doc('data/users/'+CL.uid+'/'+x.id).set(Object.assign({kind:'quick'},clone(x)));
if(CL.uid)for(const x of (db.pessoal||[]))await CL.db.doc('data/users/'+CL.uid+'/'+x.id).set(Object.assign({kind:'pess'},clone(x)));CL.offer=false;CL.snap={};await cloudStart();toast('Pronto: seus dados agora estão na nuvem.')}catch(e){CL.err=(e&&e.code)||'erro';toast('Não foi possível enviar para a nuvem: '+((e&&e.message)||'erro'))}CL.busy=false;render()}
async function loadNames(){if(!CL.user||!CL.user.profiles)return;const ids=[...new Set(db.people.map(p=>p.uid).filter(x=>x&&CL.names[x]==null))];if(!ids.length)return;ids.forEach(i=>CL.names[i]='');try{const ps=await CL.user.profiles(ids);ids.forEach(i=>{CL.names[i]=(ps&&ps[i]&&ps[i].name)||'Pessoa vinculada'});render()}catch(e){ids.forEach(i=>{CL.names[i]='Pessoa vinculada'})}}
/* Manutenção interna de vínculo, sem interface: o acesso da equipe é só por convite por e-mail (convite.js). */
function linkSet(id,uid){const m=db.people.find(p=>p.id===id);if(!m||!uid)return;db.people.forEach(p=>{if(p.uid===uid&&p!==m){p.uid='';if(p.inviteStatus==='active')p.inviteStatus='sent'}});m.uid=uid;m.inviteStatus='active';m.inviteAcceptedAt=m.inviteAcceptedAt||new Date().toISOString();save();render()}
const DOCC=['Contratos','Propostas e orçamentos','Briefing e atendimento','Apresentações','Projeto executivo','Obra','Financeiro','Outros'];
const MSGC=['Atendimento','Orçamento','Cobrança','Obra','Pós-entrega','Outros'];
S.pdocs={t:'documento modelo',f:[['cat','Categoria','sel',DOCC],['titulo','Título','text'],['desc','Quando usar (opcional)','text'],['link','Link do Drive','text']]};
S.pmsgs={t:'mensagem padrão',f:[['cat','Categoria','sel',MSGC],['titulo','Título','text'],['txt','Mensagem','area']]};
let padt='doc';
function copyTxt(id){const m=db.pmsgs.find(x=>x.id===id);if(!m)return;const t=m.txt||'',ok=()=>toast('Mensagem copiada.');
const fb=()=>{try{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();ok()}catch(e){toast('Não foi possível copiar. Selecione o texto e copie manualmente.')}};
try{navigator.clipboard.writeText(t).then(ok,fb)}catch(e){fb()}}
var lko={};
const lkCats=()=>db.links.filter(x=>x.t==='cat');
const lkIn=cid=>db.links.filter(x=>x.t==='lk'&&x.cat===cid);
const lkHost=u=>String(u||'').replace(/^https?:\/\//i,'').replace(/\/$/,'');
const lkOpen=id=>!!lko[id];
function lkTog(id){lko[id]=!lkOpen(id);render()}
function lkCatAdd(nome){nome=(nome||'').trim();if(!nome)return;if(lkCats().some(c=>nrm(c.nome)===nrm(nome))){toast('Já existe uma categoria com esse nome.');return}const id=uid();db.links.push({id,t:'cat',nome});lko[id]=true;save();render()}
function lkCatSeed(){['Iluminação','Marcenaria','Metais e louças','Móveis','Revestimentos','Tintas','Inspiração'].forEach(n=>{if(!lkCats().some(c=>c.nome===n))db.links.push({id:uid(),t:'cat',nome:n})});save();render()}
function lkCatRename(id){const c=db.links.find(x=>x.id===id);if(!c)return;const v=prompt('Novo nome da categoria:',c.nome);if(v===null)return;const t=v.trim();if(!t)return;c.nome=t;save();render()}
function lkCatDel(id,btn){const n=lkIn(id).length;if(!sure(btn,'lkc'+id,n?'Excluir categoria e '+n+' link'+(n>1?'s':''):'Confirmar exclusão'))return;db.links=db.links.filter(x=>x.id!==id&&x.cat!==id);save();render()}
function lkDel(id,btn){if(!sure(btn,'lk'+id))return;db.links=db.links.filter(x=>x.id!==id);save();$('#dlg').close();render()}
function lkOpenF(cid,id){const x=id?db.links.find(y=>y.id===id):null;
$('#frm').innerHTML=`<h2>${x?'Editar':'Novo'} link</h2><label>Nome</label><input name="nome" required value="${esc(x?x.nome:'')}" placeholder="Ex.: Accord"><label>Endereço (link)</label><input name="url" value="${esc(x?x.url:'')}" placeholder="https://…"><label>Categoria</label><select name="cat">${lkCats().map(c=>`<option value="${c.id}"${c.id===(x?x.cat:cid)?' selected':''}>${esc(c.nome)}</option>`).join('')}</select><div class="acts"><span>${x?`<button type="button" class="btn ghost" onclick="lkDel('${x.id}',this)">Excluir</button>`:''}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData($('#frm')));const o={nome:d.nome.trim(),url:(d.url||'').trim(),cat:d.cat};if(x)Object.assign(x,o);else db.links.push(Object.assign({id:uid(),t:'lk'},o));lko[d.cat]=true;save();$('#dlg').close();render()};
$('#dlg').className='';$('#dlg').showModal()}
function vLinks(){const ow=OW(),cs=lkCats(),qv=nrm(Q.lk||'').trim();
const blocks=cs.map(c=>{const all=lkIn(c.id),L=all.filter(x=>qm('lk',x.nome,x.url,c.nome));if(qv&&!L.length&&!qm('lk',c.nome))return '';const o=qv?true:lkOpen(c.id);
return `<div class="lkg"><div class="lkh"><button class="lkt" onclick="lkTog('${c.id}')"><span class="chv${o?' o':''}">›</span><b>${esc(c.nome)}</b><span class="cnt">${all.length}</span></button>${ow?`<button class="x" title="Renomear" onclick="lkCatRename('${c.id}')" aria-label="Renomear categoria">✎</button><button class="x" onclick="lkCatDel('${c.id}',this)" aria-label="Excluir categoria">×</button>`:''}</div>${o?`<div class="lkb">${L.map(x=>`<div class="lki"><div><a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer"><b>${esc(x.nome)}</b></a><small>${esc(lkHost(x.url))}</small></div>${ow?`<button class="btn ghost" onclick="lkOpenF('${c.id}','${x.id}')">Editar</button>`:''}</div>`).join('')||'<small class="mu">Nenhum link ainda.</small>'}${ow?`<button class="lnk" style="margin:10px 0 0;display:block" onclick="lkOpenF('${c.id}')">+ adicionar link em ${esc(c.nome)}</button>`:''}</div>`:''}</div>`}).join('');
return `<div class="top" style="margin-bottom:6px"><h2 style="margin:0">Links</h2>${ow?`<div class="tools"><input class="ci" style="width:220px" placeholder="+ Nova categoria (Enter)" onkeydown="if(event.key==='Enter'){lkCatAdd(this.value)}"></div>`:''}</div><p class="more" style="margin-bottom:12px">Os sites que a gente usa, separados por categoria: fornecedores, lojas, inspirações.</p><div class="tools" style="margin-bottom:14px">${sbar('lk','Buscar site ou categoria…')}</div>`+(cs.length?(blocks||qnone('lk')):`<p class="empty">Nenhuma categoria ainda. ${ow?'<button class="btn ghost" onclick="lkCatSeed()">Criar categorias sugeridas</button>':''}</p>`)}
function vPad(){const ow=OW();if(padt==='map'||padt==='flx')padt='doc'; /* análise etapa 1: mapeamento e fluxograma fora da UI; os passos guardados em db.play não foram apagados */
const tabs=`<div class="tabs2">${[['doc','Documentos modelo'],['msg','Mensagens padrão'],['lnk','Links'],['chk','Checklists']].map(([k,n])=>`<button class="${padt===k?'on':''}" onclick="padt='${k}';render()">${n}</button>`).join('')}</div>`;let b='';
if(padt==='doc'){const gs=DOCC.concat([...new Set(db.pdocs.map(d=>d.cat))].filter(c=>!DOCC.includes(c))).filter(c=>db.pdocs.some(d=>d.cat===c&&qm('pd',d.titulo,d.desc,d.cat)));
b=`<div class="top" style="margin-bottom:6px"><h2 style="margin:0">Documentos modelo</h2>${ow?`<button class="btn" onclick="openF('pdocs')">Novo documento</button>`:''}</div><p class="more" style="margin-bottom:12px">Contratos, propostas, briefings e outros modelos do escritório, guardados como links do Drive.</p><div class="tools" style="margin-bottom:12px">${sbar('pd','Buscar documento…')}</div>`+(gs.map(c=>`<h4 class="qh">${esc(c)}</h4>${db.pdocs.filter(d=>d.cat===c&&qm('pd',d.titulo,d.desc,d.cat)).map(d=>`<div class="row"><span>${esc(d.titulo)}<small>${esc(d.desc)}</small></span><span>${lkA(d.link)}${ow?` <button class="btn ghost" onclick="openF('pdocs','${d.id}')">Editar</button>`:''}</span></div>`).join('')}`).join('')||'<p class="empty">Nenhum documento ainda. Cadastre o contrato padrão, o briefing, a proposta…</p>')}
else if(padt==='msg'){b=`<div class="top" style="margin-bottom:6px"><h2 style="margin:0">Mensagens padrão</h2>${ow?`<button class="btn" onclick="openF('pmsgs')">Nova mensagem</button>`:''}</div><p class="more" style="margin-bottom:12px">Textos prontos para WhatsApp e e-mail: retorno de contato, envio de orçamento, cobrança, aviso de visita…</p><div class="tools" style="margin-bottom:12px">${sbar('pm','Buscar mensagem…')}</div>`+(db.pmsgs.filter(m=>qm('pm',m.titulo,m.txt,m.cat)).map(m=>`<div class="cks"><div class="cks-h"><div class="cks-t" style="cursor:default">${esc(m.titulo)}</div><span class="chip">${esc(m.cat)}</span><button class="btn ghost" onclick="copyTxt('${m.id}')">Copiar</button>${ow?`<button class="btn ghost" onclick="openF('pmsgs','${m.id}')">Editar</button>`:''}</div><div class="cki-t" style="padding:4px 4px 0">${esc(m.txt)}</div></div>`).join('')||'<p class="empty">Nenhuma mensagem ainda.</p>')}
else if(padt==='lnk')b=vLinks();else if(padt==='chk')b=ckEditHtml();else b='';
return `<div class="top"><div><h1>Padrões e processos</h1><p class="lead" style="text-transform:none">A memória do escritório: modelos, mensagens e checklists para ninguém esquecer nada.</p></div></div>${tabs}${b}`}
/* análise etapa 1: valor/hora do relatório de rentabilidade.
   Vazio = custo-hora existente de cada pessoa (salário/horas em Equipe). */
function rentHoraSet(v){db.look=db.look||{};const n=Number(v);if(n>0)db.look.rentHora=n;else delete db.look.rentHora;save();render()}
function vHours(){
const tabs=[['proj','Rentabilidade por projeto'],['pess','Por pessoa (mês)'],['lanc','Lançamentos']];
const g=(l,f)=>{const m={};l.forEach(h=>{const k=f(h)||'—';m[k]=(m[k]||0)+hrs(h)});return Object.entries(m).filter(e=>e[1]>0).map(e=>esc(e[0])+' '+fh(e[1])).join(' · ')||'—'};
const [y,mo]=hm.split('-').map(Number),lb=new Date(y,mo-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const nv=`<div class="tools" style="margin-bottom:18px"><button class="btn ghost" onclick="hmShift(-1)">Anterior</button><span style="align-self:center;text-transform:capitalize">${lb}</span><button class="btn ghost" onclick="hmShift(1)">Próximo</button></div>`;
let b='';
if(hv==='proj'){
let ps=db.projects.map(p=>[p,H().filter(h=>h.pid===p.id)]).concat(H().some(h=>!h.pid)?[[{nome:'Sem projeto'},H().filter(h=>!h.pid)]]:[]);if(!OW())ps=ps.filter(x=>x[1].length); /* etapa 4: colaborador ve so as proprias horas, por projeto */
const ow=OW(),vhCfg=Number((db.look||{}).rentHora)||0,miss=new Set();
const rent=([p,l])=>{const t=sumH(l);
const receita=p.id?(Number(p.valor)||db.fin.filter(f=>f.pid===p.id&&f.tipo!=='Custo').reduce((a,f)=>a+Number(f.valor||0),0)):0;
const custoHoras=vhCfg>0?t*vhCfg:l.reduce((a,h)=>{const ch=custoH(h.pessoa);if(ch==null){if(hrs(h)>0&&h.pessoa)miss.add(h.pessoa);return a}return a+hrs(h)*ch},0);
const despesas=p.id?db.fin.filter(f=>f.pid===p.id&&f.tipo==='Custo').reduce((a,f)=>a+Number(f.valor||0),0):0;
const resultado=receita-custoHoras-despesas;
return {p,l,t,receita,custoHoras,despesas,resultado,margem:receita>0?resultado/receita*100:null}};
const rs=ps.map(rent),tot=rs.reduce((a,r)=>({receita:a.receita+r.receita,custoHoras:a.custoHoras+r.custoHoras,despesas:a.despesas+r.despesas,resultado:a.resultado+r.resultado}),{receita:0,custoHoras:0,despesas:0,resultado:0});
const pct=v=>v==null?'—':v.toFixed(1).replace('.',',')+'%';
b=(ow?`<p style="color:var(--muted);margin:0 0 12px">Todo o período. Resultado = receita do projeto (valor do projeto, ou a soma das receitas lançadas) menos o custo das horas e as despesas lançadas no projeto (Financeiro, tipo Custo).</p><div class="tctop" style="margin:0 0 14px"><span>Valor/hora do relatório</span><input type="number" min="0" step="0.01" class="ci" style="width:130px" value="${vhCfg||''}" placeholder="R$/h" onchange="rentHoraSet(this.value)" aria-label="Valor por hora do relatório de rentabilidade"><small class="mu">${vhCfg>0?'Usando '+brl(vhCfg)+' por hora para todo mundo. Apague para voltar ao custo-hora de cada pessoa.':'Vazio: usa o custo-hora existente de cada pessoa (salário dividido pelas horas, em Equipe). Preencha para usar um valor único.'}</small></div>`
:`<p style="color:var(--muted);margin:0 0 12px">Todo o período, só as tuas horas.</p>`)
+(ps.length?`<div class="tw"><table style="min-width:${ow?1180:760}px"><tr><th>Projeto</th><th>Horas</th>${ow?'<th>Receita</th><th>Custo das horas</th><th>Despesas do projeto</th><th>Resultado</th><th>Margem</th><th>Por pessoa</th>':''}<th>Por etapa</th><th>Por ambiente</th></tr>${rs.map(r=>`<tr><td>${esc(r.p.nome)}</td><td><b>${fh(r.t)}</b></td>${ow?`<td>${r.receita?brl(r.receita):'—'}</td><td>${brl(r.custoHoras)}</td><td>${r.despesas?brl(r.despesas):'—'}</td><td><b style="color:${r.resultado<0?'var(--late)':'inherit'}">${brl(r.resultado)}</b></td><td>${pct(r.margem)}</td><td class="wr">${g(r.l,h=>h.pessoa)}</td>`:''}<td class="wr">${g(r.l,h=>stageOfH(h))}</td><td class="wr">${g(r.l,h=>h.amb||'Sem ambiente')}</td></tr>`).join('')}${ow?`<tr><td><b>Total</b></td><td><b>${fh(rs.reduce((a,r)=>a+r.t,0))}</b></td><td><b>${brl(tot.receita)}</b></td><td><b>${brl(tot.custoHoras)}</b></td><td><b>${brl(tot.despesas)}</b></td><td><b style="color:${tot.resultado<0?'var(--late)':'inherit'}">${brl(tot.resultado)}</b></td><td><b>${pct(tot.receita>0?tot.resultado/tot.receita*100:null)}</b></td><td></td><td></td><td></td></tr>`:''}</table></div>${ow&&!vhCfg&&miss.size?`<p class="more" style="margin-top:10px">Sem custo-hora cadastrado: ${esc([...miss].join(', '))}. As horas dessa pessoa entram sem custo; cadastre salário e horas em Equipe, ou preencha um valor/hora único acima.</p>`:''}`:'<p class="empty">Cadastre projetos e registre horas para ver este resumo.</p>');
}else if(hv==='pess'){
const l=H().filter(h=>(h.data||'').slice(0,7)===hm),nm=OW()?[...new Set(people().concat(l.map(h=>h.pessoa)))]:[ME()];
const tot=nm.map(n=>[n,sumH(l.filter(h=>h.pessoa===n)),new Set(l.filter(h=>h.pessoa===n&&hrs(h)>0).map(h=>h.data)).size]),mx=Math.max(1,...tot.map(x=>x[1]));
b=nv+(tot.length?tot.map(([n,v,d])=>`<div class="bar2"><span>${esc(n)||'Sem pessoa'}</span><i style="width:${v/mx*100}%"></i><b>${fh(v)}</b><small>${d} dias</small></div>`).join('')+`<p style="margin-top:16px;color:var(--muted)">Total do mês: <b>${fh(sumH(l))}</b></p>`:'<p class="empty">Cadastre a equipe na aba Equipe para acompanhar as horas.</p>');
}else{
b=nv+`<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="addH('','${iso(new Date())}')">Novo registro</button>${sbar('hr','Buscar por pessoa, projeto, etapa, ambiente…')}</div>`+hoursTable(H().filter(h=>(h.data||'').slice(0,7)===hm&&qm('hr',h.pessoa,pn(h.pid),stageOfH(h),h.amb)),{noPe:!OW()});
}
return `<div class="top"><div><h1>Controle de horas</h1></div></div>${tbar()}<div class="tabs2">${tabs.map(([k,n])=>`<button class="${hv===k?'on':''}" onclick="hv='${k}';render()">${n}</button>`).join('')}</div>${b}`;
}
const people=()=>[...new Set([...db.people.map(p=>p.nome),...db.tasks.map(t=>t.resp),...db.hours.map(h=>h.pessoa),...db.events.map(e=>e.resp)].filter(Boolean))];
