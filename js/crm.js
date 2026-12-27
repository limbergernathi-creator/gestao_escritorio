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

/* ================= tela do funil ================= */
let crmCfgOpen=false,crmEtOpen=false;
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
  const cfgBloco=`<div class="cfb" style="margin-bottom:14px"><div class="cfh"><button class="cfq" onclick="crmCfgOpen=!crmCfgOpen;render()"><span class="chv${crmCfgOpen?' o':''}">›</span><span><b>Funil e alertas</b><small>etapas editáveis e prazo de oportunidade parada</small></span></button></div>
  ${crmCfgOpen?`<div class="cfx">
    <div class="tctop" style="margin:0 0 14px"><span>Alertar oportunidade parada sem movimento há</span>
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
  </div>`:''}</div>`;
  return `<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="openF('opp')">+ Nova oportunidade</button>${sbar('op','Buscar oportunidade…')}</div>
  <p class="more" style="margin-bottom:12px">Contato novo fica só aqui no CRM e não entra no cadastro de clientes. Ele vira cliente quando a proposta é aceita. Arraste o cartão entre as colunas; em “Aprovado” abre o fechamento para criar o projeto.</p>
  ${paradas.length?`<p class="bn" style="margin-bottom:14px">${paradas.length} oportunidade${paradas.length===1?'':'s'} parada${paradas.length===1?'':'s'} há ${crmParadaDias()} dias ou mais: ${paradas.map(x=>esc(oppNome(x[0]))+' ('+x[1]+'d)').join(', ')}.</p>`:''}
  ${cfgBloco}
  <div class="kb" style="grid-template-columns:repeat(${etapas.length},minmax(230px,1fr))">${etapas.map(e=>{
    const l=db.opp.filter(o=>crmEtapaDe(o).id===e.id&&qm('op',oppNome(o),o.nome,o.tipo,o.origem,o.prox));
    return `<div class="kc" ondragover="event.preventDefault()" ondragenter="this.classList.add('ov')" ondragleave="this.classList.remove('ov')" ondrop="this.classList.remove('ov');dropO(event,'${e.id}')"><h3 class="kh">${esc(e.nome.toUpperCase())}<span>${l.length}</span></h3>${l.map(card).join('')||'<small class="more">Nenhuma oportunidade</small>'}</div>`;
  }).join('')}</div>
  <p class="more" style="margin-top:14px">${abertas.length} oportunidade${abertas.length===1?'':'s'} aberta${abertas.length===1?'':'s'} · Em aberto: <b>${brl(tot)}</b></p>`;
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
const PROP_TXT=['titulo','subtitulo','intro','apresentacaoTitulo','apresentacao','processoTitulo','processo','condicoes','prazoTitulo','prazo','aceiteTitulo','aceite','obs'];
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
const propModelo=()=>{
  const m=Object.assign({},PROP_DEF,LK().propModelo||{});
  m.etapaTxt=Object.assign({},PROP_ETAPA_TXT,(LK().propModelo||{}).etapaTxt||{});
  return m;
};
function propModeloSet(f,v){LK().propModelo=Object.assign(propModelo(),{[f]:f==='validadeDias'?Math.max(1,Math.floor(Number(v)||15)):v});save();render()}
/* Proposta antiga, criada antes do documento: completa os textos que
   faltam a partir do modelo, sem apagar o que ela já editou. */
