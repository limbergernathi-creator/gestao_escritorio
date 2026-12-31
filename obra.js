/* ===== obra.js (v3): Orçamento de obra (lógicas da planilha Quantitativos) =====
   Carregado pelo index.html. Prefixo obq/OBQ_ em tudo para não colidir com o sistema.
   Estrutura: OBQ_ET/OBQ_TPL são a semente; o padrão editável fica em db.cfg.obqPadrao
   (etapas > subetapas > itens, copiados para cada orçamento novo e no restaurar)
   e OBQ_BT (tipos de cálculo). Para criar um cálculo novo, acrescente uma entrada em OBQ_BT. */
const OBQ_ET=[['prel','Serviços preliminares'],['fund','Infraestrutura e fundações'],['estr','Superestrutura e vedações'],['cob','Cobertura'],['inst','Instalações'],['acab','Acabamentos e área externa'],['out','Mão de obra e outros']];
const obqD=(a,b)=>b>0?a/b:0;
const obqUp=x=>x>1e-6?Math.ceil(x-1e-6):0;
const obqSlug=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,50);
/* Regra da engenheira (conferida em 25/12/2026): as partes do traço NÃO são unidades iguais.
   1 parte de cimento = 1 saco de 50 kg (cerca de 0,036 m³ solto, 2 baldes);
   1 parte de cal = 1 saco de 20 kg (cerca de 0,036 m³ solto, 2 baldes);
   1 parte de areia/brita = 1 balde de 18 L = 0,018 m³.
   Ex.: traço 1:1:1 = 1 saco de cimento + 1 saco de cal + 1 balde de areia.
   A planilha tratava a cal como 1 balde por parte e convertia dividindo por 0,35 m³/saco,
   o que subestimava a cal em cerca de 17x; corrigido aqui.
   Margens da planilha: 5% (aço, formas, impermeabilização, reboco, graute, telhas, pintura),
   10% (concreto de estaca, argamassa de assentamento, piso). */
const obqMg=(v,m)=>v*(1+(Number(m)||0)/100);
const obqAreiaK=t=>({Fina:'afina',Grossa:'agrossa'})[t]||'amedia';
function obqBet(vol,cim,cal,areia,tipo,volAreia){const va=volAreia||0.018,tot=0.036*cim+0.036*cal+va*areia;if(!(vol>0)||!(tot>0))return {};const n=vol/tot,o={bet:n};if(cim>0)o.cim=cim*n;if(cal>0)o.cal=cal*n;if(areia>0)o[obqAreiaK(tipo)]=va*areia*n;return o}
const obqSum=(...os)=>{const r={};os.forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{r[k]=(r[k]||0)+v}));return r};
const obqH=h=>({h});
const obqN=(k,l,d,u)=>({k,l,d,u});
const OBQ_AREIA={k:'tipo',l:'Tipo de areia',t:'sel',s:1,o:['Fina','Média','Grossa'],d:'Média'};
const OBQ_TRACO=(c,cal,a)=>[obqH('Traço da argamassa (partes em volume)'),obqN('tcim','Cimento',c,'partes'),obqN('tcal','Cal',cal,'partes'),obqN('tare','Areia',a,'partes'),OBQ_AREIA];
/* reboco das paredes e reboco da laje/teto compartilham campos e conta,
   mas são tipos separados: o da laje não tem chapisco externo (pedido
   em 26/12/2026), o das paredes continua com chapisco externo. O das
   paredes ganhou área de teto (pedido em 26/12/2026): o reboco da laje
   calcula junto com o das paredes internas, mesmo traço, sem memorial
   separado na etapa. Área única de orçamento antigo saiu da tela e
   migra na abertura, sem perder o número. */
const obqRebocoIn=semChapExt=>(semChapExt
 ?[obqN('aint','Área interna (paredes ou teto)',0,'m²'),obqN('aext','Área externa',0,'m²')]
 :[obqN('aint','Área interna (paredes)',0,'m²'),obqN('aext','Área externa',0,'m²'),obqN('ateto','Área de teto',0,'m²')]).concat([
  obqH('Reboco'),obqN('ere','Espessura',1.5,'cm'),obqN('mre','Margem',5,'%'),
  obqN('ic','Interno: cimento',1,'partes'),obqN('ical','Interno: cal',2,'partes'),obqN('ia','Interno: areia',9,'partes'),{k:'it',l:'Interno: tipo de areia',t:'sel',s:1,o:['Fina','Média','Grossa'],d:'Média'},
  obqN('ec','Externo: cimento',1,'partes'),obqN('ecal','Externo: cal',1,'partes'),obqN('ea','Externo: areia',6,'partes'),{k:'et',l:'Externo: tipo de areia',t:'sel',s:1,o:['Fina','Média','Grossa'],d:'Fina'},
  obqH('Chapisco externo'),obqN('chap','Usar chapisco (1 = sim, 0 = não)',1,'un'),obqN('ech','Espessura',0.5,'cm'),obqN('cc','Cimento',1,'partes'),obqN('ca','Areia grossa',3,'partes'),
  obqH('Massa finaliza'),obqN('mcons','Rendimento por demão',1.5,'m²/kg'),obqN('mdem','Demãos',2,'un'),obqN('memb','Saco',15,'kg'),obqN('mmarg','Margem',5,'%')])
 .filter(f=>!semChapExt||!(f.h==='Chapisco externo'||['chap','ech','cc','ca'].includes(f.k)));
const obqRebocoOut=[{k:'cim',l:'Cimento (sacos 50 kg)',u:'un'},{k:'cal',l:'Cal (sacos 20 kg)',u:'un'},{k:'afina',l:'Areia fina',u:'m³'},{k:'amedia',l:'Areia média',u:'m³'},{k:'agrossa',l:'Areia grossa',u:'m³'},{k:'massa',l:'Massa finaliza (sacos de 15 kg)',u:'un'}];
function obqRebocoCalc(i,comChapExt){const ai=(i.aint>0?i.aint:0)+(i.ateto>0?i.ateto:0),ae=i.aext>0?i.aext:(ai>0?0:(i.area||0)),v=(a)=>obqMg(a*i.ere/100,i.mre);
  const r=obqSum(obqBet(v(ai),i.ic,i.ical,i.ia,i.it),obqBet(v(ae),i.ec,i.ecal,i.ea,i.et),comChapExt&&i.chap>0?obqBet(obqMg(ae*i.ech/100,i.mre),i.cc,0,i.ca,'Grossa'):{});
  delete r.bet;const am=ai+ae;r.massa=(i.mcons>0&&i.mdem>0&&i.memb>0)?obqMg(am*i.mdem/i.mcons,i.mmarg)/i.memb:0;return r}
const OBQ_BT={
viga:{n:'Viga / baldrame',nota:'Planilha: concreto = comprimento x largura x altura. Barras = comprimento x nº de barras / 12 m, com margem de 5%. Estribos = comprimento / espaçamento (15 cm), com 5%. Formas = área das 2 faces / área da tábua (0,15 x 5,40 m), com 5%. Impermeabilização = (2 faces + topo) x 0,5 kg/m², com 5%, dividido pelo balde de 18 kg.',
 in:[obqH('Geometria'),obqN('comp','Comprimento total',0,'m'),obqN('larg','Largura',15,'cm'),obqN('alt','Altura',30,'cm'),
  obqH('Armadura'),obqN('nbar','Barras longitudinais por seção',4,'un'),obqN('bar','Comprimento da barra comercial',12,'m'),obqN('esp','Espaçamento dos estribos',15,'cm'),obqN('maco','Margem do aço',5,'%'),
  obqH('Formas de madeira'),obqN('tabc','Comprimento da tábua',5.4,'m'),obqN('tabl','Largura da tábua',15,'cm'),obqN('mfor','Margem das formas',5,'%'),obqN('reuso','Nº de usos das formas',1,'x'),
  obqH('Impermeabilização'),obqN('rendkg','Consumo',0.5,'kg/m²'),obqN('emb','Balde',18,'kg'),obqN('mimp','Margem',5,'%')],
 out:[{k:'conc',l:'Concreto',u:'m³'},{k:'barras',l:'Barras de aço longitudinais',u:'un'},{k:'estribos',l:'Estribos',u:'un'},{k:'formas',l:'Tábuas de forma (laterais)',u:'un'},{k:'imp',l:'Impermeabilizante (baldes)',u:'un'},{k:'iarea',l:'Área a impermeabilizar',u:'m²',info:1}],
 calc:i=>{const b=i.larg/100,h=i.alt/100,area=i.comp*(b+2*h);
  return {conc:i.comp*b*h,barras:obqMg(obqD(i.comp*i.nbar,i.bar),i.maco),estribos:obqMg(obqD(i.comp*100,i.esp),i.maco),formas:obqMg(obqD(i.comp*h*2,(i.tabl/100)*i.tabc),i.mfor)/Math.max(1,i.reuso),imp:obqD(obqMg(area*i.rendkg,i.mimp),i.emb),iarea:area}}},
estaca:{n:'Estacas broca',nota:'Planilha: escavação = nº x profundidade. Quantidade, profundidade e diâmetro ficam no cadastro de dados, linha a linha: escavação e concreto somam linha a linha (diâmetros diferentes somam certo). Concreto = pi x (diâmetro/2)² x profundidade x nº, com perda de 10%. Barras = nº x barras x profundidade / 12 m, com margem de 5% (sem arranque). Estribos = nº x profundidade / espaçamento (15 cm), com 5%.',
 in:[obqN('qtd','Nº de estacas',0,'un'),obqN('dia','Diâmetro',25,'cm'),obqN('comp','Profundidade de cada estaca',3.5,'m'),obqN('mconc','Perda do concreto',10,'%'),obqH('Armadura'),obqN('nbar','Barras longitudinais por estaca',4,'un'),obqN('bar','Comprimento da barra comercial',12,'m'),obqN('esp','Espaçamento dos estribos',15,'cm'),obqN('maco','Margem do aço',5,'%')],
 out:[{k:'esc',l:'Escavação',u:'m'},{k:'conc',l:'Concreto com perda',u:'m³'},{k:'barras',l:'Barras de aço longitudinais',u:'un'},{k:'estribos',l:'Estribos',u:'un'}],
 calc:i=>{const ls=Array.isArray(i.estacas)&&i.estacas.length?i.estacas:null,
  esc=ls?ls.reduce((a,l)=>a+l.qtd*l.comp,0):i.qtd*i.comp,
  concBase=ls?ls.reduce((a,l)=>a+l.qtd*Math.PI*Math.pow((l.dia>0?l.dia:i.dia)/200,2)*l.comp,0):i.qtd*Math.PI*Math.pow(i.dia/200,2)*i.comp;
  return {esc,conc:obqMg(concBase,i.mconc),barras:obqMg(obqD(esc*i.nbar,i.bar),i.maco),estribos:obqMg(obqD(esc*100,i.esp),i.maco)}}},
radier:{n:'Radier',nota:'Planilha: concreto = área x espessura (10 cm). Aterro = área x 30 cm. Brita = área x 4 cm, com margem de 5%. Lona = área do radier em m². Malha = área / 6 m² por painel (2 x 3 m), sem sobreposição. Espelho = perímetro / 5,40 m, com 5%.',
 in:[obqN('area','Área do radier',0,'m²'),obqN('esp','Espessura do concreto',10,'cm'),obqN('per','Perímetro',0,'m'),obqN('aterro','Altura do aterro',30,'cm'),obqN('brita','Camada de brita',4,'cm'),obqN('mbrita','Margem da brita',5,'%'),obqN('malhaA','Área do painel de malha',6,'m²'),obqN('tabc','Comprimento da tábua do espelho',5.4,'m'),obqN('mesp','Margem do espelho',5,'%')],
 out:[{k:'conc',l:'Concreto',u:'m³'},{k:'aterro',l:'Aterro',u:'m³'},{k:'lona',l:'Lona preta',u:'m²'},{k:'malha',l:'Malha de aço (painéis)',u:'un'},{k:'brita',l:'Brita com margem',u:'m³'},{k:'espelho',l:'Tábuas de espelho',u:'un'}],
 calc:i=>({conc:i.area*i.esp/100,aterro:i.area*i.aterro/100,lona:i.area,malha:obqD(i.area,i.malhaA),brita:obqMg(i.area*i.brita/100,i.mbrita),espelho:obqMg(obqD(i.per,i.tabc),i.mesp)})},
argamassa:{n:'Argamassa por betonada (contrapiso, assentamento…)',nota:'Planilha: volume = área x espessura, ou área x rendimento (assentamento 0,011 m³/m²; contenção 0,026 m³/m²), ou volume direto. Aplica a margem (contrapiso 5%, assentamento 10%) e divide pela betonada do traço: cimento 1 parte = 1 saco de 50 kg, cal 1 parte = 1 saco de 20 kg, areia 1 parte = 1 balde de 18 L (0,018 m³). Traços dela: contrapiso 1:2, assentamento 1:6.',
 in:[obqN('area','Área',0,'m²'),obqN('esp','Espessura (se usar área x espessura)',5,'cm'),obqN('rend','Ou rendimento (substitui a espessura)',0,'m³/m²'),obqN('vol','Ou volume direto',0,'m³'),obqN('marg','Margem',5,'%')].concat(OBQ_TRACO(1,0,6)),
 out:[{k:'vol',l:'Volume com margem',u:'m³',info:1},{k:'bet',l:'Nº de betonadas',u:'un',info:1},{k:'cim',l:'Cimento (sacos 50 kg)',u:'un'},{k:'cal',l:'Cal (sacos 20 kg)',u:'un'},{k:'afina',l:'Areia fina',u:'m³'},{k:'amedia',l:'Areia média',u:'m³'},{k:'agrossa',l:'Areia grossa',u:'m³'}],
 calc:i=>{const v0=i.vol>0?i.vol:(i.rend>0?i.area*i.rend:i.area*i.esp/100),v=obqMg(v0,i.marg);return Object.assign({vol:v},obqBet(v,i.tcim,i.tcal,i.tare,i.tipo))}},
reboco:{n:'Chapisco, reboco e massa finaliza',nota:'Nas paredes, área interna e externa puxam as faces internas e externas líquidas do cadastro de paredes da alvenaria, sem cadastrar de novo. A área de teto puxa do cadastro de áreas do teto e o reboco da laje calcula junto com o das paredes internas, mesmo traço interno, espessura e margem, num resultado só de cimento, cal, areia e massa finaliza. Chapisco externo só nas paredes externas. Planilha: reboco de 1,5 cm com margem de 5%, traço interno 1:2:9 (areia média) e externo 1:1:6 (areia fina), por betonada na regra da engenheira: parte de cimento = saco de 50 kg, parte de cal = saco de 20 kg, parte de areia = balde de 18 L. Chapisco externo de 0,5 cm, traço 1:3 com areia grossa, margem de 5%. Massa finaliza: o 1,5 da planilha é rendimento em m² por kg por demão (fabricante: 1,5 a 2,3 m²/kg/demão), então kg = área x demãos / rendimento, com 5%, dividido pelo saco de 15 kg. A planilha dividia área por (1,5 x demãos) e subestimava em 4x.',
 in:obqRebocoIn(false),out:obqRebocoOut,calc:i=>obqRebocoCalc(i,true)},
reboco_laje:{n:'Reboco e massa finaliza',nota:'Reboco do teto/laje, sem chapisco externo. A área interna vem do cadastro próprio da laje (áreas do teto). Planilha: reboco de 1,5 cm com margem de 5%, traço interno 1:2:9 (areia média) e externo 1:1:6 (areia fina), por betonada na regra da engenheira: parte de cimento = saco de 50 kg, parte de cal = saco de 20 kg, parte de areia = balde de 18 L. Massa finaliza: o 1,5 da planilha é rendimento em m² por kg por demão (fabricante: 1,5 a 2,3 m²/kg/demão), então kg = área x demãos / rendimento, com 5%, dividido pelo saco de 15 kg. A planilha dividia área por (1,5 x demãos) e subestimava em 4x.',
 in:obqRebocoIn(true),out:obqRebocoOut,calc:i=>obqRebocoCalc(i,false)},
graute:{n:'Graute (pontos, viga cinta e vergas)',nota:'Planilha: volume = comprimento total dos furos x área do furo, com margem de 5%, somando pontos, viga cinta e vergas/contravergas no mesmo cálculo. Pontos: furo de 10 x 10 cm. Viga cinta e vergas: furo de canaleta de 9 x 16 cm, comprimento da cinta igual ao das canaletas e o das vergas igual ao da treliça H6. Betonada única de 0,2835 m³ nos dois: cimento 1 saco, água 2 baldes, areia 6 baldes, brita 0 5,75 baldes. A planilha usava areia/brita x 0,036 só nos pontos (betonada 0,495), o que baixava o cimento dos pontos de 176 para 101 kg/m³; unificado no balde de 18 L. Cimento 1 parte = 1 saco. Barras = comprimento total / 12 m, com margem de 5%. Pontos de graute cadastrados na alvenaria alimentam os furos (quantidade x altura) e as barras (quantidade x altura mais transpasse), com o transpasse linha a linha no cadastro, padrão 0,80 m por ponto igual à planilha; o campo transpasse daqui é o padrão da linha nova e de ponto antigo sem transpasse na linha. Viga cinta puxa a soma dos comprimentos das paredes e vergas/contravergas puxam a treliça H6 dos vãos.',
 in:[obqN('compf','Comprimento total dos furos',0,'m'),obqN('furos','Ou nº de furos',0,'un'),obqN('alt','Altura de cada furo',2.9,'m'),obqN('afuro','Área do furo dos pontos (10 x 10)',100,'cm²'),obqN('compcinta','Comprimento da viga cinta',0,'m'),obqN('compverga','Comprimento de vergas e contravergas',0,'m'),obqN('afurocinta','Área do furo da canaleta (9 x 16)',144,'cm²'),obqN('marg','Margem',5,'%'),
  obqH('Traço'),obqN('tcim','Cimento',1,'partes'),obqN('tagua','Água',2,'partes'),obqN('tare','Areia média',6,'partes'),obqN('tbrita','Brita 0',5.75,'partes'),
  obqH('Armadura'),obqN('compb','Comprimento total das barras (com transpasse)',0,'m'),obqN('transp','Transpasse padrão por ponto (linha nova)',0.8,'m'),obqN('nb','Ou nº de barras',0,'un'),obqN('nbl','Comprimento de cada barra',3,'m'),obqN('bar','Comprimento da barra comercial',12,'m'),obqN('maco','Margem do aço',5,'%')],
 out:[{k:'vol',l:'Volume com margem',u:'m³',info:1},{k:'bet',l:'Nº de betonadas',u:'un',info:1},{k:'cim',l:'Cimento (sacos 50 kg)',u:'un'},{k:'amedia',l:'Areia média',u:'m³'},{k:'brita0',l:'Brita 0',u:'m³'},{k:'barras',l:'Barras de aço',u:'un'}],
 calc:i=>{const comp=i.compf>0?i.compf:i.furos*i.alt,v=obqMg((comp*i.afuro+(i.compcinta+i.compverga)*i.afurocinta)/10000,i.marg),va=0.018,tot=0.036*i.tcim+0.018*i.tagua+va*(i.tare+i.tbrita),n=tot>0?v/tot:0,cb=i.compb>0?i.compb:i.nb*i.nbl;
  return {vol:v,bet:n,cim:i.tcim*n,amedia:va*i.tare*n,brita0:va*i.tbrita*n,barras:obqMg(obqD(cb,i.bar),i.maco)}}},
alv_est:{n:'Alvenaria estrutural',nota:'Cadastro de dados só com paredes (comprimento, altura, quantidade e faces), vãos das aberturas e pontos de graute. Daí sai: área bruta menos vãos pra alvenaria; metragem de canaleta de cada parede (vazia vale o comprimento; inclinada e “não conta” da planilha ficam na linha) pra canaleta e treliça H8 da viga cinta; vergas e contravergas dos vãos com largura + 30 cm no total por trecho pra treliça H6 e canaletas de verga/contraverga; faces internas e externas líquidas pra reboco e chapisco (face direta na linha, quando preenchida, vale no lugar da conta pelas faces, caso da P09); impermeabilização das primeiras fiadas pelo comprimento das paredes com face interna x altura do bloco x fiadas x 2 faces, mais as áreas molhadas. Blocos por m² de parede líquida, sem perda. Treliça H6 e H8 em unidades comerciais: metragem calculada dividida pelo comprimento comercial da treliça (padrão 6,00 m, editável), com a metragem continuando a aparecer no resultado e a perda do item valendo sobre as unidades, igual antes. Exemplo da planilha: H6 19,95 m = 3,33 unidades e H8 89,18 m = 14,86 unidades de 6 m. Argamassa de assentamento = área líquida x 0,011 m³/m², com margem de 10%, traço 1:6. Sikatop 100 = área x 2 kg/m² / caixa de 18 kg. Escoras de verga em eucalipto, em unidade: soma das alturas dos vãos com verga marcada (altura x quantidade de cada vão) dividida pelo comprimento comercial da escora. Comprimento comercial ainda a confirmar (3 m ou 6 m), padrão 6,00 m editável: nos números da planilha, 13,70 m de alturas dão 2,28 unidades de 6 m ou 4,57 unidades de 3 m. A coluna Quant escoras da planilha (15 no total) não entra na fórmula. Campo derivado editado na mão vira ajuste manual visível, com botão pra voltar ao cadastro.',
 in:[obqN('area','Área bruta de paredes',0,'m²'),obqN('vaos','Área de vãos (portas e janelas)',0,'m²'),obqN('canal','Canaletas da viga cinta',0,'m'),obqN('canalverga','Canaletas de vergas e contravergas',0,'m'),obqN('th6','Metragem de treliça H6 (vergas + 30 cm)',0,'m'),obqN('th8','Metragem de treliça H8 (viga cinta)',0,'m'),obqN('trelicaComp','Comprimento comercial da treliça',6,'m'),
  obqH('Argamassa de assentamento'),obqN('rend','Rendimento',0.011,'m³/m²'),obqN('marg','Margem',10,'%'),obqN('tcim','Cimento',1,'partes'),obqN('tare','Areia média',6,'partes'),
  obqH('Impermeabilização e escoras'),obqN('aimp','Área a impermeabilizar',0,'m²'),obqN('impaltbloco','Altura do bloco',14,'cm'),obqN('impfiadas','Fiadas impermeabilizadas',4,'fiadas'),obqN('impmolhadas','Áreas molhadas a somar',0,'m²'),obqN('rimp','Consumo Sikatop 100',2,'kg/m²'),obqN('eimp','Caixa',18,'kg'),obqN('escalt','Soma das alturas das escoras de verga',0,'m'),obqN('esccomp','Comprimento comercial da escora (confirmar 3 ou 6)',6,'m'),
  obqH('Barra de amarração'),obqN('amarr','Comprimento total das barras de amarração',0,'m'),obqN('amarrbar','Comprimento da barra comercial',12,'m'),obqN('amarrmarg','Margem da amarração',5,'%')],
 out:[{k:'bloco',l:'Blocos estruturais (área de parede)',u:'m²'},{k:'canaleta',l:'Blocos canaleta',u:'m'},{k:'cim',l:'Cimento (sacos 50 kg)',u:'un'},{k:'amedia',l:'Areia média',u:'m³'},{k:'tH6m',l:'Treliça H6 (metragem)',u:'m',info:1,dep:'tH6'},{k:'tH6',l:'Treliça H6',u:'un'},{k:'tH8m',l:'Treliça H8 (metragem)',u:'m',info:1,dep:'tH8'},{k:'tH8',l:'Treliça H8',u:'un'},{k:'imp',l:'Impermeabilizante Sikatop 100 (caixas)',u:'un'},{k:'escoras',l:'Escoras de verga em eucalipto',u:'un'},{k:'amarr',l:'Barras de amarração com perda',u:'un'}],
 calc:i=>{const a=Math.max(0,i.area-i.vaos),arg=obqBet(obqMg(a*i.rend,i.marg),i.tcim,0,i.tare,'Média'),tc=i.trelicaComp>0?i.trelicaComp:6;
  return {bloco:a,canaleta:i.canal+i.canalverga,cim:arg.cim||0,amedia:arg.amedia||0,tH6m:i.th6,tH6:obqD(i.th6,tc),tH8m:i.th8,tH8:obqD(i.th8,tc),imp:obqD(i.aimp*i.rimp,i.eimp),escoras:obqD(i.escalt,i.esccomp>0?i.esccomp:6),amarr:obqMg(obqD(i.amarr,i.amarrbar),i.amarrmarg)}}},
pedra:{n:'Pedra grês do muro',nota:'Planilha: área do muro = comprimento x altura. Área da pedra = 0,21 x 0,42 m = 0,088 m². Pedras = área do muro / área da pedra, com margem de 5% de perda. Exemplo: 12 x 1,1 m = 13,2 m², 149,66 pedras, 157,14 com perda. Argamassa de assentamento no cálculo próprio, com rendimento de 0,026 m³/m² e traço 1:6.',
 in:[obqN('comp','Comprimento do muro',0,'m'),obqN('alt','Altura do muro',1.1,'m'),obqN('palt','Altura da pedra',21,'cm'),obqN('pcomp','Comprimento da pedra',42,'cm'),obqN('marg','Margem / perda',5,'%')],
 out:[{k:'area',l:'Área do muro',u:'m²',info:1},{k:'apedra',l:'Área da pedra',u:'m²',info:1,dec:3,dep:'area'},{k:'pedrasSem',l:'Pedras grês (sem perda)',u:'un',info:1},{k:'pedras',l:'Pedras grês com perda',u:'un'}],
 calc:i=>{const a=i.comp*i.alt,ap=(i.palt/100)*(i.pcomp/100),q=obqD(a,ap);return {area:a,apedra:ap,pedrasSem:q,pedras:obqMg(q,i.marg)}}},
aco_muro:{n:'Aço longitudinal do muro',nota:'Planilha: 2 barras a cada 2 fiadas. Nº de fiadas = altura do muro / altura da pedra (21 cm, igual aos outros memoriais do muro). Só contam os pares de fiadas completos: 5,24 fiadas são 2 pares, 2 x 2 barras = 4 barras no muro. Total de barra = barras no muro x comprimento do muro; total de barras comerciais = total em metros / comprimento da barra (12 m), com margem de 5% de perda. Exemplo: 48,00 m, 4,00 barras, 4,20 com perda.',
 in:[obqN('alt','Altura do muro',1.1,'m'),obqN('palt','Altura da pedra',21,'cm'),obqN('bporvez','Barras por vez',2,'un'),obqN('acada','A cada quantas fiadas',2,'fiadas'),obqN('comp','Comprimento do muro',0,'m'),obqN('bar','Comprimento da barra comercial',12,'m'),obqN('marg','Margem / perda',5,'%')],
 out:[{k:'fiadas',l:'Nº de fiadas',u:'fiadas',info:1,dep:'totalm'},{k:'qbarras',l:'Barras no muro',u:'un',info:1,dep:'totalm'},{k:'totalm',l:'Total de barra',u:'m',info:1},{k:'barrasSem',l:'Total de barras (sem perda)',u:'un',info:1},{k:'barras',l:'Barras de aço do muro com perda',u:'un'}],
 calc:i=>{const f=obqD(i.alt,(i.palt>2?i.palt/100:i.palt)),pares=i.acada>0?Math.floor(f/i.acada+1e-9):0,qb=pares*i.bporvez,tm=qb*i.comp,tb=obqD(tm,i.bar);return {fiadas:f,qbarras:qb,totalm:tm,barrasSem:tb,barras:obqMg(tb,i.marg)}}},
imp_muro:{n:'Impermeabilização do muro',nota:'Planilha (2.4 da contenção): área = comprimento do muro x altura impermeabilizada x faces, com altura = altura da pedra (0,21 m) x nº de fiadas (4) = 0,84 m e 2 faces. Exemplo: 12 m x 0,84 x 2 = 20,16 m². Produtos alternativos da planilha, sem margem: Sikatop 100 a 3 kg/m² em caixa de 18 kg = 3,36 caixas; Selamix a 3 kg/m² em saco de 18 kg = 3,36 sacos; Sikafil concreto a 1 kg/m² em balde de 15 kg = 1,34 baldes. Consumo e embalagem zerados valem os do produto escolhido; a margem, se quiser, é o campo Margem aqui do cálculo, sem perda por cima na lista.',
 in:[obqN('comp','Comprimento do muro',0,'m'),obqN('altbloco','Altura da pedra / bloco',21,'cm'),obqN('fiadas','Fiadas impermeabilizadas',4,'fiadas'),obqN('faces','Faces',2,'faces'),
  obqH('Produto'),{k:'prod',l:'Produto',t:'sel',s:1,o:['Sikatop 100','Selamix','Sikafil concreto'],d:'Sikatop 100'},obqN('rend','Consumo (0 = do produto)',0,'kg/m²'),obqN('emb','Embalagem (0 = do produto)',0,'kg'),obqN('marg','Margem',0,'%')],
 out:[{k:'area',l:'Área a impermeabilizar',u:'m²',info:1},{k:'kg',l:'Quantidade',u:'kg',info:1,dep:'area'},{k:'un',l:'Impermeabilizante do muro (embalagens)',u:'un'}],
 calc:i=>{const P={'Sikatop 100':[3,18],'Selamix':[3,18],'Sikafil concreto':[1,15]}[i.prod]||[3,18],rend=i.rend>0?i.rend:P[0],emb=i.emb>0?i.emb:P[1],area=i.comp*(i.altbloco/100)*i.fiadas*i.faces,kg=obqMg(area*rend,i.marg);return {area,kg,un:obqD(kg,emb)}}},
imp_fiadas:{n:'Impermeabilização das primeiras fiadas',nota:'Planilha (4. IMPERMEABILIZAÇÃO do Memorial Alvenaria): área a impermeabilizar = comprimento das paredes x altura do bloco (0,14 m) x nº de fiadas (4) x faces (2) + áreas molhadas. Exemplo dela: 48,15 m x 0,14 x 4 x 2 = 53,93 m² + 20,76 m² de áreas molhadas = 74,69 m². Na mesma subetapa da alvenaria, o comprimento puxa das paredes com face interna do cadastro de dados, sem cadastrar de novo. Sikatop 100: rendimento de 2 kg/m² na planilha (1 kg/m² por demão, 2 demãos; se forem 3 demãos, o rendimento vira 3 kg/m²), sem margem: kg = área x rendimento e caixas = kg / caixa de 18 kg. Exemplo: 74,69 x 2 = 149,38 kg = 8,30 caixas. Campo derivado editado na mão vira ajuste manual visível, com botão pra voltar ao cadastro.',
 in:[obqH('Área a impermeabilizar'),obqN('comp','Comprimento das paredes',0,'m'),obqN('altbloco','Altura do bloco',14,'cm'),obqN('fiadas','Número de fiadas',4,'fiadas'),obqN('faces','Faces',2,'faces'),obqN('molhadas','Áreas molhadas a somar',0,'m²'),obqN('area','Área a impermeabilizar',0,'m²'),
  obqH('Produto'),obqN('rend','Rendimento Sikatop 100',2,'kg/m²'),obqN('emb','Caixa',18,'kg'),obqN('marg','Margem',0,'%')],
 out:[{k:'un',l:'Impermeabilizante Sikatop 100 (caixas)',u:'un'},{k:'kg',l:'Quantidade',u:'kg',info:1,dep:'area'},{k:'area',l:'Área a impermeabilizar',u:'m²',info:1}],
 calc:i=>{const calc=i.comp*(i.altbloco/100)*i.fiadas*i.faces+i.molhadas,area=i.area>0?i.area:calc,kg=obqMg(area*i.rend,i.marg);return {area,kg,un:obqD(kg,i.emb)}}},
concreto:{n:'Concreto (comprimento x espessura x altura)',nota:'Concreto de um trecho corrido: metros lineares x espessura x altura, com a margem informada aqui. Exemplo: 13,2 m x 0,05 m x 1 m = 0,66 m³.',
 in:[obqN('comp','Comprimento total',0,'m'),obqN('esp','Espessura',5,'cm'),obqN('alt','Altura',1,'m'),obqN('marg','Margem',0,'%')],
 out:[{k:'conc',l:'Concreto',u:'m³'}],
 calc:i=>({conc:obqMg(i.comp*(i.esp/100)*i.alt,i.marg)})},
laje:{n:'Laje de vigotas (capa)',nota:'Planilha: concreto = área x 5 cm. Malha = área / 6 m² por painel (2 x 3 m), sem sobreposição.',
 in:[obqN('area','Área da laje',0,'m²'),obqN('esp','Espessura do concreto',5,'cm'),obqN('malhaA','Área do painel de malha',6,'m²')],
 out:[{k:'conc',l:'Concreto',u:'m³'},{k:'malha',l:'Malha de aço (painéis)',u:'un'}],
 calc:i=>({conc:i.area*i.esp/100,malha:obqD(i.area,i.malhaA)})},
telhado:{n:'Telhado',nota:'Planilha: telhas = área do telhado x rendimento (30 un/m²), com margem de 5%. Cumeeira = comprimento / 0,32 m por peça. Ripas e caibros só calculam se informar o espaçamento; na planilha a estrutura foi orçada fechada com o fornecedor.',
 in:[obqN('area','Área do telhado',0,'m²'),obqN('tm2','Rendimento da telha',30,'un/m²'),obqN('marg','Margem das telhas',5,'%'),obqN('cum','Comprimento de cumeeira',0,'m'),obqN('cumpeca','Comprimento útil da peça de cumeeira',0.32,'m'),obqN('calha','Comprimento de calha',0,'m'),obqN('rip','Espaçamento das ripas (0 = não calcular)',0,'m'),obqN('cai','Espaçamento dos caibros (0 = não calcular)',0,'m')],
 out:[{k:'telha',l:'Telhas com margem',u:'un'},{k:'cumeeira',l:'Peças de cumeeira',u:'un'},{k:'calha',l:'Calha',u:'m'},{k:'ripas',l:'Ripas',u:'m'},{k:'caibros',l:'Caibros',u:'m'}],
 calc:i=>({telha:obqMg(i.area*i.tm2,i.marg),cumeeira:obqD(i.cum,i.cumpeca),calha:i.calha,ripas:i.rip>0?obqD(i.area,i.rip):0,caibros:i.cai>0?obqD(i.area,i.cai):0})},
prod:{n:'Pintura por rendimento da lata',nota:'Pintura reorganizada em interna, externa e teto, cada uma com os tipos de tinta dela (branca, velvet, fundo preparador ou outra, pelo botão Adicionar tipo de tinta), cada tipo com área, rendimento, margem e item próprio. Acabamentos não tem cadastro de dados (pedido em 26/12/2026): a área de cada tipo é digitada aqui no memorial, sem puxar das faces da alvenaria nem do teto do reboco. Área extra soma na área do tipo e o desconto de revestimento tira a área que não recebe pintura (revestimento cerâmico etc.), sem deixar a área negativa. O nome do memorial é o nome da tinta: renomear aqui renomeia o item na lista. Planilha: latas = área x (1 + margem de 5%) / rendimento da lata. Rendimentos dela: tinta interna e externa 100 m² por lata de 18 L, velvet 14 m² por lata, fundo preparador 270 m² por lata (15 m²/L x 18 L).',
 in:[obqN('area','Área a pintar',0,'m²'),obqN('extra','Área extra (teto etc., somada à área)',0,'m²'),obqN('descRev','Descontar área de revestimento (sem pintura)',0,'m²'),obqN('marg','Margem',5,'%'),obqN('rendLata','Rendimento da lata',100,'m²/lata')],
 out:[{k:'un',l:'Latas necessárias',u:'un'}],
 calc:i=>({un:obqD(obqMg(Math.max(0,(Number(i.area)||0)+(Number(i.extra)||0)-(Number(i.descRev)||0)),i.marg),i.rendLata)})},
areaq:{n:'Área com margem (piso e revestimentos)',nota:'Planilha: quantidade = (área - vãos) x (1 + margem). Margens dela: piso 10%, revestimento de banheiro 10%, pedra de fachada 10%, cozinha 5%. Acabamentos não tem cadastro de dados: a área é digitada aqui no memorial. AC3, espaçadores e cunhas calculam sobre a área líquida (área - vãos), sem a margem do piso, cada um com a margem própria. AC3 (regra do vendedor dela): porcelanato 90x90 rende 2,2 m² por saco de 20 kg, 120x120 rende 1,8 m² por saco; sacos = área / rendimento, com a margem da AC3. Formato diferente: informa o rendimento no campo, sem tabela inventada. Espaçadores (lógica da calculadora Cortag): por lado da peça, teto(lado em cm / 40); por peça soma os dois lados; total = teto(área / área da peça x espaçadores por peça). 90x90: 3 por lado, 6 por peça, 7,41 por m². 120x120: 3 por lado, 6 por peça, 4,17 por m². A Cortag não soma margem, o campo margem dos espaçadores nasce em 0 pra somar perda só se quiser. Cunha é reutilizável: uma por espaçador em uso ao mesmo tempo, então compra pelo que assenta por dia, não pela área total (kits comuns trazem 300 cunhas pra 1000 espaçadores). Cunhas = espaçadores por m² x área assentada por dia, arredondado pra cima. A área por dia nasce em 20 m², chute ajustável: troca pelo ritmo real da equipe. Pacotes só calculam se informar as peças por pacote.',
 in:[obqN('area','Área',0,'m²'),obqN('vaos','Desconto de vãos',0,'m²'),obqN('marg','Margem',10,'%'),
  obqH('Peça e argamassa AC3'),{k:'formato',l:'Formato da peça',t:'sel',s:1,o:['90x90','120x120','Outro'],d:'90x90'},
  obqN('pecaL','Largura da peça',90,'cm'),obqN('pecaC','Comprimento da peça',90,'cm'),
  obqN('rendAc3','Rendimento AC3',2.2,'m²/saco'),obqN('margAc3','Margem AC3',0,'%'),
  obqH('Espaçadores e cunhas'),obqN('margEsp','Margem espaçadores (Cortag não soma)',0,'%'),
  obqN('espPacote','Espaçadores por pacote (0 = não calcular)',0,'un/pacote'),
  obqN('areaDia','Área assentada por dia (cunha reutilizável)',20,'m²/dia'),
  obqN('cunhaPacote','Cunhas por pacote (0 = não calcular)',0,'un/pacote')],
 out:[{k:'qtd',l:'Quantidade com margem',u:'m²'},{k:'ac3',l:'Argamassa AC3 (sacos 20 kg)',u:'un'},
  {k:'espM2',l:'Espaçadores por m²',u:'un/m²',info:1,dep:'esp'},{k:'esp',l:'Espaçadores',u:'un'},
  {k:'espPac',l:'Espaçadores (pacotes)',u:'pacotes',info:1,dep:'esp'},
  {k:'cunhas',l:'Cunhas (reutilizáveis)',u:'un'},{k:'cunhaPac',l:'Cunhas (pacotes)',u:'pacotes',info:1,dep:'cunhas'}],
 calc:i=>{const liq=Math.max(0,i.area-i.vaos),peca=(i.pecaL/100)*(i.pecaC/100),
  porPeca=(i.pecaL>0?Math.ceil(i.pecaL/40-1e-9):0)+(i.pecaC>0?Math.ceil(i.pecaC/40-1e-9):0),
  espM2=peca>0?porPeca/peca:0,
  esp=liq>0&&peca>0?obqUp(obqMg(liq/peca*porPeca,i.margEsp)):0,
  cunhas=liq>0&&espM2>0&&i.areaDia>0?obqUp(espM2*i.areaDia):0;
  return {qtd:obqMg(liq,i.marg),ac3:obqMg(obqD(liq,i.rendAc3),i.margAc3),espM2,esp,
   espPac:i.espPacote>0?obqUp(esp/i.espPacote):0,cunhas,
   cunhaPac:i.cunhaPacote>0?obqUp(cunhas/i.cunhaPacote):0}}},
/* ---- modelos simples pra cálculo personalizado (etapa/subetapa que ela
   cria, específico do projeto: não entram nas etapas padrão) ---- */
conc3d:{n:'Concreto (3 dimensões)',nota:'Volume = quantidade x comprimento x largura x altura, com a margem informada aqui. Exemplo: 1 x 2,00 x 0,50 x 0,40 m = 0,40 m³. O comprimento pode vir do cadastro de dados, trecho a trecho.',
 in:[obqN('qtd','Quantidade de peças / trechos',1,'un'),obqN('comp','Comprimento',0,'m'),obqN('larg','Largura',0,'m'),obqN('alt','Altura',0,'m'),obqN('marg','Margem / perda',5,'%')],
 out:[{k:'vol',l:'Volume sem margem',u:'m³',info:1},{k:'conc',l:'Concreto com margem',u:'m³'}],
 calc:i=>{const v=i.qtd*i.comp*i.larg*i.alt;return {vol:v,conc:obqMg(v,i.marg)}}},
malha:{n:'Malha de aço (painéis)',nota:'Painéis = área / área do painel (2 x 3 m = 6 m², sem sobreposição), com a margem informada aqui. A área pode vir do cadastro de dados.',
 in:[obqN('area','Área',0,'m²'),obqN('painel','Área do painel de malha',6,'m²'),obqN('marg','Margem / perda',5,'%')],
 out:[{k:'area',l:'Área',u:'m²',info:1},{k:'paineis',l:'Malha de aço (painéis) com margem',u:'un'}],
 calc:i=>({area:i.area,paineis:obqMg(obqD(i.area,i.painel),i.marg)})},
barra_aco:{n:'Barra de aço (quantidade x metragem)',nota:'Total de barra = quantidade de trechos x comprimento de cada trecho (o comprimento pode vir do cadastro de dados). Barras comerciais = total em metros / comprimento da barra (12 m), com a margem informada aqui.',
 in:[obqN('qtd','Quantidade de trechos / barras',1,'un'),obqN('comp','Comprimento de cada trecho',0,'m'),obqN('bar','Comprimento da barra comercial',12,'m'),obqN('marg','Margem / perda',5,'%')],
 out:[{k:'totalm',l:'Total de barra',u:'m',info:1},{k:'barras',l:'Barras de aço com margem',u:'un'}],
 calc:i=>{const tm=i.qtd*i.comp;return {totalm:tm,barras:obqMg(obqD(tm,i.bar),i.marg)}}},
trelica:{n:'Treliça (metragem em unidades comerciais)',nota:'Unidades = metragem total / comprimento comercial da treliça (padrão 6,00 m, editável), com a margem informada aqui. A metragem continua aparecendo no resultado. A metragem pode vir do cadastro de dados, trecho a trecho.',
 in:[obqN('comp','Metragem total',0,'m'),obqN('trelicaComp','Comprimento comercial da treliça',6,'m'),obqN('marg','Margem / perda',0,'%')],
 out:[{k:'metragem',l:'Metragem total',u:'m',info:1,dep:'un'},{k:'un',l:'Treliça (unidades comerciais)',u:'un'}],
 calc:i=>({metragem:i.comp,un:obqMg(obqD(i.comp,i.trelicaComp>0?i.trelicaComp:6),i.marg)})},
agregado:{n:'Areia / brita (volume)',nota:'Volume do material solto: informe o volume direto, ou área x espessura, e a margem. Pra material que sai de um traço de argamassa ou concreto, usa o modelo Argamassa por betonada, que já separa cimento, cal e areia pela regra da engenheira. O volume pode vir do cadastro de dados.',
 in:[{k:'mat',l:'Material',t:'sel',s:1,o:['Areia fina','Areia média','Areia grossa','Brita 0','Brita 1'],d:'Areia média'},obqN('vol','Volume direto',0,'m³'),obqN('area','Ou área',0,'m²'),obqN('esp','Espessura da camada',0,'cm'),obqN('marg','Margem / perda',10,'%')],
 out:[{k:'vol',l:'Volume sem margem',u:'m³',info:1},{k:'qtd',l:'Material com margem',u:'m³'}],
 calc:i=>{const v=i.vol>0?i.vol:i.area*i.esp/100;return {vol:v,qtd:obqMg(v,i.marg)}}},
formas_calc:{n:'Formas de madeira (área)',nota:'Área de forma = comprimento x altura x faces (ou a área direta). Tábuas = área de forma / área da tábua (0,15 x 5,40 m), com a margem informada aqui e dividindo pelo nº de usos. O comprimento pode vir do cadastro de dados.',
 in:[obqN('comp','Comprimento',0,'m'),obqN('alt','Altura da forma',0,'m'),obqN('faces','Faces',2,'faces'),obqN('area','Ou área direta de forma',0,'m²'),obqH('Tábua'),obqN('tabc','Comprimento da tábua',5.4,'m'),obqN('tabl','Largura da tábua',15,'cm'),obqN('marg','Margem / perda',5,'%'),obqN('reuso','Nº de usos das formas',1,'x')],
 out:[{k:'area',l:'Área de forma',u:'m²',info:1},{k:'tabuas',l:'Tábuas de forma com margem',u:'un'}],
 calc:i=>{const a=i.area>0?i.area:i.comp*i.alt*i.faces;return {area:a,tabuas:obqMg(obqD(a,(i.tabl/100)*i.tabc),i.marg)/Math.max(1,i.reuso)}}}
};
/* resultados que JÁ saem com margem/perda dentro do cálculo (campo Margem
   do memorial): neles não entra perda por cima no item, senão conta 2x
   (ex.: aço do baldrame com margem de 5% e perda de 5% virava 1,05 x 1,05).
   Resultado sem margem interna (concreto da viga, bloco, treliça, malha...)
   mantém o campo de perda junto dos dados do cálculo, sem seção no final. */
