/* crm.js - Análise etapa 2 (27/12/2026): CRM com funil editável, proposta
   com link de aceite e contrato em minuta editável.

   O que muda em relação ao que já existia em administracao.js:
   - Contato do CRM NÃO cria cliente. Ele fica só no cartão da oportunidade
     (nome, WhatsApp, e-mail, cidade). Cliente existente pode ser vinculado
     sem duplicar; cliente novo só nasce quando a proposta é aceita (ou no
     fechamento manual que já existia).
   - Etapas do funil editáveis (renomear, adicionar, reordenar, excluir as
     criadas por ela), guardadas em db.look.crmEtapas. As etapas com papel
     fixo (proposta enviada, aprovado, perdido) mantêm o papel mesmo se
     forem renomeadas, porque a sincronia com o orçamento usa o papel.
   - Próximo passo por oportunidade (texto + data) e alerta de oportunidade
     parada sem movimento há X dias (db.look.crmParadaDias, padrão 7).
   - Proposta gerada da precificação que já existe (orçamento por horas):
     itens, textos, valores, condições e validade 100% editáveis, modelo
     padrão editável em db.look.propModelo, PDF na identidade dela e link
     de aceite com token. O link leva uma cópia da proposta no próprio
     endereço, então o cliente abre sem login. A resposta tenta gravar no
     banco (coleção propResp); se as regras do banco não permitirem gravar
     sem login, a página entrega um código de resposta pra ela colar aqui.
   - Proposta aceita cria cliente e projeto uma vez só, sem duplicar quem
     já existe (procura por e-mail, WhatsApp e nome antes de criar).
   - Contrato gerado da proposta aceita como documento editável, igual à
     proposta: edita direto no documento bonito, cláusulas clicáveis, e o
     PDF sai igual. Modelo padrão em db.look.contrModelo. É minuta e não
     substitui revisão jurídica (aviso discreto no rodapé).

   Coleções novas: db.prop, db.contr, db.propResp (sincronizam pela mesma
   tabela genérica de documentos, sem schema novo). Nada é apagado. */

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
  toast(c?'Oportunidade criada e vinculada ao cliente '+c.nome+'.':'Oportunidade criada. O contato fica só no CRM e vira cliente se a proposta for aceita.');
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
      <small class="mu">Movimento é mudar de etapa, editar a oportunidade, registrar contato ou enviar a proposta.</small></div>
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
  propRespApply();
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
      ${o.tel||o.email?`<small class="mu">${esc([o.tel,o.email].filter(Boolean).join(' · '))}</small>`:''}
      ${o.prox?`<div style="margin-top:6px;font-size:13px">Próximo passo: <b>${esc(o.prox)}</b>${o.proxData?` <span class="dchip${proxLate?' late':''}">${fd(o.proxData)}</span>`:''}</div>`:(!o.pid&&crmKindDe(o)!=='perdido'?'<div style="margin-top:6px;font-size:13px" class="mu">Sem próximo passo definido</div>':'')}
      ${pd?`<div style="margin-top:6px"><span class="pill" style="background:rgba(163,90,95,.22);color:var(--late)">Parada há ${pd} dia${pd===1?'':'s'}</span></div>`:''}
      ${o.pid?`<small><span class="pill" style="background:rgba(111,138,106,.28);color:var(--ink)">Virou ${o.res==='aditivo'?'aditivo':'projeto'}</span></small>`:''}
      <div class="tcb" onclick="event.stopPropagation()">
        ${q?`<button class="btn ghost" onclick="oc='${q.id}';ot='list';render()">Orçamento</button>
             <button class="btn ghost" onclick="propAbrir('${q.id}')">Proposta</button>`:''}
        ${!o.pid&&crmKindDe(o)!=='perdido'?`<button class="btn ghost" onclick="oppContato('${o.id}')">Registrar contato</button>`:''}
        ${crmKindDe(o)==='aprovado'&&!o.pid?`<button class="btn" onclick="fecharOpen('${o.id}')">Criar projeto</button>`:''}
        ${o.pid?`<button class="btn ghost" onclick="nav('project','${o.pid}')">Projeto</button>`:''}
      </div></div>`;
  };
  return `<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="openF('opp')">+ Nova oportunidade</button>${sbar('op','Buscar oportunidade…')}</div>
  <p class="more" style="margin-bottom:12px">Contato novo fica só aqui no CRM e não entra no cadastro de clientes. Ele vira cliente quando a proposta é aceita. Arraste o cartão entre as colunas; em “Aprovado” abre o fechamento para criar o projeto.</p>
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
  const props=(db.prop||[]).filter(p=>tipoOk(p.tipo));
  const contrs=(db.contr||[]).filter(c=>{const p=c.propId?propF(c.propId):null;return tipoOk(p?p.tipo:'')});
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
  const tipos=[...new Set([...opps.map(o=>o.tipo),...props.map(p=>p.tipo)].filter(Boolean))].sort();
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

/* ================= proposta ================= */
/* Proposta como documento (27/12/2026): a edição acontece direto no
   documento bonito, igual briefings e escopo. O mesmo desenho sai no
   PDF e no link de aceite. Estrutura inspirada em modelos de proposta
   de arquitetura: abertura, apresentação do escritório, como funciona,
   etapas explicadas, investimento, condições, prazo e validade e
   próximo passo. Textos próprios, todos editáveis, modelo padrão em
   db.look.propModelo. */
const PROP_DEF={
  titulo:'Proposta de projeto',
  subtitulo:'um projeto pensado a partir de como tu vive',
  intro:'Obrigada pelo contato. Preparei esta proposta com o que conversamos: aqui tu encontra como eu trabalho, o que entra em cada etapa, o investimento e as condições. Qualquer dúvida, me chama que a gente ajusta juntas.',
  apresentacaoTitulo:'Prazer, eu sou a Nathália',
  apresentacao:'Sou arquiteta e urbanista em Santa Cruz do Sul e atendo também online. Trabalho com projetos residenciais, comerciais e de interiores, sempre partindo da rotina de quem vai usar o espaço: conforto, funcionalidade e bem-estar antes da foto bonita. Cada projeto é desenhado pra pessoa que vai morar ou trabalhar nele, com escolhas que fazem sentido no dia a dia e no orçamento, sem gastar onde não precisa e sem economizar onde depois vira problema.',
  processoTitulo:'Como funciona',
  processo:'O trabalho anda em etapas, e tu aprova cada uma antes de a próxima começar. Em cada entrega eu te mostro o que foi feito, a gente conversa sobre os ajustes e só então segue. Assim tu participa das decisões importantes sem precisar entender de desenho técnico, e nada avança sem o teu aval.',
  condicoes:'Entrada de 30% para iniciar e o restante em 3 parcelas mensais. O início do projeto acontece após o aceite desta proposta e o pagamento da entrada. Alterações de escopo depois do aceite são orçadas à parte.',
  prazoTitulo:'Prazo e validade',
  prazo:'O prazo de cada etapa é combinado no início do projeto e conta a partir da entrega das informações e das aprovações. Se uma aprovação demorar, os prazos seguintes andam junto, na mesma medida.',
  aceiteTitulo:'Próximo passo',
  aceite:'Se fizer sentido pra ti, é só aceitar pelo link que acompanha esta proposta ou confirmar por escrito. Aí eu te envio o contrato, a gente combina a entrada e já marcamos o início.',
  obs:'',
  validadeDias:15
};
const PROP_TXT=['titulo','subtitulo','intro','ambientes','apresentacaoTitulo','apresentacao','processoTitulo','processo','tempoLista','op1Titulo','op1Desc','op2Titulo','op2Desc','condicoes','prazoTitulo','prazo','faqTitulo','faq','fechamentoTitulo','fechamento','aceiteTitulo','aceite','obs'];
/* Explicação de cada etapa em linguagem de cliente. Entra como detalhe
   do item quando a proposta nasce do orçamento; ela edita no documento. */
const PROP_ETAPA_TXT={
  'Levantamento':'Conversa pra entender tua rotina, teus desejos e teu orçamento, visita e medição do espaço e registro de fotos. É a base de todas as decisões seguintes.',
  'Estudo preliminar':'Primeiras ideias de layout e de organização dos ambientes, pra gente testar caminhos e escolher a direção do projeto juntas.',
  'Projeto criativo':'O conceito ganha forma: modelagem 3D, materiais, cores e iluminação, pra tu enxergar como o espaço vai ficar antes de qualquer obra.',
  'Projeto executivo':'Desenhos técnicos com todas as medidas, marcenaria, pontos elétricos e hidráulicos e detalhes de execução. É o que a obra segue pra não improvisar.',
  'Projeto legal':'Documentação e desenhos pra aprovação na prefeitura, dentro das normas e da legislação do município.',
  'Orçamentos':'Lista do que precisa ser comprado e contratado, com indicação de fornecedores e comparação de valores pra fechar dentro do previsto.',
  'Obra':'Acompanhamento da execução com visitas, conferência do que foi projetado e resolução de dúvidas que aparecem no caminho.'
};

/* Modelo por tipo, transcrito das 30 páginas da apresentação dela
   (arquitetônico, interiores residencial e interiores comercial).
   Editável em Configurações > Modelos, um tipo de cada vez. XXX das
   imagens vira o valor da precificação; opção 02 tem valor editável. */
