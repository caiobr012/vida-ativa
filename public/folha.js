// Folha do treino: um treino ou uma ficha em uma página A4, com as figuras, para baixar ou enviar como imagem ou PDF.
// Tudo é desenhado no aparelho. O tamanho das figuras e das letras se ajusta para caber sempre em uma página.
const Folha=(()=>{
const LG=1654,AL_=2339,MG=64,W=LG-2*MG,GAP=36,COR={ink:'#1b2740',mut:'#55637c',line:'#d5deeb',fundo:'#e8eef8',azul:'#2a69e6'};
const F=(p,t)=>`${p} ${t}px Geist, system-ui, sans-serif`;
let at=null;

// escolhe colunas de fichas (c) e de exercícios dentro da ficha (k) que deixam as figuras maiores
function plano(fs,H){let m=null;const cab=fs.length>1?74:0;
 for(let c=1;c<=Math.min(6,fs.length);c++)for(let k=1;k<=3;k++){const lc=(W-GAP*(c-1))/c,li=(lc-24*(k-1))/k;if(li<230)continue;
  const lin=[];for(let i=0;i<fs.length;i+=c)lin.push(Math.max(...fs.slice(i,i+c).map(f=>Math.ceil(f.it.length/k))));
  const n=lin.reduce((a,b)=>a+b,0),rh=(H-lin.length*cab-(lin.length-1)*GAP)/n,par=li>=700?2:1,fig=Math.min(li*(par>1?.31:.4),(rh-14)*1.18,340),alt=Math.min(rh,fig/1.18+18);
  const nota=Math.min(fig*(par>1?1.2:1),li*.42);if(!m||nota>m.nota)m={c,k,lc,li,lin,cab,rh:alt,fig,par,nota}}
 return m}
function quebra(g,t,larg,max){const r=[];let l='';for(const p of String(t).split(/ +/)){const x=l?l+' '+p:p;if(g.measureText(x).width<=larg||!l)l=x;else{r.push(l);l=p}}r.push(l);
 const corta=s=>{if(g.measureText(s).width<=larg)return s;while(s&&g.measureText(s+'…').width>larg)s=s.slice(0,-1);return s.trimEnd()+'…'};
 return r.length>max?[...r.slice(0,max-1).map(corta),corta(r.slice(max-1).join(' '))]:r.map(corta)}
const caixa=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const respira=()=>new Promise(r=>setTimeout(r));

async function desenha(d,vivo){
 await Promise.all([400,600,700].map(p=>document.fonts.load(F(p,30),'Aç'))).catch(()=>{});
 const fs=d.fichas.map(f=>({...f,it:f.it.filter(i=>EX[i.ex])})).filter(f=>f.it.length),so=fs.length===1,tem=rigOk();
 const pg=document.createElement('canvas'),g=pg.getContext('2d'),tmp=document.createElement('canvas');pg.width=LG;pg.height=AL_;
 g.font=F(700,62);const mapa=so&&tem,tit=quebra(g,d.nome,W-(mapa?330:0),2),topo=Math.max(MG+tit.length*70+58,mapa?MG+250:0)+22,pe=54,P=plano(fs,AL_-topo-pe-MG+10);
 const fim=topo+P.lin.reduce((a,n)=>a+P.cab+n*P.rh,0)+(P.lin.length-1)*GAP;pg.height=Math.min(AL_,Math.ceil(fim+pe+MG-10));
 g.fillStyle='#fff';g.fillRect(0,0,LG,pg.height);g.textBaseline='alphabetic';
 const fig=async(o,x,y,w,h,fundo=1)=>{if(fundo){g.fillStyle=COR.fundo;caixa(g,x,y,w,h,Math.min(18,w*.1))}tmp.width=Math.round(w);tmp.height=Math.round(h);if(Rig.draw(tmp,o)){g.save();if(fundo){g.beginPath();g.roundRect(x,y,w,h,Math.min(18,w*.1));g.clip()}g.drawImage(tmp,x,y,w,h);g.restore()}await respira()};
 g.fillStyle=COR.ink;g.font=F(700,62);tit.forEach((l,i)=>g.fillText(l,MG,MG+54+i*70));
 const nx=fs.reduce((a,f)=>a+f.it.length,0),dias=f=>(f.dias||[]).map(x=>DS[x]).join(', ');
 g.fillStyle=COR.mut;g.font=F(400,30);g.fillText([so?dias(fs[0]):`${fs.length} fichas`,nEx(nx)].filter(Boolean).join(' · '),MG,MG+54+tit.length*70-22);
 if(mapa){const r=rolesOf(fs[0].it.map(i=>i.ex));await fig({ex:'mapa',t:0,roles:r},LG-MG-310,MG-10,150,250,0);await fig({ex:'mapa',t:0,roles:r,az:180},LG-MG-150,MG-10,150,250,0)}
 let y=topo,q=0;const usa={};
 for(const n of P.lin){for(let c=0;c<P.c&&q<fs.length;c++,q++){const f=fs[q],x0=MG+c*(P.lc+GAP);
  if(P.cab){g.fillStyle=COR.azul;g.fillRect(x0,y,P.lc,5);const dd=dias(f);g.font=F(600,24);const ld=dd?g.measureText(dd).width+16:0;g.fillStyle=COR.mut;if(dd)g.fillText(dd,x0+P.lc-ld+16,y+44);
   g.fillStyle=COR.ink;let t=32;g.font=F(700,t);while(t>21&&g.measureText(f.nome).width>P.lc-ld)g.font=F(700,--t);g.fillText(quebra(g,f.nome,P.lc-ld,1)[0],x0,y+45)}
  const G=grupos(f.it),junto=G.filter(a=>a.length>1),lin=Math.ceil(f.it.length/P.k);
  for(let i=0;i<f.it.length;i++){if(!vivo())return null;const it=f.it[i],e=EX[it.ex],col=Math.floor(i/lin),x=x0+col*(P.li+24),yy=y+P.cab+(i%lin)*P.rh,h=P.rh-14,w=h*1.18>P.fig?P.fig:h*1.18,dois=P.par>1&&tem&&!Rig.iso(it.ex);
   if(i%lin){g.fillStyle=COR.line;g.fillRect(x,yy-4,P.li,1.5)}
   let tx=x;if(tem){const o={ex:it.ex,roles:rolesOf([it.ex])};if(dois){await fig({...o,t:0},x,yy+4,w,h);await fig({...o,t:1},x+w+10,yy+4,w,h);tx=x+2*w+34}else{await fig({...o,t:Rig.iso(it.ex)?0:POSE},x,yy+4,w,h);tx=x+w+(P.par>1?24:16)}}
   // textos: diminuem juntos até caber na altura da linha
   const lt=x+P.li-tx,ct=cont(f.it,i,f.tm),ds=it.s??f.tm?.s,gi=junto.findIndex(a=>a.includes(i));
   Object.keys(QT).forEach(k=>ct[k]&&(usa[k]=1));const qt=contT(ct)+(ds?` de ${ds}\u00a0s`:''),meta=[it.meta,modT(it)].filter(Boolean).join('. '),sub=gi>=0?nomeG(junto[gi].length)+(junto.length>1?' '+(gi+1):''):'';
   let t=Math.min(40,Math.max(14,h*.24)),L;for(;;t-=.5){const b=Math.max(11,t*.82);g.font=F(700,t);const a=quebra(g,e.n,lt,2);g.font=F(600,b);const n=quebra(g,qt,lt,2);g.font=F(400,b);const m=meta?quebra(g,meta,lt,2):[],z=sub?quebra(g,sub,lt,1):[];L={t,b,a,n,m,z,h:a.length*t*1.16+(n.length+m.length+z.length)*b*1.26};
    const cortou=[...a,...n,...m,...z].some(v=>v.endsWith('…'));if((L.h<=h&&!cortou)||t<=13){if(L.h>h)L.m=L.m.slice(0,1);break}if(L.h<=h&&t<=17)break}
   d.menor=Math.min(d.menor||99,L.b);let ty=yy+4+(h-L.h)/2;g.fillStyle=COR.ink;g.font=F(700,L.t);for(const v of L.a){ty+=L.t*1.16;g.fillText(v,tx,ty-L.t*.22)}
   g.fillStyle=COR.azul;g.font=F(600,L.b);for(const v of L.n){ty+=L.b*1.26;g.fillText(v,tx,ty-L.b*.26)}g.fillStyle=COR.ink;g.font=F(400,L.b);for(const v of L.m){ty+=L.b*1.26;g.fillText(v,tx,ty-L.b*.26)}g.fillStyle=COR.mut;for(const v of L.z){ty+=L.b*1.26;g.fillText(v,tx,ty-L.b*.26)}}
 }y+=P.cab+n*P.rh+GAP}
 g.font=F(400,22);g.fillStyle=COR.mut;g.fillText(Object.keys(QT).filter(k=>usa[k]).map(k=>`${QT[k][0]} = ${QT[k][2]}`).join('   '),MG,pg.height-MG+14);const s='VidaAtiva · '+location.host;g.fillText(s,LG-MG-g.measureText(s).width,pg.height-MG+14);
 return pg}
const POSE=.5;

// PDF de uma página A4 com a imagem dentro
async function pdf(jpg,w,h){const b=new Uint8Array(await jpg.arrayBuffer()),enc=new TextEncoder(),pt=[],of=[];let n=0;const poe=x=>{const u=typeof x==='string'?enc.encode(x):x;pt.push(u);n+=u.length},obj=(i,...x)=>{of[i]=n;poe(i+' 0 obj\n');x.forEach(poe);poe('\nendobj\n')};
 const A=[595.28,841.89],alt=A[0]*h/w,c=`q ${A[0]} 0 0 ${alt.toFixed(2)} 0 ${(A[1]-alt).toFixed(2)} cm /I Do Q`;
 poe('%PDF-1.4\n');poe(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');obj(3,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${A.join(' ')}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`);
 obj(4,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`,b,'\nendstream');obj(5,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);
 const x=n;poe('xref\n0 6\n0000000000 65535 f \n'+of.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 return new Blob(pt,{type:'application/pdf'})}

const arq=()=>{const e=at.fmt==='pdf'?'pdf':'jpg',n=(at.nome||'Treino').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Treino';return new File([at[e]],n+'.'+e,{type:e==='pdf'?'application/pdf':'image/jpeg'})};
const manda=()=>{try{return!!(at.jpg&&navigator.canShare?.({files:[arq()]}))}catch(e){return false}};
const tela=()=>`<div class="in">${hd('Compartilhar')}<div class="fprev">${at.url?`<img src="${at.url}" alt="Folha de ${esc(at.nome)}">`:`<p class="m" role="status">${at.erro?'Não foi possível montar a folha neste aparelho.':'Montando a folha…'}</p>`}</div>
 ${at.url&&at.menor<16?'<p class="m">São muitos exercícios para uma folha. Para letras maiores, compartilhe uma ficha por vez.</p>':''}
 <div class="tabs" role="group" aria-label="Formato">${[['jpg','Imagem'],['pdf','PDF']].map(([v,l])=>`<button type="button" data-a="ffmt" data-v="${v}" aria-pressed="${at.fmt===v}">${l}</button>`).join('')}</div>
 <div class="row nw"><button class="btn${manda()?'':' pri'} g" data-a="fbaixa" ${at.jpg?'':'disabled'}>Baixar</button>${manda()?`<button class="btn pri g" data-a="fmanda">${ic('share')}Enviar</button>`:''}</div>
 ${at.ref?`<button class="lk" data-a="flink">${ic('link')}Criar um link para salvar no app</button>`:''}</div>`;
return{
 async abre(d){if(at?.url)URL.revokeObjectURL(at.url);const eu=at={fmt:'jpg',...d};show(tela);
  try{const c=await desenha(eu,()=>at===eu&&dl.open);if(!c)return;eu.jpg=await new Promise((r,x)=>c.toBlob(b=>b?r(b):x(new Error('sem imagem')),'image/jpeg',.92));eu.pdf=await pdf(eu.jpg,c.width,c.height);eu.url=URL.createObjectURL(eu.jpg)}catch(e){console.warn(e);eu.erro=1}
  if(at===eu&&$('.fprev',dl))redraw()},
 formato(v){at.fmt=v;redraw()},
 baixa(){const f=arq(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast(at.fmt==='pdf'?'PDF baixado':'Imagem baixada')},
 manda(){navigator.share({files:[arq()],title:at.nome}).catch(e=>{if(e.name!=='AbortError')toast('Não deu para enviar. Use Baixar.')})},
 link(){compart(at.tipo,at.ref)}}})();
