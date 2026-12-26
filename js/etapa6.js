/* etapa6.js - Editor estilo Notion, permissões configuráveis, etapas/status
   editáveis, cores centralizadas e logo reduzida.
   Dados novos ficam em db.look (estrutura json existente, sem schema novo):
   look.perms, look.etapas, look.status, look.statusDone, look.logoMini,
   look.nude/late/ok. Conteúdo do editor continua HTML no campo de sempre. */

/* ================= permissões por tipo de acesso ================= */
const PERM_AREAS=[
['home','Início',1],['projects','Projetos',1],['agenda','Agenda e tarefas',1],
['conv','Conversas',1],['hours','Controle de horas',1],['pad','Padrões e processos',1],
['clients','Clientes',1],['fin','Financeiro',0],['orc','CRM',0],
['obq','Orçamento de obra',0],['team','Equipe',0],['forn','Fornecedores',0],
['proj:ac','Área do cliente (dentro do projeto)',0],
['cfg2','Configurações',0,'lock'],['pess','Meu espaço',0,'lock'],['frela','Freelas',0,'lock']];
const PERM_ALIAS={client:'clients',project:'projects',tasks:'agenda',cfg:'cfg2',portal:'proj:ac'};
function canView(v){
  v=PERM_ALIAS[v]||v;
  if(OW())return true; /* proprietária nunca é travada */
  const a=PERM_AREAS.find(x=>x[0]===v);
  if(!a)return false;
  if(a[3]==='lock')return false; /* configurações e áreas pessoais: sempre só proprietária */
  const p=db.look&&db.look.perms&&db.look.perms.collab;
  if(p&&typeof p[v]==='boolean')return p[v];
  return !!a[2]; /* sem configuração salva, vale o acesso atual */
}
function permSet(k,on){
  db.look=db.look||{};db.look.perms=db.look.perms||{};db.look.perms.collab=db.look.perms.collab||{};
  db.look.perms.collab[k]=!!on;save();render();
}
function navPerms(){
  const nav=document.querySelector('aside nav');if(!nav)return;
  nav.querySelectorAll('button[data-v]').forEach(b=>{b.style.display=canView(b.dataset.v)?'flex':'none'});
  let gt=null,any=false;
  [...nav.children].forEach(el=>{
    if(el.classList&&el.classList.contains('gt')){if(gt)gt.style.display=any?'':'none';gt=el;any=false}
    else if(el.dataset&&el.dataset.v&&el.style.display!=='none')any=true;
  });
  if(gt)gt.style.display=any?'':'none';
}
function permsHtml(){
  const rows=PERM_AREAS.map(([k,l,def,lock])=>{
    const on=lock?false:canViewCollab(k,def);
    return `<tr><td>${l}${lock?' <small class="mu">(sempre só proprietária)</small>':''}</td>
    <td style="text-align:center"><input type="checkbox" checked disabled aria-label="Proprietária vê ${l}"></td>
    <td style="text-align:center"><input type="checkbox"${on?' checked':''}${lock?' disabled':''} onchange="permSet('${k}',this.checked)" aria-label="Colaborador vê ${l}"></td></tr>`;
  }).join('');
  return `<p class="more" style="margin-bottom:10px">Marque o que cada tipo de acesso pode visualizar. Vale na hora, no menu e nas telas. Sem marcar nada, fica como hoje. Use “visualizar como” na Equipe para conferir como o colaborador enxerga.</p>
  <div class="tw"><table style="min-width:480px"><tr><th>Área</th><th style="text-align:center">Proprietária</th><th style="text-align:center">Colaborador</th></tr>${rows}</table></div>
  <p class="more" style="margin-top:10px">Isso controla o que aparece na tela. A proteção real no banco de dados continua sendo a do Supabase.</p>`;
}
function canViewCollab(k,def){
  const p=db.look&&db.look.perms&&db.look.perms.collab;
  return p&&typeof p[k]==='boolean'?p[k]:!!def;
}