const OBQ_OUT_COM_MARGEM={viga:['barras','estribos','formas','imp'],estaca:['conc','barras','estribos'],
 radier:['brita','espelho'],argamassa:['cim','cal','afina','amedia','agrossa'],
 reboco:['cim','cal','afina','amedia','agrossa','massa'],reboco_laje:['cim','cal','afina','amedia','agrossa','massa'],graute:['cim','amedia','brita0','barras'],
 alv_est:['cim','amedia','amarr'],pedra:['pedras'],aco_muro:['barras'],imp_muro:['un'],imp_fiadas:['un'],
 concreto:['conc'],telhado:['telha'],prod:['un'],areaq:['qtd','ac3','esp','cunhas'],
 conc3d:['conc'],malha:['paineis'],barra_aco:['barras'],trelica:['un'],agregado:['qtd'],formas_calc:['tabuas']};
function obqPerdaDuplicada(b,it){const k=it&&it.bk&&b&&b.bl&&b.bl[it.bk];
 return !!(k&&(OBQ_OUT_COM_MARGEM[k.tp]||[]).includes(it.out))}
/* ---- lista padrão: [descrição, und, qtd, fonte, bloco, resultado] ---- */
const OBQ_TPL=[
{et:'prel',id:'p11',n:'Limpeza e preparo do canteiro',it:[['Limpeza do terreno','un',1,''],['Corte / aterro','un',1,'*Conferir nível após gabarito'],['Locação / gabarito','m','',''],['Ligação água/luz','un',1,''],['Barracão / aluguel container + banheiro','un/mês','','']]},
{et:'prel',id:'p12',n:'Contenção',bl:[{id:'ct_viga',tp:'viga',n:'Baldrame da contenção'},{id:'ct_pedra',tp:'pedra',n:'Pedra grês do muro'},{id:'ct_aco_muro',tp:'aco_muro',n:'Aço longitudinal do muro'},{id:'ct_arg',tp:'argamassa',n:'Argamassa de assentamento da contenção',i:{rend:0.026,marg:10,tcim:1,tcal:0,tare:6}},{id:'ct_imp_muro',tp:'imp_muro',n:'Impermeabilização do muro'}],
 it:[['Concreto fck25','m³','','Memorial Contenção','ct_viga','conc'],['Aço barra 10 mm','un','','Memorial Contenção','ct_viga','barras'],['Estribos 5 mm 9x24','un','','Memorial Fundação','ct_viga','estribos'],['Formas 2,5x15x540','un','','Memorial Fundação','ct_viga','formas'],['Impermeabilizante Igol 2 Sika','un','','Memorial Fundação','ct_viga','imp'],['Pedra gres grossa','un','','Memorial Contenção','ct_pedra','pedras'],['Aço longitudinal do muro 10 mm','un','','Memorial Contenção','ct_aco_muro','barras'],['Cimento','un','','Memorial Contenção','ct_arg','cim'],['Areia média','m³','','Memorial Contenção','ct_arg','amedia'],['Drenagem','un','','Memorial Contenção'],['Impermeabilizante Sikatop 100','un','','Memorial Contenção','ct_imp_muro','un']]},
{et:'fund',id:'f21',n:'Estacas broca',bl:[{id:'fu_est',tp:'estaca',n:'Estacas broca'}],
 it:[['Escavação','m','','Memorial Fundação','fu_est','esc'],['Concreto fck25','m³','','Memorial Fundação','fu_est','conc'],['Aço longitudinal barra 10 mm','un','','Memorial Fundação','fu_est','barras'],['Estribos 17 cm Ø5 mm','un','','Memorial Fundação','fu_est','estribos']]},
{et:'fund',id:'f22',n:'Vigas baldrame',bl:[{id:'fu_vig',tp:'viga',n:'Vigas baldrame'}],
 it:[['Concreto fck25','m³','','Memorial Fundação','fu_vig','conc'],['Formas 2,5x15x540','un','','Memorial Fundação','fu_vig','formas'],['Impermeabilizante Igol 2 Sika','un','','Memorial Fundação','fu_vig','imp'],['Aço barra 10 mm','un','','Memorial Fundação','fu_vig','barras'],['Estribos 5 mm 9x24','un','','Memorial Fundação','fu_vig','estribos'],['Guia 7 cm','un','','Memorial Fundação (fonte Paola)'],['Aterro do baldrame (terra)','m³','','Memorial Fundação']]},
{et:'fund',id:'f23',n:'Radier',bl:[{id:'fu_rad',tp:'radier',n:'Radier'}],
 it:[['Concreto fck25','m³','','Memorial Fundação','fu_rad','conc'],['Vibrador','un',1,'Memorial Fundação'],['Lona preta 200 micras','m²','','Memorial Fundação','fu_rad','lona'],['Aterro entre vigas (terra)','m³','','Memorial Fundação','fu_rad','aterro'],['Malha 15x15 Ø4,2','un','','Memorial Fundação','fu_rad','malha'],['Prego 1727','caixa','','Memorial Fundação'],['Prego 1727 duplo','caixa','','Memorial Fundação'],['Brita 1','m³','','Memorial Fundação','fu_rad','brita'],['Espelho 7 cm','un','','Memorial Fundação','fu_rad','espelho']]},
{et:'fund',id:'f24',n:'Instalações',it:[['Esgoto','un',1,'Memorial Fundação'],['Fossa e filtro','un',1,''],['Barra de esgoto 100 mm','un',4,'Memorial Fundação'],['Joelho 100 mm esgoto','un',4,'Memorial Fundação'],['T 100 com redução para 50 mm esgoto','un',4,'Memorial Fundação'],['Caixa sifonada 150x150 esgoto','un',2,'Memorial Fundação'],['Barra de esgoto 50 mm','un',4,'Memorial Fundação'],['Barra de esgoto 40 mm','un',4,'Memorial Fundação'],['Joelho 50 mm esgoto','un',5,'Memorial Fundação'],['Joelho 40 mm esgoto','un',5,'Memorial Fundação']]},
{et:'estr',id:'e31',n:'Alvenaria estrutural',bl:[{id:'al_est',tp:'alv_est',n:'Alvenaria estrutural'}],
 it:[['Blocos estruturais 14x19x39','m²','','Orçamento fornecedor','al_est','bloco'],['Blocos canaleta','m','','Orçamento fornecedor','al_est','canaleta'],['Cimento','un','','Memorial Alvenaria','al_est','cim'],['Areia média','m³','','Memorial Alvenaria','al_est','amedia'],['Treliça H6','un','','Memorial Alvenaria','al_est','tH6'],['Treliça H8','un','','Memorial Alvenaria','al_est','tH8'],['Impermeabilizante Sikatop 100','un','','Memorial Alvenaria','al_est','imp'],['Escoras de verga em eucalipto','un','','Memorial Alvenaria','al_est','escoras'],['Aço barra 10 mm','un','','Memorial Alvenaria','al_est','amarr']]},
{et:'estr',id:'e32',n:'Graute',bl:[{id:'gr',tp:'graute',n:'Graute'}],
 it:[['Cimento','un','','Memorial Alvenaria','gr','cim'],['Areia média','m³','','Memorial Alvenaria','gr','amedia'],['Brita 0','m³','','Memorial Alvenaria','gr','brita0'],['Aço barra 10 mm','un','','Memorial Alvenaria','gr','barras']]},
{et:'estr',id:'e33',n:'Chapisco / reboco das paredes e teto',bl:[{id:'rb',tp:'reboco',n:'Chapisco e reboco das paredes e teto'}],
 it:[['Cimento','un','','Memorial Alvenaria','rb','cim'],['Cal','un','','Memorial Alvenaria','rb','cal'],['Areia fina','m³','','Memorial Alvenaria','rb','afina'],['Areia média','m³','','Memorial Alvenaria','rb','amedia'],['Areia grossa','m³','','Memorial Alvenaria','rb','agrossa'],['Massa finaliza','un','','Memorial Alvenaria','rb','massa'],['Aditivo impermeabilizante Sika-1 18 kg','un','','Memorial Alvenaria']]},
{et:'estr',id:'e35',n:'Laje',bl:[{id:'lj',tp:'laje',n:'Laje'}],
 it:[['Laje de vigotas','un',1,'Projeto/Fornecedor'],['Concreto fck20','m³','','Memorial Laje','lj','conc'],['Malha 15x15 Ø4,2','un','','Memorial Laje','lj','malha'],['Bomba lança','un',1,'Projeto/Fornecedor']]},
{et:'cob',id:'c41',n:'Cobertura',bl:[{id:'cb',tp:'telhado',n:'Telhado'}],
 it:[['Telha cerâmica','un','','Memorial Cobertura','cb','telha'],['Tesouras','un','','Memorial Cobertura'],['Ripas','m','','Memorial Cobertura','cb','ripas'],['Caibros','m','','Memorial Cobertura','cb','caibros'],['Cumeeira','un','','Memorial Cobertura','cb','cumeeira'],['Calha','m','','Memorial Cobertura','cb','calha'],['Telha brasilite','un','','Memorial Cobertura'],['Verniz para madeira','un','','Memorial Cobertura'],['Rufo','m','','Memorial Cobertura'],['Tubo de queda 100 mm','un',1,'Memorial Cobertura']]},
{et:'inst',id:'i51',n:'Instalações hidráulicas',it:[['Materiais hidrossanitários','un',1,'Projeto/Fornecedor']]},
{et:'inst',id:'i52',n:'Instalações elétricas',it:[['Materiais elétricos','un',1,'Projeto/Fornecedor']]},
{et:'acab',id:'a60',n:'Contrapiso',bl:[{id:'fu_cp',tp:'argamassa',n:'Contrapiso',i:{esp:5,marg:5,tcim:1,tcal:0,tare:2}}],
 it:[['Cimento','un','','Memorial Alvenaria','fu_cp','cim'],['Areia média','m³','','Memorial Fundação','fu_cp','amedia']]},
{et:'acab',id:'a61',n:'Pintura interna',bl:[{id:'pi_int',tp:'prod',n:'Pintura branca',i:{rendLata:100}},{id:'pi_fun',tp:'prod',n:'Fundo preparador',i:{rendLata:270}}],
 it:[['Pintura branca','un','','Memorial revestimentos','pi_int','un'],['Fundo preparador','un','','Memorial revestimentos','pi_fun','un']]},
{et:'acab',id:'a611',n:'Pintura externa',bl:[{id:'pi_ext',tp:'prod',n:'Pintura branca',i:{rendLata:100}},{id:'pi_vel',tp:'prod',n:'Pintura velvet',i:{rendLata:14}}],
 it:[['Pintura branca','un','','Memorial revestimentos','pi_ext','un'],['Pintura velvet','un','','Memorial revestimentos','pi_vel','un']]},
{et:'acab',id:'a612',n:'Pintura de teto',bl:[{id:'pi_teto',tp:'prod',n:'Pintura branca',i:{rendLata:100}}],
 it:[['Pintura branca','un','','Memorial revestimentos','pi_teto','un']]},
{et:'acab',id:'a62',n:'Pisos e revestimentos',bl:[{id:'rv_piso',tp:'areaq',n:'Piso',i:{marg:10,areaDia:20}},{id:'rv_coz',tp:'areaq',n:'Revestimento cozinha',i:{marg:5,areaDia:0}},{id:'rv_ban',tp:'areaq',n:'Revestimento banheiro',i:{marg:10,areaDia:0}},{id:'rv_fac',tp:'areaq',n:'Revestimento fachada',i:{marg:10,areaDia:0}}],it:[['Piso','m²','','Memorial revestimentos','rv_piso','qtd'],['Revestimento cozinha','m²','','Memorial revestimentos','rv_coz','qtd'],['Revestimento banheiro','m²','','Memorial revestimentos','rv_ban','qtd'],['Revestimento fachada','m²','','Memorial revestimentos','rv_fac','qtd'],['Mão de obra pedra fachada','un','','Orçamento fornecedor'],['Rodapés','m','','Memorial revestimentos'],['Argamassa AC3 (sacos 20 kg)','un','','Memorial revestimentos','rv_piso','ac3'],['Espaçadores','un','','Memorial revestimentos','rv_piso','esp'],['Cunhas','un','','Memorial revestimentos','rv_piso','cunhas']]},
{et:'acab',id:'a63',n:'Esquadrias',it:[['Portas internas 80x210','un','','Projeto/Fornecedor'],['Porta interna 70x210','un','','Projeto/Fornecedor'],['Porta de entrada com janela lateral','un','','Projeto/Fornecedor'],['Esquadria living','un','','Projeto/Fornecedor'],['Janelas de correr 150x120','un','','Projeto/Fornecedor'],['Janela maxim-ar 80x60','un','','Projeto/Fornecedor'],['Pingadeiras e soleiras','un','','Projeto/Fornecedor'],['Alçapão','un',1,'Projeto/Fornecedor']]},
{et:'out',id:'o71',n:'Mão de obra e outros custos',it:[['Mão de obra pedreiro','un',1,'Orçamento fornecedor'],['Mão de obra eletricista','un',1,'Orçamento fornecedor'],['Mão de obra hidráulica','un',1,'Orçamento fornecedor'],['Mão de obra pintor','un',1,'Orçamento fornecedor'],['Vistoria mensal (engenheiro da Caixa)','un/mês','','Projeto/Fornecedor'],['Projetos complementares / honorários','un',1,'Projeto/Fornecedor']]}
];
/* ---- estado e helpers ---- */
let obqSel='',obqTab='res',obqEt='',obqGp='',obqBy='et',obqMod='list',obqCol={},obqFoC={},obqSg={},obqNtT=null,obqCatSel={},obqCatPill='',obqMemSel={},obqMemSub={},obqOpen={},obqFornOpen={};
const obqF=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
/* valor de campo editável: sempre 2 casas (13.20), sem vazar 13,20000000000000 do cadastro.
   Só a exibição arredonda, o valor guardado e os totais não mudam. Coeficiente pequeno
   que sumiria em 2 casas (rendimento 0,011 m³/m²) mantém a 3ª casa pra não enganar. */
const obqV=v=>{if(v===''||v==null)return '';const n=Number(v);if(!isFinite(n))return '';return (n!==0&&Math.abs(n)<0.1&&Math.abs(n*100-Math.round(n*100))>1e-9)?n.toFixed(3):n.toFixed(2)};
const obqOutF=(o,v)=>o&&o.dec?Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:o.dec,maximumFractionDigits:o.dec}):obqF(v);
const obqCur=()=>(db.obq||[]).find(x=>x.id===obqSel);
const obqFn=(id,b)=>{if(id&&id.indexOf('av:')===0){const a=b&&(b.avulsos||[]).find(x=>x.id===id.slice(3));return a?a.nome:'Fornecedor removido'}return (db.forn.find(x=>x.id===id)||{}).nome||'Fornecedor removido'};
const obqPNum=v=>Number(String(v==null?'':v).replace(',','.'))||0;
function obqInp(d,i){const o={};d.in.forEach(f=>{if(f.h)return;const v=i&&i[f.k]!=null?i[f.k]:f.d;o[f.k]=f.s?String(v==null?'':v):obqPNum(v)});return o}
function obqMuroCompCad(b,bl){if(!b||!bl||(bl.tp!=='pedra'&&bl.tp!=='aco_muro'&&bl.tp!=='imp_muro'))return 0;
 if(bl.i&&bl.i.compManual)return 0;
 const def={k:'comp',tipo:'m',u:'m'};
 if(obqCadAtivo(bl,def))return obqCadTot(bl,def).tot;
 if((obqCadG(bl,'comp').linhas||[]).length)return 0;
 const sib=Object.values(b.bl||{}).find(z=>z.gp===bl.gp&&z.id!==bl.id&&(z.tp==='pedra'||z.tp==='aco_muro'||z.tp==='imp_muro'));
 return sib&&obqCadAtivo(sib,def)?obqCadTot(sib,def).tot:0}
function obqBlk(b){const R={};Object.values(b.bl||{}).forEach(k=>{const d=OBQ_BT[k.tp];if(!d)return;try{const i=obqCadEff(b,k,obqInp(d,k.i)),mc=obqMuroCompCad(b,k);if(mc>0)i.comp=mc;R[k.id]=d.calc(i)}catch(e){R[k.id]={}}});return R}
/* impermeabilizante das primeiras fiadas tinha nascido como pintura por
   rendimento da lata (área a pintar, área extra de teto e m²/lata):
   memorial com esse nome e tipo prod vira imp_fiadas, com rendimento
   do Sikatop 100 em kg/m². Pintura de verdade não é tocada. */
function obqEhImpFiadas(tp,nome){return tp==='prod'&&/primeiras_fiadas/.test(obqSlug(nome))}
/* memorial da laje/teto é o reboco sem chapisco externo; o das paredes
   continua tp reboco, com chapisco. Identificação igual à que o
   cadastro já usava pra laje: tid rb_laje ou nome com teto/laje */
/* nome com teto/laje E sem parede: 'paredes e teto' é o memorial junto */
const obqNomeLaje=nome=>{const n=String(nome||'').toLowerCase();return /teto|laje/.test(n)&&!/parede/.test(n)};
function obqEhRebocoLaje(tp,tid,nome){return tp==='reboco'&&(tid==='rb_laje'||obqNomeLaje(nome))}
function obqSemChapExt(i){const o=Object.assign({},i||{});delete o.chap;delete o.ech;delete o.cc;delete o.ca;return o}
function obqImpFiadasI(i,alvI,comp,area){const o=i||{},a=alvI||{};
 return {comp:comp||0,
  altbloco:Number(o.altbloco)>0?Number(o.altbloco):(Number(a.impaltbloco)>0?Number(a.impaltbloco):14),
  fiadas:Number(o.fiadas)>0?Number(o.fiadas):(Number(a.impfiadas)>0?Number(a.impfiadas):4),
  faces:Number(o.faces)>0?Number(o.faces):2,
  molhadas:Number(o.molhadas)>0?Number(o.molhadas):(Number(a.impmolhadas)||0),
  area:area||0,rend:Number(o.rend)>0?Number(o.rend):2,
  emb:Number(o.emb)>0?Number(o.emb):18,marg:0}}
/* ---- padrão editável (aba Etapas padrão na página inicial) ----
   Guardado em db.cfg.obqPadrao: sincroniza junto das configurações, sem
   coleção nova no banco. Nasce da semente OBQ_ET/OBQ_TPL com os mesmos ids
   (etapa, subetapa, cálculo e item), pra restaurar em orçamento antigo
   reconhecer o que já existe e não duplicar. Configurar o padrão não mexe
   em orçamento existente: vale pros novos e quando ela restaurar. */
function obqPadSeed(){return {etapas:OBQ_ET.map(([id,nome])=>({id,nome})),
 grupos:OBQ_TPL.map(g=>({et:g.et,id:g.id,n:g.n,
  bl:(g.bl||[]).map(k=>({id:k.id,tp:k.tp,n:k.n,i:Object.assign({},k.i||{})})),
  it:g.it.map((x,i)=>({tid:g.id+':'+i,desc:x[0],und:x[1],qtd:x[2],fonte:x[3]||'',bk:x[4]||'',out:x[5]||'',obs:'',cat:''}))}))}}
function obqPad(){db.cfg=db.cfg||{};const p=db.cfg.obqPadrao;
 if(!p||!Array.isArray(p.etapas)||!Array.isArray(p.grupos))db.cfg.obqPadrao=obqPadSeed();
 /* nome pedido em 26/12/2026: só troca quem ainda tem o nome antigo exato,
    sem sobrescrever renomeação manual dela no padrão */
 db.cfg.obqPadrao.grupos.forEach(g=>{(g.bl||[]).forEach(k=>{if(k.n==='Baldrame e viga da contenção')k.n='Baldrame da contenção';
  if(obqEhImpFiadas(k.tp,k.n)){k.tp='imp_fiadas';k.i=obqImpFiadasI(k.i,null,0,(Number(k.i&&k.i.area)||0)+(Number(k.i&&k.i.extra)||0))}
  /* reboco da laje sem chapisco externo, também no padrão salvo;
     o reboco das paredes não é tocado */
  if(obqEhRebocoLaje(k.tp,k.id,k.n)){k.tp='reboco_laje';k.i=obqSemChapExt(k.i)}
  /* escora de verga em eucalipto, também no padrão salvo */
  if(k.tp==='alv_est'&&k.i&&k.i.esccomp==null){
   k.i.esccomp=(Number(k.i.tabc)>0&&Number(k.i.tabc)!==5.4)?Number(k.i.tabc):6;delete k.i.tabc}});
  /* treliça em unidade comercial de 6 m, também no padrão salvo */
  (g.it||[]).forEach(x=>{const blx=x.bk&&(g.bl||[]).find(k=>k.id===x.bk);
    if(blx&&blx.tp==='prod'&&x.out==='un'&&['Pintura interna','Pintura externa','Pintura de teto'].includes(x.desc))x.desc=blx.n;
    if((x.out==='tH6'||x.out==='tH8')&&x.und==='m'){x.und='un';
   if(Number(x.qtd)>0)x.qtd=Math.round(Number(x.qtd)/6*10000)/10000}
   if(x.out==='escoras'&&/tábua|tabua/i.test(x.desc||''))x.desc='Escoras de verga em eucalipto'})});
 /* padrão salvo antes dos memoriais do muro (pedra, aço longitudinal e
    impermeabilização): completa uma vez, pra orçamento novo e restaurar
    itens padrão nascerem com os três. Depois disso, excluir do padrão
    é respeitado. */
 const P=db.cfg.obqPadrao;
 /* floreira saiu da alvenaria (pedido em 26/12/2026): no padrão salvo,
    o memorial e o item ligado saem uma vez. Ela recria onde quiser,
    como cálculo personalizado da etapa dela, sem voltar pro padrão. */
 if(!P.florFora26){P.florFora26=1;P.grupos.forEach(g=>{g.bl=(g.bl||[]).filter(k=>k.id!=='al_flor');
  g.it=(g.it||[]).filter(x=>x.bk!=='al_flor'&&x.tid!=='e31:9')})}
 /* impermeabilizante das primeiras fiadas só dentro da alvenaria
    (pedido em 26/12/2026): no padrão salvo, memorial separado na
    mesma subetapa da alvenaria sai uma vez e o item dele religa no
    resultado imp da alvenaria, sem duplicar item. O modelo em
    Adicionar cálculo continua, pra outra etapa. */
 if(!P.impSoAlv26){P.impSoAlv26=1;P.grupos.forEach(g=>{
  const alv=(g.bl||[]).find(k=>k.tp==='alv_est');if(!alv)return;
  const imps=(g.bl||[]).filter(k=>k.tp==='imp_fiadas');if(!imps.length)return;
  g.bl=g.bl.filter(k=>k.tp!=='imp_fiadas');g.it=g.it||[];
  imps.forEach(k=>g.it.forEach(x=>{if(x.bk!==k.id)return;
   if(x.out==='un'){x.bk=alv.id;x.out='imp'}else{x.bk='';x.out=''}}));
  const cands=g.it.filter(x=>x.bk===alv.id&&x.out==='imp');
  if(cands.length>1){const keep=cands[0];
   g.it=g.it.filter(x=>!(x.bk===alv.id&&x.out==='imp'&&x!==keep))}})}
 /* reboco da laje junto com o das paredes (pedido em 26/12/2026):
    no padrão salvo, a subetapa Chapisco/reboco da laje sai uma vez,
    a área do teto entra no reboco das paredes e item duplicado não
    fica. Orçamento novo já nasce sem a pílula separada. */
 if(!P.rebocoTeto26){P.rebocoTeto26=1;
  P.grupos.forEach(g=>(g.bl||[]).forEach(k=>obqMigraAreaUnica(null,k)));
  const gP=P.grupos.find(g=>(g.bl||[]).some(k=>k.tp==='reboco'&&k.id==='rb'))
   ||P.grupos.find(g=>(g.bl||[]).some(k=>k.tp==='reboco'&&!obqNomeLaje(k.n)));
  const rb=gP&&(gP.bl||[]).find(k=>k.tp==='reboco'&&!obqNomeLaje(k.n));
  if(gP&&rb){P.grupos.filter(g=>g!==gP&&g.et===gP.et
    &&(g.bl||[]).some(k=>k.tp==='reboco_laje'||obqEhRebocoLaje(k.tp,k.id,k.n)))
   .forEach(g=>{const lajes=(g.bl||[]).filter(k=>k.tp==='reboco_laje'
     ||obqEhRebocoLaje(k.tp,k.id,k.n));
    lajes.forEach(laje=>{rb.i=rb.i||{};
     rb.i.ateto=Math.round(((Number(rb.i.ateto)||0)
      +(Number(laje.i&&laje.i.aint)||0)+(Number(laje.i&&laje.i.aext)||0))*10000)/10000;
     g.it=(g.it||[]).filter(x=>x.bk!==laje.id)});
    g.bl=(g.bl||[]).filter(k=>!lajes.includes(k));
    (g.bl||[]).forEach(k=>{if(!gP.bl.some(z=>z.id===k.id))gP.bl.push(k)});
    (g.it||[]).forEach(x=>{if(!gP.it.some(z=>z.tid===x.tid&&z.bk===x.bk&&z.out===x.out))gP.it.push(x)});
    g.bl=[];g.it=[]});
   P.grupos=P.grupos.filter(g=>g===gP||(g.bl||[]).length||(g.it||[]).length);
   if(gP.n==='Chapisco / reboco das paredes')gP.n='Chapisco / reboco das paredes e teto';
   if(rb.n==='Chapisco e reboco das paredes')rb.n='Chapisco e reboco das paredes e teto'}}
 if(!P.muro26d){P.muro26d=1;const g=P.grupos.find(x=>x.id==='p12');
  if(g){g.bl=g.bl||[];g.it=g.it||[];
   const bl=(id,tp,n)=>{if(!g.bl.some(k=>k.id===id||k.tp===tp))g.bl.push({id,tp,n,i:{}})};
   bl('ct_pedra','pedra','Pedra grês do muro');bl('ct_aco_muro','aco_muro','Aço longitudinal do muro');bl('ct_imp_muro','imp_muro','Impermeabilização do muro');
   g.it.forEach(x=>{if(x.bk)return;const sl=obqSlug(x.desc);
    if(/pedra_gres/.test(sl)){x.bk='ct_pedra';x.out='pedras'}
    else if(/aco_longitudinal_do_muro|aco_do_muro/.test(sl)){x.bk='ct_aco_muro';x.out='barras'}
    else if(/sikatop|selamix|sikafil/.test(sl)){x.bk='ct_imp_muro';x.out='un'}});
   const it=(tid,desc,bk,out,antes)=>{if(g.it.some(x=>obqSlug(x.desc)===obqSlug(desc)))return;
    const novo={tid,desc,und:'un',qtd:'',fonte:'Memorial Contenção',bk,out,obs:'',cat:''};
    const pos=antes?g.it.findIndex(x=>antes.test(obqSlug(x.desc))):-1;
    if(pos>=0)g.it.splice(pos,0,novo);else g.it.push(novo)};
   it('p12:5','Pedra gres grossa','ct_pedra','pedras',/^cimento$/);
   it('p12:6','Aço longitudinal do muro 10 mm','ct_aco_muro','barras',/^cimento$/);
   it('p12:10','Impermeabilizante Sikatop 100','ct_imp_muro','un')}}
 /* contrapiso saiu da infraestrutura (dentro do radier) pra acabamentos
    (pedido em 26/12/2026): no padrão salvo, o memorial e os itens ligados
    mudam uma vez pra subetapa Contrapiso de acabamentos, sem duplicar.
    Se ela já tinha excluído o contrapiso do padrão, nada é recriado;
    depois da mudança, excluir também é respeitado. */
 if(!P.contrapisoAcab26){P.contrapisoAcab26=1;
  const ehCp=k=>k.id==='fu_cp'||(k.tp==='argamassa'&&obqSlug(k.n)==='contrapiso');
  const fontes=P.grupos.filter(g=>g.et!=='acab'&&((g.bl||[]).some(ehCp)||(g.it||[]).some(x=>x.bk==='fu_cp'||x.tid==='f23:9'||x.tid==='f23:10')));
  if(fontes.length){
   let dest=P.grupos.find(g=>g.id==='a60')||P.grupos.find(g=>g.et==='acab'&&obqSlug(g.n)==='contrapiso');
   if(!dest){dest={et:'acab',id:'a60',n:'Contrapiso',bl:[],it:[]};
    const pos=P.grupos.findIndex(g=>g.et==='acab');
    if(pos>=0)P.grupos.splice(pos,0,dest);else P.grupos.push(dest)}
   dest.et='acab';if(dest.id!=='a60'&&!P.grupos.some(g=>g!==dest&&g.id==='a60'))dest.id='a60';
   dest.bl=dest.bl||[];dest.it=dest.it||[];
   fontes.forEach(g=>{g.bl=g.bl||[];g.it=g.it||[];
    g.bl.filter(ehCp).forEach(k=>{if(!dest.bl.some(z=>z.id===k.id))dest.bl.push(k)});
    g.bl=g.bl.filter(k=>!ehCp(k));
    const movidos=g.it.filter(x=>x.bk==='fu_cp'||x.tid==='f23:9'||x.tid==='f23:10');
    movidos.forEach(x=>{
     if(x.tid==='f23:9')x.tid='a60:0';if(x.tid==='f23:10')x.tid='a60:1';
     if(!dest.it.some(z=>z.tid===x.tid&&z.bk===x.bk&&z.out===x.out))dest.it.push(x)});
    g.it=g.it.filter(x=>!movidos.includes(x))})}}
 /* pintura em interna, externa e teto tambem no padrao salvo */
 if(!P.pinturaPilulas26){P.pinturaPilulas26=1;
  const g=P.grupos.find(x=>x.id==='a61');
  if(g&&(g.bl||[]).some(k=>['pi_ext','pi_vel','pi_fun'].includes(k.id))){
   const idx=P.grupos.indexOf(g);if(g.n==='Pintura')g.n='Pintura interna';
   const mk=(id,n)=>{let x=P.grupos.find(z=>z.id===id);
    if(!x){x={et:g.et,id,n,bl:[],it:[]};P.grupos.splice(idx+(id==='a611'?1:2),0,x)}return x};
   const gExt=mk('a611','Pintura externa'),gTeto=mk('a612','Pintura de teto');
   g.bl=g.bl||[];g.it=g.it||[];
   g.bl.filter(k=>k.id==='pi_ext'||k.id==='pi_vel').forEach(k=>{
    if(k.id==='pi_ext'&&k.n==='Pintura externa')k.n='Pintura branca';
    if(!gExt.bl.some(z=>z.id===k.id))gExt.bl.push(k)});
   g.bl=g.bl.filter(k=>k.id!=='pi_ext'&&k.id!=='pi_vel');
   g.bl.forEach(k=>{if(k.id==='pi_int'&&k.n==='Pintura interna (paredes e teto)')k.n='Pintura branca'});
   const movidos=g.it.filter(x=>['pi_ext','pi_vel'].includes(x.bk));
   movidos.forEach(x=>{if(!gExt.it.some(z=>z.tid===x.tid))gExt.it.push(x)});
   g.it=g.it.filter(x=>!movidos.includes(x));
   if(!gTeto.bl.some(k=>k.id==='pi_teto')){
    gTeto.bl.push({id:'pi_teto',tp:'prod',n:'Pintura branca',i:{rendLata:100}});
    gTeto.it.push({tid:'a612:0',desc:'Pintura branca',und:'un',qtd:'',
     fonte:'Memorial revestimentos',bk:'pi_teto',out:'un',obs:'',cat:''})}}}
 /* AC3, espacadores e cunhas calculados no memorial do piso tambem
    no padrao salvo: o item unico antigo vira tres itens ligados.
    Se ela ja tinha tirado o item do padrao, nada volta sozinho. */
 if(!P.ac3calc26){P.ac3calc26=1;
  const g=P.grupos.find(x=>x.id==='a62');
  if(g){g.bl=g.bl||[];g.it=g.it||[];
   g.bl.forEach(k=>{if(k.tp!=='areaq')return;k.i=k.i||{};
    if(k.i.areaDia==null)k.i.areaDia=k.id==='rv_piso'?20:0});
   const piso=g.bl.find(k=>k.id==='rv_piso')||g.bl.find(k=>k.tp==='areaq');
   const velho=g.it.find(x=>x.tid==='a62:6'||/ac3/.test(obqSlug(x.desc)));
   if(piso&&velho&&!velho.bk){
    velho.desc='Argamassa AC3 (sacos 20 kg)';velho.und='un';
    velho.fonte='Memorial revestimentos';velho.bk=piso.id;velho.out='ac3';
    [['a62:7','Espaçadores','esp'],['a62:8','Cunhas','cunhas']].forEach(x=>{
     if(!g.it.some(z=>z.bk===piso.id&&z.out===x[2]))
      g.it.push({tid:x[0],desc:x[1],und:'un',qtd:'',fonte:'Memorial revestimentos',
       bk:piso.id,out:x[2],obs:'',cat:''})})}}}
 return db.cfg.obqPadrao}
