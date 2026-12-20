/* ===== obra.js: Orçamento de obra (quantitativos automáticos) =====
   Módulo carregado pelo index.html. Todos os nomes usam o prefixo obq/OBQ para não colidir com o sistema.
   Para criar um novo cálculo, basta acrescentar uma entrada em OBQ_DEF (veja "estaca" como modelo). */
const OBQ_ET=[['prel','Serviços preliminares'],['fund','Fundação'],['estr','Estrutura'],['alv','Alvenaria'],['cob','Cobertura'],['inst','Instalações'],['rev','Revestimentos e contrapiso'],['esq','Esquadrias e vidros'],['pint','Pintura'],['out','Outros']];
const OBQ_TIPOS=['Material','Mão de obra','Serviço','Equipamento'];
const obqSlug=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40);
const obqL=(m,q)=>Object.assign({},m,{q:Number.isFinite(q)?q:0});
const obqConc=i=>({k:'conc_'+obqSlug(i.fck),n:'Concreto usinado fck '+i.fck+' MPa',u:'m³',t:'Material',p:5});
const OBQ_ACO={k:'aco',n:'Aço CA-50',u:'kg',t:'Material',p:10};
const OBQ_FORMA={k:'forma',n:'Forma de madeira (área de contato)',u:'m²',t:'Material',p:10};
const OBQ_ESC={k:'escav',n:'Escavação',u:'m³',t:'Serviço',p:0};
const OBQ_IMP={k:'imperm',n:'Impermeabilização',u:'m²',t:'Material',p:5};
const OBQ_MAGRO={k:'conc_magro',n:'Concreto magro (lastro)',u:'m³',t:'Material',p:5};
const obqFck={k:'fck',l:'fck do concreto',u:'MPa',t:'sel',o:[20,25,30,35,40],d:25};
const obqTaxa=d=>({k:'taxa',l:'Taxa de aço',u:'kg/m³',d});
const OBQ_DEF={
estaca:{et:'fund',n:'Estacas',nota:'Volume = π × (diâmetro/2)² × comprimento × nº de estacas. A escavação usa o mesmo volume. O aço é estimado pela taxa (kg por m³ de concreto): ajuste conforme o projeto estrutural.',
 in:[{k:'qtd',l:'Nº de estacas',d:10},{k:'dia',l:'Diâmetro',u:'cm',d:30},{k:'comp',l:'Comprimento de cada estaca',u:'m',d:6},obqFck,obqTaxa(60)],
 calc:i=>{const v=i.qtd*Math.PI*Math.pow(i.dia/200,2)*i.comp;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_ESC,v)]}},
bloco:{et:'fund',n:'Blocos de coroamento / sapatas',nota:'Concreto = comprimento × largura × altura × quantidade. Formas = perímetro × altura. A escavação considera a folga lateral nos 4 lados e 5 cm de lastro de concreto magro. Aço pela taxa.',
 in:[{k:'qtd',l:'Quantidade',d:6},{k:'c',l:'Comprimento',u:'m',d:1},{k:'l',l:'Largura',u:'m',d:1},{k:'h',l:'Altura',u:'m',d:0.6},{k:'folga',l:'Folga lateral da escavação (cada lado)',u:'m',d:0.2},obqFck,obqTaxa(100)],
 calc:i=>{const v=i.qtd*i.c*i.l*i.h;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.qtd*2*(i.c+i.l)*i.h),obqL(OBQ_MAGRO,i.qtd*(i.c+0.1)*(i.l+0.1)*0.05),obqL(OBQ_ESC,i.qtd*(i.c+2*i.folga)*(i.l+2*i.folga)*(i.h+0.05))]}},
