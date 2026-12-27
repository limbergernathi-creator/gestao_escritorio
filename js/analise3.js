/* analise3.js - análise etapa 3 (27/12/2026):
   1) central de arquivos com versão por projeto (sobre db.docs, que já
      sincroniza; documento antigo com link vira a versão 1, sem apagar);
   2) cobrança Pix da parcela: copia e cola + QR gerado aqui mesmo, sem
      serviço externo e sem gateway; confirmação continua manual/banco;
   5) apoio à aprovação do cliente no portal ligada à entrega R00/R01.
   Lista de compras e briefings breves ficam nos arquivos deles. */

/* ================= 1) arquivos com versão ================= */
const ARQ_MAX=10*1024*1024;        /* limite por arquivo, avisado na tela */
const ARQ_LOCAL_MAX=2*1024*1024;   /* sem nuvem, o arquivo fica no navegador */
const arqTam=n=>{n=Number(n)||0;if(!n)return '';if(n<1024)return n+' B';if(n<1048576)return Math.round(n/102.4)/10+' KB';return Math.round(n/104857.6)/10+' MB'};
const arqQuando=v=>{if(!v)return '';const d=new Date(v);if(isNaN(d))return fd(String(v).slice(0,10));
  return d.toLocaleDateString('pt-BR')+(String(v).includes('T')?' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'')};
const arqUrl=u=>/^data:/i.test(u||'')?u:(typeof safeUrl==='function'?safeUrl(u):u||'');
const arqQuem=()=>(typeof ME==='function'&&ME())||(db.people.find(p=>p.papel==='Proprietária')||{}).nome||'Escritório';
/* documento antigo (só link) vira versão 1 no lugar; nada é apagado nem
   duplicado: o link continua sendo o da versão mais nova. */
function arqMigraDoc(d){
  if(!d)return false;let mudou=false;
  if(!Array.isArray(d.versoes)){
    d.versoes=d.link?[{id:uid(),nome:d.titulo||'Arquivo',url:d.link,por:'',em:d.data?d.data+'T12:00:00':'',legado:true}]:[];
    mudou=true;
  }
  const ult=d.versoes[d.versoes.length-1];
  if(ult&&d.link!==ult.url){d.link=ult.url;mudou=true}
  if(!ult&&d.link){d.link='';mudou=true}
  return mudou;
}
function arqMigraProjeto(p){
  let mudou=false;
  (db.docs||[]).filter(d=>d.pid===p.id).forEach(d=>{if(arqMigraDoc(d))mudou=true});
  if(mudou)save();
  return mudou;
}
const arqVersaoLinha=(d,v,i,ed,ultima)=>`<div class="row" style="align-items:center">
  <span><b>v${i+1}</b>${ultima?' <span class="chip">atual</span>':''} ${esc(v.nome||'Arquivo')}
  <small>${[v.por?'enviado por '+v.por:'',arqQuando(v.em),arqTam(v.tamanho),v.legado?'arquivo que já estava no projeto':''].filter(Boolean).map(esc).join(' · ')||'sem registro de envio'}</small></span>
  <span style="white-space:nowrap"><a class="btn ghost" href="${esc(arqUrl(v.url))}" target="_blank" rel="noopener noreferrer">Abrir</a>
  <a class="btn ghost" href="${esc(arqUrl(v.url))}" download="${esc(v.nome||'arquivo')}" target="_blank" rel="noopener noreferrer">Baixar</a>
  ${ed?`<button class="btn ghost" onclick="arqExcluirVersao('${d.id}','${v.id}',this)" title="Excluir só esta versão; as outras ficam">Excluir versão</button>`:''}</span></div>`;
/* substitui o dHtml simples da agenda.js: mesmo dado (db.docs), agora com
   versões. No portal (ed=false) o cliente abre/baixa e vê as anteriores. */
function dHtml(p,ed){
  arqMigraProjeto(p);
  const docs=(db.docs||[]).filter(d=>d.pid===p.id)
    .sort((a,b)=>String((b.versoes[b.versoes.length-1]||{}).em||b.data||'').localeCompare(String((a.versoes[a.versoes.length-1]||{}).em||a.data||'')));
  const toolbar=ed?`<div class="tcard" style="margin-bottom:12px">
    <div class="tctop" style="margin:0;align-items:center">
      <select class="ci" id="arq-tipo-${p.id}" aria-label="Tipo do arquivo">${(typeof DT!=='undefined'?DT:['Outro']).map(t=>`<option>${esc(t)}</option>`).join('')}</select>
      <label class="btn" style="cursor:pointer">Enviar arquivo<input type="file" style="display:none" onchange="arqNovo('${p.id}',this)"></label>
      <button class="btn ghost" onclick="openF('docs','',{pid:'${p.id}'})">+ Link de arquivo (Drive)</button>
    </div>
    <p class="more" style="margin:8px 0 0">Limite de <b>10 MB por arquivo</b>. Arquivo novo entra como versão 1; para atualizar um arquivo que já existe, use <b>+ Nova versão</b> nele: a versão anterior fica guardada, com quem enviou e quando. Sem a nuvem, arquivo de até 2 MB fica guardado no navegador; acima disso, use o link do Drive.</p>
  </div>`:'';
  if(!docs.length)return toolbar;
  return toolbar+docs.map(d=>{
    const vs=d.versoes||[],ult=vs[vs.length-1];
    const anteriores=vs.slice(0,-1).map((v,i)=>arqVersaoLinha(d,v,i,ed,false)).join('');
    return `<div class="tcard" style="margin-bottom:10px">
      <div class="tctop" style="justify-content:space-between;margin:0 0 4px">
        <span><span class="pill" style="background:var(--chip);color:var(--brand)">${esc(d.tipo||'Arquivo')}</span> <b>${esc(d.titulo||'Sem título')}</b>
        <span class="cnt">${vs.length} vers${vs.length===1?'ão':'ões'}</span></span>
        ${ed?`<span><label class="btn ghost" style="cursor:pointer">+ Nova versão<input type="file" style="display:none" onchange="arqNovaVersao('${d.id}',this)"></label>
        <button class="btn ghost" onclick="openF('docs','${d.id}')">Editar</button></span>`:''}
      </div>
      ${ult?arqVersaoLinha(d,ult,vs.length-1,ed,true):'<p class="empty" style="padding:4px 0">Nenhuma versão deste arquivo. Envie a primeira em + Nova versão.</p>'}
      ${anteriores?`<details style="margin-top:6px"><summary style="cursor:pointer;color:var(--brand)">Versões anteriores (${vs.length-1})</summary>${anteriores}</details>`:''}
    </div>`;
  }).join('');
}
function arqLerDataUrl(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
/* reaproveita o armazenamento que já existe (bucket fotos do Supabase, via
   NL_UPLOAD_FILE do index.html). Se a nuvem recusar ou não houver login,
   arquivo pequeno fica embutido; grande não é guardado pela metade. */
async function arqEnviar(file){
  if(!file)throw new Error('nenhum arquivo');
  if(file.size>ARQ_MAX)throw new Error('limite');
  if(window.NL_UPLOAD_FILE){
    try{const r=await window.NL_UPLOAD_FILE(file);return {url:r.url,path:r.path||'',onde:'nuvem'}}
    catch(e){
      if(file.size>ARQ_LOCAL_MAX)throw new Error('nuvem');
      toast('A nuvem recusou o envio; o arquivo ficou guardado no navegador (até 2 MB).');
    }
  }else if(file.size>ARQ_LOCAL_MAX)throw new Error('sem-nuvem');
  return {url:await arqLerDataUrl(file),path:'',onde:'navegador'};
}
function arqErro(e,file){
  if(e&&e.message==='limite')toast('Arquivo com '+arqTam(file.size)+': o limite é 10 MB por arquivo. Compacta, divide ou manda pelo link do Drive.');
  else if(e&&e.message==='nuvem')toast('A nuvem recusou esse arquivo (tipo ou tamanho) e ele passa de 2 MB, então não coube no navegador. Tenta de novo ou usa o link do Drive.');
  else if(e&&e.message==='sem-nuvem')toast('Sem login na nuvem, só arquivo de até 2 MB fica guardado aqui. Esse tem '+arqTam(file.size)+': entra com login ou usa o link do Drive.');
  else toast('Não foi possível enviar o arquivo.');
}
async function arqNovo(pid,inp){
  const file=inp.files&&inp.files[0];inp.value='';if(!file)return;
  toast('Enviando '+file.name+'…');
  try{
    const r=await arqEnviar(file);
    const tipo=(document.getElementById('arq-tipo-'+pid)||{}).value||'Outro';
    db.docs.push({id:uid(),pid,tipo,titulo:file.name.replace(/\.[^.]+$/,''),data:iso(new Date()),link:r.url,
      versoes:[{id:uid(),nome:file.name,url:r.url,path:r.path,tamanho:file.size,tipoArq:file.type||'',por:arqQuem(),em:new Date().toISOString()}]});
    save();render();toast('Arquivo enviado como versão 1.');
  }catch(e){arqErro(e,file)}
}
async function arqNovaVersao(docId,inp){
  const file=inp.files&&inp.files[0];inp.value='';if(!file)return;
  const d=(db.docs||[]).find(x=>x.id===docId);if(!d)return;
  arqMigraDoc(d);
  toast('Enviando nova versão de '+d.titulo+'…');
  try{
    const r=await arqEnviar(file);
    d.versoes.push({id:uid(),nome:file.name,url:r.url,path:r.path,tamanho:file.size,tipoArq:file.type||'',por:arqQuem(),em:new Date().toISOString()});
    d.link=r.url;d.data=iso(new Date());
    save();render();toast('Nova versão guardada: agora é a v'+d.versoes.length+'. A anterior continua no arquivo.');
  }catch(e){arqErro(e,file)}
}
function arqExcluirVersao(docId,vid,btn){
  const d=(db.docs||[]).find(x=>x.id===docId);if(!d)return;
  arqMigraDoc(d);
  const i=d.versoes.findIndex(v=>v.id===vid);if(i<0)return;
  if(btn&&typeof sure==='function'&&!sure(btn,'arqv'+vid,'Excluir só a v'+(i+1)+'?'))return;
  const [fora]=d.versoes.splice(i,1);
  const ult=d.versoes[d.versoes.length-1];
  d.link=ult?ult.url:'';
  if(fora.path&&window.NL_DELETE_FILE)window.NL_DELETE_FILE(fora.path).catch(()=>{});
  save();render();
  toast('Versão excluída. '+(d.versoes.length?'As outras '+d.versoes.length+' versão(ões) continuam.':'O arquivo ficou sem versão; o cadastro dele continua aqui.'));
}

/* ================= 2) Pix da parcela ================= */
const pixCfg=()=>{db.look=db.look||{};return db.look};
const pixNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
function pixChaveLimpa(k){
  k=String(k||'').trim().replace(/\s+/g,'');
  if(/@/.test(k))return k.toLowerCase();
  if(/^[0-9.\-/()]+$/.test(k))return k.replace(/\D/g,''); /* CPF, CNPJ ou telefone */
  return k; /* chave aleatória */
}
function pixCrc16(str){
  let crc=0xFFFF;
  for(let i=0;i<str.length;i++){crc^=str.charCodeAt(i)<<8;for(let j=0;j<8;j++)crc=(crc&0x8000)?((crc<<1)^0x1021):(crc<<1);crc&=0xFFFF}
  return crc.toString(16).toUpperCase().padStart(4,'0');
}
const pixCampo=(id,v)=>id+String(v.length).padStart(2,'0')+v;
/* identificação da parcela no txid: só letras e números, até 25 */
function pixTxid(f){
  const base=('NL'+String(f.desc||'PARCELA')+String(f.id||'')).toUpperCase().replace(/[^A-Z0-9]/g,'');
  return base.slice(0,25)||'NL';
}
function pixPayload(f){
  const c=pixCfg(),chave=pixChaveLimpa(c.pixChave);
  if(!chave||!(Number(f.valor)>0))return '';
  const nome=(pixNorm(c.pixNome||c.idNome||'Nathalia Limberger')||'RECEBEDOR').slice(0,25);
  const cidade=(pixNorm(c.pixCidade||c.idCidade||'Santa Cruz')||'CIDADE').slice(0,15);
  const gui=pixCampo('26',pixCampo('00','br.gov.bcb.pix')+pixCampo('01',chave));
  const corpo=pixCampo('00','01')+gui+pixCampo('52','0000')+pixCampo('53','986')
    +pixCampo('54',Number(f.valor).toFixed(2))+pixCampo('58','BR')
    +pixCampo('59',nome)+pixCampo('60',cidade)
    +pixCampo('62',pixCampo('05',pixTxid(f)))+'6304';
  return corpo+pixCrc16(corpo);
}
const pixParcela=f=>f&&f.tipo!=='Custo'&&!f.pago&&Number(f.valor)>0;
const pixBtnHtml=f=>pixParcela(f)?`<button class="btn ghost" onclick="event.stopPropagation();pixOpen('${f.id}')" title="Gerar Pix copia e cola e QR desta parcela">Pix</button>`:'';
function pixVencTxt(f){
  const hoje=iso(new Date());
  if(!f.data)return 'sem vencimento definido';
  if(f.data<hoje)return 'venceu em '+fd(f.data);
  if(f.data===hoje)return 'vence hoje, '+fd(f.data);
  return 'vence em '+fd(f.data);
}
function pixTexto(f){
  const p=db.projects.find(x=>x.id===f.pid),nome=(cn(f.cid)||'').split(' ')[0];
  const payload=pixPayload(f);
  return ['Oi'+(nome?', '+nome:'')+'! Passando o lembrete da parcela '+(f.desc||'')+(p?' do projeto '+p.nome:'')+': '+brl(f.valor)+', '+pixVencTxt(f)+'.',
    payload?'Pix copia e cola:\n'+payload:'(chave Pix ainda não cadastrada no sistema)',
    'Quando pagar, me manda o comprovante por aqui, por favor. Obrigada!'].join('\n\n');
}
function pixWaLink(f){
  const cli=db.clients.find(c=>c.id===f.cid),tel=String((cli&&cli.tel)||'').replace(/\D/g,'');
  const num=tel?(tel.length<=11?'55'+tel:tel):'';
  return 'https://wa.me/'+num+'?text='+encodeURIComponent(pixTexto(f));
}
function pixLembrou(id){
  const f=db.fin.find(x=>x.id===id);if(!f)return;
  f.pixLembreteEm=new Date().toISOString();save();
  toast('Lembrete registrado em '+arqQuando(f.pixLembreteEm)+'. A confirmação do pagamento continua manual ou pelo banco.');
}
async function pixCopiar(id){
  const f=db.fin.find(x=>x.id===id);if(!f)return;
  const txt=pixPayload(f);if(!txt){toast('Cadastra a chave Pix primeiro.');return}
  try{await navigator.clipboard.writeText(txt);toast('Pix copia e cola copiado.')}
  catch(e){const e2=document.getElementById('pix-copia');if(e2){e2.select();document.execCommand('copy');toast('Pix copia e cola copiado.')}}
}
function pixMarcarPaga(id){
  const f=db.fin.find(x=>x.id===id);if(!f)return;
  f.pago=true;if(!f.forma)f.forma='Pix';f.pixConfirmadoEm=new Date().toISOString();
  save();const dlg=document.getElementById('dlg');if(dlg&&dlg.open)dlg.close();
  render();toast('Parcela marcada como paga (confirmação manual).');
}
function pixSetCfg(campo,v){
  const c=pixCfg();c[campo]=String(v||'').trim();save();
  if(pixAtual)pixOpen(pixAtual,true);
}
let pixAtual='';
function pixOpen(id,manter){
  const f=db.fin.find(x=>x.id===id);if(!f)return;
  pixAtual=id;
  const c=pixCfg(),payload=pixPayload(f),qr=payload?pixQrSvg(payload):'';
  const p=db.projects.find(x=>x.id===f.pid);
  $('#frm').innerHTML=`<h2>Cobrar parcela no Pix</h2>
  <p class="more" style="margin:0 0 10px"><b>${esc(f.desc||'Parcela')}</b>${p?' · '+esc(p.nome):''}${f.cid?' · '+esc(cn(f.cid)):''}<br>
  <b>${brl(f.valor)}</b> · ${esc(pixVencTxt(f))}${f.pixLembreteEm?'<br>Último lembrete registrado em '+esc(arqQuando(f.pixLembreteEm)):''}</p>
  <div class="ofg">
    <div><label>Chave Pix do escritório</label><input class="ci" style="width:100%" value="${esc(c.pixChave||'')}" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" onchange="pixSetCfg('pixChave',this.value)"></div>
    <div><label>Nome do recebedor</label><input class="ci" style="width:100%" value="${esc(c.pixNome||'')}" placeholder="${esc(c.idNome||'Nathália Limberger')}" onchange="pixSetCfg('pixNome',this.value)"></div>
    <div><label>Cidade do recebedor</label><input class="ci" style="width:100%" value="${esc(c.pixCidade||'')}" placeholder="${esc(c.idCidade||'Santa Cruz')}" onchange="pixSetCfg('pixCidade',this.value)"></div>
  </div>
  ${payload?`<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;margin-top:12px">
    <div>${qr||'<p class="more" style="max-width:220px">O código ficou longo demais para o QR local; o copia e cola ao lado vale igual.</p>'}
    <small class="mu" style="display:block;text-align:center">QR gerado no próprio sistema</small></div>
    <div style="flex:1;min-width:240px"><label>Pix copia e cola (valor e parcela já identificados)</label>
    <textarea id="pix-copia" class="ci tcs" readonly style="min-height:84px;word-break:break-all">${esc(payload)}</textarea>
    <div class="tcb" style="justify-content:flex-start">
      <button type="button" class="btn" onclick="pixCopiar('${f.id}')">Copiar código</button>
      <a class="btn ghost" href="${esc(pixWaLink(f))}" target="_blank" rel="noopener noreferrer" onclick="pixLembrou('${f.id}')">Lembrete no WhatsApp</a>
    </div></div></div>`
  :'<p class="more" style="margin-top:12px">Preenche a chave Pix acima para gerar o copia e cola e o QR desta parcela. Ela fica salva nas configurações do financeiro.</p>'}
  <p class="more" style="margin:14px 0 0;padding:10px 12px;background:var(--chip);border-radius:8px">Sem gateway pago: o sistema só gera o código. <b>A confirmação do pagamento é manual ou pelo banco</b>: quando o Pix cair, marca a parcela como paga aqui ou no financeiro.</p>
  <div class="acts"><span>${f.pago?'':`<button type="button" class="btn ghost" onclick="pixMarcarPaga('${f.id}')">Marcar como paga (manual)</button>`}</span>
  <div><button type="button" class="btn ghost" onclick="pixAtual='';$('#dlg').close()">Fechar</button></div></div>`;
  $('#frm').onsubmit=e=>e.preventDefault();
  $('#dlg').className='drw w';
  if(!manter||!$('#dlg').open)$('#dlg').showModal();
}
/* lembretes na tela do financeiro: vencidas e vencendo em até 3 dias */
function pixLembretesHtml(){
  const hoje=iso(new Date()),lim=iso(new Date(Date.now()+3*864e5));
  const l=(db.fin||[]).filter(f=>pixParcela(f)&&f.data&&f.data<=lim)
    .sort((a,b)=>a.data.localeCompare(b.data));
  if(!l.length)return '';
  return `<div class="fcard" style="margin-bottom:18px"><h3 style="margin:0 0 4px">Lembretes de cobrança Pix <span class="cnt">${l.length}</span></h3>
  <p class="more" style="margin:0 0 10px">Parcelas vencidas ou vencendo em até 3 dias. O Pix é gerado aqui, sem gateway; a confirmação do pagamento é manual ou pelo banco.</p>
  ${l.map(f=>`<div class="row" style="align-items:center"><span><b>${esc(f.desc||'Parcela')}</b> · ${brl(f.valor)}
    <small>${[pn(f.pid),cn(f.cid),pixVencTxt(f),f.pixLembreteEm?'lembrete em '+arqQuando(f.pixLembreteEm):''].filter(Boolean).map(esc).join(' · ')}</small></span>
    <span style="white-space:nowrap"><button class="btn ghost" onclick="pixOpen('${f.id}')">Pix</button>
    <a class="btn ghost" href="${esc(pixWaLink(f))}" target="_blank" rel="noopener noreferrer" onclick="pixLembrou('${f.id}')">WhatsApp</a></span></div>`).join('')}
  </div>`;
}

/* ---- QR local (modo byte, correção M, versões 1 a 10) ----
   Sem biblioteca e sem serviço externo: o código da parcela não sai
   do navegador. Máscara fixa válida; formato e versão com BCH. */
const QR_M={ /* versão: [codewords totais, EC por bloco, blocos de dados] */
  1:[26,10,[16]],2:[44,16,[28]],3:[70,26,[44]],4:[100,18,[32,32]],
  5:[134,24,[43,43]],6:[172,16,[27,27,27,27]],7:[196,18,[31,31,31,31]],
  8:[242,22,[38,38,39,39]],9:[292,22,[36,36,36,37,37]],10:[346,26,[43,43,43,43,44]]};
const QR_ALIGN={1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50]};
const QR_RESTO={1:0,2:7,3:7,4:7,5:7,6:7,7:0,8:0,9:0,10:0};
const QR_EXP=[],QR_LOG=[];
(function(){let x=1;for(let i=0;i<255;i++){QR_EXP[i]=x;QR_LOG[x]=i;x<<=1;if(x&0x100)x^=0x11d}for(let i=255;i<512;i++)QR_EXP[i]=QR_EXP[i-255]})();
const qrMul=(a,b)=>a&&b?QR_EXP[QR_LOG[a]+QR_LOG[b]]:0;
function qrEc(dados,n){
  let gen=[1];
  for(let i=0;i<n;i++){const g=[1,QR_EXP[i]],novo=new Array(gen.length+1).fill(0);
    gen.forEach((c,j)=>{novo[j]^=qrMul(c,g[0]);novo[j+1]^=qrMul(c,g[1])});gen=novo}
  const resto=dados.concat(new Array(n).fill(0));
  for(let i=0;i<dados.length;i++){const coef=resto[i];if(coef)gen.forEach((c,j)=>{resto[i+j]^=qrMul(c,coef)})}
  return resto.slice(dados.length);
}
function qrMatriz(texto){
  const bytes=[...new TextEncoder().encode(texto)];
  let ver=0;
  for(let v=1;v<=10;v++){
    const dados=QR_M[v][2].reduce((a,b)=>a+b,0);
    const cab=v<10?2:2; /* modo 4 bits + tamanho 8 bits (16 na v10, cabe no arredondamento abaixo) */
    const cap=v<10?dados-2:Math.floor((dados*8-20)/8);
    if(bytes.length<=cap){ver=v;break}
  }
  if(!ver)return null;
  const [total,ecN,blocos]=QR_M[ver],dadosN=blocos.reduce((a,b)=>a+b,0);
  let bits='0100'+bytes.length.toString(2).padStart(ver<10?8:16,'0')
    +bytes.map(b=>b.toString(2).padStart(8,'0')).join('');
  bits+='0000'.slice(0,Math.min(4,dadosN*8-bits.length));
  while(bits.length%8)bits+='0';
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8),2));
  for(let i=0;cw.length<dadosN;i++)cw.push(i%2?0x11:0xEC);
  const partes=[];let pos=0;
  blocos.forEach(n=>{const d=cw.slice(pos,pos+n);pos+=n;partes.push({d,e:qrEc(d,ecN)})});
  const final=[];
  const maxD=Math.max(...blocos);
  for(let i=0;i<maxD;i++)partes.forEach(p=>{if(i<p.d.length)final.push(p.d[i])});
  for(let i=0;i<ecN;i++)partes.forEach(p=>final.push(p.e[i]));
  let dadosBits=final.map(b=>b.toString(2).padStart(8,'0')).join('')+'0'.repeat(QR_RESTO[ver]);
  const tam=17+ver*4,m=Array.from({length:tam},()=>new Array(tam).fill(null));
  const poe=(x,y,v)=>{if(x>=0&&x<tam&&y>=0&&y<tam)m[y][x]=v};
  const buscador=(x,y)=>{for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++){
    const dentro=dx>=0&&dx<=6&&dy>=0&&dy<=6;
    poe(x+dx,y+dy,dentro&&(dx===0||dx===6||dy===0||dy===6||(dx>=2&&dx<=4&&dy>=2&&dy<=4))?1:0)}};
  buscador(0,0);buscador(tam-7,0);buscador(0,tam-7);
  for(let i=8;i<tam-8;i++){poe(i,6,i%2?0:1);poe(6,i,i%2?0:1)}
  const centros=QR_ALIGN[ver];
  centros.forEach(cy=>centros.forEach(cx=>{
    if((cx===6&&cy===6)||(cx===6&&cy===tam-7)||(cx===tam-7&&cy===6))return;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
      poe(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1?1:0);
  }));
  poe(8,tam-8,1); /* módulo escuro */
  /* reserva formato (preenchido no fim) e versão */
  for(let i=0;i<9;i++){if(m[8][i]===null)poe(i,8,0);if(m[i][8]===null)poe(8,i,0)}
  for(let i=0;i<8;i++){poe(tam-1-i,8,0);poe(8,tam-1-i,0)}
  if(ver>=7)for(let i=0;i<6;i++)for(let j=0;j<3;j++){poe(tam-11+j,i,0);poe(i,tam-11+j,0)}
  /* dados em zigue-zague, máscara 0: (linha+coluna) par inverte */
  let bit=0,subindo=true;
  for(let x=tam-1;x>0;x-=2){
    if(x===6)x=5;
    for(let k=0;k<tam;k++){
      const y=subindo?tam-1-k:k;
      [x,x-1].forEach(cx=>{
        if(m[y][cx]!==null)return;
        let v=bit<dadosBits.length?Number(dadosBits[bit++]):0;
        if((y+cx)%2===0)v^=1;
        m[y][cx]=v;
      });
    }
    subindo=!subindo;
  }
  /* formato: EC M = 00, máscara 000, BCH(15,5) com máscara 101010000010010 */
  const fmtDados=0b00000;let fmtRem=fmtDados;
  for(let i=0;i<10;i++)fmtRem=(fmtRem<<1)^(((fmtRem>>9)&1)?0x537:0);
  const fmt=((fmtDados<<10)|(fmtRem&0x3FF))^0x5412;
  const fmtBit=i=>(fmt>>i)&1;
  for(let i=0;i<=5;i++)poe(8,i,fmtBit(i));
  poe(8,7,fmtBit(6));poe(8,8,fmtBit(7));poe(7,8,fmtBit(8));
  for(let i=9;i<15;i++)poe(14-i,8,fmtBit(i));
  for(let i=0;i<8;i++)poe(tam-1-i,8,fmtBit(i));
  for(let i=8;i<15;i++)poe(8,tam-15+i,fmtBit(i));
  poe(8,tam-8,1);
  if(ver>=7){
    let rem=ver;for(let i=0;i<12;i++)rem=(rem<<1)^(((rem>>11)&1)?0x1F25:0);
    const info=(ver<<12)|(rem&0xFFF);
    for(let i=0;i<18;i++){const v=(info>>i)&1;poe(tam-11+(i%3),Math.floor(i/3),v);poe(Math.floor(i/3),tam-11+(i%3),v)}
  }
  return m;
}
function pixQrSvg(texto){
  const m=qrMatriz(texto);if(!m)return '';
  const tam=m.length,margem=4,lado=tam+margem*2;
  let d='';
  m.forEach((linha,y)=>linha.forEach((v,x)=>{if(v)d+='M'+(x+margem)+' '+(y+margem)+'h1v1h-1z'}));
  return `<svg width="196" height="196" viewBox="0 0 ${lado} ${lado}" role="img" aria-label="QR Code do Pix" style="background:#fff;border:1px solid var(--line);border-radius:12px"><path d="${d}" fill="#201b17"/></svg>`;
}