const obqPadEtNome=eid=>{const e=obqPad().etapas.find(x=>x.id===eid);return e?e.nome:(OBQ_ET.find(x=>x[0]===eid)||[0,'Etapa'])[1]};
function obqTplIt(g,x,gid,map){return {id:uid(),tid:x.tid||'',gp:gid,desc:x.desc,und:x.und||'un',qtd:x.qtd===''||x.qtd==null?'':x.qtd,fonte:x.fonte||'',bk:x.bk?(map[x.bk]||''):'',out:x.out||'',preco:'',forn:'',obs:x.obs||'',perda:0}}
function obqTplGp(g,b){const gid=uid(),map={};b.gp.push({id:gid,tid:g.id,et:g.et,nome:g.n});
 (g.bl||[]).forEach(k=>{const id=uid();map[k.id]=id;b.bl[id]={id,tid:k.id,tp:k.tp,nome:k.n,gp:gid,i:JSON.parse(JSON.stringify(k.i||{}))}});
 (g.it||[]).forEach(x=>{b.it.push(obqTplIt(g,x,gid,map));
  if(x.cat){b.cats=b.cats||{};const sl=obqSlug(x.desc);if(sl&&!b.cats[sl])b.cats[sl]=x.cat}});
 return gid}
const obqEts=b=>(b.etapas&&b.etapas.length)?b.etapas:obqPad().etapas.map(e=>({id:e.id,nome:e.nome}));
function obqMk(){const p=obqPad(),b={etapas:p.etapas.map(e=>({id:e.id,nome:e.nome})),gp:[],bl:{},it:[],ofs:[],avulsos:[],cats:{}};
 p.grupos.forEach(g=>{if(p.etapas.some(e=>e.id===g.et))obqTplGp(g,b)});return b}
function obqEnsure(b){if(!Array.isArray(b.it)){const m=obqMk();b.gp=m.gp;b.bl=m.bl;b.it=m.it}
 if(!Array.isArray(b.etapas)||!b.etapas.length)b.etapas=obqPad().etapas.map(e=>({id:e.id,nome:e.nome}));
 b.nt=b.nt||{};b.ofs=b.ofs||[];b.avulsos=b.avulsos||[];b.cats=b.cats||{};b.escolha=b.escolha||{};
 /* escolha de fornecedor é só na aba Orçamentos: o que estava na antiga
    coluna Fornecedor da lista migra pra b.escolha quando é um fornecedor
    só pro material, e sai do item. Total igual. Item com fornecedor
    diferente do escolhido fica intacto até ela escolher na aba. */
 {const porSl={};(b.it||[]).forEach(it=>{if(it.forn)(porSl[obqSlug(it.desc)]=porSl[obqSlug(it.desc)]||new Set()).add(it.forn)});
  Object.entries(porSl).forEach(([sl,vals])=>{if(!b.escolha[sl]&&vals.size===1)b.escolha[sl]=[...vals][0]});
  (b.it||[]).forEach(it=>{if(it.forn&&b.escolha[obqSlug(it.desc)]===it.forn)it.forn=''})}
 /* idem no orçamento existente: nome antigo exato vira o novo ao abrir,
    sem duplicar memorial/item e sem tocar em nome que ela renomeou */
 Object.values(b.bl||{}).forEach(k=>{if(k.nome==='Baldrame e viga da contenção')k.nome='Baldrame da contenção';
  /* altura da pedra do aço do muro era em metros (0,21) e virou cm (21),
     igual pedra e impermeabilização: valor antigo migra sem mudar fiadas */
  if(k.tp==='aco_muro'&&k.i&&Number(k.i.palt)>0&&Number(k.i.palt)<=2)k.i.palt=Math.round(Number(k.i.palt)*10000)/100});
 /* perda duplicada (margem dentro do cálculo + perda no item) sai ao abrir:
    a margem do memorial é a única. Item manual e resultado sem margem
    interna mantêm a perda deles. */
 (b.it||[]).forEach(it=>{if(Number(it.perda)&&obqPerdaDuplicada(b,it))it.perda=0});
 b.gp.forEach(g=>{if(!b.etapas.some(e=>e.id===g.et))b.etapas.push({id:g.et,nome:obqPadEtNome(g.et)})});
 /* subetapa não tem página própria: anotação antiga dela migra pra anotação
    da etapa, com o nome da subetapa na frente, sem perder texto. A chave
    antiga sai, então abrir de novo não duplica. */
 b.gp.forEach(g=>{const key='gp:'+g.id,html=b.nt[key];if(html==null)return;delete b.nt[key];
  if(!String(html).replace(/<[^>]*>/g,'').trim())return;
  b.nt[g.et]=(b.nt[g.et]||'')+'<p><b>'+esc(g.nome)+'</b></p>'+html});
 obqMigraEstacas(b);obqMigraMuro(b);obqMigraNovos(b);obqMigraContrapiso(b);obqMigraAlvenaria(b);obqImportaParedes(b);obqMigraFloreira(b);obqMigraImpFiadas(b);obqMigraImpSoAlvenaria(b);obqMigraTrelica(b);obqMigraRebocoLaje(b);obqMigraRebocoTeto(b);obqMigraTranspGraute(b);obqPreservaDerivadoNovo(b);obqMigraEscoraVao(b);obqMigraEscoraEucalipto(b);obqMigraPintura(b);obqMigraNomeTinta(b);obqMigraAcabSemCadastro(b);obqMigraAc3(b)}
/* muro de contenção: pedra grês e aço longitudinal são memoriais separados.
   Orçamento antigo tinha os dois juntos no memorial da pedra, com o nº de
   barras digitado: aqui nasce o memorial do aço com os mesmos dados (barras
   por vez derivado do nº antigo, pra quantidade não mudar), o item do aço
   muda de memorial e item existente sem cálculo é ligado em vez de duplicar.
   Se ela excluir o memorial do aço, ele não volta sozinho. */
/* diâmetro das estacas no cadastro de dados: orçamento existente migra o
   diâmetro atual pras linhas (ou cria a linha E01 com quantidade,
   profundidade e diâmetro atuais), sem mudar resultado. Linha que já tem
   diâmetro não é tocada; abrir de novo não duplica. */
/* derivado novo (teto na pintura de teto, area do muro na argamassa da
   contencao): se ja havia valor diferente valendo, ele vira ajuste
   manual visivel em vez de mudar em silencio ao abrir */
function obqPreservaDerivadoNovo(b){if(!b||!b.bl)return;
 Object.values(b.bl).forEach(bl=>{
  const campo=(bl.tp==='prod'&&bl.tid==='pi_teto')||bl.tp==='argamassa'?'area':null;if(!campo)return;
  const der=obqDerivado(b,bl,campo);if(!der||der.manual)return;
  const def=obqCadDefs(bl).find(x=>x.k===campo);
  const atual=def&&obqCadAtivo(bl,def)?obqCadTot(bl,def).tot:(Number(bl.i&&bl.i[campo])||0);
  if(atual>0&&Math.abs(atual-der.valor)>0.005){
   bl.i=bl.i||{};bl.i[campo]=atual;obqCadG(bl,campo,1).manual=1}})}
/* escoras de verga automaticas dos vaos (pedido em 26/12/2026):
   soma das alturas dos vaos com verga marcada.
   Uma vez so: valor manual que ja estava valendo e nao fecha com
   o derivado vira ajuste manual visivel, sem mudar em silencio.
   Campo zerado (caso dela: 0,00) passa a vir do cadastro, que e
   o pedido: 13,70 m de alturas nos numeros dela. */
function obqMigraEscoraVao(b){if(!b||!b.bl)return;
 b.mig26c=b.mig26c||{};if(b.mig26c.escoraVao26)return;b.mig26c.escoraVao26=1;
 Object.values(b.bl).filter(bl=>bl.tp==='alv_est').forEach(bl=>{
  if(obqCadG(bl,'escalt').manual)return;
  const def=obqCadDefs(bl).find(x=>x.k==='escalt');
  const atual=def&&obqCadAtivo(bl,def)?obqCadTot(bl,def).tot:(Number(bl.i&&bl.i.escalt)||0);
  if(!(atual>0))return;
  const der=obqDerivado(b,bl,'escalt');
  if(!der||Math.abs(atual-der.valor)>0.005){
   bl.i=bl.i||{};bl.i.escalt=atual;obqCadG(bl,'escalt',1).manual=1}})}
/* escora de verga nao e tabua, e eucalipto em unidade (pedido em
   26/12/2026): comprimento comercial editavel, padrao 6,00 m a
   confirmar (3 ou 6). Uma vez so: item existente renomeia
   preservando preco, fornecedor e quantidade editada; o campo
   antigo tabc (5,40) vira esccomp 6,00, entao 13,70 m de alturas
   passam de 2,54 tabuas pra 2,28 unidades de 6 m (4,57 se ela
   trocar pra 3 m). Comprimento de tabua continua nas formas. */
function obqMigraEscoraEucalipto(b){if(!b||!b.bl)return;
 b.mig26c=b.mig26c||{};if(b.mig26c.escoraEucalipto26)return;b.mig26c.escoraEucalipto26=1;
 Object.values(b.bl).filter(bl=>bl.tp==='alv_est').forEach(bl=>{
  bl.i=bl.i||{};
  if(bl.i.esccomp==null)
   bl.i.esccomp=(Number(bl.i.tabc)>0&&Number(bl.i.tabc)!==5.4)?Number(bl.i.tabc):6;
  delete bl.i.tabc});
 (b.it||[]).forEach(it=>{const k=it.bk&&b.bl[it.bk];
  if(k&&k.tp==='alv_est'&&it.out==='escoras'&&/tábua|tabua/i.test(it.desc||''))
   it.desc='Escoras de verga em eucalipto'})}
/* nome da tinta: o memorial prod manda no item ligado. Renomear a
   tinta (especificar qual e) renomeia o item na lista, sem perder
   preco/fornecedor: oferta do nome antigo acompanha pro nome novo
   quando ele ainda nao tem oferta; se ja tem, o preco que valia fica
   gravado no item pra total nao mudar em silencio. */
function obqRenomeiaTinta(b,it,novo){novo=String(novo||'').trim();if(!b||!it||!novo||it.desc===novo)return;
 const velho=it.desc,so=obqSlug(velho),sn=obqSlug(novo);
 if(so===sn){it.desc=novo;return}
 const ofertas=slug=>{const L=[];(db.forn||[]).forEach(f=>(f.pl||[]).forEach(e=>{if(obqSlug(e.desc)===slug)L.push({id:f.id,x:obqEff(e)})}));
  (b.ofs||[]).forEach(e=>{if(obqSlug(e.desc)===slug)L.push({id:'av:'+e.avId,x:obqEff(e)})});return L};
 const antigas=ofertas(so),novas=ofertas(sn);
 if((it.preco===''||it.preco==null)&&antigas.length&&!novas.length){
  (db.forn||[]).forEach(f=>{f.pl=f.pl||[];const e=f.pl.find(z=>obqSlug(z.desc)===so);
   if(e&&!f.pl.some(z=>obqSlug(z.desc)===sn))f.pl.push(Object.assign({},e,{id:uid(),desc:novo}))});
  (b.ofs||[]).forEach(e=>{if(obqSlug(e.desc)===so&&!(b.ofs||[]).some(z=>z.avId===e.avId&&obqSlug(z.desc)===sn))
   b.ofs.push(Object.assign({},e,{id:uid(),desc:novo}))});
  if(b.escolha&&b.escolha[so]&&!b.escolha[sn])b.escolha[sn]=b.escolha[so];
  if(b.cats&&b.cats[so]&&!b.cats[sn])b.cats[sn]=b.cats[so]}
 else if((it.preco===''||it.preco==null)&&antigas.length){
  let pick=it.forn?antigas.find(z=>z.id===it.forn):null;
  if(!pick&&b.escolha&&b.escolha[so])pick=antigas.find(z=>z.id===b.escolha[so]);
  if(!pick)antigas.forEach(z=>{if(z.x.pu>0&&(!pick||z.x.pu<pick.x.pu))pick=z});
  if(pick&&pick.x.pu>0){it.preco=pick.x.pu;if(!it.forn)it.forn=pick.id}}
 it.desc=novo}
/* orcamento existente: item de pintura com nome generico (Pintura
   interna/externa/de teto) passa a ter o nome da tinta do memorial.
   Item ja especificado na mao nao e tocado. Uma vez so. */
function obqMigraNomeTinta(b){if(!b||!b.bl||!Array.isArray(b.it))return;
 b.mig31=b.mig31||{};if(b.mig31.nomeTinta)return;b.mig31.nomeTinta=1;
 b.it.forEach(it=>{const k=it.bk&&b.bl[it.bk];
  if(k&&k.tp==='prod'&&it.out==='un'
   &&['Pintura interna','Pintura externa','Pintura de teto'].includes(it.desc))
   obqRenomeiaTinta(b,it,k.nome)})}
/* pintura reorganizada (pedido em 26/12/2026): pilulas pintura interna,
   externa e de teto, cada uma com os tipos de tinta dentro. A subetapa
   Pintura antiga vira a interna, externa e teto nascem depois dela,
   velvet vai pra externa, fundo preparador fica na interna e a area
   extra da interna (o teto) vira a pintura de teto, com item proprio
   copiando preco e fornecedor da interna: total igual. Se a area extra
   estava zerada, o teto entra derivado do reboco, que era a quantidade
   que faltava na pintura interna antiga. Uma vez so. */
function obqMigraPintura(b){if(!b||!b.bl||!Array.isArray(b.gp)||!Array.isArray(b.it))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.pinturaPilulas26)return;
 const orig=b.gp.find(g=>g.tid==='a61')
  ||b.gp.find(g=>obqSlug(g.nome)==='pintura'&&Object.values(b.bl).some(k=>k.gp===g.id&&k.tp==='prod'));
 if(!orig){b.mig26c.pinturaPilulas26=1;return}
 b.mig26c.pinturaPilulas26=1;
 const et=orig.et,idx=b.gp.indexOf(orig);
 if(orig.nome==='Pintura')orig.nome='Pintura interna';
 const mkGp=(tid,nome,pos)=>{let g=b.gp.find(x=>x.tid===tid&&x.et===et);
  if(!g){g={id:uid(),tid,et,nome};b.gp.splice(idx+pos,0,g)}return g};
 const gExt=mkGp('a611','Pintura externa',1),gTeto=mkGp('a612','Pintura de teto',2);
 const blks=Object.values(b.bl).filter(k=>k.gp===orig.id&&k.tp==='prod');
 const piInt=blks.find(k=>k.tid==='pi_int');
 blks.forEach(k=>{
  if(k.tid==='pi_ext'||k.tid==='pi_vel')k.gp=gExt.id;
  if(k.tid==='pi_int'&&k.nome==='Pintura interna (paredes e teto)')k.nome='Pintura branca';
  if(k.tid==='pi_ext'&&k.nome==='Pintura externa')k.nome='Pintura branca'});
 /* teto: area extra da interna vira pintura de teto */
 let piTeto=Object.values(b.bl).find(k=>k.tid==='pi_teto');
 if(!piTeto){
  const rb=Object.values(b.bl).find(z=>z.tp==='reboco'&&!z.custom&&z.tid!=='rb_laje'&&!obqNomeLaje(z.nome));
  const defT=rb&&obqCadDefs(rb).find(x=>x.k==='ateto');
  const tetoDer=rb?(defT&&obqCadAtivo(rb,defT)?obqCadTot(rb,defT).tot:(Number(rb.i&&rb.i.ateto)||0)):0;
  const extraManual=piInt&&obqCadG(piInt,'extra').manual;
  const extra=piInt?(Number(piInt.i&&piInt.i.extra)||0):0;
  const areaTeto=extraManual?extra:(extra>0?extra:tetoDer);
  piTeto={id:uid(),tid:'pi_teto',tp:'prod',nome:'Pintura branca',gp:gTeto.id,
   i:{rendLata:Number(piInt&&piInt.i&&piInt.i.rendLata)>0?Number(piInt.i.rendLata):100,
      marg:piInt&&piInt.i&&piInt.i.marg!=null?piInt.i.marg:5,
      area:areaTeto,extra:0}};
  if(extraManual||(extra>0&&Math.abs(extra-tetoDer)>0.005))
   piTeto.cad={area:{linhas:[],manual:1}};
  b.bl[piTeto.id]=piTeto;
  if(piInt){piInt.i=piInt.i||{};piInt.i.extra=0;
   if(piInt.cad&&piInt.cad.extra)piInt.cad.extra.manual=0}
  if(!b.it.some(it=>it.bk===piTeto.id)){
   const ref=piInt&&b.it.find(it=>it.bk===piInt.id&&it.out==='un');
   b.it.push({id:uid(),tid:'',gp:gTeto.id,desc:'Pintura de teto',und:'un',qtd:'',
    fonte:'Memorial revestimentos',bk:piTeto.id,out:'un',
    preco:ref?ref.preco:'',forn:ref?ref.forn:'',obs:'',perda:0})}}
 else piTeto.gp=gTeto.id;
 /* itens acompanham o memorial */
 b.it.forEach(it=>{const k=it.bk&&b.bl[it.bk];if(k&&k.tp==='prod')it.gp=k.gp})}
/* adicionar tipo de tinta dentro da pilula de pintura: memorial prod
   proprio, com area, rendimento, margem e item dele na lista */
function obqAddTinta(gid,preset){const b=obqCur(),g=b&&b.gp.find(x=>x.id===gid);if(!b||!g)return;
 const P={nova:['Nova pintura',100,'Nova pintura'],
  fundo:['Fundo preparador',270,'Fundo preparador']}[preset]||['Nova pintura',100,'Nova pintura'];
 const bl=obqCriarCalc(b,gid,'prod',P[0],{rendLata:P[1]},[[P[2],'un','un']]);
 if(!bl)return;obqMemSub[obqEt]=bl.id;save();render();
 toast('Tipo de tinta “'+bl.nome+'” adicionado em '+g.nome+', com item próprio na lista.')}
function obqMigraEstacas(b){if(!b.bl)return;
 Object.values(b.bl).filter(k=>k.tp==='estaca').forEach(k=>{k.i=k.i||{};
  const dia=Number(k.i.dia)>0?Number(k.i.dia):25,qtd=Number(k.i.qtd)||0,
   comp=Number(k.i.comp)>0?Number(k.i.comp):3.5,g=obqCadG(k,'qtd',1);
  g.linhas=g.linhas||[];
  if(g.linhas.length)g.linhas.forEach(l=>{if(!(Number(l.dia)>0))l.dia=dia});
  else if(qtd>0){g.linhas.push({id:uid(),nome:'E01',qtd,comp,dia,alt:'',vaos:'',area:''});g.manual=0}})}
function obqMigraMuro(b){if(!b.bl||!Array.isArray(b.it))return;b.muroMig=b.muroMig||{};
 /* orçamento da primeira versão: a contenção só tinha baldrame e
    argamassa, e a pedra era item manual. Como as migrações do muro
    partiam do memorial da pedra, pedra, aço e impermeabilização nunca
    nasceram nele. Restaura os três uma vez, com o comprimento que já
    está no baldrame/argamassa e ligando os itens que já existem, sem
    duplicar e sem mudar total (item novo nasce sem preço; quantidade
    manual digitada continua valendo). Depois da restauração, excluir
    memorial é respeitado. */
 let restaurando=false;
 if(!b.muroMig.restaura26d){const g=(b.gp||[]).find(x=>x.tid==='p12')||(b.gp||[]).find(x=>obqSlug(x.nome)==='contencao');
  if(g){b.muroMig.restaura26d=1;restaurando=true;
   const blks=Object.values(b.bl).filter(k=>k.gp===g.id);
   if(!blks.some(k=>k.tp==='pedra')){
    const viga=blks.find(k=>k.tp==='viga'),arg=blks.find(k=>k.tp==='argamassa');
    const cad=(bl,k,tipo,u)=>bl&&obqCadAtivo(bl,{k,tipo,u})?obqCadTot(bl,{k,tipo,u}).tot:0;
    const area=cad(arg,'area','m2','m²')||(arg&&Number(arg.i&&arg.i.area))||0;
    const comp=cad(viga,'comp','m','m')||(viga&&Number(viga.i&&viga.i.comp))||(area?area/1.1:0)||0;
    const alt=comp>0&&area>0&&area/comp>0.3&&area/comp<3?Math.round(area/comp*100)/100:1.1;
    const id=uid();b.bl[id]={id,tid:'ct_pedra',tp:'pedra',nome:'Pedra grês do muro',gp:g.id,i:{comp,alt}}}
   /* marcas antigas não podem segurar aço/impermeabilização que sumiram */
   delete b.muroMig[g.id];if(b.mig26c)delete b.mig26c.impMuro}}
 Object.values(b.bl).filter(k=>k.tp==='pedra').forEach(k=>{
  if(k.nome==='Muro de pedra grês')k.nome='Pedra grês do muro';
  let aco=Object.values(b.bl).find(z=>z.tp==='aco_muro'&&z.gp===k.gp);
  if(!aco&&(!b.muroMig[k.gp]||b.it.some(it=>it.bk===k.id&&it.out==='barras'))){
   const i=k.i||{},alt=i.alt!=null?Number(i.alt):1.1,palt=(i.palt!=null?Number(i.palt):21)/100,
    pares=palt>0?Math.floor((alt/palt)/2+1e-9):0,nbar=i.nbar!=null?Number(i.nbar):4,id=uid();
   aco=b.bl[id]={id,tid:'ct_aco_muro',tp:'aco_muro',nome:'Aço longitudinal do muro',gp:k.gp,
    i:{alt,palt,bporvez:pares>0&&nbar>0?nbar/pares:2,acada:2,comp:i.comp!=null?Number(i.comp):0,bar:i.bar!=null?Number(i.bar):12,marg:i.marg!=null?Number(i.marg):5}}}
  if(aco){b.muroMig[k.gp]=1;b.it.forEach(it=>{if(it.bk===k.id&&it.out==='barras')it.bk=aco.id})}
  const liga=(bl,out,re)=>{if(!bl||b.it.some(it=>it.bk===bl.id&&it.out===out))return;
   const it=b.it.find(it=>it.gp===k.gp&&!it.bk&&re.test(obqSlug(it.desc)));
   if(it){it.bk=bl.id;it.out=out}};
  liga(k,'pedras',/pedra_gres/);
  liga(aco,'barras',/aco_longitudinal_do_muro|aco_do_muro|barras?_do_muro/);
  if(restaurando){const cria=(bl,out,desc,tid)=>{if(!bl||b.it.some(it=>it.bk===bl.id&&it.out===out))return;
    const novo={id:uid(),tid,gp:k.gp,desc,und:'un',qtd:'',fonte:'Memorial Contenção',bk:bl.id,out,preco:'',forn:'',obs:'',perda:0};
    const pos=b.it.findIndex(it=>it.gp===k.gp&&/^cimento$/.test(obqSlug(it.desc)));
    if(pos>=0)b.it.splice(pos,0,novo);else b.it.push(novo)};
   cria(k,'pedras','Pedra gres grossa','p12:5');
   cria(aco,'barras','Aço longitudinal do muro 10 mm','p12:6')}})}
/* cálculos que faltavam conferindo com a planilha (26/12/2026): nascem uma
   vez no orçamento que já existe, com item ligado sem duplicar. Se ela
   excluir memorial ou item, a marca impede voltar sozinho. */
function obqMigraNovos(b){if(!b.bl||!Array.isArray(b.it)||!Array.isArray(b.gp))return;
 b.mig26c=b.mig26c||{};const M=b.mig26c;
 const item=(gp,tid,desc,und,qtd,fonte,bk,out)=>{let it=b.it.find(x=>x.gp===gp&&(x.tid===tid||obqSlug(x.desc)===obqSlug(desc)));
  if(!it){it={id:uid(),tid,gp,desc,und,qtd:qtd==null?'':qtd,fonte:fonte||'',bk:bk||'',out:out||'',preco:'',forn:'',obs:'',perda:0};b.it.push(it)}
  else if(bk&&!it.bk){it.bk=bk;it.out=out}
  return it};
 const bloco=(gp,tid,tp,nome,i)=>{let k=Object.values(b.bl).find(z=>z.gp===gp&&z.tid===tid);
  if(!k){const id=uid();k=b.bl[id]={id,tid,tp,nome,gp,i:i||{}}}return k};
 /* impermeabilização do muro, na subetapa da pedra grês */
 const pedra=Object.values(b.bl).find(k=>k.tp==='pedra');
 if(pedra&&!M.impMuro){M.impMuro=1;
  const k=bloco(pedra.gp,'ct_imp_muro','imp_muro','Impermeabilização do muro',{comp:(pedra.i&&Number(pedra.i.comp))||0});
  const solto=b.it.find(it=>it.gp===pedra.gp&&!it.bk&&/sikatop|selamix|sikafil|impermeabilizante_do_muro/.test(obqSlug(it.desc)));
  if(solto){solto.bk=k.id;solto.out='un'}
  else item(pedra.gp,'p12:10','Impermeabilizante Sikatop 100','un','','Memorial Contenção',k.id,'un')}
 /* barra de amarração, na alvenaria */
 const alv=Object.values(b.bl).find(k=>k.tp==='alv_est');
 if(alv&&!M.amarr){M.amarr=1;item(alv.gp,'e31:8','Aço barra 10 mm','un','','Memorial Alvenaria',alv.id,'amarr')}
 /* floreira não nasce mais na alvenaria: ver obqMigraFloreira */
 /* peças de esgoto da nota da fundação */
 const gInst=b.gp.find(g=>g.tid==='f24');
 if(gInst&&!M.esgoto){M.esgoto=1;
  [['Barra de esgoto 100 mm',4],['Joelho 100 mm esgoto',4],['T 100 com redução para 50 mm esgoto',4],
   ['Caixa sifonada 150x150 esgoto',2],['Barra de esgoto 50 mm',4],['Barra de esgoto 40 mm',4],
   ['Joelho 50 mm esgoto',5],['Joelho 40 mm esgoto',5]]
  .forEach((x,i)=>item(gInst.id,'f24:'+(i+2),x[0],'un',x[1],'Memorial Fundação'))}
 /* rufo e tubo de queda da cobertura */
 const cb=Object.values(b.bl).find(k=>k.tp==='telhado');
 if(cb&&!M.cob){M.cob=1;item(cb.gp,'c41:8','Rufo','m','','Memorial Cobertura');
  item(cb.gp,'c41:9','Tubo de queda 100 mm','un',1,'Memorial Cobertura')}
 /* AC3 e espaçadores dos revestimentos */
 const gRev=b.gp.find(g=>g.tid==='a62');
 if(gRev&&!M.ac3){M.ac3=1;item(gRev.id,'a62:6','Argamassa AC3 e espaçadores','un','','Orçamento fornecedor')}}

/* AC3, espacadores e cunhas calculados no memorial de piso/revestimento
   (pedido em 26/12/2026): o item unico antigo "Argamassa AC3 e
   espacadores" da subetapa Pisos e revestimentos religa no resultado
   ac3 do memorial do piso, renomeado, com preco, fornecedor e
   quantidade editada na mao intactos. Espacadores e cunhas nascem
   como itens proprios ligados, sem preco, entao o total nao muda
   ate ela cotar. Item separado que ja exista religa em vez de
   duplicar. Uma vez so: excluir depois e respeitado. Cunha nasce
   so no piso (area por dia 20 m2, chute ajustavel); cozinha,
   banheiro e fachada nascem com area por dia 0, sem cunha na tela
   ate ela informar o ritmo. */
function obqMigraAc3(b){if(!b||!b.bl||!Array.isArray(b.it)||!Array.isArray(b.gp))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.ac3calc26)return;
 const gRev=b.gp.find(g=>g.tid==='a62')
  ||b.gp.find(g=>Object.values(b.bl).some(k=>k.gp===g.id&&k.tid==='rv_piso'));
 if(!gRev)return;b.mig26c.ac3calc26=1;
 const blks=Object.values(b.bl).filter(k=>k.gp===gRev.id&&k.tp==='areaq');
 blks.forEach(k=>{k.i=k.i||{};
  if(k.i.areaDia==null)k.i.areaDia=(k.tid==='rv_piso'||obqSlug(k.nome)==='piso')?20:0});
 const piso=blks.find(k=>k.tid==='rv_piso')||blks.find(k=>obqSlug(k.nome)==='piso')||blks[0];
 if(!piso)return;
 const itens=b.it.filter(it=>it.gp===gRev.id);
 const acha=re=>itens.find(it=>re.test(obqSlug(it.desc)));
 const liga=(it,tid,desc,out)=>{if(!it){
   it={id:uid(),tid,gp:gRev.id,desc,und:'un',qtd:'',fonte:'Memorial revestimentos',
    bk:piso.id,out,preco:'',forn:'',obs:'',perda:0};b.it.push(it);return it}
  if(!it.bk){it.bk=piso.id;it.out=out;it.fonte='Memorial revestimentos'}
  return it};
 const ac3=liga(acha(/ac3/),'a62:6','Argamassa AC3 (sacos 20 kg)','ac3');
 if(ac3.bk===piso.id&&ac3.out==='ac3'&&/espacador/.test(obqSlug(ac3.desc)))
  ac3.desc='Argamassa AC3 (sacos 20 kg)';
 const espSolto=itens.find(it=>it!==ac3&&/espacador/.test(obqSlug(it.desc)));
 liga(espSolto,'a62:7','Espaçadores','esp');
 liga(acha(/cunha/),'a62:8','Cunhas','cunhas')}

/* contrapiso na etapa de acabamentos (pedido em 26/12/2026): no orçamento
   existente, o memorial (com o cadastro de dados dentro dele) e os itens
   ligados mudam uma vez da infraestrutura/radier pra subetapa Contrapiso
   de acabamentos, com quantidades, preços e fornecedores intactos e sem
   duplicar. Códigos e resumo seguem a nova ordem, total igual. Se ela
   excluir depois, a marca impede voltar sozinho; restaurar itens padrão
   da infraestrutura não recria, porque o padrão não tem mais contrapiso lá. */
function obqMigraContrapiso(b){if(!b.bl||!Array.isArray(b.it)||!Array.isArray(b.gp))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.contrapisoAcab)return;b.mig26c.contrapisoAcab=1;
 const blks=Object.values(b.bl).filter(k=>k.tid==='fu_cp'||(k.tp==='argamassa'&&obqSlug(k.nome)==='contrapiso'));
 const itens=b.it.filter(it=>(it.bk&&blks.some(k=>k.id===it.bk))||it.tid==='f23:9'||it.tid==='f23:10');
 if(!blks.length&&!itens.length)return;
 let dest=b.gp.find(g=>g.tid==='a60')||b.gp.find(g=>g.et==='acab'&&obqSlug(g.nome)==='contrapiso')
  ||(blks.length?b.gp.find(g=>g.id===blks[0].gp&&g.et==='acab'):null);
 if(!dest){dest={id:uid(),tid:'a60',et:'acab',nome:'Contrapiso'};
  if(!b.etapas.some(e=>e.id==='acab')){const po=b.etapas.findIndex(e=>e.id==='out');
   const nova={id:'acab',nome:obqPadEtNome('acab')};
   if(po>=0)b.etapas.splice(po,0,nova);else b.etapas.push(nova)}
  const pos=b.gp.findIndex(g=>g.et==='acab');
  if(pos>=0)b.gp.splice(pos,0,dest);else b.gp.push(dest)}
 dest.et='acab';if(!dest.tid)dest.tid='a60';
 blks.forEach(k=>{k.gp=dest.id;if(!k.tid)k.tid='fu_cp'});
 itens.forEach(it=>{it.gp=dest.id;
  if(it.tid==='f23:9')it.tid='a60:0';if(it.tid==='f23:10')it.tid='a60:1'})}

/* floreira fora da alvenaria (pedido em 26/12/2026): o memorial sai da
   Superestrutura uma vez e o item ligado vira manual com a quantidade
   que já estava valendo (calculada ou editada, já com a perda aplicada),
   preço e fornecedor intactos, sem mudar o total. Não volta sozinho ao
   reabrir nem pelo padrão; ela recria como cálculo personalizado na
   etapa que quiser, tipo Lavanderia > Floreira. */
function obqMigraFloreira(b){if(!b.bl||!Array.isArray(b.it))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.florFora26)return;b.mig26c.florFora26=1;b.mig26c.flor=1;
 Object.values(b.bl).filter(k=>k.id==='al_flor'||k.tid==='al_flor'||(k.tp==='concreto'&&/floreira/i.test(String(k.nome||'')))).forEach(k=>{
  const d=OBQ_BT[k.tp];let calc=0;
  try{calc=Number(d.calc(obqCadEff(b,k,obqInp(d,k.i))).conc)||0}catch(e){}
  b.it.filter(it=>it.bk===k.id).forEach(it=>{
   const base=(it.qtd!==''&&it.qtd!=null)?obqPNum(it.qtd):calc;
   it.qtd=Math.round(base*(1+(Number(it.perda)||0)/100)*10000)/10000;
   it.perda=0;it.bk='';it.out=''});
  delete b.bl[k.id]})}
/* impermeabilizante das primeiras fiadas (pedido em 26/12/2026): o
   memorial estava com o modelo de pintura (latas, área a pintar, área
   extra de teto, rendimento 100 m²/lata e margem de 5% da pintura).
   Vira imp_fiadas uma vez: área que estava valendo (campo ou cadastro
   antigo de áreas, mais a área extra) fica preservada, altura do
   bloco, fiadas e áreas molhadas vêm do memorial da alvenaria da
   mesma subetapa, o comprimento puxa das paredes com face interna
   do cadastro e o rendimento passa a ser 2 kg/m² em caixa de 18 kg,
   sem margem, igual à planilha. A quantidade do item muda de propósito:
   74,69 m² a 100 m²/lata com 5% eram 0,78 lata; a 2 kg/m² são
   149,38 kg = 8,30 caixas. Se a área derivada das paredes não
   reproduzir a área que estava, ela fica como ajuste manual visível. */
function obqMigraImpFiadas(b){if(!b||!b.bl)return;
 Object.values(b.bl).filter(k=>obqEhImpFiadas(k.tp,k.nome)).forEach(k=>{
  const def={k:'area',tipo:'m2',u:'m²'};
  const areaAntiga=(obqCadAtivo(k,def)?obqCadTot(k,def).tot:(Number(k.i&&k.i.area)||0))
   +(Number(k.i&&k.i.extra)||0);
  const alv=Object.values(b.bl).find(z=>z.tp==='alv_est'&&z.gp===k.gp);
  const D=alv?obqAlvDados(b,alv):null;
  k.tp='imp_fiadas';
  k.i=obqImpFiadasI(k.i,alv&&alv.i,D&&D.temParedes?D.compImp:0,areaAntiga);
  const derivada=k.i.comp*(k.i.altbloco/100)*k.i.fiadas*k.i.faces+k.i.molhadas;
  if(!(areaAntiga>0)&&derivada>0)k.i.area=Math.round(derivada*100)/100;
  obqCadG(k,'comp',1).manual=0;
  obqCadG(k,'area',1).manual=(D&&D.temParedes&&areaAntiga>0&&Math.abs(areaAntiga-derivada)>0.055)?1:0})}
/* impermeabilizante só dentro da alvenaria (pedido em 26/12/2026):
   tinha pílula separada das primeiras fiadas e a mesma seção dentro
   do memorial Alvenaria estrutural, os dois com 8,30 caixas de
   Sikatop 100. O memorial separado sai uma vez quando está na mesma
   etapa de uma alvenaria; o item ligado religa no resultado imp da
   alvenaria, com preço, fornecedor e quantidade editada intactos.
   Se já existiam dois itens de Sikatop ligados (um de cada memorial,
   somando 2x na lista), fica um só, o que tem preço/fornecedor, e o
   outro sai. Se o item separado não estava na lista, só o memorial
   sai e o total não muda. Se a área do memorial separado não fecha
   com a seção da alvenaria, a área dele vira ajuste manual visível
   na alvenaria, pra quantidade não mudar em silêncio. Em etapa sem
   alvenaria (lavanderia, floreira) o cálculo personalizado fica, e
   o modelo em Adicionar cálculo continua existindo. */
