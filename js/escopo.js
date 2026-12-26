/* escopo.js - Escopo de obra na área do cliente: passo a passo editável,
   leitura no portal quando ativado e PDF pela janela de impressão. */
const ESC_ST=['REPARO','NOVO','OPÇÃO A','OPÇÃO B','A DEFINIR'];
const escStCor=s=>({'REPARO':'#b3543f','NOVO':'#5d7a52','OPÇÃO A':'#815d46','OPÇÃO B':'#6b7f8c','A DEFINIR':'#a38a3c'}[s]||'#815d46');
function escopoOf(p){
  if(!p.escopoObra||!Array.isArray(p.escopoObra.etapas)){
    p.escopoObra={rev:'R00',data:iso(new Date()),ativo:false,etapas:[
      {id:uid(),nome:'Demolição e preparação',prof:'',itens:[{id:uid(),serv:'',amb:'',status:'A DEFINIR',obs:'',foto:'',feito:false}]},
      {id:uid(),nome:'Instalações',prof:'',itens:[]},
      {id:uid(),nome:'Acabamentos',prof:'',itens:[]}]};}
  return p.escopoObra;
}
const escProj=pid=>db.projects.find(x=>x.id===pid);
function escSave(){save();render()}
function escSet(pid,f,v){const p=escProj(pid);if(!p)return;escopoOf(p)[f]=v;escSave()}
function escEtAdd(pid){const p=escProj(pid);escopoOf(p).etapas.push({id:uid(),nome:'Nova etapa',prof:'',itens:[]});escSave()}
function escEtDel(pid,eid,btn){if(!sure(btn,'escet'+eid))return;const p=escProj(pid);const e=escopoOf(p);e.etapas=e.etapas.filter(x=>x.id!==eid);escSave()}
function escEtMove(pid,eid,d){const e=escopoOf(escProj(pid)),i=e.etapas.findIndex(x=>x.id===eid),j=i+d;if(i<0||j<0||j>=e.etapas.length)return;[e.etapas[i],e.etapas[j]]=[e.etapas[j],e.etapas[i]];escSave()}
function escEtSet(pid,eid,f,v){const et=escopoOf(escProj(pid)).etapas.find(x=>x.id===eid);if(et){et[f]=v;escSave()}}
function escItAdd(pid,eid){const et=escopoOf(escProj(pid)).etapas.find(x=>x.id===eid);if(et)et.itens.push({id:uid(),serv:'',amb:'',status:'A DEFINIR',obs:'',foto:'',feito:false});escSave()}
function escItDel(pid,eid,iid,btn){if(!sure(btn,'escit'+iid))return;const et=escopoOf(escProj(pid)).etapas.find(x=>x.id===eid);if(et)et.itens=et.itens.filter(x=>x.id!==iid);escSave()}
function escItMove(pid,eid,iid,d){const et=escopoOf(escProj(pid)).etapas.find(x=>x.id===eid);if(!et)return;const i=et.itens.findIndex(x=>x.id===iid),j=i+d;if(i<0||j<0||j>=et.itens.length)return;[et.itens[i],et.itens[j]]=[et.itens[j],et.itens[i]];escSave()}
function escItSet(pid,eid,iid,f,v){const et=escopoOf(escProj(pid)).etapas.find(x=>x.id===eid),it=et&&et.itens.find(x=>x.id===iid);if(it){it[f]=v;escSave()}}
async function escFoto(pid,eid,iid,inp){const f=inp.files&&inp.files[0];if(!f)return;try{const src=typeof imgUp==='function'?await imgUp(f):'';if(src)escItSet(pid,eid,iid,'foto',src)}catch(e){toast('Não foi possível enviar a foto.')}}
const escTag=s=>`<span class="pill" style="background:${escStCor(s)};color:#fff">${esc(s)}</span>`;
function escopoHtml(p){
  const e=escopoOf(p);
  return `<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Escopo de obra</h2>
  <div class="tools"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${e.ativo?'checked':''} onchange="escSet('${p.id}','ativo',this.checked)"> Mostrar no portal do cliente</label>
  <button class="btn ghost" onclick="escopoPdf('${p.id}')">Gerar PDF</button></div></div>
  <p class="more" style="margin-bottom:14px">Descreva os serviços necessários na obra como um passo a passo, etapa por etapa. Status: <b>REPARO</b> mantém e conserta o existente, <b>NOVO</b> executa do zero, <b>OPÇÃO A/B</b> são alternativas para o cliente decidir e <b>A DEFINIR</b> ainda falta fechar.</p>
  <div class="tools" style="margin-bottom:16px"><label>Revisão <input class="ci" style="width:80px" value="${esc(e.rev||'R00')}" onchange="escSet('${p.id}','rev',this.value)"></label>
  <label>Data <input class="ci" type="date" value="${esc(e.data||'')}" onchange="escSet('${p.id}','data',this.value)"></label></div>
  <div class="catpills">${e.etapas.map((et,i)=>`<button onclick="document.getElementById('esc-${et.id}').scrollIntoView({behavior:'smooth'})">${i+1}. ${esc(et.nome)}</button>`).join('')}</div>
  ${e.etapas.map((et,i)=>`<div class="tcard" id="esc-${et.id}">
    <div class="tctop" style="justify-content:space-between;flex-wrap:wrap">
      <span style="display:flex;gap:8px;align-items:center;flex:1;min-width:240px"><b>${i+1}.</b>
      <input class="ci" style="flex:1;min-width:160px;font-weight:600" value="${esc(et.nome)}" onchange="escEtSet('${p.id}','${et.id}','nome',this.value)" aria-label="Nome da etapa"></span>
      <span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
      <input class="ci" style="width:190px" placeholder="Profissional responsável" value="${esc(et.prof||'')}" onchange="escEtSet('${p.id}','${et.id}','prof',this.value)" aria-label="Profissional responsável">
      <button class="btn ghost" onclick="escEtMove('${p.id}','${et.id}',-1)" aria-label="Subir etapa">↑</button>
      <button class="btn ghost" onclick="escEtMove('${p.id}','${et.id}',1)" aria-label="Descer etapa">↓</button>
      <button class="btn ghost" onclick="escEtDel('${p.id}','${et.id}',this)">Excluir etapa</button></span></div>
    <div class="tw"><table style="min-width:760px"><tr><th style="width:36px"></th><th>Serviço</th><th style="width:150px">Ambiente</th><th style="width:140px">Status</th><th>Observação</th><th style="width:110px">Foto</th><th style="width:96px"></th></tr>
    ${et.itens.map(it=>`<tr><td><input type="checkbox" style="width:auto" ${it.feito?'checked':''} onchange="escItSet('${p.id}','${et.id}','${it.id}','feito',this.checked)" aria-label="Feito"></td>
      <td><input class="ci" style="width:100%" placeholder="Descreva o serviço" value="${esc(it.serv||'')}" onchange="escItSet('${p.id}','${et.id}','${it.id}','serv',this.value)"></td>
      <td><input class="ci" style="width:100%" placeholder="Ambiente" value="${esc(it.amb||'')}" list="escamb" onchange="escItSet('${p.id}','${et.id}','${it.id}','amb',this.value)"></td>
      <td><select class="ci" onchange="escItSet('${p.id}','${et.id}','${it.id}','status',this.value)">${ESC_ST.map(s=>`<option${s===it.status?' selected':''}>${s}</option>`).join('')}</select></td>
      <td><input class="ci" style="width:100%" placeholder="Observação, referência de foto…" value="${esc(it.obs||'')}" onchange="escItSet('${p.id}','${et.id}','${it.id}','obs',this.value)"></td>
      <td>${it.foto?`<img src="${esc(it.foto)}" alt="" style="width:56px;height:42px;object-fit:cover;border-radius:6px;display:block;margin-bottom:4px">`:''}<label class="lnk" style="cursor:pointer;margin:0">📷 foto<input type="file" accept="image/*" style="display:none" onchange="escFoto('${p.id}','${et.id}','${it.id}',this)"></label></td>
      <td><button class="x" onclick="escItMove('${p.id}','${et.id}','${it.id}',-1)" aria-label="Subir">↑</button><button class="x" onclick="escItMove('${p.id}','${et.id}','${it.id}',1)" aria-label="Descer">↓</button><button class="x" onclick="escItDel('${p.id}','${et.id}','${it.id}',this)" aria-label="Excluir serviço">×</button></td></tr>`).join('')||'<tr><td colspan="7" class="mu">Nenhum serviço nesta etapa.</td></tr>'}
    </table></div>
    <button class="btn ghost" style="margin-top:10px" onclick="escItAdd('${p.id}','${et.id}')">+ Serviço nesta etapa</button>
  </div>`).join('')}
  <datalist id="escamb">${(p.amb||[]).map(a=>`<option value="${esc(a)}">`).join('')}</datalist>
  <button class="btn" onclick="escEtAdd('${p.id}')">+ Nova etapa</button>`;
}
function escopoPortalHtml(p){
  const e=p.escopoObra;
  if(!e||!e.ativo||!(e.etapas||[]).some(et=>(et.itens||[]).some(it=>it.serv)))
    return `<div class="pt-vazia"><span class="pt-check">✓</span><b>Escopo de obra em preparação</b><p>Assim que o passo a passo da obra estiver pronto, ele aparece aqui.</p></div>`;
  return `<h2>Escopo de obra</h2><p class="more" style="margin-bottom:12px">Passo a passo dos serviços da obra, na ordem de execução. Revisão ${esc(e.rev||'R00')}${e.data?' · '+fd(e.data):''}.</p>
  <div class="catpills">${e.etapas.map((et,i)=>`<button>${i+1}. ${esc(et.nome)}</button>`).join('')}</div>
  ${e.etapas.map((et,i)=>`<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><h3 style="margin:0">${i+1}. ${esc(et.nome)}</h3>${et.prof?`<span class="mu">${esc(et.prof)}</span>`:''}</div>
  ${(et.itens||[]).filter(it=>it.serv).map(it=>`<div class="row"><span>${it.feito?'✓ ':''}<b>${esc(it.serv)}</b>${it.amb?`<small>${esc(it.amb)}</small>`:''}${it.obs?`<small>${esc(it.obs)}</small>`:''}${it.foto?`<img src="${esc(it.foto)}" alt="" style="max-width:180px;border-radius:8px;display:block;margin-top:6px">`:''}</span>${escTag(it.status||'A DEFINIR')}</div>`).join('')||'<p class="empty" style="padding:6px 0">Sem serviços nesta etapa.</p>'}</div>`).join('')}`;
}
function escopoPdf(pid){
  const p=escProj(pid);if(!p)return;const e=escopoOf(p);
  const nome=(db.look||{}).idNome||'Nathália Limberger · Arquitetura e Interiores';
  const d=document.createElement('div');d.className='lpr';
  d.innerHTML=`<div class="pdq">
  <div class="pdh"><div class="pdl"><div class="brand" role="img" aria-label="Logo"></div></div><div class="pdt">Escopo de obra</div></div>
  <table class="pdi"><tr><th>Projeto</th><td>${esc(p.nome||'')}</td><th>Revisão</th><td>${esc(e.rev||'R00')}</td></tr>
  <tr><th>Cliente</th><td>${esc(cn(p.cid))}</td><th>Data</th><td>${e.data?fd(e.data):fd(iso(new Date()))}</td></tr>
  <tr><th>Endereço</th><td>${esc(p.endereco||p.cidade||'')}</td><th>Escritório</th><td>${esc(nome)}</td></tr></table>
  <div style="border:1px solid #cbb9a6;background:#f7f1e8;padding:12px 16px;margin:14px 0">
  <b>Como usar este escopo</b><p style="margin:6px 0 0">As etapas seguem a ordem da obra. <b>REPARO</b>: mantém e conserta o existente. <b>NOVO</b>: executa do zero. <b>OPÇÃO A/B</b>: alternativas para decidir. <b>A DEFINIR</b>: ainda falta fechar. Marque o quadradinho conforme cada serviço for concluído.</p></div>
  <p>${e.etapas.map((et,i)=>`<span style="display:inline-block;border:1px solid #815d46;color:#815d46;border-radius:999px;padding:4px 12px;margin:0 6px 6px 0">${i+1}. ${esc(et.nome)}</span>`).join('')}</p>
  ${e.etapas.map((et,i)=>`<h2 style="margin:22px 0 4px">${i+1}. ${esc(et.nome)}${et.prof?` <small style="float:right;font-size:12px;color:#666">${esc(et.prof)}</small>`:''}</h2>
  <table><tr><th style="width:28px"></th><th>Serviço</th><th style="width:16%">Ambiente</th><th style="width:14%">Status</th><th style="width:30%">Observação</th></tr>
  ${(et.itens||[]).filter(it=>it.serv).map(it=>`<tr><td style="text-align:center">${it.feito?'☑':'☐'}</td><td><b>${esc(it.serv)}</b>${it.foto?`<div><img src="${esc(it.foto)}" alt="" style="max-width:150px;max-height:110px;object-fit:cover;border-radius:4px;margin-top:4px"></div>`:''}</td><td>${esc(it.amb||'')}</td><td><span style="background:${escStCor(it.status)};color:#fff;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:700">${esc(it.status||'A DEFINIR')}</span></td><td>${esc(it.obs||'')}</td></tr>`).join('')||'<tr><td colspan="5">Sem serviços nesta etapa.</td></tr>'}
  </table>`).join('')}
  <p style="margin-top:24px;color:#666;font-size:11px">${esc(nome)} · Escopo de obra · ${esc(p.nome||'')} · Revisão ${esc(e.rev||'R00')}</p></div>`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const done=()=>{d.remove();document.body.classList.remove('pl')};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(err){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(x=>!x.complete);
  if(!im.length)go();else Promise.race([Promise.all(im.map(x=>new Promise(r=>{x.onload=x.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}
