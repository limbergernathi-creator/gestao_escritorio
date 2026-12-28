/* financeiro.js - Financeiro, compras, fornecedores e conversas. Trecho movido do index.html original, sem mudança de lógica. */
const fsum=l=>l.reduce((a,f)=>a+Number(f.valor||0),0);
const fsit=(f,h)=>f.pago?'Pago':!f.data?'—':f.data<h?'Vencido':f.data===h?'Vence hoje':'A vencer';
function genFixas(){let ch=0;const cm0=iso(new Date()).slice(0,7),nx=x=>{const [y,m]=x.split('-').map(Number);return iso(new Date(y,m,1)).slice(0,7)};
(db.fixas||[]).forEach(f=>{if(f.ger===cm0)return;if(f.pausada){f.ger=cm0;ch++;return}if(!Number(f.valor))return;
let st=(f.ini||cm0+'-01').slice(0,7);if(f.ger&&nx(f.ger)>st)st=nx(f.ger);if(st>cm0)return;let [y,m]=st.split('-').map(Number);
for(let g=0;g<240;g++){const ym=y+'-'+String(m).padStart(2,'0');if(ym>cm0)break;const id='fx'+f.id+ym;if(!db.fin.some(x=>x.id===id)){const d=Math.min(Math.max(1,Number(f.dia)||1),new Date(y,m,0).getDate());db.fin.push({id,desc:f.desc,pid:'',cid:'',tipo:'Custo',valor:Number(f.valor),data:ym+'-'+String(d).padStart(2,'0'),forma:f.forma||'',cat:f.cat||'',conta:f.conta||'',pago:false,fx:f.id})}if(++m>12){m=1;y++}}
f.ger=cm0;ch++});if(ch)save()}
function fxToggle(id){const f=db.fixas.find(x=>x.id===id);if(!f)return;f.pausada=!f.pausada;if(!f.pausada){const d=new Date();f.ger=iso(new Date(d.getFullYear(),d.getMonth()-1,1)).slice(0,7)}save();render()}
/* etapa 3: financeiro unificado - anos e meses em botoes pilula, visao geral ao lado dos meses,
   sem texto explicativo, titulo = mes visualizado na cor de destaque (exemplo do Notion) */
function finShift(n){const d=new Date(+lyr,+lmo-1+n,1);lyr=String(d.getFullYear());lmo=String(d.getMonth()+1).padStart(2,'0');fm=lyr+'-'+lmo;fgt='lan';render()}
function vFin(){if(fgt==='rec'||fgt==='des')fgt='lan';if(!['vg','lan','fix'].includes(fgt))fgt='lan';
const hoje=iso(new Date()),ys=lYears();if(!ys.includes(lyr))lyr=String(new Date().getFullYear());
if(lmo==='all'||!/^\d{2}$/.test(lmo))lmo=String(new Date().getMonth()+1).padStart(2,'0');
fm=lyr+'-'+lmo;
const lb=MESES[+lmo-1].toLowerCase()+' de '+lyr,atual=fm===hoje.slice(0,7);
const btns=`<div class="tools"><button class="btn" onclick="openF('fin','',{tipo:'Parcela'})">+ Nova receita</button><button class="btn ghost" onclick="openF('fin','',{tipo:'Custo'})">+ Nova despesa</button></div>`;
const pill=(on,click,lab,extra)=>`<button class="fin-pill${on?' on':''}"${extra||''} onclick="${click}">${lab}</button>`;
const bar=`<div class="fin-bar" role="navigation" aria-label="Ano e mês">${yearPill(false)}<span class="fin-sep"></span>${pill(fgt==='vg',"fgt='vg';render()",'Visão geral')}<span class="fin-sep"></span>${monthPills(fgt==='lan',"fgt='lan';")}<span class="fin-sep"></span>${pill(fgt==='fix',"fgt='fix';render()",'Despesas fixas')}</div>`;
let head='',b='';
if(fgt==='vg'){head=`<div class="fin-head"><h2 class="fin-mes">Visão geral de ${lyr}</h2>${btns}</div>`;b=ovView(OFF,null,'',true)}
else if(fgt==='lan'){head=`<div class="fin-head"><h2 class="fin-mes">${MESES[+lmo-1]} ${lyr}${atual?' <span class="fin-atual">atual</span>':''}</h2><div class="tools"><button class="btn ghost" onclick="finShift(-1)">\u2190 Anterior</button><button class="btn ghost" onclick="finShift(1)">Próximo \u2192</button></div></div>`;b=lancView(OFF,true)}
else{const eq=db.people.slice(),fx=(db.fixas||[]).slice(),tot=fxTot()+salTot();
b=`<h2 style="margin-bottom:2px">Despesas fixas de ${lb}: ${brl(tot)}</h2><p class="more" style="margin-bottom:6px">O que o escritório paga todo mês. Cada conta fixa cria sozinha um lançamento em Despesas no mês. Para mudar o valor de um mês, edite o lançamento em Despesas; para mudar dali em diante, edite a conta fixa.</p><p class="more" style="margin-bottom:14px">É este total que forma o custo da hora do escritório. <button class="lnk" style="margin:0" onclick="ot='base';nav('orc')">Ver o custo da hora</button></p>
<div class="tcard"><h3>Equipe de salário fixo (de Equipe) <span class="cnt">${brl(salTot())}</span></h3>${eq.map(p=>{const r=rhItem(p.id)||{};return `<div class="row"><span>${bub(p.nome)} ${esc(p.nome)}</span><span>${(typeof can==='function'&&!can('finSalarios'))?'<span class="mu">salário oculto pelo seu papel</span>':Number(r.salario)>0?brl(r.salario):'<span class="mu">ainda sem salário em Equipe</span> <button class="lnk" onclick="nav(\'team\')">Cadastrar</button>'}</span></div>`}).join('')||'<p class="empty" style="padding:4px 0">Cadastre salário (ou retirada) e horas por mês de cada pessoa na aba Equipe.</p>'}</div>
<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><h3 style="margin:0">Contas fixas (lançamentos recorrentes) <span class="cnt">${brl(fxTot())}</span></h3><button class="btn" onclick="openF('fixas')">+ Nova despesa fixa</button></div>${fx.map(f=>`<div class="row"><span>${esc(f.desc)}${f.pausada?' <span class="chip">pausada</span>':''}<small>todo dia ${esc(f.dia||1)}${f.forma?' · '+esc(f.forma):''}${f.cat?' · '+esc(f.cat):''}</small></span></span><span><b>${brl(f.valor)}</b> <button class="btn ghost" onclick="openF('fixas','${f.id}')">Editar</button> <button class="btn ghost" onclick="fxToggle('${f.id}')">${f.pausada?'Reativar':'Pausar'}</button></span></div>`).join('')||'<p class="empty" style="padding:4px 0">Nenhuma conta fixa ainda. Lance o aluguel, os softwares e o contador.</p>'}</div>`}
return `<h1>Financeiro</h1>${bar}${head}${b}`}
/* ---- orçamento aprovado ---- */
function oApprove(o){const k=calcO(o);let c=db.clients.find(x=>x.id===o.cid),nc=false,np=false;
if(!c){c={id:uid(),nome:(o.cn||'').trim()||o.nome,tel:'',email:'',origem:'',cidade:'',status:'Cliente ativo',obs:''};db.clients.push(c);o.cid=c.id;nc=true}else if(c.status!=='Concluído')c.status='Cliente ativo';
let p=db.projects.find(x=>x.id===o.pid);
if(!p){p={id:uid(),nome:(o.pn||'').trim()||o.nome,cid:c.id,tipo:'',cidade:c.cidade||'',endereco:'',metragem:o.area||'',valor:0,etapa:GN[0],contrato:iso(new Date()),obs:'',cr:{}};if(typeof syncProjTipos==='function')syncProjTipos(p,o.tipo?[o.tipo]:[]);db.projects.push(p);if(typeof applyEtapasTipo==='function')applyEtapasTipo(p);o.pid=p.id;np=true}
p.valor=Math.round(k.fin*100)/100;if(!p.cid)p.cid=c.id;const he={};o.acts.forEach(a=>{he[a.etapa]=Math.round(((he[a.etapa]||0)+Number(a.h||0)*k.cx)*100)/100});p.hetapa=he;
if(np)addTpl(p.id);o.aprov=true;save();toast('Orçamento aprovado: '+(nc?'cliente criado, ':'')+(np?'projeto criado, ':'projeto atualizado, ')+'horas previstas por etapa lançadas.')}

let fcat='*';
/* Categorias de fornecedores editaveis (27/12/2026): lista guardada em
   db.look.fornCats; sem lista salva vale o padrao CATF mais qualquer
   categoria ja usada num fornecedor. Renomear troca nos fornecedores;
   excluir so categoria vazia, ninguem some. */
