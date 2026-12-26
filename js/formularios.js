/* formularios.js - Formulários de cadastro e edição. Trecho movido do index.html original, sem mudança de lógica. */
function fmShift(n){const [y,m]=fm.split('-').map(Number);fm=iso(new Date(y,m-1+n,1)).slice(0,7);render()}
function setF(k,id,f,v){const it=db[k].find(x=>x.id===id);if(it){it[f]=v;save();render()}}
function tg(k,id,f){const it=db[k].find(x=>x.id===id);if(it){it[f]=!it[f];save();render()}}
function addTask(txt,resp,pid,gp){txt=txt.trim();if(!txt)return;db.tasks.push({id:'i'+Date.now(),txt,resp:resp||'',pid:pid||'',gp:gp||'',status:ST[0],prazo:''});save();render()}
function projTagFormAdd(){const n=document.getElementById('ptagnew'),c=document.getElementById('ptagcor'),box=document.getElementById('ptagsbox');if(!n||!n.value.trim()){toast('Informe o nome da tag.');return}const t=tagAdd(n.value,c?c.value:'#815d46',false);if(t&&box&&!box.querySelector(`input[value="${t.id}"]`)){const l=document.createElement('label');l.className='ptag';l.style.cssText='cursor:pointer;margin:0';l.innerHTML=`<input type="checkbox" name="tags" value="${t.id}" checked style="width:auto"><i style="background:${esc(t.cor||'#999')}"></i>${esc(t.nome)}`;box.appendChild(l)}else if(t&&box){const cb=box.querySelector(`input[value="${t.id}"]`);if(cb)cb.checked=true}n.value=''}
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
if(t==='sel'){const oo=(k==='projects'&&f==='etapa')?etOf(it):(k==='tasks'&&f==='gp')?gpOf(it):o;inp=`<select name="${f}">${opts(oo,v||oo[0])}</select>`}
else if(t==='client')inp=`<select name="${f}"><option value="">Sem cliente</option>${db.clients.map(c=>`<option value="${c.id}"${c.id===v?' selected':''}>${esc(c.nome)}</option>`).join('')}</select>`;
else if(t==='role'){const rl=typeof rolesList==='function'?rolesList():[],cur=it.roleId||((rl.find(r=>r.nome.toLowerCase()===String(v||'').toLowerCase())||{}).id)||'colaborador';inp=`<select name="roleId">${rl.map(r=>`<option value="${r.id}"${r.id===cur?' selected':''}>${esc(r.nome)}</option>`).join('')}</select><p class="more" style="margin:4px 0 0">A função define as permissões, configuradas em Configurações, Equipe, Papéis e permissões.</p>`}
else if(t==='cor')inp=`<select name="${f}"><option value="">Automática</option>${CORES.map(([n,c])=>`<option value="${c}"${c===v?' selected':''}>${n}</option>`).join('')}</select>`;
else if(t==='escopo')inp=`<select name="${f}"><option value="">Não definido (como hoje)</option>${opts(ESCOPOS,v)}</select>`;
else if(t==='tipo')inp=`<select name="${f}"><option value="">Selecione…</option>${opts(TP,v)}${v&&!TP.includes(v)?opts([v],v):''}</select>`;
else if(t==='project')inp=`<select name="${f}"><option value="">Sem projeto</option>${db.projects.map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${esc(p.nome)}</option>`).join('')}</select>`;
else if(t==='person')inp=`<select name="${f}"><option value="">Sem responsável</option>${people().map(n=>`<option${n===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
else if(t==='ocat')inp=`<input name="${f}" value="${esc(v)}" list="ocl"><datalist id="ocl">${ocats().map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`;
else if(t==='orig'){const L=ORIG();inp=`<select name="${f}"><option value="">—</option>${opts(L,v)}${v&&!L.includes(v)?opts([v],v):''}</select>`}
else if(t==='forn')inp=`<select name="${f}"><option value="">—</option>${db.forn.map(x=>`<option value="${x.id}"${x.id===v?' selected':''}>${esc(x.nome)}</option>`).join('')}${v&&!db.forn.some(x=>x.id===v)?`<option value="${esc(v)}" selected>${esc(v)}</option>`:''}</select>`;
else if(t==='ptags'){const sel=new Set(it.tags||[]);inp=`<div id="ptagsbox" style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px">${projTags().map(tg=>`<label class="ptag" style="cursor:pointer;margin:0"><input type="checkbox" name="tags" value="${tg.id}" ${sel.has(tg.id)?'checked':''} style="width:auto"><i style="background:${esc(tg.cor||'#999')}"></i>${esc(tg.nome)}</label>`).join('')||'<small class="mu">Nenhuma tag cadastrada.</small>'}</div><div class="tctop" style="margin:0"><input id="ptagnew" class="ci" style="flex:1;min-width:150px" placeholder="+ Nova tag (cria e já marca)"><input id="ptagcor" type="color" value="#815d46" style="width:42px;height:36px;padding:0;border:0;background:none" aria-label="Cor da nova tag"><button type="button" class="btn ghost" onclick="projTagFormAdd()">Adicionar tag</button></div>`}
else if(t==='area')inp=`<textarea name="${f}">${esc(v)}</textarea>`;
else if(t==='chk')inp=`<input type="checkbox" name="${f}"${v?' checked':''}>`;
else inp=`<input type="${t}" name="${f}" value="${esc(v)}"${f==='nome'||f==='titulo'||f==='txt'?' required':''}${t==='number'?' step="0.01" min="0"':''}>`;
return `<label>${l}</label>${inp}`}).join('');
$('#frm').innerHTML=`<h2>${id?'Editar':(sc.g||'Novo')} ${sc.t}</h2>${fields}<div class="acts"><span>${id?`<button type="button" class="btn ghost" onclick="del('${k}','${id}',this)">Excluir</button>`:''}</span><div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
$('#frm').onsubmit=e=>{e.preventDefault();
const d=Object.fromEntries(new FormData($('#frm')));if(k==='projects')d.tags=[...document.querySelectorAll('#frm input[name=tags]:checked')].map(x=>x.value);
sc.f.forEach(([f,,t])=>{if(t==='chk')d[f]=$('#frm').elements[f].checked});if(k==='people'){const r=(typeof rolesList==='function'?rolesList():[]).find(x=>x.id===d.roleId);if(r)d.funcao=r.nome}
if(k==='fin'&&d.pid&&!d.cid){const pj=db.projects.find(x=>x.id===d.pid);if(pj)d.cid=pj.cid||''}
if(id){const escAnt=it.escopo||'';Object.assign(it,d);if(k==='projects'&&d.escopo&&d.escopo!==escAnt&&!db.tasks.some(t=>t.pid===it.id))applyEtapasTipo(it)} /* etapa 5: trocar escopo sem tarefas reaplica etapas padrao; com tarefas, nao mexe */else{const nw=Object.assign({id:'i'+Date.now()},d);db[k].push(nw);afterNew(k,nw)}
save();$('#dlg').close();render()};
$('#dlg').className=k==='projects'?'drw':'';$('#dlg').showModal();
}
