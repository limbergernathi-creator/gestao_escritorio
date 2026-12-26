/* briefing.js - Formulários de briefing editáveis com imagens.
   Modelos em Configurações (db.ftpl), publicação por projeto na Área do
   cliente (db.pform, com cópia das perguntas) e resposta no portal.
   Sem schema novo: ftpl/pform sincronizam como as demais coleções. */
(function(){if(document.getElementById('frm-css'))return;const s=document.createElement('style');s.id='frm-css';s.textContent=`
.frm-row{display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--card,#fff);border:1px solid var(--line,#e7ded2);border-radius:14px;margin-bottom:8px;flex-wrap:wrap}
.frm-row b{flex:1;min-width:180px}.frm-cnt{color:var(--muted);font-size:13px;background:var(--chip);border-radius:999px;padding:4px 12px;white-space:nowrap}
.frm-sec{margin:22px 0 10px}.frm-sec h3{margin:0 0 2px}.frm-q{background:var(--card,#fff);border:1px solid var(--line,#e7ded2);border-radius:16px;padding:16px;margin-bottom:12px}
.frm-q h4{margin:0 0 4px;font-size:16px}.frm-help{color:var(--muted);font-size:13px;margin:0 0 10px}
.frm-opts{display:flex;flex-direction:column;gap:8px}.frm-opt{display:flex;gap:10px;align-items:center;border:1px solid var(--line,#e7ded2);border-radius:999px;padding:10px 16px;cursor:pointer;background:transparent;color:inherit;text-align:left;font:inherit}
.frm-opt.on{border-color:var(--brand);background:var(--chip);font-weight:600}
.frm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.frm-card{border:2px solid var(--line,#e7ded2);border-radius:16px;overflow:hidden;cursor:pointer;background:var(--card,#fff);padding:0;text-align:left;font:inherit;color:inherit}
.frm-card.on{border-color:var(--brand);box-shadow:0 0 0 2px var(--chip)}
.frm-card img{width:100%;height:130px;object-fit:cover;display:block}
.frm-card .ph{height:130px;display:flex;align-items:center;justify-content:center;background:var(--chip);color:var(--muted);font-size:13px;padding:10px;text-align:center}
.frm-card span{display:block;padding:10px 12px;font-weight:600;font-size:14px}
.frm-thumbs{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.frm-thumbs figure{margin:0;position:relative}
.frm-thumbs img{width:110px;height:110px;object-fit:cover;border-radius:12px;display:block}
.frm-thumbs button{position:absolute;top:4px;right:4px}
.frm-ed{border:1px solid var(--line,#e7ded2);border-radius:16px;padding:14px;margin-bottom:12px;background:var(--card,#fff)}
.frm-ed .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.frm-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:640px){.frm-grid{grid-template-columns:1fr}}
.frm-op{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}.frm-op img{width:64px;height:48px;object-fit:cover;border-radius:8px}
.frm-scale{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.frm-scale button{width:44px;height:44px;border-radius:999px;border:1px solid var(--line,#e7ded2);background:transparent;font:inherit;cursor:pointer;color:inherit}
.frm-scale button.on{background:var(--brand);color:#fff;border-color:var(--brand);font-weight:700}
.frm-st{font-size:12px;font-weight:700;border-radius:999px;padding:4px 12px;background:var(--chip);color:var(--brand);white-space:nowrap}
.frm-st.ok{background:#e3efe0;color:#3c6b34}.frm-req{color:var(--late,#b04a3a)}
`;document.head.appendChild(s)})();

const FRM_TIPOS=[['curta','Resposta curta'],['longa','Resposta longa (descritiva)'],['unica','Múltipla escolha (uma opção)'],['multi','Caixas de seleção (várias opções)'],['imagem','Escolha com imagens (uma)'],['imagens','Escolha com imagens (várias)'],['escala','Escala'],['simnao','Sim / Não'],['upload','Cliente envia imagens de referência'],['info','Texto ou imagem informativa']];
const frmQ=(tipo,titulo,ops,extra)=>Object.assign({id:uid(),tipo,titulo,ajuda:'',img:'',obrig:false,ops:(ops||[]).map(t=>({id:uid(),txt:t,img:''})),min:1,max:5,rotMin:'',rotMax:''},extra||{});
const frmSec=(titulo,qs)=>({id:uid(),titulo,desc:'',qs});
const frmCount=t=>(t.secs||[]).reduce((a,s)=>a+s.qs.filter(q=>q.tipo!=='info').length,0);
const frmTpl=id=>(db.ftpl||[]).find(t=>t.id===id);
const frmPub=id=>(db.pform||[]).find(f=>f.id===id);

