/* integracoes.js - Previsão do tempo, rota do projeto e Google Agenda.
   Ajuste 27/12/2026: clima só temperatura com emoji no canto da inicial,
   clicável pros detalhes; rotas saíram da inicial e viraram botões
   Maps/Waze ao lado do endereço na visão geral do projeto.

   1) CLIMA: Open-Meteo, API pública sem chave, coordenadas de
      Santa Cruz do Sul/RS. Busca assíncrona depois que a página já
      renderizou: nunca trava a inicial. Se falhar/offline/limite da
      API, o card só mostra um texto discreto, sem erro nem toast.
      Resultado fica em memória por 30 min pra não refazer a chamada
      a cada render.

   2) ROTAS: rotaBtns(p) na visão geral do projeto, busca pelo endereço
      + cidade já cadastrados. Sem schema novo.

   3) GOOGLE AGENDA: conectado via Google Identity Services, Client ID
      no config.js, escopo calendar.events, agenda primária. Ver seção
      no fim deste arquivo. */

const CLIMA_LOCAL={nome:'Santa Cruz do Sul/RS',lat:-29.7175,lon:-52.4258};
const CLIMA_TXT={0:'Céu limpo',1:'Predominantemente limpo',2:'Parcialmente nublado',3:'Nublado',45:'Neblina',48:'Neblina',51:'Garoa leve',53:'Garoa',55:'Garoa forte',56:'Garoa gelada',57:'Garoa gelada',61:'Chuva leve',63:'Chuva',65:'Chuva forte',66:'Chuva gelada',67:'Chuva gelada',71:'Neve leve',73:'Neve',75:'Neve forte',77:'Neve',80:'Pancadas leves',81:'Pancadas de chuva',82:'Pancadas fortes',85:'Pancadas de neve',86:'Pancadas de neve',95:'Temporal',96:'Temporal com granizo',99:'Temporal com granizo'};
let climaCache=null; /* {quando,html} */
const climaNum=(v,suf)=>v==null||isNaN(v)?'':Math.round(v)+suf;