/* ================= 5) aprovação no portal x entrega ================= */
/* entrega aguardando ganha a ação respondível no portal ligada a ela e ao
   marco que já existe (refId ent:<id>): nenhum marco novo é criado aqui. */
function entAprSync(p){
  if(!p||typeof db==='undefined'||!Array.isArray(db.apr))return false;
  let mudou=false;
  (p.entregas||[]).forEach(e=>{
    let a=db.apr.find(x=>x.entId===e.id);
    const marco=typeof marcosDe==='function'?marcosDe(p).find(m=>m.refId==='ent:'+e.id&&marcoAberto(m)):null;
    if(e.status==='aguardando'&&!a){
      const etapa=(typeof stgL==='function'?(stgL(p).find(x=>x.k===e.etapaK)||{}).n:'')||'';
      a={id:uid(),pid:p.id,tipo:'Aprovação',entId:e.id,marcoId:marco?marco.id:'',
        titulo:'Aprovar entrega '+e.nome+(etapa?' · '+etapa:''),
        desc:'Confira a entrega '+e.nome+(e.data?' de '+fd(e.data):'')+' e aprove ou solicite ajustes por aqui.',
        prazoDias:marco?marco.prazoDias:5,prazo:marco?marco.prazo:'',
        status:'Aguardando',resposta:''};
      db.apr.push(a);mudou=true;
    }
    if(a&&marco&&a.marcoId!==marco.id){a.marcoId=marco.id;mudou=true}
    if(a&&e.status!=='aguardando'&&a.status==='Aguardando'){
      /* fechado internamente: a ação do portal fecha junto, sem inventar nome do cliente */
      if(e.status==='aprovado'){a.status='Aprovado';a.respNome=e.aprovPor||a.respNome||'';a.rts=e.aprovTs||a.rts||Date.now()}
      else if(e.status==='ajustes'){a.status='Ajustes solicitados';a.respNome=e.ajustesPor||a.respNome||'';a.rts=e.ajustesTs||a.rts||Date.now()}
      if(a.status!=='Aguardando')mudou=true;
    }
  });
  return mudou;
}
/* registro completo da resposta do cliente: nome, data/hora e comentário
   na ação, na entrega e no marco (o mesmo marco, sem duplicar). */
