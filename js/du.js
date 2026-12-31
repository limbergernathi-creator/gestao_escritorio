/* du.js - Acesso exclusivo do Du, fora da equipe.
   Ele não ganha ficha em Equipe nem papel de colaborador. A proprietária
   vincula aqui no Financeiro Du o e-mail exato de uma conta que ele já
   criou (sem código), ou gera código pra conta nova. Ao entrar, cai numa tela só,
   somente leitura: financeiro dele e faturas dos cartões.

   Como os dados chegam nele: o financeiro pessoal mora nos registros
   privados da proprietária (private_docs), que outro login não lê. Então,
   a cada salvamento da proprietária, o sistema publica um retrato filtrado
   só com a parte do Du no documento compartilhado meta/duGuest. Nada do
   financeiro dela, do escritório ou dos projetos entra nesse retrato:
   nas faturas vão total, parte dele, vencimento e só as compras que têm
   parte dele. Revogar limpa o retrato publicado.

   Limite honesto: a trava da tela não substitui regra no banco. Quem tem
   login de colaborador e consulta a tabela docs direto pela API pode ler
   o documento meta/duGuest, do mesmo jeito que lê os demais documentos
   compartilhados. Isolamento real pede policy no Supabase restringindo
   esse documento à proprietária e ao e-mail/uid do Du (ou mover o retrato
   para private_docs com owner = uid do Du e policy de escrita da dona). */

let duTab='vg',duMo=iso(new Date()).slice(0,7),duCard='',duActTried=false;

function duCfg(){
  if(typeof CL!=='undefined'&&CL.duGuest&&CL.duGuest.email)return CL.duGuest;
  const c=db.look&&db.look.duGuestCfg;
  return c&&c.email?c:null;
}
function duSetCfg(c){
  if(typeof CL!=='undefined')CL.duGuest=c;
  db.look=db.look||{};
  if(c)db.look.duGuestCfg={email:c.email,status:c.status,sentAt:c.sentAt||'',uid:c.uid||'',acceptedAt:c.acceptedAt||'',inviteStatus:c.inviteStatus||'',inviteEmail:c.inviteEmail||'',inviteSentAt:c.inviteSentAt||'',inviteCodeSalt:c.inviteCodeSalt||'',inviteCodeHash:c.inviteCodeHash||'',inviteCodeExpiresAt:c.inviteCodeExpiresAt||'',inviteCodeUsedAt:c.inviteCodeUsedAt||'',linkedByOwner:!!c.linkedByOwner,linkedAt:c.linkedAt||''};
  else delete db.look.duGuestCfg;
}
function duMyEmail(){return inviteNormEmail((typeof CL!=='undefined'&&CL.email)||window.NL_USER_EMAIL||'')}
function duIsGuestEmail(){
  const c=duCfg();
  if(!c||typeof CL==='undefined'||!CL.on||CL.owner)return false;
  if(inviteNormEmail(c.email)!==duMyEmail()||!duMyEmail())return false;
  if(typeof mem==='function'&&mem())return false; /* ficha na equipe prevalece */
  return true;
}
function duIsGuest(){const c=duCfg();return duIsGuestEmail()&&c.status==='active'}
function duIsPending(){const c=duCfg();return duIsGuestEmail()&&c.status==='sent'}
function duIsRevoked(){const c=duCfg();return duIsGuestEmail()&&c.status==='revoked'}
function duMode(){return duIsGuest()||duIsPending()||duIsRevoked()}

