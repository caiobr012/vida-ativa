// Timer do treino: série, intervalo, próxima série, próximo exercício.
// O relógio é calculado pela hora do aparelho, então continua certo mesmo se o navegador atrasar a página.
// Com a tela bloqueada quem conduz é um áudio quase mudo do tamanho exato da fase, com os bipes já gravados nele:
// é isso que mantém a página viva e mostra os controles do sistema (anterior, pausar, próximo).
const TMD={n:3,d:60,s:0}; // séries, intervalo (s), tempo da série (0 = livre)
const segT=d=>d<60?d+' s':d%60?mmss(d)+' min':d/60+' min';
const Timer=(()=>{
const cfg=(x,c)=>x[c]??S.live.tm?.[c]??TMD[c],SOM=()=>S.user.som||'';
const onde=()=>{const L=S.live,t=L&&L.t;if(!t)return null;const k=L.it.findIndex(x=>x.u===t.u);if(k<0)return null;const G=grupos(L.it),g=G.findIndex(a=>a.includes(k)),x0=L.it[G[g][0]];return{L,t,k,G,g,gr:G[g],x:L.it[k],x0,n:Math.max(cfg(x0,'n'),t.r+1)}};
const destino=o=>{if(o.t.r+1<o.n)return{k:o.gr[0],r:o.t.r+1};const h=o.G.slice(o.g+1).find(a=>(o.L.it[a[0]].ft||0)<cfg(o.L.it[a[0]],'n'));return h?{k:h[0],r:o.L.it[h[0]].ft||0}:null};
const resta=t=>t.d?Math.max(0,t.a0+t.d-elapsed()):null;

// ---------- séries: a linha nova já vem com os números da anterior (ou do último treino) e só conta quando a série termina
function prepara(k){const x=S.live.it[k],u=x.sets.at(-1);if(u.man){delete u.man;return}if(u.auto)return;
 if(!(u.reps>0)&&!u.feito){const a=x.sets.length===1&&lastOf(x.ex)?.find(s=>s.t!=='aq');if(a&&u.kg===''&&u.reps==='')Object.assign(u,{kg:a.kg,reps:a.reps,auto:1});return}
 const b=x.sets.filter(s=>s.t!=='drop').at(-1)||u;x.sets.push({kg:b.kg,reps:b.reps,t:'',...(b.reps>0?{auto:1}:{})})}
const semPendente=x=>{if(x.sets.length>1&&x.sets.at(-1).auto)x.sets.pop()};
function conclui(o){const x=o.x;x.ft=o.t.r+1;const u=x.sets.filter(s=>!s.man).at(-1);if(u){u.feito=1;const b=best(x.ex);if(u.reps>0&&b&&num(u.kg)>b.kg)toast(`Novo recorde em ${EX[x.ex].n}: ${nf(u.kg)} kg`)}x.sets.forEach(s=>{if(!s.man)delete s.auto})}
const fase=(k,r,f,a0,d)=>{const L=S.live,x=L.it[k];L.t={u:x.u,r,f,a0,d:f==='serie'?cfg(x,'s'):d||0};if(f==='serie')prepara(k)};

// ---------- passos
function segue(a0){const o=onde();if(!o||o.t.f==='fim')return;
 if(o.t.f==='serie'){conclui(o);const i=o.gr.indexOf(o.k);if(i<o.gr.length-1)return fase(o.gr[i+1],o.t.r,'serie',a0);if(!destino(o))return fase(o.k,o.t.r,'fim',a0);const d=cfg(o.x0,'d');if(d)return fase(o.k,o.t.r,'rest',a0,d)}
 const q=destino(o);q?fase(q.k,q.r,'serie',a0):fase(o.k,o.t.r,'fim',a0)}
const retoma=()=>{const L=S.live;if(L?.p){L.par+=Date.now()-L.p;L.p=0}};
const reabre=(k,r)=>{const x=S.live.it[k];x.ft=r;const u=x.sets.at(-1);delete u.feito;if(u.reps>0)u.auto=1;fase(k,r,'serie',elapsed())};
const T={onde,cfg,resta,destino,
 comeca(k,r){const o=onde();if(o&&o.t.f==='serie'&&o.k!==k)semPendente(o.x);retoma();fase(k,r??(S.live.it[k].ft||0),'serie',elapsed());mudou()},
 proximo(){if(!onde())return;retoma();segue(elapsed());mudou()},
 pulaEx(){const o=onde();if(!o||o.t.f==='fim')return;retoma();if(o.t.f==='serie')o.gr.forEach(k=>semPendente(o.L.it[k]));const h=o.G[o.g+1];h?fase(h[0],o.L.it[h[0]].ft||0,'serie',elapsed()):fase(o.k,o.t.r,'fim',elapsed());mudou()},
 volta(){const o=onde();if(!o)return;retoma();const{t,gr,g,G,L}=o;
  if(t.f!=='serie')reabre(o.k,Math.max(0,(o.x.ft||1)-1));
  else{const i=gr.indexOf(o.k);let k,r;if(i)[k,r]=[gr[i-1],t.r];else if(t.r)[k,r]=[gr.at(-1),t.r-1];else if(g){k=G[g-1].at(-1);r=Math.max(0,(L.it[k].ft||1)-1)}else{t.a0=elapsed();return mudou()}semPendente(o.x);L.it[k].ft?reabre(k,r):fase(k,r,'serie',elapsed())}
  mudou()},
 pausa(){const L=S.live;if(!L)return;L.p?retoma():L.p=Date.now();mudou()},
 mais(s){const o=onde();if(o?.t.f!=='rest')return;o.t.d+=s;mudou()},
 passo,mudou,som:()=>som(),cedeu:()=>cedeu,assume(){cedeu=0;chave='';mudou()},
 // sessões iniciadas em versões anteriores ainda não têm os campos do timer
 abre(){const L=S.live;if(!L)return;L.it.forEach(x=>x.u=x.u||uid());if(!L.t&&L.it.length){const x=L.it[0];x.ft=x.sets.filter(s=>s.reps>0).length;fase(0,x.ft,'serie',elapsed())}},
 textos(){const o=onde();if(!o)return null;const{t,x,L}=o,nome=k=>EX[L.it[k].ex].n,s=(r,n)=>`Série ${r+1} de ${n}`,q=destino(o),i=o.gr.indexOf(o.k),dt=q&&nome(q.k)+(q.k===o.gr[0]?`, série ${q.r+1}`:'');
  return t.f==='fim'?{f:'Fim da ficha',ex:(m=>m?`${m===1?'1 exercício ficou':m+' exercícios ficaram'} sem terminar`:'Todos os exercícios feitos')(o.G.reduce((a,g)=>a+(g.some(k=>(L.it[k].ft||0)<cfg(L.it[g[0]],'n'))?1:0),0)),dp:''}:t.f==='rest'?{f:'Intervalo',ex:nome(o.k),dp:'Depois: '+(dt||'fim da ficha')}:{f:s(t.r,o.n),ex:nome(o.k),dp:'Depois: '+(i<o.gr.length-1?nome(o.gr[i+1]):!q?'fim da ficha':cfg(o.x0,'d')?`intervalo de ${segT(cfg(o.x0,'d'))}`:dt)}}};

let visto=+(localStorage.getItem('vidaativa.vis')||0),gravado=0;
function passo(folga=0){const L=S.live;if(!L?.t)return;const ag=Date.now();
 if(!L.p&&visto>L.ini&&ag-visto>6e5&&L.it.some(x=>cfg(x,'s'))&&L.t.f!=='fim'){L.p=visto;saveLocal();toast('O treino ficou parado e foi pausado.')}
 visto=ag;if(ag-gravado>15e3){gravado=ag;try{localStorage.setItem('vidaativa.vis',ag)}catch(e){}}
 let n=0;while(!L.p&&L.t.d&&elapsed()+folga>=L.t.a0+L.t.d&&n++<500)segue(L.t.a0+L.t.d);if(n)mudou(1)}
function mudou(natural){saveLocal();som(natural);sistema();const o=onde(),dig=document.activeElement?.dataset?.ls;
 if(o&&!dig){U.live=o.g;U.foco=o.k}
 if(cur()==='sessao'){const a=dig&&{...document.activeElement.dataset};render();if(a)$(`[data-ls=${a.ls}][data-k="${a.k}"][data-j="${a.j}"]`)?.focus({preventScroll:true})}else mini(1);
 if(natural&&!document.hidden)navigator.vibrate?.([200,100,200])}

// ---------- som
const aud=new Audio(),SR=8000,wavs=new Map;let chave='',tSom=0,quer=0,cedeu=0,ctx,nos=[],trava;
function wav(d){if(wavs.has(d))return wavs.get(d);const n=Math.round((d?d+.6:12)*SR),b=new ArrayBuffer(44+n*2),v=new DataView(b),p=new Int16Array(b,44),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,SR,true);v.setUint32(28,SR*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)p[i]=i%40<20?2:-2;
 if(d)for(const[t,l,f]of bipes(d))for(let i=0,s=Math.round(t*SR),m=l*SR;i<m&&s+i<n;i++)p[s+i]=Math.sin(i*f*2*Math.PI/SR)*15000*Math.min(1,i/80,(m-i)/400);
 if(wavs.size>5){const[k,u]=[...wavs].find(([,u])=>u!==aud.src);URL.revokeObjectURL(u);wavs.delete(k)}
 const u=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));wavs.set(d,u);return u}
