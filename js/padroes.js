/* padroes.js - Padrões, checklists e playbook. Trecho movido do index.html original, sem mudança de lógica. */
const CK_LBL={'Estudo preliminar':'Layout','Projeto criativo':'3D','Projeto executivo':'Executivo'};
/* checklist etapas 1: pílulas seguem as etapas padrão cadastradas
   (inclui Projeto legal e etapas criadas por ela, na ordem das
   configurações); modelo de etapa fora da lista continua acessível
   no fim, sem perder nada. No projeto, valem as etapas dele. */
const ckLbl=e=>CK_LBL[e]||e;
function ckEtapas(){const base=(typeof etapasAtuais==='function'?etapasAtuais().map(x=>x.n):GN.slice());const out=[...new Set(base.filter(Boolean))];(db.ckt||[]).forEach(x=>{if(x.etapa&&!out.includes(x.etapa))out.push(x.etapa)});return out.map(e=>[e,ckLbl(e)])}
const ckExe=e=>e==='Projeto executivo'||(typeof etapasAtuais==='function'&&etapasAtuais().some(x=>x.k==='exe'&&x.n===e));
const CKT=['Geral','Sala','Cozinha','Quarto','Banheiro','Lavabo','Área externa','Escritório','Lavanderia','Closet'];
const DET=['Geral','Demolição','Construção','Pontos elétricos','Pontos hidráulicos','Gesso e forro','Iluminação','Revestimentos','Marcenaria','Marmoraria','Esquadrias e vidros','Louças e metais','Pintura','Ar-condicionado'];
const detL=()=>[...DET,...(((db.look||{}).detX)||[])];
const CKK=[['banheiro','Banheiro'],['lavabo','Lavabo'],['cozinha','Cozinha'],['lavanderia','Lavanderia'],['área de serviço','Lavanderia'],['area de servico','Lavanderia'],['closet','Closet'],['sala','Sala'],['estar','Sala'],['jantar','Sala'],['quarto','Quarto'],['suíte','Quarto'],['suite','Quarto'],['varanda','Área externa'],['externa','Área externa'],['jardim','Área externa'],['escrit','Escritório'],['home office','Escritório']];
let cks='Projeto executivo',ckes='Projeto executivo';var ckv='lst',ckc={};
const ckTipo=a=>{const x=(a||'').toLowerCase(),k=CKK.find(y=>x.includes(y[0]));return k?k[1]:'Geral'};
function seedCkt(){if(db.ckt.length||(CL.on&&!CL.owner))return;const D={'Levantamento':{Geral:'Medir todos os ambientes\nFotografar o local\nConferir pontos de instalações existentes'},'Estudo preliminar':{Geral:'Conferir o layout com o briefing\nConferir circulação e áreas mínimas\nConferir pontos de apoio (tomadas, água, ar)',Cozinha:'Conferir triângulo de trabalho\nPrever espaço para eletrodomésticos',Banheiro:'Conferir box, vaso e circulação'},'Projeto criativo':{Geral:'Conferir materiais e acabamentos no 3D\nConferir iluminação e pontos de luz\nRevisar com a equipe antes de renderizar\nMarcar reunião de apresentação',Sala:'Conferir mobiliário × circulação'},'Projeto executivo':{Geral:'Conferir planta elétrica × marcenaria (conflitos)\nConferir alturas dos pontos\nConferir cotas e níveis\nConferir legendas e pranchas',Cozinha:'Pontos de bancada e eletrodomésticos\nHidráulica: água e esgoto\nCoifa e exaustão',Banheiro:'Caimentos e ralos\nAlturas de registros e acabamentos',Quarto:'Tomadas e interruptores de cabeceira\nPonto de ar-condicionado'},'Obra':{Geral:'Conferir execução × projeto\nRegistrar fotos da visita'}};
Object.entries(D).forEach(([e,o])=>Object.entries(o).forEach(([t,v])=>db.ckt.push({id:'ck'+GN.indexOf(e)+'_'+CKT.indexOf(t),etapa:e,tipo:t,itens:v})));save()}
const ckGet=(p,e)=>(p.ckl&&p.ckl[e])||[];
function ckL(p){p.ckl=p.ckl||{};return p.ckl[cks]=p.ckl[cks]||[]}
const ckP=id=>db.projects.find(x=>x.id===id);
const ckParse=txt=>lines(txt).map(l=>/^#{1,3}\s*/.test(l)?{id:uid(),txt:l.replace(/^#{1,3}\s*/,''),h:true}:{id:uid(),txt:l,done:false});
const ckTpl=(e,t)=>{const x=db.ckt.find(y=>y.etapa===e&&y.tipo===t);return x?ckParse(x.itens):[]};
const ckSec=(t,tipo,kind,items)=>({id:uid(),t,tipo,kind,items});
const ckFnd=(pid,sid)=>{const p=ckP(pid),s=p&&ckGet(p,cks).find(x=>x.id===sid);return {p,s}};
function ckFocusOn(id){setTimeout(()=>{const e=document.getElementById('cki_'+id);if(e){e.focus();try{const r=document.createRange();r.selectNodeContents(e);r.collapse(false);const g=getSelection();g.removeAllRanges();g.addRange(r)}catch(x){}}},0)}
function ckTg(pid,sid,iid){const {s}=ckFnd(pid,sid),i=s&&s.items.find(x=>x.id===iid);if(i){i.done=!i.done;save();render()}}
function ckEdit(pid,sid,iid,v){const {s}=ckFnd(pid,sid),i=s&&s.items.find(x=>x.id===iid);if(i){v=(v||'').trim();if(i.txt!==v){i.txt=v;save()}}}
function ckDelItem(pid,sid,iid){const {s}=ckFnd(pid,sid);if(s){s.items=s.items.filter(x=>x.id!==iid);save();render()}}
function ckNewItem(pid,sid,txt,after){const {s}=ckFnd(pid,sid);if(!s)return;const h=/^#{1,3}\s*/.test(txt),it=h?{id:uid(),txt:txt.replace(/^#{1,3}\s*/,''),h:true}:{id:uid(),txt,done:false},i=after?s.items.findIndex(x=>x.id===after):-1;if(i>=0)s.items.splice(i+1,0,it);else s.items.push(it);save();render();ckFocusOn(it.id)}
function ckKey(ev,pid,sid,iid){if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();ckEdit(pid,sid,iid,ev.target.textContent);ckNewItem(pid,sid,'',iid)}else if(ev.key==='Backspace'&&!ev.target.textContent.length){ev.preventDefault();ckDelItem(pid,sid,iid)}}
function ckSecTitle(pid,sid,v){const {s}=ckFnd(pid,sid);v=(v||'').trim();if(s&&v&&s.t!==v){s.t=v;save()}}
function ckSecDel(pid,sid,btn){if(!sure(btn,'cks'+sid,'Excluir seção'))return;const p=ckP(pid);if(p){p.ckl[cks]=ckGet(p,cks).filter(x=>x.id!==sid);save();render()}}
function ckSecSync(pid,sid){const {s}=ckFnd(pid,sid);if(!s)return;const have=s.items.map(x=>x.txt);let n=0;ckTpl(cks,s.tipo).forEach(i=>{if(!have.includes(i.txt)){s.items.push(i);n++}});save();render();toast(n?n+' item(ns) do modelo adicionados.':'Esta seção já tem tudo do modelo.')}
function ckTogC(sid){ckc[sid]=!ckc[sid];render()}
function ckAddSec(pid,v){const p=ckP(pid);if(!p)return;const k=v.split(':')[0],nm=v.slice(k.length+1),L=ckL(p),antes=new Set(L.map(s=>s.id));
if(k==='amb'){const t=ckTipo(nm);L.push(ckSec(nm,t,'amb',ckTpl(cks,t)))}else if(k==='tipo'){const it=ckTpl(cks,nm);if(nm==='Geral')L.unshift(ckSec(nm,nm,'geral',it));else L.push(ckSec(nm,nm,ckExe(cks)?'det':'tipo',it))}else L.push(ckSec('Nova seção','','blank',[]));L.forEach(s=>{if(!antes.has(s.id))ckc[s.id]=true});save();render()}
function ckGen(pid){const p=ckP(pid);if(!p)return;const L=ckL(p),e=cks;let n=0;
if(ckExe(e)){detL().forEach(t=>{if(L.some(s=>s.t===t))return;const it=ckTpl(e,t);if(!it.length)return;L.push(ckSec(t,t,t==='Geral'?'geral':'det',it));n++})}
else{if(!L.some(s=>s.t==='Geral')){const g=ckTpl(e,'Geral');if(g.length){L.unshift(ckSec('Geral','Geral','geral',g));n++}}
 if(!(p.amb||[]).length)toast('Cadastre os ambientes do projeto na Visão geral para criar uma seção por ambiente.');
 (p.amb||[]).forEach(a=>{if(L.some(s=>s.t===a))return;const t=ckTipo(a);L.push(ckSec(a,t,'amb',ckTpl(e,t)));n++})}
save();render();if(n)toast(n+' seção(ões) criadas a partir dos modelos.');else if((p.amb||[]).length||ckExe(e))toast('Nada novo a criar: todas as seções já existem.')}
function ckPage(p){let nomes=[...new Set(stgN(p).map(n=>baseEtapa(n)).filter(Boolean))];Object.keys(p.ckl||{}).forEach(e=>{if((p.ckl[e]||[]).length&&!nomes.includes(e))nomes.push(e)});if(!nomes.length)nomes=ckEtapas().map(x=>x[0]);const E=nomes.map(e=>[e,ckLbl(e)]);if(!E.some(x=>x[0]===cks))cks=E[0][0];const lb=ckLbl(cks),exe=ckExe(cks),L=ckGet(p,cks),have=L.map(x=>x.t);
const stat=e=>{let d=0,t=0;ckGet(p,e).forEach(s=>s.items.forEach(i=>{if(!i.h){t++;if(i.done)d++}}));return [d,t]};
const pills=`<div class="ckp-pills">${E.map(([e,l])=>{const [d,t]=stat(e);return `<button class="${cks===e?'on':''}" onclick="cks='${e.replace(/'/g,"\\'")}';render()">${esc(l)}${t?`<span class="n">${d}/${t}</span>`:''}</button>`}).join('')}</div>`;
const o2=exe?detL().filter(t=>!have.includes(t)).map(t=>`<option value="tipo:${esc(t)}">${esc(t)}</option>`):[...(have.includes('Geral')?[]:['<option value="tipo:Geral">Geral</option>']),...(p.amb||[]).filter(a=>!have.includes(a)).map(a=>`<option value="amb:${esc(a)}">${esc(a)}</option>`),...CKT.filter(t=>t!=='Geral').map(t=>`<option value="tipo:${t}">Tipo: ${t}</option>`)];
const tools=`<div class="tools"><button class="btn" onclick="ckGen('${p.id}')">Gerar a partir dos modelos</button><select class="ci" aria-label="Nova seção" onchange="if(this.value){ckAddSec('${p.id}',this.value);this.value=''}"><option value="">+ Seção…</option>${o2.join('')}<option value="blank">Em branco</option></select></div>`;
const sub=`<div class="ckp-pills"><button class="${ckv==='lst'?'on':''}" onclick="ckv='lst';render()">Checklist</button><button class="${ckv==='nt'?'on':''}" onclick="ckv='nt';render()">Anotações</button></div>`;
const item=(s,i)=>{const ed=`<div class="cki-t" id="cki_${i.id}" contenteditable="true" onblur="ckEdit('${p.id}','${s.id}','${i.id}',this.textContent)" onkeydown="ckKey(event,'${p.id}','${s.id}','${i.id}')">${esc(i.txt)}</div><button class="x" onclick="ckDelItem('${p.id}','${s.id}','${i.id}')" aria-label="Remover item">×</button>`;
 return i.h?`<div class="cki hd">${ed}</div>`:`<div class="cki${i.done?' dn':''}"><button class="ckc" onclick="ckTg('${p.id}','${s.id}','${i.id}')" aria-label="Marcar">${i.done?'✓':''}</button>${ed}</div>`};
const sec=s=>{const tot=s.items.filter(i=>!i.h).length,dn=s.items.filter(i=>!i.h&&i.done).length,open=!!ckc[s.id];
 return `<div class="cks"><div class="cks-h"><button class="chvb" onclick="ckTogC('${s.id}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button><div class="cks-t" contenteditable="true" onblur="ckSecTitle('${p.id}','${s.id}',this.textContent)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}">${esc(s.t)}</div><span class="cnt">${dn}/${tot}</span><div class="pb" style="width:72px;flex:none"><i style="width:${tot?dn/tot*100:0}%"></i></div>${s.tipo?`<button class="x" title="Trazer itens novos do modelo" onclick="ckSecSync('${p.id}','${s.id}')">↻</button>`:''}<button class="x" onclick="ckSecDel('${p.id}','${s.id}',this)" aria-label="Excluir seção">×</button></div>${open?s.items.map(i=>item(s,i)).join('')+`<div class="cki cki-add"><span class="ckc" style="opacity:.25;cursor:default"></span><input class="add" placeholder="Adicionar item…  (## no início cria um subtítulo)" onkeydown="if(event.key==='Enter'&&this.value.trim()){ckNewItem('${p.id}','${s.id}',this.value.trim(),'')}"></div>`:''}</div>`};
const hint=exe?'No Executivo, cada seção é um tipo de detalhamento (demolição, pontos elétricos, marcenaria…).':((p.amb||[]).length?'Cada ambiente do projeto recebe a checklist do seu tipo (cozinha, banheiro, quarto…).':'Cadastre os ambientes do projeto na Visão geral para criar uma seção por ambiente.');
const body=ckv==='nt'?`<div class="ckp">${ntHtml(p,'ck_'+cks,'Anotações · '+lb)}</div>`:(L.length?L.map(sec).join(''):`<p class="empty">Nenhuma seção em ${esc(lb)} ainda. ${hint} Use “Gerar a partir dos modelos”.</p>`);
return `<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Checklists</h2>${ckv==='lst'?tools:''}</div>${pills}<h2 class="ckh">${esc(lb)}</h2>${sub}${body}`}
function ckSet(e,t,v){let x=db.ckt.find(y=>y.etapa===e&&y.tipo===t);if(!x){x={id:uid(),etapa:e,tipo:t,itens:''};db.ckt.push(x)}x.itens=v;save()}
const ctTypes=()=>ckExe(ckes)?detL():CKT;
const ctLines=t=>{const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===t);return lines(x?x.itens:'')};
const ctHd=l=>/^#/.test(l),ctTx=l=>l.replace(/^#{1,3}\s*/,'');
function ctSave(t,l){ckSet(ckes,t,l.join('\n'))}
function focusId(id){setTimeout(()=>{const e=document.getElementById(id);if(e)e.focus()},0)}
function ctEdit(ti,i,v){const t=ctTypes()[ti],l=ctLines(t);if(l[i]===undefined)return;v=(v||'').trim();if(!v){l.splice(i,1)}else l[i]=ctHd(l[i])?'## '+v.replace(/^#{1,3}\s*/,''):v;ctSave(t,l);render()}
function ctDel(ti,i){const t=ctTypes()[ti],l=ctLines(t);l.splice(i,1);ctSave(t,l);render()}
function ctAdd(ti,txt){txt=(txt||'').trim();if(!txt)return;const t=ctTypes()[ti],l=ctLines(t);l.push(ctHd(txt)?'## '+txt.replace(/^#{1,3}\s*/,''):txt);ctSave(t,l);render();focusId('cta_'+ti)}
function ckEditHtml(bare){const ow=OW(),E=ckEtapas();if(!E.some(x=>x[0]===ckes))ckes=(E[0]||[''])[0];const dt=ckExe(ckes),T=dt?detL():CKT;
return `${bare?'':'<h2 style="margin-bottom:4px">Checklists por etapa e tipo</h2>'}<p class="more" style="margin-bottom:12px">Modelos usados para criar o checklist de cada projeto (botão “Gerar a partir dos modelos” na aba Checklists do projeto). ${dt?'No Executivo, cada bloco é um tipo de detalhamento.':'Cada bloco é um tipo de ambiente; “Geral” entra uma vez por projeto. O tipo é reconhecido pelo nome do ambiente (ex.: “Cozinha”, “Suíte master”).'} Clique num item para editar, Enter cria o próximo e <b>##</b> no início cria um subtítulo (ex.: ## Instalação).</p><div class="ckp-pills">${E.map(([e,l])=>`<button class="${ckes===e?'on':''}" onclick="ckes='${e.replace(/'/g,"\\'")}';render()">${esc(l)}</button>`).join('')}</div>${dt&&ow?`<div class="tctop"><input class="ci" style="width:260px" placeholder="+ Novo tipo de detalhamento (Enter)" onkeydown="if(event.key==='Enter'&&this.value.trim())lookSet('detX',[...((db.look||{}).detX||[]),this.value.trim()])"></div>`:''}${T.map(t=>{const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===t),n=((x&&x.itens)||'').split('\n').filter(l=>l.trim()&&!/^#/.test(l.trim())).length;return `<div class="cks"><div class="cks-h"><div class="cks-t" style="cursor:default">${esc(t)}</div><span class="cnt">${n} ite${n===1?'m':'ns'}</span></div>${lnHtml('ck',encodeURIComponent(ckes+'|'+t),x?x.itens:'',!ow)}</div>`}).join('')}`}
const J=(...a)=>a.join('\n');
const CKD={
'Levantamento':{'Geral':J('## Dados do local','Confirmar endereço e acesso ao imóvel','Solicitar plantas existentes, matrícula e habite-se','Fotografar todos os ambientes e fachadas','## Medição','Medir todos os ambientes (largura, comprimento e pé-direito)','Marcar portas, janelas e alturas de peitoril','Levantar pontos de elétrica, hidráulica e ar-condicionado existentes','Verificar vigas, pilares e shafts'),
 'Cozinha':J('Medir bancadas, nichos e recuos','Localizar pontos de água, esgoto e gás','Verificar posição de coifa, exaustão e quadro elétrico','Conferir eletrodomésticos existentes e suas medidas'),
 'Banheiro':J('Localizar ralos, prumadas e caimento do piso','Medir box, vaso e posição de registros','Verificar ventilação e janela'),
 'Lavabo':J('Medir o espaço e a posição da porta','Localizar pontos de água e esgoto'),
 'Quarto':J('Medir paredes livres e posição de tomadas','Localizar ponto de ar-condicionado e iluminação','Conferir orientação solar e ventilação'),
 'Sala':J('Medir paredes e pontos de TV e rede','Conferir circulação e aberturas','Verificar iluminação natural'),
 'Área externa':J('Medir desníveis e áreas permeáveis','Localizar pontos de água, luz e drenagem','Fotografar a vegetação existente'),
 'Escritório':J('Medir paredes e pontos de rede e energia','Verificar iluminação natural e ruído'),
 'Lavanderia':J('Localizar pontos de água, esgoto e ralos','Medir tanque, máquinas e espaço de varal'),
 'Closet':J('Medir paredes e pé-direito','Conferir pontos de iluminação e ventilação')},
'Estudo preliminar':{'Geral':J('## Briefing','Conferir o layout com o briefing do cliente','Conferir fluxos e circulação (mínimo de 80 cm)','Conferir áreas mínimas e acessibilidade','## Pontos de apoio','Conferir tomadas, água e ar-condicionado','Conferir posição de portas e abertura de folhas'),
 'Cozinha':J('Triângulo de trabalho (pia, fogão e geladeira)','Espaço para eletrodomésticos e bancada de apoio','Circulação entre bancadas (mínimo de 90 cm)','Posição de lixeira, despensa e área de serviço'),
 'Banheiro':J('Área de box e circulação','Posição de vaso, lavatório e nicho','Abertura de porta sem conflito'),
 'Lavabo':J('Circulação em frente ao vaso e ao lavatório','Abertura da porta sem conflito'),
 'Quarto':J('Cama com circulação dos dois lados','Armário ou closet e abertura de portas','Pontos de cabeceira e ar-condicionado'),
 'Sala':J('Distância entre sofá e TV','Circulação e mesa de jantar','Posição dos móveis em relação aos pontos'),
 'Área externa':J('Fluxos e áreas de permanência','Pontos de água, luz e drenagem'),
 'Escritório':J('Posição da mesa e luz natural','Pontos de rede, energia e armazenamento'),
 'Lavanderia':J('Fluxo entre máquinas, tanque e bancada','Espaço para varal e armazenamento'),
 'Closet':J('Circulação interna e abertura de portas','Divisão de cabideiros, gavetas e nichos')},
'Projeto criativo':{'Geral':J('## Antes de renderizar','Conferir materiais e acabamentos no 3D','Conferir iluminação e pontos de luz','Conferir escala, alturas e proporções','Revisar com a equipe','## Entrega','Gerar renders e montar a apresentação','Marcar reunião de apresentação com o cliente','Inserir documentos no portal do cliente','Solicitar aprovação pelo portal'),
 'Cozinha':J('Marcenaria: portas, puxadores e acabamentos','Bancada e cuba (material e altura)','Revestimento de parede e backsplash','Iluminação sob armários'),
 'Banheiro':J('Revestimentos de piso e parede','Louças, metais e nichos','Iluminação do espelho e do ambiente'),
 'Lavabo':J('Bancada, cuba e espelho','Iluminação e revestimento de destaque'),
 'Quarto':J('Cabeceira e marcenaria','Iluminação de ambiente e de leitura','Cortinas, tapetes e decoração'),
 'Sala':J('Mobiliário e circulação','Painel de TV e marcenaria','Iluminação geral e de destaque','Cortinas, tapetes e decoração'),
 'Área externa':J('Paisagismo e pisos','Iluminação externa e mobiliário'),
 'Escritório':J('Bancada, armazenamento e ergonomia','Iluminação de tarefa'),
 'Lavanderia':J('Marcenaria e bancada','Revestimentos e iluminação'),
 'Closet':J('Distribuição interna e acabamentos','Iluminação e espelho')},
'Projeto executivo':{'Geral':J('## Revisão final','Conferir cotas, níveis e legendas','Compatibilizar elétrica, hidráulica e marcenaria','Conferir pranchas e carimbo','Atualizar o memorial descritivo'),
 'Demolição':J('Identificar paredes e elementos a demolir','Conferir paredes estruturais com o engenheiro','Indicar descarte de entulho','Marcar áreas de proteção'),
 'Construção':J('Planta de paredes novas com cotas','Vãos de portas e janelas com alturas','Vergas, contravergas e níveis','Rebaixos e desníveis'),
 'Pontos elétricos':J('Tomadas e interruptores com altura e posição','Pontos de ar-condicionado e dreno','Pontos de TV, rede e som','Quadro de cargas e circuitos dedicados','Conferir conflitos com a marcenaria'),
 'Pontos hidráulicos':J('Pontos de água fria e quente com altura','Esgoto e ralos com caimento','Pontos de gás','Registros e acessos para manutenção'),
 'Gesso e forro':J('Planta de forro com cotas e níveis','Rebaixos, sancas e cortineiros','Alçapões de manutenção','Posição das luminárias em relação ao forro'),
 'Iluminação':J('Planta de pontos de luz com legenda','Luminárias, temperatura de cor e potência','Circuitos e interruptores (setorização)','Fitas de LED e perfis'),
 'Revestimentos':J('Paginação de piso e paredes','Sentido, juntas e rodapés','Memorial com marca, código e formato','Requadros e soleiras','Quantitativo com perdas'),
 'Marcenaria':J('## Detalhamento','Vistas, cortes e planta baixa com cotas','Ferragens, puxadores e acabamentos','Conflitos com elétrica e hidráulica','Medidas conferidas no local','Lista de materiais e prazos'),
 'Marmoraria':J('Desenho de bancadas, frontões e soleiras','Recortes de cuba e cooktop','Espessura e acabamento','Medidas conferidas no local'),
 'Esquadrias e vidros':J('Tipologia, medidas e cores','Sentido de abertura','Vidros: espessura e película','Peitoris e alturas'),
 'Louças e metais':J('Especificação com marca e código','Alturas de instalação','Compatibilidade com os pontos hidráulicos'),
 'Pintura':J('Cores, marcas e acabamentos por ambiente','Preparo de superfícies','Teto, rodapé e esquadrias'),
 'Ar-condicionado':J('Posição de evaporadoras e condensadoras','Dreno e tubulação','Carga térmica e potência')},
'Projeto legal':{'Geral':J('## Antes de protocolar','Conferir legislação e parâmetros urbanísticos do lote','Conferir recuos, taxa de ocupação e índice de aproveitamento','Conferir áreas, quadro de áreas e carimbo das pranchas','Reunir documentos do lote e do responsável técnico','Emitir RRT do projeto','## Protocolo','Protocolar na prefeitura e registrar o número do processo','Acompanhar exigências e prazos de retorno','Arquivar o projeto aprovado e o alvará')},
'Orçamentos':{'Geral':J('Solicitar ao menos 3 orçamentos por categoria','Enviar as mesmas especificações a todos os fornecedores','Comparar prazos, garantias e condições de pagamento','Conferir quantitativos e perdas','Registrar a escolha e justificar ao cliente'),
 'Cozinha':J('Orçar marcenaria, bancada e eletrodomésticos','Conferir prazos de entrega de cada item'),
 'Banheiro':J('Orçar louças, metais e revestimentos','Conferir disponibilidade de lote e cor')},
'Obra':{'Geral':J('## Visita','Conferir a execução em relação ao projeto','Registrar fotos da visita','Anotar pendências e prazos com o responsável','Atualizar o cliente pelo portal'),
 'Cozinha':J('Pontos de água, esgoto e gás conferidos antes do revestimento','Nivelamento e caimento do piso','Medidas da marcenaria conferidas no local','Bancada: alinhamento, recortes e fixação'),
 'Banheiro':J('Teste de estanqueidade antes do revestimento','Caimento para o ralo','Altura de registros, chuveiro e louças'),
 'Quarto':J('Pontos elétricos conferidos com o projeto','Nivelamento de paredes e pisos','Forro e iluminação instalados'),
 'Sala':J('Pontos elétricos conferidos com o projeto','Nivelamento de paredes e pisos','Forro e iluminação instalados'),
 'Área externa':J('Drenagem e caimento','Pontos de iluminação e irrigação')}};
function seedCkt2(){if(CL.on&&!CL.owner)return;let ch=0;Object.entries(CKD).forEach(([e,o])=>Object.entries(o).forEach(([t,v])=>{if(!db.ckt.some(x=>x.etapa===e&&x.tipo===t)){db.ckt.push({id:uid(),etapa:e,tipo:t,itens:v});ch=1}}));if(ch)save()}
/* ===== playbook e fluxograma ===== */
const PLE=['Comercial',...GN,'Administrativo'];
function pbAdd(){db.play.push({id:uid(),etapa:'Comercial',nome:'Novo passo',oque:'',quem:'',ferr:'',docs:'',check:''});save();render()}
function pbSeed(){[['Comercial','Primeiro contato e briefing'],['Comercial','Proposta e contrato'],['Levantamento','Levantamento e medição'],['Estudo preliminar','Estudo preliminar e layout'],['Projeto criativo','Projeto criativo (3D e render)'],['Projeto executivo','Projeto executivo'],['Obra','Acompanhamento de obra'],['Administrativo','Entrega e pós-obra']].forEach(([e,n])=>db.play.push({id:uid(),etapa:e,nome:n,oque:'',quem:'',ferr:'',docs:'',check:''}));save();render()}
function pbSet(id,f,v){const x=db.play.find(y=>y.id===id);if(x){x[f]=v;save();render()}}
function pbMove(id,d){const x=db.play.find(y=>y.id===id);if(!x)return;const g=db.play.filter(y=>y.etapa===x.etapa),o=g[g.indexOf(x)+d];if(!o)return;ordFix(db.play);db.play.splice(db.play.indexOf(x),1);db.play.splice(db.play.indexOf(o)+(d>0?1:0),0,x);delete x._o;ordFix(db.play);save();render()}
function mapHtml(){const ow=OW(),f=(x,k,l,tag)=>ow?`<div><label>${l}</label>${tag==='t'?`<textarea class="ci tcs" style="min-height:70px" onchange="pbSet('${x.id}','${k}',this.value)">${esc(x[k])}</textarea>`:`<input class="ci" style="width:100%" value="${esc(x[k])}" onchange="pbSet('${x.id}','${k}',this.value)">`}</div>`:(x[k]?`<div><label>${l}</label><div style="white-space:pre-wrap">${esc(x[k])}</div></div>`:'');
const card=x=>`<div class="tcard"><div class="tctop">${ow?`<input class="ci" style="flex:1;min-width:180px;font-weight:600" value="${esc(x.nome)}" onchange="pbSet('${x.id}','nome',this.value)" aria-label="Passo"><select class="ci" onchange="pbSet('${x.id}','etapa',this.value)">${opts(PLE,x.etapa)}</select><button class="x" onclick="pbMove('${x.id}',-1)" title="Subir">↑</button><button class="x" onclick="pbMove('${x.id}',1)" title="Descer">↓</button><button class="x" onclick="delRow('play','${x.id}',this)" aria-label="Excluir">×</button>`:`<b>${esc(x.nome)}</b>`}</div><div class="vgr">${f(x,'oque','O que fazer','t')}${f(x,'check','Checklist (uma linha por item)','t')}</div><div class="ofg" style="margin:8px 0 0">${f(x,'quem','Quem')}${f(x,'ferr','Programas e ferramentas')}${f(x,'docs','Documentos modelo')}</div></div>`;
return `<div class="top" style="margin-bottom:6px"><h2 style="margin:0">Mapeamento de processos <span class="cnt">manual do escritório</span></h2>${ow?`<button class="btn" onclick="pbAdd()">+ Novo passo</button>`:''}</div><p class="more" style="margin-bottom:12px">Playbook em cartões por etapa: o que fazer, quem, programas, documentos e checklist. A ordem dos cartões define o fluxograma.</p>`+(db.play.length?PLE.filter(e=>db.play.some(x=>x.etapa===e)).map(e=>`<h4 class="qh">${e}</h4>${db.play.filter(x=>x.etapa===e).map(card).join('')}`).join(''):`<p class="empty">Nenhum passo ainda. ${ow?'<button class="btn ghost" onclick="pbSeed()">Criar passos sugeridos</button>':''}</p>`)}
function flxHtml(){const l=PLE.flatMap(e=>db.play.filter(x=>x.etapa===e));if(!l.length)return '<p class="empty">O fluxograma é gerado a partir dos passos do Mapeamento. Crie os passos lá primeiro.</p>';
const W=190,H=74,GX=36,GY=46,N=4,rows=Math.ceil(l.length/N),vw=Math.min(l.length,N)*W+(Math.min(l.length,N)-1)*GX,vh=rows*H+(rows-1)*GY,pos=i=>({x:(i%N)*(W+GX),y:Math.floor(i/N)*(H+GY)}),
wrap=t=>{let a='',b='';(t||'').split(' ').forEach(w=>{if(!b&&(a+' '+w).trim().length<=22)a=(a+' '+w).trim();else b=(b+' '+w).trim()});return [a,b.length>22?b.slice(0,21)+'…':b]};let g='';
l.forEach((x,i)=>{const p=pos(i),c=PAL[PLE.indexOf(x.etapa)%PAL.length],[a,b]=wrap(x.nome);
if(i<l.length-1){const q=pos(i+1);g+=i%N===N-1?`<path d="M${p.x+W/2} ${p.y+H} V${p.y+H+GY/2} H${q.x+W/2} V${q.y}" fill="none" stroke="var(--nude)" stroke-width="2" marker-end="url(#ar)"/>`:`<path d="M${p.x+W} ${p.y+H/2} H${q.x}" fill="none" stroke="var(--nude)" stroke-width="2" marker-end="url(#ar)"/>`}
g+=`<rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="12" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="1.5"/><text x="${p.x+10}" y="${p.y+16}" font-size="11" fill="${c}" font-weight="700">${i+1} · ${esc(x.etapa)}</text><text x="${p.x+W/2}" y="${p.y+38}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--ink)">${esc(a)}</text><text x="${p.x+W/2}" y="${p.y+54}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--ink)">${esc(b)}</text>${x.quem?`<text x="${p.x+W/2}" y="${p.y+68}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${esc(x.quem.slice(0,30))}</text>`:''}`});
return `<h2 style="margin-bottom:4px">Fluxograma de processos</h2><p class="more" style="margin-bottom:12px">Gerado automaticamente dos passos do Mapeamento. Para editar, renomeie ou reordene (↑ ↓) lá, e o desenho se atualiza.</p><div class="tw"><svg viewBox="-4 -4 ${vw+8} ${vh+8}" style="width:100%;min-width:640px;max-width:${vw+8}px"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--nude)"/></marker></defs>${g}</svg></div>`}
/* ===== espaço pessoal (privado) ===== */