const PROP_TEMPO_NOTA='Os prazos apresentados consideram a elaboração e entrega inicial de cada etapa do projeto. Eventuais revisões e ajustes decorrentes de solicitações do cliente não estão incluídos nessas estimativas, podendo impactar o cronograma conforme a natureza e complexidade das alterações.\n\nDevolutivas do cliente em até 7 dias corridos por etapa. Após esse período, o cronograma poderá ser ajustado.';
const PROP_FAQ_ALTERAR='E se eu quiser alterar o projeto?\nSerão realizadas quantas alterações forem necessárias pelo cliente, desde que não afetem etapas já aprovadas. Nesse caso, novos valores e prazos serão acordados.\n\nO que não está incluso?\n';
const PROP_FECH={fechamentoTitulo:'Será um prazer desenvolver esse projeto ao seu lado.',fechamento:'Ficou alguma dúvida? Fale comigo',faqTitulo:'Perguntas frequentes',validadeDias:7,condicoes:'forma de pagamento a definir'};
const PROP_TIPO_DEF={
  arq:Object.assign({},PROP_FECH,{rotulo:'Arquitetônico',titulo:'Proposta de serviço | Projeto arquitetônico',
    intro:'Seu orçamento foi baseado nos seguintes itens:',
    apresentacaoTitulo:'Projeto arquitetônico',
    apresentacao:'Um projeto arquitetônico vai além da definição de paredes e aberturas, ele organiza o espaço de forma estratégica para responder à rotina, às necessidades e às expectativas de quem vai vivê-lo.\n\nDesenvolvo projetos que equilibram técnica, funcionalidade e identidade, considerando o contexto do terreno, condicionantes legais e qualidade espacial, para criar soluções coerentes e viáveis para execução. Cada decisão é tomada buscando eficiência no uso do espaço e conforto no dia a dia.\n\nO acompanhamento de um arquiteto envolve mais do que a concepção do espaço. Um projeto bem conduzido favorece decisões assertivas, organização de recursos e maior previsibilidade durante a obra, ajudando a evitar retrabalhos, imprevistos e desgaste ao longo do processo. A orientação técnica ao longo das etapas traz clareza nas escolhas e mais tranquilidade durante a execução.',
    processoTitulo:'Etapas de projeto',
    processo:'Após definição do projeto arquitetônico, caso seja de interesse, podemos apresentar uma proposta de projeto de interiores, para que a obra, quando executada, já seja pensada de forma a atender os dois tipos de projeto (arquitetônico e interiores) simultaneamente, evitando assim retrabalho, ou falta de planejamento para a etapa de interiores.',
    prazoTitulo:'Tempo de desenvolvimento',
    prazo:PROP_TEMPO_NOTA+'\n\nPrazos de projetos complementares dependem dos profissionais contratados.\n\nO tempo de aprovação em órgãos públicos não está incluído nas estimativas.',
    tempoLista:'01 Briefing/levantamento — 1 semana\n02 Estudo preliminar — 3 semanas\n03 Projeto 3D — 3 semanas\n04 Projetos complementares — Conforme profissional contratado\n05 Projeto legal — 3 semanas (não contempla tempo de aprovação)\n06 Projeto executivo — 3 semanas',
    op1Titulo:'Projeto de customização',op1Desc:'Fase 1 a 3 [Briefing, levantamento, layout, projeto executivo prévio]',
    op2Titulo:'Projeto de customização',op2Desc:'Fase 1 a 3 [Briefing, levantamento, layout, projeto executivo prévio]',
    faq:PROP_FAQ_ALTERAR+'_Projetos complementares (estrutural, elétrico, hidrossanitário, gás, climatização, entre outros), que devem ser desenvolvidos por profissionais especializados\n_Execução da obra, gerenciamento, cronograma ou compras\n_Responsabilidade técnica pela execução\n_Aprovação junto à prefeitura, taxas, emolumentos, registros e impostos\n_Laudos técnicos ou estudos específicos exigidos por órgãos públicos\n_Projeto de interiores, mobiliário ou ambientação (podendo ser contratado à parte)\n_Levantamentos topográficos ou serviços técnicos externos\n_Planilhas orçamentárias detalhadas\n_Impressões, cópias e plotagens\n_Deslocamentos ou visitas além do previsto em contrato',
    etapaTxt:{
      'Levantamento':'01 Briefing e levantamento\nUm levantamento detalhado e um briefing bem estruturado garantem que o projeto seja baseado em informações precisas e nas reais necessidades do cliente. Isso reduz retrabalhos e permite que o projeto esteja alinhado desde o início, resultando em menos idas e vindas e em uma entrega mais eficiente. Essa etapa inclui:\n_Visita ao local para reconhecimento do terreno\n_Estudo do entorno e leis, compreensão do terreno e suas orientações\n_Briefing em formato de reunião ou formulário para levantamento de necessidades e avaliação de imagens de referências',
      'Estudo preliminar':'02 Estudo preliminar\nA etapa de estudo preliminar tem como objetivo transformar as diretrizes iniciais do projeto em soluções espaciais e volumétricas, permitindo visualizar a organização geral da edificação e sua relação com o terreno. São desenvolvidas propostas de implantação, planta baixa e estudos iniciais de volumetria, considerando aspectos funcionais, legislação aplicável e condicionantes do local. Essa fase possibilita avaliar alternativas antes do aprofundamento técnico, garantindo decisões mais seguras nas etapas seguintes. Inclui:\n_Lançamento de planta baixa e layout inicial dos ambientes\n_Estudos de implantação e organização espacial\n_Análises iniciais de volumetria\n_Ajustes e refinamentos conforme alinhamentos',
      'Projeto criativo':'03 Projeto 3D\nA etapa de projeto 3D proporciona uma visualização clara e realista da proposta arquitetônica, permitindo compreender volumetria, proporções e organização espacial antes da consolidação técnica do projeto. A modelagem tridimensional auxilia na validação das soluções adotadas e na tomada de decisões, contribuindo para um processo mais seguro e assertivo. Inclui:\n_Consolidação da planta baixa e desenvolvimento do modelo 3D da edificação, contemplando volumetria, organização espacial, aberturas e representação ilustrativa de materiais e elementos arquitetônicos, a partir das definições do estudo preliminar\n_Ajustes, se necessário',
      'Projeto legal':'05 Projeto legal\nA etapa de projeto legal consiste na adequação e organização das informações do projeto conforme as exigências dos órgãos municipais, visando a aprovação da edificação junto à prefeitura. São desenvolvidos os desenhos e documentos necessários para protocolo, considerando parâmetros urbanísticos e normativos aplicáveis ao terreno e à tipologia da edificação. Essa etapa inclui:\n_Desenvolvimento das pranchas técnicas conforme padrão exigido para aprovação\n_Adequação do projeto aos parâmetros legais e urbanísticos\n_Preparação dos arquivos necessários para protocolo\n_Ajustes decorrentes de eventuais apontamentos do órgão competente',
      'Projeto executivo':'06 Projeto executivo\nA etapa de projeto executivo consolida e detalha tecnicamente todas as definições aprovadas, fornecendo as informações necessárias para a execução da obra com maior precisão e segurança. São desenvolvidos os desenhos técnicos e especificações que orientam a construção, possibilitando orçamentação mais assertiva, alinhamento entre profissionais envolvidos e redução de dúvidas durante a execução. Inclui:\n_Plantas baixas cotadas com layout simplificado\n_Cortes e fachadas detalhadas\n_Posicionamento de ar-condicionado, pontos elétricos e hidráulicos (base para o projeto hidrossanitário)\n_Especificação de esquadrias\n_Detalhamentos construtivos essenciais\n_Desenho de piscina (exceto cálculo estrutural)\n_Zoneamento de paisagismo (sem detalhamentos técnicos)\n\n06.1 Compatibilização de projetos\nVerificação do alinhamento entre o projeto arquitetônico e os projetos complementares fornecidos, com o objetivo de identificar possíveis interferências e garantir coerência com a proposta arquitetônica.',
      'Projetos complementares':'04 Projetos complementares\nApós a definição arquitetônica, é necessária a contratação de profissionais especializados para o desenvolvimento dos projetos técnicos complementares, responsáveis por viabilizar a execução da edificação. Esses projetos são elaborados por terceiros e não fazem parte do escopo deste serviço, sendo fundamentais para a continuidade do processo. Podem incluir, conforme necessidade do projeto:\n_Projeto estrutural\n_Projeto elétrico\n_Projeto hidrossanitário\n_Projeto de gás\n_Climatização\n_Prevenção contra incêndio\n_Outros específicos conforme características da edificação\n\nA contratação e coordenação desses serviços é realizada diretamente pelo cliente junto aos profissionais responsáveis.',
      'Orçamentos':'Orçamentação e comparação de valores dos itens do projeto, para fechar dentro do previsto.',
      'Obra':'07 Assessoria de obra\nDisponibilizo suporte ao longo da execução para esclarecimento de dúvidas relacionadas ao projeto, auxiliando na interpretação das informações técnicas e orientando decisões quando necessário.\n\nEsse acompanhamento tem caráter consultivo e não contempla gestão, coordenação ou fiscalização da obra. Serviços de gerenciamento ou administração devem ser contratados diretamente com profissional responsável por essa atividade.'}}),
  intres:Object.assign({},PROP_FECH,{rotulo:'Interiores residencial',titulo:'Proposta de serviço | Projeto de interiores residencial',
    intro:'Seu orçamento foi baseado nos seguintes itens:',
    apresentacaoTitulo:'Projeto de interiores',
    apresentacao:'Um ambiente vai além da composição de móveis e acabamentos, ele influencia a forma como você vive, descansa, trabalha e se relaciona no dia a dia.\n\nDesenvolvo projetos que traduzem sua identidade e rotina em soluções personalizadas, equilibrando estética, funcionalidade e conforto. Cada escolha é pensada para facilitar o cotidiano, valorizar o espaço e criar ambientes coerentes com suas necessidades reais. O objetivo é transformar o interior em um lugar que acolhe, organiza e favorece bem-estar, tornando a experiência de viver o espaço mais fluida e significativa.\n\nMais do que a concepção do espaço, um projeto bem conduzido favorece decisões assertivas, organização de recursos e maior previsibilidade durante a obra, ajudando a evitar retrabalhos, imprevistos e desgaste ao longo do processo. A orientação técnica ao longo das etapas traz clareza nas escolhas e mais tranquilidade durante a execução.',
    processoTitulo:'Etapas de projeto',processo:'',
    prazoTitulo:'Tempo de desenvolvimento',prazo:PROP_TEMPO_NOTA,
    tempoLista:'01 Briefing/levantamento — 1 semana\n02 Estudo preliminar — 3 semanas\n03 Projeto 3D — 3 semanas\n04 Projeto executivo — 3 semanas',
    op1Titulo:'Projeto de interiores',op1Desc:'Fase 1 a 4 [Briefing, levantamento, layout, projeto 3d e projeto executivo]',
    op2Titulo:'Projeto de interiores + orçamentação',op2Desc:'Fase 1 a 4 [Briefing, levantamento, layout, projeto 3d, projeto executivo e orçamentação técnica]',
    faq:PROP_FAQ_ALTERAR+'_Projetos complementares (estrutural, elétrico, hidrossanitário, gás, climatização, entre outros), quando aplicável, devem ser desenvolvidos por profissionais especializados\n_Execução da obra, gerenciamento, cronograma ou compras\n_Responsabilidade técnica pela execução\n_Aprovação junto à prefeitura, taxas, emolumentos, registros e impostos\n_Laudos técnicos ou estudos específicos exigidos por órgãos públicos\n_Planilhas orçamentárias detalhadas\n_Impressões, cópias e plotagens\n_Deslocamentos ou visitas além do previsto em contrato',
    etapaTxt:{
      'Levantamento':'01 Briefing e levantamento\nUm levantamento detalhado e um briefing bem estruturado garantem que o projeto seja baseado em informações precisas e nas reais necessidades do cliente. Isso reduz retrabalhos e permite que o projeto esteja alinhado desde o início, resultando em menos idas e vindas e em uma entrega mais eficiente. Essa etapa inclui:\n_Visita ao local para levantamento de medidas\n_Briefing em formato de reunião ou formulário para levantamento de necessidades e avaliação de imagens de referências',
      'Estudo preliminar':'02 Estudo preliminar\nA apresentação de opções de layout permite ao cliente visualizar diferentes possibilidades de disposição dos ambientes, garantindo uma escolha que melhor atende às suas expectativas. Essa etapa ajuda a evitar ajustes futuros mais complexos e assegura um uso eficiente do espaço. Inclui:\n_Estudos e apresentação de opções de Layout [disposição de mobiliário] para escolha a critério do cliente\n_Ajustes de Layout, se necessário',
      'Projeto criativo':'03 Projeto 3D\nA etapa do projeto 3D oferece uma visualização realista e imersiva dos ambientes, seja por meio de tour virtual ou imagens. Isso facilita a tomada de decisões, permitindo ajustes antes de partir para a execução e aumentando a segurança do cliente quanto ao resultado final. Inclui:\n_Desenvolvimento do projeto 3D de todo o projeto com proposições de marcenaria, marmoraria, móveis soltos, luminárias, revestimentos e todos os demais itens para composição do projeto, em formato de tour virtual 360 graus ou imagens realistas para completa visualização dos ambientes\n_Ajustes no 3D, caso necessário',
      'Projeto executivo':'04 Projeto executivo\nCom o executivo, todos os detalhes técnicos do projeto são refinados, incluindo especificações de marcenaria, acabamentos e itens complementares. Isso garante que a obra seja realizada com clareza, reduzindo dúvidas e minimizando problemas durante a execução.\n_Desenvolvimento do projeto executivo civil de obra completo: arquitetônico, layout, demolição, construção, realocação de pontos elétricos, hidráulicos e gás, paginação de pisos e revestimentos, pintura, acabamentos, forro e demais projetos necessários para execução dos itens que ficaram em aberto\n_Detalhamento de marcenaria, marmoraria, serralheria, vidraçaria com todos os detalhes técnicos necessários para execução e tabela de móveis soltos, eletrodomésticos, cortinas, tapetes, louças e metais',
      'Projeto legal':'Documentação e desenhos para aprovação, quando aplicável ao projeto.',
      'Orçamentos':'05 Orçamentação técnica\nA orçamentação técnica ajuda o cliente a ter uma visão clara dos custos da obra, comparando propostas de diferentes fornecedores e garantindo o melhor custo-benefício. Além disso, visitas acompanhadas e análise de orçamentos asseguram qualidade e transparência. Inclui:\n_Orçamentação técnica das disciplinas de obra [todas as disciplinas para que a obra seja realizada] e itens de marcenaria, marmoraria, serralheria, móveis soltos, louças, metais etc. 3 orçamentos por disciplina\n_Curadoria técnica às lojas com clientes para escolha de materiais, acabamentos, móveis, iluminação etc. 3 períodos de curadoria\n_Análise e Equalização de preços e orçamentos [garantir que todos os fornecedores estão oferecendo o mesmo produto em termos de qualidade/quantidade etc]. Tabela de orçamentação de obra',
      'Obra':'06 Assessoria de obra\nDisponibilizo suporte ao longo da execução para esclarecimento de dúvidas relacionadas ao projeto, auxiliando na interpretação das informações técnicas e orientando decisões quando necessário.\n\nEsse acompanhamento tem caráter consultivo e não contempla gestão, coordenação ou fiscalização da obra. Serviços de gerenciamento ou administração devem ser contratados diretamente com profissional responsável por essa atividade.'}}),
  intcom:null
};
PROP_TIPO_DEF.intcom=Object.assign({},PROP_TIPO_DEF.intres,{rotulo:'Interiores comercial',titulo:'Proposta de serviço | Projeto de interiores comercial',
  apresentacaoTitulo:'Projeto comercial',
  apresentacao:'Um projeto de interiores comercial vai além da estética, ele estrutura o espaço para proporcionar uma experiência coerente ao cliente e comunicar com clareza os valores e a identidade da marca.\n\nDesenvolvo soluções que organizam fluxos, qualificam o ambiente e apoiam a operação cotidiana, contribuindo para espaços mais funcionais, eficientes e alinhados à proposta do negócio. Cada decisão considera percepção do usuário, conforto ambiental e consistência visual, fortalecendo a presença da empresa no espaço físico.\n\nO planejamento do ambiente contribui para consolidar a imagem da marca, valorizar o negócio e criar uma experiência positiva para quem interage com o espaço, seja cliente, colaborador ou visitante.\n\nA orientação técnica ao longo do processo favorece escolhas assertivas e melhor aproveitamento de recursos, reduzindo retrabalhos e proporcionando maior previsibilidade durante a implementação.',
  etapaTxt:Object.assign({},PROP_TIPO_DEF.intres.etapaTxt,{'Levantamento':'01 Briefing e levantamento\nA etapa inicial reúne informações sobre o negócio, funcionamento e expectativas para o espaço, além do levantamento das condições existentes. Esse processo orienta o projeto para que as soluções atendam à operação cotidiana, reforcem a identidade da marca e qualifiquem a experiência do cliente. Inclui:\n_Visita ao local para levantamento de medidas\n_Briefing em formato de reunião ou formulário para levantamento de necessidades e avaliação de imagens de referências\n_Análise de fluxos e operação'})});
const propTipoKey=t=>{const x=String(t||'');if(/comercial/i.test(x))return 'intcom';if(/interiores/i.test(x))return 'intres';if(/arquitet/i.test(x))return 'arq';return ''};
const propTipoNorm=k=>k==='int'?'intres':k;
let propModeloTipoSel='arq';
function propModeloTipoSelSet(k){propModeloTipoSel=k;render()}
const propModelo=(tipoKey)=>{
  const base=LK().propModelo||{};
  const m=Object.assign({},PROP_DEF,base);
  m.etapaTxt=Object.assign({},PROP_ETAPA_TXT,base.etapaTxt||{});
  tipoKey=propTipoNorm(tipoKey);
  if(tipoKey&&PROP_TIPO_DEF[tipoKey]){
    const salvo=((LK().propModeloTipos||{})[tipoKey]||(tipoKey==='intres'?(LK().propModeloTipos||{}).int:undefined))||{};
    Object.assign(m,PROP_TIPO_DEF[tipoKey],salvo);
    m.etapaTxt=Object.assign({},m.etapaTxt,PROP_TIPO_DEF[tipoKey].etapaTxt||{},salvo.etapaTxt||{});
    delete m.rotulo;
  }
  return m;
};
function propModeloSet(f,v,tipoKey){
  const valor=f==='validadeDias'?Math.max(1,Math.floor(Number(v)||15)):v;
  if(tipoKey){const todos=LK().propModeloTipos||{};todos[tipoKey]=Object.assign({},todos[tipoKey]||{},{[f]:valor});LK().propModeloTipos=todos}
  else LK().propModelo=Object.assign(propModelo(),{[f]:valor});
  save();render();
}
/* Proposta antiga, criada antes do documento: completa os textos que
   faltam a partir do modelo, sem apagar o que ela já editou. */