baldrame:{et:'fund',n:'Baldrames',nota:'Concreto = comprimento × largura × altura. Formas nas 2 laterais. Impermeabilização no topo e nas 2 laterais. Aço pela taxa.',
 in:[{k:'comp',l:'Comprimento total',u:'m',d:40},{k:'larg',l:'Largura',u:'cm',d:15},{k:'alt',l:'Altura',u:'cm',d:30},obqFck,obqTaxa(90)],
 calc:i=>{const b=i.larg/100,h=i.alt/100,v=i.comp*b*h;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.comp*2*h),obqL(OBQ_IMP,i.comp*(b+2*h))]}},
radier:{et:'fund',n:'Radier',nota:'Concreto = área × espessura. Formas apenas nas laterais (perímetro × espessura). Aço pela taxa.',
 in:[{k:'area',l:'Área',u:'m²',d:60},{k:'esp',l:'Espessura',u:'cm',d:12},{k:'per',l:'Perímetro (formas laterais)',u:'m',d:32},obqFck,obqTaxa(80)],
 calc:i=>{const v=i.area*i.esp/100;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.per*i.esp/100)]}},
pilar:{et:'estr',n:'Pilares',nota:'Concreto = seção × altura × quantidade. Formas nas 4 faces. Aço pela taxa.',
 in:[{k:'qtd',l:'Quantidade',d:10},{k:'b',l:'Largura da seção',u:'cm',d:20},{k:'h',l:'Profundidade da seção',u:'cm',d:30},{k:'alt',l:'Altura',u:'m',d:3},obqFck,obqTaxa(110)],
 calc:i=>{const v=i.qtd*(i.b/100)*(i.h/100)*i.alt;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.qtd*2*((i.b+i.h)/100)*i.alt)]}},
viga:{et:'estr',n:'Vigas',nota:'Concreto = comprimento × largura × altura. Formas = fundo + 2 laterais. Aço pela taxa.',
 in:[{k:'comp',l:'Comprimento total',u:'m',d:60},{k:'b',l:'Largura',u:'cm',d:15},{k:'h',l:'Altura',u:'cm',d:40},obqFck,obqTaxa(100)],
 calc:i=>{const v=i.comp*(i.b/100)*(i.h/100);return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.comp*(i.b+2*i.h)/100)]}},
laje:{et:'estr',n:'Laje maciça',nota:'Concreto = área × espessura. Formas = área da laje. Aço pela taxa.',
 in:[{k:'area',l:'Área',u:'m²',d:80},{k:'esp',l:'Espessura',u:'cm',d:10},obqFck,obqTaxa(90)],
 calc:i=>{const v=i.area*i.esp/100;return [obqL(obqConc(i),v),obqL(OBQ_ACO,v*i.taxa),obqL(OBQ_FORMA,i.area)]}},
alvenaria:{et:'alv',n:'Alvenaria de vedação',nota:'Blocos por m² = 1 ÷ ((comprimento + junta) × (altura + junta)). A argamassa de assentamento soma as juntas horizontais e verticais. A área líquida desconta os vãos (portas e janelas).',
 in:[{k:'area',l:'Área bruta de paredes',u:'m²',d:120},{k:'vaos',l:'Área de vãos (portas e janelas)',u:'m²',d:15},{k:'comp',l:'Comprimento do bloco',u:'cm',d:39},{k:'alt',l:'Altura do bloco',u:'cm',d:19},{k:'esp',l:'Espessura da parede',u:'cm',d:14},{k:'junta',l:'Espessura da junta',u:'cm',d:1}],
 calc:i=>{const a=Math.max(0,i.area-i.vaos),pc=1/(((i.comp+i.junta)/100)*((i.alt+i.junta)/100)),jh=100/(i.alt+i.junta),vh=jh*(i.esp/100)*(i.junta/100),jv=(100/(i.comp+i.junta))*(100/(i.alt+i.junta)),vv=jv*(i.esp/100)*(i.junta/100)*(i.alt/100);
  return [obqL({k:'bloco_'+obqSlug(i.esp+'x'+i.alt+'x'+i.comp),n:'Bloco '+i.esp+'×'+i.alt+'×'+i.comp+' cm',u:'un',t:'Material',p:5},a*pc),obqL({k:'arg_assent',n:'Argamassa de assentamento',u:'m³',t:'Material',p:10},a*(vh+vv))]}},