/* ================= etapas e status padrão editáveis ================= */
const ET_DEF=[['lev','Levantamento'],['est','Estudo preliminar'],['cri','Projeto criativo'],['exe','Projeto executivo'],['orc','Orçamentos'],['obr','Obra']];
const ST_DEF=['Não iniciada','Em andamento','Em revisão','Finalizada'];
var ST_DONE='Finalizada';
function etapasAtuais(){
  const e=db.look&&db.look.etapas;
  return Array.isArray(e)&&e.length&&e.every(x=>x&&x.k&&x.n)?e.map(x=>({k:x.k,n:x.n})):ET_DEF.map(x=>({k:x[0],n:x[1]}));
}
function statusAtuais(){
  const s=db.look&&db.look.status;
  return Array.isArray(s)&&s.length&&s.every(x=>typeof x==='string'&&x.trim())?s.slice():ST_DEF.slice();
}
function syncEtSt(){
  const et=etapasAtuais(),st=statusAtuais();
  STG.splice(0,STG.length,...et.map(x=>[x.k,x.n]));
  GN.splice(0,GN.length,...et.map(x=>x.n));
  ET.splice(0,ET.length,...et.map(x=>x.n),'Entregue');
  if(typeof ETAPAS_ARQ!=='undefined'){
    const arq=et.map(x=>[x.k,x.n]);
    if(!arq.some(x=>x[0]==='leg')){
      const i=arq.findIndex(x=>x[0]==='orc');
      arq.splice(i<0?arq.length:i,0,['leg',(db.look&&db.look.etapaLeg)||'Projeto legal']);
    }
    ETAPAS_ARQ.splice(0,ETAPAS_ARQ.length,...arq);
  }
  ST.splice(0,ST.length,...st);
  const d=db.look&&db.look.statusDone;
  ST_DONE=d&&st.includes(d)?d:(st.includes('Finalizada')?'Finalizada':st[st.length-1]);
}
function nomeEtapaMigrado(s,old,nw){
  if(s===old)return nw;
  if(s===old+' (arquitetônico)')return nw+' (arquitetônico)';
  if(s===old+' (interiores)')return nw+' (interiores)';
  return s;
}
function migrarEtapa(old,nw){
  (db.projects||[]).forEach(p=>{
    if(p.etapa)p.etapa=nomeEtapaMigrado(p.etapa,old,nw);
    (p.etp||[]).forEach(x=>{x.n=nomeEtapaMigrado(x.n,old,nw)});
    if(p.hetapa)Object.keys(p.hetapa).forEach(k=>{const nk=nomeEtapaMigrado(k,old,nw);if(nk!==k){p.hetapa[nk]=p.hetapa[k];delete p.hetapa[k]}});
  });
  (db.tasks||[]).forEach(t=>{if(t.gp)t.gp=nomeEtapaMigrado(t.gp,old,nw)});
  (db.hours||[]).forEach(h=>{if(h.etapa)h.etapa=nomeEtapaMigrado(h.etapa,old,nw)});
  (db.tpl||[]).forEach(t=>{if(t.etapa)t.etapa=nomeEtapaMigrado(t.etapa,old,nw)});
  (db.pessoal||[]).forEach(x=>{if(x.gp)x.gp=nomeEtapaMigrado(x.gp,old,nw)});
  if(typeof TPL!=='undefined'&&TPL[old]){TPL[nw]=TPL[old];delete TPL[old]}
}
function renomearEtapa(k,v){
  v=(v||'').trim();const et=etapasAtuais(),it=et.find(x=>x.k===k);
  if(!it||!v||it.n===v){render();return}
  if(v.toLowerCase()==='entregue'||et.some(x=>x!==it&&x.n.toLowerCase()===v.toLowerCase())){toast('Já existe uma etapa com esse nome.');render();return}
  const old=it.n;it.n=v;
  db.look=db.look||{};db.look.etapas=et;
  migrarEtapa(old,v);save();syncEtSt();render();
  toast('Etapa renomeada em projetos, tarefas e modelos.');
}
function adicionarEtapa(v){
  v=(v||'').trim();if(!v)return;
  const et=etapasAtuais();
  if(v.toLowerCase()==='entregue'||et.some(x=>x.n.toLowerCase()===v.toLowerCase())){toast('Já existe uma etapa com esse nome.');return}
  et.push({k:'x'+uid(),n:v});
  db.look=db.look||{};db.look.etapas=et;save();syncEtSt();render();
}
function renomearStatus(i,v){
  v=(v||'').trim();const st=statusAtuais(),old=st[i];
  if(!old||!v||old===v){render();return}
  if(st.some((x,j)=>j!==i&&x.toLowerCase()===v.toLowerCase())){toast('Já existe um status com esse nome.');render();return}
  st[i]=v;
  db.look=db.look||{};db.look.status=st;
  if(ST_DONE===old)db.look.statusDone=v;
  (db.tasks||[]).forEach(t=>{if(t.status===old)t.status=v});
  (db.pessoal||[]).forEach(x=>{if(x.status===old)x.status=v});
  save();syncEtSt();render();
  toast('Status renomeado nas tarefas.');
}
function adicionarStatus(v){
  v=(v||'').trim();if(!v)return;
  const st=statusAtuais();
  if(st.some(x=>x.toLowerCase()===v.toLowerCase())){toast('Já existe um status com esse nome.');return}
  st.push(v);
  db.look=db.look||{};db.look.status=st;save();syncEtSt();render();
}
function etStHtml(){
  const et=etapasAtuais(),st=statusAtuais();
  return `<h4 class="qh">Etapas padrão do projeto</h4>
  ${et.map(x=>`<div class="tctop" style="margin:0 0 6px"><input class="ci" style="flex:1;min-width:180px" value="${esc(x.n)}" onchange="renomearEtapa('${x.k}',this.value)" aria-label="Nome da etapa"></div>`).join('')}
  <div class="tctop"><input class="ci" style="flex:1;min-width:180px" placeholder="+ Nova etapa padrão (Enter)" onkeydown="if(event.key==='Enter')adicionarEtapa(this.value)"></div>
  <h4 class="qh" style="margin-top:18px">Status das tarefas</h4>
  ${st.map((x,i)=>`<div class="tctop" style="margin:0 0 6px"><span class="pill ${stc(x)}" style="margin:0">${esc(x)}</span><input class="ci" style="flex:1;min-width:180px" value="${esc(x)}" onchange="renomearStatus(${i},this.value)" aria-label="Nome do status">${x===ST_DONE?'<small class="mu">conclui a tarefa</small>':''}</div>`).join('')}
  <div class="tctop"><input class="ci" style="flex:1;min-width:180px" placeholder="+ Novo status (Enter)" onkeydown="if(event.key==='Enter')adicionarStatus(this.value)"></div>
  <p class="more" style="margin-top:10px">Renomear atualiza projetos, tarefas, horas e modelos que usam o nome antigo, sem orfanar nada. Etapa ou status novo entra nos próximos projetos e nas listas de escolha; os projetos existentes mantêm as etapas deles (dá para ajustar dentro de cada projeto). Excluir padrão não é oferecido de propósito, para não quebrar o que já existe.</p>`;
}

