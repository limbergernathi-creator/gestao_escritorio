/* briefing.js - Briefings do portal do cliente, por etapas.
   Modelos em Configurações (db.ftpl), edição em página própria (view
   'frmedit'), publicação por projeto na Área do cliente (db.pform, com
   cópia das perguntas e dos ambientes selecionados) e resposta no portal
   com linha do tempo das etapas. Sem schema novo: ftpl/pform sincronizam
   como as demais coleções. Visual inspirado nas referências dela (título
   em caixa alta, subtítulo em script, caixa bege, pergunta em negrito com
   bolinha, opções com círculo em duas colunas), na identidade creme, bege
   e marrom escuro dela. */
(function(){if(document.getElementById('frm-css'))return;const s=document.createElement('style');s.id='frm-css';s.textContent=`
.frm-row{display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--card,#fff);border:1px solid var(--line,#e7ded2);border-radius:14px;margin-bottom:8px;flex-wrap:wrap}
.frm-row b{flex:1;min-width:180px}.frm-cnt{color:var(--muted);font-size:13px;background:var(--chip);border-radius:999px;padding:4px 12px;white-space:nowrap}
.frm-sec{margin:22px 0 10px}.frm-sec h3{margin:0 0 2px}
.frm-ed{border:1px solid var(--line,#e7ded2);border-radius:16px;padding:14px;margin-bottom:12px;background:var(--card,#fff)}
.frm-ed .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.frm-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:640px){.frm-grid{grid-template-columns:1fr}}
.frm-op{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}.frm-op img{width:64px;height:48px;object-fit:cover;border-radius:8px}
.frm-st{font-size:12px;font-weight:700;border-radius:999px;padding:4px 12px;background:var(--chip);color:var(--brand);white-space:nowrap}
.frm-st.ok{background:#e3efe0;color:#3c6b34}.frm-req{color:var(--late,#b04a3a)}
.frm-ambsel{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:10px 0}
.frm-ambsel label{display:flex;gap:8px;align-items:center;border:1px solid var(--line,#e7ded2);border-radius:999px;padding:9px 14px;cursor:pointer;margin:0;color:var(--ink)}
.frm-ambsel label.on{border-color:var(--brand);background:var(--chip);font-weight:600}
.frm-ambsel input{width:auto}
/* página do editor de modelo: mesma estética do briefing do cliente */
.bf-page{max-width:1020px;margin:0 auto}
.bf-edit{margin-bottom:24px}
.bf-edit label{height:auto;min-height:0;display:block;margin:0 0 2px;font-size:13px;color:var(--muted);overflow:visible}
.bf-edit .ci{background:transparent;border:0;border-bottom:1px solid var(--line,#e7ded2);border-radius:0;padding:7px 2px;color:var(--ink);box-shadow:none}
.bf-edit .ci:focus{outline:0;border-bottom-color:var(--brand)}
.bf-edit select.ci{border:1px solid var(--line,#e7ded2);border-radius:999px;padding:6px 12px;background:var(--surface,#fbf8f1);width:auto;max-width:100%}
.bf-edit .bf-box .ci{border-bottom-color:color-mix(in srgb,var(--ink) 22%,transparent)}
.bf-edit .bf-box label{font-weight:600;color:var(--ink)}
.bf-edit .bf-box label::before{content:'• '}
.bf-ed-meta{color:var(--muted);font-size:13px;margin:12px 0 0}
.bf-ed-check{display:flex!important;gap:10px;align-items:flex-start;margin:14px 0 0!important;color:var(--ink)!important;cursor:pointer}
.bf-ed-check::before{content:none!important}
.bf-ed-check input{flex:none;width:17px;height:17px;margin-top:2px;accent-color:var(--brand)}
.bf-ed-sec{padding:10px 0 22px;border-bottom:1px solid var(--line,#e7ded2)}
.bf-ed-sec>.hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.bf-ed-sec-t{flex:1;min-width:200px;font-family:Caveat,cursive;font-size:36px;line-height:1.1;font-weight:600}
.bf-edit .frm-ed{border:0;border-bottom:1px solid var(--line,#e7ded2);border-radius:0;padding:18px 0 16px;margin:0;background:transparent}
.bf-edit .frm-ed:last-of-type{border-bottom:0}
.bf-edit .frm-ed .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.bf-edit .frm-ed .hd>b{font-size:16.5px}
.bf-edit .frm-ed .hd label{display:flex;gap:7px;align-items:center;margin:0;color:var(--ink);font-size:14px;cursor:pointer}
.bf-edit .frm-ed .hd input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:var(--brand)}
.bf-ed-q-t{font-weight:700;font-size:16.5px}
.bf-edit .frm-op{gap:10px;margin:0 0 6px 14px}
.bf-edit .frm-op .cir{flex:none;width:17px;height:17px;border:2px solid var(--ink);border-radius:999px}
.bf-edit .frm-op .cir.sq{border-radius:5px}
.bf-edit .frm-op .ci{flex:1;min-width:150px}
.bf-edit .frm-op img{border-radius:12px}
.bf-ed-add{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:14px 0 18px;border-bottom:1px solid var(--line,#e7ded2)}
.bf-ed-steps{margin-top:6px}
.bf-ed-steps .bf-step{flex:1 0 92px}
.bf-ed-nav{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:20px 0 4px}
.bf-ed-empty{padding:28px 0;color:var(--muted)}
@media(max-width:640px){.bf-ed-sec-t{font-size:32px;min-width:150px}.bf-edit .frm-op{margin-left:0}.bf-edit .frm-ed .hd .btn.ghost{padding:3px 8px}}
/* briefing como o cliente vê */
.bf-wrap{background:#fffdf8;border:1px solid var(--line,#e7ded2);border-radius:20px;padding:34px 40px 0;overflow:hidden;color:var(--ink)}
@media(max-width:640px){.bf-wrap{padding:24px 18px 0}}
.bf-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
.bf-title{font-size:clamp(30px,5vw,44px);letter-spacing:.14em;font-weight:700;color:var(--brand);line-height:1;margin:0}
.bf-sub{font-family:Caveat,cursive;font-size:clamp(30px,5vw,42px);line-height:1.05;color:var(--ink);margin:2px 0 0}
.bf-sub::before{content:'• '}
.bf-sign{font-size:12px;letter-spacing:.18em;color:var(--muted);text-transform:lowercase;padding-top:8px;white-space:nowrap}
.bf-box{background:var(--chip);border-radius:20px;padding:16px 22px;margin:20px 0 6px;line-height:1.65}
.bf-box b{font-weight:600}
.bf-desc{color:var(--muted);margin:10px 0 0}
/* linha do tempo das etapas */
.bf-steps{display:flex;overflow-x:auto;padding:22px 2px 8px;scrollbar-width:thin}
.bf-step{flex:1 0 92px;position:relative;text-align:center;background:none;border:0;font:inherit;cursor:pointer;color:var(--muted);padding:0 4px}
.bf-step::before{content:'';position:absolute;top:13px;left:-50%;width:100%;height:2px;background:var(--line,#e7ded2)}
.bf-step:first-child::before{display:none}
.bf-step.done::before,.bf-step.cur::before{background:var(--brand)}
.bf-dot{position:relative;z-index:1;width:26px;height:26px;margin:0 auto;border-radius:999px;border:2px solid var(--line,#e7ded2);background:#fffdf8;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:var(--muted)}
.bf-step.done .bf-dot{background:var(--brand);border-color:var(--brand);color:#fff}
.bf-step.cur .bf-dot{border-color:var(--brand);color:var(--brand);box-shadow:0 0 0 4px var(--chip)}
.bf-step small{display:block;margin-top:7px;font-size:11.5px;line-height:1.25}
.bf-step.cur{color:var(--ink);font-weight:700}
.bf-prog{color:var(--muted);font-size:13px;margin:4px 0 2px}
.bf-etapa{font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--brand);font-weight:700;margin:18px 0 2px}
.bf-etapa-t{font-family:Caveat,cursive;font-size:34px;line-height:1.1;margin:0 0 4px;color:var(--ink)}
.bf-etapa-d{color:var(--muted);margin:0 0 8px}
.bf-q{padding:18px 0 16px;border-bottom:1px solid var(--line,#e7ded2)}
.bf-q h4{margin:0 0 12px;font-size:16.5px;line-height:1.35}
.bf-q h4::before{content:'• '}
.bf-help{color:var(--muted);font-size:13.5px;margin:-6px 0 12px 14px}
.bf-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px 28px;margin-left:14px}
@media(max-width:640px){.bf-opts{grid-template-columns:1fr}}
.bf-opt{display:flex;gap:10px;align-items:center;background:none;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:4px 0}
.bf-opt .cir{flex:none;width:17px;height:17px;border:2px solid var(--ink);border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;color:#fff}
.bf-opt .cir.sq{border-radius:5px}
.bf-opt.on{font-weight:700}
.bf-opt.on .cir{background:var(--brand);border-color:var(--brand)}
.bf-txt{width:100%;margin-left:14px;max-width:calc(100% - 14px);background:transparent;border:0;border-bottom:1px solid var(--line,#e7ded2);border-radius:0;padding:8px 2px;font:inherit;color:inherit}
.bf-txt:focus{outline:0;border-bottom-color:var(--brand)}
textarea.bf-txt{min-height:74px;resize:vertical;line-height:2;background-image:repeating-linear-gradient(transparent,transparent 31px,var(--line,#e7ded2) 32px)}
.bf-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin-left:14px}
.bf-card{border:0;background:none;cursor:pointer;padding:0;text-align:left;font:inherit;color:inherit}
.bf-card img{width:100%;height:118px;object-fit:cover;display:block;border-radius:12px;border:2px solid transparent}
.bf-card .ph{height:118px;display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--muted);font-size:13px;padding:10px;text-align:center;border-radius:12px;border:2px dashed var(--line,#e7ded2)}
.bf-card.on img,.bf-card.on .ph{border-color:var(--brand);border-style:solid}
.bf-card span.lbl{display:flex;gap:8px;align-items:center;padding:9px 2px 0;font-size:14.5px}
.bf-card.on span.lbl{font-weight:700}
.bf-scale{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-left:14px}
.bf-scale button{width:44px;height:44px;border-radius:999px;border:1.5px solid var(--ink);background:transparent;font:inherit;cursor:pointer;color:inherit}
.bf-scale button.on{background:var(--brand);color:#fff;border-color:var(--brand);font-weight:700}
.bf-thumbs{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 0 14px}.bf-thumbs figure{margin:0;position:relative}
.bf-thumbs img{width:110px;height:110px;object-fit:cover;border-radius:12px;display:block}
.bf-thumbs button{position:absolute;top:4px;right:4px}
.bf-nav{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 0 26px}
.bf-foot{margin:0 -40px;background:var(--brand);color:#fff;text-align:center;font-size:12px;letter-spacing:.14em;padding:10px}
@media(max-width:640px){.bf-foot{margin:0 -18px}}
.bf-rev{padding:14px 0;border-bottom:1px solid var(--line,#e7ded2)}
.bf-rev h5{margin:0 0 8px;font-size:15px}
`;document.head.appendChild(s)})();