function propEnsure(p){
  if(!p)return p;
  const m=propModelo();let mudou=false;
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
function propItensDoOrcamento(o){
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
    return {id:rid(),desc:e,detalhe:[propModelo().etapaTxt[e]||'',porEtapa[e].desc.length?'Inclui: '+porEtapa[e].desc.join(', ')+'.':''].filter(Boolean).join(' '),horas:Math.round(porEtapa[e].h*k.cx*10)/10,valor};
  });
  return itens;
}
function propCriar(orcId){
  const o=oF(orcId);if(!o)return null;
  const existente=propDeOrc(orcId);if(existente)return existente;
  const opp=db.opp.find(x=>x.orc===orcId);
  const c=o.cid?db.clients.find(x=>x.id===o.cid):null;
  const m=propModelo();
  const p={
    id:uid(),orcId,oppId:opp?opp.id:'',cid:o.cid||'',token:propTokenNovo(),
    status:'Rascunho',titulo:m.titulo,subtitulo:m.subtitulo,intro:m.intro,apresentacaoTitulo:m.apresentacaoTitulo,apresentacao:m.apresentacao,processoTitulo:m.processoTitulo,processo:m.processo,condicoes:m.condicoes,prazoTitulo:m.prazoTitulo,prazo:m.prazo,aceiteTitulo:m.aceiteTitulo,aceite:m.aceite,
    validadeDias:m.validadeDias,validadeData:'',obs:m.obs||'',
    clienteNome:(c&&c.nome)||(opp&&opp.nome)||o.cn||'',
    contato:{tel:(opp&&opp.tel)||(c&&c.tel)||'',email:(opp&&opp.email)||(c&&c.email)||'',cidade:(opp&&opp.cidade)||(c&&c.cidade)||''},
    tipo:o.tipo||(opp&&opp.tipo)||'',area:o.area||'',
    itens:propItensDoOrcamento(o),criadoEm:iso(new Date()),enviadoEm:'',resposta:null,convertido:null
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
    if(f==='validadeData'){const dias=Math.round((new Date(v+'T12:00:00')-new Date(iso(new Date())+'T12:00:00'))/864e5);if(dias>0)propModeloSet('validadeDias',dias);return}
    if(PROP_TXT.includes(f)||f==='validadeDias')propModeloSet(f,v);
    return;
  }
  const p=propF(id);if(!p)return;p[f]=v;save();if(!semRender)render()
}
function propContatoSet(id,f,v){const p=propF(id);if(!p)return;p.contato=Object.assign({},p.contato||{},{[f]:v});save();render()}
function propItemSet(id,iid,f,v,semRender){
  if(id===PROP_MODELO_ID){
    if(f!=='detalhe')return;
    const etapa=Object.keys(PROP_ETAPA_TXT)[Number(String(iid).replace('metapa',''))];
    if(!etapa)return;
    const m=propModelo();m.etapaTxt[etapa]=v;LK().propModelo=m;save();return;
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
  const m=propModelo();PROP_TXT.forEach(f=>{p[f]=m[f]});p.validadeDias=m.validadeDias;
  save();render();toast('Modelo padrão aplicado nesta proposta.');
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
    intro:p.intro,apresentacaoTitulo:p.apresentacaoTitulo,apresentacao:p.apresentacao,processoTitulo:p.processoTitulo,processo:p.processo,prazoTitulo:p.prazoTitulo,prazo:p.prazo,aceiteTitulo:p.aceiteTitulo,aceite:p.aceite,itens:(p.itens||[]).map(i=>({desc:i.desc,detalhe:i.detalhe,horas:i.horas,valor:Number(i.valor)||0})),
    total:Math.round(propTotal(p)*100)/100,condicoes:p.condicoes,obs:p.obs,
    validadeData:propValidade(p),data:p.enviadoEm||iso(new Date()),tipo:p.tipo,area:p.area};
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
  {titulo:'Objeto',texto:'A contratada prestará ao contratante os serviços de {tipo} referentes ao projeto {projeto}, conforme a proposta aceita em {dataAceite}, que faz parte deste contrato.'},
  {titulo:'Escopo',texto:'Estão incluídas as etapas e entregas listadas na proposta: {itens}. Serviços fora desta lista, como projetos complementares, acompanhamento de obra e alterações de escopo, serão orçados à parte.'},
  {titulo:'Valor e pagamento',texto:'Pelos serviços, o contratante pagará o total de {valor}. Condições: {condicoes}'},
  {titulo:'Prazos e aprovações',texto:'Os prazos de cada etapa contam a partir da entrega das informações e aprovações do contratante. Atraso nas aprovações prorroga os prazos na mesma medida.'},
  {titulo:'Obrigações das partes',texto:'A contratada executará os serviços com zelo técnico e manterá o contratante informado do andamento. O contratante fornecerá as informações, documentos e acessos necessários e fará os pagamentos nas datas combinadas.'},
  {titulo:'Alterações',texto:'Alterações pedidas depois da aprovação de uma etapa podem gerar novo orçamento e novo prazo, combinados por escrito antes da execução.'},
  {titulo:'Rescisão',texto:'Qualquer das partes pode rescindir este contrato por escrito. Serão pagos os serviços já executados até a data da rescisão.'},
  {titulo:'Disposições gerais',texto:'Este contrato é assinado em {cidade}, em {data}. Dúvidas sobre este documento devem ser tratadas entre as partes antes da assinatura.'}
];
const CONTR_TXT_DEF={
  titulo:'Contrato de prestação de serviços',
  subtitulo:'arquitetura e interiores, com tudo combinado por escrito',
  preambulo:'Pelo presente instrumento, de um lado {cliente}, doravante chamado de contratante, e de outro {escritorio}, doravante chamada de contratada, têm entre si justo e contratado o seguinte:',
  fechamento:'E, por estarem de acordo, as partes assinam este contrato em {cidade}, em {data}.'
};
const CONTR_TXT=['titulo','subtitulo','preambulo','fechamento'];
const contrModelo=()=>{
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
function contrEnsure(c){
  if(!c)return c;
  const m=contrModelo();let mudou=false;
  CONTR_TXT.forEach(f=>{if(c[f]===undefined){c[f]=contrTroca(c,m[f]);mudou=true}});
  if(!Array.isArray(c.clausulas)){c.clausulas=[];mudou=true}
  c.clausulas.forEach(cl=>{if(!cl.id){cl.id=rid();mudou=true}});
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
    clausulas:[],criadoEm:iso(new Date())
  };
  CONTR_TXT.forEach(f=>{c[f]=contrTroca(c,m[f])});
  c.clausulas=m.clausulas.map(x=>({id:rid(),titulo:contrTroca(c,x.titulo),texto:contrTroca(c,x.texto)}));
  db.contr=db.contr||[];db.contr.push(c);save();render();
  toast('Contrato gerado da proposta aceita, já como documento. Clique nos textos pra editar antes de enviar.');
  return c;
}
/* Modelo do contrato materializado com ids estáveis nas cláusulas,
   pra editar direto no documento em Configurações > Modelos. */