/* ícone minimalista por código WMO da Open-Meteo, traço na cor da marca */
function climaIcone(cod,isDay){
  const sol='<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>';
  const lua='<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>';
  const nuvem='<path d="M7 18h9.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 6.4 11 3.6 3.6 0 0 0 7 18z"/>';
  const solNuvem='<circle cx="8" cy="8" r="2.8"/><path d="M8 2.6v1.6M2.6 8h1.6M4.2 4.2l1.1 1.1M11.8 4.2l-1.1 1.1"/><path d="M10 20h7.5a3.6 3.6 0 0 0 .5-7.16A5 5 0 0 0 8.6 14 3.2 3.2 0 0 0 10 20z"/>';
  const chuva=nuvem+'<path d="M8.5 20.5l-.7 1.7M12.5 20.5l-.7 1.7M16.5 20.5l-.7 1.7"/>';
  const garoa=nuvem+'<path d="M8.5 20.6h.01M12.5 20.6h.01M16.5 20.6h.01" stroke-width="2.4"/>';
  const neve=nuvem+'<path d="M8.5 20.2v2M7.6 20.7l1.8 1M9.4 20.7l-1.8 1M15.5 20.2v2M14.6 20.7l1.8 1M16.4 20.7l-1.8 1"/>';
  const neblina='<path d="M5 10h11M3.5 14h17M6 18h12"/>';
  const temporal=nuvem+'<path d="M12.6 18.2l-2.1 3h2l-1.1 2.3 3.4-3.4h-2.1l1-1.9z"/>';
  let d;
  if(cod===0)d=isDay===0?lua:sol;
  else if(cod===1||cod===2)d=isDay===0?lua:solNuvem;
  else if(cod===3)d=nuvem;
  else if(cod===45||cod===48)d=neblina;
  else if([51,53,55,56,57].includes(cod))d=garoa;
  else if([61,63,65,66,67,80,81,82].includes(cod))d=chuva;
  else if([71,73,75,77,85,86].includes(cod))d=neve;
  else if([95,96,99].includes(cod))d=temporal;
  else d=nuvem;
  return `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
function climaEmoji(cod,isDay){
  if(cod===0)return isDay===0?'🌙':'☀️';
  if(cod===1||cod===2)return isDay===0?'🌙':'⛅';
  if(cod===3)return '☁️';
  if(cod===45||cod===48)return '🌫️';
  if([51,53,55,56,57].includes(cod))return '🌦️';
  if([61,63,65,66,67,80,81,82].includes(cod))return '🌧️';
  if([71,73,75,77,85,86].includes(cod))return '❄️';
  if([95,96,99].includes(cod))return '⛈️';
  return '🌤️';
}
function climaDados(d){
  const c=d.current||{},dia=(d.daily||{});
  const cod=c.weather_code!=null?c.weather_code:(dia.weather_code||[])[0];
  const max=climaNum((dia.temperature_2m_max||[])[0],'°'),min=climaNum((dia.temperature_2m_min||[])[0],'°');
  const chuva=(dia.precipitation_probability_max||[])[0];
  const linhas=[
    c.apparent_temperature!=null?'Sensação de '+climaNum(c.apparent_temperature,'°'):'',
    max||min?'Hoje entre '+min+' e '+max:'',
    chuva!=null?'Chance de chuva: '+Math.round(chuva)+'%':'',
    c.relative_humidity_2m!=null?'Umidade: '+Math.round(c.relative_humidity_2m)+'%':'',
    c.wind_speed_10m!=null?'Vento: '+Math.round(c.wind_speed_10m)+' km/h':''
  ].filter(Boolean);
  return {emoji:climaEmoji(cod,c.is_day),temp:climaNum(c.temperature_2m,'°'),
    cond:CLIMA_TXT[cod]||'',detalhe:linhas.join(' · ')};
}
function climaHtml(d){
  const x=climaDados(d);
  return `<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span style="font-size:34px;line-height:1">${x.emoji}</span><b style="font-size:34px;color:var(--brand);line-height:1.1">${x.temp}</b><span>${esc(x.cond)}</span></div>
  <small class="mu" style="display:block;margin-top:6px">${esc(x.detalhe)}</small>`;
}
function climaTopoHtml(){
  setTimeout(climaBusca,0);
  const c=climaCache&&climaCache.dados;
  return `<div class="hm-clima-wrap">
    <button type="button" class="hm-clima" id="clima-topo" onclick="hmClimaOpen=!hmClimaOpen;render()" aria-expanded="${hmClimaOpen?'true':'false'}" title="Clima em ${esc(CLIMA_LOCAL.nome)}: tocar para ver detalhes">${c?c.emoji+' '+c.temp:'🌤️ …'}</button>
    ${hmClimaOpen?`<div class="hm-clima-det" id="clima-detalhe">${c?`<b>${esc(c.cond)}</b> · ${esc(CLIMA_LOCAL.nome)}<br>${esc(c.detalhe)}`:'Carregando previsão de hoje…'}</div>`:''}
  </div>`;
}
async function climaBusca(){
  const topo=document.getElementById('clima-topo'),det=document.getElementById('clima-detalhe');
  if(!topo&&!det&&!document.getElementById('clima-corpo'))return;
  const aplica=()=>{
    const c=climaCache.dados;
    const t=document.getElementById('clima-topo');if(t)t.textContent=c.emoji+' '+c.temp;
    const d=document.getElementById('clima-detalhe');
    if(d)d.innerHTML='<b>'+esc(c.cond)+'</b> · '+esc(CLIMA_LOCAL.nome)+'<br>'+esc(c.detalhe);
    const corpo=document.getElementById('clima-corpo');if(corpo)corpo.innerHTML=climaCache.html;
  };
  if(climaCache&&Date.now()-climaCache.quando<30*60*1000){aplica();return}
  try{
    const ctl=('AbortController' in window)?new AbortController():null;
    const t=ctl?setTimeout(()=>ctl.abort(),6000):null;
    const url='https://api.open-meteo.com/v1/forecast?latitude='+CLIMA_LOCAL.lat+'&longitude='+CLIMA_LOCAL.lon
      +'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day'
      +'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      +'&timezone=America%2FSao_Paulo&forecast_days=1';
    const r=await fetch(url,ctl?{signal:ctl.signal}:{});
    if(t)clearTimeout(t);
    if(!r.ok)throw new Error('clima '+r.status);
    const d=await r.json();
    if(!d||!d.current)throw new Error('clima sem dados');
    climaCache={quando:Date.now(),html:climaHtml(d),dados:climaDados(d)};
    aplica();
  }catch(e){
    /* fallback silencioso: sem toast, sem travar, só texto discreto */
    const d=document.getElementById('clima-detalhe');
    if(d)d.innerHTML='<small class="mu">Previsão indisponível no momento.</small>';
    const corpo=document.getElementById('clima-corpo');
    if(corpo)corpo.innerHTML='<small class="mu">Previsão indisponível no momento.</small>';
  }
}
/* botões de rota ao lado do endereço, na visão geral do projeto */
function rotaBtns(p){
  const end=((p&&p.endereco)||'').trim();if(!end)return '';
  const cid=((p.cidade)||'').trim();
  const q=encodeURIComponent(end+(cid&&!end.toLowerCase().includes(cid.toLowerCase())?', '+cid:''));
  const btn='display:inline-block;padding:4px 12px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-size:12.5px;margin-left:6px;white-space:nowrap';
  return `<a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener noreferrer" style="${btn}" title="Abrir rota no Maps">Maps</a><a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener noreferrer" style="${btn}" title="Abrir rota no Waze">Waze</a>`;
}

/* ---------- Google Agenda: conectado via Google Identity Services ----------
   Client ID no config.js (googleClientId), escopo mínimo calendar.events,
   agenda primária. Token só em memória, nunca client secret. Sincroniza
   compromissos (db.events) e tarefas com prazo (db.tasks e freelas)
   ao criar/editar/concluir/excluir, guardando o id do evento do Google
   em gcalId (campo novo no registro, sem schema novo). Tarefa sem
   horário vira evento de dia inteiro; com horário, bloco. Só tarefa
   da pessoa conectada (responsável = ela, como na Minha agenda).
   Falha de sincronização nunca bloqueia salvar no sistema: vira aviso
   discreto no card da agenda. Notificação no celular vem do app Google
   Agenda (lembrete padrão do evento). */
const GCAL_ESCOPO='https://www.googleapis.com/auth/calendar.events openid email';
const gcalClientId=()=>((window.NL_CONFIG||{}).googleClientId||'').trim();
let gcalToken='',gcalTokenExp=0,gcalErro='',gcalFila=Promise.resolve(),gcalClient=null,gcalPendente=null;
let gcalEstado='',gcalTentativaSilenciosa=0,gcalRenovando=null,gcalOpen=false,gcalTimerRenova=null,gcalVigiaLigado=false;
const gcalVoando=new Set(); /* envio em andamento por registro: sync seguido não duplica */
const gcalLigado=()=>{try{return localStorage.getItem('nl-gcal-on')==='1'}catch(e){return false}};
/* 28/12/2026: só Proprietário conecta, vê o ícone e dispara sync.
   OW() vem da agenda.js; sem ele (simulação), libera. */
const gcalDono=()=>typeof OW!=='function'||OW();
const gcalConta=()=>{try{return localStorage.getItem('nl-gcal-email')||''}catch(e){return ''}};
const gcalTokenValido=()=>!!gcalToken&&Date.now()<gcalTokenExp-60000;
function gcalStatus(){
  if(!gcalClientId())return 'sem-credencial';
  if(!gcalLigado())return 'nao-conectado';
  if(gcalTokenValido())return 'conectado';
  return gcalEstado==='reconecte'?'reconecte':'renovando';
}
function gcalGuardaConta(email){
  try{
    localStorage.setItem('nl-gcal-on','1');
    if(email)localStorage.setItem('nl-gcal-email',email);
    localStorage.setItem('nl-gcal-last-ok',String(Date.now()));
  }catch(e){}
}
async function gcalDescobreConta(){
  if(!gcalTokenValido())return;
  try{
    const r=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+gcalToken}});
    if(r.ok){const d=await r.json().catch(()=>null);gcalGuardaConta(d&&d.email?d.email:'')}
  }catch(e){}
}
function gcalEvento(e){
  if(!e||!e.data)return null;
  const ini=e.hora||'09:00',fim=e.fim||'';
  const somaH=h=>{const[a,b]=h.split(':').map(Number);const m=Math.min(a*60+b+60,1439);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  return {
    summary:e.titulo||'Compromisso',
    description:[e.tipo||e.cat||'',pn(e.pid),cn(e.cid),e.obs||''].filter(Boolean).join(' · '),
    start:{dateTime:e.data+'T'+ini+':00',timeZone:'America/Sao_Paulo'},
    end:{dateTime:e.data+'T'+(fim&&fim>ini?fim:somaH(ini))+':00',timeZone:'America/Sao_Paulo'},
    reminders:{useDefault:true}
  };
}
function gcalDiaSeguinte(data){
  const[a,m,d]=data.split('-').map(Number),x=new Date(a,m-1,d+1);
  return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
}
function gcalEventoTarefa(t){
  const data=t.bd||t.prazo||'';if(!data)return null;
  const desc=['Tarefa',pn(t.pid),t.gp||'',t.obs||''].filter(Boolean).join(' · ');
  if(!t.bi)return{summary:t.txt||'Tarefa',description:desc,
    start:{date:data},end:{date:gcalDiaSeguinte(data)},reminders:{useDefault:true}};
  const somaH=h=>{const[a,b]=h.split(':').map(Number);const m=Math.min(a*60+b+60,1439);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  return{summary:t.txt||'Tarefa',description:desc,
    start:{dateTime:data+'T'+t.bi+':00',timeZone:'America/Sao_Paulo'},
    end:{dateTime:data+'T'+(t.bf&&t.bf>t.bi?t.bf:somaH(t.bi))+':00',timeZone:'America/Sao_Paulo'},
    reminders:{useDefault:true}};
}
function gcalCarregaGIS(){
  return new Promise((res,rej)=>{
    if(window.google&&google.accounts&&google.accounts.oauth2)return res();
    const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
    s.onload=()=>res();s.onerror=()=>rej(new Error('Não foi possível carregar o login do Google.'));
    document.head.appendChild(s);
  });
}
function gcalErroAuth(err){
  const t=String((err&&(err.tipo||err.error||err.type))||'')+' '+String((err&&err.message)||err||'');
  return /interaction_required|consent_required|login_required|access_denied|immediate_failed|unauthorized|invalid_grant/i.test(t);
}
function gcalAgendaRenovacao(){
  if(gcalTimerRenova){clearTimeout(gcalTimerRenova);gcalTimerRenova=null}
  if(!gcalClientId()||!gcalLigado())return;
  /* Renova antes de vencer (5 min antes) enquanto a aba estiver aberta;
     sem token, tenta de novo em 10 min mesmo se o Google recusou antes. */
  const espera=gcalTokenValido()?Math.max(15000,gcalTokenExp-Date.now()-5*60*1000):10*60*1000;
  gcalTimerRenova=setTimeout(()=>gcalRenovaSilencioso(true),espera);
}
function gcalVigiaRenovacao(){
  if(gcalVigiaLigado)return;gcalVigiaLigado=true;
  const tenta=()=>{if(!document.hidden)gcalRenovaSilencioso(true)};
  document.addEventListener('visibilitychange',tenta);
  window.addEventListener('focus',tenta);
  window.addEventListener('online',tenta);
  setInterval(()=>{if(!document.hidden&&(gcalToken&&Date.now()>gcalTokenExp-10*60*1000||!gcalTokenValido()))gcalRenovaSilencioso(true)},5*60*1000);
  gcalAgendaRenovacao();
}
async function gcalPedeToken(interativo){
  if(gcalTokenValido())return gcalToken;
  if(gcalRenovando){
    if(!interativo)return gcalRenovando;
    try{await gcalRenovando}catch(e){}
    if(gcalTokenValido())return gcalToken;
  }
  const pedido=(async()=>{
    await gcalCarregaGIS();
    return new Promise((res,rej)=>{
      if(!gcalClient){
        gcalClient=google.accounts.oauth2.initTokenClient({
          client_id:gcalClientId(),scope:GCAL_ESCOPO,
          callback:r=>{
            if(r&&r.access_token){
              gcalToken=r.access_token;gcalTokenExp=Date.now()+(Number(r.expires_in)||3600)*1000;
              gcalEstado='conectado';gcalGuardaConta('');gcalAgendaRenovacao();
              if(gcalPendente)gcalPendente.res(gcalToken);
            }else if(gcalPendente){const e=new Error('Autorização do Google não concluída.');e.tipo=(r&&r.error)||'';gcalPendente.rej(e)}
            gcalPendente=null;
          },
          error_callback:err=>{if(gcalPendente){const e=new Error((err&&err.message)||'Autorização do Google cancelada.');e.tipo=(err&&(err.type||err.error))||'';gcalPendente.rej(e)}gcalPendente=null}
        });
      }
      const limite=setTimeout(()=>{if(gcalPendente&&gcalPendente.res===res){gcalPendente=null;const e=new Error('O Google não respondeu à renovação.');e.tipo='timeout';rej(e)}},20000);
      gcalPendente={res:v=>{clearTimeout(limite);res(v)},rej:e=>{clearTimeout(limite);rej(e)}};
      /* Sem clique nunca abre popup: renovação é sempre prompt 'none'. */
      const opcoes={prompt:interativo?'':'none'};
      if(gcalConta())opcoes.hint=gcalConta();
      try{gcalClient.requestAccessToken(opcoes)}catch(e){gcalPendente=null;clearTimeout(limite);rej(e)}
    });
  })();
  if(!interativo){
    gcalRenovando=pedido;
    pedido.then(()=>{if(gcalRenovando===pedido)gcalRenovando=null},()=>{if(gcalRenovando===pedido)gcalRenovando=null});
  }
  return pedido;
}
async function gcalRenovaSilencioso(forcar){
  gcalVigiaRenovacao();
  if(!gcalDono()||!gcalClientId()||!gcalLigado())return;
  if(gcalTokenValido()&&Date.now()<gcalTokenExp-5*60*1000){gcalAgendaRenovacao();return}
  if(gcalRenovando)return gcalRenovando.catch(()=>{});
  const agora=Date.now();
  if(!forcar&&agora-gcalTentativaSilenciosa<60*1000)return;
  gcalTentativaSilenciosa=agora;if(gcalEstado!=='reconecte')gcalEstado='renovando';
  /* Insistente: até 3 tentativas em silêncio antes de pedir reconexão.
     Falha de rede/carregamento não vira 'reconecte', só recusa do Google. */
  let ultimoErro=null;
  for(let i=0;i<3;i++){
    try{
      if(gcalToken&&Date.now()>=gcalTokenExp-5*60*1000){gcalToken='';gcalTokenExp=0}
      await gcalPedeToken(false);
      gcalEstado='conectado';gcalErro='';gcalTentativaSilenciosa=0;
      await gcalDescobreConta();gcalAgendaRenovacao();drawGcal();return;
    }catch(err){
      ultimoErro=err;
      if(i<2)await new Promise(r=>setTimeout(r,i===0?2000:8000));
    }
  }
  gcalEstado=gcalErroAuth(ultimoErro)?'reconecte':'renovando';
  gcalAgendaRenovacao();drawGcal();
}
async function gcalApi(metodo,caminho,corpo,jaTentou){
  /* Antes de sincronizar, garante token válido renovando em silêncio. */
  if(!gcalTokenValido())await gcalPedeToken(false);
  const tk=gcalToken;
  const r=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events'+caminho,{
    method:metodo,headers:{Authorization:'Bearer '+tk,'Content-Type':'application/json'},
    body:corpo?JSON.stringify(corpo):undefined});
  if(r.status===401&&!jaTentou){
    gcalToken='';gcalTokenExp=0;
    try{await gcalPedeToken(false);return gcalApi(metodo,caminho,corpo,true)}
    catch(e){gcalEstado='reconecte';drawGcal();throw new Error('O Google pediu uma nova autorização. Toca em Reconectar no ícone do Google Agenda, ao lado do sino, tua conexão e teus eventos continuam guardados.')}
  }
  if(r.status===401){gcalToken='';gcalTokenExp=0;gcalEstado='reconecte';drawGcal();throw new Error('O Google pediu uma nova autorização. Toca em Reconectar no ícone do Google Agenda, ao lado do sino, tua conexão e teus eventos continuam guardados.')}
  if(!r.ok&&r.status!==404&&r.status!==410)throw new Error('Google Agenda respondeu '+r.status+'.');
  return r;
}
function gcalAvisa(msg){gcalErro=msg||'';if(msg&&typeof toast==='function')toast(msg);if(typeof drawGcal==='function')drawGcal()}
/* Enfileira pra não duplicar evento em salvamentos seguidos. Nunca lança.
   aplicar(id) grava o id do Google de volta no registro certo. */
function gcalEnfileira(copia,corpo,aplicar,rotulo,aoFalhar){
  gcalFila=gcalFila.then(async()=>{
    if(!corpo)return;
    try{
      let r=null;
      if(copia.gcalId)r=await gcalApi('PATCH','/'+encodeURIComponent(copia.gcalId),corpo);
      if(!copia.gcalId||(r&&(r.status===404||r.status===410))){
        r=await gcalApi('POST','',corpo);
        const d=await r.json().catch(()=>null);
        if(d&&d.id)aplicar(d.id);
      }else aplicar(copia.gcalId);
      gcalAvisa('');
    }catch(err){if(aoFalhar)aoFalhar();gcalAvisa(rotulo+' salvo aqui, mas não sincronizou com o Google Agenda. '+(err.message||''))}
  }).catch(()=>{});
}
function gcalSync(e){
  if(!e||!gcalDono()||!gcalClientId()||!gcalLigado()||gcalVoando.has('e'+e.id))return;
  const copia=Object.assign({},e);gcalVoando.add('e'+e.id);
  gcalEnfileira(copia,gcalEvento(copia),id=>{
    gcalVoando.delete('e'+copia.id);
    const atual=db.events.find(x=>x.id===copia.id);
    if(atual&&atual.gcalId!==id){atual.gcalId=id;save()}
  },'Compromisso',()=>gcalVoando.delete('e'+copia.id));
}
/* ---------- Tarefas com prazo no Google Agenda (28/12/2026) ----------
   Reconciliação por diferença a cada save(): compara a assinatura do
   que iria pro Google com a última sincronizada (t.gcalSig, gravada só
   depois que o Google confirma). Criar, editar data/horário/nome,
   concluir, tirar o prazo, trocar o responsável e excluir refletem
   sem duplicar: quem já tem gcalId atualiza o mesmo evento (PATCH),
   quem sai da agenda tem o evento removido. Só tarefa aberta, com
   prazo de hoje em diante (ou já sincronizada) e responsável sendo a
   pessoa conectada, igual à Minha agenda; freela entra como dela.
   Desconectado, a foto em memória não avança: ao reconectar, a próxima
   checagem acerta tudo, inclusive exclusão feita desconectado. */
let gcalTkFoto=null;const gcalTkTentativa={};
const gcalTarefasTodas=()=>db.tasks.concat((db.pessoal||[]).filter(x=>x.k==='ftask'));
function gcalTarefaElegivel(t,hoje){
  const me=typeof ME==='function'?ME():'';
  if(!me)return false;
  const resp=t.k==='ftask'?me:(t.resp||'');
  const data=t.bd||t.prazo||'';
  return resp===me&&!!data&&!dn(t)&&(data>=hoje||!!t.gcalId);
}
const gcalTarefaSig=t=>JSON.stringify([t.txt||'',t.bd||t.prazo||'',t.bi||'',t.bf||'',t.pid||'',t.gp||'',t.obs||'']);
function gcalSyncTarefa(t,forcar){
  if(!t||!gcalDono()||!gcalClientId()||!gcalLigado()||gcalVoando.has('t'+t.id))return;
  const agora=Date.now();
  if(!forcar&&agora-(gcalTkTentativa[t.id]||0)<60000)return; /* só depois de falha: aviso não repete a cada save */
  const copia=Object.assign({},t),sig=gcalTarefaSig(t);gcalVoando.add('t'+t.id);
  gcalEnfileira(copia,gcalEventoTarefa(copia),id=>{
    gcalVoando.delete('t'+copia.id);
    const atual=gcalTarefasTodas().find(x=>x.id===copia.id);if(!atual)return;
    if(atual.gcalId!==id||atual.gcalSig!==sig){atual.gcalId=id;atual.gcalSig=sig;save()}
  },'Tarefa',()=>{gcalVoando.delete('t'+copia.id);gcalTkTentativa[copia.id]=Date.now()});
}
function gcalTarefasCheck(forcar){
  if(!gcalDono()||!gcalClientId()||!gcalLigado())return;
  const hoje=iso(new Date()),todas=gcalTarefasTodas(),vistos=new Set();
  todas.forEach(t=>{
    vistos.add(t.id);
    if(gcalTarefaElegivel(t,hoje)){
      if(forcar||t.gcalSig!==gcalTarefaSig(t))gcalSyncTarefa(t,forcar);
    }else if(t.gcalId){
      const gid=t.gcalId;delete t.gcalId;delete t.gcalSig;gcalRemove(gid);
    }
  });
  if(gcalTkFoto)Object.keys(gcalTkFoto).forEach(id=>{
    if(!vistos.has(id)&&gcalTkFoto[id])gcalRemove(gcalTkFoto[id]); /* excluída */
  });
  gcalTkFoto={};todas.forEach(t=>{if(t.gcalId)gcalTkFoto[t.id]=t.gcalId});
}
function gcalRemove(gcalId){
  if(!gcalId||!gcalDono()||!gcalClientId()||!gcalLigado())return;
  gcalFila=gcalFila.then(async()=>{
    try{await gcalApi('DELETE','/'+encodeURIComponent(gcalId));gcalAvisa('')}
    catch(err){gcalAvisa('Excluído aqui, mas não removeu do Google Agenda. '+(err.message||''))}
  }).catch(()=>{});
}
async function gcalConnect(){
  if(!gcalDono()||!gcalClientId())return;
  try{
    await gcalPedeToken(true);
    gcalEstado='conectado';gcalGuardaConta('');await gcalDescobreConta();
    gcalAvisa('');
    const hoje=iso(new Date());
    db.events.filter(e=>e.data&&e.data>=hoje).forEach(gcalSync);
    gcalTarefasCheck(true);
    if(typeof toast==='function')toast('Google Agenda conectado. Compromissos e tarefas com prazo sincronizando.');
  }catch(err){gcalAvisa('Não conectou com o Google Agenda. '+(err.message||''))}
  render();
}
function gcalDisconnect(){
  try{if(gcalToken&&window.google&&google.accounts&&google.accounts.oauth2)google.accounts.oauth2.revoke(gcalToken,()=>{})}catch(e){}
  gcalToken='';gcalTokenExp=0;gcalEstado='';gcalTentativaSilenciosa=0;if(gcalTimerRenova){clearTimeout(gcalTimerRenova);gcalTimerRenova=null}
  try{localStorage.removeItem('nl-gcal-on');localStorage.removeItem('nl-gcal-email');localStorage.removeItem('nl-gcal-last-ok')}catch(e){}
  gcalAvisa('');
  if(typeof toast==='function')toast('Google Agenda desconectado. Os eventos já criados lá continuam lá.');
  render();
}
/* Ícone do Google Agenda ao lado do sino (27/12/2026): o bloco que
   ficava no topo da agenda virou este ícone com pontinho de estado.
   Verde conectado, âmbar renovando/reconecte, cinza e sem cor
   desconectado. Clicar abre as mesmas opções do bloco (conectar,
   reconectar, desconectar) mais sincronizar agora. A sincronização
   em si não mudou: mesmos gcalSync/gcalRemove e renovação silenciosa,
   que agora dispara em qualquer tela ao desenhar o ícone. */
function gcalCard(){return ''} /* bloco antigo: se um agenda.js em cache chamar, não volta */
function gcalIcone(){
  return `<svg viewBox="0 0 48 48" width="23" height="23" aria-hidden="true"><clipPath id="gcalclip"><rect x="6" y="9" width="36" height="33" rx="5"/></clipPath><g clip-path="url(#gcalclip)"><rect x="6" y="9" width="36" height="33" fill="#fff"/><rect x="6" y="9" width="36" height="10" fill="#4285F4"/><rect x="34" y="9" width="8" height="10" fill="#EA4335"/><rect x="6" y="34" width="8" height="8" fill="#34A853"/><rect x="34" y="34" width="8" height="8" fill="#FBBC04"/></g><rect x="6" y="9" width="36" height="33" rx="5" fill="none" stroke="#b9beb9"/><rect x="13" y="5" width="4" height="10" rx="2" fill="#4285F4"/><rect x="31" y="5" width="4" height="10" rx="2" fill="#4285F4"/><text x="24" y="35" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#4285F4">31</text></svg>`;
}
function gcalSyncNow(){
  if(!gcalDono()||!gcalLigado())return;
  const hoje=iso(new Date()),fut=db.events.filter(e=>e.data&&e.data>=hoje);
  const tks=gcalTarefasTodas().filter(t=>gcalTarefaElegivel(t,hoje));
  fut.forEach(gcalSync);
  gcalTarefasCheck(true);
  const n=fut.length+tks.length;
  if(typeof toast==='function')toast(n?'Sincronizando '+fut.length+' compromisso(s) e '+tks.length+' tarefa(s) com prazo com o Google Agenda.':'Nenhum compromisso ou tarefa com prazo pra sincronizar.');
  drawGcal();
}
function drawGcal(){
  const el=document.getElementById('gcal');if(!el)return;
  if(!gcalDono()){el.innerHTML='';return} /* não proprietário nem vê o ícone */
  gcalVigiaRenovacao();if(gcalLigado()&&(!gcalTokenValido()||Date.now()>gcalTokenExp-5*60*1000))setTimeout(()=>gcalRenovaSilencioso(false),0);
  const st=gcalStatus(),conta=gcalConta();
  const rotulo=st==='conectado'?'Google Agenda conectado':st==='renovando'?'Google Agenda renovando conexão':st==='reconecte'?'Google Agenda: reconecte pra sincronizar':'Google Agenda não conectado';
  const cls=st==='conectado'?'on':(st==='renovando'||st==='reconecte')?'warn':'off';
  const corpo=st==='sem-credencial'
    ?'<p class="more" style="padding:0">Falta o Client ID no config.js pra conectar.</p>'
    :st==='conectado'||st==='renovando'||st==='reconecte'
    ?`<p class="more" style="padding:0">${st==='conectado'
        ?`Compromissos e tuas tarefas com prazo criados, editados, concluídos ou excluídos aqui sincronizam com teu Google Agenda${conta?' ('+esc(conta)+')':''}, e a notificação no celular vem do app dele.`
        :st==='renovando'
        ?`Tua conexão${conta?' com '+esc(conta):''} continua guardada. Estou renovando a autorização do Google em silêncio.`
        :`Tua conexão${conta?' com '+esc(conta):''} continua guardada, mas o Google pediu uma nova autorização neste aparelho. Um toque em Reconectar resolve, sem perder eventos nem compromissos.`}</p>
      ${gcalErro?`<p class="more" style="padding:8px 0 0;color:var(--late)">${esc(gcalErro)}</p>`:''}
      <div class="gacts">${st==='conectado'?'<button class="btn" onclick="gcalSyncNow()">Sincronizar agora</button>':`<button class="btn${st==='reconecte'?'':' ghost'}" onclick="gcalConnect()">Reconectar</button>`}<button class="btn ghost" onclick="gcalDisconnect()">Desconectar</button></div>`
    :`<p class="more" style="padding:0">Conecta tua conta Google pra os compromissos e tuas tarefas com prazo daqui aparecerem no teu Google Agenda e notificarem no celular. A autorização é na tela do próprio Google, nenhuma senha é pedida aqui. Cada aparelho e navegador conecta uma vez.</p>
      ${gcalErro?`<p class="more" style="padding:8px 0 0;color:var(--late)">${esc(gcalErro)}</p>`:''}
      <div class="gacts"><button class="btn" onclick="gcalConnect()">Conectar Google Agenda</button></div>`;
  el.innerHTML=`<button type="button" class="gb ${cls}" aria-label="${rotulo}" aria-expanded="${gcalOpen?'true':'false'}" title="${rotulo}" onclick="gcalOpen=!gcalOpen;if(gcalOpen&&typeof bellOpen!=='undefined'&&bellOpen){bellOpen=false;drawBell()}drawGcal()">${gcalIcone()}<span class="gdot"></span></button>${gcalOpen?`<div class="gpn" role="dialog" aria-label="Google Agenda"><h3>${rotulo}</h3>${corpo}</div>`:''}`;
}
