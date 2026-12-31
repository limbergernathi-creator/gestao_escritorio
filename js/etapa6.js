/* etapa6.js - Editor estilo Notion, permissões configuráveis, etapas/status
   editáveis, cores centralizadas e logo reduzida.
   Dados novos ficam em db.look (estrutura json existente, sem schema novo):
   look.perms, look.etapas, look.status, look.statusDone, look.logoMini,
   look.nude/late/ok. Conteúdo do editor continua HTML no campo de sempre. */

/* ================= papéis e permissões por pessoa =================
   Papéis padrão editáveis em db.look.roles; personalização por pessoa em
   people[].perms (por cima do papel); papel da pessoa em people[].roleId.
   A configuração antiga por área (look.perms.collab) continua valendo como
   base para quem não tem papel/personalização, para não mudar acesso atual.
   Proprietária nunca é travada. Cadastro completo da equipe: só ela. */
const PERM_AREAS=[
['home','Início',1],['projects','Projetos',1],['agenda','Agenda e tarefas',1],
['conv','Conversas',1],['hours','Controle de horas',1],['pad','Padrões e processos',1],
['clients','Clientes',1],['fin','Financeiro',0],['orc','CRM',0],
['obq','Orçamento de obra',0],['team','Equipe (nome e contato)',1],['forn','Fornecedores',0],
['proj:ac','Área do cliente (dentro do projeto)',0],
['cfg2','Configurações',0,'lock'],['pess','Meu espaço',0,'lock'],['frela','Freelas',0,'lock']];
const PERM_ALIAS={client:'clients',project:'projects',tasks:'agenda',cfg:'cfg2',portal:'proj:ac',fornpage:'forn',frmedit:'cfg2'};
const PERM_GROUPS=[
['Projetos',[
 ['projAtua','Ver projetos onde atua'],
 ['projEtapasAtua','Ver apenas etapas e tarefas onde atua'],
 ['projArquivos','Ver arquivos dos projetos'],
 ['projCriar','Criar projetos'],
 ['projVerTodos','Ver todos os projetos'],
 ['projEditarTodos','Editar todos os projetos'],
 ['projComentar','Comentar e reagir às tarefas a que tem acesso'],
 ['projExcluirTarefas','Excluir tarefas, subtarefas e etapas com tarefas (as horas apontadas nelas saem junto)'],
 ['projExcluir','Excluir projetos']]],
['Comercial',[['comOportunidades','Ver oportunidades']]],
['Financeiro geral',[
 ['finVer','Ver o financeiro geral (contas, fluxo de caixa, DRE e relatórios)'],
 ['finLancar','Lançar e editar no financeiro geral e aprovar despesas'],
 ['finSalarios','Ver salários da equipe']]],
['Financeiro dos projetos',[
 ['finProjVer','Ver o financeiro dos projetos'],
 ['finProjLancar','Lançar e editar no financeiro dos projetos'],
 ['finProjLucro','Ver custos e lucro dos projetos']]],
['Agenda, clientes e equipe',[
 ['agendaVer','Ver agenda e tarefas'],
 ['tarefasEditar','Criar e editar tarefas'],
 ['horasVer','Ver e lançar as próprias horas'],
 ['clientesVer','Ver clientes'],
 ['conversasVer','Ver conversas'],
 ['padroesVer','Ver padrões e processos'],
 ['fornecedoresVer','Ver fornecedores'],
 ['obraVer','Ver orçamento de obra'],
 ['areaCliente','Ver a área do cliente dentro do projeto'],
 ['equipeVer','Ver a equipe (só nome e contato)']]],
];
const PERM_KEYS=PERM_GROUPS.flatMap(g=>g[1].map(x=>x[0]));
const PERM_LEGACY={finVer:'fin',finLancar:'fin',comOportunidades:'orc',equipeVer:'team',agendaVer:'agenda',horasVer:'hours',clientesVer:'clients',conversasVer:'conv',padroesVer:'pad',fornecedoresVer:'forn',obraVer:'obq',areaCliente:'proj:ac'};
const ROLE_DEF=[
 {id:'proprietario',nome:'Proprietário',perms:{projAtua:1,projEtapasAtua:1,projArquivos:1,projCriar:1,projVerTodos:1,projEditarTodos:1,projComentar:1,projExcluirTarefas:1,projExcluir:1,comOportunidades:1,finVer:1,finLancar:1,finSalarios:1,finProjVer:1,finProjLancar:1,finProjLucro:1,agendaVer:1,tarefasEditar:1,horasVer:1,clientesVer:1,conversasVer:1,padroesVer:1,fornecedoresVer:1,obraVer:1,areaCliente:1,equipeVer:1}},
 {id:'arquiteto',nome:'Arquiteto',perms:{projAtua:1,projEtapasAtua:0,projArquivos:1,projCriar:1,projVerTodos:1,projEditarTodos:1,projComentar:1,projExcluirTarefas:1,projExcluir:0,comOportunidades:1,finVer:0,finLancar:0,finSalarios:0,finProjVer:1,finProjLancar:1,finProjLucro:0,agendaVer:1,tarefasEditar:1,horasVer:1,clientesVer:1,conversasVer:1,padroesVer:1,fornecedoresVer:1,obraVer:1,areaCliente:1,equipeVer:1}},
 {id:'estagiario',nome:'Estagiário',perms:{projAtua:1,projEtapasAtua:1,projArquivos:1,projCriar:0,projVerTodos:0,projEditarTodos:0,projComentar:1,projExcluirTarefas:0,projExcluir:0,comOportunidades:0,finVer:0,finLancar:0,finSalarios:0,finProjVer:0,finProjLancar:0,finProjLucro:0,agendaVer:1,tarefasEditar:1,horasVer:1,clientesVer:0,conversasVer:1,padroesVer:1,fornecedoresVer:0,obraVer:0,areaCliente:0,equipeVer:1}},
 {id:'colaborador',nome:'Colaborador',perms:{projAtua:1,projEtapasAtua:0,projArquivos:1,projCriar:0,projVerTodos:1,projEditarTodos:0,projComentar:1,projExcluirTarefas:0,projExcluir:0,comOportunidades:0,finVer:0,finLancar:0,finSalarios:0,finProjVer:0,finProjLancar:0,finProjLucro:0,agendaVer:1,tarefasEditar:1,horasVer:1,clientesVer:1,conversasVer:1,padroesVer:1,fornecedoresVer:0,obraVer:0,areaCliente:0,equipeVer:1}},
];
function rolesList(){
  const r=db.look&&db.look.roles;
  const saved=Array.isArray(r)&&r.length&&r.every(x=>x&&x.id&&x.nome)
    ? r.map(x=>({id:x.id,nome:x.nome,perms:Object.assign({},x.perms||{})}))
    : ROLE_DEF.map(x=>({id:x.id,nome:x.nome,perms:Object.assign({},x.perms)}));
  /* Proprietário sempre existe, sempre com todas as permissões, mesmo em
     cadastro antigo salvo sem esse papel ou com interruptor desligado. */
  const dono=ROLE_DEF[0];
  const resto=saved.filter(x=>x.id!=='proprietario');
  return [{id:dono.id,nome:dono.nome,perms:Object.assign({},dono.perms)},...resto];
}
function isProprietario(m){
  return !!(m&&(m.roleId==='proprietario'||m.papel==='Proprietária'||
    String(m.funcao||'').trim().toLowerCase()==='proprietário'));
}
/* Deixa a dona do sistema como Proprietário: quem está logada como
   proprietária na nuvem (ficha vinculada pelo uid ou, sem vínculo ainda,
   pelo e-mail único do login) ou, sem nuvem, quem já está marcada como
   Proprietária. Não adivinha por nome. Idempotente. */
