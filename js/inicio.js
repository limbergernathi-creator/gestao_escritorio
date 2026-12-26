/* inicio.js - Início, feriados e cronograma. Trecho movido do index.html original, sem mudança de lógica. */
function vHome(){
const h=new Date().getHours(),g=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite',hoje=iso(new Date());
const and=db.projects.filter(p=>p.etapa!=='Entregue');
const prz=and.flatMap(p=>stgOf(p).map(([k,n])=>({d:stFim(p,k),e:n,p:p.nome}))).filter(x=>x.d&&x.d>=iso(new Date())).sort((a,b)=>a.d.localeCompare(b.d)).slice(0,2);
const rec=db.fin.filter(f=>(f.data||'').slice(0,7)===hoje.slice(0,7)&&f.tipo!=='Custo').reduce((s,f)=>s+Number(f.valor||0),0);
const rcb=db.fin.filter(f=>f.tipo!=='Custo'&&!f.pago).reduce((s,f)=>s+Number(f.valor||0),0);
const pp=board(db.tasks.filter(t=>t.resp&&!dn(t)),{cols:ST.slice(0,3),who:1,min:1,noadd:1});
const pr=and.map(p=>{const tk=db.tasks.filter(t=>t.pid===p.id),e=projEnd(p);return `<tr><td><button class="nm" onclick="nav('project','${p.id}')">${esc(p.nome)}</button><small>${esc(cn(p.cid))}</small></td><td>${esc(p.etapa)}</td><td>${seg(p)}</td><td>${tk.length?tk.filter(dn).length+' de '+tk.length:'—'}</td><td class="${e&&e<hoje?'late':''}">${fd(e)}</td></tr>`}).join('');
const andOrd=and.slice().sort((a,b)=>(typeof projParado==='function'&&projParado(a)?1:0)-(typeof projParado==='function'&&projParado(b)?1:0));
return `<h1>${g}, Nathália</h1><p class="lead" style="text-transform:none">Um resumo do escritório hoje.</p>
<h2 style="margin-top:6px">Projetos em andamento</h2><div style="margin-bottom:34px">${andOrd.length?`${galeria(andOrd)}`:'<p class="empty">Cadastre um projeto para acompanhá-lo aqui.</p>'}</div>
<div class="kp"><div><small>Projetos em andamento</small><b>${and.length}</b></div><div style="grid-column:span 2"><small>Próximos prazos</small>${prz.length?prz.map(x=>`<span class="sm" style="font-size:14px;margin:4px 0">${fdS(x.d)} · ${esc(x.e)} · ${esc(x.p)}</span>`).join(''):'<span class="sm">Defina o cronograma dos projetos</span>'}</div></div>
${typeof homeIntegracoes==='function'?homeIntegracoes(and):''}${anivCard()}
<h2>Cronograma dos projetos</h2><div style="margin-bottom:34px">${crToggle('h')}${hcv==='tl'?tlHtml(allItems()):monthCal()}</div>
<h2>Visão geral escritório <button class="lnk" onclick="nav('tasks')">Ver todas</button></h2><div style="margin-bottom:34px">${pp}</div>`;
}
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,dy)}
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const parse=x=>{const [y,m,d]=x.split('-').map(Number);return new Date(y,m-1,d)};
function natList(y){const e=easter(y);return [[iso(new Date(y,0,1)),'Confraternização Universal'],[iso(addD(e,-2)),'Sexta-feira Santa'],[iso(new Date(y,3,21)),'Tiradentes'],[iso(new Date(y,4,1)),'Dia do Trabalho'],[iso(new Date(y,8,7)),'Independência'],[iso(new Date(y,8,20)),'Revolução Farroupilha (RS)'],[iso(new Date(y,9,12)),'Nossa Senhora Aparecida'],[iso(new Date(y,10,2)),'Finados'],[iso(new Date(y,10,15)),'Proclamação da República'],[iso(new Date(y,10,20)),'Consciência Negra'],[iso(new Date(y,11,25)),'Natal']]}
const hc={};
const holSet=y=>hc[y]||(hc[y]=new Set(natList(y).map(h=>h[0])));
const isBiz=d=>{const w=d.getDay();return w!==0&&w!==6&&!holSet(d.getFullYear()).has(iso(d))&&!db.holidays.some(h=>h.data===iso(d))};
function fim(ini,n){n=Number(n);if(!ini||!n)return '';let d=parse(ini),c=0;for(let g=0;g<5000;g++){if(isBiz(d)){c++;if(c>=n)return iso(d)}d=addD(d,1)}return ''}
function nextBiz(x){let d=addD(parse(x),1);for(let g=0;g<40&&!isBiz(d);g++)d=addD(d,1);return iso(d)}
const stFim=(p,k)=>{const c=(p.cr||{})[k]||{};return fim(c.ini,cDias(c))};
const projEnd=p=>stgOf(p).map(x=>stFim(p,x[0])).filter(Boolean).sort().pop()||'';
function setCr(pid,k,f,v){const p=db.projects.find(x=>x.id===pid);p.cr=p.cr||{};p.cr[k]=p.cr[k]||{};p.cr[k][f]=v;save();render()}
function chain(pid){const p=db.projects.find(x=>x.id===pid),S2=stgOf(p);p.cr=p.cr||{};for(let i=1;i<S2.length;i++){const pf=stFim(p,S2[i-1][0]);if(pf){p.cr[S2[i][0]]=p.cr[S2[i][0]]||{};p.cr[S2[i][0]].ini=nextBiz(pf)}}save();render()}
