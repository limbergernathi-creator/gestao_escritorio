/* init.js - Inicialização. Trecho movido do index.html original, sem mudança de lógica. */
if(!db.cfg)db.cfg=defCfg();
let arm='';
function sure(btn,key,label){if(arm===key){arm='';return true}arm=key;btn.dataset.t=btn.dataset.t||btn.textContent;btn.textContent=btn.dataset.t==='×'?'Excluir?':(label||'Confirmar exclusão');btn.style.color='var(--late)';btn.style.borderColor='var(--late)';setTimeout(()=>{if(arm===key){arm='';btn.textContent=btn.dataset.t;btn.style.color='';btn.style.borderColor=''}},4000);return false}
function del(k,id,btn){
if(typeof can==='function'){
  if(k==='projects'&&!can('projExcluir')){toast('Seu papel não permite excluir projetos.');return}
  if(k==='tasks'&&!can('projExcluirTarefas')){toast('Seu papel não permite excluir tarefas.');return}
  if(k==='people'&&typeof permActor==='function'&&permActor()){toast('O cadastro completo da equipe é só da proprietária.');return}
}
if(!sure(btn,k+id))return;
const evDel=k==='events'?db.events.find(x=>x.id===id):null;
if(k==='apr'){const a=db.apr.find(x=>x.id===id),proj=a&&db.projects.find(x=>x.id===a.pid);
if(proj&&typeof marcosDe==='function'){proj.marcosCli=marcosDe(proj).filter(m=>!(m.refId===id&&marcoAberto(m)));if(proj.aguard&&!marcosDe(proj).some(m=>m.id===proj.aguard.marcoId)){delete proj.aguard;if(typeof marcoPromoveAguard==='function')marcoPromoveAguard(proj)}}}
db[k]=db[k].filter(x=>x.id!==id);
if(k==='projects'){db.tasks=db.tasks.filter(t=>t.pid!==id);db.quotes=db.quotes.filter(x=>x.pid!==id);db.docs=db.docs.filter(x=>x.pid!==id);db.obra=db.obra.filter(x=>x.pid!==id);db.apr=db.apr.filter(x=>x.pid!==id);db.compras=db.compras.filter(x=>x.pid!==id);db.fpag=db.fpag.filter(x=>x.pid!==id);(db.obq||[]).forEach(x=>{if(x.pid===id)x.pid=''});if(view==='project')view='projects'}
if(k==='clients'){['events','fin','projects'].forEach(n=>db[n].forEach(x=>{if(x.cid===id)x.cid=''}));if(view==='client')view='clients'}
save();if(evDel&&typeof gcalRemove==='function')gcalRemove(evDel.gcalId);$('#dlg').close();render();
}
(()=>{let t=null;try{t=localStorage.getItem('nl-theme')}catch(e){}setTheme(t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))})();
document.addEventListener('pointerdown',e=>{const p=$('#pop');if(p&&!p.hidden&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest('.bk,.dc,.ad')))popClose()});
document.addEventListener('pointerdown',e=>{const c=e.target.closest?e.target.closest.bind(e.target):()=>null;if(bellOpen&&!c('#bell')){bellOpen=false;drawBell()}if(typeof gcalOpen!=='undefined'&&gcalOpen&&!c('#gcal')){gcalOpen=false;if(typeof drawGcal==='function')drawGcal()}});
document.addEventListener('mousedown',e=>{const i=e.target;if(!(i&&i.tagName==='INPUT'&&i.type==='number'&&!i.disabled&&!i.readOnly))return;const r=i.getBoundingClientRect();if(e.clientX<r.right-22)return;e.preventDefault();i.focus();try{e.clientY<r.top+r.height/2?i.stepUp():i.stepDown()}catch(x){}i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))});
document.addEventListener('mousemove',e=>{const i=e.target;if(i&&i.tagName==='INPUT'&&i.type==='number'){const r=i.getBoundingClientRect();i.style.cursor=e.clientX>=r.right-22?'pointer':''}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')popClose()});
try{if(localStorage.getItem('nl-sb2')!=='0')document.body.classList.add('sbc')}catch(e){document.body.classList.add('sbc')}
if(typeof ensureProprietario==='function')ensureProprietario();
if(typeof seedFrm==='function')seedFrm();seedTpl();seedCkt();seedCkt2();seedTipoTpl();seedOrcTpl();if(typeof seed3dTpl==='function')seed3dTpl();applyLook();initFile();cloudInit();
setInterval(tickT,1000);
render();
