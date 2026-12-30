// Timer do treino: série, intervalo, próxima série, próximo exercício.
// O relógio é calculado pela hora do aparelho, então continua certo mesmo se o navegador atrasar a página.
// Com a tela bloqueada quem conduz é um áudio quase mudo do tamanho exato da fase, com os bipes já gravados nele:
// é isso que mantém a página viva e mostra os controles do sistema (anterior, pausar, próximo).
const TMD={n:3,d:60,s:0}; // séries, intervalo (s), tempo da série (0 = livre)
const segT=d=>d<60?d+' s':d%60?mmss(d)+' min':d/60+' min';
// ---------- composição das séries de um exercício: aquecimento, normal, bi-set e drop set, nesta ordem
const QT={aq:['AQ','Aquecimento','aquecimento'],ws:['WS','Normal','série normal'],bs:['BS','Bi-set','bi-set'],ds:['DS','Drop set','drop set']};
const ligado=(it,i)=>!!((it[i].bi&&i<it.length-1)||(i&&it[i-1].bi));
// sem quantidades próprias, vale o número de séries da ficha
const cont=(it,i,tm)=>{const x=it[i],l=ligado(it,i),z={aq:0,ws:0,bs:0,ds:0};if(!x.c){z[l?'bs':'ws']=x.n??tm?.n??TMD.n;return z}Object.assign(z,x.c);if(!l){z.ws+=z.bs;z.bs=0}return z};
const soma=c=>c.aq+c.ws+c.bs+c.ds;
const contT=c=>Object.keys(QT).filter(k=>c[k]).map(k=>`${c[k]}x\u00a0${QT[k][0]}`).join(' + ');
// junta ou separa do próximo; ao juntar, as séries normais viram bi-set
const juntar2=(it,i)=>{const antes=it.map((_,j)=>ligado(it,j));it[i].bi=it[i].bi?0:1;it.forEach((x,j)=>{if(x.c&&!antes[j]&&ligado(it,j))x.c={...x.c,bs:(x.c.bs||0)+(x.c.ws||0),ws:0}})};
// peso sobe sozinho quando a última vez bateu a meta em todas as séries
const sobe=(x,c)=>{const m=x.md;if(!m?.pr||!m.pk)return 0;const h=(lastOf(x.ex)||[]).filter(s=>s.t!=='aq'&&s.t!=='drop');return h.length&&h.length>=Math.max(1,c.ws+c.bs)&&h.every(s=>s.reps>=m.pr)?m.pk:0};
// número combinado para a série r (pirâmide); a última vale para as que sobrarem
const alvo=(x,c,r)=>{const p=x.md?.pir,i=r-c.aq;return p?.length&&i>=0&&i<c.ws+c.bs?p[Math.min(i,p.length-1)]:0};
const Timer=(()=>{
const cfg=(x,c)=>x[c]??S.live.tm?.[c]??TMD[c],SOM=()=>S.user.som||'';
const conta=k=>cont(S.live.it,k,S.live.tm),total=k=>soma(conta(k)),ft=k=>S.live.it[k].ft||0;
// todas as séries do treino em ordem: k = exercício, r = número da série nele, v = volta do bi-set
const roteiro=G=>G.flatMap((gr,g)=>{const C=gr.map(conta),p=[],vs=Math.max(...C.map(c=>c.bs));
 gr.forEach((k,i)=>{for(let r=0;r<C[i].aq+C[i].ws;r++)p.push({g,k,r,t:r<C[i].aq?'aq':'ws'})});
 for(let v=0;v<vs;v++)gr.forEach((k,i)=>{if(v<C[i].bs)p.push({g,k,r:C[i].aq+C[i].ws+v,t:'bs',v})});
 gr.forEach((k,i)=>{const b=C[i].aq+C[i].ws+C[i].bs;for(let r=0;r<C[i].ds;r++)p.push({g,k,r:b+r,t:'ds'})});return p});
const onde=()=>{const L=S.live,t=L&&L.t;if(!t)return null;const k=L.it.findIndex(x=>x.u===t.u);if(k<0)return null;const G=grupos(L.it),g=G.findIndex(a=>a.includes(k)),seq=roteiro(G);let p=seq.findIndex(s=>s.k===k&&s.r===t.r);if(p<0)p=seq.map(s=>s.k).lastIndexOf(k);
 return{L,t,k,G,g,gr:G[g],x:L.it[k],x0:L.it[G[g][0]],n:Math.max(total(k),t.r+1),seq,p,st:seq[p]}};
const destino=o=>o.seq.slice(o.p+1).find(s=>s.r>=ft(s.k)&&!(s.k===o.k&&s.r<=o.t.r))||null;
// no bi-set, o intervalo só vem depois do último exercício da volta
const descanso=(o,q)=>o.st.v!=null&&q.v===o.st.v&&q.g===o.st.g?0:q.g!==o.g&&o.x.md?.dp!=null?o.x.md.dp:o.st.t==='aq'&&q.t==='aq'&&q.k===o.k&&o.x.md?.da!=null?o.x.md.da:cfg(o.st.t==='bs'?o.x0:o.x,'d');
// um lado de cada vez: a série vira duas partes quando há pausa entre os lados ou tempo marcado; t.l marca a segunda
const parte=x=>x.md?.lado&&(x.md.lado>1||cfg(x,'s')>0);
const resta=t=>t.d?Math.max(0,t.a0+t.d-elapsed()):null;

// ---------- séries: a linha nova já vem com os números da anterior (ou do último treino) e só conta quando a série termina
const LINHA={aq:'aq',ws:'',bs:'bi',ds:'drop'};
function prepara(k,r){const x=S.live.it[k],u=x.sets.at(-1),c=conta(k),q=r<c.aq?'aq':r<c.aq+c.ws?'ws':r<c.aq+c.ws+c.bs?'bs':'ds',tp=LINHA[q];if(u.man){delete u.man;return}if(u.auto)return;
 if(u.reps>0&&!u.feito&&x.sets.length===r+1){u.t=u.t||tp;return} // já preenchida antes de começar
 const av=alvo(x,c,r),up=q!=='aq'&&!x.sets.some(s=>s.t!=='aq'&&s.feito)?sobe(x,c):0,poe=s=>{if(av)s.reps=av;return s};
 const ult=()=>{const h=lastOf(x.ex);return h&&(q==='aq'?h.find(s=>s.t==='aq'):h.find(s=>s.t!=='aq'))};
 if(!(u.reps>0)&&!u.feito){u.t=tp;const a=x.sets.length===1&&ult();if(a&&u.kg===''&&u.reps==='')Object.assign(u,poe({kg:a.kg+up,reps:a.reps,auto:1}));else if(av&&u.reps===''){u.reps=av;u.auto=1}return}
 let b=x.sets.filter(s=>s.t!=='drop').at(-1)||u;if(q!=='aq'&&b.t==='aq'){const h=ult();b=h?{kg:h.kg+up,reps:h.reps}:{kg:'',reps:''}}b=poe({kg:b.kg,reps:b.reps});x.sets.push({kg:b.kg,reps:b.reps,t:tp,...(b.reps>0?{auto:1}:{})})}
const semPendente=x=>{if(x.sets.length>1&&x.sets.at(-1).auto)x.sets.pop()};
function conclui(o){const x=o.x;x.ft=o.t.r+1;const u=x.sets.filter(s=>!s.man).at(-1);if(u){u.feito=1;const b=best(x.ex);if(u.reps>0&&b&&u.t!=='aq'&&num(u.kg)>b.kg)toast(`Novo recorde em ${EX[x.ex].n}: ${nf(u.kg)} kg`)}x.sets.forEach(s=>{if(!s.man)delete s.auto})}
const fase=(k,r,f,a0,d,l)=>{const L=S.live,x=L.it[k];L.t={u:x.u,r,f,a0,d:f==='serie'?cfg(x,'s'):d||0,...(l?{l:1}:{})};if(f==='serie'&&!l)prepara(k,r)};
// mais uma série do último tipo do exercício
const extra=k=>{const c=conta(k),q=['ds','bs','ws','aq'].find(z=>c[z])||'ws';c[q]++;S.live.it[k].c=c};

// ---------- passos
function segue(a0){const o=onde();if(!o||o.t.f==='fim')return;
 if(o.t.f==='rest'&&o.t.l)return fase(o.k,o.t.r,'serie',a0,0,1);
 if(o.t.f==='serie'&&parte(o.x)&&!o.t.l){const p=o.x.md.lado>1?o.x.md.lado:0;return fase(o.k,o.t.r,p?'rest':'serie',a0,p,1)}
 if(o.t.f==='serie')conclui(o);const q=destino(o);if(!q)return fase(o.k,o.t.r,'fim',a0);
 if(o.t.f==='serie'){const d=descanso(o,q);if(d)return fase(o.k,o.t.r,'rest',a0,d)}
 fase(q.k,q.r,'serie',a0)}
const retoma=()=>{const L=S.live;if(L?.p){L.par+=Date.now()-L.p;L.p=0}};
// volta para uma série: se já tinha sido feita, reabre
const reabre=(k,r)=>{const x=S.live.it[k];if(ft(k)>r){x.ft=r;const u=x.sets.at(-1);delete u.feito;if(u.reps>0)u.auto=1}fase(k,r,'serie',elapsed())};
const T={onde,cfg,resta,destino,extra,
 comeca(k,r){const o=onde();if(o&&o.t.f==='serie'&&o.k!==k)semPendente(o.x);retoma();r=r??ft(k);if(r>=total(k))extra(k);fase(k,r,'serie',elapsed());mudou()},
 proximo(){if(!onde())return;retoma();segue(elapsed());mudou()},
 pulaEx(){const o=onde();if(!o||o.t.f==='fim')return;retoma();if(o.t.f==='serie')o.gr.forEach(k=>semPendente(o.L.it[k]));const h=o.seq.find(s=>s.g>o.g&&s.r>=ft(s.k));h?fase(h.k,h.r,'serie',elapsed()):fase(o.k,o.t.r,'fim',elapsed());mudou()},
 volta(){const o=onde();if(!o)return;retoma();if(o.t.l)fase(o.k,o.t.r,'serie',elapsed());else if(o.t.f!=='serie')reabre(o.k,o.t.r);else if(o.p>0){semPendente(o.x);const s=o.seq[o.p-1];reabre(s.k,s.r)}else o.t.a0=elapsed();mudou()},
 pausa(){const L=S.live;if(!L)return;L.p?retoma():L.p=Date.now();mudou()},
 mais(s){const o=onde();if(o?.t.f!=='rest')return;o.t.d+=s;mudou()},
 passo,mudou,som:()=>som(),cedeu:()=>cedeu,assume(){cedeu=0;chave='';mudou()},
 // sessões iniciadas em versões anteriores ainda não têm os campos do timer
 abre(){const L=S.live;if(!L)return;L.it.forEach(x=>x.u=x.u||uid());if(!L.t&&L.it.length){const x=L.it[0];x.ft=x.sets.filter(s=>s.reps>0).length;if(x.ft>=total(0))extra(0);fase(0,x.ft,'serie',elapsed())}},
 textos(){const o=onde();if(!o)return null;const{t,x,L}=o,nome=k=>EX[L.it[k].ex].n,q=destino(o),lados=x.md?.lado?parte(x)?`, ${t.l?'segundo':'primeiro'} lado`:', cada lado':'',cn=conta(o.k),av=alvo(x,cn,t.r),fa=x.md?.fa&&t.r>=cn.aq&&(+x.md.fa===2||t.r===o.n-1),tp=s=>s.t==='aq'||s.t==='ds'?', '+QT[s.t][2]:'',dt=q&&nome(q.k)+(q.r?`, série ${q.r+1}`:'')+tp(q),d=q&&t.f==='serie'&&descanso(o,q);
  return t.f==='fim'?{f:'Fim da ficha',ex:(m=>m?`${m===1?'1 exercício ficou':m+' exercícios ficaram'} sem terminar`:'Todos os exercícios feitos')(L.it.filter((_,k)=>ft(k)<total(k)).length),dp:''}:t.f==='rest'&&t.l?{f:'Troque de lado',ex:nome(o.k),dp:'Depois: segundo lado'}:t.f==='rest'?{f:'Intervalo',ex:nome(o.k),dp:'Depois: '+(dt||'fim da ficha')}:{f:`Série ${t.r+1} de ${o.n}${o.st.t==='ws'?'':', '+QT[o.st.t][2]}${lados}${av?`, ${av} ${SEG.has(x.ex)?'segundos':'repetições'}`:''}${fa?', até a falha':''}`,ex:nome(o.k),dp:'Depois: '+(parte(x)&&!t.l?'segundo lado':!q?'fim da ficha':d?`intervalo de ${segT(d)}`:dt)}}};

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
