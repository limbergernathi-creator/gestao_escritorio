/* convite.js - Convite por código, sem link de e-mail e sem entrar no
   Supabase a cada convite (30/12/2026).
   A proprietária gera um código de uso único (100 bits, validade de 7 dias)
   na ficha da pessoa ou no acesso do Du e passa o código pra ela por onde
   quiser (WhatsApp, pessoalmente). A pessoa cria a conta na tela de login
   com e-mail + senha + código. O sistema só guarda o HASH do código (com
   sal aleatório, amarrado ao e-mail e ao destino), nunca o código em texto:
   o código aparece uma única vez na tela de quem gerou. Ao entrar, o código
   é conferido contra o hash; se bater e estiver no prazo, o login vincula
   à ficha (papel dela) ou ao financeiro do Du, e o hash é apagado, então o
   mesmo código não serve de novo. E-mail sozinho não vincula mais ninguém.
   Limite honesto: isto trava a tela e o vínculo. Quem cria uma conta
   qualquer continua autenticado no Supabase; isolamento de verdade dos
   dados pede policy (RLS) no banco, como já anotado no du.js. */

const inviteNormEmail=v=>String(v||'').trim().toLowerCase();
const inviteEmailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteNormEmail(v));
const inviteNormCode=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const inviteCodeDisplay=v=>inviteNormCode(v).replace(/(.{4})(?=.)/g,'$1-');
let inviteLastCode=null; /* {key,code,expiresAt} só na memória, pra mostrar uma vez */
let inviteRedeemError='';
/* Acesso aprovado sem ficha (31/12/2026): proprietária aprova um e-mail em
   Configurações > Equipe. Não cria pessoa na Equipe, não entra em tarefas/
   horas/responsáveis. Somente leitura, revogável. */
function approvedLogins(){const l=db.look&&db.look.approvedLogins;return Array.isArray(l)?l:[]}
function approvedRecord(email,uid){
 const em=inviteNormEmail(email||(typeof CL!=='undefined'&&CL.email)||window.NL_USER_EMAIL||'');
 const id=uid||(typeof CL!=='undefined'&&CL.uid)||'';
 return approvedLogins().find(x=>x&&((id&&x.uid===id)||(em&&inviteNormEmail(x.email)===em)))||null;
}
function approvedLogin(email,uid){
 const a=approvedRecord(email,uid);
 return a&&a.status!=='revoked'?a:null;
}
/* A ficha da proprietária é a identidade que nunca vira somente leitura,
   mesmo se o e-mail dela for aprovado por engano. Qualquer outro login
   aprovado vence a flag bruta CL.owner (profile owner antigo no Supabase):
   é isso que faz o colaborador entrar como ele mesmo, sem edição. */