function fornCats(){const l=(db.look||{}).fornCats;const base=Array.isArray(l)&&l.length?l.slice():CATF.slice();(db.forn||[]).forEach(f=>{const c=(f.cat||'Outros').trim()||'Outros';if(!base.includes(c))base.push(c)});return base}
function fornCatsSave(l){db.look=db.look||{};db.look.fornCats=l;save();render()}
function fornCatAdd(){const v=prompt('Nome da nova categoria de fornecedores:');if(v===null)return;const t=v.trim();if(!t)return;const l=fornCats();if(l.some(c=>c.toLowerCase()===t.toLowerCase())){toast('Essa categoria já existe.');fcat=l.find(c=>c.toLowerCase()===t.toLowerCase());render();return}l.push(t);fcat=t;fornCatsSave(l);toast('Categoria '+t+' criada.')}
function fornCatRename(cat){const v=prompt('Novo nome da categoria:',cat);if(v===null)return;const t=v.trim();if(!t||t===cat)return;const l=fornCats();if(l.some(c=>c!==cat&&c.toLowerCase()===t.toLowerCase())){toast('Já existe uma categoria com esse nome.');return}let n=0;(db.forn||[]).forEach(f=>{if((f.cat||'Outros')===cat){f.cat=t;n++}});if(fcat===cat)fcat=t;fornCatsSave(l.map(c=>c===cat?t:c));toast('Categoria renomeada para '+t+(n?' em '+n+' fornecedor'+(n===1?'':'es'):'')+'.')}
function fornCatDel(cat,btn){const n=(db.forn||[]).filter(f=>(f.cat||'Outros')===cat).length;if(n){toast('A categoria '+cat+' tem '+n+' fornecedor'+(n===1?'':'es')+'. Mova ou exclua os fornecedores antes de excluir a categoria.');return}if(btn&&typeof sure==='function'&&!sure(btn,'forncat'+cat,'Excluir categoria '+cat+'?'))return;const l=fornCats().filter(c=>c!==cat);if(fcat===cat)fcat=l[0]||'*';fornCatsSave(l);toast('Categoria '+cat+' excluída.')}
S.forn={t:'fornecedor',f:[['nome','Nome','text'],['cat','Categoria','sel',CATF],['contato','Pessoa de contato','text'],['tel','WhatsApp','text'],['email','E-mail','email'],['site','Site / Instagram','text'],['cidade','Cidade','text'],['obs','Observações','area']]};
const fname=id=>{if(id&&String(id).indexOf('av:')===0){for(const p of db.projects){const av=(p.cpAvulsos||[]).find(x=>x.id===String(id).slice(3));if(av)return av.nome}return 'Fornecedor removido'}const f=db.forn.find(x=>x.id===id);return f?f.nome:(id||'')};
const CPS=['Em aberto','Aprovado','Pago'];
const cpTot=x=>{const q=x.esc>=0&&x.q[x.esc];return q?Number(q.v||0)*Number(x.qtd||0):0};
const cpSum=(l,st)=>l.filter(x=>!st||x.status===st).reduce((a,x)=>a+cpTot(x),0);
const cpNew=(pid,cat,o)=>Object.assign({id:uid(),pid,cat:cat||'Mobiliário',amb:'',link:'',item:'',spec:'',und:'un',qtd:1,obs:'',prio:'Média',status:'Em aberto',q:[{f:'',v:''},{f:'',v:''},{f:'',v:''}],esc:-1},o||{});
function cpAdd(pid,cat){const x=cpNew(pid,cat);db.compras.push(x);cpf=x.cat;save();render();cpOpen(x.id)}
function cpSet(id,f,v){const x=db.compras.find(y=>y.id===id);if(!x)return;x[f]=f==='qtd'?(Number(v)||0):v;
if(f==='status'&&v!=='Em aberto'&&x.esc<0)toast('Escolha o fornecedor na linha para o valor entrar em Pagamentos.');
/* status Pago no item reflete no pedido do fornecedor (e vice-versa) */
if(f==='status'&&typeof fpPedidoPagoItem==='function')fpPedidoPagoItem(x,v);
save();render()}
/* Editar direto na linha da lista (27/12/2026): nome, especificacao,
   unidade, quantidade, observacao e prioridade sem abrir o item.
   O dialogo (botao discreto na linha) fica so pra comparar os 3
   orcamentos, foto, link e salvar na base. */
function cpInline(id,f,v){const x=db.compras.find(y=>y.id===id);if(!x)return;x[f]=f==='qtd'?(Number(v)||0):v;if(f==='item'||f==='spec')bsSyncDeCompra(x);save();render()}
/* Especificacao com quebra de linha (27/12/2026): na linha da lista
   e na linha nova, Shift+Enter quebra a linha e Enter continua
   salvando (item existente) ou criando (linha nova). A quebra fica
   guardada no texto e aparece na linha, na edicao do item (que ja
   era textarea), na base e no PDF pra lojas. */
const cpSpecLinhas=v=>Math.max(1,String(v||'').split('\n').length);
function cpSpecCresce(el){el.rows=cpSpecLinhas(el.value);el.style.height='auto';el.style.height=el.scrollHeight+'px'}
function cpSpecTecla(ev,el,id){if(ev.key!=='Enter'||ev.shiftKey)return;ev.preventDefault();cpInline(id,'spec',el.value)}
function cpSpecNovaTecla(ev,el,pid,cat,amb,si){if(ev.key!=='Enter'||ev.shiftKey)return;ev.preventDefault();cpNewLine(pid,cat,amb,el,si)}
function cpSpecBaseTecla(ev,el){if(ev.key!=='Enter'||ev.shiftKey)return;ev.preventDefault();el.blur()}
const cpQesc=x=>(x.esc>=0&&x.q&&x.q[x.esc])||null;
/* Fornecedor com busca conforme digita (27/12/2026): nao mostra a
   lista inteira de cadastrados, so os que batem com o texto (max 8).
   Enter sem correspondencia exata cria o fornecedor so neste projeto
   (nao entra no cadastro geral), igual na linha e na edicao do item. */
const cpNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
function cpFornTodos(pid){const p=db.projects.find(z=>z.id===pid)||{};return [...db.forn.map(x=>({id:x.id,nome:x.nome})),...(p.cpAvulsos||[]).map(av=>({id:'av:'+av.id,nome:av.nome}))]}
function cpFornBusca(pid,termo,lim){const t=cpNorm(termo);if(!t)return[];return cpFornTodos(pid).filter(x=>cpNorm(x.nome).includes(t)).sort((a,b)=>(cpNorm(a.nome).startsWith(t)?0:1)-(cpNorm(b.nome).startsWith(t)?0:1)||a.nome.localeCompare(b.nome)).slice(0,lim||8)}
function cpFornCriar(pid,nome){nome=String(nome||'').trim();if(!nome)return'';const ex=cpFornTodos(pid).find(x=>cpNorm(x.nome)===cpNorm(nome));if(ex)return ex.id;const p=db.projects.find(z=>z.id===pid);if(!p)return'';p.cpAvulsos=p.cpAvulsos||[];const av={id:uid(),nome};p.cpAvulsos.push(av);return 'av:'+av.id}
/* Base de itens com link, fornecedor e menor valor (27/12/2026):
   a base guarda link, nome do fornecedor do menor valor, o id dele
   quando e cadastrado geral (loja de internet fica so pelo nome) e
   o menor valor mais recente cadastrado nas listas de compras.
   Ao puxar o item pra outro projeto, o orcamento 1 ja vem
   preenchido com esse fornecedor e valor, escolhido, e o link vem
   junto. Valor mudado depois numa lista atualiza a base pro menor
   daquela lista (a mais recente), sem apagar o link. */
function bsFindBase(x){if(!x||!(x.item||'').trim())return null;const ni=cpNorm(x.item),nc=cpNorm(x.cat),ns=cpNorm(x.spec);
let r=db.base.filter(b=>cpNorm(b.item)===ni&&cpNorm(b.cat)===nc&&cpNorm(b.spec)===ns);
if(r.length===1)return r[0];
r=db.base.filter(b=>cpNorm(b.item)===ni&&cpNorm(b.spec)===ns);
if(r.length===1)return r[0];
r=db.base.filter(b=>cpNorm(b.item)===ni&&cpNorm(b.cat)===nc);
return r.length===1?r[0]:null}
function bsMenor(x){const qs=(x.q||[]).map((q,i)=>({q,i})).filter(z=>z.q&&Number(z.q.v)>0);
if(!qs.length)return null;
qs.sort((a,b)=>Number(a.q.v)-Number(b.q.v)||((b.i===x.esc)-(a.i===x.esc)));
return qs[0].q}
function bsGravaDeCompra(b,x){let ch=false;const m=bsMenor(x);
if(m){const nome=m.f?fname(m.f):'',fid=m.f&&String(m.f).indexOf('av:')!==0?m.f:'';
if(b.fornNome!==nome||b.fornId!==fid||Number(b.valor)!==Number(m.v)){b.fornNome=nome;b.fornId=fid;b.valor=Number(m.v);ch=true}
b.valorEm=Date.now()}
if((x.link||'').trim()&&b.link!==(x.link||'').trim()){b.link=(x.link||'').trim();ch=true}
return ch}
function bsSyncDeCompra(x){const b=bsFindBase(x);if(b)bsGravaDeCompra(b,x);return b}
/* Item que ja estava na base antes desta funcao: busca nas listas o
   menor valor mais recente (ultimo item correspondente na ordem das
   listas) e o link, uma vez so. Depois quem manda e a mudanca na
   lista ou a edicao manual na base, sem sobrescrever por tras. */
function bsBackfill(){let ch=false;(db.base||[]).forEach(b=>{if(b.valorEm)return;
let achou=false;(db.compras||[]).forEach(x=>{if(bsFindBase(x)===b){if(bsGravaDeCompra(b,x))ch=true;achou=true}});
if(achou&&!b.valorEm){b.valorEm=Date.now();ch=true}});
if(ch)save();return ch}
function bsFornIdParaProjeto(b,pid){if(b.fornId&&db.forn.some(f=>f.id===b.fornId))return b.fornId;
if((b.fornNome||'').trim())return cpFornCriar(pid,b.fornNome.trim());
return ''}
function bsAplicaNaCompra(x,b){x.baseId=b.id;if(b.link)x.link=b.link;
if(Number(b.valor)>0){x.q=[{f:bsFornIdParaProjeto(b,x.pid),v:Number(b.valor)},{f:'',v:''},{f:'',v:''}];x.esc=0}
return x}
/* Atualizar a base a partir da lista (27/12/2026): item puxado da
   base guarda a origem (baseId). Se ela alterar os dados na lista,
   aparece o botao discreto atualizar na base; nada e sobrescrito
   na base sem ela clicar. O menor valor continua atualizando
   sozinho, como pedido antes. */
