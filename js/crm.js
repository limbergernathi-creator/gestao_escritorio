/* crm.js - CRM com funil editável, resumo de oportunidades e contrato
   em minuta editável (27/12/2026).

   A proposta comercial é montada pela Nathália no Canva, fora do sistema.
   Aqui ficam o funil (a etapa "Proposta enviada" só registra o envio), o
   resumo e o contrato: ele nasce direto do orçamento ou do cliente, com
   valor editável, sem depender de proposta aceita. Edita direto no
   documento A4 e o PDF sai igual. Modelo padrão em db.look.contrModelo.
   É minuta e não substitui revisão jurídica (aviso discreto no rodapé).

   Coleção do contrato: db.contr (sincroniza pela tabela genérica de
   documentos, sem schema novo). Dados antigos de proposta não são
   apagados do banco; só saem da tela e da sincronização. */

/* ================= etapas do funil ================= */
const CRM_DEF=[
  {id:'novo',nome:'Novo contato',kind:''},
  {id:'conversa',nome:'Em conversa',kind:''},
  {id:'proposta',nome:'Proposta enviada',kind:'proposta'},
  {id:'aprovado',nome:'Aprovado',kind:'aprovado'},
  {id:'perdido',nome:'Perdido',kind:'perdido'}
];
const CRM_KIND_LBL={proposta:'sincroniza com orçamento enviado',aprovado:'abre o fechamento',perdido:'marca orçamento recusado'};
function crmEtapas(){
  const l=LK().crmEtapas;
  if(Array.isArray(l)&&l.length&&l.every(e=>e&&e.id&&e.nome))return l;
  return CRM_DEF.map(e=>Object.assign({},e));
}
function crmEtapasSave(l){LK().crmEtapas=l;save();render()}
function crmEtapaDe(o){
  const l=crmEtapas();
  return l.find(e=>e.id===o.etapaId)
      || l.find(e=>e.nome===(o.etapa||''))
      || l.find(e=>e.kind&&e.kind==={'Proposta enviada':'proposta','Aprovado':'aprovado','Perdido':'perdido'}[o.etapa||''])
      || l[0];
}
const crmKindDe=o=>crmEtapaDe(o).kind||'';
function crmSetEtapa(o,et){o.etapaId=et.id;o.etapa=et.nome;o.movEm=Date.now()}
function crmEtapaPorKind(kind){return crmEtapas().find(e=>e.kind===kind)}
const crmParadaDias=()=>{const n=Number(LK().crmParadaDias);return n>0?n:7};
function crmParada(o){
  if(o.pid||crmKindDe(o)==='aprovado'||crmKindDe(o)==='perdido')return 0;
  const mov=o.movEm||o.ts||0;if(!mov)return 0;
  const dias=Math.floor((Date.now()-mov)/864e5);
  return dias>=crmParadaDias()?dias:0;
}
function crmEtapaRenomear(id,v){
  v=(v||'').trim();if(!v){render();return}
  const l=crmEtapas(),e=l.find(x=>x.id===id);if(!e)return;
  const antigo=e.nome;e.nome=v;
  db.opp.forEach(o=>{if(crmEtapaDe(o).id===id||o.etapa===antigo){o.etapaId=id;o.etapa=v}});
  crmEtapasSave(l);
}
function crmEtapaAdd(){
  const inp=document.getElementById('crm-etapa-nova'),v=inp?inp.value.trim():'';
  if(!v){toast('Escreva o nome da nova etapa.');return}
  const l=crmEtapas();
  if(l.some(e=>nrm(e.nome)===nrm(v))){toast('Já existe uma etapa com esse nome.');return}
  l.splice(Math.max(0,l.length-2),0,{id:'et'+Date.now().toString(36),nome:v,kind:''});
  crmEtapasSave(l);
}
function crmEtapaMover(id,dir){
  const l=crmEtapas(),i=l.findIndex(e=>e.id===id),j=i+dir;
  if(i<0||j<0||j>=l.length)return;
  [l[i],l[j]]=[l[j],l[i]];crmEtapasSave(l);
}
function crmEtapaDel(id,btn){
  const l=crmEtapas(),e=l.find(x=>x.id===id);if(!e)return;
  if(e.kind){toast('Esta etapa tem papel fixo no funil e não pode ser excluída. Dá pra renomear.');return}
  const dentro=db.opp.filter(o=>crmEtapaDe(o).id===id);
  if(!sure(btn,'crmet'+id,dentro.length?'Confirmar: mover '+dentro.length+' oportunidade(s) pra primeira etapa e excluir':'Confirmar exclusão'))return;
  const resto=l.filter(x=>x.id!==id);
  dentro.forEach(o=>{o.etapaId=resto[0].id;o.etapa=resto[0].nome});
  crmEtapasSave(resto);
}
function crmParadaSet(v){
  const n=Math.floor(Number(v));
  if(n>0)LK().crmParadaDias=n;else delete LK().crmParadaDias;
  save();render();
}

/* ================= oportunidade: contato sem criar cliente ================= */
S.opp={t:'oportunidade',g:'Nova',f:[
  ['nome','Nome do contato (fica só no CRM, não cria cliente)','text'],
  ['cid','Ou vincule um cliente que já existe','client'],
  ['tel','WhatsApp do contato','text'],
  ['email','E-mail do contato','email'],
  ['cidade','Cidade do contato','text'],
  ['tipo','Tipo de projeto','tipo'],
  ['origem','Como chegou até você','orig'],
  ['area','Área estimada (m²)','number'],
  ['prox','Próximo passo','text'],
  ['proxData','Data do próximo passo','date'],
  ['obs','Observações','area']
]};
function oppNome(o){
  const c=o.cid?db.clients.find(x=>x.id===o.cid):null;
  return (c&&c.nome)||o.nome||'Contato sem nome';
}
function oppNew(it){
  const c=it.cid?db.clients.find(x=>x.id===it.cid):null;
  if(!c)it.cid='';
  it.nome=(it.nome||'').trim()||(c?c.nome:'Novo contato');
  if(c){it.tel=it.tel||c.tel||'';it.email=it.email||c.email||'';it.cidade=it.cidade||c.cidade||''}
  const q=oMk({nome:(it.tipo||'Projeto')+' · '+it.nome,tipo:it.tipo||'',cid:it.cid||'',cn:it.cid?'':it.nome,area:it.area||'',opp:it.id});
  db.orc.push(q);
  it.orc=q.id;
  const et=crmEtapas()[0];it.etapaId=et.id;it.etapa=et.nome;
  it.ts=Date.now();it.movEm=Date.now();
  toast(c?'Oportunidade criada e vinculada ao cliente '+c.nome+'.':'Oportunidade criada. O contato fica só no CRM até o fechamento.');
}
function oppContato(id){
  const o=db.opp.find(x=>x.id===id);if(!o)return;
  o.movEm=Date.now();save();render();toast('Movimento registrado em '+oppNome(o)+'.');
}
/* Arrastar no funil: sincroniza orçamento pelo papel da etapa.
   Cliente vinculado só muda de status; contato sem cliente não cria nada. */
function dropO(ev,etapaId){
  ev.preventDefault();
  const o=db.opp.find(x=>x.id===ev.dataTransfer.getData('text'));
  const et=crmEtapas().find(e=>e.id===etapaId);
  if(!o||!et)return;
  if(o.pid&&et.kind!=='aprovado'){toast('Esta oportunidade já virou projeto.');return}
  crmSetEtapa(o,et);
  const c=o.cid?db.clients.find(x=>x.id===o.cid):null;
  if(c&&CLS[et.nome])c.status=CLS[et.nome];
  const q=oF(o.orc);
  if(q&&!o.pid){
    if(et.kind==='aprovado')q.status='Aprovado';
    else if(et.kind==='perdido')q.status='Recusado';
    else if(et.kind==='proposta'){q.status='Enviado';if(!q.enviadoEm)q.enviadoEm=iso(new Date())}
  }
  save();render();
  if(et.kind==='aprovado'&&!o.pid)fecharOpen(o.id);
}
/* Status do orçamento mexe no funil pelo papel, sem depender do nome. */
function oStatusSync(o,v){
  let p=db.opp.find(x=>x.orc===o.id);
  const kind={'Enviado':'proposta','Recusado':'perdido','Aprovado':'aprovado'}[v];
  if(v==='Aprovado'&&!o.aprov){
    if(!p){p={id:uid(),cid:o.cid||'',nome:o.cn||o.nome,tipo:o.tipo||'',origem:'',orc:o.id,ts:Date.now()};db.opp.push(p)}
    const et=crmEtapaPorKind('aprovado');if(et)crmSetEtapa(p,et);
    const id=p.id;setTimeout(()=>fecharOpen(id),60);
  }else if(p&&kind&&!p.pid){
    const et=crmEtapaPorKind(kind);if(et)crmSetEtapa(p,et);
  }
}

/* Funil e alertas: edição só em Configurações > Comercial.
   Na tela do CRM fica só o funil trabalhando. */
function crmFunilCfgHtml(){
  const etapas=crmEtapas();
  return `<div class="tctop" style="margin:0 0 14px"><span>Alertar oportunidade parada sem movimento há</span>
      <input type="number" min="1" step="1" class="ci" style="width:80px" value="${crmParadaDias()}" onchange="crmParadaSet(this.value)" aria-label="Dias sem movimento para alertar"><span>dias</span>
      <small class="mu">Movimento é mudar de etapa, editar a oportunidade, registrar contato ou enviar o orçamento.</small></div>
    <h3 style="margin:0 0 8px">Etapas do funil</h3>
    ${etapas.map((e,i)=>`<div class="tctop" style="margin:0 0 8px">
      <input class="ci" style="width:240px" value="${esc(e.nome)}" onchange="crmEtapaRenomear('${e.id}',this.value)" aria-label="Nome da etapa">
      ${e.kind?`<small class="mu">${CRM_KIND_LBL[e.kind]||''}</small>`:'<small class="mu">etapa sua</small>'}
      <button class="btn ghost" ${i===0?'disabled':''} onclick="crmEtapaMover('${e.id}',-1)" aria-label="Mover etapa para a esquerda">←</button>
      <button class="btn ghost" ${i===etapas.length-1?'disabled':''} onclick="crmEtapaMover('${e.id}',1)" aria-label="Mover etapa para a direita">→</button>
      ${e.kind?'':`<button class="x" onclick="crmEtapaDel('${e.id}',this)" aria-label="Excluir etapa">×</button>`}
    </div>`).join('')}
    <div class="tctop" style="margin:10px 0 0"><input id="crm-etapa-nova" class="ci" style="width:240px" placeholder="Nome da nova etapa" onkeydown="if(event.key==='Enter')crmEtapaAdd()"><button class="btn ghost" onclick="crmEtapaAdd()">Adicionar etapa</button></div>
  </div>`;
}