telhado:{et:'cob',n:'Telhado',nota:'Área real = área em planta × √(1 + inclinação²). Telhas = área real × telhas por m². A estrutura é orçada por m² de telhado.',
 in:[{k:'planta',l:'Área do telhado em planta',u:'m²',d:100},{k:'incl',l:'Inclinação',u:'%',d:30},{k:'tm2',l:'Telhas por m²',u:'un',d:16},{k:'cum',l:'Cumeeira',u:'m',d:0}],
 calc:i=>{const r=i.planta*Math.sqrt(1+Math.pow(i.incl/100,2));return [obqL({k:'telha',n:'Telha',u:'un',t:'Material',p:5},r*i.tm2),obqL({k:'est_telhado',n:'Estrutura do telhado (madeiramento)',u:'m²',t:'Material',p:5},r),obqL({k:'cumeeira',n:'Cumeeira',u:'m',t:'Material',p:5},i.cum)]}},
reboco:{et:'rev',n:'Emboço / reboco',nota:'Volume de argamassa = área × espessura. Informe a soma das faces a revestir (internas e externas).',
 in:[{k:'area',l:'Área a revestir',u:'m²',d:200},{k:'esp',l:'Espessura',u:'cm',d:2}],
 calc:i=>[obqL({k:'arg_reboco',n:'Argamassa de emboço/reboco',u:'m³',t:'Material',p:15},i.area*i.esp/100)]},
contrapiso:{et:'rev',n:'Contrapiso',nota:'Volume de argamassa = área × espessura.',
 in:[{k:'area',l:'Área',u:'m²',d:100},{k:'esp',l:'Espessura',u:'cm',d:5}],
 calc:i=>[obqL({k:'arg_contrapiso',n:'Argamassa de contrapiso',u:'m³',t:'Material',p:10},i.area*i.esp/100)]},
piso:{et:'rev',n:'Piso / revestimento cerâmico',nota:'Piso = área (com perda). Argamassa colante e rejunte pelo consumo por m² informado.',
 in:[{k:'area',l:'Área',u:'m²',d:100},{k:'colante',l:'Consumo de argamassa colante',u:'kg/m²',d:5},{k:'rejunte',l:'Consumo de rejunte',u:'kg/m²',d:0.5}],
 calc:i=>[obqL({k:'piso',n:'Piso / revestimento cerâmico',u:'m²',t:'Material',p:10},i.area),obqL({k:'arg_colante',n:'Argamassa colante',u:'kg',t:'Material',p:5},i.area*i.colante),obqL({k:'rejunte',n:'Rejunte',u:'kg',t:'Material',p:5},i.area*i.rejunte)]},
pintura:{et:'pint',n:'Pintura',nota:'Tinta (L) = área × demãos ÷ rendimento. O selador usa o mesmo rendimento.',
 in:[{k:'area',l:'Área a pintar',u:'m²',d:300},{k:'dem',l:'Demãos de tinta',d:2},{k:'sel',l:'Demãos de selador',d:1},{k:'rend',l:'Rendimento por demão',u:'m²/L',d:10}],
 calc:i=>[obqL({k:'tinta',n:'Tinta',u:'L',t:'Material',p:5},i.rend>0?i.area*i.dem/i.rend:0),obqL({k:'selador',n:'Selador',u:'L',t:'Material',p:5},i.rend>0?i.area*i.sel/i.rend:0)]},