function bsBaseDoItem(x){if(!x)return null;
if(x.baseId){const b=db.base.find(z=>z.id===x.baseId);if(b)return b}
return bsFindBase(x)}
function bsDifereDaBase(x,b){b=b||bsBaseDoItem(x);if(!b)return false;
const t=v=>String(v||'').trim();
if(t(x.cat)!==t(b.cat)||t(x.item)!==t(b.item)||t(x.spec)!==t(b.spec)||t(x.und)!==t(b.und)||t(x.obs)!==t(b.obs)||(x.prio||'Média')!==(b.prio||'Média')||t(x.img)!==t(b.img))return true;
if(x.baseId&&t(x.link)!==t(b.link))return true;
const m=bsMenor(x);
if(m&&(Number(m.v)!==Number(b.valor)||(m.f?fname(m.f):'')!==(b.fornNome||'')))return true;
return false}
function bsAtualizarNaBase(id,fechar){const x=db.compras.find(y=>y.id===id);if(!x)return;
const b=bsBaseDoItem(x);if(!b){cpBase(id);return}
Object.assign(b,{cat:x.cat,item:x.item,spec:x.spec,und:x.und,obs:x.obs,prio:x.prio||'Média',img:x.img||'',link:(x.link||'').trim()});
bsGravaDeCompra(b,x);x.baseId=b.id;save();
if(fechar&&typeof $==='function')$('#dlg').close();
render();toast('Base atualizada a partir da lista.')}
function bsEd(id,f,v){const b=db.base.find(y=>y.id===id);if(!b)return;
if(f==='link')b.link=String(v||'').trim();
else if(f==='fornNome'){b.fornNome=String(v||'').trim();const cad=db.forn.find(x=>cpNorm(x.nome)===cpNorm(b.fornNome));b.fornId=cad?cad.id:'';b.valorEm=Date.now()}
else if(f==='valor'){b.valor=v===''?'':(Number(v)||0);b.valorEm=Date.now()}
save();render()}
function cpFornBox(pid,fid,o){o=o||{};const nome=fid?fname(fid):'';return `<span class="cpfbox" data-pid="${pid}" data-nome="${esc(nome)}"${o.item?` data-item="${o.item}"`:''}>${o.idx!=null?`<input type="hidden" name="f${o.idx}" value="${esc(fid||'')}">`:''}<input class="cpi2 cpf-in" value="${esc(nome)}" placeholder="${esc(o.ph||'Buscar fornecedor…')}" autocomplete="off" aria-label="Fornecedor" title="Digita pra buscar. Se não existir, Enter cria só neste projeto." oninput="cpFornDigita(this)" onkeydown="cpFornTecla(event,this)" onblur="cpFornBlur(this)"><span class="cpf-list" hidden></span></span>`}
function cpFornFecha(inp){const l=inp.closest('.cpfbox').querySelector('.cpf-list');l.hidden=true;l.innerHTML='';inp.removeAttribute('data-hl')}
function cpFornDigita(inp){const box=inp.closest('.cpfbox'),l=box.querySelector('.cpf-list'),termo=inp.value.trim();
if(!cpNorm(termo)){cpFornFecha(inp);return}
const res=cpFornBusca(box.dataset.pid,termo),ex=res.some(x=>cpNorm(x.nome)===cpNorm(termo));
l.innerHTML=res.map((x,i)=>`<button type="button" class="cpf-opt" data-i="${i}" data-fid="${esc(x.id)}" data-nome="${esc(x.nome)}" onmousedown="event.preventDefault();cpFornEscolhe(this)">${esc(x.nome)}</button>`).join('')+(ex?'':`<button type="button" class="cpf-opt cpf-new" data-i="${res.length}" onmousedown="event.preventDefault();cpFornCria(this)">+ Criar “${esc(termo)}” só neste projeto</button>`);
const r=inp.getBoundingClientRect();l.style.left=r.left+'px';l.style.top=(r.bottom+4)+'px';l.style.width=Math.max(r.width,230)+'px';l.hidden=false;inp.removeAttribute('data-hl')}
function cpFornAplica(box,fid,nome){const inp=box.querySelector('.cpf-in');inp.value=nome||'';box.dataset.nome=nome||'';cpFornFecha(inp);
if(box.dataset.item){cpFornSel(box.dataset.item,fid);return}
const h=box.querySelector('input[type="hidden"]');if(h)h.value=fid||'';save()}
function cpFornEscolhe(btn){cpFornAplica(btn.closest('.cpfbox'),btn.dataset.fid,btn.dataset.nome)}
function cpFornCria(btn){const box=btn.closest('.cpfbox'),nome=box.querySelector('.cpf-in').value.trim(),fid=cpFornCriar(box.dataset.pid,nome);if(fid)cpFornAplica(box,fid,fname(fid)||nome)}
function cpFornTecla(ev,inp){const box=inp.closest('.cpfbox'),l=box.querySelector('.cpf-list'),opts=[...l.querySelectorAll('.cpf-opt')];
if(ev.key==='Escape'){cpFornFecha(inp);inp.value=box.dataset.nome||'';return}
if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();if(l.hidden){cpFornDigita(inp);return}const o2=[...l.querySelectorAll('.cpf-opt')];if(!o2.length)return;let hl=inp.getAttribute('data-hl');hl=hl===null?(ev.key==='ArrowDown'?0:o2.length-1):(Number(hl)+(ev.key==='ArrowDown'?1:-1)+o2.length)%o2.length;inp.setAttribute('data-hl',hl);o2.forEach((o,i)=>o.classList.toggle('hl',i===hl));return}
if(ev.key!=='Enter')return;ev.preventDefault();
const hl=inp.getAttribute('data-hl');if(hl!==null&&opts[Number(hl)]){const o=opts[Number(hl)];if(o.dataset.fid)cpFornEscolhe(o);else cpFornCria(o);return}
const nome=inp.value.trim();if(!nome){cpFornAplica(box,'','');return}
const fid=cpFornCriar(box.dataset.pid,nome);if(fid)cpFornAplica(box,fid,fname(fid)||nome)}
function cpFornBlur(inp){setTimeout(()=>{const box=inp.closest('.cpfbox');if(!box||box.contains(document.activeElement))return;cpFornFecha(inp);
if(!inp.value.trim()&&box.dataset.nome){cpFornAplica(box,'','');return}
if(inp.value.trim()!==(box.dataset.nome||''))inp.value=box.dataset.nome||''},180)}
/* Fornecedor escolhido direto na linha: reaproveita o orcamento dele se
   ja existir, senao ocupa um espaco livre (sem apagar os outros). */
function cpFornSel(id,fid){const x=db.compras.find(y=>y.id===id);if(!x)return;
x.q=Array.isArray(x.q)&&x.q.length?x.q:[{f:'',v:''},{f:'',v:''},{f:'',v:''}];
if(!fid){x.esc=-1;save();render();return}
let i=x.q.findIndex(q=>q.f===fid);
if(i<0){const vAnt=cpQesc(x)?cpQesc(x).v:'';i=x.q.findIndex(q=>!q.f&&!(Number(q.v)>0));if(i<0)i=x.esc>=0?x.esc:0;x.q[i]={f:fid,v:(x.q[i]&&x.q[i].v)||vAnt||''}}
x.esc=i;bsSyncDeCompra(x);save();render()}
/* Fornecedor escolhido na linha (27/12/2026): se o item ja tem
   orcamentos comparados na edicao (ate 3), a linha mostra lista de
   selecao com essas opcoes pra escolher ali mesmo, com o valor de
   cada uma. A busca por nome continua embaixo pra criar/trocar.
   Sem orcamento comparado, fica so a busca, como antes. */
function cpEscSel(id,v){const x=db.compras.find(y=>y.id===id);if(!x)return;const i=Number(v);x.esc=(i>=0&&x.q&&x.q[i]&&(x.q[i].f||Number(x.q[i].v)>0))?i:-1;save();render()}
function cpFornLinha(p,x){const qs=(x.q||[]).map((q,i)=>({q,i})).filter(z=>z.q&&(z.q.f||Number(z.q.v)>0));
if(!qs.length)return cpFornBox(p.id,'',{item:x.id})+'<small class="mu">0 orçamentos</small>';
const optsQ=qs.map(({q,i})=>`<option value="${i}"${x.esc===i?' selected':''}>${esc(q.f?fname(q.f):'Orçamento '+(i+1))}${Number(q.v)>0?' · '+brl(Number(q.v)):''}</option>`).join('');
return `<select class="cpi2" onchange="cpEscSel('${x.id}',this.value)" aria-label="Fornecedor escolhido" title="Escolher entre os orçamentos comparados na edição do item"><option value="-1"${qs.some(z=>z.i===x.esc)?'':' selected'}>— escolher —</option>${optsQ}</select>`+cpFornBox(p.id,'',{item:x.id,ph:'ou buscar / criar outro…'})}
/* Valor unitario direto na linha: grava no orcamento escolhido; sem
   escolha, cria a escolha vazia de fornecedor pra valor nao se perder. */