function aprRegistro(p,a,st,nome,tx){
  const agora=new Date(),ts=agora.getTime(),dia=iso(agora);
  a.status=st;a.resposta=tx;a.rts=ts;a.respNome=nome;
  const marco=p&&typeof marcosDe==='function'
    ?marcosDe(p).find(m=>m.id===a.marcoId||m.refId===a.id||(a.entId&&m.refId==='ent:'+a.entId)):null;
  if(marco){marco.resultado=st;marco.resolvidoPor=nome;marco.resolvidoTs=ts}
  if(p&&a.entId){
    const e=(p.entregas||[]).find(x=>x.id===a.entId);
    if(e){
      if(st==='Aprovado'){e.aprovPor=nome;e.aprovTs=ts;if(!e.dataAprov)e.dataAprov=dia}
      if(st==='Ajustes solicitados'){e.ajustesPor=nome;e.ajustesTs=ts;if(!e.dataAjustes)e.dataAjustes=dia}
      e.respostaCliente=tx;
    }
  }
  return {ts,dia};
}
const aprQuandoTxt=a=>a&&a.rts?arqQuando(new Date(a.rts).toISOString()):'';

/* ================= 6) avisos por e-mail (fila pronta) =================
   Site estático não envia e-mail sozinho do navegador, e fingir que envia
   seria pior. O que fica pronto aqui: preferência sino/e-mail por pessoa
   e por tipo de aviso, e a fila db.emailFila (sincroniza como as outras
   coleções, coll 'emailFila' na tabela docs do Supabase) gerada a partir
   das notificações de quem ligou o e-mail, sem duplicar (id derivado da
   notificação). O envio em si é uma Edge Function no Supabase com SMTP
   próprio ou provedor de e-mail: código e passo a passo em
   supabase/functions/enviar-avisos/ e supabase/README-avisos-email.md.
   O serviço padrão do Supabase limita os e-mails de autenticação
   (convite e senha) a 2 por hora no projeto todo: não usar esse caminho
   para avisos, e não testar em rajada. */