function seedFrm(){
db.ftpl=db.ftpl||[];db.pform=db.pform||[];
if(db.ftpl.length){if(db.cfg)db.cfg.frmSeeded=1;return}
if(db.cfg&&db.cfg.frmSeeded)return;
const estilo=()=>frmQ('imagens','Quais estilos mais combinam com você?',['Contemporâneo','Minimalista','Clássico','Rústico / natural','Industrial','Escandinavo']);
const refs=()=>frmQ('upload','Envie imagens de referência do que você gosta');
const prefBanho=()=>frmQ('imagem','No banheiro principal, você prefere cuba dupla ou cuba simples?',['Cuba dupla','Cuba simples']);
const prefAdega=()=>frmQ('imagem','Que tipo de adega combina com a sua casa?',['Adega climatizada embutida','Adega aparente na sala','Adega na área gourmet','Não quero adega']);
db.ftpl=[
{id:uid(),nome:'Briefing Residencial',desc:'Para casas e apartamentos, antes do início do projeto.',secs:[
 frmSec('Sobre a casa',[frmQ('curta','Onde fica o imóvel e qual a metragem aproximada?'),frmQ('unica','É casa ou apartamento?',['Casa','Apartamento','Cobertura','Outro']),frmQ('curta','Quantas pessoas vão morar e quais as idades?'),frmQ('longa','Como é a rotina da família em casa?')]),
 frmSec('Preferências',[frmQ('multi','Quais ambientes são prioridade?',['Sala de estar','Cozinha','Suíte','Home office','Área gourmet','Varanda']),prefBanho(),frmQ('unica','Qual investimento vocês imaginam para a obra e os móveis?',['Até R$ 100 mil','R$ 100 a 300 mil','R$ 300 a 600 mil','Acima de R$ 600 mil','Ainda não sei'])]),
 frmSec('Estilo',[estilo(),refs()])]},
{id:uid(),nome:'Briefing de Interiores',desc:'Interiores residenciais completos ou por ambiente.',secs:[
 frmSec('Sobre o projeto',[frmQ('curta','Quais ambientes entram no projeto?'),frmQ('curta','Metragem total e endereço do imóvel'),frmQ('unica','O imóvel é próprio ou alugado?',['Próprio','Alugado']),frmQ('unica','Vocês já moram no imóvel?',['Sim','Não, ainda vamos nos mudar','Está em obra'])]),
 frmSec('Rotina e uso',[frmQ('longa','Como vocês usam os ambientes no dia a dia?'),frmQ('multi','Vocês costumam receber visitas para...',['Jantares','Churrasco / gourmet','Aniversários','Trabalho / reuniões','Raramente recebemos']),frmQ('simnao','Alguém trabalha de casa?'),frmQ('simnao','Têm pets?'),frmQ('longa','O que mais incomoda hoje nos ambientes?')]),
 frmSec('Preferências',[prefBanho(),prefAdega(),frmQ('imagem','Qual bancada de cozinha você prefere?',['Pedra clara','Pedra escura','Madeira','Inox']),frmQ('multi','Quais materiais você ama?',['Madeira natural','Pedra','Cimento queimado','Metal preto','Vidro','Tecidos naturais']),frmQ('multi','O que você não quer de jeito nenhum?',['Cores fortes','Muito brilho','Estilo clássico','Ambientes escuros','Móveis planejados em tudo'])]),
 frmSec('Estilo e referências',[estilo(),frmQ('escala','Quanto você gosta de ambientes claros e leves?',null,{rotMin:'Prefiro aconchegante e escuro',rotMax:'Prefiro claro e leve'}),refs(),frmQ('longa','Alguma referência, loja ou projeto que você admira?')])]},
{id:uid(),nome:'Briefing de Reforma',desc:'Reformas parciais ou completas.',secs:[
 frmSec('Sobre o imóvel',[frmQ('curta','Endereço e metragem do imóvel'),frmQ('curta','Idade aproximada da construção'),frmQ('multi','Quais ambientes serão reformados?',['Cozinha','Banheiros','Sala','Quartos','Lavanderia','Área externa']),frmQ('simnao','Vocês vão continuar morando durante a obra?')]),
 frmSec('Problemas e desejos',[frmQ('longa','Quais problemas a reforma precisa resolver?'),frmQ('multi','A reforma envolve trocar...',['Pisos','Revestimentos','Hidráulica','Elétrica','Esquadrias','Marcenaria','Forro / gesso']),frmQ('simnao','Pode mexer em paredes (demolir ou abrir vãos)?'),frmQ('longa','O que precisa ser mantido como está?')]),
 frmSec('Preferências',[prefBanho(),frmQ('imagem','Qual piso você prefere para as áreas sociais?',['Madeira','Porcelanato amadeirado','Porcelanato claro','Cimento queimado']),frmQ('unica','Qual o prazo desejado para a obra?',['Até 2 meses','2 a 4 meses','4 a 6 meses','Sem pressa'])]),
 frmSec('Investimento e estilo',[frmQ('unica','Qual investimento imaginam para a reforma?',['Até R$ 50 mil','R$ 50 a 150 mil','R$ 150 a 300 mil','Acima de R$ 300 mil']),estilo(),frmQ('escala','Quanto a reforma pode mudar a cara atual do imóvel?',null,{rotMin:'Só ajustes',rotMax:'Transformação total'}),refs(),frmQ('longa','Mais alguma coisa importante que devemos saber?'),frmQ('simnao','Vocês já têm algum profissional ou equipe de obra em vista?')])]},
{id:uid(),nome:'Briefing Residencial Completo',desc:'Projeto arquitetônico e de interiores, do terreno à entrega.',secs:[
 frmSec('Terreno e família',[frmQ('curta','Onde fica o terreno e quais as medidas?'),frmQ('simnao','O terreno já é de vocês?'),frmQ('curta','Quantas pessoas vão morar e quais as idades?'),frmQ('longa','Como é a rotina da família?'),frmQ('simnao','Pretendem financiar a construção?')]),
 frmSec('Programa da casa',[frmQ('multi','Quais ambientes a casa precisa ter?',['Suíte','Quartos','Home office','Sala integrada','Cozinha com ilha','Área gourmet','Lavanderia','Garagem','Piscina']),frmQ('curta','Quantos quartos e banheiros?'),frmQ('simnao','Precisa de quarto de hóspedes?'),frmQ('simnao','Alguém trabalha de casa?'),frmQ('longa','Como vocês imaginam receber família e amigos?')]),
 frmSec('Preferências',[prefBanho(),prefAdega(),frmQ('imagem','Qual fachada combina mais com vocês?',['Contemporânea com madeira','Branca e minimalista','Pedra e vidro','Telhado aparente']),frmQ('imagem','Cozinha aberta ou fechada?',['Aberta e integrada','Fechada','Com ilha e bancada']),frmQ('multi','O que não pode faltar?',['Muita luz natural','Pé-direito alto','Jardim','Churrasqueira','Lareira','Closet'])]),
 frmSec('Estilo',[estilo(),frmQ('multi','Materiais que vocês amam',['Madeira','Pedra natural','Concreto aparente','Tijolo aparente','Vidro','Metal preto']),frmQ('escala','Casa mais acolhedora ou mais minimalista?',null,{rotMin:'Acolhedora',rotMax:'Minimalista'}),refs()]),
 frmSec('Prazos e investimento',[frmQ('unica','Qual investimento total imaginam (projeto + obra)?',['Até R$ 400 mil','R$ 400 a 800 mil','R$ 800 mil a 1,5 milhão','Acima de R$ 1,5 milhão']),frmQ('curta','Quando pretendem começar a obra?'),frmQ('curta','Existe prazo de mudança?'),frmQ('simnao','A casa será construída em etapas?'),frmQ('longa','Quais são as prioridades se precisar economizar?'),frmQ('longa','Mais alguma coisa que devemos saber?'),frmQ('simnao','Vocês já têm terreno ou imóvel definido para o projeto?')])]},
{id:uid(),nome:'Briefing Corporativo',desc:'Escritórios e ambientes de trabalho.',secs:[
 frmSec('A empresa',[frmQ('curta','Nome da empresa e ramo de atuação'),frmQ('curta','Quantas pessoas trabalham no local?'),frmQ('curta','Endereço e metragem do espaço'),frmQ('unica','O espaço é próprio ou alugado?',['Próprio','Alugado']),frmQ('longa','Como a empresa quer ser percebida por clientes e equipe?')]),
 frmSec('Operação',[frmQ('multi','Quais espaços são necessários?',['Estações de trabalho','Sala de reunião','Sala da diretoria','Recepção','Copa','Sala de descanso','Auditório / treinamento']),frmQ('curta','Quantas estações de trabalho e salas de reunião?'),frmQ('simnao','Recebem clientes no local com frequência?'),frmQ('simnao','O trabalho é híbrido? Quantos dias presenciais?'),frmQ('longa','Quais problemas o espaço atual causa?')]),
 frmSec('Identidade e preferências',[frmQ('simnao','A empresa tem identidade visual definida (logo e cores)?'),frmQ('upload','Envie a logo e referências da marca'),frmQ('imagem','Qual clima combina com a empresa?',['Corporativo clássico','Criativo e colorido','Minimalista','Acolhedor, tipo casa']),frmQ('multi','O que é prioridade?',['Acústica','Luz natural','Flexibilidade','Imagem para clientes','Conforto da equipe']),frmQ('escala','Ambiente mais formal ou mais descontraído?',null,{rotMin:'Formal',rotMax:'Descontraído'})]),
 frmSec('Prazos e investimento',[frmQ('unica','Qual investimento imaginam?',['Até R$ 100 mil','R$ 100 a 300 mil','R$ 300 a 600 mil','Acima de R$ 600 mil']),frmQ('curta','Qual o prazo para ocupar o espaço?'),frmQ('simnao','A equipe continua trabalhando durante a obra?'),frmQ('simnao','Precisa de acessibilidade específica?'),frmQ('longa','Planos de crescimento da equipe nos próximos anos?'),refs(),frmQ('longa','Mais alguma informação importante?')])]},
{id:uid(),nome:'Briefing de Clínica',desc:'Clínicas e consultórios de saúde.',secs:[
 frmSec('A clínica',[frmQ('curta','Nome da clínica e especialidades'),frmQ('curta','Endereço e metragem do espaço'),frmQ('curta','Quantos profissionais atendem?'),frmQ('unica','É clínica nova ou reforma de uma existente?',['Nova','Reforma','Ampliação'])]),
 frmSec('Atendimento',[frmQ('multi','Quais ambientes são necessários?',['Recepção e espera','Consultórios','Sala de procedimentos','Esterilização','Copa da equipe','Vestiário','Administrativo']),frmQ('curta','Quantos consultórios e salas de procedimento?'),frmQ('curta','Quantos pacientes por dia, em média?'),frmQ('simnao','Atendem crianças?'),frmQ('longa','Como é o fluxo do paciente, da chegada à saída?')]),
 frmSec('Normas e equipamentos',[frmQ('multi','Quais exigências já conhecem?',['Vigilância sanitária','Acessibilidade','Sala de expurgo','Gerador / nobreak','Ar-condicionado central']),frmQ('longa','Quais equipamentos grandes precisam de espaço ou instalação específica?')]),
 frmSec('Estilo e investimento',[frmQ('imagem','Qual clima a clínica deve transmitir?',['Limpo e minimalista','Acolhedor e quente','Sofisticado','Colorido e leve']),estilo(),frmQ('unica','Qual investimento imaginam?',['Até R$ 100 mil','R$ 100 a 300 mil','Acima de R$ 300 mil']),refs()])]},
{id:uid(),nome:'Briefing Comercial',desc:'Lojas, restaurantes e pontos comerciais.',secs:[
 frmSec('O negócio',[frmQ('curta','Nome do negócio e o que vende'),frmQ('curta','Endereço e metragem do ponto'),frmQ('unica','É loja nova ou reforma?',['Nova','Reforma','Mudança de ponto']),frmQ('longa','Quem é o cliente ideal da loja?')]),
 frmSec('Operação',[frmQ('multi','Quais áreas são necessárias?',['Vitrine','Área de vendas','Caixa','Provadores','Estoque','Copa / equipe','Banheiro de clientes']),frmQ('simnao','Precisa de cozinha ou área de preparo?'),frmQ('longa','Como o cliente circula e compra hoje?')]),
 frmSec('Identidade e investimento',[frmQ('simnao','A marca tem identidade visual definida?'),frmQ('imagem','Qual clima combina com a marca?',['Premium e elegante','Jovem e colorido','Natural e artesanal','Industrial']),frmQ('unica','Qual investimento imaginam?',['Até R$ 80 mil','R$ 80 a 200 mil','Acima de R$ 200 mil']),refs()])]}
];
if(db.cfg)db.cfg.frmSeeded=1;
save()}

