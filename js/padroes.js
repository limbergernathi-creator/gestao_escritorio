/* padroes.js - Padrões, checklists e playbook. Trecho movido do index.html original, sem mudança de lógica. */
const CK_LBL={'Estudo preliminar':'Layout','Projeto criativo':'Projeto 3d','3D':'Projeto 3d','3d':'Projeto 3d','Projeto 3D':'Projeto 3d','Projeto executivo':'Executivo'};
const ckEh3d=e=>/^(projeto criativo|projeto 3d|3d)$/i.test(String(e||'').trim());
/* checklist etapas 1: pílulas seguem as etapas padrão cadastradas
   (inclui Projeto legal e etapas criadas por ela, na ordem das
   configurações); modelo de etapa fora da lista continua acessível
   no fim, sem perder nada. No projeto, valem as etapas dele. */
const ckLbl=e=>CK_LBL[e]||e;
function ckEtapas(){const base=(typeof etapasAtuais==='function'?etapasAtuais().map(x=>x.n):GN.slice());let out=[...new Set(base.filter(Boolean))];if(out.some(n=>/^projeto 3d$/i.test(String(n).trim())))out=out.filter(n=>!/^3d$/i.test(String(n).trim()));(db.ckt||[]).forEach(x=>{if(x.etapa&&!out.includes(x.etapa)&&!(ckEh3d(x.etapa)&&out.some(n=>ckEh3d(n))))out.push(x.etapa)});return out.map(e=>[e,ckLbl(e)])}
const ckExe=e=>e==='Projeto executivo'||(typeof etapasAtuais==='function'&&etapasAtuais().some(x=>x.k==='exe'&&x.n===e));
/* checklist ambiente 1: checklist separado por tipo de ambiente só em
   Levantamento, Layout, Projeto 3d e Executivo. As demais têm modelo geral
   único, sem blocos de ambiente. Modelos e seções por ambiente já
   existentes nas outras etapas ficam guardados, não são apagados,
   só não são mais gerados nem editados por aqui. */
const ckAmb=e=>/^(levantamento|estudo preliminar|layout|projeto criativo|projeto 3d|3d|projeto executivo|executivo)$/i.test(String(e||'').trim())||(typeof etapasAtuais==='function'&&etapasAtuais().some(x=>['lev','est','cri','exe'].includes(x.k)&&x.n===e));
const CKT=['Geral','Sala','Cozinha','Quarto','Banheiro','Lavabo','Área externa','Escritório','Lavanderia'];
const DET=['Geral','Demolição','Construção','Pontos elétricos','Pontos hidráulicos','Gesso e forro','Iluminação','Revestimentos','Marcenaria','Marmoraria','Esquadrias e vidros','Louças e metais','Pintura','Ar-condicionado'];
/* disciplinas renomear 1: nome atual de cada disciplina guardado em
   db.look.detRen (nome de origem -> nome atual, vai pra nuvem junto do
   look). Renomear migra modelo geral, especificos por ambiente, secoes
   dos projetos e ordem, sem perder item, marcado nem posicao. A
   semeadura traduz o nome de origem pro atual, entao nao recria a
   disciplina com o nome antigo. */
const ckDiscRen=()=>((db.look||{}).detRen)||{};
const ckDiscNome=d=>ckDiscRen()[d]||d;
const ckDiscCanon=d=>{const r=ckDiscRen(),k=Object.keys(r).find(x=>r[x]===d);return k||d};
/* disciplinas excluir 1: disciplina excluida fica registrada em
   db.look.detDel (nome de origem), entao a semeadura nao recria nem o
   modelo nem os especificos por ambiente. Criar de novo com o mesmo
   nome, de proposito, tira da lista de excluidas. */
const ckDiscDel=()=>(((db.look||{}).detDel)||[]);
const detL=()=>[...DET,...(((db.look||{}).detX)||[])].filter(d=>!ckDiscDel().includes(d)).map(ckDiscNome);
const ckTipos=e=>ckExe(e)?ckExeTypes():(ckAmb(e)?CKT:['Geral']);
/* checklist executivo amb 1: primeiro o ambiente, dentro as disciplinas.
   PEX OBRA entra uma vez (disciplinas gerais do projeto inteiro) e cada
   ambiente do projeto ganha um bloco com PEX AMBIENTE + uma subseção por
   disciplina, tudo fechado. Modelo editável em Configurações. */
const PEX_OBRA='PEX OBRA',PEX_AMB='PEX AMBIENTE';
/* executivo arq 1: projeto arquitetonico (sozinho ou + interiores) ganha
   bloco Arquitetonico no topo do Executivo, no lugar do antigo Geral do
   projeto; interiores puro nao ganha. Modelo editavel nas Configuracoes. */
const CK_ARQ='Arquitetônico';
const ckProjArq=p=>typeof escopoProj==='function'&&/Arquitet/.test(escopoProj(p));
/* disciplinas drag 1: ordem das disciplinas do Executivo guardada em
   db.look.detOrd (vai pra nuvem junto do look); configuracoes e projeto
   leem da mesma lista, entao arrastar num lugar vale nos dois.
   Disciplina nova/fora da ordem entra no fim do grupo dela. */
const ckDisc=()=>{const base=[...new Set(detL().filter(t=>t!=='Geral'))],ord=((db.look||{}).detOrd)||[];return base.slice().sort((a,b)=>{const ia=ord.indexOf(a),ib=ord.indexOf(b);return (ia<0?999:ia)-(ib<0?999:ib)})};
/* executivo disciplina x ambiente 1: cada disciplina tem o modelo
   geral (tipo = nome da disciplina, vale pra todo ambiente) e um
   modelo específico por tipo de ambiente (tipo = disciplina::tipo,
   ex.: Pontos elétricos::Sala). Ao gerar, a seção da disciplina no
   ambiente junta geral + específico do tipo daquele ambiente
   (Living soma Sala + Cozinha + Lavanderia, suíte Quarto + Banheiro),
   sem repetir item igual. Modelo editável em Configurações, uma
   disciplina por vez. */
let ckd='Pontos elétricos';
/* executivo template ambiente 1: na tela PEX OBRA vira Executivo obra e
   PEX AMBIENTE vira Executivo ambiente (dado interno nao muda, nada se
   perde). Obra civil fica em Executivo obra; marcenaria, marmoraria,
   esquadrias e loucas/metais viram item recolhivel do Executivo
   ambiente, igual vistas. Disciplina nova entra em Executivo obra. */
const ckNome=t=>t===PEX_OBRA?'Executivo obra':t===PEX_AMB?'Executivo ambiente':t;
const CK_AMB_DISC=['Marcenaria','Marmoraria','Esquadrias e vidros','Louças e metais'];
/* disciplinas ambiente 1: disciplina criada no campo do Executivo
   ambiente guarda o nome de origem em db.look.detAmb (vai pra nuvem
   junto do look), entao continua nesse grupo ao renomear, reordenar,
   excluir e gerar nos projetos, igual marcenaria e afins. */
const ckDiscAmbX=()=>(((db.look||{}).detAmb)||[]);
const ckDiscEhAmb=d=>CK_AMB_DISC.includes(ckDiscCanon(d))||ckDiscAmbX().includes(ckDiscCanon(d));
const ckDiscObra=()=>ckDisc().filter(d=>!ckDiscEhAmb(d));
const ckDiscAmb=()=>ckDisc().filter(ckDiscEhAmb);
const ckDiscGrupo=d=>ckDiscEhAmb(d)?'amb':'obra';
/* reordenar disciplina arrastando; so troca dentro do mesmo grupo
   (Executivo obra x Executivo ambiente), a classificacao nao muda */
function ckDiscMover(scope,id,alvoId){let d,a;try{d=decodeURIComponent(id);a=decodeURIComponent(alvoId)}catch(e){d=id;a=alvoId}if(!d||!a||d===a||ckDiscGrupo(d)!==ckDiscGrupo(a))return;const lista=ckDisc(),i=lista.indexOf(d),j=lista.indexOf(a);if(i<0||j<0)return;lista.splice(i,1);lista.splice(j,0,d);db.look=db.look||{};db.look.detOrd=lista;save();render()}
function ckDiscMigra(old,novo){let ch=0;if(!old||!novo||old===novo)return 0;
 const trocaTipo=t=>t===old?novo:(String(t||'').startsWith(old+'::')?novo+String(t).slice(old.length):t);
 /* modelos: geral e especificos por ambiente; se ja existir modelo com
    o nome novo, mescla as linhas sem repetir e some o antigo */
 (db.ckt||[]).filter(x=>trocaTipo(x.tipo)!==x.tipo).forEach(x=>{const nt=trocaTipo(x.tipo),y=db.ckt.find(z=>z!==x&&z.etapa===x.etapa&&z.tipo===nt);if(y){const have=new Set(lines(y.itens).map(l=>l.toLowerCase()));const add=lines(x.itens).filter(l=>!have.has(l.toLowerCase()));if(add.length)y.itens=(y.itens?y.itens.replace(/\n+$/,'')+'\n':'')+add.join('\n')}else x.tipo=nt;ch=1});
 if((db.ckt||[]).some(x=>trocaTipo(x.tipo)!==x.tipo)){db.ckt=db.ckt.filter(x=>trocaTipo(x.tipo)===x.tipo);ch=1}
 /* projetos: secao da disciplina troca tipo e titulo (titulo editado a
    mao, diferente do nome antigo, fica); itens, marcados e posicao na
    lista nao mudam. Se o mesmo ambiente ja tiver secao com o nome novo,
    os itens juntam nela preservando o marcado, sem duplicar. */
 (db.projects||[]).forEach(pr=>{Object.values(pr.ckl||{}).forEach(L=>{if(!Array.isArray(L))return;for(let i=L.length-1;i>=0;i--){const sec=L[i];if(!sec||sec.tipo!==old)continue;const dest=L.find((z,j)=>j!==i&&z&&z.tipo===novo&&(z.amb||'')===(sec.amb||''));if(dest){(sec.items||[]).forEach(it=>{const ex=(dest.items||[]).find(x=>x.txt.toLowerCase()===String(it.txt||'').toLowerCase()&&!!x.h===!!it.h);if(ex){if(it.done&&!ex.done)ex.done=true}else dest.items.push(it)});L.splice(i,1)}else{sec.tipo=novo;if(sec.t===old)sec.t=novo}ch=1}})});
 db.look=db.look||{};
 if(Array.isArray(db.look.detOrd)){const ord=[...new Set(db.look.detOrd.map(d=>d===old?novo:d))];if(JSON.stringify(ord)!==JSON.stringify(db.look.detOrd)){db.look.detOrd=ord;ch=1}}
 if(ckopen[old]){ckopen[novo]=true;delete ckopen[old]}
 if(typeof ckd!=='undefined'&&ckd===old)ckd=novo;
 return ch}