function approvedOwnerPerson(){
 return (db.people||[]).find(p=>p&&(p.roleId==='proprietario'||p.papel==='Proprietária'||
  String(p.funcao||'').trim().toLowerCase()==='proprietário'))||null;
}
function approvedIsOwnerLogin(email,uid){
 const o=approvedOwnerPerson(); if(!o)return false;
 const em=inviteNormEmail(email||(typeof CL!=='undefined'&&CL.email)||window.NL_USER_EMAIL||'');
 const id=uid||(typeof CL!=='undefined'&&CL.uid)||'';
 return !!((id&&o.uid===id)||(em&&inviteNormEmail(o.email)===em));
}
function approvedActor(){
 if(typeof CL==='undefined'||!CL.on)return null;
 const a=approvedLogin(); if(!a||approvedIsOwnerLogin())return null;
 return {nome:a.nome||'Acesso aprovado',papel:'Somente leitura',readOnly:true,approvedEmail:a.email,
  perms:{projVerTodos:true,projAtua:false,projArquivos:true,agendaVer:true,clientesVer:true,conversasVer:true,padroesVer:true,equipeVer:true,horasVer:true}};
}
function approvedReadOnly(){return !!approvedActor()}
function approvedRevokedLogin(){
 if(typeof CL==='undefined'||!CL.on||approvedIsOwnerLogin())return null;
 const a=approvedRecord();
 return a&&a.status==='revoked'?a:null;
}
function approvedAdd(){
 if(!inviteCan()){toast('Só a proprietária pode aprovar acesso.');return}
 const emEl=document.getElementById('approvedEmail'),nmEl=document.getElementById('approvedName');
 const email=inviteNormEmail(emEl&&emEl.value),nome=String(nmEl&&nmEl.value||'').trim()||'Acesso aprovado';
 if(!inviteEmailOk(email)){toast('Digite um e-mail válido pra aprovar.');return}
 if(approvedIsOwnerLogin(email,'')||email===inviteNormEmail((typeof CL!=='undefined'&&CL.email)||window.NL_USER_EMAIL||'')){toast('Esse é o e-mail da proprietária: ela já entra com acesso total, não precisa aprovar.');return}
 if(db.people.some(x=>inviteNormEmail(x.email)===email)){toast('Esse e-mail já tem ficha na Equipe.');return}
 db.look=db.look||{};db.look.approvedLogins=approvedLogins();
 const old=db.look.approvedLogins.find(x=>inviteNormEmail(x.email)===email);
 if(old){old.nome=nome;old.status='active';old.approvedAt=new Date().toISOString()}
 else db.look.approvedLogins.push({id:'a'+Date.now(),email,nome,status:'active',uid:'',approvedAt:new Date().toISOString()});
 save();render();toast('E-mail aprovado. A pessoa entra normal com e-mail e senha, sem código e sem ficha na Equipe.');
}
function approvedRevoke(id){
 if(!inviteCan())return;
 const a=approvedLogins().find(x=>x.id===id);if(!a)return;
 a.status='revoked';a.revokedAt=new Date().toISOString();save();render();toast('Acesso revogado para '+a.email+'.');
}
function approvedDelete(id){
 if(!inviteCan())return;
 db.look.approvedLogins=approvedLogins().filter(x=>x.id!==id);save();render();
}
function approvedHtml(){
 const list=approvedLogins();
 return `<p class="more" style="margin-bottom:10px">Pra login que só precisa consultar, como o colaborador da Muse: aprove o e-mail aqui. <b>Não cria ficha na Equipe</b>, não vira responsável nem entra em horas. Entra normal com e-mail e senha, <b>somente leitura</b>, e tu revoga quando quiser.</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><input id="approvedName" class="ci" placeholder="Nome (ex.: Muse)" style="flex:1;min-width:160px"><input id="approvedEmail" type="email" class="ci" placeholder="E-mail do login" style="flex:2;min-width:220px"><button type="button" class="btn" onclick="approvedAdd()">Aprovar e-mail</button></div>
 ${list.length?list.map(a=>`<div class="row"><span><b>${esc(a.nome||'Acesso aprovado')}</b><small>${esc(a.email)} · somente leitura${a.uid?' · já entrou':''}</small></span><span>${a.status==='revoked'?`<span class="chip">Revogado</span> <button class="btn ghost" onclick="approvedDelete('${a.id}')">Excluir</button>`:`<span class="chip">Aprovado</span> <button class="btn ghost" onclick="approvedRevoke('${a.id}')">Revogar</button>`}</span></div>`).join(''):'<p class="empty" style="padding:6px 0">Nenhum e-mail aprovado sem ficha.</p>'}`;
}

