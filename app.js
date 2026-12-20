const $=s=>document.querySelector(s);
const ORDER=["Non-reasoning","Low","Medium","High","Xhigh","Max","Default"];
const AB={Low:"L",Medium:"M",High:"H",Xhigh:"X",Max:"Max","Non-reasoning":"N",Default:""};
const DEF=new Set(["Medium","High","Xhigh","Max","Default"]);
let D=[],multi=[],LV=[];const state={plan:0,xs:'log',lines:true,lbl:false,lv:new Set(),m:new Set()};
const col=n=>{const i=multi.findIndex(d=>d.name===n);return i<0?'var(--gray)':`hsl(${(i*137.5)%360} 62% 52%)`};
function sync(){document.querySelectorAll('[data-m]').forEach(e=>e.checked=state.m.has(e.dataset.m));document.querySelectorAll('[data-l]').forEach(e=>e.checked=state.lv.has(e.dataset.l))}
document.addEventListener('change',e=>{const t=e.target;
 if(t.name==='plan')state.plan=+t.value;else if(t.name==='xs')state.xs=t.value;
 else if(t.id==='lines')state.lines=t.checked;else if(t.id==='lbl')state.lbl=t.checked;
 else if(t.dataset.l)t.checked?state.lv.add(t.dataset.l):state.lv.delete(t.dataset.l);
 else if(t.dataset.m)t.checked?state.m.add(t.dataset.m):state.m.delete(t.dataset.m);
 draw()});
