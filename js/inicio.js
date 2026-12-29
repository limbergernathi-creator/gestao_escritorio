/* inicio.js - Página inicial (resumo do escritório), prazos do cliente
   (marcos na visão geral do projeto, fonte única do prazo do cliente),
   feriados e cronograma.
   Ajuste 27/12/2026: inicial sem galeria/rotas/card de contagem; tarefas
   por status em 2/3, próximos prazos e projetos em lista em 1/3,
   pendências, agenda do escritório com pílulas pro cronograma.
   Marcos do cliente ficam em p.marcosCli, sem apagar dado antigo. */

/* ================= prazos do cliente (marcos) ================= */
const MARCO_TIPOS=['Briefing','Aprovação de etapa','Pagamento','Documento','Escolha de material'];
const MARCO_COR='#a38a3c';
const marcosDe=(p,k)=>(p&&p.marcosCli||[]).filter(m=>!k||m.etapaK===k);
const marcoAberto=m=>m&&m.status!=='resolvido';
function marcoPrazoCalc(criado,dias){const n=Math.max(1,Math.floor(Number(dias)||5));return typeof shiftBiz==='function'?shiftBiz(criado||iso(new Date()),n):fim(nextBiz(criado||iso(new Date())),n)}
/* dias úteis de atraso: prazo sexta, resolve segunda = 1 */
function marcoAtraso(m,ate){if(!m||!m.prazo)return 0;const f=ate||m.resolvidoEm||iso(new Date());if(f<=m.prazo)return 0;return typeof bizCount==='function'?bizCount(m.prazo,f):0}
function marcoDiferenca(m){if(!m||!m.prazo||!m.resolvidoEm)return 0;if(m.resolvidoEm>m.prazo)return marcoAtraso(m);if(m.resolvidoEm<m.prazo&&typeof bizCount==='function')return -bizCount(m.resolvidoEm,m.prazo);return 0}
function marcoEtapaAtualK(p){const l=stgL(p),x=l.find(y=>y.n===p.etapa);return x?x.k:(l[0]||{}).k||''}
function marcoCriar(p,o){
  if(!p)return null;o=o||{};
  p.marcosCli=p.marcosCli||[];
  if(o.refId){const ja=p.marcosCli.find(m=>m.refId===o.refId&&marcoAberto(m));if(ja)return ja}
  const criado=o.criado||iso(new Date()),dias=Math.max(1,Math.floor(Number(o.prazoDias)||5));
  const m={id:uid(),tipo:MARCO_TIPOS.includes(o.tipo)?o.tipo:'Documento',
    titulo:(o.titulo||'').trim()||'Retorno do cliente',
    etapaK:o.etapaK||marcoEtapaAtualK(p),criado,prazoDias:dias,
    prazo:o.prazo||marcoPrazoCalc(criado,dias),status:'aguardando',
    resolvidoEm:'',origem:o.origem||'manual',refId:o.refId||'',diasAjustados:0};
  p.marcosCli.push(m);
  /* Unificação 27/12/2026: o marco é a fonte única do prazo do cliente.
     Marco criado na mão (visão geral) gera a ação respondível no portal
     ligada a ele; briefing/aprovação/entrega já têm o objeto respondível
     próprio (pform/apr/entrega) e só apontam pro marco pelo refId.
     Pagamento não vira ação de portal: é só prazo registrado. */
  if(o.portal&&typeof db!=='undefined'&&Array.isArray(db.apr)){
    const a={id:uid(),pid:p.id,tipo:m.tipo==='Aprovação de etapa'?'Aprovação':'Tarefa do cliente',
      titulo:m.titulo,desc:o.desc||'',prazoDias:m.prazoDias,prazo:m.prazo,
      status:'Aguardando',resposta:'',marcoId:m.id,origemMarco:true};
    db.apr.push(a);m.refId=a.id;m.origem='manual-portal';
  }
  /* reaproveita o "aguardando cliente" existente pro portal avisar,
     sem criar um segundo sistema de pausa */
  if(!p.aguard)p.aguard={desde:criado,ate:m.prazo,motivo:m.titulo,marcoId:m.id};
  return m;
}
function marcoPromoveAguard(p){
  if(!p||p.aguard)return;
  const m=marcosDe(p).filter(marcoAberto).sort((a,b)=>String(a.prazo||'9999').localeCompare(String(b.prazo||'9999')))[0];
  if(m)p.aguard={desde:m.criado,ate:m.prazo,motivo:m.titulo,marcoId:m.id};
}
function marcoSyncAguard(p,m){
  if(p&&m&&p.aguard&&p.aguard.marcoId===m.id){p.aguard.ate=m.prazo;p.aguard.motivo=m.titulo}
}
function marcoShift(p,m,N){
  if(!p||!m||N<=0)return;
  const pi=m.prazo?iso(addD(parse(m.prazo),1)):iso(new Date());
  const L=stgL(p),ix=L.findIndex(x=>x.k===m.etapaK);
  p.cr=p.cr||{};
  L.forEach((x,j)=>{
    if(ix>=0&&j<=ix)return; /* só etapas seguintes à do marco */
    const c=p.cr[x.k];if(!c||!c.ini)return;
    const f=fim(c.ini,cDias(c));
    if(c.ini>=pi)c.ini=shiftBiz(c.ini,N);
    else if(f&&f>=pi){
      if(c.subs&&c.subs.length){const sc=subCalc(p,x.k),t=sc.find(z=>z.a&&z.b&&z.a<=pi&&z.b>=pi)||sc[sc.length-1];if(t)t.x.dias=(Number(t.x.dias)||0)+N}
      else c.dias=(Number(c.dias)||0)+N;
    }
  });
  db.tasks.forEach(t=>{if(t.pid===p.id&&!dn(t)&&t.prazo&&t.prazo>=pi){t.prazo=shiftBiz(t.prazo,N);if(t.bd)t.bd=t.prazo}});
  (db.obra||[]).forEach(o=>{if(o.pid===p.id&&o.ini&&o.ini>=pi&&o.status!=='Concluído')o.ini=shiftBiz(o.ini,N)});
  p.pausas=[...(p.pausas||[]),{ini:pi,fim:m.resolvidoEm||iso(new Date()),dias:N,motivo:'Cliente: '+m.titulo,marcoId:m.id}];
}
/* fecha o marco; se atrasou, empurra as etapas seguintes e registra.
   Não chama save/render: quem chama decide (fluxos do cliente já salvam). */