function inviteCodeState(o){
  if(!o||!o.inviteCodeHash||!o.inviteCodeSalt||!o.inviteCodeExpiresAt)return 'none';
  if(o.inviteCodeUsedAt)return 'used';
  return new Date(o.inviteCodeExpiresAt).getTime()>Date.now()?'active':'expired';
}
function inviteState(m){
  if(!m)return 'none';
  if(m.uid)return 'active';
  if(inviteCodeState(m)==='active'&&inviteNormEmail(m.inviteEmail)===inviteNormEmail(m.email))return 'code';
  if(inviteCodeState(m)==='expired'&&inviteNormEmail(m.inviteEmail)===inviteNormEmail(m.email))return 'expired';
  if(m.inviteStatus==='sent'&&inviteNormEmail(m.inviteEmail)===inviteNormEmail(m.email)&&inviteEmailOk(m.email))return 'sent';
  return 'none';
}
function inviteCan(){
  /* Só a proprietária logada na nuvem gera código. Na prévia "ver como" e
     para colaborador, permActor() existe e o convite some. */
  return !!(typeof CL!=='undefined'&&CL.on&&CL.owner&&!approvedActor()&&!approvedRevokedLogin()&&window.NL_SB&&window.NL_SB.auth&&
    (typeof permActor!=='function'||!permActor()));
}
function inviteRedirectUrl(){
  try{return location.origin+location.pathname+'?nl_convite=1'}catch(e){return location.href.split('#')[0].split('?')[0]+'?nl_convite=1'}
}
function inviteWhen(m){
  const v=m&&(m.inviteCodeExpiresAt||m.inviteSentAt);
  if(!v)return '';
  const d=new Date(v);
  if(isNaN(d))return '';
  return ' em '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
}
function inviteCodeBox(key){
  if(!inviteLastCode||inviteLastCode.key!==key)return '';
  const exp=new Date(inviteLastCode.expiresAt);
  const expTxt=isNaN(exp)?'':exp.toLocaleDateString('pt-BR');
  return `<div style="flex-basis:100%;background:#f3ead9;border:1px solid #d8c9ae;border-radius:12px;padding:12px 14px">
    <small style="display:block;margin-bottom:6px">Código de convite, vale uma vez só${expTxt?' até '+expTxt:''}. Passe pra pessoa junto com o endereço do sistema. Ele não fica guardado: se fechar esta tela, gere outro.</small>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <input id="inviteCodeShown" readonly value="${esc(inviteCodeDisplay(inviteLastCode.code))}" aria-label="Código de convite" style="font:700 18px/1.2 ui-monospace,monospace;letter-spacing:1px;padding:10px 12px;border-radius:10px;border:1px solid #cbb894;background:#fffdf8;min-width:260px">
      <button type="button" class="btn" onclick="inviteCodeCopy(this)">Copiar código</button>
      <button type="button" class="btn ghost" onclick="inviteCodeDismiss()">Fechar</button>
    </div>
    <small style="display:block;margin-top:8px">Na tela de login, a pessoa toca em <b>Tenho um código de convite, criar minha conta</b> e usa o mesmo e-mail do cadastro.</small>
  </div>`;
}
function inviteCodeCopy(btn){
  const el=document.getElementById('inviteCodeShown');
  if(!el)return;
  const done=()=>{if(btn)btn.textContent='Copiado';toast('Código copiado.')};
  try{navigator.clipboard.writeText(el.value).then(done,()=>{el.select();document.execCommand('copy');done()})}
  catch(e){el.select();try{document.execCommand('copy');done()}catch(x){toast('Selecione o código e copie manualmente.')}}
}
function inviteCodeDismiss(){inviteLastCode=null;render()}
function inviteHtml(m,compact){
  const st=inviteState(m),can=inviteCan();
  if(st==='active'){
    const who=(typeof CL!=='undefined'&&CL.names&&m.uid&&CL.names[m.uid])||m.email||'vinculado';
    return `<span class="chip" title="Acesso ativo vinculado a ${esc(who)}">Acesso ativo</span>`+
      (compact?'':`<small>${esc(who)}</small>`);
  }
  if(!inviteEmailOk(m&&m.email)){
    return `<span class="chip">Sem convite</span>`+(compact?'':'<small>cadastre um e-mail válido para gerar o código</small>');
  }
  if(st==='code'){
    return `<span class="chip">Código aguardando uso</span>`+
      (compact?'':`<small>vale até${inviteWhen(m)} para ${esc(m.email)}</small>`)+
      (can?` <button type="button" class="btn ghost" onclick="inviteCodeGenerate('${m.id}',this)">Gerar novo código</button>`+
           ` <button type="button" class="btn ghost" onclick="inviteCodeCancel('${m.id}')">Cancelar código</button>`:'')+
      inviteCodeBox('person:'+m.id);
  }
  const rotulo=st==='expired'?'Código vencido':st==='sent'?'Convite antigo por e-mail':'Sem convite';
  return `<span class="chip">${rotulo}</span>`+
    (can?` <button type="button" class="btn ghost" onclick="inviteCodeGenerate('${m.id}',this)">Gerar código de convite</button>`
        :(compact?'':'<small>só a proprietária pode gerar código</small>'))+
    inviteCodeBox('person:'+m.id);
}
function inviteCardHtml(m){
  const st=inviteState(m);
  const txt=st==='active'
    ?'<b>Entra com e-mail e senha próprios.</b> O login dela já está ligado a esta ficha.'
    :st==='code'
      ?`<b>Código gerado</b> para <b>${esc(m.email)}</b>, válido até${inviteWhen(m)}. Ela cria a conta na tela de login com o código e entra com o papel desta ficha. Gerar outro invalida o anterior.`
      :'<b>Ainda não tem acesso.</b> Gere um código de convite e passe pra ela: ela cria a própria conta e senha na tela de login, sem link de e-mail, e entra com o papel desta ficha.';
  return `<div class="tcard"><h3 style="margin-top:0">Acesso ao sistema</h3>
    <p class="more" style="margin:0 0 10px">${txt}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${inviteHtml(m)}</div>
  </div>`;
}
function inviteFormHtml(id){
  const m=id?db.people.find(x=>x.id===id):null;
  if(m){
    return `<div class="tcard" style="margin-top:14px"><h3 style="margin-top:0">Acesso ao sistema</h3>
      <p class="more" style="margin:0 0 10px">O código fica amarrado ao e-mail do cadastro acima. Se você trocar o e-mail, gere um código novo.</p>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${inviteHtml(m)}</div></div>`;
  }
  return `<div class="tcard" style="margin-top:14px"><h3 style="margin-top:0">Acesso ao sistema</h3>
    <p class="more" style="margin:0 0 10px">Preencha nome, função e e-mail. Este botão salva o cadastro e já gera o código de convite pra você passar pra pessoa.</p>
    ${inviteCan()?'<button type="button" class="btn ghost" onclick="inviteFromForm(\'\',this)">Salvar e gerar código de convite</button>':'<small>só a proprietária pode gerar código</small>'}
  </div>`;
}
/* --- geração e conferência do código --- */
function inviteRandomBytes(n){
  const a=new Uint8Array(n);
  (window.crypto||{}).getRandomValues?window.crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.floor(Math.random()*256));
  return a;
}
function inviteNewCode(){
  /* 20 caracteres de alfabeto de 32 sem letras ambíguas = 100 bits. */
  const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...inviteRandomBytes(20)].map(b=>abc[b%32]).join('');
}
function inviteHex(bytes){return [...bytes].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function inviteHash(code,salt,email,target){
  const txt='nl-invite-v1|'+salt+'|'+inviteNormEmail(email)+'|'+target+'|'+inviteNormCode(code);
  if(!(window.crypto&&crypto.subtle&&crypto.subtle.digest))throw new Error('sem crypto.subtle');
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
  return inviteHex(new Uint8Array(buf));
}
async function inviteMakeCode(email,target){
  const code=inviteNewCode(),salt=inviteHex(inviteRandomBytes(16));
  const expiresAt=new Date(Date.now()+7*24*60*60*1000).toISOString();
  return {code,fields:{
    inviteStatus:'sent',inviteEmail:inviteNormEmail(email),inviteSentAt:new Date().toISOString(),
    inviteCodeSalt:salt,inviteCodeHash:await inviteHash(code,salt,email,target),
    inviteCodeExpiresAt:expiresAt,inviteCodeUsedAt:''
  }};
}
function inviteClearCode(o){
  if(!o)return;
  delete o.inviteCodeHash;delete o.inviteCodeSalt;delete o.inviteCodeExpiresAt;
}
async function inviteCodeGenerate(id,btn){
  if(!inviteCan()){toast('Só a proprietária pode gerar código de convite.');return false}
  const m=db.people.find(x=>x.id===id);
  if(!m){toast('Pessoa não encontrada.');return false}
  const f=document.getElementById('frm');
  const em=f&&f.elements&&f.elements.email?inviteNormEmail(f.elements.email.value):'';
  if(em&&em!==inviteNormEmail(m.email))m.email=em;
  const email=inviteNormEmail(m.email);
  if(!inviteEmailOk(email)){toast('Cadastre um e-mail válido para '+m.nome+' antes de gerar o código.');return false}
  const dup=db.people.find(p=>p!==m&&inviteNormEmail(p.email)===email&&(p.uid||inviteState(p)==='code'));
  if(dup){toast('Esse e-mail já está ligado a '+dup.nome+'. Confira o cadastro antes de convidar.');return false}
  if(typeof duCfg==='function'){const dc=duCfg();if(dc&&inviteNormEmail(dc.email)===email&&dc.status!=='revoked'){toast('Esse e-mail é o acesso do Du, fora da equipe. Use outro e-mail pra ficha.');return false}}
  const old=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='Gerando…'}
  try{
    const made=await inviteMakeCode(email,'person:'+m.id);
    m.email=email;
    if(!m.uid){Object.assign(m,made.fields);m.inviteSentBy=(typeof CL!=='undefined'&&CL.uid)||'';delete m.inviteAcceptedAt}
    inviteLastCode={key:'person:'+m.id,code:made.code,expiresAt:made.fields.inviteCodeExpiresAt};
    save();
    const dlg=document.getElementById('dlg');if(dlg&&dlg.open)dlg.close();
    render();
    toast('Código gerado para '+m.nome+'. Ele aparece uma vez só na ficha: copie e passe pra ela.');
    return true;
  }catch(e){
    toast('Não foi possível gerar o código neste navegador. Abra o sistema pelo endereço oficial (https) e tente de novo.');
    return false;
  }finally{
    if(btn){btn.disabled=false;btn.textContent=old}
  }
}
function inviteCodeCancel(id){
  if(!inviteCan())return;
  const m=db.people.find(x=>x.id===id);
  if(!m)return;
  inviteClearCode(m);
  if(m.inviteStatus==='sent')delete m.inviteStatus;
  if(inviteLastCode&&inviteLastCode.key==='person:'+id)inviteLastCode=null;
  save();render();toast('Código cancelado. Ele não serve mais pra criar acesso.');
}
async function inviteFromForm(id,btn){
  if(!inviteCan()){toast('Só a proprietária pode gerar código de convite.');return}
  const f=document.getElementById('frm');
  if(!f)return;
  const val=n=>f.elements[n]?String(f.elements[n].value||'').trim():'';
  const nome=val('nome'),email=inviteNormEmail(val('email'));
  if(!nome){toast('Informe o nome da pessoa antes de convidar.');return}
  if(!inviteEmailOk(email)){toast('Informe um e-mail válido antes de convidar.');return}
  let m=id?db.people.find(x=>x.id===id):null;
  const roleId=val('roleId')||'colaborador';
  const role=(typeof rolesList==='function'?rolesList():[]).find(r=>r.id===roleId);
  const dados={nome,roleId,funcao:role?role.nome:val('funcao'),email,tel:val('tel'),aniv:val('aniv'),cor:val('cor')};
  if(m)Object.assign(m,dados);
  else{m=Object.assign({id:'i'+Date.now()+Math.random().toString(36).slice(2,5)},dados);db.people.push(m)}
  save();
  const ok=await inviteCodeGenerate(m.id,btn);
  const dlg=document.getElementById('dlg');
  if(dlg&&dlg.open)dlg.close();
  if(typeof nav==='function')nav('member',m.id);else render();
  if(!ok)toast('Cadastro salvo. O código não foi gerado agora; gere na ficha quando quiser.');
}
/* Compatibilidade com chamadas antigas: convidar agora é gerar código. */
function inviteSend(id,btn){return inviteCodeGenerate(id,btn)}
function inviteErrorText(e){
  const msg=String((e&&e.message)||e||'').toLowerCase();
  if(/signups not allowed|signup.*disabled|not allowed.*sign/.test(msg))return 'O cadastro de novos usuários está desligado no Supabase. Uma única vez: Authentication, Providers, Email, ligue Allow new users to sign up e desligue Confirm email.';
  return 'Não foi possível concluir agora. Confira a internet e tente de novo.';
}
/* --- resgate: código + e-mail da conta vinculam, uma vez só --- */
function invitePendingCode(){
  try{return inviteNormCode(sessionStorage.getItem('nl-invite-code')||'')}catch(e){return ''}
}
function inviteForgetCode(){
  try{sessionStorage.removeItem('nl-invite-code');sessionStorage.removeItem('nl-invite-email')}catch(e){}
}
async function inviteCodeMatches(code,o,email,target){
  if(inviteCodeState(o)!=='active')return false;
  try{return (await inviteHash(code,o.inviteCodeSalt,email,target))===o.inviteCodeHash}
  catch(e){return false}
}
async function inviteRedeem(codeInput){
  if(typeof CL==='undefined'||!CL.on||!CL.uid)return false;
  if(approvedIsOwnerLogin())return false; /* proprietária: nada a vincular */
  const email=inviteNormEmail(window.NL_USER_EMAIL||CL.email||'');
  const approved=approvedLogin(email,CL.uid);
  /* Somente leitura não grava nem o próprio vínculo: save() fica bloqueado
     pra esse acesso, então não fingir que gravou. */
  if(approved){inviteForgetCode();inviteRedeemError='';return true}
  if(CL.owner&&!approvedRevokedLogin())return false;
  const mine=Array.isArray(db.people)?db.people.find(p=>p.uid===CL.uid):null;
  if(mine){
    inviteForgetCode();
    if(mine.inviteStatus!=='active'){mine.inviteStatus='active';mine.inviteAcceptedAt=mine.inviteAcceptedAt||new Date().toISOString();inviteClearCode(mine);save()}
    return true;
  }
  if(typeof duCfg==='function'){
    const dc=duCfg();
    if(dc&&dc.status==='active'&&(dc.uid===CL.uid||inviteNormEmail(dc.email)===email)){inviteForgetCode();inviteRedeemError='';return true}
  }
  const code=inviteNormCode(codeInput||invitePendingCode());
  if(!code||!inviteEmailOk(email))return false;
  /* Equipe primeiro: ficha com o mesmo e-mail e código válido. */
  const pessoas=(db.people||[]).filter(p=>inviteNormEmail(p.email)===email&&!p.uid);
  for(const m of pessoas){
    if(await inviteCodeMatches(code,m,email,'person:'+m.id)){
      m.uid=CL.uid;m.inviteStatus='active';m.inviteEmail=email;
      m.inviteAcceptedAt=new Date().toISOString();m.inviteCodeUsedAt=m.inviteAcceptedAt;
      inviteClearCode(m);
      if(CL.names)CL.names[CL.uid]=m.nome;
      inviteForgetCode();inviteRedeemError='';
      save();render();
      toast('Acesso vinculado a '+m.nome+'. Bem-vinda ao sistema.');
      return true;
    }
  }
  /* Du: financeiro dele, fora da equipe. */
  if(typeof duCfg==='function'&&typeof duSetCfg==='function'){
    const dc=duCfg();
    if(dc&&dc.status==='sent'&&inviteNormEmail(dc.email)===email&&await inviteCodeMatches(code,dc,email,'du')){
      const doc=Object.assign({},dc,{status:'active',uid:CL.uid,acceptedAt:new Date().toISOString(),inviteCodeUsedAt:new Date().toISOString()});
      inviteClearCode(doc);
      try{
        if(CL.db)await CL.db.doc('meta/duGuest').set(doc);
      }catch(e){
        inviteRedeemError='O código conferiu, mas não foi possível gravar a liberação agora. Confira a internet e toque em Vincular de novo.';
        render();return false;
      }
      duSetCfg(doc);
      if(typeof CL!=='undefined')CL.duGuest=doc;
      inviteForgetCode();inviteRedeemError='';
      render();
      toast('Acesso liberado. Você vê só o seu financeiro e as faturas dos cartões.');
      return true;
    }
  }
  const dcDiag=(typeof duCfg==='function')?duCfg():null;
  const pessoaDiag=(db.people||[]).find(p=>inviteNormEmail(p.email)===email);
  if(code.length!==20)inviteRedeemError='O código tem 20 letras/números, sem contar os tracinhos. Confira se copiou inteiro e tente de novo.';
  else if(dcDiag&&inviteNormEmail(dcDiag.email)!==email&&!pessoaDiag)inviteRedeemError='Tu entrou com '+email+', mas o convite do Du foi gerado pra outro e-mail. Saia e entre/crie a conta com o e-mail exato do convite, ou peça pra proprietária gerar o código pro e-mail certo.';
  else if(dcDiag&&inviteNormEmail(dcDiag.email)===email&&inviteCodeState(dcDiag)==='expired')inviteRedeemError='Esse código venceu. Peça um código novo pra proprietária e digite aqui, sem criar outra conta.';
  else if(dcDiag&&dcDiag.status==='active')inviteRedeemError='O Acesso do Du está vinculado a outro e-mail. Entre com o e-mail exato que a proprietária vinculou, ou peça pra ela trocar o vínculo pro e-mail desta conta. Não precisa código.';
  else if(dcDiag&&inviteNormEmail(dcDiag.email)===email)inviteRedeemError='O e-mail está certo, mas o código digitado não confere com o último gerado. Confira letra por letra; se a proprietária gerou outro depois, só o mais novo vale.';
  else inviteRedeemError='Não achei convite ativo pra '+email+'. Confira o e-mail da conta e peça um código novo pra proprietária.';
  inviteForgetCode();
  render();
  return false;
}
function inviteAutoLink(){return inviteRedeem()}
function inviteNeedsLink(){
  if(typeof CL==='undefined'||!CL.on||approvedIsOwnerLogin()||approvedActor())return false;
  if(approvedRevokedLogin())return true; /* revogado não volta a ser proprietária pela flag bruta */
  return !!(!CL.owner&&typeof mem==='function'&&!mem()&&
    !(typeof duMode==='function'&&duMode()));
}
async function inviteRedeemFromPending(btn){
  const el=document.getElementById('invitePendingCode');
  const code=inviteNormCode(el?el.value:'');
  if(!code){inviteRedeemError='Digite o código de convite que a proprietária te passou.';render();return}
  try{sessionStorage.setItem('nl-invite-code',code)}catch(e){}
  if(btn){btn.disabled=true;btn.textContent='Conferindo…'}
  const ok=await inviteRedeem(code);
  if(!ok&&btn){btn.disabled=false;btn.textContent='Vincular meu acesso'}
}
function invitePendingView(){
  const email=inviteNormEmail((typeof CL!=='undefined'&&CL.email)||window.NL_USER_EMAIL||'');
  return `<div class="top"><div><h1>Quase lá</h1>
    <p class="lead" style="text-transform:none">Tu já entrou com <b>${esc(email)}</b>. ${approvedRevokedLogin()?'Este acesso foi revogado pela proprietária. Se ela aprovar de novo, saia e entre outra vez.':'Agora digite o código mais novo que a proprietária te passou. Não precisa criar outra conta.'}</p></div>
    <div class="tools"><button class="btn ghost" onclick="if(window.NL_LOGOUT)NL_LOGOUT()">Sair</button></div></div>
  <div class="tcard" style="max-width:560px">
    <label for="invitePendingCode" style="display:block;margin-bottom:6px"><b>Código de convite</b></label>
    <input id="invitePendingCode" class="ci" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false"
      placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" style="width:100%;font:700 17px/1.2 ui-monospace,monospace;letter-spacing:1px;padding:12px"
      onkeydown="if(event.key==='Enter'){event.preventDefault();inviteRedeemFromPending(document.getElementById('invitePendingBtn'))}">
    ${inviteRedeemError?`<p style="color:var(--late);margin:12px 0 0">${esc(inviteRedeemError)}</p>`:''}
    <div style="margin-top:14px"><button id="invitePendingBtn" type="button" class="btn" onclick="inviteRedeemFromPending(this)">Vincular meu acesso</button></div>
    <p class="more" style="margin:12px 0 0">O código vale uma vez só e fica amarrado ao e-mail do convite. Sem código válido, este login não vê o sistema.</p>
  </div>`;
}