function ensureProprietario(){
  if(!db||!Array.isArray(db.people))return false;
  if(typeof approvedActor==='function'&&approvedActor())return false;
  if(typeof approvedRevokedLogin==='function'&&approvedRevokedLogin())return false;
  let m=null;
  if(typeof CL!=='undefined'&&CL.on&&CL.owner){
    if(typeof mem==='function')m=mem();
    if(!m){
      const email=String((typeof NL_USER_EMAIL!=='undefined'&&NL_USER_EMAIL)||CL.email||'').trim().toLowerCase();
      const achou=email?db.people.filter(p=>String(p.email||'').trim().toLowerCase()===email):[];
      if(achou.length===1)m=achou[0];
    }
  }else if(!(typeof CL!=='undefined'&&CL.on)){
    m=db.people.find(p=>p.papel==='Proprietária')||null;
  }
  if(!m)return false;
  let changed=false;
  if(m.roleId!=='proprietario'){m.roleId='proprietario';changed=true}
  if(m.funcao!=='Proprietário'){m.funcao='Proprietário';changed=true}
  if(m.papel!=='Proprietária'){m.papel='Proprietária';changed=true}
  if(m.perms){delete m.perms;changed=true}
  const saved=db.look&&db.look.roles;
  if(Array.isArray(saved)&&saved.length){
    const norm=rolesList();
    if(JSON.stringify(saved)!==JSON.stringify(norm)){db.look.roles=norm;changed=true}
  }
  if(changed&&typeof save==='function')save();
  return changed;
}
function rolesSave(list){db.look=db.look||{};db.look.roles=list;save()}
function roleOf(m){
  const list=rolesList();
  if(isProprietario(m))return list[0];
  return list.find(x=>x.id===(m&&m.roleId))||list.find(x=>m&&x.nome.toLowerCase()===String(m.funcao||'').toLowerCase())||list.find(x=>x.id==='colaborador')||list[0];
}
function permActor(){
  if(typeof duMode==='function'&&duMode())return {nome:'Du',papel:'Convidado',perms:{}};
  /* Aprovado sem ficha vem antes da flag bruta de proprietária e da prévia:
     identidade própria, somente leitura, sem herdar papel de ninguém. */
  if(typeof approvedActor==='function'){const a=approvedActor();if(a)return a}
  if(typeof approvedRevokedLogin==='function'&&approvedRevokedLogin())
    return {nome:'',papel:'Sem acesso',readOnly:true,perms:{}};
  const pv=typeof prev==='function'?prev():null;
  if(pv)return pv;
  if(typeof CL!=='undefined'&&CL.on){
    if(CL.owner)return null; /* proprietária logada */
    const m=typeof mem==='function'?mem():null;
    if(m)return m;
    return {nome:'',papel:'Colaborador'};
  }
  return null; /* sem nuvem: uso local da proprietária */
}
function can(k){
  const a=permActor();
  if(a&&a.papel==='Convidado')return false;
  /* Somente leitura: só a lista de visualização vale, sem cair no papel
     colaborador (que liberava editar tarefas/projetos). */
  if(a&&a.readOnly)return !!(a.perms&&a.perms[k]);
  if(!a||isProprietario(a))return true;
  if(a.perms&&typeof a.perms[k]==='boolean')return a.perms[k];
  if(a.roleId){const r=roleOf(a);if(r&&r.perms&&typeof r.perms[k]==='boolean')return r.perms[k]}
  const leg=PERM_LEGACY[k],p=db.look&&db.look.perms&&db.look.perms.collab;
  if(leg&&p&&typeof p[leg]==='boolean')return p[leg];
  const r=roleOf(a);
  return !!(r&&r.perms&&r.perms[k]);
}
function projAtua(p){
  const me=typeof ME==='function'?ME():'';
  if(!me||!p)return false;
  return db.tasks.some(t=>t.pid===p.id&&t.resp===me)||db.hours.some(h=>h.pid===p.id&&h.pessoa===me);
}
function canView(v){
  if(typeof duMode==='function'&&duMode())return false;
  const actor=permActor();
  if(actor&&actor.papel==='Sem acesso')return false;
  if(actor&&actor.readOnly){
    /* Consulta sim; financeiro, CRM, orçamento de obra, fornecedores,
       configurações, espaço pessoal, freelas e ficha completa não. */
    return ['home','projects','project','agenda','tasks','clients','client','conv','pad','team','hours'].includes(v);
  }
  if(v==='member')return !actor||isProprietario(actor); /* cadastro completo: só proprietária */
  v=PERM_ALIAS[v]||v;
  if(isProprietario(actor))return true;
  if(OW()&&!actor)return true;
  const a=PERM_AREAS.find(x=>x[0]===v);
  if(a&&a[3]==='lock')return false;
  const map={fin:'finVer',orc:'comOportunidades',team:'equipeVer',agenda:'agendaVer',hours:'horasVer',clients:'clientesVer',conv:'conversasVer',pad:'padroesVer',forn:'fornecedoresVer',obq:'obraVer','proj:ac':'areaCliente'};
  if(v==='projects'||v==='project')return can('projVerTodos')||can('projAtua');
  if(map[v])return can(map[v]);
  if(v==='home')return true;
  if(!a)return false;
  const p=db.look&&db.look.perms&&db.look.perms.collab;
  if(p&&typeof p[v]==='boolean')return p[v];
  return !!a[2];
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
function canViewCollab(k,def){
  const p=db.look&&db.look.perms&&db.look.perms.collab;
  return p&&typeof p[k]==='boolean'?p[k]:!!def;
}
/* interruptores agrupados com contagem, como no exemplo dela */
let permDraft=null; /* {kind:'person'|'role',id,perms:{}} */
function permGroupsHtml(perms,onchange){
  return PERM_GROUPS.map(([g,items])=>{
    const on=items.filter(([k])=>perms[k]).length;
    return `<div class="pmg"><h4>${g} <span class="cnt">${on}/${items.length}</span></h4>${items.map(([k,l])=>`
      <label class="pmr"><span>${l}</span><input type="checkbox" class="swt" ${perms[k]?'checked':''} onchange="${onchange}('${k}',this.checked)" aria-label="${esc(l)}"></label>`).join('')}</div>`;
  }).join('');
}
function personPerms(m){
  if(isProprietario(m)){const all={};PERM_KEYS.forEach(k=>all[k]=true);return all}
  const base=Object.assign({},(roleOf(m)||{}).perms||{});
  return Object.assign(base,m.perms||{});
}
function permDraftStart(kind,id,perms){permDraft={kind,id,perms:Object.assign({},perms)};render()}
function permDraftSet(k,on){if(permDraft){permDraft.perms[k]=!!on;render()}}
function permDraftCancel(){permDraft=null;render()}
function permDraftSave(){
  if(!permDraft)return;
  const clean={};PERM_KEYS.forEach(k=>clean[k]=!!permDraft.perms[k]);
  if(permDraft.kind==='person'){
    const m=db.people.find(x=>x.id===permDraft.id);if(m)m.perms=clean;
  }else{
    const list=rolesList().map(r=>r.id===permDraft.id?Object.assign({},r,{perms:clean}):r);
    db.look=db.look||{};db.look.roles=list;
  }
  permDraft=null;save();render();toast('Permissões salvas.');
}
function personPermsHtml(m){
  /* análise etapa 1: sem interruptores no cadastro da equipe. A seleção
     fica só no padrão por papel, em Configurações. Personalização antiga
     (m.perms) não foi apagada e continua valendo em can(), até voltar ao papel. */
  const role=roleOf(m);
  const on=PERM_KEYS.filter(k=>personPerms(m)[k]).length;
  const dono=isProprietario(m);
  return `<div class="tcard">
    <h3 style="margin-top:0">Permissões</h3>
    <p class="more" style="margin:0 0 10px">Papel <b>${esc(role?role.nome:'Colaborador')}</b> · ${on}/${PERM_KEYS.length} permissões${dono?', todas, sem trava':(m.perms?' · com personalização antiga desta pessoa, ainda valendo':'')}. ${dono?'Proprietário não fica travado fora de nada.':'Os interruptores ficam no padrão de cada papel, em Configurações; aqui só se escolhe o papel (em Função).'}</p>
    <button class="btn ghost" onclick="cfs='eq';cfO.rp=true;nav('cfg2')">Abrir papéis e permissões</button>
    ${m.perms&&!dono?`<button class="lnk" onclick="const m=db.people.find(x=>x.id==='${m.id}');if(m){delete m.perms;save();render()}">Voltar às permissões do papel</button>`:''}
  </div>`;
}
function roleCreate(){
  const sel=document.getElementById('rolebase'),nm=document.getElementById('rolename');
  const nome=(nm&&nm.value||'').trim();if(!nome){toast('Dê um nome ao papel.');return}
  const base=rolesList().find(r=>r.id===(sel&&sel.value))||rolesList()[0];
  const list=rolesList().slice();
  list.push({id:'papel'+Date.now(),nome,perms:Object.assign({},base?base.perms:{})});
  rolesSave(list);render();toast('Papel criado a partir de '+(base?base.nome:'')+'.');
}
function roleRename(id,v){
  if(id==='proprietario'){render();return}
  v=(v||'').trim();if(!v){render();return}
  rolesSave(rolesList().map(r=>r.id===id?Object.assign({},r,{nome:v}):r));render();
}
function roleDel(id,btn){
  if(id==='proprietario'||id==='colaborador')return;
  if(!sure(btn,'role'+id))return;
  rolesSave(rolesList().filter(r=>r.id!==id));
  db.people.forEach(m=>{if(m.roleId===id)m.roleId='colaborador'});
  save();render();
}
function rolesHtml(){
  ensureProprietario();
  const list=rolesList();
  return `<p class="more" style="margin:0 0 12px">O papel define o que cada pessoa vê e faz. Crie um a partir de um papel parecido e ajuste só o que muda. É aqui, no padrão de cada papel, que ficam os interruptores; na ficha de cada pessoa só se escolhe o papel.</p>
  <div class="tctop" style="margin:0 0 14px;flex-wrap:wrap">
    <input id="rolename" class="ci" placeholder="Nome do novo papel (ex.: Arquiteto sênior)" style="flex:1;min-width:200px">
    <select id="rolebase" class="ci" aria-label="Criar a partir de">${list.map(r=>`<option value="${r.id}">a partir de ${esc(r.nome)}</option>`).join('')}</select>
    <button class="btn" onclick="roleCreate()">Criar um papel</button>
    <button class="btn ghost" onclick="nav('team')">Membros da equipe</button>
  </div>
  ${list.map(r=>{
    const editing=permDraft&&permDraft.kind==='role'&&permDraft.id===r.id;
    const perms=editing?permDraft.perms:Object.assign({},r.perms||{});
    const n=db.people.filter(m=>roleOf(m)&&roleOf(m).id===r.id).length;
    const on=PERM_KEYS.filter(k=>perms[k]).length;
    return `<div class="tcard" style="margin-bottom:12px">
      <div class="tctop" style="justify-content:space-between;margin:0">
        <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${r.id==='proprietario'
            ?`<b style="min-width:150px">${esc(r.nome)}</b>`
            :`<input class="ti" style="font-weight:700;width:auto;min-width:150px" value="${esc(r.nome)}" onchange="roleRename('${r.id}',this.value)" aria-label="Nome do papel">`}
          <span class="cnt">${n} pessoa${n===1?'':'s'} · ${on}/${PERM_KEYS.length} permissões${r.id==='proprietario'?' · todas, sem trava':''}</span></span>
        <span class="tools">${r.id==='proprietario'
          ?'<span class="chip">acesso total</span>'
          :(editing
          ?`<button class="btn ghost" onclick="permDraftCancel()">Cancelar</button><button class="btn" onclick="permDraftSave()">Salvar</button>`
          :`<button class="btn ghost" onclick="permDraftStart('role','${r.id}',Object.assign({},(rolesList().find(x=>x.id==='${r.id}')||{}).perms||{}))">Ver papéis e permissões</button>
            ${r.id!=='colaborador'?`<button class="btn ghost" onclick="roleDel('${r.id}',this)">Excluir papel</button>`:''}`)}</span>
      </div>
      ${editing?`<div style="margin-top:10px">${permGroupsHtml(perms,'permDraftSet')}</div>`:''}
    </div>`;
  }).join('')}
  <p class="more">Isso controla o que aparece na tela e as ações dentro do sistema. A proteção real no banco de dados continua sendo a do Supabase. Configurações, Meu espaço, Freelas e o cadastro completo da equipe são sempre só da proprietária.</p>`;
}
function permsHtml(){return rolesHtml()}
/* ===== editar clicando na própria linha (pessoa e cliente) =====
   Clicar na linha abre o campo ali mesmo, com Salvar e Cancelar.
   Enter salva, Esc cancela e volta o valor anterior. */
let inlEdit=null;
const inlIs=(coll,id,field)=>!!(inlEdit&&inlEdit.coll===coll&&inlEdit.id===id&&inlEdit.field===field);
function inlStart(coll,id,field){
  inlEdit={coll,id,field};render();
  setTimeout(()=>{const e=document.getElementById('inl-input');if(e){e.focus();if(e.select)e.select()}},0);
}
function inlCancel(){inlEdit=null;render()}
function inlSave(){
  if(!inlEdit)return;
  const e=document.getElementById('inl-input');
  if(!e){inlCancel();return}
  const coll=inlEdit.coll,id=inlEdit.id,field=inlEdit.field,v=e.value;
  const it=db[coll]&&db[coll].find(x=>x.id===id);
  if(!it){inlEdit=null;render();return}
  if(field==='nome'&&!String(v).trim()){toast('O nome não pode ficar vazio.');e.focus();return}
  inlEdit=null;
  if(coll==='people'&&field==='roleId'){
    const r=rolesList().find(x=>x.id===v);
    it.roleId=v;if(r)it.funcao=r.nome;
    it.papel=v==='proprietario'?'Proprietária':(it.papel==='Proprietária'?'':it.papel);
    if(v==='proprietario')delete it.perms;
    save();render();return;
  }
  if(typeof ed==='function')ed(coll,id,field,v);
  else{it[field]=v;save();render()}
}
function inlKey(ev){
  if(ev.key==='Enter'&&ev.target.tagName!=='TEXTAREA'){ev.preventDefault();inlSave()}
  else if(ev.key==='Escape'){ev.preventDefault();inlCancel()}
}
function inlRow(coll,id,label,field,display,value,type,options){
  if(!inlIs(coll,id,field)){
    return `<div class="row inl-row" role="button" tabindex="0" title="Clique para editar" onclick="inlStart('${coll}','${id}','${field}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();inlStart('${coll}','${id}','${field}')}"><span class="mu">${label}</span><b>${esc(display||'—')}${field==='tel'&&display?' '+waBtn(display):''}</b></div>`;
  }
  let control;
  if(options)control=`<select id="inl-input" class="ci" onkeydown="inlKey(event)" aria-label="${label}">${options}</select>`;
  else if(type==='area')control=`<textarea id="inl-input" class="ci tcs" style="min-height:70px" onkeydown="inlKey(event)" aria-label="${label}">${esc(value||'')}</textarea>`;
  else control=`<input id="inl-input" class="ci" type="${type||'text'}" value="${esc(value||'')}" onkeydown="inlKey(event)" aria-label="${label}">`;
  return `<div class="row inl-row editing"><span class="mu">${label}</span><span class="inl-edit">${control}<button class="btn" onclick="inlSave()">Salvar</button><button class="btn ghost" onclick="inlCancel()">Cancelar</button></span></div>`;
}
function inlTitleKey(ev){
  if(ev.key==='Enter'){ev.preventDefault();ev.target.blur()}
  else if(ev.key==='Escape'){ev.preventDefault();ev.target.textContent=ev.target.dataset.orig||'';ev.target.blur()}
}
function inlTitleBlur(el,coll,id){
  const v=el.textContent.trim();
  if(!v){el.textContent=el.dataset.orig||'';return}
  if(v!==(el.dataset.orig||''))ed(coll,id,'nome',v);
}
/* página da pessoa (só proprietária), como a ficha do cliente */
function vMember(){
  ensureProprietario();
  const actor=permActor();
  if(actor&&!isProprietario(actor)){view='team';return vTeam()}
  const m=db.people.find(x=>x.id===cur);
  if(!m){view='team';return vTeam()}
  if(CL.on)loadNames();
  const role=roleOf(m);
  const roleOpts=rolesList().map(r=>`<option value="${r.id}"${role&&r.id===role.id?' selected':''}>${esc(r.nome)}</option>`).join('');
  return `<div class="top" style="flex-direction:column;align-items:stretch">
    <div><button class="lnk" style="margin:0 0 10px" onclick="nav('team')">← Equipe</button></div>
    <div class="ttl-wrap"><h1 class="page-title" contenteditable="true" spellcheck="false" title="Clique para editar o nome" style="--len:${Math.max(1,(m.nome||'').length)}" onfocus="this.dataset.orig=this.textContent.trim()" onblur="inlTitleBlur(this,'people','${m.id}')" onkeydown="inlTitleKey(event)" aria-label="Nome da pessoa">${esc(m.nome)}</h1></div>
    <div class="tools">
      <button class="btn ghost" onclick="db.preview='${m.id}';save();nav('home')">Ver como ${esc(m.nome.split(' ')[0])}</button>
    </div></div>
  <p class="more" style="margin:0 0 14px">Clique numa linha para ajustar o dado ali mesmo.</p>
  <div class="vgr" style="align-items:start">
    <div class="tcard"><h3 style="margin-top:0">Informações</h3>
      ${inlRow('people',m.id,'Função','roleId',role?role.nome:m.funcao,role?role.id:'',null,roleOpts)}
      ${inlRow('people',m.id,'E-mail','email',m.email,m.email,'email')}
      ${inlRow('people',m.id,'WhatsApp','tel',m.tel,m.tel,'text')}
      ${inlRow('people',m.id,'Aniversário','aniv',m.aniv?fd(m.aniv):'',m.aniv,'date')}
      <h3>Salário / retirada e horas por mês</h3>${rhCell(m)}
      ${CL.on&&typeof inviteCardHtml==='function'?inviteCardHtml(m):''}
    </div>
    <div>${personPermsHtml(m)}</div>
  </div>`;
}

/* ================= etapas e status padrão editáveis ================= */
const ET_DEF=[['lev','Levantamento'],['est','Estudo preliminar'],['cri','Projeto criativo'],['exe','Projeto executivo'],['orc','Orçamentos'],['obr','Obra']];
const ST_DEF=['Não iniciada','Em andamento','Em revisão','Finalizada'];
var ST_DONE='Finalizada';
/* Projeto legal era etapa só do arquitetônico injetada por fora da lista
   padrão (pílula do template e ETAPAS_ARQ), por isso aparecia no template
   e não nas etapas padrão. Agora ela faz parte da lista padrão, marcada
   arq:1: aparece e reordena/renomeia nas configurações e no template, mas
   continua fora das etapas de interiores/projeto sem tipo (STG/GN).
   Etapa usada no template e fora da lista padrão entra do mesmo jeito,
   sem duplicar nem mexer nas tarefas; ao reordenar/renomear/adicionar, a
   lista completa (com ela) é gravada em db.look.etapas. */
function etapasAtuais(){
  const e=db.look&&db.look.etapas;
  const base=Array.isArray(e)&&e.length&&e.every(x=>x&&x.k&&x.n)?e:ET_DEF.map(x=>({k:x[0],n:x[1]}));
  const et=[],ks=new Set(),ns=new Set();
  base.forEach(x=>{
    const n=String(x.n).trim(),nl=n.toLowerCase();
    if(!n||ks.has(x.k)||ns.has(nl))return;
    ks.add(x.k);ns.add(nl);
    const it={k:x.k,n};
    if(x.arq||x.k==='leg')it.arq=1;
    et.push(it);
  });
  const nomeLeg=((db.look&&db.look.etapaLeg)||'Projeto legal').trim()||'Projeto legal';
  if(!et.some(x=>x.k==='leg'||x.n.toLowerCase()===nomeLeg.toLowerCase())){
    let i=et.findIndex(x=>x.k==='orc'||x.n.toLowerCase()==='orçamentos');
    if(i<0)i=et.findIndex(x=>x.k==='obr'||x.n.toLowerCase()==='obra');
    et.splice(i<0?et.length:i,0,{k:'leg',n:nomeLeg,arq:1});
    ks.add('leg');ns.add(nomeLeg.toLowerCase());
  }
  (db.tpl||[]).forEach(t=>{
    const n=String((t&&t.etapa)||'').trim(),nl=n.toLowerCase();
    if(!n||nl==='entregue'||ns.has(nl))return;
    let k='t'+nl.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    if(!k||k==='t')k='tpl-etapa';
    let kk=k,j=2;while(ks.has(kk))kk=k+'-'+(j++);
    const usos=(db.tpl||[]).filter(x=>String((x&&x.etapa)||'').trim().toLowerCase()===nl);
    const it={k:kk,n};
    if(usos.length&&usos.every(x=>x.tipo==='Arquitetônico'))it.arq=1;
    et.push(it);ks.add(kk);ns.add(nl);
  });
  return et;
}
function statusAtuais(){
  const s=db.look&&db.look.status;
  return Array.isArray(s)&&s.length&&s.every(x=>typeof x==='string'&&x.trim())?s.slice():ST_DEF.slice();
}
function syncEtSt(){
  const et=etapasAtuais(),st=statusAtuais();
  const comuns=et.filter(x=>!x.arq);
  STG.splice(0,STG.length,...comuns.map(x=>[x.k,x.n]));
  GN.splice(0,GN.length,...comuns.map(x=>x.n));
  ET.splice(0,ET.length,...comuns.map(x=>x.n),'Entregue');
  if(typeof ETAPAS_ARQ!=='undefined'){
    ETAPAS_ARQ.splice(0,ETAPAS_ARQ.length,...et.map(x=>[x.k,x.n]));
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
  (db.ckt||[]).forEach(t=>{if(t.etapa===old)t.etapa=nw});
  (db.projects||[]).forEach(p=>{if(p.ckl&&p.ckl[old]){p.ckl[nw]=(p.ckl[nw]||[]).concat(p.ckl[old]);delete p.ckl[old]}const nk='ck_'+nw,ok='ck_'+old;if(p[ok]&&!p[nk]){p[nk]=p[ok];delete p[ok]}});
  (db.pessoal||[]).forEach(x=>{if(x.gp)x.gp=nomeEtapaMigrado(x.gp,old,nw)});
  if(typeof TPL!=='undefined'&&TPL[old]){TPL[nw]=TPL[old];delete TPL[old]}
}
function renomearEtapa(k,v){
  v=(v||'').trim();const et=etapasAtuais(),it=et.find(x=>x.k===k);
  if(!it||!v||it.n===v){render();return}
  if(v.toLowerCase()==='entregue'||et.some(x=>x!==it&&x.n.toLowerCase()===v.toLowerCase())){toast('Já existe uma etapa com esse nome.');render();return}
  const old=it.n;it.n=v;
  db.look=db.look||{};db.look.etapas=et;
  if(it.k==='leg')db.look.etapaLeg=v;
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
function reordenarEtapa(k,alvoK){
  const et=etapasAtuais(),i=et.findIndex(x=>x.k===k),j=et.findIndex(x=>x.k===alvoK);
  if(i<0||j<0||i===j)return;
  const [it]=et.splice(i,1);et.splice(j,0,it);
  db.look=db.look||{};db.look.etapas=et;save();syncEtSt();render();
}
function etStHtml(){
  const et=etapasAtuais(),st=statusAtuais();
  return `<h4 class="qh">Etapas padrão do projeto</h4>
  <p class="more" style="margin:0 0 8px">Arraste pelo ⠿ para reordenar. A nova ordem vale para os próximos projetos e para as pílulas do template; os projetos existentes mantêm a ordem deles.</p>
  ${et.map(x=>`<div class="tctop" style="margin:0 0 6px" data-cfgdrag="etapa" data-cfgid="${x.k}"><span class="hd cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar para reordenar a etapa ${esc(x.n)}" title="Arrastar para reordenar" onpointerdown="cfgDrag(event,'etapa','${x.k}')" onkeydown="cfgDragKey(event,'etapa','${x.k}')">⠿</span><input class="ci" style="flex:1;min-width:180px" value="${esc(x.n)}" onchange="renomearEtapa('${x.k}',this.value)" aria-label="Nome da etapa">${x.arq?'<span class="chip" title="Etapa só dos projetos arquitetônicos: não entra nos de interiores">só arquitetônico</span>':''}</div>`).join('')}
  <div class="tctop"><input class="ci" style="flex:1;min-width:180px" placeholder="+ Nova etapa padrão (Enter)" onkeydown="if(event.key==='Enter')adicionarEtapa(this.value)"></div>
  <h4 class="qh" style="margin-top:18px">Status das tarefas</h4>
  ${st.map((x,i)=>`<div class="tctop" style="margin:0 0 6px"><span class="pill ${stc(x)}" style="margin:0">${esc(x)}</span><input class="ci" style="flex:1;min-width:180px" value="${esc(x)}" onchange="renomearStatus(${i},this.value)" aria-label="Nome do status">${x===ST_DONE?'<small class="mu">conclui a tarefa</small>':''}</div>`).join('')}
  <div class="tctop"><input class="ci" style="flex:1;min-width:180px" placeholder="+ Novo status (Enter)" onkeydown="if(event.key==='Enter')adicionarStatus(this.value)"></div>
  <p class="more" style="margin-top:10px">Renomear atualiza projetos, tarefas, horas e o template que usam o nome antigo, sem orfanar nada. Etapa ou status novo entra nos próximos projetos e nas listas de escolha; os projetos existentes mantêm as etapas deles (dá para ajustar dentro de cada projeto). Excluir padrão não é oferecido de propósito, para não quebrar o que já existe.</p>`;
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
  return `<div class="corp" id="corp-${def.k}">
    <div class="corsv" id="corsv-${def.k}" style="background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${puro})"
      onpointerdown="cpDrag(event,'${def.k}')">
      <i id="cordot-${def.k}" style="left:${s*100}%;top:${(1-v)*100}%"></i></div>
    <input class="corhue" id="corhue-${def.k}" type="range" min="0" max="360" value="${Math.round(h)}" aria-label="Matiz"
      oninput="cpHue('${def.k}',this.value)" onchange="cpCommit('${def.k}')">
    <div class="tctop" style="margin:0"><span class="mu">HEX</span>
      <input class="ci" id="corhex-${def.k}" style="width:110px;text-transform:uppercase" value="${def.v.toUpperCase()}" maxlength="7" aria-label="Código hex"
        onchange="cpHex('${def.k}',this.value)">
      ${window.EyeDropper?`<button class="btn ghost" onclick="cpPick('${def.k}')" title="Conta-gotas">Conta-gotas</button>`:''}
      <button class="btn ghost" onclick="corOpen='';render()">Fechar</button></div></div>`;
}
const cpCur={};
function cpPreview(k,hex){
  cpCur[k]=hex;
  const hexEl=document.getElementById('corhex-'+k);if(hexEl)hexEl.value=hex.toUpperCase();
  const sw=document.getElementById('corsw-'+k);if(sw)sw.style.background=hex;
  const tx=document.getElementById('corv-'+k);if(tx)tx.textContent=hex.toUpperCase();
}
function cpDrag(ev,k){
  ev.preventDefault();
  const box=ev.currentTarget,def=coresDef().find(x=>x.k===k);
  let [h]=hsvDe(cpCur[k]||def.v);
  const move=e=>{
    const r=box.getBoundingClientRect();
    const s=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
    const v=1-Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));
    const dot=document.getElementById('cordot-'+k);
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
  const box=document.getElementById('corsv-'+k);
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
  const card=d=>`<div class="corc${corOpen===d.k?' open':''}">
    <button class="corh" onclick="corOpen=corOpen==='${d.k}'?'':'${d.k}';render()" aria-label="Escolher cor: ${d.n}">
      <i id="corsw-${d.k}" style="background:${d.v}"></i>
      <span><b>${d.n}</b><small>${d.d}</small></span>
      <em id="corv-${d.k}">${d.v.toUpperCase()}</em></button>
    ${corOpen===d.k?cpHtml(d):''}</div>`;
  const pg=lay('pg'),fr=lay('fr');
  const modo=(k,L,l)=>`<div class="tctop" style="margin:0 0 6px"><span style="width:150px">${l}</span>
    <button class="btn ghost${L.m==='solid'?' on':''}" onclick="laySet('${k}','m','solid')">Cor sólida</button>
    <button class="btn ghost${L.m==='blot'?' on':''}" onclick="laySet('${k}','m','blot')">Degradê manchado</button></div>`;
  return `<p class="more" style="margin-bottom:12px">Todas as cores do sistema num lugar só. Clique num card para abrir o seletor. A mudança salva e aplica na hora. No modo escuro as cores são ajustadas automaticamente.</p>
  <div class="corg">${defs.map(card).join('')}</div>
  <div class="corbar" aria-hidden="true">${defs.map(d=>`<i style="background:${d.v}"></i>`).join('')}</div>
  <div class="tctop"><button class="btn ghost" onclick="coresReset()">Voltar ao padrão</button></div>
  <h4 class="qh" style="margin-top:18px">Degradê ou cor sólida</h4>
  ${modo('fr',fr,'Menu lateral')}${modo('pg',pg,'Fundo da página')}`; /* análise etapa 1: sem paletas prontas nem sugestão de complementares; as cores seguem personalizáveis acima */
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
let _favSrc=null;
function atualizaFavicon(src){
  /* favicon logo 1 (29/12/2026): logo reduzida enviada nas configurações
     vira o ícone da aba, branca sem fundo na aba escura e marrom na clara.
     Sem logo reduzida, vale o NL estático dos arquivos icons/favicon*.png. */
  if(src===_favSrc)return;_favSrc=src;
  const escuro=document.getElementById('favicon-dark'),claro=document.getElementById('favicon-light');
  if(!escuro||!claro)return;
  if(!src){escuro.href='icons/favicon.png?v=2';claro.href='icons/favicon-claro.png?v=2';return}
  const im=new Image();
  im.onload=()=>{
    if(_favSrc!==src)return;
    try{
      const S=256,cv=document.createElement('canvas');cv.width=S;cv.height=S;
      const ctx=cv.getContext('2d'),sc=Math.min(S/im.width,S/im.height);
      ctx.drawImage(im,(S-im.width*sc)/2,(S-im.height*sc)/2,im.width*sc,im.height*sc);
      const d=ctx.getImageData(0,0,S,S),px=d.data;
      let temTransparencia=false;
      for(let i=3;i<px.length;i+=4)if(px[i]<250){temTransparencia=true;break}
      const fundo=[px[0],px[1],px[2]];
      const mascara=new Uint8ClampedArray(S*S);
      for(let i=0,j=0;i<px.length;i+=4,j++){
        if(temTransparencia)mascara[j]=px[i+3];
        else{
          const dist=Math.abs(px[i]-fundo[0])+Math.abs(px[i+1]-fundo[1])+Math.abs(px[i+2]-fundo[2]);
          mascara[j]=Math.max(0,Math.min(255,(dist-30)*3));
        }
      }
      const pinta=(r,g,b)=>{
        const c2=document.createElement('canvas');c2.width=S;c2.height=S;
        const x2=c2.getContext('2d'),im2=x2.createImageData(S,S);
        for(let i=0,j=0;i<im2.data.length;i+=4,j++){im2.data[i]=r;im2.data[i+1]=g;im2.data[i+2]=b;im2.data[i+3]=mascara[j]}
        x2.putImageData(im2,0,0);return c2.toDataURL('image/png');
      };
      escuro.href=pinta(255,255,255);
      claro.href=pinta(129,93,70);
    }catch(e){/* mantém o favicon estático */}
  };
  im.src=src;
}
function aplicaLogoMini(){
  const c=db.look||{};
  atualizaFavicon(c.logoMini||'');
  const el=document.querySelector('aside .mono');if(!el)return;
  const src=c.logoMini||c.logo||'';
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
const ntImgHtml=src=>`<p class="nt-img" contenteditable="false"><img src="${esc(src)}" alt=""><button type="button" class="nt-img-x" title="Excluir imagem" aria-label="Excluir imagem">×</button></p><p><br></p>`;
async function ntImgFile(id,f){
  if(!f||!/^image\//.test(f.type||''))return;
  toast('Enviando imagem…');
  try{
    const src=await imgUp(f); /* NL_UPLOAD existente, com fallback embutido */
    ntInsert(id,ntImgHtml(src));
  }catch(e){toast('Não foi possível ler essa imagem.')}
}
async function ntImg(input,id){
  const f=input.files&&input.files[0];input.value='';
  ntImgFile(id,f);
}
/* colar imagem em qualquer pagina livre de escrever (30/12/2026):
   Ctrl+V dentro do editor; a imagem
   entra no cursor, salva junto do texto e exclui pelo x nela */
function ntPaste(ev,id){
  const items=(ev.clipboardData&&ev.clipboardData.items)||[];
  const files=[...items].filter(i=>/^image\//.test(i.type||'')).map(i=>i.getAsFile()).filter(Boolean);
  if(!files.length)return; /* texto colado segue o caminho normal */
  ev.preventDefault();
  files.reduce((pr,f)=>pr.then(()=>ntImgFile(id,f)),Promise.resolve());
}
document.addEventListener('click',e=>{
  const x=e.target&&e.target.closest?e.target.closest('.nt-img-x'):null;
  if(!x)return;
  e.preventDefault();e.stopPropagation();
  const fig=x.closest('.nt-img'),root=fig&&fig.closest('.nt');
  if(fig)fig.remove();
  if(root)ntFire(root);
});
function ntClick6(ev,id){
  const a=ev.target&&ev.target.closest?ev.target.closest('a.nt-bm,a[href]'):null;
  if(a&&/^https?:\/\//i.test(a.href||'')){ev.preventDefault();window.open(a.href,'_blank','noopener,noreferrer');return}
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
  let conteudo=cleanHtml(html||'')||'<p><br></p>';
  /* imagem antiga, sem o x de excluir, ganha um ao abrir */
  conteudo=conteudo.replace(/<p class="nt-img"(?: contenteditable="false")?>(<img[^>]*>)<\/p>/g,'<p class="nt-img" contenteditable="false">$1<button type="button" class="nt-img-x" title="Excluir imagem" aria-label="Excluir imagem">×</button></p>');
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
      onclick="ntClick6(event,'${id}')" onpaste="ntPaste(event,'${id}')" ondragover="event.preventDefault()" ondrop="ntDrop(event,'${id}')">${conteudo}</div>
    <div class="ntmenu" hidden></div>
  </div></div>`;
}
/* notas do projeto, diário e anotações de checklist passam pelo editor novo */
function ntHtml(p,fld,title){
  fld=fld||'notas';
  return `<h2>${title||'Bloco de notas'}</h2>${ntEditor('nt',p[fld],`ntSave('${p.id}','${fld}')`)}
  <p class="more" style="margin-top:8px">Salva sozinho enquanto você escreve. Ctrl+V cola imagem na página; o × na imagem exclui. Passe o mouse na lateral da linha para arrastar, duplicar ou colorir. Para marcar um item do checklist, clique na bolinha.</p>`;
}

syncEtSt();