/* Retrato filtrado: só a parte do Du. */
function duSnapshot(){
  const contaNome=id=>(PS('conta').find(c=>c.id===id)||{}).nome||'';
  const lanc=[];
  PS('fin').forEach(x=>{
    if((x.dono||'Nath')==='Du'){
      lanc.push({id:x.id,desc:x.desc||'',valor:Number(x.valor||0),tipo:x.tipo||'Despesa',data:x.data||'',cat:x.cat||'',conta:contaNome(x.conta),pago:!!x.pago,fatura:!!x.autoFat});
    }else if(!x.cartao&&x.tipo!=='Receita'){
      const parte=shr(x).Du;
      if(parte>0.004)lanc.push({id:'sh'+x.id,desc:x.desc||'',valor:Math.round(parte*100)/100,tot:Number(x.valor||0),tipo:'Despesa',data:x.data||'',cat:x.cat||'',conta:'',pago:!!x.pago,compartilhada:true});
    }
  });
  lanc.sort((a,b)=>(a.data||'').localeCompare(b.data||''));
  const fats=faturas().filter(f=>f.sh.Du>0.004).map(f=>({
    id:f.id,cartao:f.c.nome||'',iy:f.iy,due:f.due,tot:Math.round(f.tot*100)/100,
    du:Math.round(f.sh.Du*100)/100,pago:isPF(f.id),
    compras:PS('fin').filter(x=>x.cartao===f.c.id&&invYm(f.c,x.data||iso(new Date()))===f.iy&&shr(x).Du>0.004)
      .sort((a,b)=>(a.data||'').localeCompare(b.data||''))
      .map(x=>({desc:x.desc||'',data:x.data||'',valor:Number(x.valor||0),parte:Math.round(shr(x).Du*100)/100,cat:x.cat||''}))
  })).sort((a,b)=>(b.due||'').localeCompare(a.due||''));
  return {
    lanc,
    fats,
    contas:PS('conta').filter(c=>(c.dono||'Nath')==='Du').map(c=>({nome:c.nome||'',tipo:c.tipo||'Conta',saldo:Math.round((typeof ctaSaldo==='function'?ctaSaldo(c):Number(c.saldo||0))*100)/100})),
    fixas:PS('fixa').filter(f=>(f.dono||'Nath')==='Du').map(f=>({desc:f.desc||'',valor:Number(f.valor||0),dia:f.dia||1,cat:f.cat||'',conta:contaNome(f.conta),pausada:!!f.pausada})),
    cartoes:PS('card').map(c=>({nome:c.nome||'',limite:Number(c.limite||0),fecha:c.fecha||'',vence:c.vence||''}))
  };
}
/* Documento publicado pela proprietária (cloudSave chama isto). */
function duGuestDoc(){
  const c=duCfg();
  if(!c||!c.email)return null;
  if(c.status==='revoked')return {email:c.email,status:'revoked',snapshot:null};
  const codeFields={inviteStatus:c.inviteStatus||'',inviteEmail:c.inviteEmail||'',inviteSentAt:c.inviteSentAt||'',inviteCodeSalt:c.inviteCodeSalt||'',inviteCodeHash:c.inviteCodeHash||'',inviteCodeExpiresAt:c.inviteCodeExpiresAt||'',inviteCodeUsedAt:c.inviteCodeUsedAt||'',linkedByOwner:!!c.linkedByOwner,linkedAt:c.linkedAt||''};
  if(c.status!=='active'){
    const docP=Object.assign({email:c.email,status:c.status||'sent',sentAt:c.sentAt||'',uid:'',acceptedAt:'',snapshot:null},codeFields);
    if(typeof CL!=='undefined')CL.duGuest=docP;
    return docP;
  }
  const snap=duSnapshot();
  const antes=c.snapshot?Object.assign({},c.snapshot):null;
  const updatedAt=antes&&JSON.stringify(Object.assign({},antes,{updatedAt:''}))===JSON.stringify(Object.assign({},snap,{updatedAt:''}))
    ?(antes.updatedAt||new Date().toISOString()):new Date().toISOString();
  snap.updatedAt=updatedAt;
  const doc=Object.assign({email:c.email,status:c.status||'sent',sentAt:c.sentAt||'',uid:c.uid||'',acceptedAt:c.acceptedAt||'',snapshot:snap},codeFields);
  if(typeof CL!=='undefined')CL.duGuest=doc;
  return doc;
}

