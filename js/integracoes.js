/* integracoes.js - Etapa 7: previsão do tempo, rotas das obras e
   Google Agenda conectado.
   Exemplo dela (imagem no Notion, página "Pagina inicial", vista em
   25/12/2026): dois cards lado a lado, "Rotas das obras" (nome da obra,
   endereço e botões Maps/Waze) e "Clima". É esse formato aqui.

   1) CLIMA: Open-Meteo, API pública sem chave, coordenadas de
      Santa Cruz do Sul/RS. Busca assíncrona depois que a página já
      renderizou: nunca trava a inicial. Se falhar/offline/limite da
      API, o card só mostra um texto discreto, sem erro nem toast.
      Resultado fica em memória por 30 min pra não refazer a chamada
      a cada render.

   2) ROTAS: projetos em andamento (etapa diferente de "Entregue") com
      o campo endereco preenchido. Maps e Waze abrem busca pelo
      endereço + cidade. Sem schema novo: usa endereco/cidade que já
      existem no cadastro do projeto.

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
function climaHtml(d){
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
  const cond=CLIMA_TXT[cod]||'';
  return `<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span role="img" aria-label="${esc(cond)}" title="${esc(cond)}" style="color:var(--brand);display:inline-flex;flex:none">${climaIcone(cod,c.is_day)}</span><b style="font-size:34px;color:var(--brand);line-height:1.1">${climaNum(c.temperature_2m,'°')}</b><span>${esc(cond)}</span></div>
  <small class="mu" style="display:block;margin-top:6px">${linhas.map(esc).join(' · ')}</small>`;
}
async function climaBusca(){
  const el=document.getElementById('clima-corpo');if(!el)return;
  if(climaCache&&Date.now()-climaCache.quando<30*60*1000){el.innerHTML=climaCache.html;return}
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
    const html=climaHtml(d);
    climaCache={quando:Date.now(),html};
    const el2=document.getElementById('clima-corpo');if(el2)el2.innerHTML=html;
  }catch(e){
    /* fallback silencioso: sem toast, sem travar, só texto discreto */
    const el2=document.getElementById('clima-corpo');
    if(el2)el2.innerHTML='<small class="mu">Previsão indisponível no momento.</small>';
  }
}
function rotasHtml(and){
  const com=(and||[]).filter(p=>(p.endereco||'').trim());
  if(!com.length)return `<small class="mu" style="display:block;padding:6px 0">Nenhum projeto em andamento com endereço da obra preenchido. Preencha "Endereço da obra" no cadastro do projeto que ele aparece aqui, com rota no Maps e no Waze.</small>`;
  return com.map(p=>{
    const end=p.endereco.trim(),cid=(p.cidade||'').trim();
    const q=encodeURIComponent(end+(cid&&!end.toLowerCase().includes(cid.toLowerCase())?', '+cid:''));
    const btn='display:inline-block;padding:5px 14px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-size:13px;margin-right:6px';
    return `<div style="padding:10px 0;border-top:1px solid var(--line)">
      <button class="nm" onclick="nav('project','${p.id}')" style="font-weight:600">${esc(p.nome)}</button>
      <small class="mu" style="display:block;margin:2px 0 8px">${esc(end)}${cid?' · '+esc(cid):''}</small>
      <a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener noreferrer" style="${btn}">Maps</a><a href="https://waze.com/ul?q=${q}&navigate=yes" target="_blank" rel="noopener noreferrer" style="${btn}">Waze</a>
    </div>`;
  }).join('');
}
function homeIntegracoes(and){
  /* dispara a busca só depois do render; a página não espera o clima */
  setTimeout(climaBusca,0);
  const card='border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:16px 18px;min-width:0';
  const tit='font-weight:700;margin-bottom:6px';
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:0 0 34px">
    <div style="${card}"><div style="${tit}">Rotas das obras</div>${rotasHtml(and)}</div>
    <div style="${card}"><div style="${tit}">Clima <small class="mu" style="font-weight:400">· ${esc(CLIMA_LOCAL.nome)}</small></div><div id="clima-corpo"><small class="mu">Carregando previsão de hoje…</small></div></div>
  </div>`;
}

/* ---------- Google Agenda: conectado via Google Identity Services ----------
   Client ID no config.js (googleClientId), escopo mínimo calendar.events,
   agenda primária. Token só em memória, nunca client secret. Sincroniza
   compromissos (db.events) ao criar/editar/excluir, guardando o id do
   evento do Google em e.gcalId (campo novo no registro, sem schema novo).
   Falha de sincronização nunca bloqueia salvar no sistema: vira aviso
   discreto no card da agenda. Notificação no celular vem do app Google
   Agenda (lembrete padrão do evento). */
const GCAL_ESCOPO='https://www.googleapis.com/auth/calendar.events openid email';
const gcalClientId=()=>((window.NL_CONFIG||{}).googleClientId||'').trim();
let gcalToken='',gcalTokenExp=0,gcalErro='',gcalFila=Promise.resolve(),gcalClient=null,gcalPendente=null;
let gcalEstado='',gcalTentativaSilenciosa=0,gcalRenovando=null;
const gcalLigado=()=>{try{return localStorage.getItem('nl-gcal-on')==='1'}catch(e){return false}};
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
function gcalCarregaGIS(){
  return new Promise((res,rej)=>{
    if(window.google&&google.accounts&&google.accounts.oauth2)return res();
    const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
    s.onload=()=>res();s.onerror=()=>rej(new Error('Não foi possível carregar o login do Google.'));
    document.head.appendChild(s);
  });
}
async function gcalPedeToken(interativo){
  if(gcalTokenValido())return gcalToken;
  if(gcalRenovando&&!interativo)return gcalRenovando;
  const pedido=(async()=>{
    await gcalCarregaGIS();
    return new Promise((res,rej)=>{
      if(!gcalClient){
        gcalClient=google.accounts.oauth2.initTokenClient({
          client_id:gcalClientId(),scope:GCAL_ESCOPO,
          callback:r=>{
            if(r&&r.access_token){
              gcalToken=r.access_token;gcalTokenExp=Date.now()+(Number(r.expires_in)||3600)*1000;
              gcalEstado='conectado';gcalGuardaConta('');
              if(gcalPendente)gcalPendente.res(gcalToken);
            }else if(gcalPendente)gcalPendente.rej(new Error('Autorização do Google não concluída.'));
            gcalPendente=null;
          },
          error_callback:err=>{if(gcalPendente)gcalPendente.rej(new Error((err&&err.message)||'Autorização do Google cancelada.'));gcalPendente=null}
        });
      }
      gcalPendente={res,rej};
      const opcoes={prompt:interativo?'':'none'};
      if(gcalConta())opcoes.hint=gcalConta();
      try{gcalClient.requestAccessToken(opcoes)}catch(e){gcalPendente=null;rej(e)}
    });
  })();
  if(!interativo){
    gcalRenovando=pedido;
    pedido.then(()=>{if(gcalRenovando===pedido)gcalRenovando=null},()=>{if(gcalRenovando===pedido)gcalRenovando=null});
  }
  return pedido;
}
function gcalRenovaSilencioso(){
  if(!gcalClientId()||!gcalLigado()||gcalTokenValido())return;
  const agora=Date.now();
  if(agora-gcalTentativaSilenciosa<5*60*1000)return;
  gcalTentativaSilenciosa=agora;gcalEstado='renovando';
  gcalPedeToken(false).then(async()=>{
    gcalEstado='conectado';gcalErro='';await gcalDescobreConta();
    if(typeof view!=='undefined'&&view==='agenda'&&typeof render==='function')render();
  }).catch(()=>{
    gcalEstado='reconecte';
    if(typeof view!=='undefined'&&view==='agenda'&&typeof render==='function')render();
  });
}
async function gcalApi(metodo,caminho,corpo){
  const tk=await gcalPedeToken(false);
  const r=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events'+caminho,{
    method:metodo,headers:{Authorization:'Bearer '+tk,'Content-Type':'application/json'},
    body:corpo?JSON.stringify(corpo):undefined});
  if(r.status===401){gcalToken='';gcalTokenExp=0;gcalEstado='reconecte';throw new Error('O Google pediu uma nova autorização. Toca em Reconectar no card da agenda, tua conexão e teus eventos continuam guardados.')}
  if(!r.ok&&r.status!==404&&r.status!==410)throw new Error('Google Agenda respondeu '+r.status+'.');
  return r;
}
function gcalAvisa(msg){gcalErro=msg||'';if(msg&&typeof toast==='function')toast(msg)}
/* Enfileira pra não duplicar evento em salvamentos seguidos. Nunca lança. */
function gcalSync(e){
  if(!e||!gcalClientId()||!gcalLigado())return;
  const copia=Object.assign({},e);
  gcalFila=gcalFila.then(async()=>{
    const corpo=gcalEvento(copia);if(!corpo)return;
    try{
      let r=null;
      if(copia.gcalId)r=await gcalApi('PATCH','/'+encodeURIComponent(copia.gcalId),corpo);
      if(!copia.gcalId||(r&&(r.status===404||r.status===410))){
        r=await gcalApi('POST','',corpo);
        const d=await r.json().catch(()=>null);
        if(d&&d.id){const atual=db.events.find(x=>x.id===copia.id);if(atual&&atual.gcalId!==d.id){atual.gcalId=d.id;save()}}
      }
      gcalAvisa('');
    }catch(err){gcalAvisa('Compromisso salvo aqui, mas não sincronizou com o Google Agenda. '+(err.message||''))}
  }).catch(()=>{});
}
function gcalRemove(gcalId){
  if(!gcalId||!gcalClientId()||!gcalLigado())return;
  gcalFila=gcalFila.then(async()=>{
    try{await gcalApi('DELETE','/'+encodeURIComponent(gcalId));gcalAvisa('')}
    catch(err){gcalAvisa('Excluído aqui, mas não removeu do Google Agenda. '+(err.message||''))}
  }).catch(()=>{});
}
async function gcalConnect(){
  if(!gcalClientId())return;
  try{
    await gcalPedeToken(true);
    gcalEstado='conectado';gcalGuardaConta('');await gcalDescobreConta();
    gcalAvisa('');
    const hoje=iso(new Date());
    db.events.filter(e=>e.data&&e.data>=hoje).forEach(gcalSync);
    if(typeof toast==='function')toast('Google Agenda conectado. Compromissos futuros sincronizando.');
  }catch(err){gcalAvisa('Não conectou com o Google Agenda. '+(err.message||''))}
  render();
}
function gcalDisconnect(){
  try{if(gcalToken&&window.google&&google.accounts&&google.accounts.oauth2)google.accounts.oauth2.revoke(gcalToken,()=>{})}catch(e){}
  gcalToken='';gcalTokenExp=0;gcalEstado='';gcalTentativaSilenciosa=0;
  try{localStorage.removeItem('nl-gcal-on');localStorage.removeItem('nl-gcal-email');localStorage.removeItem('nl-gcal-last-ok')}catch(e){}
  gcalAvisa('');
  if(typeof toast==='function')toast('Google Agenda desconectado. Os eventos já criados lá continuam lá.');
  render();
}
function gcalCard(){
  if(gcalLigado()&&!gcalTokenValido())setTimeout(gcalRenovaSilencioso,0);
  const st=gcalStatus(),conta=gcalConta();
  const titulo=st==='conectado'?'Google Agenda: conectado':st==='renovando'?'Google Agenda: renovando conexão':st==='reconecte'?'Google Agenda: reconecte pra sincronizar':'Google Agenda: não conectado';
  const corpo=st==='sem-credencial'
    ?'<p class="more" style="padding:0">Falta o Client ID no config.js pra conectar.</p>'
    :st==='conectado'||st==='renovando'||st==='reconecte'
    ?`<p class="more" style="padding:0 0 8px">${st==='conectado'
        ?`Compromissos criados, editados ou excluídos aqui sincronizam com teu Google Agenda${conta?' ('+esc(conta)+')':''}, e a notificação no celular vem do app dele.`
        :st==='renovando'
        ?`Tua conexão${conta?' com '+esc(conta):''} continua guardada. Estou renovando a autorização do Google em silêncio.`
        :`Tua conexão${conta?' com '+esc(conta):''} continua guardada, mas o Google pediu uma nova autorização neste aparelho. Um toque em Reconectar resolve, sem perder eventos nem compromissos.`}</p>
      ${gcalErro?`<p class="more" style="padding:0 0 8px;color:var(--late)">${esc(gcalErro)}</p>`:''}
      <button class="btn${st==='reconecte'?'':' ghost'}" onclick="gcalConnect()">Reconectar</button> <button class="btn ghost" onclick="gcalDisconnect()">Desconectar</button>`
    :`<p class="more" style="padding:0 0 8px">Conecta tua conta Google pra os compromissos daqui aparecerem no teu Google Agenda e notificarem no celular. A autorização é na tela do próprio Google, nenhuma senha é pedida aqui. Cada aparelho e navegador conecta uma vez.</p>
      ${gcalErro?`<p class="more" style="padding:0 0 8px;color:var(--late)">${esc(gcalErro)}</p>`:''}
      <button class="btn" onclick="gcalConnect()">Conectar Google Agenda</button>`;
  return `<details ${st==='reconecte'||st==='nao-conectado'?'open ':''}style="border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px 16px;margin-bottom:16px">
    <summary style="cursor:pointer;font-weight:600">${titulo}</summary>
    <div style="margin-top:10px">${corpo}</div>
  </details>`;
}