/* ---------- Configurações: modelos ---------- */
let frmEdit='',frmPrev=false,frmOpen='',frmRespOpen='';
function frmCfgHtml(){
const l=db.ftpl||[];
if(frmEdit&&frmTpl(frmEdit))return frmEditorHtml(frmTpl(frmEdit));
return `<p class="more" style="margin-bottom:12px">Crie formulários reutilizáveis para compartilhar com clientes antes do início do projeto. Na área do cliente de cada projeto você adiciona o modelo, e ele aparece no portal para o cliente responder.</p>
<div class="tools" style="margin-bottom:14px"><button class="btn" onclick="frmAdd()">+ Adicionar template</button></div>
${l.map(t=>`<div class="frm-row"><b>${esc(t.nome)}</b><span class="frm-cnt">${frmCount(t)} perguntas</span>
<button class="btn ghost" onclick="frmEdit='${t.id}';frmPrev=false;render()">Editar</button>
<button class="btn ghost" onclick="frmDup('${t.id}')">Duplicar</button>
<button class="btn ghost" onclick="frmDel('${t.id}',this)">Excluir</button></div>`).join('')||'<p class="empty">Nenhum modelo ainda.</p>'}`}
function frmAdd(){const t={id:uid(),nome:'Novo formulário',desc:'',secs:[frmSec('Primeira seção',[frmQ('longa','Sua primeira pergunta')])]};db.ftpl.push(t);frmEdit=t.id;frmPrev=false;save();render()}
function frmDup(id){const t=frmTpl(id);if(!t)return;const c=clone(t);c.id=uid();c.nome=t.nome+' (cópia)';c.secs.forEach(s=>{s.id=uid();s.qs.forEach(q=>{q.id=uid();q.ops.forEach(o=>o.id=uid())})});db.ftpl.push(c);save();render();toast('Modelo duplicado.')}
function frmDel(id,btn){if(!sure(btn,'frmd'+id))return;db.ftpl=db.ftpl.filter(t=>t.id!==id);if(frmEdit===id)frmEdit='';save();render()}
function frmSet(id,f,v){const t=frmTpl(id);if(t){t[f]=v;save();render()}}
function frmSecSet(tid,sid,f,v){const s=frmTpl(tid).secs.find(x=>x.id===sid);if(s){s[f]=v;save()}}
function frmMove(arr,i,d){const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];save();render()}
function frmSecAdd(tid){frmTpl(tid).secs.push(frmSec('Nova seção',[]));save();render()}
function frmSecDel(tid,sid,btn){if(!sure(btn,'frms'+sid))return;const t=frmTpl(tid);t.secs=t.secs.filter(s=>s.id!==sid);save();render()}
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