function cpValor(id,v){const x=db.compras.find(y=>y.id===id);if(!x)return;x.q=Array.isArray(x.q)&&x.q.length?x.q:[{f:'',v:''},{f:'',v:''},{f:'',v:''}];
if(x.esc<0||!x.q[x.esc])x.esc=Math.max(0,x.q.findIndex(q=>!q.f&&!(Number(q.v)>0)));
x.q[x.esc].v=v===''?'':(Number(v)||0);bsSyncDeCompra(x);save();render()}
/* Arrastar item pra reordenar e trocar de ambiente (27/12/2026):
   soltar numa linha entra antes dela e assume o ambiente dela;
   soltar no cabecalho do ambiente (ou na linha nova dele) vai pro
   fim daquele ambiente, trocando o ambiente automatico. */
function cpMove(id,dstId){if(id===dstId)return;const a=db.compras.find(x=>x.id===id),b=db.compras.find(x=>x.id===dstId);if(!a||!b||a.pid!==b.pid)return;
a.amb=b.amb||'';db.compras.splice(db.compras.indexOf(a),1);db.compras.splice(db.compras.indexOf(b),0,a);save();render()}
function cpMoveAmb(id,amb){const a=db.compras.find(x=>x.id===id);if(!a)return;a.amb=amb||'';
db.compras.splice(db.compras.indexOf(a),1);
let pos=db.compras.length;
for(let k=db.compras.length-1;k>=0;k--){const y=db.compras[k];if(y.pid===a.pid&&(y.cat||'Outros')===(a.cat||'Outros')&&(y.amb||'')===(amb||'')){pos=k+1;break}}
db.compras.splice(pos,0,a);save();render()}
function cpDrop(ev,dstId){ev.preventDefault();const r=ev.dataTransfer.getData('text')||'';if(r.indexOf('cp:')!==0)return;cpMove(r.slice(3),dstId)}
function cpDropAmb(ev,amb){ev.preventDefault();const r=ev.dataTransfer.getData('text')||'';if(r.indexOf('cp:')!==0)return;cpMoveAmb(r.slice(3),amb)}
/* Nova linha tipo Excel no fim de cada ambiente: preenche e da Enter
   (ou sai do nome). Digitando um item da base, a sugestao completa
   especificacao, unidade, foto e prioridade sozinha. */
function cpNewLine(pid,cat,amb,el,si){const tr=el.closest('tr');if(!tr)return;const g=f=>{const e=tr.querySelector('[data-f="'+f+'"]');return e?e.value.trim():''};
const nome=g('item');if(!nome)return;
bsBackfill();
const base=db.base.find(b=>(b.item||'').trim().toLowerCase()===nome.toLowerCase());
const daBase=base&&(!g('spec')||cpNorm(g('spec'))===cpNorm(base.spec));
const x=cpNew(pid,daBase?base.cat:cat,{amb:amb||'',item:nome,spec:g('spec')||(base?base.spec:''),und:daBase?base.und:(g('und')||'un'),
qtd:Number(g('qtd'))||1,obs:g('obs')||(base?base.obs:''),img:base?(base.img||''):'',prio:base?(base.prio||'Média'):'Média'});
/* puxou da base: link e orcamento 1 com fornecedor e menor valor
   ja preenchidos, se a especificacao e a da base */
if(daBase)bsAplicaNaCompra(x,base);
db.compras.push(x);cpf=x.cat;save();render();
setTimeout(()=>{const e=document.getElementById('cpnl-'+si);if(e)e.focus()},0)}
/* Fornecedor selecionado no item soma em Pagamentos (27/12/2026):
   o pedido e por fornecedor, entrada e parcelas sao do pedido
   inteiro, configuradas na aba de pagamentos (administracao.js).
   Nao ha mais fechamento/parcelas dentro do item. */