const FRM_TIPOS=[['curta','Resposta curta'],['longa','Resposta longa (descritiva)'],['unica','Múltipla escolha (uma opção)'],['multi','Caixas de seleção (várias opções)'],['imagem','Escolha com imagens (uma)'],['imagens','Escolha com imagens (várias)'],['escala','Escala'],['simnao','Sim / Não'],['upload','Cliente envia imagens de referência'],['info','Texto ou imagem informativa']];
const frmQ=(tipo,titulo,ops,extra)=>Object.assign({id:uid(),tipo,titulo,ajuda:'',img:'',obrig:false,outro:false,ops:(ops||[]).map(t=>({id:uid(),txt:t,img:''})),min:1,max:5,rotMin:'',rotMax:''},extra||{});
const frmSec=(titulo,qs,extra)=>Object.assign({id:uid(),titulo,curto:'',desc:'',amb:'',qs},extra||{});
const frmCount=t=>(t.secs||[]).reduce((a,s)=>a+s.qs.filter(q=>q.tipo!=='info').length,0);
const frmTpl=id=>(db.ftpl||[]).find(t=>t.id===id);
const frmPub=id=>(db.pform||[]).find(f=>f.id===id);
const U=(t,ops,x)=>frmQ('unica',t,ops,x),M=(t,ops,x)=>frmQ('multi',t,ops,x),C=t=>frmQ('curta',t),L=t=>frmQ('longa',t),SN=t=>frmQ('simnao',t),IM=(t,ops,x)=>frmQ('imagem',t,ops,x),IMS=(t,ops,x)=>frmQ('imagens',t,ops,x);
const TVQ=()=>U('Deseja TV no ambiente? Se sim, quantas polegadas?',['Não desejo TV','32 polegadas','40 polegadas','43 polegadas','50 polegadas','55 polegadas','65 polegadas','75 polegadas ou mais']);
const CAMAQ=()=>U('Sobre o tamanho da cama',['Mini berço (90x90x45 cm)','Berço comum (130x60 cm)','Solteiro reduzido (78x188 cm)','Solteiro (88x188 cm)','Viúva (120x200 cm)','Casal (138x188 cm)','Queen size (158x198 cm)','King size (186x198 cm)','Super king (193x203 cm)']);
const METAIS=()=>M('Tem preferência por cores de metais e acessórios?',['Black (preto)','Grafite','Cromado','Fosco','Dourado','Polido','Rosé'],{outro:true});
const ESTILOQ=()=>IMS('Quais estilos mais combinam com você?',['Contemporâneo','Minimalista','Clássico','Rústico / natural','Industrial','Escandinavo','Boho','Provençal']);
const REFSQ=()=>frmQ('upload','Envie imagens de referência do que você gosta');
const CORESQ=()=>M('Quais cores você gosta de ver nos ambientes?',['Branco e off-white','Bege e tons terrosos','Madeira natural','Verde','Azul','Cinza','Preto','Cores vibrantes'],{outro:true});

/* ---------- biblioteca de ambientes (interiores residencial) ---------- */
const FRM_AMB=[
['sala-estar','Sala de estar',()=>[C('Quantas pessoas usam a sala no dia a dia?'),U('Com que frequência vocês recebem visitas na sala?',['Toda semana','Algumas vezes por mês','Raramente','Quase nunca']),U('Sofá para quantos lugares?',['2 lugares','3 lugares','4 lugares','5 ou mais lugares']),M('O que o sofá precisa ter?',['Chaise','Retrátil','Reclinável','Sofá-cama','Poltronas junto','Puffs'],{outro:true}),TVQ(),M('Para a TV, você imagina...',['Painel de madeira','Rack baixo','Parede limpa, sem painel','Estante junto'],{outro:true}),SN('Gostaria de lareira?'),SN('Um cantinho de leitura faz sentido aqui?'),M('Iluminação que você gosta na sala',['Sanca com luz indireta','Spots no forro','Pendente','Abajures','Luz bem clara e forte'],{outro:true}),U('Cortina da sala',['Voil leve','Blackout','Persiana','Sem cortina','Ainda não sei']),L('Gostaria de reaproveitar algum móvel? Se sim, qual e quais as medidas?')]],
['sala-jantar','Sala de jantar',()=>[U('Mesa para quantos lugares no dia a dia?',['4 lugares','6 lugares','8 lugares','10 ou mais lugares']),U('Formato da mesa que você prefere',['Retangular','Redonda','Quadrada','Oval','Tanto faz']),U('Com que frequência fazem refeições na mesa de jantar?',['Todos os dias','Fins de semana','Só com visitas','Quase nunca']),SN('Gostaria de buffet ou aparador?'),SN('Gostaria de cristaleira ou louceiro?'),SN('Pendente sobre a mesa?'),M('Cadeiras que você imagina',['Estofadas','Madeira','Com braço','Banco de um lado'],{outro:true}),L('Algum móvel ou objeto de família para reaproveitar aqui?')]],
['cozinha','Cozinha',()=>[U('Quem cozinha e com que frequência?',['Cozinhamos todos os dias','Algumas vezes por semana','Só fins de semana','Quase nunca, mais delivery']),U('Eletros à vista ou guardados nos armários?',['À vista, bancada livre de uso','Guardados, bancada limpa','Um pouco dos dois']),U('Cooktop ou fogão?',['Cooktop a gás','Cooktop de indução','Fogão de piso','Fogão embutido']),U('Forno',['Forno embutido','Torre quente (forno e micro-ondas)','Forno do próprio fogão','Não preciso de forno']),U('Coifa ou depurador?',['Coifa com saída externa','Depurador','Não quero']),U('Geladeira',['Comum, uma porta','Duplex','Side by side','French door','Duas geladeiras']),SN('Lava-louças?'),U('Micro-ondas fica onde?',['Embutido na torre','Sobre a bancada','Guardado no armário','Não uso micro-ondas']),IM('Qual tipo de cuba você gostaria?',['Cuba simples','Cuba dupla','Cuba farmhouse','Cuba esculpida']),U('Pedra da bancada',['Pedra clara','Pedra escura','Madeira','Inox','Ainda não sei']),U('Ilha ou bancada para sentar?',['Não','Sim, 2 lugares','Sim, 3 lugares','Sim, 4 ou mais lugares']),SN('Precisa de despensa?'),SN('Lixeira embutida na bancada ou no armário?'),M('Eletros pequenos que precisam de lugar',['Air fryer','Cafeteira','Batedeira','Liquidificador','Torradeira','Chaleira elétrica'],{outro:true}),M('Cores de armários que você gosta',['Branco','Bege / areia','Madeira','Verde','Azul','Cinza','Preto'],{outro:true}),L('Alguma coisa da cozinha atual que você quer manter ou nunca mais quer?')]],
['gourmet','Área gourmet',()=>[U('Churrasqueira de que tipo?',['Carvão','Gás','Elétrica','Parrilla','Não quero churrasqueira']),SN('Forno de pizza?'),M('O que não pode faltar aqui?',['Bancada de apoio','Cervejeira','Adega','Pia com cuba','Mesa grande','TV'],{outro:true}),U('Mesa para quantas pessoas?',['Até 6','8 pessoas','10 ou mais']),U('Com que frequência usam a área gourmet?',['Toda semana','Algumas vezes por mês','Só em datas especiais']),TVQ(),L('Como vocês imaginam usar esse espaço?')]],
['lavanderia','Lavanderia',()=>[U('Máquina de lavar',['Frontal','Superior','Lava e seca','Duas máquinas','Ainda vou comprar']),SN('Secadora separada?'),U('Tanque',['Simples','Duplo','Esculpido na pedra','Não preciso de tanque']),M('Varal',['De teto','De parede','De chão','Secadora resolve'],{outro:true}),SN('Armário para produtos de limpeza?'),SN('Espaço para vassouras e aspirador?'),SN('Costuma passar roupa aqui?'),SN('Banho de pet na lavanderia?'),L('Algo mais que precise caber aqui?')]],
['dorm-casal','Dormitório casal',()=>[CAMAQ(),M('Cabeceira que você imagina',['Estofada','Painel de madeira','Boiserie / molduras','Sem cabeceira desenhada'],{outro:true}),TVQ(),U('Roupas ficam onde?',['Closet','Guarda-roupa no quarto','Os dois','Ainda não sei']),SN('Cantinho de leitura ou poltrona?'),SN('Penteadeira?'),U('Cortina do quarto',['Blackout total','Voil com blackout','Persiana','Sem cortina']),SN('Ar-condicionado no quarto?'),CORESQ(),L('Gostaria de reaproveitar algum móvel? Se sim, qual e quais as medidas?')]],
['dorm-solteiro','Dormitório solteiro',()=>[C('Quem vai usar o quarto e qual a idade?'),CAMAQ(),SN('Precisa de mesa de estudo ou trabalho?'),TVQ(),U('Guarda-roupa',['Com portas de abrir','Portas de correr','Closet','Já tenho um']),SN('Recebe hóspedes neste quarto?'),SN('Bicama ou cama auxiliar?'),CORESQ(),L('Algum tema, cor ou referência para esse quarto?')]],
['dorm-infantil','Dormitório infantil',()=>[C('Qual a idade da criança?'),U('Sexo',['Feminino','Masculino','Prefiro não dizer']),L('A criança possui alguma alergia? Se sim, qual?'),CAMAQ(),M('Sobre as especificidades da cama',['Berço 3 em 1','Berço acoplável na cama','Cama baú','Bicama / auxiliar','Cama montessoriana','Beliche'],{outro:true}),SN('Cômoda com trocador?'),SN('Poltrona de amamentação ou leitura?'),M('O que mais precisa caber no quarto?',['Baú ou caixa de brinquedos','Mesinha de atividades','Estante de livros','Guarda-roupa grande','Espaço livre para brincar'],{outro:true}),TVQ(),L('Gostaria de alguma decoração voltada para algum super-herói, filme, livro, desenho ou tema? Se sim, qual?'),L('Gostaria de reaproveitar algum móvel ou qualquer outro mobiliário? Se sim, qual?')]],
['closet','Closet',()=>[C('Quem vai usar o closet?'),U('Suas roupas são mais de...',['Pendurar (cabides)','Dobrar (prateleiras e gavetas)','Meio a meio']),C('Quantidade aproximada de pares de sapato'),SN('Espaço especial para bolsas?'),SN('Gaveta para joias ou cofre?'),SN('Espelho de corpo inteiro?'),SN('Ilha central no closet?'),SN('Iluminação dentro dos armários?'),L('Algo que hoje não cabe no seu armário e precisa caber?')]],
['banheiro','Banheiro',()=>[L('Alguma cor ou revestimento que goste e que deseje ter no projeto?'),L('Alguma cor ou revestimento que não goste?'),METAIS(),IM('Qual tipo de cuba você gostaria?',['Esculpida','De apoio','Semi encaixe','Sobrepor','Embutida','De parede','Retangular','Redonda / oval']),SN('Cuba dupla?'),M('Sobre o espelho',['Orgânico','Retangular','Redondo','Iluminação frontal','Iluminação difusa'],{outro:true}),U('Chuveiro',['Ducha','Chuveiro elétrico','Dois chuveiros','Chuveiro com desviador']),U('Box',['Vidro','Alvenaria','Sem box']),SN('Nicho dentro do box?'),SN('Banheira?'),U('Vaso sanitário',['Caixa acoplada','Válvula de parede','Suspenso','Tanto faz']),SN('Ducha higiênica?'),U('Pedra da bancada',['Pedra clara','Pedra escura','Porcelanato','Ainda não sei']),M('Armário do banheiro',['Gavetas','Portas','Espelheira com armário','Prateleiras abertas'],{outro:true})]],
['lavabo','Lavabo',()=>[U('O lavabo deve ser...',['Neutro e discreto','Marcante, para impressionar','Com papel de parede','Com pedra de destaque']),IM('Qual tipo de cuba você gostaria?',['Esculpida','De apoio','Sobrepor','De parede','Redonda / oval']),M('Sobre o espelho',['Orgânico','Retangular','Redondo','Iluminação frontal','Iluminação difusa'],{outro:true}),METAIS(),L('Alguma referência ou ideia para o lavabo?')]],
['home-office','Home office',()=>[C('Quem vai trabalhar aqui e com o quê?'),U('Quantos monitores na mesa?',['Só notebook','1 monitor','2 monitores','3 ou mais']),SN('Faz reuniões por vídeo? O fundo aparece?'),SN('Impressora no ambiente?'),M('O que precisa caber aqui?',['Estante de livros','Arquivo de documentos','Mesa para visitas','Sofá ou poltrona','Quadro de recados'],{outro:true}),U('Mesa de trabalho',['Compacta','Ampla, para espalhar papéis','Em L','Para duas pessoas']),SN('Recebe clientes ou colegas em casa?'),SN('Precisa de tratamento acústico?'),L('O que mais incomoda no seu espaço de trabalho hoje?')]],
['varanda','Varanda',()=>[M('Como vocês querem usar a varanda?',['Descanso e leitura','Refeições','Plantas e jardim','Pet','Trabalho ao ar livre'],{outro:true}),SN('Rede de descanso?'),U('Mesa na varanda para quantas pessoas?',['Não quero mesa','2 pessoas','4 pessoas','6 ou mais']),SN('Jardim vertical ou muitos vasos?'),SN('Fechamento em vidro?'),U('Proteção do sol',['Persiana externa','Cortina','Sem proteção','Ainda não sei']),L('Algum móvel para reaproveitar na varanda?')]],
['garagem','Garagem',()=>[C('Quantos carros e quais os tamanhos?'),M('O que mais fica na garagem?',['Moto','Bicicletas','Ferramentas e bancada','Depósito / caixas','Equipamentos de esporte'],{outro:true}),SN('Armário ou depósito fechado?'),SN('Carregador para carro elétrico?'),U('Portão',['Basculante','Deslizante','Pivotante','Ainda não sei']),L('Algo mais que precise caber aqui?')]],
['hall','Entrada / hall',()=>[M('O que o hall precisa ter?',['Sapateira','Cabideiro','Banco para calçar sapatos','Espelho','Aparador','Obra de arte ou quadro'],{outro:true}),U('A entrada deve passar a sensação de...',['Acolhedora e quente','Limpa e minimalista','Marcante, com destaque'],{outro:true}),L('Algum objeto de família para a entrada?')]]
];
const frmAmbNome=k=>(FRM_AMB.find(a=>a[0]===k)||[])[1]||k;
const frmAmbSec=k=>{const a=FRM_AMB.find(x=>x[0]===k);return a?frmSec(a[1],a[2](),{amb:k,curto:a[1]}):null};
const FRM_AMB_PADRAO=['sala-estar','sala-jantar','cozinha','lavanderia','dorm-casal','banheiro'];