function frmEditorHtml(t){
const head=`<div class="tools" style="margin-bottom:14px"><button class="btn ghost" onclick="frmEdit='';render()">← Modelos de formulário</button>
<button class="btn ghost${frmPrev?' on':''}" onclick="frmPrev=!frmPrev;render()">${frmPrev?'Voltar a editar':'Pré-visualizar como o cliente vê'}</button></div>`;
if(frmPrev)return head+`<div class="pcw"><div class="pc" style="max-width:820px">${frmFormHtml({nome:t.nome,desc:t.desc,secs:t.secs,resp:frmPrevResp},true)}</div></div>`;
return head+`<div class="frm-grid" style="margin-bottom:8px">
<div><label>Nome do modelo</label><input class="ci" style="width:100%" value="${esc(t.nome)}" onchange="frmSet('${t.id}','nome',this.value)"></div>
<div><label>Descrição para o cliente</label><input class="ci" style="width:100%" value="${esc(t.desc||'')}" onchange="frmSet('${t.id}','desc',this.value)"></div></div>
<p class="more">${frmCount(t)} perguntas · alterações valem para os próximos envios; formulários já publicados no portal mantêm as perguntas originais.</p>
${t.secs.map((s,si)=>`<div class="frm-sec"><div class="hd" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
<input class="ci" style="flex:1;min-width:200px;font-weight:700" value="${esc(s.titulo)}" onchange="frmSecSet('${t.id}','${s.id}','titulo',this.value)" aria-label="Título da seção">
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs,${si},-1)" aria-label="Subir seção">↑</button>
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs,${si},1)" aria-label="Descer seção">↓</button>
<button class="btn ghost" onclick="frmSecDel('${t.id}','${s.id}',this)">Excluir seção</button></div>
<input class="ci" style="width:100%;margin-top:8px" placeholder="Descrição da seção (opcional)" value="${esc(s.desc||'')}" onchange="frmSecSet('${t.id}','${s.id}','desc',this.value)"></div>
${s.qs.map((q,qi)=>frmQEdHtml(t,s,q,qi)).join('')}
<button class="lnk" onclick="frmQAdd('${t.id}','${s.id}')">+ Adicionar pergunta nesta seção</button>`).join('')}
<div style="margin-top:20px"><button class="btn" onclick="frmSecAdd('${t.id}')">+ Adicionar seção</button></div>`}
let frmPrevResp={};
function frmQEdHtml(t,s,q,qi){
const comOps=['unica','multi','imagem','imagens'].includes(q.tipo);
return `<div class="frm-ed"><div class="hd"><b>${qi+1}.</b>
<select class="ci" onchange="frmQSet('${t.id}','${s.id}','${q.id}','tipo',this.value)">${FRM_TIPOS.map(([v,l])=>`<option value="${v}"${v===q.tipo?' selected':''}>${l}</option>`).join('')}</select>
<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" style="width:auto"${q.obrig?' checked':''} onchange="frmQSet('${t.id}','${s.id}','${q.id}','obrig',this.checked)"> Obrigatória</label>
<span style="flex:1"></span>
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs.find(x=>x.id==='${s.id}').qs,${qi},-1)" aria-label="Subir">↑</button>
<button class="btn ghost" onclick="frmMove(frmTpl('${t.id}').secs.find(x=>x.id==='${s.id}').qs,${qi},1)" aria-label="Descer">↓</button>
<button class="btn ghost" onclick="frmQDup('${t.id}','${s.id}','${q.id}')">Duplicar</button>
<button class="btn ghost" onclick="frmQDel('${t.id}','${s.id}','${q.id}',this)">Excluir</button></div>
<div class="frm-grid"><div><label>Pergunta</label><input class="ci" style="width:100%" value="${esc(q.titulo)}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','titulo',this.value)"></div>
<div><label>Ajuda / explicação (opcional)</label><input class="ci" style="width:100%" value="${esc(q.ajuda||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','ajuda',this.value)"></div></div>
<div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${q.img?`<img src="${esc(q.img)}" style="width:110px;height:76px;object-fit:cover;border-radius:10px" alt="">`:''}
<label class="btn ghost" style="cursor:pointer">📷 ${q.img?'Trocar imagem da pergunta':'Adicionar imagem à pergunta'}<input type="file" accept="image/*" style="display:none" onchange="frmQImg(this,'${t.id}','${s.id}','${q.id}')"></label>
${q.img?`<button class="btn ghost" onclick="frmQSet('${t.id}','${s.id}','${q.id}','img','')">Remover imagem</button>`:''}</div>
${comOps?`<div style="margin-top:12px"><label>Opções${q.tipo.startsWith('imagem')?' (com imagem de referência em cada cartão)':''}</label>
${q.ops.map(o=>`<div class="frm-op">${o.img?`<img src="${esc(o.img)}" alt="">`:''}
<input class="ci" style="flex:1;min-width:160px" value="${esc(o.txt)}" onchange="frmOpSet('${t.id}','${s.id}','${q.id}','${o.id}',this.value)">
<label class="btn ghost" style="cursor:pointer">📷 Imagem<input type="file" accept="image/*" style="display:none" onchange="frmOpImg(this,'${t.id}','${s.id}','${q.id}','${o.id}')"></label>
<button class="x" onclick="frmOpDel('${t.id}','${s.id}','${q.id}','${o.id}')" aria-label="Excluir opção">×</button></div>`).join('')}
<button class="lnk" onclick="frmOpAdd('${t.id}','${s.id}','${q.id}')">+ Adicionar opção</button></div>`:''}
${q.tipo==='escala'?`<div class="frm-grid" style="margin-top:12px">
<div><label>De</label><input type="number" class="ci" style="width:100%" value="${q.min}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','min',Number(this.value)||1)"></div>
<div><label>Até</label><input type="number" class="ci" style="width:100%" value="${q.max}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','max',Number(this.value)||5)"></div>
<div><label>Rótulo do menor</label><input class="ci" style="width:100%" value="${esc(q.rotMin||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','rotMin',this.value)"></div>
<div><label>Rótulo do maior</label><input class="ci" style="width:100%" value="${esc(q.rotMax||'')}" onchange="frmQSet('${t.id}','${s.id}','${q.id}','rotMax',this.value)"></div></div>`:''}
</div>`}

