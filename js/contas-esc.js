/* contas-esc.js - Análise etapa 2 (27/12/2026): contas bancárias do
   escritório, no mesmo padrão das contas do pessoal (nome, tipo, saldo
   inicial, saldo atual pelos lançamentos pagos), mas em coleção própria
   db.ectas, sem misturar com as contas pessoais de db.pessoal.

   Lançamento do escritório (db.fin) escolhe a conta no campo conta.
   Excluir conta com lançamento ligado é BLOQUEADO: o lançamento nunca é
   apagado nem desvinculado sozinho. Para excluir, ela primeiro troca a
   conta dos lançamentos (ou apaga os lançamentos, se for o caso). */

const ECTA_TIPOS=['Conta corrente','Poupança','Carteira','Investimentos'];
const ectas=()=>db.ectas||(db.ectas=[]);
const ectaNome=id=>(ectas().find(c=>c.id===id)||{}).nome||'';
function ectaSaldo(c){
  let v=Number(c.saldo||0);
  db.fin.filter(f=>f.conta===c.id&&f.pago).forEach(f=>{
    v+=f.tipo==='Custo'?-Number(f.valor||0):Number(f.valor||0);
  });
  return Math.round(v*100)/100;
}
const ectaLancamentos=id=>db.fin.filter(f=>f.conta===id);
function ectaOpen(id){
  const c=id?ectas().find(x=>x.id===id):null;
  if(id&&!c)return;
  const it=c||{nome:'',tipo:ECTA_TIPOS[0],saldo:''};
  const n=c?ectaLancamentos(c.id).length:0;
  $('#frm').innerHTML=`<h2>${c?'Editar conta do escritório':'Nova conta do escritório'}</h2>
  <label>Nome da conta</label><input name="nome" required value="${esc(it.nome)}" placeholder="Ex.: Sicredi PJ">
  <label>Tipo</label><select name="tipo">${opts(ECTA_TIPOS,it.tipo||ECTA_TIPOS[0])}</select>
  <label>Saldo inicial (R$)</label><input name="saldo" type="number" step="0.01" value="${it.saldo==null?'':it.saldo}">
  <p class="more" style="margin:10px 0 0">O saldo atual soma o saldo inicial com as receitas recebidas e desconta as despesas pagas ligadas a esta conta. Conta do escritório é separada das contas do teu financeiro pessoal.</p>
  ${c&&n?`<p class="more" style="margin:8px 0 0">Esta conta tem ${n} lançamento${n===1?'':'s'} ligado${n===1?'':'s'}. Excluir fica bloqueado enquanto houver lançamento nela, para nenhum lançamento sumir ou ficar sem conta.</p>`:''}
  <div class="acts"><span>${c?`<button type="button" class="btn ghost" onclick="ectaDel('${c.id}',this)">Excluir conta</button>`:''}</span>
  <div><button type="button" class="btn ghost" onclick="$('#dlg').close()">Cancelar</button><button class="btn">Salvar</button></div></div>`;
  $('#frm').onsubmit=e=>{
    e.preventDefault();
    const d=Object.fromEntries(new FormData($('#frm')));
    const dados={nome:(d.nome||'').trim(),tipo:d.tipo,saldo:Number(d.saldo)||0};
    if(!dados.nome){toast('Dê um nome para a conta.');return}
    if(c)Object.assign(c,dados);else ectas().push(Object.assign({id:uid()},dados));
    save();$('#dlg').close();render();
    toast(c?'Conta atualizada. Os lançamentos ligados continuam nela.':'Conta do escritório cadastrada.');
  };
  $('#dlg').className='';$('#dlg').showModal();
}
function ectaDel(id,btn){
  const c=ectas().find(x=>x.id===id);if(!c)return;
  const n=ectaLancamentos(id).length;
  if(n){
    toast('Não dá para excluir: '+c.nome+' tem '+n+' lançamento'+(n===1?'':'s')+' ligado'+(n===1?'':'s')+'. Troque a conta desses lançamentos antes. Nenhum lançamento foi apagado.');
    return;
  }
  if(!sure(btn,'ecta'+id,'Confirmar exclusão da conta'))return;
  db.ectas=ectas().filter(x=>x.id!==id);
  save();$('#dlg').close();render();toast('Conta excluída. Nenhum lançamento estava ligado a ela.');
}
function vEctas(){
  const lista=ectas().slice().sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
  const total=lista.reduce((a,c)=>a+ectaSaldo(c),0);
  return `<div class="fin-head"><h2 class="fin-mes">Contas do escritório</h2>
    <div class="tools"><button class="btn" onclick="ectaOpen('')">+ Nova conta</button></div></div>
  <p class="more" style="margin-bottom:14px">Mesmo padrão das contas do financeiro pessoal, sem misturar: aqui só entram lançamentos do escritório. Informe o saldo inicial de cada conta; o saldo atual anda com receitas recebidas e despesas pagas ligadas a ela.</p>
  ${lista.length?`<div class="gal">${lista.map(c=>{
    const s=ectaSaldo(c),n=ectaLancamentos(c.id).length;
    return `<div class="gc" onclick="ectaOpen('${c.id}')"><div class="gcb"><b>${esc(c.nome)}</b>
    <small>${esc(c.tipo||'')} · saldo inicial ${brl(c.saldo)}</small>
    <div style="margin-top:10px;font-size:20px"><b style="color:${s<0?'var(--late)':'inherit'}">${brl(s)}</b></div>
    <small>${n} lançamento${n===1?'':'s'} ligado${n===1?'':'s'} · clique para editar</small></div></div>`;
  }).join('')}</div>
  <p class="more" style="margin-top:14px">Saldo total das contas do escritório: <b>${brl(total)}</b>. Lançamento sem conta escolhida não entra em nenhum saldo.</p>`
  :'<p class="empty">Nenhuma conta do escritório ainda. Cadastre a conta PJ, a poupança ou a carteira e depois escolha a conta em cada lançamento.</p>'}`;
}
/* Aba Contas no financeiro do escritório, ao lado de Despesas fixas. */
const vFinBase=vFin;
vFin=function(){
  if(fgt==='cta'){
    const pill=(click,lab,on)=>`<button class="fin-pill${on?' on':''}" onclick="${click}">${lab}</button>`;
    const bar=`<div class="fin-bar" role="navigation" aria-label="Ano e mês">${yearPill(false)}<span class="fin-sep"></span>${pill("fgt='vg';render()",'Visão geral')}<span class="fin-sep"></span>${monthPills(false,"fgt='lan';")}<span class="fin-sep"></span>${pill("fgt='fix';render()",'Despesas fixas')}<span class="fin-sep"></span>${pill("fgt='cta';render()",'Contas',true)}</div>`;
    return `<h1>Financeiro</h1>${bar}${vEctas()}`;
  }
  return vFinBase().replace(
    `onclick="fgt='fix';render()">Despesas fixas</button>`,
    `onclick="fgt='fix';render()">Despesas fixas</button><span class="fin-sep"></span><button class="fin-pill" onclick="fgt='cta';render()">Contas</button>`);
};