/* ---------- seções gerais compartilhadas ---------- */
const secDadosMoradores=()=>frmSec('Dados e moradores',[
 U('É casa ou apartamento?',['Casa','Apartamento','Cobertura','Outro']),
 C('Endereço e metragem aproximada do imóvel'),
 U('O imóvel é próprio ou alugado?',['Próprio','Alugado']),
 U('Vocês já moram no imóvel?',['Sim','Não, ainda vamos nos mudar','Está em obra']),
 C('Quantas pessoas vão morar?'),
 L('Qual a idade e a profissão dos moradores?'),
 SN('Algum portador de necessidades especiais irá morar ou utilizar a casa?'),
 C('Se sim, quais cuidados o projeto precisa ter?'),
 SN('Vocês possuem ou pretendem ter algum animal de estimação?'),
 C('Se sim, qual e onde ele fica na casa?'),
 L('Alguém da casa tem alergia? Se sim, a quê?'),
 SN('Terão empregada doméstica ou diarista com frequência?')
],{curto:'Dados e moradores'});
const secRotina=()=>frmSec('Rotina da casa',[
 L('Como é a rotina da família em um dia útil?'),
 L('E no fim de semana, como a casa é usada?'),
 U('Quem cozinha e com que frequência?',['Cozinhamos todos os dias','Algumas vezes por semana','Só fins de semana','Quase nunca']),
 M('Onde vocês fazem as refeições?',['Mesa de jantar','Bancada da cozinha','Sala, no sofá','Área gourmet / varanda'],{outro:true}),
 U('Com que frequência recebem visitas?',['Toda semana','Algumas vezes por mês','Raramente','Quase nunca']),
 C('Quando recebem, quantas pessoas costumam vir?'),
 L('Você tem algum hobby ou esporte que pratica? Precisa de espaço para isso?'),
 SN('Alguém trabalha ou estuda de casa?'),
 L('O que existe na sua atual residência que você não gosta?'),
 L('Qual sua maior exigência para esse projeto?'),
 L('Qual é o sonho de vocês com esse projeto?')
],{curto:'Rotina'});
const secEstilo=()=>frmSec('Estilo e referências',[
 ESTILOQ(),CORESQ(),
 M('Quais cores ou acabamentos você não quer de jeito nenhum?',['Cores fortes','Muito brilho','Preto em tudo','Madeira escura','Estilo clássico','Ambientes escuros'],{outro:true}),
 M('Quais materiais você ama?',['Madeira natural','Pedra natural','Cimento queimado','Metal preto','Vidro','Tecidos naturais','Palhinha / fibras'],{outro:true}),
 M('Iluminação que você gosta',['Luz quente e aconchegante','Luz branca e clara','Luz indireta','Muita luz natural','Cenas para cada momento'],{outro:true}),
 frmQ('escala','Ambientes mais claros e leves ou mais aconchegantes?',null,{rotMin:'Aconchegante',rotMax:'Claro e leve'}),
 L('Gostaria de reaproveitar algum móvel ou objeto? Se sim, qual e quais as medidas?'),
 REFSQ(),
 L('Alguma referência, loja ou projeto que você admira?')
],{curto:'Estilo'});
const secOrcamento=faixas=>frmSec('Orçamento e prazo',[
 U('Qual investimento vocês imaginam para a obra e os móveis?',faixas),
 U('Se precisar escolher, qual a maior prioridade?',['Custo','Prazo','Qualidade e durabilidade']),
 C('Existe algum prazo inegociável? Qual e por quê?'),
 C('Quando pretendem começar?'),
 C('Quem decide as aprovações do projeto?'),
 SN('A obra pode ser feita em etapas?'),
 SN('Vocês já têm algum profissional ou equipe de obra em vista?'),
 L('Mais alguma coisa importante que devemos saber?')
],{curto:'Orçamento e prazo'});
const FAIXAS_INT=['Até R$ 100 mil','R$ 100 a 300 mil','R$ 300 a 600 mil','Acima de R$ 600 mil','Ainda não sei'];