function marcoFechar(p,m,quando){
  if(!p||!m||!marcoAberto(m))return m;
  m.status='resolvido';m.resolvidoEm=quando||iso(new Date());
  const total=marcoAtraso(m),falta=total-(Number(m.diasAjustados)||0);
  if(falta>0){marcoShift(p,m,falta);m.diasAjustados=total}
  /* ação do portal ligada ao marco fecha junto (responder lá ou aqui é o mesmo fato) */
  if(typeof db!=='undefined'&&Array.isArray(db.apr)){
    const a=db.apr.find(x=>x.id===m.refId&&x.status==='Aguardando');
    if(a){a.status=a.tipo==='Aprovação'?'Aprovado':'Concluída';if(!a.resposta)a.resposta='Resolvido pelo escritório na visão geral.'}
  }
  if(p.aguard&&p.aguard.marcoId===m.id){delete p.aguard;marcoPromoveAguard(p)}
  return m;
}
function marcoFecharRef(pid,refId){
  const p=db.projects.find(x=>x.id===pid);if(!p||!refId)return;
  marcosDe(p).filter(m=>m.refId===refId&&marcoAberto(m)).forEach(m=>marcoFechar(p,m));
}
function marcoAdd(pid){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  const g=id=>(document.getElementById(id)||{}).value||'';
  const titulo=g('mc-tit-'+pid).trim();
  if(!titulo){toast('Diga o que o cliente precisa responder ou entregar.');return}
  /* uma seleção só no formulário: a etapa a que o marco se liga.
     O tipo nasce Documento e pode ser trocado na linha do marco. */
  marcoCriar(p,{tipo:'Documento',titulo,etapaK:g('mc-et-'+pid),
    prazoDias:Number(g('mc-dias-'+pid))||5,origem:'manual',portal:true});
  save();render();toast('Prazo do cliente criado. Ele aparece no portal pra responder.');
}
function marcoSet(pid,id,f,v){
  const p=db.projects.find(x=>x.id===pid),m=p&&marcosDe(p).find(x=>x.id===id);if(!m)return;
  if(f==='prazoDias'){m.prazoDias=Math.max(1,Math.floor(Number(v)||5));m.prazo=marcoPrazoCalc(m.criado,m.prazoDias)}
  else if(f==='prazo'){m.prazo=v;if(v&&typeof bizCount==='function')m.prazoDias=Math.max(1,bizCount(m.criado,v))}
  else m[f]=v;
  marcoSyncAguard(p,m);
  if(typeof db!=='undefined'&&Array.isArray(db.apr)){const a=db.apr.find(x=>x.id===m.refId);if(a){a.prazo=m.prazo;a.prazoDias=m.prazoDias;if(f==='titulo')a.titulo=m.titulo}}
  save();render();
}
function marcoResolve(pid,id,btn){
  const p=db.projects.find(x=>x.id===pid),m=p&&marcosDe(p).find(x=>x.id===id);if(!m)return;
  const N=marcoAtraso(m,iso(new Date()))-(Number(m.diasAjustados)||0);
  if(N>0&&btn&&!sure(btn,'mcr'+id,'Confirmar: resolver e empurrar +'+N+' dia'+(N>1?'s':'')+' útil'+(N>1?'eis':'')))return;
  marcoFechar(p,m);save();render();
  toast(N>0?'Marco resolvido. Etapas seguintes empurradas em '+N+' dia'+(N>1?'s':'')+' útil'+(N>1?'eis':'')+' pelo atraso do cliente.':'Marco do cliente resolvido dentro do prazo.');
}
function marcoReopen(pid,id){
  const p=db.projects.find(x=>x.id===pid),m=p&&marcosDe(p).find(x=>x.id===id);if(!m)return;
  m.status='aguardando';m.resolvidoEm='';
  if(typeof db!=='undefined'&&Array.isArray(db.apr)){const a=db.apr.find(x=>x.id===m.refId);if(a&&a.origemMarco)a.status='Aguardando'}
  if(!p.aguard)p.aguard={desde:m.criado,ate:m.prazo,motivo:m.titulo,marcoId:m.id};
  save();render();
}
function marcoDel(pid,id,btn){
  const p=db.projects.find(x=>x.id===pid);if(!p)return;
  if(btn&&!sure(btn,'mcd'+id,'Excluir marco'))return;
  const alvo=marcosDe(p).find(m=>m.id===id);
  p.marcosCli=marcosDe(p).filter(m=>m.id!==id);
  if(alvo&&typeof db!=='undefined'&&Array.isArray(db.apr))
    db.apr=db.apr.filter(a=>!(a.id===alvo.refId&&a.origemMarco));
  if(p.aguard&&p.aguard.marcoId===id){delete p.aguard;marcoPromoveAguard(p)}
  save();render();
}
function marcoStatusTxt(m){
  const hoje=iso(new Date());
  if(!marcoAberto(m)){const d=marcoDiferenca(m);
    return (m.resultado?m.resultado+' em ':'Resolvido em ')+fd(m.resolvidoEm)+(m.resolvidoPor?' por '+m.resolvidoPor:'')+(m.resolvidoTs?' às '+new Date(m.resolvidoTs).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'')+(d>0?' · '+d+' dia'+(d>1?'s':'')+' útil'+(d>1?'eis':'')+' de atraso do cliente':d<0?' · '+(-d)+' dia'+(d<-1?'s':'')+' útil'+(d<-1?'eis':'')+' antes do prazo':' · no prazo')}
  if(m.prazo&&m.prazo<hoje){const N=marcoAtraso(m,hoje);
    return 'Vencido em '+fd(m.prazo)+' · '+N+' dia'+(N>1?'s':'')+' útil'+(N>1?'eis':'')+' de atraso do cliente até hoje'}
  return 'Cliente responde até '+fd(m.prazo)+' ('+(m.prazoDias||5)+' dias úteis)';
}
function marcoRowHtml(p,m,edit){
  const hoje=iso(new Date()),venc=marcoAberto(m)&&m.prazo&&m.prazo<hoje;
  const et=(stgL(p).find(x=>x.k===m.etapaK)||{}).n||'';
  if(!edit)return `<div class="hm-marco${venc?' venc':''}${marcoAberto(m)?'':' ok'}"><span class="hm-mdot">◆</span><span><b>${esc(m.titulo)}</b><small>${esc(m.tipo)} · responsável: cliente${et?' · etapa '+esc(etNome(et)):''} · ${esc(marcoStatusTxt(m))}</small></span></div>`;
  return `<div class="hm-marco ed${venc?' venc':''}${marcoAberto(m)?'':' ok'}">
    <span class="hm-mdot">◆</span>
    <div class="hm-mfields">
      <input class="ci" style="flex:2;min-width:170px" value="${esc(m.titulo)}" onchange="marcoSet('${p.id}','${m.id}','titulo',this.value)" aria-label="O que o cliente precisa responder">
      <select class="ci" onchange="marcoSet('${p.id}','${m.id}','tipo',this.value)" aria-label="Tipo do prazo do cliente">${MARCO_TIPOS.map(t=>`<option${t===m.tipo?' selected':''}>${t}</option>`).join('')}</select>
      <select class="ci" onchange="marcoSet('${p.id}','${m.id}','etapaK',this.value)" aria-label="Etapa do marco">${stgL(p).map(x=>`<option value="${x.k}"${x.k===m.etapaK?' selected':''}>${esc(etNome(x.n))}</option>`).join('')}</select>
      <label class="hm-mdias"><input type="number" min="1" class="ci" style="width:64px" value="${m.prazoDias||5}" onchange="marcoSet('${p.id}','${m.id}','prazoDias',this.value)" aria-label="Prazo em dias úteis"> dias úteis</label>
      <input type="date" class="ci" value="${m.prazo||''}" onchange="marcoSet('${p.id}','${m.id}','prazo',this.value)" aria-label="Prazo do cliente">
      <span class="hm-mst${venc?' late':''}">${esc(marcoStatusTxt(m))}</span>
      ${marcoAberto(m)
        ?`<button class="btn ghost" onclick="marcoResolve('${p.id}','${m.id}',this)">Cliente respondeu</button>`
        :`<button class="btn ghost" onclick="marcoReopen('${p.id}','${m.id}')">Reabrir</button>`}
      <button class="x" onclick="marcoDel('${p.id}','${m.id}',this)" aria-label="Excluir marco">×</button>
    </div>
  </div>`;
}
/* bloco na visão geral do projeto: único lugar de criar prazo do cliente */
function marcosHtml(p){
  const l=marcosDe(p).slice().sort((a,b)=>(marcoAberto(a)?0:1)-(marcoAberto(b)?0:1)||String(a.prazo||'9999').localeCompare(String(b.prazo||'9999')));
  const venc=l.filter(m=>marcoAberto(m)&&m.prazo&&m.prazo<iso(new Date()));
  const ow=typeof OW!=='function'||OW();
  return `<div class="tcard hm-marcos">
    <h3>◆ Prazos do cliente <span class="cnt">${l.filter(marcoAberto).length} aguardando</span></h3>
    <p class="more" style="padding:0 0 8px">Único lugar de criar prazo do cliente. O marco aparece no portal pra ele responder; briefing e aprovação enviados criam o marco sozinhos. Se passar do prazo, as etapas seguintes empurram pelos dias úteis de atraso e fica registrado que o atraso é do cliente.</p>
    ${venc.map(m=>`<div class="att" style="margin-bottom:8px"><b>${esc(m.titulo)}</b> venceu em ${fd(m.prazo)}: ${marcoAtraso(m,iso(new Date()))} dia(s) útil(eis) de atraso do cliente até hoje. Se ele responder hoje, as etapas seguintes empurram esse tanto.</div>`).join('')}
    ${l.map(m=>marcoRowHtml(p,m,ow)).join('')||'<p class="empty" style="padding:6px 0">Nenhum prazo do cliente neste projeto ainda.</p>'}
    ${(p.pausas||[]).length?`<p class="more" style="padding:6px 0 0">Ajustes anteriores por espera do cliente: ${p.pausas.map(x=>'+'+x.dias+' dia(s) útil(eis) ('+fd(x.ini)+' a '+fd(x.fim)+')').join(' · ')}</p>`:''}
    ${ow?`<div class="hm-madd">
      <input class="ci" id="mc-tit-${p.id}" style="flex:2;min-width:190px" placeholder="+ Prazo do cliente (ex.: aprovar o 3D R00)" onkeydown="if(event.key==='Enter')marcoAdd('${p.id}')">
      <label class="hm-mdias">etapa <select class="ci" id="mc-et-${p.id}" aria-label="Etapa a que o marco se liga">${stgL(p).map(x=>`<option value="${x.k}"${x.n===p.etapa?' selected':''}>${esc(etNome(x.n))}</option>`).join('')}</select></label>
      <label class="hm-mdias"><input type="number" min="1" class="ci" id="mc-dias-${p.id}" style="width:64px" value="5" aria-label="Prazo em dias úteis"> dias úteis</label>
      <button class="btn" onclick="marcoAdd('${p.id}')">Adicionar marco do cliente</button>
    </div>`:''}
  </div>`;
}