/* ================= tela do funil ================= */
let crmEtOpen=false;
function vOpp(){
  const etapas=crmEtapas(),hj=iso(new Date());
  const abertas=db.opp.filter(o=>crmKindDe(o)!=='perdido'&&!o.pid);
  const tot=abertas.reduce((a,o)=>{const q=oF(o.orc);return a+(q?calcO(q).fin:0)},0);
  const paradas=db.opp.map(o=>[o,crmParada(o)]).filter(x=>x[1]>0);
  const card=o=>{
    const c=o.cid?db.clients.find(x=>x.id===o.cid):null,q=oF(o.orc),k=q?calcO(q).fin:0;
    const pd=crmParada(o),proxLate=o.proxData&&o.proxData<hj&&!o.pid;
    return `<div class="kd" draggable="true" ondragstart="event.dataTransfer.setData('text','${o.id}')" onclick="openF('opp','${o.id}')">
      <b>${esc(oppNome(o))}</b>
      <small><span class="chip">${c?'cliente vinculado':'contato do CRM'}</span>${o.tipo?` <span class="chip">${esc(o.tipo)}</span>`:''}</small>
      <div class="km"><span>${k?brl(k):'Sem valor'}</span>${o.origem?`<span class="mu">${esc(o.origem)}</span>`:''}</div>
      ${o.tel||o.email?`<small class="mu">${o.tel?waTxt(o.tel)+' '+waBtn(o.tel):''}${o.tel&&o.email?' · ':''}${esc(o.email||'')}</small>`:''}
      ${o.prox?`<div style="margin-top:6px;font-size:13px">Próximo passo: <b>${esc(o.prox)}</b>${o.proxData?` <span class="dchip${proxLate?' late':''}">${fd(o.proxData)}</span>`:''}</div>`:(!o.pid&&crmKindDe(o)!=='perdido'?'<div style="margin-top:6px;font-size:13px" class="mu">Sem próximo passo definido</div>':'')}
      ${pd?`<div style="margin-top:6px"><span class="pill" style="background:rgba(163,90,95,.22);color:var(--late)">Parada há ${pd} dia${pd===1?'':'s'}</span></div>`:''}
      ${o.pid?`<small><span class="pill" style="background:rgba(111,138,106,.28);color:var(--ink)">Virou ${o.res==='aditivo'?'aditivo':'projeto'}</span></small>`:''}
      <div class="tcb" onclick="event.stopPropagation()">
        ${q?`<button class="btn ghost" onclick="oc='${q.id}';ot='list';render()">Orçamento</button>
             <button class="btn ghost" onclick="contrAbrirOrc('${q.id}')">Contrato</button>`:''}
        ${!o.pid&&crmKindDe(o)!=='perdido'?`<button class="btn ghost" onclick="oppContato('${o.id}')">Registrar contato</button>`:''}
        ${crmKindDe(o)==='aprovado'&&!o.pid?`<button class="btn" onclick="fecharOpen('${o.id}')">Criar projeto</button>`:''}
        ${o.pid?`<button class="btn ghost" onclick="nav('project','${o.pid}')">Projeto</button>`:''}
      </div></div>`;
  };
  return `<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="openF('opp')">+ Nova oportunidade</button>${sbar('op','Buscar oportunidade…')}</div>
  <p class="more" style="margin-bottom:12px">Contato novo fica só aqui no CRM e não entra no cadastro de clientes. Ele vira cliente no fechamento. Arraste o cartão entre as colunas; em “Aprovado” abre o fechamento para criar o projeto.</p>
  ${paradas.length?`<p class="bn" style="margin-bottom:14px">${paradas.length} oportunidade${paradas.length===1?'':'s'} parada${paradas.length===1?'':'s'} há ${crmParadaDias()} dias ou mais: ${paradas.map(x=>esc(oppNome(x[0]))+' ('+x[1]+'d)').join(', ')}.</p>`:''}
  <div class="kb" style="grid-template-columns:repeat(${etapas.length},minmax(230px,1fr))">${etapas.map(e=>{
    const l=db.opp.filter(o=>crmEtapaDe(o).id===e.id&&qm('op',oppNome(o),o.nome,o.tipo,o.origem,o.prox));
    return `<div class="kc" ondragover="event.preventDefault()" ondragenter="this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="this.classList.remove('ov');dropO(event,'${e.id}')"><h3 class="kh">${esc(e.nome.toUpperCase())}<span>${l.length}</span></h3>${l.map(card).join('')||'<small class="more">Nenhuma oportunidade</small>'}</div>`;
  }).join('')}</div>
  <p class="more" style="margin-top:14px">${abertas.length} oportunidade${abertas.length===1?'':'s'} aberta${abertas.length===1?'':'s'} · Em aberto: <b>${brl(tot)}</b></p>
  ${crmResumoHtml()}`;
}

/* ===== resumo de oportunidades (abaixo do funil) =====
   Dados reais do CRM: chamaram pela data da oportunidade, propostas
   pelo envio, contratos fechados e valor pela criação do contrato. */
let crmResPeriodo='ano',crmResAno=new Date().getFullYear(),crmResTipo='';
function crmResSet(f,v){if(f==='periodo')crmResPeriodo=v;else if(f==='ano')crmResAno=Number(v)||new Date().getFullYear();else if(f==='tipo')crmResTipo=v;render()}
function crmResumoHtml(){
  const hoje=new Date(),ano=crmResAno;
  let meses=[];
  if(crmResPeriodo==='mes')meses=[hoje.getMonth()];
  else if(crmResPeriodo==='tri'){const q=Math.floor(hoje.getMonth()/3)*3;meses=[q,q+1,q+2]}
  else meses=[0,1,2,3,4,5,6,7,8,9,10,11];
  const noPeriodo=d=>{if(!d)return false;const dt=typeof d==='number'?new Date(d):new Date(String(d).slice(0,10)+'T12:00:00');return dt.getFullYear()===ano&&meses.includes(dt.getMonth())};
  const mesDe=d=>{const dt=typeof d==='number'?new Date(d):new Date(String(d).slice(0,10)+'T12:00:00');return dt.getMonth()};
  const tipoOk=t=>!crmResTipo||(t||'')===crmResTipo;
  const opps=(db.opp||[]).filter(o=>tipoOk(o.tipo));
  const props=(db.orc||[]).filter(o=>tipoOk(o.tipo));
  const contrs=(db.contr||[]).filter(c=>tipoOk(c.tipo||(c.orcId&&oF(c.orcId)?oF(c.orcId).tipo:'')));
  const chamaram=opps.filter(o=>noPeriodo(o.ts));
  const enviadas=props.filter(p=>noPeriodo(p.enviadoEm));
  const fechados=contrs.filter(c=>noPeriodo(c.criadoEm||c.data));
  const valorFechado=fechados.reduce((a,c)=>a+(Number(c.valor)||0),0);
  const mediaDiv=crmResPeriodo==='ano'?12:crmResPeriodo==='tri'?3:1;
  const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  const MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const porMes=meses.map(m=>({
    m,rot:MES[m],
    ch:chamaram.filter(o=>mesDe(o.ts)===m).length,
    pr:enviadas.filter(p=>mesDe(p.enviadoEm)===m).length,
    fe:fechados.filter(c=>mesDe(c.criadoEm||c.data)===m).length,
    vl:fechados.filter(c=>mesDe(c.criadoEm||c.data)===m).reduce((a,c)=>a+(Number(c.valor)||0),0)
  }));
  const maxN=Math.max(1,...porMes.flatMap(x=>[x.ch,x.pr,x.fe]));
  const maxV=Math.max(1,...porMes.map(x=>x.vl));
  const origens={};chamaram.forEach(o=>{const k=(o.origem||'').trim()||'Não informado';origens[k]=(origens[k]||0)+1});
  const origLista=Object.entries(origens).sort((a,b)=>b[1]-a[1]);
  const maxO=Math.max(1,...origLista.map(x=>x[1]));
  const anos=[...new Set([hoje.getFullYear(),...opps.map(o=>o.ts?new Date(o.ts).getFullYear():null),...props.map(p=>p.enviadoEm?Number(String(p.enviadoEm).slice(0,4)):null)].filter(Boolean))].sort((a,b)=>b-a);
  const tipos=[...new Set([...opps.map(o=>o.tipo),...props.map(o=>o.tipo),...contrs.map(c=>c.tipo)].filter(Boolean))].sort();
  const barra=(n,cor,rot)=>`<div class="crm-res-bar" title="${rot}: ${n}"><span>${n||''}</span><i style="height:${Math.max(n?6:0,n/maxN*100)}%;background:${cor}"></i></div>`;
  return `<section class="crm-res">
  <div class="crm-res-h"><div><h2>Resumo de oportunidades</h2><p class="mu">Mês a mês, com o que já está cadastrado no CRM.</p></div>
    <div class="tctop" style="margin:0">
      ${[['ano','Ano'],['tri','Trimestre'],['mes','Mês']].map(([v,r])=>`<button class="btn ${crmResPeriodo===v?'':'ghost'}" onclick="crmResSet('periodo','${v}')">${r}</button>`).join('')}
      <select class="ci" aria-label="Ano" onchange="crmResSet('ano',this.value)">${anos.map(a=>`<option ${a===ano?'selected':''}>${a}</option>`).join('')}</select>
      <select class="ci" aria-label="Tipo de projeto" onchange="crmResSet('tipo',this.value)"><option value="">Todos os tipos</option>${tipos.map(t=>`<option ${t===crmResTipo?'selected':''}>${esc(t)}</option>`).join('')}</select>
    </div></div>
  <div class="crm-res-kpis">
    <div><small>Chamaram</small><b>${chamaram.length}</b><span>média ${(chamaram.length/mediaDiv).toLocaleString('pt-BR',{maximumFractionDigits:1})} por mês</span></div>
    <div><small>Propostas enviadas</small><b>${enviadas.length}</b><span>${pct(enviadas.length,chamaram.length)} de quem chamou</span></div>
    <div><small>Contratos fechados</small><b>${fechados.length}</b><span>${pct(fechados.length,enviadas.length)} das propostas</span></div>
    <div><small>Valor fechado</small><b>${brl(valorFechado)}</b><span>ticket médio ${fechados.length?brl(valorFechado/fechados.length):'—'}</span></div>
  </div>
  <div class="crm-res-card"><h3>Chamaram, propostas e contratos por mês</h3>
    <div class="crm-res-leg"><span><i style="background:#ddd0ba"></i>Chamaram</span><span><i style="background:#a8b09a"></i>Propostas enviadas</span><span><i style="background:#815d46"></i>Fechados</span></div>
    <div class="crm-res-chart">${porMes.map(x=>`<div class="crm-res-mes"><div class="crm-res-bars">${barra(x.ch,'#ddd0ba','Chamaram')}${barra(x.pr,'#a8b09a','Propostas enviadas')}${barra(x.fe,'#815d46','Fechados')}</div><small>${x.rot}</small></div>`).join('')}</div>
  </div>
  <div class="crm-res-grid">
    <div class="crm-res-card"><h3>Taxa de conversão</h3><p class="mu">Fechados ÷ propostas enviadas no período</p><b class="crm-res-big">${pct(fechados.length,enviadas.length)}</b><p class="mu">${fechados.length} fechado${fechados.length===1?'':'s'} de ${enviadas.length} proposta${enviadas.length===1?'':'s'} enviada${enviadas.length===1?'':'s'} · propostas ÷ chamaram: ${pct(enviadas.length,chamaram.length)}</p></div>
    <div class="crm-res-card"><h3>Valor fechado por mês</h3><p class="mu">Mês em que o contrato fechou</p>
      <div class="crm-res-chart crm-res-chart-v">${porMes.map(x=>`<div class="crm-res-mes"><div class="crm-res-bars"><div class="crm-res-bar" title="${x.rot}: ${brl(x.vl)}"><span>${x.vl?Math.round(x.vl/1000)+'k':''}</span><i style="height:${Math.max(x.vl?6:0,x.vl/maxV*100)}%;background:#815d46"></i></div></div><small>${x.rot}</small></div>`).join('')}</div></div>
    <div class="crm-res-card"><h3>De onde vieram</h3><p class="mu">Quem chamou no período</p>
      ${origLista.length?origLista.map(([k,n])=>`<div class="crm-res-orig"><span>${esc(k)}</span><i><b style="width:${n/maxO*100}%"></b></i><em>${n} · ${pct(n,chamaram.length)}</em></div>`).join(''):'<p class="empty">Ninguém chamou no período.</p>'}</div>
  </div>