const bipes=d=>[[d-3,.12,660],[d-2,.12,660],[d-1,.12,660],[d,.55,990]].filter(x=>x[0]>=0);
function cala(){quer=0;chave='';tSom=Date.now();if(!aud.paused)aud.pause()}
function som(natural){const L=S.live,t=L?.t,m=SOM(),toca=t&&t.f!=='fim'&&!L.p;tela(toca&&m);
 if(natural&&toca===false&&!aud.paused&&!aud.ended)return; // deixa o bipe final terminar
 if(!m&&!cedeu){if(!toca)return cala();try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  const c=[t.u,t.r,t.f,t.d,t.a0].join();if(c===chave&&!aud.paused)return;
  if(natural&&!aud.paused&&!aud.loop&&aud.duration-aud.currentTime<1)return;
  chave=c;quer=1;tSom=Date.now();const pos=t.d?Math.max(0,elapsed()-t.a0):0,u=wav(t.d||0);aud.loop=!t.d;if(aud.src!==u)aud.src=u;if(t.d)aud.currentTime=pos;aud.play().catch(()=>{chave=''});return}
 if(quer)cala();
 if(!natural){nos.forEach(o=>{try{o.stop()}catch(e){}});nos=[]}
 if(m==='mudo'||!toca||!t.d)return;
 try{if(navigator.audioSession)navigator.audioSession.type='ambient';ctx=ctx||new AudioContext;ctx.resume();const p=elapsed()-t.a0;for(const[q,l,f]of bipes(t.d)){if(q<p)continue;const o=ctx.createOscillator(),g=ctx.createGain(),i=ctx.currentTime+q-p;o.frequency.value=f;g.gain.setValueAtTime(.35,i);g.gain.linearRampToValueAtTime(0,i+l);o.connect(g).connect(ctx.destination);o.start(i);o.stop(i+l);nos.push(o)}}catch(e){}}