/* ---------- modelos padrão completos ---------- */
function frmModelosNovos(){return [
{chave:'residencial',nome:'Briefing Residencial',sub:'arquitetônico',desc:'Para casas e apartamentos, antes do início do projeto.',ambSel:false,secs:[
 frmSec('Dados e moradores',[C('Onde fica o terreno ou imóvel e qual a metragem?'),U('É casa ou apartamento?',['Casa','Apartamento','Cobertura','Outro']),SN('O terreno ou imóvel já é de vocês?'),C('Quantas pessoas vão morar?'),L('Qual a idade e a profissão dos moradores?'),SN('Algum portador de necessidades especiais irá morar ou utilizar a casa?'),SN('Vocês possuem ou pretendem ter algum animal de estimação?'),SN('Pretendem financiar a construção?')],{curto:'Dados e moradores'}),
 secRotina(),
 frmSec('Programa da casa',[M('Quais ambientes a casa precisa ter?',['Suíte','Quartos','Home office','Sala integrada','Cozinha com ilha','Área gourmet','Lavanderia','Garagem','Piscina','Closet'],{outro:true}),C('Quantos quartos e banheiros?'),SN('Precisa de quarto de hóspedes?'),M('O que não pode faltar?',['Muita luz natural','Pé-direito alto','Jardim','Churrasqueira','Lareira','Varanda ampla'],{outro:true}),L('Como vocês imaginam receber família e amigos?')],{curto:'Programa'}),
 frmSec('Estilo e referências',[IM('Qual fachada combina mais com vocês?',['Contemporânea com madeira','Branca e minimalista','Pedra e vidro','Telhado aparente']),ESTILOQ(),CORESQ(),REFSQ()],{curto:'Estilo'}),
 secOrcamento(['Até R$ 400 mil','R$ 400 a 800 mil','R$ 800 mil a 1,5 milhão','Acima de R$ 1,5 milhão','Ainda não sei'])]},
{chave:'interiores',nome:'Briefing de Interiores',nomeNovo:'Briefing de Interiores Residencial',sub:'interiores residencial',desc:'Interiores residenciais completos ou por ambiente. Responda com calma, suas respostas ficam salvas a cada etapa.',ambSel:true,secs:[
 secDadosMoradores(),secRotina(),secEstilo(),secOrcamento(FAIXAS_INT),
 ...FRM_AMB.map(a=>frmAmbSec(a[0]))]},
{chave:'reforma',nome:'Briefing de Reforma',sub:'reforma',desc:'Reformas parciais ou completas.',ambSel:true,secs:[
 frmSec('Dados e moradores',[C('Endereço e metragem do imóvel'),C('Idade aproximada da construção'),C('Quantas pessoas moram hoje?'),L('Qual a idade e a profissão dos moradores?'),SN('Algum portador de necessidades especiais irá morar ou utilizar a casa?'),SN('Vocês possuem ou pretendem ter algum animal de estimação?')],{curto:'Dados e moradores'}),
 frmSec('Problemas e desejos',[L('Quais problemas a reforma precisa resolver?'),M('A reforma envolve trocar...',['Pisos','Revestimentos','Hidráulica','Elétrica','Esquadrias','Marcenaria','Forro / gesso'],{outro:true}),SN('Pode mexer em paredes (demolir ou abrir vãos)?'),SN('Vocês vão continuar morando durante a obra?'),L('O que precisa ser mantido como está?'),L('O que existe hoje na casa que você não gosta?')],{curto:'Problemas e desejos'}),
 secEstilo(),secOrcamento(['Até R$ 50 mil','R$ 50 a 150 mil','R$ 150 a 300 mil','Acima de R$ 300 mil','Ainda não sei']),
 ...FRM_AMB.map(a=>frmAmbSec(a[0]))]},
{chave:'completo',nome:'Briefing Residencial Completo',sub:'arquitetônico e interiores',desc:'Projeto arquitetônico e de interiores, do terreno à entrega.',ambSel:true,secs:[
 frmSec('Dados e moradores',[C('Onde fica o terreno e quais as medidas?'),SN('O terreno já é de vocês?'),C('Quantas pessoas vão morar?'),L('Qual a idade e a profissão dos moradores?'),SN('Algum portador de necessidades especiais irá morar ou utilizar a casa?'),SN('Vocês possuem ou pretendem ter algum animal de estimação?'),SN('Terão empregada doméstica ou diarista com frequência?'),SN('Pretendem financiar a construção?')],{curto:'Dados e moradores'}),
 secRotina(),
 frmSec('Programa da casa',[M('Quais ambientes a casa precisa ter?',['Suíte','Quartos','Home office','Sala integrada','Cozinha com ilha','Área gourmet','Lavanderia','Garagem','Piscina','Closet'],{outro:true}),C('Quantos quartos e banheiros?'),SN('Precisa de quarto de hóspedes?'),IM('Cozinha aberta ou fechada?',['Aberta e integrada','Fechada','Com ilha e bancada']),M('O que não pode faltar?',['Muita luz natural','Pé-direito alto','Jardim','Churrasqueira','Lareira','Pé-direito duplo'],{outro:true})],{curto:'Programa'}),
 frmSec('Estilo e referências',[IM('Qual fachada combina mais com vocês?',['Contemporânea com madeira','Branca e minimalista','Pedra e vidro','Telhado aparente']),ESTILOQ(),CORESQ(),M('Materiais que vocês amam',['Madeira','Pedra natural','Concreto aparente','Tijolo aparente','Vidro','Metal preto'],{outro:true}),frmQ('escala','Casa mais acolhedora ou mais minimalista?',null,{rotMin:'Acolhedora',rotMax:'Minimalista'}),REFSQ()],{curto:'Estilo'}),
 secOrcamento(['Até R$ 400 mil','R$ 400 a 800 mil','R$ 800 mil a 1,5 milhão','Acima de R$ 1,5 milhão','Ainda não sei']),
 ...FRM_AMB.map(a=>frmAmbSec(a[0]))]},
{chave:'corporativo',nome:'Briefing Corporativo',sub:'corporativo',desc:'Escritórios e ambientes de trabalho.',ambSel:false,secs:[
 frmSec('Dados da empresa',[C('Nome da empresa e ramo de atuação'),C('Quantas pessoas trabalham no local?'),C('Endereço e metragem do espaço'),U('O espaço é próprio ou alugado?',['Próprio','Alugado']),L('Como a empresa quer ser percebida por clientes e equipe?')],{curto:'A empresa'}),
 frmSec('Rotina e operação',[M('Quais espaços são necessários?',['Estações de trabalho','Sala de reunião','Sala da diretoria','Recepção','Copa','Sala de descanso','Auditório / treinamento'],{outro:true}),C('Quantas estações de trabalho e salas de reunião?'),SN('Recebem clientes no local com frequência?'),SN('O trabalho é híbrido? Quantos dias presenciais?'),L('Quais problemas o espaço atual causa?'),L('Planos de crescimento da equipe nos próximos anos?')],{curto:'Operação'}),
 frmSec('Identidade e estilo',[SN('A empresa tem identidade visual definida (logo e cores)?'),frmQ('upload','Envie a logo e referências da marca'),IM('Qual clima combina com a empresa?',['Corporativo clássico','Criativo e colorido','Minimalista','Acolhedor, tipo casa']),M('O que é prioridade?',['Acústica','Luz natural','Flexibilidade','Imagem para clientes','Conforto da equipe'],{outro:true}),frmQ('escala','Ambiente mais formal ou mais descontraído?',null,{rotMin:'Formal',rotMax:'Descontraído'}),REFSQ()],{curto:'Identidade'}),
 secOrcamento(['Até R$ 100 mil','R$ 100 a 300 mil','R$ 300 a 600 mil','Acima de R$ 600 mil','Ainda não sei'])]},
{chave:'clinica',nome:'Briefing de Clínica',sub:'clínica',desc:'Clínicas e consultórios de saúde.',ambSel:false,secs:[
 frmSec('Dados da clínica',[C('Nome da clínica e especialidades'),C('Endereço e metragem do espaço'),C('Quantos profissionais atendem?'),U('É clínica nova ou reforma de uma existente?',['Nova','Reforma','Ampliação'])],{curto:'A clínica'}),
 frmSec('Atendimento',[M('Quais ambientes são necessários?',['Recepção e espera','Consultórios','Sala de procedimentos','Esterilização','Copa da equipe','Vestiário','Administrativo'],{outro:true}),C('Quantos consultórios e salas de procedimento?'),C('Quantos pacientes por dia, em média?'),SN('Atendem crianças?'),L('Como é o fluxo do paciente, da chegada à saída?')],{curto:'Atendimento'}),
 frmSec('Normas e equipamentos',[M('Quais exigências já conhecem?',['Vigilância sanitária','Acessibilidade','Sala de expurgo','Gerador / nobreak','Ar-condicionado central'],{outro:true}),L('Quais equipamentos grandes precisam de espaço ou instalação específica?')],{curto:'Normas'}),
 frmSec('Estilo e referências',[IM('Qual clima a clínica deve transmitir?',['Limpo e minimalista','Acolhedor e quente','Sofisticado','Colorido e leve']),ESTILOQ(),REFSQ()],{curto:'Estilo'}),
 secOrcamento(['Até R$ 100 mil','R$ 100 a 300 mil','Acima de R$ 300 mil','Ainda não sei'])]},
{chave:'comercial',nome:'Briefing Comercial',sub:'comercial',desc:'Lojas, restaurantes e pontos comerciais.',ambSel:false,secs:[
 frmSec('Dados do negócio',[C('Nome do negócio e o que vende'),C('Endereço e metragem do ponto'),U('É loja nova ou reforma?',['Nova','Reforma','Mudança de ponto']),L('Quem é o cliente ideal da loja?')],{curto:'O negócio'}),
 frmSec('Operação',[M('Quais áreas são necessárias?',['Vitrine','Área de vendas','Caixa','Provadores','Estoque','Copa / equipe','Banheiro de clientes'],{outro:true}),SN('Precisa de cozinha ou área de preparo?'),L('Como o cliente circula e compra hoje?'),L('O que mais incomoda no ponto atual?')],{curto:'Operação'}),
 frmSec('Identidade e estilo',[SN('A marca tem identidade visual definida?'),frmQ('upload','Envie a logo e referências da marca'),IM('Qual clima combina com a marca?',['Premium e elegante','Jovem e colorido','Natural e artesanal','Industrial']),REFSQ()],{curto:'Identidade'}),
 secOrcamento(['Até R$ 80 mil','R$ 80 a 200 mil','Acima de R$ 200 mil','Ainda não sei'])]}
]}

/* assinatura dos modelos antigos (seed original), para completar só os que
   ela nunca editou; modelo editado fica intacto e o novo entra ao lado */
const FRM_ANTIGOS={'Briefing Residencial':'4rydba','Briefing de Interiores':'s7ol6m','Briefing de Reforma':'ez12r9','Briefing Residencial Completo':'1ru0zk5','Briefing Corporativo':'17e2zct','Briefing de Clínica':'oh4zxe','Briefing Comercial':'uuc8dt'};
function frmAssinatura(t){const s=(t.secs||[]).map(x=>x.titulo+'|'+x.qs.map(q=>q.tipo+':'+q.titulo).join('~')).join('§');let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)}
function seedFrm(){
db.ftpl=db.ftpl||[];db.pform=db.pform||[];
if(db.cfg&&db.cfg.frmSeedV>=2)return;
const novos=frmModelosNovos();
if(!db.ftpl.length&&!(db.cfg&&db.cfg.frmSeeded)){
 db.ftpl=novos.map(m=>Object.assign({id:uid()},m));
}else{
 novos.forEach(m=>{
  if(db.ftpl.some(t=>t.chave===m.chave))return;
  const antigo=db.ftpl.find(t=>t.nome===m.nome&&!t.chave);
  if(antigo&&FRM_ANTIGOS[m.nome]===frmAssinatura(antigo)){
   /* nunca editado: completa no lugar, mantendo o id */
   Object.assign(antigo,m,{id:antigo.id,nome:m.nome});
  }else{
   const nome=antigo?(m.nomeNovo||m.nome+' (novo)'):m.nome;
   if(!db.ftpl.some(t=>t.nome===nome))db.ftpl.push(Object.assign({id:uid()},m,{nome}));
  }});
}
if(db.cfg){db.cfg.frmSeeded=1;db.cfg.frmSeedV=2}
save()}