/* Migração da unificação: check antigo do portal (p.acao), ação antiga
   aguardando e briefing antigo publicado sem marco viram marco, uma vez.
   Nada é apagado: p.acaoTxt fica guardado, apr/pform continuam respondíveis. */
function marcosMigra(p){
  if(!p||typeof db==='undefined')return false;
  let mudou=false;
  const temRef=ref=>marcosDe(p).some(m=>m.refId===ref&&marcoAberto(m));
  if(p.acao&&!temRef('acao-antiga')){
    marcoCriar(p,{tipo:'Documento',titulo:(p.acaoTxt||'').trim()||'Ação do cliente necessária',
      prazoDias:5,origem:'acao-antiga',refId:'acao-antiga',portal:true});
    p.acao=false;mudou=true;
  }
  if(p.aguard&&!marcosDe(p).some(m=>m.id===p.aguard.marcoId&&marcoAberto(m))&&!temRef('aguard-antigo')){
    const m=marcoCriar(p,{tipo:'Documento',titulo:p.aguard.motivo||'Retorno do cliente',
      criado:p.aguard.desde||undefined,prazo:p.aguard.ate||'',prazoDias:5,
      origem:'aguard-antigo',refId:'aguard-antigo',portal:true});
    if(m){p.aguard.marcoId=m.id;p.aguard.ate=m.prazo;mudou=true}
  }
  (db.apr||[]).filter(a=>a.pid===p.id&&a.status==='Aguardando'&&!a.marcoId&&!temRef(a.id)).forEach(a=>{
    const m=marcoCriar(p,{tipo:a.tipo==='Aprovação'?'Aprovação de etapa':a.tipo==='Formulário'?'Briefing':'Documento',
      titulo:a.titulo||'Retorno do cliente',prazoDias:Number(a.prazoDias)||5,prazo:a.prazo||'',
      origem:'aprovacao',refId:a.id});
    if(m){a.prazo=m.prazo;a.marcoId=m.id;mudou=true}
  });
  (db.pform||[]).filter(f=>f.pid===p.id&&f.ativo&&f.status!=='respondido'&&!f.marcoId&&!temRef(f.id)).forEach(f=>{
    const m=marcoCriar(p,{tipo:'Briefing',titulo:'Responder '+f.nome,
      prazoDias:Number(f.prazoDias)||5,prazo:f.prazo||'',origem:'briefing',refId:f.id});
    if(m){f.prazo=m.prazo;f.marcoId=m.id;mudou=true}
  });
  if(typeof entAprSync==='function'&&entAprSync(p))mudou=true; /* análise etapa 3: entrega aguardando responde no portal */
  if(mudou&&typeof save==='function')save();
  return mudou;
}