/* ---------- Área do cliente no projeto ---------- */
function frmStatus(f){if(f.status==='respondido')return['Respondido','ok'];if(f.resp&&Object.values(f.resp).some(v=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)))return['Em preenchimento',''];return['Não respondido','']}
function frmProjHtml(p){
const l=(db.pform||[]).filter(f=>f.pid===p.id),tpls=db.ftpl||[];
return `<h2 style="margin-top:28px">Formulários de briefing</h2>
<p class="more" style="margin-bottom:12px">Adicione um modelo e ele aparece na aba Formulários do portal deste cliente. As respostas ficam aqui. Editar o modelo depois não altera formulários já publicados.</p>
<div class="tools" style="margin-bottom:14px"><select class="ci" id="frm-sel-${p.id}" aria-label="Modelo de formulário">${tpls.map(t=>`<option value="${t.id}">${esc(t.nome)} (${frmCount(t)} perguntas)</option>`).join('')}</select>
<button class="btn" onclick="frmPublish('${p.id}')">+ Adicionar ao portal</button>
<button class="btn ghost" onclick="cfs='prj';cfO.frm=true;nav('cfg2')">Gerenciar modelos</button></div>
${l.map(f=>{const[st,cls]=frmStatus(f);return `<div class="frm-row"><b>${esc(f.nome)}<small style="display:block;color:var(--muted);font-weight:400">Publicado em ${fd(iso(new Date(f.criadoEm)))}${f.respondidoEm?' · respondido em '+fd(iso(new Date(f.respondidoEm))):''}</small></b>
<span class="frm-st ${cls}">${st}</span>
<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" style="width:auto"${f.ativo?' checked':''} onchange="frmAtivo('${f.id}',this.checked)"> Visível no portal</label>
<button class="btn ghost" onclick="frmRespOpen=frmRespOpen==='${f.id}'?'':'${f.id}';render()">${frmRespOpen===f.id?'Fechar respostas':'Ver respostas'}</button>
<button class="btn ghost" onclick="frmPubDel('${f.id}',this)">Excluir</button></div>
${frmRespOpen===f.id?frmRespHtml(f):''}`}).join('')||'<p class="empty">Nenhum formulário neste projeto ainda.</p>'}`}
function frmPublish(pid){const sel=document.getElementById('frm-sel-'+pid),t=sel&&frmTpl(sel.value);if(!t){toast('Crie um modelo em Configurações primeiro.');return}
const f={id:uid(),pid,tplId:t.id,nome:t.nome,desc:t.desc||'',secs:clone(t.secs),ativo:true,status:'aberto',resp:{},criadoEm:Date.now(),respondidoEm:0};
db.pform.push(f);save();render();toast('Formulário publicado no portal do cliente.')}
function frmAtivo(id,on){const f=frmPub(id);if(f){f.ativo=on;save();render()}}
function frmPubDel(id,btn){if(!sure(btn,'frmp'+id))return;db.pform=db.pform.filter(f=>f.id!==id);save();render()}
function frmRespTxt(q,v){
if(v==null||v===''||(Array.isArray(v)&&!v.length))return '<span style="color:var(--muted)">Sem resposta</span>';
if(q.tipo==='upload')return `<span class="frm-thumbs">${v.map(u=>`<figure><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Referência do cliente"></a></figure>`).join('')}</span>`;
if(Array.isArray(v))return esc(v.map(id=>{const o=q.ops.find(x=>x.id===id);return o?o.txt:id}).join(', '));
if(['unica','imagem'].includes(q.tipo)){const o=q.ops.find(x=>x.id===v);return esc(o?o.txt:v)}
if(q.tipo==='simnao')return v?'Sim':'Não';
return esc(String(v)).replace(/\n/g,'<br>')}
function frmRespHtml(f){
return `<div class="tcard" style="margin:-4px 0 14px"><h3>Respostas · ${esc(f.nome)}</h3>
${f.secs.map(s=>`<h4 class="qh">${esc(s.titulo)}</h4>${s.qs.filter(q=>q.tipo!=='info').map(q=>`<div style="margin-bottom:12px"><b>${esc(q.titulo)}</b><div style="margin-top:2px">${frmRespTxt(q,(f.resp||{})[q.id])}</div></div>`).join('')}`).join('')}</div>`}

