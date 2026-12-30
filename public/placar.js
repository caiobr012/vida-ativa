// Contas do PumpGame, feitas a partir do que o servidor manda. Todo mundo vê o mesmo resultado.
// Semana de segunda a domingo; datas em texto AAAA-MM-DD.
const Placar=(()=>{
const mais=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*864e5).toISOString().slice(0,10);
const seg=d=>mais(d,-((new Date(d+'T00:00Z').getUTCDay()+6)%7));
const DIAS=5; // dias que contam por rodada
const max=(a,b)=>a>b?a:b;
// melhor treino de cada dia, até 5 dias; mod limita a uma modalidade
const dias=(L,u,sem,mod,desde=sem)=>{const d={},f=mais(sem,6);for(const x of L.feitos)if(x.u===u&&x.d>=desde&&x.d>=sem&&x.d<=f&&(!mod||x.m===mod))d[x.d]=Math.max(d[x.d]||0,x.p);return Object.entries(d).sort((a,b)=>b[1]-a[1]).slice(0,DIAS)};
const atleta=(...a)=>dias(...a).reduce((s,x)=>s+x[1],0);
// o time vale até ser trocado; na estreia só conta a partir de "desde"
const escala=(L,u,sem)=>{const e=L.esc.filter(x=>x.u===u&&x.semana<=sem).at(-1);return e&&{...e.time,desde:e.semana===sem?e.desde:sem}};
function time(L,u,sem){const e=escala(L,u,sem);if(!e)return null;const p=x=>atleta(L,x.u,sem,x.m,max(e.desde,sem));
 const t=e.t.map((x,i)=>({...x,cap:i===e.cap,pts:p(x)*(i===e.cap?2:1)})),r=e.r&&{...e.r,pts:p(e.r)};
 // reserva de luxo: entra no lugar do pior titular se tiver feito mais pontos que ele
 const pior=t.reduce((a,x,i)=>x.pts<t[a].pts||(x.pts===t[a].pts&&t[a].cap)?i:a,0);if(r&&r.pts>t[pior].pts){t[pior].saiu=1;r.entrou=1}
 return{t,r,desde:e.desde,total:t.reduce((s,x)=>s+(x.saiu?0:x.pts),0)+(r?.entrou?r.pts:0)}}
const semanas=L=>{const o=[];const ate=L.liga.fim&&L.liga.fim<L.liga.hoje?seg(L.liga.fim):L.liga.seg;for(let s=seg(L.liga.inicio);s<=ate;s=mais(s,7))o.push(s);return o};
// ranking de atletas ou de times, de uma rodada (sem) ou geral (sem vazio); empate divide a posição
function ranking(L,tipo,sem){const S=sem?[sem]:semanas(L),l=L.membros.map(m=>({m,p:S.reduce((s,w)=>s+(tipo==='times'?time(L,m.id,w)?.total||0:atleta(L,m.id,w)),0)})).sort((a,b)=>b.p-a.p||a.m.nome.localeCompare(b.m.nome));l.forEach((x,i)=>x.pos=i&&l[i-1].p===x.p?l[i-1].pos:i+1);return l}
const media=(L,u,mod)=>{const S=semanas(L).slice(-4);return S.reduce((s,w)=>s+atleta(L,u,w,mod),0)/(S.length||1)};
const titulares=L=>Math.min(3,L.membros.length-1);
return{mais,seg,dias,atleta,escala,time,semanas,ranking,media,titulares,DIAS}})();
if(typeof module!=='undefined')module.exports=Placar;