/* ---------- Configurações: modelos (lista) e editor em página própria ---------- */
let frmEdit='',frmEditStep=0,frmPrev=false,frmPrevStep=0,frmOpen='',frmRespOpen='';
let frmPubTpl={},frmPubAmb={};
function frmCfgHtml(){
const l=db.ftpl||[];
return `<p class="more" style="margin-bottom:12px">Modelos de briefing reutilizáveis, por etapas. Na área do cliente de cada projeto você adiciona o modelo, escolhe os ambientes daquele projeto e ele aparece no portal para o cliente responder, com linha do tempo das etapas.</p>
<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="frmAdd()">+ Adicionar template</button></div>
${l.map(t=>`<div class="frm-row"><b>${esc(t.nome)}${t.desc?`<small style="display:block;color:var(--muted);font-weight:400">${esc(t.desc)}</small>`:''}</b><span class="frm-cnt">${frmCount(t)} perguntas${t.ambSel?' · por ambientes':''}</span>
<button class="btn ghost" onclick="frmEditOpen('${t.id}')">Editar</button>
<button class="btn ghost" onclick="frmDup('${t.id}')">Duplicar</button>
<button class="btn ghost" onclick="frmDel('${t.id}',this)">Excluir</button></div>`).join('')||'<p class="empty">Nenhum modelo ainda.</p>'}`}
function frmEditOpen(id){frmEdit=id;frmEditStep=0;frmPrev=false;frmPrevStep=0;nav('frmedit')}
function frmEditBack(){frmEdit='';frmEditStep=0;frmPrev=false;cfs='prj';cfO.frm=true;nav('cfg2')}
function frmEditGo(i){const t=frmTpl(frmEdit);if(!t||!t.secs.length)return;frmEditStep=Math.max(0,Math.min(i,t.secs.length-1));render();setTimeout(()=>{const box=document.querySelector('.bf-ed-steps'),cur=box&&box.querySelector('.bf-step.cur');if(box&&cur)box.scrollLeft=Math.max(0,cur.offsetLeft-(box.clientWidth-cur.clientWidth)/2);const el=box||document.querySelector('.bf-wrap');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},30)}
function vFrmEdit(){
const t=frmTpl(frmEdit);
if(!t)return `<div class="bf-page"><p class="empty">Modelo não encontrado.</p><button class="btn ghost" onclick="frmEditBack()">← Modelos de formulário</button></div>`;
const head=`<div class="tools" style="margin-bottom:16px"><button class="btn ghost" onclick="frmEditBack()">← Modelos de formulário</button>
<button class="btn ghost${frmPrev?' on':''}" onclick="frmPrev=!frmPrev;frmPrevStep=0;render()">${frmPrev?'Voltar a editar':'Pré-visualizar como o cliente vê'}</button></div>`;
if(frmPrev){
 const secs=t.ambSel?t.secs.filter(s=>!s.amb||FRM_AMB_PADRAO.includes(s.amb)):t.secs;
 return `<div class="bf-page">${head}<p class="more">Pré-visualização com os ambientes padrão (${FRM_AMB_PADRAO.map(frmAmbNome).join(', ')}). Ao enviar para um projeto, você escolhe os ambientes dele.</p>
 ${frmFormHtml({nome:t.nome,sub:t.sub,desc:t.desc,secs,resp:frmPrevResp,ambientes:t.ambSel?FRM_AMB_PADRAO:[]},true,{})}</div>`}
const subEd=t.sub||String(t.nome||'').replace(/^Briefing\s+(de\s+)?/i,'').toLowerCase();
frmEditStep=t.secs.length?Math.max(0,Math.min(frmEditStep,t.secs.length-1)):0;
const si=frmEditStep,s=t.secs[si];
const edTimeline=t.secs.length?`<div class="bf-steps bf-ed-steps" role="navigation" aria-label="Etapas do modelo">${t.secs.map((x,i)=>`
<button type="button" class="bf-step${i===si?' cur':''}" onclick="frmEditGo(${i})" aria-current="${i===si?'step':'false'}" title="${esc(x.titulo)}">
<span class="bf-dot">${i+1}</span><small>${esc(x.curto||x.titulo)}</small></button>`).join('')}</div>
<p class="bf-prog">Editando a etapa ${si+1} de ${t.secs.length} · ${s?s.qs.filter(q=>q.tipo!=='info').length:0} perguntas nesta etapa</p>`:'';
const edNav=t.secs.length?`<div class="bf-ed-nav">
${si>0?`<button type="button" class="btn ghost" onclick="frmEditGo(${si-1})">← Etapa anterior</button>`:'<span></span>'}
${si<t.secs.length-1?`<button type="button" class="btn" onclick="frmEditGo(${si+1})">Próxima etapa →</button>`:'<span></span>'}
</div>`:'';
return `<div class="bf-page">${head}
<div class="bf-wrap bf-edit">
<div class="bf-head"><div><h2 class="bf-title">BRIEFING</h2><p class="bf-sub">${esc(subEd)}</p></div>
<span class="bf-sign">@arqnathalialimberger</span></div>
<div class="bf-box">
<div class="frm-grid">
<div><label>Nome do modelo</label><input class="ci" style="width:100%;font-weight:700" value="${esc(t.nome)}" onchange="frmSet('${t.id}','nome',this.value)"></div>
<div><label>Subtítulo em script (ex.: interiores residencial)</label><input class="ci" style="width:100%" value="${esc(t.sub||'')}" onchange="frmSet('${t.id}','sub',this.value)"></div>
<div style="grid-column:1/-1"><label>Descrição para o cliente</label><input class="ci" style="width:100%" value="${esc(t.desc||'')}" onchange="frmSet('${t.id}','desc',this.value)"></div></div>
<label class="bf-ed-check"><input type="checkbox"${t.ambSel?' checked':''} onchange="frmSet('${t.id}','ambSel',this.checked)">
<span><b>Selecionar ambientes ao enviar</b><br><small style="color:var(--muted)">Etapas marcadas como ambiente só aparecem no briefing se você selecionar aquele ambiente para o projeto. As etapas gerais sempre aparecem.</small></span></label>
<p class="bf-ed-meta">${frmCount(t)} perguntas em ${t.secs.length} etapas · alterações valem para os próximos envios; formulários já publicados no portal mantêm as perguntas originais.</p>
</div>
${edTimeline}
<div class="bf-ed-add">
<button class="btn" onclick="frmSecAdd('${t.id}')">+ Adicionar etapa</button>
<select class="ci" id="frm-amb-add" aria-label="Ambiente para adicionar">${FRM_AMB.filter(a=>!t.secs.some(s=>s.amb===a[0])).map(a=>`<option value="${a[0]}">${a[1]}</option>`).join('')}</select>
<button class="btn ghost" onclick="frmSecAmbAdd('${t.id}')">+ Adicionar etapa de ambiente pronta</button>
</div>
${s?`<section class="bf-ed-sec">
<p class="bf-etapa">Etapa ${si+1}${s.amb?' · Ambiente: '+esc(frmAmbNome(s.amb)):''}</p>
<div class="hd">
<input class="ci bf-ed-sec-t" value="${esc(s.titulo)}" onchange="frmSecSet('${t.id}','${s.id}','titulo',this.value)" aria-label="Título da etapa">
<button class="btn ghost" onclick="frmSecMove('${t.id}',${si},-1)" aria-label="Subir etapa">↑</button>
<button class="btn ghost" onclick="frmSecMove('${t.id}',${si},1)" aria-label="Descer etapa">↓</button>
<button class="btn ghost" onclick="frmSecDup('${t.id}','${s.id}')">Duplicar</button>
<button class="btn ghost" onclick="frmSecDel('${t.id}','${s.id}',this)">Excluir etapa</button></div>
<div class="frm-grid" style="margin-bottom:4px">
<div><label>Nome curto (linha do tempo)</label><input class="ci" style="width:100%" placeholder="Nome curto (linha do tempo)" value="${esc(s.curto||'')}" onchange="frmSecSet('${t.id}','${s.id}','curto',this.value)" aria-label="Nome curto da etapa"></div>
<div><label>Tipo de etapa</label><select class="ci" style="width:100%" onchange="frmSecSet('${t.id}','${s.id}','amb',this.value)" aria-label="Ambiente da etapa">
<option value=""${!s.amb?' selected':''}>Etapa geral</option>
${FRM_AMB.map(a=>`<option value="${a[0]}"${s.amb===a[0]?' selected':''}>Ambiente: ${a[1]}</option>`).join('')}</select></div>
<div style="grid-column:1/-1"><label>Descrição da etapa (opcional)</label><input class="ci" style="width:100%" placeholder="Descrição da etapa (opcional)" value="${esc(s.desc||'')}" onchange="frmSecSet('${t.id}','${s.id}','desc',this.value)"></div></div>
${s.qs.map((q,qi)=>frmQEdHtml(t,s,q,qi)).join('')}
<button class="lnk" style="margin:14px 0 0" onclick="frmQAdd('${t.id}','${s.id}')">+ Adicionar pergunta nesta etapa</button></section>${edNav}`:'<p class="bf-ed-empty">Nenhuma etapa ainda. Adicione uma etapa abaixo.</p>'}
<div class="bf-foot">@arqnathalialimberger</div>
</div></div>`}
let frmPrevResp={};
function frmAdd(){const t={id:uid(),nome:'Novo formulário',sub:'',desc:'',ambSel:false,secs:[frmSec('Dados e moradores',[frmQ('longa','Sua primeira pergunta')],{curto:'Dados'})]};db.ftpl.push(t);save();frmEditOpen(t.id)}
function frmDup(id){const t=frmTpl(id);if(!t)return;const c=clone(t);c.id=uid();c.nome=t.nome+' (cópia)';delete c.chave;c.secs.forEach(s=>{s.id=uid();s.qs.forEach(q=>{q.id=uid();q.ops.forEach(o=>o.id=uid())})});db.ftpl.push(c);save();render();toast('Modelo duplicado.')}
function frmDel(id,btn){if(!sure(btn,'frmd'+id))return;db.ftpl=db.ftpl.filter(t=>t.id!==id);if(frmEdit===id){frmEdit='';frmEditStep=0}save();render()}
function frmSet(id,f,v){const t=frmTpl(id);if(t){t[f]=v;save();render()}}
function frmSecSet(tid,sid,f,v){const s=frmTpl(tid).secs.find(x=>x.id===sid);if(s){s[f]=v;save();if(['curto','titulo','amb'].includes(f))render()}}
function frmMove(arr,i,d){const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];save();render()}
function frmSecAdd(tid){const t=frmTpl(tid);t.secs.push(frmSec('Nova etapa',[],{curto:'Nova etapa'}));save();frmEditGo(t.secs.length-1)}
function frmSecAmbAdd(tid){const sel=document.getElementById('frm-amb-add');if(!sel||!sel.value){toast('Todos os ambientes já estão neste modelo.');return}
const s=frmAmbSec(sel.value);if(s){const t=frmTpl(tid);t.secs.push(s);save();frmEditGo(t.secs.length-1);toast('Etapa de '+frmAmbNome(sel.value)+' adicionada com as perguntas prontas.')}}
function frmSecDup(tid,sid){const t=frmTpl(tid),i=t.secs.findIndex(s=>s.id===sid),c=clone(t.secs[i]);c.id=uid();c.titulo+=' (cópia)';c.qs.forEach(q=>{q.id=uid();q.ops.forEach(o=>o.id=uid())});t.secs.splice(i+1,0,c);save();frmEditGo(i+1)}
function frmSecDel(tid,sid,btn){if(!sure(btn,'frms'+sid))return;const t=frmTpl(tid);t.secs=t.secs.filter(s=>s.id!==sid);frmEditStep=t.secs.length?Math.min(frmEditStep,t.secs.length-1):0;save();render()}
function frmSecMove(tid,i,d){const t=frmTpl(tid),j=i+d;if(!t||j<0||j>=t.secs.length)return;[t.secs[i],t.secs[j]]=[t.secs[j],t.secs[i]];save();frmEditGo(j)}
function frmQAdd(tid,sid){frmTpl(tid).secs.find(s=>s.id===sid).qs.push(frmQ('longa','Nova pergunta'));save();render()}
function frmQFind(tid,sid,qid){return frmTpl(tid).secs.find(s=>s.id===sid).qs.find(q=>q.id===qid)}
function frmQSet(tid,sid,qid,f,v){const q=frmQFind(tid,sid,qid);if(!q)return;q[f]=v;if(['unica','multi','imagem','imagens'].includes(q.tipo)&&!q.ops.length)q.ops=[{id:uid(),txt:'Opção 1',img:''},{id:uid(),txt:'Opção 2',img:''}];save();render()}
function frmQDel(tid,sid,qid,btn){if(!sure(btn,'frmq'+qid))return;const s=frmTpl(tid).secs.find(x=>x.id===sid);s.qs=s.qs.filter(q=>q.id!==qid);save();render()}
function frmQDup(tid,sid,qid){const s=frmTpl(tid).secs.find(x=>x.id===sid),i=s.qs.findIndex(q=>q.id===qid),c=clone(s.qs[i]);c.id=uid();c.ops.forEach(o=>o.id=uid());s.qs.splice(i+1,0,c);save();render()}
function frmOpAdd(tid,sid,qid){frmQFind(tid,sid,qid).ops.push({id:uid(),txt:'Nova opção',img:''});save();render()}
function frmOpSet(tid,sid,qid,oid,v){const o=frmQFind(tid,sid,qid).ops.find(x=>x.id===oid);if(o){o.txt=v;save()}}
function frmOpDel(tid,sid,qid,oid){const q=frmQFind(tid,sid,qid);q.ops=q.ops.filter(o=>o.id!==oid);save();render()}
async function frmImg(inp,apply){const f=inp.files&&inp.files[0];if(!f)return;toast('Enviando imagem…');try{const url=await imgUp(f);apply(url);save();render()}catch(e){toast('Não foi possível enviar a imagem.')}}
function frmQImg(inp,tid,sid,qid){frmImg(inp,u=>{frmQFind(tid,sid,qid).img=u})}
function frmOpImg(inp,tid,sid,qid,oid){frmImg(inp,u=>{frmQFind(tid,sid,qid).ops.find(o=>o.id===oid).img=u})}
function frmQEdHtml(t,s,q,qi){
const comOps=['unica','multi','imagem','imagens'].includes(q.tipo);
return `<div class="frm-ed"><div class="hd"><b>• ${qi+1}.</b>
<select class="ci" onchange="frmQSet('${t.id}','${s.id}','${q.id}','tipo',this.value)">${FRM_TIPOS.map(([v,l])=>`<option value="${v}"${v===q.tipo?' selected':''}>${l}</option>`).join('')}</select>
<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" style="width:auto"${q.obrig?' checked':''} onchange="frmQSet('${t.id}','${s.id}','${q.id}','obrig',this.checked)"> Obrigatória</label>
${comOps?`<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" style="width:auto"${q.outro?' checked':''} onchange="frmQSet('${t.id}','${s.id}','${q.id}','outro',this.checked)"> Opção “Outro” com texto</label>`:''}
<span style="flex:1"></span>
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs.find(x=>x.id==='${s.id}').qs,${qi},-1)" aria-label="Subir">↑</button>
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs.find(x=>x.id==='${s.id}').qs,${qi},1)" aria-label="Descer">↓</button>
<button class="btn ghost" onclick="frmQDup('${t.id}','${s.id}','${q.id}')">Duplicar</button>
<button class="btn ghost" onclick="frmQDel('${t.id}','${s.id}','${q.id}',this)">Excluir</button></div>
<div class="frm-grid"><div><label>Pergunta</label><input class="ci bf-ed-q-t" style="width:100%" value="${esc(q.titulo)}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','titulo',this.value)"></div>
<div><label>Ajuda / explicação (opcional)</label><input class="ci" style="width:100%" value="${esc(q.ajuda||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','ajuda',this.value)"></div></div>
<div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${q.img?`<img src="${esc(q.img)}" style="width:110px;height:76px;object-fit:cover;border-radius:10px" alt="">`:''}
<label class="btn ghost" style="cursor:pointer">📷 ${q.img?'Trocar imagem da pergunta':'Adicionar imagem à pergunta'}<input type="file" accept="image/*" style="display:none" onchange="frmQImg(this,'${t.id}','${s.id}','${q.id}')"></label>
${q.img?`<button class="btn ghost" onclick="frmQSet('${t.id}','${s.id}','${q.id}','img','')">Remover imagem</button>`:''}</div>
${comOps?`<div style="margin-top:12px"><label>Opções${q.tipo.startsWith('imagem')?' (com imagem de referência em cada cartão, adicione as fotos)':''}</label>
${q.ops.map(o=>`<div class="frm-op"><span class="cir${q.tipo==='multi'||q.tipo==='imagens'?' sq':''}" aria-hidden="true"></span>${o.img?`<img src="${esc(o.img)}" alt="">`:''}
<input class="ci" value="${esc(o.txt)}" onchange="frmOpSet('${t.id}','${s.id}','${q.id}','${o.id}',this.value)">
<label class="btn ghost" style="cursor:pointer">📷 Imagem<input type="file" accept="image/*" style="display:none" onchange="frmOpImg(this,'${t.id}','${s.id}','${q.id}','${o.id}')"></label>
<button class="x" onclick="frmOpDel('${t.id}','${s.id}','${q.id}','${o.id}')" aria-label="Excluir opção">×</button></div>`).join('')}
<button class="lnk" onclick="frmOpAdd('${t.id}','${s.id}','${q.id}')">+ Adicionar opção</button></div>`:''}
${q.tipo==='escala'?`<div class="frm-grid" style="margin-top:12px">
<div><label>De</label><input type="number" class="ci" style="width:100%" value="${q.min}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','min',Number(this.value)||1)"></div>
<div><label>Até</label><input type="number" class="ci" style="width:100%" value="${q.max}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','max',Number(this.value)||5)"></div>
<div><label>Rótulo do menor</label><input class="ci" style="width:100%" value="${esc(q.rotMin||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','rotMin',this.value)"></div>
<div><label>Rótulo do maior</label><input class="ci" style="width:100%" value="${esc(q.rotMax||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','rotMax',this.value)"></div></div>`:''}
</div>`}

/* ---------- Área do cliente no projeto: publicar escolhendo ambientes ---------- */
function frmStatus(f){if(f.status==='respondido')return['Respondido','ok'];if(f.resp&&Object.values(f.resp).some(v=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)))return['Em preenchimento',''];return['Não respondido','']}
function frmProjHtml(p){
const l=(db.pform||[]).filter(f=>f.pid===p.id),tpls=db.ftpl||[];
const selId=frmPubTpl[p.id]&&frmTpl(frmPubTpl[p.id])?frmPubTpl[p.id]:(tpls[0]||{}).id;
const t=frmTpl(selId);
const ambs=t&&t.ambSel?[...new Set(t.secs.filter(s=>s.amb).map(s=>s.amb))]:[];
if(t&&t.ambSel&&!frmPubAmb[p.id])frmPubAmb[p.id]=FRM_AMB_PADRAO.filter(a=>ambs.includes(a));
const escolhidos=t&&t.ambSel?(frmPubAmb[p.id]||[]):[];
const secsPub=t?t.secs.filter(s=>!s.amb||escolhidos.includes(s.amb)):[];
const nPerg=secsPub.reduce((a,s)=>a+s.qs.filter(q=>q.tipo!=='info').length,0);
return `<h2 style="margin-top:28px">Formulários de briefing</h2>
<p class="more" style="margin-bottom:12px">Escolha o modelo e, nos briefings por ambientes, marque só os ambientes deste projeto. Ele aparece na aba Formulários do portal, por etapas, e as respostas ficam aqui. Editar o modelo depois não altera formulários já publicados.</p>
<div class="tools" style="margin-bottom:6px;flex-wrap:wrap"><select class="ci" id="frm-sel-${p.id}" aria-label="Modelo de formulário" onchange="frmPubTpl['${p.id}']=this.value;frmPubAmb['${p.id}']=null;render()">${tpls.map(x=>`<option value="${x.id}"${x.id===selId?' selected':''}>${esc(x.nome)}</option>`).join('')}</select>
<label style="display:flex;gap:6px;align-items:center;margin:0">Cliente responde em <input type="number" min="1" class="ci" id="frm-dias-${p.id}" style="width:64px" value="5" aria-label="Prazo do cliente em dias úteis"> dias úteis</label>
<button class="btn" onclick="frmPublish('${p.id}')">+ Adicionar ao portal</button>
<button class="btn ghost" onclick="cfs='prj';cfO.frm=true;nav('cfg2')">Gerenciar modelos</button>
${t?`<span class="frm-cnt">${nPerg} perguntas em ${secsPub.length} etapas</span>`:''}</div>
${t&&t.ambSel?`<p class="more" style="margin:8px 0 0">Ambientes deste projeto:</p>
<div class="frm-ambsel">${ambs.map(a=>`<label class="${escolhidos.includes(a)?'on':''}"><input type="checkbox"${escolhidos.includes(a)?' checked':''} onchange="frmAmbTog('${p.id}','${a}',this.checked)"> ${esc(frmAmbNome(a))}</label>`).join('')}</div>`:''}
${l.map(f=>{const[st,cls]=frmStatus(f);return `<div class="frm-row"><b>${esc(f.nome)}<small style="display:block;color:var(--muted);font-weight:400">Publicado em ${fd(iso(new Date(f.criadoEm)))}${f.prazo&&f.status!=='respondido'?' · cliente responde até '+fd(f.prazo):''}${f.respondidoEm?' · respondido em '+fd(iso(new Date(f.respondidoEm))):''}${f.ambientes&&f.ambientes.length?' · '+f.ambientes.map(frmAmbNome).join(', '):''}</small></b>
<span class="frm-st ${cls}">${st}</span>
<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" style="width:auto"${f.ativo?' checked':''} onchange="frmAtivo('${f.id}',this.checked)"> Visível no portal</label>
<button class="btn ghost" onclick="frmRespOpen=frmRespOpen==='${f.id}'?'':'${f.id}';render()">${frmRespOpen===f.id?'Fechar respostas':'Ver respostas'}</button>
<button class="btn ghost" onclick="frmPubDel('${f.id}',this)">Excluir</button></div>
${frmRespOpen===f.id?frmRespHtml(f):''}`}).join('')||'<p class="empty">Nenhum formulário neste projeto ainda.</p>'}`}
function frmAmbTog(pid,amb,on){const a=frmPubAmb[pid]||(frmPubAmb[pid]=[]);frmPubAmb[pid]=on?[...new Set([...a,amb])]:a.filter(x=>x!==amb);render()}
function frmPublish(pid){const sel=document.getElementById('frm-sel-'+pid),t=sel&&frmTpl(sel.value);if(!t){toast('Crie um modelo em Configurações primeiro.');return}
let ambientes=[];
if(t.ambSel){ambientes=frmPubAmb[pid]||[];
 if(!ambientes.length){toast('Selecione pelo menos um ambiente deste projeto.');return}}
const secs=clone(t.secs.filter(s=>!s.amb||ambientes.includes(s.amb)));
const dias=Math.max(1,Math.floor(Number((document.getElementById('frm-dias-'+pid)||{}).value)||5));
const f={id:uid(),pid,tplId:t.id,nome:t.nome,sub:t.sub||'',desc:t.desc||'',secs,ambientes,etapa:0,ativo:true,status:'aberto',resp:{},criadoEm:Date.now(),respondidoEm:0,prazoDias:dias};
/* marco do cliente no planejamento, com o prazo escolhido no envio */
const proj=db.projects.find(x=>x.id===pid);
if(proj&&typeof marcoCriar==='function'){const m=marcoCriar(proj,{tipo:'Briefing',titulo:'Responder '+t.nome,prazoDias:dias,origem:'briefing',refId:f.id});f.prazo=m.prazo;f.marcoId=m.id}
db.pform.push(f);save();render();toast('Briefing publicado no portal do cliente, com '+secs.length+' etapas. Prazo do cliente: '+dias+' dias úteis'+(f.prazo?' (até '+fd(f.prazo)+')':'')+'.')}
function frmAtivo(id,on){const f=frmPub(id);if(f){f.ativo=on;save();render()}}
function frmPubDel(id,btn){if(!sure(btn,'frmp'+id))return;const f=frmPub(id);
db.pform=db.pform.filter(x=>x.id!==id);
/* excluiu o briefing, sai o marco aberto dele pra não virar pendência fantasma */
if(f){const proj=db.projects.find(x=>x.id===f.pid);if(proj&&typeof marcosDe==='function'){proj.marcosCli=marcosDe(proj).filter(m=>!(m.refId===id&&marcoAberto(m)));if(proj.aguard&&!marcosDe(proj).some(m=>m.id===proj.aguard.marcoId))delete proj.aguard}}
save();render()}
function frmRespTxt(f,q,v){
if(v==null||v===''||(Array.isArray(v)&&!v.length))return '<span style="color:var(--muted)">Sem resposta</span>';
if(q.tipo==='upload')return `<span class="bf-thumbs" style="margin-left:0">${v.map(u=>`<figure><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Referência do cliente"></a></figure>`).join('')}</span>`;
const rot=id=>id==='__outro'?'Outro'+((f.resp||{})[q.id+'_outro']?': '+f.resp[q.id+'_outro']:''):((q.ops.find(x=>x.id===id)||{}).txt||id);
if(Array.isArray(v))return esc(v.map(rot).join(', '));
if(['unica','imagem'].includes(q.tipo))return esc(rot(v));
if(q.tipo==='simnao')return v?'Sim':'Não';
return esc(String(v)).replace(/\n/g,'<br>')}
function frmRespHtml(f){
return `<div class="tcard" style="margin:-4px 0 14px"><h3>Respostas · ${esc(f.nome)}</h3>
${f.ambientes&&f.ambientes.length?`<p class="more">Ambientes: ${f.ambientes.map(frmAmbNome).join(', ')}</p>`:''}
${f.secs.map(s=>`<h4 class="qh">${esc(s.titulo)}</h4>${s.qs.filter(q=>q.tipo!=='info').map(q=>`<div style="margin-bottom:12px"><b>${esc(q.titulo)}</b><div style="margin-top:2px">${frmRespTxt(f,q,(f.resp||{})[q.id])}</div></div>`).join('')}`).join('')}</div>`}

/* ---------- Portal do cliente: briefing por etapas ---------- */
function frmPortalHtml(p){
const l=(db.pform||[]).filter(f=>f.pid===p.id&&f.ativo);
const aberto=l.find(f=>f.id===frmOpen);
if(aberto)return `<button class="lnk" style="margin:0 0 12px" onclick="frmOpen='';render()">← Formulários</button>`+
 frmFormHtml(aberto,false,{cliente:cn(p.cid),projeto:p.nome});
return `<h2>Formulários</h2><p class="more" style="margin-bottom:14px">Responda com calma, etapa por etapa. Suas respostas ficam salvas enquanto você preenche, pode parar e continuar depois.</p>
${l.map(f=>{const[st,cls]=frmStatus(f);return `<div class="frm-row"><b>${esc(f.nome)}<small style="display:block;color:var(--muted);font-weight:400">${f.secs.length} etapas · ${frmCount(f)} perguntas${f.prazo&&f.status!=='respondido'?' · responda até '+fd(f.prazo):''}${f.desc?' · '+esc(f.desc):''}</small></b>
<span class="frm-st ${cls}">${st}</span>
<button class="btn" onclick="frmOpen='${f.id}';render()">${f.status==='respondido'?'Ver / editar respostas':'Responder'}</button></div>`}).join('')||'<p class="empty">Nenhum formulário por aqui no momento.</p>'}`}
function frmPendCount(p){return (db.pform||[]).filter(f=>f.pid===p.id&&f.ativo&&f.status!=='respondido').length}
function frmRespondida(f,q){const v=(f.resp||{})[q.id];return !(v==null||v===''||(Array.isArray(v)&&!v.length))}
function frmEtapaOk(f,s){return s.qs.every(q=>!q.obrig||q.tipo==='info'||frmRespondida(f,q))}
function frmFormHtml(f,preview,ctx){
ctx=ctx||{};
const resp=f.resp||{};
const total=f.secs.length+1; /* + revisão */
let etapa=preview?frmPrevStep:(f.etapa||0);
etapa=Math.max(0,Math.min(etapa,total-1));
const sub=f.sub||String(f.nome||'').replace(/^Briefing\s+(de\s+)?/i,'').toLowerCase();
const respondidas=f.secs.reduce((a,s)=>a+s.qs.filter(q=>q.tipo!=='info'&&frmRespondida(f,q)).length,0);
const passos=[...f.secs.map((s,i)=>({titulo:s.curto||s.titulo,ok:frmEtapaOk(f,s)&&s.qs.some(q=>q.tipo!=='info'&&frmRespondida(f,q))})),
 {titulo:'Revisão e envio',ok:f.status==='respondido'}];
const timeline=`<div class="bf-steps" role="navigation" aria-label="Etapas do briefing">${passos.map((p,i)=>`
<button type="button" class="bf-step${i===etapa?' cur':p.ok?' done':''}" onclick="frmGo('${f.id||'prev'}',${i},${preview?1:0})" aria-current="${i===etapa?'step':'false'}">
<span class="bf-dot">${p.ok&&i!==etapa?'✓':i+1}</span><small>${esc(p.titulo)}</small></button>`).join('')}</div>
<p class="bf-prog">Etapa ${etapa+1} de ${total} · ${respondidas} de ${frmCount(f)} perguntas respondidas${preview?' · pré-visualização, nada é salvo':''}</p>`;
let corpo='';
if(etapa<f.secs.length){
 const s=f.secs[etapa];
 corpo=`<p class="bf-etapa">Etapa ${etapa+1}</p><h3 class="bf-etapa-t">${esc(s.titulo)}</h3>
 ${s.desc?`<p class="bf-etapa-d">${esc(s.desc)}</p>`:''}
 ${s.qs.map(q=>frmQHtml(f,q,resp[q.id],preview)).join('')}`;
}else{
 corpo=`<p class="bf-etapa">Última etapa</p><h3 class="bf-etapa-t">Revisão e envio</h3>
 <p class="bf-etapa-d">Confira suas respostas. Para ajustar alguma, toque na etapa na linha do tempo ou em “Editar”.</p>
 ${f.status==='respondido'?`<div class="att" style="margin:14px 0"><b>Respostas enviadas. Obrigado!</b><div style="margin-top:4px">Você pode ajustar qualquer resposta e enviar de novo quando quiser.</div></div>`:''}
 ${f.secs.map((s,i)=>`<div class="bf-rev"><h5>${esc(s.titulo)} <button type="button" class="lnk" onclick="frmGo('${f.id||'prev'}',${i},${preview?1:0})">Editar</button></h5>
 ${s.qs.filter(q=>q.tipo!=='info').map(q=>`<div style="margin-bottom:10px"><b>${esc(q.titulo)}</b>${q.obrig&&!frmRespondida(f,q)?' <span class="frm-req">* falta responder</span>':''}<div style="margin-top:2px">${frmRespTxt(f,q,resp[q.id])}</div></div>`).join('')}</div>`).join('')}`;
}
const nav=`<div class="bf-nav">
${etapa>0?`<button type="button" class="btn ghost" onclick="frmGo('${f.id||'prev'}',${etapa-1},${preview?1:0})">← Voltar</button>`:'<span></span>'}
${etapa<f.secs.length
 ?`<button type="button" class="btn" onclick="frmNext('${f.id||'prev'}',${etapa},${preview?1:0})">${etapa===f.secs.length-1?'Ir para a revisão':'Continuar'} →</button>`
 :preview?'<span class="more">Na versão do cliente, aqui fica o botão de enviar.</span>'
 :`<button type="button" class="btn" onclick="frmSubmit('${f.id}')">${f.status==='respondido'?'Enviar novamente':'Enviar respostas'}</button>`}