/* ================= cores do sistema (aba única) ================= */
let corOpen='';
function coresDef(){
  const c=db.look||{},pg=lay('pg'),fr=lay('fr');
  return [
    {k:'brand',n:'Principal',d:'Botões, títulos de seção e destaques',v:c.brand||'#815d46'},
    {k:'late',n:'Alerta',d:'Atrasos e avisos importantes',v:c.late||'#a4493d'},
    {k:'nude',n:'Nude',d:'Bordas, fundos suaves e caixas',v:c.nude||'#b79c8b'},
    {k:'ok',n:'Verde',d:'Concluído e seleção do menu',v:c.ok||'#6f8a6a'},
    {k:'pg0',n:'Fundo da página',d:'O card grande onde ficam as páginas',v:pg.c[0]},
    {k:'fr0',n:'Menu lateral',d:'Menu lateral e borda ao redor da página',v:fr.c[0]},
    {k:'pg1',n:'Página, complementar 1',d:'Mancha do degradê da página',v:pg.c[1]},
    {k:'pg2',n:'Página, complementar 2',d:'Mancha do degradê da página',v:pg.c[2]},
    {k:'fr1',n:'Menu, complementar 1',d:'Mancha do degradê do menu',v:fr.c[1]},
    {k:'fr2',n:'Menu, complementar 2',d:'Mancha do degradê do menu',v:fr.c[2]},
  ];
}
function corSet(k,v){
  if(!hexOk(v))return;
  db.look=db.look||{};
  if(k.startsWith('pg')||k.startsWith('fr')){
    const layK=k.slice(0,2),i=Number(k[2]),L=lay(layK);
    L.c[i]=v;db.look[layK]={m:L.m,c:L.c};
  }else db.look[k]=v;
  save();applyLook();
}
function coresReset(){
  if(db.look)['brand','nude','late','ok','fr','pg','bgl','bgd'].forEach(k=>delete db.look[k]);
  corOpen='';save();applyLook();render();
}
function hsvDe(hex){
  const n=parseInt(hex.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d)h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?((b-r)/d+2):((r-g)/d+4),h*=60;
  return [h,mx?d/mx:0,mx];
}
function hexDeHsv(h,s,v){
  h=((h%360)+360)%360;const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+rgb.map(q=>Math.round((q+m)*255).toString(16).padStart(2,'0')).join('');
}
function cpHtml(def){
  const [h,s,v]=hsvDe(def.v),puro=hexDeHsv(h,1,1);
  return `<div class="cpp" id="cpp-${def.k}">
    <div class="cpsv" id="cpsv-${def.k}" style="background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${puro})"
      onpointerdown="cpDrag(event,'${def.k}')">
      <i id="cpdot-${def.k}" style="left:${s*100}%;top:${(1-v)*100}%"></i></div>
    <input class="cphue" id="cphue-${def.k}" type="range" min="0" max="360" value="${Math.round(h)}" aria-label="Matiz"
      oninput="cpHue('${def.k}',this.value)" onchange="cpCommit('${def.k}')">
    <div class="tctop" style="margin:0"><span class="mu">HEX</span>
      <input class="ci" id="cphex-${def.k}" style="width:110px;text-transform:uppercase" value="${def.v.toUpperCase()}" maxlength="7" aria-label="Código hex"
        onchange="cpHex('${def.k}',this.value)">
      ${window.EyeDropper?`<button class="btn ghost" onclick="cpPick('${def.k}')" title="Conta-gotas">Conta-gotas</button>`:''}
      <button class="btn ghost" onclick="corOpen='';render()">Fechar</button></div></div>`;
}
const cpCur={};
function cpPreview(k,hex){
  cpCur[k]=hex;
  const hexEl=document.getElementById('cphex-'+k);if(hexEl)hexEl.value=hex.toUpperCase();
  const sw=document.getElementById('cpsw-'+k);if(sw)sw.style.background=hex;
  const tx=document.getElementById('cpv-'+k);if(tx)tx.textContent=hex.toUpperCase();
}
function cpDrag(ev,k){
  ev.preventDefault();
  const box=ev.currentTarget,def=coresDef().find(x=>x.k===k);
  let [h]=hsvDe(cpCur[k]||def.v);
  const move=e=>{
    const r=box.getBoundingClientRect();
    const s=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
    const v=1-Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
    const dot=document.getElementById('cpdot-'+k);
    if(dot){dot.style.left=s*100+'%';dot.style.top=(1-v)*100+'%'}
    cpPreview(k,hexDeHsv(h,s,v));
  };
  move(ev);
  const up=()=>{document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);cpCommit(k)};
  document.addEventListener('pointermove',move);
  document.addEventListener('pointerup',up);
}
function cpHue(k,h){
  const def=coresDef().find(x=>x.k===k);
  const [,s,v]=hsvDe(cpCur[k]||def.v);
  const box=document.getElementById('cpsv-'+k);
  if(box)box.style.background=`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${hexDeHsv(Number(h),1,1)})`;
  cpPreview(k,hexDeHsv(Number(h),s,v));
}
function cpCommit(k){
  const v=cpCur[k];delete cpCur[k];
  if(v&&hexOk(v))corSet(k,v);
  render();
}
function cpHex(k,v){
  v=(v||'').trim();if(v&&v[0]!=='#')v='#'+v;
  if(!hexOk(v)){toast('Use um código hex válido, como #815d46.');render();return}
  corSet(k,v);render();
}
async function cpPick(k){
  try{const r=await new EyeDropper().open();if(r&&hexOk(r.sRGBHex)){corSet(k,r.sRGBHex);render()}}catch(e){}
}
function coresHtml(){
  const defs=coresDef();
  const card=d=>`<div class="cpc${corOpen===d.k?' open':''}">
    <button class="cph" onclick="corOpen=corOpen==='${d.k}'?'':'${d.k}';render()" aria-label="Escolher cor: ${d.n}">
      <i id="cpsw-${d.k}" style="background:${d.v}"></i>
      <span><b>${d.n}</b><small>${d.d}</small></span>
      <em id="cpv-${d.k}">${d.v.toUpperCase()}</em></button>
    ${corOpen===d.k?cpHtml(d):''}</div>`;
  const pg=lay('pg'),fr=lay('fr');
  const modo=(k,L,l)=>`<div class="tctop" style="margin:0 0 6px"><span style="width:150px">${l}</span>
    <button class="btn ghost${L.m==='solid'?' on':''}" onclick="laySet('${k}','m','solid')">Cor sólida</button>
    <button class="btn ghost${L.m==='blot'?' on':''}" onclick="laySet('${k}','m','blot')">Degradê manchado</button>
    <button class="btn ghost" onclick="laySug('${k}')">Sugerir complementares</button></div>`;
  return `<p class="more" style="margin-bottom:12px">Todas as cores do sistema num lugar só. Clique num card para abrir o seletor. A mudança salva e aplica na hora. No modo escuro as cores são ajustadas automaticamente.</p>
  <div class="cpg">${defs.map(card).join('')}</div>
  <div class="cpbar" aria-hidden="true">${defs.map(d=>`<i style="background:${d.v}"></i>`).join('')}</div>
  <div class="tctop"><button class="btn ghost" onclick="coresReset()">Voltar ao padrão</button></div>
  <h4 class="qh" style="margin-top:18px">Degradê ou cor sólida</h4>
  ${modo('fr',fr,'Menu lateral')}${modo('pg',pg,'Fundo da página')}
  <h4 class="qh" style="margin-top:18px">Paletas prontas</h4>${preBody()}`;
}