function contrModeloEdit(){
  const m=contrModelo();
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
  const contato=[lk.idNome||'Nathália Limberger · Arquitetura e Interiores',lk.idTel,lk.idEmail,lk.idCidade].filter(Boolean).join(' · ');
  const txt=(f,ph)=>ed
    ?`<textarea class="prop-in" rows="1" placeholder="${esc(ph||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(c[f]||'')}</textarea>`
    :(c[f]?`<p>${esc(c[f])}</p>`:'');
  const tit=(f,ph)=>ed
    ?`<input class="prop-in" placeholder="${esc(ph||'')}" value="${esc(c[f]||'')}" onchange="contrSet('${c.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">`
    :esc(c[f]||'');
  const infoLinha=(rotulo,valorHtml)=>valorHtml?`<tr><th>${rotulo}</th><td>${valorHtml}</td></tr>`:'';
  const clausulas=c.clausulas.map((cl,i)=>{
    if(ed)return `<section class="contr-cl">
      <div class="contr-cl-h"><span class="contr-cl-n">${i+1}.</span>
        <input class="prop-in contr-cl-t" placeholder="Título da cláusula" value="${esc(cl.titulo||'')}" onchange="contrClSet('${c.id}','${cl.id}','titulo',this.value)" aria-label="Título da cláusula ${i+1}">
        <button class="prop-act" ${i===0?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',-1)" aria-label="Mover cláusula para cima">↑</button>
        <button class="prop-act" ${i===c.clausulas.length-1?'disabled':''} onclick="contrClMover('${c.id}','${cl.id}',1)" aria-label="Mover cláusula para baixo">↓</button>
        <button class="prop-act" onclick="contrClDel('${c.id}','${cl.id}',this)" aria-label="Excluir cláusula">×</button></div>
      <textarea class="prop-in" rows="1" placeholder="Texto da cláusula…" onchange="contrClSet('${c.id}','${cl.id}','texto',this.value)" aria-label="Texto da cláusula ${i+1}">${esc(cl.texto||'')}</textarea>
    </section>`;
    return `<section class="contr-cl"><div class="contr-cl-h"><span class="contr-cl-n">${i+1}.</span><span class="contr-cl-t">${esc(cl.titulo||'')}</span></div>${cl.texto?`<p>${esc(cl.texto)}</p>`:''}</section>`;
  }).join('');
  return `<div class="prop-doc${mode==='pdf'?' prop-pdf':''}">
  <header class="prop-hd">
    <div class="prop-hdl"><div class="prop-logo" role="img" aria-label="Logo ${esc(lk.idNome||'Nathália Limberger')}"></div></div>
    <div class="prop-hdr">
      <div class="prop-tit">${tit('titulo','Título do contrato')}</div>
      ${ed?`<div class="prop-sub">${tit('subtitulo','Frase de abertura')}</div>`:(c.subtitulo?`<div class="prop-sub">${esc(c.subtitulo)}</div>`:'')}
    </div>
  </header>
  <div class="prop-corpo">
    <table class="prop-info">
      ${infoLinha('Contratante',modelo?'<span style="color:#8a7a68">{cliente}</span>':ed?`<input class="prop-in" placeholder="Nome do cliente" value="${esc(c.contratante||'')}" onchange="contrSet('${c.id}','contratante',this.value,true)" aria-label="Contratante">`:esc(c.contratante||''))}
      ${infoLinha('Contratada',modelo?'<span style="color:#8a7a68">{escritório}</span>':ed?`<input class="prop-in" placeholder="Nome do escritório" value="${esc(c.contratada||'')}" onchange="contrSet('${c.id}','contratada',this.value,true)" aria-label="Contratada">`:esc(c.contratada||''))}
      ${infoLinha('Valor',modelo?'<span style="color:#8a7a68">{valor da proposta}</span>':ed?`<span style="display:flex;align-items:center;gap:4px">R$ <input type="number" min="0" step="0.01" class="prop-in" style="width:130px;font-weight:700" placeholder="0,00" value="${c.valor||''}" onchange="contrSet('${c.id}','valor',Number(this.value)||0,true)" aria-label="Valor do contrato"></span>`:brl(c.valor))}
      ${infoLinha('Cidade',modelo?'<span style="color:#8a7a68">{cidade}</span>':ed?`<input class="prop-in" placeholder="Cidade da assinatura" value="${esc(c.cidade||'')}" onchange="contrSet('${c.id}','cidade',this.value,true)" aria-label="Cidade">`:esc(c.cidade||''))}
      ${infoLinha('Data',modelo?'<span style="color:#8a7a68">{data}</span>':ed?`<input type="date" class="prop-in" style="width:160px" value="${c.data||''}" onchange="contrSet('${c.id}','data',this.value,true)" aria-label="Data do contrato">`:fd(c.data))}
    </table>
    ${txt('preambulo','Abertura do contrato, apresentando as partes')}
    <h3 class="prop-sec">Cláusulas</h3>
    ${clausulas||'<p style="color:#8a7a68">Nenhuma cláusula ainda.</p>'}
    ${ed?`<button class="prop-add" onclick="contrClAdd('${c.id}')">+ cláusula</button>`:''}
    ${txt('fechamento','Fechamento, antes das assinaturas')}
    <div class="contr-assin">
      <div>${modelo?'<span style="color:#8a7a68">{cliente}</span>':esc(c.contratante||'')}<br><small>Contratante</small></div>
      <div>${modelo?'<span style="color:#8a7a68">{escritório}</span>':esc(c.contratada||'')}<br><small>Contratada</small></div>
    </div>
  </div>
  <footer class="prop-ft">${esc(contato)}<br><span class="contr-aviso">Minuta editável gerada pelo sistema. Não substitui revisão jurídica antes da assinatura.</span></footer>
</div>`;
}
function contrPdf(id){
  const c=contrF(id);if(!c)return;
  propCssInject();
  const d=document.createElement('div');d.className='lpr prop-print';
  d.innerHTML=`<style>${PROP_CSS}${PROP_PRINT_CSS}</style>${contrDoc(c,'pdf')}`;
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
.prop-ft{margin:26px 34px 24px;padding-top:14px;border-top:1px solid #e3d8c6;font-size:11.5px;color:#8a7a68;line-height:1.6}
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
.prop-bar{max-width:860px;margin:0 auto 12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
@media (max-width:760px){.prop-corpo{padding:20px 18px 4px}.prop-ft{margin:22px 18px 20px}.prop-hd{flex-wrap:wrap}.prop-hdl{width:100%;border-right:0;border-bottom:1px solid rgba(255,255,255,.35)}.prop-tit{font-size:24px}}
`;
const PROP_PRINT_CSS=`
@page{margin:13mm 12mm 17mm;@bottom-right{content:"Página " counter(page) " de " counter(pages);font-family:'Montserrat',sans-serif;font-size:11px;color:#8a7a68}}
.lpr.prop-print{padding:0;background:#fff}
.prop-doc.prop-pdf{border:0;border-radius:0;max-width:none}
.prop-doc.prop-pdf .prop-itens tr,.prop-doc.prop-pdf .prop-tot,.prop-doc.prop-pdf .prop-pills{break-inside:avoid}
.prop-doc.prop-pdf .prop-sec{break-after:avoid}
.prop-doc.prop-pdf .contr-cl-h{break-after:avoid}
.prop-doc.prop-pdf .contr-assin{break-inside:avoid}
`;
function propCssInject(){
  if(typeof document==='undefined'||document.getElementById('prop-css'))return;
  const st=document.createElement('style');st.id='prop-css';st.textContent=PROP_CSS;document.head.appendChild(st);
}
/* mode: 'edit' (campos no documento) ou 'pdf' (leitura, mesmo desenho). */
function propDoc(p,mode){
  if(!p.__modelo)propEnsure(p);
  const ed=mode==='edit',modelo=!!p.__modelo,lk=LK(),tot=propTotal(p);
  const contato=[lk.idNome||'Nathália Limberger · Arquitetura e Interiores',lk.idTel,lk.idEmail,lk.idCidade].filter(Boolean).join(' · ');
  const txt=(f,ph)=>ed
    ?`<textarea class="prop-in" rows="1" placeholder="${esc(ph||'')}" onchange="propSet('${p.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">${esc(p[f]||'')}</textarea>`
    :(p[f]?`<p>${esc(p[f])}</p>`:'');
  const tit=(f,ph,cls)=>ed
    ?`<input class="prop-in ${cls||''}" placeholder="${esc(ph||'')}" value="${esc(p[f]||'')}" onchange="propSet('${p.id}','${f}',this.value,true)" aria-label="${esc(ph||f)}">`
    :esc(p[f]||'');
  const sec=(rotulo,fTit,fTxt)=>`
    <h3 class="prop-sec">${rotulo}</h3>
    ${ed?`<div class="prop-sec-t">${tit(fTit,'Título da seção')}</div>`:(p[fTit]?`<div class="prop-sec-t">${esc(p[fTit])}</div>`:'')}
    ${txt(fTxt,'Texto da seção')}`;
  const infoLinha=(rotulo,valorHtml)=>valorHtml?`<tr><th>${rotulo}</th><td>${valorHtml}</td></tr>`:'';
  const itens=(p.itens||[]).map(i=>{
    if(ed&&modelo)return `<tr>
      <td><b>${esc(i.desc)}</b>
        <textarea class="prop-in prop-det" rows="1" placeholder="Explica o que acontece nesta etapa…" onchange="propItemSet('${p.id}','${i.id}','detalhe',this.value,true)" aria-label="Explicação da etapa ${esc(i.desc)}">${esc(i.detalhe||'')}</textarea></td>
      <td style="width:104px">—</td><td style="width:150px">—</td><td style="width:30px"></td></tr>`;
    if(ed)return `<tr>
      <td><input class="prop-in" style="font-weight:700" placeholder="Etapa ou item" value="${esc(i.desc||'')}" onchange="propItemSet('${p.id}','${i.id}','desc',this.value,true)" aria-label="Etapa ou item">
        <textarea class="prop-in prop-det" rows="1" placeholder="Explica o que acontece nesta etapa…" onchange="propItemSet('${p.id}','${i.id}','detalhe',this.value,true)" aria-label="Explicação da etapa">${esc(i.detalhe||'')}</textarea></td>
      <td style="width:104px"><input type="number" min="0" step="0.5" class="prop-in prop-num" placeholder="—" value="${i.horas||''}" onchange="propItemSet('${p.id}','${i.id}','horas',this.value,true)" aria-label="Horas estimadas"></td>
      <td style="width:150px"><input type="number" min="0" step="0.01" class="prop-in prop-num" style="font-weight:700" placeholder="0,00" value="${i.valor||''}" onchange="propItemSet('${p.id}','${i.id}','valor',this.value)" aria-label="Valor do item"></td>
      <td style="width:30px"><button class="prop-act" onclick="propItemDel('${p.id}','${i.id}',this)" aria-label="Excluir item">×</button></td></tr>`;
    return `<tr><td><b>${esc(i.desc)}</b>${i.detalhe?`<div class="prop-det">${esc(i.detalhe)}</div>`:''}</td>
      <td style="width:104px">${i.horas?esc(i.horas)+' h':'—'}</td>
      <td style="width:150px"><b>${brl(i.valor)}</b></td></tr>`;
  }).join('');
  return `<div class="prop-doc${mode==='pdf'?' prop-pdf':''}">
  <header class="prop-hd">
    <div class="prop-hdl"><div class="prop-logo" role="img" aria-label="Logo ${esc(lk.idNome||'Nathália Limberger')}"></div></div>
    <div class="prop-hdr">
      <div class="prop-tit">${tit('titulo','Título da proposta')}</div>
      ${ed?`<div class="prop-sub">${tit('subtitulo','Frase de abertura')}</div>`:(p.subtitulo?`<div class="prop-sub">${esc(p.subtitulo)}</div>`:'')}
    </div>
  </header>
  <div class="prop-corpo">
    <table class="prop-info">
      ${infoLinha('Cliente',modelo?'<span style="color:#8a7a68">{nome do cliente}</span>':ed?`<input class="prop-in" placeholder="Nome do cliente" value="${esc(p.clienteNome||'')}" onchange="propSet('${p.id}','clienteNome',this.value,true)" aria-label="Nome do cliente">`:esc(p.clienteNome||''))}
      ${infoLinha('Data',fd(p.enviadoEm||iso(new Date())))}
      ${infoLinha('Validade',ed?`<input type="date" class="prop-in" style="width:160px" value="${propValidade(p)}" onchange="propSet('${p.id}','validadeData',this.value)" aria-label="Válida até">`:fd(propValidade(p)))}
      ${infoLinha('Tipo',modelo?'<span style="color:#8a7a68">{tipo do projeto}</span>':ed?`<input class="prop-in" placeholder="Ex.: Interiores residencial" value="${esc(p.tipo||'')}" onchange="propSet('${p.id}','tipo',this.value,true)" aria-label="Tipo de projeto">`:esc(p.tipo||''))}
      ${infoLinha('Área',modelo?'<span style="color:#8a7a68">{área} m²</span>':ed?`<span style="display:flex;align-items:center;gap:4px"><input type="number" min="0" step="0.1" class="prop-in" style="width:90px" placeholder="—" value="${p.area||''}" onchange="propSet('${p.id}','area',this.value,true)" aria-label="Área em metros quadrados"> m²</span>`:(p.area?esc(p.area)+' m²':''))}
    </table>
    ${txt('intro','Texto de abertura')}
    ${sec('Apresentação','apresentacaoTitulo','apresentacao')}
    ${sec('Processo','processoTitulo','processo')}
    ${(p.itens||[]).length?`<div class="prop-pills">${p.itens.map((i,n)=>`<span><b>${n+1}</b>${esc(i.desc||'Etapa')}</span>`).join('')}</div>`:''}
    <h3 class="prop-sec">Etapas e investimento</h3>
    <table class="prop-itens"><tr><th>Etapa</th><th style="width:104px">Horas est.</th><th style="width:150px">Valor</th>${ed?'<th style="width:30px"></th>':''}</tr>
    ${itens||`<tr><td colspan="${ed?4:3}" style="color:#8a7a68">Nenhuma etapa ainda.</td></tr>`}
    </table>
    ${ed&&!modelo?`<button class="prop-add" onclick="propItemAdd('${p.id}')">+ etapa ou item</button>`:''}
    <div class="prop-tot"><span>Investimento total</span><b>${modelo?'{valor da precificação}':brl(tot)}</b></div>
    <h3 class="prop-sec">Condições</h3>
    ${txt('condicoes','Condições de pagamento e combinados')}
    ${sec('Prazos','prazoTitulo','prazo')}
    <p>Esta proposta é válida até <b>${fd(propValidade(p))}</b>.</p>
    ${(ed||p.obs)?`<h3 class="prop-sec">Observações</h3>${txt('obs','Observações (opcional)')}`:''}
    ${sec('Aceite','aceiteTitulo','aceite')}
  </div>
  <footer class="prop-ft">${esc(contato)}</footer>
</div>`;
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
function propModeloDoc(){
  const m=propModelo();
  const p={id:PROP_MODELO_ID,__modelo:true,clienteNome:'',tipo:'',area:'',
    validadeDias:m.validadeDias,validadeData:'',enviadoEm:iso(new Date()),
    itens:Object.keys(PROP_ETAPA_TXT).map((e,i)=>({id:'metapa'+i,desc:e,detalhe:m.etapaTxt[e]||'',horas:'',valor:''}))};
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
  const m=propModelo();
  return `<p class="more" style="margin:0 0 12px">Textos que já vêm preenchidos nas próximas propostas. Clique nos textos do documento pra editar, igual ao que o cliente recebe. Nome, tipo, área, horas e valores entram de cada orçamento.</p>
  ${propDoc(propModeloDoc(),'edit')}
  <div class="tctop" style="margin:14px 0 0"><span>Validade padrão</span>
    <input type="number" min="1" step="1" class="ci" style="width:80px" value="${m.validadeDias||15}" onchange="propModeloSet('validadeDias',this.value)" aria-label="Validade padrão em dias"><span>dias</span>
    <small class="mu">Também dá pra ajustar pela data de validade no documento.</small></div>`;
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
  if(!p)return head+`<div class="cfx"><p class="more" style="margin:0 0 12px">A proposta nasce dos itens e do valor deste orçamento, já como documento de apresentação: abertura, apresentação do escritório, como funciona, etapas explicadas, investimento, condições, prazo e aceite. Tu edita direto no documento, igual ao escopo, e o PDF e o link de aceite saem iguais.</p><button class="btn" onclick="propCriar('${o.id}');render()">Criar proposta deste orçamento</button></div></div>`;
  propCssInject();propEnsure(p);
  const k=calcO(o),tot=propTotal(p),dif=Math.round((tot-k.fin)*100)/100;
  const contr=contrDeProp(p.id);
  const resp=p.resposta;
  return head+`<div class="cfx">
  <div class="tctop" style="margin:0 0 12px"><span class="pill" style="background:var(--chip);color:var(--ink)">${esc(p.status)}</span>
    ${p.enviadoEm?`<small class="mu">enviada em ${fd(p.enviadoEm)}</small>`:''}
    ${resp?`<small class="mu">${resp.tipo==='Aceita'?'aceita':'recusada'} por ${esc(resp.nome)} em ${fd(resp.data)} (${esc(resp.origem)})</small>`:''}
    ${p.convertido?`<button class="btn ghost" onclick="nav('project','${p.convertido.pid}')">Abrir projeto criado</button>`:''}
  </div>
  <div class="prop-bar"><span class="mu" style="font-size:13px">Clique nos textos do documento pra editar. É assim que ele sai no PDF e no link de aceite.</span></div>
  ${propDoc(p,'edit')}
  <p class="more" style="margin:14px auto 0;max-width:860px">Valor da precificação deste orçamento: ${brl(k.fin)}.${dif!==0?' A proposta está '+(dif>0?brl(dif)+' acima':brl(-dif)+' abaixo')+' desse valor, pelo que foi editado nas etapas.':' As etapas batem com a precificação.'}</p>
  <div class="ofg" style="margin-top:16px">
    <div><label>WhatsApp do contato</label><input value="${esc((p.contato||{}).tel||'')}" onchange="propContatoSet('${p.id}','tel',this.value)"></div>
    <div><label>E-mail do contato</label><input value="${esc((p.contato||{}).email||'')}" onchange="propContatoSet('${p.id}','email',this.value)"></div>
    <div><label>Cidade do contato</label><input value="${esc((p.contato||{}).cidade||'')}" onchange="propContatoSet('${p.id}','cidade',this.value)"></div>
    <div><label>Validade padrão (dias, se apagar a data do documento)</label><input type="number" min="1" step="1" value="${p.validadeDias||15}" onchange="propSet('${p.id}','validadeDias',Math.max(1,Math.floor(Number(this.value)||15)))"></div>
  </div>
  <div class="tctop" style="margin:16px 0 0">
    <button class="btn" onclick="propPdf('${p.id}')">Gerar PDF</button>
    <button class="btn" onclick="propCopiarLink('${p.id}')">Copiar link de aceite</button>
    <button class="btn ghost" onclick="propWhats('${p.id}')">Enviar no WhatsApp</button>
    <button class="btn ghost" onclick="propRecalcular('${p.id}',this)">Refazer etapas pelo orçamento</button>
    <button class="btn ghost" onclick="propAplicarModelo('${p.id}',this)">Aplicar modelo padrão</button>
    ${p.status==='Rascunho'?`<button class="btn ghost" onclick="propEnviar(propF('${p.id}'));render()">Marcar como enviada</button>`:''}
  </div>
  <p class="more" style="margin:10px 0 0">O link abre a proposta sem login, com aceite e recusa pedindo o nome. Se a resposta não voltar sozinha para o sistema, a página do cliente entrega um código para colar aqui embaixo.</p>
  ${p.status!=='Aceita'?`<h3 class="sec">Registrar resposta</h3>
  <div class="ofg">
    <div><label>Nome de quem respondeu</label><input id="prop-resp-nome" value="${esc(p.clienteNome)}"></div>
    <div><label>Data da resposta</label><input id="prop-resp-data" type="date" value="${iso(new Date())}"></div>
  </div>
  <div class="tctop" style="margin:10px 0">
    <button class="btn" onclick="propRegistrarManual('${p.id}','Aceita')">Registrar aceite</button>
    <button class="btn ghost" onclick="propRegistrarManual('${p.id}','Recusada')">Registrar recusa</button>
  </div>
  <div class="tctop" style="margin:0"><input id="prop-codigo" class="ci" style="flex:1;min-width:220px" placeholder="Colar código de resposta do cliente"><button class="btn ghost" onclick="propCodigoColar('${p.id}')">Aplicar código</button></div>
  <p class="more" style="margin:10px 0 0">Ao registrar o aceite, o contato vira cliente (sem duplicar quem já existe) e o projeto é criado uma vez só, com tarefas padrão, horas previstas e parcelas das condições do orçamento.</p>`:''}
  ${contrPanel(p,contr)}
  </div></div>`;
}
function contrPanel(p,contr){
  if(p.status!=='Aceita'&&!contr)return '';
  const aberto=contrOpenFor===p.id;
  const head=`<div class="cfb" style="margin-top:14px"><div class="cfh"><button class="cfq" onclick="contrOpenFor=contrOpenFor==='${p.id}'?'':'${p.id}';render()"><span class="chv${aberto?' o':''}">›</span><span><b>Contrato</b><small>${contr?esc(contr.status)+(contr.assinadoEm?' em '+fd(contr.assinadoEm):'')+' · documento editável':'gerar da proposta aceita'}</small></span></button></div>`;
  if(!aberto)return head+'</div>';
  if(!contr)return head+`<div class="cfx"><p class="more" style="margin:0 0 12px">O contrato nasce da proposta aceita, já como documento na tua identidade, com cliente, projeto, valor e condições preenchidos. Tu edita direto no documento, igual à proposta, e o PDF sai igual.</p><button class="btn" onclick="contrGerar('${p.id}')">Gerar contrato</button></div></div>`;
  const c=contr;contrEnsure(c);propCssInject();
  return head+`<div class="cfx">
  <div class="tctop" style="margin:0 0 12px"><span class="pill" style="background:var(--chip);color:var(--ink)">${esc(c.status)}</span>
    ${c.assinadoEm?`<small class="mu">assinado em ${fd(c.assinadoEm)}</small>`:''}
    <small class="mu">Minuta editável, não substitui revisão jurídica.</small></div>
  <div class="prop-bar"><span class="mu" style="font-size:13px">Clique nos textos e nas cláusulas do documento pra editar. É assim que ele sai no PDF.</span></div>
  ${contrDoc(c,'edit')}
  <div class="tctop" style="margin:16px 0 0">
    <button class="btn" onclick="contrPdf('${c.id}')">Gerar PDF do contrato</button>
    <button class="btn ghost" onclick="contrAplicarModelo('${c.id}',this)">Aplicar modelo padrão</button>
  </div>
  ${c.status!=='Assinado'?`<div class="tctop" style="margin:16px 0 0"><span>Assinado em</span><input id="contr-ass-data" type="date" class="ci" value="${iso(new Date())}"><button class="btn ghost" onclick="contrAssinar('${c.id}')">Marcar como assinado</button></div>`
    :`<p class="more" style="margin:16px 0 0">Assinado em ${fd(c.assinadoEm)}. A data também ficou no projeto.</p>`}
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