/* ================= pendências da inicial ================= */
function homePendencias(){
  const hoje=iso(new Date()),em3=iso(addD(new Date(),3)),out=[];
  const push=(ord,icone,titulo,detalhe,click)=>out.push({ord,icone,titulo,detalhe,click});
  /* parcela vencida ou vencendo em até 3 dias */
  (db.fin||[]).filter(f=>f.tipo!=='Custo'&&!f.pago&&f.data&&f.data<=em3)
    .sort((a,b)=>a.data.localeCompare(b.data)).forEach(f=>{
      const venc=f.data<hoje;
      push(venc?0:3,'💸',(venc?'Parcela vencida: ':'Parcela vencendo: ')+(f.desc||'Parcela'),
        [pn(f.pid),cn(f.cid),brl(f.valor),(venc?'venceu em ':'vence em ')+fd(f.data),'cobrar no Pix pelo Financeiro'].filter(Boolean).join(' · '),
        `fm='${f.data.slice(0,7)}';nav('fin')`);
    });
  /* marcos do cliente vencidos (aprovação, briefing e demais tipos) */
  db.projects.filter(p=>p.etapa!=='Entregue').forEach(p=>{
    marcosMigra(p);
    marcosDe(p).filter(m=>marcoAberto(m)&&m.prazo&&m.prazo<hoje).forEach(m=>{
      /* briefing oculto no portal não está esperando o cliente */
      if(m.origem==='briefing'){const f=(db.pform||[]).find(x=>x.id===m.refId);if(f&&!f.ativo)return}
      push(1,m.tipo==='Briefing'?'📝':'◆',
        (m.tipo==='Briefing'?'Briefing não respondido: ':m.tipo==='Aprovação de etapa'?'Aprovação esperando o cliente: ':'Prazo do cliente vencido: ')+m.titulo,
        p.nome+' · venceu em '+fd(m.prazo)+' · '+marcoAtraso(m,hoje)+' dia(s) útil(eis) de atraso do cliente',
        `nav('project','${p.id}');ptab='vg';render()`);
    });
    /* ação/briefing antigos já viraram marco em marcosMigra: pendência lê só o marco */
  });
  /* proposta de lead enviada e sem resposta há 5+ dias úteis */
  (db.orc||[]).filter(o=>o.status==='Enviado'&&!o.aprov).forEach(o=>{
    const desde=o.enviadoEm||o.data;if(!desde)return;
    const dias=typeof bizCount==='function'?bizCount(desde,hoje):0;
    if(dias>=5)push(2,'📨','Proposta sem resposta: '+(cn(o.cid)||o.nome),
      o.nome+' · enviada em '+fd(desde)+' · '+dias+' dias úteis sem resposta',
      `ot='list';oc='${o.id}';nav('orc')`);
  });
  /* tarefa atrasada, qualquer responsável */
  db.tasks.filter(t=>t.pid&&!dn(t)&&t.prazo&&t.prazo<hoje) /* avulsa de agenda não entra no resumo (29/12/2026) */
    .sort((a,b)=>a.prazo.localeCompare(b.prazo)).forEach(t=>{
      push(1,'⏰','Tarefa atrasada: '+t.txt,
        [pn(t.pid),t.resp||'sem responsável','prazo '+fd(t.prazo)].filter(Boolean).join(' · '),
        t.pid?`nav('project','${t.pid}')`:`nav('tasks')`);
    });
  return out.sort((a,b)=>a.ord-b.ord);
}

