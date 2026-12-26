/* integracoes.js - Etapa 7: previsão do tempo, rotas das obras e
   preparação do Google Agenda.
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

   3) GOOGLE AGENDA: NÃO está conectado e nada aqui sincroniza ainda.
      Falta a credencial OAuth dela (ver gcalCard e o passo a passo
      abaixo). O que já está pronto é só o caminho: onde o Client ID
      entra, o escopo, e a conversão compromisso -> evento do Google
      (gcalEvento), que ainda não é enviada pra lugar nenhum.

      O que ela precisa fazer (uma vez, na conta Google dela):
      a. console.cloud.google.com > criar um projeto (ex.: gestao-escritorio);
      b. APIs e serviços > Biblioteca > ativar "Google Calendar API";
      c. Tela de consentimento OAuth: tipo Externo, nome do app e
         e-mail dela; em usuários de teste, adicionar o próprio e-mail
         (assim não precisa passar pela verificação do Google);
      d. Credenciais > Criar credenciais > ID do cliente OAuth >
         Aplicativo da Web; em "Origens JavaScript autorizadas" colocar
         o domínio onde o sistema roda (ex.: https://SEU-SITE.netlify.app
         ou o endereço do GitHub Pages), sem barra no final;
      e. copiar o Client ID gerado e colar no config.js, dentro de
         NL_CONFIG, como:  googleClientId: "xxxx.apps.googleusercontent.com"
         (Client ID não é senha e pode ficar no config.js, igual à
         chave pública do Supabase. Nunca colar "client secret" aqui:
         no navegador ele não é usado nem deve existir.)
      f. avisar pra ligar o botão "Conectar" (Google Identity Services,
         escopo calendar.events) e a criação/atualização dos eventos.
      Depois de conectado, a notificação no celular vem do app Google
      Agenda dela (lembrete padrão do evento), não deste site.
      Nenhuma senha dela é pedida em nenhum passo: a autorização é na
      tela do próprio Google. */

const CLIMA_LOCAL={nome:'Santa Cruz do Sul/RS',lat:-29.7175,lon:-52.4258};
const CLIMA_TXT={0:'Céu limpo',1:'Predominantemente limpo',2:'Parcialmente nublado',3:'Nublado',45:'Neblina',48:'Neblina',51:'Garoa leve',53:'Garoa',55:'Garoa forte',56:'Garoa gelada',57:'Garoa gelada',61:'Chuva leve',63:'Chuva',65:'Chuva forte',66:'Chuva gelada',67:'Chuva gelada',71:'Neve leve',73:'Neve',75:'Neve forte',77:'Neve',80:'Pancadas leves',81:'Pancadas de chuva',82:'Pancadas fortes',85:'Pancadas de neve',86:'Pancadas de neve',95:'Temporal',96:'Temporal com granizo',99:'Temporal com granizo'};
let climaCache=null; /* {quando,html} */
const climaNum=(v,suf)=>v==null||isNaN(v)?'':Math.round(v)+suf;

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
  return `<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><b style="font-size:34px;color:var(--brand);line-height:1.1">${climaNum(c.temperature_2m,'°')}</b><span>${esc(CLIMA_TXT[cod]||'')}</span></div>
  <small class="mu" style="display:block;margin-top:6px">${linhas.map(esc).join(' · ')}</small>`;
}
async function climaBusca(){
  const el=document.getElementById('clima-corpo');if(!el)return;
  if(climaCache&&Date.now()-climaCache.quando<30*60*1000){el.innerHTML=climaCache.html;return}
  try{
    const ctl=('AbortController' in window)?new AbortController():null;
    const t=ctl?setTimeout(()=>ctl.abort(),6000):null;
    const url='https://api.open-meteo.com/v1/forecast?latitude='+CLIMA_LOCAL.lat+'&longitude='+CLIMA_LOCAL.lon
      +'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m'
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

/* ---------- Google Agenda: preparado, não conectado ---------- */
const GCAL_ESCOPO='https://www.googleapis.com/auth/calendar.events';
const gcalClientId=()=>((window.NL_CONFIG||{}).googleClientId||'').trim();
function gcalStatus(){return gcalClientId()?'aguardando-ligar':'sem-credencial'}
/* Conversão pronta pra quando conectar: compromisso do sistema ->
   evento do Google Calendar. Ainda não é enviada (sem credencial). */
function gcalEvento(e){
  if(!e||!e.data)return null;
  const ini=e.hora||'09:00',fim=e.fim||'';
  const somaH=h=>{const[a,b]=h.split(':').map(Number);const m=Math.min(a*60+b+60,1439);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  return {
    summary:e.titulo||'Compromisso',
    description:[e.tipo||e.cat||'',pn(e.pid),cn(e.cid),e.obs||''].filter(Boolean).join(' · '),
    start:{dateTime:e.data+'T'+ini+':00',timeZone:'America/Sao_Paulo'},
    end:{dateTime:e.data+'T'+(fim&&fim>ini?fim:somaH(ini))+':00',timeZone:'America/Sao_Paulo'},
    reminders:{useDefault:true} /* é esse lembrete que notifica no celular pelo app Google Agenda */
  };
}
function gcalCard(){
  const tem=!!gcalClientId();
  return `<details style="border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px 16px;margin-bottom:16px">
    <summary style="cursor:pointer;font-weight:600">Google Agenda: ${tem?'credencial encontrada, falta ligar a conexão':'não conectado'}</summary>
    <div style="margin-top:10px">
      <p class="more" style="padding:0 0 8px">${tem
        ?'O Client ID já está no config.js. Falta só ligar o botão de conectar e o envio dos compromissos: me avisa que eu faço essa parte.'
        :'Os compromissos daqui ainda não vão pro teu Google Agenda, e por isso também não notificam no celular. Pra conectar, falta uma credencial gratuita do Google, criada na tua conta. Nenhuma senha é pedida: a autorização acontece na tela do próprio Google.'}</p>
      ${tem?'':`<ol style="margin:0 0 8px 18px;padding:0;line-height:1.7">
        <li>Em <b>console.cloud.google.com</b>, cria um projeto (ex.: gestao-escritorio).</li>
        <li>Em APIs e serviços &gt; Biblioteca, ativa a <b>Google Calendar API</b>.</li>
        <li>Em Tela de consentimento OAuth: tipo Externo, teu nome/e-mail, e te adiciona como usuária de teste.</li>
        <li>Em Credenciais, cria um <b>ID do cliente OAuth</b> do tipo Aplicativo da Web e, em Origens JavaScript autorizadas, coloca o endereço onde este sistema roda (sem barra no final).</li>
        <li>Copia o Client ID e cola no <b>config.js</b>, dentro de NL_CONFIG: <code>googleClientId: "xxxx.apps.googleusercontent.com"</code>. Client ID não é senha. Nunca cola "client secret" aqui.</li>
        <li>Me avisa que eu ligo o botão Conectar e o envio dos compromissos. Depois disso, a notificação no celular vem do app Google Agenda.</li>
      </ol>`}
    </div>
  </details>`;
}