function propEnsure(p){
  if(!p)return p;
  const m=propModelo(p.tipoKey||propTipoKey(p.tipo));let mudou=false;
  PROP_TXT.forEach(f=>{if(p[f]===undefined){p[f]=m[f];mudou=true}});
  if(p.validadeDias===undefined){p.validadeDias=m.validadeDias;mudou=true}
  (p.itens||[]).forEach(i=>{
    const base=String(i.desc||'').replace(/\s*\((arquitetônico|interiores)\)\s*$/,'');
    if(!i.detalhe&&m.etapaTxt[base]){i.detalhe=m.etapaTxt[base];mudou=true}
  });
  if(mudou)save();
  return p;
}
const propF=id=>(db.prop||[]).find(p=>p.id===id);
const propDeOrc=orcId=>(db.prop||[]).find(p=>p.orcId===orcId);
const propTotal=p=>(p.itens||[]).reduce((a,i)=>a+(Number(i.valor)||0),0);
function propTokenNovo(){return 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function propItensDoOrcamento(o,tipoKey){
  const k=calcO(o),porEtapa={};
  (o.acts||[]).forEach(a=>{
    let h=Number(a.h||0);
    oKeys(o,a).forEach(kk=>Object.values((o.hh||{})[kk]||{}).forEach(v=>{h+=Number(v)||0}));
    if(h<=0)return;
    porEtapa[a.etapa]=porEtapa[a.etapa]||{desc:[],h:0};
    if(a.desc&&!porEtapa[a.etapa].desc.includes(a.desc))porEtapa[a.etapa].desc.push(a.desc);
    porEtapa[a.etapa].h+=h;
  });
  const etapas=GN.filter(e=>porEtapa[e]);
  const totalH=etapas.reduce((a,e)=>a+porEtapa[e].h,0);
  if(!etapas.length||totalH<=0)
    return [{id:rid(),desc:o.nome||'Projeto',detalhe:'',horas:'',valor:Math.round(k.fin*100)/100}];
  let soma=0;
  const itens=etapas.map((e,i)=>{
    const ultimo=i===etapas.length-1;
    const valor=ultimo?Math.round((k.fin-soma)*100)/100:Math.round(k.fin*porEtapa[e].h/totalH*100)/100;
    soma+=valor;
    return {id:rid(),desc:e,detalhe:[propModelo(tipoKey||propTipoKey(o.tipo)).etapaTxt[e]||'',porEtapa[e].desc.length?'Inclui: '+porEtapa[e].desc.join(', ')+'.':''].filter(Boolean).join(' '),horas:Math.round(porEtapa[e].h*k.cx*10)/10,valor};
  });
  return itens;
}
function propCriar(orcId){
  const o=oF(orcId);if(!o)return null;
  const existente=propDeOrc(orcId);if(existente)return existente;
  const opp=db.opp.find(x=>x.orc===orcId);
  const c=o.cid?db.clients.find(x=>x.id===o.cid):null;
  const tipoKey=propTipoKey(o.tipo||(opp&&opp.tipo)||'');
  const m=propModelo(tipoKey);
  const p={
    id:uid(),orcId,oppId:opp?opp.id:'',cid:o.cid||'',token:propTokenNovo(),
    status:'Rascunho',...Object.fromEntries(PROP_TXT.map(f=>[f,m[f]||''])),ambientes:(o.amb||[]).join('\n'),op2Valor:'',
    validadeDias:m.validadeDias,validadeData:'',obs:m.obs||'',
    clienteNome:(c&&c.nome)||(opp&&opp.nome)||o.cn||'',
    contato:{tel:(opp&&opp.tel)||(c&&c.tel)||'',email:(opp&&opp.email)||(c&&c.email)||'',cidade:(opp&&opp.cidade)||(c&&c.cidade)||''},
    tipo:o.tipo||(opp&&opp.tipo)||'',tipoKey,area:o.area||'',
    itens:propItensDoOrcamento(o,tipoKey),criadoEm:iso(new Date()),enviadoEm:'',resposta:null,convertido:null
  };
  db.prop=db.prop||[];db.prop.push(p);save();
  return p;
}
let propOpenFor='';
function propAbrir(orcId){propCriar(orcId);propOpenFor=orcId;oc=orcId;ot='list';render();
  setTimeout(()=>{const e=document.getElementById('prop-panel');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},60)}
const PROP_MODELO_ID='__modelo_prop__',CONTR_MODELO_ID='__modelo_contr__';
function propSet(id,f,v,semRender){
  if(id===PROP_MODELO_ID){
    if(f==='validadeData'){const dias=Math.round((new Date(v+'T12:00:00')-new Date(iso(new Date())+'T12:00:00'))/864e5);if(dias>0)propModeloSet('validadeDias',dias,propModeloTipoSel);return}
    if(PROP_TXT.includes(f)||f==='validadeDias')propModeloSet(f,v,propModeloTipoSel);
    return;
  }
  const p=propF(id);if(!p)return;p[f]=v;save();if(!semRender)render()
}
function propContatoSet(id,f,v){const p=propF(id);if(!p)return;p.contato=Object.assign({},p.contato||{},{[f]:v});save();render()}
function propItemSet(id,iid,f,v,semRender){
  /* titulo e corpo do slide da etapa: a primeira linha do detalhe e o
     titulo numerado, o resto e o corpo; editar um preserva o outro */
  if(f==='detalheTitulo'||f==='detalheBody'){
    const atual=id===PROP_MODELO_ID?propModeloDoc(propModeloTipoSel).itens[Number(String(iid).replace('metapa',''))]:((propF(id)||{}).itens||[]).find(x=>x.id===iid);
    const linhas=String((atual&&atual.detalhe)||'').split('\n');
    const m=linhas[0]&&linhas[0].match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
    const titulo=f==='detalheTitulo'?((m?m[1]+' ':'')+v):(linhas[0]||'');
    const corpo=f==='detalheBody'?v:(m?linhas.slice(1).join('\n'):String((atual&&atual.detalhe)||''));
    f='detalhe';v=[titulo,corpo].filter(x=>String(x).trim()).join('\n');
  }
  if(id===PROP_MODELO_ID){
    if(f!=='detalhe')return;
    const etapa=(propModeloDoc(propModeloTipoSel).itens[Number(String(iid).replace('metapa',''))]||{}).desc;
    if(!etapa)return;
    const todos=LK().propModeloTipos||{};const salvo=Object.assign({},todos[propModeloTipoSel]||{});
    salvo.etapaTxt=Object.assign({},salvo.etapaTxt||{},{[etapa]:v});todos[propModeloTipoSel]=salvo;LK().propModeloTipos=todos;save();return;
  }
  const p=propF(id),i=p&&(p.itens||[]).find(x=>x.id===iid);if(i){i[f]=v;save();if(!semRender)render()}
}
function propItemAdd(id){if(id===PROP_MODELO_ID)return;const p=propF(id);if(p){p.itens.push({id:rid(),desc:'',detalhe:'',horas:'',valor:''});save();render()}}
function propItemDel(id,iid,btn){if(id===PROP_MODELO_ID)return;const p=propF(id);if(!p||!sure(btn,'pi'+iid))return;p.itens=p.itens.filter(x=>x.id!==iid);save();render()}
function propRecalcular(id,btn){
  const p=propF(id),o=p&&oF(p.orcId);if(!p||!o)return;
  if(!sure(btn,'prc'+id,'Confirmar: refazer itens pelo orçamento'))return;
  p.itens=propItensDoOrcamento(o);save();render();toast('Itens refeitos a partir do orçamento. Valores editados à mão foram substituídos.');
}
function propAplicarModelo(id,btn){
  const p=propF(id);if(!p||!sure(btn,'pam'+id,'Confirmar: aplicar modelo padrão'))return;
  const m=propModelo(p.tipoKey||propTipoKey(p.tipo));PROP_TXT.forEach(f=>{p[f]=m[f]});p.validadeDias=m.validadeDias;
  save();render();toast('Modelo padrão '+(PROP_TIPO_DEF[p.tipoKey||propTipoKey(p.tipo)]?PROP_TIPO_DEF[p.tipoKey||propTipoKey(p.tipo)].rotulo.toLowerCase()+' ':'')+'aplicado nesta proposta.');
}
function propValidade(p){
  if(p.validadeData)return p.validadeData;
  const base=p.enviadoEm||iso(new Date()),d=new Date(base+'T12:00:00');
  d.setDate(d.getDate()+(Number(p.validadeDias)||15));
  return iso(d);
}
function propSnapshot(p){
  propEnsure(p);
  const lk=LK();
  return {v:2,id:p.id,token:p.token,titulo:p.titulo,subtitulo:p.subtitulo,cliente:p.clienteNome,
    escritorio:lk.idNome||'Nathália Limberger · Arquitetura e Interiores',
    telEscritorio:lk.idTel||'',emailEscritorio:lk.idEmail||'',cidadeEscritorio:lk.idCidade||'',
    intro:p.intro,ambientes:p.ambientes,apresentacaoTitulo:p.apresentacaoTitulo,apresentacao:p.apresentacao,processoTitulo:p.processoTitulo,processo:p.processo,tempoLista:p.tempoLista,op1Titulo:p.op1Titulo,op1Desc:p.op1Desc,op2Titulo:p.op2Titulo,op2Desc:p.op2Desc,op2Valor:p.op2Valor,prazoTitulo:p.prazoTitulo,prazo:p.prazo,faqTitulo:p.faqTitulo,faq:p.faq,fechamentoTitulo:p.fechamentoTitulo,fechamento:p.fechamento,aceiteTitulo:p.aceiteTitulo,aceite:p.aceite,itens:(p.itens||[]).map(i=>({desc:i.desc,detalhe:i.detalhe,horas:i.horas,valor:Number(i.valor)||0})),
    total:Math.round(propTotal(p)*100)/100,condicoes:p.condicoes,obs:p.obs,
    validadeData:propValidade(p),validadeDias:Number(p.validadeDias)||7,data:p.enviadoEm||iso(new Date()),tipo:p.tipo,tipoKey:p.tipoKey||propTipoKey(p.tipo),area:p.area};
}
const b64url=s=>{const b=new TextEncoder().encode(s);let bin='';b.forEach(x=>{bin+=String.fromCharCode(x)});return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64url=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b)};
const propLink=p=>location.origin+location.pathname+'?aceite=1#prop='+b64url(JSON.stringify(propSnapshot(p)));
function propCopiarLink(id){
  const p=propF(id);if(!p)return;
  propEnviar(p,false);
  const link=propLink(p),ok=()=>toast('Link de aceite copiado. É só colar no WhatsApp ou e-mail do cliente.');
  const fb=()=>{const t=document.createElement('textarea');t.value=link;document.body.appendChild(t);t.select();try{document.execCommand('copy');ok()}catch(e){prompt('Copie o link de aceite:',link)}t.remove()};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(ok,fb);else fb();
  render();
}
function propWhats(id){
  const p=propF(id);if(!p)return;
  propEnviar(p,false);render();
  const tel=String((p.contato||{}).tel||'').replace(/\D/g,'');
  const txt='Oi, '+((p.clienteNome||'').split(' ')[0]||'')+'! Preparei a proposta do teu projeto. Dá pra ver e aceitar por aqui: '+propLink(p);
  window.open('https://wa.me/'+(tel?(tel.length<=11?'55'+tel:tel):'')+'?text='+encodeURIComponent(txt),'_blank','noopener');
}
function propEnviar(p,avisar){
  if(!p||p.status==='Aceita'||p.status==='Recusada')return;
  p.status='Enviada';p.enviadoEm=p.enviadoEm||iso(new Date());
  if(!p.validadeData)p.validadeData=propValidade(p);
  const opp=p.oppId?db.opp.find(x=>x.id===p.oppId):db.opp.find(x=>x.orc===p.orcId);
  if(opp&&!opp.pid){const et=crmEtapaPorKind('proposta');if(et)crmSetEtapa(opp,et)}
  const o=oF(p.orcId);
  if(o&&o.status==='Rascunho'){o.status='Enviado';o.enviadoEm=p.enviadoEm}
  save();
  if(avisar!==false)toast('Proposta marcada como enviada.');
}