const NF_TIPOS=[['conversa','Mensagens e convites das Conversas'],['cliente','Respostas do cliente no portal'],['mencao','Menções em tarefas'],['bastao','Passagem de bastão'],['outro','Outros avisos']];
const nfPessoaDe=para=>para==='@owner'
  ?db.people.find(p=>p.papel==='Proprietária')
  :db.people.find(p=>p.nome===para);
function nfPrefDe(para,tipo){
  const p=nfPessoaDe(para),pref=p&&p.nfPref&&p.nfPref[tipo];
  if(pref)return {sino:pref.sino!==false,email:!!pref.email};
  /* preferência antiga global (nfOff) continua valendo como sino desligado */
  return {sino:!((db.look||{}).nfOff||[]).includes(tipo),email:false};
}
function nfPrefSet(personId,tipo,canal,on){
  const p=db.people.find(x=>x.id===personId);if(!p)return;
  p.nfPref=p.nfPref||{};
  const atual=nfPrefDe(p.nome,tipo);
  atual[canal]=!!on;p.nfPref[tipo]=atual;
  save();render();
  if(canal==='email'&&on&&!p.email)toast('E-mail ligado para '+p.nome+', mas falta o endereço dela na lista acima. Sem endereço, o aviso entra na fila como sem destinatário.');
}
function emailFilaDaNotif(n){
  if(!n||!n.id)return null;
  db.emailFila=db.emailFila||[];
  const id='em-'+n.id;
  if(db.emailFila.some(x=>x.id===id||x.notifId===n.id))return null; /* sem duplicar */
  const pref=nfPrefDe(n.para,n.tipo||'outro');
  if(!pref.email)return null;
  const pessoa=nfPessoaDe(n.para),email=((pessoa&&pessoa.email)||'').trim();
  const rotulo=(NF_TIPOS.find(t=>t[0]===(n.tipo||'outro'))||[])[1]||'Aviso';
  const item={id,notifId:n.id,para:pessoa?pessoa.nome:n.para,paraEmail:email,
    tipo:n.tipo||'outro',assunto:'Aviso do escritório · '+rotulo,
    corpo:n.txt+(n.pid&&pn(n.pid)?'\n\nProjeto: '+pn(n.pid):'')+'\n\nAbrir o sistema: '+(typeof location!=='undefined'?location.origin+location.pathname:''),
    pid:n.pid||'',link:n.link||'',status:email?'pendente':'sem-destinatario',
    tentativas:0,criadoEm:new Date().toISOString()};
  db.emailFila.push(item);
  return item;
}
/* gera a fila das notificações não lidas de quem ligou o e-mail agora;
   quem já está na fila não duplica, e sem-destinatário ganha o endereço
   se ele foi cadastrado depois. Nenhum envio acontece aqui. */