/* ================= logo reduzida ================= */
function logoMiniHtml(){
  const c=db.look||{};
  const atual=c.logoMini||c.logo||'';
  return `<div class="tctop" style="margin-top:14px;align-items:center">
    <span class="lmini" role="img" aria-label="Logo reduzida atual">${atual?`<img src="${atual}" alt="">`:'NL'}</span>
    <span><b>Logo reduzida</b><br><small class="mu">Aparece no menu lateral recolhido. Sem ela, vale a logo principal; sem nenhuma, as iniciais NL.</small></span></div>
  <div class="tctop">
    <label class="btn ghost" style="cursor:pointer">Enviar logo reduzida<input type="file" accept="image/*" style="display:none" onchange="lgUp('logoMini',this)"></label>
    ${c.logoMini?`<button class="btn ghost" onclick="lookSet('logoMini','')">Remover reduzida</button>`:''}</div>`;
}
function aplicaLogoMini(){
  const el=document.querySelector('aside .mono');if(!el)return;
  const c=db.look||{},src=c.logoMini||c.logo||'';
  if(src){
    el.textContent='';
    el.style.backgroundImage=`url("${src}")`;
    el.style.backgroundSize='contain';el.style.backgroundRepeat='no-repeat';
    el.style.backgroundPosition='center';el.style.backgroundColor='transparent';
  }else{
    el.textContent='NL';el.style.backgroundImage='';el.style.backgroundColor='';
  }
}