function obqMigraImpSoAlvenaria(b){if(!b||!b.bl||!Array.isArray(b.it)||!Array.isArray(b.gp))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.impSoAlv26)return;b.mig26c.impSoAlv26=1;
 const gpEt={};b.gp.forEach(g=>gpEt[g.id]=g.et);
 const alvs=Object.values(b.bl).filter(k=>k.tp==='alv_est');
 if(!alvs.length)return;
 Object.values(b.bl).filter(k=>k.tp==='imp_fiadas').forEach(k=>{
  const alv=alvs.find(z=>z.gp===k.gp)||alvs.find(z=>gpEt[z.gp]&&gpEt[z.gp]===gpEt[k.gp]);
  if(!alv)return;
  try{const effImp=obqCadEff(b,k,obqInp(OBQ_BT.imp_fiadas,k.i)),
    calcImp=OBQ_BT.imp_fiadas.calc(effImp),
    calcAlv=OBQ_BT.alv_est.calc(obqCadEff(b,alv,obqInp(OBQ_BT.alv_est,alv.i)));
   if(calcImp.un>0&&Math.abs(calcImp.un-calcAlv.imp)>0.005){
    alv.i=alv.i||{};
    alv.i.rimp=effImp.rend>0?effImp.rend:2;
    alv.i.eimp=effImp.emb>0?effImp.emb:18;
    alv.i.aimp=Math.round(calcImp.area*(1+(effImp.marg||0)/100)*10000)/10000;
    obqCadG(alv,'aimp',1).manual=1;
    if(!(Number(alv.i.impmolhadas)>0)&&effImp.molhadas>0)alv.i.impmolhadas=effImp.molhadas}}catch(e){}
  b.it.filter(it=>it.bk===k.id).forEach(it=>{
   if(it.out==='un'){it.bk=alv.id;it.out='imp';it.gp=alv.gp}
   else{let v=0;
    try{v=Number(OBQ_BT.imp_fiadas.calc(obqCadEff(b,k,obqInp(OBQ_BT.imp_fiadas,k.i)))[it.out])||0}catch(e){}
    if(it.qtd===''||it.qtd==null)
     it.qtd=Math.round(v*(1+(Number(it.perda)||0)/100)*10000)/10000;
    it.perda=0;it.bk='';it.out=''}});
  const cands=b.it.filter(it=>it.bk===alv.id&&it.out==='imp');
  if(cands.length>1){
   const score=it=>((it.preco!==''&&it.preco!=null&&Number(it.preco)>0)?4:0)
    +(it.forn?2:0)+((it.qtd!==''&&it.qtd!=null)?1:0);
   const keep=cands.slice().sort((a,c)=>score(c)-score(a))[0];
   cands.forEach(it=>{if(it===keep)return;
    if((keep.preco===''||keep.preco==null)&&it.preco!==''&&it.preco!=null)keep.preco=it.preco;
    if(!keep.forn&&it.forn)keep.forn=it.forn});
   b.it=b.it.filter(it=>!(it.bk===alv.id&&it.out==='imp'&&it!==keep))}
  delete b.bl[k.id]})}
/* treliça em unidade comercial (pedido em 26/12/2026): item de treliça
   H6/H8 da alvenaria que estava em metros vira unidade de 6 m uma vez.
   Quantidade calculada passa a ser metragem / 6 no memorial, com a
   metragem continuando no resultado e a perda do item valendo sobre
   as unidades. Quantidade digitada na mão em metros é convertida
   dividindo por 6, pra não virar 20 unidades onde eram 20 m. Preço
   não é mexido: se o preço cadastrado era por metro, ela atualiza
   pra preço da unidade de 6 m. */
function obqMigraTrelica(b){if(!b||!b.bl||!Array.isArray(b.it))return;
 b.mig26c=b.mig26c||{};if(b.mig26c.trelicaUn26)return;b.mig26c.trelicaUn26=1;
 b.it.forEach(it=>{const k=it.bk&&b.bl[it.bk];
  if(k&&k.tp==='alv_est'&&(it.out==='tH6'||it.out==='tH8')&&it.und==='m'){
   it.und='un';
   if(it.qtd!==''&&it.qtd!=null&&Number(it.qtd)>0)
    it.qtd=Math.round(Number(it.qtd)/6*10000)/10000}})}
/* chapisco externo fora do reboco da laje (pedido em 26/12/2026): o
   memorial da laje/teto vira o tipo reboco_laje, sem a seção nem os
   campos do chapisco externo, e o reboco das paredes continua com
   chapisco. No orçamento dela a área externa da laje é 0, então o
   chapisco não somava nada em cimento nem areia grossa e o resultado
   fica igual. Se em outro orçamento o chapisco somava em item ligado
   sem quantidade editada na lista, a diferença não some em silêncio:
   vira item manual visível, com a mesma descrição, preço e fornecedor
   do item ligado e a observação do que é, pra ela excluir se quiser.
   Item com quantidade editada na lista não muda, então nada é criado
   pra ele. Reabrir não repete: o tipo já é reboco_laje. */
function obqMigraRebocoLaje(b){if(!b||!b.bl)return;
 Object.values(b.bl).filter(k=>obqEhRebocoLaje(k.tp,k.tid,k.nome)).forEach(k=>{
  const eff=obqCadEff(b,k,obqInp(OBQ_BT.reboco,k.i));
  const antes=OBQ_BT.reboco.calc(eff),depois=OBQ_BT.reboco_laje.calc(eff);
  ['cim','agrossa'].forEach(out=>{
   const dif=(Number(antes[out])||0)-(Number(depois[out])||0);
   if(!(dif>1e-9)||!Array.isArray(b.it))return;
   const pos=b.it.findIndex(it=>it.bk===k.id&&it.out===out);
   if(pos<0)return;
   const lig=b.it[pos];
   if(lig.qtd!==''&&lig.qtd!=null)return;
   b.it.splice(pos+1,0,{id:uid(),tid:'',gp:k.gp,desc:lig.desc,und:lig.und,
    qtd:Math.round(dif*(1+(Number(lig.perda)||0)/100)*10000)/10000,
    fonte:lig.fonte||'',bk:'',out:'',preco:lig.preco,forn:lig.forn,
    obs:(lig.obs?lig.obs+' · ':'')+'Chapisco externo da laje preservado ao tirar o cálculo (26/12/2026), exclui se não for mais',
    perda:0})});
  k.tp='reboco_laje';k.i=obqSemChapExt(k.i)})}
/* área única de orçamento antigo saiu da tela (pedido em 26/12/2026):
   ela só contava quando área interna e externa estavam zeradas, e
   contava como externa (traço externo e chapisco). Nesse caso o valor
   migra pra área externa como ajuste manual visível, total igual.
   Com interna ou externa preenchida ela não entrava na conta, então
   só sai o campo, sem mudar número. */
function obqMigraAreaUnica(b,bl){if(!bl||(bl.tp!=='reboco'&&bl.tp!=='reboco_laje'))return;
 bl.i=bl.i||{};const area=Number(bl.i.area)||0;
 if(!(area>0)){delete bl.i.area;return}
 let ai=(Number(bl.i.aint)||0)+(Number(bl.i.ateto)||0),ae=Number(bl.i.aext)||0;
 if(b&&b.bl){try{const eff=obqCadEff(b,bl,obqInp(OBQ_BT[bl.tp],bl.i));
  ai=(Number(eff.aint)||0)+(Number(eff.ateto)||0);ae=Number(eff.aext)||0}catch(e){}}
 if(!(ai>0)&&!(ae>0)){bl.i.aext=area;obqCadG(bl,'aext',1).manual=1}
 delete bl.i.area}
/* reboco da laje junto com o das paredes (pedido em 26/12/2026): o
   memorial separado Chapisco/reboco da laje sai da etapa uma vez, a
   área do teto (cadastro linha a linha incluído) entra no campo Área
   de teto do reboco das paredes e calcula no traço interno, somando
   cimento, cal, areia média e massa finaliza num resultado só.
   Chapisco externo continua só nas paredes externas. Item duplicado
   dos dois memoriais vira um só ligado no resultado somado; quantidade
   editada na lista que já era o valor calculado limpa e volta a
   seguir o cálculo, e diferença de verdade vira item manual visível
   de ajuste, pra total da etapa ficar igual à soma dos dois. O
   modelo reboco da laje sem chapisco continua em Adicionar cálculo
   pra uso avulso, e cálculo personalizado não é juntado. */
function obqMigraRebocoTeto(b){if(!b||!b.bl||!Array.isArray(b.it)||!Array.isArray(b.gp))return;
 Object.values(b.bl).forEach(k=>obqMigraAreaUnica(b,k));
 b.mig26c=b.mig26c||{};if(b.mig26c.rebocoTeto26)return;b.mig26c.rebocoTeto26=1;
 const gpEt={};b.gp.forEach(g=>gpEt[g.id]=g.et);
 const paredes=Object.values(b.bl).find(k=>k.tp==='reboco'&&!k.custom&&k.tid==='rb')
  ||Object.values(b.bl).find(k=>k.tp==='reboco'&&!k.custom&&!obqNomeLaje(k.nome));
 if(!paredes)return;
 const lajes=Object.values(b.bl).filter(k=>k!==paredes&&!k.custom
  &&(k.tp==='reboco_laje'||obqEhRebocoLaje(k.tp,k.tid,k.nome))
  &&gpEt[k.gp]&&gpEt[k.gp]===gpEt[paredes.gp]);
 if(!lajes.length)return;
 lajes.forEach(laje=>{
  const effP=obqCadEff(b,paredes,obqInp(OBQ_BT.reboco,paredes.i));
  const effL=obqCadEff(b,laje,obqInp(OBQ_BT.reboco_laje,laje.i));
  const calcP=OBQ_BT.reboco.calc(effP),calcL=OBQ_BT.reboco_laje.calc(effL);
  const areaTeto=(Number(effL.aint)>0?Number(effL.aint):0)
   +(Number(effL.aext)>0?Number(effL.aext):0);
  paredes.i=paredes.i||{};
  const atetoEsperado=(Number(effP.ateto)||0)+areaTeto;
  const gTeto=obqCadG(paredes,'ateto',1);gTeto.linhas=gTeto.linhas||[];
  const linhasLaje=[...(obqCadG(laje,'aint').linhas||[]),
   ...(obqCadG(laje,'aext').linhas||[])];
  if(linhasLaje.length)
   gTeto.linhas=gTeto.linhas.concat(JSON.parse(JSON.stringify(linhasLaje)));
  paredes.i.ateto=Math.round(atetoEsperado*10000)/10000;
  if(gTeto.linhas.length){
   const defTeto=obqCadDefs(paredes).find(d=>d.k==='ateto');
   const totLinhas=defTeto?obqCadTot(paredes,defTeto).tot:0;
   gTeto.manual=Math.abs(totLinhas-atetoEsperado)>0.005?1:0}
  const calcDepois=OBQ_BT.reboco.calc(
   obqCadEff(b,paredes,obqInp(OBQ_BT.reboco,paredes.i)));
  /* item ligado em resultado fora dos seis vira manual com o valor
     que já estava valendo */
  b.it.filter(it=>it.bk===laje.id
   &&!['cim','cal','afina','amedia','agrossa','massa'].includes(it.out))
   .forEach(it=>{if(it.qtd===''||it.qtd==null)
     it.qtd=Math.round((Number(calcL[it.out])||0)
      *(1+(Number(it.perda)||0)/100)*10000)/10000;
    it.perda=0;it.bk='';it.out='';it.gp=paredes.gp});
  ['cim','cal','afina','amedia','agrossa','massa'].forEach(out=>{
   const cands=b.it.filter(it=>(it.bk===paredes.id||it.bk===laje.id)&&it.out===out);
   if(!cands.length)return;
   const qAntes=cands.reduce((a,it)=>a+((it.qtd===''||it.qtd==null)
    ?(Number((it.bk===paredes.id?calcP:calcL)[out])||0)
    :obqPNum(it.qtd))*(1+(Number(it.perda)||0)/100),0);
   const calcCands=cands.filter(it=>it.qtd===''||it.qtd==null);
   const ajuste=qAntes-(Number(calcDepois[out])||0);
   if(!calcCands.length&&Math.abs(ajuste)>0.01){
    /* só quantidade editada, diferente do cálculo: fica manual,
       total exato, sem forçar pro cálculo somado */
    cands.forEach(it=>{it.bk='';it.out='';it.gp=paredes.gp});return}
   const score=it=>((it.gp===paredes.gp)?8:0)
    +((it.preco!==''&&it.preco!=null&&Number(it.preco)>0)?4:0)
    +(it.forn?2:0)+((it.qtd===''||it.qtd==null)?1:0);
   const keep=cands.slice().sort((a,c)=>score(c)-score(a))[0];
   cands.forEach(it=>{if(it===keep)return;
    if((keep.preco===''||keep.preco==null)
     &&it.preco!==''&&it.preco!=null)keep.preco=it.preco;
    if(!keep.forn&&it.forn)keep.forn=it.forn});
   keep.bk=paredes.id;keep.out=out;keep.gp=paredes.gp;keep.qtd='';keep.perda=0;
   b.it=b.it.filter(it=>!(cands.includes(it)&&it!==keep));
   if(Math.abs(ajuste)>0.01){
    const pos=b.it.indexOf(keep);
    b.it.splice(pos+1,0,{id:uid(),tid:'',gp:paredes.gp,desc:keep.desc,
     und:keep.und,qtd:Math.round(ajuste*10000)/10000,fonte:keep.fonte||'',
     bk:'',out:'',preco:keep.preco,forn:keep.forn,
     obs:'Ajuste preservado ao juntar o reboco do teto no das paredes (26/12/2026), exclui se não for mais',
     perda:0})}});
  /* resto da subetapa da laje muda pra subetapa das paredes e a
     subetapa vazia sai, sem pílula separada */
  b.it.forEach(it=>{if(it.gp===laje.gp)it.gp=paredes.gp});
  const gpLaje=laje.gp;delete b.bl[laje.id];
  if(!Object.values(b.bl).some(k=>k.gp===gpLaje)
   &&!b.it.some(it=>it.gp===gpLaje))
   b.gp=b.gp.filter(g=>g.id!==gpLaje)});
 const gpP=b.gp.find(g=>g.id===paredes.gp);
 if(gpP&&gpP.nome==='Chapisco / reboco das paredes')
  gpP.nome='Chapisco / reboco das paredes e teto';
 if(paredes.nome==='Chapisco e reboco das paredes')
  paredes.nome='Chapisco e reboco das paredes e teto'}
function obqCompute(b){obqEnsure(b);const R=obqBlk(b),cod={},items=[],gU={},eU={},ent={};
obqEts(b).forEach((et,ei)=>{const eid=et.id;b.gp.filter(g=>g.et===eid).forEach((g,gi)=>{cod[g.id]=(ei+1)+'.'+(gi+1);b.it.filter(x=>x.gp===g.id).forEach((it,ii)=>{cod[it.id]=(ei+1)+'.'+(gi+1)+'.'+(ii+1)})})});
(db.forn||[]).forEach(f=>(f.pl||[]).forEach(e=>{const s=obqSlug(e.desc);if(s)(ent[s]=ent[s]||[]).push({f,x:obqEff(e)})}));(b.ofs||[]).forEach(e=>{const av=(b.avulsos||[]).find(a=>a.id===e.avId),s=obqSlug(e.desc);if(s&&av)(ent[s]=ent[s]||[]).push({f:{id:'av:'+av.id,nome:av.nome},x:obqEff(e)})});
b.it.forEach(it=>{const g=b.gp.find(x=>x.id===it.gp);if(!g)return;const k=it.bk&&b.bl[it.bk],cq=k?(Number((R[it.bk]||{})[it.out])||0):0,over=!!k&&it.qtd!==''&&it.qtd!=null,q=(k&&!over)?cq:obqPNum(it.qtd),qc=q*(1+(Number(it.perda)||0)/100),L=ent[obqSlug(it.desc)]||[];let sup=it.forn||'',auto=false,chosen=false,pick=null;
 if(sup)pick=L.find(z=>z.f.id===sup)||null;
 if(!pick&&b.escolha&&b.escolha[obqSlug(it.desc)]){pick=L.find(z=>z.f.id===b.escolha[obqSlug(it.desc)])||null;if(pick){sup=pick.f.id;chosen=true}}
 if(!pick){L.forEach(z=>{if(z.x.pu>0&&(!pick||z.x.pu<pick.x.pu))pick=z});if(pick){sup=pick.f.id;auto=true}}
 const man=(it.preco===''||it.preco==null)?null:Number(it.preco),eff=pick?pick.x:{pu:0,pk:0},pu=man!=null?man:eff.pu,pk=eff.pk>0?eff.pk:((it.und==='un'||it.und==='caixa')?1:0),uso=qc*pu;
 items.push({it,et:g.et,gp:g.id,calc:!!k,cq,over,q,qc,pu,pk,sup,auto,chosen,manualPreco:man!=null,fromCat:!!pick&&man==null,uso});gU[g.id]=(gU[g.id]||0)+uso;eU[g.et]=(eU[g.et]||0)+uso});
/* compra real: itens iguais (mesmo fornecedor, preço e embalagem) formam um fluxo; a sobra de embalagem passa para as etapas seguintes */
const gord=[];obqEts(b).forEach(et=>b.gp.filter(g=>g.et===et.id).forEach(g=>gord.push(g)));
const S={};items.forEach(x=>{if(!(x.qc>0))return;const key=[x.sup,obqSlug(x.it.desc),x.it.und,x.pu,x.pk].join('|'),s=S[key]=S[key]||{key,sup:x.sup,desc:x.it.desc,und:x.it.und,pu:x.pu,pk:x.pk,need:{}};s.need[x.gp]=(s.need[x.gp]||0)+x.qc});
const streams=Object.values(S),eC={};
streams.forEach(s=>{let stock=0,packs=0;s.buy={};s.needE={};s.buyE={};s.costE={};s.afterE={};s.where={};s.needTot=0;s.totCost=0;
 gord.forEach(g=>{const nd=s.need[g.id];if(!(nd>0))return;const e=g.et;s.needTot+=nd;s.needE[e]=(s.needE[e]||0)+nd;let n=0,c=0;
  if(s.pk>0){while(stock<nd-1e-6&&n<100000){stock+=s.pk;n++}stock=Math.max(0,stock-nd);if(n){c=n*s.pk*s.pu;packs+=n}}else{n=nd;c=nd*s.pu}
  if(n){s.buy[g.id]=n;s.buyE[e]=(s.buyE[e]||0)+n;(s.where[e]=s.where[e]||[]).push(g.nome)}
  if(c){s.costE[e]=(s.costE[e]||0)+c;eC[e]=(eC[e]||0)+c;s.totCost+=c}
  s.afterE[e]=stock});
 s.packs=packs;s.left=s.pk>0?stock:0;s.qtyBuy=s.pk>0?packs*s.pk:s.needTot});
const cdU=items.reduce((a,x)=>a+x.uso,0),cdC=streams.reduce((a,s)=>a+s.totCost,0),base='compra',cd=base==='uso'?cdU:cdC,bdi=cd*(Number(b.bdi)||0)/100;
return {R,cod,items,streams,base,gps:b.gp.map(g=>({id:g.id,et:g.et,tot:gU[g.id]||0})),ets:obqEts(b).map(et=>({id:et.id,n:et.nome,uso:eU[et.id]||0,compra:eC[et.id]||0,tot:base==='uso'?(eU[et.id]||0):(eC[et.id]||0)})),cdU,cdC,cd,bdi,total:cd+bdi,miss:items.filter(x=>x.qc>0&&!x.pu).length,nq:items.filter(x=>!(x.qc>0)).length}}
function obqRefresh(){const b=obqCur();if(!b)return;const C=obqCompute(b),set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};
C.items.forEach(x=>{const qi=document.getElementById('qi_'+x.it.id);if(qi&&x.calc)qi.placeholder=obqF(x.cq);const qr=document.getElementById('qr_'+x.it.id);if(qr)qr.style.display=x.over?'':'none';set('qt_'+x.it.id,x.qc>0&&x.pu?brl(x.uso):'—')});
C.gps.forEach(g=>set('gs_'+g.id,g.tot?brl(g.tot):''));C.ets.forEach(e=>set('es_'+e.id,e.uso?brl(e.uso):''));
set('kp_cd',brl(C.cd));set('kp_bdi',brl(C.bdi));set('kp_tt',brl(C.total));set('kp_m2',Number(b.area)>0?brl(C.total/Number(b.area)):'—');set('kp_sub',obqSub(C));
Object.keys(C.R).forEach(bid=>{const bl=b.bl[bid],d=bl&&OBQ_BT[bl.tp];Object.entries(C.R[bid]).forEach(([kk,v])=>set('bo_'+bid+'_'+kk,obqOutF(d&&d.out.find(o=>o.k===kk),v)))})}
function obqNew(){db.obq=db.obq||[];const m=obqMk(),b=Object.assign({id:uid(),nome:'Orçamento de obra',pid:'',area:'',bdi:0,data:iso(new Date()),nt:{}},m);db.obq.push(b);obqSel=b.id;obqTab='lst';obqEt='';obqGp='';save();render()}
function obqDup(){const b=obqCur();if(!b)return;const n=JSON.parse(JSON.stringify(b));n.id=uid();n.nome=b.nome+' (cópia)';delete n._o;db.obq.push(n);obqSel=n.id;save();render()}
function obqDel(btn){const b=obqCur();if(!b||!sure(btn,'obq'+b.id))return;db.obq=db.obq.filter(x=>x.id!==b.id);obqSel='';obqEt='';obqGp='';save();render()}
function obqSetB(f,v){const b=obqCur();if(!b)return;b[f]=v;save();render()}
function obqGo(tab){obqTab=tab;obqEt='';obqGp='';render();window.scrollTo(0,0)}
function obqOpenEt(et){obqEt=et;obqGp='';render();window.scrollTo(0,0)}
/* subetapa não tem página própria: a engrenagem do item abre os cálculos
   da etapa já no memorial dele (contenção cai em Baldrame ou Muro). */
function obqOpenCalc(gid,bid){const b=obqCur(),g=b&&b.gp.find(x=>x.id===gid);if(!g)return;obqEt=g.et;obqGp='';
 const k=bid&&b.bl[bid];if(k){obqMemSub[g.et]=k.id;
  const ehCont=g.tid==='p12'||(obqSlug(g.nome)==='contencao'&&Object.values(b.bl).some(z=>z.gp===g.id&&z.tp==='pedra'));
  obqMemSel[g.et]=ehCont?(k.tp==='viga'?'Baldrame':'Muro'):g.id}
 render();window.scrollTo(0,0)}
/* perda do item manual não aparece na lista: edita no clique duplo na
   quantidade, que já é exibida com a perda aplicada. */
function obqPerdaManual(id){const b=obqCur(),it=b&&b.it.find(x=>x.id===id);if(!it||it.bk)return;
 const atual=Number(it.perda)||0,v=prompt('Perda (%) de '+it.desc+'\nA quantidade da lista já sai com essa perda aplicada. Deixa 0 pra tirar.',String(atual).replace('.',','));
 if(v===null)return;const t=String(v).trim();
 if(t!==''&&!/^\d+([.,]\d+)?$/.test(t)){toast('Perda inválida: digita um número, tipo 5 ou 7,5.');return}
 it.perda=t===''?0:obqPNum(t);save();render()}
/* quantidade manual exibida na lista já vem com a perda: ao editar o valor
   exibido, volta pra quantidade base pra não aplicar a perda duas vezes. */
function obqItQtd(id,v){const b=obqCur(),it=b&&b.it.find(x=>x.id===id);if(!it)return;
 if(v===''||it.bk){obqIt(id,'qtd',v);return}
 const perda=Number(it.perda)||0;obqIt(id,'qtd',perda?obqPNum(v)/(1+perda/100):v)}
function obqIt(id,f,v){const b=obqCur(),it=b&&b.it.find(x=>x.id===id);if(!it)return;it[f]=(f==='qtd'||f==='preco'||f==='perda')?(v===''?'':obqPNum(v)):v;
 if(f==='desc'){const outro=b.it.find(x=>x!==it&&obqSlug(x.desc)===obqSlug(it.desc));if(outro)it.und=outro.und}
 save();if(f==='forn'||f==='desc'||f==='perda')render();else obqRefresh()}
function obqAddIt(gid,txt){txt=(txt||'').trim();const b=obqCur();if(!b||!txt)return;const ja=b.it.find(x=>obqSlug(x.desc)===obqSlug(txt));b.it.push({id:uid(),tid:'',gp:gid,desc:txt,und:ja?ja.und:'un',qtd:'',fonte:'',bk:'',out:'',preco:'',forn:'',obs:'',perda:0});save();render()}
function obqDelIt(id){const b=obqCur();if(!b)return;b.it=b.it.filter(x=>x.id!==id);save();render()}
function obqDelGp(gid,btn){const b=obqCur();if(!b||!sure(btn,'obqg'+gid,'Excluir grupo e itens'))return;b.gp=b.gp.filter(g=>g.id!==gid);b.it=b.it.filter(x=>x.gp!==gid);Object.keys(b.bl).forEach(k=>{if(b.bl[k].gp===gid)delete b.bl[k]});if(b.nt)delete b.nt['gp:'+gid];if(obqGp===gid)obqGp='';save();render()}
function obqAddEt(txt){txt=(txt||'').trim();const b=obqCur();if(!b||!txt)return;obqEnsure(b);b.etapas.push({id:uid(),nome:txt});save();render()}
function obqRenEt(eid,v){const b=obqCur(),e=b&&obqEts(b).find(x=>x.id===eid);if(!e||!v.trim())return;e.nome=v.trim();save();render()}
function obqDelEt(eid,btn){const b=obqCur();if(!b)return;obqEnsure(b);if(b.gp.some(g=>g.et===eid)){toast('Esta etapa tem subetapas. Mova ou exclua as subetapas antes de excluir a etapa.');return}if(!sure(btn,'obqet'+eid,'Excluir etapa'))return;b.etapas=b.etapas.filter(e=>e.id!==eid);if(obqEt===eid){obqEt='';obqGp=''}save();render()}
function obqAddGp(eid,txt){txt=(txt||'').trim();const b=obqCur();if(!b||!txt)return;b.gp.push({id:uid(),tid:'',et:eid,nome:txt});save();render()}
function obqRenGp(gid,v){const b=obqCur(),g=b&&b.gp.find(x=>x.id===gid);if(!g||!v.trim())return;g.nome=v.trim();save();render()}
function obqGpEt(gid,eid){const b=obqCur(),g=b&&b.gp.find(x=>x.id===gid);if(!g||!eid)return;g.et=eid;save();render();toast('Subetapa movida com todos os itens.')}
/* restaura os itens padrão que faltam numa subetapa; devolve quantos entraram */
function obqRestoreGrupo(b,g){let gp=b.gp.find(x=>x.tid===g.id);
 if(!gp){obqTplGp(g,b);return (g.it||[]).length}
 const map={};(g.bl||[]).forEach(k=>{let e=Object.values(b.bl).find(z=>z.gp===gp.id&&z.tid===k.id);
  if(!e){const id=uid();e=b.bl[id]={id,tid:k.id,tp:k.tp,nome:k.n,gp:gp.id,i:JSON.parse(JSON.stringify(k.i||{}))}}map[k.id]=e.id});
 b.it.forEach(it=>{if(it.gp!==gp.id||!it.tid)return;const t=(g.it||[]).find(x=>x.tid===it.tid);
  if(t&&t.bk&&map[t.bk]&&!b.bl[it.bk]){it.bk=map[t.bk];it.out=t.out}});
 let n=0;(g.it||[]).forEach(x=>{if(x.tid&&b.it.some(z=>z.gp===gp.id&&z.tid===x.tid))return;
  b.it.push(obqTplIt(g,x,gp.id,map));n++;
  if(x.cat){const sl=obqSlug(x.desc);if(sl&&!b.cats[sl])b.cats[sl]=x.cat}});
 return n}
function obqRestoreEt(eid){const b=obqCur();if(!b)return;obqEnsure(b);
 const gs=obqPad().grupos.filter(g=>g.et===eid);
 if(!gs.length){toast('Esta etapa não tem itens padrão configurados. Configure na aba Etapas padrão.');return}
 if(!b.etapas.some(e=>e.id===eid))b.etapas.push({id:eid,nome:obqPadEtNome(eid)});
 let n=0;gs.forEach(g=>{n+=obqRestoreGrupo(b,g)});
 save();render();
 toast(n?n+' ite'+(n>1?'ns padrão restaurados':'m padrão restaurado')+' nesta etapa.':'Nada a restaurar: todos os itens padrão desta etapa já estão aqui.')}
/* ---- arrastar item pra reordenar (estilo Notion, mouse e toque) ----
   Só itens reordenam, e só dentro da própria subetapa: etapa e subetapa
   não têm setinha nem arrastar. Segura no ⠿ da linha e arrasta; a linha
   de destino mostra onde vai soltar. Vale na lista e nas etapas padrão. */
function obqMoveItem(b,itemId,targetId,after){const it=b.it.find(x=>x.id===itemId),tg=b.it.find(x=>x.id===targetId);
 if(!it||!tg||it===tg||it.gp!==tg.gp)return false;
 const slots=[],grupo=[];
 b.it.forEach((x,i)=>{if(x.gp===it.gp){slots.push(i);grupo.push(x)}});
 grupo.splice(grupo.indexOf(it),1);
 grupo.splice(grupo.indexOf(tg)+(after?1:0),0,it);
 slots.forEach((pos,i)=>{b.it[pos]=grupo[i]});return true}
function obqPadMoveItem(gid,tid,targetTid,after){const g=obqPad().grupos.find(x=>x.id===gid);if(!g)return false;
 const it=g.it.find(x=>x.tid===tid),tg=g.it.find(x=>x.tid===targetTid);
 if(!it||!tg||it===tg)return false;
 g.it.splice(g.it.indexOf(it),1);
 g.it.splice(g.it.indexOf(tg)+(after?1:0),0,it);return true}
let obqDrag=null;
function obqDragStart(ev,kind,id){if(ev.button!=null&&ev.button!==0)return;
 const grip=ev.currentTarget,row=grip.closest('tr');if(!row)return;
 ev.preventDefault();
 const d=obqDrag={kind,id,gid:row.dataset.obqGid,row,x0:ev.clientX,y0:ev.clientY,ativo:false,alvo:null,after:false,ghost:null};
 const limpar=()=>{document.querySelectorAll('tr.obq-drop-before,tr.obq-drop-after').forEach(r=>r.classList.remove('obq-drop-before','obq-drop-after'))};
 const mover=e=>{if(!obqDrag||obqDrag!==d)return;
  if(!d.ativo){if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<5)return;
   d.ativo=true;row.classList.add('obq-dragging');
   const desc=(row.querySelector('input')||{}).value||'Item';
   d.ghost=document.createElement('div');d.ghost.className='obq-drag-ghost';d.ghost.textContent=desc;
   document.body.appendChild(d.ghost)}
  e.preventDefault();
  if(d.ghost){d.ghost.style.left=(e.clientX+14)+'px';d.ghost.style.top=(e.clientY+10)+'px'}
  if(e.clientY<70)window.scrollBy(0,-14);else if(e.clientY>window.innerHeight-70)window.scrollBy(0,14);
  const el=document.elementFromPoint(e.clientX,e.clientY);
  const tr=el&&el.closest?el.closest('tr[data-obq-item]'):null;
  limpar();d.alvo=null;
  if(tr&&tr!==row&&tr.dataset.obqKind===kind&&tr.dataset.obqGid===d.gid){
   const r=tr.getBoundingClientRect();d.after=e.clientY>r.top+r.height/2;d.alvo=tr.dataset.obqItem;
   tr.classList.add(d.after?'obq-drop-after':'obq-drop-before')}};
 const soltar=e=>{document.removeEventListener('pointermove',mover);
  document.removeEventListener('pointerup',soltar);document.removeEventListener('pointercancel',soltar);
  limpar();row.classList.remove('obq-dragging');
  if(d.ghost)d.ghost.remove();
  const era=obqDrag;obqDrag=null;
  if(!era||!era.ativo||!era.alvo)return;
  let ok=false;
  if(kind==='pad')ok=obqPadMoveItem(era.gid,id,era.alvo,era.after);
  else{const b=obqCur();ok=b&&obqMoveItem(b,id,era.alvo,era.after)}
  if(ok){save();render()}};
 document.addEventListener('pointermove',mover,{passive:false});
 document.addEventListener('pointerup',soltar);
 document.addEventListener('pointercancel',soltar)}