function emailFilaGerar(){
  db.emailFila=db.emailFila||[];let novos=0,atualizados=0;
  (db.notifs||[]).filter(n=>!n.lida).forEach(n=>{
    const ja=db.emailFila.find(x=>x.notifId===n.id);
    if(ja){
      if(ja.status==='sem-destinatario'){
        const pessoa=nfPessoaDe(n.para),email=((pessoa&&pessoa.email)||'').trim();
        if(email){ja.paraEmail=email;ja.status='pendente';atualizados++}
      }
      return;
    }
    if(emailFilaDaNotif(n))novos++;
  });
  save();render();
  toast(novos||atualizados
    ?'Fila atualizada: '+novos+' novo(s) e '+atualizados+' com endereço completado. O envio depende da Edge Function no Supabase.'
    :'Nada novo para a fila: ou o e-mail está desligado, ou as notificações não lidas já estão na fila.');
}
function emailFilaCancelar(id,btn){
  const x=(db.emailFila||[]).find(y=>y.id===id);if(!x)return;
  if(btn&&typeof sure==='function'&&!sure(btn,'emf'+id,'Cancelar este e-mail?'))return;
  x.status='cancelado';save();render();
}
function emailPrefsHtml(){
  const fila=db.emailFila||[];
  const conta=s=>fila.filter(x=>x.status===s).length;
  const pessoas=db.people.slice().sort((a,b)=>(b.papel==='Proprietária')-(a.papel==='Proprietária')||a.nome.localeCompare(b.nome));
  const cab=`<div class="tcard"><h3 style="margin-top:0">Sino e e-mail, por pessoa e por tipo de aviso</h3>
  <p class="more" style="margin:0 0 12px">A preferência fica salva no cadastro de cada pessoa. <b>O navegador não envia e-mail sozinho</b>: com o e-mail ligado, cada aviso novo entra numa <b>fila de e-mails pendentes</b> aqui no sistema, sem duplicar. Para a fila virar e-mail de verdade, falta ligar o envio no Supabase (SMTP próprio ou Edge Function com provedor de e-mail); o passo a passo está em <b>supabase/README-avisos-email.md</b>, junto dos arquivos do sistema. Cuidado: o serviço padrão do Supabase limita os e-mails de convite e senha a <b>2 por hora</b> no projeto todo, então esse caminho não serve para avisos e teste em rajada queima o limite dos convites.</p>
  <div class="tctop" style="margin:0 0 6px"><span class="chip">fila: ${conta('pendente')} pendente(s)</span><span class="chip">${conta('sem-destinatario')} sem destinatário</span><span class="chip">${conta('enviada')} enviada(s)</span><span class="chip">${conta('erro')} com erro</span>
  <button class="btn ghost" onclick="emailFilaGerar()">Gerar fila das notificações não lidas</button></div></div>`;
  const lista=pessoas.length?pessoas.map(p=>`<div class="tcard">
    <div class="tctop" style="justify-content:space-between;margin:0 0 8px"><b>${esc(p.nome)}${p.papel==='Proprietária'?' <span class="chip">proprietária</span>':''}</b>
    <span style="display:flex;gap:6px;align-items:center"><label style="margin:0">E-mail</label>
    <input class="ci" style="width:240px" type="email" value="${esc(p.email||'')}" placeholder="endereço para os avisos" onchange="ed('people','${p.id}','email',this.value)"></span></div>
    ${NF_TIPOS.map(([k,l])=>{const pref=nfPrefDe(p.nome,k);return `<div class="row" style="align-items:center"><span>${esc(l)}</span>
      <span style="white-space:nowrap"><label style="margin:0 14px 0 0;display:inline-flex;gap:6px;align-items:center;color:var(--ink)"><input type="checkbox" style="width:auto"${pref.sino?' checked':''} onchange="nfPrefSet('${p.id}','${k}','sino',this.checked)"> sino</label>
      <label style="margin:0;display:inline-flex;gap:6px;align-items:center;color:var(--ink)"><input type="checkbox" style="width:auto"${pref.email?' checked':''} onchange="nfPrefSet('${p.id}','${k}','email',this.checked)"> e-mail</label></span></div>`}).join('')}
  </div>`).join(''):'<p class="empty">Cadastre a equipe na aba Equipe para definir as preferências de aviso.</p>';
  const recentes=fila.slice().sort((a,b)=>String(b.criadoEm).localeCompare(String(a.criadoEm))).slice(0,12);
  const filaHtml=recentes.length?`<div class="tcard"><h3 style="margin-top:0">Fila de e-mails</h3>
    ${recentes.map(x=>`<div class="row" style="align-items:center"><span><b>${esc(x.para)}</b> · ${esc(x.assunto)}<small>${esc(x.corpo.split('\n')[0].slice(0,110))} · ${esc(arqQuando(x.criadoEm))}</small></span>
    <span style="white-space:nowrap"><span class="chip">${esc(x.status)}</span>${x.status==='pendente'||x.status==='sem-destinatario'?` <button class="btn ghost" onclick="emailFilaCancelar('${x.id}',this)">Cancelar</button>`:''}</span></div>`).join('')}
    <p class="more" style="margin:10px 0 0">Pendente aqui significa aguardando a Edge Function no Supabase enviar. Quando ela enviar, o status muda para enviada nesta lista.</p></div>`:'';
  return cab+lista+filaHtml;
}