/* applyLook: mantém o original e soma cores novas, logo reduzida e sync */
const _applyLook6=applyLook;
applyLook=function(){
  syncEtSt();
  _applyLook6();
  const c=db.look||{},el=document.getElementById('thx');
  if(el){
    let extra='';
    if(hexOk(c.nude||''))extra+=`:root{--nude:${c.nude}}`;
    if(hexOk(c.late||''))extra+=`:root{--late:${c.late}}`;
    if(hexOk(c.ok||''))extra+=`:root{--ok:${c.ok}}`;
    if(extra)el.textContent+=extra;
  }
  aplicaLogoMini();
};

/* ================= editor de texto livre estilo Notion ================= */
const NT_HL=['#f7e8b0','#f6d8c3','#f3c6c6','#d9e8c9','#c9e2e8','#ddd3ee','#e8e0d5'];
const NT_TX=['#a4493d','#b26a2e','#8a6d1f','#4d7a3a','#2e6f7e','#5b4a8a','#3b3028'];
const ntSt={};
function ntBlocks(root){
  if(!root)return [];
  [...root.childNodes].forEach(n=>{
    if(n.nodeType===3&&!n.textContent.trim()){n.remove();return}
    if(n.nodeType!==1||/^(BR|SPAN|A|B|I|U|STRONG|EM|FONT)$/.test(n.tagName)){
      const p=document.createElement('p');root.insertBefore(p,n);p.appendChild(n);
    }
  });
  if(!root.children.length)root.innerHTML='<p><br></p>';
  return [...root.children];
}
function ntRoot(id){return document.getElementById(id)}
function ntFire(root){if(root)root.dispatchEvent(new Event('input',{bubbles:true}))}
function ntBlockOf(root,node){
  let n=node&&node.nodeType===3?node.parentElement:node;
  while(n&&n.parentElement!==root)n=n.parentElement;
  return n&&n.parentElement===root?n:null;
}
function ntHover(ev,root){
  const b=ntBlockOf(root,ev.target);if(!b)return;
  const box=root.parentElement,h=box&&box.querySelector('.nth');if(!h)return;
  ntSt[root.id]={block:b};
  h.style.top=(b.offsetTop+2)+'px';h.style.opacity='1';h.style.pointerEvents='auto';
}
function ntHideHandle(root){
  const box=root.parentElement,h=box&&box.querySelector('.nth'),m=box&&box.querySelector('.ntmenu');
  if(h){h.style.opacity='0';h.style.pointerEvents='none'}
  if(m&&!m.matches(':hover'))m.hidden=true;
}
function ntMenu(ev,id){
  ev.preventDefault();ev.stopPropagation();
  const root=ntRoot(id),box=root.parentElement,m=box.querySelector('.ntmenu'),h=box.querySelector('.nth');
  const sw=(kind,lista)=>lista.map(c=>`<button class="ntsw" title="${c}" style="background:${c}" onmousedown="event.preventDefault();ntColor('${id}','${kind}','${c}')"></button>`).join('')
    +`<button class="ntsw ntno" title="Sem cor" onmousedown="event.preventDefault();ntColor('${id}','${kind}','')">×</button>`;
  m.innerHTML=`
    <button onmousedown="event.preventDefault();ntAct('${id}','dup')">Duplicar linha</button>
    <button onmousedown="event.preventDefault();ntAct('${id}','up')">Mover para cima</button>
    <button onmousedown="event.preventDefault();ntAct('${id}','down')">Mover para baixo</button>
    <button onmousedown="event.preventDefault();ntAct('${id}','del')">Excluir linha</button>
    <small>Marca-texto</small><div class="ntsws">${sw('hl',NT_HL)}</div>
    <small>Cor do texto</small><div class="ntsws">${sw('tx',NT_TX)}</div>`;
  m.hidden=false;
  m.style.top=(parseInt(h.style.top||'0',10)+24)+'px';
}
function ntAct(id,act){
  const root=ntRoot(id);if(!root)return;
  ntBlocks(root);
  const b=(ntSt[id]||{}).block;
  if(!b||b.parentElement!==root)return;
  if(act==='dup'){const c=b.cloneNode(true);b.after(c);ntSt[id]={block:c}}
  else if(act==='up'&&b.previousElementSibling)b.parentElement.insertBefore(b,b.previousElementSibling);
  else if(act==='down'&&b.nextElementSibling)b.parentElement.insertBefore(b.nextElementSibling,b);
  else if(act==='del'){const nx=b.nextElementSibling||b.previousElementSibling;b.remove();if(!root.children.length)root.innerHTML='<p><br></p>';ntSt[id]={block:nx||root.children[0]}}
  const m=root.parentElement.querySelector('.ntmenu');if(m)m.hidden=true;
  ntFire(root);
}
function ntDragStart(ev,id){
  const root=ntRoot(id),b=(ntSt[id]||{}).block;
  if(!root||!b)return;
  ntBlocks(root);
  ev.dataTransfer.setData('text/plain',id+':'+[...root.children].indexOf(b));
  ev.dataTransfer.effectAllowed='move';
}
function ntDrop(ev,id){
  ev.preventDefault();
  const root=ntRoot(id);if(!root)return;
  const [srcId,idx]=String(ev.dataTransfer.getData('text/plain')||'').split(':');
  if(srcId!==id)return;
  const blocks=ntBlocks(root),b=blocks[Number(idx)];if(!b)return;
  const alvo=ntBlockOf(root,ev.target);
  if(!alvo||alvo===b)return;
  const r=alvo.getBoundingClientRect();
  if(ev.clientY<r.top+r.height/2)root.insertBefore(b,alvo);else alvo.after(b);
  ntSt[id]={block:b};ntFire(root);
}
function ntSelBlock(root){
  const sel=window.getSelection();
  if(sel&&sel.rangeCount&&root.contains(sel.anchorNode))return ntBlockOf(root,sel.anchorNode);
  const b=(ntSt[root.id]||{}).block;
  return b&&b.parentElement===root?b:ntBlocks(root)[0];
}
function ntColor(id,kind,color){
  const root=ntRoot(id);if(!root)return;
  ntBlocks(root);
  const sel=window.getSelection();
  const selecao=sel&&!sel.isCollapsed&&root.contains(sel.anchorNode);
  if(selecao&&color){
    document.execCommand(kind==='hl'?'hiliteColor':'foreColor',false,color);
  }else{
    const b=ntSelBlock(root);if(!b)return;
    if(kind==='hl'){b.style.backgroundColor=color;b.classList.toggle('nt-hl',!!color)}
    else b.style.color=color;
  }
  const m=root.parentElement.querySelector('.ntmenu');if(m)m.hidden=true;
  const p=root.parentElement.parentElement.querySelector('.ntpanel');if(p)p.hidden=true;
  ntFire(root);
}
function ntInsert(id,html){
  const root=ntRoot(id);if(!root)return;
  root.focus();ntBlocks(root);
  const sel=window.getSelection();
  if(sel&&sel.rangeCount&&root.contains(sel.anchorNode)&&typeof document.execCommand==='function'&&document.execCommand('insertHTML',false,html)){
    /* inserido no cursor */
  }else{
    const t=document.createElement('template');t.innerHTML=html;
    [...t.content.childNodes].forEach(n=>root.appendChild(n));
  }
  ntFire(root);
}
function ntChecklist(id){
  ntInsert(id,'<ul class="cl"><li><br></li></ul><p><br></p>');
}
function ntHr(id){ntInsert(id,'<hr class="nt-hr"><p><br></p>')}
function ntLink(id){
  let url=prompt('Cole o link (https://…)');if(!url)return;
  url=url.trim();if(!/^https?:\/\//i.test(url))url='https://'+url;
  let host='';try{host=new URL(url).hostname.replace(/^www\./,'')}catch(e){toast('Link inválido.');return}
  const titulo=(prompt('Título do card (opcional)',host)||host).trim()||host;
  ntInsert(id,`<p><a class="nt-bm" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><b>${esc(titulo)}</b><small>${esc(url)}</small></a></p><p><br></p>`);
}
async function ntImg(input,id){
  const f=input.files&&input.files[0];input.value='';
  if(!f)return;
  toast('Enviando imagem…');
  try{
    const src=await imgUp(f); /* NL_UPLOAD existente, com fallback embutido */
    ntInsert(id,` <p class="nt-img"><img src="${esc(src)}" alt=""></p><p><br></p>`.trim());
  }catch(e){toast('Não foi possível ler essa imagem.')}
}
function ntClick6(ev,id){
  const root=ntRoot(id);if(root)ntHover(ev,root); /* toque/clique também mostra a alça lateral */
  const li=ev.target;
  if(li&&li.matches&&li.matches('ul.cl>li')&&ev.offsetX<24){
    li.classList.toggle('done');ntFire(ntRoot(id));
  }
}
function ntPanel(id){
  const root=ntRoot(id),p=root.parentElement.parentElement.querySelector('.ntpanel');
  if(!p)return;
  const sw=(kind,lista)=>lista.map(c=>`<button class="ntsw" title="${c}" style="background:${c}" onmousedown="event.preventDefault();ntColor('${id}','${kind}','${c}')"></button>`).join('')
    +`<button class="ntsw ntno" title="Sem cor" onmousedown="event.preventDefault();ntColor('${id}','${kind}','')">×</button>`;
  p.innerHTML=`<small>Marca-texto na linha (ou na seleção)</small><div class="ntsws">${sw('hl',NT_HL)}</div>
  <small>Cor do texto da linha (ou da seleção)</small><div class="ntsws">${sw('tx',NT_TX)}</div>`;
  p.hidden=!p.hidden;
}
function ntEditor(id,html,oninput){
  const B=(l,fn)=>`<button onmousedown="event.preventDefault();${fn}">${l}</button>`;
  const conteudo=cleanHtml(html||'')||'<p><br></p>';
  return `<div class="ntw">
  <div class="ntb ntb6">
    ${B('<b>N</b>',`ntCmd('bold')`)}${B('<i>I</i>',`ntCmd('italic')`)}${B('<u>S</u>',`ntCmd('underline')`)}
    ${B('Título',`ntCmd('formatBlock','h2')`)}${B('Texto',`ntCmd('formatBlock','p')`)}
    ${B('• Lista',`ntCmd('insertUnorderedList')`)}${B('1. Lista',`ntCmd('insertOrderedList')`)}
    ${B('○ Checklist',`ntChecklist('${id}')`)}
    ${B('Cor',`ntPanel('${id}')`)}
    <label class="ntfile" title="Inserir imagem">Imagem<input type="file" accept="image/*" style="display:none" onchange="ntImg(this,'${id}')"></label>
    ${B('Link',`ntLink('${id}')`)}
    ${B('— Divisória',`ntHr('${id}')`)}
    <div class="ntpanel" hidden></div>
  </div>
  <div class="ntbox">
    <button class="nth" draggable="true" title="Arrastar para reordenar · clicar para duplicar e colorir"
      onmousedown="event.preventDefault()" onclick="ntMenu(event,'${id}')" ondragstart="ntDragStart(event,'${id}')">⠿</button>
    <div id="${id}" class="nt" contenteditable="true" oninput="${oninput}"
      onmousemove="ntHover(event,this)" onmouseleave="ntHideHandle(this)"
      onclick="ntClick6(event,'${id}')" ondragover="event.preventDefault()" ondrop="ntDrop(event,'${id}')">${conteudo}</div>
    <div class="ntmenu" hidden></div>
  </div></div>`;
}
/* notas do projeto, diário e anotações de checklist passam pelo editor novo */
function ntHtml(p,fld,title){
  fld=fld||'notas';
  return `<h2>${title||'Bloco de notas'}</h2>${ntEditor('nt',p[fld],`ntSave('${p.id}','${fld}')`)}
  <p class="more" style="margin-top:8px">Salva sozinho enquanto você escreve. Passe o mouse na lateral da linha para arrastar, duplicar ou colorir. Para marcar um item do checklist, clique na bolinha.</p>`;
}

syncEtSt();