$('#all').onclick=()=>{state.m=new Set(D.map(d=>d.name));sync();draw()};
$('#none').onclick=()=>{state.m=new Set();sync();draw()};
$('#multi').onclick=()=>{state.m=new Set(multi.map(d=>d.name));sync();draw()};
const tip=$('#tip');
function draw(){
 const W=960,H=560,L=56,R=90,T=14,B=48;
 const rows=[];D.forEach(d=>{if(!state.m.has(d.name))return;const pts=d.points.map(([l,ii,c,seen])=>({n:d.name,l,ii,seen,t:d.limits[state.plan]/c})).filter(p=>state.lv.has(p.l));if(pts.length)rows.push({d,pts})});
 const all=rows.flatMap(r=>r.pts);
 if(!all.length){$('#c').innerHTML=`<text x="480" y="280" text-anchor="middle">Nothing selected</text>`;$('#tb').innerHTML='';return}
 const tmax=Math.max(...all.map(p=>p.t)),tmin=Math.min(...all.map(p=>p.t));
 const y0=Math.floor(Math.min(...all.map(p=>p.ii))/5)*5-5,y1=Math.ceil(Math.max(...all.map(p=>p.ii))/5)*5+5;
 const log=state.xs==='log',x0=log?tmax*1.4:tmax*1.05,x1=log?tmin/1.4:0;
 const X=v=>L+(log?Math.log(x0/v)/Math.log(x0/x1):(x0-v)/(x0-x1))*(W-L-R),Y=v=>H-B-(v-y0)/(y1-y0)*(H-T-B);
 let s='';
 const ticks=log?[...Array(8)].flatMap((_,i)=>[1,2,5].map(m=>m*10**(i-1))).filter(v=>v<=x0&&v>=x1):(()=>{const st=10**Math.floor(Math.log10(x0/5));return [...Array(Math.ceil(x0/st)+1)].map((_,i)=>i*st)})();
 const major=log?ticks.filter(v=>String(v)[0]==='1'):ticks;
 ticks.forEach(v=>{s+=`<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H-B}" stroke="var(--grid)" ${major.includes(v)?'':'opacity=".4"'}/>`;if(major.includes(v))s+=`<text x="${X(v)}" y="${H-B+14}" text-anchor="middle">${v}</text>`});
 for(let v=Math.ceil(y0/5)*5;v<=y1;v+=5)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${L-8}" y="${Y(v)+3}" text-anchor="end">${v}</text>`;
 s+=`<text x="${(L+W-R)/2}" y="${H-10}" text-anchor="middle">Tasks per month (descending${log?', log':''}) →</text><text transform="translate(14 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle">Intelligence Index ↑</text>`;
 const tips=[];
const dots=[],names=[],lvls=[];
 rows.forEach(({d,pts})=>{const c=col(d.name);pts.sort((a,b)=>b.t-a.t);
  if(d.multi&&state.lines)pts.slice(1).forEach((q,i)=>{const p=pts[i];s+=`<line x1="${X(p.t)}" y1="${Y(p.ii)}" x2="${X(q.t)}" y2="${Y(q.ii)}" stroke="${c}" stroke-width="2"${p.seen||q.seen?' stroke-dasharray="2 4" stroke-linecap="round" opacity=".7"':''}/>`});
  pts.forEach(p=>{tips.push(`${p.n}${p.l==='Default'?'':' ('+p.l+')'}: ~${p.t<10?p.t.toFixed(1):Math.round(p.t)} tasks/mo, index ${p.ii}${p.seen?' (last seen '+p.seen.slice(0,10)+')':''}`);dots.push([X(p.t),Y(p.ii)]);
   s+=`<g data-t="${tips.length-1}">`+(p.seen?`<circle cx="${X(p.t)}" cy="${Y(p.ii)}" r="${d.multi?5:4.5}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="2 2"/>`:d.multi?`<circle cx="${X(p.t)}" cy="${Y(p.ii)}" r="5" fill="${c}" stroke="var(--ring)" stroke-width="2"/>`:`<circle cx="${X(p.t)}" cy="${Y(p.ii)}" r="4.5" fill="none" stroke="${c}" stroke-width="2"/>`)
   +`<circle cx="${X(p.t)}" cy="${Y(p.ii)}" r="11" fill="transparent"/></g>`;
   if(d.multi&&state.lbl&&AB[p.l])lvls.push({x:X(p.t),y:Y(p.ii),t:AB[p.l],cls:'lv',w:AB[p.l].length*5.2+2,h:10,c:'var(--ink2)'})});
  const e=pts[pts.length-1];names.push({x:X(e.t),y:Y(e.ii),t:d.name,cls:d.multi?'f':'',w:d.name.length*(d.multi?6.3:5.4)+2,h:13,c:d.multi?'var(--ink)':'var(--gray)',m:d.multi})});
 // greedy label placement: try spots at growing distance around each dot, avoid other labels and dots; add a leader line when far
 const placed=[],hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
 const ANG=[0,180,-35,35,-145,145,-70,70,-110,110,-90,90].map(g=>g*Math.PI/180);
 let lab='',lead='';
 [...names.sort((p,q)=>(q.m?1:0)-(p.m?1:0)),...lvls].forEach(l=>{
  let best=null;
  for(const r of l.cls==='lv'?[8,14]:[9,20,34,52,76,104,140]){for(const g of ANG){
   const cx=l.x+Math.cos(g)*(r+l.w/2*Math.abs(Math.cos(g))),cy=l.y+Math.sin(g)*(r+l.h/2*Math.abs(Math.sin(g)));
   const b=[cx-l.w/2,cy-l.h/2,cx+l.w/2,cy+l.h/2];
   let bad=b[0]<L-4||b[2]>W-4||b[1]<T||b[3]>H-B+2;
   for(const q of placed)if(!bad&&hit(b,q))bad=true;
   for(const [dx,dy] of dots)if(!bad&&hit(b,[dx-7,dy-7,dx+7,dy+7]))bad=true;
   if(!bad){best={b,cx,cy,r};break}}
   if(best)break}
  if(!best){const cx=l.x+9+l.w/2,cy=l.y;best={b:[cx-l.w/2,cy-l.h/2,cx+l.w/2,cy+l.h/2],cx,cy,r:9}}
  placed.push(best.b);
  if(best.r>(l.cls==='lv'?8:9)){const lx=Math.max(best.b[0],Math.min(l.x,best.b[2])),ly=Math.max(best.b[1],Math.min(l.y,best.b[3]));lead+=`<line x1="${l.x}" y1="${l.y}" x2="${lx}" y2="${ly}" stroke="${l.c}" stroke-width=".7" opacity=".6"/>`}
  lab+=`<text class="${l.cls}" x="${best.cx}" y="${best.cy+3.5}" text-anchor="middle" style="fill:${l.c}">${l.t}</text>`});
 s+=lead+lab;
 $('#c').innerHTML=s;
 $('#c').querySelectorAll('g[data-t]').forEach(g=>{g.onmousemove=e=>{tip.style.display='block';tip.style.left=Math.min(e.clientX+12,innerWidth-260)+'px';tip.style.top=e.clientY+12+'px';tip.textContent=tips[g.dataset.t]};g.onmouseleave=()=>tip.style.display='none'});
 $('#tb').innerHTML='<tr><th>Model</th><th>Level</th><th>Index</th><th>$/task</th><th>Tasks/mo</th></tr>'+all.sort((a,b)=>b.t-a.t).map(p=>`<tr><td>${p.n}</td><td>${p.l}${p.seen?` (last seen ${p.seen.slice(0,10)})`:''}</td><td>${p.ii}</td><td>${(D.find(d=>d.name===p.n).limits[state.plan]/p.t).toFixed(3)}</td><td>${p.t.toFixed(1)}</td></tr>`).join('');
}
async function init(){
 try{const r=await fetch('data.json?'+Date.now());if(!r.ok)throw new Error(r.status);const j=await r.json();
  D=j.models;D.forEach(d=>d.multi=d.points.length>1);multi=D.filter(d=>d.multi);
  LV=ORDER.filter(l=>D.some(d=>d.points.some(p=>p[0]===l)));state.lv=new Set(LV.filter(l=>DEF.has(l)));state.m=new Set(D.map(d=>d.name));
  $('#levels').insertAdjacentHTML('beforeend',LV.map(l=>`<label><input type="checkbox" data-l="${l}" ${DEF.has(l)?'checked':''}>${l==='Default'?'Single-level models':l}</label>`).join(''));
  $('#models').insertAdjacentHTML('beforeend',D.map(d=>`<label><i style="background:${col(d.name)}"></i><input type="checkbox" data-m="${d.name}" checked>${d.name}</label>`).join(''));
  $('#upd').textContent='Data refreshed '+new Date(j.updated).toLocaleString()+(j.unmatched?.length?` · dotted points are the last Artificial Analysis figures, which it no longer publishes · omitted (never had a figure): ${j.unmatched.join(', ')}`:'');
  draw();
 }catch(e){$('#c').outerHTML=`<p class="s">Could not load data.json (${e.message}).</p>`}
}
init();