/* ---------- Portal do cliente ---------- */
function frmPortalHtml(p){
const l=(db.pform||[]).filter(f=>f.pid===p.id&&f.ativo);
const aberto=l.find(f=>f.id===frmOpen);
if(aberto)return `<button class="lnk" style="margin:0 0 12px" onclick="frmOpen='';render()">← Formulários</button>`+frmFormHtml(aberto,false);
return `<h2>Formulários</h2><p class="more" style="margin-bottom:14px">Responda com calma, suas respostas ficam salvas enquanto você preenche.</p>
${l.map(f=>{const[st,cls]=frmStatus(f);return `<div class="frm-row"><b>${esc(f.nome)}<small style="display:block;color:var(--muted);font-weight:400">${frmCount(f)} perguntas${f.desc?' · '+esc(f.desc):''}</small></b>
<span class="frm-st ${cls}">${st}</span>
<button class="btn" onclick="frmOpen='${f.id}';render()">${f.status==='respondido'?'Ver / editar respostas':'Responder'}</button></div>`}).join('')||'<p class="empty">Nenhum formulário por aqui no momento.</p>'}`}
function frmPendCount(p){return (db.pform||[]).filter(f=>f.pid===p.id&&f.ativo&&f.status!=='respondido').length}
function frmFormHtml(f,preview){
const resp=f.resp||{};
return `<h2 style="margin-bottom:4px">${esc(f.nome)}</h2>${f.desc?`<p class="more" style="margin-bottom:8px">${esc(f.desc)}</p>`:''}
${f.secs.map(s=>`<div class="frm-sec"><h3>${esc(s.titulo)}</h3>${s.desc?`<p class="frm-help">${esc(s.desc)}</p>`:''}</div>
${s.qs.map(q=>frmQHtml(f,q,resp[q.id],preview)).join('')}`).join('')}
${preview?'<p class="more">Pré-visualização: nada é salvo aqui.</p>':f.status==='respondido'
?`<div class="att" style="margin-top:16px"><b>Respostas enviadas. Obrigado!</b><div style="margin-top:4px">Você pode ajustar qualquer resposta e enviar de novo quando quiser.</div></div>
<div class="tools" style="margin-top:14px"><button class="btn" onclick="frmSubmit('${f.id}')">Enviar novamente</button></div>`
:`<div class="tools" style="margin-top:16px"><button class="btn" onclick="frmSubmit('${f.id}')">Enviar respostas</button></div>`}`}
function frmQHtml(f,q,v,preview){
const fid=f.id||'prev',set=preview?`frmPrevSet('${q.id}',`:`frmAns('${fid}','${q.id}',`;
let body='';
if(q.tipo==='info')body=`${q.ajuda?`<p style="margin:0">${esc(q.ajuda)}</p>`:''}`;
else if(q.tipo==='curta')body=`<input class="ci" style="width:100%" value="${esc(v||'')}" onchange="${set}this.value)" placeholder="Sua resposta">`;
else if(q.tipo==='longa')body=`<textarea class="ci tcs" style="min-height:90px;width:100%" onchange="${set}this.value)" placeholder="Sua resposta">${esc(v||'')}</textarea>`;
else if(q.tipo==='simnao')body=`<div class="frm-opts" style="flex-direction:row">${[['Sim',true],['Não',false]].map(([l,val])=>`<button class="frm-opt${v===val?' on':''}" onclick="${set}${val})">${l}</button>`).join('')}</div>`;
else if(q.tipo==='unica')body=`<div class="frm-opts">${q.ops.map(o=>`<button class="frm-opt${v===o.id?' on':''}" onclick="${set}'${o.id}')">${v===o.id?'●':'○'} ${esc(o.txt)}</button>`).join('')}</div>`;
else if(q.tipo==='multi'){const arr=Array.isArray(v)?v:[];body=`<div class="frm-opts">${q.ops.map(o=>`<button class="frm-opt${arr.includes(o.id)?' on':''}" onclick="${preview?`frmPrevTog('${q.id}','${o.id}')`:`frmTog('${fid}','${q.id}','${o.id}')`}">${arr.includes(o.id)?'☑':'☐'} ${esc(o.txt)}</button>`).join('')}</div>`}
else if(q.tipo==='imagem'||q.tipo==='imagens'){const arr=q.tipo==='imagens'?(Array.isArray(v)?v:[]):[v];
body=`<div class="frm-cards">${q.ops.map(o=>`<button class="frm-card${arr.includes(o.id)?' on':''}" onclick="${q.tipo==='imagens'?(preview?`frmPrevTog('${q.id}','${o.id}')`:`frmTog('${fid}','${q.id}','${o.id}')`):`${set}'${o.id}')`}">
${o.img?`<img src="${esc(o.img)}" alt="${esc(o.txt)}">`:`<span class="ph">Imagem de referência</span>`}<span>${arr.includes(o.id)?'✓ ':''}${esc(o.txt)}</span></button>`).join('')}</div>`}
else if(q.tipo==='escala'){const nums=[];for(let i=q.min;i<=q.max;i++)nums.push(i);
body=`<div class="frm-scale">${q.rotMin?`<small style="color:var(--muted)">${esc(q.rotMin)}</small>`:''}${nums.map(n=>`<button class="${v===n?'on':''}" onclick="${set}${n})">${n}</button>`).join('')}${q.rotMax?`<small style="color:var(--muted)">${esc(q.rotMax)}</small>`:''}</div>`}
else if(q.tipo==='upload'){const arr=Array.isArray(v)?v:[];
body=`<label class="btn ghost" style="cursor:pointer">📷 Adicionar imagens de referência<input type="file" accept="image/*" multiple style="display:none" onchange="${preview?'toast(\'Pré-visualização: o cliente envia as imagens por aqui.\')':`frmUpload(this,'${fid}','${q.id}')`}"></label>
${arr.length?`<div class="frm-thumbs">${arr.map((u,i)=>`<figure><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Referência"></a><button class="x" onclick="frmUpDel('${fid}','${q.id}',${i})" aria-label="Remover imagem">×</button></figure>`).join('')}</div>`:''}`}
return `<div class="frm-q"><h4>${esc(q.titulo)}${q.obrig?' <span class="frm-req">*</span>':''}</h4>
${q.ajuda&&q.tipo!=='info'?`<p class="frm-help">${esc(q.ajuda)}</p>`:''}
${q.img?`<img src="${esc(q.img)}" style="width:100%;max-height:320px;object-fit:cover;border-radius:12px;margin-bottom:12px" alt="">`:''}${body}</div>`}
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
const falta=[];f.secs.forEach(s=>s.qs.forEach(q=>{if(!q.obrig||q.tipo==='info')return;const v=(f.resp||{})[q.id];
if(v==null||v===''||(Array.isArray(v)&&!v.length))falta.push(q.titulo)}));
if(falta.length){toast('Falta responder: '+falta[0]+(falta.length>1?' e mais '+(falta.length-1):''));return}
f.status='respondido';f.respondidoEm=Date.now();
const p=db.projects.find(x=>x.id===f.pid)||{};
notify('@owner',(cn(p.cid)||'O cliente')+' respondeu o formulário “'+f.nome+'”.',f.pid,'acli:'+f.pid);
save();render();toast('Respostas enviadas ao escritório. Obrigado!')}
