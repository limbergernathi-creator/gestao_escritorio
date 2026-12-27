/* convite.js - Convite de acesso da equipe sem entrar no Supabase.
   O convite administrativo do Supabase (auth.admin.inviteUserByEmail) exige
   service role, que nunca pode ficar num site estático. Por isso o sistema usa
   signInWithOtp com a chave pública: o Supabase envia um magic link, cria o
   usuário se ele ainda não existir, a pessoa define a própria senha na tela
   inicial e o vínculo com a ficha da equipe acontece pelo e-mail.
   Nenhuma senha é guardada aqui. Estado do convite fica na própria pessoa:
   inviteStatus ('sent'|'active'), inviteEmail, inviteSentAt, inviteAcceptedAt. */

const inviteNormEmail=v=>String(v||'').trim().toLowerCase();
const inviteEmailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteNormEmail(v));
function inviteState(m){
  if(!m)return 'none';
  if(m.uid)return 'active';
  if(m.inviteStatus==='sent'&&inviteNormEmail(m.inviteEmail)===inviteNormEmail(m.email)&&inviteEmailOk(m.email))return 'sent';
  return 'none';
}
function inviteCan(){
  /* Só a proprietária logada na nuvem convida. Na prévia "ver como" e para
     colaborador, permActor() existe e o convite some. */
  return !!(typeof CL!=='undefined'&&CL.on&&CL.owner&&window.NL_SB&&window.NL_SB.auth&&
    (typeof permActor!=='function'||!permActor()));
}
function inviteRedirectUrl(){
  /* O marcador nl_convite volta na URL quando a pessoa abre o link do e-mail.
     Sem ele, a tela de criar senha dependia só do type no hash, e retorno sem
     type (código PKCE) ou com hash consumido caía direto no login/sistema. */
  try{return location.origin+location.pathname+'?nl_convite=1'}catch(e){return location.href.split('#')[0].split('?')[0]+'?nl_convite=1'}
}
function inviteWhen(m){
  if(!m||!m.inviteSentAt)return '';
  const d=new Date(m.inviteSentAt);
  if(isNaN(d))return '';
  return ' em '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
}
function inviteHtml(m,compact){
  const st=inviteState(m),can=inviteCan();
  if(st==='active'){
    const who=(typeof CL!=='undefined'&&CL.names&&m.uid&&CL.names[m.uid])||m.email||'vinculado';
    return `<span class="chip" title="Acesso ativo vinculado a ${esc(who)}">Acesso ativo</span>`+
      (compact?'':`<small>${esc(who)}</small>`);
  }
  if(st==='sent'){
    return `<span class="chip" title="Convite enviado para ${esc(m.email)}">Convite enviado${inviteWhen(m)}</span>`+
      (compact?'':`<small>aguardando ${esc(m.email)} abrir o link e criar a senha</small>`)+
      (can?` <button type="button" class="btn ghost" onclick="inviteSend('${m.id}',this)">Reenviar convite</button>`:'');
  }
  if(!inviteEmailOk(m&&m.email)){
    return `<span class="chip">Sem convite</span>`+(compact?'':'<small>cadastre um e-mail válido para convidar</small>');
  }
  return `<span class="chip">Sem convite</span>`+
    (can?` <button type="button" class="btn ghost" onclick="inviteSend('${m.id}',this)">Convidar para acessar o sistema</button>`
        :(compact?'':'<small>só a proprietária pode convidar</small>'));
}
function inviteCardHtml(m){
  const st=inviteState(m);
  const txt=st==='active'
    ?'Esta pessoa já entra no sistema com o próprio e-mail e senha, vinculada a esta ficha e às permissões definidas aqui.'
    :st==='sent'
      ?`O link foi enviado para <b>${esc(m.email)}</b>${inviteWhen(m)}. Quando a pessoa abrir o link, ela cria a própria senha e o acesso fica vinculado automaticamente a esta ficha.`
      :'Envie um link para o e-mail desta pessoa. Ela abre, cria a própria senha e já entra vinculada a esta ficha, com a função e as permissões definidas aqui. Você não precisa entrar no Supabase.';
  return `<div class="tcard"><h3 style="margin-top:0">Acesso ao sistema</h3>
    <p class="more" style="margin:0 0 10px">${txt}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${inviteHtml(m)}</div>
    ${inviteCan()&&st!=='active'?'<p class="more" style="margin:10px 0 0">Se o e-mail não chegar, confira o spam antes de reenviar.</p>':''}
  </div>`;
}
function inviteFormHtml(id){
  const m=id?db.people.find(x=>x.id===id):null;
  if(m){
    return `<div class="tcard" style="margin-top:14px"><h3 style="margin-top:0">Acesso ao sistema</h3>
      <p class="more" style="margin:0 0 10px">O convite vai para o e-mail do cadastro acima. Se você trocar o e-mail, o convite usa o e-mail novo.</p>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${inviteHtml(m)}</div></div>`;
  }
  return `<div class="tcard" style="margin-top:14px"><h3 style="margin-top:0">Acesso ao sistema</h3>
    <p class="more" style="margin:0 0 10px">Preencha nome, função e e-mail. Este botão salva o cadastro e já envia o link para a pessoa criar a própria senha.</p>
    ${inviteCan()?'<button type="button" class="btn ghost" onclick="inviteFromForm(\'\',this)">Salvar e convidar para acessar o sistema</button>':'<small>só a proprietária pode convidar</small>'}
  </div>`;
}
function inviteErrorText(e){
  const msg=String((e&&e.message)||e||'').toLowerCase();
  if(/rate limit|too many|security purposes|over_email/.test(msg))return 'Limite de e-mails do Supabase: o serviço padrão só envia 2 por hora no projeto inteiro. Espere 1 hora sem reenviar e tente uma vez só.';
  if(/not authorized|email address not/.test(msg))return 'O serviço de e-mail padrão do Supabase só entrega pra equipe do projeto. Ligue um SMTP próprio em Authentication, Emails, SMTP Settings, e reenvie o convite.';
  if(/signups not allowed|signup.*disabled|not allowed.*sign/.test(msg))return 'O cadastro de novos usuários está desligado no Supabase. Ative Authentication, Providers, Email, Allow new users to sign up, e reenvie.';
  if(/invalid.*email|email.*invalid/.test(msg))return 'Confira o e-mail cadastrado: o Supabase recusou esse endereço.';
  if(/redirect/.test(msg))return 'O endereço de retorno não está liberado no Supabase. Confira Authentication, URL Configuration, Redirect URLs.';
  return 'Não foi possível enviar o convite agora. Confira a internet e tente de novo.';
}
async function inviteSendPerson(m,btn){
  if(!inviteCan()){toast('Só a proprietária pode convidar para o sistema.');return false}
  if(!m){toast('Pessoa não encontrada.');return false}
  const email=inviteNormEmail(m.email);
  if(!inviteEmailOk(email)){toast('Cadastre um e-mail válido para '+m.nome+' antes de convidar.');return false}
  const dup=db.people.find(p=>p!==m&&inviteNormEmail(p.email)===email&&(p.uid||inviteState(p)==='sent'));
  if(dup){toast('Esse e-mail já está ligado a '+dup.nome+'. Confira o cadastro antes de convidar.');return false}
  const old=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='Enviando convite…'}
  try{
    const r=await window.NL_SB.auth.signInWithOtp({
      email,
      options:{
        shouldCreateUser:true,
        emailRedirectTo:inviteRedirectUrl(),
        data:{nome:m.nome,nl_person_id:m.id}
      }
    });
    if(r&&r.error)throw r.error;
    m.email=email;
    if(!m.uid){
      m.inviteStatus='sent';m.inviteEmail=email;m.inviteSentAt=new Date().toISOString();
      m.inviteSentBy=(typeof CL!=='undefined'&&CL.uid)||'';
      delete m.inviteAcceptedAt;
    }
    save();
    toast('Convite enviado para '+email+'. A pessoa abre o link, cria a senha e já entra vinculada a '+m.nome+'.');
    return true;
  }catch(e){
    toast(inviteErrorText(e));
    return false;
  }finally{
    if(btn){btn.disabled=false;btn.textContent=old}
  }
}
async function inviteSend(id,btn){
  const m=db.people.find(x=>x.id===id);
  /* No cadastro, vale o e-mail que está na tela, mesmo sem salvar ainda. */
  const f=document.getElementById('frm');
  const em=f&&f.elements&&f.elements.email?inviteNormEmail(f.elements.email.value):'';
  if(m&&em&&em!==inviteNormEmail(m.email)){m.email=em;save()}
  const ok=await inviteSendPerson(m,btn);
  if(ok){
    const dlg=document.getElementById('dlg');
    if(dlg&&dlg.open)dlg.close();
    render();
  }
}
async function inviteFromForm(id,btn){
  if(!inviteCan()){toast('Só a proprietária pode convidar para o sistema.');return}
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
  const ok=await inviteSendPerson(m,btn);
  const dlg=document.getElementById('dlg');
  if(dlg&&dlg.open)dlg.close();
  if(typeof nav==='function')nav('member',m.id);else render();
  if(!ok)toast('Cadastro salvo. O convite não saiu agora; use Reenviar convite na ficha quando quiser.');
}
/* Vínculo automático: quem chega pelo link entra com o e-mail convidado.
   Se houver exatamente uma ficha com esse e-mail e ela não estiver ligada a
   outro login, liga aqui. Nunca rouba um uid já vinculado a outra ficha. */
function inviteAutoLink(){
  if(typeof CL==='undefined'||!CL.on||!CL.uid||!Array.isArray(db.people))return false;
  const email=inviteNormEmail(window.NL_USER_EMAIL||CL.email||'');
  const mine=db.people.find(p=>p.uid===CL.uid);
  if(mine){
    if(mine.inviteStatus!=='active'){mine.inviteStatus='active';mine.inviteAcceptedAt=mine.inviteAcceptedAt||new Date().toISOString();save();return true}
    return false;
  }
  if(!inviteEmailOk(email))return false;
  const matches=db.people.filter(p=>inviteNormEmail(p.email)===email);
  if(matches.length!==1)return false;
  const m=matches[0];
  if(m.uid&&m.uid!==CL.uid)return false;
  m.uid=CL.uid;m.inviteStatus='active';m.inviteEmail=email;
  m.inviteAcceptedAt=new Date().toISOString();
  if(typeof CL!=='undefined'&&CL.names)CL.names[CL.uid]=m.nome;
  save();
  if(typeof toast==='function')toast('Acesso vinculado a '+m.nome+'.');
  return true;
}
