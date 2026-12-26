/* geral.js - Etapa 1: seletor de data customizado nas cores do sistema.
   Intercepta cliques em qualquer input[type=date] (formulários, tarefas,
   agenda, financeiro etc.), sem trocar o input: o valor continua
   AAAA-MM-DD e os eventos input/change são disparados como no nativo. */
(function(){
let alvo=null,mes=null,pop=null;
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIAS=['dom','seg','ter','qua','qui','sex','sáb'];
function fmt(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function fecha(){if(pop){pop.remove();pop=null}alvo=null}
function aplica(v){if(!alvo)return;const i=alvo;fecha();if(i.value!==v){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}}
function desenha(){
  if(!pop||!alvo)return;
  const hoje=fmt(new Date()),sel=alvo.value||'';
  const primeiro=new Date(mes.getFullYear(),mes.getMonth(),1);
  const inicio=new Date(primeiro);inicio.setDate(1-primeiro.getDay());
  let cel='';
  for(let n=0;n<42;n++){const d=new Date(inicio);d.setDate(inicio.getDate()+n);const v=fmt(d);
    cel+='<button type="button" class="dpk-d'+(d.getMonth()!==mes.getMonth()?' out':'')+(v===hoje?' hoje':'')+(v===sel?' sel':'')+'" data-d="'+v+'">'+d.getDate()+'</button>'}
  pop.innerHTML='<div class="dpk-h"><button type="button" class="dpk-nav" data-nav="-1" aria-label="Mês anterior">‹</button><b>'+MESES[mes.getMonth()]+' de '+mes.getFullYear()+'</b><button type="button" class="dpk-nav" data-nav="1" aria-label="Próximo mês">›</button></div>'
    +'<div class="dpk-g">'+DIAS.map(d=>'<small>'+d+'</small>').join('')+cel+'</div>'
    +'<div class="dpk-f"><button type="button" class="dpk-clear" data-clear="1">limpar</button><button type="button" class="dpk-today" data-today="1">hoje</button></div>';
}
function abre(input){
  fecha();alvo=input;
  const base=/^\d{4}-\d{2}-\d{2}$/.test(input.value)?new Date(input.value+'T12:00:00'):new Date();
  mes=new Date(base.getFullYear(),base.getMonth(),1);
  pop=document.createElement('div');pop.className='dpk';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Escolher data');
  document.body.appendChild(pop);desenha();
  const r=input.getBoundingClientRect(),w=280,h=pop.offsetHeight||340;
  pop.style.left=Math.max(8,Math.min(r.left,window.innerWidth-w-8))+'px';
  pop.style.top=(r.bottom+h+8<window.innerHeight?r.bottom+6:Math.max(8,r.top-h-6))+'px';
  pop.addEventListener('pointerdown',e=>e.stopPropagation());
  pop.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.nav){mes=new Date(mes.getFullYear(),mes.getMonth()+Number(b.dataset.nav),1);desenha()}
    else if(b.dataset.clear)aplica('');
    else if(b.dataset.today)aplica(fmt(new Date()));
    else if(b.dataset.d)aplica(b.dataset.d);
  });
}
document.addEventListener('click',e=>{
  const i=e.target;
  if(i&&i.tagName==='INPUT'&&i.type==='date'&&!i.disabled&&!i.readOnly){e.preventDefault();abre(i)}
  else if(pop&&!pop.contains(i))fecha();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')fecha()});
window.addEventListener('resize',fecha);
})();