</section>`;
}

/* Cliente já cadastrado com mesmo e-mail, WhatsApp ou nome, pra vincular
   no fechamento sem duplicar cadastro. */
function clienteExistente(nome,contato){
  const email=nrm((contato&&contato.email)||'').trim();
  const tel=String((contato&&contato.tel)||'').replace(/\D/g,'');
  const nm=nrm(nome||'').trim();
  return db.clients.find(c=>email&&nrm(c.email||'').trim()===email)
      || db.clients.find(c=>tel.length>=8&&String(c.tel||'').replace(/\D/g,'')===tel)
      || db.clients.find(c=>nm&&nrm(c.nome||'').trim()===nm)
      || null;
}

/* ================= contrato (minuta editável) ================= */
const CONTR_DEF=[
  {titulo:'Objeto',texto:'O presente contrato tem por objeto a execução, pela CONTRATADA, dos serviços contidos na Cláusula Segunda, subsequente, relacionados com a referência do presente contrato: {tipo} do projeto {projeto}.'},
  {titulo:'Serviços e etapas',texto:'Os serviços a serem executados pela CONTRATADA consistem na elaboração do projeto, dividido em etapas distintas, conforme seguem:\nI – A 1ª ETAPA será de Levantamento e consiste em:\n- Levantamento de necessidades a ser definido na reunião inicial;\n- Realizar estudos preparatórios, relatórios, desenhos esquemáticos e a obtenção de demais documentos para a compreensão do problema e a definição dos critérios e diretrizes conceituais para o desenvolvimento do trabalho;\n- Levantamento técnico das medidas, baseado nos documentos fornecidos, identificação das paredes, aberturas, mobiliário existente que será mantido e pontos de infraestrutura relevantes para o projeto. Medidas finais in loco deverão ser realizadas por fornecedores contratados.\nII – A 2ª ETAPA será de Projeto 3D, realizada após a aprovação da fase anterior e consiste nos seguintes resultados a serem apresentados ao CONTRATANTE pela CONTRATADA:\n- Elaboração do layout com planta dos ambientes, distribuição dos espaços e mobiliários pertinentes;\n- Entrega do documento com principais alterações de obra;\n- Criação e modelagem do projeto em 3D envolvendo as preferências de cores, revestimentos e demais detalhes informados pelo cliente na reunião de briefing;\n- Seleção de padrões de móveis de marcenaria, pedras das bancadas, revestimentos de parede, papéis de parede e pintura onde couber;\n- Sugestões de eletrodomésticos (tamanhos gerais, marcas e modelos ficam a cargo do cliente), louças, metais e acessórios para composição dos ambientes;\n- Sugestões de mobiliário solto e decoração, através de projeto em 3D, demonstrando a harmonia dos ambientes com a adequação de sofás, poltronas, tapetes, cortinas e demais peças e/ou partes decorativas;\n- Sugestão de iluminação do ambiente;\n- Apresentação da maquete de forma eletrônica, com imagens 3D para aprovação pelo CONTRATANTE;\n- Entrega de caderno em formato PDF com layout dos ambientes e especificações descritas acima definidas, perspectivas ilustradas com o conceito final.\nIII – A 3ª ETAPA será de Projeto Executivo e Detalhamento. Os projetos dos ambientes serão apresentados pela CONTRATADA ao CONTRATANTE em documento de forma digital no formato PDF e apresentarão os seguintes itens:\n- Resultados e definições entregues na 1ª e 2ª etapa;\n- Detalhamento do mobiliário fixo a ser construído, abrangendo os serviços de marcenaria, bancadas, vidraçaria e dos acessórios para os móveis;\n- Projeto executivo com relocação dos pontos elétricos, hidráulicos e de climatização;\n- Projeto de paginação de pisos e revestimentos, pinturas e acabamentos;\n- Elaboração de desenhos técnicos com paginação de revestimentos de piso e parede;\n- Se necessário, desenhos técnicos do projeto de forro, seguindo definições da etapa anterior;\n- Desenhos técnicos do projeto de pontos de iluminação de acordo com a etapa anterior.\nA etapa inicia após a entrega pelo CONTRATANTE do termo de aprovação do Projeto 3D 100% aprovado.\n§ 1º. Será fornecida cópia de forma digital em PDF, via formato eletrônico. Cópias impressas terão custo à parte ao CONTRATANTE.\n§ 2º. A interesse do CONTRATANTE, a CONTRATADA se obriga a realizar as alterações necessárias nos projetos, sem adicional de custo, desde que as mesmas não interfiram em etapas aprovadas. Se aprovadas, considerar-se-á o valor da hora trabalhada combinado entre as partes e novos prazos.\n§ 3º. A CONTRATADA não se responsabiliza por atrasos que não sejam exclusivamente do projeto, ressalvando-se que qualquer elemento necessário à elaboração do mesmo deverá ser providenciado, quando solicitado, pelo CONTRATANTE.\n§ 4º. Durante o recesso de fim de ano da CONTRATADA, dúvidas e entregas relativas aos serviços contratados serão sanadas e realizadas apenas em casos urgentes, sendo a urgência julgada pela CONTRATADA.\n§ 5º. Em caso de doença ou condição médica com atestado médico, exame ou impossibilidade de realização de tarefa por enfermidade, os prazos serão redefinidos entre CONTRATANTE e CONTRATADA.\n§ 6º. O descumprimento de prazos por parte do CONTRATANTE dará à CONTRATADA o direito de alterar seus prazos aqui pactuados, não necessariamente na mesma proporção, mas conforme seja possível dentro de seu cronograma e dinâmica interna.'},
  {titulo:'Dúvidas durante a obra',texto:'Enquanto for realizada a execução da obra, a CONTRATADA estará disponível para solução de dúvidas, que deverá ocorrer de forma remota e em horário comercial (09:00 às 12:00 e 14:00 às 18:00, de segunda a sexta, exceto feriados e recesso), das questões que surgirem na execução do projeto.\nCaso exista a necessidade de visitas na obra para a etapa de execução dos projetos ou visitas às lojas, será cobrado o valor por visita em instrumento à parte.'},
  {titulo:'O que não está incluído',texto:'Não constitui objeto da contratação o fornecimento de arquivos abertos ou editáveis (AutoCAD, SketchUp, ArchiCAD, Illustrator, Revit e afins); nenhum tipo de projeto relacionado à engenharia (estrutural, hidrossanitário, topográfico, bombeiro, segurança, monitoramento); execução de obra e responsabilidade técnica pela execução da obra; cronograma, compra, controle de entrega/recebimento dos produtos; visitas às lojas; orçamento completo detalhado; especificação de itens de decoração; hospedagens; projeto luminotécnico; especificações de fiação, tomadas, conduítes e itens referentes a projeto elétrico, bem como análise e redimensionamento de cargas elétricas; projeto de refrigeração; projeto de exaustão; projeto de paisagismo; estudo de impacto de vizinhança, licenças ambientais, bombeiro e de qualquer projeto complementar, registro na prefeitura, taxas, emolumentos, impostos, matrícula no INSS e impostos referentes à aprovação de projeto e emissão de alvará, fotografias e cópias heliográficas e xerográficas, solicitação de habite-se, “as built” no final da obra, fornecimento de mobiliários, decisão de eletrodomésticos e equipamentos.'},
  {titulo:'Responsabilidades do contratante',texto:'Será de responsabilidade exclusiva do CONTRATANTE:\n- A realização de contato com os fornecedores, composição de valores e o pagamento dos produtos;\n- A contratação de engenheiro, caso seja necessário para a execução dos projetos;\n- Se necessário, arcar com os custos de projetos complementares de instalações hidráulicas, sanitárias, elétricas, movelarias exclusivas, estrutural, laudos técnicos etc.'},
  {titulo:'Aprovações e andamento',texto:'O andamento do projeto será condicionado à aprovação de cada etapa pelo CONTRATANTE e, sem a aprovação e/ou participação do CONTRATANTE nas datas solicitadas pela CONTRATADA, o projeto não poderá ser desenvolvido, ficando parado na etapa dependente de sua aprovação.\n§ 1º. As etapas de elaboração dos projetos e de aprovação OBRIGATÓRIA pelo CONTRATANTE e respectivas porcentagens proporcionais à sua execução seguem o seguinte planejamento:\nI – 1ª ETAPA:\n- Reunião de briefing e levantamento de dados da obra: 10% (dez por cento);\nII – 2ª ETAPA:\n- Layout do projeto: 10% (dez por cento);\n- Criação da proposta do projeto em 3D e apresentação do projeto: 55% (cinquenta e cinco por cento);\nIII – 3ª ETAPA:\n- Projetos executivos mobiliários: 15% (quinze por cento);\n- Projetos executivos civis: 10% (dez por cento).\n§ 2º. A partir da aprovação de cada etapa do projeto pelo CONTRATANTE, está implícito automaticamente o avanço da etapa posterior do projeto pela CONTRATADA.\n§ 3º. O pagamento parcelado não caracteriza prestação de serviço mensal, sendo os valores devidos independentemente dos prazos de execução.'},
  {titulo:'Valor e pagamento',texto:'Pelos serviços previstos no presente contrato, o CONTRATANTE pagará à CONTRATADA os honorários de {valor}, da seguinte forma: {condicoes}\n§ Único. O pagamento dos valores poderá ser feito em forma de boleto, transferência bancária ou Pix, conforme opção do CONTRATANTE. Se a opção for por boleto, compromete-se a CONTRATADA a enviá-los por e-mail diretamente ao CONTRATANTE. Se optar por transferência bancária ou Pix, os dados bancários serão informados pela CONTRATADA.'},
  {titulo:'Divulgação do projeto',texto:'O CONTRATANTE autoriza a CONTRATADA a divulgar as imagens em 3D e fotografias do projeto em suas redes sociais, site e portfólio profissional digital ou impresso, desde que não mencione o endereço do projeto e dados pessoais do CONTRATANTE. Ao final do processo, se o CONTRATANTE não autorizar fotografias e filmagens para o portfólio do arquiteto, o cliente se compromete a pagar o valor de 15% sobre o custo de projeto.'},
  {titulo:'Documentos fornecidos',texto:'O CONTRATANTE deve fornecer projetos executivos de arquitetura já existentes e, se necessário, projetos complementares de fundações, estruturas, instalações hidrossanitárias, elétrica, comunicação e outras instalações especiais necessários à realização da obra. Todos os documentos entregues pelo CONTRATANTE são de responsabilidade e considerados como validados pelo mesmo. Em caso de inexistência dos documentos e sendo necessário para continuidade do projeto, deverão ser contratados profissionais responsáveis para realização de laudos técnicos.'},
  {titulo:'Fornecedores',texto:'Não há obrigatoriedade na contratação dos fornecedores sugeridos, caso sejam, bem como não há responsabilidade da CONTRATADA perante os serviços, prazos e erros executados pelos profissionais.'},
  {titulo:'Validade',texto:'O presente contrato terá validade máxima de 6 meses a contar da data de sua assinatura, podendo ser renovado mediante formalização e aprovação entre ambas as partes em até 60 dias do período do vencimento.'},
  {titulo:'Rescisão',texto:'Este contrato não gera qualquer vínculo empregatício entre as partes e poderá ser rescindido a qualquer tempo, de forma unilateral e mediante aviso prévio de 30 (trinta) dias, não cabendo a nenhuma das partes qualquer tipo de indenização ou qualquer penalidade pela rescisão do contrato, nas seguintes condições:\n- Na ocorrência de descumprimento de qualquer das obrigações contratuais, por qualquer uma das partes, exceto se resultar de caso fortuito ou força maior devidamente comprovada;\n- Em caso de inércia no projeto superior a 30 (trinta) dias, por falta de resposta ou de aprovação de etapas pelo CONTRATANTE;\n- Por falta de interesse da CONTRATADA;\n- Por inadimplência por parte do CONTRATANTE.\n§ 1º. Se a rescisão contratual se der por culpa do CONTRATANTE, o projeto deverá ser entregue pela CONTRATADA na etapa que estiver em desenvolvimento e considerada executada e aprovada, cabendo ao CONTRATANTE realizar o pagamento à CONTRATADA pelos serviços prestados, no percentual pactuado até aquela etapa, facultando à CONTRATADA o direito de rescindir ou não o contrato, sem qualquer penalidade ou ônus às partes.\n§ 2º. Em caso de inadimplência, a CONTRATADA poderá rescindir unilateralmente o contrato, ficando desobrigada de finalizar ou entregar a etapa que se encontra em desenvolvimento, responsabilizando-se a CONTRATADA de enviar por e-mail ao CONTRATANTE apenas os projetos de etapas já aprovadas, ficando obrigado o CONTRATANTE a quitar integralmente até a referida etapa de trabalho, conforme percentual pactuado neste contrato.\n§ 3º. Será de responsabilidade exclusiva do CONTRATANTE qualquer alteração no projeto durante a fase de execução da obra e que estiver em desacordo com os serviços contratados e a legislação em vigor.'},
  {titulo:'Atraso no pagamento',texto:'Em caso de falta de pagamento, no vencimento, das verbas honorárias, os valores serão acrescidos de juros de mora no percentual de 1,0% (um ponto percentual) ao mês pro rata dia e multa de 10,00% (dez pontos percentuais).'},
  {titulo:'Sigilo',texto:'As partes, sob as penas da lei, manterão o mais completo e absoluto sigilo sobre quaisquer dados, materiais, pormenores, documentos, especificações técnicas e comerciais de produtos e de informações das demais partes que venham a ter conhecimento ou acesso quando necessário.'},
  {titulo:'Mediação e foro',texto:'As partes, através de suas livres manifestações de vontade, decidem que qualquer conflito resultante do presente contrato ou relacionado a ele será tentada a solução, inicialmente por mediação extrajudicial, e caso não obtenham solução por mediação extrajudicial, as partes de comum acordo elegem o Fórum da Comarca de {cidade}, para dirimir qualquer lide oriunda do presente contrato, com renúncia expressa de qualquer outro por mais privilegiado que seja.'}
];
const CONTR_TXT_DEF={
  titulo:'Prestação de Serviços de Projeto',
  subtitulo:'arquitetura e interiores',
  preambulo:'As partes acima qualificadas têm, entre si, justo e acertado o presente Contrato de Prestação de Serviços, que se regerá pelas cláusulas seguintes e pelas condições descritas no presente.',
  fechamento:'E por estarem assim justas e contratadas, as partes assinam o presente contrato em 2 (duas) vias de igual teor e forma, para os mesmos fins e efeitos de direito, juntamente com as testemunhas abaixo.'
};
const CONTR_TXT=['titulo','subtitulo','preambulo','fechamento'];

/* Modelo salvo com as 8 cláusulas genéricas antigas, sem edição dela,
   migra uma vez pras cláusulas do modelo em Word que ela enviou. */
const CONTR_ANTIGOS=['Objeto','Escopo','Valor e pagamento','Prazos e aprovações','Obrigações das partes','Alterações','Rescisão','Disposições gerais'];
function contrModeloMigra(){
  const m=LK().contrModelo;if(!m||m.clausulasWord)return;
  const titulos=(Array.isArray(m.clausulas)?m.clausulas:[]).map(c=>c.titulo);
  if(!m.clausulas||(titulos.length===CONTR_ANTIGOS.length&&titulos.every((t,i)=>t===CONTR_ANTIGOS[i]))){
    m.clausulas=CONTR_DEF.map(c=>Object.assign({},c));
    if(m.titulo==='Contrato de prestação de serviços')m.titulo=CONTR_TXT_DEF.titulo;
    if(m.preambulo&&m.preambulo.indexOf('Pelo presente instrumento')===0)m.preambulo=CONTR_TXT_DEF.preambulo;
    if(m.fechamento&&m.fechamento.indexOf('E, por estarem de acordo')===0)m.fechamento=CONTR_TXT_DEF.fechamento;
  }
  m.clausulasWord=1;save();
}
/* Modelo já salvo: tira a referência à proposta aceita da cláusula de
   objeto e encurta o subtítulo padrão da capa, sem mexer no resto. */
function contrModeloSemProp(){
  const m=LK().contrModelo;if(!m||m.semProp)return;
  (Array.isArray(m.clausulas)?m.clausulas:[]).forEach(c=>{
    if(c.texto)c.texto=c.texto.replace(', conforme a proposta aceita em {dataAceite}, que faz parte deste contrato','');
  });
  if(m.subtitulo==='arquitetura e interiores, com tudo combinado por escrito')m.subtitulo=CONTR_TXT_DEF.subtitulo;
  m.semProp=1;save();
}
const contrModelo=()=>{contrModeloMigra();contrModeloSemProp();
  const m=LK().contrModelo||{};
  return Object.assign({},CONTR_TXT_DEF,m,{
    clausulas:(Array.isArray(m.clausulas)&&m.clausulas.length?m.clausulas:CONTR_DEF).map(c=>Object.assign({},c))
  });
};
const CONTR_MODELO_ID='__modelo_contr__';
const contrF=id=>(db.contr||[]).find(c=>c.id===id);
const contrDeOrc=orcId=>(db.contr||[]).find(c=>c.orcId===orcId);
const contrDoCliente=cid=>(db.contr||[]).filter(c=>c.cid===cid);
/* Valores que preenchem os {campos} do modelo neste contrato. */
function contrSubs(c){
  const proj=c.pid?db.projects.find(x=>x.id===c.pid):null;
  const orc=c.orcId?oF(c.orcId):null;
  const lk=LK();
  return {
    '{cliente}':c.contratante||'', '{projeto}':c.projeto||(proj&&proj.nome)||(orc&&orc.nome)||'',
    '{tipo}':c.tipo||(orc&&orc.tipo)||'projeto de arquitetura e interiores',
    '{valor}':brl(c.valor), '{condicoes}':c.condicoes||'forma de pagamento a combinar',
    '{itens}':c.itens||'',
    '{dataAceite}':fd(c.data||iso(new Date())),
    '{cidade}':c.cidade||lk.idCidade||'',
    '{data}':fd(c.data||iso(new Date())),
    '{escritorio}':c.contratada||lk.idNome||'Nathália Limberger · Arquitetura e Interiores'
  };
}
const contrTroca=(c,t)=>Object.entries(contrSubs(c)).reduce((a,[k,v])=>a.split(k).join(v),t||'');
/* Contrato antigo, de antes do documento: completa os textos que faltam
   a partir do modelo, sem apagar o que ela já editou. */
const CONTR_PARTES_DEF={contratante:[['nome','Nome'],['nacionalidade','Nacionalidade'],['profissao','Profissão'],['estadoCivil','Estado civil'],['documentos','Documentos'],['endereco','Endereço']],contratada:[['nome','Nome da empresa'],['documento','CNPJ / CPF'],['endereco','Endereço'],['representante','Representante']]};
function contrPartes(c){
  c.partes=c.partes||{};
  ['contratante','contratada'].forEach(k=>{c.partes[k]=c.partes[k]||{}});
  if(!c.partes.contratante.nome)c.partes.contratante.nome=c.contratante||'';
  if(!c.partes.contratada.nome)c.partes.contratada.nome=c.contratada||'';
  return c.partes;
}
function contrParteSet(id,quem,f,v){
  const alvo=id===CONTR_MODELO_ID?contrModeloEdit():contrF(id);if(!alvo)return;
  contrPartes(alvo)[quem][f]=v;
  if(f==='nome'&&id!==CONTR_MODELO_ID)alvo[quem]=v;
  save();
}
function contrEnsure(c){
  if(!c)return c;
  const m=contrModelo();let mudou=false;
  /* Contrato antigo, gerado da proposta: aproveita os dados que já estão
     nele e, se a proposta antiga ainda estiver neste aparelho, copia
     tipo, projeto e condições pra não depender mais dela. */
  if(c.propId&&!c.orcId){
    const p=(db.prop||[]).find(x=>x.id===c.propId);
    if(p){c.orcId=p.orcId||'';if(!c.tipo)c.tipo=p.tipo||'';if(!c.condicoes)c.condicoes=p.condicoes||'';
      if(!c.itens)c.itens=(p.itens||[]).map(i=>i.desc).filter(Boolean).join(', ')}
    mudou=true;
  }
  ['orcId','cid','pid','tipo','projeto','condicoes','itens'].forEach(f=>{if(c[f]===undefined){c[f]='';mudou=true}});
  if(c.subtitulo==='arquitetura e interiores, com tudo combinado por escrito'){c.subtitulo=CONTR_TXT_DEF.subtitulo;mudou=true}
  CONTR_TXT.forEach(f=>{if(c[f]===undefined){c[f]=contrTroca(c,m[f]);mudou=true}});
  if(!Array.isArray(c.clausulas)){c.clausulas=[];mudou=true}
  c.clausulas.forEach(cl=>{if(!cl.id){cl.id=rid();mudou=true}});
  const antes=JSON.stringify(c.partes||null);contrPartes(c);if(JSON.stringify(c.partes)!==antes)mudou=true;
  if(mudou)save();
  return c;
}
/* Contrato nasce direto do orçamento ou do cliente, sem proposta.
   Do orçamento pega cliente, tipo, projeto e o valor calculado (editável
   na capa); do cliente, o valor é digitado na criação. */
function contrCriar(d){
  const lk=LK(),m=contrModelo();
  const c=Object.assign({
    id:uid(),orcId:'',cid:'',pid:'',tipo:'',projeto:'',condicoes:'forma de pagamento a combinar',itens:'',
    titulo:'',subtitulo:'',preambulo:'',fechamento:'',
    contratante:'',contratada:lk.idNome||'Nathália Limberger · Arquitetura e Interiores',
    cidade:lk.idCidade||'',data:iso(new Date()),
    valor:0,status:'Minuta',assinadoEm:'',
    clausulas:[],partes:JSON.parse(JSON.stringify(contrPartes(m))),criadoEm:iso(new Date())
  },d||{});
  c.valor=Math.round((Number(c.valor)||0)*100)/100;
  CONTR_TXT.forEach(f=>{c[f]=contrTroca(c,m[f])});
  c.partes.contratante.nome=c.contratante;c.partes.contratada.nome=c.contratada;
  Object.keys(c.partes).forEach(k=>Object.keys(c.partes[k]).forEach(f=>{c.partes[k][f]=contrTroca(c,c.partes[k][f])}));
  c.clausulas=m.clausulas.map(x=>({id:rid(),titulo:contrTroca(c,x.titulo),texto:contrTroca(c,x.texto)}));
  db.contr=db.contr||[];db.contr.push(c);save();
  return c;
}
function contrGerarOrc(orcId){
  const o=oF(orcId);if(!o)return null;
  const existente=contrDeOrc(orcId);if(existente)return existente;
  const cli=o.cid?db.clients.find(x=>x.id===o.cid):null;
  const opp=db.opp.find(x=>x.orc===o.id||x.id===o.opp);
  const proj=o.pid?db.projects.find(x=>x.id===o.pid):null;
  const c=contrCriar({
    orcId:o.id,cid:o.cid||'',pid:o.pid||'',tipo:o.tipo||'',
    projeto:(proj&&proj.nome)||o.pn||o.nome||'',
    contratante:(cli&&cli.nome)||(opp&&oppNome(opp))||o.cn||'',
    cidade:(cli&&cli.cidade)||(opp&&opp.cidade)||LK().idCidade||'',
    valor:calcO(o).fin,
    itens:[...new Set((o.acts||[]).map(a=>a.etapa).filter(Boolean))].join(', ')
  });
  toast('Contrato gerado deste orçamento, já como documento. Clique nos textos pra editar antes de enviar.');
  return c;
}
function contrGerarCliente(cid,valor,tipo,projeto,condicoes){
  const cli=db.clients.find(x=>x.id===cid);if(!cli){toast('Escolha o cliente do contrato.');return null}
  const c=contrCriar({
    cid:cli.id,tipo:(tipo||'').trim(),projeto:(projeto||'').trim(),
    condicoes:(condicoes||'').trim()||'forma de pagamento a combinar',
    contratante:cli.nome||'',cidade:cli.cidade||LK().idCidade||'',valor:Number(valor)||0
  });
  toast('Contrato criado para '+cli.nome+'. Clique nos textos pra editar antes de enviar.');
  return c;
}
/* Criação a partir dos formulários (aba Contratos e página do cliente). */
function contrNovoForm(prefixo){
  const g=id=>((document.getElementById(prefixo+id)||{}).value||'').trim();
  const cid=g('-cliente');
  if(!cid){toast('Escolha o cliente do contrato.');return}
  const c=contrGerarCliente(cid,g('-valor'),g('-tipo'),g('-projeto'),g('-condicoes'));
  if(c){contrOpenId=c.id;render()}
}
let contrOpenId='',contrOpenOrc='';
function contrAbrir(id){contrOpenId=id;ot='contr';oc='';nav('orc')}
function contrAbrirOrc(orcId){contrOpenOrc=orcId;oc=orcId;ot='list';nav('orc')}
/* Modelo do contrato materializado com ids estáveis nas cláusulas,
   pra editar direto no documento em Configurações > Modelos. */
function contrModeloEdit(){
  const m=contrModelo();contrPartes(m);
  m.clausulas=m.clausulas.map(c=>({id:c.id||rid(),titulo:c.titulo,texto:c.texto}));
  LK().contrModelo=m;return m;
}
function contrSet(id,f,v,semRender){
  if(id===CONTR_MODELO_ID){if(CONTR_TXT.includes(f)){contrModeloEdit()[f]=v;save()}return}
  const c=contrF(id);if(c){c[f]=v;save();if(!semRender)render()}
}
function contrClSet(id,cid,f,v){
  const lista=id===CONTR_MODELO_ID?contrModeloEdit().clausulas:(contrF(id)||{}).clausulas;
  const cl=(lista||[]).find(x=>x.id===cid);if(cl){cl[f]=v;save()}
}
function contrClAdd(id){
  if(id===CONTR_MODELO_ID){contrModeloEdit().clausulas.push({id:rid(),titulo:'Nova cláusula',texto:''});save();render();return}
  const c=contrF(id);if(c){c.clausulas.push({id:rid(),titulo:'Nova cláusula',texto:''});save();render()}
}
function contrClDel(id,cid,btn){
  if(!sure(btn,'ccl'+cid))return;
  if(id===CONTR_MODELO_ID){const m=contrModeloEdit();m.clausulas=m.clausulas.filter(x=>x.id!==cid);save();render();return}
  const c=contrF(id);if(!c)return;c.clausulas=c.clausulas.filter(x=>x.id!==cid);save();render()
}
function contrClMover(id,cid,dir){
  const lista=id===CONTR_MODELO_ID?contrModeloEdit().clausulas:(contrF(id)||{}).clausulas;
  if(!lista)return;
  const i=lista.findIndex(x=>x.id===cid),j=i+dir;
  if(i<0||j<0||j>=lista.length)return;
  [lista[i],lista[j]]=[lista[j],lista[i]];save();render();
}
function contrAplicarModelo(id,btn){
  const c=contrF(id);if(!c||!sure(btn,'cam'+id,'Confirmar: aplicar modelo padrão, substituindo textos e cláusulas deste contrato'))return;
  const m=contrModelo();
  CONTR_TXT.forEach(f=>{c[f]=contrTroca(c,m[f])});
  c.partes.contratante.nome=c.contratante;c.partes.contratada.nome=c.contratada;
  Object.keys(c.partes).forEach(k=>Object.keys(c.partes[k]).forEach(f=>{c.partes[k][f]=contrTroca(c,c.partes[k][f])}));
  c.clausulas=m.clausulas.map(x=>({id:rid(),titulo:contrTroca(c,x.titulo),texto:contrTroca(c,x.texto)}));
  save();render();toast('Modelo padrão aplicado neste contrato, já com os dados dele preenchidos.');
}
function contrAssinar(id){
  const c=contrF(id);if(!c)return;
  const data=(document.getElementById('contr-ass-data')||{}).value||iso(new Date());
  c.status='Assinado';c.assinadoEm=data;
  const proj=db.projects.find(x=>x.id===c.pid);
  if(proj)proj.contrato=data;
  save();render();toast('Contrato marcado como assinado em '+fd(data)+'.');
}

/* ===== documento do contrato: edição e PDF com a mesma cara =====
   No modo edit ela clica nos textos e nas cláusulas; no modo pdf sai
   idêntico, sem os campos nem os botões. */
function contrDoc(c,mode){
  if(!c.__modelo)contrEnsure(c);
  const ed=mode==='edit',modelo=!!c.__modelo,lk=LK();
  const partes=contrPartes(c);
  const escritorio=lk.idNome||'Nathália Limberger · Arquitetura e Interiores';
  const contato=[lk.idEmail,lk.idTel,lk.idInsta].filter(Boolean).join(' · ');
  const cidade=modelo?'{cidade}':(c.cidade||lk.idCidade||'');
  const dataLonga=modelo?'{data}':(c.data?new Date(c.data+'T12:00:00').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'}):'');
  const txt=(f,ph)=>ed
    ?`<textarea class="contr-in" rows="1" placeholder="${esc(ph||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(c[f]||'')}</textarea>`
    :(c[f]?`<p>${esc(c[f])}</p>`:'');
  const area=(f,ph,cls)=>ed
    ?`<textarea class="contr-in ${cls||''}" rows="1" placeholder="${esc(ph||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(c[f]||'')}</textarea>`
    :esc(c[f]||'');
  const ORD=['Primeira','Segunda','Terceira','Quarta','Quinta','Sexta','Sétima','Oitava','Nona','Décima','Décima primeira','Décima segunda','Décima terceira','Décima quarta','Décima quinta','Décima sexta','Décima sétima','Décima oitava','Décima nona','Vigésima'];
  const parteCard=(quem,rotulo)=>{
    const linhas=CONTR_PARTES_DEF[quem].map(([f,rot])=>{
      const v=partes[quem][f]||'';
      if(ed)return `<div class="contr-parte-l"><b>${rot}:</b> <input class="contr-in" style="width:auto;flex:1" placeholder="${quem==='contratante'&&f==='nome'?'{cliente}':quem==='contratada'&&f==='nome'?'{escritório}':'preencher'}" value="${esc(v)}" onchange="contrParteSet('${c.id}','${quem}','${f}',this.value)" aria-label="${rotulo} ${rot}"></div>`;
      return v?`<div class="contr-parte-l"><b>${rot}:</b> ${esc(v)}</div>`:'';
    }).join('');
    return `<div class="contr-parte"><span class="contr-parte-tag">${rotulo}</span>${linhas||'<div class="contr-parte-l" style="color:#8a7a68">A preencher</div>'}</div>`;
  };
  const clausulas=c.clausulas.map((cl,i)=>{
    const cab=`<div class="contr-cl-h"><span class="contr-cl-n">Cláusula ${ORD[i]||(i+1)+'ª'}</span>`;
    if(ed)return `<section class="contr-cl">${cab}
        <input class="contr-in contr-cl-t" placeholder="Título da cláusula" value="${esc(cl.titulo||'')}" onchange="contrClSet('${c.id}','${cl.id}','titulo',this.value)" aria-label="Título da cláusula ${i+1}">
        <button class="contr-act" ${i===0?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',-1)" aria-label="Mover cláusula para cima">↑</button>
        <button class="contr-act" ${i===c.clausulas.length-1?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',1)" aria-label="Mover cláusula para baixo">↓</button>
        <button class="contr-act" onclick="contrClDel('${c.id}','${cl.id}',this)" aria-label="Excluir cláusula">×</button></div>
      <textarea class="contr-in" rows="1" placeholder="Texto da cláusula…" onchange="contrClSet('${c.id}','${cl.id}','texto',this.value)" aria-label="Texto da cláusula ${i+1}">${esc(cl.texto||'')}</textarea>
    </section>`;
    return `<section class="contr-cl">${cab}<span class="contr-cl-t">${esc(cl.titulo||'')}</span></div>${cl.texto?`<p>${esc(cl.texto)}</p>`:''}</section>`;
  }).join('');
  const clienteNome=modelo?'{cliente}':(partes.contratante.nome||c.contratante||'');
  return `<div class="contr-doc${mode==='pdf'?' contr-pdf':''}">
  <div class="contr-capa">
    <div class="contr-topo">
      <div class="contr-logo" role="img" aria-label="Logo ${esc(escritorio)}"></div>
      <div class="contr-topo-r">
        ${ed&&!modelo?`<input class="contr-in contr-cidade-in" placeholder="Cidade" value="${esc(c.cidade||'')}" onchange="contrSet('${c.id}','cidade',this.value,true)" aria-label="Cidade">
        <input type="date" class="contr-in contr-data-in" value="${esc(c.data||'')}" onchange="contrSet('${c.id}','data',this.value)" aria-label="Data do contrato">`
        :`<b>${esc(cidade)}</b><span>${esc(dataLonga)}</span>`}
      </div>
    </div>
    <div class="contr-capa-meio">
      <div class="contr-kicker">CONTRATO</div>
      <div class="contr-regua"></div>
      <div class="contr-titulo">${area('titulo','Título do contrato')}</div>
      ${ed||c.subtitulo?`<div class="contr-sub">${area('subtitulo','arquitetura e interiores')}</div>`:''}
      <div class="contr-orn"><span></span></div>
      <div class="contr-cliente-rot">CLIENTE</div>
      <div class="contr-cliente">${ed&&!modelo?`<input class="contr-in" placeholder="Nome do cliente" value="${esc(c.contratante||'')}" onchange="contrParteSet('${c.id}','contratante','nome',this.value);render()" aria-label="Nome do cliente">`:esc(clienteNome)}</div>
      <div class="contr-valor"><small>Valor do contrato</small>${modelo?'<b>{valor}</b>':ed?`<span>R$ <input type="number" min="0" step="0.01" class="contr-in" placeholder="0,00" value="${c.valor||''}" onchange="contrSet('${c.id}','valor',Number(this.value)||0,true)" aria-label="Valor do contrato"></span>`:'<b>'+brl(c.valor)+'</b>'}</div>
      ${modelo?'<div class="contr-cond">{condições de pagamento}</div>':ed?`<div class="contr-cond"><input class="contr-in" placeholder="Condições de pagamento" value="${esc(c.condicoes||'')}" onchange="contrSet('${c.id}','condicoes',this.value,true)" aria-label="Condições de pagamento"></div>`:(c.condicoes?`<div class="contr-cond">${esc(c.condicoes)}</div>`:'')}
    </div>
    <div class="contr-capa-ft"><b>${esc(escritorio)}</b>${contato?`<span>${esc(contato)}</span>`:''}</div>
  </div>
  <div class="contr-corpo">
    <h3 class="contr-sec">Das partes</h3>
    ${parteCard('contratante','Contratante')}
    ${parteCard('contratada','Contratada')}
    ${txt('preambulo','Abertura do contrato, apresentando as partes')}
    <h3 class="contr-sec">Cláusulas</h3>
    ${clausulas||'<p style="color:#8a7a68">Nenhuma cláusula ainda.</p>'}
    ${ed?`<button class="contr-add" onclick="contrClAdd('${c.id}')">+ cláusula</button>`:''}
    ${txt('fechamento','Fechamento, antes das assinaturas')}
    <p class="contr-local">${esc(modelo?'{cidade}':cidade)}${modelo?', {data}':c.data?', '+fd(c.data):''}.</p>
    <div class="contr-assin">
      <div>${esc(modelo?'{cliente}':(partes.contratante.nome||c.contratante||''))}<br><small>Contratante</small></div>
      <div>${esc(modelo?'{escritório}':(partes.contratada.nome||c.contratada||''))}<br><small>Contratada</small></div>
    </div>
    <div class="contr-test"><span>Testemunhas:</span><div></div><div></div></div>
  </div>
  <footer class="contr-ft">${esc(escritorio)} · Contrato${clienteNome?' · '+esc(clienteNome):''}<br><span class="contr-aviso">Minuta editável gerada pelo sistema. Não substitui revisão jurídica antes da assinatura.</span></footer>
</div>`;
}
function contrPdf(id){
  const c=contrF(id);if(!c)return;
  contrCssInject();
  const d=document.createElement('div');d.className='lpr contr-print';
  d.innerHTML=`<style>${CONTR_CSS}${CONTR_PRINT_CSS}</style>${contrDoc(c,'pdf')}`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const tituloAnt=document.title;document.title='Contrato - '+(c.contratante||'cliente');
  const done=()=>{d.remove();document.body.classList.remove('pl');document.title=tituloAnt};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(i=>!i.complete);
  if(!im.length)go();
  else Promise.race([Promise.all(im.map(i=>new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}

/* ===== documento do contrato: edição e PDF com a mesma cara =====
   A4 retrato na identidade dela: creme, bege e marrom, logo no topo,
   capa com respiro e título inteiro (textarea que quebra de linha,
   nunca corta), partes em cards e cláusulas numeradas por extenso. */
const CONTR_CSS=`
.contr-doc{background:#fffdf8;color:#3b3028;border:1px solid #e8e0d5;border-radius:16px;overflow:hidden;max-width:794px;margin:0 auto;font-family:'Montserrat','DM Sans',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.contr-doc *{box-sizing:border-box}
.contr-doc p{font-size:13.5px;line-height:1.75;margin:0 0 14px;white-space:pre-wrap;text-align:justify}
.contr-in{border:0;background:transparent;font:inherit;color:inherit;width:100%;padding:2px 5px;margin:-2px -5px;border-radius:6px;box-sizing:border-box}
.contr-in:hover{background:rgba(129,93,70,.10)}
.contr-in:focus{background:rgba(129,93,70,.10);outline:1px solid #d8c9ae}
.contr-in::placeholder{color:#b3aa9c}
textarea.contr-in{resize:none;field-sizing:content;min-height:1.5em;line-height:1.75;display:block;font-size:13.5px}
.contr-act{all:unset;cursor:pointer;color:#b3aa9c;font-size:15px;padding:2px 5px;border-radius:5px;line-height:1;font-family:inherit}
.contr-act:hover{color:#3b3028;background:#f3ead9}
.contr-add{all:unset;cursor:pointer;font-size:13.5px;color:#8a7a68;padding:6px 4px;font-family:inherit}
.contr-add:hover{color:#3b3028}
.contr-capa{position:relative;min-height:980px;display:flex;flex-direction:column;padding:56px 66px 46px;background:linear-gradient(180deg,#fffdf8 0%,#fbf6ec 100%)}
.contr-capa::before{content:'';position:absolute;inset:20px;border:1px solid #e0d2ba;pointer-events:none}
.contr-capa::after{content:'';position:absolute;inset:26px;border:1px solid #eee3d0;pointer-events:none}
.contr-topo{position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:24px;border-bottom:1px solid #d8c9ae;padding-bottom:24px}
.contr-logo{background:var(--logo) no-repeat left center/contain;width:250px;max-width:54%;aspect-ratio:560/90;flex:none}
.contr-topo-r{text-align:right;font-size:13px;color:#3b3028;line-height:1.6;min-width:0}
.contr-topo-r b{display:block;font-weight:600;letter-spacing:.1em;text-transform:uppercase;font-size:12px}
.contr-topo-r span{color:#8a7a68;text-transform:capitalize}
.contr-cidade-in{text-align:right;font-weight:600;letter-spacing:.06em;text-transform:uppercase;font-size:12px}
.contr-data-in{text-align:right;color:#8a7a68;font-size:12.5px}
.contr-capa-meio{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:52px 18px}
.contr-kicker{letter-spacing:.62em;text-indent:.62em;font-size:13px;color:#815d46;font-weight:600}
.contr-regua{width:64px;height:2px;background:#815d46;margin:20px 0 36px;border-radius:2px}
.contr-titulo{width:min(620px,100%);font:700 44px/1.16 'Playfair Display',Georgia,serif;color:#5f4230;text-wrap:balance;overflow-wrap:break-word}
.contr-titulo textarea{text-align:center;font:700 44px/1.16 'Playfair Display',Georgia,serif;color:#5f4230;min-height:1.16em}
.contr-sub{width:min(520px,100%);font:600 30px/1.2 'Caveat',cursive;color:#815d46;margin-top:16px}
.contr-sub textarea{text-align:center;font:600 30px/1.2 'Caveat',cursive;color:#815d46;min-height:1.2em}
.contr-orn{display:flex;align-items:center;gap:14px;margin:46px 0 38px;color:#c9b896}
.contr-orn::before,.contr-orn::after{content:'';width:86px;border-top:1px solid #d8c9ae}
.contr-orn span{width:7px;height:7px;background:#b08a68;transform:rotate(45deg)}
.contr-cliente-rot{letter-spacing:.5em;text-indent:.5em;font-size:11px;color:#8a7a68;font-weight:600}
.contr-cliente{width:min(560px,100%);font:500 30px/1.3 'Montserrat','DM Sans',sans-serif;color:#3b3028;margin-top:12px;overflow-wrap:break-word}
.contr-cliente input{text-align:center;font:500 30px/1.3 'Montserrat','DM Sans',sans-serif}
.contr-valor{margin-top:32px;display:inline-flex;align-items:center;gap:14px;background:#f3ead9;border:1px solid #e3d3b8;border-radius:999px;padding:11px 24px;color:#5f4230}
.contr-valor small{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#8a7a68;font-weight:600}
.contr-valor b,.contr-valor span{font-size:17px;font-weight:700;white-space:nowrap}
.contr-valor input{width:130px;font-size:17px;font-weight:700}
.contr-cond{width:min(520px,100%);margin-top:16px;font-size:13px;color:#8a7a68;line-height:1.6}
.contr-cond input{text-align:center;font-size:13px;color:#8a7a68}
.contr-capa-ft{position:relative;z-index:1;text-align:center;border-top:1px solid #d8c9ae;padding-top:20px;line-height:1.7}
.contr-capa-ft b{display:block;font:600 16px 'Playfair Display',Georgia,serif;color:#5f4230}
.contr-capa-ft span{font-size:12px;color:#8a7a68}
.contr-corpo{padding:38px 66px 8px}
.contr-sec{font:700 20px/1.25 'Montserrat','DM Sans',sans-serif;letter-spacing:.05em;text-transform:uppercase;color:#6e4a32;border-bottom:2px solid #815d46;padding-bottom:8px;margin:32px 0 26px}
.contr-parte{position:relative;border:1.6px solid #b08a68;border-radius:16px;padding:24px 26px 18px;margin:0 0 30px;background:#fff}
.contr-parte-tag{position:absolute;top:-14px;left:26px;background:#6e4a32;color:#fff;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;padding:6px 18px;border-radius:999px}
.contr-parte-l{display:flex;gap:6px;font-size:13.5px;line-height:1.65;margin:0 0 7px;align-items:baseline}
.contr-parte-l b{white-space:nowrap}
.contr-cl{margin:0 0 22px}
.contr-cl-h{display:flex;align-items:baseline;gap:10px;border-bottom:1px solid #e8ddcb;padding-bottom:6px;margin:0 0 10px}
.contr-cl-n{font:700 13px 'Montserrat',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#815d46;white-space:nowrap}
.contr-cl-t{font:600 18px/1.3 'Playfair Display',Georgia,serif;color:#3b3028;flex:1;min-width:0}
input.contr-cl-t{font:600 18px/1.3 'Playfair Display',Georgia,serif}
.contr-local{margin-top:26px}
.contr-assin{display:grid;grid-template-columns:1fr 1fr;gap:44px;margin:58px 0 10px}
.contr-assin div{border-top:1px solid #6e5f54;padding-top:8px;font-size:12.5px;text-align:center;line-height:1.5}
.contr-test{display:grid;grid-template-columns:auto 1fr 1fr;gap:34px;align-items:end;margin:44px 0 16px;font-size:13px}
.contr-test div{border-top:1px solid #6e5f54;height:34px}
.contr-ft{margin:26px 66px 32px;padding-top:16px;border-top:1px solid #e3d8c6;font-size:11.5px;color:#8a7a68;line-height:1.6}
.contr-aviso{opacity:.75}
.contr-mais{max-width:794px;margin:14px auto 0}
@media (max-width:760px){.contr-capa{padding:36px 30px 30px;min-height:680px}.contr-capa::before{inset:12px}.contr-capa::after{inset:17px}.contr-corpo{padding:26px 26px 4px}.contr-titulo,.contr-titulo textarea{font-size:32px}.contr-sub,.contr-sub textarea{font-size:25px}.contr-cliente,.contr-cliente input{font-size:23px}.contr-ft{margin:22px 26px}.contr-test{grid-template-columns:1fr}.contr-test div{height:26px}.contr-topo{flex-wrap:wrap}.contr-logo{max-width:200px}}
`;
const CONTR_PRINT_CSS=`
@page{size:A4;margin:13mm 12mm 17mm;@bottom-right{content:"Página " counter(page) " de " counter(pages);font-family:'Montserrat',sans-serif;font-size:11px;color:#8a7a68}}
.lpr.contr-print{padding:0;background:#fff}
.contr-doc.contr-pdf{border:0;border-radius:0;max-width:none}
.contr-doc.contr-pdf .contr-capa{min-height:245mm;break-after:page;padding:12mm 11mm 8mm}
.contr-doc.contr-pdf .contr-capa::before{inset:5mm}
.contr-doc.contr-pdf .contr-capa::after{inset:6.5mm}
.contr-doc.contr-pdf .contr-corpo{padding:4mm 11mm 0}
.contr-doc.contr-pdf .contr-ft{margin:8mm 11mm 0}
.contr-doc.contr-pdf .contr-cl-h{break-after:avoid}
.contr-doc.contr-pdf .contr-parte{break-inside:avoid}
.contr-doc.contr-pdf .contr-assin{break-inside:avoid}
`;
function contrCssInject(){
  if(typeof document==='undefined'||document.getElementById('contr-css'))return;
  const st=document.createElement('style');st.id='contr-css';st.textContent=CONTR_CSS;document.head.appendChild(st);
}

/* ===== modelo padrão: edição só em Configurações > Modelos =====
   O documento-modelo é o mesmo desenho do cliente, com os campos de
   cada contrato como {campo}. Editar aqui muda o padrão dos próximos;
   no contrato fica só o botão de aplicar o modelo. */
function contrModeloDoc(){
  const m=contrModeloEdit();
  const c={id:CONTR_MODELO_ID,__modelo:true,contratante:'',contratada:'',cidade:'',data:iso(new Date()),valor:0,condicoes:'',
    clausulas:m.clausulas.map(x=>Object.assign({},x))};
  CONTR_TXT.forEach(f=>{c[f]=m[f]});
  return c;
}
function modelosContrHtml(){
  contrCssInject();
  return `<p class="more" style="margin:0 0 12px">Textos e cláusulas que já vêm preenchidos nos próximos contratos. Clique nos textos e nas cláusulas pra editar, adicionar, mover e excluir, igual ao que o cliente recebe. Os {campos} são trocados pelos dados de cada contrato quando ele é gerado: {cliente}, {escritório}, {projeto}, {tipo}, {valor}, {condicoes}, {itens}, {cidade} e {data}.</p>
  ${contrDoc(contrModeloDoc(),'edit')}`;
}

/* ================= contrato: editor, painéis e aba ================= */
function contrEditorHtml(c){
  contrEnsure(c);contrCssInject();
  return `<div class="tctop" style="margin:0 auto 12px;max-width:794px;justify-content:space-between">
    <span><span class="pill" style="background:var(--chip);color:var(--ink)">${esc(c.status)}</span>
    ${c.assinadoEm?`<small class="mu"> assinado em ${fd(c.assinadoEm)}</small>`:''}</span>
    ${ajuda('Clique nos textos, nas partes e nas cláusulas pra editar. É assim que ele sai no PDF A4. Minuta editável: não substitui revisão jurídica antes da assinatura.','Como funciona o contrato')}
  </div>
  ${contrDoc(c,'edit')}
  <div class="tctop" style="margin:16px auto 0;max-width:794px">
    <button class="btn" onclick="contrPdf('${c.id}')">Gerar PDF do contrato</button>
    ${c.pid?`<button class="btn ghost" onclick="nav('project','${c.pid}')">Abrir projeto</button>`:''}
  </div>
  <details class="contr-mais"><summary>Opções do contrato</summary>
    <div class="ofg" style="margin-top:12px">
      <div><label>Tipo de projeto</label><input value="${esc(c.tipo||'')}" onchange="contrSet('${c.id}','tipo',this.value,true)"></div>
      <div><label>Projeto</label><input value="${esc(c.projeto||'')}" onchange="contrSet('${c.id}','projeto',this.value,true)"></div>
    </div>
    <p class="more" style="margin:10px 0 0">Tipo e projeto preenchem os {campos} ao gerar ou ao aplicar o modelo padrão.</p>
    <div class="tctop" style="margin:12px 0 0">
      <button class="btn ghost" onclick="contrAplicarModelo('${c.id}',this)">Aplicar modelo padrão</button>
    </div>
    ${c.status!=='Assinado'?`<div class="tctop" style="margin:14px 0 0"><span>Assinado em</span><input id="contr-ass-data" type="date" class="ci" value="${iso(new Date())}"><button class="btn ghost" onclick="contrAssinar('${c.id}')">Marcar como assinado</button></div>`
      :`<p class="more" style="margin:14px 0 0">Assinado em ${fd(c.assinadoEm)}. A data também ficou no projeto.</p>`}
  </details>`;
}
/* Painel dentro do orçamento: um contrato por orçamento. */
function contrPanelOrc(o){
  const c=contrDeOrc(o.id);
  const aberto=contrOpenOrc===o.id;
  const head=`<div class="cfb" id="contr-panel" style="margin-top:26px"><div class="cfh"><button class="cfq" onclick="contrOpenOrc=contrOpenOrc==='${o.id}'?'':'${o.id}';render()"><span class="chv${aberto?' o':''}">›</span><span><b>Contrato</b><small>${c?esc(c.status)+(c.assinadoEm?' em '+fd(c.assinadoEm):'')+' · '+brl(c.valor):'gerar deste orçamento, com o valor calculado'}</small></span></button></div>`;
  if(!aberto)return head+'</div>';
  if(!c){
    const k=calcO(o);
    return head+`<div class="cfx"><p class="more" style="margin:0 0 12px">O contrato nasce deste orçamento, em A4 com capa, partes e cláusulas, já com cliente e o valor calculado de <b>${brl(k.fin)}</b> (editável na capa). Tu edita direto no documento e o PDF sai igual.</p><button class="btn" onclick="contrGerarOrc('${o.id}');render()">Gerar contrato deste orçamento</button></div></div>`;
  }
  return head+`<div class="cfx">${contrEditorHtml(c)}</div></div>`;
}
/* Formulário de contrato novo a partir de um cliente, com valor digitado.
   prefixo separa os ids da aba Contratos e da página do cliente. */
function contrNovoFormHtml(prefixo,cidFixo){
  const clientes=(db.clients||[]).slice().sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
  return `<div class="ofg">
    ${cidFixo?`<input type="hidden" id="${prefixo}-cliente" value="${esc(cidFixo)}">`
      :`<div><label>Cliente</label><select id="${prefixo}-cliente" class="ci" style="width:100%"><option value="">Escolha o cliente…</option>${clientes.map(cl=>`<option value="${cl.id}">${esc(cl.nome)}</option>`).join('')}</select></div>`}
    <div><label>Valor do contrato (R$)</label><input id="${prefixo}-valor" type="number" min="0" step="0.01" placeholder="0,00"></div>
    <div><label>Tipo de projeto</label><input id="${prefixo}-tipo" placeholder="Ex.: Interiores residencial"></div>
    <div><label>Projeto</label><input id="${prefixo}-projeto" placeholder="Nome do projeto"></div>
    <div><label>Condições de pagamento</label><input id="${prefixo}-condicoes" placeholder="Ex.: entrada de 30% e o restante em 3 parcelas"></div>
  </div>
  <div class="tctop" style="margin:12px 0 0"><button class="btn" onclick="contrNovoForm('${prefixo}')">Criar contrato</button></div>`;
}
/* Painel na página do cliente: contratos dele e criação com valor digitado. */
function contrClientePanel(cli){
  const lista=contrDoCliente(cli.id).slice().reverse();
  const aberto=contrF(contrOpenId);
  return `<div class="cfb" style="margin-top:26px"><div class="cfh"><span style="padding:14px 18px"><b>Contratos</b><small style="display:block;color:var(--muted)">${lista.length?lista.length+' contrato'+(lista.length===1?'':'s')+' deste cliente':'nenhum contrato ainda'}</small></span></div>
  <div class="cfx">
    ${lista.length?`<div class="tw" style="margin-bottom:16px"><table style="min-width:560px"><tr><th>Contrato</th><th>Valor</th><th>Status</th><th></th></tr>
    ${lista.map(c=>`<tr><td><button class="nm" onclick="contrOpenId=contrOpenId==='${c.id}'?'':'${c.id}';render()">${esc(c.titulo||'Contrato')}</button><small>${esc(c.projeto||c.tipo||'')}${c.data?' · '+fd(c.data):''}</small></td>
    <td><b>${brl(c.valor)}</b></td><td>${esc(c.status)}${c.assinadoEm?`<small>${fd(c.assinadoEm)}</small>`:''}</td>
    <td><div class="tcb" style="margin:0"><button class="btn ghost" onclick="contrPdf('${c.id}')">PDF</button><button class="btn ghost" onclick="contrDel('${c.id}',this)" title="Excluir contrato" aria-label="Excluir contrato">Excluir</button></div></td></tr>`).join('')}</table></div>`:''}
    ${aberto&&aberto.cid===cli.id?contrEditorHtml(aberto):''}
    <details class="contr-mais" style="margin:0"><summary>+ Novo contrato pra este cliente</summary>
      <div style="margin-top:12px">${contrNovoFormHtml('contr-cli',cli.id)}</div>
    </details>
  </div></div>`;
}
function contrDel(id,btn){
  const c=contrF(id);if(!c)return;
  if(btn&&typeof sure==='function'&&!sure(btn,'contrdel'+id,'Excluir só o contrato? Cliente, orçamento e projeto ficam.'))return;
  db.contr=(db.contr||[]).filter(x=>x.id!==id);
  if(contrOpenId===id)contrOpenId='';
  save();render();
  toast('Contrato excluído. Cliente, orçamento e projeto não foram apagados.');
}
function vContrList(){
  const contratos=(db.contr||[]).slice().reverse();
  const aberto=contrF(contrOpenId);
  return `<div class="cfb" style="margin-bottom:22px"><div class="cfh"><span style="padding:14px 18px"><b>Novo contrato</b><small style="display:block;color:var(--muted)">A partir de um cliente, com o valor digitado. Do orçamento, use o bloco Contrato dentro dele.</small></span></div>
  <div class="cfx">${contrNovoFormHtml('contr-novo','')}</div></div>`
  +(contratos.length?`<div class="tw"><table style="min-width:700px"><tr><th>Contrato</th><th>Cliente</th><th>Valor</th><th>Status</th><th></th></tr>
  ${contratos.map(c=>`<tr><td><button class="nm" onclick="contrOpenId=contrOpenId==='${c.id}'?'':'${c.id}';render()">${esc(c.titulo||'Contrato')}</button><small>${esc(c.projeto||c.tipo||'')}${c.data?' · '+fd(c.data):''}</small></td>
  <td>${esc(c.contratante)}</td><td><b>${brl(c.valor)}</b></td><td>${esc(c.status)}${c.assinadoEm?`<small>${fd(c.assinadoEm)}</small>`:''}</td>
  <td><div class="tcb" style="margin:0"><button class="btn ghost" onclick="contrPdf('${c.id}')">PDF</button>${c.orcId?`<button class="btn ghost" onclick="contrAbrirOrc('${c.orcId}')">Orçamento</button>`:''}${c.pid?`<button class="btn ghost" onclick="nav('project','${c.pid}')">Projeto</button>`:''}<button class="btn ghost" onclick="contrDel('${c.id}',this)" title="Excluir contrato" aria-label="Excluir contrato">Excluir</button></div></td></tr>`).join('')}</table></div>
  <p class="more" style="margin-top:10px">Contratos gerados aqui são minutas editáveis e não substituem revisão jurídica.</p>`
  :'<p class="empty">Nenhum contrato ainda. Crie pelo formulário acima, pelo bloco Contrato dentro de um orçamento ou na página do cliente.</p>')
  +(aberto?`<div style="margin-top:22px">${contrEditorHtml(aberto)}</div>`:'');
}
const vOrcBase=vOrc;
vOrc=function(){
  if(ot==='contr'||ot==='prop'){
    return `<div class="top"><div><h1>CRM</h1><p class="lead" style="text-transform:none">Oportunidades, orçamentos e contratos em um só lugar.</p></div></div>
    <div class="tabs2"><button onclick="ot='opp';oc='';render()">Oportunidades</button><button onclick="ot='list';oc='';render()">Orçamentos</button><button class="on" onclick="ot='contr';oc='';render()">Contratos</button><button onclick="ot='base';render()">Informações base</button></div>
    ${vContrList()}`;
  }
  return vOrcBase().replace(
    `<button class="${ot==='base'?'on':''}" onclick="ot='base';render()">Informações base</button>`,
    `<button class="${ot==='contr'?'on':''}" onclick="ot='contr';oc='';render()">Contratos</button><button class="${ot==='base'?'on':''}" onclick="ot='base';render()">Informações base</button>`);
};
const vOEdBase=vOEd;
vOEd=function(o){return vOEdBase(o)+contrPanelOrc(o)};
const vClientBase=vClient;
vClient=function(){
  const html=vClientBase();
  const cli=db.clients.find(x=>x.id===cur);
  return cli?html+contrClientePanel(cli):html;
};
/* Fechamento manual: se o contato já é cliente cadastrado, vincula antes
   de abrir, pra não criar cadastro duplicado. */
const fecharOpenBase=fecharOpen;
fecharOpen=function(id){
  const o=db.opp.find(x=>x.id===id);
  if(o&&!o.cid){
    const cl=clienteExistente(o.nome,{tel:o.tel,email:o.email});
    if(cl){o.cid=cl.id;save()}
  }
  return fecharOpenBase(id);
};