</div>`;
return `<div class="bf-wrap">
<div class="bf-head"><div><h2 class="bf-title">BRIEFING</h2><p class="bf-sub">${esc(sub)}</p></div>
<span class="bf-sign">@arqnathalialimberger</span></div>
<div class="bf-box">
${ctx.cliente?`<div>Cliente: <b>${esc(ctx.cliente)}</b></div>`:''}
${ctx.projeto?`<div>Projeto: <b>${esc(ctx.projeto)}</b></div>`:''}
${f.ambientes&&f.ambientes.length?`<div>Ambientes: <b>${f.ambientes.map(frmAmbNome).join(' · ')}</b></div>`:''}
${!ctx.cliente&&!ctx.projeto&&!(f.ambientes&&f.ambientes.length)?`<div>Cliente:</div>`:''}
</div>
${f.desc&&etapa===0?`<p class="bf-desc">${esc(f.desc)}</p>`:''}
${timeline}${corpo}${nav}
<div class="bf-foot">@arqnathalialimberger</div></div>`}
function frmGo(fid,etapa,preview){
if(preview){frmPrevStep=etapa}
else{const f=frmPub(fid);if(!f)return;f.etapa=etapa;f.atualizadoEm=Date.now();save()}
render();
setTimeout(()=>{const el=document.querySelector('.bf-wrap');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},30)}
function frmNext(fid,etapa,preview){
const f=preview?null:frmPub(fid);
const secs=preview?null:f.secs;
if(!preview){
 const s=secs[etapa];
 const falta=s.qs.find(q=>q.obrig&&q.tipo!=='info'&&!frmRespondida(f,q));
 if(falta){toast('Falta responder: '+falta.titulo);return}}
frmGo(fid,etapa+1,preview)}
function frmQHtml(f,q,v,preview){
const fid=f.id||'prev',set=preview?`frmPrevSet('${q.id}',`:`frmAns('${fid}','${q.id}',`;
const tog=oid=>preview?`frmPrevTog('${q.id}','${oid}')`:`frmTog('${fid}','${q.id}','${oid}')`;
let body='';
if(q.tipo==='info')body=`${q.ajuda?`<p style="margin:0 0 0 14px">${esc(q.ajuda)}</p>`:''}`;
else if(q.tipo==='curta')body=`<input class="bf-txt" value="${esc(v||'')}" onchange="${set}this.value)" placeholder="Sua resposta">`;
else if(q.tipo==='longa')body=`<textarea class="bf-txt" onchange="${set}this.value)" placeholder="Sua resposta">${esc(v||'')}</textarea>`;
else if(q.tipo==='simnao')body=`<div class="bf-opts">${[['Sim',true],['Não',false]].map(([l,val])=>`<button type="button" class="bf-opt${v===val?' on':''}" onclick="${set}${val})"><span class="cir">${v===val?'●':''}</span>${l}</button>`).join('')}</div>`;
else if(q.tipo==='unica'||q.tipo==='multi'){
 const arr=q.tipo==='multi'?(Array.isArray(v)?v:[]):[v];
 const ops=q.outro?[...q.ops,{id:'__outro',txt:'Outro'}]:q.ops;
 body=`<div class="bf-opts">${ops.map(o=>`<button type="button" class="bf-opt${arr.includes(o.id)?' on':''}" onclick="${q.tipo==='multi'?tog(o.id):`${set}'${o.id}')`}"><span class="cir${q.tipo==='multi'?' sq':''}">${arr.includes(o.id)?(q.tipo==='multi'?'✓':'●'):''}</span>${esc(o.txt)}</button>`).join('')}</div>
 ${q.outro&&arr.includes('__outro')?`<input class="bf-txt" style="margin-top:10px" value="${esc((f.resp||{})[q.id+'_outro']||'')}" onchange="${preview?`frmPrevSet('${q.id}_outro',this.value)`:`frmAns('${fid}','${q.id}_outro',this.value)`}" placeholder="Outro: escreva aqui">`:''}`}
else if(q.tipo==='imagem'||q.tipo==='imagens'){const arr=q.tipo==='imagens'?(Array.isArray(v)?v:[]):[v];
body=`<div class="bf-cards">${q.ops.map(o=>`<button type="button" class="bf-card${arr.includes(o.id)?' on':''}" onclick="${q.tipo==='imagens'?tog(o.id):`${set}'${o.id}')`}">
${o.img?`<img src="${esc(o.img)}" alt="${esc(o.txt)}">`:`<span class="ph">Imagem de referência</span>`}<span class="lbl"><span class="cir" style="flex:none;width:17px;height:17px;border:2px solid var(--ink);border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;color:#fff;${arr.includes(o.id)?'background:var(--brand);border-color:var(--brand)':''}">${arr.includes(o.id)?'●':''}</span>${esc(o.txt)}</span></button>`).join('')}</div>`}
else if(q.tipo==='escala'){const nums=[];for(let i=q.min;i<=q.max;i++)nums.push(i);
body=`<div class="bf-scale">${q.rotMin?`<small style="color:var(--muted)">${esc(q.rotMin)}</small>`:''}${nums.map(n=>`<button type="button" class="${v===n?'on':''}" onclick="${set}${n})">${n}</button>`).join('')}${q.rotMax?`<small style="color:var(--muted)">${esc(q.rotMax)}</small>`:''}</div>`}
else if(q.tipo==='upload'){const arr=Array.isArray(v)?v:[];
body=`<label class="btn ghost" style="cursor:pointer;margin-left:14px">📷 Adicionar imagens de referência<input type="file" accept="image/*" multiple style="display:none" onchange="${preview?'toast(\'Pré-visualização: o cliente envia as imagens por aqui.\')':`frmUpload(this,'${fid}','${q.id}')`}"></label>
${arr.length?`<div class="bf-thumbs">${arr.map((u,i)=>`<figure><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Referência"></a><button class="x" onclick="frmUpDel('${fid}','${q.id}',${i})" aria-label="Remover imagem">×</button></figure>`).join('')}</div>`:''}`}
return `<div class="bf-q"><h4>${esc(q.titulo)}${q.obrig?' <span class="frm-req">*</span>':''}</h4>
${q.ajuda&&q.tipo!=='info'?`<p class="bf-help">${esc(q.ajuda)}</p>`:''}
${q.img?`<img src="${esc(q.img)}" style="width:100%;max-height:320px;object-fit:cover;border-radius:12px;margin:0 0 12px 14px;max-width:calc(100% - 14px)" alt="">`:''}${body}</div>`}
function frmPrevSet(qid,v){frmPrevResp[qid]=v;render()}
function frmPrevTog(qid,oid){const a=Array.isArray(frmPrevResp[qid])?frmPrevResp[qid]:[];frmPrevResp[qid]=a.includes(oid)?a.filter(x=>x!==oid):[...a,oid];render()}
function frmAns(fid,qid,v){const f=frmPub(fid);if(!f)return;f.resp=f.resp||{};f.resp[qid]=v;f.atualizadoEm=Date.now();save();render()}
function frmTog(fid,qid,oid){const f=frmPub(fid);if(!f)return;f.resp=f.resp||{};const a=Array.isArray(f.resp[qid])?f.resp[qid]:[];f.resp[qid]=a.includes(oid)?a.filter(x=>x!==oid):[...a,oid];f.atualizadoEm=Date.now();save();render()}
async function frmUpload(inp,fid,qid){const f=frmPub(fid);if(!f||!inp.files.length)return;toast('Enviando imagens…');
f.resp=f.resp||{};const arr=Array.isArray(f.resp[qid])?f.resp[qid]:[];
for(const file of inp.files){try{arr.push(await imgUp(file))}catch(e){toast('Uma imagem não foi enviada.')}}
f.resp[qid]=arr;f.atualizadoEm=Date.now();save();render()}
function frmUpDel(fid,qid,i){const f=frmPub(fid);if(!f)return;f.resp[qid]=(f.resp[qid]||[]).filter((_,j)=>j!==i);save();render()}
function frmSubmit(fid){const f=frmPub(fid);if(!f)return;
for(let i=0;i<f.secs.length;i++){const falta=f.secs[i].qs.find(q=>q.obrig&&q.tipo!=='info'&&!frmRespondida(f,q));
 if(falta){toast('Falta responder: '+falta.titulo);frmGo(fid,i,0);return}}
f.status='respondido';f.respondidoEm=Date.now();f.etapa=f.secs.length;
if(typeof marcoFecharRef==='function')marcoFecharRef(f.pid,f.id);
const p=db.projects.find(x=>x.id===f.pid)||{};
notify('@owner',(cn(p.cid)||'O cliente')+' respondeu o briefing “'+f.nome+'”.',f.pid,'acli:'+f.pid);
save();render();toast('Respostas enviadas ao escritório. Obrigado!')}