/* ================= página inicial ================= */
let hmTab='agenda',hmPer='sem',hmClimaOpen=false;
function homeAgendaList(){
  const decoFn=typeof deco==='function'?deco:(x=>x);
  const toE=x=>decoFn({id:x.id,k:'e',data:x.data,hora:x.hora,fim:x.fim,titulo:x.titulo,ok:x.ok,resp:x.resp,cat:catOf(x),pid:x.pid,sub:pn(x.pid)||cn(x.cid)});
  const toT=x=>decoFn({id:x.id,k:'t',data:tkDate(x),hora:x.bi,fim:x.bf,titulo:x.txt,ok:dn(x),resp:x.resp,cat:x.tipo||'Tarefa',pid:x.pid,sub:pn(x.pid)});
  return db.events.filter(x=>x.cat!=='Pessoal'&&x.off!==false).map(toE)
    .concat(db.tasks.filter(x=>x.pid&&x.resp&&tkDate(x)).map(toT)); /* avulsa fica só na agenda da pessoa; prazo sem horário entra no topo do dia */
}
function homeAgendaMes(){
  const [y,m]=cm.split('-').map(Number),first=new Date(y,m-1,1),
    st=addD(first,-first.getDay()),nw=Math.ceil((first.getDay()+new Date(y,m,0).getDate())/7),
    hoje=iso(new Date()),list=homeAgendaList();
  const lb=first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  let out='';
  for(let w=0;w<nw;w++){
    const ws=addD(st,w*7);
    out+='<div class="hm-mw">'+[...Array(7)].map((_,i)=>{
      const d=addD(ws,i),k=iso(d),ev=list.filter(x=>x.data===k).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
      return `<div class="hm-md${k===hoje?' today':''}${d.getMonth()!==m-1?' oth':''}"><b>${d.getDate()}</b>
        ${ev.slice(0,3).map(x=>`<button class="hm-mev" style="background:${x.color};${x.lt?'color:#3b3028':''}" title="${esc(x.titulo)}${x.resp?' · '+esc(x.resp):''}" onclick="${x.k==='t'?`openTk('${x.id}',this.getBoundingClientRect())`:`openEv('${x.id}',null,this.getBoundingClientRect())`}">${x.hora?esc(x.hora)+' ':''}${esc(x.titulo)}</button>`).join('')}
        ${ev.length>3?`<small class="mu">+${ev.length-3} mais</small>`:''}</div>`;
    }).join('')+'</div>';
  }
  return `<div class="tools" style="margin-bottom:12px"><button class="btn ghost" onclick="cmShift(-1)">Anterior</button><button class="btn ghost" onclick="cm=iso(new Date()).slice(0,7);render()">Hoje</button><button class="btn ghost" onclick="cmShift(1)">Próximo</button><b style="align-self:center;text-transform:capitalize;margin-left:8px">${lb}</b></div>
  <div class="tw"><div style="min-width:680px"><div class="cmh">${['dom.','seg.','ter.','qua.','qui.','sex.','sáb.'].map(x=>`<span>${x}</span>`).join('')}</div>${out}</div></div>`;
}
function homeAgendaHtml(){
  const pills=`<div class="hm-pills" role="tablist" aria-label="Agenda ou cronograma">
    <button class="${hmTab==='agenda'?'on':''}" onclick="hmTab='agenda';render()">Agenda do escritório</button>
    <button class="${hmTab==='cronCal'?'on':''}" onclick="hmTab='cronCal';render()">Cronograma · calendário</button>
    <button class="${hmTab==='cronTl'?'on':''}" onclick="hmTab='cronTl';render()">Cronograma · linha do tempo</button>
  </div>`;
  if(hmTab==='cronCal')return pills+monthCal();
  if(hmTab==='cronTl')return pills+tlHtml(allItems());
  const navSem=`<div class="tools" style="margin-bottom:12px">
    <button class="btn ghost${hmPer==='sem'?' on':''}" onclick="hmPer='sem';render()">Semana</button>
    <button class="btn ghost${hmPer==='mes'?' on':''}" onclick="hmPer='mes';render()">Mês</button>
    ${hmPer==='sem'?`<button class="btn ghost" onclick="apo--;render()">Anterior</button><button class="btn ghost" onclick="apo=0;render()">Hoje</button><button class="btn ghost" onclick="apo++;render()">Próxima</button>`:''}
  </div>`;
  return pills+navSem+(hmPer==='mes'?homeAgendaMes():gridWeek(homeAgendaList(),true,'',true));
}
/* Capa da página inicial (27/12/2026): fica em db.look.homeCover, que já
   sincroniza em meta/look. A imagem entra pelo mesmo imgUp das fotos dos
   itens (reduz pra 900px em jpeg), seja escolhida no computador ou colada
   da área de transferência. Sem capa, o cabeçalho volta ao desenho normal. */
