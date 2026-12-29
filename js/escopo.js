/* escopo.js - Escopo de obra na área do cliente: passo a passo editável,
   leitura no portal quando ativado e PDF pela janela de impressão.
   A apresentação segue a referência enviada pela Nathália (documento branco,
   cabeçalho com marca, faixa creme, caixa verde-oliva, pílulas numeradas e
   tabela de cabeçalho preto), igual na edição, no portal e no PDF. */
const ESC_ST=['REPARO','NOVO','OPÇÃO A','OPÇÃO B','A DEFINIR'];
const ESC_STC={'REPARO':['#f6e3d3','#8a4b21'],'NOVO':['#e8ecd2','#4c5a2a'],'OPÇÃO A':['#dde7ee','#33566e'],'OPÇÃO B':['#e7e0f0','#57456e'],'A DEFINIR':['#f3ead0','#7a6420']};
const escStC=s=>ESC_STC[s]||ESC_STC['A DEFINIR'];
/* Padrao generico a partir da listagem inicial de obra do escritorio:
   so servicos comuns a maioria das reformas, sem medidas, marcas,
   ambientes ou decisoes especificas daquele projeto. */
const escPadItem=(serv,status='A DEFINIR',obs='')=>({id:uid(),serv,amb:'',status,obs});
const escPadEtapa=(nome,itens)=>({id:uid(),nome,prof:'',itens});
const escPadDef=()=>({seed:1,sub:'Listagem inicial de serviços da obra',nota:'Revisar todos os itens junto às plantas e ao projeto aprovado, acrescentando ou retirando conforme a necessidade. Esta listagem orienta o orçamento e a execução, mas não substitui o projeto executivo.',etapas:[
  escPadEtapa('Medição e proteções',[
    escPadItem('Conferência métrica dos ambientes conforme orientação da arquiteta'),
    escPadItem('Isolar portas, vistas e guarnições que serão mantidas'),
    escPadItem('Proteger esquadrias, maçanetas e fechaduras que serão mantidas'),
    escPadItem('Retirar e guardar tampas de tomadas e interruptores'),
    escPadItem('Proteger louças, metais e equipamentos que permanecerão durante a obra')]),
  escPadEtapa('Retiradas',[
    escPadItem('Retirar louças, metais e acessórios que serão substituídos'),
    escPadItem('Retirar bancadas que serão substituídas'),
    escPadItem('Retirar portas e esquadrias que serão substituídas'),
    escPadItem('Separar itens para reaproveitamento, doação, venda ou descarte','A DEFINIR','Definir com o cliente o destino de cada item.'),
    escPadItem('Armazenar em local protegido os itens que serão reaproveitados')]),
  escPadEtapa('Demolição',[
    escPadItem('Demolir paredes e elementos indicados no projeto'),
    escPadItem('Retirar pisos, rodapés e revestimentos indicados no projeto'),
    escPadItem('Abrir vãos e nichos previstos no projeto'),
    escPadItem('Proteger ralos e tubulações contra entrada de resíduos'),
    escPadItem('Descarte de entulho')]),
  escPadEtapa('Construção e regularização',[
    escPadItem('Executar novas paredes, muretas e fechamentos previstos no projeto','NOVO'),
    escPadItem('Requadrar vãos e preparar superfícies para os novos acabamentos'),
    escPadItem('Regularizar e nivelar contrapisos'),
    escPadItem('Impermeabilizar áreas molhadas e pontos previstos no projeto')]),
  escPadEtapa('Hidráulica e gás',[
    escPadItem('Ajustar pontos de água e esgoto conforme o projeto'),
    escPadItem('Prever pontos para cozinha, lavanderia e equipamentos'),
    escPadItem('Ajustar ponto de gás e espera de coifa, quando previstos'),
    escPadItem('Testar instalações antes do fechamento e dos revestimentos')]),
  escPadEtapa('Elétrica e iluminação',[
    escPadItem('Ajustar circuitos de tomadas e interruptores conforme o projeto'),
    escPadItem('Prever esperas para iluminação, marcenaria e equipamentos'),
    escPadItem('Instalar luminárias e acabamentos de tomadas e interruptores')]),
  escPadEtapa('Gesso e forro',[
    escPadItem('Executar forro e detalhes em gesso conforme o projeto','NOVO'),
    escPadItem('Prever sancas, cortineiros, reforços e esperas indicados no projeto')]),
  escPadEtapa('Revestimentos',[
    escPadItem('Instalar pisos das áreas secas','NOVO'),
    escPadItem('Instalar pisos e revestimentos de parede das áreas molhadas','NOVO'),
    escPadItem('Instalar rodapés, soleiras e acabamentos de transição')]),
  escPadEtapa('Pintura',[
    escPadItem('Preparar superfícies e aplicar massa onde necessário'),
    escPadItem('Pintar paredes e tetos conforme especificação do projeto'),
    escPadItem('Fazer retoques finais após a instalação dos acabamentos')]),
  escPadEtapa('Vidraçaria e esquadrias',[
    escPadItem('Instalar boxes e espelhos previstos no projeto'),
    escPadItem('Instalar ou ajustar esquadrias e fechamentos previstos no projeto')]),
  escPadEtapa('Marcenaria e bancadas',[
    escPadItem('Conferir medidas no local antes da fabricação'),
    escPadItem('Instalar móveis planejados conforme o projeto','NOVO'),
    escPadItem('Instalar bancadas e acabamentos em pedra ou material especificado','NOVO')]),
  escPadEtapa('Louças, metais e equipamentos',[
    escPadItem('Instalar louças, metais, chuveiros e registros'),
    escPadItem('Instalar acessórios de banheiro e cozinha'),
    escPadItem('Instalar equipamentos e eletrodomésticos previstos'),
    escPadItem('Instalar ar-condicionado e esperas previstas no projeto')]),
  escPadEtapa('Limpeza e entrega',[
    escPadItem('Limpeza final da obra'),
    escPadItem('Conferência geral, ajustes e retoques'),
    escPadItem('Entrega dos ambientes e orientações de uso e manutenção')])]});
const escPadNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function escPadrao(){
  db.look=db.look||{};
  if(!db.look.escopoPadrao||!Array.isArray(db.look.escopoPadrao.etapas)){db.look.escopoPadrao=escPadDef();return db.look.escopoPadrao}
  const pad=db.look.escopoPadrao;
  if((pad.seed||0)<1){
    const def=escPadDef();
    const provisorio=pad.etapas.length===3&&['demolicao','instalacoes','acabamentos'].every((n,i)=>escPadNorm(pad.etapas[i].nome)===n)&&pad.etapas.every((et,i)=>i===0?(et.itens||[]).length===1&&escPadNorm(et.itens[0].serv)==='descarte de entulho':!(et.itens||[]).length);
    if(provisorio&&!pad.sub&&!pad.nota)db.look.escopoPadrao=def;
    else{
      if(!pad.sub)pad.sub=def.sub;
      if(!pad.nota)pad.nota=def.nota;
      def.etapas.forEach(de=>{
        let et=pad.etapas.find(x=>escPadNorm(x.nome)===escPadNorm(de.nome));
        if(!et){pad.etapas.push(de);return}
        et.itens=Array.isArray(et.itens)?et.itens:[];
        de.itens.forEach(di=>{if(!et.itens.some(x=>escPadNorm(x.serv)===escPadNorm(di.serv)))et.itens.push(di)});
      });
      pad.seed=1;
    }
  }
  return db.look.escopoPadrao;
}
function escopoOf(p){
  if(!p.escopoObra||!Array.isArray(p.escopoObra.etapas)){
    const pad=escPadrao();
    p.escopoObra={rev:'R00',data:iso(new Date()),ativo:false,sub:pad.sub||'',nota:pad.nota||'',etapas:(pad.etapas||[]).map(et=>({id:uid(),nome:et.nome||'',prof:et.prof||'',itens:(et.itens||[]).map(it=>({id:uid(),serv:it.serv||'',amb:it.amb||'',status:it.status||'A DEFINIR',obs:it.obs||'',foto:'',feito:false}))}))};}
  return p.escopoObra;
}
function escPadSave(){save();render()}
function escPadSet(f,v){escPadrao()[f]=v;escPadSave()}
function escPadEtAdd(){escPadrao().etapas.push({id:uid(),nome:'Nova etapa',prof:'',itens:[]});escPadSave()}
function escPadEtDel(eid,btn){if(!sure(btn,'escpadet'+eid))return;const e=escPadrao();e.etapas=e.etapas.filter(x=>x.id!==eid);escPadSave()}
function escPadEtMove(eid,d){const e=escPadrao(),i=e.etapas.findIndex(x=>x.id===eid),j=i+d;if(i<0||j<0||j>=e.etapas.length)return;[e.etapas[i],e.etapas[j]]=[e.etapas[j],e.etapas[i]];escPadSave()}
function escPadEtSet(eid,f,v){const et=escPadrao().etapas.find(x=>x.id===eid);if(et){et[f]=v;escPadSave()}}
function escPadItAdd(eid){const et=escPadrao().etapas.find(x=>x.id===eid);if(et)et.itens.push({id:uid(),serv:'',amb:'',status:'A DEFINIR',obs:''});escPadSave()}
function escPadItDel(eid,iid,btn){if(!sure(btn,'escpadit'+iid))return;const et=escPadrao().etapas.find(x=>x.id===eid);if(et)et.itens=et.itens.filter(x=>x.id!==iid);escPadSave()}
function escPadItMove(eid,iid,d){const et=escPadrao().etapas.find(x=>x.id===eid);if(!et)return;const i=et.itens.findIndex(x=>x.id===iid),j=i+d;if(i<0||j<0||j>=et.itens.length)return;[et.itens[i],et.itens[j]]=[et.itens[j],et.itens[i]];escPadSave()}
function escPadItSet(eid,iid,f,v){const et=escPadrao().etapas.find(x=>x.id===eid),it=et&&et.itens.find(x=>x.id===iid);if(it){it[f]=v;escPadSave()}}
function escPadHtml(){
  const pad=escPadrao();
  return `<p class="more" style="margin-bottom:12px">Etapas e serviços que já vêm preenchidos quando um projeto abre o Escopo de obra pela primeira vez. Projeto que já tem escopo não muda.</p>
  <div class="ofg" style="margin-bottom:12px"><div><label>Subtítulo padrão</label><input class="ci" style="width:100%" value="${esc(pad.sub||'')}" placeholder="Opcional" onchange="escPadSet('sub',this.value)"></div>
  <div><label>Observação padrão</label><input class="ci" style="width:100%" value="${esc(pad.nota||'')}" placeholder="Opcional" onchange="escPadSet('nota',this.value)"></div></div>
  ${pad.etapas.map(et=>`<div class="cks"><div class="cks-h" style="gap:8px"><input class="ci" style="flex:1;font-weight:600" value="${esc(et.nome)}" onchange="escPadEtSet('${et.id}','nome',this.value)" aria-label="Nome da etapa">
  <input class="ci" style="width:170px" value="${esc(et.prof||'')}" placeholder="Profissional" onchange="escPadEtSet('${et.id}','prof',this.value)" aria-label="Profissional">
  <button class="x" onclick="escPadEtMove('${et.id}',-1)" aria-label="Subir etapa">↑</button><button class="x" onclick="escPadEtMove('${et.id}',1)" aria-label="Descer etapa">↓</button><button class="x" onclick="escPadEtDel('${et.id}',this)" aria-label="Excluir etapa">×</button></div>
  ${(et.itens||[]).map(it=>`<div style="display:flex;gap:8px;align-items:center;padding:6px 4px;flex-wrap:wrap">
    <input class="ci" style="flex:2;min-width:180px" value="${esc(it.serv||'')}" placeholder="Serviço" onchange="escPadItSet('${et.id}','${it.id}','serv',this.value)" aria-label="Serviço">
    <input class="ci" style="flex:1;min-width:110px" value="${esc(it.amb||'')}" placeholder="Ambiente" onchange="escPadItSet('${et.id}','${it.id}','amb',this.value)" aria-label="Ambiente">
    <select class="ci" onchange="escPadItSet('${et.id}','${it.id}','status',this.value)" aria-label="Status">${ESC_ST.map(x=>`<option${x===it.status?' selected':''}>${x}</option>`).join('')}</select>
    <input class="ci" style="flex:2;min-width:150px" value="${esc(it.obs||'')}" placeholder="Observação" onchange="escPadItSet('${et.id}','${it.id}','obs',this.value)" aria-label="Observação">
    <button class="x" onclick="escPadItMove('${et.id}','${it.id}',-1)" aria-label="Subir serviço">↑</button><button class="x" onclick="escPadItMove('${et.id}','${it.id}',1)" aria-label="Descer serviço">↓</button><button class="x" onclick="escPadItDel('${et.id}','${it.id}',this)" aria-label="Excluir serviço">×</button></div>`).join('')}
  <button class="esc-add" onclick="escPadItAdd('${et.id}')">+ serviço nesta etapa</button></div>`).join('')}
  <button class="btn ghost" onclick="escPadEtAdd()">+ Nova etapa</button>`;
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

/* ---------- estética do documento (edição, portal e PDF) ---------- */
const ESC_CSS=`
.esc-doc{background:#fff;color:#1b1b1b;border:1px solid var(--line,#e8e0d5);border-radius:16px;padding:34px 38px 30px;max-width:980px;margin:0 auto;font-family:'DM Sans',system-ui,-apple-system,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.esc-doc *{box-sizing:border-box}
.esc-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;border-bottom:1px solid #e3ded4;padding-bottom:16px}
.esc-hdl{display:flex;gap:14px;align-items:center;min-width:0}
.esc-logo{background:var(--logo) no-repeat left center/contain;width:230px;max-width:52vw;aspect-ratio:560/90;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.esc-esc-nome{font-size:16.5px;font-weight:700;line-height:1.25}
.esc-esc-sub{font-size:13px;color:#6f6f6f;margin-top:2px}
.esc-hdr{text-align:right;flex:none}
.esc-hdr .esc-tipo{font-size:12px;font-weight:600;letter-spacing:.16em}
.esc-hdr .esc-tipo i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#8a9a5b;margin-right:8px}
.esc-hdr .esc-cod{font-size:13.5px;color:#6f6f6f;margin-top:4px}
.esc-tit{font-size:34px;font-weight:650;letter-spacing:-.01em;margin:26px 0 4px;line-height:1.15}
.esc-sub{font-size:15.5px;color:#6f6f6f;margin:0 0 20px;line-height:1.45}
.esc-faixa{background:#f5f2ec;border-radius:12px;padding:16px 20px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px 20px;margin-bottom:16px}
.esc-faixa small{display:block;font-size:11px;letter-spacing:.13em;text-transform:uppercase;color:#8a8378;margin-bottom:4px}
.esc-faixa .esc-fv{font-size:15.5px;font-weight:550;line-height:1.35}
.esc-oliva{background:#eef0dc;border-radius:12px;padding:18px 20px;margin-bottom:20px}
.esc-oliva h4{margin:0;font-size:12.5px;font-weight:700;letter-spacing:.11em}
.esc-oliva p{margin:9px 0 0;font-size:14.5px;line-height:1.55}
.esc-oliva .esc-leg b{letter-spacing:.03em}
.esc-pills{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}
.esc-pills button,.esc-pills span{all:unset;box-sizing:border-box;border:1px solid #ddd8ce;background:#fff;border-radius:999px;padding:7px 15px;font-size:14px;color:#1b1b1b;font-family:inherit}
.esc-pills button{cursor:pointer}
.esc-pills button:hover{background:#f5f2ec}
.esc-et{margin-top:30px}
.esc-et-hd{display:flex;justify-content:space-between;align-items:center;gap:14px;margin:0 0 12px}
.esc-et-nome{display:flex;align-items:baseline;gap:11px;min-width:0;flex:1}
.esc-et-num{font-size:14px;color:#8a8378;font-weight:550;flex:none}
.esc-et-tit{font-size:20px;font-weight:650;line-height:1.25}
.esc-prof{flex:none;border:1px solid #d8d2c6;border-radius:999px;padding:7px 17px;font-size:11.5px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;color:#444;text-align:center}
.esc-tw{overflow-x:auto}
.esc-tbl{width:100%;border-collapse:separate;border-spacing:0;min-width:640px}
.esc-tbl thead th{background:#141414;color:#fff;font-size:11.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;text-align:left;padding:11px 12px;border:0}
.esc-tbl thead th:first-child{border-radius:9px 0 0 9px}
.esc-tbl thead th:last-child{border-radius:0 9px 9px 0}
.esc-tbl tbody td{border:0;border-bottom:1px solid #e7e3db;padding:14px 12px;vertical-align:top;font-size:14.5px;line-height:1.45;color:#262626}
.esc-tbl tbody tr:last-child td{border-bottom:1px solid #e7e3db}
.esc-box{display:inline-block;width:19px;height:19px;box-sizing:border-box;border:1.5px solid #b79c8b;border-radius:50%;vertical-align:top;margin-top:2px;background:#fff}
.esc-box.feito{background-color:#815d46;border-color:#815d46;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.5 5 9 9.5 3' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-size:12px;background-position:center;background-repeat:no-repeat}
input.esc-box{margin-top:2px}
.esc-serv.feito{color:#8a8378;text-decoration:line-through}
.esc-foto-ref{color:#9a5b33;font-weight:600;white-space:nowrap}
.esc-tag{display:inline-block;border-radius:6px;padding:3px 9px;font-size:11px;font-weight:700;letter-spacing:.07em;white-space:nowrap}
.esc-thumb{display:block;max-width:150px;max-height:110px;object-fit:cover;border-radius:6px;margin-top:7px}
.esc-ft{border-top:1px solid #e3ded4;margin-top:34px;padding-top:10px;display:flex;justify-content:space-between;gap:16px;font-size:11.5px;color:#8a8378}
.esc-in{border:0;background:transparent;font:inherit;color:inherit;width:100%;padding:2px 5px;margin:-2px -5px;border-radius:6px;box-sizing:border-box}
.esc-in:hover{background:#f3efe7}
.esc-in:focus{background:#f3efe7;outline:1px solid #ddd8ce}
.esc-in::placeholder{color:#b3aa9c}
textarea.esc-in{resize:none;field-sizing:content;min-height:1.45em;line-height:1.45;display:block}
.esc-in.esc-sub-in{font-size:15.5px;color:#6f6f6f}
.esc-in.esc-rev{width:52px;display:inline-block;font-weight:550}
.esc-in.esc-data{width:138px;display:inline-block;font-size:13.5px;color:#6f6f6f}
.esc-in.esc-prof-in{width:auto;text-align:center;text-transform:uppercase;letter-spacing:.13em;font-size:11.5px;font-weight:600;color:#444;padding:0;margin:0}
.esc-in.esc-prof-in:hover,.esc-in.esc-prof-in:focus{background:#f3efe7}
select.esc-tag-sel{appearance:none;-webkit-appearance:none;border:0;border-radius:6px;padding:4px 9px;font-size:11px;font-weight:700;letter-spacing:.07em;font-family:inherit;cursor:pointer;max-width:100%}
.esc-act{all:unset;cursor:pointer;color:#b3aa9c;font-size:14px;padding:2px 4px;border-radius:5px;line-height:1;font-family:inherit}
.esc-act:hover{color:#141414;background:#f3efe7}
.esc-add{all:unset;cursor:pointer;font-size:13.5px;color:#8a8378;padding:8px 4px;font-family:inherit}
.esc-add:hover{color:#141414}
.esc-foto-lnk{font-size:12.5px;color:#9a5b33;cursor:pointer;display:inline-block;margin-top:5px}
.esc-bar{max-width:980px;margin:0 auto 12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
@media (max-width:760px){.esc-doc{padding:24px 18px 22px}.esc-faixa{grid-template-columns:1fr 1fr}.esc-tit{font-size:28px}.esc-hd{flex-wrap:wrap}.esc-hdr{text-align:left}}
`;
const ESC_PRINT_CSS=`
@page{margin:15mm 14mm 19mm;@bottom-right{content:"Página " counter(page) " de " counter(pages);font-family:'DM Sans',system-ui,sans-serif;font-size:11px;color:#8a8378}}
.lpr.esc-print{padding:0;background:#fff}
.esc-doc.esc-pdf{border:0;border-radius:0;padding:0;max-width:none}
.esc-doc.esc-pdf .esc-tw{overflow:visible}
.esc-doc.esc-pdf .esc-tbl{min-width:0}
.esc-doc.esc-pdf .esc-et-hd{break-after:avoid}
.esc-doc.esc-pdf .esc-tbl tr{break-inside:avoid}
.esc-doc.esc-pdf .esc-faixa,.esc-doc.esc-pdf .esc-oliva,.esc-doc.esc-pdf .esc-pills{break-inside:avoid}
.esc-ft-fixo{position:fixed;left:0;right:0;bottom:0;border-top:1px solid #e3ded4;padding-top:8px;display:flex;justify-content:space-between;gap:16px;font-family:'DM Sans',system-ui,sans-serif;font-size:11.5px;color:#8a8378;background:#fff}
`;
function escCssInject(){
  if(typeof document==='undefined'||document.getElementById('esc-css'))return;
  const st=document.createElement('style');st.id='esc-css';st.textContent=ESC_CSS;document.head.appendChild(st);
}
const escLook=()=>db.look||{};
const escNomeEsc=()=>escLook().idNome||'Nathália Limberger · Arquitetura e Interiores';
function escIniciais(){
  const base=escNomeEsc().split('·')[0].trim().split(/\s+/).filter(Boolean);
  return ((base[0]||'N')[0]+((base[1]||'')[0]||'')).toUpperCase();
}
const escCodigo=p=>'ESC-'+String(Math.max(0,db.projects.findIndex(x=>x.id===p.id))+1).padStart(3,'0');
const escEmitido=()=>escLook().idResp||escNomeEsc().split('·')[0].trim();
const escTag=s=>{const c=escStC(s);return `<span class="esc-tag" style="background:${c[0]};color:${c[1]}">${esc(s||'A DEFINIR')}</span>`};
const escObsHtml=obs=>esc(obs||'').replace(/(Fotos?\s+[\d]+(?:\s*,\s*\d+)*(?:\s+e\s+\d+)?)/g,'<span class="esc-foto-ref">$1</span>');

/* Documento do escopo. mode: 'edit' (campos editáveis), 'portal' ou 'pdf' (leitura). */
function escDoc(p,mode){
  const e=escopoOf(p),ed=mode==='edit',L=escLook();
  const contato=[L.idCidade,L.idTel,L.idEmail].filter(Boolean).join(' · ');
  const dataTxt=e.data?fd(e.data):fd(iso(new Date()));
  const itensDe=et=>ed?(et.itens||[]):(et.itens||[]).filter(it=>it.serv);
  const linha=(et,it)=>{
    const feito=!!it.feito;
    const foto=it.foto?`<img class="esc-thumb" src="${esc(it.foto)}" alt="">`:'';
    if(ed)return `<tr>
      <td style="width:38px"><input type="checkbox" class="esc-box" ${feito?'checked':''} onchange="escItSet('${p.id}','${et.id}','${it.id}','feito',this.checked)" aria-label="Feito"></td>
      <td style="width:33%"><textarea class="esc-in esc-serv${feito?' feito':''}" rows="1" placeholder="Descreva o serviço" onchange="escItSet('${p.id}','${et.id}','${it.id}','serv',this.value)">${esc(it.serv||'')}</textarea>${foto}<label class="esc-foto-lnk">${it.foto?'trocar foto':'adicionar foto'}<input type="file" accept="image/*" style="display:none" onchange="escFoto('${p.id}','${et.id}','${it.id}',this)"></label></td>
      <td style="width:19%"><textarea class="esc-in" rows="1" placeholder="Ambiente" onchange="escItSet('${p.id}','${et.id}','${it.id}','amb',this.value)">${esc(it.amb||'')}</textarea></td>
      <td style="width:15%"><select class="esc-tag-sel" style="background:${escStC(it.status)[0]};color:${escStC(it.status)[1]}" onchange="escItSet('${p.id}','${et.id}','${it.id}','status',this.value)" aria-label="Status">${ESC_ST.map(s=>`<option${s===it.status?' selected':''}>${s}</option>`).join('')}</select></td>
      <td><textarea class="esc-in" rows="1" placeholder="Observação, referência de foto…" onchange="escItSet('${p.id}','${et.id}','${it.id}','obs',this.value)">${esc(it.obs||'')}</textarea></td>
      <td style="width:30px;white-space:nowrap"><button class="esc-act" onclick="escItMove('${p.id}','${et.id}','${it.id}',-1)" aria-label="Subir serviço">↑</button><button class="esc-act" onclick="escItMove('${p.id}','${et.id}','${it.id}',1)" aria-label="Descer serviço">↓</button><button class="esc-act" onclick="escItDel('${p.id}','${et.id}','${it.id}',this)" aria-label="Excluir serviço">×</button></td></tr>`;
    return `<tr>
      <td style="width:38px"><span class="esc-box${feito?' feito':''}"></span></td>
      <td style="width:33%"><span class="esc-serv${feito?' feito':''}">${esc(it.serv)}</span>${foto}</td>
      <td style="width:19%">${esc(it.amb||'')}</td>
      <td style="width:15%">${escTag(it.status)}</td>
      <td>${escObsHtml(it.obs)}</td></tr>`;
  };
  const etapa=(et,i)=>{
    const itens=itensDe(et);
    const prof=ed
      ?`<span class="esc-prof"><input class="esc-in esc-prof-in" size="${Math.max(12,(et.prof||'').length+1)}" placeholder="Profissional" value="${esc(et.prof||'')}" onchange="escEtSet('${p.id}','${et.id}','prof',this.value)" aria-label="Profissional responsável"></span>`
      :(et.prof?`<span class="esc-prof">${esc(et.prof)}</span>`:'');
    const nome=ed
      ?`<input class="esc-in esc-et-tit" value="${esc(et.nome)}" onchange="escEtSet('${p.id}','${et.id}','nome',this.value)" aria-label="Nome da etapa">`
      :`<span class="esc-et-tit">${esc(et.nome)}</span>`;
    const acoes=ed?`<span style="white-space:nowrap"><button class="esc-act" onclick="escEtMove('${p.id}','${et.id}',-1)" aria-label="Subir etapa">↑</button><button class="esc-act" onclick="escEtMove('${p.id}','${et.id}',1)" aria-label="Descer etapa">↓</button><button class="esc-act" onclick="escEtDel('${p.id}','${et.id}',this)" aria-label="Excluir etapa">×</button></span>`:'';
    return `<section class="esc-et" id="esc-${et.id}">
    <div class="esc-et-hd"><div class="esc-et-nome"><span class="esc-et-num">${String(i+1).padStart(2,'0')}</span>${nome}</div><span style="display:flex;align-items:center;gap:6px">${prof}${acoes}</span></div>
    <div class="esc-tw"><table class="esc-tbl"><thead><tr><th></th><th>Serviço</th><th>Ambiente</th><th>Status</th><th>Observação</th>${ed?'<th></th>':''}</tr></thead>
    <tbody>${itens.map(it=>linha(et,it)).join('')||`<tr><td colspan="${ed?6:5}" style="color:#8a8378">Nenhum serviço nesta etapa.</td></tr>`}</tbody></table></div>
    ${ed?`<button class="esc-add" onclick="escItAdd('${p.id}','${et.id}')">+ serviço nesta etapa</button>`:''}
  </section>`;
  };
  return `<div class="esc-doc${mode==='pdf'?' esc-pdf':''}">
  <header class="esc-hd">
    <div class="esc-hdl"><div><div class="esc-logo" role="img" aria-label="Logo ${esc(escNomeEsc())}"></div>
    ${contato?`<div class="esc-esc-sub" style="margin-top:6px">${esc(contato)}</div>`:''}</div></div>
    <div class="esc-hdr"><div class="esc-tipo"><i></i>ESCOPO DE OBRA</div><div class="esc-cod">${escCodigo(p)} · ${dataTxt}</div></div>
  </header>
  <h2 class="esc-tit">Escopo de obra</h2>
  ${ed?`<input class="esc-in esc-sub-in" style="margin-bottom:20px" placeholder="Subtítulo (opcional): ex. reforma para orçamento dos fornecedores, base de medição e fotos" value="${esc(e.sub||'')}" onchange="escSet('${p.id}','sub',this.value)" aria-label="Subtítulo do escopo">`
      :(e.sub?`<p class="esc-sub">${esc(e.sub)}</p>`:'<div style="margin-bottom:20px"></div>')}
  <div class="esc-faixa">
    <div><small>Projeto</small><div class="esc-fv">${esc(p.nome||'')}</div></div>
    <div><small>Cliente</small><div class="esc-fv">${esc(cn(p.cid)||'—')}</div></div>
    <div><small>Revisão</small><div class="esc-fv">${ed?`<input class="esc-in esc-rev" value="${esc(e.rev||'R00')}" onchange="escSet('${p.id}','rev',this.value)" aria-label="Revisão"> · <input class="esc-in esc-data" type="date" value="${esc(e.data||'')}" onchange="escSet('${p.id}','data',this.value)" aria-label="Data">`:`${esc(e.rev||'R00')} · ${dataTxt}`}</div></div>
    <div><small>Etapas</small><div class="esc-fv">${e.etapas.length}, na ordem da obra</div></div>
  </div>
  <div class="esc-oliva">
    <h4>COMO USAR ESTE ESCOPO</h4>
    <p>A lista segue a <b>ordem em que a obra acontece</b>. Cada etapa indica o profissional responsável, pra cada fornecedor orçar só a sua parte.</p>
    <p class="esc-leg"><b>REPARO</b> conserta o que já existe · <b>NOVO</b> é feito do zero · <b>OPÇÃO A</b> e <b>B</b> são alternativas, orçar separadas sem somar · <b>A DEFINIR</b> ainda falta fechar</p>
    ${ed?`<textarea class="esc-in" rows="1" style="margin-top:9px;font-size:14.5px;line-height:1.55" placeholder="Observação do escopo (opcional): base de medição, fotos de referência, o que conferir no local…" onchange="escSet('${p.id}','nota',this.value)" aria-label="Observação do escopo">${esc(e.nota||'')}</textarea>`
        :(e.nota?`<p>${esc(e.nota)}</p>`:'')}
  </div>
  <div class="esc-pills">${e.etapas.map((et,i)=>ed
    ?`<button onclick="document.getElementById('esc-${et.id}').scrollIntoView({behavior:'smooth'})">${i+1} ${esc(et.nome)}</button>`
    :`<span>${i+1} ${esc(et.nome)}</span>`).join('')}</div>
  ${e.etapas.map(etapa).join('')}
  ${ed?`<div style="margin-top:26px"><button class="esc-add" style="font-size:14.5px" onclick="escEtAdd('${p.id}')">+ nova etapa</button></div>`:''}
  ${mode==='pdf'?'':`<footer class="esc-ft"><span>${esc(p.nome||'')} · Escopo de obra · emitido por ${esc(escEmitido())}</span><span>${escCodigo(p)}</span></footer>`}
</div>`;
}

function escopoHtml(p){
  escCssInject();
  const e=escopoOf(p);
  return `<div class="esc-bar">
  <span class="mu" style="font-size:13px">Clique nos textos do documento pra editar. É assim que ele aparece no portal e no PDF.</span>
  <span class="tools"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${e.ativo?'checked':''} onchange="escSet('${p.id}','ativo',this.checked)"> Mostrar no portal do cliente</label>
  <button class="btn ghost" onclick="escopoPdf('${p.id}')">Gerar PDF</button></span></div>
  ${escDoc(p,'edit')}`;
}
function escopoPortalHtml(p){
  escCssInject();
  const e=p.escopoObra;
  if(!e||!e.ativo||!(e.etapas||[]).some(et=>(et.itens||[]).some(it=>it.serv)))
    return `<div class="pt-vazia"><span class="pt-check">✓</span><b>Escopo de obra em preparação</b><p>Assim que o passo a passo da obra estiver pronto, ele aparece aqui.</p></div>`;
  return escDoc(p,'portal');
}
function escopoPdf(pid){
  const p=escProj(pid);if(!p)return;const e=escopoOf(p);
  const d=document.createElement('div');d.className='lpr esc-print';
  d.innerHTML=`<style>${ESC_CSS}${ESC_PRINT_CSS}</style>${escDoc(p,'pdf')}
  <footer class="esc-ft-fixo"><span>${esc(p.nome||'')} · Escopo de obra · emitido por ${esc(escEmitido())}</span><span></span></footer>`;
  document.body.appendChild(d);document.body.classList.add('pl');
  const tituloAnt=document.title;document.title='Escopo de obra - '+(p.nome||'projeto')+' - '+(e.rev||'R00');
  const done=()=>{d.remove();document.body.classList.remove('pl');document.title=tituloAnt};
  const go=()=>{window.addEventListener('afterprint',done,{once:true});try{window.print()}catch(err){done();toast('Use Ctrl+P para salvar em PDF.')}};
  const im=[...d.querySelectorAll('img')].filter(x=>!x.complete);
  if(!im.length)go();else Promise.race([Promise.all(im.map(x=>new Promise(r=>{x.onload=x.onerror=r}))),new Promise(r=>setTimeout(r,4000))]).then(go);
}