function ckDiscRenomear(oldEnc,v){let old;try{old=decodeURIComponent(oldEnc)}catch(e){old=oldEnc}const novo=String(v||'').replace(/\s+/g,' ').trim();
 if(!old||!novo||novo===old){render();return}
 if(novo.includes('::')||['geral','pex obra','pex ambiente','arquitetônico','arquitetonico'].includes(novo.toLowerCase())){toast('Esse nome não pode ser usado numa disciplina.');render();return}
 if(ckDisc().some(d=>d!==old&&d.toLowerCase()===novo.toLowerCase())){toast('Já existe uma disciplina com esse nome.');render();return}
 const canon=ckDiscCanon(old);db.look=db.look||{};db.look.detRen=db.look.detRen||{};
 if(novo===canon)delete db.look.detRen[canon];else db.look.detRen[canon]=novo;
 ckDiscMigra(old,novo);save();render();toast('Disciplina renomeada para '+novo+'. Vale nos modelos e nos projetos.')}
function ckDiscNova(inp,grupo){const nome=String(inp.value||'').replace(/\s+/g,' ').trim();if(!nome)return;
 if(nome.includes('::')||ckDisc().some(d=>d.toLowerCase()===nome.toLowerCase())){toast('Já existe uma disciplina com esse nome.');return}
 db.look=db.look||{};const canon=ckDiscCanon(nome);
 if(ckDiscDel().includes(canon))db.look.detDel=ckDiscDel().filter(d=>d!==canon);
 if(grupo==='amb')db.look.detAmb=[...new Set([...ckDiscAmbX(),canon])];else if(Array.isArray(db.look.detAmb))db.look.detAmb=db.look.detAmb.filter(d=>d!==canon);
 ckopen[nome]=true;
 if(DET.includes(canon)){save();render()}else lookSet('detX',[...((db.look||{}).detX||[]),nome])}
/* excluir disciplina: apaga modelo geral, especificos por ambiente e
   secoes dela nos projetos, registra a exclusao pra semeadura nao
   recriar e tira da ordem. Outras disciplinas nao sao tocadas. */
function ckDiscApagar(d){const canon=ckDiscCanon(d);db.look=db.look||{};
 db.look.detDel=[...new Set([...ckDiscDel(),canon])];
 if(Array.isArray(db.look.detX))db.look.detX=db.look.detX.filter(x=>x!==d&&x!==canon);
 if(Array.isArray(db.look.detAmb))db.look.detAmb=db.look.detAmb.filter(x=>x!==canon);
 if(db.look.detRen)delete db.look.detRen[canon];
 if(Array.isArray(db.look.detOrd))db.look.detOrd=db.look.detOrd.filter(x=>x!==d);
 const ehTipo=t=>t===d||String(t||'').startsWith(d+'::');
 db.ckt=(db.ckt||[]).filter(x=>!(ckExe(x.etapa)&&ehTipo(x.tipo)));
 (db.projects||[]).forEach(pr=>{Object.keys(pr.ckl||{}).forEach(e=>{if(Array.isArray(pr.ckl[e]))pr.ckl[e]=pr.ckl[e].filter(sec=>!sec||sec.tipo!==d)})});
 delete ckopen[d];if(typeof ckd!=='undefined'&&ckd===d)ckd='Pontos elétricos';
 return 1}