const cpFechado=x=>!!(x&&cpQesc(x)&&(Number(cpQesc(x).v)>0));
function cpQ(id,i,f,v){const x=db.compras.find(y=>y.id===id);if(x){x.q[i][f]=v;bsSyncDeCompra(x);save();render()}}
function cpEsc(id,i){const x=db.compras.find(y=>y.id===id);if(x){x.esc=x.esc===i?-1:i;save();render()}}
function cpDel(id,btn){if(!sure(btn,'cp'+id))return;db.compras=db.compras.filter(x=>x.id!==id);save();render()}
function cpBase(id){const x=db.compras.find(y=>y.id===id);if(!x)return;if(!x.item.trim()){toast('Dê um nome ao item antes de salvar na base.');return}
let b=bsFindBase(x)||db.base.find(z=>z.cat===x.cat&&z.item===x.item);const novo=!b;
if(novo){b={id:uid(),cat:x.cat,item:x.item,spec:x.spec,und:x.und,obs:x.obs,img:x.img||'',prio:x.prio||'Média',link:'',fornNome:'',fornId:'',valor:''};db.base.push(b)}
else{if(!b.spec&&x.spec)b.spec=x.spec;if(!b.img&&x.img)b.img=x.img;if(!b.obs&&x.obs)b.obs=x.obs}
bsGravaDeCompra(b,x);x.baseId=b.id;save();toast(novo?'Item salvo na base, com link e menor valor.':'Base atualizada com o menor valor desta lista.')}
function cpFromBase(pid,bid){bsBackfill();const b=db.base.find(x=>x.id===bid);if(b){const x=cpNew(pid,b.cat,{item:b.item,spec:b.spec,und:b.und,obs:b.obs,img:b.img||'',prio:b.prio||'Média'});bsAplicaNaCompra(x,b);db.compras.push(x);cpf=x.cat;save();render();cpOpen(x.id)}}
function cpOpen(id){const x=db.compras.find(y=>y.id===id);if(!x)return;const ow=OW(),p=db.projects.find(z=>z.id===x.pid)||{},fo=db.forn.slice().sort((a,b)=>a.nome.localeCompare(b.nome));
$('#frm').innerHTML=`<h2>Item da lista</h2><div class="cped-top"><div class="cped-foto" tabindex="0" title="Clica aqui e aperta Ctrl+V pra colar a foto copiada" onpaste="cpPaste(event,'${x.id}')"><span id="cpimgw">${cpImgHtml(x)}</span><label class="btn ghost" style="cursor:pointer;text-align:center">📷 Foto<input type="file" accept="image/*" style="display:none" onchange="cpPhoto('${x.id}',this)"></label><button type="button" class="btn ghost" onclick="cpPasteBtn('${x.id}')">📋 Colar foto</button><small class="mu">Ou Ctrl+V com o item aberto.</small></div><div class="cped-nome"><label>Item</label><input name="item" value="${esc(x.item)}" placeholder="Ex.: Sofá 3 lugares"><label>Especificação (uma informação por linha)</label><textarea name="spec" placeholder="Nome | Cor/Acabamento&#10;Dimensões&#10;Código | Marca">${esc(x.spec)}</textarea></div></div><div class="ofg"><div><label>Categoria</label><select name="cat">${opts(CATF,x.cat)}</select></div><div><label>Ambiente</label><input name="amb" list="cpal" value="${esc(x.amb)}"><datalist id="cpal">${(p.amb||[]).map(a=>`<option value="${esc(a)}">`).join('')}</datalist></div><div><label>Unidade</label><select name="und">${opts(['un','m','m²','vb'],x.und)}</select></div><div><label>Quantidade</label><input name="qtd" type="number" min="0" step="0.01" value="${x.qtd}"></div><div><label>Prioridade</label><select name="prio">${opts(['Baixa','Média','Alta'],x.prio)}</select></div></div><label>Observação</label><input name="obs" value="${esc(x.obs)}"><label>Link para compra na internet</label><input name="link" value="${esc(x.link||'')}" placeholder="https://…">
${ow?`<h3 class="sec" style="margin:20px 0 8px">Comparação de orçamentos</h3>${[0,1,2].map(i=>`<div class="qb${x.esc===i?' ch':''}" style="margin-bottom:8px"><div class="tctop" style="margin:0;flex-wrap:nowrap">${cpFornBox(p.id,x.q[i].f,{idx:i})}<input name="v${i}" type="number" min="0" step="0.01" placeholder="Valor unit." style="width:120px" value="${esc(x.q[i].v)}"><label style="margin:0;display:flex;gap:4px;align-items:center;color:var(--ink);white-space:nowrap"><input type="radio" name="esc" value="${i}"${x.esc===i?' checked':''} style="width:auto"> escolhido</label></div></div>`).join('')}<label style="display:flex;gap:6px;align-items:center;color:var(--ink)"><input type="radio" name="esc" value="-1"${x.esc<0?' checked':''} style="width:auto"> Nenhum escolhido ainda</label><p class="more">Digita pra buscar o fornecedor. Se não existir, Enter cria só neste projeto, sem cadastrar a loja.</p><label>Status</label><select name="status">${opts(CPS,x.status)}</select>`:''}
<div class="acts"><span><button type="button" class="btn ghost" onclick="cpDelD('${x.id}',this)">Excluir</button> ${bsDifereDaBase(x)?`<button type="button" class="btn ghost" title="Os dados diferem da base" onclick="bsAtualizarNaBase('${x.id}',true)">↻ Atualizar na base</button>`:`<button type="button" class="btn ghost" onclick="cpBase('${x.id}')">★ Base</button>`}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData($('#frm')));Object.assign(x,{item:d.item||'',cat:d.cat,amb:d.amb||'',und:d.und,qtd:Number(d.qtd)||0,prio:d.prio,spec:d.spec||'',obs:d.obs||'',link:(d.link||'').trim()});
if(ow){x.q=[0,1,2].map(i=>({f:d['f'+i]||'',v:d['v'+i]||''}));x.esc=Number(d.esc);x.status=d.status||x.status;if(x.esc>=0&&!x.q[x.esc].f&&!(Number(x.q[x.esc].v)>0))x.esc=-1;}bsSyncDeCompra(x);cpf=x.cat;save();$('#dlg').close();render()};
$('#frm').onpaste=e=>cpPaste(e,x.id);$('#dlg').className='drw w';$('#dlg').showModal()}
function cpDelD(id,btn){if(!sure(btn,'cpd'+id))return;db.compras=db.compras.filter(x=>x.id!==id);save();$('#dlg').close();render()}
/* análise etapa 3: separar por prioridade é opcional e fica salvo no
   projeto (p.comprasPrio) e na base (look.comprasBasePrio). Desmarcado,
   a coluna prioridade some; a prioridade cadastrada continua no item. */
const CP_PRIO=['Alta','Média','Baixa'];
const cpPrioDe=x=>CP_PRIO.includes(x.prio)?x.prio:'Média';
function cpPrioToggle(pid,on){const p=db.projects.find(x=>x.id===pid);if(p){p.comprasPrio=!!on;save();render()}}
function comprasHtml(p){const ow=OW(),l=db.compras.filter(x=>x.pid===p.id),sepPrio=!!p.comprasPrio,
usedC=[...CATF,...[...new Set(l.map(x=>x.cat||'Outros'))].filter(c=>!CATF.includes(c))];
if(!usedC.includes(cpf))cpf=(usedC.find(c=>l.some(x=>(x.cat||'Outros')===c))||usedC[0]);
const cntC=c=>l.filter(x=>(x.cat||'Outros')===c).length,fo=db.forn.slice().sort((a,b)=>a.nome.localeCompare(b.nome)),
/* cabecalho enxuto: pilulas de categoria, lupa recolhida no canto
   direito (passar o mouse abre a busca) e um menu discreto com PDF
   e separar por prioridade. Sem botoes de novo item/base: item novo
   e linha nova na lista, digitando puxa da base. */
head=`<div class="cpbar"><div class="catpills" role="group" aria-label="Categorias da lista de compras" style="margin:0">${usedC.map(c=>`<button class="${cpf===c?'on':''}" onclick="cpf='${esc(c).replace(/'/g,"\\'")}';render()" title="${cntC(c)} ite${cntC(c)===1?'m':'ns'}">${esc(c)} (${cntC(c)})</button>`).join('')}</div><span class="cpsearch"><input id="q_cp" type="search" placeholder="Buscar item da lista…" value="${esc(Q.cp||'')}" oninput="qSet('cp',this.value)" aria-label="Buscar item da lista"></span><details class="cpmenu"><summary aria-label="Mais opções da lista" title="Mais opções">⋯</summary><div class="cpmenu-b"><button class="btn ghost" onclick="pdfLoja('${p.id}','*')">PDF para lojas (tudo)</button><button class="btn ghost" onclick="pdfLoja('${p.id}','${esc(cpf).replace(/'/g,"\\'")}')">PDF para lojas (${esc(cpf)})</button><label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)" title="Marcado: coluna e agrupamento por prioridade. Desmarcado: a coluna some."><input type="checkbox" style="width:auto"${sepPrio?' checked':''} onchange="cpPrioToggle('${p.id}',this.checked)"> Separar por prioridade</label></div></details></div>`,
sem=l.filter(x=>x.esc<0).length,N=(ow?11:7)+(sepPrio?1:0),larguras=(ow?(sepPrio?[28,72,210,68,52,152,104,182,124,118,118,56]:[28,72,228,72,56,168,196,128,122,122,56]):(sepPrio?[28,72,300,80,60,244,120,56]:[28,72,340,88,64,288,56])),larguraTotal=larguras.reduce((s,w)=>s+w,0);
const sum=ow&&l.length?`<div class="kp" style="margin-top:14px">${[['Em aberto',cpSum(l,'Em aberto')],['Aprovado',cpSum(l,'Aprovado')],['Pago',cpSum(l,'Pago')],['Total da obra',cpSum(l)]].map(([t,v])=>`<div><small>${t}</small><b class="sm">${brl(v)}</b></div>`).join('')}</div>${sem?`<p class="more">${sem} ite${sem===1?'m':'ns'} sem fornecedor escolhido (não entra na soma nem em Pagamentos).</p>`:''}`:'';
/* secoes por ambiente igual a planilha dela: GERAL e cada ambiente,
   sem linha de valor total do ambiente. Ambientes do projeto sempre
   aparecem (pra arrastar e pra linha nova), mais os que so existem
   nos itens. */
const daCat=l.filter(x=>(x.cat||'Outros')===cpf),
ambs=[...new Set([...(p.amb||[]),...daCat.map(x=>x.amb||'')].filter(a=>a&&cpNorm(a)!=='geral'))];
/* Geral sempre primeiro, depois os ambientes (27/12/2026) */
const secoes=['',...ambs];
const linhaItem=x=>{const q=cpQesc(x),un=q?Number(q.v||0):0;
return `<tr class="cpr" ondragstart="event.dataTransfer.setData('text','cp:${x.id}')" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondragend="this.removeAttribute('draggable')" ondrop="this.classList.remove('dov');cpDrop(event,'${x.id}')" onpaste="cpPaste(event,'${x.id}')">
<td class="cphd" title="Arrastar para reordenar ou trocar de ambiente" onmousedown="this.closest('tr').setAttribute('draggable','true')">⠿</td>
<td class="cpi" tabindex="0" title="Clica aqui e aperta Ctrl+V pra colar a foto copiada">${x.img?`<img class="cpth" src="${esc(x.img)}" alt="">`:''}</td>
<td><input class="cpi2" style="font-weight:600" value="${esc(x.item)}" placeholder="Item" onchange="cpInline('${x.id}','item',this.value)" aria-label="Item"><textarea class="cpi2 cpspec" rows="${cpSpecLinhas(x.spec)}" style="color:var(--muted);font-size:12.5px" placeholder="Especificação" title="Shift+Enter quebra a linha. Enter salva." onchange="cpInline('${x.id}','spec',this.value)" oninput="cpSpecCresce(this)" onkeydown="cpSpecTecla(event,this,'${x.id}')" aria-label="Especificação">${esc(x.spec)}</textarea>${x.link?`<a class="cplk" href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener noreferrer">🔗 link de compra</a>`:''}${bsDifereDaBase(x)?`<button type="button" class="lnk" style="margin:4px 0 0;display:block" title="Os dados deste item diferem da base. Clica pra atualizar a base com os dados da lista." onclick="bsAtualizarNaBase('${x.id}')">↻ atualizar na base</button>`:''}</td>
<td><select class="cpi2" onchange="cpInline('${x.id}','und',this.value)" aria-label="Unidade">${opts(['un','m','m²','vb'],x.und)}</select></td>
<td><input class="cpi2 cpnum" type="number" min="0" step="0.01" value="${x.qtd}" onchange="cpInline('${x.id}','qtd',this.value)" aria-label="Quantidade"></td>
<td class="cpo"><input class="cpi2" value="${esc(x.obs)}" placeholder="Observação" onchange="cpInline('${x.id}','obs',this.value)" aria-label="Observação"></td>
${sepPrio?`<td class="cppill pb-${cpPrioDe(x)}"><select class="cpi2" style="font-weight:600" onchange="cpInline('${x.id}','prio',this.value)" aria-label="Prioridade">${opts(CP_PRIO,cpPrioDe(x))}</select></td>`:''}
${ow?`<td>${cpFornLinha(p,x)}</td>
<td class="cppill sb-${x.status.replace(/ /g,'')}"><select class="cpi2" onchange="cpSet('${x.id}','status',this.value)" aria-label="Status">${opts(CPS,x.status)}</select></td>
<td class="cpn"><input class="cpi2 cpnum" type="number" min="0" step="0.01" value="${q&&Number(q.v)>0?q.v:''}" placeholder="—" onchange="cpValor('${x.id}',this.value)" aria-label="Valor unitário final"></td>
<td class="cpn"><b>${q&&un?brl(un*Number(x.qtd||0)):'—'}</b></td>`:''}
<td class="cpact"><button class="x" title="Comparar orçamentos, foto e link" onclick="cpOpen('${x.id}')" aria-label="Abrir item">⋯</button><button class="x" title="Excluir item" onclick="cpDel('${x.id}',this)" aria-label="Excluir item">×</button></td></tr>`};
const linhaNova=(amb,si)=>`<tr class="cpnew" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondrop="this.classList.remove('dov');cpDropAmb(event,'${esc(amb).replace(/'/g,"\\'")}')">
<td></td><td></td>
<td><input id="cpnl-${si}" class="cpi2" data-f="item" list="cpbase-${p.id}" placeholder="+ Novo item (digita ou escolhe da base)…" onchange="cpNewLine('${p.id}','${esc(cpf).replace(/'/g,"\\'")}','${esc(amb).replace(/'/g,"\\'")}',this,${si})" onkeydown="if(event.key==='Enter'){event.preventDefault();cpNewLine('${p.id}','${esc(cpf).replace(/'/g,"\\'")}','${esc(amb).replace(/'/g,"\\'")}',this,${si})}" aria-label="Novo item"><textarea class="cpi2 cpspec" data-f="spec" rows="1" style="color:var(--muted);font-size:12.5px" placeholder="Especificação" title="Shift+Enter quebra a linha. Enter cria o item." oninput="cpSpecCresce(this)" onkeydown="cpSpecNovaTecla(event,this,'${p.id}','${esc(cpf).replace(/'/g,"\\'")}','${esc(amb).replace(/'/g,"\\'")}',${si})" aria-label="Especificação do novo item"></textarea></td>
<td><select class="cpi2" data-f="und" aria-label="Unidade do novo item">${opts(['un','m','m²','vb'],'un')}</select></td>
<td><input class="cpi2 cpnum" data-f="qtd" type="number" min="0" step="0.01" value="1" aria-label="Quantidade do novo item"></td>
<td><input class="cpi2" data-f="obs" placeholder="Observação" aria-label="Observação do novo item"></td>
${sepPrio?'<td></td>':''}${ow?'<td></td><td></td><td></td><td></td>':''}<td></td></tr>`;
const rows=secoes.map((amb,si)=>{
let a=daCat.filter(x=>(amb?(x.amb||'')===amb:(!x.amb||cpNorm(x.amb)==='geral'))&&qm('cp',x.item,x.spec,x.amb,x.obs,x.cat));
if(sepPrio)a=CP_PRIO.flatMap(pr=>a.filter(x=>cpPrioDe(x)===pr));
const nome=amb||'Geral';
const cab=`<tr class="cpg cpamb" ondragover="event.preventDefault();this.classList.add('dov')" ondragleave="this.classList.remove('dov')" ondrop="this.classList.remove('dov');cpDropAmb(event,'${esc(amb).replace(/'/g,"\\'")}')"><td colspan="${N}">${esc(nome)} <span class="cnt">${a.length} ite${a.length===1?'m':'ns'}${ow&&a.length?' · '+brl(cpSum(a)):''}</span></td></tr>`;
return cab+a.map(linhaItem).join('')+linhaNova(amb,si)}).join('');
const buscaVazia=Q.cp&&!daCat.some(x=>qm('cp',x.item,x.spec,x.amb,x.obs,x.cat));
return head+sum+`<datalist id="cpbase-${p.id}">${db.base.map(b=>`<option value="${esc(b.item)}">${esc(b.cat)}${b.spec?' · '+esc(String(b.spec).replace(/\n+/g,' · ')):''}${b.fornNome?' · '+esc(b.fornNome):''}${Number(b.valor)>0?' · '+brl(Number(b.valor)):''}</option>`).join('')}</datalist>`
+(buscaVazia?qnone('cp')+(l.some(x=>qm('cp',x.item,x.spec,x.amb,x.obs,x.cat))?'<p class="more">Tem item com esse nome em outra categoria, troca na pílula acima.</p>':'')
:`<div class="tw cptw" style="margin-top:14px"><table class="cpt" style="min-width:${larguraTotal}px"><colgroup>${larguras.map(w=>`<col style="width:${w}px">`).join('')}</colgroup><tr class="cpb"><th colspan="${N}">Listagem · ${esc(cpf)}</th></tr><tr class="cph"><th></th><th>Imagem</th><th>Especificação</th><th>Und (un/m/m²)</th><th>Qtd</th><th>Observação</th>${sepPrio?'<th>Prioridade</th>':''}${ow?'<th>Fornecedor escolhido</th><th>Status</th><th class="cpn">Valor unit. final</th><th class="cpn">Valor total final</th>':''}<th></th></tr>${rows}</table></div><p class="more" style="margin-top:8px">Edita direto na linha. Na especificação, Shift+Enter quebra a linha e Enter salva. Arrasta pelo ⠿ pra reordenar ou trocar de ambiente.</p>`)}
function pdfLoja(pid,cat){const p=db.projects.find(x=>x.id===pid);if(!p)return;const l=db.compras.filter(x=>x.pid===pid&&(cat==='*'||x.cat===cat));if(!l.length){toast('Nenhum item para gerar.');return}const cs=CATF.filter(c=>l.some(x=>x.cat===c)),d=document.createElement('div'),lab=(t,v)=>`<tr><th>${t}</th><td>${v}</td></tr>`;d.className='lpr';
d.innerHTML=`<div class="pdq"><div class="pdh"><div class="pdl"><div class="brand" role="img" aria-label="Logo"></div></div><div class="pdt">${cat==='*'?'Lista de compras':esc(cat)}</div></div><table class="pdi">${lab('Cliente',esc(cn(p.cid))+(p.nome?' · '+esc(p.nome):''))}${lab('Endereço',esc(p.endereco||p.cidade||'')||'&nbsp;')}${lab('Escritório',esc((db.look||{}).idNome||'Nathália Limberger · Arquitetura e Interiores'))}${lab('Obs.','Solicitação de orçamento · '+fd(iso(new Date())))}</table><div class="pdb">Listagem</div><table><tr class="pdc"><th style="width:15%">Imagem</th><th style="width:33%">Especificação</th><th>Und (un/m/m²)</th><th>Qtd</th><th>Observação</th></tr>${cs.map(c=>`<tr class="pdg"><td colspan="5">${esc(c)}</td></tr>${l.filter(x=>x.cat===c).map(x=>`<tr class="pdr"><td>${x.img?`<img src="${esc(x.img)}" alt="" style="max-width:96px;max-height:96px;object-fit:cover;border-radius:4px">`:''}</td><td><b>${esc(x.item)}</b><div class="pds">${esc(x.spec)}${x.amb?(x.spec?'\n':'')+'Ambiente: '+esc(x.amb):''}</div></td><td>${esc(x.und)}</td><td>${x.qtd}</td><td>${esc(x.obs)}</td></tr>`).join('')}`).join('')}</table><p class="pdn">Favor informar valor unitário, prazo de entrega e condições de pagamento.</p></div>`;
document.body.appendChild(d);document.body.classList.add('pl');const done=()=>{d.remove();document.body.classList.remove('pl')},go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}},im=[...d.querySelectorAll('img')].filter(i=>!i.complete);if(!im.length)go();else Promise.race([Promise.all(im.map(i=>new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go)}
function vForn(){/* Categorias em pilulas igual lista de compras e Categorias e
   cotacao (27/12/2026): uma pilula por categoria com contagem, so a
   aberta aparece, sem caixa de selecao. Categoria fora da lista
   padrao entra no fim, pra nenhum fornecedor ficar escondido. */
const usedF=fornCats();
if(usedF.length&&!usedF.includes(fcat))fcat=usedF[0];
const cntF=c=>db.forn.filter(f=>(f.cat||'Outros')===c).length,
fl=db.forn.filter(f=>(f.cat||'Outros')===fcat&&qm('fn',f.nome,f.cat,f.contato,f.tel,f.email,f.cidade,f.obs)).sort((a,b)=>a.nome.localeCompare(b.nome)),wa=t=>String(t||'').replace(/\D/g,'');
const rows=fl.map(f=>`<tr><td><button class="nm" onclick="nav('fornpage','${f.id}')">${esc(f.nome)}</button><small>${esc(f.cat)}${f.cidade?' · '+esc(f.cidade):''}</small></td><td>${f.tel?`<a href="https://wa.me/${wa(f.tel)}" target="_blank" rel="noopener noreferrer" style="color:var(--brand)">${esc(f.tel)}</a>`:'—'}<small>${esc(f.contato)}${f.email?' · '+esc(f.email):''}</small></td><td><button class="btn ghost" onclick="nav('fornpage','${f.id}')">Abrir</button> <button class="btn ghost" onclick="openF('forn','${f.id}')">Editar</button></td></tr>`).join('');
/* Base de itens no mesmo padrao da lista de compras do projeto e de
   Categorias e cotacao (27/12/2026): pilula por categoria com
   contagem, so a aberta aparece, sem Todas. Categoria fora da lista
   padrao entra no fim. */
bsBackfill();
const usedB=[...CATF.filter(c=>db.base.some(b=>b.cat===c)),...[...new Set(db.base.map(b=>b.cat||'Outros'))].filter(c=>!CATF.includes(c))];
if(usedB.length&&!usedB.includes(bcf))bcf=usedB[0];
const cntB=c=>db.base.filter(b=>(b.cat||'Outros')===c).length,bs=db.base.filter(b=>(b.cat||'Outros')===bcf&&qm('bs',b.cat,b.item,b.spec,b.obs,b.fornNome,b.link));
const bsLinha=b=>`<tr onpaste="bsPaste(event,'${b.id}')"><td style="width:84px" tabindex="0" title="Clica aqui e aperta Ctrl+V pra colar a foto copiada">${b.img?`<img class="cpth" src="${esc(b.img)}" alt="">`:''}<label class="lnk" style="margin:4px 0 0;display:block;cursor:pointer">📷 foto<input type="file" accept="image/*" style="display:none" onchange="bsPhoto('${b.id}',this)"></label><button type="button" class="lnk" style="margin:2px 0 0;display:block" onclick="bsPasteBtn('${b.id}')">📋 colar</button></td><td><select class="ci" onchange="ed('base','${b.id}','cat',this.value)">${opts(CATF,b.cat)}</select></td><td><input class="ci" style="width:100%" value="${esc(b.item)}" onchange="ed('base','${b.id}','item',this.value)"></td><td><textarea class="ci cpspec" rows="${cpSpecLinhas(b.spec)}" style="width:100%;min-width:220px" title="Shift+Enter quebra a linha. Enter salva." onchange="ed('base','${b.id}','spec',this.value)" oninput="cpSpecCresce(this)" onkeydown="cpSpecBaseTecla(event,this)" aria-label="Especificação">${esc(b.spec)}</textarea></td><td><input class="ci" style="width:100%;min-width:180px" value="${esc(b.link||'')}" placeholder="https://…" onchange="bsEd('${b.id}','link',this.value)" aria-label="Link de compra">${b.link?`<a class="cplk" href="${esc(safeUrl(b.link))}" target="_blank" rel="noopener noreferrer">🔗 abrir link</a>`:''}</td><td><input class="ci" style="width:100%;min-width:150px" value="${esc(b.fornNome||'')}" placeholder="Fornecedor do menor valor" onchange="bsEd('${b.id}','fornNome',this.value)" aria-label="Fornecedor do menor valor"></td><td><input class="ci" type="number" min="0" step="0.01" style="width:110px" value="${Number(b.valor)>0?b.valor:''}" placeholder="—" onchange="bsEd('${b.id}','valor',this.value)" aria-label="Menor valor"></td><td><select class="ci" onchange="ed('base','${b.id}','und',this.value)">${opts(['un','m','m²','vb'],b.und)}</select></td><td><button class="x" onclick="delRow('base','${b.id}',this)" aria-label="Excluir">×</button></td></tr>`;
const bsRows=bs.map(bsLinha).join(''); /* separar por prioridade e so na lista do projeto, nao na base */
return `<div class="top"><div><h1>Fornecedores</h1><p class="lead" style="text-transform:none">Cadastro único, usado nos orçamentos de fornecedores e na lista de compras de cada projeto.</p></div><button class="btn" onclick="openF('forn','',{cat:fcat})">Novo fornecedor</button></div><div class="catpills" role="group" aria-label="Categorias de fornecedores">${usedF.map(c=>`<button class="${fcat===c?'on':''}" onclick="fcat='${esc(c).replace(/'/g,"\\'")}';render()" title="${cntF(c)} fornecedor${cntF(c)===1?'':'es'}">${esc(c)} (${cntF(c)})</button>`).join('')}<button onclick="fornCatAdd()" title="Adicionar nova categoria">+ Categoria</button>${fcat&&fcat!=='*'?`<button onclick="fornCatRename('${esc(fcat).replace(/'/g,"\\'")}')" title="Renomear a categoria aberta">✎ Renomear</button><button onclick="fornCatDel('${esc(fcat).replace(/'/g,"\\'")}',this)" title="Excluir a categoria aberta, só se estiver vazia">× Excluir</button>`:''}</div><div class="tools" style="margin-bottom:14px">${sbar('fn','Buscar fornecedor…')}</div>${fl.length?`<div class="tw"><table style="min-width:520px"><tr><th>Fornecedor</th><th>Contato</th><th></th></tr>${rows}</table></div>`:(Q.fn?qnone('fn')+(db.forn.some(f=>qm('fn',f.nome,f.cat,f.contato,f.tel,f.email,f.cidade,f.obs))?'<p class="more">Tem fornecedor com esse nome em outra categoria, troca na pílula acima.</p>':''):'<p class="empty">Nenhum fornecedor em '+esc(fcat)+' ainda.</p>')}
<h2 style="margin-top:34px">Base de itens <button class="lnk" onclick="db.base.push({id:uid(),cat:'Mobiliário',item:'',spec:'',und:'un',obs:'',prio:'Média',link:'',fornNome:'',fornId:'',valor:''});bcf='Mobiliário';save();render()">+ Item</button></h2><p class="more" style="margin-bottom:10px">Itens reutilizáveis: use “★ Salvar na base” numa lista de compras, ou cadastre aqui. O link e o menor valor mais recente das listas ficam guardados e voltam preenchidos ao puxar o item para outro projeto.</p><div class="tools" style="margin-bottom:10px">${sbar('bs','Buscar item na base…')}</div>${usedB.length?`<div class="catpills" role="group" aria-label="Categorias da base de itens">${usedB.map(c=>`<button class="${bcf===c?'on':''}" onclick="bcf='${esc(c).replace(/'/g,"\\'")}';render()" title="${cntB(c)} ite${cntB(c)===1?'m':'ns'}">${esc(c)} (${cntB(c)})</button>`).join('')}</div>`:''}${bs.length?`<div class="tw"><table class="pt" style="min-width:1120px"><tr><th>Foto</th><th>Categoria</th><th>Item</th><th>Especificação</th><th>Link</th><th>Fornecedor</th><th>Menor valor</th><th>Und</th><th></th></tr>${bsRows}</table></div>`:(db.base.length?qnone('bs')+(Q.bs&&db.base.some(b=>qm('bs',b.cat,b.item,b.spec,b.obs,b.fornNome,b.link))?'<p class="more">Tem item com esse nome em outra categoria, troca na pílula acima.</p>':''):'<p class="empty">A base está vazia.</p>')}`}

/* página do fornecedor: projetos agrupados */
function vFornPage(){
 const f=db.forn.find(x=>x.id===cur);if(!f){view='forn';return vForn()}
 const wa=t=>String(t||'').replace(/\D/g,'');
 const sameName=n=>String(n||'').trim().toLowerCase()===String(f.nome||'').trim().toLowerCase();
 const groups={};
 const add=(pid,titulo,detalhe,valor)=>{const k=pid||'sem';groups[k]=groups[k]||{pid,titulo,rows:[],total:0};groups[k].rows.push([detalhe,valor]);if(Number(valor)>0)groups[k].total+=Number(valor)};
 db.quotes.filter(q=>q.forn===f.id||q.forn===f.nome).forEach(q=>add(q.pid,pn(q.pid)||'Sem projeto',`Orçamento · ${q.cat||''} · ${q.desc||''}${q.status?' · '+q.status:''}`,q.valor));
 db.compras.forEach(x=>x.q.forEach((q,i)=>{if(q.f===f.id||sameName(q.f))add(x.pid,pn(x.pid)||'Sem projeto',`Lista de compras · ${x.item||''}${x.esc===i?' · escolhido':''} · ${x.qtd||0} ${x.und||''}`,Number(q.v||0)*Number(x.qtd||0))}));
 (db.obq||[]).forEach(b=>{const av=(b.avulsos||[]).find(a=>sameName(a.nome));
   (b.ofs||[]).forEach(e=>{if(av&&e.avId===av.id)add(b.pid,pn(b.pid)||b.nome||'Orçamento de obra',`Orçamento de obra · ${b.nome||''} · ${e.desc||''}`,e.preco||e.valor||e.pu)});
   (b.it||[]).forEach(it=>{if(it.forn===f.id||(av&&it.forn==='av:'+av.id))add(b.pid,pn(b.pid)||b.nome||'Orçamento de obra',`Orçamento de obra · ${b.nome||''} · ${it.desc||''} · escolhido`,it.preco)});
 });
 const gs=Object.values(groups).sort((a,b)=>a.titulo.localeCompare(b.titulo));
 const info=[['Categoria',f.cat],['Contato',f.contato],['WhatsApp',f.tel],['E-mail',f.email],['Cidade',f.cidade],['Site / Instagram',f.site],['Observações',f.obs]];
 return `<div class="top" style="flex-direction:column;align-items:stretch"><div><button class="lnk" style="margin:0 0 10px" onclick="nav('forn')">← Fornecedores</button></div>
 <div class="ttl-wrap"><h1 class="page-title" style="--len:${Math.max(1,(f.nome||'').length)}">${esc(f.nome)}</h1></div>
 <div class="tools"><button class="btn" onclick="openF('forn','${f.id}')">Editar cadastro</button>${f.tel?`<a class="btn ghost" href="https://wa.me/${wa(f.tel)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:''}</div></div>
 <div class="tcard"><h3 style="margin-top:0">Informações</h3>${info.map(([l,v])=>`<div class="row"><span class="mu">${l}</span><b>${esc(v||'—')}</b></div>`).join('')}</div>
 <h2 style="margin-top:28px">Projetos com este fornecedor <span class="cnt">${gs.length}</span></h2>
 ${gs.length?gs.map(g=>`<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><h3 style="margin:0">${g.pid?`<button class="nm" onclick="nav('project','${g.pid}')">${esc(g.titulo)}</button>`:esc(g.titulo)}</h3>${g.total?`<b>${brl(g.total)}</b>`:''}</div>${g.rows.map(([d,v])=>`<div class="row"><span>${esc(d)}</span><span>${Number(v)>0?brl(v):'—'}</span></div>`).join('')}</div>`).join(''):'<p class="empty">Nenhum projeto com este fornecedor especificado ainda.</p>'}`;
}

/* ===== conversas como chat ===== */
const hm2=ts=>new Date(ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dl=ts=>{const d=new Date(ts),h=new Date();return iso(d)===iso(h)?'Hoje':iso(d)===iso(addD(h,-1))?'Ontem':d.toLocaleDateString('pt-BR',{day:'numeric',month:'long'})};
/* etapa 4: cvUnread/cvOpen/cvReact/cvSendImg em conversas.js */
function vConv(){const me=ME(),head=`<div class="top"><div><h1>Conversas</h1><p class="lead" style="text-transform:none">Cada pessoa vê só as conversas em que participa. Mensagem nova gera aviso no sino de quem participa.</p></div>${me?`<button class="btn" onclick="cvNew=!cvNew;render()">Nova conversa</button>`:''}</div>`;
if(!me)return head+'<p class="empty">Para usar as conversas, seu usuário precisa estar cadastrado (e vinculado) na aba Equipe.</p>';
const l=myConvs();if(!cvNew&&!l.some(c=>c.id===cvSel))cvSel=(l[0]||{}).id||'';const c=l.find(x=>x.id===cvSel);
/* etapa 4: abrir (clicar no card / vir do sino) considera lida; botao "marcar como nao lida" volta o destaque */
const form=cvNew?`<div class="tcard"><h3>Nova conversa</h3><div class="tctop"><input id="cvn" class="ci" style="flex:1;min-width:180px" placeholder="Nome do grupo (opcional se escolher um projeto)"><input id="cva" class="ci" style="flex:1;min-width:160px" placeholder="Assunto (ex.: marcenaria, obra, cobrança)" aria-label="Assunto"><select id="cvp" class="ci" aria-label="Projeto">${psel('')}</select></div><div class="tctop">${people().filter(n=>n!==me).map(n=>`<label style="margin:0;display:flex;gap:6px;align-items:center;color:var(--ink)"><input type="checkbox" class="cvm" value="${esc(n)}" style="width:auto"> ${bub(n)} ${esc(n)}</label>`).join('')||'<small class="more">Nenhuma outra pessoa cadastrada: a conversa será só sua.</small>'}</div><p class="more" style="margin:0 0 8px">Sem marcar ninguém, a conversa fica só com você (boa para anotações e lembretes). Dá para adicionar pessoas depois.</p><div class="tcb"><button class="btn" onclick="cvCreate()">Criar conversa</button><button class="btn ghost" onclick="cvNew=false;render()">Cancelar</button></div></div>`:'';
const lf=l.filter(x=>cvMatch(x,Q.cv)&&(!cvFProj||(cvFProj==='-'?!x.pid:x.pid===cvFProj))&&(!cvFAss||(cvFAss==='-'?!(x.assunto||'').trim():(x.assunto||'').trim()===cvFAss)));
const cvAssuntos=[...new Set(l.map(x=>(x.assunto||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const cvFiltros=`<div class="tctop" style="margin:0 0 10px"><select class="ci" style="flex:1;min-width:130px" aria-label="Filtrar por projeto" onchange="cvFProj=this.value;render()"><option value="">Todos os projetos</option><option value="-"${cvFProj==='-'?' selected':''}>Sem projeto</option>${db.projects.filter(p=>l.some(x=>x.pid===p.id)).map(p=>`<option value="${p.id}"${cvFProj===p.id?' selected':''}>${esc(p.nome)}</option>`).join('')}</select><select class="ci" style="flex:1;min-width:130px" aria-label="Filtrar por assunto" onchange="cvFAss=this.value;render()"><option value="">Todos os assuntos</option><option value="-"${cvFAss==='-'?' selected':''}>Sem assunto</option>${cvAssuntos.map(a=>`<option${cvFAss===a?' selected':''}>${esc(a)}</option>`).join('')}</select></div>`;
const cvCard=x=>{const last=cvLast(x.id),u=cvUnread(x.id);return `<button class="cvi${x.id===cvSel&&!cvNew?' on':''}${u?' unread':''}" onclick="cvOpen('${x.id}')"><span class="cvit"><b>${esc(x.nome)}</b>${last?`<small class="cvtime${u?' un':''}">${rel(last.ts)}</small>`:''}</span><small>${x.assunto?esc(x.assunto)+' · ':''}${(x.membros||[]).length>1?(x.membros||[]).length+' pessoas':'só você'}</small><small class="cvprev">${last?esc(last.de.split(' ')[0])+' ('+hm2(last.ts)+'): '+(last.img?'📷 Imagem'+(last.txt?' · '+esc(last.txt.slice(0,26)):''):esc(last.txt.slice(0,34))):'Sem mensagens'}${u?` <span class="cvbadge" aria-label="${u} não lida${u>1?'s':''}">${u}</span>`:''}</small></button>`};
const cvGrupos=[...new Set(lf.map(x=>x.pid||''))].sort((a,b)=>(a?pn(a):'￿').localeCompare(b?pn(b):'￿'));
const lst=cvFiltros+(lf.length?cvGrupos.map(pid=>{const gl=lf.filter(x=>(x.pid||'')===pid);return `<h4 class="qh">${pid?esc(pn(pid)):'Sem projeto'}<span class="cnt">${gl.length}</span></h4>${gl.map(cvCard).join('')}`}).join(''):(l.length?qnone('cv'):'<p class="empty">Você ainda não participa de nenhuma conversa.</p>'));
const mq=(Q.cvm||'').trim(),all=c?db.cmsg.filter(m=>m.cid===c.id):[],found=mq?all.filter(m=>cvMsgMatch(m,mq)):all;
let lastD='';const ms=c?found.slice(mq?0:-150).map(m=>{const d=iso(new Date(m.ts)),sep=d!==lastD?`<div class="cdy">${dl(m.ts)}</div>`:'';lastD=d;const mine=m.de===me,ed=cvEd===m.id,act=ed?'':(` <button class="x" style="padding:0 3px;font-size:13px" title="Reagir" onclick="cvReac=cvReac==='${m.id}'?'':'${m.id}';render()" aria-label="Reagir à mensagem">☺</button>`+(mine?` <button class="x" style="padding:0 3px;font-size:13px" title="Editar" onclick="cvEd='${m.id}';render()" aria-label="Editar mensagem">✎</button>`:'')+((mine||OW())?` <button class="x" style="padding:0 3px;font-size:14px" title="Apagar" onclick="cvMDel('${m.id}',this)" aria-label="Apagar mensagem">×</button>`:''));
const body=ed?`<textarea id="cvet" class="ci" rows="2" style="width:100%;min-width:240px;resize:vertical" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();cvEdSave('${m.id}')}else if(event.key==='Escape'){cvEd='';render()}">${esc(m.txt)}</textarea><div class="tcb"><button class="btn" onclick="cvEdSave('${m.id}')">Salvar</button><button class="btn ghost" onclick="cvEd='';render()">Cancelar</button></div>`:(m.img?`<img class="cvimg" src="${esc(m.img)}" alt="Imagem enviada por ${esc(m.de)}" loading="lazy">`:'')+(m.txt?esc(m.txt):'');
return sep+`<div class="cr${mine?' me':''}">${mine?'':bub(m.de)}<div class="cb2"><small><b>${esc(mine?'Você':m.de)}</b> · ${hm2(m.ts)}${m.ed?' · editada':''}${act}</small>${body}${cvReacHtml(m)}</div></div>`}).join(''):'';
const msearch=cvMOpen?`<div class="tctop" style="margin:8px 0 0">${sbar('cvm','Buscar nesta conversa…')}${mq?`<small class="more">${found.length} mensage${found.length===1?'m':'ns'} encontrada${found.length===1?'':'s'}</small><button class="btn ghost" onclick="Q.cvm='';render()">Limpar</button>`:''}</div>`:'';
const chat=c&&!cvNew?`<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0"><b>${esc(c.nome)}</b><span style="display:flex;gap:6px;align-items:center">${(c.membros||[]).map(bub).join('')}<button class="x" style="font-size:16px" title="Buscar mensagens nesta conversa" aria-label="Buscar mensagens nesta conversa" onclick="cvMOpen=!cvMOpen;if(!cvMOpen)Q.cvm='';render();setTimeout(()=>{const e=document.getElementById('q_cvm');if(e)e.focus()},0)">🔍</button></span></div>${msearch}<div class="tctop" style="margin:8px 0 0"><input class="ci" style="flex:1;min-width:150px" value="${esc(c.assunto||'')}" placeholder="Assunto (editável)" aria-label="Assunto da conversa" onchange="cvSet('${c.id}','assunto',this.value)"><select class="ci" aria-label="Projeto da conversa" onchange="cvSet('${c.id}','pid',this.value)"><option value="">Sem projeto</option>${db.projects.map(p=>`<option value="${p.id}"${p.id===c.pid?' selected':''}>${esc(p.nome)}</option>`).join('')}</select></div><select class="ci" aria-label="Adicionar pessoa" style="margin-top:8px" onchange="cvAdd('${c.id}',this.value)"><option value="">+ Adicionar pessoa…</option>${people().filter(n=>!(c.membros||[]).includes(n)).map(n=>`<option>${esc(n)}</option>`).join('')}</select> <button class="btn ghost" style="margin:8px 0 0 8px" onclick="cvMarkUnread('${c.id}')">Marcar como não lida</button> ${(c.de===me||OW())?`<button class="btn ghost" style="margin:8px 0 0 8px" onclick="cvDel('${c.id}',this)">Excluir conversa</button>`:`<button class="btn ghost" style="margin:8px 0 0 8px" onclick="cvLeave('${c.id}',this)">Sair da conversa</button>`}<div class="cht" id="cm">${ms||(mq?'<small class="more">Nenhuma mensagem encontrada para essa busca.</small>':'<small class="more">Sem mensagens ainda. Escreva abaixo.</small>')}</div><div class="tctop" style="margin:0;flex-wrap:nowrap"><label class="btn ghost" style="cursor:pointer;white-space:nowrap" title="Enviar imagem do computador">📷 Imagem<input type="file" accept="image/*" multiple style="display:none" onchange="cvFile('${c.id}',this)"></label><textarea id="cvt" class="ci" rows="1" style="flex:1;resize:none" placeholder="Escreva uma mensagem (Enter envia, Shift+Enter quebra a linha, Ctrl+V cola imagem)" onpaste="cvPaste(event,'${c.id}')" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();cvSend('${c.id}')}"></textarea><button class="btn" onclick="cvSend('${c.id}')">Enviar</button></div></div>`:'';
return head+form+`<div class="cvw"><div><div style="margin-bottom:10px">${sbar('cv','Buscar conversa ou projeto…')}</div>${lst}</div><div>${chat}</div></div>`}
/* ===== checklists de projeto ===== */