/* ===== lado da proprietária: convidar, reenviar, revogar ===== */
function duAccessCardHtml(){
  const c=duCfg(),st=!c?'none':c.status==='revoked'?'revoked':c.status==='active'?'active':'sent';
  const chip={none:'Sem acesso',sent:'Código aguardando uso',active:'Acesso ativo',revoked:'Acesso revogado'}[st];
  const txt=st==='active'
    ?`O Du já entra com <b>${esc(c.email)}</b> e vê só o financeiro dele e as faturas dos cartões, somente leitura. Sem cadastro na equipe.`
    :st==='sent'
      ?`Código gerado para <b>${esc(c.email)}</b>${c.inviteCodeExpiresAt?', válido até '+fd(String(c.inviteCodeExpiresAt).slice(0,10)):''}. Se ele já criou a conta, não precisa código: confira o e-mail exato dele aqui e toque em <b>Vincular e-mail existente</b>. Ele entra com a senha que já criou.`
      :st==='revoked'
        ?`O acesso de <b>${esc(c.email)}</b> foi revogado e o retrato publicado foi limpo. Para liberar de novo, vincule o e-mail existente ou gere código.`
        :'Se o Du já criou conta, digite aqui o e-mail exato que ele vai usar e toque em <b>Vincular e-mail existente</b>: sem código, ele entra com a senha dele e vê só o financeiro dele e as faturas, somente leitura. Código fica só pra conta ainda não criada.';
  return `<div class="tcard" style="margin-bottom:14px"><h3 style="margin-top:0">Acesso do Du</h3>
    <p class="more" style="margin:0 0 10px">${txt}</p>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <span class="chip">${chip}</span>
      <input id="duGuestEmail" type="email" class="ci" style="flex:1;min-width:220px" placeholder="E-mail do Du" value="${esc(c?c.email:'')}" aria-label="E-mail do Du">
      ${inviteCan()
        ?`<button type="button" class="btn" onclick="duLinkExisting(this)">${st==='active'?'Trocar e-mail vinculado':'Vincular e-mail existente'}</button>`+
          (st==='active'?'':`<button type="button" class="btn ghost" onclick="duInvite(this)">${st==='sent'?'Gerar novo código':'Gerar código pra conta nova'}</button>`)+
          (st==='sent'||st==='active'?`<button type="button" class="btn ghost" onclick="duRevoke(this)">Revogar acesso</button>`:'')
        :'<small>só a proprietária logada na nuvem pode vincular o acesso</small>'}
      ${typeof inviteCodeBox==='function'?inviteCodeBox('du'):''}
    </div>
    <p class="more" style="margin:10px 0 0">Só o e-mail exato vinculado entra. Se ele criou duas contas, escolha uma aqui; a outra continua sem acesso. Nas faturas ele vê o total, a parte dele, o vencimento e as compras que têm parte dele. O financeiro seu e o do escritório não aparecem.</p>
  </div>`;
}