function ckDiscExcluir(enc,btn){let d;try{d=decodeURIComponent(enc)}catch(e){d=enc}
 if(!d||!ckDisc().includes(d))return;
 const ehTipo=t=>t===d||String(t||'').startsWith(d+'::');
 const itensModelo=(db.ckt||[]).filter(x=>ckExe(x.etapa)&&ehTipo(x.tipo)).reduce((a,x)=>a+lines(x.itens).filter(l=>l.trim()&&!/^#/.test(l.trim())).length,0);
 let secoes=0,itensProj=0,marcados=0;
 (db.projects||[]).forEach(pr=>Object.values(pr.ckl||{}).forEach(L=>{if(Array.isArray(L))L.filter(sec=>sec&&sec.tipo===d).forEach(sec=>{secoes++;(sec.items||[]).forEach(i=>{if(!i.h){itensProj++;if(i.done)marcados++}})})}));
 if(!sure(btn,'ckdisc:'+d)){toast('Excluir a disciplina '+d+'? Apaga '+itensModelo+' item(ns) do modelo e '+secoes+' seção(ões) nos projetos ('+itensProj+' itens, '+marcados+' marcados). Clique no × de novo para confirmar.');return}
 ckDiscApagar(d);save();render();toast('Disciplina '+d+' excluída dos modelos e dos projetos.')}
 /* Ar-condicionado padrao duplicava a Climatizacao criada por ela:
   exclui uma vez, so quando a Climatizacao existe, preservando a dela
   inteira (modelo, itens e secoes). Sem Climatizacao, nao mexe. */
function ckDiscSemArCond(){db.look=db.look||{};if(db.look.detSemArCond1)return 0;
 if(ckDiscNome('Ar-condicionado')!=='Ar-condicionado'||!ckDisc().includes('Ar-condicionado')){db.look.detSemArCond1=1;return 1}
 if(!ckDisc().some(d=>d.toLowerCase()==='climatização'))return 0;
 db.look.detSemArCond1=1;ckDiscApagar('Ar-condicionado');return 1}
/* renomes padrao pedidos por ela, uma vez cada, no padrao, nos modelos
   e nos projetos existentes; marcador impede reaplicar se ela renomear
   de volta depois: Revestimentos -> Paginacao de pisos e
   Pintura -> Acabamentos de paredes */
function ckDiscPisosRev(){db.look=db.look||{};let ch=0;
 const aplica=(marcador,canon,aceitos,novo)=>{if(db.look[marcador])return;db.look[marcador]=1;ch=1;const atual=ckDiscNome(canon);if(!aceitos.includes(atual))return;db.look.detRen=db.look.detRen||{};db.look.detRen[canon]=novo;ckDiscMigra(atual,novo)};
 aplica('detPaginacaoPisos1','Revestimentos',['Revestimentos','Pisos e revestimentos'],'Paginação de pisos');
 aplica('detAcabParedes1','Pintura',['Pintura','Pinturas'],'Acabamentos de paredes');
 return ch}
const ckDiscHd=(d,scope)=>`<span class="cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar disciplina para reordenar" title="Arrastar disciplina para reordenar" onpointerdown="cfgDrag(event,'ckdisc','${encodeURIComponent(d)}')" onkeydown="cfgDragKey(event,'ckdisc','${encodeURIComponent(d)}')">⠿</span>`;
let ckex='amb',ckty='Geral',ckopen={};
function ckDiscTog(d){ckopen[d]=!ckopen[d];render()}
const ckDiscTipo=(d,t)=>d+'::'+t;
const ckExeTypes=()=>[...new Set([CK_ARQ,PEX_OBRA,PEX_AMB,...detL(),...ckDisc().flatMap(d=>CKT.filter(t=>t!=='Geral').map(t=>ckDiscTipo(d,t)))])];
function ckTplDisc(e,d,amb,tipo){const grupos=[['Geral',ckTpl(e,d)],...ckTiposAmb(amb,tipo).filter(t=>t!=='Geral').map(t=>[t,ckTpl(e,ckDiscTipo(d,t))])].filter(g=>g[1].length);const vistos=new Set(),out=[];grupos.forEach(([rot,it])=>{const limpos=it.filter(i=>{const k=(i.h?'#':'')+i.txt.toLowerCase();if(vistos.has(k))return false;vistos.add(k);return true});if(!limpos.length)return;if(grupos.length>1&&!(limpos[0].h&&limpos[0].txt===rot))out.push({id:uid(),txt:rot,h:true});out.push(...limpos)});return out}
function ckExeSec(e,t,amb,tipo){const it=(amb&&ckDisc().includes(t))?ckTplDisc(e,t,amb,tipo):ckTpl(e,t);if(!it.length&&t!==PEX_AMB)return null;const sec=ckSec(t===PEX_AMB?PEX_AMB:t,t,amb?'det-amb':(t===PEX_OBRA||t==='Geral'?'geral':'det'),it);if(amb)sec.amb=amb;return sec}
const CKK=[['banheiro','Banheiro'],['lavabo','Lavabo'],['cozinha','Cozinha'],['lavanderia','Lavanderia'],['área de serviço','Lavanderia'],['area de servico','Lavanderia'],['closet','Quarto'],['sala','Sala'],['estar','Sala'],['jantar','Sala'],['quarto','Quarto'],['dormit','Quarto'],['suíte','Quarto'],['suite','Quarto'],['varanda','Área externa'],['externa','Área externa'],['jardim','Área externa'],['escrit','Escritório'],['home office','Escritório']];
let cks='Projeto executivo',ckes='Projeto executivo';var ckv='lst',ckc={};
const ckTipo=a=>{const x=(a||'').toLowerCase(),k=CKK.find(y=>x.includes(y[0]));return k?k[1]:'Geral'};
/* ambientes pex 1: Living é sala + cozinha + área de serviço integradas; suíte é quarto + banheiro. A seção do
   ambiente junta os dois modelos, com subtítulo de cada um, em vez de
   cair em Geral ou só em Sala. Vale também para nomes explícitos
   sala/estar/jantar + cozinha. */
const ckTiposAmb=(a,tipo)=>{if(tipo)return [...new Set(String(tipo).split('+').map(t=>t==='Home office'?'Escritório':t==='Closet'?'Quarto':t).filter(Boolean))];const x=(a||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(/\bsuite\b/.test(x))return ['Quarto','Banheiro'];if(/\bliving\b/.test(x)||((/\b(sala|estar|jantar)\b/.test(x))&&/\bcozinha\b/.test(x)))return ['Sala','Cozinha','Lavanderia'];return [ckTipo(a)]};
const ckTipoAmb=(a,tipo)=>ckTiposAmb(a,tipo).join('+');
const ckTplAmb=(e,a,tipo)=>{const ts=ckTiposAmb(a,tipo);if(ts.length===1)return ckTpl(e,ts[0]);return ts.flatMap(t=>{const it=ckTpl(e,t);return it.length?[{id:uid(),txt:t,h:true},...it]:[]})};
function seedCkt(){if(db.ckt.length||(CL.on&&!CL.owner))return;const D={'Levantamento':{Geral:'Medir todos os ambientes\nFotografar o local\nConferir pontos de instalações existentes'},'Estudo preliminar':{Geral:'Conferir o layout com o briefing\nConferir circulação e áreas mínimas\nConferir pontos de apoio (tomadas, água, ar)',Cozinha:'Conferir triângulo de trabalho\nPrever espaço para eletrodomésticos',Banheiro:'Conferir box, vaso e circulação'},'Projeto criativo':{Geral:'Conferir materiais e acabamentos no 3D\nConferir iluminação e pontos de luz\nRevisar com a equipe antes de renderizar\nMarcar reunião de apresentação',Sala:'Conferir mobiliário × circulação'},'Projeto executivo':{Geral:'Conferir planta elétrica × marcenaria (conflitos)\nConferir alturas dos pontos\nConferir cotas e níveis\nConferir legendas e pranchas',Cozinha:'Pontos de bancada e eletrodomésticos\nHidráulica: água e esgoto\nCoifa e exaustão',Banheiro:'Caimentos e ralos\nAlturas de registros e acabamentos',Quarto:'Tomadas e interruptores de cabeceira\nPonto de ar-condicionado'},'Obra':{Geral:'Conferir execução × projeto\nRegistrar fotos da visita'}};
Object.entries(D).forEach(([e,o])=>Object.entries(o).forEach(([t,v])=>{if(ckTipos(e).includes(t))db.ckt.push({id:'ck'+GN.indexOf(e)+'_'+CKT.indexOf(t),etapa:e,tipo:t,itens:v})}));save()}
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
/* reordenar linha do checklist do projeto arrastando; subtitulo leva o
   bloco dele junto, marcados preservados (mesmos itens, so muda ordem) */
function ckMover(scope,id,alvoId){const [pid,sid]=String(scope).split('|'),{s}=ckFnd(pid,sid);if(!s)return;const i=s.items.findIndex(x=>x.id===id),j=s.items.findIndex(x=>x.id===alvoId);if(i<0||j<0||i===j)return;let fim=i+1;if(s.items[i].h){while(fim<s.items.length&&!s.items[fim].h)fim++}if(j>i&&j<fim)return;const bloco=s.items.splice(i,fim-i);s.items.splice(j>i?j-(fim-i):j,0,...bloco);save();render()}
function ckNewItem(pid,sid,txt,after){const {s}=ckFnd(pid,sid);if(!s)return;const h=/^#{1,3}\s*/.test(txt),it=h?{id:uid(),txt:txt.replace(/^#{1,3}\s*/,''),h:true}:{id:uid(),txt,done:false},i=after?s.items.findIndex(x=>x.id===after):-1;if(i>=0)s.items.splice(i+1,0,it);else s.items.push(it);save();render();ckFocusOn(it.id)}
function ckKey(ev,pid,sid,iid){if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();ckEdit(pid,sid,iid,ev.target.textContent);ckNewItem(pid,sid,'',iid)}else if(ev.key==='Backspace'&&!ev.target.textContent.length){ev.preventDefault();ckDelItem(pid,sid,iid)}}
function ckSecTitle(pid,sid,v){const {s}=ckFnd(pid,sid);v=(v||'').trim();if(s&&v&&s.t!==v){s.t=v;save()}}
function ckSecDel(pid,sid,btn){if(!sure(btn,'cks'+sid,'Excluir seção'))return;const p=ckP(pid);if(p){p.ckl[cks]=ckGet(p,cks).filter(x=>x.id!==sid);save();render()}}
/* secoes do checklist do projeto reordenam arrastando (30/12/2026):
   fora do Executivo a ordem e a da lista guardada; no Executivo o
   bloco do ambiente arrasta inteiro e a ordem dos ambientes passa a
   ser a da primeira secao de cada um na lista (disciplina dentro do
   ambiente segue a ordem global das disciplinas, como ja era) */
function ckSecMover(pid,id,alvoId){const p=ckP(pid);if(!p)return;const L=ckL(p),i=L.findIndex(x=>x.id===id),j=L.findIndex(x=>x.id===alvoId);if(i<0||j<0||i===j)return;const [s]=L.splice(i,1);L.splice(j,0,s);save();render()}
function ckGrpMover(pid,amb,alvoAmb){const p=ckP(pid);if(!p||amb===alvoAmb)return;const L=ckL(p),bloco=L.filter(s=>s.amb===amb);if(!bloco.length||!L.some(s=>s.amb===alvoAmb))return;const resto=L.filter(s=>s.amb!==amb),j=resto.findIndex(s=>s.amb===alvoAmb);resto.splice(j,0,...bloco);p.ckl[cks]=resto;save();render()}
function ckSecSync(pid,sid){const {s}=ckFnd(pid,sid);if(!s)return;const have=s.items.map(x=>x.txt);let n=0;const tpl=(ckExe(cks)&&s.amb&&ckDisc().includes(s.tipo))?ckTplDisc(cks,s.tipo,s.amb,((ckP(pid)||{}).ambTipo||{})[s.amb]):(String(s.tipo||'').includes('+')?ckTplAmb(cks,s.t,s.tipo):ckTpl(cks,s.tipo));tpl.forEach(i=>{if(!have.includes(i.txt)){s.items.push(i);n++}});save();render();toast(n?n+' item(ns) do modelo adicionados.':'Esta seção já tem tudo do modelo.')}
function ckTogC(sid){ckc[sid]=!ckc[sid];render()}
function ckAddSec(pid,v){const p=ckP(pid);if(!p)return;const k=v.split(':')[0],nm=v.slice(k.length+1);if(!ckAmb(cks)&&k==='amb')return;if(!ckAmb(cks)&&k==='tipo'&&nm!=='Geral')return;const L=ckL(p),antes=new Set(L.map(s=>s.id));
const tpAmb=((p.ambTipo||{})[nm])||'';if(k==='amb'&&ckExe(cks)){[PEX_OBRA,PEX_AMB,...ckDisc()].forEach(t=>{if(L.some(s=>s.amb===nm&&s.tipo===t))return;const sec=ckExeSec(cks,t,nm,tpAmb);if(sec)L.push(sec)})}
else if(k==='amb'){L.push(ckSec(nm,ckTipoAmb(nm,tpAmb),'amb',ckTplAmb(cks,nm,tpAmb)))}else if(k==='tipo'){const it=ckTpl(cks,nm);if(nm==='Geral'||nm===PEX_OBRA||nm===CK_ARQ)L.unshift(ckSec(nm,nm,'geral',it));else L.push(ckSec(nm,nm,ckExe(cks)?'det':'tipo',it))}else L.push(ckSec('Nova seção','','blank',[]));L.forEach(s=>{if(!antes.has(s.id)&&!ckExe(cks))ckc[s.id]=true});save();render()}
function ckGen(pid){const p=ckP(pid);if(!p)return;const L=ckL(p),e=cks;let n=0;
if(ckExe(e)){ckExeMigra(p,L);
 if(ckProjArq(p)){const ex=L.find(s=>!s.amb&&s.tipo===CK_ARQ);if(ex){const have=new Set(ex.items.map(x=>x.txt.toLowerCase()));ckTpl(e,CK_ARQ).forEach(i=>{if(!have.has(i.txt.toLowerCase())){ex.items.push(i);n++}})}else{const sec=ckExeSec(e,CK_ARQ);if(sec){L.unshift(sec);n++}}}
 if(!(p.amb||[]).length)toast('Cadastre os ambientes do projeto na Visão geral para criar um bloco por ambiente no Executivo.');
 (p.amb||[]).forEach(a=>{const tp=(p.ambTipo||{})[a]||'';[PEX_OBRA,PEX_AMB,...ckDisc()].forEach(t=>{const ex=L.find(s=>s.amb===a&&s.tipo===t);if(ex){const have=new Set(ex.items.map(x=>x.txt.toLowerCase()));(ckDisc().includes(t)?ckTplDisc(e,t,a,tp):ckTpl(e,t)).forEach(i=>{if(!have.has(i.txt.toLowerCase())){ex.items.push(i);n++}});return}const sec=ckExeSec(e,t,a,tp);if(sec){L.push(sec);n++}})})}
else{if(!L.some(s=>!s.amb&&s.tipo==='Geral')){const g=ckTpl(e,'Geral');if(g.length){L.unshift(ckSec('Geral','Geral','geral',g));n++}}
 if(ckAmb(e)){if(!(p.amb||[]).length)toast('Cadastre os ambientes do projeto na Visão geral para criar uma seção por ambiente.');
 (p.amb||[]).forEach(a=>{const tp=(p.ambTipo||{})[a]||'',ex=L.find(s=>s.t===a);if(ex){if(ckTiposAmb(a,tp).length>1&&ex.tipo!==ckTipoAmb(a,tp)){const have=ex.items.map(x=>x.txt);ckTplAmb(e,a,tp).forEach(i=>{if(!have.includes(i.txt)){ex.items.push(i);n++}});ex.tipo=ckTipoAmb(a,tp)}return}L.push(ckSec(a,ckTipoAmb(a,tp),'amb',ckTplAmb(e,a,tp)));n++})}}
save();render();if(n)toast(n+' seção(ões) criadas a partir dos modelos.');else toast('Nada novo a criar: as seções do modelo já existem.')}
/* executivo pex sub 1: nao existe Geral do projeto. Secao global antiga
   (PEX OBRA, Geral/revisao final, disciplina solta) e redistribuida pra
   dentro de cada ambiente, juntando sem repetir e preservando o marcado;
   secao desconhecida vai pro primeiro ambiente, editavel. Sem ambiente
   cadastrado, as secoes ficam como estao, so sem o titulo do grupo. */
function ckExeMigra(p,L){const ambs=[...new Set([...(p.amb||[]),...L.filter(s=>s.amb).map(s=>s.amb)])];if(!ambs.length)return 0;let ch=0;
const junta=(dest,itens)=>{itens.forEach(i=>{const ex=dest.items.find(x=>x.txt.toLowerCase()===i.txt.toLowerCase()&&!!x.h===!!i.h);if(ex){if(i.done&&!ex.done){ex.done=true;ch=1}}else{dest.items.push({...i,id:uid()});ch=1}})};
L.filter(s=>!s.amb&&s.tipo!==CK_ARQ).forEach(g=>{const alvo=(g.tipo===PEX_OBRA||g.tipo==='Geral')?PEX_OBRA:(ckDisc().includes(g.tipo)||g.tipo===PEX_AMB)?g.tipo:null;
 if(alvo){ambs.forEach(a=>{let dest=L.find(s=>s.amb===a&&s.tipo===alvo);if(!dest){dest=ckExeSec(cks,alvo,a)||ckSec(alvo,alvo,'det-amb',[]);dest.amb=a;L.push(dest);ch=1}junta(dest,g.items)});L.splice(L.indexOf(g),1);ch=1}
 else{g.amb=ambs[0];ch=1}});
if(ch)save();return ch}
function ckPage(p){let nomes=[...new Set(stgN(p).map(n=>baseEtapa(n)).filter(Boolean))];Object.keys(p.ckl||{}).forEach(e=>{if((p.ckl[e]||[]).length&&!nomes.includes(e)&&!(ckEh3d(e)&&nomes.some(n=>ckEh3d(n))))nomes.push(e)});if(nomes.some(n=>/^projeto 3d$/i.test(String(n).trim())))nomes=nomes.filter(n=>!/^3d$/i.test(String(n).trim()));if(!nomes.length)nomes=ckEtapas().map(x=>x[0]);const E=nomes.map(e=>[e,ckLbl(e)]);if(!E.some(x=>x[0]===cks))cks=E[0][0];const lb=ckLbl(cks),exe=ckExe(cks),amb=ckAmb(cks),L=ckGet(p,cks),have=L.map(x=>x.t);
const stat=e=>{let d=0,t=0;ckGet(p,e).forEach(s=>s.items.forEach(i=>{if(!i.h){t++;if(i.done)d++}}));return [d,t]};
const pills=`<div class="ckp-pills">${E.map(([e,l])=>{const [d,t]=stat(e);return `<button class="${cks===e?'on':''}" onclick="cks='${e.replace(/'/g,"\\'")}';render()">${esc(l)}${t?`<span class="n">${d}/${t}</span>`:''}</button>`}).join('')}</div>`;
const o2=exe?[...(ckProjArq(p)&&!L.some(s=>!s.amb&&s.tipo===CK_ARQ)?[`<option value="tipo:${CK_ARQ}">${CK_ARQ}</option>`]:[]),...(p.amb||[]).filter(a=>!L.some(s=>s.amb===a)).map(a=>`<option value="amb:${esc(a)}">Ambiente: ${esc(a)}</option>`)]:(amb?[...(have.includes('Geral')?[]:['<option value="tipo:Geral">Geral</option>']),...(p.amb||[]).filter(a=>!have.includes(a)).map(a=>`<option value="amb:${esc(a)}">${esc(a)}</option>`),...CKT.filter(t=>t!=='Geral').map(t=>`<option value="tipo:${t}">Tipo: ${t}</option>`)]:[...(L.some(s=>!s.amb&&s.tipo==='Geral')?[]:['<option value="tipo:Geral">Geral</option>'])]);
const tools=`<div class="tools"><button class="btn" onclick="ckGen('${p.id}')">Gerar a partir dos modelos</button><select class="ci" aria-label="Nova seção" onchange="if(this.value){ckAddSec('${p.id}',this.value);this.value=''}"><option value="">+ Seção…</option>${o2.join('')}<option value="blank">Em branco</option></select></div>`;
const sub=`<div class="ckp-pills"><button class="${ckv==='lst'?'on':''}" onclick="ckv='lst';render()">Checklist</button><button class="${ckv==='nt'?'on':''}" onclick="ckv='nt';render()">Anotações</button></div>`;
const ckHd=(s,i)=>`<span class="cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar para reordenar" title="Arrastar para reordenar" onpointerdown="cfgDrag(event,'ckitem','${i.id}')" onkeydown="cfgDragKey(event,'ckitem','${i.id}')">⠿</span>`;
const item=(s,i)=>{const ed=`<div class="cki-t" id="cki_${i.id}" contenteditable="true" onblur="ckEdit('${p.id}','${s.id}','${i.id}',this.textContent)" onkeydown="ckKey(event,'${p.id}','${s.id}','${i.id}')">${esc(i.txt)}</div><button class="x" onclick="ckDelItem('${p.id}','${s.id}','${i.id}')" aria-label="Remover item">×</button>`;
 return i.h?`<div class="cki hd" data-cfgdrag="ckitem" data-cfgid="${i.id}" data-cfgscope="${p.id}|${s.id}">${ckHd(s,i)}${ed}</div>`:`<div class="cki${i.done?' dn':''}" data-cfgdrag="ckitem" data-cfgid="${i.id}" data-cfgscope="${p.id}|${s.id}">${ckHd(s,i)}<button class="ckc" onclick="ckTg('${p.id}','${s.id}','${i.id}')" aria-label="Marcar">${i.done?'✓':''}</button>${ed}</div>`};
const addRow=s=>`<div class="cki cki-add"><span class="ckc" style="opacity:.25;cursor:default"></span><input class="add" placeholder="Adicionar item…  (## no início cria um subtítulo)" onkeydown="if(event.key==='Enter'&&this.value.trim()){ckNewItem('${p.id}','${s.id}',this.value.trim(),'')}"></div>`;
/* dentro do PEX, cada subtitulo (organizacao, vistas pontos tecnicos,
   vistas acabamentos...) vira setinha recolhivel com os itens dele */
const pexItems=s=>{let out='',cur=null;const fecha=()=>{if(cur){const tot=cur.it.filter(i=>!i.h).length,dn=cur.it.filter(i=>!i.h&&i.done).length,open=!!ckc['sub:'+cur.h.id];
 out+=`<div class="cksubsec"><div class="cksubsec-h" data-cfgdrag="ckitem" data-cfgid="${cur.h.id}" data-cfgscope="${p.id}|${s.id}">${ckHd(s,cur.h)}<button class="chvb" onclick="ckTogC('sub:${cur.h.id}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button><div class="cki-t" id="cki_${cur.h.id}" contenteditable="true" onblur="ckEdit('${p.id}','${s.id}','${cur.h.id}',this.textContent)" onkeydown="ckKey(event,'${p.id}','${s.id}','${cur.h.id}')">${esc(cur.h.txt)}</div><span class="cnt">${dn}/${tot}</span><button class="x" onclick="ckDelItem('${p.id}','${s.id}','${cur.h.id}')" aria-label="Remover subtítulo">×</button></div>${open?cur.it.map(i=>item(s,i)).join(''):''}</div>`;cur=null}};
 s.items.forEach(i=>{if(i.h){fecha();cur={h:i,it:[]}}else if(cur)cur.it.push(i);else out+=item(s,i)});fecha();return out};
const sec=s=>{const tot=s.items.filter(i=>!i.h).length,dn=s.items.filter(i=>!i.h&&i.done).length,open=!!ckc[s.id];
 const secHd=`<span class="cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar seção para reordenar" title="Arrastar seção para reordenar" onpointerdown="cfgDrag(event,'cksec','${s.id}')" onkeydown="cfgDragKey(event,'cksec','${s.id}')">⠿</span>`;
 const cab=`<div class="cks-t" contenteditable="true" onblur="ckSecTitle('${p.id}','${s.id}',this.textContent)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}">${esc(ckNome(s.t))}</div><span class="cnt">${dn}/${tot}</span><div class="pb" style="width:72px;flex:none"><i style="width:${tot?dn/tot*100:0}%"></i></div>${s.tipo?`<button class="x" title="Trazer itens novos do modelo" onclick="ckSecSync('${p.id}','${s.id}')">↻</button>`:''}<button class="x" onclick="ckSecDel('${p.id}','${s.id}',this)" aria-label="Excluir seção">×</button>`;
 /* PEX OBRA e PEX AMBIENTE sao subtitulo dentro do ambiente, sem
    setinha propria; as disciplinas seguem recolhiveis */
 if(exe&&(s.tipo===PEX_OBRA||s.tipo===PEX_AMB))return `<div class="cks cksub"><div class="cks-h cksub-h">${cab}</div>${pexItems(s)}${addRow(s)}</div>`;
 const ehDisc=exe&&ckDisc().includes(s.tipo),dScope='proj|'+(s.amb||'')+'|'+ckDiscGrupo(s.tipo);
 return `<div class="cks" ${ehDisc?`data-cfgdrag="ckdisc" data-cfgid="${encodeURIComponent(s.tipo)}" data-cfgscope="${esc(dScope)}"`:`data-cfgdrag="cksec" data-cfgid="${s.id}" data-cfgscope="${p.id}"`}><div class="cks-h">${ehDisc?ckDiscHd(s.tipo,dScope):secHd}<button class="chvb" onclick="ckTogC('${s.id}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button>${cab}</div>${open?s.items.map(i=>item(s,i)).join('')+addRow(s):''}</div>`};
const hint=exe?('No Executivo, cada ambiente ganha um bloco com Executivo obra e Executivo ambiente, disciplinas dentro de cada um.'+(ckProjArq(p)?' Projeto arquitetônico ganha também o bloco Arquitetônico no topo.':'')):(amb?((p.amb||[]).length?'Cada ambiente do projeto recebe a checklist do seu tipo (cozinha, banheiro, quarto…).':'Cadastre os ambientes do projeto na Visão geral para criar uma seção por ambiente.'):'Esta etapa tem um modelo geral único, sem separação por ambiente.');
const grp=(key,titulo,secs)=>{if(!secs.length)return '';const tot=secs.reduce((a,s)=>a+s.items.filter(i=>!i.h).length,0),dn=secs.reduce((a,s)=>a+s.items.filter(i=>!i.h&&i.done).length,0),open=!!ckc['grp:'+key];
 const ambKey=key.startsWith('amb:')?key.slice(4):'';
 return `<div class="ckgrp"${ambKey?` data-cfgdrag="ckgrp" data-cfgid="${esc(ambKey)}" data-cfgscope="${p.id}"`:''}><div class="ckgrp-h">${ambKey?`<span class="cfghd" draggable="false" ondragstart="return false" tabindex="0" role="button" aria-label="Arrastar ambiente para reordenar" title="Arrastar ambiente para reordenar" onpointerdown="cfgDrag(event,'ckgrp','${esc(ambKey).replace(/'/g,"\\'")}')" onkeydown="cfgDragKey(event,'ckgrp','${esc(ambKey).replace(/'/g,"\\'")}')">⠿</span>`:''}<button class="ckgrp-tog" onclick="ckTogC('grp:${esc(key).replace(/'/g,"\\'")}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span><span class="ckgrp-t">${esc(titulo)}</span><span class="cnt">${dn}/${tot}</span><span class="pb" style="width:72px;flex:none"><i style="width:${tot?dn/tot*100:0}%"></i></span></button></div>${open?`<div class="ckgrp-b">${secs.map(sec).join('')}</div>`:''}</div>`};
const exeBody=()=>{ckExeMigra(p,L);const ordem=[CK_ARQ,PEX_OBRA,...ckDiscObra(),PEX_AMB,...ckDiscAmb(),'Geral'],ord=secs=>secs.slice().sort((x,y)=>{const ix=ordem.indexOf(x.tipo),iy=ordem.indexOf(y.tipo);return (ix<0?99:ix)-(iy<0?99:iy)}),ambs=[...new Set([...L.filter(s=>s.amb).map(s=>s.amb),...(p.amb||[])])].filter(a=>L.some(s=>s.amb===a));return ord(L.filter(s=>!s.amb)).map(sec).join('')+ambs.map(a=>grp('amb:'+a,a,ord(L.filter(s=>s.amb===a)))).join('')};
const body=ckv==='nt'?`<div class="ckp">${ntHtml(p,'ck_'+cks,'Anotações · '+lb)}</div>`:(L.length?(exe?exeBody():L.map(sec).join('')):`<p class="empty">Nenhuma seção em ${esc(lb)} ainda. ${hint} Use “Gerar a partir dos modelos”.</p>`);
return `<div class="top" style="margin-bottom:10px"><h2 style="margin:0">Checklists</h2>${ckv==='lst'?tools:''}</div>${pills}<h2 class="ckh">${esc(lb)}</h2>${sub}${body}`}
function ckSet(e,t,v){let x=db.ckt.find(y=>y.etapa===e&&y.tipo===t);if(!x){x={id:uid(),etapa:e,tipo:t,itens:''};db.ckt.push(x)}x.itens=v;save()}
const ctTypes=()=>ckTipos(ckes);
const ctLines=t=>{const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===t);return lines(x?x.itens:'')};
const ctHd=l=>/^#/.test(l),ctTx=l=>l.replace(/^#{1,3}\s*/,'');
function ctSave(t,l){ckSet(ckes,t,l.join('\n'))}
function focusId(id){setTimeout(()=>{const e=document.getElementById(id);if(e)e.focus()},0)}
function ctEdit(ti,i,v){const t=ctTypes()[ti],l=ctLines(t);if(l[i]===undefined)return;v=(v||'').trim();if(!v){l.splice(i,1)}else l[i]=ctHd(l[i])?'## '+v.replace(/^#{1,3}\s*/,''):v;ctSave(t,l);render()}
function ctDel(ti,i){const t=ctTypes()[ti],l=ctLines(t);l.splice(i,1);ctSave(t,l);render()}
function ctAdd(ti,txt){txt=(txt||'').trim();if(!txt)return;const t=ctTypes()[ti],l=ctLines(t);l.push(ctHd(txt)?'## '+txt.replace(/^#{1,3}\s*/,''):txt);ctSave(t,l);render();focusId('cta_'+ti)}
function ckEditHtml(bare){const ow=OW(),E=ckEtapas();if(!E.some(x=>x[0]===ckes))ckes=(E[0]||[''])[0];const dt=ckExe(ckes),amb=ckAmb(ckes);
const bloco=(t,rot)=>{const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===t),n=((x&&x.itens)||'').split('\n').filter(l=>l.trim()&&!/^#/.test(l.trim())).length;return `<div class="cks"><div class="cks-h"><div class="cks-t" style="cursor:default">${esc(rot)}</div><span class="cnt">${n} ite${n===1?'m':'ns'}</span></div>${lnHtml('ck',encodeURIComponent(ckes+'|'+t),x?x.itens:'',!ow)}</div>`};
/* disciplina recolhivel: dentro, ambientes clicaveis numa linha limpa
   (Geral, Sala, Cozinha...) e so o bloco do ambiente escolhido aparece */
const discHtml=d=>{const open=!!ckopen[d];if(!CKT.includes(ckty))ckty='Geral';const tot=CKT.reduce((a,t)=>{const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===(t==='Geral'?d:ckDiscTipo(d,t)));return a+((x&&x.itens)||'').split('\n').filter(l=>l.trim()&&!/^#/.test(l.trim())).length},0);
 const linha=`<div class="ckambline">${CKT.map(t=>`<button class="${ckty===t?'on':''}" onclick="ckty='${t}';render()">${esc(t)}</button>`).join('')}</div>`;
 const sel=ckty==='Geral'?d:ckDiscTipo(d,ckty);
 const dScope='cfg|'+ckDiscGrupo(d);
 return `<div class="cksubsec" data-cfgdrag="ckdisc" data-cfgid="${encodeURIComponent(d)}" data-cfgscope="${dScope}"><div class="cksubsec-h">${ckDiscHd(d,dScope)}<button class="chvb" onclick="ckDiscTog('${d.replace(/'/g,"\\'")}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button>${ow?`<div class="cki-t" style="font-weight:600" contenteditable="true" title="Clique para renomear a disciplina" aria-label="Nome da disciplina" onblur="ckDiscRenomear('${encodeURIComponent(d)}',this.textContent)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}else if(event.key==='Escape'){this.textContent='${esc(d).replace(/'/g,"\\'")}';this.blur()}">${esc(d)}</div>`:`<div class="cki-t" style="font-weight:600">${esc(d)}</div>`}<span class="cnt">${tot} ite${tot===1?'m':'ns'}</span>${ow?`<button class="x" title="Excluir disciplina" aria-label="Excluir disciplina ${esc(d)}" onclick="ckDiscExcluir('${encodeURIComponent(d)}',this)">×</button>`:''}</div>${open?linha+bloco(sel,ckty==='Geral'?'Geral · vale pra todo ambiente':ckty):''}</div>`};
const baseHtml=(t,rot)=>{const open=!!ckopen[t];const x=db.ckt.find(y=>y.etapa===ckes&&y.tipo===t),n=((x&&x.itens)||'').split('\n').filter(l=>l.trim()&&!/^#/.test(l.trim())).length;
 return `<div class="cksubsec"><div class="cksubsec-h"><button class="chvb" onclick="ckDiscTog('${t}')" aria-label="Abrir ou fechar"><span class="chv${open?' o':''}">›</span></button><div class="cki-t" style="font-weight:600">${esc(rot)}</div><span class="cnt">${n} ite${n===1?'m':'ns'}</span></div>${open?lnHtml('ck',encodeURIComponent(ckes+'|'+t),x?x.itens:'',!ow):''}</div>`};
const exeHtml=()=>`<div class="ckp-pills"><button class="${ckex==='arq'?'on':''}" onclick="ckex='arq';render()">${CK_ARQ}</button><button class="${ckex==='amb'?'on':''}" onclick="ckex='amb';render()">Template ambiente</button></div>`+(ckex==='arq'?bloco(CK_ARQ,CK_ARQ):
 `<div class="cks cksub"><div class="cks-h cksub-h"><div class="cks-t" style="cursor:default">Executivo obra</div></div>${baseHtml(PEX_OBRA,'Arquivo e disciplinas gerais')}${ckDiscObra().map(discHtml).join('')}${ow?`<div class="tctop" style="margin-top:10px"><input class="ci" style="width:260px" placeholder="+ Nova disciplina (Enter)" onkeydown="if(event.key==='Enter')ckDiscNova(this,'obra')"></div>`:''}</div><div class="cks cksub"><div class="cks-h cksub-h"><div class="cks-t" style="cursor:default">Executivo ambiente</div></div>${baseHtml(PEX_AMB,'Organização e vistas')}${ckDiscAmb().map(discHtml).join('')}${ow?`<div class="tctop" style="margin-top:10px"><input class="ci" style="width:320px" placeholder="+ Nova disciplina no Executivo ambiente (Enter)" onkeydown="if(event.key==='Enter')ckDiscNova(this,'amb')"></div>`:''}</div>`);
const T=dt?[]:ckTipos(ckes).map(t=>[t,t]);
return `${bare?'':'<h2 style="margin-bottom:4px">Checklists por etapa e tipo</h2>'}<p class="more" style="margin-bottom:12px">Modelos usados para criar o checklist de cada projeto (botão “Gerar a partir dos modelos” na aba Checklists do projeto). ${dt?'No Executivo, <b>Arquitetônico</b> é o modelo do projeto arquitetônico e <b>Template ambiente</b> é o que entra em cada ambiente, dividido em Executivo obra e Executivo ambiente igual no projeto. Dentro de cada disciplina, clique no ambiente (Geral, Sala, Cozinha…) e edite só aquele bloco; o Geral vale pra todo ambiente e o ambiente recebe geral + específico do tipo dele. Living soma Sala + Cozinha + Lavanderia e suíte soma Quarto + Banheiro. Arraste a disciplina pelo ⠿ para reordenar, clique no nome dela para renomear e no × para excluir (pede confirmação mostrando quantos itens apaga); ordem e nome valem aqui e nos projetos, sem perder itens nem marcados.':(amb?'Nesta etapa, cada bloco é um tipo de ambiente; “Geral” entra uma vez por projeto. O tipo é reconhecido pelo nome do ambiente (ex.: “Cozinha”, “Suíte master”); “Living” junta Sala + Cozinha + Área de serviço e suíte junta Quarto + Banheiro.':'Nesta etapa o modelo é geral e único, sem separação por ambiente; ele entra uma vez por projeto. Modelos antigos por ambiente ficam guardados, sem serem gerados.')} Clique num item para editar, arraste pelo ⠿ para reordenar, Enter cria o próximo e <b>##</b> no início cria um subtítulo (ex.: ## Instalação).</p><div class="ckp-pills">${E.map(([e,l])=>`<button class="${ckes===e?'on':''}" onclick="ckes='${e.replace(/'/g,"\\'")}';render()">${esc(l)}</button>`).join('')}</div>${dt?exeHtml():T.map(([t,rot])=>bloco(t,rot)).join('')}`}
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
 'Lavanderia':J('Localizar pontos de água, esgoto e ralos','Medir tanque, máquinas e espaço de varal')},
'Estudo preliminar':{'Geral':J('## Briefing','Conferir o layout com o briefing do cliente','Conferir fluxos e circulação (mínimo de 80 cm)','Conferir áreas mínimas e acessibilidade','## Pontos de apoio','Conferir tomadas, água e ar-condicionado','Conferir posição de portas e abertura de folhas'),
 'Cozinha':J('Triângulo de trabalho (pia, fogão e geladeira)','Espaço para eletrodomésticos e bancada de apoio','Circulação entre bancadas (mínimo de 90 cm)','Posição de lixeira, despensa e área de serviço'),
 'Banheiro':J('Área de box e circulação','Posição de vaso, lavatório e nicho','Abertura de porta sem conflito'),
 'Lavabo':J('Circulação em frente ao vaso e ao lavatório','Abertura da porta sem conflito'),
 'Quarto':J('Cama com circulação dos dois lados','Armário ou closet e abertura de portas','Pontos de cabeceira e ar-condicionado'),
 'Sala':J('Distância entre sofá e TV','Circulação e mesa de jantar','Posição dos móveis em relação aos pontos'),
 'Área externa':J('Fluxos e áreas de permanência','Pontos de água, luz e drenagem'),
 'Escritório':J('Posição da mesa e luz natural','Pontos de rede, energia e armazenamento'),
 'Lavanderia':J('Fluxo entre máquinas, tanque e bancada','Espaço para varal e armazenamento')},
'Projeto criativo':{'Geral':J('## Antes de renderizar','Conferir materiais e acabamentos no 3D','Conferir iluminação e pontos de luz','Conferir escala, alturas e proporções','Revisar com a equipe','## Entrega','Gerar renders e montar a apresentação','Marcar reunião de apresentação com o cliente','Inserir documentos no portal do cliente','Solicitar aprovação pelo portal'),
 'Cozinha':J('Marcenaria: portas, puxadores e acabamentos','Bancada e cuba (material e altura)','Revestimento de parede e backsplash','Iluminação sob armários'),
 'Banheiro':J('Revestimentos de piso e parede','Louças, metais e nichos','Iluminação do espelho e do ambiente'),
 'Lavabo':J('Bancada, cuba e espelho','Iluminação e revestimento de destaque'),
 'Quarto':J('Cabeceira e marcenaria','Iluminação de ambiente e de leitura','Cortinas, tapetes e decoração'),
 'Sala':J('Mobiliário e circulação','Painel de TV e marcenaria','Iluminação geral e de destaque','Cortinas, tapetes e decoração'),
 'Área externa':J('Paisagismo e pisos','Iluminação externa e mobiliário'),
 'Escritório':J('Bancada, armazenamento e ergonomia','Iluminação de tarefa'),
 'Lavanderia':J('Marcenaria e bancada','Revestimentos e iluminação')},
'Projeto executivo':{'Arquitetônico':J('## Implantação e planta baixa','Conferir implantação, recuos e níveis do terreno','Planta baixa cotada: paredes, vãos e áreas','Conferir acessos, circulação e escadas/rampas','## Cortes e fachadas','Cortes com pé-direito, lajes e cobertura','Fachadas com materiais, esquadrias e níveis','Conferir platibanda, calhas e rufos','## Cobertura e estrutura','Planta de cobertura: caimentos, telhas e drenagem','Compatibilizar estrutura, fundação e alvenaria com o engenheiro','Conferir impermeabilização de lajes, banheiros e áreas externas','## Detalhes e quadros','Quadro de esquadrias com medidas e tipologias','Detalhes construtivos: escada, guarda-corpo e soleiras','Conferir memorial descritivo e especificações'),
 'PEX OBRA':J('## Arquivo do projeto inteiro','Montar o quebra-cabeça do apartamento inteiro','Compatibilizar as disciplinas entre si','## Disciplinas gerais','Demolir / Construir','Climatização','Pontos elétricos','Hidro','Forro','Luminotécnico','Piso e revestimentos','Acabamentos de paredes','Rodapés','## Revisão final','Conferir cotas, níveis e legendas','Compatibilizar elétrica, hidráulica e marcenaria','Conferir pranchas e carimbo','Atualizar o memorial descritivo'),
 'PEX AMBIENTE':J('## Organização arquivo Sketchup','Conferir se todos os elementos estão nas etiquetas adequadas','Agrupar os elementos relacionados ao móvel (marcenaria, marmoraria, eletros, luminárias, fitas de LED, acabamentos elétricos) nas etiquetas de detalhamento','Conferir as cenas: ocultar o que não for relevante e atualizar sem deslocar a viewport','Organizar cenas de detalhamento: perspectivas, vistas e detalhes','## Configuração documento Layout','Conferir escala, margens e carimbo das pranchas','## Capa / índice','Atualizar capa e índice de pranchas do ambiente','## Vistas pontos técnicos','Conferir vistas de elétrica, hidro e climatização do ambiente','## Vistas acabamentos de paredes','Conferir vistas de revestimentos, pintura e rodapés do ambiente'),
 'Geral':J('## Revisão final','Conferir cotas, níveis e legendas','Compatibilizar elétrica, hidráulica e marcenaria','Conferir pranchas e carimbo','Atualizar o memorial descritivo'),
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

/* específicos por tipo de ambiente de cada disciplina do Executivo:
   só onde faz sentido; os demais blocos nascem vazios no editor pra
   ela preencher. Esvaziar um bloco não recria (o registro fica). */
const CKD_EXE={
'Demolição':{'Sala':J('Retirar painel, rodapé e revestimentos indicados','Proteger piso e esquadrias que ficam'),'Cozinha':J('Retirar bancada, armários e eletros indicados','Fechar pontos de água, esgoto e gás antes de demolir'),'Quarto':J('Retirar armário e cabeceira indicados'),'Banheiro':J('Retirar louças, metais e revestimento indicados','Cuidar a impermeabilização existente'),'Lavabo':J('Retirar bancada, cuba e revestimento indicados'),'Lavanderia':J('Retirar tanque e bancada indicados'),'Área externa':J('Retirar piso, deck ou pergolado indicados'),'Escritório':J('Retirar bancada e armários indicados')},
'Construção':{'Sala':J('Parede ou nicho do painel de TV com cotas','Reforço para TV e prateleiras'),'Cozinha':J('Parede de apoio da bancada e da coifa','Nichos e requadros indicados'),'Quarto':J('Parede ou painel de cabeceira com cotas'),'Banheiro':J('Nicho do box e banco, se houver','Parede de apoio da bancada'),'Lavabo':J('Parede de apoio da bancada e do espelho'),'Lavanderia':J('Base ou parede de apoio de tanque e máquinas'),'Área externa':J('Floreiras, bancos e muros indicados','Caimento para drenagem'),'Escritório':J('Parede ou nicho da bancada com cotas')},
'Pontos elétricos':{'Sala':J('Tomadas do painel de TV, som e rede','Interruptores na entrada e dimerização','Tomadas de apoio para sofá e mesa de jantar'),'Cozinha':J('Tomadas de bancada afastadas da pia','Circuitos dedicados: forno, micro-ondas, cooktop e geladeira','Ponto da coifa e do triturador, se houver','Iluminação sob armários superiores'),'Quarto':J('Tomadas e interruptores dos dois lados da cama','Ponto de TV e ar-condicionado','Tomada de apoio para escrivaninha ou penteadeira'),'Banheiro':J('Tomada junto à bancada, fora da área do box','Ponto do espelho iluminado e do exaustor','Circuito do chuveiro ou aquecedor'),'Lavabo':J('Tomada junto à bancada','Ponto do espelho iluminado'),'Lavanderia':J('Tomadas de máquina de lavar e secadora','Ponto do aquecedor ou boiler, se houver'),'Área externa':J('Tomadas externas com proteção contra água','Pontos de iluminação e irrigação'),'Escritório':J('Tomadas e rede na bancada','Circuitos para computador e impressora','Prever nicho de tomadas na bancada')},
'Pontos hidráulicos':{'Cozinha':J('Água e esgoto da pia e da lava-louças','Ponto de água para geladeira e filtro','Ponto de gás do cooktop ou forno, se houver'),'Banheiro':J('Água e esgoto de chuveiro, vaso e cuba','Ralos do box e do banheiro com caimento','Registros e altura dos acabamentos'),'Lavabo':J('Água e esgoto da cuba e do vaso'),'Lavanderia':J('Água e esgoto de máquina e tanque','Ralo e ponto para secadora, se houver'),'Área externa':J('Torneira externa e ponto de irrigação','Drenagem e ralos'),'Quarto':J('Dreno do ar-condicionado, se houver'),'Sala':J('Dreno do ar-condicionado, se houver')},
'Gesso e forro':{'Sala':J('Sanca, cortineiro e rebaixo do painel','Alçapão junto ao ar-condicionado'),'Cozinha':J('Rebaixo e fechamento da coifa','Alçapão de manutenção'),'Quarto':J('Cortineiro e rebaixo da cabeceira'),'Banheiro':J('Forro resistente à umidade','Alçapão e saída do exaustor'),'Lavabo':J('Rebaixo e cortineiro, se houver'),'Lavanderia':J('Forro e suporte de varal, se houver'),'Área externa':J('Forro externo e fechamentos'),'Escritório':J('Cortineiro e rebaixo da bancada')},
'Iluminação':{'Sala':J('Luz geral, de destaque e do painel','Temperatura de cor e dimerização'),'Cozinha':J('Luz de bancada e sob armários','Luz geral sem sombra na área de trabalho'),'Quarto':J('Luz geral e de leitura na cabeceira','Acionamento dos dois lados da cama'),'Banheiro':J('Luz do espelho sem sombra no rosto','Luz geral e do box'),'Lavabo':J('Luz do espelho e de destaque'),'Lavanderia':J('Luz geral sobre tanque e bancada'),'Área externa':J('Iluminação de fachada, jardim e circulação','Proteção contra água das luminárias'),'Escritório':J('Luz de tarefa sobre a bancada','Evitar reflexo na tela')},
'Revestimentos':{'Sala':J('Piso, rodapé e parede de destaque','Paginação em relação ao painel'),'Cozinha':J('Piso e backsplash com paginação','Rejunte e requadros da bancada'),'Quarto':J('Piso e rodapé','Parede da cabeceira'),'Banheiro':J('Piso e paredes com paginação','Caimento para o ralo e impermeabilização','Nichos e requadros'),'Lavabo':J('Piso e parede de destaque','Paginação em relação à bancada'),'Lavanderia':J('Piso com caimento para o ralo','Revestimento atrás de tanque e máquinas'),'Área externa':J('Piso externo antiderrapante','Caimento e juntas de dilatação'),'Escritório':J('Piso, rodapé e parede de destaque')},
'Marcenaria':{'Sala':J('Painel de TV e rack com cotas','Passagem de cabos e ventilação dos equipamentos'),'Cozinha':J('Armários inferiores e superiores com cotas','Gavetas, lixeira e porta-temperos','Ventilação de forno e geladeira','Conflitos com pontos elétricos e hidráulicos'),'Quarto':J('Armário, cabeceira e criados com cotas','Abertura de portas sem conflito'),'Banheiro':J('Gabinete com recorte da cuba e do sifão','Material resistente à umidade'),'Lavabo':J('Gabinete ou prateleira sob a bancada'),'Lavanderia':J('Armário e bancada com espaço das máquinas'),'Área externa':J('Marcenaria externa com material adequado','Bancada gourmet, se houver'),'Escritório':J('Bancada, gavetas e prateleiras com cotas','Passagem de cabos')},
'Marmoraria':{'Sala':J('Lareira, painel ou tampo, se houver'),'Cozinha':J('Bancada, frontão e recortes de cuba e cooktop','Área molhada e escorredor, se houver'),'Quarto':J('Tampo de cabeceira ou penteadeira, se houver'),'Banheiro':J('Bancada, cuba e nicho do box','Soleira e filete do box'),'Lavabo':J('Bancada e cuba esculpida ou de apoio'),'Lavanderia':J('Bancada e tanque, se em pedra'),'Área externa':J('Bancada gourmet e soleiras'),'Escritório':J('Tampo da bancada, se em pedra')},
'Esquadrias e vidros':{'Sala':J('Portas de vidro e fechamentos indicados','Sentido de abertura sem conflito com móveis'),'Cozinha':J('Janela sobre a bancada e altura do peitoril'),'Quarto':J('Janela e blackout ou persiana'),'Banheiro':J('Janela, box de vidro e espelho'),'Lavabo':J('Espelho e janela, se houver'),'Lavanderia':J('Janela e ventilação'),'Área externa':J('Fechamento de varanda ou pergolado','Portões e gradis indicados'),'Escritório':J('Janela e persiana')},
'Louças e metais':{'Cozinha':J('Cuba, torneira e acessórios com marca e código'),'Banheiro':J('Vaso, cuba, chuveiro e acessórios','Alturas de instalação e compatibilidade com os pontos'),'Lavabo':J('Vaso, cuba e torneira com marca e código'),'Lavanderia':J('Tanque e torneira com marca e código'),'Área externa':J('Torneira externa e ducha, se houver')},
'Pintura':{'Sala':J('Cor da parede de destaque e do painel'),'Cozinha':J('Pintura das paredes sem revestimento'),'Quarto':J('Cor da parede da cabeceira'),'Banheiro':J('Tinta resistente à umidade no teto'),'Lavabo':J('Cor ou textura de destaque'),'Lavanderia':J('Tinta lavável nas paredes'),'Área externa':J('Pintura externa e de muros'),'Escritório':J('Cor da parede de destaque')},
'Ar-condicionado':{'Sala':J('Posição da evaporadora sem jogar ar direto no sofá','Dreno e tubulação até a condensadora'),'Quarto':J('Posição da evaporadora sem jogar ar direto na cama','Dreno e tubulação até a condensadora'),'Escritório':J('Posição da evaporadora e dreno'),'Cozinha':J('Compatibilizar com a coifa e a exaustão')}};
/* cartao sub 3d 1: o conteúdo da antiga pílula 3D (modelos de
   'Projeto criativo', recriados pela semeadura depois da renomeação)
   passa pra etapa Projeto 3d, sem duplicar item; a pílula 3D some e
   a semeadura não recria etapa renomeada. */
function ckAlvo3d(nomes){return (nomes||[]).find(n=>/^projeto 3d$/i.test(String(n).trim()))||(nomes||[]).find(n=>/^3d$/i.test(String(n).trim()))||(((db.ckt||[]).find(x=>/^projeto 3d$/i.test(String(x.etapa||'').trim()))||{}).etapa)||(nomes||[]).find(n=>/^projeto criativo$/i.test(String(n).trim()))||''}
function ckMerge3d(){const nomes=(typeof etapasAtuais==='function'?etapasAtuais().map(x=>x.n):[]);const alvo=ckAlvo3d(nomes);if(!alvo)return 0;const fontes=['Projeto criativo','3D','3d'].filter(f=>f!==alvo);let ch=0;
fontes.forEach(fonte=>{(db.ckt||[]).filter(x=>x.etapa===fonte).forEach(x=>{const y=db.ckt.find(z=>z.etapa===alvo&&z.tipo===x.tipo);if(y){const have=new Set(lines(y.itens).map(l=>l.toLowerCase()));const add=lines(x.itens).filter(l=>!have.has(l.toLowerCase()));if(add.length){y.itens=(y.itens?y.itens.replace(/\n+$/,'')+'\n':'')+add.join('\n');ch=1}}else{x.etapa=alvo;ch=1}});
if(db.ckt.some(x=>x.etapa===fonte)){db.ckt=db.ckt.filter(x=>x.etapa!==fonte);ch=1}
(db.projects||[]).forEach(p=>{if(p.ckl&&p.ckl[fonte]){const cur=p.ckl[alvo]=p.ckl[alvo]||[];const sig=s=>s.t+'|'+(s.items||[]).map(i=>i.txt).join('|');const have=new Set(cur.map(sig));p.ckl[fonte].forEach(sec=>{if(!have.has(sig(sec)))cur.push(sec)});delete p.ckl[fonte];ch=1}const ok='ck_'+fonte,nk='ck_'+alvo;if(p[ok]){if(!p[nk])p[nk]=p[ok];else if(typeof p[ok]==='string'&&typeof p[nk]==='string'&&!p[nk].includes(p[ok]))p[nk]=p[nk]+'\n\n'+p[ok];delete p[ok];ch=1}});
if(cks===fonte)cks=alvo;if(ckes===fonte)ckes=alvo});return ch}
/* sem home office 1: Home office deixa de ser tipo/opcao; Escritorio
   assume. Modelos salvos de Home office mesclam nos de Escritorio sem
   repetir linha (o nicho de tomadas vai junto), ambiente existente
   chamado Home office vira Escritorio (com sufixo se ja houver um)
   atualizando checklist, tarefas, compras e horas, sem perder nada. */
function ckSemHomeOffice(){let ch=0;const trocaTipo=t=>t==='Home office'?'Escritório':String(t||'').replace(/::Home office$/,'::Escritório');
(db.ckt||[]).filter(x=>trocaTipo(x.tipo)!==x.tipo).forEach(x=>{const nt=trocaTipo(x.tipo),y=db.ckt.find(z=>z!==x&&z.etapa===x.etapa&&z.tipo===nt);if(y){const have=new Set(lines(y.itens).map(l=>l.toLowerCase()));const add=lines(x.itens).filter(l=>!have.has(l.toLowerCase()));if(add.length)y.itens=(y.itens?y.itens.replace(/\n+$/,'')+'\n':'')+add.join('\n')}else x.tipo=nt;ch=1});
if((db.ckt||[]).some(x=>trocaTipo(x.tipo)!==x.tipo)){db.ckt=db.ckt.filter(x=>trocaTipo(x.tipo)===x.tipo);ch=1}
(db.projects||[]).forEach(p=>{p.ambTipo=p.ambTipo||{};Object.keys(p.ambTipo).forEach(k=>{const nt=String(p.ambTipo[k]||'').split('+').map(t=>t==='Home office'?'Escritório':t).join('+');if(nt!==p.ambTipo[k]){p.ambTipo[k]=nt;ch=1}});
(p.amb||[]).forEach((a,i)=>{if(!/^home office( \d+)?$/i.test(a))return;let novo='Escritório';if(p.amb.some((x,j)=>j!==i&&x===novo)){let n=2;while(p.amb.includes('Escritório '+n))n++;novo='Escritório '+n}const tipo=p.ambTipo[a]||'Escritório';delete p.ambTipo[a];p.ambTipo[novo]=tipo;p.amb[i]=novo;Object.values(p.ckl||{}).forEach(L=>(L||[]).forEach(sec=>{if(sec.amb===a)sec.amb=novo;if(sec.kind==='amb'&&sec.t===a)sec.t=novo;if(sec.tipo)sec.tipo=String(sec.tipo).split('+').map(t=>t==='Home office'?'Escritório':t).join('+')}));(db.tasks||[]).filter(t=>t.pid===p.id).forEach(t=>{if(t.amb===a){t.amb=novo;if(t.txt&&t.txt.includes(a))t.txt=t.txt.replace(a,novo)}(t.sub||[]).forEach(sub=>{if(sub.txt===a)sub.txt=novo})});(db.compras||[]).forEach(c=>{if(c.pid===p.id&&c.amb===a)c.amb=novo});(db.hours||[]).forEach(h=>{if(h.pid===p.id&&h.amb===a)h.amb=novo});ch=1});
Object.values(p.ckl||{}).forEach(L=>(L||[]).forEach(sec=>{if(sec.tipo){const nt=String(sec.tipo).split('+').map(t=>t==='Home office'?'Escritório':t).join('+');if(nt!==sec.tipo){sec.tipo=nt;ch=1}}}))});
return ch}
/* sem closet 1: Closet deixa de ser tipo de ambiente do checklist;
   Quarto assume. Modelos salvos de Closet mesclam nos de Quarto sem
   repetir linha, ambiente chamado Closet reconhece como Quarto e
   nada se perde. Briefing nao muda. */
function ckSemCloset(){let ch=0;const trocaTipo=t=>t==='Closet'?'Quarto':String(t||'').replace(/::Closet$/,'::Quarto');
const mp=v=>[...new Set(String(v||'').split('+').map(t=>t==='Closet'?'Quarto':t).filter(Boolean))].join('+');
(db.ckt||[]).filter(x=>trocaTipo(x.tipo)!==x.tipo).forEach(x=>{const nt=trocaTipo(x.tipo),y=db.ckt.find(z=>z!==x&&z.etapa===x.etapa&&z.tipo===nt);if(y){const have=new Set(lines(y.itens).map(l=>l.toLowerCase()));const add=lines(x.itens).filter(l=>!have.has(l.toLowerCase()));if(add.length)y.itens=(y.itens?y.itens.replace(/\n+$/,'')+'\n':'')+add.join('\n')}else x.tipo=nt;ch=1});
if((db.ckt||[]).some(x=>trocaTipo(x.tipo)!==x.tipo)){db.ckt=db.ckt.filter(x=>trocaTipo(x.tipo)===x.tipo);ch=1}
(db.projects||[]).forEach(p=>{p.ambTipo=p.ambTipo||{};Object.keys(p.ambTipo).forEach(k=>{const nt=mp(p.ambTipo[k]);if(nt!==p.ambTipo[k]){p.ambTipo[k]=nt;ch=1}});
Object.values(p.ckl||{}).forEach(L=>(L||[]).forEach(sec=>{if(sec.tipo){const nt=mp(sec.tipo);if(nt!==sec.tipo){sec.tipo=nt;ch=1}}}))});
if(typeof ckty!=='undefined'&&ckty==='Closet')ckty='Quarto';
return ch}
function seedCkt2(){if(CL.on&&!CL.owner)return;let ch=ckDiscPisosRev()|ckDiscSemArCond()|ckSemHomeOffice()|ckSemCloset()|ckMerge3d();const nomes=(typeof etapasAtuais==='function'?etapasAtuais().map(x=>x.n):[]);Object.entries(CKD).forEach(([e,o])=>{let ee=e;if(e==='Projeto criativo'){const alvo=ckAlvo3d(nomes);if(alvo)ee=alvo}if(nomes.length&&!nomes.some(n=>n.toLowerCase()===ee.toLowerCase()))return;Object.entries(o).forEach(([t0,v])=>{const t=ckExe(ee)?ckDiscNome(t0):t0;if(ckExe(ee)&&t==='Geral')return;if(ckTipos(ee).includes(t)&&!db.ckt.some(x=>x.etapa===ee&&x.tipo===t)){db.ckt.push({id:uid(),etapa:ee,tipo:t,itens:v});ch=1}})});
const exeNome=nomes.find(n=>ckExe(n))||(nomes.length?'':'Projeto executivo');
/* modelo Geral do Executivo (revisao final) entra no PEX OBRA, sem
   modelo geral solto; itens dela preservados, sem repetir */
if(exeNome){const g=db.ckt.find(x=>x.etapa===exeNome&&x.tipo==='Geral');if(g){let po=db.ckt.find(x=>x.etapa===exeNome&&x.tipo===PEX_OBRA);if(!po){po={id:uid(),etapa:exeNome,tipo:PEX_OBRA,itens:''};db.ckt.push(po)}const have=new Set(lines(po.itens).map(l=>l.toLowerCase()));const add=lines(g.itens).filter(l=>!have.has(l.toLowerCase()));if(add.length)po.itens=(po.itens?po.itens.replace(/\n+$/,'')+'\n':'')+add.join('\n');db.ckt=db.ckt.filter(x=>x!==g);ch=1}}if(exeNome)Object.entries(CKD_EXE).forEach(([d0,o])=>{if(ckDiscDel().includes(d0))return;Object.entries(o).forEach(([t,v])=>{const tipo=ckDiscTipo(ckDiscNome(d0),t);if(!db.ckt.some(x=>x.etapa===exeNome&&x.tipo===tipo)){db.ckt.push({id:uid(),etapa:exeNome,tipo,itens:v});ch=1}})});
/* padrao ja salvo dela ganha o item uma vez; marcador impede voltar
   se ela excluir depois */
if(exeNome&&!(db.look||{}).ckEscNicho1){db.look=db.look||{};const rec=db.ckt.find(x=>x.etapa===exeNome&&x.tipo===ckDiscTipo(ckDiscNome('Pontos elétricos'),'Escritório'));if(rec&&!lines(rec.itens).some(l=>l.toLowerCase()==='prever nicho de tomadas na bancada'))rec.itens=(rec.itens?rec.itens.replace(/\n+$/,'')+'\n':'')+'Prever nicho de tomadas na bancada';db.look.ckEscNicho1=1;ch=1}
if(ch)save()}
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