/* ===== aceite: conversão uma vez só, sem duplicar ===== */
function clienteExistente(nome,contato){
  const email=nrm((contato&&contato.email)||'').trim();
  const tel=String((contato&&contato.tel)||'').replace(/\D/g,'');
  const nm=nrm(nome||'').trim();
  return db.clients.find(c=>email&&nrm(c.email||'').trim()===email)
      || db.clients.find(c=>tel.length>=8&&String(c.tel||'').replace(/\D/g,'')===tel)
      || db.clients.find(c=>nm&&nrm(c.nome||'').trim()===nm)
      || null;
}
function propConverter(p){
  if(p.convertido&&p.convertido.pid)return p.convertido;
  const opp=p.oppId?db.opp.find(x=>x.id===p.oppId):db.opp.find(x=>x.orc===p.orcId);
  const q=oF(p.orcId);
  let cl=(opp&&opp.cid)?db.clients.find(x=>x.id===opp.cid):null;
  if(!cl&&p.cid)cl=db.clients.find(x=>x.id===p.cid);
  let criouCliente=false;
  if(!cl)cl=clienteExistente(p.clienteNome,p.contato);
  if(!cl){
    cl={id:uid(),nome:p.clienteNome||'Novo cliente',tel:(p.contato||{}).tel||'',email:(p.contato||{}).email||'',
        origem:(opp&&opp.origem)||'',cidade:(p.contato||{}).cidade||'',status:'Cliente ativo',obs:''};
    db.clients.push(cl);criouCliente=true;
  }else cl.status='Cliente ativo';
  let proj=opp&&opp.pid?db.projects.find(x=>x.id===opp.pid):null;
  let criouProjeto=false;
  if(!proj){
    const he={},cx=q?calcO(q).cx:1;
    if(q)q.acts.forEach(a=>{let h=Number(a.h||0);oKeys(q,a).forEach(kk=>Object.values((q.hh||{})[kk]||{}).forEach(v=>{h+=Number(v)||0}));he[a.etapa]=Math.round(((he[a.etapa]||0)+h*cx)*100)/100});
    const tipos=p.tipo?[p.tipo]:[];
    proj=syncProjTipos({id:uid(),nome:(q&&q.pn)||((p.tipo||'Projeto')+' · '+cl.nome),cid:cl.id,tipos,
      cidade:cl.cidade||'',endereco:'',metragem:p.area||(q?q.area||'':''),
      valor:Math.round(propTotal(p)*100)/100,etapa:'Levantamento',
      contrato:(p.resposta&&p.resposta.data)||iso(new Date()),obs:'',cr:{},hetapa:he,
      amb:[...((q&&q.amb)||[])]},tipos);
    db.projects.push(proj);applyEtapasTipo(proj);addTpl(proj.id);criouProjeto=true;
    if(q)db.fin.push(...parcsFrom(proj,q,Math.round(propTotal(p)*100)/100,''));
  }
  if(opp){opp.cid=cl.id;opp.pid=proj.id;opp.res='projeto';const et=crmEtapaPorKind('aprovado');if(et)crmSetEtapa(opp,et)}
  if(q){q.pid=proj.id;q.cid=cl.id;q.status='Aprovado';q.aprov=true;if(!q.rt)q.rt=ratesNow()}
  p.cid=cl.id;
  p.convertido={cid:cl.id,pid:proj.id,em:iso(new Date()),criouCliente,criouProjeto};
  return p.convertido;
}
function propResponder(p,tipo,nome,data,obs,origem){
  if(!p)return false;
  if(p.status==='Aceita'&&p.convertido)return false;
  p.resposta={tipo,nome:(nome||'').trim()||p.clienteNome,data:data||iso(new Date()),obs:obs||'',origem:origem||'manual',em:new Date().toISOString()};
  const opp=p.oppId?db.opp.find(x=>x.id===p.oppId):db.opp.find(x=>x.orc===p.orcId);
  if(tipo==='Aceita'){
    p.status='Aceita';
    const conv=propConverter(p);
    save();render();
    toast('Proposta aceita por '+p.resposta.nome+'. '+(conv.criouCliente?'Cliente criado. ':'Cliente já existia, foi vinculado sem duplicar. ')+(conv.criouProjeto?'Projeto criado com tarefas, horas previstas e parcelas.':'Projeto já existia, nada foi duplicado.'));
  }else{
    p.status='Recusada';
    if(opp&&!opp.pid){const et=crmEtapaPorKind('perdido');if(et)crmSetEtapa(opp,et)}
    const q=oF(p.orcId);if(q&&!q.aprov)q.status='Recusado';
    save();render();
    toast('Proposta recusada por '+p.resposta.nome+'. A oportunidade foi para a etapa de perdido.');
  }
  return true;
}
function propRegistrarManual(id,tipo){
  const p=propF(id);if(!p)return;
  const nome=(document.getElementById('prop-resp-nome')||{}).value||'';
  const data=(document.getElementById('prop-resp-data')||{}).value||iso(new Date());
  if(!nome.trim()){toast('Escreva o nome de quem aceitou ou recusou.');return}
  propResponder(p,tipo,nome,data,'','manual');
}
function propCodigoColar(id){
  const p=propF(id);if(!p)return;
  const txt=((document.getElementById('prop-codigo')||{}).value||'').trim();
  if(!txt){toast('Cole o código de resposta que o cliente te mandou.');return}
  let r=null;
  try{r=JSON.parse(unb64url(txt.replace(/^.*?(?=[A-Za-z0-9_-]{20,})/,'')))}catch(e){}
  if(!r||r.id!==p.id||r.token!==p.token){toast('Esse código não é desta proposta. Confira se colou inteiro.');return}
  propResponder(p,r.tipo==='Aceita'?'Aceita':'Recusada',r.nome,r.data,r.obs,'codigo');
}
/* Respostas que chegaram pelo banco (link de aceite sem login). */
function propRespApply(){
  const lista=db.propResp||[];let mudou=false;
  lista.forEach(r=>{
    if(!r||r.aplicada)return;
    const p=(db.prop||[]).find(x=>x.id===r.propId&&x.token===r.token);
    r.aplicada=true;mudou=true;
    if(p&&p.status!=='Aceita'&&p.status!=='Recusada')
      propResponder(p,r.tipo==='Aceita'?'Aceita':'Recusada',r.nome,r.data,r.obs,'link');
  });
  if(mudou)save();
}