function duLinkExisting(btn){
  if(!inviteCan()){toast('Só a proprietária pode vincular o acesso do Du.');return false}
  const el=document.getElementById('duGuestEmail');
  const email=inviteNormEmail(el?el.value:(duCfg()||{}).email);
  if(!inviteEmailOk(email)){toast('Digite o e-mail exato da conta que o Du já criou.');return false}
  if(email===duMyEmail()){toast('Esse é o seu e-mail. Informe o e-mail do Du.');return false}
  const naEquipe=db.people.find(p=>inviteNormEmail(p.email)===email);
  if(naEquipe){toast('Esse e-mail já está na equipe ('+naEquipe.nome+'). O acesso do Du é fora da equipe; escolha o outro e-mail dele ou tire o cadastro de lá.');return false}
  if(typeof approvedLogin==='function'&&approvedLogin(email)){toast('Esse e-mail está aprovado sem ficha e veria o sistema inteiro em leitura. Revogue aquela aprovação antes de vincular como Du.');return false}
  const antes=duCfg();
  if(antes&&antes.status==='active'&&inviteNormEmail(antes.email)===email){toast('Esse e-mail já está vinculado ao Acesso do Du. Ele entra normal, sem código.');return true}
  if(antes&&antes.status==='active'&&typeof sure==='function'&&!sure(btn,'duLinkExisting','Trocar e-mail?'))return false;
  const now=new Date().toISOString();
  /* Conta já existe no Supabase: ativar por e-mail exato, sem código e sem
     uid conhecido. O login dele confere e-mail+status e cai só no Du;
     snapshot é publicado no save da proprietária. Código antigo é limpo. */
  duSetCfg({email,status:'active',sentAt:(antes&&antes.sentAt)||now,uid:'',acceptedAt:now,linkedByOwner:true,linkedAt:now});
  if(typeof inviteLastCode!=='undefined'&&inviteLastCode&&inviteLastCode.key==='du')inviteLastCode=null;
  save();render();
  toast('E-mail vinculado. O Du entra normal com '+email+' e a senha que ele já criou, sem código, só no financeiro dele.');
  return true;
}
async function duInvite(btn){
  if(!inviteCan()){toast('Só a proprietária pode gerar código pro Du.');return false}
  const el=document.getElementById('duGuestEmail');
  const email=inviteNormEmail(el?el.value:(duCfg()||{}).email);
  if(!inviteEmailOk(email)){toast('Informe um e-mail válido do Du antes de gerar o código.');return false}
  if(email===duMyEmail()){toast('Esse é o seu e-mail. Informe o e-mail do Du.');return false}
  const naEquipe=db.people.find(p=>inviteNormEmail(p.email)===email);
  if(naEquipe){toast('Esse e-mail já está na equipe ('+naEquipe.nome+'). O acesso do Du é fora da equipe; use outro e-mail ou tire o cadastro dele de lá.');return false}
  const old=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='Gerando…'}
  try{
    const made=await inviteMakeCode(email,'du');
    const antes=duCfg(),mesmo=antes&&inviteNormEmail(antes.email)===email;
    duSetCfg(Object.assign({email,status:'sent',sentAt:new Date().toISOString(),uid:'',acceptedAt:''},made.fields));
    inviteLastCode={key:'du',code:made.code,expiresAt:made.fields.inviteCodeExpiresAt};
    save();render();
    toast('Código gerado pro Du. Ele aparece uma vez só aqui: copie e passe pra ele.');
    return true;
  }catch(e){
    toast('Não foi possível gerar o código neste navegador. Abra o sistema pelo endereço oficial (https) e tente de novo.');
    return false;
  }finally{
    if(btn){btn.disabled=false;btn.textContent=old}
  }
}
function duRevoke(btn){
  const c=duCfg();
  if(!c||!inviteCan())return;
  if(typeof sure==='function'&&!sure(btn,'duRevoke','Revogar acesso?'))return;
  duSetCfg({email:c.email,status:'revoked',sentAt:c.sentAt||'',uid:'',acceptedAt:''});if(typeof inviteLastCode!=='undefined'&&inviteLastCode&&inviteLastCode.key==='du')inviteLastCode=null;
  if(typeof CL!=='undefined'&&CL.duGuest)CL.duGuest.snapshot=null;
  save();render();
  toast('Acesso do Du revogado. Na próxima vez que ele abrir, vê só o aviso de acesso revogado.');
}