const homeCoverDe=()=>String((db.look||{}).homeCover||'');
const homeCoverPode=()=>typeof OW!=='function'||OW();
async function homeCoverFile(f){
  if(!f||!homeCoverPode())return;
  if(!/^image\//.test(f.type||'')){toast('Isso que tu escolheu não é uma imagem.');return}
  toast('Enviando capa…');
  try{
    const src=typeof imgUp==='function'?await imgUp(f):'';
    if(!src)throw new Error('sem imagem');
    db.look=db.look||{};db.look.homeCover=src;save();render();toast('Capa da inicial atualizada.');
  }catch(e){toast('Não foi possível ler essa imagem.')}
}
async function homeCoverInput(inp){
  const f=inp&&inp.files&&inp.files[0];
  await homeCoverFile(f);
  if(inp)inp.value='';
}
function homeCoverPaste(ev){
  if(!homeCoverPode())return;
  const f=typeof pasteImgFile==='function'?pasteImgFile(ev):null;
  if(!f)return;
  ev.preventDefault();ev.stopPropagation();homeCoverFile(f);
}
async function homeCoverPasteBtn(){
  if(!homeCoverPode())return;
  try{
    const f=typeof clipImgFile==='function'?await clipImgFile():null;
    if(!f){toast('Não tem imagem copiada. Copia a foto e tenta de novo, ou clica no topo da inicial e aperta Ctrl+V.');return}
    homeCoverFile(f);
  }catch(e){toast('Teu navegador não deixou ler a área de transferência. Clica no topo da inicial e aperta Ctrl+V.')}
}
function homeCoverRemove(btn){
  if(!homeCoverPode())return;
  if(btn&&typeof sure==='function'&&!sure(btn,'hmcover','Remover capa?'))return;
  if(db.look)delete db.look.homeCover;
  save();render();toast('Capa removida.');
}
/* Com capa, nenhum botão fica sobre a foto: clicar na capa abre o menu
   discreto com trocar, colar e remover. Sem capa, só o Adicionar capa. */
function homeCoverFora(ev){
  const m=document.getElementById('hm-cover-menu');
  if(!m||m.hidden)return;
  if(ev.target&&ev.target.closest&&ev.target.closest('.hm-head.cover'))return;
  m.hidden=true;
}
function homeCoverClique(ev){
  if(!homeCoverPode()||!homeCoverDe())return;
  const t=ev&&ev.target;
  if(t&&t.closest&&t.closest('.hm-clima-wrap,.hm-cover-menu'))return;
  const m=document.getElementById('hm-cover-menu');if(!m)return;
  m.hidden=!m.hidden;
  if(!m.hidden&&!window.__hmCoverFora){window.__hmCoverFora=1;document.addEventListener('click',homeCoverFora)}
}
function homeCoverTecla(ev){
  const m=document.getElementById('hm-cover-menu');if(!m)return;
  if(ev.key==='Escape'){m.hidden=true;return}
  if((ev.key==='Enter'||ev.key===' ')&&ev.target===ev.currentTarget){ev.preventDefault();homeCoverClique(ev)}
}
function homeCoverMenuHtml(){
  if(!homeCoverPode()||!homeCoverDe())return '';
  return `<div class="hm-cover-menu" id="hm-cover-menu" hidden onclick="event.stopPropagation()">
    <label class="hm-cover-btn" title="Escolher imagem do computador">📷 Trocar capa<input type="file" accept="image/*" style="display:none" onchange="homeCoverInput(this)"></label>
    <button type="button" class="hm-cover-btn" onclick="homeCoverPasteBtn()" title="Colar imagem copiada">📋 Colar</button>
    <button type="button" class="hm-cover-btn" onclick="homeCoverRemove(this)">Remover</button>
  </div>`;
}
function homeCoverActsHtml(comCapa){
  if(!homeCoverPode()||comCapa)return '';
  return `<div class="hm-cover-acts">
    <label class="hm-cover-btn" title="Escolher imagem do computador">📷 Adicionar capa<input type="file" accept="image/*" style="display:none" onchange="homeCoverInput(this)"></label>
  </div>`;
}
function vHome(){
  const h=new Date().getHours(),g=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite',hoje=iso(new Date());
  const and=db.projects.filter(p=>p.etapa!=='Entregue')
    .sort((a,b)=>(typeof projParado==='function'&&projParado(a)?1:0)-(typeof projParado==='function'&&projParado(b)?1:0));
  /* tarefas por status, responsável visível; na coluna Não iniciada só
     entra tarefa com responsável definido (pedido dela, só nessa coluna).
     Contador e "+N tarefas" usam a mesma lista filtrada. */
  const tks=db.tasks.filter(t=>t.pid&&!dn(t)) /* tarefas avulsas das agendas fora do resumo do escritório (29/12/2026) */.sort((a,b)=>String(a.prazo||'9999').localeCompare(String(b.prazo||'9999')));
  const boardHtml=`<div class="hm-board">${ST.slice(0,3).map(st=>{
    const l=tks.filter(t=>(t.status||ST[0])===st&&(st!==ST[0]||String(t.resp||'').trim()));
    return `<div class="kc" ondragover="event.preventDefault()" ondragenter="this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="this.classList.remove('ov');dropK(event,'${st}')">
      <h3 class="kh ${stc(st)}">${st}<span>${l.length}</span></h3>
      ${l.slice(0,6).map(t=>kcard(t,{who:1})).join('')||'<small class="more">Nenhuma tarefa</small>'}
      ${l.length>6?`<button class="lnk" onclick="nav('tasks')">+ ${l.length-6} tarefas</button>`:''}
    </div>`;
  }).join('')}</div>`;
  /* próximos prazos: etapas, marcos do cliente e tarefas, vencidos primeiro */
  const prz=[];
  and.forEach(p=>{
    stgOf(p).forEach(([k,n])=>{const d=stFim(p,k);if(d)prz.push({d,rot:n+' · '+p.nome,cli:false,pid:p.id})});
    marcosDe(p).filter(m=>marcoAberto(m)&&m.prazo).forEach(m=>prz.push({d:m.prazo,rot:'◆ Cliente: '+m.titulo+' · '+p.nome,cli:true,pid:p.id}));
  });
  tks.filter(t=>t.prazo).forEach(t=>prz.push({d:t.prazo,rot:t.txt+(pn(t.pid)?' · '+pn(t.pid):''),cli:false,pid:t.pid||''}));
  const przOrd=prz.slice().sort((a,b)=>a.d.localeCompare(b.d));
  const prazoRow=x=>`<button class="hm-prazo${x.d<hoje?' venc':''}${x.cli?' cli':''}" ${x.pid?`onclick="nav('project','${x.pid}')"`:'disabled'}>
      <span class="hm-pdata"><b>${x.d.slice(8,10)}</b><small>${parse(x.d).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</small></span>
      <span class="hm-prot">${esc(x.rot)}<small>${x.d<hoje?'venceu em '+fd(x.d):x.d===hoje?'hoje':fd(x.d)}</small></span>
    </button>`;
  /* Hoje: card marrom destacado, só aparece se tiver prazo hoje.
     Próximos prazos: card branco embaixo, sem repetir os de hoje;
     vencidos continuam aqui pra não sumirem. */
  const przHoje=przOrd.filter(x=>x.d===hoje);
  const przProx=przOrd.filter(x=>x.d!==hoje).slice(0,5);
  const hojeHtml=przHoje.length?`<div class="hm-hoje"><h3>Hoje</h3>
    ${przHoje.slice(0,6).map(prazoRow).join('')}
    ${przHoje.length>6?`<small class="hm-mais">+ ${przHoje.length-6} prazo${przHoje.length-6===1?'':'s'} hoje</small>`:''}
  </div>`:'';
  const prazosHtml=`${hojeHtml}<div class="hm-prazos"><h3>Próximos prazos</h3>
    ${przProx.length?przProx.map(prazoRow).join(''):'<p class="empty" style="padding:6px 0">Nenhum prazo depois de hoje. Defina o cronograma dos projetos para ver os prazos aqui.</p>'}
  </div>`;
  /* projetos em lista simples: andamento, etapa e status */
  const projHtml=`<div class="tcard" style="margin:0"><h3>Projetos <button class="lnk" onclick="nav('projects')">Ver todos</button></h3>
    ${and.length?and.map(p=>{
      const tk=db.tasks.filter(t=>t.pid===p.id),d=tk.filter(dn).length,pct=tk.length?Math.round(d/tk.length*100):0;
      return `<div class="hm-proj">
        <button class="nm" onclick="nav('project','${p.id}')">${esc(p.nome)}</button>
        <small>${esc(cn(p.cid))}${cn(p.cid)?' · ':''}${esc(etNome(p.etapa))}${typeof projTagsHtml==='function'?projTagsHtml(p):''}${typeof agPill==='function'?agPill(p):''}</small>
        <div class="sp"><div class="pb"><i style="width:${pct}%"></i></div><span>${d}/${tk.length} · ${pct}%</span></div>
      </div>`;
    }).join(''):'<p class="empty" style="padding:6px 0">Cadastre um projeto para acompanhá-lo aqui.</p>'}
  </div>`;
  const pend=homePendencias();
  const pendHtml=pend.length?`<div class="tcard hm-pend"><h3>Pendências <span class="cnt">${pend.length}</span></h3>
    ${pend.slice(0,8).map(x=>`<button class="hm-pendrow" onclick="${x.click}"><span>${x.icone}</span><span><b>${esc(x.titulo)}</b><small>${esc(x.detalhe)}</small></span></button>`).join('')}
    ${pend.length>8?`<small class="more">+ ${pend.length-8} pendências nas telas de cada área.</small>`:''}
  </div>`:'';
  const clima=typeof climaTopoHtml==='function'?climaTopoHtml():'';
  const capa=homeCoverDe();
  const capaClicavel=!!capa&&homeCoverPode();
  return `<div class="hm-head${capa?' cover':''}${capaClicavel?' clicavel':''}"${homeCoverPode()?` tabindex="0" onpaste="homeCoverPaste(event)"${capaClicavel?' onclick="homeCoverClique(event)" onkeydown="homeCoverTecla(event)"':''} title="${capa?'Clica na capa pra trocar, colar ou remover · Ctrl+V cola direto':'Clica aqui e aperta Ctrl+V pra colar uma capa'}"`:''}>
    ${capa?`<img class="hm-cover-img" src="${esc(capa)}" alt=""><div class="hm-cover-veil"></div>`:''}
    <div class="hm-head-txt"><h1>${g}, Nathália</h1><p class="lead" style="text-transform:none;margin-bottom:0">Um resumo do escritório hoje.</p></div>
    <div class="hm-head-side">${clima}${homeCoverActsHtml(!!capa)}</div>
    ${homeCoverMenuHtml()}
  </div>
  <div class="hm-grid">
    <section class="hm-main"><h2>Tarefas por status <button class="lnk" onclick="nav('tasks')">Ver todas</button></h2>${boardHtml}</section>
    <div class="hm-side">${prazosHtml}${projHtml}${anivCard()}</div>
  </div>
  ${pendHtml}
  <h2 style="margin-top:30px">Agenda e cronograma</h2>
  <div style="margin-bottom:34px">${homeAgendaHtml()}</div>
  <p class="mu" style="font-size:12px;text-align:right">versão 29/12/2026 · executivo template amb 1</p>`;
}

/* ================= feriados e cronograma (base existente) ================= */
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,dy)}
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const parse=x=>{const [y,m,d]=x.split('-').map(Number);return new Date(y,m-1,d)};
function natList(y){const e=easter(y);return [[iso(new Date(y,0,1)),'Confraternização Universal'],[iso(addD(e,-2)),'Sexta-feira Santa'],[iso(new Date(y,3,21)),'Tiradentes'],[iso(new Date(y,4,1)),'Dia do Trabalho'],[iso(new Date(y,8,7)),'Independência'],[iso(new Date(y,8,20)),'Revolução Farroupilha (RS)'],[iso(new Date(y,9,12)),'Nossa Senhora Aparecida'],[iso(new Date(y,10,2)),'Finados'],[iso(new Date(y,10,15)),'Proclamação da República'],[iso(new Date(y,10,20)),'Consciência Negra'],[iso(new Date(y,11,25)),'Natal']]}
const hc={};
const holSet=y=>hc[y]||(hc[y]=new Set(natList(y).map(h=>h[0])));
const isBiz=d=>{const w=d.getDay();return w!==0&&w!==6&&!holSet(d.getFullYear()).has(iso(d))&&!db.holidays.some(h=>h.data===iso(d))};
function fim(ini,n){n=Number(n);if(!ini||!n)return '';let d=parse(ini),c=0;for(let g=0;g<5000;g++){if(isBiz(d)){c++;if(c>=n)return iso(d)}d=addD(d,1)}return ''}
function nextBiz(x){let d=addD(parse(x),1);for(let g=0;g<40&&!isBiz(d);g++)d=addD(d,1);return iso(d)}
const stFim=(p,k)=>{const c=(p.cr||{})[k]||{};return fim(c.ini,cDias(c))};
const projEnd=p=>stgOf(p).map(x=>stFim(p,x[0])).filter(Boolean).sort().pop()||'';
function setCr(pid,k,f,v){const p=db.projects.find(x=>x.id===pid);p.cr=p.cr||{};p.cr[k]=p.cr[k]||{};p.cr[k][f]=v;save();render()}
function chain(pid){const p=db.projects.find(x=>x.id===pid),S2=stgOf(p);p.cr=p.cr||{};for(let i=1;i<S2.length;i++){const pf=stFim(p,S2[i-1][0]);if(pf){p.cr[S2[i][0]]=p.cr[S2[i][0]]||{};p.cr[S2[i][0]].ini=nextBiz(pf)}}save();render()}