/* ================= contrato (minuta editável) ================= */
const CONTR_DEF=[
  {titulo:'Objeto',texto:'O presente contrato tem por objeto a execução, pela CONTRATADA, dos serviços contidos na Cláusula Segunda, subsequente, relacionados com a referência do presente contrato: {tipo} do projeto {projeto}, conforme a proposta aceita em {dataAceite}, que faz parte deste contrato.'},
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
  subtitulo:'arquitetura e interiores, com tudo combinado por escrito',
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
const contrModelo=()=>{contrModeloMigra();
  const m=LK().contrModelo||{};
  return Object.assign({},CONTR_TXT_DEF,m,{
    clausulas:(Array.isArray(m.clausulas)&&m.clausulas.length?m.clausulas:CONTR_DEF).map(c=>Object.assign({},c))
  });
};
const contrF=id=>(db.contr||[]).find(c=>c.id===id);
const contrDeProp=propId=>(db.contr||[]).find(c=>c.propId===propId);
/* Valores que preenchem os {campos} do modelo neste contrato. */
function contrSubs(c){
  const p=c.propId?propF(c.propId):null;
  const proj=c.pid?db.projects.find(x=>x.id===c.pid):null;
  const lk=LK();
  return {
    '{cliente}':c.contratante||'', '{projeto}':(proj&&proj.nome)||(p&&p.titulo)||'',
    '{tipo}':(p&&p.tipo)||'projeto de arquitetura e interiores',
    '{valor}':brl(c.valor), '{condicoes}':(p&&p.condicoes)||'',
    '{itens}':p?(p.itens||[]).map(i=>i.desc).filter(Boolean).join(', '):'',
    '{dataAceite}':fd((p&&p.resposta&&p.resposta.data)||c.data||iso(new Date())),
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
  CONTR_TXT.forEach(f=>{if(c[f]===undefined){c[f]=contrTroca(c,m[f]);mudou=true}});
  if(!Array.isArray(c.clausulas)){c.clausulas=[];mudou=true}
  c.clausulas.forEach(cl=>{if(!cl.id){cl.id=rid();mudou=true}});
  const antes=JSON.stringify(c.partes||null);contrPartes(c);if(JSON.stringify(c.partes)!==antes)mudou=true;
  if(mudou)save();
  return c;
}
function contrGerar(propId){
  const p=propF(propId);if(!p)return null;
  const existente=contrDeProp(propId);if(existente)return existente;
  const lk=LK(),m=contrModelo();
  const c={
    id:uid(),propId,pid:p.convertido?p.convertido.pid:'',cid:p.cid||'',
    titulo:'',subtitulo:'',preambulo:'',fechamento:'',
    contratante:p.clienteNome||'',contratada:lk.idNome||'Nathália Limberger · Arquitetura e Interiores',
    cidade:lk.idCidade||(p.contato||{}).cidade||'',data:iso(new Date()),
    valor:Math.round(propTotal(p)*100)/100,status:'Minuta',assinadoEm:'',
    clausulas:[],partes:JSON.parse(JSON.stringify(contrPartes(m))),criadoEm:iso(new Date())
  };
  CONTR_TXT.forEach(f=>{c[f]=contrTroca(c,m[f])});
  c.partes.contratante.nome=c.contratante;c.partes.contratada.nome=c.contratada;
  Object.keys(c.partes).forEach(k=>Object.keys(c.partes[k]).forEach(f=>{c.partes[k][f]=contrTroca(c,c.partes[k][f])}));
  c.clausulas=m.clausulas.map(x=>({id:rid(),titulo:contrTroca(c,x.titulo),texto:contrTroca(c,x.texto)}));
  db.contr=db.contr||[];db.contr.push(c);save();render();
  toast('Contrato gerado da proposta aceita, já como documento. Clique nos textos pra editar antes de enviar.');
  return c;
}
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
   Mesmo desenho da proposta (cabeçalho marrom com a logo, creme bege
   marrom). No modo edit ela clica nos textos e nas cláusulas; no modo
   pdf sai idêntico, sem os botões. */
function contrDoc(c,mode){
  if(!c.__modelo)contrEnsure(c);
  const ed=mode==='edit',modelo=!!c.__modelo,lk=LK();
  const partes=contrPartes(c);
  const escritorio=lk.idNome||'Nathália Limberger · Arquitetura e Interiores';
  const contato=[lk.idEmail,lk.idTel].filter(Boolean).join(' · ');
  const cidade=c.cidade||lk.idCidade||'';
  const dataTxt=c.data?new Date(c.data+'T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}):'';
  const txt=(f,ph)=>ed
    ?`<textarea class="prop-in" rows="1" placeholder="${esc(ph||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(c[f]||'')}</textarea>`
    :(c[f]?`<p>${esc(c[f])}</p>`:'');
  const tit=(f,ph,cls)=>ed
    ?`<input class="prop-in ${cls||''}" placeholder="${esc(ph||'')}" value="${esc(c[f]||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">`
    :esc(c[f]||'');
  const ORD=['Primeira','Segunda','Terceira','Quarta','Quinta','Sexta','Sétima','Oitava','Nona','Décima','Décima primeira','Décima segunda','Décima terceira','Décima quarta','Décima quinta','Décima sexta','Décima sétima','Décima oitava','Décima nona','Vigésima'];
  const parteCard=(quem,rotulo)=>{
    const linhas=CONTR_PARTES_DEF[quem].map(([f,rot])=>{
      const v=partes[quem][f]||'';
      if(ed)return `<div class="contr-parte-l"><b>${rot}:</b> <input class="prop-in" style="width:auto;flex:1" placeholder="${quem==='contratante'&&f==='nome'?'{cliente}':quem==='contratada'&&f==='nome'?'{escritório}':'preencher'}" value="${esc(v)}" onchange="contrParteSet('${c.id}','${quem}','${f}',this.value)" aria-label="${rotulo} ${rot}"></div>`;
      return v?`<div class="contr-parte-l"><b>${rot}:</b> ${esc(v)}</div>`:'';
    }).join('');
    return `<div class="contr-parte"><span class="contr-parte-tag">${rotulo}</span>${linhas||'<div class="contr-parte-l" style="color:#8a7a68">A preencher</div>'}</div>`;
  };
  const clausulas=c.clausulas.map((cl,i)=>{
    const cab=`<div class="contr-cl-h"><span class="contr-cl-n">Cláusula ${ORD[i]||(i+1)+'ª'}</span>`;
    if(ed)return `<section class="contr-cl">${cab}
        <input class="prop-in contr-cl-t" placeholder="Título da cláusula" value="${esc(cl.titulo||'')}" onchange="contrClSet('${c.id}','${cl.id}','titulo',this.value)" aria-label="Título da cláusula ${i+1}">
        <button class="prop-act" ${i===0?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',-1)" aria-label="Mover cláusula para cima">↑</button>
        <button class="prop-act" ${i===c.clausulas.length-1?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',1)" aria-label="Mover cláusula para baixo">↓</button>
        <button class="prop-act" onclick="contrClDel('${c.id}','${cl.id}',this)" aria-label="Excluir cláusula">×</button></div>
      <textarea class="prop-in" rows="1" placeholder="Texto da cláusula…" onchange="contrClSet('${c.id}','${cl.id}','texto',this.value)" aria-label="Texto da cláusula ${i+1}">${esc(cl.texto||'')}</textarea>
    </section>`;
    return `<section class="contr-cl">${cab}<span class="contr-cl-t">${esc(cl.titulo||'')}</span></div>${cl.texto?`<p>${esc(cl.texto)}</p>`:''}</section>`;
  }).join('');
  const clienteNome=modelo?'{cliente}':(partes.contratante.nome||c.contratante||'');
  return `<div class="prop-doc contr-doc${mode==='pdf'?' prop-pdf':''}">
  <div class="contr-capa">
    <div class="contr-topo">
      <div class="contr-logo" role="img" aria-label="Logo ${esc(escritorio)}"></div>
      <div class="contr-topo-r">${ed&&!modelo?`<input class="prop-in" style="text-align:right;width:180px" placeholder="Cidade" value="${esc(c.cidade||'')}" onchange="contrSet('${c.id}','cidade',this.value,true)" aria-label="Cidade">`:esc(cidade)}<br><span>${modelo?'{mês e ano}':esc(dataTxt)}</span></div>
    </div>
    <div class="contr-capa-meio">
      <div class="contr-kicker">C O N T R A T O</div>
      <div class="contr-regua"></div>
      <div class="contr-titulo">${tit('titulo','Título do contrato')}</div>
      ${ed?`<div class="contr-sub">${tit('subtitulo','Frase de abertura')}</div>`:(c.subtitulo?`<div class="contr-sub">${esc(c.subtitulo)}</div>`:'')}
      <div class="contr-cliente-rot">C L I E N T E</div>
      <div class="contr-cliente">${ed&&!modelo?`<input class="prop-in" style="text-align:center" placeholder="Nome do cliente" value="${esc(c.contratante||'')}" onchange="contrParteSet('${c.id}','contratante','nome',this.value);render()" aria-label="Nome do cliente">`:esc(clienteNome)}</div>
      ${!modelo?`<div class="contr-valor">${ed?`Valor do contrato: R$ <input type="number" min="0" step="0.01" class="prop-in" style="width:130px;font-weight:700" placeholder="0,00" value="${c.valor||''}" onchange="contrSet('${c.id}','valor',Number(this.value)||0,true)" aria-label="Valor do contrato">`:'Valor do contrato: <b>'+brl(c.valor)+'</b>'}</div>`:'<div class="contr-valor">Valor do contrato: {valor da proposta}</div>'}
    </div>
    <div class="contr-capa-ft"><b>${esc(escritorio)}</b><br>${esc([cidade,dataTxt].filter(Boolean).join(' · '))}${contato?'<br>'+esc(contato):''}</div>
  </div>
  <div class="prop-corpo contr-corpo">
    <h3 class="contr-sec">Das partes</h3>
    ${parteCard('contratante','Contratante')}
    ${parteCard('contratada','Contratada')}
    ${txt('preambulo','Abertura do contrato, apresentando as partes')}
    <h3 class="contr-sec">Cláusulas</h3>
    ${clausulas||'<p style="color:#8a7a68">Nenhuma cláusula ainda.</p>'}
    ${ed?`<button class="prop-add" onclick="contrClAdd('${c.id}')">+ cláusula</button>`:''}
    ${txt('fechamento','Fechamento, antes das assinaturas')}
    <p class="contr-local">${esc(cidade)}${c.data?', '+fd(c.data):''}.</p>
    <div class="contr-assin">
      <div>${esc(modelo?'{cliente}':(partes.contratante.nome||c.contratante||''))}<br><small>Contratante</small></div>
      <div>${esc(modelo?'{escritório}':(partes.contratada.nome||c.contratada||''))}<br><small>Contratada</small></div>
    </div>
    <div class="contr-test"><span>Testemunhas:</span><div></div><div></div></div>
  </div>
  <footer class="prop-ft contr-ft">${esc(escritorio)} · Contrato${clienteNome?' · '+esc(clienteNome):''}<br><span class="contr-aviso">Minuta editável gerada pelo sistema. Não substitui revisão jurídica antes da assinatura.</span></footer>
</div>`;
}
function contrPdf(id){
  const c=contrF(id);if(!c)return;
  propCssInject();
  const d=document.createElement('div');d.className='lpr prop-print';
  d.innerHTML=`<style>${PROP_CSS}${CONTR_PRINT_CSS}</style>${contrDoc(c,'pdf')}`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const tituloAnt=document.title;document.title='Contrato - '+(c.contratante||'cliente');
  const done=()=>{d.remove();document.body.classList.remove('pl');document.title=tituloAnt};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(i=>!i.complete);
  if(!im.length)go();
  else Promise.race([Promise.all(im.map(i=>new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}

/* ===== documento da proposta: edição, PDF e link com a mesma cara ===== */
const PROP_CSS=`
.prop-doc{background:#fbf7ef;color:#3b3028;border:1px solid #e8e0d5;border-radius:16px;overflow:hidden;max-width:860px;margin:0 auto;font-family:'Montserrat','DM Sans',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.prop-doc *{box-sizing:border-box}
.prop-hd{display:flex;background:#6e5f54;min-height:96px}
.prop-hdl{width:46%;padding:18px 24px;border-right:1px solid rgba(255,255,255,.35);display:flex;align-items:center}
.prop-logo{background:var(--logo) no-repeat left center/contain;width:100%;max-width:300px;aspect-ratio:560/90;filter:brightness(0) invert(1);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.prop-hdr{flex:1;padding:16px 26px;display:flex;flex-direction:column;justify-content:center;min-width:0}
.prop-tit{color:#fff;font:700 28px/1.15 'Playfair Display',Georgia,serif}
.prop-sub{color:#f0e4d3;font:600 24px/1.15 'Caveat',cursive;margin-top:2px}
.prop-corpo{padding:24px 34px 8px}
.prop-doc p{font-size:13.5px;line-height:1.65;margin:0 0 14px;white-space:pre-wrap}
.prop-info{width:100%;border-collapse:collapse;margin:0 0 22px}
.prop-info th{background:#6e5f54;color:#fff;width:20%;text-align:left;font:500 12px 'Montserrat',sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:8px 12px;border:0;border-bottom:1px solid #fff}
.prop-info td{border:0;border-bottom:1px solid #e3d8c6;padding:8px 14px;font-size:13px}
.prop-sec{font-size:12.5px;letter-spacing:.07em;text-transform:uppercase;color:#815d46;margin:26px 0 6px;font-weight:700}
.prop-sec-t{font:600 21px/1.25 'Playfair Display',Georgia,serif;margin:0 0 8px;color:#3b3028}
.prop-pills{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
.prop-pills span{border:1px solid #ddd0ba;background:#fff;border-radius:999px;padding:7px 15px;font-size:13px}
.prop-pills b{color:#815d46;margin-right:6px}
.prop-itens{width:100%;border-collapse:collapse;margin:8px 0 16px}
.prop-itens th{background:#e8ddcb;color:#3b3028;text-align:left;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;padding:9px 12px;border:0}
.prop-itens td{border:0;border-bottom:1px solid #e3d8c6;padding:11px 12px;font-size:13px;vertical-align:top}
.prop-det{color:#8a7a68;font-size:12.5px;line-height:1.55;margin-top:3px;white-space:pre-wrap}
.prop-tot{display:flex;justify-content:space-between;align-items:center;background:#6e5f54;color:#f6f1e8;padding:14px 18px;border-radius:10px;font-size:16px;margin:4px 0 8px}
.prop-ola{font:600 34px/1.15 'Playfair Display',Georgia,serif;color:#4a3a2e;margin:4px 0 10px}.prop-tempo{border-left:2px solid #d8c9ae;margin:14px 0 14px 26px;padding-left:0}.prop-tempo-l{display:flex;align-items:center;gap:14px;margin:0 0 14px -27px}.prop-tempo-n{flex:none;width:52px;height:52px;border-radius:50%;background:#815d46;color:#f6f1e8;display:flex;align-items:center;justify-content:center;font:600 17px 'Playfair Display',Georgia,serif}.prop-ops{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:22px 0 14px}@media(max-width:640px){.prop-ops{grid-template-columns:1fr}}.prop-op{border:1px solid #c9b896;border-radius:14px;padding:26px 20px 18px;text-align:center;position:relative;background:#fffdf8}.prop-op-r{position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:#815d46;color:#f6f1e8;border-radius:999px;padding:7px 34px;letter-spacing:.12em;text-transform:uppercase;font-size:13px;white-space:nowrap}.prop-op-t{font:600 19px/1.3 'Playfair Display',Georgia,serif;text-transform:uppercase;color:#4a3a2e;margin-bottom:8px}.prop-op-t input{text-align:center;text-transform:uppercase}.prop-op p{text-align:center}.prop-op-v{border-top:1px solid #d8c9ae;margin-top:12px;padding-top:12px;font-size:21px;font-weight:700;color:#4a3a2e}.prop-op-c{color:#8a7a68;margin-top:4px}.prop-fech{background:#f3ead9;border-radius:14px;padding:24px;margin-top:28px}.prop-fech-t{font:600 26px/1.25 'Playfair Display',Georgia,serif;color:#4a3a2e;margin-bottom:8px}.prop-ft{margin:26px 34px 24px;padding-top:14px;border-top:1px solid #e3d8c6;font-size:11.5px;color:#8a7a68;line-height:1.6}
.prop-in{border:0;background:transparent;font:inherit;color:inherit;width:100%;padding:2px 5px;margin:-2px -5px;border-radius:6px;box-sizing:border-box}
.prop-in:hover{background:rgba(129,93,70,.10)}
.prop-in:focus{background:rgba(129,93,70,.10);outline:1px solid #d8c9ae}
.prop-in::placeholder{color:#b3aa9c}
textarea.prop-in{resize:none;field-sizing:content;min-height:1.5em;line-height:1.65;display:block;font-size:13.5px}
.prop-hd .prop-in:hover,.prop-hd .prop-in:focus{background:rgba(255,255,255,.14);outline-color:rgba(255,255,255,.4)}
.prop-hd .prop-in::placeholder{color:rgba(255,255,255,.6)}
.prop-num{text-align:left}
.prop-act{all:unset;cursor:pointer;color:#b3aa9c;font-size:15px;padding:2px 5px;border-radius:5px;line-height:1;font-family:inherit}
.prop-act:hover{color:#3b3028;background:#f3ead9}
.prop-add{all:unset;cursor:pointer;font-size:13.5px;color:#8a7a68;padding:6px 4px;font-family:inherit}
.prop-add:hover{color:#3b3028}
.contr-cl{margin:0 0 16px}
.contr-cl-h{display:flex;align-items:baseline;gap:7px;margin:0 0 4px}
.contr-cl-n{font:700 15px 'Playfair Display',Georgia,serif;color:#815d46}
.contr-cl-t{font:600 16px/1.3 'Playfair Display',Georgia,serif;color:#3b3028;flex:1;min-width:0}
input.contr-cl-t{font:600 16px/1.3 'Playfair Display',Georgia,serif}
.contr-assin{display:grid;grid-template-columns:1fr 1fr;gap:44px;margin:58px 0 10px}
.contr-assin div{border-top:1px solid #6e5f54;padding-top:8px;font-size:12.5px;text-align:center;line-height:1.5}
.contr-aviso{opacity:.75}

.contr-doc{max-width:794px;background:#fffdf8}
.contr-capa{min-height:980px;display:flex;flex-direction:column;padding:46px 58px 40px}
.contr-topo{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:2px solid #6e5f54;padding-bottom:16px}
.contr-logo{background:var(--logo) no-repeat left center/contain;width:260px;max-width:55%;aspect-ratio:560/90}
.contr-topo-r{text-align:right;font-size:13px;color:#3b3028;line-height:1.5}
.contr-topo-r span{color:#8a7a68;text-transform:capitalize}
.contr-capa-meio{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 0}
.contr-kicker{letter-spacing:.55em;font-size:14px;color:#815d46;font-weight:600;text-indent:.55em}
.contr-regua{width:74px;height:3px;background:#815d46;margin:18px 0 30px;border-radius:2px}
.contr-titulo{font:700 42px/1.2 'Playfair Display',Georgia,serif;color:#6e4a32;max-width:560px}
.contr-titulo input{text-align:center;font:700 42px/1.2 'Playfair Display',Georgia,serif;color:#6e4a32}
.contr-sub{font:600 26px/1.2 'Caveat',cursive;color:#815d46;margin-top:14px}
.contr-sub input{text-align:center;font:600 26px/1.2 'Caveat',cursive;color:#815d46}
.contr-cliente-rot{letter-spacing:.5em;font-size:12px;color:#8a7a68;margin-top:64px;text-indent:.5em}
.contr-cliente{font:500 30px/1.3 'Montserrat','DM Sans',sans-serif;color:#3b3028;margin-top:10px}
.contr-cliente input{font:500 30px/1.3 'Montserrat','DM Sans',sans-serif}
.contr-valor{margin-top:26px;font-size:14px;color:#6e5f54;background:#f3ead9;border-radius:999px;padding:9px 20px}
.contr-capa-ft{text-align:center;font-size:12.5px;color:#8a7a68;line-height:1.7}
.contr-capa-ft b{color:#3b3028;font-size:13.5px}
.contr-corpo{padding:34px 58px 8px}
.contr-sec{font:700 21px/1.25 'Montserrat','DM Sans',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#6e4a32;border-bottom:2px solid #815d46;padding-bottom:8px;margin:30px 0 26px}
.contr-parte{position:relative;border:1.6px solid #b08a68;border-radius:16px;padding:24px 26px 18px;margin:0 0 30px;background:#fff}
.contr-parte-tag{position:absolute;top:-14px;left:26px;background:#6e4a32;color:#fff;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;padding:6px 18px;border-radius:999px}
.contr-parte-l{display:flex;gap:6px;font-size:13.5px;line-height:1.65;margin:0 0 7px;align-items:baseline}
.contr-parte-l b{white-space:nowrap}
.contr-doc .contr-cl{margin:0 0 22px}
.contr-doc .contr-cl-h{display:flex;align-items:baseline;gap:10px;border-bottom:1px solid #e8ddcb;padding-bottom:6px;margin:0 0 10px}
.contr-doc .contr-cl-n{font:700 13px 'Montserrat',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#815d46;white-space:nowrap}
.contr-doc .contr-cl-t{font:600 18px/1.3 'Playfair Display',Georgia,serif;color:#3b3028}
.contr-doc input.contr-cl-t{font:600 18px/1.3 'Playfair Display',Georgia,serif}
.contr-doc .contr-cl p,.contr-doc .contr-corpo>p{font-size:13.5px;line-height:1.75;text-align:justify}
.contr-local{margin-top:26px}
.contr-test{display:grid;grid-template-columns:auto 1fr 1fr;gap:34px;align-items:end;margin:44px 0 16px;font-size:13px}
.contr-test div{border-top:1px solid #6e5f54;height:34px}
.contr-ft{margin:26px 58px 30px}
@media (max-width:760px){.contr-capa{padding:28px 22px 26px;min-height:640px}.contr-corpo{padding:24px 22px 4px}.contr-titulo,.contr-titulo input{font-size:30px}.contr-cliente{font-size:23px}.contr-ft{margin:22px}.contr-test{grid-template-columns:1fr}.contr-test div{height:26px}}
/* proposta em slides A4 paisagem, igual ao modelo dela */
.prop-slides{background:transparent;border:0;overflow:visible;max-width:1120px}
.pslide{position:relative;aspect-ratio:297/210;background:#f6f1e8;color:#4a3a2e;overflow:hidden;margin:0 auto 18px;container-type:inline-size;font-family:'Montserrat','DM Sans',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pslide *{box-sizing:border-box}
.pslide img{display:block;width:100%;height:100%;object-fit:cover}
.ps-corpo{font-size:1.08cqw;line-height:1.55;margin:0 0 1.2cqw;white-space:pre-wrap;text-align:justify}
textarea.ps-corpo{font-size:1.08cqw;line-height:1.55}
.ps-num{position:absolute;top:3.2cqw;right:2.6cqw;font-size:1.05cqw;color:#6e5f54;z-index:3}
.ps-seta{position:absolute;left:2.6cqw;bottom:3.4cqw;width:2.6cqw;height:2.6cqw;border:.14cqw solid #4a3a2e;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.4cqw;z-index:3}
.ps-vertical{position:absolute;right:1.1cqw;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;letter-spacing:.08em;font-size:1.7cqw;color:#6e5f54;z-index:3}
.ps-capa-foto{position:absolute;left:0;top:0;width:45.5%;height:100%}
.ps-capa-txt{position:absolute;left:47.5%;top:0;width:50%;height:100%}
.ps-nome{position:absolute;top:36%;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:3.1cqw;letter-spacing:.04em;color:#8a6a52;white-space:nowrap}
.ps-nome-sub{position:absolute;top:calc(36% + 4.2cqw);text-transform:uppercase;letter-spacing:.32em;font-size:1.15cqw;color:#8a6a52}
.ps-capa-tit{position:absolute;bottom:9%;text-transform:uppercase;letter-spacing:.22em;font-size:1.25cqw;line-height:1.7;color:#8a6a52}
.ps-capa-tit b{color:#6e4a32}
.ps-capa-tit input{text-transform:uppercase;letter-spacing:.14em;font-size:1.25cqw;color:#6e4a32;width:46cqw}
.ps-ola-nome{position:absolute;left:1.2cqw;bottom:16%;transform:rotate(180deg);writing-mode:vertical-rl;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:3.4cqw;color:#3b3028;white-space:nowrap}
.ps-ola-in{width:34cqw;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:3cqw;color:#3b3028}
.ps-ola-foto{position:absolute;left:7%;top:3%;width:25.5%;height:77%}
.ps-ola-risco{position:absolute;right:-19cqw;top:57%;width:19cqw;border-top:.14cqw solid #4a3a2e}
.ps-ola-foto::after{content:'';position:absolute;left:0;bottom:-4.5cqw;width:3.2cqw;height:.55cqw;background:#d8bfa5}
.ps-ola-txt{position:absolute;left:51%;top:34%;width:44%}
.ps-ola-txt textarea.ps-corpo{min-height:8cqw}
.ps-ola-ft{position:absolute;left:7%;bottom:5%;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:1.15cqw;letter-spacing:.06em;color:#6e5f54}
.ps-ola-ft .ps-seta{left:auto;right:-58cqw;bottom:-.6cqw}
.ps-apres-foto{position:absolute;left:18.5%;top:0;width:81.5%;height:50.5%}
.ps-apres-tit{position:absolute;left:2.6cqw;bottom:7%;width:30%;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.9cqw;line-height:1.15;color:#4a3a2e}
.ps-apres-tit input{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.6cqw;line-height:1.15;color:#4a3a2e}
.ps-apres-txt{position:absolute;left:35%;bottom:5.5%;width:62%}
.ps-apres-txt textarea{max-height:38cqw;overflow:auto}
.ps-script{position:absolute;left:0;right:0;bottom:.4cqw;text-align:center;font-family:'Caveat',cursive;font-size:1.7cqw;color:rgba(138,106,82,.35);white-space:nowrap;overflow:hidden}
.ps-etapa-txt{position:absolute;left:3%;top:4.5%;width:32.5%;height:91%;display:flex;flex-direction:column}
.ps-etapa-h{display:flex;align-items:baseline;gap:1cqw;border-bottom:.12cqw solid #8a7a68;padding-bottom:.7cqw;margin-bottom:1.4cqw}
.ps-etapa-n{font-family:'Playfair Display',Georgia,serif;font-size:2.5cqw;color:#6e5f54}
.ps-etapa-tit{flex:1;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:1.55cqw;letter-spacing:.03em;color:#4a3a2e}
.ps-etapa-tit input{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:1.55cqw;color:#4a3a2e}
.ps-etapa-body{flex:1;overflow:auto;min-height:0}
p.ps-etapa-body{overflow:hidden}
.ps-obs{margin-top:1.4cqw}
.ps-etapa-foto{position:absolute;left:37.5%;top:2%;width:28.5%;height:94%}
.ps-etapa-foto.ps-foto-baixa{left:0;top:auto;bottom:9%;width:64%;height:20%}
.ps-tempo-tit{position:absolute;left:3%;top:6%;width:30%;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.2cqw;line-height:1.3;color:#4a3a2e}
.ps-tempo-tit input{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.2cqw;color:#4a3a2e}
.ps-tempo-notas{position:absolute;left:3%;bottom:8%;width:31%}
.ps-tempo-lista{position:absolute;left:42%;top:6%;width:50%;height:88%;border-left:.12cqw solid #b3a58f;padding-left:4.5cqw;display:flex;flex-direction:column;justify-content:center;gap:2.6cqw}
.ps-tempo-l{display:flex;align-items:center;gap:1.6cqw;margin-left:-6.9cqw}
.ps-tempo-n{flex:none;width:4.6cqw;height:4.6cqw;border-radius:50%;background:#815d46;color:#f6f1e8;display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',Georgia,serif;font-size:1.5cqw}
.ps-tempo-nome{display:block;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:1.25cqw;color:#4a3a2e}
.ps-tempo-l small{font-size:1cqw;color:#6e5f54}
.ps-sec-tit{position:absolute;left:3%;top:6%;font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.2cqw;color:#4a3a2e}
.ps-sec-tit input{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.2cqw;color:#4a3a2e}
.ps-ops{position:absolute;left:14%;top:24%;width:56%;display:grid;grid-template-columns:1fr 1fr;gap:3cqw}
.ps-op{border:.12cqw solid #b3a58f;border-radius:1cqw;padding:3.4cqw 2cqw 2.2cqw;text-align:center;position:relative;background:rgba(255,253,248,.55)}
.ps-op-r{position:absolute;top:-1.7cqw;left:50%;transform:translateX(-50%);background:#815d46;color:#f6f1e8;border-radius:999px;padding:.8cqw 3.4cqw;letter-spacing:.1em;text-transform:uppercase;font-size:1.1cqw;white-space:nowrap}
.ps-op-t{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:1.35cqw;line-height:1.35;color:#4a3a2e;border-bottom:.12cqw solid #b3a58f;padding-bottom:1.2cqw;margin-bottom:1.2cqw}
.ps-op-t input{text-align:center;text-transform:uppercase;font-family:'Playfair Display',Georgia,serif;font-size:1.3cqw}
.ps-op-d{text-align:center;min-height:5.5cqw}
textarea.ps-op-d{text-align:center}
.ps-op-v{border-top:.12cqw solid #b3a58f;margin-top:1cqw;padding-top:1.2cqw;font-size:1.7cqw;font-weight:700;color:#4a3a2e}
.ps-op-c{font-size:1.05cqw;color:#6e5f54;margin-top:.6cqw}
.ps-op-cond{text-align:center}
.ps-validade{position:absolute;left:3%;bottom:7%;font-size:1.1cqw;color:#4a3a2e}
.ps-faq-txt{position:absolute;left:4%;top:17%;width:90%;height:78%;overflow:auto}
.ps-faq-txt textarea{height:100%}
.ps-fech-txt{position:absolute;left:7%;top:29%;width:35%}
.ps-fech-tit{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.5cqw;line-height:1.25;color:#4a3a2e;margin-bottom:1.4cqw}
.ps-fech-tit input{font-family:'Playfair Display',Georgia,serif;text-transform:uppercase;font-size:2.3cqw;line-height:1.25;color:#4a3a2e}
.ps-contato{margin-top:3.4cqw;text-align:left}
.ps-fech-foto{position:absolute;left:44%;top:10%;width:40%;height:90%}
.ps-qr{position:absolute;right:9.5%;bottom:13%;width:9cqw;height:9cqw;object-fit:contain;z-index:3}
.prop-bar{max-width:860px;margin:0 auto 12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
@media (max-width:760px){.prop-corpo{padding:20px 18px 4px}.prop-ola{font:600 34px/1.15 'Playfair Display',Georgia,serif;color:#4a3a2e;margin:4px 0 10px}.prop-tempo{border-left:2px solid #d8c9ae;margin:14px 0 14px 26px;padding-left:0}.prop-tempo-l{display:flex;align-items:center;gap:14px;margin:0 0 14px -27px}.prop-tempo-n{flex:none;width:52px;height:52px;border-radius:50%;background:#815d46;color:#f6f1e8;display:flex;align-items:center;justify-content:center;font:600 17px 'Playfair Display',Georgia,serif}.prop-ops{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:22px 0 14px}@media(max-width:640px){.prop-ops{grid-template-columns:1fr}}.prop-op{border:1px solid #c9b896;border-radius:14px;padding:26px 20px 18px;text-align:center;position:relative;background:#fffdf8}.prop-op-r{position:absolute;top:-16px;left:50%;transform:translateX(-50%);background:#815d46;color:#f6f1e8;border-radius:999px;padding:7px 34px;letter-spacing:.12em;text-transform:uppercase;font-size:13px;white-space:nowrap}.prop-op-t{font:600 19px/1.3 'Playfair Display',Georgia,serif;text-transform:uppercase;color:#4a3a2e;margin-bottom:8px}.prop-op-t input{text-align:center;text-transform:uppercase}.prop-op p{text-align:center}.prop-op-v{border-top:1px solid #d8c9ae;margin-top:12px;padding-top:12px;font-size:21px;font-weight:700;color:#4a3a2e}.prop-op-c{color:#8a7a68;margin-top:4px}.prop-fech{background:#f3ead9;border-radius:14px;padding:24px;margin-top:28px}.prop-fech-t{font:600 26px/1.25 'Playfair Display',Georgia,serif;color:#4a3a2e;margin-bottom:8px}.prop-ft{margin:22px 18px 20px}.prop-hd{flex-wrap:wrap}.prop-hdl{width:100%;border-right:0;border-bottom:1px solid rgba(255,255,255,.35)}.prop-tit{font-size:24px}}
`;
const PROP_PRINT_CSS=`
@page{size:A4 landscape;margin:0}
.lpr.prop-print{padding:0;background:#fff}
.prop-slides.prop-pdf{max-width:none}
.prop-slides.prop-pdf .pslide{width:297mm;height:210mm;aspect-ratio:auto;margin:0;border:0;border-radius:0;break-after:page;break-inside:avoid}
.prop-slides.prop-pdf .pslide:last-child{break-after:auto}
`;
const CONTR_PRINT_CSS=`
@page{size:A4;margin:13mm 12mm 17mm;@bottom-right{content:"Página " counter(page) " de " counter(pages);font-family:'Montserrat',sans-serif;font-size:11px;color:#8a7a68}}
.lpr.prop-print{padding:0;background:#fff}
.prop-doc.prop-pdf{border:0;border-radius:0;max-width:none}
.prop-doc.prop-pdf .contr-cl-h{break-after:avoid}
.prop-doc.prop-pdf .contr-assin{break-inside:avoid}
.prop-doc.prop-pdf .contr-capa{min-height:245mm;break-after:page;padding:10mm 8mm 6mm}
.prop-doc.prop-pdf .contr-corpo{padding:4mm 8mm 0}
.prop-doc.prop-pdf .contr-parte{break-inside:avoid}
.prop-doc.prop-pdf .contr-cl{break-inside:auto}
`;
function propCssInject(){
  if(typeof document==='undefined'||document.getElementById('prop-css'))return;
  const st=document.createElement('style');st.id='prop-css';st.textContent=PROP_CSS;document.head.appendChild(st);
}
/* mode: 'edit' (campos no documento) ou 'pdf' (leitura, mesmo desenho).
   Proposta em slides (27/12/2026): exatamente o modelo dela, paginas
   A4 paisagem (297x210, proporcao das imagens 1587x1121), foto e texto
   de cada pagina. Fotos recortadas das paginas dela em assets/prop/,
   leves. Edita clicando no texto do slide; PDF paisagem e link iguais. */
const PROP_FOTO={
  arq:{capa:'capa-arq',ola:'ola-arq',apres:'apres-arq',sub:'Arquitetura e interiores'},
  intres:{capa:'capa-int',ola:'ola-int',apres:'apres-intres',sub:'Arquiteta e urbanista'},
  intcom:{capa:'capa-int',ola:'ola-int',apres:'apres-intcom',sub:'Arquiteta e urbanista'}
};
function propFotoEtapa(tipoKey,desc){
  const d=String(desc||'').toLowerCase();
  if(/levantamento|briefing/.test(d))return 'briefing';
  if(/estudo preliminar/.test(d))return 'estudo-'+(tipoKey==='arq'?'arq':'int');
  if(/criativo|3d/.test(d))return tipoKey==='arq'?'3d-arq':(tipoKey==='intcom'?'3d-intcom':'3d-intres');
  if(/complementar/.test(d))return 'complementares';
  if(/legal/.test(d))return 'legal';
  if(/executivo/.test(d))return tipoKey==='arq'?'executivo-arq':'executivo-int';
  if(/orçament|orcament/.test(d))return 'orcamentacao';
  if(/obra|assessoria/.test(d))return 'obra';
  return 'briefing';
}
const propImg=n=>`<img src="assets/prop/${n}.jpg" alt="">`;
function propDoc(p,mode){
  if(!p.__modelo)propEnsure(p);
  const ed=mode==='edit',modelo=!!p.__modelo,lk=LK(),tot=propTotal(p);
  const tipoKey=propTipoNorm(p.tipoKey||propTipoKey(p.tipo)||(modelo?propModeloTipoSel:'arq'))||'arq';
  const F=PROP_FOTO[tipoKey]||PROP_FOTO.arq;
  const txt=(f,ph,cls)=>ed
    ?`<textarea class="prop-in ${cls||''}" rows="1" placeholder="${esc(ph||'')}" onchange="propSet('${p.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(p[f]||'')}</textarea>`
    :(p[f]?`<p class="${cls||''}">${esc(p[f])}</p>`:'');
  const tit=(f,ph,cls)=>ed
    ?`<input class="prop-in ${cls||''}" placeholder="${esc(ph||'')}" value="${esc(p[f]||'')}" onchange="propSet('${p.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">`
    :esc(p[f]||'');
  let pg=0;const num=()=>String(++pg).padStart(2,'0');
  const seta='<span class="ps-seta">→</span>';
  /* capa */
  const tituloPartes=String(p.titulo||'Proposta de serviço').split('|').map(x=>x.trim());
  const capa=`<section class="pslide ps-capa">
    <div class="ps-capa-foto">${propImg(F.capa)}</div>
    <div class="ps-capa-txt">
      <div class="ps-nome">Nathália Limberger</div>
      <div class="ps-nome-sub">${esc(F.sub)}</div>
      <div class="ps-capa-tit">${ed?tit('titulo','Proposta de serviço | Projeto arquitetônico'):esc(tituloPartes[0]||'')+(tituloPartes[1]?`<br><b>${esc(tituloPartes[1])}</b>`:'')}</div>
    </div></section>`;
  /* ola */
  const ola=`<section class="pslide ps-ola">
    <div class="ps-ola-nome">Olá. ${modelo?'{cliente}':ed?`<input class="prop-in ps-ola-in" placeholder="cliente" value="${esc(p.clienteNome||'')}" onchange="propSet('${p.id}','clienteNome',this.value,true)" aria-label="Nome do cliente">`:esc(p.clienteNome||'')}</div>
    <div class="ps-ola-foto">${propImg(F.ola)}<span class="ps-ola-risco"></span></div>
    <div class="ps-ola-txt">
      ${txt('intro','Seu orçamento foi baseado nos seguintes itens:','ps-corpo')}
      <p class="ps-corpo"><b>${modelo?'{tipo do projeto}':ed?`<input class="prop-in" style="display:inline;width:auto;font-weight:700" placeholder="Tipo do projeto" value="${esc(p.tipo||'')}" onchange="propSet('${p.id}','tipo',this.value,true)" aria-label="Tipo do projeto">`:esc(p.tipo||'Projeto')} incluindo:</b></p>
      ${txt('ambientes','Um ambiente por linha: living integrado, quarto, sala…','ps-corpo')}
    </div>
    <div class="ps-ola-ft">Nathália Limberger arquiteta e urbanista ${seta}</div></section>`;
  /* apresentacao */
  const apres=`<section class="pslide ps-apres">
    <span class="ps-num">${num()}</span>${seta}
    <div class="ps-apres-foto">${propImg(F.apres)}</div>
    <div class="ps-apres-tit">${tit('apresentacaoTitulo','Projeto arquitetônico')}</div>
    <div class="ps-apres-txt">${txt('apresentacao','Apresentação do tipo de projeto','ps-corpo')}</div>
    <div class="ps-script">Organização · Personalidade · Rotina · Personalização · Estratégia · Conforto · Beleza · Acolhimento</div></section>`;
  /* etapas: um slide por etapa, texto a esquerda, foto a direita */
  const etapaBloco=i=>{
    const linhas=String(i.detalhe||'').split('\n');
    const m=linhas[0]&&linhas[0].match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
    const eTit=m?m[2]:i.desc,eNum=m?m[1]:'',eBody=m?linhas.slice(1).join('\n'):String(i.detalhe||'');
    const foto=propFotoEtapa(tipoKey,i.desc);
    const obs=(p.processo&&/criativo|3d/i.test(i.desc||''))?`<div class="ps-obs"><div class="ps-etapa-tit" style="font-size:1.7cqw">Observação</div>${txt('processo','Observação sobre as etapas','ps-corpo')}</div>`:'';
    return {foto,html:`<div class="ps-etapa-h"><span class="ps-etapa-n">${esc(eNum)}</span><span class="ps-etapa-tit">${ed?`<input class="prop-in" placeholder="Etapa" value="${esc(eTit||'')}" onchange="propItemSet('${p.id}','${i.id}','detalheTitulo',this.value,true)" aria-label="Título da etapa">`:esc(eTit||'')}</span></div>
        ${ed?`<textarea class="prop-in ps-corpo ps-etapa-body" placeholder="Explica o que acontece nesta etapa…" onchange="propItemSet('${p.id}','${i.id}','detalheBody',this.value,true)" aria-label="Explicação da etapa">${esc(eBody)}</textarea>`:`<p class="ps-corpo ps-etapa-body">${esc(eBody)}</p>`}
        ${obs}`};
  };
  /* nos interiores, orcamentacao e assessoria dividem a mesma pagina
     no modelo dela; cada uma continua editavel no seu bloco */
  const etapaSlides=(()=>{const itens=p.itens||[];let out='';
    for(let ix=0;ix<itens.length;ix++){
      const i=itens[ix],prox=itens[ix+1];
      const junta=tipoKey!=='arq'&&/orçament|orcament/i.test(i.desc||'')&&prox&&/obra|assessoria/i.test(prox.desc||'');
      const b1=etapaBloco(i),b2=junta?etapaBloco(prox):null;
      out+=`<section class="pslide ps-etapa"><div class="ps-etapa-txt">${b1.html}${b2?b2.html:''}</div>
      <div class="ps-etapa-foto${b1.foto==='executivo-arq'?' ps-foto-baixa':''}">${propImg(b1.foto)}</div>
      <span class="ps-num">${num()}</span><span class="ps-vertical">Etapas de projeto</span>${seta}</section>`;
      if(junta)ix++;
    }return out})();
  const processoSlide=(p.processo&&!(p.itens||[]).some(i=>/criativo|3d/i.test(i.desc||'')))
    ?`<section class="pslide ps-etapa"><div class="ps-etapa-txt"><div class="ps-etapa-h"><span class="ps-etapa-tit">Observação</span></div>${txt('processo','Observação sobre as etapas','ps-corpo')}</div><div class="ps-etapa-foto">${propImg('obra')}</div><span class="ps-num">${num()}</span><span class="ps-vertical">Etapas de projeto</span>${seta}</section>`:'';
  /* tempo */
  const tempoLinhas=String(p.tempoLista||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const tempo=`<section class="pslide ps-tempo">
    <span class="ps-num">${num()}</span>
    <div class="ps-tempo-tit">${tit('prazoTitulo','Tempo de desenvolvimento')}</div>
    <div class="ps-tempo-notas">${txt('prazo','Notas sobre prazos','ps-corpo')}</div>
    <div class="ps-tempo-lista">${ed?txt('tempoLista','Uma etapa por linha: 01 Briefing/levantamento — 1 semana','ps-corpo')
      :tempoLinhas.map(l=>{const m=l.match(/^(\d+(?:\.\d+)?)\s+(.*?)(?:\s+—\s+(.*))?$/);return `<div class="ps-tempo-l"><span class="ps-tempo-n">${m?esc(m[1]):'•'}</span><span><span class="ps-tempo-nome">${esc(m?m[2]:l)}</span>${m&&m[3]?`<small>${esc(m[3])}</small>`:''}</span></div>`}).join('')}</div>
  </section>`;
  /* investimento */
  const opCard=(rotulo,fTit,fDesc,valorHtml,condHtml)=>`<div class="ps-op"><div class="ps-op-r">${rotulo}</div>
    <div class="ps-op-t">${tit(fTit,'Título da opção')}</div>
    ${txt(fDesc,'O que entra nesta opção','ps-corpo ps-op-d')}
    <div class="ps-op-v">${valorHtml}</div>
    <div class="ps-op-c">${condHtml}</div></div>`;
  const invest=`<section class="pslide ps-invest">
    <span class="ps-num">${num()}</span>
    <div class="ps-sec-tit">Investimento</div>
    <div class="ps-ops">
      ${opCard('Opção 01','op1Titulo','op1Desc',modelo?'{valor da precificação}':brl(tot),
        ed?txt('condicoes','forma de pagamento a definir','ps-corpo ps-op-cond'):esc(p.condicoes||'forma de pagamento a definir'))}
      ${opCard('Opção 02','op2Titulo','op2Desc',modelo?'{valor da opção 02}':ed?`<input type="number" min="0" step="0.01" class="prop-in" style="text-align:center;font-weight:700" placeholder="valor da opção 02" value="${p.op2Valor||''}" onchange="propSet('${p.id}','op2Valor',this.value)" aria-label="Valor da opção 02">`:(p.op2Valor?brl(p.op2Valor):'a definir'),
        esc(p.condicoes||'forma de pagamento a definir'))}
    </div>
    <div class="ps-validade">_Proposta válida por ${ed&&!modelo?`<input type="number" min="1" step="1" class="prop-in" style="display:inline;width:4.5cqw;text-align:center" value="${Number(p.validadeDias)||7}" onchange="propSet('${p.id}','validadeDias',Math.max(1,Math.floor(Number(this.value)||7)))" aria-label="Validade em dias"> dias, até ${fd(propValidade(p))}`:(Number(p.validadeDias)||7)+' dias'}</div>
  </section>`;
  /* perguntas frequentes */
  const faq=`<section class="pslide ps-faq">
    <span class="ps-num">${num()}</span>
    <div class="ps-sec-tit">${tit('faqTitulo','Perguntas frequentes')}</div>
    <div class="ps-faq-txt">${txt('faq','Perguntas e respostas','ps-corpo')}</div>
  </section>`;
  /* fechamento */
  const tel=lk.idTel||'(51) 99666-5146',insta=lk.idInsta||'@arqnathalialimberger';
  const fech=`<section class="pslide ps-fech">
    <div class="ps-fech-txt">
      <div class="ps-fech-tit">${tit('fechamentoTitulo','Será um prazer desenvolver esse projeto ao seu lado.')}</div>
      ${txt('fechamento','Ficou alguma dúvida? Fale comigo','ps-corpo')}
      <p class="ps-corpo ps-contato">◯&nbsp; ${esc(tel)}<br>◯&nbsp; ${esc(insta)}</p>
    </div>
    <div class="ps-fech-foto">${propImg('fechamento')}</div>
    <img class="ps-qr" src="assets/prop/qr.jpg" alt="QR code">
  </section>`;
  /* observacoes fora do modelo: so entra slide se ela preencher */
  const obsSlide=(!ed&&p.obs)?`<section class="pslide ps-faq"><span class="ps-num">${num()}</span><div class="ps-sec-tit">Observações</div><div class="ps-faq-txt"><p class="ps-corpo">${esc(p.obs)}</p></div></section>`:'';
  /* fora dos slides, so na edicao: valores/horas por etapa e campos
     que nao fazem parte do modelo dela, sem perder funcao */
  const extra=ed?`<details class="prop-mais" style="max-width:1120px;margin:14px auto 0"><summary>Valores por etapa e outros campos</summary>
    <table class="prop-itens"><tr><th>Etapa</th><th style="width:104px">Horas est.</th><th style="width:150px">Valor</th><th style="width:30px"></th></tr>
    ${(p.itens||[]).map(i=>`<tr><td>${esc(i.desc)}</td>
      <td>${modelo?'—':`<input type="number" min="0" step="0.5" class="prop-in prop-num" placeholder="—" value="${i.horas||''}" onchange="propItemSet('${p.id}','${i.id}','horas',this.value,true)" aria-label="Horas estimadas">`}</td>
      <td>${modelo?'—':`<input type="number" min="0" step="0.01" class="prop-in prop-num" style="font-weight:700" placeholder="0,00" value="${i.valor||''}" onchange="propItemSet('${p.id}','${i.id}','valor',this.value)" aria-label="Valor do item">`}</td>
      <td>${modelo?'':`<button class="prop-act" onclick="propItemDel('${p.id}','${i.id}',this)" aria-label="Excluir etapa">×</button>`}</td></tr>`).join('')}
    </table>
    ${modelo?'':`<button class="prop-add" onclick="propItemAdd('${p.id}')">+ etapa ou item</button>
    <div class="prop-tot"><span>Investimento total (opção 01)</span><b>${brl(tot)}</b></div>`}
    <label>Frase de abertura (não aparece nos slides)</label>${txt('subtitulo','Frase de abertura')}
    <label>Observações (viram slide no fim, se preencher)</label>${txt('obs','Observações (opcional)')}
    <label>Texto de aceite do link</label>${txt('aceite','Texto de aceite')}
    ${modelo?'':`<label>Área (m²)</label><input type="number" min="0" step="0.1" class="prop-in" style="width:120px" placeholder="—" value="${p.area||''}" onchange="propSet('${p.id}','area',this.value,true)" aria-label="Área em metros quadrados">`}
  </details>`:'';
  return `<div class="prop-doc prop-slides${mode==='pdf'?' prop-pdf':''}">${capa}${ola}${apres}${etapaSlides}${processoSlide}${tempo}${invest}${faq}${obsSlide}${fech}</div>${extra}`;
}
function propPdf(id){
  const p=propF(id);if(!p)return;
  propCssInject();
  const d=document.createElement('div');d.className='lpr prop-print';
  d.innerHTML=`<style>${PROP_CSS}${PROP_PRINT_CSS}</style>${propDoc(p,'pdf')}`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const tituloAnt=document.title;document.title='Proposta - '+(p.clienteNome||'cliente');
  const done=()=>{d.remove();document.body.classList.remove('pl');document.title=tituloAnt};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(i=>!i.complete);
  if(!im.length)go();
  else Promise.race([Promise.all(im.map(i=>new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}

/* ===== modelos padrão: edição só em Configurações > Modelos =====
   O documento-modelo é o mesmo desenho do cliente, com os campos de
   cada proposta/contrato como {campo}. Editar aqui muda o padrão das
   próximas; no CRM fica só o botão de aplicar o modelo. */
function propModeloDoc(tipoKey){
  const m=propModelo(tipoKey||propModeloTipoSel);
  const p={id:PROP_MODELO_ID,__modelo:true,tipoKey:tipoKey||propModeloTipoSel,clienteNome:'',tipo:'',area:'',
    validadeDias:m.validadeDias,validadeData:'',enviadoEm:iso(new Date()),
    itens:((tipoKey||propModeloTipoSel)==='arq'
      ?['Levantamento','Estudo preliminar','Projeto criativo','Projetos complementares','Projeto legal','Projeto executivo','Obra']
      :['Levantamento','Estudo preliminar','Projeto criativo','Projeto executivo','Orçamentos','Obra'])
      .map((e,i)=>({id:'metapa'+i,desc:e,detalhe:m.etapaTxt[e]||'',horas:'',valor:''}))};
  PROP_TXT.forEach(f=>{p[f]=m[f]});
  return p;
}
function contrModeloDoc(){
  const m=contrModeloEdit();
  const c={id:CONTR_MODELO_ID,__modelo:true,contratante:'',contratada:'',cidade:'',data:iso(new Date()),valor:0,
    clausulas:m.clausulas.map(x=>Object.assign({},x))};
  CONTR_TXT.forEach(f=>{c[f]=m[f]});
  return c;
}
function modelosPropHtml(){
  propCssInject();
  const m=propModelo(propModeloTipoSel);
  return `<p class="more" style="margin:0 0 12px">Um modelo pra cada tipo de projeto. A proposta nasce com o modelo do tipo escolhido no orçamento. Clique nos textos do documento pra editar, igual ao que o cliente recebe.</p>
  <div class="tctop" style="margin:0 0 14px">${Object.entries(PROP_TIPO_DEF).map(([k,v])=>`<button class="btn ${propModeloTipoSel===k?'':'ghost'}" onclick="propModeloTipoSelSet('${k}')">${v.rotulo}</button>`).join('')}</div>
  ${propDoc(propModeloDoc(propModeloTipoSel),'edit')}
  <div class="tctop" style="margin:14px 0 0"><span>Validade padrão (${PROP_TIPO_DEF[propModeloTipoSel].rotulo.toLowerCase()})</span>
    <input type="number" min="1" step="1" class="ci" style="width:80px" value="${m.validadeDias||15}" onchange="propModeloSet('validadeDias',this.value,propModeloTipoSel)" aria-label="Validade padrão em dias"><span>dias</span></div>`;
}
function modelosContrHtml(){
  propCssInject();
  return `<p class="more" style="margin:0 0 12px">Textos e cláusulas que já vêm preenchidos nos próximos contratos. Clique nos textos e nas cláusulas pra editar, adicionar, mover e excluir, igual ao que o cliente recebe. Os {campos} são trocados pelos dados de cada contrato quando ele é gerado: {cliente}, {escritório}, {projeto}, {tipo}, {valor}, {condicoes}, {itens}, {dataAceite}, {cidade} e {data}.</p>
  ${contrDoc(contrModeloDoc(),'edit')}`;
}

/* ================= painel da proposta no orçamento ================= */
let contrOpenFor='';
function propPanel(o){
  const p=propDeOrc(o.id);
  const aberto=propOpenFor===o.id;
  const head=`<div class="cfb" id="prop-panel" style="margin-top:26px"><div class="cfh"><button class="cfq" onclick="propOpenFor=propOpenFor==='${o.id}'?'':'${o.id}';render()"><span class="chv${aberto?' o':''}">›</span><span><b>Proposta para o cliente</b><small>${p?esc(p.status)+' · '+brl(propTotal(p))+' · validade '+fd(propValidade(p)):'gerada deste orçamento, com link de aceite'}</small></span></button></div>`;
  if(!aberto)return head+'</div>';
  if(!p){
    const tk=propTipoKey(o.tipo);
    return head+`<div class="cfx"><p class="more" style="margin:0 0 12px">A proposta nasce deste orçamento${tk?' com o modelo de '+PROP_TIPO_DEF[tk].rotulo.toLowerCase():''}, já como documento. Tu edita direto nele e o PDF e o link de aceite saem iguais.</p><button class="btn" onclick="propCriar('${o.id}');render()">Criar proposta deste orçamento</button></div></div>`;
  }
  propCssInject();propEnsure(p);
  const k=calcO(o),tot=propTotal(p),dif=Math.round((tot-k.fin)*100)/100;
  const contr=contrDeProp(p.id);
  const resp=p.resposta;
  return head+`<div class="cfx">
  <div class="tctop" style="margin:0 auto 12px;max-width:860px;justify-content:space-between">
    <span><span class="pill" style="background:var(--chip);color:var(--ink)">${esc(p.status)}</span>
    ${p.enviadoEm?`<small class="mu"> enviada em ${fd(p.enviadoEm)}</small>`:''}
    ${resp?`<small class="mu"> ${resp.tipo==='Aceita'?'aceita':'recusada'} por ${esc(resp.nome)} em ${fd(resp.data)}</small>`:''}</span>
    ${ajuda('Clique nos textos do documento pra editar. É assim que ele sai no PDF e no link de aceite. O link abre sem login, com aceite e recusa pedindo o nome. Se a resposta não voltar sozinha, a página do cliente entrega um código pra colar em Registrar resposta. Ao registrar o aceite, o contato vira cliente sem duplicar e o projeto é criado uma vez só.','Como funciona a proposta')}
  </div>
  ${propDoc(p,'edit')}
  <div class="tctop" style="margin:16px auto 0;max-width:860px">
    <button class="btn" onclick="propPdf('${p.id}')">Gerar PDF</button>
    <button class="btn" onclick="propCopiarLink('${p.id}')">Copiar link de aceite</button>
    <button class="btn ghost" onclick="propWhats('${p.id}')">Enviar no WhatsApp</button>
    ${p.convertido?`<button class="btn ghost" onclick="nav('project','${p.convertido.pid}')">Abrir projeto</button>`:''}
  </div>
  <details class="prop-mais"><summary>Opções da proposta</summary>
    <p class="more" style="margin:10px 0">Precificação deste orçamento: ${brl(k.fin)}.${dif!==0?' A proposta está '+(dif>0?brl(dif)+' acima':brl(-dif)+' abaixo')+' desse valor, pelo que foi editado nas etapas.':' As etapas batem com a precificação.'}</p>
    <div class="ofg">
      <div><label>WhatsApp do contato</label><input value="${esc((p.contato||{}).tel||'')}" onchange="propContatoSet('${p.id}','tel',this.value)"></div>
      <div><label>E-mail do contato</label><input value="${esc((p.contato||{}).email||'')}" onchange="propContatoSet('${p.id}','email',this.value)"></div>
      <div><label>Cidade do contato</label><input value="${esc((p.contato||{}).cidade||'')}" onchange="propContatoSet('${p.id}','cidade',this.value)"></div>
      <div><label>Validade padrão (dias)</label><input type="number" min="1" step="1" value="${p.validadeDias||15}" onchange="propSet('${p.id}','validadeDias',Math.max(1,Math.floor(Number(this.value)||15)))"></div>
    </div>
    <div class="tctop" style="margin:14px 0 0">
      <button class="btn ghost" onclick="propRecalcular('${p.id}',this)">Refazer etapas pelo orçamento</button>
      <button class="btn ghost" onclick="propAplicarModelo('${p.id}',this)">Aplicar modelo padrão</button>
      ${p.status==='Rascunho'?`<button class="btn ghost" onclick="propEnviar(propF('${p.id}'));render()">Marcar como enviada</button>`:''}
    </div>
  </details>
  ${p.status!=='Aceita'?`<details class="prop-mais"><summary>Registrar resposta do cliente</summary>
    <div class="ofg" style="margin-top:12px">
      <div><label>Nome de quem respondeu</label><input id="prop-resp-nome" value="${esc(p.clienteNome)}"></div>
      <div><label>Data da resposta</label><input id="prop-resp-data" type="date" value="${iso(new Date())}"></div>
    </div>
    <div class="tctop" style="margin:12px 0">
      <button class="btn" onclick="propRegistrarManual('${p.id}','Aceita')">Registrar aceite</button>
      <button class="btn ghost" onclick="propRegistrarManual('${p.id}','Recusada')">Registrar recusa</button>
    </div>
    <div class="tctop" style="margin:0"><input id="prop-codigo" class="ci" style="flex:1;min-width:220px" placeholder="Colar código de resposta do cliente"><button class="btn ghost" onclick="propCodigoColar('${p.id}')">Aplicar código</button></div>
  </details>`:''}
  ${contrPanel(p,contr)}
  </div></div>`;
}
function contrPanel(p,contr){
  if(p.status!=='Aceita'&&!contr)return '';
  const aberto=contrOpenFor===p.id;
  const head=`<div class="cfb" style="margin-top:14px"><div class="cfh"><button class="cfq" onclick="contrOpenFor=contrOpenFor==='${p.id}'?'':'${p.id}';render()"><span class="chv${aberto?' o':''}">›</span><span><b>Contrato</b><small>${contr?esc(contr.status)+(contr.assinadoEm?' em '+fd(contr.assinadoEm):'')+' · documento editável':'gerar da proposta aceita'}</small></span></button></div>`;
  if(!aberto)return head+'</div>';
  if(!contr)return head+`<div class="cfx"><p class="more" style="margin:0 0 12px">O contrato nasce da proposta aceita, em formato A4 com capa, partes e cláusulas, já com cliente, valor e condições preenchidos. Tu edita direto no documento e o PDF sai igual.</p><button class="btn" onclick="contrGerar('${p.id}')">Gerar contrato</button></div></div>`;
  const c=contr;contrEnsure(c);propCssInject();
  return head+`<div class="cfx">
  <div class="tctop" style="margin:0 auto 12px;max-width:794px;justify-content:space-between">
    <span><span class="pill" style="background:var(--chip);color:var(--ink)">${esc(c.status)}</span>
    ${c.assinadoEm?`<small class="mu"> assinado em ${fd(c.assinadoEm)}</small>`:''}</span>
    ${ajuda('Clique nos textos, nas partes e nas cláusulas pra editar. É assim que ele sai no PDF A4. Minuta editável: não substitui revisão jurídica antes da assinatura.','Como funciona o contrato')}
  </div>
  ${contrDoc(c,'edit')}
  <div class="tctop" style="margin:16px auto 0;max-width:794px">
    <button class="btn" onclick="contrPdf('${c.id}')">Gerar PDF do contrato</button>
  </div>
  <details class="prop-mais"><summary>Opções do contrato</summary>
    <div class="tctop" style="margin:12px 0 0">
      <button class="btn ghost" onclick="contrAplicarModelo('${c.id}',this)">Aplicar modelo padrão</button>
    </div>
    ${c.status!=='Assinado'?`<div class="tctop" style="margin:14px 0 0"><span>Assinado em</span><input id="contr-ass-data" type="date" class="ci" value="${iso(new Date())}"><button class="btn ghost" onclick="contrAssinar('${c.id}')">Marcar como assinado</button></div>`
      :`<p class="more" style="margin:14px 0 0">Assinado em ${fd(c.assinadoEm)}. A data também ficou no projeto.</p>`}
  </details>
  </div></div>`;
}

/* ================= aba Propostas e ligações com as telas existentes ================= */
/* Excluir da lista apaga só o documento: proposta aceita que já criou
   cliente e projeto não apaga nenhum dos dois (nem o contrato), e
   excluir contrato não apaga proposta nem projeto. O aviso vai no
   próprio botão de confirmação (sure, dois toques). */
function propDel(id,btn){
  const p=propF(id);if(!p)return;
  const ficam=[];
  if(p.convertido||p.status==='Aceita')ficam.push('cliente e projeto ficam');
  if(contrDeProp(id))ficam.push('o contrato fica');
  const aviso='Excluir só a proposta?'+(ficam.length?' '+ficam.join(' e ')+'.':'');
  if(btn&&typeof sure==='function'&&!sure(btn,'propdel'+id,aviso))return;
  db.prop=(db.prop||[]).filter(x=>x.id!==id);
  db.propResp=(db.propResp||[]).filter(r=>!r||r.propId!==id);
  if(propOpenFor===p.orcId)propOpenFor='';
  if(typeof contrOpenFor!=='undefined'&&contrOpenFor===id)contrOpenFor='';
  save();render();
  toast('Proposta excluída.'+(ficam.length?' Cliente, projeto e contrato não foram apagados.':''));
}
function contrDel(id,btn){
  const c=contrF(id);if(!c)return;
  if(btn&&typeof sure==='function'&&!sure(btn,'contrdel'+id,'Excluir só o contrato? Proposta e projeto ficam.'))return;
  db.contr=(db.contr||[]).filter(x=>x.id!==id);
  if(typeof contrOpenFor!=='undefined'&&contrOpenFor===c.propId)contrOpenFor='';
  save();render();
  toast('Contrato excluído. Proposta e projeto não foram apagados.');
}
function vPropList(){
  const lista=(db.prop||[]).slice().reverse();
  const contratos=(db.contr||[]).slice().reverse();
  return (lista.length?`<div class="tw"><table style="min-width:760px"><tr><th>Proposta</th><th>Cliente ou contato</th><th>Valor</th><th>Status</th><th>Validade</th><th></th></tr>
  ${lista.map(p=>{const contr=contrDeProp(p.id);return `<tr>
    <td><button class="nm" onclick="propAbrir('${p.orcId}')">${esc(p.titulo)}</button><small>${esc(p.tipo||'')}${p.enviadoEm?' · enviada '+fd(p.enviadoEm):''}</small></td>
    <td>${esc(p.clienteNome)}<small>${esc((p.contato||{}).tel||'')}</small></td>
    <td><b>${brl(propTotal(p))}</b></td>
    <td>${esc(p.status)}${p.resposta?`<small>${esc(p.resposta.nome)} · ${fd(p.resposta.data)}</small>`:''}</td>
    <td>${fd(propValidade(p))}</td>
    <td><div class="tcb" style="margin:0">
      <button class="btn ghost" onclick="propPdf('${p.id}')">PDF</button>
      ${p.status!=='Aceita'?`<button class="btn ghost" onclick="propCopiarLink('${p.id}')">Link de aceite</button>`:''}
      ${contr?`<button class="btn ghost" onclick="contrPdf('${contr.id}')">Contrato PDF</button>`:''}
      ${p.convertido?`<button class="btn ghost" onclick="nav('project','${p.convertido.pid}')">Projeto</button>`:''}
      <button class="btn ghost" onclick="propDel('${p.id}',this)" title="Excluir proposta" aria-label="Excluir proposta">Excluir</button>
    </div></td></tr>`}).join('')}</table></div>`
  :'<p class="empty">Nenhuma proposta ainda. Abra um orçamento e use o bloco “Proposta para o cliente”, ou o botão Proposta no cartão da oportunidade.</p>')
  +(contratos.length?`<h2 style="margin-top:30px">Contratos</h2><div class="tw"><table style="min-width:640px"><tr><th>Contrato</th><th>Contratante</th><th>Valor</th><th>Status</th><th></th></tr>
  ${contratos.map(c=>`<tr><td>${esc(c.titulo)}<small>${fd(c.data)}</small></td><td>${esc(c.contratante)}</td><td><b>${brl(c.valor)}</b></td><td>${esc(c.status)}${c.assinadoEm?`<small>${fd(c.assinadoEm)}</small>`:''}</td>
  <td><div class="tcb" style="margin:0"><button class="btn ghost" onclick="contrPdf('${c.id}')">PDF</button>${c.pid?`<button class="btn ghost" onclick="nav('project','${c.pid}')">Projeto</button>`:''}<button class="btn ghost" onclick="contrDel('${c.id}',this)" title="Excluir contrato" aria-label="Excluir contrato">Excluir</button></div></td></tr>`).join('')}</table></div>
  <p class="more" style="margin-top:10px">Contratos gerados aqui são minutas editáveis e não substituem revisão jurídica.</p>`:'');
}
const vOrcBase=vOrc;
vOrc=function(){
  propRespApply();
  if(ot==='prop'){
    return `<div class="top"><div><h1>CRM</h1><p class="lead" style="text-transform:none">Oportunidades, orçamentos, propostas e contratos em um só lugar.</p></div></div>
    <div class="tabs2"><button onclick="ot='opp';oc='';render()">Oportunidades</button><button onclick="ot='list';oc='';render()">Orçamentos</button><button class="on" onclick="ot='prop';oc='';render()">Propostas e contratos</button><button onclick="ot='base';render()">Informações base</button></div>
    ${vPropList()}`;
  }
  return vOrcBase().replace(
    `<button class="${ot==='base'?'on':''}" onclick="ot='base';render()">Informações base</button>`,
    `<button class="${ot==='prop'?'on':''}" onclick="ot='prop';oc='';render()">Propostas e contratos</button><button class="${ot==='base'?'on':''}" onclick="ot='base';render()">Informações base</button>`);
};
const vOEdBase=vOEd;
vOEd=function(o){return vOEdBase(o)+propPanel(o)};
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