livre:{et:'*',n:'Item livre',nota:'Para qualquer item sem cálculo automático (mão de obra, instalações, esquadrias…): informe a descrição, a unidade e a quantidade.',
 in:[{k:'desc',l:'Descrição',t:'txt',d:''},{k:'und',l:'Unidade',t:'txt',d:'un'},{k:'qtd',l:'Quantidade',d:1},{k:'tipo',l:'Tipo',t:'sel',s:1,o:OBQ_TIPOS,d:'Material'}],
 calc:i=>[obqL({k:'lv_'+obqSlug(i.desc)+'_'+obqSlug(i.und),n:i.desc||'Item livre',u:i.und||'un',t:OBQ_TIPOS.includes(i.tipo)?i.tipo:'Material',p:0},i.qtd)]}
};
let obqSel='',obqTab='res',obqOpenS={},obqCol={};
const obqF=n=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const obqCur=()=>(db.obq||[]).find(x=>x.id===obqSel);
const obqName=s=>s.nome||(OBQ_DEF[s.tp]||{n:'Serviço'}).n;
const obqFn=id=>(db.forn.find(x=>x.id===id)||{}).nome||'Fornecedor removido';
function obqNum(f,v){return f.t==='txt'||f.s?String(v==null?'':v):(Number(String(v).replace(',','.'))||0)}
function obqInp(s){const d=OBQ_DEF[s.tp],o={};if(!d)return o;d.in.forEach(f=>{o[f.k]=obqNum(f,s.i&&s.i[f.k]!=null?s.i[f.k]:f.d)});return o}
function obqSLines(s){const d=OBQ_DEF[s.tp];if(!d)return [];try{return d.calc(obqInp(s)).filter(l=>l&&l.q>0&&isFinite(l.q))}catch(e){return []}}
function obqVals(b,et,l){const has=b.pd&&b.pd[l.k]!=null,pd=Number(has?b.pd[l.k]:l.p)||0,pr=(b.pr&&b.pr[et+'|'+l.k])||{},pu=Number(pr.p)||0,qc=l.q*(1+pd/100);return {pd,qc,pu,f:pr.f||'',tot:qc*pu}}
function obqCalc(b){const E={};
(b.serv||[]).forEach(s=>obqSLines(s).forEach(l=>{const m=E[s.et]=E[s.et]||{},x=m[l.k]=m[l.k]||{k:l.k,n:l.n,u:l.u,t:l.t,p:l.p,q:0};x.q+=l.q}));
const et=[],byT={};let cd=0,miss=0;
OBQ_ET.forEach(([id,nm])=>{const m=E[id];if(!m)return;const lines=Object.values(m).map(x=>Object.assign({},x,obqVals(b,id,x))),tot=lines.reduce((a,x)=>a+x.tot,0);lines.forEach(x=>{byT[x.t]=(byT[x.t]||0)+x.tot;if(!x.pu)miss++});cd+=tot;et.push({id,n:nm,lines,tot})});
const bdi=cd*(Number(b.bdi)||0)/100;return {et,cd,bdi,total:cd+bdi,byT,miss}}
/* ---- ações ---- */
function obqNew(){db.obq=db.obq||[];const b={id:uid(),nome:'Orçamento de obra',pid:'',area:'',bdi:0,data:iso(new Date()),serv:[],pr:{},pd:{}};db.obq.push(b);obqSel=b.id;obqTab='srv';save();render()}
function obqDup(){const b=obqCur();if(!b)return;const n=JSON.parse(JSON.stringify(b));n.id=uid();n.nome=b.nome+' (cópia)';n.serv.forEach(s=>{s.id=uid()});delete n._o;db.obq.push(n);obqSel=n.id;save();render()}
function obqDel(btn){const b=obqCur();if(!b||!sure(btn,'obq'+b.id))return;db.obq=db.obq.filter(x=>x.id!==b.id);obqSel='';save();render()}
function obqSetB(f,v){const b=obqCur();if(!b)return;b[f]=v;save();render()}
function obqAddS(et,tp){const b=obqCur();if(!b||!tp)return;const s={id:uid(),et,tp,nome:'',i:{}};b.serv.push(s);obqOpenS[s.id]=true;obqCol[et]=false;save();render()}
function obqSetS(sid,f,v){const b=obqCur(),s=b&&b.serv.find(x=>x.id===sid);if(s){s[f]=v;save();render()}}
function obqIn(sid,k,v){const b=obqCur(),s=b&&b.serv.find(x=>x.id===sid);if(s){s.i=s.i||{};s.i[k]=v;save();render()}}
function obqDupS(sid){const b=obqCur(),s=b&&b.serv.find(x=>x.id===sid);if(!s)return;const n=JSON.parse(JSON.stringify(s));n.id=uid();n.nome=obqName(s)+' (cópia)';b.serv.splice(b.serv.indexOf(s)+1,0,n);obqOpenS[n.id]=true;save();render()}
function obqDelS(sid,btn){const b=obqCur();if(!b||!sure(btn,'obqs'+sid))return;b.serv=b.serv.filter(x=>x.id!==sid);save();render()}
function obqPr(key,f,v){const b=obqCur();if(!b)return;b.pr=b.pr||{};const x=b.pr[key]=b.pr[key]||{};if(f==='p')x.p=Number(String(v).replace(',','.'))||0;else x.f=v;save();render()}
function obqPd(k,v){const b=obqCur();if(!b)return;b.pd=b.pd||{};if(v===''||v==null)delete b.pd[k];else b.pd[k]=Number(String(v).replace(',','.'))||0;save();render()}
function obqRep(et,k){const b=obqCur();if(!b)return;const src=b.pr&&b.pr[et+'|'+k];if(!src){toast('Informe primeiro o preço e o fornecedor desta linha.');return}let n=0;obqCalc(b).et.forEach(E=>{if(E.id!==et&&E.lines.some(l=>l.k===k)){b.pr[E.id+'|'+k]=Object.assign({},src);n++}});save();render();toast(n?'Preço e fornecedor aplicados em '+n+(n>1?' outras etapas.':' outra etapa.'):'Esse item não aparece em outras etapas.')}
/* ---- telas ---- */
function obqView(){
if(!OW())return '<h1>Orçamento de obra</h1><p class="empty">Esta área é restrita à proprietária.</p>';
db.obq=db.obq||[];const b=obqCur();if(!b){obqSel='';return obqList()}return obqEditor(b)}
function obqList(){const l=db.obq;
return `<div class="top"><div><h1>Orçamento de obra</h1><p class="lead" style="text-transform:none">Quantitativos calculados automaticamente por etapa e serviço, com preços e fornecedores informados por você.</p></div><button class="btn" onclick="obqNew()">Novo orçamento de obra</button></div>`+(l.length?`<div class="tw"><table style="min-width:640px"><tr><th>Orçamento</th><th>Projeto</th><th>Área</th><th>Custo direto</th><th>Valor total</th></tr>${l.map(b=>{const c=obqCalc(b);return `<tr><td><button class="nm" onclick="obqSel='${b.id}';obqTab='res';render()">${esc(b.nome)}</button><small>${fd(b.data)}</small></td><td>${esc(pn(b.pid))||'—'}</td><td>${b.area?obqF(b.area)+' m²':'—'}</td><td>${brl(c.cd)}</td><td><b>${brl(c.total)}</b></td></tr>`}).join('')}</table></div>`:'<p class="empty">Nenhum orçamento de obra ainda. Crie o primeiro, adicione os serviços de cada etapa (estacas, baldrames, alvenaria…) e o sistema calcula os quantitativos.</p>')}
function obqEditor(b){const c=obqCalc(b);b.serv=b.serv||[];b.pr=b.pr||{};b.pd=b.pd||{};
const tabs=[['res','Resumo'],['srv','Serviços e cálculos'],['buy','Compras por etapa'],['for','Por fornecedor']],body=obqTab==='srv'?obqSrv(b,c):obqTab==='buy'?obqBuy(b,c):obqTab==='for'?obqForn(b,c):obqRes(b,c);
return `<div class="top"><div><button class="lnk" style="margin:0" onclick="obqSel='';render()">← Orçamentos de obra</button><br><input class="ti" style="font-size:26px;font-weight:700;width:min(560px,100%)" value="${esc(b.nome)}" onchange="obqSetB('nome',this.value)" aria-label="Nome do orçamento"></div><div class="tools"><button class="btn ghost" onclick="obqDup()">Duplicar</button><button class="btn ghost" onclick="obqDel(this)">Excluir</button></div></div><div class="tabs2">${tabs.map(([k,n])=>`<button class="${obqTab===k?'on':''}" onclick="obqTab='${k}';render()">${n}</button>`).join('')}</div>${body}`}
function obqRes(b,c){const mx=Math.max(1,...c.et.map(e=>e.tot)),tt=Object.entries(c.byT).filter(e=>e[1]>0);
const dados=`<div class="tcard"><h3>Dados do orçamento</h3><div class="ofg"><div><label>Projeto (opcional)</label><select onchange="obqSetB('pid',this.value)">${psel(b.pid)}</select></div><div><label>Área construída (m²)</label><input type="number" step="any" min="0" value="${esc(b.area||'')}" onchange="obqSetB('area',this.value)"></div><div><label>BDI sobre o custo direto (%)</label><input type="number" step="any" min="0" value="${esc(b.bdi||0)}" onchange="obqSetB('bdi',this.value)"></div></div><p class="more">O BDI cobre despesas indiretas, impostos e lucro. Deixe 0 para ver só o custo direto.</p></div>`;
if(!c.et.length)return dados+`<p class="empty">Nenhum serviço ainda. Vá em <button class="lnk" style="margin:0" onclick="obqTab='srv';render()">Serviços e cálculos</button>, adicione os serviços de cada etapa e preencha as medidas. Depois informe preços e fornecedores em Compras por etapa.</p>`;
return `<div class="kp">${[['Custo direto',brl(c.cd)],['BDI ('+obqF(b.bdi||0)+'%)',brl(c.bdi)],['Valor total',brl(c.total)],['Valor por m²',Number(b.area)>0?brl(c.total/Number(b.area)):'—']].map(([a,v])=>`<div><small>${a}</small><b class="sm">${v}</b></div>`).join('')}</div>${c.miss?`<p class="more" style="margin-bottom:14px">${c.miss} ite${c.miss===1?'m':'ns'} ainda sem preço. Preencha em <button class="lnk" style="margin:0" onclick="obqTab='buy';render()">Compras por etapa</button>.</p>`:''}
<h3 class="sec" style="margin-top:0">Valor por etapa</h3>${c.et.map(e=>`<div class="bar2" style="grid-template-columns:200px 1fr 130px 52px"><span>${esc(e.n)}</span><i style="width:${e.tot/mx*100}%"></i><b>${brl(e.tot)}</b><small>${c.cd>0?Math.round(e.tot/c.cd*100):0}%</small></div>`).join('')}
${tt.length?`<h3 class="sec">Por tipo de custo</h3><div class="tw"><table style="min-width:360px"><tr><th>Tipo</th><th>Valor</th></tr>${tt.map(([t,v])=>`<tr><td>${esc(t)}</td><td><b>${brl(v)}</b></td></tr>`).join('')}</table></div>`:''}<div style="margin-top:22px">${dados}</div>`}
function obqSrv(b,c){
const fld=(s,f)=>{const v=s.i&&s.i[f.k]!=null?s.i[f.k]:f.d,h=`obqIn('${s.id}','${f.k}',this.value)`;return `<div><label>${esc(f.l)}${f.u?' ('+esc(f.u)+')':''}</label>${f.t==='sel'?`<select onchange="${h}">${f.o.map(o=>`<option${String(o)===String(v)?' selected':''}>${esc(o)}</option>`).join('')}</select>`:f.t==='txt'?`<input value="${esc(v)}" onchange="${h}">`:`<input type="number" step="any" min="0" value="${esc(v)}" onchange="${h}">`}</div>`};
const card=s=>{const d=OBQ_DEF[s.tp];if(!d)return '';const o=!!obqOpenS[s.id],ls=obqSLines(s),vs=ls.map(l=>obqVals(b,s.et,l)),tot=vs.reduce((a,x)=>a+x.tot,0);
return `<div class="tcard"><div class="tctop" style="margin:0;flex-wrap:nowrap"><button class="chvb" onclick="obqOpenS['${s.id}']=!obqOpenS['${s.id}'];render()" aria-label="Abrir ou fechar"><span class="chv${o?' o':''}">›</span></button><input class="ti" style="flex:1;min-width:120px;font-weight:600" value="${esc(obqName(s))}" onchange="obqSetS('${s.id}','nome',this.value)" aria-label="Nome do serviço"><span class="mu" style="white-space:nowrap">${esc(d.n)}</span><b style="white-space:nowrap">${tot?brl(tot):''}</b><button class="x" title="Duplicar" onclick="obqDupS('${s.id}')">⧉</button><button class="x" onclick="obqDelS('${s.id}',this)" aria-label="Excluir serviço">×</button></div>
${o?`<div class="ofg" style="margin-top:12px">${d.in.map(f=>fld(s,f)).join('')}</div>${d.nota?`<p class="more">${esc(d.nota)}</p>`:''}${ls.length?`<div class="tw"><table style="min-width:520px"><tr><th>Item calculado</th><th>Qtd. calculada</th><th>Com perda</th><th>Und</th><th>Valor</th></tr>${ls.map((l,j)=>`<tr><td>${esc(l.n)}</td><td>${obqF(l.q)}</td><td>${obqF(vs[j].qc)}</td><td>${esc(l.u)}</td><td>${vs[j].pu?brl(vs[j].tot):'<span class="mu">sem preço</span>'}</td></tr>`).join('')}</table></div>`:'<p class="more">Preencha as medidas para calcular.</p>'}`:`<div style="margin-top:8px">${ls.map(l=>`<span class="chip">${obqF(l.q)} ${esc(l.u)} · ${esc(l.n)}</span>`).join('')||'<small class="mu">Sem quantidades ainda.</small>'}</div>`}</div>`};
return `<p class="more" style="margin-bottom:14px">Adicione os serviços de cada etapa e preencha as medidas: os quantitativos são calculados na hora. Os preços e fornecedores são informados na aba Compras por etapa.</p>`+OBQ_ET.map(([id,nm])=>{const ss=b.serv.filter(s=>s.et===id),E=c.et.find(e=>e.id===id),o=!obqCol[id],opts2=Object.entries(OBQ_DEF).filter(([k,d])=>d.et===id||d.et==='*');
return `<div class="cks"><div class="cks-h"><button class="chvb" onclick="obqCol['${id}']=!obqCol['${id}'];render()" aria-label="Abrir ou fechar"><span class="chv${o?' o':''}">›</span></button><div class="cks-t" style="cursor:default">${esc(nm)}</div><span class="cnt">${ss.length} serviço${ss.length===1?'':'s'}</span><b>${E&&E.tot?brl(E.tot):''}</b></div>${o?ss.map(card).join('')+`<select class="ci" aria-label="Adicionar serviço" onchange="obqAddS('${id}',this.value)"><option value="">+ Adicionar serviço em ${esc(nm)}…</option>${opts2.map(([k,d])=>`<option value="${k}">${esc(d.n)}</option>`).join('')}</select>`:''}</div>`}).join('')}
function obqBuy(b,c){if(!c.et.length)return '<p class="empty">Adicione serviços em Serviços e cálculos para ver aqui o que precisa ser comprado em cada etapa.</p>';
const fo=db.forn.slice().sort((a,z)=>a.nome.localeCompare(z.nome)),cnt={};c.et.forEach(e=>e.lines.forEach(l=>{cnt[l.k]=(cnt[l.k]||0)+1}));
return `<p class="more" style="margin-bottom:6px">Resumo de compra por etapa: informe o preço unitário e o fornecedor de cada item. A perda vale para o item em todas as etapas. O botão ↧ copia o preço e o fornecedor desta linha para as outras etapas que usam o mesmo item.</p>${fo.length?'':'<p class="bn">Cadastre seus fornecedores na aba Fornecedores para poder escolhê-los aqui.</p>'}`+c.et.map(e=>`<h3 class="sec" style="margin:22px 0 8px">${esc(e.n)} <span class="cnt">${brl(e.tot)}</span></h3><div class="tw"><table class="pt" style="min-width:1000px"><tr><th>Item</th><th>Tipo</th><th>Qtd. calculada</th><th>Perda %</th><th>Qtd. a comprar</th><th>Und</th><th>Preço unit. (R$)</th><th>Fornecedor</th><th>Total</th><th></th></tr>${e.lines.map(l=>`<tr><td><b>${esc(l.n)}</b></td><td class="mu">${esc(l.t)}</td><td>${obqF(l.q)}</td><td><input type="number" step="any" min="0" class="ci" style="width:70px" value="${l.pd}" onchange="obqPd('${l.k}',this.value)" aria-label="Perda"></td><td><b>${obqF(l.qc)}</b></td><td>${esc(l.u)}</td><td><input type="number" step="any" min="0" class="ci" style="width:110px" value="${l.pu||''}" placeholder="0,00" onchange="obqPr('${e.id}|${l.k}','p',this.value)" aria-label="Preço unitário"></td><td><select class="ci" style="min-width:150px" onchange="obqPr('${e.id}|${l.k}','f',this.value)" aria-label="Fornecedor"><option value="">—</option>${fo.map(f=>`<option value="${f.id}"${f.id===l.f?' selected':''}>${esc(f.nome)}</option>`).join('')}${l.f&&!fo.some(f=>f.id===l.f)?`<option value="${l.f}" selected>Fornecedor removido</option>`:''}</select></td><td><b>${l.pu?brl(l.tot):'—'}</b></td><td>${cnt[l.k]>1?`<button class="x" title="Aplicar este preço e fornecedor nas outras etapas" onclick="obqRep('${e.id}','${l.k}')">↧</button>`:''}</td></tr>`).join('')}<tr><td colspan="8" class="mu">Subtotal de ${esc(e.n)}</td><td colspan="2"><b>${brl(e.tot)}</b></td></tr></table></div>`).join('')}
function obqForn(b,c){if(!c.et.length)return '<p class="empty">Adicione serviços e escolha os fornecedores para ver o resumo por fornecedor.</p>';
const G={};c.et.forEach(e=>e.lines.forEach(l=>{const g=G[l.f]=G[l.f]||{tot:0,by:{}};g.tot+=l.tot;(g.by[e.id]=g.by[e.id]||[]).push(l)}));
const ids=Object.keys(G).sort((a,z)=>a===''?1:z===''?-1:obqFn(a).localeCompare(obqFn(z)));
return `<p class="more" style="margin-bottom:12px">O que comprar de cada fornecedor, separado por etapa. A lista usa a quantidade com perda.</p>`+ids.map(id=>{const g=G[id];return `<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><h3 style="margin:0">${id?esc(obqFn(id)):'Sem fornecedor definido'}</h3><b>${brl(g.tot)}</b></div>${id?'':'<p class="more">Escolha o fornecedor de cada item em Compras por etapa.</p>'}${c.et.filter(e=>g.by[e.id]).map(e=>`<h4 class="qh">${esc(e.n)}<span class="cnt">${brl(g.by[e.id].reduce((a,l)=>a+l.tot,0))}</span></h4><div class="tw"><table style="min-width:560px"><tr><th>Item</th><th>Qtd. a comprar</th><th>Und</th><th>Preço unit.</th><th>Total</th></tr>${g.by[e.id].map(l=>`<tr><td>${esc(l.n)}</td><td><b>${obqF(l.qc)}</b></td><td>${esc(l.u)}</td><td>${l.pu?brl(l.pu):'—'}</td><td>${l.pu?brl(l.tot):'—'}</td></tr>`).join('')}</table></div>`).join('')}</div>`}).join('')}
