/* equipe-horas.js - Tema, equipe, timer, obra e galeria. Trecho movido do index.html original, sem mudança de lógica. */
function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('nl-theme',t)}catch(e){}$('#thm').innerHTML=(t==='dark'?IC.sun:IC.moon)+'<span>'+(t==='dark'?'Modo claro':'Modo escuro')+'</span>'}
function toggleTheme(){setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark')}
function finHtml(p,pf,hoje){return `<h2 style="margin-top:34px">Financeiro do projeto <button class="lnk" onclick="openF('fin','',{pid:'${p.id}',cid:'${p.cid||''}',tipo:'Parcela'})">+ Parcela</button></h2>${pf.length?`<div class="tw"><table style="min-width:520px"><tr><th>Descrição</th><th>Tipo</th><th>Vencimento</th><th>Valor</th><th>Pago</th><th></th></tr>${pf.map(f=>`<tr><td>${esc(f.desc)}</td><td>${esc(f.tipo)}</td><td class="${!f.pago&&f.data&&f.data<hoje?'late':''}">${fd(f.data)}</td><td>${brl(f.valor)}</td><td><input type="checkbox"${f.pago?' checked':''} onchange="tg('fin','${f.id}','pago')" aria-label="Pago"></td><td><button class="btn ghost" onclick="openF('fin','${f.id}')">Editar</button></td></tr>`).join('')}</table></div>`:'<p class="empty">Nenhuma parcela ligada a este projeto ainda.</p>'}`}
function addMember(n){db.people.push({id:'i'+Date.now()+Math.random().toString(36).slice(2,5),nome:n,funcao:'',email:'',tel:'',cor:''});save();render()}
function vTeam(){
if(CL.on)loadNames();
if(typeof permActor==='function'&&permActor()){
  /* colaborador: só página inicial da equipe, nome e contato */
  const r=db.people.map(m=>`<tr><td>${bub(m.nome)} ${esc(m.nome)}<small>${esc(m.funcao)}</small></td><td>${esc(m.email)||'—'}<small>${esc(m.tel)}</small></td></tr>`).join('');
  return `<div class="top"><div><h1>Equipe</h1><p class="lead" style="text-transform:none">Quem trabalha no escritório e como falar com cada pessoa.</p></div></div>${db.people.length?`<div class="tw"><table style="min-width:420px"><tr><th>Membro</th><th>Contato</th></tr>${r}</table></div>`:'<p class="empty">Nenhum membro ainda.</p>'}`;
}
const orf=[...new Set([...db.tasks.map(t=>t.resp),...db.hours.map(h=>h.pessoa),...db.events.map(e=>e.resp)].filter(Boolean))].filter(n=>!db.people.some(p=>p.nome===n));
const mk=iso(new Date()).slice(0,7);
const r=db.people.map(m=>{const ab=db.tasks.filter(t=>t.resp===m.nome&&!dn(t)).length,h2=sumH(db.hours.filter(h=>h.pessoa===m.nome&&(h.data||'').slice(0,7)===mk));return `<tr><td>${bub(m.nome)} <button class="nm" onclick="nav('member','${m.id}')">${esc(m.nome)}</button><small>${esc(typeof roleOf==='function'&&roleOf(m)?roleOf(m).nome:(m.funcao||''))}</small></td><td>${esc(m.email)||'—'}<small>${esc(m.tel)}</small></td><td>${ab}</td><td>${fh(h2)}</td><td>${rhCell(m)}</td>${CL.on?`<td>${typeof inviteHtml==='function'?inviteHtml(m,true):(m.uid?'Acesso ativo':'Sem convite')}</td>`:''}<td><button class="btn ghost" onclick="nav('member','${m.id}')">Abrir ficha</button> <button class="btn ghost" onclick="openF('people','${m.id}')">Editar</button> <button class="btn ghost" onclick="db.preview='${m.id}';save();nav('home')">Ver como</button></td></tr>`}).join('');
return `<div class="top"><div><h1>Equipe</h1><p class="lead" style="text-transform:none">Clique no nome para abrir a ficha completa, com função e papel. As permissões são definidas por papel, em Configurações. Colaboradores veem só nome e contato.</p></div><button class="btn" onclick="openF('people')">Novo membro</button></div>${orf.length?`<p style="color:var(--muted)">Nomes já usados em tarefas, horas ou compromissos, mas que ainda não estão na equipe: ${orf.map(n=>`<button class="btn ghost" style="margin:0 6px 6px 0" onclick="addMember('${esc(n)}')">+ ${esc(n)}</button>`).join('')}</p>`:''}${db.people.length?`<div class="tw"><table style="min-width:640px"><tr><th>Membro</th><th>Contato</th><th>Tarefas abertas</th><th>Horas no mês</th><th>Salário / retirada e horas por mês</th>${CL.on?'<th>Acesso ao sistema</th>':''}<th></th></tr>${r}</table></div>`:'<p class="empty">Nenhum membro ainda. Cadastre você e as pessoas que trabalham com você.</p>'}`;
}
let tmf={pessoa:'',pid:'',tid:'',etapa:''};
const fmtT=()=>{if(!db.timer)return '';const sc=Math.max(0,Math.floor((Date.now()-db.timer.start)/1000)),p2=n=>String(n).padStart(2,'0');return p2(Math.floor(sc/3600))+':'+p2(Math.floor(sc%3600/60))+':'+p2(sc%60)};
function tbar(){
if(!OW())tmf.pessoa=ME();
if(db.timer){const t=db.timer;return `<div class="tb"><b style="color:var(--late)">● Cronometrando</b><span>${esc(t.pessoa)} · ${esc(pn(t.pid))||'sem projeto'}${t.etapa?' · '+esc(t.etapa):t.tid?' · '+esc(tf(t.tid).txt||''):''}</span><span class="tt">${fmtT()}</span><button class="btn" onclick="stopT()">Parar e registrar</button></div>`}
return `<div class="tb"><select class="ci" aria-label="Pessoa" onchange="tmf.pessoa=this.value;render()"><option value="">Quem está trabalhando?</option>${(OW()?people():[ME()]).map(n=>`<option${n===tmf.pessoa?' selected':''}>${esc(n)}</option>`).join('')}</select><select class="ci" aria-label="Projeto" onchange="tmf.pid=this.value;tmf.etapa='';render()">${psel(tmf.pid)}</select><select class="ci" aria-label="Etapa" onchange="tmf.etapa=this.value;render()"${tmf.pid?'':' disabled title="Escolha o projeto primeiro"'}><option value="">Etapa (opcional)</option>${tmf.pid?stgN(db.projects.find(p=>p.id===tmf.pid)||{}).map(n=>`<option${n===tmf.etapa?' selected':''}>${esc(n)}</option>`).join(''):''}</select><button class="btn"${tmf.pessoa?'':' disabled'} onclick="startT()">▶ Iniciar</button></div>`}
function startT(){if(!tmf.pessoa)return;if(!OW())tmf.pessoa=ME();db.timer={pessoa:tmf.pessoa,pid:tmf.pid,tid:'',etapa:tmf.etapa||'',start:Date.now()};save();render()}
function stopT(){const t=db.timer;if(!t)return;const a=new Date(t.start),b=new Date();db.timer=null;if(b-a>=60000){db.hours.push({id:'i'+Date.now(),pessoa:t.pessoa,data:iso(a),ini:tm(a.getHours()*60+a.getMinutes()),fim:iso(a)===iso(b)?tm(b.getHours()*60+b.getMinutes()):'23:59',pid:t.pid||'',tid:t.tid||'',etapa:t.etapa||'',amb:t.amb||''})}save();render()}
function drawT(){const el=document.getElementById('tmr');if(!el)return;const t=db.timer;el.innerHTML=t?`<b style="color:var(--late)">● <span class="tt">${fmtT()}</span></b><small>${esc(t.pessoa)} · ${esc(pn(t.pid))||'sem projeto'}</small><button class="btn ghost" onclick="stopT()">Parar e registrar</button>`:''}
function tickT(){document.querySelectorAll('.tt').forEach(e=>{e.textContent=fmtT()});document.querySelectorAll('.ftt').forEach(e=>{e.textContent=fmtS(+e.dataset.s)})}
const OBS=['A iniciar','Em andamento','Concluído'];
const OBRA_TPL=['Canteiro e proteções','Demolições','Alvenaria e adequações','Instalações elétricas','Instalações hidráulicas','Gesso e forros','Revestimentos','Marmoraria','Marcenaria','Pintura','Iluminação e acabamentos','Limpeza e entrega'];
const obNew=(pid,n)=>({id:'i'+Date.now()+Math.random().toString(36).slice(2,6),pid,servico:n,forn:'',ini:'',dias:'',status:'A iniciar'});
function obSet(id,f,v){const x=db.obra.find(o=>o.id===id);if(x){x[f]=v;save();render()}}
function addOb(pid,txt){txt=txt.trim();if(!txt)return;db.obra.push(obNew(pid,txt));save();render()}
function addObTpl(pid){const have=db.obra.filter(o=>o.pid===pid).map(o=>o.servico);OBRA_TPL.forEach(n=>{if(!have.includes(n))db.obra.push(obNew(pid,n))});save();render()}
function obChain(pid){let prev='';db.obra.filter(o=>o.pid===pid).forEach(o=>{if(prev)o.ini=nextBiz(prev);const f=fim(o.ini,o.dias);if(f)prev=f});save();render()}
function gantt(list){
const it=list.map(o=>({o,f:fim(o.ini,o.dias)})).filter(x=>x.o.ini&&x.f);
if(!it.length)return '<p class="empty">Preencha início e dias úteis de cada serviço para ver o gráfico.</p>';
const PX=16,mn=it.reduce((a,x)=>x.o.ini<a?x.o.ini:a,it[0].o.ini),mx=it.reduce((a,x)=>x.f>a?x.f:a,it[0].f),st=addD(parse(mn),-parse(mn).getDay()),dd=n=>Math.round((parse(n)-st)/864e5),nd=dd(mx)+9,nw=Math.ceil(nd/7),hoje=dd(iso(new Date())),cor={'A iniciar':'var(--nude)','Em andamento':'var(--brand)','Concluído':'var(--ok)'};
return `<div class="tw" style="margin-top:22px"><div style="min-width:${190+nw*7*PX}px"><div class="gh">${[...Array(nw)].map((_,w)=>`<span style="width:${7*PX}px">${fdS(iso(addD(st,w*7)))}</span>`).join('')}</div>${list.map(o=>{const f=fim(o.ini,o.dias);return `<div class="gr"><span class="gl" title="${esc(o.servico)}">${esc(o.servico)}</span><div class="gt2" style="width:${nw*7*PX}px">${o.ini&&f?`<i class="gb" title="${esc(o.servico)}: ${fd(o.ini)} a ${fd(f)}" style="left:${dd(o.ini)*PX}px;width:${(dd(f)-dd(o.ini)+1)*PX}px;background:${cor[o.status]||'var(--nude)'}"></i>`:''}${hoje>=0&&hoje<nw*7?`<i class="gtd" style="left:${hoje*PX}px"></i>`:''}</div></div>`}).join('')}</div></div>`}
function obraHtml(p){
const l=db.obra.filter(o=>o.pid===p.id),hoje=iso(new Date());
const rows=l.map(o=>{const f=fim(o.ini,o.dias);return `<tr><td><input class="ci" style="width:100%;min-width:180px" value="${esc(o.servico)}" onchange="obSet('${o.id}','servico',this.value)" aria-label="Serviço"></td><td><input class="ci" style="width:100%;min-width:140px" value="${esc(o.forn)}" onchange="obSet('${o.id}','forn',this.value)" aria-label="Fornecedor"></td><td><input type="date" class="ci" value="${o.ini||''}" onchange="obSet('${o.id}','ini',this.value)" aria-label="Início"></td><td><input type="number" min="0" class="ci" style="width:76px" value="${o.dias||''}" onchange="obSet('${o.id}','dias',this.value)" aria-label="Dias úteis"></td><td class="${f&&f<hoje&&o.status!=='Concluído'?'late':''}">${fd(f)}</td><td><select class="ci" onchange="obSet('${o.id}','status',this.value)">${opts(OBS,o.status)}</select></td><td><button class="x" onclick="delRow('obra','${o.id}',this)" aria-label="Excluir">×</button></td></tr>`}).join('');
return `<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Cronograma de obra <button class="lnk" onclick="obChain('${p.id}')">Encadear em sequência</button><button class="lnk" onclick="addObTpl('${p.id}')">+ Serviços modelo</button></h2></div><p style="margin:0 0 12px;color:var(--muted)">Serviços da obra, na ordem de execução. A data de fim considera dias úteis, sem sábados, domingos e feriados. “Encadear” faz cada serviço começar no dia útil seguinte ao fim do anterior.</p>${l.length?`<div class="tw"><table style="min-width:860px"><tr><th>Serviço</th><th>Fornecedor</th><th>Início</th><th>Dias úteis</th><th>Fim</th><th>Status</th><th></th></tr>${rows}</table></div>`:''}<input class="add" style="margin-top:10px" placeholder="+ Adicionar serviço (Enter)" onkeydown="if(event.key==='Enter')addOb('${p.id}',this.value)">${gantt(l)}`}
function setCover(pid,inp){const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,720/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const p=db.projects.find(x=>x.id===pid);if(p){p.cover=c.toDataURL('image/jpeg',.72);save();render()}};im.src=r.result};r.readAsDataURL(f)}
function rmCover(pid){const p=db.projects.find(x=>x.id===pid);if(p){p.cover='';save();render()}}
function galeria(list){const hoje=iso(new Date());
return `<div class="gal">${list.map(p=>{const tk=db.tasks.filter(t=>t.pid===p.id),d=tk.filter(dn).length,pc2=tk.length?Math.round(d/tk.length*100):0,rs=[...new Set(tk.map(t=>t.resp).filter(Boolean))],en=projEnd(p);
return `<div class="gc" onclick="nav('project','${p.id}')"><div class="gcv" style="background-color:${pcol(p.id)};background-image:${p.cover?`url('${p.cover}')`:'var(--plan)'}"><label class="cvb" onclick="event.stopPropagation()" title="Subir imagem de capa">📷 Capa<input type="file" accept="image/*" onchange="setCover('${p.id}',this)"></label>${p.cover?`<button class="cvb" style="right:auto;left:8px" title="Voltar à capa padrão" onclick="event.stopPropagation();rmCover('${p.id}')">×</button>`:''}</div><div class="gcb"><b>${esc(p.nome)}</b><small>${[cn(p.cid),tiposTxt(p)].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</small><div class="sp" style="margin:9px 0"><div class="pb"><i style="width:${pc2}%"></i></div>${pc2}%</div><div><span class="pill" style="background:var(--chip);color:var(--brand)">${esc(p.etapa)}</span>${projTagsHtml(p)}${agPill(p)}${rs.map(pill).join('')}</div><small class="${en&&en<hoje?'late':''}" style="margin-top:6px">Entrega prevista: ${fd(en)}</small></div></div>`}).join('')}</div>`}

/* ===== Diário de obra (27/12/2026) =====
   Registro por dia, rápido pelo celular: foto, clima (preenche do cache
   do clima da inicial quando houver), equipe presente, serviço do
   cronograma de obra, o que foi feito, ocorrência, pendência e material
   recebido. Pendência vira tarefa. Relatório PDF só com o que está
   visível pro cliente. O texto antigo p.diario fica preservado embaixo,
   sem duplicar editor; bloco de notas (p.notas) é outra coisa. */
const diarioDe=p=>(p.diarioObra||[]).slice().sort((a,b)=>String(b.data||'').localeCompare(String(a.data||''))||String(b.criadoEm||'').localeCompare(String(a.criadoEm||'')));
function diarioClimaAuto(){
  const c=typeof climaCache!=='undefined'&&climaCache&&climaCache.dados;
  if(c)return [c.emoji,c.cond,c.temp].filter(Boolean).join(' ');
  if(typeof climaBusca==='function')setTimeout(climaBusca,0);
  return '';
}
function doServOpts(p,sel){
  const l=db.obra.filter(o=>o.pid===p.id);
  return `<option value="">Sem serviço ligado</option>`+l.map(o=>`<option value="${o.id}"${o.id===sel?' selected':''}>${esc(o.servico)}${o.status?' · '+esc(o.status):''}</option>`).join('');
}
function doAdd(pid){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const g=id=>(document.getElementById(id)||{}).value||'';
  const feito=g('do-feito-'+pid).trim();
  if(!feito){toast('Conta rapidinho o que foi feito hoje na obra.');return}
  const sid=g('do-serv-'+pid),serv=db.obra.find(o=>o.id===sid);
  const r={id:uid(),data:g('do-data-'+pid)||iso(new Date()),
    clima:g('do-clima-'+pid).trim()||diarioClimaAuto(),
    equipe:g('do-equipe-'+pid).trim(),servicoId:sid,servico:serv?serv.servico:'',
    feito,ocorrencia:g('do-ocor-'+pid).trim(),pendencia:g('do-pend-'+pid).trim(),
    material:g('do-mat-'+pid).trim(),fotos:[],vis:true,pendTarefaId:'',
    criadoEm:new Date().toISOString(),autor:typeof ME==='function'?ME():''};
  p.diarioObra=p.diarioObra||[];p.diarioObra.push(r);
  if(serv&&serv.status==='A iniciar')serv.status='Em andamento';
  save();render();toast('Registro do diário salvo. Adiciona as fotos no card dele.');
}
function doReg(p,id){return (p.diarioObra||[]).find(r=>r.id===id)}
function doSet(pid,id,f,v){
  const p=db.projects.find(x=>x.id===pid),r=p&&doReg(p,id);if(!r)return;
  r[f]=v;
  if(f==='servicoId'){const serv=db.obra.find(o=>o.id===v);r.servico=serv?serv.servico:'';
    if(serv&&serv.status==='A iniciar')serv.status='Em andamento'}
  save();render();
}
function doDel(pid,id,btn){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  if(btn&&!sure(btn,'do'+id,'Excluir registro'))return;
  p.diarioObra=(p.diarioObra||[]).filter(r=>r.id!==id);save();render();
}
async function doFoto(pid,id,inp){
  const p=db.projects.find(x=>x.id===pid),r=p&&doReg(p,id);
  const files=[...(inp.files||[])];if(!r||!files.length)return;
  toast(files.length>1?'Enviando fotos…':'Enviando foto…');
  r.fotos=r.fotos||[];
  for(const f of files){try{r.fotos.push(await imgUp(f))}catch(e){toast('Uma foto não foi enviada.')}}
  save();render();toast('Foto(s) no diário.');
  inp.value='';
}
function doRmFoto(pid,id,i){
  const p=db.projects.find(x=>x.id===pid),r=p&&doReg(p,id);if(!r)return;
  r.fotos=(r.fotos||[]).filter((_,j)=>j!==i);save();render();
}
function doPendTarefa(pid,id){
  const p=db.projects.find(x=>x.id===pid),r=p&&doReg(p,id);if(!r||!r.pendencia)return;
  if(r.pendTarefaId&&db.tasks.some(t=>t.id===r.pendTarefaId)){toast('Essa pendência já virou tarefa.');return}
  const t={id:uid(),txt:'Obra: '+r.pendencia,resp:'',pid,gp:'Obra',
    status:(typeof ST!=='undefined'&&ST[0])||'Não iniciada',prazo:'',
    obs:'Pendência do diário de obra de '+fd(r.data)+(r.servico?' · '+r.servico:'')};
  db.tasks.push(t);r.pendTarefaId=t.id;save();render();
  toast('Pendência virou tarefa em Planejamento, Etapas e tarefas.');
}
function doRegHtml(p,r,edit){
  const fotos=(r.fotos||[]).map((src,i)=>`<span style="position:relative;display:inline-block"><img src="${esc(src)}" alt="Foto da obra em ${fd(r.data)}">${edit?`<button class="x" style="position:absolute;top:2px;right:2px;background:var(--surface);border-radius:50%" onclick="doRmFoto('${p.id}','${r.id}',${i})" aria-label="Remover foto">×</button>`:''}</span>`).join('');
  if(!edit)return `<div class="tcard do-reg" style="margin:0 0 12px">
    <b>${esc(r.servico||'Obra')}</b>
    <div class="do-meta"><span>${fd(r.data)}</span>${r.clima?`<span>${esc(r.clima)}</span>`:''}${r.equipe?`<span>Equipe: ${esc(r.equipe)}</span>`:''}</div>
    <p style="margin:8px 0 0">${esc(r.feito)}</p>
    ${r.material?`<p class="more" style="margin:6px 0 0">Material recebido: ${esc(r.material)}</p>`:''}
    ${r.ocorrencia?`<p class="more" style="margin:6px 0 0">Ocorrência: ${esc(r.ocorrencia)}</p>`:''}
    ${fotos?`<div class="do-fotos">${fotos}</div>`:''}
  </div>`;
  const inp=(f,l,v,ph)=>`<label>${l}<input class="ci" value="${esc(v||'')}" placeholder="${ph||''}" onchange="doSet('${p.id}','${r.id}','${f}',this.value)"></label>`;
  return `<div class="tcard do-reg" style="margin:0 0 12px">
    <div class="top" style="margin:0 0 8px;align-items:center">
      <b>${esc(r.servico||'Registro de obra')}</b>
      <span class="tools" style="align-items:center">
        <label class="hm-mdias"><input type="checkbox" style="width:auto"${r.vis!==false?' checked':''} onchange="doSet('${p.id}','${r.id}','vis',this.checked)"> visível pro cliente</label>
        <button class="x" onclick="doDel('${p.id}','${r.id}',this)" aria-label="Excluir registro">×</button>
      </span>
    </div>
    <div class="do-grid">
      <label>Data<input type="date" class="ci" value="${r.data||''}" onchange="doSet('${p.id}','${r.id}','data',this.value)"></label>
      <label>Serviço (cronograma de obra)<select class="ci" onchange="doSet('${p.id}','${r.id}','servicoId',this.value)">${doServOpts(p,r.servicoId)}</select></label>
      ${inp('clima','Clima',r.clima,'Ex.: ☀️ Céu limpo 30°')}
      ${inp('equipe','Equipe presente',r.equipe,'Ex.: pedreiro + ajudante, eletricista')}
    </div>
    <label style="display:grid;gap:4px;margin-top:10px;font-size:13px;color:var(--muted)">O que foi feito<textarea class="ci tcs" style="min-height:64px" onchange="doSet('${p.id}','${r.id}','feito',this.value)">${esc(r.feito||'')}</textarea></label>
    <div class="do-grid" style="margin-top:10px">
      ${inp('ocorrencia','Ocorrência',r.ocorrencia,'Ex.: chuva parou a concretagem')}
      ${inp('material','Material recebido',r.material,'Ex.: 20 sacos de cimento')}
      ${inp('pendencia','Pendência',r.pendencia,'Ex.: falta definir ponto da coifa')}
    </div>
    ${r.pendencia?`<div class="tcb"><button class="btn ghost" onclick="doPendTarefa('${p.id}','${r.id}')"${r.pendTarefaId?' disabled':''}>${r.pendTarefaId?'✓ Pendência já é tarefa':'Virar tarefa'}</button></div>`:''}
    ${fotos?`<div class="do-fotos">${fotos}</div>`:''}
    <label class="btn ghost" style="cursor:pointer;display:inline-block;margin-top:10px">📷 Adicionar foto<input type="file" accept="image/*" multiple style="display:none" onchange="doFoto('${p.id}','${r.id}',this)"></label>
  </div>`;
}
function diarioHtml(p){
  const l=diarioDe(p),hoje=iso(new Date());
  const dias=[...new Set(l.map(r=>r.data||''))];
  const legado=(p.diario||'').trim();
  return `<div class="top" style="margin-bottom:10px;align-items:center"><h2 style="margin:0">Diário de obra</h2>
    <div class="tools"><button class="lnk" onclick="ptab='ob';render()">Cronograma de obra</button>
    ${l.some(r=>r.vis!==false)?`<button class="btn ghost" onclick="diarioPdf('${p.id}')">Relatório PDF pro cliente</button>`:''}</div></div>
  <p class="more" style="margin-bottom:14px">Um registro por visita: foto, serviço do cronograma de obra, equipe, clima e pendência. Pendência vira tarefa num toque. Só o que estiver visível entra no portal e no PDF.</p>
  <div class="tcard do-form" style="margin:0 0 18px">
    <h3 style="margin:0">Registro rápido de hoje</h3>
    <div class="do-grid">
      <label>Data<input type="date" class="ci" id="do-data-${p.id}" value="${hoje}"></label>
      <label>Serviço (cronograma de obra)<select class="ci" id="do-serv-${p.id}">${doServOpts(p,'')}</select></label>
      <label>Clima<input class="ci" id="do-clima-${p.id}" value="${esc(diarioClimaAuto())}" placeholder="Preenche sozinho quando der"></label>
      <label>Equipe presente<input class="ci" id="do-equipe-${p.id}" placeholder="Quem estava na obra"></label>
    </div>
    <label>O que foi feito<textarea class="ci tcs" id="do-feito-${p.id}" style="min-height:70px" placeholder="Ex.: alvenaria do térreo até a 8ª fiada, caixaria da viga pronta"></textarea></label>
    <div class="do-grid">
      <label>Ocorrência<input class="ci" id="do-ocor-${p.id}" placeholder="Opcional"></label>
      <label>Material recebido<input class="ci" id="do-mat-${p.id}" placeholder="Opcional"></label>
      <label>Pendência<input class="ci" id="do-pend-${p.id}" placeholder="Opcional, vira tarefa depois"></label>
    </div>
    <div><button class="btn" onclick="doAdd('${p.id}')">Salvar registro</button></div>
  </div>
  ${l.length?dias.map(d=>`<h3 class="do-dia">${d?parse(d).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}):'Sem data'}</h3>${l.filter(r=>(r.data||'')===d).map(r=>doRegHtml(p,r,true)).join('')}`).join('')
    :'<p class="empty">Nenhum registro ainda. Na próxima visita à obra, salva o primeiro aqui pelo celular.</p>'}
  ${legado?`<details style="margin-top:22px"><summary style="cursor:pointer;font-weight:600">Anotações antigas do diário (preservadas)</summary><div class="nt" style="margin-top:10px">${(typeof cleanHtml==='function'&&cleanHtml(p.diario))||esc(String(p.diario).replace(/<[^>]+>/g,' '))}</div></details>`:''}`;
}
function diarioPortalHtml(p){
  const l=diarioDe(p).filter(r=>r.vis!==false);
  return `<h2>Diário de obra</h2><p class="more" style="margin-bottom:14px">O andamento da obra, visita a visita, com foto.</p>
  ${l.length?l.map(r=>doRegHtml(p,r,false)).join(''):'<p class="empty">Nenhum registro de obra ainda.</p>'}`;
}
function diarioPdf(pid){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const l=diarioDe(p).filter(r=>r.vis!==false).slice().reverse();
  if(!l.length){toast('Nenhum registro visível pro cliente ainda.');return}
  const d=document.createElement('div');d.className='lpr';
  d.innerHTML=`<div class="pdq"><div class="pdh"><div class="pdl"><div class="brand" role="img" aria-label="Logo"></div></div><div class="pdt">Diário de obra</div></div>
  <table class="pdi"><tr><th>Cliente</th><td>${esc(cn(p.cid))}${p.nome?' · '+esc(p.nome):''}</td></tr>
  <tr><th>Endereço</th><td>${esc(p.endereco||p.cidade||'')||'&nbsp;'}</td></tr>
  <tr><th>Emitido em</th><td>${fd(iso(new Date()))}</td></tr></table>
  ${l.map(r=>`<div class="pdb">${fd(r.data)}${r.servico?' · '+esc(r.servico):''}</div>
    <p>${esc(r.feito)}</p>
    ${[r.clima?'Clima: '+r.clima:'',r.equipe?'Equipe: '+r.equipe:'',r.material?'Material recebido: '+r.material:'',r.ocorrencia?'Ocorrência: '+r.ocorrencia:''].filter(Boolean).map(x=>`<p class="pds">${esc(x)}</p>`).join('')}
    ${(r.fotos||[]).length?`<div>${r.fotos.map(src=>`<img src="${esc(src)}" alt="" style="max-width:220px;max-height:165px;object-fit:cover;border-radius:4px;margin:4px 6px 4px 0">`).join('')}</div>`:''}`).join('')}
  </div>`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const done=()=>{d.remove();document.body.classList.remove('pl')};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(i=>!i.complete);
  if(!im.length)go();else Promise.race([Promise.all(im.map(i=>new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}
