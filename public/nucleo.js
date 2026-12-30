// ---------- utilidades
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const p2=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,isot=d=>iso(d)+`T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const day=s=>new Date(s.length>10?s:s+'T00:00'),add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const now=()=>new Date(),today=()=>iso(now());
const nf=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
const dd=(s,o={day:'numeric',month:'short'})=>day(s).toLocaleDateString('pt-BR',o),hm=s=>s.slice(11,16);
const rel=s=>{const n=Math.round((day(today())-day(s.slice(0,10)))/864e5);return n===0?'hoje':n===1?'ontem':n===-1?'amanhã':dd(s)};
const dur=m=>{m=Math.round(m);return m<60?m+' min':Math.floor(m/60)+' h '+(m%60?p2(m%60)+' min':'')};
const mmss=s=>{s=Math.round(s);return s>=3600?`${Math.floor(s/3600)}:${p2(Math.floor(s%3600/60))}:${p2(s%60)}`:`${Math.floor(s/60)}:${p2(s%60)}`};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:0};
const I={trofeu:'<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8"/>',pico:'<path d="M3 20L10 6l4 7 2-3 5 10zM8 10l2 2 2-2"/>',pula:'<path d="M5 5l10 7-10 7z" fill="currentColor"/><path d="M19 5v14"/>',volta:'<path d="M19 5L9 12l10 7z" fill="currentColor"/><path d="M5 5v14"/>',relo:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',ch:'<path d="M6 9l6 6 6-6"/>',grip:'<path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01" stroke-width="3"/>',mais:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.200"/>',share:'<circle cx="18" cy="5" r="2.800"/><circle cx="6" cy="12" r="2.800"/><circle cx="18" cy="19" r="2.800"/><path d="M8.500 10.700l7-4M8.500 13.300l7 4"/>',body:'<circle cx="12" cy="4.500" r="2.200"/><path d="M5 9h14M9 9v5l-1 7M15 9v5l1 7M9 14h6"/>',filt:'<path d="M4 7h16M7 12h10M10 17h4"/>',link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',copy:'<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',dumbbell:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',food:'<path d="M12 7c-5-3-9 1-8 6s4 8 8 7c4 1 7-2 8-7s-3-9-8-6zM12 7c0-2 1-4 3-4"/>',trend:'<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',run:'<circle cx="15" cy="4.500" r="1.800"/><path d="M6 11l4-3 4 2-3 5 4 2v4M11 15l-2 3H5M14 10l2 2h3"/>',walk:'<circle cx="13" cy="4.500" r="1.800"/><path d="M9 12l3-4 2 4 3 1M12 8v6l-3 7M12 14l3 7"/>',bike:'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-7h5l3 7M10 9l3 7H6M15 9l-1-3h3"/>',flame:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-4 1-8z"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M12 8l4 3-1.500 4.500h-5L8 11zM12 8V3M16 11l4.500-1.500M14.500 15.500L17 20M9.500 15.500L7 20M8 11L3.500 9.500"/>',volley:'<circle cx="12" cy="12" r="9"/><path d="M12 12c0-4 2-7 5-7.500M12 12c3 2 7 2 9 0M12 12c-4 1-6 4-6 7M12 12C9 9 5 9 3.500 10.500"/>',waves:'<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',check:'<path d="M5 13l5 5 9-11"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',edit:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',flag:'<path d="M5 21V4h13l-3 4 3 4H5"/>',scale:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a6 6 0 0 1 8 0l-3 3h-2z"/>',upl:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',drop:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const dot=(i,c)=>`<span class="dot" style="--c:var(--${c})">${ic(i)}</span>`;
const LOGO='<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="#2a68e6"/><path d="M6 17h5l3-8 5 14 3-8 1 2h4" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;try{t.hidePopover();t.showPopover()}catch(e){}t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)};

// ---------- estado
const KEY='vidaativa2';
const blank=()=>({user:{nome:'',nasc:'',agua:2500,kcal:2400,prot:150,theme:''},med:[],marcos:[],planos:[],treinos:[],sess:[],ativ:[],agenda:[],ref:[],agua:[],alim:[],live:null,demo:false});
function demo(){const s=blank();s.demo=true;let k=7;const R=()=>(k=(k*16807)%2147483647)/2147483647,T=now(),D=n=>add(T,-n),at=(d,h,m)=>{const x=new Date(d);x.setHours(h,m,0,0);return x};
 s.planos=[{id:'pa',nome:'A: peito e tríceps',dias:[1],it:[['supino',4,8,60],['inclinado',3,10,22],['crucifixo',3,12,14],['pulley',3,12,25],['testa',3,10,20]]},{id:'pb',nome:'B: costas e bíceps',dias:[3],it:[['puxada',4,10,55],['remadacurvada',3,8,50],['remadabaixa',3,12,50],['roscadireta',3,10,25],['roscamartelo',3,12,12]]},{id:'pc',nome:'C: pernas e ombros',dias:[5],it:[['agachamento',4,8,80],['legpress',3,12,160],['flexora',3,12,35],['panturrilha',4,15,60],['desenvolvimento',3,10,18],['elevlateral',3,15,8]]}].map(p=>({...p,it:p.it.map(([ex,s,r,c])=>({ex,s,r,c,d:90}))}));
 for(let n=92;n>=0;n--){const d=D(n),w=d.getDay(),g=1-n/92*.16;
  const pl=s.planos.find(p=>p.dias[0]===w);
  if(pl&&R()>.12){const ini=at(d,7,10+Math.floor(R()*20));if(ini<add(T,0)&&n>0)s.sess.push({id:'s'+n,plan:pl.id,nome:pl.nome,ini:isot(ini),dur:52+Math.floor(R()*18),sets:pl.it.flatMap(i=>Array.from({length:i.s},(_,j)=>({ex:i.ex,kg:Math.max(2,Math.round(i.c*g/(i.c>20?2.5:1))*(i.c>20?2.5:1)),reps:i.r-(j===i.s-1&&R()>.5?1:0)})))})}
  const A=(mod,h,m,x)=>{const ini=at(d,h,m);if(n>0)s.ativ.push({id:mod+n,mod,ini:isot(ini),dist:0,esf:6,nota:'',m:{},src:'manual',...x})};
  const pace=6.35-(92-n)*.0085+R()*.15;
  if(w===2&&R()>.15){const k=+(4+(92-n)/60+R()).toFixed(1);A('corrida',18,20,{dist:k,dur:+(k*pace).toFixed(1),m:{fc:148+Math.floor(R()*10),elev:20+Math.floor(R()*20)}})}
  if(w===6&&R()>.2){const k=+(5.5+(92-n)/26+R()*.8).toFixed(1);A('corrida',6,30,{dist:k,dur:+(k*(pace+.2)).toFixed(1),esf:7,m:{fc:152+Math.floor(R()*8),elev:35+Math.floor(R()*30)}})}
  if(w===4&&n%14<7)A('futebol',20,0,{dur:70,esf:8,m:{tipo:'Society',gols:Math.floor(R()*3)}});
  if(w===4&&n%14>=7)A('volei',19,30,{dur:80,esf:6,m:{sets:4}});
  if(w===0&&n%21<7)A('ciclismo',7,0,{dist:+(22+R()*10).toFixed(1),dur:75,m:{elev:120}});
  if(w===0&&n%21>=14)A('crossfit',9,0,{dur:45,esf:9,m:{wod:'Cindy',rounds:11+Math.floor(R()*4)}});
  if(n%7===3){const q=n/92;s.med.push({id:'w'+n,tipo:'peso',val:+(78.4+q*3.6+(R()-.5)*.6).toFixed(1),dt:isot(at(d,6,40)),src:'manual',nota:''})}
  if(n%28===3){const q=n/92;for(const[t,v]of Object.entries({cintura:84+q*4,abdomen:88+q*4,torax:101-q*1.5,bracoD:36-q*1.2,bracoE:35.6-q*1.2,coxaD:57-q,quadril:98+q}))s.med.push({id:t+n,tipo:t,val:+v.toFixed(1),dt:isot(at(d,6,45)),src:'manual',nota:''})}}
 s.med.push({id:'alt',tipo:'altura',val:176,dt:isot(at(D(92),6,40)),src:'manual',nota:''});
 s.marcos=[{id:'m1',tipo:'dist',alvo:3},{id:'m2',tipo:'dist',alvo:5},{id:'m3',tipo:'dist',alvo:10},{id:'m4',tipo:'carga',ex:'supino',alvo:70},{id:'m5',tipo:'freq',alvo:16},{id:'m6',tipo:'peso',alvo:76}].map(m=>({...m,ini:isot(D(92)),prazo:m.id==='m6'?iso(D(-60)):''}));
 s.agenda=[{id:'ag1',mod:'corrida',dt:isot(at(D(-1),18,20)),nota:'Rodagem leve de 5 km'}];
 s.ref=[['Café da manhã',[['Aveia em flocos',40],['Iogurte natural',170],['Banana-prata',90]]],['Almoço',[['Arroz branco cozido',150],['Feijão carioca cozido',120],['Peito de frango grelhado',150],['Tomate',80]]]].map(([ref,it],i)=>({id:'r'+i,ref,dt:today(),it:it.map(([f,q])=>({f,q}))}));
 s.agua=[{id:'ag',dt:today(),ml:750}];s.planos.forEach(p=>p.it=p.it.map(i=>({ex:i.ex})));s.treinos=[{id:'ta',nome:'Hipertrofia ABC',fichas:['pa','pb','pc']}];s.ok=1;return s}
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S=S&&S.user?{...blank(),...S}:blank();
const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const save=()=>{saveLocal();Conta.mudou()};
const theme=()=>{if(S.user.theme)document.documentElement.dataset.theme=S.user.theme};theme();

// ---------- consultas
// um treino reúne fichas pelo id; a mesma ficha pode estar em mais de um
const fichasDe=t=>t.fichas.map(id=>S.planos.find(p=>p.id===id)).filter(Boolean);
const last=t=>S.med.filter(m=>m.tipo===t).sort((a,b)=>a.dt<b.dt?1:-1)[0];
const all=()=>[...S.sess.map(s=>({...s,mod:s.cal?'calistenia':'musculacao',ses:1})),...S.ativ].sort((a,b)=>a.ini<b.ini?1:-1);
const vol=s=>s.sets.reduce((a,x)=>a+(x.t==='aq'?0:x.kg*x.reps*(x.l?2:1)),0);
const TIPO={'':'Normal',aq:'Aquecimento',bi:'Bi-set',drop:'Drop set',rp:'Rest-pause',falha:'Até a falha',neg:'Negativa'};
const nomeG=n=>n===2?'Bi-set':n===3?'Tri-set':'Circuito';
// junta em grupos os exercícios ligados por bi (bi-set, tri-set, circuito)
const grupos=it=>{const g=[];it.forEach((x,i)=>i&&it[i-1].bi?g.at(-1).push(i):g.push([i]));return g};
function mover(a,f,t){if(f===t)return;const lo=Math.min(f,t),hi=Math.max(f,t);if(a.slice(lo,hi).every(x=>x.bi)){const b=a.map(x=>x.bi);a.splice(t,0,...a.splice(f,1));a.forEach((x,i)=>x.bi=b[i])}else{if(!a[f].bi&&a[f-1]?.bi)a[f-1].bi=0;const[x]=a.splice(f,1);x.bi=0;a.splice(t,0,x);if(a[t-1]?.bi)x.bi=1}if(a.length)a.at(-1).bi=0}
const tirar=(a,k)=>{if(!a[k].bi&&a[k-1]?.bi)a[k-1].bi=0;a.splice(k,1)};
const porNome=(a,b)=>EX[a].n.localeCompare(EX[b].n,'pt-BR',{numeric:true});
const since=n=>iso(add(now(),-n+1));
const planned=(d)=>{const D0=iso(d);if(D0<today())return[];const a=S.agenda.filter(x=>x.dt.slice(0,10)===D0).map(x=>({...x,ag:1,n:x.nota||MOD[x.mod].n}));for(const p of S.planos)if(p.dias.includes(d.getDay())&&!S.sess.some(s=>s.plan===p.id&&s.ini.slice(0,10)===D0))a.push({id:p.id,mod:ehCal(p.it.map(x=>x.ex))?'calistenia':'musculacao',dt:D0,n:p.nome,pl:p});return a};
const next=()=>{for(let i=0;i<14;i++){const p=planned(add(now(),i)).find(x=>x.pl&&x.pl.it.length);if(p)return p}const p=S.planos.find(p=>p.it.length);return p&&{pl:p,dt:today(),n:p.nome}};
const rolesOf=ids=>{const r={};for(const id of ids){EX[id].s.forEach(m=>r[m]=r[m]||2);EX[id].p.forEach(m=>r[m]=1)}return r};
const best=ex=>{let b=null;for(const s of S.sess)for(const x of s.sets)if(x.ex===ex&&(!b||x.kg>b.kg||(x.kg===b.kg&&x.reps>b.reps)))b={...x,dt:s.ini};return b};
const lastOf=ex=>{const s=[...S.sess].sort((a,b)=>a.ini<b.ini?1:-1).find(s=>s.sets.some(x=>x.ex===ex));return s&&s.sets.filter(x=>x.ex===ex)};
function marco(m){const runs=S.ativ.filter(a=>a.mod==='corrida'&&a.dist).sort((a,b)=>a.ini<b.ini?-1:1);
 if(m.tipo==='dist'){const hit=runs.find(r=>r.dist>=m.alvo),mx=Math.max(0,...runs.map(r=>r.dist)),ok=runs.filter(r=>r.dist>=m.alvo),bt=ok.length?Math.min(...ok.map(r=>r.dur/r.dist)):0;return{t:`Corrida de ${nf(m.alvo)} km`,ic:'run',c:'green',p:Math.min(1,mx/m.alvo),hit:hit&&hit.ini,v:hit?`Melhor ritmo ${mmss(bt*60)}/km, cerca de ${mmss(bt*60*m.alvo)} nos ${nf(m.alvo)} km (estimado)`:`Maior corrida até agora: ${nf(mx)} km`}}
 if(m.tipo==='carga'){const b=best(m.ex),k=b?b.kg:0,s=[...S.sess].sort((a,b)=>a.ini<b.ini?-1:1).find(s=>s.sets.some(x=>x.ex===m.ex&&x.kg>=m.alvo));return{t:`${EX[m.ex].n}: ${nf(m.alvo)} kg`,ic:'dumbbell',c:'blue',p:Math.min(1,k/m.alvo),hit:s&&s.ini,v:k?`Maior carga registrada: ${nf(k)} kg`:'Ainda sem registro deste exercício'}}
 if(m.tipo==='freq'){const n=all().filter(a=>a.ini>=since(30)).length;return{t:`${m.alvo} atividades em 30 dias`,ic:'flame',c:'amber',p:Math.min(1,n/m.alvo),hit:n>=m.alvo&&today(),v:`${n} nos últimos 30 dias`}}
 const c=last('peso'),i=S.med.filter(x=>x.tipo==='peso').sort((a,b)=>a.dt<b.dt?-1:1)[0],v=c?c.val:0,s0=i?i.val:v,p=s0===m.alvo?1:Math.max(0,Math.min(1,(s0-v)/(s0-m.alvo)));return{t:`Chegar a ${nf(m.alvo)} kg`,ic:'scale',c:'teal',p,hit:p>=1&&c&&c.dt,v:c?`Peso atual ${nf(v)} kg, começou em ${nf(s0)} kg`:'Registre seu peso para acompanhar'}}
const evName=a=>a.ses?a.nome:a.mod==='outra'&&a.m.nome?a.m.nome:MOD[a.mod].n;
const evSum=a=>[a.dist?nf(a.dist)+' km':'',dur(a.dur),a.ses?(n=>n+(n===1?' série':' séries'))(a.sets.length):a.dist&&(a.mod==='corrida'||a.mod==='caminhada')?mmss(a.dur/a.dist*60)+'/km':a.dist?nf(a.dist/(a.dur/60))+' km/h':''].filter(Boolean).join(' · ');
const evRow=a=>`<button data-a="ver" data-id="${esc(a.id)}">${dot(MOD[a.mod].i,MOD[a.mod].c)}<span class="g"><b>${esc(evName(a))}</b><br><small class="num">${evSum(a)}${a.src&&a.src!=='manual'?' · importado':''}</small></span><small>${rel(a.ini)}</small></button>`;

// ---------- gráficos
const charts=new Map(),ro=new ResizeObserver(es=>es.forEach(e=>{const c=charts.get(e.target);c&&c(e.target)}));let cn=0;const pend={};
function chart(type,data,unit,o={}){const id='ch'+(++cn);if(!data.length)return`<div class="empty">Sem registros neste período.</div>`;
 pend[id]=el=>{const W=el.clientWidth,H=o.h||220,vs=data.map(d=>d.y);if(!W)return;let mx=Math.max(...vs),mn=type==='bar'?0:Math.min(...vs);if(type!=='bar'){const pad=Math.max((mx-mn)*.25,mx*.01,.5);mx+=pad;mn=Math.max(0,mn-pad)}if(mx===mn)mx=mn+1;
  const st=[1,2,2.5,5,10].map(k=>k*Math.pow(10,Math.floor(Math.log10((mx-mn)/3)))).find(k=>(mx-mn)/k<=4),lo=Math.floor(mn/st)*st,hi=Math.ceil(mx/st)*st,L=46,B=26,x=i=>type==='bar'?L+(i+.5)*(W-L)/data.length:data.length<2?(L+W)/2:L+8+(W-L-24)*((o.time?day(data[i].x)-day(data[0].x):i)/(o.time?day(data.at(-1).x)-day(data[0].x)||1:data.length-1)),y=v=>8+(H-B-8)*(1-(v-lo)/(hi-lo));
  let h='';for(let v=lo;v<=hi+1e-9;v+=st)h+=`<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${nf(v,2)}</text>`;
  const c=`var(--${o.c||'blue'})`,lab=i=>o.lab?o.lab(data[i]):dd(data[i].x);
  if(type==='bar'){const bw=Math.min(38,(W-L)/data.length*.66);h+=data.map((d,i)=>`<rect x="${x(i)-bw/2}" y="${y(d.y)}" width="${bw}" height="${Math.max(0,y(lo)-y(d.y))}" rx="4" fill="${c}"/>`).join('')}
  else{const pts=data.map((d,i)=>`${x(i)},${y(d.y)}`);h+=`<path d="M${x(0)},${y(lo)}L${pts.join('L')}L${x(data.length-1)},${y(lo)}z" fill="${c}" opacity=".1"/><path d="M${pts.join('L')}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round"/>`+(data.length<40?data.map((d,i)=>`<circle cx="${x(i)}" cy="${y(d.y)}" r="3.500" fill="${c}"/>`).join(''):'')}
  const n=Math.max(1,Math.min(data.length,Math.floor((W-L)/74))),ix=[...new Set(Array.from({length:n},(_,i)=>n===1?data.length-1:Math.round(i*(data.length-1)/(n-1))))];let px=-99;for(const i of ix){if(x(i)-px<62)continue;px=x(i);h+=`<text x="${Math.min(W-20,Math.max(L+14,x(i)))}" y="${H-6}" text-anchor="middle">${lab(i)}</text>`}
  h+=`<line class="cur" y1="8" y2="${H-B}" stroke="var(--mut)" stroke-dasharray="3 3" opacity="0"/>`;el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.style.height=H+'px';el.innerHTML=h;
  const tip=el.nextElementSibling;el.onpointermove=e=>{const r=el.getBoundingClientRect(),mxx=e.clientX-r.left;let b=0;data.forEach((_,i)=>{if(Math.abs(x(i)-mxx)<Math.abs(x(b)-mxx))b=i});tip.textContent=`${lab(b)}: ${o.fmt?o.fmt(data[b].y):nf(data[b].y)+' '+unit}`;tip.style.left=Math.min(W-70,Math.max(70,x(b)))+'px';tip.style.top=Math.max(34,y(data[b].y))+'px';tip.style.opacity=1;const l=$('.cur',el);l.setAttribute('x1',x(b));l.setAttribute('x2',x(b));l.setAttribute('opacity',1)};el.onpointerleave=()=>{tip.style.opacity=0;$('.cur',el).setAttribute('opacity',0)}};
 return`<div class="wrapc"><svg class="chart" id="${id}" role="img" aria-label="${esc(o.al||'Gráfico')} em ${esc(unit)}, de ${nf(data[0].y)} a ${nf(data.at(-1).y)}"></svg><div class="tip"></div></div>`}
const mount=()=>{for(const el of charts.keys())if(!el.isConnected){ro.unobserve(el);charts.delete(el)}for(const id in pend){const el=document.getElementById(id);if(el){charts.set(el,pend[id]);ro.observe(el)}delete pend[id]}scan()};
const PER=[[7,'7 dias'],[30,'30 dias'],[90,'90 dias'],[180,'6 meses'],[365,'1 ano']];
const perTabs=(v,k)=>`<div class="tabs" role="group" aria-label="Período">${PER.map(([n,l])=>`<button data-a="set" data-k="${k}" data-v="${n}" aria-pressed="${v==n}">${l}</button>`).join('')}</div>`;

// ---------- demonstrações 3D
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const vis=new Set(),io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target;if(e.isIntersecting)vis.add(c);else{vis.delete(c);if(!c.classList.contains('play')&&c._v){c.width=c.height=1;c._v.done=0}}}),{rootMargin:'240px'});
// o: play = palco principal, anim = repete sozinho, r = músculos pintados, az = giro, cl = classe
const cv=(ex,o={})=>`<canvas class="${o.play?'play ':''}${o.cl||''}" data-ex="${ex}" ${o.anim?'data-anim':''} ${o.r?`data-r='${JSON.stringify(o.r)}'`:''} ${o.az?`data-az="${o.az}"`:''} role="img" aria-label="${ex==='mapa'?'Modelo anatômico':'Demonstração: '+esc(EX[ex].n)}"></canvas>`;
const corpo2=(r,cl)=>cv('mapa',{r,cl})+cv('mapa',{r,cl,az:180});
const rigOk=()=>!!(window.Rig&&Rig.ok);
function scan(){for(const c of vis)if(!c.isConnected)vis.delete(c);$$('canvas[data-ex]').forEach(c=>{if(!rigOk()){if(!c._no){c._no=1;c.classList.add('sem3d');if(c.classList.contains('play'))c.insertAdjacentHTML('afterend','<p class="av3d">A demonstração 3D precisa de WebGL, que está desligado neste navegador. Ative a aceleração de hardware ou use outro navegador.</p>')}}else if(!c._v){c._v={done:0};io.observe(c)}});const p=player();if(p){plInit(p.dataset.ex);p._k='';const b=p.parentNode.querySelector('[data-a=tocar]');if(b)b.innerHTML=ic(PL.on?'pause':'play')}}
const ez=x=>x*x*(3-2*x),CY=4.2;
const phase=s=>{const u=(s%CY)/CY;return u<.34?ez(u/.34):u<.42?1:u<.90?1-ez((u-.42)/.48):0};
const PL={ex:'',on:true,s:0,sp:1,az:0,el:0,taz:0,tel:0,scrub:0};
const ANG={frente:[0,8],lado:[90,8],costas:[180,10],cima:[null,78]};
function plInit(ex,sempre){if(!rigOk()||(PL.ex===ex&&!sempre))return;const[a,e]=Rig.cam(ex);Object.assign(PL,{ex,on:!calm.matches,s:0,sp:1,az:a,el:e,taz:a,tel:e,scrub:0})}
const palco=(ex,sempre)=>{plInit(ex,sempre);return`<div class="st">${cv(ex,{play:1})}<div class="ang" role="group" aria-label="Ângulo da câmera">${[['frente','Frente'],['lado','Lado'],['costas','Costas'],['cima','De cima']].map(([v,l])=>`<button type="button" data-a="ang" data-v="${v}">${l}</button>`).join('')}</div><div class="pl"><button type="button" data-a="tocar" aria-label="Tocar ou pausar">${ic(PL.on?'pause':'play')}</button><input type="range" class="scrub" min="0" max="100" value="0" aria-label="Posição do movimento"><button type="button" data-a="vel" aria-label="Velocidade">${nf(PL.sp,2)}×</button></div></div>`};
const player=()=>$('.play',$('#dlg').open?$('#dlg'):document);
let q=[],lt=performance.now(),avg=8;
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-lt)/1000);lt=t;if(!rigOk()||document.hidden)return;const aberto=$('#dlg').open,main=player();
 const one=(c,T,cam)=>{const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const r=Math.min(devicePixelRatio||1,cam?2:1.6),W=Math.round(w*r),H=Math.round(h*r);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const ex=c.dataset.ex,t0=performance.now();Rig.draw(c,{ex,t:T,roles:c.dataset.r?JSON.parse(c.dataset.r):rolesOf([ex]),az:+(c.dataset.az||0),cam});avg=avg*.9+(performance.now()-t0)*.1;c._v&&(c._v.done=1)};
 if(main){if(PL.on)PL.s+=dt*PL.sp;const k=calm.matches?1:Math.min(1,dt*9);PL.az+=(PL.taz-PL.az)*k;PL.el+=(PL.tel-PL.el)*k;const T=PL.on?phase(PL.s):PL.scrub,key=[T.toFixed(4),PL.az.toFixed(2),PL.el.toFixed(2),main.clientWidth,main.clientHeight,main.dataset.ex].join();if(key!==main._k){main._k=key;one(main,T,[PL.az,PL.el]);if(PL.on)main.parentNode.querySelector('.scrub').value=T*100}}
 const v=[...vis].filter(c=>c!==main&&c.isConnected&&!c.classList.contains('play')&&(!aberto||c.closest('dialog'))),b0=performance.now();
 for(const c of v)if(!c._v.done||c._v.w!==c.clientWidth||c._v.k!==(c.dataset.r||'')){c._v.w=c.clientWidth;c._v.k=c.dataset.r||'';one(c,'anim'in c.dataset?0:.5);if(performance.now()-b0>14)return}
 if(calm.matches)return;const an=v.filter(c=>'anim'in c.dataset&&(avg<28||c.matches(':hover,button:hover canvas')));q=q.filter(c=>an.includes(c));for(const c of an)if(!q.includes(c))q.push(c);
 let n=0;while(n<q.length&&(n===0||performance.now()-b0<9)){const c=q.shift();q.push(c);one(c,phase(t/1000));n++}}
requestAnimationFrame(frame);

// ---------- janelas empilhadas: abrir por cima e voltar para a anterior
const dl=$('#dlg');let pilha=[];
const pintar=(y=0)=>{const p=pilha.at(-1);dl.className=p.wide?'wide':'';dl.innerHTML=p.fn();if(!dl.open)dl.showModal();dl.scrollTop=y;mount()};
function show(fn,wide,troca){if(!dl.open)pilha=[];else if(pilha.length){pilha.at(-1).y=dl.scrollTop;if(troca)pilha.pop()}pilha.push({fn,wide});pintar()}
const voltar=()=>{pilha.pop();pilha.length?pintar(pilha.at(-1).y):dl.close()};
const fechar=()=>{pilha=[];if(dl.open)dl.close()};
const hd=(t,x='')=>`<div class="hd">${pilha.length>1?`<button type="button" class="ib" data-a="voltar" aria-label="Voltar">${ic('l')}</button>`:''}<h2 class="g">${t}</h2>${x}<button type="button" class="ib" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div>`;
dl.addEventListener('cancel',e=>{e.preventDefault();voltar()});
dl.addEventListener('close',()=>{if(dl.open)return;pilha=[];dl.innerHTML='';mount()});
dl.addEventListener('click',e=>{if(e.target===dl)fechar()});
