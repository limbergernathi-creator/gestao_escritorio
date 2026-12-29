/* formularios.js - Formulários de cadastro e edição. Trecho movido do index.html original, sem mudança de lógica. */
function fmShift(n){const [y,m]=fm.split('-').map(Number);fm=iso(new Date(y,m-1+n,1)).slice(0,7);render()}
function setF(k,id,f,v){const it=db[k].find(x=>x.id===id);if(it){it[f]=v;save();render()}}
function tg(k,id,f){const it=db[k].find(x=>x.id===id);if(it){it[f]=!it[f];save();render()}}
function addTask(txt,resp,pid,gp){txt=txt.trim();if(!txt)return;db.tasks.push({id:'i'+Date.now(),txt,resp:resp||'',pid:pid||'',gp:gp||'',status:ST[0],prazo:''});save();render()}
function projTagFormAdd(){const n=document.getElementById('ptagnew'),c=document.getElementById('ptagcor'),box=document.getElementById('ptagsbox');if(!n||!n.value.trim()){toast('Informe o nome do status.');return}const t=tagAdd(n.value,c?c.value:'#815d46',false);if(t&&box){let o=[...box.options].find(x=>x.value===t.id);if(!o){o=document.createElement('option');o.value=t.id;o.textContent=t.nome;box.appendChild(o)}box.value=t.id}n.value=''}
function openF(k,id,pre){
if(typeof can==='function'){
  if(k==='projects'&&!id&&!can('projCriar')){toast('Seu papel não permite criar projetos.');return}
  if(k==='projects'&&id&&!can('projEditarTodos')&&!can('projAtua')){toast('Seu papel não permite editar projetos.');return}
  if(k==='fin'&&!can('finLancar')&&!can('finProjLancar')){toast('Seu papel não permite lançar no financeiro.');return}
  if(k==='people'&&typeof permActor==='function'&&permActor()){toast('O cadastro completo da equipe é só da proprietária.');return}
}
if(k==='events')return openEv(id,pre&&typeof pre==='object'?pre:{cid:pre||''});
if(k==='tasks'&&id&&!db.tasks.some(x=>x.id===id)&&db.pessoal.some(x=>x.id===id&&x.k==='ftask'))return pfOpen('ftask',id);
const sc=S[k],it=id?db[k].find(x=>x.id===id):(pre&&typeof pre==='object'?pre:{cid:pre||''});
const fields=sc.f.filter(f=>!(id&&['parcelas','venc1','cn','tel'].includes(f[0]))).map(([f,l,t,o])=>{
const v=it[f]==null?'':it[f];let inp;
if(t==='sel'){const oo=(k==='projects'&&f==='etapa')?etOf(it):(k==='tasks'&&f==='gp')?gpOf(it):(k==='forn'&&f==='cat'&&typeof fornCats==='function')?fornCats():o;const ehEtapa=(k==='projects'&&f==='etapa')||(k==='tasks'&&f==='gp');inp=`<select name="${f}">${ehEtapa?oo.map(x=>`<option value="${esc(x)}"${x===(v||oo[0])?' selected':''}>${esc(etNome(x))}</option>`).join(''):opts(oo,v||oo[0])}</select>`}
else if(t==='client')inp=`<select name="${f}"><option value="">Sem cliente</option>${db.clients.map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;
else if(t==='role'){const rl=typeof rolesList==='function'?rolesList():[],cur=it.roleId||((rl.find(r=>r.nome.toLowerCase()===String(v||'').toLowerCase())||{}).id)||'colaborador';inp=`<select name="roleId">${rl.map(r=>`<option value="${r.id}"${r.id===cur?' selected':''}>${esc(r.nome)}</option>`).join('')}</select><p class="more" style="margin:4px 0 0">A função define as permissões, configuradas em Configurações, Equipe, Papéis e permissões.</p>`}
else if(t==='cor')inp=`<select name="${f}"><option value="">Automática</option>${CORES.map(([n,c])=>`<option value="${c}"${c===v?' selected':''}>${n}</option>`).join('')}</select>`;
else if(t==='ptipos'){const sel=projTipos(it),all=[...TIPO_PROJ,...sel.filter(x=>!TIPO_PROJ.includes(x))];inp=`<select name="tipos" multiple size="6" aria-label="Tipo de projeto">${all.map(x=>`<option${sel.includes(x)?' selected':''}>${esc(x)}</option>`).join('')}</select><p class="more" style="margin:4px 0 0">Pode selecionar mais de um tipo (Ctrl ou Cmd + clique). Arquitetônico + interiores separa as etapas dos dois no planejamento.</p>`}
else if(t==='tipo')inp=`<select name="${f}"><option value="">Selecione…</option>${opts(TP,v)}${v&&!TP.includes(v)?opts([v],v):''}</select>`;
else if(t==='project')inp=`<select name="${f}"><option value="">Sem projeto</option>${db.projects.map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${esc(p.nome)}</option>`).join('')}</select>`;
else if(t==='person')inp=`<select name="${f}"><option value="">Sem responsável</option>${people().map(n=>`<option${n===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
else if(t==='ocat')inp=`<input name="${f}" value="${esc(v)}" list="ocl"><datalist id="ocl">${ocats().map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`;
else if(t==='orig'){const L=ORIG();inp=`<select name="${f}"><option value="">—</option>${opts(L,v)}${v&&!L.includes(v)?opts([v],v):''}</select>`}
else if(t==='ectas')inp=`<select name="${f}"><option value="">Sem conta</option>${(db.ectas||[]).map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>${(db.ectas||[]).length?'':'<p class="more" style="margin:4px 0 0">Nenhuma conta do escritório cadastrada ainda. Cadastre em Financeiro, Contas.</p>'}`;
else if(t==='forn')inp=`<select name="${f}"><option value="">—</option>${db.forn.map(x=>`<option value="${x.id}"${x.id===v?' selected':''}>${esc(x.nome)}</option>`).join('')}${v&&!db.forn.some(x=>x.id===v)?`<option value="${esc(v)}" selected>${esc(v)}</option>`:''}</select>`;
else if(t==='ptags'){const cur=(it.tags||[])[0]||'';inp=`<select id="ptagsbox" name="tags" aria-label="Status"><option value="">Sem status</option>${projTags().map(tg=>`<option value="${tg.id}"${tg.id===cur?' selected':''}>${esc(tg.nome)}</option>`).join('')}</select><p class="more" style="margin:4px 0 8px">Um status por projeto.</p><div class="tctop" style="margin:0"><input id="ptagnew" class="ci" style="flex:1;min-width:150px" placeholder="+ Novo status (cria e já seleciona)"><input id="ptagcor" type="color" value="#815d46" style="width:42px;height:36px;padding:0;border:0;background:none" aria-label="Cor do novo status"><button type="button" class="btn ghost" onclick="projTagFormAdd()">Adicionar status</button></div>`}
else if(t==='area')inp=`<textarea name="${f}">${esc(v)}</textarea>`;
else if(t==='chk')inp=`<input type="checkbox" name="${f}"${v?' checked':''}>`;
else inp=`<input type="${t}" name="${f}" value="${esc(v)}"${f==='nome'||f==='titulo'||f==='txt'?' required':''}${t==='number'?' step="0.01" min="0"':''}>`;
return `<label>${l}</label>${inp}`}).join('');
$('#frm').innerHTML=`<h2>${id?'Editar':(sc.g||'Novo')} ${sc.t}</h2>${fields}${k==='quotes'&&typeof quoteItemsHtml==='function'?`<div id="qitens-box" data-qid="${esc(id||'')}">${quoteItemsHtml(it.pid||'',Array.isArray(it.itens)?it.itens:[],id||'')}</div>`:''}${k==='people'&&typeof inviteFormHtml==='function'?inviteFormHtml(id||''):''}<div class="acts"><span>${id?`<button type="button" class="btn ghost" onclick="del('${k}','${id}',this)">Excluir</button>`:''}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
if(k==='quotes'){quoteSelTmp=Array.isArray(it.itens)?it.itens.slice():[];const ps=document.querySelector('#frm select[name=pid]');if(ps)ps.onchange=()=>quoteItemsRefresh(ps.value);if(typeof quoteItemsConta==='function')quoteItemsConta()}
$('#frm').onsubmit=e=>{e.preventDefault();
const d=Object.fromEntries(new FormData($('#frm')));if(k==='projects'){const _tg=(document.querySelector('#frm select[name=tags]')||{}).value||'';d.tags=_tg?[_tg]:[];if(id&&Array.isArray(it.tags)&&it.tags.length>1)d.tagsAntigas=[...(it.tagsAntigas||[]),...it.tags.slice(1)];syncProjTipos(d,[...document.querySelectorAll('#frm select[name=tipos] option:checked')].map(x=>x.value))}
sc.f.forEach(([f,,t])=>{if(t==='chk')d[f]=$('#frm').elements[f].checked});if(k==='quotes')d.itens=[...document.querySelectorAll('#frm input[name=qitens]:checked')].map(x=>x.value).filter(xid=>(db.compras||[]).some(x=>x.id===xid&&x.pid===d.pid));if(k==='people'){const r=(typeof rolesList==='function'?rolesList():[]).find(x=>x.id===d.roleId);if(r)d.funcao=r.nome;d.papel=d.roleId==='proprietario'?'Proprietária':''}
if(k==='fin'&&d.pid&&!d.cid){const pj=db.projects.find(x=>x.id===d.pid);if(pj)d.cid=pj.cid||''}
if(id){if(k==='opp')it.movEm=Date.now();const escAnt=k==='projects'?escopoProj(it):'',stAnt=it.status,itensAnt=k==='quotes'&&Array.isArray(it.itens)?it.itens.slice():[];Object.assign(it,d);if(k==='quotes'&&it.status==='Aprovado'&&typeof quoteSyncAprovado==='function')quoteSyncAprovado(it,itensAnt);else if(k==='quotes'&&stAnt==='Aprovado'&&it.status!=='Aprovado'&&typeof quoteDesaprovar==='function')quoteDesaprovar(it);if(k==='projects'&&escopoProj(it)!==escAnt){if(db.tasks.some(t=>t.pid===it.id)){if(typeof mergeEtapasTipo==='function')mergeEtapasTipo(it)}else applyEtapasTipo(it);addTpl(it.id)}} /* trocar tipo: sem tarefas reaplica o padrao; com tarefas mescla as etapas que faltam e completa os modelos, sem duplicar */else{const nw=Object.assign({id:'i'+Date.now()},d);db[k].push(nw);afterNew(k,nw);if(k==='quotes'&&nw.status==='Aprovado'&&typeof quoteFechamento==='function')quoteFechamento(nw)}
if(k==='forn')fcat=d.cat||'Outros'; /* salvar fornecedor ja abre na categoria dele */
save();$('#dlg').close();render()};
$('#dlg').className=k==='projects'?'drw':'';$('#dlg').showModal();
}