/* ===== lado do Du: tela única, somente leitura ===== */
function duShift(n){duMo=nxM(duMo,n);render()}
function duActivate(){/* ativação por vínculo direto da proprietária ou código, em inviteRedeem */}
function duGuestView(){
  try{localStorage.removeItem(KEY)}catch(e){}
  const sair=`<button class="btn ghost" onclick="if(window.NL_LOGOUT)NL_LOGOUT()">Sair</button>`;
  if(duIsRevoked()){
    return `<div class="top"><div><h1>Financeiro do Du</h1><p class="lead" style="text-transform:none">Este acesso foi revogado. Fale com a Nathália se precisar liberar de novo.</p></div><div class="tools">${sair}</div></div>`;
  }
  if(duIsPending()){
    return `<div class="top"><div><h1>Financeiro do Du</h1><p class="lead" style="text-transform:none">Falta a Nathália vincular este e-mail ou tu digitar o código de convite.</p></div><div class="tools">${sair}</div></div>`
      +(typeof invitePendingView==='function'?invitePendingView():'<p class="empty">Peça um código de convite pra Nathália.</p>');
  }
  const c=duCfg(),snap=c&&c.snapshot;
  const head=`<div class="top"><div><h1>Financeiro do Du</h1><p class="lead" style="text-transform:none">Só o seu financeiro e as faturas dos cartões. Somente leitura.</p></div><div class="tools"><span class="chip">somente leitura</span>${sair}</div></div>`;
  if(!snap)return head+'<p class="empty">Acesso liberado. Os dados aparecem assim que a Nathália abrir o sistema uma vez depois da liberação.</p>';
  const mes=duMo,lbm=new Date(mes+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  const doMes=(snap.lanc||[]).filter(x=>(x.data||'').slice(0,7)===mes);
  const rec=doMes.filter(x=>x.tipo==='Receita'),des=doMes.filter(x=>x.tipo!=='Receita');
  const soma=l=>l.reduce((a,x)=>a+Number(x.valor||0),0);
  const tabs=[['vg','Visão geral'],['lan','Lançamentos'],['fat','Faturas dos cartões'],['cta','Contas e fixas']]
    .map(t=>`<button class="${duTab===t[0]?'on':''}" onclick="duTab='${t[0]}';duCard='';render()">${t[1]}</button>`).join('');
  const navMes=`<div class="tools" style="margin-bottom:14px"><button class="btn ghost" onclick="duShift(-1)" aria-label="Mês anterior">‹</button><b style="align-self:center;text-transform:capitalize;min-width:150px;text-align:center">${lbm}</b><button class="btn ghost" onclick="duShift(1)" aria-label="Próximo mês">›</button></div>`;
  let b='';
  if(duTab==='lan'){
    b=navMes+(doMes.length?`<div class="tw"><table style="min-width:620px"><tr><th>Data</th><th>Descrição</th><th>Situação</th><th>Valor</th></tr>${doMes.map(x=>`<tr><td>${fd(x.data)}</td><td>${esc(x.desc)}${x.fatura?' <span class="chip">fatura</span>':''}${x.compartilhada?' <span class="chip">compartilhada</span>':''}<small>${[x.cat,x.conta].filter(Boolean).map(esc).join(' · ')}${x.tot?' · total '+brl(x.tot):''}</small></td><td>${x.pago?(x.tipo==='Receita'?'Recebido':'Pago'):'Em aberto'}</td><td><b style="color:${x.tipo==='Receita'?'var(--ok)':'inherit'}">${x.tipo==='Receita'?'+':'−'} ${brl(x.valor)}</b></td></tr>`).join('')}</table></div>`:'<p class="empty">Nenhum lançamento neste mês.</p>');
  }else if(duTab==='fat'){
    const f=(snap.fats||[]).find(x=>x.id===duCard);
    if(f){
      b=`<button class="lnk" style="margin:0 0 10px" onclick="duCard='';render()">← Faturas</button>
      <div class="top"><div><h2 style="margin:0">${esc(f.cartao)}</h2><p class="lead" style="text-transform:none;text-transform:capitalize">Fatura de ${new Date(f.iy+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})} · vence ${fd(f.due)} · ${f.pago?'paga':'em aberto'}</p></div></div>
      <div class="kp">${[['Total da fatura',brl(f.tot)],['Sua parte',brl(f.du)],['Vencimento',fd(f.due)],['Situação',f.pago?'Paga':'Em aberto']].map(([t,v])=>`<div><small>${t}</small><b class="sm">${v}</b></div>`).join('')}</div>
      <h4 class="qh">Suas compras nesta fatura <span class="cnt">${f.compras.length}</span></h4>
      ${f.compras.length?`<div class="tw"><table style="min-width:560px"><tr><th>Data</th><th>Compra</th><th>Total</th><th>Sua parte</th></tr>${f.compras.map(x=>`<tr><td>${fd(x.data)}</td><td>${esc(x.desc)}<small>${esc(x.cat||'')}</small></td><td>${brl(x.valor)}</td><td><b>${brl(x.parte)}</b></td></tr>`).join('')}</table></div>`:'<p class="empty">Nenhuma compra sua nesta fatura.</p>'}`;
    }else{
      b=(snap.fats||[]).length?`<div class="gal">${snap.fats.map(f=>`<div class="gc" onclick="duCard='${esc(f.id)}';render()"><div class="gcb"><b>${esc(f.cartao)}</b><small style="text-transform:capitalize">Fatura de ${new Date(f.iy+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</small><div style="font-size:26px;font-weight:700;color:var(--brand);margin:6px 0">${brl(f.du)}</div><small>sua parte · total da fatura ${brl(f.tot)}</small><br><small>Vence ${fd(f.due)} · ${f.pago?'Paga':'Em aberto'}</small></div></div>`).join('')}</div>`:'<p class="empty">Nenhuma fatura com parte sua ainda.</p>';
    }
  }else if(duTab==='cta'){
    b=`<h4 class="qh">Contas</h4>${(snap.contas||[]).length?`<div class="gal">${snap.contas.map(c=>`<div class="gc"><div class="gcb"><b>${esc(c.nome)}</b><small>${esc(c.tipo)}</small><div style="font-size:26px;font-weight:700;margin-top:8px;color:${c.saldo<0?'var(--late)':'var(--brand)'}">${brl(c.saldo)}</div><small>saldo atual</small></div></div>`).join('')}</div>`:'<p class="empty">Nenhuma conta cadastrada.</p>'}
    <h4 class="qh">Despesas fixas</h4>${(snap.fixas||[]).length?`<div class="tcard">${snap.fixas.map(f=>`<div class="row"><span>${esc(f.desc)}${f.pausada?' <span class="chip">pausada</span>':''}<small>todo dia ${esc(f.dia)}${f.cat?' · '+esc(f.cat):''}${f.conta?' · '+esc(f.conta):''}</small></span><span><b>${brl(f.valor)}</b></span></div>`).join('')}</div>`:'<p class="empty">Nenhuma despesa fixa ainda.</p>'}`;
  }else{
    const fatsMes=(snap.fats||[]).filter(f=>(f.due||'').slice(0,7)===mes);
    b=navMes+`<div class="kp">${[['Receitas do mês',brl(soma(rec))],['Despesas do mês',brl(soma(des))],['Saldo do mês',brl(soma(rec)-soma(des))],['Em aberto',brl(soma(doMes.filter(x=>!x.pago))) ]].map(([t,v])=>`<div><small>${t}</small><b class="sm">${v}</b></div>`).join('')}</div>
    <h4 class="qh">Faturas que vencem neste mês</h4>
    ${fatsMes.length?`<div class="tcard">${fatsMes.map(f=>`<div class="row" style="cursor:pointer" onclick="duTab='fat';duCard='${esc(f.id)}';render()"><span>${esc(f.cartao)}<small>vence ${fd(f.due)} · total ${brl(f.tot)} · ${f.pago?'paga':'em aberto'}</small></span><span><b>${brl(f.du)}</b><small>sua parte</small></span></div>`).join('')}</div>`:'<p class="empty">Nenhuma fatura vencendo neste mês.</p>'}
    <h4 class="qh">Contas</h4>
    ${(snap.contas||[]).length?`<div class="tcard">${snap.contas.map(c=>`<div class="row"><span>${esc(c.nome)}<small>${esc(c.tipo)}</small></span><span><b>${brl(c.saldo)}</b></span></div>`).join('')}</div>`:'<p class="empty">Nenhuma conta cadastrada.</p>'}`;
  }
  const upd=snap.updatedAt?`<p class="more" style="margin-top:14px">Atualizado pela Nathália em ${fd(String(snap.updatedAt).slice(0,10))}.</p>`:'';
  return head+`<div class="tabs2">${tabs}</div>`+b+upd;
}