function obqDragKey(ev,kind,id){if(!ev.altKey||(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown'))return;
 ev.preventDefault();const d=ev.key==='ArrowDown'?1:-1;let ok=false;
 if(kind==='pad'){const row=ev.currentTarget.closest('tr'),g=obqPad().grupos.find(x=>x.id===(row&&row.dataset.obqGid));
  if(g){const i=g.it.findIndex(x=>x.tid===id),t=g.it[i+d];if(t)ok=obqPadMoveItem(g.id,id,t.tid,d>0)}}
 else{const b=obqCur(),it=b&&b.it.find(x=>x.id===id);
  if(it){const grupo=b.it.filter(x=>x.gp===it.gp),i=grupo.indexOf(it),t=grupo[i+d];
   if(t)ok=obqMoveItem(b,id,t.id,d>0)}}
 if(ok){save();render()}}
const obqGrip=(kind,id)=>`<button type="button" class="obq-grip" title="Segurar e arrastar para reordenar" aria-label="Arrastar para reordenar" onpointerdown="obqDragStart(event,'${kind}','${id}')" onkeydown="obqDragKey(event,'${kind}','${id}')">⠿</button>`;
/* ---- configurar o padrão (aba Etapas padrão) ---- */
function obqPadRenEt(eid,v){const e=obqPad().etapas.find(x=>x.id===eid);if(!e||!v.trim())return;e.nome=v.trim();save();render()}
function obqPadAddEt(txt){txt=(txt||'').trim();if(!txt)return;obqPad().etapas.push({id:uid(),nome:txt});save();render()}
function obqPadDelEt(eid,btn){const p=obqPad(),n=p.grupos.filter(g=>g.et===eid).length;
 if(!sure(btn,'obqpadet'+eid,n?'Excluir etapa padrão e '+n+' subetapa(s)':'Excluir etapa padrão'))return;
 p.etapas=p.etapas.filter(e=>e.id!==eid);p.grupos=p.grupos.filter(g=>g.et!==eid);save();render()}
function obqPadAddGp(eid,txt){txt=(txt||'').trim();if(!txt)return;
 obqPad().grupos.push({et:eid,id:uid(),n:txt,bl:[],it:[]});save();render()}
function obqPadRenGp(gid,v){const g=obqPad().grupos.find(x=>x.id===gid);if(!g||!v.trim())return;g.n=v.trim();save();render()}
function obqPadGpEt(gid,eid){const g=obqPad().grupos.find(x=>x.id===gid);if(!g||!eid)return;g.et=eid;save();render();toast('Subetapa padrão movida.')}
function obqPadDelGp(gid,btn){const p=obqPad();if(!sure(btn,'obqpadgp'+gid,'Excluir subetapa padrão e itens'))return;
 p.grupos=p.grupos.filter(g=>g.id!==gid);save();render()}
function obqPadAddIt(gid,txt){txt=(txt||'').trim();const g=obqPad().grupos.find(x=>x.id===gid);if(!g||!txt)return;
 g.it.push({tid:uid(),desc:txt,und:'un',qtd:'',fonte:'',bk:'',out:'',obs:'',cat:''});save();render()}
function obqPadIt(gid,tid,f,v){const g=obqPad().grupos.find(x=>x.id===gid),x=g&&g.it.find(y=>y.tid===tid);if(!x)return;
 x[f]=f==='qtd'?(v===''?'':obqPNum(v)):v;save();if(f==='desc')render()}
function obqPadDelIt(gid,tid){const g=obqPad().grupos.find(x=>x.id===gid);if(!g)return;
 g.it=g.it.filter(x=>x.tid!==tid);save();render()}
function obqPadReset(btn){if(!sure(btn,'obqpadreset','Voltar ao padrão original'))return;
 db.cfg.obqPadrao=obqPadSeed();save();render();toast('Etapas padrão voltaram ao original. Orçamentos existentes não foram mexidos.')}
function obqPadTab(){const p=obqPad();
 const calcNome=(g,x)=>{const k=(g.bl||[]).find(z=>z.id===x.bk);return k?k.n:''};
 const corpo=p.etapas.map((et,ei)=>{const gs=p.grupos.filter(g=>g.et===et.id);
  const nItens=gs.reduce((a,g)=>a+g.it.length,0);
  const rows=gs.map(g=>`<tr class="eh"><td colspan="4"><input class="ci" style="font-weight:700;min-width:220px" value="${esc(g.n)}" onchange="obqPadRenGp('${g.id}',this.value)" aria-label="Nome da subetapa padrão"> <select class="ci" title="Mover subetapa para outra etapa" onchange="obqPadGpEt('${g.id}',this.value)">${p.etapas.map(e=>`<option value="${e.id}"${e.id===g.et?' selected':''}>${esc(e.nome)}</option>`).join('')}</select>${(g.bl||[]).length?` <span class="mu" style="font-size:12px">cálculos: ${esc(g.bl.map(k=>k.n).join(' · '))}</span>`:''}</td><td><button class="x" title="Excluir subetapa padrão e itens" onclick="obqPadDelGp('${g.id}',this)">×</button></td></tr>`
   +g.it.map(x=>`<tr data-obq-item="${x.tid}" data-obq-kind="pad" data-obq-gid="${g.id}"><td style="white-space:nowrap">${obqGrip('pad',x.tid)}<input class="ci" style="width:calc(100% - 34px);min-width:200px" value="${esc(x.desc)}" onchange="obqPadIt('${g.id}','${x.tid}','desc',this.value)" aria-label="Descrição do item padrão">${x.bk?` <span class="mu" title="Quantidade calculada no memorial: ${esc(calcNome(g,x))}">⚙</span>`:''}</td><td><input class="ci" style="width:60px" value="${esc(x.und)}" onchange="obqPadIt('${g.id}','${x.tid}','und',this.value)" aria-label="Unidade"></td><td class="num"><input type="number" step="any" min="0" class="ci" style="width:84px" value="${obqV(x.qtd)}" placeholder="${x.bk?'calculada':''}" onchange="obqPadIt('${g.id}','${x.tid}','qtd',this.value)" aria-label="Quantidade padrão"></td><td><input class="ci" style="width:100%;min-width:140px" value="${esc(x.obs||'')}" onchange="obqPadIt('${g.id}','${x.tid}','obs',this.value)" aria-label="Observação padrão"></td><td><button class="x" title="Excluir item padrão" onclick="obqPadDelIt('${g.id}','${x.tid}')" aria-label="Excluir item padrão">×</button></td></tr>`).join('')
   +`<tr><td colspan="5"><input class="add" placeholder="+ Adicionar item padrão em ${esc(g.n)} (Enter)" onkeydown="if(event.key==='Enter'){obqPadAddIt('${g.id}',this.value)}"></td></tr>`).join('');
  return `<div class="cks obq-clean" style="max-width:none"><div class="cks-h obq-et-h"><span class="mu">${ei+1} ·</span><input class="ci" style="font-weight:700;min-width:240px" value="${esc(et.nome)}" onchange="obqPadRenEt('${et.id}',this.value)" aria-label="Nome da etapa padrão"><span class="mu">${gs.length} subetapa${gs.length===1?'':'s'} · ${nItens} ite${nItens===1?'m':'ns'}</span><span style="margin-left:auto"></span><button class="x" title="Excluir etapa padrão" onclick="obqPadDelEt('${et.id}',this)">×</button></div>
  <div class="tw"><table class="pt" style="min-width:760px"><tr><th>Descrição</th><th>Und</th><th class="num">Qtd. padrão</th><th>Observações</th><th></th></tr>${rows||'<tr><td colspan="5" class="mu">Nenhuma subetapa padrão nesta etapa.</td></tr>'}</table></div>
  <input class="add" placeholder="+ Adicionar subetapa padrão em ${esc(et.nome)} (Enter)" onkeydown="if(event.key==='Enter'){obqPadAddGp('${et.id}',this.value)}"></div>`}).join('');
 return `<p class="more" style="margin-bottom:12px">Aqui tu configura as etapas, subetapas e itens que nascem em todo orçamento novo. <b>Orçamento que já existe não muda</b>: ele só recebe o padrão novo quando tu clicar em “Restaurar itens padrão” na linha da etapa, e aí só entram os itens que faltam, sem apagar nem renomear o que já está lá. Item com ⚙ tem a quantidade calculada no memorial da etapa. Para reordenar item, segura no ⠿ da linha e arrasta. A categoria do material se define no cadastro geral, em Fornecedores e preços: um registro por material, vale pros orçamentos novos.</p>
 ${corpo||'<p class="empty">Nenhuma etapa padrão. Adicione a primeira abaixo.</p>'}
 <div class="tools" style="margin-top:14px;flex-wrap:wrap"><input class="add" style="max-width:420px" placeholder="+ Adicionar etapa padrão (Enter)" onkeydown="if(event.key==='Enter'){obqPadAddEt(this.value)}"><button class="btn ghost" onclick="obqPadReset(this)">Voltar ao padrão original</button></div>`}
function obqBIn(bid,k,v){const b=obqCur(),bl=b&&b.bl[bid],d=bl&&OBQ_BT[bl.tp];if(!d)return;const f=d.in.find(x=>x.k===k);bl.i=bl.i||{};bl.i[k]=f&&f.s?v:obqPNum(v);
 /* comprimento digitado num memorial do muro vale como ajuste manual:
    o cadastro do memorial irmao nao sobrescreve em silencio (zerar volta) */
 if(k==='comp'&&['pedra','aco_muro','imp_muro'].includes(bl.tp))
  bl.i.compManual=obqPNum(v)>0?1:0;
 /* trocar o produto da impermeabilizacao do muro renomeia o item ligado
    (preco e compras agrupam pela descricao) e zera consumo/embalagem
    personalizados, pra valer os do produto novo */
 if(bl.tp==='imp_muro'&&k==='prod'){bl.i.rend=0;bl.i.emb=0;
  b.it.filter(it=>it.bk===bid&&it.out==='un'&&/^Impermeabilizante (Sikatop 100|Selamix|Sikafil concreto)$/.test(it.desc))
   .forEach(it=>{it.desc='Impermeabilizante '+v})}
 /* formato da peca do piso/revestimento: 90x90 e 120x120 preenchem
    dimensoes e rendimento da AC3 do vendedor dela (2,2 e 1,8 m2/saco);
    Outro mantem o que esta, rendimento livre editavel. Mexer na
    dimensao na mao marca Outro, sem sobrescrever o rendimento. */
 if(bl.tp==='areaq'&&k==='formato'){
  if(v==='90x90'){bl.i.pecaL=90;bl.i.pecaC=90;bl.i.rendAc3=2.2}
  else if(v==='120x120'){bl.i.pecaL=120;bl.i.pecaC=120;bl.i.rendAc3=1.8}}
 if(bl.tp==='areaq'&&(k==='pecaL'||k==='pecaC')){
  const L=Number(bl.i.pecaL)||0,C=Number(bl.i.pecaC)||0;
  bl.i.formato=(L===90&&C===90)?'90x90':(L===120&&C===120)?'120x120':'Outro'}
 /* idem material do agregado: item acompanha o select */
 if(bl.tp==='agregado'&&k==='mat')
  b.it.filter(it=>it.bk===bid&&it.out==='qtd'&&['Areia fina','Areia média','Areia grossa','Brita 0','Brita 1'].includes(it.desc))
   .forEach(it=>{it.desc=v});
 /* trocar o tipo de areia da argamassa cria o item da areia nova se
    nao existir, pra areia nao sumir do total */
 if(bl.tp==='argamassa'&&k==='tipo'){const out=obqAreiaK(v);
  if(!b.it.some(it=>it.bk===bid&&it.out===out))
   b.it.push({id:uid(),tid:'',gp:bl.gp,desc:'Areia '+String(v).toLowerCase(),und:'m³',qtd:'',fonte:'',bk:bid,out,preco:'',forn:'',obs:'',perda:0})}
 if(obqBlSemCadastro(b,bl)){/* acabamentos: area manual no memorial, sem cadastro */}
 else if(obqCampoDerivavel(bl,k,b))obqCadG(bl,k,1).manual=1;
 else{const def=obqCadDefs(bl).find(x=>x.k===k||x.k2===k||x.k3===k);
  if(def&&(obqCadG(bl,def.k).linhas||[]).length)obqCadG(bl,def.k,1).manual=1}
 save();render()}
function obqBSet(bid,v){const b=obqCur();if(!b||!b.bl[bid])return;const k=b.bl[bid];k.nome=v;
 /* tinta: renomear o memorial renomeia o item ligado na lista */
 if(k.tp==='prod')b.it.filter(it=>it.bk===bid&&it.out==='un').forEach(it=>obqRenomeiaTinta(b,it,v));
 save();render()}
function obqDelB(bid,btn){const b=obqCur();if(!b||!b.bl[bid]||!sure(btn,'obqb'+bid,'Excluir cálculo'))return;
 /* item ligado não some nem zera: vira manual com a quantidade que já
    estava valendo, preço e fornecedor intactos */
 const C=obqCompute(b);
 b.it.filter(it=>it.bk===bid).forEach(it=>{const x=C.items.find(z=>z.it.id===it.id);
  it.qtd=x?Math.round(x.qc*10000)/10000:it.qtd;it.perda=0;it.bk='';it.out=''});
 delete b.bl[bid];save();render()}
function obqDupCalc(bid){const b=obqCur(),k=b&&b.bl[bid];if(!k)return;
 const id=uid(),novo=JSON.parse(JSON.stringify(k));
 novo.id=id;novo.tid='';novo.custom=1;novo.nome=String(k.nome||'Cálculo')+' (cópia)';
 b.bl[id]=novo;
 b.it.filter(it=>it.bk===bid).forEach(it=>{const c=JSON.parse(JSON.stringify(it));
  c.id=uid();c.tid='';c.bk=id;b.it.push(c)});
 const g=b.gp.find(x=>x.id===k.gp);
 if(g){obqEt=g.et;obqMemSub[g.et]=id;
  const ehCont=g.tid==='p12'||(obqSlug(g.nome)==='contencao'&&Object.values(b.bl).some(z=>z.gp===g.id&&z.tp==='pedra'));
  obqMemSel[g.et]=ehCont?(k.tp==='viga'?'Baldrame':'Muro'):g.id}
 save();render();toast('Cálculo duplicado nesta subetapa.')}
/* ---- cálculos personalizados: modelos simples e completos que ela
   adiciona em qualquer etapa/subetapa que criar, específico do projeto.
   Não entram nas etapas padrão nem em orçamento novo. Se ela salvar um
   cálculo dela como modelo, ele fica em db.cfg.obqModelos e pode ser
   reutilizado em outros projetos, sem virar etapa padrão. ---- */
const OBQ_MODELOS=[
 {k:'conc3d',grupo:'Modelos simples',n:'Concreto (3 dimensões)',tp:'conc3d',itens:[['Concreto','m³','conc']]},
 {k:'malha',grupo:'Modelos simples',n:'Malha de aço (área)',tp:'malha',itens:[['Malha de aço 15x15 Ø4,2','un','paineis']]},
 {k:'barra',grupo:'Modelos simples',n:'Barra de aço (quantidade x metragem)',tp:'barra_aco',itens:[['Aço barra 10 mm','un','barras']]},
 {k:'trelica',grupo:'Modelos simples',n:'Treliça (metragem em unidades de 6 m)',tp:'trelica',itens:[['Treliça','un','un']]},
 {k:'areia',grupo:'Modelos simples',n:'Areia (volume)',tp:'agregado',i:{mat:'Areia média'},itens:[['Areia média','m³','qtd']]},
 {k:'brita',grupo:'Modelos simples',n:'Brita (volume)',tp:'agregado',i:{mat:'Brita 1'},itens:[['Brita 1','m³','qtd']]},
 {k:'formas',grupo:'Modelos simples',n:'Formas de madeira (área)',tp:'formas_calc',itens:[['Formas 2,5x15x540','un','tabuas']]},
 {k:'argamassa',grupo:'Modelos simples',n:'Argamassa por betonada (traço)',tp:'argamassa',i:{esp:1.5,marg:10,tcim:1,tcal:0,tare:6},itens:[['Cimento','un','cim'],['Cal','un','cal'],['Areia média','m³','amedia']]},
 {k:'viga',grupo:'Modelos completos',n:'Viga / baldrame extra',tp:'viga',itens:[['Concreto fck25','m³','conc'],['Aço barra 10 mm','un','barras'],['Estribos 5 mm 9x24','un','estribos'],['Formas 2,5x15x540','un','formas'],['Impermeabilizante Igol 2 Sika','un','imp']]},
 {k:'estaca',grupo:'Modelos completos',n:'Estacas broca',tp:'estaca',itens:[['Escavação','m','esc'],['Concreto fck25','m³','conc'],['Aço longitudinal barra 10 mm','un','barras'],['Estribos 17 cm Ø5 mm','un','estribos']]},
 {k:'radier',grupo:'Modelos completos',n:'Radier',tp:'radier',itens:[['Concreto fck25','m³','conc'],['Lona preta 200 micras','m²','lona'],['Aterro entre vigas (terra)','m³','aterro'],['Malha 15x15 Ø4,2','un','malha'],['Brita 1','m³','brita'],['Espelho 7 cm','un','espelho']]},
 {k:'alv',grupo:'Modelos completos',n:'Alvenaria estrutural',tp:'alv_est',itens:[['Blocos estruturais 14x19x39','m²','bloco'],['Blocos canaleta','m','canaleta'],['Cimento','un','cim'],['Areia média','m³','amedia'],['Treliça H6','un','tH6'],['Treliça H8','un','tH8'],['Impermeabilizante Sikatop 100','un','imp'],['Escoras de verga em eucalipto','un','escoras'],['Aço barra 10 mm','un','amarr']]},
 {k:'graute',grupo:'Modelos completos',n:'Graute',tp:'graute',itens:[['Cimento','un','cim'],['Areia média','m³','amedia'],['Brita 0','m³','brita0'],['Aço barra 10 mm','un','barras']]},
 {k:'reboco',grupo:'Modelos completos',n:'Chapisco e reboco',tp:'reboco',itens:[['Cimento','un','cim'],['Cal','un','cal'],['Areia fina','m³','afina'],['Areia média','m³','amedia'],['Areia grossa','m³','agrossa'],['Massa finaliza','un','massa']]},
 {k:'reboco_laje',grupo:'Modelos completos',n:'Reboco da laje / teto (sem chapisco externo)',tp:'reboco_laje',itens:[['Cimento','un','cim'],['Cal','un','cal'],['Areia fina','m³','afina'],['Areia média','m³','amedia'],['Areia grossa','m³','agrossa'],['Massa finaliza','un','massa']]},
 {k:'laje',grupo:'Modelos completos',n:'Laje de vigotas (capa)',tp:'laje',itens:[['Concreto fck20','m³','conc'],['Malha 15x15 Ø4,2','un','malha']]},
 {k:'telhado',grupo:'Modelos completos',n:'Telhado',tp:'telhado',itens:[['Telha cerâmica','un','telha'],['Cumeeira','un','cumeeira'],['Calha','m','calha'],['Ripas','m','ripas'],['Caibros','m','caibros']]},
 {k:'imp_fiadas',grupo:'Modelos completos',n:'Impermeabilização das primeiras fiadas',tp:'imp_fiadas',itens:[['Impermeabilizante Sikatop 100','un','un']]},
 {k:'pintura',grupo:'Modelos completos',n:'Pintura por rendimento da lata',tp:'prod',itens:[['Pintura','un','un']]},
 {k:'piso',grupo:'Modelos completos',n:'Piso / revestimento (área, AC3, espaçadores e cunhas)',tp:'areaq',itens:[['Piso','m²','qtd'],['Argamassa AC3 (sacos 20 kg)','un','ac3'],['Espaçadores','un','esp'],['Cunhas','un','cunhas']]}];
const obqModelosSalvos=()=>{db.cfg=db.cfg||{};if(!Array.isArray(db.cfg.obqModelos))db.cfg.obqModelos=[];
 /* modelo salvo do impermeabilizante das fiadas, se nasceu como pintura */
 db.cfg.obqModelos.forEach(m=>{if(obqEhImpFiadas(m.tp,m.nome)){m.tp='imp_fiadas';
  m.i=obqImpFiadasI(m.i,null,0,(Number(m.i&&m.i.area)||0)+(Number(m.i&&m.i.extra)||0))}
  /* modelo salvo do reboco da laje/teto também perde o chapisco externo */
  if(obqEhRebocoLaje(m.tp,'',m.nome)){m.tp='reboco_laje';m.i=obqSemChapExt(m.i)}
  /* área única saiu da tela também no modelo salvo; o modelo de
     reboco ganha o campo área de teto pelo tipo, sem mexer no resto */
  obqMigraAreaUnica(null,m);delete m.cad
  /* modelo salvo de piso/revestimento ganha AC3, espacadores e cunhas */
  if(m.tp==='areaq'){m.itens=m.itens||[];
   [['Argamassa AC3 (sacos 20 kg)','un','ac3'],['Espaçadores','un','esp'],['Cunhas','un','cunhas']]
   .forEach(x=>{if(!m.itens.some(z=>z[2]===x[2]))m.itens.push(x)})}
  if(m.tp==='alv_est'){(m.itens||[]).forEach(x=>{if((x[2]==='tH6'||x[2]==='tH8')&&x[1]==='m')x[1]='un';
   if(x[2]==='escoras'&&/tábua|tabua/i.test(x[0]||''))x[0]='Escoras de verga em eucalipto'});
  if(m.i&&m.i.esccomp==null){m.i.esccomp=(Number(m.i.tabc)>0&&Number(m.i.tabc)!==5.4)?Number(m.i.tabc):6;delete m.i.tabc}}});
 return db.cfg.obqModelos};
let obqAddCalcOpen=false,obqAddCalcGp='';
function obqNomeCalcLivre(b,gid,nome){const usados=Object.values(b.bl).filter(k=>k.gp===gid).map(k=>String(k.nome||''));
 if(!usados.includes(nome))return nome;let n=2;while(usados.includes(nome+' '+n))n++;return nome+' '+n}
function obqCriarCalc(b,gid,tp,nome,i,itens){const g=b.gp.find(x=>x.id===gid);if(!g||!OBQ_BT[tp])return null;
 const id=uid(),bl={id,tid:'',tp,nome:obqNomeCalcLivre(b,gid,nome),gp:gid,custom:1,i:JSON.parse(JSON.stringify(i||{}))};
 b.bl[id]=bl;
 (itens||[]).forEach(x=>{b.it.push({id:uid(),tid:'',gp:gid,desc:x[0],und:x[1]||'un',qtd:'',fonte:'',bk:id,out:x[2]||'',preco:'',forn:'',obs:'',perda:0})});
 obqEt=g.et;obqMemSub[g.et]=id;
 const ehCont=g.tid==='p12'||(obqSlug(g.nome)==='contencao'&&Object.values(b.bl).some(z=>z.gp===g.id&&z.tp==='pedra'));
 obqMemSel[g.et]=ehCont?(tp==='viga'?'Baldrame':'Muro'):g.id;
 return bl}
function obqAddCalc(gid,modeloK){const b=obqCur(),m=OBQ_MODELOS.find(x=>x.k===modeloK);
 if(!b||!m||!gid){toast('Escolhe a subetapa onde o cálculo entra.');return}
 const bl=obqCriarCalc(b,gid,m.tp,m.n.replace(/ extra$/,''),m.i,m.itens);
 if(!bl)return;obqAddCalcOpen=false;save();render();
 toast('Cálculo “'+bl.nome+'” adicionado nesta subetapa, com os itens dele na lista.')}
function obqAddCalcSalvo(gid,mid){const b=obqCur(),m=obqModelosSalvos().find(x=>x.id===mid);
 if(!b||!m||!gid){toast('Escolhe a subetapa onde o cálculo entra.');return}
 const bl=obqCriarCalc(b,gid,m.tp,m.nome,m.i,m.itens);
 if(!bl)return;obqAddCalcOpen=false;save();render();
 toast('Cálculo “'+bl.nome+'” adicionado do teu modelo salvo.')}
function obqSalvarModelo(bid){const b=obqCur(),k=b&&b.bl[bid];if(!k)return;
 const itens=b.it.filter(it=>it.bk===bid).map(it=>[it.desc,it.und,it.out]);
 obqModelosSalvos().push({id:uid(),nome:k.nome,tp:k.tp,i:JSON.parse(JSON.stringify(k.i||{})),itens});
 save();render();toast('Modelo “'+k.nome+'” salvo. Ele aparece em Adicionar cálculo, em qualquer projeto, sem entrar nas etapas padrão.')}
function obqDelModeloSalvo(mid,btn){if(!sure(btn,'obqmod'+mid,'Excluir modelo salvo'))return;
 db.cfg.obqModelos=obqModelosSalvos().filter(m=>m.id!==mid);save();render()}
function obqAddCalcPanel(b,gs,pill){const alvo=gs.find(g=>g.id===obqAddCalcGp)||gs.find(g=>g.id===pill)||gs[0];
 const btn=(onclick,nome,extra)=>`<button class="btn ghost" style="text-align:left;justify-content:flex-start" onclick="${onclick}">${esc(nome)}${extra||''}</button>`;
 const grupos=[...new Set(OBQ_MODELOS.map(m=>m.grupo))];
 const salvos=obqModelosSalvos();
 return `<div style="margin:0 0 14px"><button class="btn ghost" onclick="obqAddCalcOpen=!obqAddCalcOpen;render()">${obqAddCalcOpen?'Fechar':'＋ Adicionar cálculo nesta etapa'}</button>
 ${obqAddCalcOpen?`<div class="tcard obq-mem-card" style="margin-top:10px"><div class="tctop" style="margin:0 0 4px"><h3 style="margin:0;font-size:16px">Adicionar cálculo personalizado</h3></div>
 <p class="more" style="margin:0 0 10px">Cálculo específico deste projeto, na subetapa que tu escolher. Ele vira um memorial igual aos outros, com os itens dele na lista, e <b>não entra nas etapas padrão</b> nem em orçamento novo. Exemplo: etapa Lavanderia, subetapa Floreira, e aí concreto, malha e formas dentro dela.</p>
 ${gs.length?`<label style="display:block;margin:0 0 12px">Subetapa <select id="obqAddCalcGp" class="ci" style="min-width:220px" onchange="obqAddCalcGp=this.value">${gs.map(g=>`<option value="${g.id}"${alvo&&g.id===alvo.id?' selected':''}>${esc(g.nome)}</option>`).join('')}</select></label>`
 :`<p class="more">Esta etapa ainda não tem subetapa. Cria a primeira aqui, tipo Floreira, e depois adiciona os cálculos dentro dela.</p><input class="add" style="max-width:420px" placeholder="+ Adicionar subetapa nesta etapa (Enter)" onkeydown="if(event.key==='Enter'){obqAddGp('${obqEt}',this.value)}">`}
 ${gs.length?grupos.map(gr=>`<h4 style="margin:14px 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">${esc(gr)}</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px">${OBQ_MODELOS.filter(m=>m.grupo===gr).map(m=>btn(`obqAddCalc(document.getElementById('obqAddCalcGp').value,'${m.k}')`,m.n)).join('')}</div>`).join('')
 +(salvos.length?`<h4 style="margin:14px 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">Meus modelos salvos</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px">${salvos.map(m=>`<span style="display:flex;gap:6px;align-items:stretch">${btn(`obqAddCalcSalvo(document.getElementById('obqAddCalcGp').value,'${m.id}')`,m.nome)}<button class="x" title="Excluir modelo salvo" onclick="obqDelModeloSalvo('${m.id}',this)">×</button></span>`).join('')}</div>`:''):''}
 </div>`:''}</div>`}
function obqLink(bid,k){const b=obqCur(),bl=b&&b.bl[bid],d=bl&&OBQ_BT[bl.tp],o=d&&d.out.find(x=>x.k===k);if(!o)return;b.it.push({id:uid(),tid:'',gp:bl.gp,desc:o.l,und:o.u,qtd:'',fonte:'',bk:bid,out:k,preco:'',forn:'',obs:'',perda:0});save();render()}
function obqNtSave(key){clearTimeout(obqNtT);obqNtT=setTimeout(()=>{const b=obqCur(),e=document.getElementById('obqnt');if(b&&e){b.nt=b.nt||{};b.nt[key]=e.innerHTML;save()}},500)}
function obqNtClick(ev,et){const li=ev.target;if(li&&li.matches&&li.matches('ul.cl>li')&&ev.offsetX<24){li.classList.toggle('done');obqNtSave(et)}}
/* ---- cadastro de dados: medidas linha a linha (viga1, viga2, parede P01...)
   Cada grupo soma as linhas e o total alimenta o campo de medida do cálculo,
   igual aos memoriais da planilha. Guardado em bl.cad[chave]={linhas,manual}.
   manual=1: vale o valor digitado no cálculo, com aviso da diferença. ---- */
const OBQ_CAD={
viga:[{k:'comp',t:'Vigas / baldrames (comprimentos)',tipo:'m',ex:'VB01',u:'m'}],
estaca:[{k:'qtd',k2:'comp',k3:'dia',t:'Estacas (quantidade, profundidade e diâmetro)',tipo:'estaca',ex:'E01',u:'un'}],
radier:[{k:'area',t:'Áreas do radier',tipo:'m2',ex:'L01',u:'m²'},{k:'per',t:'Perímetro (espelho do radier)',tipo:'m',ex:'Trecho 1',u:'m'}],
argamassa:[{k:'area',t:'Áreas de assentamento',tipo:'m2',ex:'Trecho 1',u:'m²'}],
reboco:[{k:'aint',t:'Paredes / teto internos',tipo:'m2',ex:'P01 interna',u:'m²'},{k:'aext',t:'Paredes externas',tipo:'m2',ex:'P01 externa',u:'m²'},{k:'ateto',t:'Áreas do teto',tipo:'m2',ex:'Teto 1',u:'m²'}],
reboco_laje:[{k:'aint',t:'Áreas do teto',tipo:'m2',ex:'Teto 1',u:'m²'},{k:'aext',t:'Área externa do teto / beiral (parede externa fica no reboco das paredes)',tipo:'m2',ex:'Beiral 1',u:'m²'}],
graute:[{k:'compf',t:'Pontos / trechos de graute',tipo:'m',ex:'G01',u:'m'},{k:'compcinta',t:'Viga cinta (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'},{k:'compverga',t:'Vergas e contravergas (comprimentos)',tipo:'m',ex:'J01 verga',u:'m'},{k:'compb',t:'Barras (comprimentos com transpasse)',tipo:'m',ex:'Barra 1',u:'m'}],
alv_est:[{k:'area',t:'Paredes',tipo:'parede',ex:'P01',u:'m²'},
 {k:'vaos',t:'Vãos das aberturas',tipo:'vao',ex:'J01',u:'m²'},
 {k:'grautePontos',t:'Pontos de graute',tipo:'ponto',ex:'G01',u:'m'},
 {k:'canal',t:'Canaletas / viga cinta (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'},
 {k:'canalverga',t:'Canaletas de vergas e contravergas',tipo:'m',ex:'J01 verga',u:'m'},
 {k:'th6',t:'Treliça H6: vergas e contravergas (+30 cm)',tipo:'m',ex:'J01 verga',u:'m'},
 {k:'th8',t:'Treliça H8: viga cinta (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'},
 {k:'aimp',t:'Áreas a impermeabilizar',tipo:'m2',ex:'Fiadas / área molhada',u:'m²'},
 {k:'escalt',t:'Escoras de verga (alturas)',tipo:'m',ex:'Escora 1',u:'m',lc:'Altura (m)'},
 {k:'amarr',t:'Barra de amarração (comprimentos)',tipo:'m',ex:'Encontro 1',u:'m'}],
pedra:[{k:'comp',t:'Trechos do muro de pedra',tipo:'m',ex:'Trecho 1',u:'m'}],
aco_muro:[{k:'comp',t:'Trechos do muro',tipo:'m',ex:'Trecho 1',u:'m'}],
imp_muro:[{k:'comp',t:'Trechos do muro',tipo:'m',ex:'Trecho 1',u:'m'}],
concreto:[{k:'comp',t:'Trechos (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'}],
laje:[{k:'area',t:'Áreas da laje',tipo:'m2',ex:'Laje 1',u:'m²'}],
telhado:[{k:'area',t:'Águas do telhado (áreas)',tipo:'m2',ex:'Água 1',u:'m²'},
 {k:'cum',t:'Cumeeira (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'},
 {k:'calha',t:'Calhas (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'}],
prod:[{k:'area',t:'Áreas a pintar',tipo:'m2',ex:'Parede 1',u:'m²'}],
areaq:[{k:'area',k2:'vaos',t:'Áreas e vãos',tipo:'parede',ex:'Ambiente 1',u:'m²'}],
conc3d:[{k:'comp',t:'Trechos (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'}],
malha:[{k:'area',t:'Áreas da malha',tipo:'m2',ex:'Trecho 1',u:'m²'}],
barra_aco:[{k:'comp',t:'Trechos de barra (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'}],
trelica:[{k:'comp',t:'Trechos de treliça (metragens)',tipo:'m',ex:'Trecho 1',u:'m'}],
agregado:[{k:'vol',t:'Volumes do material',tipo:'vol',ex:'Trecho 1',u:'m³',lc:'Volume unit. (m³)'}],
formas_calc:[{k:'comp',t:'Trechos de forma (comprimentos)',tipo:'m',ex:'Trecho 1',u:'m'}]};
const obqCadDefs=bl=>OBQ_CAD[bl.tp]||[];
/* grupos que aparecem na pílula Cadastro de dados: na alvenaria só
   paredes, vãos e pontos de graute; graute, reboco das paredes e
   pintura interna/externa puxam daí e não cadastram de novo. Os
   grupos antigos continuam guardados em bl.cad, sem aparecer. */
/* acabamentos e area externa nao tem cadastro de dados (pedido em
   26/12/2026): as areas sao digitadas dentro de cada memorial.
   Vale pra etapa acab (mesmo renomeada) e pra etapa com esse nome;
   etapa criada por ela com outro nome (lavanderia, floreira) mantem
   o cadastro dos calculos personalizados. */
function obqEtapaSemCadastro(b,etId){if(etId==='acab')return true;
 const et=((b&&b.etapas)||[]).find(e=>e.id===etId);
 return !!et&&['acabamentos_e_area_externa','acabamentos','area_externa'].includes(obqSlug(et.nome))}
function obqBlSemCadastro(b,bl){if(!b||!bl||!Array.isArray(b.gp))return false;
 const g=b.gp.find(x=>x.id===bl.gp);return !!g&&obqEtapaSemCadastro(b,g.et)}
function obqCadDefsVisiveis(bl,b){if(obqBlSemCadastro(b,bl))return [];
 const defs=obqCadDefs(bl),nome=String(bl.nome||'').toLowerCase();
 if(bl.tp==='alv_est')return defs.filter(d=>['area','vaos','grautePontos'].includes(d.k));
 if(bl.tp==='imp_fiadas')return [];
 if(bl.custom)return defs;
 if(bl.tp==='graute')return [];
 if(bl.tp==='reboco_laje')return defs;
 /* reboco das paredes: interna/externa puxam das faces, só o teto
    cadastra aqui, linha a linha igual ao antigo memorial da laje */
 if(bl.tp==='reboco')return (bl.tid==='rb_laje'||obqNomeLaje(nome))?defs:defs.filter(d=>d.k==='ateto');
 if(bl.tp==='prod')return (['pi_int','pi_ext','pi_teto'].includes(bl.tid)||/pintura interna|pintura externa/.test(nome))?[]:defs;
 return defs}
/* título do grupo com o nome do próprio memorial (a chave interna não muda,
   então linhas já cadastradas continuam valendo) */
function obqCadTitulo(bl,def){const nome=String(bl.nome||'').trim(),baixo=nome.toLowerCase();
 if(bl.tp==='argamassa'){if(/contrapiso/.test(baixo))return 'Áreas do contrapiso';
  const resto=nome.replace(/^argamassa\s+(de\s+)?/i,'').trim();
  return resto?'Áreas de '+resto.charAt(0).toLowerCase()+resto.slice(1):def.t}
 if(bl.tp==='areaq')return nome?'Áreas e vãos de '+baixo:def.t;
 if(bl.tp==='prod')return nome?'Áreas de '+baixo:def.t;
 if((bl.tp==='reboco_laje'||bl.tp==='reboco')&&def.k==='aint'&&obqNomeLaje(baixo))return 'Áreas do teto';
 if(bl.tp==='viga')return nome?nome+' (comprimentos)':def.t;
 return def.t}
const obqCadG=(bl,k,criar)=>{bl.cad=bl.cad||{};if(criar&&!bl.cad[k])bl.cad[k]={linhas:[],manual:0};return bl.cad[k]||{linhas:[],manual:0}};
const obqCadQ=l=>{const q=obqPNum(l.qtd);return q>0?q:1};
function obqCadSub(def,l){const q=obqCadQ(l),c=obqPNum(l.comp),a=obqPNum(l.alt),v=obqPNum(l.vaos),ar=obqPNum(l.area);
 if(def.tipo==='m'||def.tipo==='vol'||def.tipo==='estaca'||def.tipo==='ponto')return q*(def.tipo==='ponto'?a:c);
 if(def.tipo==='vao')return q*(ar>0?ar:obqPNum(l.larg)*a);
 const bruta=ar>0?ar:c*a;
 if(def.tipo==='parede')return q*bruta;
 return q*Math.max(0,bruta-v)}
function obqCadTot(bl,def){const g=obqCadG(bl,def.k),ls=g.linhas||[];
 const tot=ls.reduce((s,l)=>s+obqCadSub(def,l),0);
 let tot2=0;
 if(def.tipo==='parede')tot2=ls.reduce((s,l)=>s+obqCadQ(l)*obqPNum(l.comp),0);
 if(def.tipo==='estaca'){const q=ls.reduce((s,l)=>s+obqCadQ(l),0),
  conc=ls.reduce((s,l)=>s+obqCadQ(l)*Math.PI*Math.pow(obqPNum(l.dia)/200,2)*obqPNum(l.comp),0),
  dias=[...new Set(ls.map(l=>obqPNum(l.dia)).filter(x=>x>0))];
  return {tot:q,tot2:q>0?tot/q:0,tot3:tot>0&&conc>0?Math.sqrt(conc/(Math.PI*tot))*200:(dias[0]||0),metros:tot,conc,dias,n:ls.length,manual:!!g.manual}}
 return {tot,tot2,n:ls.length,manual:!!g.manual}}
const obqCadAtivo=(bl,def)=>{const t=obqCadTot(bl,def);return t.n>0&&t.tot>0&&!t.manual};
function obqCadEff(b,bl,i,legado){
 /* compatível com chamada antiga sem orçamento */
 if(bl&&bl.tp===undefined&&i===undefined){i=bl;bl=b;b=null}
 /* acabamentos: sem cadastro e sem derivado, vale o campo manual.
    legado=1 so na migracao que congela o valor vigente no campo. */
 if(!legado&&obqBlSemCadastro(b,bl))return i;
 obqCadDefs(bl).forEach(def=>{if(!obqCadAtivo(bl,def))return;const t=obqCadTot(bl,def);
  /* grupo antigo continua alimentando quando o derivado da alvenaria
     não existe; quando existe e não é ajuste manual, ele sobrescreve
     logo abaixo */
  i[def.k]=t.tot;if(def.k2)i[def.k2]=t.tot2;if(def.k3&&t.tot3)i[def.k3]=t.tot3;
  if(def.tipo==='estaca')i.estacas=(obqCadG(bl,def.k).linhas||[]).map(l=>({qtd:obqCadQ(l),comp:obqPNum(l.comp),dia:obqPNum(l.dia)}));
  if(bl.tp==='graute'&&def.k==='compf')i.furos=0;
  if(bl.tp==='graute'&&def.k==='compb')i.nb=0});
 if(b){const d=OBQ_BT[bl.tp];
  (d?d.in:[]).forEach(f=>{if(f.h||f.s)return;const der=obqDerivado(b,bl,f.k,legado);
   if(der&&!der.manual)i[f.k]=der.valor});
  if(bl.tp==='graute'){const der=obqDerivado(b,bl,'compf',legado);if(der&&!der.manual)i.furos=0;
   const derB=obqDerivado(b,bl,'compb',legado);if(derB&&!derB.manual)i.nb=0}}
 return i}
const obqCadLinha=(nome,x)=>Object.assign({id:uid(),nome:nome||'',qtd:1,comp:'',alt:'',vaos:'',area:'',dia:'',larg:'',faces:'ext_int',paredeId:'',parede:'',verga:1,contra:1,canal:'',faceInt:'',faceExt:'',transp:''},x||{});
function obqCadAdd(bid,k){const b=obqCur(),bl=b&&b.bl[bid],def=bl&&obqCadDefs(bl).find(d=>d.k===k);if(!def||obqBlSemCadastro(b,bl))return;
 const g=obqCadG(bl,k,1),n=g.linhas.length+1;
 const nova=obqCadLinha(def.ex.replace(/\d+$/,String(n).padStart(2,'0')));
 if(def.tipo==='estaca'){const ult=g.linhas[g.linhas.length-1];
  nova.comp=ult&&Number(ult.comp)>0?Number(ult.comp):(Number(bl.i&&bl.i.comp)>0?Number(bl.i.comp):3.5);
  nova.dia=ult&&Number(ult.dia)>0?Number(ult.dia):(Number(bl.i&&bl.i.dia)>0?Number(bl.i.dia):25)}
 if(def.tipo==='parede'){const ult=g.linhas[g.linhas.length-1];
  nova.alt=ult&&Number(ult.alt)>0?Number(ult.alt):2.75;nova.faces=ult&&ult.faces?ult.faces:'ext_int'}
 if(def.tipo==='ponto'){const ult=g.linhas[g.linhas.length-1];
  nova.alt=ult&&Number(ult.alt)>0?Number(ult.alt):2.9;
  /* transpasse da linha nova nasce do padrão do memorial de graute */
  nova.transp=obqTranspPadrao(b)}
 g.linhas.push(nova);g.manual=0;save();render()}
function obqCadSet(bid,k,lid,f,v){const b=obqCur(),bl=b&&b.bl[bid],g=bl&&obqCadG(bl,k),l=g&&(g.linhas||[]).find(x=>x.id===lid);if(!l)return;
 /* verga/contraverga sempre 1 ou 0 (número), nunca '' nem texto:
    o Não é 0 e tem que persistir como 0 ao reabrir */
 l[f]=['nome','faces','paredeId','parede'].includes(f)?v
  :['verga','contra'].includes(f)?(Number(v)?1:0)
  :(v===''?'':obqPNum(v));save();render()}
function obqCadDel(bid,k,lid){const b=obqCur(),bl=b&&b.bl[bid],g=bl&&obqCadG(bl,k);if(!g)return;
 g.linhas=(g.linhas||[]).filter(x=>x.id!==lid);save();render()}
function obqCadDup(bid,k,lid){const b=obqCur(),bl=b&&b.bl[bid],g=bl&&obqCadG(bl,k),i=g?(g.linhas||[]).findIndex(x=>x.id===lid):-1;if(i<0)return;
 const c=JSON.parse(JSON.stringify(g.linhas[i]));c.id=uid();c.nome=(c.nome||'Linha')+' (cópia)';g.linhas.splice(i+1,0,c);save();render()}
function obqCadMove(bid,k,lid,d){const b=obqCur(),bl=b&&b.bl[bid],g=bl&&obqCadG(bl,k);if(!g)return;
 const i=(g.linhas||[]).findIndex(x=>x.id===lid),j=i+d;if(i<0||j<0||j>=g.linhas.length)return;
 [g.linhas[i],g.linhas[j]]=[g.linhas[j],g.linhas[i]];save();render()}
function obqCadManual(bid,k,on){const b=obqCur(),bl=b&&b.bl[bid];if(!bl)return;
 const g=obqCadG(bl,k,1);g.manual=on?1:0;save();render()}

/* ---- alvenaria: cadastro só com paredes, vãos e pontos de graute ----
   Paredes: comprimento, altura, quantidade e faces (externa+interna,
   2 internas, só interna ou só externa). Vãos: largura, altura,
   quantidade, parede a que pertence, verga e contraverga. Pontos de
   graute: quantidade, altura e transpasse por ponto. Todo o resto é derivado daí dentro dos
   memoriais: canaleta/H8 da viga cinta = soma dos comprimentos das
   paredes; H6 e canaletas de verga/contraverga = largura + 30 cm no
   total por trecho (planilha: =largura+0,3); faces internas/externas
   líquidas alimentam reboco, chapisco e pintura; impermeabilização
   das primeiras fiadas = comprimento das paredes com face interna x
   altura do bloco x fiadas x 2 faces + áreas molhadas (planilha:
   48,15 m de paredes térreas x 0,14 x 4 x 2 = 53,93 m² + 20,76 de
   áreas molhadas = 74,69 m²). Grupo antigo de cadastro dessas áreas
   fica guardado, sem aparecer, e o valor que já estava vira ajuste
   manual visível quando o derivado não reproduz o número dela. */
const OBQ_FACES={ext_int:[1,1,'Externa + interna'],int_int:[2,0,'2 faces internas'],int:[1,0,'Só interna'],ext:[0,1,'Só externa']};
const obqFacesDe=l=>OBQ_FACES[l&&l.faces]||OBQ_FACES.ext_int;
const obqAlvBl=b=>b&&b.bl?Object.values(b.bl).find(k=>k.tp==='alv_est'):null;
/* transpasse do graute linha a linha no cadastro de pontos: cada ponto
   tem o seu (padrão 0,80 m, igual à planilha) e as barras somam
   quantidade x (altura + transpasse) por linha. O campo transpasse do
   memorial de graute continua como padrão: linha nova nasce com ele e
   ponto antigo sem transpasse na linha ganha esse valor ao abrir, sem
   mudar o resultado. Transpasse 0 na linha vale 0, sem cair no padrão. */
const obqGrauteBl=b=>b&&b.bl?(Object.values(b.bl).find(k=>k.tp==='graute'&&!k.custom)||Object.values(b.bl).find(k=>k.tp==='graute')):null;
const obqTranspPadrao=b=>{const g=obqGrauteBl(b),v=Number(g&&g.i&&g.i.transp);return v>0?v:0.8};
const obqTranspDe=(l,padrao)=>(l&&l.transp!==''&&l.transp!=null)?obqPNum(l.transp):padrao;
function obqMigraTranspGraute(b){if(!b||!b.bl)return;
 const padrao=obqTranspPadrao(b);
 Object.values(b.bl).filter(k=>k.tp==='alv_est').forEach(alv=>{
  (obqCadG(alv,'grautePontos').linhas||[]).forEach(l=>{
   if(l.transp===''||l.transp==null)l.transp=padrao})})}
function obqAlvDados(b,alv){alv=alv||obqAlvBl(b);if(!alv)return null;
 const paredes=(obqCadG(alv,'area').linhas||[]),vaos=(obqCadG(alv,'vaos').linhas||[]),
  pontos=(obqCadG(alv,'grautePontos').linhas||[]);
 if(!paredes.length&&!vaos.length&&!pontos.length)return null;
 const vaoArea=l=>obqCadQ(l)*(obqPNum(l.area)>0?obqPNum(l.area):obqPNum(l.larg)*obqPNum(l.alt));
 const vaosTot=vaos.reduce((a,l)=>a+vaoArea(l),0);
 const th6=vaos.reduce((a,l)=>a+obqCadQ(l)*((Number(l.verga)?obqPNum(l.larg)+0.3:0)+(Number(l.contra)?obqPNum(l.larg)+0.3:0)),0);
 /* escoras de verga em eucalipto: soma das alturas dos vãos com
    verga marcada, altura x quantidade de cada vão (13,70 m nos
    números dela; unidades = soma / comprimento comercial) */
 const escalt=vaos.reduce((a,l)=>a+(Number(l.verga)?obqCadQ(l)*obqPNum(l.alt):0),0);
 let bruta=0,compParedes=0,canalCinta=0,faceInt=0,faceExt=0,compImp=0,vaosLigados=0;
 paredes.forEach(l=>{const q=obqCadQ(l),br=q*(obqPNum(l.area)>0?obqPNum(l.area):obqPNum(l.comp)*obqPNum(l.alt));
  const meus=vaos.filter(v=>(v.paredeId&&v.paredeId===l.id)||(!v.paredeId&&v.parede&&l.nome&&v.parede===l.nome))
   .reduce((a,v)=>a+vaoArea(v),0);
  vaosLigados+=meus;const liq=Math.max(0,br-meus),f=obqFacesDe(l);
  bruta+=br;compParedes+=q*obqPNum(l.comp);
  /* metragem de canaleta da linha: vazia vale o comprimento, 0 é o
     “não conta” da planilha e valor maior é a canaleta inclinada */
  canalCinta+=q*((l.canal!==''&&l.canal!=null)?obqPNum(l.canal):obqPNum(l.comp));
  /* face direta preenchida vale no lugar da conta (P09 da planilha:
     trechos com 2 faces internas e trecho externa+interna) */
  faceInt+=(l.faceInt!==''&&l.faceInt!=null)?q*obqPNum(l.faceInt):liq*f[0];
  faceExt+=(l.faceExt!==''&&l.faceExt!=null)?q*obqPNum(l.faceExt):liq*f[1];
  if(f[0]>0)compImp+=q*obqPNum(l.comp)});
 const vaosSolto=Math.max(0,vaosTot-vaosLigados);
 if(vaosSolto>0){if(faceInt>0)faceInt=Math.max(0,faceInt-vaosSolto);
  if(faceExt>0)faceExt=Math.max(0,faceExt-vaosSolto)}
 const ai=alv.i||{},altImp=(Number(ai.impaltbloco)>0?Number(ai.impaltbloco):14)/100,
  fiadas=Number(ai.impfiadas)>0?Number(ai.impfiadas):4;
 const transpPadrao=obqTranspPadrao(b);
 const pontosComp=pontos.reduce((a,l)=>a+obqCadQ(l)*obqPNum(l.alt),0),
  pontosQtd=pontos.reduce((a,l)=>a+obqCadQ(l),0),
  pontosBarras=pontos.reduce((a,l)=>a+obqCadQ(l)*(obqPNum(l.alt)+obqTranspDe(l,transpPadrao)),0);
 return {alv,paredes,vaos,pontos,bruta,vaosTot,liquida:Math.max(0,bruta-vaosTot),
  compParedes,canalCinta,faceInt,faceExt,th6,escalt,compImp,impFiadas:compImp*altImp*fiadas*2,
  imp:compImp*altImp*fiadas*2+(Number(ai.impmolhadas)||0),
  pontosComp,pontosQtd,pontosBarras,transpPadrao,
  temParedes:paredes.length>0,temVaos:vaos.length>0,temPontos:pontos.length>0}}
/* campo derivado de um memorial: valor que vem do cadastro da alvenaria,
   ou null quando o cadastro não tem linha pra derivar. O ajuste manual
   mora em bl.cad[campo].manual, igual aos grupos antigos. */
function obqDerivado(b,bl,campo,legado){if(!bl)return null;
 if(!legado&&obqBlSemCadastro(b,bl))return null;
 /* imp_fiadas puxa das paredes mesmo sendo personalizado, mas só na
    mesma subetapa da alvenaria: em outra etapa (lavanderia, floreira)
    o comprimento é digitado no memorial, sem herdar a casa inteira */
 const alvImp=bl.tp==='imp_fiadas'&&b&&b.bl
  ?Object.values(b.bl).find(z=>z.tp==='alv_est'&&z.gp===bl.gp):null;
 const D=bl.tp==='alv_est'?obqAlvDados(b,bl)
  :bl.tp==='imp_fiadas'?(alvImp?obqAlvDados(b,alvImp):null)
  :(bl.custom?null:obqAlvDados(b));
 /* pintura de teto puxa a area de teto do memorial de reboco,
    sem digitar de novo (ajuste manual preserva) */
 if(bl.tp==='prod'&&!bl.custom&&bl.tid==='pi_teto'&&campo==='area'){
  const rb=Object.values(b.bl||{}).find(z=>z.tp==='reboco'&&!z.custom&&z.tid!=='rb_laje'&&!obqNomeLaje(z.nome));
  if(rb){const defT=obqCadDefs(rb).find(x=>x.k==='ateto');
   const teto=defT&&obqCadAtivo(rb,defT)?obqCadTot(rb,defT).tot:(Number(rb.i&&rb.i.ateto)||0);
   if(teto>0)return {valor:teto,manual:!!obqCadG(bl,campo).manual}}
  return null}
 /* argamassa de assentamento da contencao: area deriva do muro
    (comprimento x altura da pedra), igual aos outros memoriais dele */
 if(bl.tp==='argamassa'&&campo==='area'&&(bl.tid==='ct_arg'||/conten|assentamento da conten/.test(String(bl.nome||'').toLowerCase()))){
  const pedra=Object.values(b.bl||{}).find(z=>z.tp==='pedra'&&z.gp===bl.gp);
  if(pedra){const mc=obqMuroCompCad(b,pedra),comp=mc>0?mc:(Number(pedra.i&&pedra.i.comp)||0),
   alt=Number(pedra.i&&pedra.i.alt)>0?Number(pedra.i.alt):1.1;
   if(comp>0)return {valor:comp*alt,manual:!!obqCadG(bl,campo).manual}}
  return null}
 if(!D)return null;
 const ehRebocoParedes=bl.tp==='reboco'&&bl.tid!=='rb_laje'&&!obqNomeLaje(bl.nome);
 const ehPintInt=bl.tp==='prod'&&(bl.tid==='pi_int'||/pintura interna/.test(String(bl.nome||'').toLowerCase()));
 const ehPintExt=bl.tp==='prod'&&(bl.tid==='pi_ext'||/pintura externa/.test(String(bl.nome||'').toLowerCase()));
 let v=null;
 if(bl.tp==='alv_est'){
  if(campo==='area'&&D.temParedes&&D.bruta>0)v=D.bruta;
  else if(campo==='vaos'&&D.temVaos)v=D.vaosTot;
  else if((campo==='canal'||campo==='th8')&&D.temParedes)v=D.canalCinta;
  else if((campo==='canalverga'||campo==='th6')&&D.temVaos)v=D.th6;
  else if(campo==='escalt'&&D.temVaos)v=D.escalt;
  else if(campo==='aimp'&&D.temParedes)v=D.imp}
 else if(bl.tp==='graute'){
  if(campo==='compf'&&D.temPontos)v=D.pontosComp;
  else if(campo==='compb'&&D.temPontos){const padrao=Number(bl.i&&bl.i.transp)>0?Number(bl.i.transp):0.8;
   v=D.pontos.reduce((a,l)=>a+obqCadQ(l)*(obqPNum(l.alt)+obqTranspDe(l,padrao)),0)}
  else if(campo==='compcinta'&&D.temParedes)v=D.canalCinta;
  else if(campo==='compverga'&&D.temVaos)v=D.th6}
 else if(bl.tp==='imp_fiadas'){
  if(D.temParedes&&campo==='comp')v=D.compImp;
  else if(D.temParedes&&campo==='area'){const i=bl.i||{},
   comp=obqCadG(bl,'comp').manual?(Number(i.comp)||0):D.compImp;
   v=comp*((Number(i.altbloco)>0?Number(i.altbloco):14)/100)
    *(Number(i.fiadas)>0?Number(i.fiadas):4)
    *(Number(i.faces)>0?Number(i.faces):2)+(Number(i.molhadas)||0)}}
 else if(ehRebocoParedes||ehPintInt||ehPintExt){
  if(!D.temParedes)v=null;
  else if(campo==='aint'||(ehPintInt&&campo==='area'))v=D.faceInt;
  else if(campo==='aext'||(ehPintExt&&campo==='area'))v=D.faceExt}
 if(v==null)return null;
 return {valor:v,manual:!!obqCadG(bl,campo).manual}}
function obqCampoDerivavel(bl,campo,b){if(!bl)return false;
 if(obqBlSemCadastro(b,bl))return false;
 const nome=String(bl.nome||'').toLowerCase();
 if(bl.tp==='alv_est')return ['area','vaos','canal','canalverga','th6','th8','aimp','escalt'].includes(campo);
 if(bl.tp==='imp_fiadas')return ['comp','area'].includes(campo);
 if(bl.custom)return false;
 if(bl.tp==='graute')return ['compf','compb','compcinta','compverga'].includes(campo);
 if(bl.tp==='reboco'&&bl.tid!=='rb_laje'&&!obqNomeLaje(nome))return ['aint','aext'].includes(campo);
 if(bl.tp==='prod'&&(bl.tid==='pi_int'||bl.tid==='pi_ext'||bl.tid==='pi_teto'||/pintura interna|pintura externa/.test(nome)))
  return campo==='area';
 if(bl.tp==='argamassa'&&(bl.tid==='ct_arg'||/conten|assentamento da conten/.test(nome)))return campo==='area';
 return false}
/* migração uma vez: vão que estava dentro da linha da parede vira linha
   do grupo de vãos, sem perder o número; valor já existente que o
   derivado não reproduz (canaletas 107,15 m, impermeabilizante
   74,69 m², reboco e pintura pelas faces da planilha) vira ajuste
   manual visível, com o valor guardado no campo, em vez de mudar em
   silêncio. Depois disso, editar o campo derivado também vira manual
   e o botão usar cadastro volta pro derivado. */
function obqMigraAlvenaria(b){if(!b||!b.bl)return;b.mig26c=b.mig26c||{};
 if(b.mig26c.alvFaces26)return;b.mig26c.alvFaces26=1;
 const alv=obqAlvBl(b);if(!alv)return;
 const gP=obqCadG(alv,'area',1),gV=obqCadG(alv,'vaos',1);
 gP.linhas=gP.linhas||[];gV.linhas=gV.linhas||[];
 const vaosAntigos=gP.linhas.reduce((a,l)=>a+obqCadQ(l)*obqPNum(l.vaos),0);
 if(vaosAntigos>0&&!gV.linhas.length){
  gV.linhas.push({id:uid(),nome:'Vãos atuais',qtd:1,larg:'',alt:'',area:Math.round(vaosAntigos*100)/100,paredeId:'',parede:'',verga:0,contra:0,comp:'',vaos:'',dia:''});
  gP.linhas.forEach(l=>{l.vaos=''})}
 Object.values(b.bl).forEach(bl=>{const d=OBQ_BT[bl.tp];if(!d)return;
  d.in.forEach(f=>{if(f.h||f.s)return;const der=obqDerivado(b,bl,f.k);if(!der)return;
   const def=obqCadDefs(bl).find(x=>x.k===f.k);
   const atual=def&&obqCadAtivo(bl,def)?obqCadTot(bl,def).tot:(Number(bl.i&&bl.i[f.k])||0);
   if(atual>0&&Math.abs(atual-der.valor)>0.005){
    bl.i=bl.i||{};bl.i[f.k]=atual;obqCadG(bl,f.k,1).manual=1}})})}

/* acabamentos sem cadastro (pedido em 26/12/2026): o valor que
   estava valendo em cada memorial da etapa (total do cadastro linha
   a linha, face interna/externa da alvenaria na pintura branca,
   area de teto do reboco na pintura de teto) congela no campo
   manual do proprio memorial e o cadastro sai, sem mudar total.
   Roda toda abertura, idempotente: memorial movido pra acabamentos
   depois tambem congela; sem cadastro nem derivado, nada muda. */
function obqMigraAcabSemCadastro(b){if(!b||!b.bl||!Array.isArray(b.gp))return;
 Object.values(b.bl).forEach(bl=>{
  /* fora de acabamentos a marca sai: se voltar pra etapa, congela
     de novo o valor que estiver valendo la */
  if(!obqBlSemCadastro(b,bl)){delete bl.semCad26;return}
  /* uma vez por memorial: depois de congelado, editar parede ou
     teto na superestrutura nao muda mais a area manual daqui */
  if(bl.semCad26){delete bl.cad;return}
  bl.semCad26=1;
  const d=OBQ_BT[bl.tp];if(!d)return;
  const eff=obqCadEff(b,bl,obqInp(d,bl.i),1);
  const mc=obqMuroCompCad(b,bl);
  bl.i=bl.i||{};
  const congela=k=>{if(eff[k]!=null&&Number(eff[k])!==(Number(bl.i[k])||0))
   bl.i[k]=Math.round(Number(eff[k])*10000)/10000};
  obqCadDefs(bl).forEach(def=>{if(!obqCadAtivo(bl,def))return;
   congela(def.k);if(def.k2)congela(def.k2);if(def.k3)congela(def.k3);
   if(def.tipo==='estaca'&&Array.isArray(eff.estacas))bl.i.estacas=eff.estacas});
  d.in.forEach(f=>{if(f.h||f.s)return;
   const der=obqDerivado(b,bl,f.k,1);
   if(der&&!der.manual)congela(f.k)});
  if(bl.tp==='graute'){congela('furos');congela('nb')}
  if(mc>0&&!(Number(bl.i.comp)>0))bl.i.comp=Math.round(mc*10000)/10000;
  delete bl.cad})}

/* ---- importação das paredes da planilha dela (26/12/2026) ----
   Tabela ÁREAS DE PAREDES do Memorial Alvenaria, P01 a P12, com os
   vãos da mesma tabela e verga/contraverga da seção 3.1 Treliça H6
   da planilha (porta só verga, janela verga e contraverga). Entra
   uma vez só, e só no orçamento que já tem os números dela (área
   bruta perto de 179,90 ou canaletas perto de 107,15), quando o
   cadastro de paredes está vazio ou só com a linha do total
   migrado. Orçamento novo e cadastro já detalhado por ela não são
   tocados. Depois ela edita ou exclui linha a linha. Sem botão
   nem texto na tela: era só pra ela não preencher na mão.
   Totais exatos da tabela: bruta 179,86 m², vãos 24,14 m², líquida
   155,72 m², canaleta da viga cinta 89,18 m, faces internas
   131,10 m² e externas 131,80 m². Os 107,15 m que estavam no
   campo canaletas eram o total com vergas arredondado (90 + 17,15
   da planilha), então esse campo continua ajuste manual visível,
   sem somar a canaleta de verga por cima. Campo que o derivado
   reproduz (diferença de arredondamento) passa a vir do cadastro;
   campo diferente continua manual com o valor que já estava. */
const OBQ_PAREDES_PLANILHA=[
 /* nome, comprimento, altura, faces, canaleta ('' = comprimento, 0 = não conta), face interna direta, face externa direta */
 ['P01 - janela banho',1.65,2.75,'ext_int',''],
 ['P01 - caixa dagua',1.65,2,'ext',''],
 ['P02 - janela quarto',3.2,2.75,'ext_int',''],
 ['P02 - acima laje',3.2,0.48,'ext',3.3409],
 ['P03 - porta banho',1.65,2.75,'int_int',''],
 ['P03 - caixa dagua',1.65,2,'ext',''],
 ['P04',3.2,2.75,'int_int',''],
 ['P05',2.65,2.75,'ext_int',''],
 ['P05 - acima laje',2.65,0.4,'ext',2.7681],
 ['P06',3.2,2.75,'ext_int',''],
 ['P06 - acima laje',2.2,0.8,'ext',''],
 ['P06 - acima laje',4,1.77,'ext',''],
 ['P07',4.95,2.75,'ext_int',''],
 ['P07 - acima laje',4,0.6,'ext',''],
 ['P07 - acima laje',0.96,0.15,'ext',1.0058],
 ['P08 - janela escri',6.35,2.75,'ext_int',''],
 ['P08 - acima laje',2.65,0.4,'ext',2.7681],
 ['P09 - quartos/entrada',10.65,2.75,'ext_int','',33.73,10.725],
 ['P09 - acima laje',3.9,0.6,'ext',0],
 ['P09 - acima laje',3.9,0.585,'ext',4.0717],
 ['P09 - caixa dagua',2.8,2,'ext',''],
 ['P10',2.95,2.75,'ext_int',''],
 ['P10 - caixa dagua',2.95,2,'ext',''],
 ['P11 - sala',6.7,2.75,'ext_int',''],
 ['P11 - acima laje',3.9,0.6,'ext',0],
 ['P11 - acima laje',3.9,0.585,'ext',4.0717],
 ['P12',1,2.75,'ext_int',''],
 ['P12 - acima laje',3.75,1.35,'ext','']];
const OBQ_VAOS_PLANILHA=[
 /* nome, parede, quantidade, largura, altura, verga, contraverga */
 ['Janela banho','P01 - janela banho',1,0.8,0.6,1,1],
 ['Janela quarto','P02 - janela quarto',1,1.5,1.2,1,1],
 ['Porta banho','P03 - porta banho',1,0.7,2.1,1,0],
 ['Janela escritório','P08 - janela escri',1,1.5,1.2,1,1],
 ['Porta quartos','P09 - quartos/entrada',2,0.8,2.1,1,0],
 ['Porta entrada','P09 - quartos/entrada',1,1.5,2.1,1,0],
 ['Vão da sala','P11 - sala',1,5.25,2.3,1,0]];
function obqImportaParedes(b,forcar){if(!b||!b.bl)return false;
 b.mig26c=b.mig26c||{};
 const alv=obqAlvBl(b);if(!alv||alv.custom)return false;
 const gP=obqCadG(alv,'area',1),gV=obqCadG(alv,'vaos',1);
 gP.linhas=gP.linhas||[];gV.linhas=gV.linhas||[];
 if(!forcar){
  if(b.mig26c.paredesPlanilha26)return false;
  const totalMigrado=gP.linhas.length===1&&!(obqPNum(gP.linhas[0].comp)>0);
  if(gP.linhas.length&&!totalMigrado){b.mig26c.paredesPlanilha26=1;return false}
  if(gV.linhas.length>1||(gV.linhas.length===1&&gV.linhas[0].nome!=='Vãos atuais')){
   b.mig26c.paredesPlanilha26=1;return false}
  /* só no orçamento dela: número atual perto dos totais da tabela */
  const i=obqCadEff(b,alv,obqInp(OBQ_BT.alv_est,alv.i));
  const perto=(v,alvo)=>Math.abs((Number(v)||0)-alvo)<0.6;
  if(!(perto(i.area,179.9)||perto(i.canal,107.15)||perto(gP.linhas[0]&&obqPNum(gP.linhas[0].area),179.9)))
   return false}
 /* valor que está valendo hoje em cada campo derivado, pra não
    mudar número em silêncio depois da importação */
 const antes={};
 Object.values(b.bl).forEach(bl=>{const d=OBQ_BT[bl.tp];if(!d||bl.custom)return;
  const eff=obqCadEff(b,bl,obqInp(d,bl.i));
  d.in.forEach(f=>{if(!f.h&&!f.s&&obqCampoDerivavel(bl,f.k))
   antes[bl.id+':'+f.k]=Number(eff[f.k])||0})});
 gP.linhas=OBQ_PAREDES_PLANILHA.map(r=>obqCadLinha(r[0],
  {comp:r[1],alt:r[2],faces:r[3],canal:r[4]==null?'':r[4],
   faceInt:r[5]==null?'':r[5],faceExt:r[6]==null?'':r[6]}));
 const porNome={};gP.linhas.forEach(l=>{if(!porNome[l.nome])porNome[l.nome]=l.id});
 gV.linhas=OBQ_VAOS_PLANILHA.map(r=>obqCadLinha(r[0],
  {paredeId:porNome[r[1]]||'',parede:r[1],qtd:r[2],larg:r[3],alt:r[4],verga:r[5],contra:r[6]}));
 /* áreas molhadas da planilha, só se o campo estiver vazio: com
    elas o impermeabilizante derivado fecha nos 74,69 m² dela */
 alv.i=alv.i||{};
 if(!(Number(alv.i.impmolhadas)>0))alv.i.impmolhadas=20.7625;
 let canalManual=false;
 Object.values(b.bl).forEach(bl=>{const d=OBQ_BT[bl.tp];if(!d||bl.custom)return;
  d.in.forEach(f=>{if(f.h||f.s||!obqCampoDerivavel(bl,f.k))return;
   const der=obqDerivado(b,bl,f.k);if(!der)return;
   const cur=antes[bl.id+':'+f.k]||0;
   if(cur>0&&Math.abs(cur-der.valor)>0.055){
    bl.i=bl.i||{};bl.i[f.k]=cur;obqCadG(bl,f.k,1).manual=1;
    if(bl===alv&&f.k==='canal')canalManual=true}
   else{obqCadG(bl,f.k,1).manual=0;
    if(cur>0){bl.i=bl.i||{};bl.i[f.k]=Math.round(der.valor*100)/100}}})});
 /* canaletas manuais já eram o total com vergas: não somar a
    canaleta de verga derivada por cima enquanto ela não decidir */
 if(canalManual&&!(antes[alv.id+':canalverga']>0)){
  alv.i.canalverga=0;obqCadG(alv,'canalverga',1).manual=1}
 b.mig26c.paredesPlanilha26=1;
 return true}
function obqCadGrupo(b,bl,def){const g=obqCadG(bl,def.k),ls=g.linhas||[],t=obqCadTot(bl,def);
 const d=OBQ_BT[bl.tp],campo=(d.in.find(f=>f.k===def.k)||{}).l||def.k;
 const i=obqInp(d,bl.i),mc=def.k==='comp'?obqMuroCompCad(b,bl):0,usado=obqCadAtivo(bl,def)?t.tot:(mc>0?mc:(Number(i[def.k])||0));
 const inp=(l,f,w,v)=>`<input type="number" step="any" min="0" class="ci" style="width:${w}px" value="${obqV(v===undefined?l[f]:v)}" onchange="obqCadSet('${bl.id}','${def.k}','${l.id}','${f}',this.value)" aria-label="${f}">`;
 /* o valor atual NÃO pode passar por ||'': o Não de verga/contraverga
    é 0, e 0||'' vira '', nenhuma opção ficava selected e o navegador
    mostrava a primeira (Sim), parecendo que o Não não pegava.
    Verga/contraverga normaliza pra 1/0 (aceita 0/1, "0"/"1" e
    true/false já salvos; vazio vale 0, igual ao derivado) e faces
    vazia vale ext_int, igual ao cálculo das faces. */
 const sel=(l,f,opts,w)=>{const bruto=l[f],
   atual=['verga','contra'].includes(f)?(Number(bruto)?1:0)
    :f==='faces'?(OBQ_FACES[bruto]?bruto:'ext_int')
    :(bruto==null?'':bruto);
  return `<select class="ci" style="width:${w}px" onchange="obqCadSet('${bl.id}','${def.k}','${l.id}','${f}',this.value)" aria-label="${f}">${opts.map(([v,t])=>`<option value="${esc(v)}"${String(atual)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`};
 const D=bl.tp==='alv_est'?obqAlvDados(b,bl):null;
 const paredesOpts=[['','Sem parede']].concat((D?D.paredes:[]).map(x=>[x.id,x.nome||'Parede']));
 const cols=(def.tipo==='m'||def.tipo==='vol')?`<th class="num">Qtd.</th><th class="num">${esc(def.lc||'Comp. unit. (m)')}</th>`
  :def.tipo==='estaca'?'<th class="num">Qtd. de estacas</th><th class="num">Profundidade (m)</th><th class="num">Diâmetro (cm)</th>'
  :def.tipo==='parede'?'<th class="num">Qtd.</th><th class="num">Comprimento (m)</th><th class="num">Altura (m)</th><th class="num">Área direta (m², opcional)</th><th>Faces</th><th class="num">Canaleta (m, vazio = comprimento)</th><th class="num">Face interna direta (m², opcional)</th><th class="num">Face externa direta (m², opcional)</th>'
  :def.tipo==='vao'?'<th class="num">Qtd.</th><th class="num">Largura (m)</th><th class="num">Altura (m)</th><th class="num">Área direta (m², opcional)</th><th>Parede</th><th>Verga</th><th>Contraverga</th>'
  :def.tipo==='ponto'?'<th class="num">Qtd. de pontos</th><th class="num">Altura (m)</th><th class="num">Transpasse por ponto (m)</th>'
  :'<th class="num">Qtd.</th><th class="num">Comprimento (m)</th><th class="num">Altura / largura (m)</th><th class="num">Área direta (m², opcional)</th><th class="num">Vãos (m²)</th>';
 const cells=l=>def.tipo==='estaca'
  ?`<td class="num">${inp(l,'qtd',64)}</td><td class="num">${inp(l,'comp',96)}</td><td class="num">${inp(l,'dia',96)}</td>`
  :def.tipo==='parede'
  ?`<td class="num">${inp(l,'qtd',64)}</td><td class="num">${inp(l,'comp',96)}</td><td class="num">${inp(l,'alt',96)}</td><td class="num">${inp(l,'area',110)}</td><td>${sel(l,'faces',Object.entries(OBQ_FACES).map(([v,f])=>[v,f[2]]),170)}</td><td class="num">${inp(l,'canal',96)}</td><td class="num">${inp(l,'faceInt',110)}</td><td class="num">${inp(l,'faceExt',110)}</td>`
  :def.tipo==='vao'
  ?`<td class="num">${inp(l,'qtd',64)}</td><td class="num">${inp(l,'larg',96)}</td><td class="num">${inp(l,'alt',96)}</td><td class="num">${inp(l,'area',110)}</td><td>${sel(l,'paredeId',paredesOpts,150)}</td><td>${sel(l,'verga',[[1,'Sim'],[0,'Não']],80)}</td><td>${sel(l,'contra',[[1,'Sim'],[0,'Não']],80)}</td>`
  :def.tipo==='ponto'
  ?`<td class="num">${inp(l,'qtd',80)}</td><td class="num">${inp(l,'alt',96)}</td><td class="num">${inp(l,'transp',96,obqTranspDe(l,D?D.transpPadrao:0.8))}</td>`
  :(def.tipo==='m'||def.tipo==='vol')
  ?`<td class="num">${inp(l,'qtd',64)}</td><td class="num">${inp(l,'comp',96)}</td>`
  :`<td class="num">${inp(l,'qtd',64)}</td><td class="num">${inp(l,'comp',96)}</td><td class="num">${inp(l,'alt',96)}</td><td class="num">${inp(l,'area',110)}</td><td class="num">${inp(l,'vaos',84)}</td>`;
 const subHtml=l=>def.tipo==='ponto'
  ?`<b>${obqF(obqCadSub(def,l))} m</b><br><small class="mu">barras ${obqF(obqCadQ(l)*(obqPNum(l.alt)+obqTranspDe(l,D?D.transpPadrao:0.8)))} m</small>`
  :`<b>${obqF(obqCadSub(def,l))} ${def.tipo==='estaca'?'m':esc(def.u)}</b>`;
 const rows=ls.map(l=>`<tr><td><input class="ci" style="width:100%;min-width:150px" value="${esc(l.nome)}" onchange="obqCadSet('${bl.id}','${def.k}','${l.id}','nome',this.value)" aria-label="Nome da linha"></td>${cells(l)}<td class="num">${subHtml(l)}</td><td style="white-space:nowrap"><button class="x" title="Subir linha" onclick="obqCadMove('${bl.id}','${def.k}','${l.id}',-1)">↑</button><button class="x" title="Descer linha" onclick="obqCadMove('${bl.id}','${def.k}','${l.id}',1)">↓</button><button class="x" title="Duplicar linha" onclick="obqCadDup('${bl.id}','${def.k}','${l.id}')">⧉</button><button class="x" title="Excluir linha" onclick="obqCadDel('${bl.id}','${def.k}','${l.id}')">×</button></td></tr>`).join('');
 const totTxt=def.tipo==='estaca'
  ?`Total: <b>${obqF(t.tot)} estacas</b>, profundidade média <b>${obqF(t.tot2)} m</b>${t.dias&&t.dias.length===1?', diâmetro <b>'+obqF(t.dias[0])+' cm</b>':t.dias&&t.dias.length>1?', diâmetros <b>'+t.dias.map(obqF).join(' / ')+' cm</b>':''} (${obqF(t.metros)} m de escavação, ${obqF(t.conc)} m³ de concreto sem perda)`
  :def.tipo==='parede'&&D
  ?`Total: <b>${obqF(D.bruta)} m² brutos</b>, vãos <b>${obqF(D.vaosTot)} m²</b>, líquida <b>${obqF(D.liquida)} m²</b> · comprimento das paredes <b>${obqF(D.compParedes)} m</b> · canaleta e H8 da viga cinta <b>${obqF(D.canalCinta)} m</b> · faces internas <b>${obqF(D.faceInt)} m²</b> · faces externas <b>${obqF(D.faceExt)} m²</b>`
  :def.tipo==='vao'&&D
  ?`Total: <b>${obqF(D.vaosTot)} m² de vãos</b> · vergas e contravergas <b>${obqF(D.th6)} m</b> (largura + 30 cm por trecho, treliça H6 e canaletas) · escoras de verga <b>${obqF(D.escalt)} m</b> (soma das alturas dos vãos com verga)`
  :def.tipo==='ponto'&&D
  ?`Total: <b>${obqF(D.pontosQtd)} pontos</b>, <b>${obqF(D.pontosComp)} m</b> de furos de graute, <b>${obqF(D.pontosBarras)} m</b> de barras com transpasse`
  :`Total do grupo: <b>${obqF(t.tot)} ${esc(def.u)}</b>`;
 const estado=!ls.length
  ?(mc>0&&!obqCadAtivo(bl,def)
   ?`<span class="mu">Sem linhas aqui: vale o cadastro de trechos do outro memorial do muro (${obqF(mc)} ${esc(def.u)}).</span>`
   :def.tipo==='parede'?'<span class="mu">Sem paredes: vale o valor digitado no cálculo. Cadastra parede por parede com as faces pra reboco, pintura, canaletas e impermeabilização puxarem daqui.</span>'
   :def.tipo==='vao'?'<span class="mu">Sem vãos: vale o valor digitado no cálculo. Cadastra porta e janela com largura e altura pra verga e contraverga saírem daqui.</span>'
   :def.tipo==='ponto'?'<span class="mu">Sem pontos: vale o valor digitado no cálculo de graute.</span>'
   :`<span class="mu">Sem linhas: vale o valor digitado no cálculo (${obqF(usado)} ${esc(def.u)}).</span>`)
  :t.manual&&(def.tipo==='parede'||def.tipo==='vao')
  ?`<span class="late">Ajuste manual ativo no campo “${esc(campo)}”: o cálculo usa ${obqF(usado)} ${esc(def.u)}, diferente do cadastro (${obqF(t.tot)} ${esc(def.u)}).</span> <button class="lnk" onclick="obqCadManual('${bl.id}','${def.k}',0)">Voltar a usar o total do cadastro</button>`
  :t.manual
  ?`<span class="late">Ajuste manual ativo: o cálculo usa ${obqF(usado)} ${esc(def.u)}, diferente do cadastro (${obqF(t.tot)} ${esc(def.u)}).</span> <button class="lnk" onclick="obqCadManual('${bl.id}','${def.k}',0)">Voltar a usar o total do cadastro</button>`
  :def.tipo==='parede'?'<span class="pill">alimenta os cálculos</span> <span class="mu">alvenaria, canaleta/H8 da viga cinta, faces pra reboco e pintura e primeiras fiadas</span>'
  :def.tipo==='vao'?'<span class="pill">alimenta os cálculos</span> <span class="mu">área de vãos, treliça H6, canaletas de verga/contraverga e escoras de verga (soma das alturas com verga)</span>'
  :def.tipo==='ponto'?'<span class="pill">alimenta o cálculo</span> <span class="mu">furos e barras do graute, transpasse linha a linha nesta tabela</span>'
  :`<span class="pill">alimenta o cálculo</span> <span class="mu">campo “${esc(campo)}” de ${esc(bl.nome)}</span>`;
 const resumo=ls.length?totTxt.replace(/<\/?b>/g,''):'sem linhas ainda';
 const ck='cad:'+bl.id+':'+def.k;
 return `<details${obqOpen[ck]?' open':''}><summary onclick="obqOpen['${ck}']=!this.parentNode.open">${esc(obqCadTitulo(bl,def))} <span class="mu">${resumo}</span>${t.manual?' <span class="late">ajuste manual ativo</span>':ls.length?' <span class="pill">alimenta o cálculo</span>':''}</summary>
 <div class="tw"><table style="min-width:640px"><tr><th>Identificação</th>${cols}<th class="num">Subtotal</th><th></th></tr>${rows||'<tr><td colspan="8" class="mu">Nenhuma linha cadastrada ainda. Adicione uma linha por parede, viga ou trecho, igual ao memorial da planilha.</td></tr>'}<tr><td colspan="8">${totTxt} &nbsp; ${estado}</td></tr></table></div>
 <div class="tools"><button class="btn ghost" onclick="obqCadAdd('${bl.id}','${def.k}')">+ Adicionar linha</button></div></details>`}
/* ---- telas ---- */

/* ---- resumo de argamassas pra consultar na obra (pedido 26/12/2026) ----
   Só leitura dos cálculos que já existem: nenhum total de compra muda.
   Cada argamassa vira uma entrada com volume em m³, nº de betonadas e
   o traço por betonada em linguagem de obra, na regra da engenheira:
   parte de cimento = 1 saco de 50 kg, parte de cal = 1 saco de 20 kg,
   parte de areia/brita/água = 1 balde de 18 L. O volume sai da mesma
   conta do memorial (área x espessura, área x rendimento, comprimento
   do furo x área do furo...), com a mesma margem, então as betonadas
   batem com os sacos de cimento que o memorial já mostra. */
const obqNumCurto=n=>{const v=Math.round(Number(n||0)*100)/100;return Number.isInteger(v)?String(v):obqF(v)};
const OBQ_ARG_MAT={
 cim:{coef:0.036,por:q=>obqNumCurto(q)+(q===1?' saco':' sacos')+' de cimento',tot:v=>obqF(v)+' sacos de cimento'},
 cal:{coef:0.036,por:q=>obqNumCurto(q)+(q===1?' saco':' sacos')+' de cal',tot:v=>obqF(v)+' sacos de cal'},
 afina:{coef:0.018,por:q=>obqNumCurto(q)+(q===1?' balde':' baldes')+' de areia fina',tot:(v,b)=>obqF(v)+' m³ de areia fina ('+obqF(b)+' baldes)'},
 amedia:{coef:0.018,por:q=>obqNumCurto(q)+(q===1?' balde':' baldes')+' de areia média',tot:(v,b)=>obqF(v)+' m³ de areia média ('+obqF(b)+' baldes)'},
 agrossa:{coef:0.018,por:q=>obqNumCurto(q)+(q===1?' balde':' baldes')+' de areia grossa',tot:(v,b)=>obqF(v)+' m³ de areia grossa ('+obqF(b)+' baldes)'},
 brita0:{coef:0.018,por:q=>obqNumCurto(q)+(q===1?' balde':' baldes')+' de brita 0',tot:(v,b)=>obqF(v)+' m³ de brita 0 ('+obqF(b)+' baldes)'},
 agua:{coef:0.018,por:q=>obqNumCurto(q)+(q===1?' balde':' baldes')+' de água',tot:(v,b)=>obqF(b)+' baldes de água'}};
function obqArgEntry(nome,vol,partes,origem){
 const ps=(partes||[]).filter(x=>Number(x[1])>0).map(x=>({mat:x[0],q:Number(x[1])}));
 const tot=ps.reduce((a,x)=>a+OBQ_ARG_MAT[x.mat].coef*x.q,0);
 const bet=vol>0&&tot>0?vol/tot:0,mats={};
 ps.forEach(x=>{const baldes=x.q*bet;mats[x.mat]=(mats[x.mat]||0)+(x.mat==='cim'||x.mat==='cal'?baldes:OBQ_ARG_MAT[x.mat].coef*baldes)});
 return {nome,vol:vol||0,bet,origem:origem||'',mats,
  tracoTxt:ps.length?ps.map(x=>OBQ_ARG_MAT[x.mat].por(x.q)).join(' + '):'traço zerado no memorial',
  matTxt:ps.map(x=>OBQ_ARG_MAT[x.mat].tot(mats[x.mat],x.q*bet)).join(' · ')};
}
/* argamassas de um memorial: reboco se separa em interno (paredes +
   teto), externo e chapisco externo; graute em pontos, viga cinta e
   vergas; alvenaria entra só a argamassa de assentamento dela. */
function obqArgDoBloco(b,k,g){
 const d=OBQ_BT[k.tp];if(!d||!['argamassa','reboco','reboco_laje','graute','alv_est'].includes(k.tp))return [];
 const i=obqCadEff(b,k,obqInp(d,k.i)),out=[];
 const add=(nome,vol,partes,origem)=>{if(vol>0)out.push(Object.assign(obqArgEntry(nome,vol,partes,origem),
  {et:g.et,gpNome:g.nome,memNome:k.nome}))};
 if(k.tp==='argamassa'){
  const v0=i.vol>0?i.vol:(i.rend>0?i.area*i.rend:i.area*i.esp/100);
  add(k.nome,obqMg(v0,i.marg),[['cim',i.tcim],['cal',i.tcal],[obqAreiaK(i.tipo),i.tare]],
   i.vol>0?'volume direto do memorial, com margem':i.rend>0?'área x rendimento, com margem':'área x espessura, com margem');
 }else if(k.tp==='reboco'||k.tp==='reboco_laje'){
  const ai=(i.aint>0?i.aint:0)+(i.ateto>0?i.ateto:0),
   ae=i.aext>0?i.aext:(ai>0?0:(i.area||0)),v=a=>obqMg(a*i.ere/100,i.mre);
  add(i.ateto>0?'Reboco interno (paredes + teto)':'Reboco interno',v(ai),
   [['cim',i.ic],['cal',i.ical],[obqAreiaK(i.it),i.ia]],'área interna'+(i.ateto>0?' + teto':'')+' x espessura, com margem');
  add('Reboco externo',v(ae),[['cim',i.ec],['cal',i.ecal],[obqAreiaK(i.et),i.ea]],
   'área externa x espessura, com margem');
  if(k.tp==='reboco'&&i.chap>0)
   add('Chapisco externo',obqMg(ae*i.ech/100,i.mre),[['cim',i.cc],['agrossa',i.ca]],
    'área externa x espessura do chapisco, com margem');
 }else if(k.tp==='graute'){
  const partes=[['cim',i.tcim],['agua',i.tagua],['amedia',i.tare],['brita0',i.tbrita]],
   comp=i.compf>0?i.compf:i.furos*i.alt;
  add('Graute dos pontos',obqMg(comp*i.afuro/10000,i.marg),partes,
   'comprimento dos furos x área do furo, com margem');
  add('Graute da viga cinta',obqMg(i.compcinta*i.afurocinta/10000,i.marg),partes,
   'comprimento da cinta x área do furo da canaleta, com margem');
  add('Graute de vergas e contravergas',obqMg(i.compverga*i.afurocinta/10000,i.marg),partes,
   'comprimento das vergas x área do furo da canaleta, com margem');
 }else if(k.tp==='alv_est'){
  const a=Math.max(0,i.area-i.vaos);
  add('Argamassa de assentamento da alvenaria',obqMg(a*i.rend,i.marg),
   [['cim',i.tcim],['amedia',i.tare]],'área líquida de parede x rendimento, com margem');
 }
 return out;
}
function obqArgamassas(b){
 const out=[];
 obqEts(b).forEach(et=>b.gp.filter(g=>g.et===et.id).forEach(g=>
  Object.values(b.bl||{}).filter(k=>k.gp===g.id).forEach(k=>
   obqArgDoBloco(b,k,g).forEach(e=>out.push(Object.assign(e,{etNome:et.nome}))))));
 return out;
}
/* faixa dentro do memorial: quanto fazer daquela argamassa, sem
   repetir a lista de materiais que já está no resultado */
function obqArgFaixa(b,k,g){
 const l=obqArgDoBloco(b,k,g);if(!l.length)return '';
 return `<div class="obq-arg-faixa"><div class="obq-res-t">Argamassa pra fazer na obra</div>${l.map(e=>
  `<div class="obq-arg-linha"><b>${esc(e.nome)}</b><span class="obq-arg-num">${obqF(e.vol)} m³ · ${obqF(e.bet)} betonadas</span><span class="mu">por betonada: ${esc(e.tracoTxt)}</span></div>`).join('')}</div>`;
}
/* aba do orçamento: todas as argamassas juntas, fonte grande nos
   números pra consultar no celular na obra e imprimir se quiser */
function obqArgTab(b,C){
 const l=obqArgamassas(b);
 if(!l.length)return '<p class="empty">Nenhuma argamassa calculada ainda. Preenche as medidas nos memoriais de reboco, chapisco, assentamento, contrapiso ou graute que o resumo aparece aqui.</p>';
 const volTot=l.reduce((a,e)=>a+e.vol,0),betTot=l.reduce((a,e)=>a+e.bet,0);
 const head=`<p class="more" style="margin-bottom:12px">Quanto de cada argamassa fazer, juntando todos os memoriais do orçamento: <b>${obqF(volTot)} m³ em ${obqF(betTot)} betonadas</b> no total. É só leitura dos cálculos, os materiais continuam somando no total de compra como já somavam. Betonada na regra da engenheira: parte de cimento é 1 saco de 50 kg, parte de cal é 1 saco de 20 kg e parte de areia, brita ou água é 1 balde de 18 L. Volume já com a margem de cada memorial.</p><div class="tools obq-no-print" style="margin-bottom:14px"><button class="btn ghost" onclick="window.print()">Imprimir / salvar em PDF</button></div>`;
 return head+obqEts(b).map(et=>{
  const daEtapa=l.filter(e=>e.et===et.id);if(!daEtapa.length)return '';
  return `<h3 class="sec" style="margin:22px 0 10px">${esc(et.nome)}</h3><div class="obq-arg-grid">${daEtapa.map(e=>
   `<div class="tcard obq-arg-card"><div class="mu" style="font-size:12.5px">${esc(e.gpNome)} · ${esc(e.memNome)}</div><h3 style="margin:2px 0 8px;font-size:18px">${esc(e.nome)}</h3><div class="obq-arg-big"><div><b>${obqF(e.bet)}</b><span>betonadas</span></div><div><b>${obqF(e.vol)}</b><span>m³ de argamassa</span></div></div><p style="margin:10px 0 4px"><b>Por betonada:</b> ${esc(e.tracoTxt)}</p><p class="more" style="margin:0"><b>Materiais no total:</b> ${esc(e.matTxt)}</p><p class="mu" style="margin:6px 0 0;font-size:12px">Volume: ${esc(e.origem)}.</p></div>`).join('')}</div>`;
 }).join('');
}

function obqView(){
if(!OW())return '<h1>Orçamento de obra</h1><p class="empty">Esta área é restrita à proprietária.</p>';
db.obq=db.obq||[];const b=obqCur();if(!b){obqSel='';return obqList()}return obqEditor(b)}
function obqList(){const l=db.obq,tabs=`<div class="tabs2"><button class="${obqMod==='list'?'on':''}" onclick="obqMod='list';render()">Orçamentos</button><button class="${obqMod==='pad'?'on':''}" onclick="obqMod='pad';render()">Etapas padrão</button><button class="${obqMod==='forn'?'on':''}" onclick="obqMod='forn';render()">Fornecedores e preços</button></div>`;
if(obqMod==='pad')return `<div class="top"><div><h1>Orçamento de obra</h1><p class="lead" style="text-transform:none">Etapas, subetapas e itens padrão dos orçamentos novos.</p></div></div>`+tabs+obqPadTab();
if(obqMod==='forn')return `<div class="top"><div><h1>Orçamento de obra</h1><p class="lead" style="text-transform:none">Cadastro de fornecedores com os preços de cada item. Vale para todos os orçamentos.</p></div></div>`+tabs+obqFornTab(null);
return `<div class="top"><div><h1>Orçamento de obra</h1><p class="lead" style="text-transform:none">Lista de itens por etapa, com os quantitativos calculados a partir das medidas do projeto. Os preços vêm do cadastro de fornecedores.</p></div><button class="btn" onclick="obqNew()">Novo orçamento de obra</button></div>`+tabs+(l.length?`<div class="tw"><table style="min-width:640px"><tr><th>Orçamento</th><th>Projeto</th><th>Área</th><th>Custo direto</th><th>Valor total</th></tr>${l.map(b=>{const c=obqCompute(b);return `<tr><td><button class="nm" onclick="obqSel='${b.id}';obqTab='lst';obqEt='';obqGp='';render()">${esc(b.nome)}</button><small>${fd(b.data)}</small></td><td>${esc(pn(b.pid))||'—'}</td><td>${b.area?obqF(b.area)+' m²':'—'}</td><td>${brl(c.cd)}</td><td><b>${brl(c.total)}</b></td></tr>`}).join('')}</table></div>`:'<p class="empty">Nenhum orçamento de obra ainda. Ao criar o primeiro, a lista já vem com todos os itens comuns de cada etapa. Você exclui o que não existir no projeto e preenche as medidas.</p>')}
function obqEditor(b){const C=obqCompute(b);
const top=`<div class="top"><div><button class="lnk" style="margin:0" onclick="obqSel='';obqEt='';obqGp='';render()">← Orçamentos de obra</button><br><input class="ti" style="font-size:26px;font-weight:700;width:min(560px,100%)" value="${esc(b.nome)}" onchange="obqSetB('nome',this.value)" aria-label="Nome do orçamento"></div><div class="tools"><button class="btn ghost" onclick="obqDup()">Duplicar</button><button class="btn ghost" onclick="obqDel(this)">Excluir</button></div></div>`;
if(obqEt)return top+obqEtPage(b,C);
const tabs=[['res','Resumo'],['lst','Lista de itens'],['buy','Compras'],['arg','Argamassas na obra'],['cat','Categorias e cotação'],['for','Orçamentos']];
return top+`<div class="tabs2">${tabs.map(([k,n])=>`<button class="${obqTab===k?'on':''}" onclick="obqGo('${k}')">${n}</button>`).join('')}</div>`+(obqTab==='lst'?obqLst(b,C):obqTab==='buy'?obqBuy(b,C):obqTab==='arg'?obqArgTab(b,C):obqTab==='cat'?obqCatTab(b,C):obqTab==='for'?obqFornTab(b):obqRes(b,C))}
function obqKp(b,C){return `<div class="kp">${[['Custo direto (compra real)','kp_cd',brl(C.cd)],['BDI ('+obqF(b.bdi||0)+'%)','kp_bdi',brl(C.bdi)],['Valor total','kp_tt',brl(C.total)],['Valor por m²','kp_m2',Number(b.area)>0?brl(C.total/Number(b.area)):'—']].map(([a,i,v])=>`<div><small>${a}</small><b class="sm" id="${i}">${v}</b></div>`).join('')}</div><p class="more" id="kp_sub" style="margin:-10px 0 14px">${obqSub(C)}</p>`}
function obqRes(b,C){const mx=Math.max(1,...C.ets.map(e=>e.tot));
const dados=`<div class="tcard"><h3>Dados do orçamento</h3><div class="ofg"><div><label>Projeto (opcional)</label><select onchange="obqSetB('pid',this.value)">${psel(b.pid)}</select></div><div><label>Área construída (m²)</label><input type="number" step="any" min="0" value="${obqV(b.area)}" onchange="obqSetB('area',this.value)"></div><div><label>BDI sobre o custo direto (%)</label><input type="number" step="any" min="0" value="${obqV(b.bdi||0)}" onchange="obqSetB('bdi',this.value)"></div></div><p class="more">O custo direto considera a compra real: cargas e embalagens inteiras, aproveitando a sobra nas etapas seguintes. O BDI cobre despesas indiretas, impostos e lucro; deixe 0 para ver só o custo direto.</p></div>`;
const rows=obqEts(b).map(et=>b.gp.filter(g=>g.et===et.id).map(g=>{const it=C.items.filter(x=>x.gp===g.id),G=C.gps.find(x=>x.id===g.id);return {g,n:it.length,sq:it.filter(x=>!(x.qc>0)).length,sp:it.filter(x=>x.qc>0&&!x.pu).length,tot:G.tot,et:et.id}})).reduce((a,x)=>a.concat(x),[]);
return obqKp(b,C)+`<p class="more" style="margin-bottom:14px">${C.nq?C.nq+' ite'+(C.nq===1?'m sem quantidade':'ns sem quantidade')+' (confira se existem no projeto; exclua os que não existirem). ':''}${C.miss?C.miss+' ite'+(C.miss===1?'m':'ns')+' com quantidade e sem preço.':''}${C.nq||C.miss?'':'Todos os itens têm quantidade e preço.'}</p>
<h3 class="sec" style="margin-top:0">Valor por etapa <span class="cnt">compra real: o que será pago em cada etapa</span></h3>${C.ets.map((e,i)=>`<div class="bar2" style="grid-template-columns:230px 1fr 130px 68px"><span>${i+1} · ${esc(e.n)}</span><i style="width:${e.tot/mx*100}%"></i><b>${brl(e.tot)}</b><small>${obqF(C.cd>0?e.tot/C.cd*100:0)}%</small></div>`).join('')}
<h3 class="sec">Conferência por grupo <span class="cnt">valores proporcionais ao uso</span></h3><div class="tw"><table style="min-width:620px"><tr><th>Grupo</th><th>Itens</th><th>Sem quantidade</th><th>Sem preço</th><th>Valor</th></tr>${rows.map(r=>`<tr><td><button class="nm" onclick="obqGo('lst')"><span class="mu">${C.cod[r.g.id]}</span> ${esc(r.g.nome)}</button></td><td>${r.n}</td><td class="${r.sq?'late':''}">${r.sq||'—'}</td><td class="${r.sp?'late':''}">${r.sp||'—'}</td><td><b>${r.tot?brl(r.tot):'—'}</b></td></tr>`).join('')}</table></div><div style="margin-top:22px">${dados}</div>`}
function obqLst(b,C){obqEnsure(b);
return obqKp(b,C)+`<details class="obq-help"><summary>Como funciona a lista de itens</summary><p class="more">Lista completa por etapa, com a quantidade real calculada e o valor proporcional ao que cada etapa consome. O preço entra pelo fornecedor escolhido na aba Orçamentos ou, sem escolha, pelo menor valor cotado. A escolha do fornecedor é só na aba Orçamentos; aqui a lista só mostra o valor que está valendo, e digitar um preço sobrescreve. Etapas e subetapas: renomeie no próprio título e adicione novas no fim de cada etapa. Para reordenar um item dentro da subetapa, segura no ⠿ da linha e arrasta. “Restaurar itens padrão”, no canto direito da linha da etapa, traz de volta os itens padrão que faltam naquela etapa. Itens com ⚙ têm a quantidade calculada (em cinza), já com a margem do memorial aplicada, sem perda por cima: a margem se informa dentro do cálculo, junto dos dados dele. Só resultado sem margem no memorial, tipo o concreto da viga, tem campo de perda junto dos dados do cálculo. A perda não aparece na lista: a quantidade exibida já sai com ela aplicada, e a do item manual se edita no clique duplo na quantidade. As medidas linha a linha ficam na pílula Cadastro de dados, abrindo os cálculos da etapa. Digitar a quantidade direto no campo vira ajuste manual; o ↺ volta ao valor calculado. Exclua o que não existir neste projeto. Categoria e unidade do material se definem uma vez só na aba Orçamentos, que é o cadastro geral dos itens: a lista puxa de lá, então o mesmo item repetido em várias etapas nunca fica com categoria ou unidade diferente. A categoria alimenta o resumo e o PDF de cotação da aba Categorias e cotação. A compra real, com cargas e embalagens inteiras, está na aba Compras.</p></details>`+obqEts(b).map((et,ei)=>{const eid=et.id,en=et.nome;const gs=b.gp.filter(g=>g.et===eid),E=C.ets.find(x=>x.id===eid),open=!!obqCol[eid],hasB=Object.values(b.bl).some(k=>gs.some(g=>g.id===k.gp)),temPad=obqPad().grupos.some(t=>t.et===eid);
const th='<tr><th>Cód.</th><th>Descrição</th><th>Und</th><th class="num">Qtd. calculada</th><th class="num">Preço unit. (R$)</th><th class="num">Valor (proporcional)</th><th>Observações</th><th></th></tr>';
const rows=gs.map(g=>{const G=C.gps.find(x=>x.id===g.id);
 return `<tr class="eh"><td><b>${C.cod[g.id]}</b></td><td colspan="4"><input class="ci" style="font-weight:700;min-width:220px" value="${esc(g.nome)}" onchange="obqRenGp('${g.id}',this.value)" aria-label="Nome da subetapa"></td><td class="num"><b id="gs_${g.id}"${G.tot<0?' class="neg"':''}>${G.tot?brl(G.tot):''}</b></td><td></td><td><button class="x" title="Excluir subetapa e itens" onclick="obqDelGp('${g.id}',this)">×</button></td></tr>`+C.items.filter(x=>x.gp===g.id).map(x=>{const it=x.it;
 return `<tr data-obq-item="${it.id}" data-obq-kind="it" data-obq-gid="${g.id}"><td class="mu" style="white-space:nowrap">${obqGrip('it',it.id)}${C.cod[it.id]}</td><td><input class="ci" style="width:100%;min-width:210px" value="${esc(it.desc)}" onchange="obqIt('${it.id}','desc',this.value)" aria-label="Descrição"></td><td class="mu" title="Unidade do cadastro geral do item, na aba Orçamentos">${esc(it.und)}</td><td class="num" style="white-space:nowrap"><input id="qi_${it.id}" type="number" step="any" min="0" class="ci" style="width:84px" value="${obqV(x.calc?it.qtd:(it.qtd===''||it.qtd==null?'':x.qc))}" placeholder="${x.calc?obqF(x.cq*(1+(Number(it.perda)||0)/100)):''}"${x.calc?'':` title="Quantidade já com a perda aplicada. Clique duplo para editar a perda (%) deste item." ondblclick="obqPerdaManual('${it.id}')"`} onchange="obqItQtd('${it.id}',this.value)" aria-label="Quantidade">${x.calc?` <button class="x" title="Quantidade calculada: abrir os cálculos da etapa (a margem fica lá, junto dos dados)" onclick="obqOpenCalc('${g.id}','${it.bk}')">⚙</button><button class="x" id="qr_${it.id}" style="display:${x.over?'':'none'}" title="Voltar ao valor calculado" onclick="obqIt('${it.id}','qtd','');render()">↺</button>${x.over?`<br><small class="late">manual · calculado: ${obqF(x.cq*(1+(Number(it.perda)||0)/100))}</small>`:''}`:''}</td><td class="num"><input type="number" step="any" min="0" class="ci" style="width:100px" value="${obqV(it.preco)}" placeholder="${x.fromCat&&x.pu>0?x.pu.toFixed(2).replace('.',','):'0,00'}" title="${x.fromCat?(x.chosen?'Valor do fornecedor escolhido na aba Orçamentos (digite para sobrescrever)':'Menor valor cotado na aba Orçamentos (digite para sobrescrever)'):''}" onchange="obqIt('${it.id}','preco',this.value)" aria-label="Preço unitário"></td><td class="num"><b id="qt_${it.id}"${x.uso<0?' class="neg"':''}>${x.qc>0&&x.pu?brl(x.uso):'—'}</b></td><td><input class="ci" style="width:100%;min-width:140px" value="${esc(it.obs||'')}" onchange="obqIt('${it.id}','obs',this.value)" aria-label="Observações"></td><td><button class="x" title="Excluir item" onclick="obqDelIt('${it.id}')" aria-label="Excluir item">×</button></td></tr>`}).join('')+`<tr><td></td><td colspan="7"><input class="add" placeholder="+ Adicionar item em ${esc(g.nome)} (Enter)" onkeydown="if(event.key==='Enter'){obqAddIt('${g.id}',this.value)}"></td></tr>`}).join('');
return `<div class="cks obq-clean" style="max-width:none"><div class="cks-h obq-et-h"><button class="chvb" onclick="obqCol['${eid}']=!obqCol['${eid}'];render()" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button><span class="mu">${ei+1} ·</span><input class="ci" style="font-weight:700;min-width:240px" value="${esc(en)}" onchange="obqRenEt('${eid}',this.value)" aria-label="Nome da etapa"><b id="es_${eid}"${E.uso<0?' class="neg"':''}>${E.uso?brl(E.uso):''}</b><button class="btn ghost" onclick="obqOpenEt('${eid}')">${hasB?'Abrir cálculos →':'Abrir página →'}</button><span style="margin-left:auto"></span>${temPad?`<button class="btn ghost" onclick="obqRestoreEt('${eid}')">Restaurar itens padrão</button>`:''}<button class="x" title="Excluir etapa (sem subetapas)" onclick="obqDelEt('${eid}',this)">×</button></div>${open?`<div class="tw"><table class="pt" style="min-width:900px">${th}${rows||'<tr><td colspan="8" class="mu">Nenhuma subetapa nesta etapa.</td></tr>'}</table></div><input class="add" placeholder="+ Adicionar subetapa em ${esc(en)} (Enter)" onkeydown="if(event.key==='Enter'){obqAddGp('${eid}',this.value)}">`:''}</div>`}).join('')+`<div class="tools" style="margin-top:14px"><input class="add" style="max-width:420px" placeholder="+ Adicionar etapa (Enter)" onkeydown="if(event.key==='Enter'){obqAddEt(this.value)}"></div>`}
/* pílulas dos memoriais por tipo/subetapa, mais a pílula Cadastro de
   dados com os grupos da etapa inteira num lugar só. Mesmos dados,
   sem duplicar memorial. */
const OBQ_PILL_OUT={conc:'Concreto',barras:'Aço',estribos:'Aço',malha:'Aço',amarr:'Aço',
 formas:'Formas',espelho:'Formas',escoras:'Formas',imp:'Impermeabilizante',pedras:'Pedra grês',
 bloco:'Bloco',canaleta:'Bloco',tH6:'Treliça',tH8:'Treliça',telha:'Telha',cumeeira:'Telha',
 ripas:'Madeira',caibros:'Madeira',calha:'Calha',un:'Pintura',qtd:'Piso e revestimentos',
 esc:'Escavação',aterro:'Aterro',brita:'Brita',lona:'Lona',massa:'Massa finaliza',
 area:'Pedra grês',apedra:'Pedra grês',pedrasSem:'Pedra grês',
 fiadas:'Aço',qbarras:'Aço',totalm:'Aço',barrasSem:'Aço',kg:'Impermeabilizante'};
/* pílula de item antiga de cada resultado, só pra traduzir seleção
   salva de versão anterior pra subetapa correspondente */
function obqOutPill(k,o){const d=OBQ_BT[k.tp];if(!d)return'';
 if(k.tp==='graute')return o.k==='barras'?'Aço':'Graute';
 if(k.tp==='argamassa')return 'Argamassa';
 if(k.tp==='reboco'||k.tp==='reboco_laje')return o.k==='massa'?'Massa finaliza':'Reboco';
 if(k.tp==='alv_est'&&(o.k==='cim'||o.k==='amedia'))return 'Argamassa';
 if(k.tp==='imp_muro'||k.tp==='imp_fiadas')return 'Impermeabilizante';
 if(k.tp==='trelica')return 'Treliça';
 return OBQ_PILL_OUT[o.k]||d.n}
function obqMemPills(k){const d=OBQ_BT[k.tp];if(!d)return[];const r=[];
 d.out.forEach(o=>{if(o.info)return;const n=obqOutPill(k,o);if(n&&!r.includes(n))r.push(n)});
 return r}
/* pílulas superiores por tipo/subetapa da etapa (estacas, vigas
   baldrame, radier, alvenaria, graute...), cada uma abrindo o memorial
   completo daquele tipo, com todos os itens dele. Contenção segue por
   parte da obra: Baldrame e Muro. Cadastro de dados e Anotações são
   pílulas próprias. obqOutPill/obqMemPills ficam só pra traduzir uma
   seleção antiga por item (Escavação, Concreto...) pra subetapa certa. */
function obqEtPage(b,C){const eid=obqEt,ei=obqEts(b).findIndex(x=>x.id===eid),en=(obqEts(b)[ei]||{nome:'Etapa'}).nome,E=C.ets.find(x=>x.id===eid)||{tot:0};
/* página só da etapa: com cálculo, abrir cálculos (memoriais, cadastro e
   anotações da etapa); sem cálculo, a página é só as anotações da etapa.
   Subetapa não tem página própria, os itens dela ficam na lista. */
const gs=b.gp.filter(g=>g.et===eid);
const selKey=eid, ntKey=eid;
const ntHtml=(b.nt||{})[ntKey]||'', temNota=!!String(ntHtml).replace(/<[^>]*>/g,'').trim();
const blks=[];gs.forEach(g=>Object.values(b.bl).filter(k=>k.gp===g.id).forEach(k=>blks.push({k,g})));
const curto=n=>String(n||'').replace(/\s*\([^)]*\)\s*/g,' ').trim();
const contGps=gs.filter(g=>g.tid==='p12'||(obqSlug(g.nome)==='contencao'&&blks.some(x=>x.g.id===g.id&&x.k.tp==='pedra')));
const naCont=x=>contGps.some(g=>g.id===x.g.id);
const cadBlks=obqEtapaSemCadastro(b,eid)?[]:blks.filter(x=>obqCadDefsVisiveis(x.k,b).length);
/* contenção é por parte da obra: Baldrame (o memorial do baldrame) e
   Muro (pedra, aço longitudinal, impermeabilização e argamassa de
   assentamento). Nas outras etapas, uma pílula por subetapa com
   memorial (estacas broca, vigas baldrame, radier, alvenaria, graute,
   reboco...), na ordem das subetapas, abrindo o memorial completo
   daquele tipo. Subetapa sem memorial não vira pílula. */
const parteDe=x=>x.k.tp==='viga'?'Baldrame':'Muro';
const memPills=['Baldrame','Muro'].filter(n=>blks.some(x=>naCont(x)&&parteDe(x)===n)).map(n=>({key:n,label:n}))
 .concat(gs.filter(g=>!contGps.some(c=>c.id===g.id)&&blks.some(x=>x.g.id===g.id)).map(g=>({key:g.id,label:curto(g.nome)})));
const pillsList=(cadBlks.length?[{key:'Cadastro de dados',label:'Cadastro de dados'}]:[]).concat(memPills).concat([{key:'Anotações',label:'Anotações'}]);
let pill=obqMemSel[selKey];
if(!pillsList.some(x=>x.key===pill)){const antigo=blks.find(x=>x.k.id===pill)||blks.find(x=>x.g.nome===pill||curto(x.g.nome)===pill)||blks.find(x=>obqMemPills(x.k).includes(pill));
 pill=antigo?(naCont(antigo)?parteDe(antigo):antigo.g.id):(memPills.length?memPills[0].key:'Anotações')}
const pills=pillsList.length>1?`<div class="ckp-pills obq-mem-pills">${pillsList.map(x=>`<button class="${x.key===pill?'on':''}" onclick="obqMemSel['${selKey}']='${x.key}';render()">${esc(x.label)}${x.key==='Anotações'&&temNota?' •':''}</button>`).join('')}</div>`:'';
const doItem=(pill==='Cadastro de dados'||pill==='Anotações')?[]:(pill==='Baldrame'||pill==='Muro')?blks.filter(x=>naCont(x)&&parteDe(x)===pill):blks.filter(x=>x.g.id===pill);
const sel=doItem.find(x=>x.k.id===obqMemSub[selKey])||doItem[0];
const subPills=doItem.length>1?`<div class="ckp-pills obq-mem-pills obq-mem-sub">${doItem.map(x=>`<button class="${sel&&x.k.id===sel.k.id?'on':''}" title="${esc(x.k.nome)} · ${esc(x.g.nome)}" onclick="obqMemSub['${selKey}']='${x.k.id}';render()">${esc(curto(x.k.nome))}</button>`).join('')}</div>`:'';
const cadView=`<div class="tcard obq-mem-card"><div class="tctop" style="margin:0 0 4px"><h3 style="margin:0;font-size:16px">Cadastro de dados da etapa</h3></div><p class="more" style="margin:0 0 6px">Todos os grupos de medidas da etapa num lugar só, linha a linha igual aos memoriais da planilha. Na alvenaria, cadastra só paredes com as faces, vãos das aberturas e pontos de graute: canaletas, treliças, escoras de verga, reboco e impermeabilização das primeiras fiadas puxam daí, sem cadastrar a mesma parede de novo. Campo em destaque creme dentro do memorial é número que veio daqui; campo derivado editado na mão vira ajuste manual visível.</p><div class="obq-cad obq-clean">${cadBlks.map(x=>`<h4 style="margin-top:16px">${esc(x.k.nome)} <span class="mu" style="text-transform:none;letter-spacing:0">· ${esc(x.g.nome)}</span></h4>${obqCadDefsVisiveis(x.k,b).map(def=>obqCadGrupo(b,x.k,def)).join('')}`).join('')}</div></div>`;
const blk=({k,g})=>{const d=OBQ_BT[k.tp];if(!d)return '';
 const eff=obqCadEff(b,k,obqInp(d,k.i));
 /* memorial completo do tipo, com todos os itens dele. Só o diâmetro
    das estacas não aparece aqui: ele fica no cadastro de dados. */
 const campoVis=f=>!(k.tp==='estaca'&&f.k==='dia'&&!obqBlSemCadastro(b,k));
 const inp=(()=>{let pendH='',out='';
  d.in.forEach(f=>{if(f.h){pendH=`<div class="obq-fh">${esc(f.h)}</div>`;return}
   if(!campoVis(f))return;out+=pendH;pendH='';
   out+=(()=>{const semCad=obqBlSemCadastro(b,k),der=obqDerivado(b,k,f.k),def=semCad?null:obqCadDefs(k).find(x=>x.k===f.k||x.k2===f.k||x.k3===f.k),t=def?obqCadTot(k,def):null,ativo=der?!der.manual:(def&&obqCadAtivo(k,def)),muroCad=!semCad&&f.k==='comp'?obqMuroCompCad(b,k):0,v=ativo?eff[f.k]:(muroCad>0?muroCad:(k.i&&k.i[f.k]!=null?k.i[f.k]:f.d)),h=`obqBIn('${k.id}','${f.k}',this.value)`,badge=der?(!der.manual?` <button type="button" class="pill" style="border:0;cursor:pointer;font:inherit" title="Abrir a pílula Cadastro de dados" onclick="obqMemSel['${selKey}']='Cadastro de dados';render()">do cadastro: ${obqF(der.valor)}</button>`:` <span class="late">ajuste manual, cadastro: ${obqF(der.valor)}</span> <button class="lnk" onclick="obqCadManual('${k.id}','${f.k}',0)">usar cadastro</button>`):def&&t.n>0?(ativo?` <button type="button" class="pill" style="border:0;cursor:pointer;font:inherit" title="Abrir a pílula Cadastro de dados" onclick="obqMemSel['${selKey}']='Cadastro de dados';render()">do cadastro: ${obqF(f.k===def.k?t.tot:f.k===def.k2?t.tot2:t.tot3)}</button>`:` <span class="late">manual, cadastro: ${obqF(f.k===def.k?t.tot:f.k===def.k2?t.tot2:t.tot3)}</span> <button class="lnk" onclick="obqCadManual('${k.id}','${def.k}',0)">usar cadastro</button>`):(muroCad>0?` <button type="button" class="pill" style="border:0;cursor:pointer;font:inherit" title="Abrir a pílula Cadastro de dados" onclick="obqMemSel['${selKey}']='Cadastro de dados';render()">do cadastro do muro: ${obqF(muroCad)}</button>`:'');return `<div${ativo||muroCad>0?' class="obq-from-cad"':''}><label><span>${esc(f.l)}${f.u?' ('+esc(f.u)+')':''}</span>${badge?`<span class="obq-badge">${badge}</span>`:''}</label>${f.t==='sel'?`<select onchange="${h}">${f.o.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select>`:`<input type="number" step="any" min="0" value="${obqV(v)}" onchange="${h}">`}</div>`})()});
  return out})();
 const resCalc=d.out.filter(o=>(Number((C.R[k.id]||{})[o.k])>0&&(!o.dep||Number((C.R[k.id]||{})[o.dep])>0))||b.it.some(x=>x.bk===k.id&&x.out===o.k&&Number(x.perda)>0));
 const res=resCalc.length?resCalc.map(o=>{const its=b.it.filter(x=>x.bk===k.id&&x.out===o.k);
  const dest=its.length?its.map(it=>{const x=C.items.find(z=>z.it.id===it.id);
   return '→ '+C.cod[it.id]+' '+esc(it.desc)+(it.qtd!==''&&it.qtd!=null?' <span class="late">(quantidade editada na lista)</span>':'')}).join('<br>')
   :(o.info?'informativo':`<button class="lnk" style="margin:0" onclick="obqLink('${k.id}','${o.k}')">+ adicionar à lista</button>`);
  return `<div class="obq-res-it"><div class="obq-res-v"><b id="bo_${k.id}_${o.k}">${obqOutF(o,(C.R[k.id]||{})[o.k])}</b><span>${esc(o.u)}</span></div><div class="obq-res-l">${esc(o.l)}</div><div class="obq-res-dest">${dest}</div></div>`}).join(''):'<p class="more" style="margin:2px 0">Preenche os campos abaixo pra calcular.</p>';
 const perdaF=resCalc.flatMap(o=>b.it.filter(x=>x.bk===k.id&&x.out===o.k&&!obqPerdaDuplicada(b,x)).map(it=>{const x=C.items.find(z=>z.it.id===it.id);
  return `<div><label>Perda (%) · ${esc(it.desc)}</label><input type="number" step="any" min="0" value="${obqV(it.perda)}" placeholder="0,00" onchange="obqIt('${it.id}','perda',this.value)" aria-label="Perda de ${esc(it.desc)}">${x&&x.qc>0?`<small class="mu" style="margin-top:4px">vai pra lista: <b>${obqF(x.qc)} ${esc(it.und)}</b></small>`:''}</div>`})).join('');
 const nk='nota:'+k.id;
 const cadNota=k.tp==='estaca'?`<p class="more" style="margin:0 0 10px">O diâmetro das estacas fica na <button type="button" class="lnk" style="margin:0" onclick="obqMemSel['${selKey}']='Cadastro de dados';render()">pílula Cadastro de dados</button>, linha a linha com quantidade e profundidade.</p>`:'';
 const semCampos='';
 return `<div class="tcard obq-mem-card"><div class="tctop" style="justify-content:space-between;margin:0 0 4px;flex-wrap:nowrap"><input class="ti" style="flex:1;font-weight:600;font-size:16px" value="${esc(k.nome)}" onchange="obqBSet('${k.id}',this.value)" aria-label="Nome do cálculo"><span class="mu" style="white-space:nowrap">${esc(d.n)}${k.custom?' · personalizado':''}</span><button class="x" title="Duplicar cálculo nesta subetapa" onclick="obqDupCalc('${k.id}')">⧉</button>${k.custom?`<button class="lnk" style="margin:0;white-space:nowrap" title="Salvar como modelo reutilizável em outros projetos, sem entrar nas etapas padrão" onclick="obqSalvarModelo('${k.id}')">Salvar como modelo</button>`:''}<button class="x" title="Excluir cálculo (o item vira manual com a quantidade atual)" onclick="obqDelB('${k.id}',this)">×</button></div><div class="mu" style="font-size:12.5px;margin-bottom:14px">${C.cod[g.id]} · ${esc(g.nome)}</div><div class="obq-res"><div class="obq-res-t">Resultado</div><div class="obq-res-grid">${res}</div></div>${obqArgFaixa(b,k,g)}${cadNota}<div class="ofg obq-fields">${inp}${perdaF}</div>${semCampos}<details class="obq-nota"${obqOpen[nk]?' open':''}><summary onclick="obqOpen['${nk}']=!this.parentNode.open">Como é calculado</summary><p class="more" style="margin:8px 0 0">${esc(d.nota)}</p></details></div>`};
const anotView=`<div class="tcard obq-mem-card"><div class="tctop" style="margin:0 0 4px"><h3 style="margin:0;font-size:16px">Anotações da etapa</h3></div><p class="more" style="margin:0 0 10px">Texto livre, salva sozinho enquanto tu escreve e fica guardado neste orçamento. Premissas, contatos, medidas conferidas no local, o que precisar.</p>${ntEditor('obqnt',ntHtml,`obqNtSave('${ntKey}')`)}</div>`;
const gpPill=gs.find(g=>g.id===pill);
const ehPintura=gpPill&&(['a61','a611','a612'].includes(gpPill.tid)
 ||/^pintura (interna|externa|de teto)$/.test(String(gpPill.nome||'').toLowerCase()));
const addTinta=ehPintura?`<div class="tools" style="margin:0 0 12px;flex-wrap:wrap"><span class="mu" style="align-self:center">Adicionar tipo de tinta nesta pílula:</span><button class="btn ghost" onclick="obqAddTinta('${gpPill.id}','nova')">＋ Nova pintura</button><button class="btn ghost" onclick="obqAddTinta('${gpPill.id}','fundo')">＋ Fundo preparador</button></div>`:'';
const corpo=pill==='Anotações'?anotView:pill==='Cadastro de dados'?cadView:(sel?subPills+addTinta+blk(sel):anotView);
const voltar=`<button class="lnk" style="margin:0" onclick="obqEt='';obqGp='';render()">← Lista de itens</button>`;
const titulo=`${ei+1} · ${esc(en)} <span class="cnt">${E.tot?brl(E.tot):''}</span>`;
return `<div style="margin:6px 0 4px">${voltar}</div><h2 style="font-size:24px;margin:6px 0 14px">${titulo}</h2>${pills}${obqAddCalcPanel(b,gs,pill)}${corpo}`}
function obqBuy(b,C){const tg=`<div class="ckp-pills"><button class="${obqBy==='et'?'on':''}" onclick="obqBy='et';render()">Por etapa</button><button class="${obqBy==='forn'?'on':''}" onclick="obqBy='forn';render()">Por fornecedor</button></div>`,S=C.streams;
if(!S.length)return tg+'<p class="empty">Preencha as quantidades na lista de itens para ver aqui o plano de compras.</p>';
const unit=s=>s.pu>0?brl(s.pu):'—',lead=`<p class="more" style="margin-bottom:12px">Plano de compras com o aproveitamento de sobras: materiais vendidos em carga ou embalagem (areia em carga de 6 m³, balde de impermeabilizante…) são comprados inteiros na primeira etapa que os usa, e a sobra abastece as etapas seguintes. Uma nova compra só entra quando a sobra acaba. Informe a embalagem de cada material na aba Orçamentos; itens em unidade já seguem a lógica de 1 em 1.</p>`,
fname=id=>id?esc(obqFn(id,b)):'<span class="late">Sem fornecedor definido</span>',sortF=(a,z)=>a===''?1:z===''?-1:obqFn(a,b).localeCompare(obqFn(z,b));
if(obqBy==='forn'){const G={};S.forEach(s=>{(G[s.sup]=G[s.sup]||[]).push(s)});const ids=Object.keys(G).sort(sortF);
 return tg+lead+ids.map(id=>{const l=G[id].slice().sort((a,z)=>a.desc.localeCompare(z.desc)),tot=l.reduce((a,s)=>a+s.totCost,0);return `<div class="tcard"><div class="tctop" style="justify-content:space-between;margin:0 0 8px"><h3 style="margin:0">${fname(id)}</h3><b>${brl(tot)}</b></div>${id?'':'<p class="more">Cadastre o preço destes itens em um fornecedor, ou escolha o fornecedor na aba Orçamentos.</p>'}<div class="tw"><table style="min-width:760px"><tr><th>Item</th><th>A comprar (total)</th><th>Compras por etapa</th><th>Sobra final</th><th>Preço unit.</th><th>Valor</th></tr>${l.map(s=>`<tr><td>${esc(s.desc)}</td><td><b>${s.pk>0?obqPk(s,s.packs):obqF(s.qtyBuy)+' '+esc(s.und)}</b></td><td style="font-size:13px">${obqEts(b).filter(et=>s.buyE[et.id]).map(et=>{const eid=et.id;return esc(et.nome)+': '+(s.pk>0?obqPk(s,s.buyE[eid])+' ('+esc((s.where[eid]||[]).join(', '))+')':obqF(s.buyE[eid])+' '+esc(s.und))}).join('<br>')}</td><td>${s.pk>0?obqF(s.left)+' '+esc(s.und):'—'}</td><td>${unit(s)}</td><td><b>${s.totCost?brl(s.totCost):'—'}</b></td></tr>`).join('')}</table></div></div>`}).join('')}
return tg+lead+obqEts(b).map((et,i)=>{const eid=et.id,en=et.nome;const l=S.filter(s=>s.needE[eid]>0);if(!l.length)return '';const E=C.ets.find(x=>x.id===eid),G={};l.forEach(s=>{(G[s.sup]=G[s.sup]||[]).push(s)});const ids=Object.keys(G).sort(sortF);
 return `<h3 class="sec" style="margin:22px 0 8px">${i+1} · ${esc(en)} <span class="cnt">compras da etapa: ${brl(E.compra)}</span></h3>`+ids.map(id=>{const k=eid+'|'+id,open=!!obqSg[k],rows=G[id].slice().sort((a,z)=>a.desc.localeCompare(z.desc)),tot=rows.reduce((a,s)=>a+(s.costE[eid]||0),0);
  return `<div class="cks" style="max-width:none;margin:0 0 8px"><div class="cks-h"><button class="chvb" onclick="obqSg['${k}']=!obqSg['${k}'];render()" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button><div class="cks-t" style="cursor:default;text-transform:none;letter-spacing:0;font-size:14px">${fname(id)}</div><b>${brl(tot)}</b></div>${open?`<div class="tw"><table style="min-width:640px"><tr><th>Item</th><th>Compra nesta etapa</th><th>Sobra após a etapa</th><th>Valor da compra</th></tr>${rows.map(s=>`<tr><td>${esc(s.desc)}</td><td>${s.pk>0?(s.buyE[eid]?'<b>'+obqPk(s,s.buyE[eid])+'</b><br><small class="mu">em '+esc((s.where[eid]||[]).join(', '))+'</small>':'<span class="mu">usa a sobra</span>'):'<b>'+obqF(s.buyE[eid])+' '+esc(s.und)+'</b>'}</td><td>${s.pk>0?obqF(s.afterE[eid])+' '+esc(s.und):'—'}</td><td>${s.costE[eid]?'<b>'+brl(s.costE[eid])+'</b>':'—'}</td></tr>`).join('')}</table></div>`:''}</div>`}).join('')}).join('')}
function obqEff(e){const pk=obqPNum(e.pk),pp=obqPNum(e.pp),p=obqPNum(e.p);return {pu:(pk>0&&pp>0)?pp/pk:p,pk}}
const obqSub=C=>'Compra real '+brl(C.cdC)+' · proporcional ao uso '+brl(C.cdU)+' · sobras de embalagem '+brl(Math.max(0,C.cdC-C.cdU));
const obqPk=(s,n)=>s.pk===1?n+' '+s.und:n+' × '+obqF(s.pk)+' '+s.und+' ('+obqF(n*s.pk)+' '+s.und+')';
function obqNames(b){const m={},add=(d,u)=>{const s=obqSlug(d);if(s&&!m[s])m[s]={desc:d,und:u}};obqPad().grupos.forEach(g=>g.it.forEach(x=>add(x.desc,x.und)));if(b&&Array.isArray(b.it))b.it.forEach(x=>add(x.desc,x.und));return Object.values(m).sort((a,z)=>a.desc.localeCompare(z.desc))}
function obqFo(fid){return db.forn.find(x=>x.id===fid)}
function obqFp(fid,eid,f,v){const fo=obqFo(fid),e=fo&&(fo.pl||[]).find(x=>x.id===eid);if(!e)return;e[f]=(f==='desc'||f==='und')?v:(v===''?'':obqPNum(v));save();const el=document.getElementById('fd_'+eid);if(el)el.textContent=obqFd(e)}
const obqFd=e=>{const x=obqEff(e);return x.pu>0?'= '+brl(x.pu)+' por '+(e.und||'und')+(x.pk>0?' · embalagem '+brl(x.pu*x.pk):''):''};
function obqAddFp(fid,txt){txt=(txt||'').trim();const fo=obqFo(fid);if(!fo||!txt)return;const s=obqSlug(txt);fo.pl=fo.pl||[];if(fo.pl.some(e=>obqSlug(e.desc)===s)){toast('Este fornecedor já tem esse item cadastrado.');return}const n=obqNames(obqCur()).find(x=>obqSlug(x.desc)===s);fo.pl.push({id:uid(),desc:n?n.desc:txt,und:n?n.und:'un',p:'',pk:'',pp:''});save();render()}
function obqDelFp(fid,eid){const fo=obqFo(fid);if(!fo)return;fo.pl=(fo.pl||[]).filter(e=>e.id!==eid);save();render()}
function obqFillFo(fid){const fo=obqFo(fid),b=obqCur();if(!fo||!b)return;fo.pl=fo.pl||[];let n=0;obqNames(b).forEach(x=>{if(!b.it.some(i=>obqSlug(i.desc)===obqSlug(x.desc)))return;if(!fo.pl.some(e=>obqSlug(e.desc)===obqSlug(x.desc))){fo.pl.push({id:uid(),desc:x.desc,und:x.und,p:'',pk:'',pp:''});n++}});save();render();toast(n?n+' itens adicionados. Preencha os preços que este fornecedor vende.':'Todos os itens deste orçamento já estão na lista do fornecedor.')}
function obqAddAvulso(txt){txt=(txt||'').trim();const b=obqCur();if(!b||!txt)return null;obqEnsure(b);let a=b.avulsos.find(x=>obqSlug(x.nome)===obqSlug(txt));if(!a){a={id:uid(),nome:txt};b.avulsos.push(a)}save();render();return a}
function obqDelAvulso(id,btn){const b=obqCur();if(!b||!sure(btn,'obqav'+id,'Excluir fornecedor e valores'))return;b.avulsos=b.avulsos.filter(a=>a.id!==id);b.ofs=b.ofs.filter(e=>e.avId!==id);b.it.forEach(it=>{if(it.forn==='av:'+id)it.forn=''});save();render()}
function obqOfferSet(kind,fid,eid,f,v){const b=obqCur();let e=null;if(kind==='a'){e=b&&(b.ofs||[]).find(x=>x.id===eid)}else{const fo=obqFo(fid);e=fo&&(fo.pl||[]).find(x=>x.id===eid)}if(!e)return;e[f]=(v===''?'':obqPNum(v));save();render()}
function obqDelOffer(kind,fid,eid){const b=obqCur();if(kind==='a'){if(b)b.ofs=b.ofs.filter(x=>x.id!==eid)}else{const fo=obqFo(fid);if(fo)fo.pl=(fo.pl||[]).filter(x=>x.id!==eid)}save();render()}
function obqAddOffer(desc,und){const b=obqCur(),sl=obqSlug(desc),g=id=>{const e=document.getElementById(id+'_'+sl);return e?e.value.trim():''};
 const novo=g('of_new'),sel=g('of_sel'),p=g('of_p'),pk=g('of_pk'),pp=g('of_pp');
 if(!sel&&!novo){toast('Escolha um fornecedor ou digite um fornecedor só deste orçamento.');return}
 if(p===''&&pp===''){toast('Informe o preço unitário ou o preço da embalagem.');return}
 let fid=sel;
 if(novo){if(!b){toast('Fornecedor só do orçamento precisa de um orçamento aberto.');return}obqEnsure(b);let a=b.avulsos.find(x=>obqSlug(x.nome)===obqSlug(novo));if(!a){a={id:uid(),nome:novo};b.avulsos.push(a)}fid='av:'+a.id}
 const dup=fid.indexOf('av:')===0?(b.ofs||[]).some(e=>e.avId===fid.slice(3)&&obqSlug(e.desc)===sl):((obqFo(fid)||{}).pl||[]).some(e=>obqSlug(e.desc)===sl);
 if(dup){toast('Esse fornecedor já tem valor para este item. Edite o valor na linha dele.');return}
 const e={id:uid(),desc,und,p:p===''?'':obqPNum(p),pk:pk===''?'':obqPNum(pk),pp:pp===''?'':obqPNum(pp)};
 if(fid.indexOf('av:')===0){e.avId=fid.slice(3);b.ofs.push(e)}else{const fo=obqFo(fid);if(!fo)return;fo.pl=fo.pl||[];fo.pl.push(e)}
 save();render()}
/* busca na aba Orçamentos: filtra as linhas já na tela, sem renderizar
   de novo, pra não perder valor, fornecedor escolhido nem avulso já
   digitado nos campos. O termo fica em Q.obq pra sobreviver a um
   render por outro motivo, e aí o filtro entra já na montagem. A linha
   de edição aberta acompanha a linha do item dela. */
function obqBusca(v){Q.obq=v;const q=obqNorm(v).trim(),ws=q?q.split(/\s+/):[];
 let n=0;document.querySelectorAll('tr[data-obq]').forEach(tr=>{const ok=ws.every(w=>tr.getAttribute('data-obq').indexOf(w)>=0);tr.style.display=ok?'':'none';if(ok)n++});
 document.querySelectorAll('tr[data-obq-edit]').forEach(tr=>{const ok=ws.every(w=>tr.getAttribute('data-obq-edit').indexOf(w)>=0);tr.style.display=ok?'':'none'});
 const total=document.querySelectorAll('tr[data-obq]').length,c=document.getElementById('obqBuscaCnt');
 if(c)c.textContent=q?n+' de '+total+' ite'+(total===1?'m':'ns'):total+' ite'+(total===1?'m':'ns');
 const sem=document.getElementById('obqBuscaSem');if(sem)sem.style.display=q&&!n?'':'none';
 const inp=document.getElementById('q_obq');if(inp&&inp.value!==v)inp.value=v}
function obqFornTog(sl){obqFornOpen[sl]=!obqFornOpen[sl];render()}
/* aba Orçamentos é o cadastro geral dos itens deste orçamento: um
   registro por material, com categoria, unidade, fornecedores e
   valores. A Lista de itens puxa categoria, unidade e valor daqui,
   então item repetido em várias etapas não diverge. Linhas limpas, no
   mesmo estilo da Lista de itens: item, unidade, categoria, fornecedor
   escolhido (escolhe ali mesmo) e o valor que está valendo. Sem
   escolha, automático pelo menor valor. Clicar na linha abre a edição
   dos orçamentos dos fornecedores daquele item: valores, embalagem,
   avulso e adicionar valor. Sem orçamento aberto, o cadastro é o dos
   itens padrão: categoria e unidade valem pros orçamentos novos. */
function obqFornTab(b){
 if(b)obqEnsure(b);
 const fo=db.forn.slice().sort((a,z)=>a.nome.localeCompare(z.nome));
 const items=[];const seen={};
 const addIt=(desc,und)=>{const sl=obqSlug(desc);if(sl&&!seen[sl]){seen[sl]=1;items.push({desc,und:und||'un',sl})}};
 if(b)b.it.forEach(x=>addIt(x.desc,x.und));else obqPad().grupos.forEach(g=>g.it.forEach(x=>addIt(x.desc,x.und)));
 const offers={};
 fo.forEach(f=>(f.pl||[]).forEach(e=>{const sl=obqSlug(e.desc);if(sl)(offers[sl]=offers[sl]||[]).push({kind:'g',fid:f.id,nome:f.nome,e,x:obqEff(e)})}));
 if(b)(b.ofs||[]).forEach(e=>{const av=b.avulsos.find(a=>a.id===e.avId),sl=obqSlug(e.desc);if(sl&&av)(offers[sl]=offers[sl]||[]).push({kind:'a',fid:'av:'+av.id,nome:av.nome,e,x:obqEff(e)})});
 const chosen={};
 if(b){const C=obqCompute(b);C.items.forEach(x=>{if(x.fromCat&&x.sup)(chosen[obqSlug(x.it.desc)]=chosen[obqSlug(x.it.desc)]||{})[x.sup]=x.pu})}
 const catLista=b?obqCatList(b):OBQ_CATS.concat([...new Set(obqPad().grupos.flatMap(g=>g.it.map(x=>x.cat).filter(c=>c&&!OBQ_CATS.includes(c))))].sort((a,z)=>a.localeCompare(z)));
 const catDe=it=>b?obqCatOf(b,it.desc):((()=>{for(const g of obqPad().grupos){const x=g.it.find(y=>obqSlug(y.desc)===it.sl&&y.cat);if(x)return x.cat}return ''})()||obqCatAuto(it.desc));
 const supOpts='<option value="">Escolher fornecedor…</option>'+fo.map(f=>`<option value="${f.id}">${esc(f.nome)}</option>`).join('')+(b?b.avulsos.map(a=>`<option value="av:${a.id}">${esc(a.nome)}</option>`).join(''):'');
 const ajudaTxt='Cadastro geral dos itens: um registro por material, com categoria, unidade, fornecedores e valores. A Lista de itens puxa categoria, unidade e valor daqui, então o mesmo item repetido em várias etapas nunca fica com categoria ou unidade diferente. Trocar a categoria ou a unidade aqui vale pra todas as etapas de uma vez e alimenta a aba Categorias e cotação. Na linha, escolhe o fornecedor: o valor dele preenche a Lista de itens automaticamente. Sem escolha, vale o menor valor cotado. Clica na linha pra editar os valores de cada fornecedor, a embalagem e adicionar valor novo. Fornecedor só deste orçamento é digitado direto aqui, não precisa de cadastro geral e pode ser reaproveitado em todos os itens dele. Preço digitado direto na Lista de itens sobrescreve todos. Para material vendido em carga ou balde, informa a embalagem (ex.: 6 m³) e o preço dela: o plano de compras compra embalagens inteiras e aproveita a sobra.'+(b?'':' Abre um orçamento para usar fornecedor avulso e escolher o fornecedor.');
 const head=`<div class="tools" style="margin-bottom:12px;align-items:center;flex-wrap:wrap"><button class="btn" onclick="openF('forn')">+ Novo fornecedor no cadastro geral</button>${b?`<input class="add" style="max-width:340px" placeholder="+ Fornecedor só neste orçamento (Enter)" onkeydown="if(event.key==='Enter'){obqAddAvulso(this.value)}">`:''}<span style="margin-left:auto"></span>${ajuda(ajudaTxt,'Ajuda da aba Orçamentos')}</div>
 ${b&&b.avulsos.length?`<p class="more" style="margin-bottom:12px">Só deste orçamento: ${b.avulsos.map(a=>`<span class="pill">${esc(a.nome)} <button class="x" style="padding:0 2px;font-size:13px" title="Excluir fornecedor e valores" onclick="obqDelAvulso('${a.id}',this)">×</button></span>`).join(' ')}</p>`:''}`;
 const q0=obqNorm(Q.obq||'').trim(),ws0=q0?q0.split(/\s+/):[];
 const vis=items.filter(it=>ws0.every(w=>obqNorm(it.desc).indexOf(w)>=0));
 const busca=`<div class="tools" style="margin-bottom:12px;align-items:center;flex-wrap:wrap"><input id="q_obq" class="sbx" type="search" placeholder="Buscar item…" value="${esc(Q.obq||'')}" oninput="obqBusca(this.value)" aria-label="Buscar item"><button class="btn ghost" onclick="obqBusca('')">Limpar busca</button><span class="mu" id="obqBuscaCnt">${q0?vis.length+' de '+items.length+' ite'+(items.length===1?'m':'ns'):items.length+' ite'+(items.length===1?'m':'ns')}</span></div><p class="empty" id="obqBuscaSem" style="display:${q0&&!vis.length?'':'none'}">Nada encontrado para essa busca. Limpa a busca pra ver todos os itens.</p>`;
 const rows=items.map(it=>{const ofs=(offers[it.sl]||[]).slice().sort((a,z)=>(a.x.pu||1e18)-(z.x.pu||1e18));
  const escId=b&&b.escolha?b.escolha[it.sl]||'':'';
  const escOf=ofs.find(o=>o.fid===escId);
  const menor=ofs.find(o=>o.x.pu>0);
  /* valor que está valendo: o do escolhido; sem escolha, o que o cálculo
     já usa (menor valor, ou fornecedor antigo de item em conflito) */
  const valendo=escOf&&escOf.x.pu>0?escOf.x.pu:(()=>{const ch=chosen[it.sl]?Object.values(chosen[it.sl]):[];return ch.length===1?ch[0]:(menor?menor.x.pu:0)})();
  const open=!!obqFornOpen[it.sl],show=ws0.every(w=>obqNorm(it.desc).indexOf(w)>=0);
  const escCell=b?(ofs.length?`<select class="ci" style="min-width:210px" onchange="obqEscolha('${it.sl}',this.value)" aria-label="Fornecedor escolhido"><option value=""${escId?'':' selected'}>Automático (menor valor)${menor?' · '+esc(menor.nome):''}</option>${ofs.map(o=>`<option value="${o.fid}"${escId===o.fid?' selected':''}>${esc(o.nome)}${o.x.pu>0?' · '+brl(o.x.pu):''}</option>`).join('')}</select>`:'<span class="mu">Sem valor ainda</span>')
   :(menor?esc(menor.nome):'<span class="mu">Sem valor ainda</span>');
  const catAtual=catDe(it);
  const catCell=`<select class="ci" style="width:190px" onchange="obqSetCatMatSel('${it.sl}',this)" aria-label="Categoria de ${esc(it.desc)}" title="Categoria do material no cadastro geral: vale em todas as etapas e na cotação por categoria.">${obqCatOpts(catLista,catAtual)}</select>`;
  const undCell=`<input class="ci" style="width:60px" value="${esc(it.und)}" onchange="obqSetUndMat('${it.sl}',this.value)" aria-label="Unidade de ${esc(it.desc)}" title="Unidade do cadastro geral: vale em todas as etapas.">`;
  const linha=`<tr data-obq="${esc(obqNorm(it.desc+' '+catAtual))}" onclick="if(event.target.closest('select,input,button,label'))return;obqFornTog('${it.sl}')" title="Clica pra editar os orçamentos dos fornecedores deste item" style="cursor:pointer${show?'':';display:none'}"><td>${esc(it.desc)}</td><td>${undCell}</td><td>${catCell}</td><td>${escCell}</td><td class="num"><b>${valendo>0?brl(valendo):'—'}</b></td><td style="width:34px"><button class="chvb" onclick="obqFornTog('${it.sl}')" aria-label="Editar orçamentos de ${esc(it.desc)}"><span class="chv${open?' o':''}">›</span></button></td></tr>`;
  if(!open)return linha;
  const ofHtml=ofs.length?ofs.map(o=>{const entra=b&&chosen[it.sl]&&chosen[it.sl][o.fid]!=null&&Math.abs(chosen[it.sl][o.fid]-o.x.pu)<1e-9,esc2=escId===o.fid;
   return `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:3px 0"><b style="min-width:150px">${esc(o.nome)}</b>${esc2?'<span class="pill">escolhido</span>':''}${entra?'<span class="pill">entra no total</span>':''}<label class="mu">R$ <input type="number" step="any" min="0" class="ci" style="width:92px" value="${obqV(o.e.p)}" placeholder="unit." onchange="obqOfferSet('${o.kind}','${o.fid}','${o.e.id}','p',this.value)" aria-label="Preço unitário"></label><label class="mu">emb. <input type="number" step="any" min="0" class="ci" style="width:70px" value="${obqV(o.e.pk)}" placeholder="qtd" onchange="obqOfferSet('${o.kind}','${o.fid}','${o.e.id}','pk',this.value)" aria-label="Embalagem"></label><label class="mu">R$ emb. <input type="number" step="any" min="0" class="ci" style="width:92px" value="${obqV(o.e.pp)}" placeholder="embalagem" onchange="obqOfferSet('${o.kind}','${o.fid}','${o.e.id}','pp',this.value)" aria-label="Preço da embalagem"></label><span class="mu" style="font-size:12px">${esc(obqFd(o.e))}</span><button class="x" title="Excluir valor" onclick="obqDelOffer('${o.kind}','${o.fid}','${o.e.id}')">×</button></div>`}).join(''):'<span class="mu">Sem valor ainda. Adiciona o primeiro abaixo.</span>';
  const edit=`<tr data-obq-edit="${esc(obqNorm(it.desc))}"${show?'':' style="display:none"'}><td colspan="6" style="background:var(--chip);background:color-mix(in srgb,var(--ink) 4%,var(--surface))">${ofHtml}<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--line);margin-top:4px"><select class="ci" id="of_sel_${it.sl}" style="min-width:170px" aria-label="Fornecedor">${supOpts}</select>${b?`<input class="ci" id="of_new_${it.sl}" style="width:170px" placeholder="ou só deste orçamento (nome)" aria-label="Fornecedor só deste orçamento">`:''}<input type="number" step="any" min="0" class="ci" id="of_p_${it.sl}" style="width:92px" placeholder="R$ unit." aria-label="Preço unitário"><input type="number" step="any" min="0" class="ci" id="of_pk_${it.sl}" style="width:70px" placeholder="emb." aria-label="Embalagem"><input type="number" step="any" min="0" class="ci" id="of_pp_${it.sl}" style="width:92px" placeholder="R$ emb." aria-label="Preço da embalagem"><button class="btn ghost" onclick="obqAddOffer('${esc(it.desc).replace(/'/g,"\\'")}','${esc(it.und)}')">Adicionar valor</button></div></td></tr>`;
  return linha+edit}).join('');
 return head+busca+`<div class="obq-clean"><div class="tw"><table class="pt" style="min-width:940px"><tr><th>Item</th><th>Und</th><th>Categoria</th><th>Fornecedor escolhido</th><th class="num">Valor unit.</th><th></th></tr>${rows}</table></div></div>`}
/* ===== categorias de materiais e PDF de cotação por categoria =====
   A categoria é do material (pela descrição) dentro do orçamento: vale em
   todas as etapas e fica em b.cats[slug]. Edita só no cadastro geral da
   aba Orçamentos, um registro por material; a Lista de itens não tem
   mais coluna de categoria e puxa daqui. Sem definição dela, entra a
   pré-classificação automática por palavra-chave. */
const OBQ_CATS=['Materiais de construção','Aço','Madeira','Cobertura','Instalações elétricas','Instalações hidráulicas','Revestimentos e piso','Pintura','Esquadrias','Marcenaria','Mão de obra','Outros'];
const obqNorm=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function obqCatAuto(desc){const d=obqNorm(desc),has=(...ws)=>ws.some(w=>d.indexOf(w)>=0);
 if(has('mao de obra'))return 'Mão de obra';
 if(has('marcenaria'))return 'Marcenaria';
 if(has('barracao','container'))return 'Outros';
 if(has('ac3','espacador','cunha'))return 'Revestimentos e piso';
 if(has('hidrossanit','hidraulic','esgoto','fossa','filtro','joelho','caixa sifonada','tubo de queda'))return 'Instalações hidráulicas';
 if(has('aco','trelica','malha','estribo','prego','barra'))return 'Aço';
 if(has('telha','cumeeira','calha','rufo'))return 'Cobertura';
 if(has('eletric','ligacao agua'))return 'Instalações elétricas';
 if(has('pintura','fundo preparador','verniz','tinta'))return 'Pintura';
 if(has('piso','revestimento','rodape','massa finaliza','soleira','pingadeira','ac3','espacador','cunha'))return 'Revestimentos e piso';
 if(has('porta','janela','esquadria','alcapao'))return 'Esquadrias';
 if(has('ripa','caibro','tesoura','guia','espelho','forma','escora','tabua','madeira'))return 'Madeira';
 if(has('concreto','cimento','areia','brita','cal','bloco','pedra','impermeabilizante','sika','lona','aterro','terra','drenagem','laje de vigotas','canaleta','argamassa'))return 'Materiais de construção';
 return 'Outros'}
const obqCatOf=(b,desc)=>((b&&b.cats)||{})[obqSlug(desc)]||obqCatAuto(desc);
function obqSetCatItem(id,v){const b=obqCur(),it=b&&b.it.find(x=>x.id===id);if(!it)return;obqEnsure(b);v=(v||'').trim();
 if(v)b.cats[obqSlug(it.desc)]=v;else delete b.cats[obqSlug(it.desc)];
 save();render();toast(v?'Categoria de “'+it.desc+'”: '+v+' (vale em todas as etapas).':'Categoria voltou para a automática.')}
function obqCatList(b){const extra=Object.values((b&&b.cats)||{}).filter(c=>c&&!OBQ_CATS.includes(c));
 return OBQ_CATS.concat([...new Set(extra)].sort((a,z)=>a.localeCompare(z)))}
/* categoria é select, não datalist: o navegador filtra as sugestões do
   datalist pelo texto já preenchido, então campo com "Outros" só mostrava
   "Outros" e não deixava trocar. Select mostra a lista completa sempre. */
function obqCatOpts(lista,atual){const l=lista.slice();if(atual&&!l.includes(atual))l.push(atual);
 return l.map(c=>`<option value="${esc(c)}"${c===atual?' selected':''}>${esc(c)}</option>`).join('')
 +`<option value="__auto__">Voltar pra automática</option><option value="__nova__">+ Nova categoria…</option>`}
/* categoria pelo cadastro geral (aba Orçamentos), por material: com
   orçamento aberto grava em b.cats[slug]; sem orçamento, grava no item
   padrão de todas as etapas, pros orçamentos novos nascerem iguais. */
function obqSetCatMat(sl,v){const b=obqCur();v=(v||'').trim();
 if(b){obqEnsure(b);const it=b.it.find(x=>obqSlug(x.desc)===sl);
  if(v)b.cats[sl]=v;else delete b.cats[sl];
  save();render();toast(v?'Categoria de “'+(it?it.desc:sl)+'”: '+v+' (vale em todas as etapas).':'Categoria voltou para a automática.');return}
 obqPad().grupos.forEach(g=>g.it.forEach(x=>{if(obqSlug(x.desc)===sl)x.cat=v}));
 save();render();toast(v?'Categoria padrão: '+v+' (vale nos orçamentos novos).':'Categoria padrão voltou para a automática.')}
function obqSetCatMatSel(sl,sel){const v=sel.value;
 if(v==='__nova__'){const nome=prompt('Nome da nova categoria:','');
  if(nome&&nome.trim())obqSetCatMat(sl,nome);else render();return}
 obqSetCatMat(sl,v==='__auto__'?'':v)}
/* unidade pelo cadastro geral: troca em todos os itens do material de
   uma vez (e nos valores cotados dele), pra Lista de itens puxar igual
   em todas as etapas. Sem orçamento aberto, troca no padrão. */
function obqSetUndMat(sl,v){v=(v||'').trim();if(!v){render();return}const b=obqCur();
 if(b){obqEnsure(b);let n=0;b.it.forEach(it=>{if(obqSlug(it.desc)===sl){it.und=v;n++}});
  (b.ofs||[]).forEach(e=>{if(obqSlug(e.desc)===sl)e.und=v});
  db.forn.forEach(f=>(f.pl||[]).forEach(e=>{if(obqSlug(e.desc)===sl)e.und=v}));
  save();render();toast('Unidade “'+v+'” em '+n+' ite'+(n===1?'m':'ns')+' deste material.');return}
 let n=0;obqPad().grupos.forEach(g=>g.it.forEach(x=>{if(obqSlug(x.desc)===sl){x.und=v;n++}}));
 save();render();toast('Unidade padrão “'+v+'” em '+n+' ite'+(n===1?'m':'ns')+' (orçamentos novos).')}
function obqPadCatSel(gid,tid,sel){const v=sel.value;
 if(v==='__nova__'){const nome=prompt('Nome da nova categoria:','');
  if(nome&&nome.trim())obqPadIt(gid,tid,'cat',nome.trim());render();return}
 obqPadIt(gid,tid,'cat',v==='__auto__'?'':v);render()}
/* agrega por categoria > material (descrição+unidade): total, quebra por etapa,
   fornecedores escolhidos e valor proporcional. Só itens com quantidade. */
function obqCatAgg(b,C){const G={};let semQtd=0;
 C.items.forEach(x=>{if(!(x.qc>0)){semQtd++;return}
  const cat=obqCatOf(b,x.it.desc),key=obqSlug(x.it.desc)+'|'+x.it.und;
  const g=G[cat]=G[cat]||{cat,items:{},valor:0};
  const s=g.items[key]=g.items[key]||{desc:x.it.desc,und:x.it.und,tot:0,et:{},forn:{},valor:0};
  s.tot+=x.qc;s.et[x.et]=(s.et[x.et]||0)+x.qc;s.valor+=x.uso;g.valor+=x.uso;
  if(x.sup)s.forn[obqFn(x.sup,b)]=1});
 const ordem=obqCatList(b);
 const cats=Object.values(G).sort((a,z)=>{const i=ordem.indexOf(a.cat),j=ordem.indexOf(z.cat);
   return (i<0?99:i)-(j<0?99:j)||a.cat.localeCompare(z.cat)});
 cats.forEach(g=>g.list=Object.values(g.items).sort((a,z)=>a.desc.localeCompare(z.desc)));
 return {cats,semQtd}}
const obqCatEtTxt=(b,s)=>obqEts(b).filter(et=>s.et[et.id]>0)
 .map(et=>esc(et.nome)+': '+obqF(s.et[et.id])+' '+esc(s.und)).join('<br>');
function obqCatTab(b,C){obqEnsure(b);const A=obqCatAgg(b,C);
 if(!A.cats.length)return '<p class="empty">Preencha as quantidades na lista de itens para ver aqui o resumo por categoria e gerar o PDF de cotação.</p>';
 const sel=c=>obqCatSel[c]!==0;
 /* uma pilula por categoria, navegando entre elas em vez de tudo
    empilhado (pedido em 26/12/2026). Marcar pra cotacao continua
    no cartao da categoria aberta, com o visto na pilula, e o PDF
    das marcadas e o PDF da categoria seguem como eram. */
 if(!A.cats.some(g=>g.cat===obqCatPill))obqCatPill=A.cats[0].cat;
 const g=A.cats.find(x=>x.cat===obqCatPill),escCat=esc(g.cat).replace(/'/g,"\\'");
 const marcadas=A.cats.filter(x=>sel(x.cat)).length;
 const head=`<p class="more" style="margin-bottom:12px">Resumo dos materiais por categoria, com a quantidade total e a quebra por etapa. A categoria de cada material se edita no cadastro geral da aba Orçamentos (vale em todas as etapas; escolha na lista ou crie uma nova). Navega pelas pílulas, marca as categorias que vão pra cotação e gera o PDF: ele sai sempre sem valores, com espaço para a loja preencher preço unitário e total. Na janela que abrir, salve em PDF ou compartilhe. Um PDF só desta categoria também dá, pelo botão do cartão.</p>
 <div class="tools" style="margin-bottom:14px;align-items:center;flex-wrap:wrap">
  <button class="btn" onclick="obqPdfCatSel()">Gerar PDF das categorias marcadas (${marcadas})</button>
  <button class="btn ghost" onclick="obqCatMarcar(1)">Marcar todas</button>
  <button class="btn ghost" onclick="obqCatMarcar(0)">Desmarcar todas</button>
 </div>
 <div class="ckp-pills obq-mem-pills" style="margin-bottom:14px">${A.cats.map(x=>`<button class="${x.cat===obqCatPill?'on':''}" onclick="obqCatPill='${esc(x.cat).replace(/'/g,"\\'")}';render()" title="${x.list.length} ite${x.list.length===1?'m':'ns'}${sel(x.cat)?' · marcada pra cotação':''}">${esc(x.cat)}${sel(x.cat)?' ✓':''}</button>`).join('')}</div>
 ${A.semQtd?`<p class="more" style="margin-bottom:12px">${A.semQtd} ite${A.semQtd===1?'m':'ns'} sem quantidade fica${A.semQtd===1?'':'m'} fora do resumo e do PDF.</p>`:''}`;
 return head+`<div class="tcard" style="margin-bottom:14px">
  <div class="tctop" style="justify-content:space-between;margin:0 0 8px;flex-wrap:wrap;gap:8px">
   <h3 style="margin:0"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" style="width:auto"${sel(g.cat)?' checked':''} onchange="obqCatSel['${escCat}']=this.checked?1:0;render()" aria-label="Incluir ${esc(g.cat)} no PDF"> ${esc(g.cat)}</label></h3>
   <span style="display:flex;gap:10px;align-items:center"><b>${g.valor?brl(g.valor):''}</b><button class="btn ghost" onclick="obqPdfCat(['${escCat}'])">PDF desta categoria</button></span>
  </div>
  <div class="tw"><table style="min-width:820px"><tr><th>Item</th><th>Und</th><th>Quantidade total</th><th>Quantidade por etapa</th><th>Fornecedor escolhido</th><th>Valor (proporcional)</th></tr>
  ${g.list.map(s=>`<tr><td><b>${esc(s.desc)}</b></td><td>${esc(s.und)}</td><td><b>${obqF(s.tot)}</b></td><td style="font-size:13px">${obqCatEtTxt(b,s)}</td><td>${Object.keys(s.forn).length?esc(Object.keys(s.forn).join(', ')):'—'}</td><td>${s.valor?brl(s.valor):'—'}</td></tr>`).join('')}
  </table></div></div>`}
function obqCatMarcar(v){const b=obqCur();if(!b)return;
 obqCatAgg(b,obqCompute(b)).cats.forEach(g=>obqCatSel[g.cat]=v?1:0);render()}
function obqPdfCatSel(){const b=obqCur();if(!b)return;const A=obqCatAgg(b,obqCompute(b));
 const cats=A.cats.map(g=>g.cat).filter(c=>obqCatSel[c]!==0);
 if(!cats.length){toast('Marque pelo menos uma categoria para gerar o PDF.');return}
 obqPdfCat(cats)}
function obqPdfCat(cats){const b=obqCur();if(!b||!cats||!cats.length)return;
 const A=obqCatAgg(b,obqCompute(b)),gs=A.cats.filter(g=>cats.includes(g.cat));
 if(!gs.length){toast('Nenhum item com quantidade nestas categorias.');return}
 const hoje=fd(iso(new Date()));
 const lab=(t,v)=>`<tr><th>${t}</th><td>${v}</td></tr>`;
 const proj=pn(b.pid);
 const d=document.createElement('div');d.className='lpr';
 d.innerHTML=`<div class="pdq"><div class="pdh"><div class="pdl"><div class="brand" role="img" aria-label="Logo"></div></div><div class="pdt">Solicitação de orçamento</div></div>
 <table class="pdi">${proj?lab('Projeto',esc(proj)):''}${lab('Data',hoje)}${lab('Escritório',esc((db.look||{}).idNome||'Nathália Limberger · Arquitetura e Interiores'))}</table>
 <div class="pdb">Materiais para cotação</div>
 <table><tr class="pdc"><th style="width:26%">Item</th><th>Und</th><th>Qtd. total</th><th style="width:26%">Quantidade por etapa</th><th style="width:15%">Preço unit. (R$)</th><th style="width:15%">Total (R$)</th></tr>
 ${gs.map(g=>`<tr class="pdg"><td colspan="6">${esc(g.cat)}</td></tr>${g.list.map(s=>`<tr class="pdr"><td><b>${esc(s.desc)}</b></td><td>${esc(s.und)}</td><td><b>${obqF(s.tot)}</b></td><td><div class="pds" style="color:#444">${obqCatEtTxt(b,s)}</div></td><td></td><td></td></tr>`).join('')}`).join('')}
 </table>
 <table class="pdi" style="margin-top:22px">${lab('Loja','')}${lab('Validade da proposta','______ dias')}${lab('Prazo de entrega','')}${lab('Condições de pagamento','')}${lab('Observações','')}</table>
 <p class="pdn">Favor informar preço unitário e total de cada item, prazo de entrega e condições de pagamento. Quantidades por etapa são para programação das entregas; o total é a quantidade a cotar.</p></div>`;
 document.body.appendChild(d);document.body.classList.add('pl');
 const tituloAntigo=document.title;
 document.title='Cotação '+gs.map(g=>g.cat).join(' + ')+' · '+b.nome;
 const done=()=>{d.remove();document.body.classList.remove('pl');document.title=tituloAntigo};
 window.addEventListener('afterprint',done,{once:true});
 try{window.print()}catch(e){done();toast('Use Ctrl+P para salvar em PDF.')}}
function obqEscolha(sl,fid){const b=obqCur();if(!b)return;obqEnsure(b);
 if(fid)b.escolha[sl]=fid;else delete b.escolha[sl];
 /* escolha feita aqui vale pra todos os itens do material: limpa o
    fornecedor antigo que algum item ainda tivesse da lista */
 b.it.forEach(it=>{if(obqSlug(it.desc)===sl)it.forn=''});
 save();render();toast(fid?'Fornecedor escolhido: o valor dele já preencheu a lista de itens.':'Escolha removida: volta a valer o menor valor cotado.')}