aud.addEventListener('ended',()=>{passo(1.5);som()});
// outro app tocou por cima: o timer segue sozinho e não disputa o som
aud.addEventListener('pause',()=>setTimeout(()=>{if(quer&&aud.paused&&!aud.ended&&Date.now()-tSom>900&&S.live&&!S.live.p){cedeu=1;quer=0;mudou();toast('Outro app assumiu o som. O timer continua aqui.')}},400));
// depois de recarregar, o navegador só libera o som em um toque
document.addEventListener('click',()=>{if(S.live&&!SOM()&&!cedeu&&aud.paused)som()});
async function tela(liga){try{if(liga&&!document.hidden){if(!trava||trava.released)trava=await navigator.wakeLock?.request('screen')}else if(!liga&&trava){trava.release();trava=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.live){passo();if(SOM())tela(!S.live.p)}});

// ---------- controles do sistema (tela bloqueada, fone, relógio)
const MS=navigator.mediaSession;let ligado=0;
function sistema(){if(!MS)return;const x=T.textos(),L=S.live;if(!x||SOM()||cedeu){MS.metadata=null;MS.playbackState='none';return}
 if(!ligado){ligado=1;for(const[a,f]of[['play',()=>S.live?.p&&T.pausa()],['pause',()=>S.live&&!S.live.p&&T.pausa()],['nexttrack',()=>T.proximo()],['previoustrack',()=>T.volta()]])try{MS.setActionHandler(a,f)}catch(e){}}
 const r=L.t.f==='rest';try{MS.metadata=new MediaMetadata({title:r?'Intervalo':x.ex,artist:r?x.dp:`${x.f}. ${x.dp}`,album:L.nome,artwork:[{src:'/icone-512.png',sizes:'512x512',type:'image/png'}]});MS.playbackState=L.p||L.t.f==='fim'?'paused':'playing';
  if(L.t.d&&MS.setPositionState)MS.setPositionState({duration:L.t.d,position:Math.min(L.t.d,Math.max(0,elapsed()-L.t.a0)),playbackRate:1});else MS.setPositionState?.()}catch(e){}}

// ---------- barra que acompanha as outras telas
function mini(novo){const b=$('#mini'),L=S.live,on=!!L&&cur()!=='sessao',x=on&&T.textos();document.body.classList.toggle('cmini',on);b.hidden=!on;if(!on){b.innerHTML='';return}
 if(novo||!b.innerHTML)b.innerHTML=`<a class="g" href="#sessao"><b>${esc(x?x.ex:L.nome)}</b><small>${L.p?'Pausado':x?x.f:'Treino em andamento'}</small></a><span class="num tmt"></span>${x?`<button class="ib" data-a="pausar" aria-label="${L.p?'Continuar':'Pausar'}">${ic(L.p?'play':'pause')}</button>${L.t.f==='fim'?'':`<button class="ib" data-a="tprox" aria-label="${L.t.f==='rest'?'Pular intervalo':'Concluir série'}">${ic('pula')}</button>`}`:''}`}
T.mini=mini;
T.relogio=()=>{const L=S.live;let s='';if(L){const t=L.t;s=t&&t.f!=='fim'?mmss(t.d?Math.ceil(resta(t)):Math.floor(elapsed()-t.a0)):mmss(elapsed());$$('.tmt').forEach(e=>{if(e.textContent!==s)e.textContent=s});const b=$('.tmb');if(b)b.style.width=(t?.d?100*(1-resta(t)/t.d):0)+'%'}
 document.title=L?.t&&L.t.f!=='fim'&&!L.p?`${s} ${L.t.f==='rest'?'Intervalo':'Série'} · VidaAtiva`:'VidaAtiva'};
T.fim=()=>{cala();som();sistema();mini()};
return T})();
