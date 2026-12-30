// Modelo anatômico 3D do VidaAtiva: esqueleto, poses por exercício e aparelhos.
window.Rig=(()=>{
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),A=a=>V(a[0],a[1],a[2]),D=Math.PI/180;
const lerp=(a,b,t)=>a+(b-a)*t;
const slerpDir=(a,b,t)=>{const x=A(a).normalize(),y=A(b).normalize(),g=x.angleTo(y);if(g<1e-3)return x;const s=Math.sin(g);return x.multiplyScalar(Math.sin((1-t)*g)/s).addScaledVector(y,Math.sin(t*g)/s).normalize()};
const rx=d=>new T.Quaternion().setFromAxisAngle(V(1,0,0),d*D);
const ry=d=>new T.Quaternion().setFromAxisAngle(V(0,1,0),d*D);
const S2=Math.SQRT1_2,L1=.29,L2=.315,K1=.4304,K2=.4211;
const REST={hips:[0,.96,0],spine:[0,1.05,0],chest:[0,1.18,-.005],neck:[0,1.47,-.02],head:[0,1.6,0],
 clav:[.04,1.44,-.02],ua:[.185,1.43,-.02],fa:[.185+.29*S2,1.43-.29*S2,-.02],hand:[.185+.55*S2,1.43-.55*S2,-.02],th:[.095,.93,0],sh:[.11,.5,.008],ft:[.12,.08,-.02]};
const ORDER=['hips','spine','chest','neck','head',...['L','R'].flatMap(s=>['clav','ua','fa','hand','th','sh','ft'].map(k=>k+s))];
const restOf=n=>{const s=n.slice(-1),k=n.slice(0,-1);if(REST[n])return A(REST[n]);const p=A(REST[k]);if(s==='R')p.x*=-1;return p};
const orth=(v,d)=>{const o=v.clone().addScaledVector(d,-v.dot(d));if(o.lengthSq()<1e-6){o.set(d.y,-d.x,.01).addScaledVector(d,0);o.addScaledVector(d,-o.dot(d))}return o.normalize()};
const basis=(d,f)=>{const o=orth(f,d);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(d,o,new T.Vector3().crossVectors(d,o)))};
const turn=(d0,f0,d,f)=>basis(d,f).multiply(basis(d0,f0).invert());
// ---- malha
const raw=Uint8Array.from(atob(BODY.b64),c=>c.charCodeAt(0)).buffer;let off=0;
const take=(C,n)=>{const r=new C(raw.slice(off,off+n*C.BYTES_PER_ELEMENT));off+=n*C.BYTES_PER_ELEMENT;return r};
const nv=BODY.nv,pos=Float32Array.from(take(Int16Array,nv*3),v=>v/16000),idx=take(Uint16Array,BODY.nf*3),nor=Float32Array.from(take(Int8Array,nv*3),v=>v/127),si=take(Uint8Array,nv*4),sw=take(Uint8Array,nv*4),mid=take(Uint8Array,nv),mask=take(Uint8Array,nv);
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
geo.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(si),4));geo.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));
const col=new Float32Array(nv*3);geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(new T.BufferAttribute(idx,1));
const bones=ORDER.map(n=>{const b=new T.Bone();b.position.copy(restOf(n));return b}),B={};ORDER.forEach((n,i)=>B[n]=bones[i]);
const body=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:.62,metalness:.02}));
bones.forEach(b=>body.add(b));body.updateMatrixWorld(true);body.bind(new T.Skeleton(bones));body.frustumCulled=false;body.castShadow=body.receiveShadow=true;
const lin=h=>new T.Color(h).convertSRGBToLinear().toArray(),C={base:lin('#b0b9c7'),mus:lin('#939fb1'),p:lin('#dc2a25'),s:lin('#f0906f'),shoe:lin('#26324a')};
let last='';
function colour(roles){const key=JSON.stringify(roles);if(key===last)return;last=key;
 for(let i=0;i<nv;i++){const m=mid[i],w=mask[i]/255;let c=C.base,d=C.mus;if(m===30){c=d=C.shoe}else if(m&&roles[m])d=roles[m]===1?C.p:C.s;
  for(let k=0;k<3;k++)col[i*3+k]=c[k]+(d[k]-c[k])*w}
 geo.attributes.color.needsUpdate=true}
// ---- pose
const at=(P,E,k,t)=>{};
function mix(a,b,t){const o={};for(const k in a){const x=a[k],y=b[k]===undefined?x:b[k];
 if(typeof x==='number')o[k]=lerp(x,y,t);else if(['ua','fa','tl','sl','uaR','faR','tlR','slR'].includes(k))o[k]=slerpDir(x,y,t).toArray();else if(Array.isArray(x))o[k]=x.map((v,i)=>lerp(v,y[i],t));else o[k]=x}for(const k in b)if(!(k in a))o[k]=b[k];return o}
const J={};
function put(n,p,q){B[n].position.copy(p);B[n].quaternion.copy(q)}
function local(n,p){return A(p).sub(restOf(n)).applyQuaternion(B[n].quaternion).add(B[n].position)}
function ik(s,h,pole,a,b){const u=h.clone().sub(s);let l=u.length();const m=Math.min(l,a+b-.002);u.normalize();const ca=(a*a+m*m-b*b)/(2*a*m),x=Math.max(-1,Math.min(1,ca)),o=orth(pole,u);return{e:s.clone().addScaledVector(u,a*x).addScaledVector(o,a*Math.sqrt(1-x*x)),h:s.clone().addScaledVector(u,m)}}
function pose(p){const th=p.th||0,ch=p.ch===undefined?th:p.ch,hd=p.hd===undefined?ch:p.hd;
 const hip=V(p.hipx||0,p.hip[0],p.hip[1]),q=rx(th).multiply(ry(p.ry||0));
 put('hips',hip.clone().add(V(0,.03,0).applyQuaternion(q)),q);
 const Y=p.ry||0,W=p.yw||0,chain=(n,par,d,y)=>put(n,local(par,REST[n]),rx(d).multiply(ry(Y+y)));
 chain('spine','hips',(th*2+ch)/3,W*.45);chain('chest','spine',ch,W);chain('neck','chest',lerp(ch,hd,.5),W*.8);chain('head','neck',hd,W*.6);
 J.hip=hip;
 for(const s of['L','R']){const sg=s==='L'?1:-1,own=s==='R'&&['hand','ua','hc','hh','hhd'].some(k=>p[k+'R']),raw=k=>s==='R'&&p[k+'R']!==undefined?p[k+'R']:own&&['hand','ua','fa','hc','hh','hhd'].includes(k)?undefined:p[k],g=k=>{const v=raw(k);return v&&V(v[0]*sg,v[1],v[2])};
  const cq=B.chest.quaternion,cb=local('chest',[.04*sg,1.44,-.02]),s0=local('chest',[.185*sg,1.43,-.02]);
  let H=g('hand');for(const[k,b]of[['hc','chest'],['hh','hips'],['hhd','head']]){const v=raw(k);if(v)H=local(b,[v[0]*sg,v[1],v[2]])}
  const ua=g('ua'),aim=(ua?ua.clone():H.clone().sub(s0)).normalize().applyQuaternion(cq.clone().invert());
  const up=Math.max(0,Math.min(1,(aim.y+.35)/1.35))*24+(p.shr||0),fw=Math.max(-14,Math.min(16,aim.z*14));
  const cl=cq.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),up*D*sg)).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-fw*D*sg));
  put('clav'+s,cb,cl);const S=local('clav'+s,[.185*sg,1.43,-.02]);
  const pole=(g('ep')||V(0,0,-1));let E;
  if(ua){E=S.clone().addScaledVector(ua.normalize(),L1);H=E.clone().addScaledVector(g('fa').normalize(),L2)}else{const r=ik(S,H,pole,L1,L2);E=r.e;H=r.h}
  const d1=E.clone().sub(S).normalize(),d2=H.clone().sub(E).normalize();
  let f=d2.clone().addScaledVector(d1,-d2.dot(d1));if(f.length()<.12)f=pole.clone().negate();
  const d0=V(S2*sg,-S2,0),f0=V(0,0,1);
  // torção do úmero dividida para o deltoide não torcer
  const full=turn(d0,f0,d1,f),swing=new T.Quaternion().setFromUnitVectors(d0.clone().applyQuaternion(cl),d1).multiply(cl);
  put('ua'+s,S,full.clone().slerp(swing,.35));
  let f2=f.clone().addScaledVector(d1,0);f2=d1.clone().multiplyScalar(-1).addScaledVector(d2,d1.dot(d2));if(f2.length()<.12)f2=f;
  const fq=turn(d0,f0,d2,f2),hinge=new T.Vector3().crossVectors(d2,orth(f2,d2));
  let ax=orth(g('grip')||V(1,0,0),d2);if(ax.dot(hinge)<0)ax.negate();
  const hf=new T.Vector3().crossVectors(ax,d2),hq=turn(d0,f0,d2,hf);
  put('fa'+s,E,fq.clone().slerp(hq,.45));const wrist=H.clone().addScaledVector(d2,-.055);if(p.wr){const w=new T.Quaternion().setFromAxisAngle(hinge.clone().normalize(),p.wr*D);hq.premultiply(w);H.copy(wrist).addScaledVector(d2.clone().applyQuaternion(w),.055)}put('hand'+s,wrist,hq);
  J['h'+s]=H;J['ax'+s]=ax;J['e'+s]=E;J['s'+s]=S;
  // perna
  const h0=local('hips',[.095*sg,.93,0]);const tl=s==='R'&&p.footR?null:g('tl'),kp=g('kp')||V(.12*sg,0,1);let Kn,An;
  if(tl){Kn=h0.clone().addScaledVector(tl.normalize(),K1);An=Kn.clone().addScaledVector(g('sl').normalize(),K2)}else{const r=ik(h0,g('foot'),kp,K1,K2);Kn=r.e;An=r.h}
  const t1=Kn.clone().sub(h0).normalize(),t2=An.clone().sub(Kn).normalize();
  let k1=t2.clone().multiplyScalar(-1).addScaledVector(t1,t2.dot(t1));if(k1.length()<.1)k1=kp;let k2=t1.clone().addScaledVector(t2,-t1.dot(t2));if(k2.length()<.1)k2=kp;
  const r1=V(.015*sg,-.43,.008).normalize(),r2=V(.01*sg,-.42,-.028).normalize();
  put('th'+s,h0,turn(r1,V(0,0,1),t1,k1));put('sh'+s,Kn,turn(r2,V(0,0,1),t2,k2));
  const toe=(g('toe')||(tl?k2.clone().addScaledVector(t2,.25):V(.07*sg,0,1))).normalize();
  put('ft'+s,An,turn(V(0,0,1),V(0,1,0),toe,(p.fup?A(p.fup):t2.clone().negate())));
  J['k'+s]=Kn;J['a'+s]=An;J['t2'+s]=t2;J['k2'+s]=orth(k2,t2)}
}
// ---- aparelhos
const std=(c,r=.55,m=.1)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r,metalness:m});
const M={steel:std('#c3c9d3',.35,.45),frame:std('#dbe1ea',.5,.1),pad:std('#1b2333',.75),rub:std('#2a3347',.6),blue:std('#3478f6',.5),cable:std('#3a4558',.5)};
const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o};
const box=(w,h,d,m,x=0,y=0,z=0)=>{const o=mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o};
const cylX=(r,l,m,x=0,y=0,z=0)=>{const o=mesh(new T.CylinderGeometry(r,r,l,28),m);o.rotation.z=Math.PI/2;o.position.set(x,y,z);return o};
const rod=(a,b,r,m)=>{const o=mesh(new T.CylinderGeometry(r,r,1,12),m);span(o,a,b);return o};
function span(o,a,b){const d=b.clone().sub(a);o.scale.y=d.length()||.001;o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
const grp=(...c)=>{const g=new T.Group();c.flat().forEach(o=>g.add(o));return g};
const mid2=()=>J.hL.clone().add(J.hR).multiplyScalar(.5);
const X={
 barbell(o={}){const l=o.l||1.9,r=o.r||.2,g=grp(cylX(.013,l,M.steel));for(const s of[-1,1]){const e=s*(l/2-.2);g.add(cylX(.025,.36,M.steel,s*(l/2-.16),0,0),cylX(r,.045,M.rub,e,0,0),cylX(r*.72,.05,M.blue,e,0,0),cylX(r*.6,.054,M.rub,e,0,0),cylX(.035,.03,M.steel,e+s*.045,0,0))}
  return{g,w:l/2,r,u(){g.position.copy(o.on?local(o.on,o.p):mid2())}}},
 dumb(){const one=()=>grp(cylX(.014,.16,M.steel),[-1,1].flatMap(s=>[cylX(.055,.07,M.rub,s*.105,0,0),cylX(.046,.012,M.blue,s*.143,0,0)])),a=one(),b=one();return{g:grp(a,b),u(){for(const[o,s]of[[a,'L'],[b,'R']]){o.position.copy(J['h'+s]);o.quaternion.setFromUnitVectors(V(1,0,0),J['ax'+s])}}}},
 pad(y,z,pitch,a,b,w=.29){const g=new T.Group();g.position.set(0,y,z);g.rotation.x=pitch*D;g.add(box(w,b-a,.07,M.pad,0,(a+b)/2,-.145),box(.06,b-a-.05,.04,M.frame,0,(a+b)/2,-.2));return{g}},
 leg(y,z,w=.4){return{g:grp(box(.06,y,.06,M.frame,0,y/2,z),box(w,.045,.07,M.frame,0,.023,z))}},
 seat(y,z,d=.36,w=.34){return{g:grp(box(w,.07,d,M.pad,0,y-.035,z),box(.07,y-.07,.07,M.frame,0,(y-.07)/2,z),box(.42,.045,.5,M.frame,0,.023,z))}},
 rack(z,h=1.25,x=.62){return{g:grp([-1,1].flatMap(s=>[box(.06,h,.06,M.frame,s*x,h/2,z),box(.06,.045,.5,M.frame,s*x,.023,z),box(.05,.05,.12,M.blue,s*x,h-.22,z+.07)]),box(x*2,.05,.05,M.frame,0,.2,z))}},
 pullup(){return{g:grp(cylX(.017,1.5,M.steel,0,2.15,0),[-1,1].flatMap(s=>[box(.07,2.2,.07,M.frame,s*.78,1.1,0),box(.07,.05,.8,M.frame,s*.78,.025,0)]))}},
 tower(z,h=2.2,armTo){const g=grp([-1,1].map(s=>box(.05,h,.05,M.frame,s*.2,h/2,z)),box(.46,.06,.09,M.frame,0,h,z),box(.6,.05,.4,M.frame,0,.025,z));for(let i=0;i<9;i++)g.add(box(.3,.062,.1,i===4?M.blue:M.rub,0,.12+i*.07,z));if(armTo!==undefined)g.add(box(.05,.05,Math.abs(z-armTo)+.04,M.frame,0,h,(z+armTo)/2));return{g}},
 cable(p,w=.3){const c=mesh(new T.CylinderGeometry(.005,.005,1,6),M.cable),h=cylX(.014,w,M.steel),pl=cylX(.05,.03,M.rub,...p);return{g:grp(c,h,pl),u(){const m=mid2();h.position.copy(m);span(c,m,A(p))}}},
 box:(w,h,d,x,y,z,m='rub')=>({g:box(w,h,d,M[m],x,y,z)}),
 mat(z,l=1.9){return{g:box(.7,.02,l,M.blue,0,.01,z)}},
 roller(side,r=.05){const a=cylX(r,.42,M.pad);const l=[-1,1].map(()=>rod(V(0,0,0),V(0,1,0),.016,M.frame));return{g:grp(a,l),u(){const p=J.aL.clone().add(J.aR).multiplyScalar(.5).addScaledVector(J.t2L,-.05).addScaledVector(J.k2L,side*.09);p.x=0;a.position.copy(p);l.forEach((o,i)=>{const x=i?.24:-.24;span(o,V(x,J.kL.y,J.kL.z),V(x,p.y,p.z))})}}},
 sled(){const n=V(0,S2,S2),g=grp(box(.62,.5,.04,M.rub),box(.5,.05,.05,M.frame,0,0,.05),[-1,1].flatMap(s=>[0,1,2].map(i=>{const c=mesh(new T.CylinderGeometry(.13,.13,.04,28),i===1?M.blue:M.rub);c.rotation.z=Math.PI/2;c.position.set(s*(.36+i*.045),-.05,.12);return c})));g.quaternion.setFromUnitVectors(V(0,0,1),n);const rails=[-1,1].map(s=>rod(V(s*.28,.05,-.05),V(s*.28,1.5,1.4),.022,M.frame));return{g:grp(g,rails,[-1,1].map(s=>box(.05,1.5,.05,M.frame,s*.28,.75,1.4)),box(.61,.05,.05,M.frame,0,.03,1.4)),u(){g.position.copy(J.aL).setX(0).addScaledVector(n,.1)}}},
 pads(){const g=grp([-1,1].map(s=>box(.12,.06,.2,M.pad,s*.16,0,0)),box(.44,.05,.05,M.frame,0,.05,-.13)),arm=rod(V(0,0,0),V(0,1,0),.025,M.frame);return{g:grp(g,arm,box(.07,1.9,.07,M.frame,0,.95,-.62),box(.5,.05,.7,M.frame,0,.025,-.4)),u(){const p=J.sL.clone().setX(0).add(V(0,.105,-.0));g.position.copy(p);span(arm,p.clone().add(V(0,.05,-.13)),V(0,1.6,-.62))}}},
 kneepad(){const g=grp(cylX(.05,.42,M.pad),box(.05,.05,.5,M.frame,0,.07,.2),cylX(.13,.05,M.rub,0,.07,.42),cylX(.09,.056,M.blue,0,.07,.42));return{g,u(){g.position.copy(J.kL).setX(0).add(V(0,.10,-.06))}}},
 side(){const a=[1,-1].map(()=>box(.05,.16,.2,M.pad));return{g:grp(a),u(){a.forEach((o,i)=>{const k=i?J.kR:J.kL,s=i?-1:1;o.position.copy(k).add(V(s*.085,0,-.05))})}}}
};
// ---- exercícios: a/b = posição inicial e final
const ball=(b,a)=>{const r=a*D,c=Math.cos(r),s=Math.sin(r);const y=-.045*c-.11*s,z=.11*c-.045*s;return{foot:[b[0],b[1]-y,b[2]-z],toe:[.1,-s,c]}};
const line=(h,a)=>{const p=Math.asin((h-.1)/1.35);return{hip:[.1+.86*Math.sin(p),.86*Math.cos(p)],th:90-p/D,ch:90-p/D,sz:1.35*Math.cos(p)}};
const sup={hip:[.545,0],th:-90,ch:-90,hd:-88,foot:[.27,.08,.42],kp:[.35,1,.3]},stand={hip:[.925,0],th:0,foot:[.11,.08,0]};
const flat=()=>[X.pad(.545,0,-90,-.12,.86),X.leg(.32,.02),X.leg(.32,-.72)];
const sit=(y=.52)=>({hip:[y+.11,0],foot:[.2,.08,.44],kp:[.2,1,.6]});
const E={
 supino:{a:{...sup,hand:[.36,.70,-.38],ep:[.8,-1,.35]},b:{hand:[.33,1.10,-.47],ep:[.8,-1,.2]},x:()=>[...flat(),X.rack(-.80,1.25),X.barbell()],c:[38,30,3.0,.62,-.15]},
 inclinado:{a:{hip:[.55,.12],th:-38,ch:-42,hd:-30,foot:[.26,.08,.55],kp:[.3,1,.4],hand:[.37,1.03,-.06],ep:[.8,-1,0]},b:{hand:[.17,1.50,-.14],ep:[1,-.6,0]},x:()=>[X.pad(.55,.12,-42,.0,.80),X.seat(.44,.16,.3),X.leg(.7,-.32),X.dumb()],c:[40,16,3.0,.80,0]},
 crucifixo:{a:{...sup,ua:[1,-.08,.08],fa:[.8,.6,0],ep:[.2,-1,0],grip:[0,0,1]},b:{ua:[.22,1,.08],fa:[-.22,1,0]},x:()=>[...flat(),X.dumb()],c:[28,28,3.0,.62,-.15]},
 flexao:{f:t=>{const h=lerp(.29,.60,t),l=line(h);return{...l,hd:l.ch-22,foot:[.09,.1,0],kp:[0,-1,.2],toe:[0,-.85,.5],hand:[.30,.045,1.25],ep:[.8,.3,-1]}},x:()=>[X.mat(.62,1.8)],c:[62,15,3.0,.35,.62]},
 puxada:{a:{...sit(.46),th:-4,ch:-8,hd:-16,hand:[.42,1.60,.10],ep:[.6,-1,-.1]},b:{ch:-18,hand:[.40,1.18,.17],ep:[.5,-1,-.35]},x:()=>[X.seat(.46,0),X.tower(.95,2.2,.14),X.cable([0,2.15,.14],1.05),X.box(.42,.09,.1,0,.79,.30,'pad'),X.box(.05,.75,.05,0,.38,.52,'frame')],c:[142,14,3.7,1.08,.25],m:1},
 remadacurvada:{a:{hip:[.85,-.20],th:48,ch:55,hd:28,foot:[.14,.08,-.02],hand:[.29,.60,.22],ep:[.5,.5,-1]},b:{hand:[.30,.90,.09],ep:[.45,.5,-1]},x:()=>[X.barbell()],c:[128,18,3.2,.80,.05]},
 barrafixa:{a:{hip:[1.09,-.02],th:0,ch:-4,hd:-14,hand:[.40,2.15,0],ep:[.7,-1,0],tl:[.02,-1,.06],sl:[-.03,-.75,-.65]},b:{hip:[1.46,-.09],ch:-12,ep:[.5,-1,-.3]},x:()=>[X.pullup()],c:[146,6,4.1,1.22,0]},
 remadabaixa:{a:{hip:[.56,0],th:8,ch:18,hd:8,foot:[.15,.42,.78],toe:[.1,.9,.35],kp:[.1,1,.2],hand:[.05,.84,.66],ep:[.3,-.5,-1],grip:[0,1,0]},b:{th:0,ch:-6,hd:-4,hand:[.07,.80,.20],ep:[.3,-.4,-1]},x:()=>[X.seat(.45,-.02,.4),X.box(.5,.32,.04,0,.44,.87),X.box(.06,.06,.9,0,.12,.45,'frame'),X.tower(1.35,1.5),X.cable([0,.82,1.28],.12)],c:[118,16],zm:1.18},
 encolhimento:{a:{...stand,shr:-10,ua:[.22,-1,.03],fa:[.06,-1,.12],grip:[0,0,1]},b:{shr:26},x:()=>[X.dumb()],c:[150,12,3.3,1.0,0]},
 desenvolvimento:{a:{...sit(.46),th:-6,ch:-8,hd:-2,hand:[.42,1.13,.04],ep:[.8,-1,.1]},b:{hand:[.20,1.63,-.02],ep:[1,-.2,.2]},x:()=>[X.seat(.46,0),X.pad(.57,0,-8,.08,.62),X.leg(.5,-.22),X.dumb()],c:[28,12,3.2,.92,.05]},
 elevlateral:{a:{...stand,ua:[.24,-1,.05],fa:[.10,-1,.2],ep:[.1,0,-1],grip:[0,0,1]},b:{ua:[1,.02,.12],fa:[1,.0,.38],ep:[0,-.2,-1]},x:()=>[X.dumb()],c:[18,10,3.5,1.0,0]},
 elevfrontal:{a:{...stand,ua:[.12,-1,.10],fa:[.02,-1,.22],ep:[.2,0,-1]},b:{ch:-3,ua:[.04,.02,1],fa:[-.04,.1,1],ep:[.3,-1,0]},x:()=>[X.dumb()],c:[52,10,3.5,1.0,.1]},
 invertido:{a:{hip:[.86,-.24],th:62,ch:70,hd:45,foot:[.13,.08,-.02],ua:[.16,-1,.05],fa:[.0,-1,.15],ep:[.8,0,-.3],grip:[0,0,1]},b:{ua:[1,.12,.12],fa:[1,-.18,.12],ep:[0,1,-.2]},x:()=>[X.dumb()],c:[145,24,3.2,.80,.05]},
 roscadireta:{a:{...stand,ua:[.12,-1,.02],fa:[.07,-1,.16],ep:[0,0,-1]},b:{ch:-2,ua:[.10,-1,.16],fa:[.04,.92,.42]},x:()=>[X.barbell({l:1.3,r:.13})],c:[36,10,3.3,1.0,.05]},
 roscamartelo:{a:{...stand,ua:[.18,-1,.0],fa:[.06,-1,.12],ep:[0,0,-1],grip:[0,0,1]},b:{ua:[.16,-1,.10],fa:[.02,.85,.52],grip:[0,1,.3]},x:()=>[X.dumb()],c:[48,10,3.3,1.0,.05]},
 pulley:{a:{hip:[.91,-.05],th:6,ch:12,hd:4,foot:[.12,.08,0],ua:[.10,-1,.12],fa:[-.10,.42,.9],ep:[.1,0,-1]},b:{ua:[.10,-1,.06],fa:[-.05,-1,.16]},x:()=>[X.tower(.95,2.2,.36),X.cable([0,2.15,.36],.42)],c:[66,10],zm:1.05},
 testa:{a:{...sup,ua:[.02,1,-.22],fa:[.0,-.42,-1],ep:[.1,.4,1]},b:{ua:[.02,1,-.14],fa:[-.03,1,-.1]},x:()=>[...flat(),X.barbell({l:1.2,r:.12})],c:[60,20,3.1,.68,-.25]},
 banco:{f:t=>({hip:[lerp(.26,.50,t),lerp(.10,.10,t)],th:lerp(-6,-4,t),ch:lerp(4,-2,t),foot:[.12,.08,.82],toe:[.1,.5,1],kp:[.1,1,0],hand:[.24,.49,-.12],ep:[.2,.1,-1]}),x:()=>[X.box(1.1,.08,.30,0,.41,-.17,'pad'),X.box(.05,.37,.05,-.42,.185,-.17,'frame'),X.box(.05,.37,.05,.42,.185,-.17,'frame'),X.mat(.55,1.1)],c:[62,14,3.0,.55,.2]},
 agachamento:{a:{hip:[.48,-.27],th:36,ch:33,hd:12,foot:[.18,.08,0],toe:[.32,0,1],kp:[.42,.1,1],hc:[.36,1.455,-.125],ep:[.2,-1,-.7]},b:{hip:[.905,0],th:2,ch:4,hd:2},x:()=>[X.barbell({on:'chest',p:[0,1.455,-.125],l:2,r:.22})],c:[42,12,3.6,.92,0]},
 legpress:{a:{hip:[.40,0],th:-42,ch:-52,hd:-40,foot:[.17,.74,.28],toe:[.12,.72,-.70],kp:[.45,1,.1],hand:[.31,.44,.06],ep:[.6,.1,-1]},b:{foot:[.17,.97,.51]},x:()=>[X.pad(.40,0,-52,-.02,.80,.42),X.box(.42,.07,.3,0,.27,.06,'pad'),X.box(.08,.24,.08,0,.12,.04,'frame'),X.leg(.55,-.5),X.sled()],c:[60,14],zm:1.4},
 extensora:{a:{hip:[.61,0],th:-6,ch:-10,hd:-4,tl:[.07,-.03,1],sl:[.0,-1,-.12],kp:[0,.5,1],hand:[.27,.60,.04],ep:[.4,.1,-1]},b:{sl:[.0,-.06,1],kp:[0,1,.1]},x:()=>[X.seat(.50,.12,.5,.42),X.pad(.61,0,-10,.05,.60),X.roller(1)],c:[62,12,3.2,.72,.2]},
 afundo:{a:{hip:[.47,0],th:3,foot:[.10,.08,.42],footR:[.10,.16,-.42],toeR:[0,-.75,.66],toe:[.05,0,1],kp:[.05,.3,1],kpR:[.05,-.6,1],ua:[.2,-1,.0],fa:[.06,-1,.08],ep:[0,0,-1],grip:[0,0,1]},b:{hip:[.80,0]},x:()=>[X.dumb()],c:[62,10,3.3,.82,0]},
 stiff:{a:{hip:[.86,-.23],th:70,ch:80,hd:55,foot:[.12,.08,0],ua:[.05,-1,-.22],fa:[.05,-1,-.16],ep:[.4,0,-1]},b:{hip:[.92,0],th:0,ch:0,hd:0,ua:[.10,-1,.10],fa:[.06,-1,.20]},x:()=>[X.barbell()],c:[72,12,3.4,.85,.1]},
 flexora:{a:{hip:[.66,0],th:90,ch:88,hd:70,tl:[.05,.02,-1],sl:[0,-.03,-1],kp:[0,-1,0],hand:[.27,.34,.66],ep:[1,.2,-.6]},b:{sl:[0,1,-.18],kp:[0,-1,-.6]},x:()=>[X.box(.36,.07,1.25,0,.50,.25,'pad'),X.box(.06,.47,.06,0,.235,-.2,'frame'),X.box(.06,.47,.06,0,.235,.7,'frame'),X.box(.45,.045,.06,0,.022,-.2,'frame'),X.box(.45,.045,.06,0,.022,.7,'frame'),X.roller(-1,.045)],c:[122,20,3.2,.62,0]},
 pelvica:{f:t=>{const a=lerp(-56,-91,t);return{hip:[.50-.5*Math.cos(a*D),-.42-.5*Math.sin(a*D)*1-.08],th:a,ch:a,hd:lerp(-40,-60,t),foot:[.17,.08,.46],kp:[.12,1,.2],hh:[.36,.955,.15],ep:[1,-.2,-.2]}},x:()=>[X.box(1.1,.09,.32,0,.345,-.56,'pad'),X.box(.05,.3,.05,-.42,.15,-.56,'frame'),X.box(.05,.3,.05,.42,.15,-.56,'frame'),X.barbell({on:'hips',p:[0,.955,.15],r:.2})],c:[66,14,3.2,.45,-.05]},
 abdutora:{a:{hip:[.61,0],th:-8,ch:-12,hd:-6,tl:[.10,-.02,1],sl:[.02,-1,.06],kp:[0,.4,1],hand:[.29,.60,.04],ep:[.4,.1,-1]},b:{tl:[.78,-.02,1],sl:[.16,-1,.1]},x:()=>[X.seat(.50,.06,.42,.42),X.pad(.61,0,-12,.05,.62),X.side()],c:[24,22,3.1,.70,.12]},
 panturrilha:{f:t=>{const b=ball([.11,.18,.10],lerp(-14,36,t));return{hip:[b.foot[1]+.838,b.foot[2]*.6],th:0,...b,hand:[.30,b.foot[1]+1.33,.16],ep:[.5,-1,-.1]}},x:()=>[X.box(.6,.13,.26,0,.065,.13),X.pads()],c:[128,8,3.7,1.0,-.15]},
 pantsentado:{f:t=>{const b=ball([.11,.13,.44],lerp(-16,30,t));return{hip:[.55,0],th:0,ch:6,hd:8,...b,kp:[.1,1,.5],hand:[.16,b.foot[1]+.56,.36],ep:[.5,-.4,-1]}},x:()=>[X.seat(.44,0,.36),X.box(.55,.09,.22,0,.045,.47),X.kneepad()],c:[66,12,3.0,.62,.15]},
 abdominal:{a:{hip:[.125,0],th:-88,ch:-88,hd:-80,foot:[.15,.08,.44],kp:[.1,1,.2],hhd:[.12,1.70,-.05],ep:[1,.05,-.1]},b:{th:-84,ch:-46,hd:-26},x:()=>[X.mat(-.2,1.8)],c:[64,16,2.9,.32,-.15]},
 prancha:{f:t=>{const l=line(.335+.006*Math.sin(t*Math.PI));return{...l,hd:l.ch-14,foot:[.09,.1,0],kp:[0,-1,.2],toe:[0,-.85,.5],ua:[.02,-1,.02],fa:[-.12,-.0,1],ep:[0,-.4,-1]}},x:()=>[X.mat(.75,1.9)],c:[64,14,3.0,.30,.72],iso:1},
 elevpernas:{a:{hip:[.125,0],th:-89,ch:-89,hd:-84,tl:[.05,.04,1],sl:[.0,.04,1],kp:[0,1,0],hand:[.27,.06,.06],ep:[1,.2,0]},b:{th:-94,tl:[.05,1,.14],sl:[.0,1,.18],kp:[0,.1,-1]},x:()=>[X.mat(-.1,2.1)],c:[62,16,3.3,.48,.05]},
 mapa:{a:{hip:[.93,0],th:0,foot:[.14,.08,0],ua:[.42,-1,.0],fa:[.30,-1,.12],ep:[0,0,-1],grip:[0,0,1]},b:{},x:()=>[],c:[0,4,4.1,.92,0]}
};
// ---- aparelhos extras
const link=(a,b,r=.005,m=M.cable)=>{const o=mesh(new T.CylinderGeometry(r,r,1,8),m);return{g:o,u(){span(o,a(),b())}}};
const both=(f,z)=>({g:grp(z.map(k=>k.g)),u(){z.forEach(k=>k.u&&k.u())}});
const pack=(...z)=>both(0,z.flat());
Object.assign(X,{
 post:(x,z,h=2.2,y)=>({g:grp(box(.09,h,.09,M.frame,x,h/2,z),box(.34,.05,.34,M.frame,x,.025,z),...(y?[box(.13,.12,.13,M.rub,x,y,z)]:[]),...Array.from({length:7},(_,i)=>box(.16,.055,.12,i===3?M.blue:M.rub,x+(x>0?.13:x<0?-.13:0),.12+i*.063,z-(x?0:.02))))}),
 cabs(pL,pR){const mk=(p,s)=>{if(!p)return[];const h=cylX(.014,.12,M.steel);return[link(()=>J['h'+s],()=>A(p)),{g:h,u(){h.position.copy(J['h'+s]);h.quaternion.setFromUnitVectors(V(0,1,0),J['ax'+s])}}]};return pack(mk(pL,'L'),mk(pR,'R'))},
 cross(h,z=-.15,x=1.15){return pack(X.post(x,z,2.2,h),X.post(-x,z,2.2,h),X.cabs([x,h,z],[-x,h,z]))},
 rope(p){const k=()=>{const m=mid2();return m.addScaledVector(A(p).sub(m).normalize(),.16)};return pack(link(k,()=>A(p)),link(()=>J.hL,k,.013,M.pad),link(()=>J.hR,k,.013,M.pad))},
 smith(z,h=2.15){return pack({g:grp([-1,1].flatMap(s=>[box(.05,h,.05,M.frame,s*.74,h/2,z),box(.05,h,.05,M.frame,s*.74,h/2,z-.5),box(.05,.05,.75,M.frame,s*.74,.025,z-.2)]),box(1.5,.05,.05,M.frame,0,h,z-.5),box(1.5,.05,.05,M.frame,0,h,z))})},
 lev(x,y,z,o={}){return pack(['L','R'].filter(s=>!o.one||s===o.one).flatMap(s=>{const sg=s==='L'?1:-1,h=cylX(.018,.15,M.rub),at=()=>J['h'+s];return[{g:h,u(){h.position.copy(at());h.quaternion.setFromUnitVectors(V(1,0,0),J['ax'+s])}},link(()=>at().clone().add(V(sg*.07,0,0)),()=>V(sg*x,y,z),.02,M.frame)]}))},
 stack(x,z,h=1.7){return{g:grp(box(.05,h,.05,M.frame,x-.2,h/2,z),box(.05,h,.05,M.frame,x+.2,h/2,z),box(.46,.06,.09,M.frame,x,h,z),box(.6,.05,.3,M.frame,x,.025,z),Array.from({length:9},(_,i)=>box(.3,.062,.1,i===4?M.blue:M.rub,x,.12+i*.07,z)))}},
 d1(s='L'){const o=grp(cylX(.014,.16,M.steel),[-1,1].flatMap(s=>[cylX(.055,.07,M.rub,s*.105,0,0),cylX(.046,.012,M.blue,s*.143,0,0)]));return{g:o,u(){o.position.copy(J['h'+s]);o.quaternion.setFromUnitVectors(V(1,0,0),J['ax'+s])}}},
 dv(d=[0,-.05,0]){const o=grp(cylX(.016,.18,M.steel),[-1,1].flatMap(s=>[cylX(.07,.08,M.rub,s*.12,0,0),cylX(.058,.012,M.blue,s*.163,0,0)]));o.rotation.z=Math.PI/2;return{g:o,u(){o.position.copy(mid2()).add(A(d))}}},
 kb(s,dir=[0,-1,0]){const b=mesh(new T.SphereGeometry(.095,28,20),M.rub),h=mesh(new T.TorusGeometry(.055,.014,10,28),M.steel),c=cylX(.05,.198,M.blue);b.position.y=c.position.y=-.14;h.position.y=-.04;const o=grp(b,h,c);return{g:o,u(){o.position.copy(s?J['h'+s]:mid2());o.quaternion.setFromUnitVectors(V(0,-1,0),A(dir).normalize())}}},
 plate(){const o=grp(cylX(.17,.045,M.rub),cylX(.12,.05,M.blue),cylX(.1,.054,M.rub));o.rotation.y=Math.PI/2;return{g:o,u(){o.position.copy(mid2())}}},
 ez(o={}){const x=[-.6,-.24,-.12,0,.12,.24,.6],y=[0,0,.035,-.005,.035,0,0],g=grp(x.slice(1).map((v,i)=>rod(V(x[i],y[i],0),V(v,y[i+1],0),.013,M.steel)),[-1,1].flatMap(s=>[cylX(.12,.045,M.rub,s*.46,0,0),cylX(.086,.05,M.blue,s*.46,0,0),cylX(.07,.054,M.rub,s*.46,0,0)]));return{g,w:.6,r:.12,u(){g.position.copy(mid2())}}},
 band:(a,b)=>link(a,b,.009,M.blue),
 mine(x,z,o={}){const g=grp([.0,.05].map((k,i)=>{const c=mesh(new T.CylinderGeometry(.17,.17,.045,28),i?M.blue:M.rub);c.position.y=k;return c}));const from=()=>o.one?J.hL.clone():mid2();return pack(link(from,()=>V(x,.05,z),.02,M.steel),{g,u(){const a=from(),b=V(x,.05,z),d=b.clone().sub(a).normalize();g.position.copy(a).addScaledVector(d,o.k||.2);g.quaternion.setFromUnitVectors(V(0,1,0),d)}},{g:box(.2,.08,.2,M.frame,x,.04,z)})},
 trap(){const g=grp([[-.3,-.38,.3,-.38],[-.3,.38,.3,.38],[-.3,-.38,-.52,0],[-.3,.38,-.52,0],[.3,-.38,.52,0],[.3,.38,.52,0]].map(q=>rod(V(q[0],0,q[1]),V(q[2],0,q[3]),.015,M.steel)),[-1,1].flatMap(s=>[cylX(.018,.35,M.steel,s*.68,0,0),cylX(.2,.05,M.rub,s*.68,0,0),cylX(.15,.055,M.blue,s*.68,0,0),cylX(.125,.06,M.rub,s*.68,0,0),rod(V(s*.31,0,-.37),V(s*.31,0,.37),.015,M.steel)]));return{g,w:.86,r:.2,u(){g.position.copy(mid2())}}},
 dips(y=1.15,x=.30){return{g:grp([-1,1].flatMap(s=>[box(.045,.045,.75,M.steel,s*x,y,.05),box(.06,y,.06,M.frame,s*x,y/2,-.3),box(.06,.05,.8,M.frame,s*x,.025,0)]),box(x*2,.05,.05,M.frame,0,.3,-.3))}},
 fpad(y,z,p,a,b,w=.3){const g=new T.Group();g.position.set(0,y,z);g.rotation.x=p*D;g.add(box(w,b-a,.07,M.pad,0,(a+b)/2,.165),box(.06,b-a-.05,.04,M.frame,0,(a+b)/2,.22));return{g}},
 sledz(n,o={}){const N=A(n).normalize(),g=grp(box(.62,.5,.04,M.rub),box(.5,.05,.05,M.frame,0,0,.05));g.quaternion.setFromUnitVectors(V(0,0,1),N);return{g,u(){g.position.copy(J.aL).setX(0).addScaledVector(N,o.d||.1)}}},
 anklecab:(p,s='L')=>{const c=cylX(.052,.05,M.pad);return pack(link(()=>J['a'+s].clone().addScaledVector(J['t2'+s],-.05),()=>A(p)),{g:c,u(){c.position.copy(J['a'+s]).addScaledVector(J['t2'+s],-.05);c.quaternion.setFromUnitVectors(V(0,1,0),J['t2'+s])}})},
 wheel(){return{g:grp(cylX(.09,.05,M.rub),cylX(.06,.055,M.blue),cylX(.013,.34,M.steel)),u(){this.g.position.copy(mid2())}}},
 back(a=.05,b=.62){const o=box(.34,b-a,.07,M.pad);return{g:o,u(){o.position.copy(local('hips',[0,.93+(a+b)/2,-.15]));o.quaternion.copy(B.chest.quaternion)}}},
 eblk(){return pack(['L','R'].map(s=>{const o=box(.10,.13,.12,M.pad);return{g:o,u(){o.position.copy(J['e'+s]).add(V(s==='L'?.075:-.075,0,.02))}}}),['L','R'].map(s=>link(()=>J['e'+s].clone().add(V(s==='L'?.12:-.12,0,0)),()=>J['s'+s].clone().add(V(0,0,-.3)),.02,M.frame)))},
 step:(y,z,w=.6,d=.4)=>({g:box(w,y,d,M.rub,0,y/2,z)})
});
// ---- geradores de movimento
const uv=c=>[Math.cos(c*D),Math.sin(c*D)],fv=c=>[-Math.sin(c*D),Math.cos(c*D)],SH=(hip,c)=>{const u=uv(c),f=fv(c);return[hip[0]+.5*u[0]-.02*f[0],hip[1]+.5*u[1]-.02*f[1]]};
const seatd=(o={})=>({hip:[.57,0],foot:[.2,.08,.44],kp:[.2,1,.6],th:-5,ch:-6,hd:-2,...o});
const chair=(back=-8)=>[X.seat(.46,0),X.pad(.57,0,back,.08,.62),X.leg(.5,-.22)];
const NEU=[0,0,1],HIPH={hhR:[.165,.985,.05],epR:[1,.1,-.6]};
const def=(id,a,b,x,c)=>{E[id]=typeof a==='function'?{f:a,x,c:b}:{a,b,x,c};if(typeof a==='function'){E[id].x=b;E[id].c=x}};
// supino
function press(id,inc,eq,o={}){const c=inc-90,hip=inc<0?[.66,0]:inc<10?[.545,0]:inc<70?[.55,.12]:[.57,0],S=SH(hip,c),f=fv(c),u=uv(c),mac=eq==='maq',d=mac?f:[1,0],g=o.g||(eq==='db'?.36:.33),gt=o.gt||(eq==='db'?.17:g),lo=o.lo!==undefined?o.lo:inc>25?-.05:-.12,dp=o.dp||.175,R=Math.sqrt(.59**2-Math.max(0,gt-.2)**2);
 let a=[S[0]+f[0]*dp+u[0]*lo,S[1]+f[1]*dp+u[1]*lo],b=[S[0]+d[0]*R,S[1]+d[1]*R];if(eq==='smith'){const z=S[1]+.07;a[1]=b[1]=z;b[0]-=.01}if(eq==='db'&&!o.close)a=[S[0]+f[0]*.14+u[0]*-.06,S[1]+f[1]*.14+u[1]*-.06];if(eq==='maq'&&inc>=70)a=[S[0]+f[0]*.2-.08,S[1]+f[1]*.2];
 const ep=[o.epx||.8,-d[0]-u[0]*.35,-d[1]-u[1]*.35],leg=inc<0?{foot:[.13,.50,.62],kp:[.1,1,.1],toe:[0,.6,1]}:inc<10?{foot:[.27,.08,.42],kp:[.35,1,.3]}:inc<70?{foot:[.26,.08,.55],kp:[.3,1,.4]}:{foot:[.22,.08,.46],kp:[.3,1,.6]};
 const P={hip,th:inc<10?c:Math.max(c,-38),ch:c,hd:c+(inc<10?2:8),...leg,ep,...(o.neu?{grip:NEU}:{})},A1={...P,hand:[g,...a]},B1={hand:[gt,...b]};if(o.one){A1.hhR=[.17,1.0,.1];A1.epR=[1,-.3,0]}
 const ben=inc<0?[X.pad(...hip,c,-.10,.86),X.leg(.42,.05),X.leg(.22,-.70),X.box(.05,.5,.05,0,.25,.52,'frame'),X.box(.4,.09,.09,0,.55,.52,'pad')]:inc<10?(o.floor?[]:flat()):inc<70?[X.pad(...hip,c,0,.8),X.seat(.44,.16,.3),X.leg(.7,-.32)]:[X.seat(.46,0),X.pad(...hip,c,.08,.66),X.leg(.5,-.24)];
 def(id,A1,B1,()=>[...ben,...(eq==='bar'?[X.rack(S[1]-.3,Math.max(.9,b[0]+.12)),X.barbell()]:eq==='smith'?[X.smith(a[1]),X.barbell({l:1.9})]:eq==='maq'?[X.lev(.42,S[0]+(inc<70?.55:.75),S[1]-.28),X.box(.9,.05,.05,0,S[0]+(inc<70?.55:.75),S[1]-.28,'frame'),X.box(.06,S[0]+(inc<70?.55:.75),.06,.42,(S[0]+(inc<70?.55:.75))/2,S[1]-.28,'frame'),X.box(.06,S[0]+(inc<70?.55:.75),.06,-.42,(S[0]+(inc<70?.55:.75))/2,S[1]-.28,'frame')]:eq==='cabo'?[X.cross(.25,S[1]+.05)]:o.one?[X.d1('L')]:[X.dumb()])],o.c||[inc<0?48:40,inc<10?26:16])}
press('supino_db',0,'db');press('supino_smith',0,'smith');press('supino_maq',86,'maq',{neu:0});press('supino_cabo',0,'cabo',{g:.38,gt:.12});press('supino_neutro',0,'db',{neu:1,g:.26,gt:.19,close:1,epx:.15});press('supino_uni',0,'db',{one:1});press('supino_fechado',0,'bar',{g:.19,epx:.25});
press('inclinado_bar',35,'bar');press('inclinado_smith',35,'smith');press('inclinado_maq',52,'maq');press('inclinado_cabo',35,'cabo',{g:.38,gt:.12});press('inclinado_neutro',35,'db',{neu:1,g:.26,gt:.19,epx:.15});
press('declinado_bar',-18,'bar',{lo:-.16});press('declinado_db',-18,'db');press('declinado_smith',-18,'smith');
press('declinado_maq',86,'maq');{const e=E.declinado_maq;e.b.hand=[.30,.78,.50];e.a.hand=[.34,.88,.16];e.x=()=>[...chair(-4),X.lev(.42,1.55,-.28),X.box(.9,.05,.05,0,1.55,-.28,'frame'),X.box(.06,1.55,.06,.42,.775,-.28,'frame'),X.box(.06,1.55,.06,-.42,.775,-.28,'frame')]}
{const fl=(id,g,x,neu)=>def(id,{...sup,hip:[.12,0],foot:[.17,.08,.44],kp:[.15,1,.2],hand:[g,.40,-.42],ep:[1,-.6,.3],...(neu?{grip:NEU}:{})},{hand:[neu?.2:g,.70,-.48]},()=>[X.mat(-.2,1.9),x()],[46,22]);fl('supino_chao',.36,()=>X.barbell({r:.17}));fl('supino_chao_db',.34,()=>X.dumb(),1)}
// crucifixos
function fly(id,inc,cab){const c=inc-90,hip=inc<0?[.66,0]:inc<10?[.545,0]:[.55,.12],S=SH(hip,c),k={};press('_t',inc,'db');const e=E._t;delete E._t;const base={...e.a};delete base.hand;const f=fv(c),m=inc<0?[1,.0]:[1,0];
 def(id,{...base,ua:[1,-.05,.05],fa:[.8,.6,.02],ep:[.2,-1,0],grip:[0,0,1]},{ua:[.22,1,.05],fa:[-.22,1,0]},()=>[...e.x().slice(0,-1),cab?X.cross(.25,S[1]+.02):X.dumb()],[30,cab?18:24])}
fly('crucifixo_inc',35);fly('crucifixo_dec',-18);fly('crucifixo_cabo',0,1);fly('crucifixo_inc_cabo',35,1);
def('peckdeck',{...seatd(),ua:[1,-.02,.0],fa:[.75,.05,.75],ep:[1,-.2,-.6],grip:[0,1,0]},{ua:[.22,-.02,1],fa:[-.22,.02,1]},()=>[...chair(-6),X.stack(0,-.55,1.9),X.lev(.2,1.75,-.12),X.box(.44,.05,.5,0,1.76,-.3,'frame')],[26,16]);
{const cr=(id,h,A0,B0,one)=>def(id,{hip:[.91,-.04],th:8,ch:14,hd:4,foot:[.12,.08,.22],footR:[.12,.08,-.24],ep:[.3,-.5,-1],...A0,...(one?HIPH:{})},B0,()=>one?[X.post(1.15,-.15,2.2,h),X.cabs([1.15,h,-.15])]:[X.cross(h)],[20,10]);
 cr('crossover_alto',2.05,{ua:[1,.28,.05],fa:[.9,.25,.4]},{ua:[.22,-.75,.68],fa:[-.36,-.62,.7]});cr('crossover',1.35,{ua:[1,-.02,-.05],fa:[.9,.0,.4]},{ua:[.22,-.12,1],fa:[-.27,.0,1]});cr('crossover_baixo',.22,{ua:[.75,-.7,-.05],fa:[.75,-.55,.35]},{ua:[.15,.12,1],fa:[-.3,.4,1]});cr('crossover_uni',1.35,{ua:[1,-.02,-.05],fa:[.9,.0,.4]},{ua:[.1,-.12,1],fa:[-.5,.0,1]},1)}
def('pullover',{...sup,ua:[-.1,.42,-1],fa:[-.2,.25,-1],ep:[1,.2,.2]},{ua:[-.1,1,-.02],fa:[-.25,1,-.05]},()=>[...flat(),X.dv([0,0,-.02])],[62,18]);
def('pullover_barra',{...sup,ua:[.05,.42,-1],fa:[-.02,.25,-1],ep:[1,.2,.2]},{ua:[.05,1,-.02],fa:[-.02,1,-.05]},()=>[...flat(),X.barbell({l:1.3,r:.12})],[62,18]);
// flexões
function push(id,o={}){const hy=o.hy||0,fy=o.fy||0,g=o.g||.30,kn=o.kn,L=kn?.94:1.35,y0=kn?.06:.1+fy;def(id,t=>{const h=hy+lerp(o.lo||.27,.585,o.iso?1:t),p=Math.asin((h-y0)/L),hb=kn?.43:.86,z1=L*Math.cos(Math.asin((hy+.585-y0)/L))+(o.dz||0),c=90-p/D;const r={hip:[y0+hb*Math.sin(p),hb*Math.cos(p)],th:c,ch:c,hd:c-22,hand:[g,hy+.045,z1],ep:[o.ex===undefined?.8:o.ex,.3,-1]};if(kn)Object.assign(r,{tl:[.02,-Math.sin(p),-Math.cos(p)],sl:[0,.45,-1],kp:[0,-1,.2]});else Object.assign(r,{foot:[.09,.1+fy,0],kp:[0,-1,.2],toe:[0,-.85,.5]});if(o.mc){r.footR=r.foot;r.kpR=r.kp;r.toeR=r.toe;r.foot=[.12,lerp(.1,.2,Math.sin(t*Math.PI*.5)),lerp(0,.62,t)];r.kp=[.2,-.4,1]}return r},()=>[...(o.wall?[]:[X.mat(.62,1.8)]),...(hy?[X.box(.9,hy,.3,0,hy/2,z1of(hy,fy))]:[]),...(fy?[X.box(.6,fy,.35,0,fy/2,-.06)]:[])],[62,15]);if(o.iso)E[id].iso=1}
const z1of=(hy,fy)=>1.35*Math.cos(Math.asin((hy+.585-.1-fy)/1.35));
push('flexao_inclinada',{hy:.42});push('flexao_declinada',{fy:.36,lo:.25});push('flexao_diamante',{g:.05,ex:.5,dz:-.05});push('flexao_aberta',{g:.48,ex:1.4});push('flexao_joelhos',{kn:1});push('prancha_alta',{iso:1,g:.2});push('escalador',{iso:1,g:.2,mc:1});delete E.escalador.iso;
def('flexao_pike',t=>({hip:[.86,.36],th:120,ch:lerp(152,130,t),hd:lerp(165,140,t),foot:[.1,.1,0],kp:[0,-.4,1],toe:[0,-.85,.5],hand:[.30,.045,.88],ep:[1,.3,-.3]}),()=>[X.mat(.45,1.5)],[68,12]);
function dip(id,l0,l1,xx,ex){def(id,t=>{const c=lerp(l0,l1,t),sy=1.19+lerp(.27,.53,t),sz=lerp(.12,.03,t),u=uv(c);return{hip:[sy-.5*u[0],sz-.5*u[1]],th:c*.6,ch:c,hd:c*.5,hand:[.30,1.19,.02],ep:[ex,.2,-1],tl:[.02,-1,.05],sl:[0,-.35,-1],kp:[0,0,1],grip:NEU}},()=>[X.dips(),...xx()],[40,10])}
dip('paralelas',38,18,()=>[],.7);dip('paralelas_triceps',14,2,()=>[],.1);dip('paralelas_assist',20,8,()=>[X.stack(0,-.75,1.6),{g:box(.4,.07,.4,M.pad),u(){this.g.position.copy(J.kL).setX(0).add(V(0,-.09,-.16))}}],.4);
// puxadas
function pull(id,g,gb,o={}){def(id,{...seatd({th:-4,ch:-8,hd:-16}),hand:[g,1.60,.10],ep:o.ep||[.6,-1,-.1],...(o.neu?{grip:NEU}:{}),...(o.one?{handR:[.17,.67,.3],epR:[.6,.2,-1]}:{})},{ch:o.one?-10:-18,hand:gb,ep:o.ep||[.5,-1,-.35]},()=>[X.seat(.46,0),X.box(.42,.09,.1,0,.79,.30,'pad'),X.box(.05,.75,.05,0,.38,.52,'frame'),...(o.x?o.x():[X.tower(.95,2.2,.14),o.one?X.cabs([.1,2.15,.14]):X.cable([0,2.15,.14],o.w||1.05)])],o.c||[142,14])}
pull('puxada_supinada',.2,[.2,1.16,.2],{w:.6,ep:[.1,-1,.3]});pull('puxada_triangulo',.06,[.06,1.16,.24],{w:.14,neu:1,ep:[.5,-1,.1]});pull('puxada_neutra',.3,[.3,1.16,.2],{w:.7,neu:1});pull('puxada_uni',.15,[.26,1.12,.12],{one:1,neu:1});pull('puxada_maq',.40,[.36,1.12,.14],{x:()=>[X.lev(.42,1.95,-.5),X.stack(0,-.75,1.95),X.box(.9,.05,.3,0,1.95,-.62,'frame')],c:[36,12]});
{const sa=(id,x)=>def(id,{hip:[.89,-.12],th:18,ch:24,hd:10,foot:[.12,.08,0],ua:[.08,.42,1],fa:[-.02,.3,1],ep:[.4,-.6,-.3]},{ch:14,ua:[.1,-1,.02],fa:[-.02,-1,.16]},()=>[X.tower(1.2,2.2,.95),x()],[62,10]);sa('pulldown',()=>X.cable([0,2.15,.95],.6));sa('pulldown_corda',()=>X.rope([0,2.15,.95]))}
function chin(id,g,o={}){def(id,{hip:[1.09,-.02],th:0,ch:-4,hd:-14,hand:[g,2.15,0],ep:o.ep,tl:[.02,-1,.06],sl:[-.03,-.75,-.65],...(o.neu?{grip:NEU}:{}),...(o.kn?{sl:[0,-.05,-1],tl:[.02,-1,.1]}:{})},{hip:[1.45,-.10],ch:-12},()=>[X.pullup(),...(o.x?o.x():[])],o.c||[146,6])}
chin('barrafixa_supinada',.19,{ep:[.1,-1,.5]});chin('barrafixa_neutra',.2,{ep:[.4,-1,.1],neu:1,x:()=>[X.box(.03,.03,.3,.2,2.15,0,'frame'),X.box(.03,.03,.3,-.2,2.15,0,'frame')]});chin('barrafixa_assist',.36,{ep:[.6,-1,-.1],kn:1,x:()=>[X.stack(0,-.8,1.7),{g:box(.42,.07,.42,M.pad),u(){this.g.position.copy(J.kL).setX(0).add(V(0,-.09,-.16))}}]});chin('barrafixa_elastico',.36,{ep:[.6,-1,-.1],x:()=>[X.band(()=>V(-.04,2.15,0),()=>J.kR.clone().add(V(0,-.07,0))),X.band(()=>V(.04,2.15,0),()=>J.kR.clone().add(V(0,-.07,0)))]});
def('remada_invertida',t=>{const p=lerp(15,34,t)*D,u=[Math.sin(p),-Math.cos(p)],c=-90+p/D;return{hip:[.1+.85*u[0],.85*u[1]],th:c,ch:c,hd:c+6,foot:[.09,.1,0],kp:[0,1,.2],toe:[0,1,.2],hand:[.32,1.0,-1.17],ep:[.7,-1,.3]}},()=>[X.barbell({l:1.7,r:.001}),X.box(.06,1.15,.06,.74,.575,-1.17,'frame'),X.box(.06,1.15,.06,-.74,.575,-1.17,'frame'),X.box(.06,.05,.7,.74,.025,-1.17,'frame'),X.box(.06,.05,.7,-.74,.025,-1.17,'frame')],[64,14]);
// remadas
const bent=(o={})=>({hip:[.85,-.20],th:48,ch:55,hd:28,foot:[.14,.08,-.02],...o});
const row=(id,g,a,b,x,o={},c=[128,18])=>def(id,{...bent(o.p),hand:[g,...a],ep:o.ep||[.5,.5,-1],...(o.neu?{grip:NEU}:{})},{hand:[o.gb||g,...b]},x,c);
row('remada_supinada',.22,[.60,.22],[.86,.05],()=>[X.barbell()],{ep:[.1,.4,-1]});row('remada_halteres',.25,[.60,.22],[.92,.06],()=>[X.dumb()],{neu:1,ep:[.25,.5,-1]});row('remada_pendlay',.33,[.26,.30],[.80,.24],()=>[X.barbell({r:.2})],{p:{hip:[.80,-.28],th:72,ch:80,hd:50},ep:[.8,.6,-.6]});row('remada_smith',.30,[.60,.16],[.90,.16],()=>[X.smith(.16),X.barbell()],{ep:[.5,.5,-1]});row('remada_kettlebell',.24,[.60,.22],[.92,.06],()=>[X.kb('L'),X.kb('R')],{neu:1,ep:[.25,.5,-1]});
row('remada_cavalinho',.09,[.60,.24],[.84,.13],()=>[X.mine(0,-1.35,{k:-.22})],{neu:1,ep:[.5,.4,-1]});
def('serrote',{hip:[.90,0],th:74,ch:80,hd:55,foot:[.16,.08,-.02],tlR:[.03,-1,.12],slR:[0,-.02,-1],kpR:[0,0,1],handR:[.16,.535,.52],epR:[.5,0,-1],ua:[.1,-1,.02],fa:[.05,-1,.06],ep:[.2,.3,-1],grip:NEU},{ua:[.22,.22,-1],fa:[.02,-1,.12]},()=>[X.box(.30,.07,1.15,-.14,.455,.25,'pad'),X.box(.06,.42,.06,-.14,.21,-.18,'frame'),X.box(.06,.42,.06,-.14,.21,.68,'frame'),X.d1('L')],[54,14]);
const prone=(o={})=>({hip:[.72,-.12],th:48,ch:50,hd:30,foot:[.15,.10,-.60],toe:[0,-.6,.8],kp:[0,-.4,1],...o}),bpr=()=>[X.fpad(.72,-.12,50,-.05,.62),X.leg(.62,.30),X.leg(.36,-.02)];
def('remada_apoiada',{...prone(),ua:[.12,-1,.05],fa:[.05,-1,.1],ep:[.3,.4,-1],grip:NEU},{ua:[.4,.1,-1],fa:[.05,-1,.15]},()=>[...bpr(),X.dumb()],[118,16]);
{const m=(id,o)=>def(id,{...seatd({th:2,ch:4,hd:0}),hand:[o.g,1.06,.60],ep:o.ep,...(o.neu?{grip:[0,1,0]}:{})},{ch:-2,hand:[o.g+.04,1.0,.14]},()=>[X.seat(.46,0),X.box(.26,.36,.07,0,1.0,.24,'pad'),X.box(.05,.95,.05,0,.48,.32,'frame'),X.stack(0,1.0,1.75),X.lev(.40,1.7,.75),X.box(.86,.05,.05,0,1.7,.75,'frame')],[126,14]);m('remada_maq',{g:.18,neu:1,ep:[.25,-.4,-1]});m('remada_maq_aberta',{g:.36,ep:[1,.05,-.8]})}
{const b=E.remadabaixa,lo=(id,g,o={})=>def(id,{...b.a,grip:o.grip||[1,0,0],hand:[g,.86,.63],ep:o.ep||[1,.1,-1],...(o.one?{handR:[.17,.60,.28],epR:[.7,.1,-1]}:{})},{...b.b,hand:[g+.02,.84,.20],ep:o.ep||[1,.1,-1]},()=>[...b.x().slice(0,4),o.one?X.cabs([0,.82,1.28]):X.cable([0,.82,1.28],g*2+.2)],[118,16]);lo('remadabaixa_aberta',.36);lo('remadabaixa_supinada',.2,{ep:[.1,-.5,-1]});lo('remadabaixa_uni',.12,{one:1,grip:[0,1,0],ep:[.2,-.4,-1]});['remadabaixa_aberta','remadabaixa_supinada','remadabaixa_uni'].forEach(k=>E[k].zm=1.18)}
// trapézio e levantamento terra
{const s=E.encolhimento;const sh=(id,ua,fa,x,c)=>def(id,{...stand,shr:-10,ua,fa},{shr:26},x,c||[40,10]);sh('encolhimento_barra',[.18,-1,.12],[.02,-1,.16],()=>[X.barbell()]);sh('encolhimento_smith',[.18,-1,.12],[.02,-1,.16],()=>[X.smith(.12),X.barbell()]);sh('encolhimento_polia',[.12,-1,.12],[-.04,-1,.18],()=>[X.tower(.95,2.1),X.cable([0,.14,.55],.6)],[60,10])}
const terra=(id,a,b,x,c=[52,12])=>def(id,{foot:[.12,.08,0],ep:[.4,0,-1],ua:[.06,-1,.02],fa:[.06,-1,.0],...a},{hip:[.92,0],th:0,ch:-1,hd:0,ua:[.12,-1,.10],fa:[.05,-1,.18],...b},x,c);
terra('terra',{hip:[.56,-.30],th:48,ch:56,hd:28},{},()=>[X.barbell({r:.22})]);terra('terra_sumo',{hip:[.53,-.16],th:32,ch:42,hd:18,foot:[.40,.08,0],toe:[.7,0,1],kp:[1,.1,.7],ua:[-.12,-1,-.02],fa:[-.12,-1,0]},{hip:[.85,-.02],ua:[-.04,-1,.12],fa:[-.12,-1,.16]},()=>[X.barbell({r:.22})]);terra('terra_trap',{hip:[.54,-.20],th:34,ch:42,hd:18,ua:[.2,-1,-.18],fa:[.16,-1,-.14],grip:NEU},{ua:[.2,-1,.02],fa:[.13,-1,.06]},()=>[X.trap()]);terra('terra_parcial',{hip:[.84,-.24],th:46,ch:50,hd:28,ua:[.08,-1,-.16],fa:[.05,-1,-.12]},{},()=>[X.barbell({r:.22}),X.box(.12,.42,.5,.72,.21,.02,'frame'),X.box(.12,.42,.5,-.72,.21,.02,'frame')]);terra('terra_kb',{hip:[.55,-.24],th:42,ch:50,hd:24,foot:[.2,.08,0],toe:[.35,0,1],kp:[.5,.1,1],ua:[-.18,-1,-.04],fa:[-.24,-1,-.02]},{hip:[.905,0],ua:[-.12,-1,.1],fa:[-.28,-1,.14]},()=>[X.kb()]);
const ARMX={hc:[.05,1.33,.17],ep:[1,-.6,.2]};
def('hiperextensao',{hip:[.95,.02],th:62,ch:112,hd:112,tl:[.04,-.72,-.69],sl:[.01,-.72,-.69],kp:[0,-.6,1],toe:[0,-.35,1],...ARMX},{th:45,ch:44,hd:36},()=>[X.box(.05,.75,.05,0,.38,.17,'frame'),(()=>{const o=box(.44,.3,.09,M.pad,0,.80,.10);o.rotation.x=44*D;return{g:o}})(),X.box(.05,.05,1.1,0,.03,-.2,'frame'),X.box(.4,.05,.3,0,.12,-.6,'rub'),X.roller(-1,.045)],[66,10]);E.hiperextensao.x=(f=>()=>f().slice(0,4))(E.hiperextensao.x);
def('superman',{hip:[.11,0],th:88,ch:88,hd:80,tl:[.08,.0,-1],sl:[.03,.0,-1],kp:[0,-1,0],ua:[.2,-.02,1],fa:[.1,-.02,1],ep:[1,0,0]},{ch:70,hd:52,tl:[.08,.24,-1],sl:[.03,.24,-1],ua:[.2,.22,1],fa:[.1,.2,1]},()=>[X.mat(.1,2.2)],[66,14]);
def('bomdia',{hip:[.87,-.26],th:62,ch:70,hd:45,foot:[.15,.08,0],hc:[.36,1.455,-.125],ep:[.2,-1,-.7]},{hip:[.92,0],th:0,ch:2,hd:0},()=>[X.barbell({on:'chest',p:[0,1.455,-.125],l:2,r:.2})],[58,12]);
// ombros
const OH=(id,o)=>{const y=o.st?.355:0,base=o.st?{...stand,ch:-3,hd:-3}:seatd();def(id,{...base,hand:[o.g,1.12+y,o.z===undefined?.10:o.z],ep:o.ep||[.6,-1,.2],...(o.neu?{grip:NEU}:{}),...(o.one?HIPH:{}),...(o.a||{})},{hand:[o.gt||o.g,1.63+y,o.zt===undefined?-.02:o.zt],ep:[1,-.2,.2],...(o.b||{})},()=>[...(o.st?[]:o.nob?[X.seat(.46,0)]:chair()),...o.x()],o.c||[28,o.st?8:12])};
OH('desenv_db_pe',{st:1,g:.40,gt:.2,z:.04,ep:[.8,-1,.1],x:()=>[X.dumb()]});OH('desenv_barra',{g:.34,z:.12,x:()=>[X.rack(-.32,1.5),X.barbell()]});OH('militar',{st:1,g:.32,z:.13,x:()=>[X.barbell()]});OH('desenv_smith',{g:.34,z:.07,zt:.07,x:()=>[X.smith(.07),X.barbell()]});OH('desenv_maq',{g:.36,z:.05,x:()=>[X.lev(.44,1.35,-.5),X.stack(0,-.7,1.6),X.box(.9,.05,.2,0,1.35,-.55,'frame')],c:[36,12]});OH('arnold',{g:.13,gt:.2,z:.27,ep:[.2,-1,.4],a:{hand:[.13,1.16,.26]},x:()=>[X.dumb()],c:[34,12]});OH('desenv_kb',{st:1,one:1,g:.24,gt:.2,z:.10,neu:1,x:()=>[X.kb('L',[.5,-.2,-.6])]});OH('desenv_neutro',{g:.27,gt:.2,z:.10,neu:1,ep:[.15,-1,.4],x:()=>[X.dumb()],c:[40,12]});OH('desenv_elastico',{st:1,g:.34,gt:.24,z:.06,x:()=>[X.band(()=>J.hL,()=>J.aL.clone().add(V(0,-.07,.04))),X.band(()=>J.hR,()=>J.aR.clone().add(V(0,-.07,.04)))]});
def('landmine',{...stand,hip:[.91,-.03],th:4,ch:6,foot:[.13,.08,-.2],footR:[.13,.08,.22],hand:[.24,1.36,.17],ep:[.3,-1,0],...HIPH},{ch:10,hand:[.12,1.74,.46],ep:[.6,-1,.1]},()=>[X.mine(.12,1.7,{one:1,k:.13})],[62,10]);
const LR=(id,base,x,o={},c=[18,10])=>def(id,{...base,ua:[.24,-1,.05],fa:[.10,-1,.2],ep:[.1,0,-1],grip:NEU,...(o.a||{})},{ua:[1,.02,.12],fa:[1,0,.38],ep:[0,-.2,-1],...(o.b||{})},x,c);
LR('elevlateral_sentado',seatd({th:0,ch:0}),()=>[X.seat(.46,0),X.dumb()]);LR('elevlateral_polia',{...stand,...HIPH},()=>[X.post(-.95,.12,1.6,.16),X.cabs([-.95,.16,.12])],{a:{ua:[.12,-1,.14],fa:[-.18,-1,.25]}},[14,10]);LR('elevlateral_uni',{...stand,...HIPH},()=>[X.d1('L')]);LR('elevlateral_maq',seatd(),()=>[...chair(-6),X.stack(0,-.6,1.6),X.eblk()],{a:{ua:[.22,-1,.05],fa:[.05,-.1,1]},b:{ua:[1,.0,.05],fa:[.05,-.05,1]}},[28,14]);LR('elevlateral_elastico',stand,()=>[X.band(()=>J.hL,()=>J.aL.clone().add(V(0,-.07,.04))),X.band(()=>J.hR,()=>J.aR.clone().add(V(0,-.07,.04)))]);
const FR=(id,x,o={},c=[52,10])=>def(id,{...stand,ua:[.05,-1,.12],fa:[-.05,-1,.22],ep:[.2,0,-1],...(o.a||{})},{ch:-3,ua:[-.02,.0,1],fa:[-.12,.08,1],ep:[.3,-1,0],...(o.b||{})},x,c);
FR('elevfrontal_barra',()=>[X.barbell({l:1.3,r:.12})]);FR('elevfrontal_anilha',()=>[X.plate()],{a:{ua:[-.06,-1,.14],fa:[-.12,-1,.3],grip:[0,1,0]},b:{ua:[-.1,.0,1],fa:[-.14,.06,1],grip:[0,1,0]}});FR('elevfrontal_polia',()=>[X.post(0,-.75,1.7,.16),X.cable([0,.16,-.70],.3)],{a:{foot:[.2,.08,0],ua:[-.02,-1,.14],fa:[-.14,-1,.24]},b:{ua:[-.06,.0,1],fa:[-.15,.08,1]}},[66,10]);
def('peckdeck_inv',{...seatd({th:2,ch:3}),ua:[.12,.0,1],fa:[.02,.02,1],ep:[1,-.1,0],grip:[0,1,0]},{ua:[1,.0,-.05],fa:[1,.02,.22]},()=>[X.seat(.46,-.02),X.box(.28,.5,.07,0,.98,.22,'pad'),X.box(.05,.95,.05,0,.48,.3,'frame'),X.stack(0,.95,1.9),X.lev(.16,1.7,.35),X.box(.4,.05,.65,0,1.72,.65,'frame')],[140,16]);
def('invertido_polia',{...stand,ua:[-.35,.05,1],fa:[-.6,.05,1],ep:[1,0,-.3]},{ua:[1,.02,.0],fa:[1,.0,.25]},()=>[X.post(1.15,.3,2.2,1.5),X.post(-1.15,.3,2.2,1.5),X.cabs([-1.15,1.5,.3],[1.15,1.5,.3])],[150,12]);
def('invertido_banco',{...prone(),ua:[.12,-1,.05],fa:[-.02,-1,.1],ep:[.8,.3,-.3],grip:NEU},{ua:[1,.1,.1],fa:[1,-.12,.12]},()=>[...bpr(),X.dumb()],[128,18]);
def('facepull',{...stand,ch:-3,ua:[.02,.12,1],fa:[-.1,.08,1],ep:[1,.2,0],grip:[0,1,0]},{ch:-6,ua:[1,.08,-.02],fa:[-.55,.42,.72]},()=>[X.tower(1.35,2.1),X.rope([0,1.62,1.28])],[122,12]);
def('elastico_abrir',{...stand,ua:[.1,.0,1],fa:[-.02,.0,1],ep:[1,-.2,0]},{ua:[1,.0,.1],fa:[1,.0,.15]},()=>[X.band(()=>J.hL,()=>J.hR)],[30,10]);
const UR=(id,x,g=0)=>def(id,{...stand,ua:[.02-g*-.2,-1,.12],fa:[-.12+g*.2,-1,.16],ep:[1,.2,0]},{ua:[1,.12,.22],fa:[-.78+g*.4,-.72,.12],ep:[1,.6,0]},x,[24,8]);
UR('remada_alta',()=>[X.barbell({l:1.3,r:.13})]);UR('remada_alta_polia',()=>[X.tower(.95,2.1),X.cable([0,.14,.55],.5)]);E.remada_alta_polia.c=[66,10];UR('remada_alta_db',()=>[X.dumb()],.4);
def('rotacao_externa',{...stand,ua:[.03,-1,.02],fa:[-.62,.02,.75],ep:[0,0,-1],...HIPH},{fa:[.85,.02,.5]},()=>[X.post(-1.05,.25,1.7,1.12),X.cabs([-1.05,1.12,.25])],[16,14]);
// bíceps
const CU={ua:[.12,-1,.02],fa:[.07,-1,.16],ep:[0,0,-1]},CB={ch:-2,ua:[.10,-1,.16],fa:[.04,.92,.42]},RD={uaR:[.18,-1,0],faR:[.06,-1,.12]};
const curl=(id,x,a={},b={},c=[36,10])=>def(id,{...stand,...CU,...a},{...CB,...b},x,c),low=()=>X.tower(.95,2.1);
curl('rosca_w',()=>[X.ez()],{ua:[.05,-1,.02],fa:[.0,-1,.16]},{ua:[.04,-1,.16],fa:[-.02,.92,.42]});curl('rosca_halteres',()=>[X.dumb()],{ua:[.2,-1,0],fa:[.12,-1,.12]});curl('rosca_alternada',()=>[X.dumb()],{...RD,ua:[.18,-1,0],fa:[.06,-1,.12]});curl('rosca_polia',()=>[low(),X.cable([0,.14,.55],.5)],{},{},[60,10]);curl('rosca_polia_corda',()=>[low(),X.rope([0,.14,.55])],{ua:[.04,-1,.02],fa:[-.08,-1,.2],grip:NEU},{ua:[.03,-1,.12],fa:[-.08,.85,.52],grip:[0,1,.3]},[60,10]);curl('rosca_polia_uni',()=>[low(),X.cabs([.1,.14,.55])],{...HIPH},{},[56,10]);curl('rosca_inversa',()=>[X.barbell({l:1.3,r:.12})]);curl('rosca_inversa_polia',()=>[low(),X.cable([0,.14,.55],.5)],{},{},[60,10]);curl('rosca_kb',()=>[X.kb('L'),X.kb('R')],{ua:[.2,-1,0],fa:[.12,-1,.12]},{fa:[.08,.75,.62]});curl('martelo_alternado',()=>[X.dumb()],{...RD,ua:[.18,-1,0],fa:[.06,-1,.12],grip:NEU},{fa:[.02,.85,.52],grip:[0,1,.3],gripR:NEU});curl('rosca_elastico',()=>[X.band(()=>J.hL,()=>J.aL.clone().add(V(0,-.07,.04))),X.band(()=>J.hR,()=>J.aR.clone().add(V(0,-.07,.04)))],{ua:[.14,-1,0],fa:[.08,-1,.14]});
E.martelo_alternado.a.gripR=NEU;
def('rosca_dupla_alta',{...stand,ua:[1,.03,.05],fa:[1,.06,.0],ep:[.0,-1,.1]},{fa:[-.62,.78,.02]},()=>[X.cross(1.62,0,1.3)],[14,8]);
const scp=()=>[X.seat(.46,-.1,.34),(()=>{const o=box(.52,.36,.08,M.pad,0,.83,.26);o.rotation.x=-46*D;return{g:o}})(),X.box(.06,.78,.06,0,.39,.32,'frame'),X.box(.4,.05,.6,0,.025,.2,'frame')];
const scott=(id,x,o={})=>def(id,{...seatd({hip:[.57,-.16],th:8,ch:18,hd:14}),foot:[.2,.08,.30],kp:[.6,1,.4],ua:[.0,-.76,.66],fa:[-.02,-.55,.84],ep:[0,-.6,-.6],...(o.one?{handR:[.16,.86,.27],epR:[1,0,0]}:{}),...(o.neu?{grip:NEU}:{})},{fa:[-.02,.97,.0]},()=>[...scp(),...x()],[52,14]);
scott('scott_w',()=>[X.ez()]);scott('scott_db',()=>[X.d1('L')],{one:1});scott('scott_maq',()=>[X.lev(.36,.80,.18),X.stack(0,.85,1.4)]);
def('concentrada',{...seatd({th:22,ch:48,hd:40}),foot:[.40,.08,.36],kp:[1,.8,.6],ua:[.08,-1,.12],fa:[.0,-1,.08],ep:[.3,0,-1],handR:[.32,.60,.32],epR:[1,.2,0]},{fa:[-.30,.72,.62]},()=>[X.box(.36,.07,.9,0,.425,-.2,'pad'),X.leg(.4,-.5),X.leg(.4,.1),X.d1('L')],[28,12]);
def('rosca_inclinada',{hip:[.55,.12],th:-34,ch:-40,hd:-28,foot:[.24,.08,.55],kp:[.3,1,.4],ua:[.16,-1,-.04],fa:[.10,-1,.06],ep:[0,0,-1]},{ua:[.16,-1,.02],fa:[.06,.72,.7]},()=>[X.pad(.55,.12,-40,0,.8),X.seat(.44,.16,.3),X.leg(.7,-.32),X.dumb()],[54,12]);
def('rosca_spider',{...prone(),ua:[.04,-1,.08],fa:[.0,-1,.16],ep:[0,0,-1]},{fa:[.0,.62,.78]},()=>[...bpr(),X.ez()],[62,12]);
const wrist=(id,x,a,b)=>def(id,{...seatd({hip:[.50,-.1],th:16,ch:36,hd:30}),foot:[.15,.08,.34],kp:[.1,1,.4],ua:[.0,-.98,.15],fa:[-.06,.02,1],ep:[.3,-.3,-1],wr:a},{wr:b},()=>[X.box(.36,.07,.9,0,.355,-.3,'pad'),X.leg(.33,-.6),X.leg(.33,0),x()],[58,16]);
wrist('rosca_punho',()=>X.barbell({l:1,r:.09}),-42,48);wrist('rosca_punho_inv',()=>X.barbell({l:1,r:.07}),-46,38);
def('fazendeiro',t=>({hip:[.87,0],th:2,ch:0,foot:[.09,.08+.05*Math.sin(t*Math.PI),lerp(-.24,.24,t)],footR:[.09,.08+.05*Math.sin(t*Math.PI),lerp(.24,-.24,t)],ua:[.24,-1,.0],fa:[.1,-1,.08],ep:[0,0,-1],grip:NEU}),()=>[X.dumb()],[44,8]);
// tríceps
const PD=(id,x,a={},b={},c=[66,10])=>def(id,{hip:[.91,-.05],th:6,ch:12,hd:4,foot:[.12,.08,0],ua:[.10,-1,.12],fa:[-.10,.42,.9],ep:[.1,0,-1],...a},{ua:[.10,-1,.06],fa:[-.05,-1,.16],...b},()=>[X.tower(.95,2.2,.36),...x()],c);
PD('pulley_corda',()=>[X.rope([0,2.15,.36])],{fa:[-.28,.42,.9],grip:[0,1,.2]},{fa:[.06,-1,.12],grip:NEU});PD('pulley_v',()=>[X.cable([0,2.15,.36],.34)],{fa:[-.2,.42,.9]},{fa:[-.18,-1,.16]});PD('pulley_inversa',()=>[X.cable([0,2.15,.36],.42)]);PD('pulley_uni',()=>[X.cabs([.12,2.15,.36])],HIPH);E.pulley_corda.zm=E.pulley_v.zm=E.pulley_inversa.zm=E.pulley_uni.zm=1.05;
const TS=(id,x,a={},b={},c=[60,20])=>def(id,{...sup,ua:[.02,1,-.22],fa:[0,-.42,-1],ep:[.1,.4,1],...a},{ua:[.02,1,-.14],fa:[-.03,1,-.1],...b},()=>[...flat(),...x()],c);
TS('testa_db',()=>[X.dumb()],{grip:NEU,ua:[.05,1,-.22],fa:[.05,-.42,-1]},{});TS('testa_w',()=>[X.ez()],{ua:[-.05,1,-.22],fa:[-.03,-.42,-1]},{ua:[-.05,1,-.14],fa:[-.06,1,-.1]});TS('testa_polia',()=>[X.tower(-1.7,1.6),X.cable([0,.3,-1.62],.4)]);
const FRc=(id,base,x,a={},b={},c=[62,10])=>def(id,{...base,ua:[-.12,1,.02],fa:[-.12,-.62,-1],ep:[.3,-.2,1],...a},{ua:[-.12,1,.0],fa:[-.24,1,-.02],...b},x,c);
FRc('frances_db',seatd(),()=>[...chair(-4),X.dv([0,-.03,-.03])]);FRc('frances_barra',seatd(),()=>[...chair(-4),X.ez()],{ua:[-.02,1,.02],fa:[-.06,-.62,-1]},{ua:[-.02,1,0],fa:[-.08,1,-.02]});FRc('frances_uni',seatd(HIPH),()=>[X.seat(.46,0),X.d1('L')],{ua:[.05,1,.02],fa:[-.3,-.6,-1]},{ua:[.05,1,0],fa:[-.02,1,0]});
FRc('frances_polia',{hip:[.88,-.02],th:20,ch:32,hd:24,foot:[.12,.08,.26],footR:[.12,.08,-.30]},()=>[X.tower(-1.15,2.2),X.rope([0,1.95,-1.07])],{ua:[-.04,.62,.8],fa:[-.1,.45,-1],ep:[.2,-1,.6]},{ua:[-.04,.5,1],fa:[-.05,.42,1]},[70,10]);
const KI=(id,x,o={})=>def(id,{...bent({th:52,ch:62,hd:40}),...(o.one?{handR:[.16,.62,.12],epR:[.6,0,-.6],foot:[.13,.08,-.2],footR:[.13,.08,.14]}:{}),ua:[.12,.1,-1],fa:[.02,-1,.12],ep:[.1,1,.1],grip:NEU},{fa:[.05,.02,-1]},()=>x(),[74,14]);
KI('coice_triceps',()=>[X.dumb()]);KI('coice_triceps_polia',()=>[X.post(.2,1.15,1.7,.75),X.cabs([.2,.75,1.1])],{one:1});
def('triceps_maq',{...seatd({ch:6,th:2}),hand:[.27,.96,.10],ep:[.2,.2,-1],grip:NEU},{hand:[.26,.62,.10]},()=>[...chair(2),X.stack(0,-.6,1.5),X.lev(.40,1.15,-.40),X.box(.85,.05,.2,0,1.15,-.48,'frame')],[56,14]);
// agachamentos
const SQ=(id,x,a={},b={},c=[42,12])=>def(id,{hip:[.48,-.27],th:36,ch:33,hd:12,foot:[.18,.08,0],toe:[.32,0,1],kp:[.42,.1,1],...a},{hip:[.905,0],th:2,ch:3,hd:2,...b},x,c);
const HB={hc:[.36,1.455,-.125],ep:[.2,-1,-.7]},GOB={hc:[.045,1.30,.21],ep:[.5,-1,.2],grip:[0,1,0]},SIDE={ua:[.2,-1,0],fa:[.08,-1,.05],ep:[0,0,-1],grip:NEU},FRONT={hand:[.12,1.1,.5],ua:undefined};
SQ('agach_frontal',()=>[X.barbell({on:'chest',p:[0,1.47,.105],l:2,r:.22})],{th:22,ch:18,hip:[.47,-.22],hc:[.27,1.47,.12],ep:[.2,-.35,1]},{ch:0});SQ('goblet',()=>[X.dv([0,-.06,.03])],{th:24,ch:18,hip:[.46,-.22],...GOB});SQ('goblet_kb',()=>[X.kb()],{th:24,ch:18,hip:[.46,-.22],...GOB});SQ('agach_smith',()=>[X.smith(-.12),X.barbell({on:'chest',p:[0,1.455,-.125],l:1.9,r:.2})],{...HB,th:14,ch:10,hip:[.48,-.09],foot:[.18,.08,.24]},{hip:[.90,.02],th:-2,ch:-1,foot:[.18,.08,.24]});
SQ('agach_livre',()=>[],{ua:[-.02,-.05,1],fa:[-.14,0,1],ep:[.3,-1,0],hip:[.47,-.28]},{ua:[.15,-1,.05],fa:[.05,-1,.12]});SQ('agach_db',()=>[X.dumb()],{...SIDE,ua:[.22,-1,-.05]},{});SQ('agach_banco',()=>[X.box(.8,.38,.35,0,.19,-.42,'rub'),X.barbell({on:'chest',p:[0,1.455,-.125],l:2,r:.22})],{...HB,hip:[.49,-.36],th:42,ch:38});
SQ('agach_sumo',()=>[X.dv([0,-.12,0])],{hip:[.52,-.12],th:14,ch:12,hd:6,foot:[.44,.08,0],toe:[.8,0,1],kp:[1,.1,.7],ua:[-.2,-1,.05],fa:[-.26,-1,.05],ep:[1,0,-.5]},{hip:[.83,0],foot:[.44,.08,0]},[26,10]);SQ('agach_salto',t=>[],{ua:[.1,-.8,-.6],fa:[.05,-.8,-.3],ep:[0,0,-1],hip:[.52,-.24]},{hip:[1.10,.0],foot:[.14,.30,0],toe:[.05,-.6,.8],ua:[.1,-.2,1],fa:[0,0,1]});SQ('agach_unipodal',()=>[],{hip:[.46,-.22],th:30,ch:34,hd:14,foot:[.05,.08,0],tlR:[0,.05,1],slR:[0,0,1],ua:[0,.05,1],fa:[-.1,0,1],ep:[.4,-1,0]},{hip:[.90,-.01],tlR:[0,-.75,.7],slR:[0,-.6,.7]},[60,10]);
{const n=[.866,-.5],k=(d)=>[.30+d*n[0]-.075,.46+d*n[1]-.13];def('hack',{hip:k(.40),th:-26,ch:-30,hd:-22,foot:[.17,.30,.46],toe:[.2,.5,.87],kp:[.4,.3,1],hc:[.25,1.50,.05],ep:[.5,-1,.4]},{hip:k(.78)},()=>[X.back(-.05,.66),{g:(()=>{const o=box(.7,.05,.5,M.rub,0,.19,.52);o.rotation.x=-30*D;return o})()},...[-1,1].map(s=>({g:rod(V(s*.33,.1,.5),V(s*.33,1.75,-.45),.024,M.frame)})),X.box(.72,.05,.06,0,1.72,-.45,'frame'),X.box(.05,1.7,.05,.33,.85,-.47,'frame'),X.box(.05,1.7,.05,-.33,.85,-.47,'frame'),X.box(.72,.05,1.0,0,.025,.05,'frame')],[60,12])}
def('bulgaro',{hip:[.49,-.10],th:10,ch:14,hd:6,foot:[.10,.08,.24],footR:[.09,.53,-.66],toeR:[0,-.15,-1],kpR:[.05,-1,.35],kp:[.05,.3,1],...SIDE},{hip:[.80,-.10],th:4,ch:4},()=>[X.box(.9,.08,.32,0,.42,-.76,'pad'),X.box(.05,.38,.05,.38,.19,-.76,'frame'),X.box(.05,.38,.05,-.38,.19,-.76,'frame'),X.dumb()],[62,10]);
const LU=(id,x,a={},b={},c=[62,10])=>def(id,{...E.afundo.a,...a},{hip:[.80,0],...b},x,c),nn=o=>{for(const k in o)if(o[k]===undefined)delete o[k];return o};
{const nb={ua:undefined,fa:undefined,grip:undefined};LU('afundo_barra',()=>[X.barbell({on:'chest',p:[0,1.455,-.125],l:2,r:.2})],{...HB});nn(Object.assign(E.afundo_barra.a,nb));LU('afundo_smith',()=>[X.smith(-.12),X.barbell({on:'chest',p:[0,1.455,-.125],l:1.9,r:.2})],{...HB,th:0,ch:0});nn(Object.assign(E.afundo_smith.a,nb));LU('afundo_livre',()=>[],{hhR:[.165,.985,.05],hh:[.165,.985,.05],ep:[1,.1,-.6]});nn(Object.assign(E.afundo_livre.a,nb))}
LU('afundo_reverso',()=>[X.dumb()],{foot:[.10,.08,.15],footR:[.10,.16,-.69],hip:[.48,-.27]},{hip:[.92,.12],footR:[.10,.08,.15],toeR:[.05,0,1],kpR:[.05,.3,1]});LU('passada',()=>[X.dumb()],{},{hip:[.92,.42],footR:[.10,.08,.40],toeR:[.05,0,1],kpR:[.05,.3,1]});
def('afundo_lateral',{hipx:.26,hip:[.52,-.22],th:32,ch:36,hd:14,foot:[.48,.08,0],footR:[.48,.08,0],toe:[.2,0,1],kp:[.4,.1,1],kpR:[.2,0,1],...GOB},{hipx:0,hip:[.80,0],th:4,ch:4},()=>[X.dv([0,-.06,.03])],[22,10]);
def('stepup',{hip:[.90,-.08],th:12,ch:18,foot:[.10,.44,.34],footR:[.10,.08,-.14],kp:[.1,.2,1],...SIDE},{hip:[1.26,.32],th:2,ch:2,footR:[.10,.44,.30]},()=>[X.step(.36,.40,.7,.42),X.dumb()],[62,10]);
def('parede',t=>({hip:[.52+.004*t,0],th:0,ch:0,foot:[.13,.08,.44],kp:[.1,.6,1],hand:[.18,.62,.26],ep:[.6,.1,-1]}),()=>[X.box(1.5,2,.06,0,1,-.17,'frame')],[56,10]);E.parede.iso=1;
// leg press e máquinas
{const L=E.legpress,lp=(id,a,b,x)=>{def(id,{...L.a,...a},{...L.b,...b},x||L.x,[60,14]);E[id].zm=1.4};lp('legpress_uni',{footR:[.24,.08,.42],kpR:[.4,1,.4],toeR:[.2,0,1]},{});lp('legpress_alto',{foot:[.21,.82,.22]},{foot:[.21,1.05,.42]});lp('legpress_aberto',{foot:[.27,.74,.28],toe:[.6,.7,-.6],kp:[1,.8,.1]},{foot:[.27,.95,.49]});lp('panturrilha_leg',{foot:[.13,.965,.50],toe:[.05,.92,-.25]},{foot:[.13,.965,.50],toe:[.05,.38,-1+1.6]},()=>[...L.x().slice(0,4),(()=>{const n=V(0,S2,S2),g=grp(box(.62,.42,.04,M.rub),box(.5,.05,.05,M.frame,0,0,.05));g.quaternion.setFromUnitVectors(V(0,0,1),n);return{g:grp(g,[-1,1].map(q=>rod(V(q*.34,.05,-.05),V(q*.34,1.5,1.4),.02,M.frame))),u(){g.position.copy(local('ftL',[.13,0,.10])).setX(0).addScaledVector(n,.03)}}})()]);E.panturrilha_leg.b.toe=[.05,.62,.78];E.panturrilha_leg.c=[84,8];E.panturrilha_leg.zm=1.1;}
{const lh=(id,a,b)=>{def(id,{hip:[.57,0],th:-14,ch:-22,hd:-12,foot:[.15,.66,.50],toe:[.08,1,.05],kp:[.25,1,.1],hand:[.30,.55,.08],ep:[.5,.1,-1],...a},{foot:[.15,.66,.80],...b},()=>[X.seat(.46,0,.42,.44),X.pad(.57,0,-22,.02,.75,.4),X.sledz([0,0,1]),X.stack(0,-.72,1.6),X.box(.06,.06,1.5,0,.12,.5,'frame'),X.box(.06,.3,.06,0,.25,1.2,'frame')],[66,14]);E[id].zm=1.1};lh('legpress_horizontal',{},{})}
{const e=E.extensora;def('extensora_uni',{...e.a,slR:[0,-1,-.12],tlR:[.07,-.03,1]},{...e.b},()=>[...e.x().slice(0,2),{...(()=>{const a=cylX(.05,.18,M.pad);const l=rod(V(0,0,0),V(0,1,0),.016,M.frame);return{g:grp(a,l),u(){const p=J.aL.clone().addScaledVector(J.t2L,-.05).addScaledVector(J.k2L,.09);a.position.copy(p);span(l,V(.26,J.kL.y,J.kL.z),V(.26,p.y,p.z))}}})()}],[62,12]);
 def('flexora_sentada',{...e.a,sl:[0,-.08,1],kp:[0,1,.1]},{sl:[0,-1,-.38],kp:[0,.5,1]},()=>[...e.x().slice(0,2),X.roller(-1),X.box(.4,.07,.09,0,.74,.32,'pad'),X.box(.04,.25,.04,.24,.62,.32,'frame')],[62,12])}
{const e=E.flexora;def('flexora_uni',{...e.a,slR:[0,-.03,-1],tlR:[.05,.02,-1]},{...e.b,kpR:[0,-1,0]},()=>[...e.x().slice(0,5),(()=>{const a=cylX(.045,.18,M.pad),l=rod(V(0,0,0),V(0,1,0),.016,M.frame);return{g:grp(a,l),u(){const p=J.aL.clone().addScaledVector(J.t2L,-.05).addScaledVector(J.k2L,-.085);a.position.copy(p);span(l,V(.24,J.kL.y,J.kL.z),V(.24,p.y,p.z))}}})()],[122,20])}
const HOLD={hand:[.20,1.12,.44],ep:[.5,-1,-.1]};
def('flexora_pe',{hip:[.92,0],th:8,ch:16,hd:8,footR:[.1,.08,0],tl:[.03,-1,.04],sl:[0,-1,-.03],kp:[0,0,1],...HOLD},{sl:[0,.25,-1]},()=>[X.stack(0,.72,1.6),X.box(.4,.09,.09,0,.66,.12,'pad'),X.box(.05,.66,.05,0,.33,.2,'frame'),X.box(.5,.04,.04,0,1.12,.44,'steel'),(()=>{const a=cylX(.045,.18,M.pad);return{g:a,u(){a.position.copy(J.aL).addScaledVector(J.t2L,-.05).addScaledVector(J.k2L,-.085)}}})()],[112,10]);
def('nordica',t=>{const a=lerp(58,4,t);return{hip:[.07+.43*Math.cos(a*D),.43*Math.sin(a*D)],th:a,ch:a,hd:a-10,tl:[.02,-Math.cos(a*D),-Math.sin(a*D)],sl:[.01,.03,-1],kp:[0,0,1],toe:[0,-.8,-.3],hc:[.16,1.32,.30],ep:[.4,-1,0]}},()=>[X.mat(.2,1.6),X.box(.6,.09,.09,0,.20,-.36,'pad'),X.box(.05,.2,.05,.32,.1,-.36,'frame'),X.box(.05,.2,.05,-.32,.1,-.36,'frame')],[66,12]);
def('swing',{hip:[.80,-.30],th:58,ch:62,hd:34,foot:[.22,.08,0],toe:[.3,0,1],kp:[.3,0,1],ua:[-.2,-.9,-.42],fa:[-.24,-.75,-.62],ep:[1,0,-.3]},{hip:[.90,.02],th:-3,ch:-4,hd:0,ua:[-.18,-.12,1],fa:[-.22,-.05,1],ep:[1,-.5,0]},()=>[{g:X.kb().g}],[66,10]);E.swing.x=()=>{const k=X.kb();return[{g:k.g,u(){const m=mid2(),d=m.clone().sub(J.sL.clone().add(J.sR).multiplyScalar(.5)).normalize();k.g.position.copy(m);k.g.quaternion.setFromUnitVectors(V(0,-1,0),d)}}]};
const STF=(id,a,x,b={},c=[72,12])=>def(id,{...E.stiff.a,...a},{...E.stiff.b,...b},x,c);
STF('stiff_db',{},()=>[X.dumb()]);STF('stiff_smith',{hip:[.86,-.28],ua:[.05,-1,-.12],fa:[.05,-1,-.06]},()=>[X.smith(.13),X.barbell()]);STF('stiff_kb',{ua:[-.14,-1,-.22],fa:[-.24,-1,-.16]},()=>[X.kb()],{ua:[-.12,-1,.1],fa:[-.28,-1,.14]});STF('stiff_uni',{hip:[.88,-.10],tlR:[0,-.12,-1],slR:[0,-.15,-1],kpR:[0,-1,0],foot:[.04,.08,0]},()=>[X.dumb()],{tlR:[0,-1,-.12],slR:[0,-.92,-.4],kpR:[0,0,1]});STF('romeno',{hip:[.80,-.30],th:58,ch:64,hd:40,ua:[.05,-1,-.14],fa:[.05,-1,-.08]},()=>[X.barbell()]);
def('pullthrough',{hip:[.80,-.24],th:62,ch:70,hd:42,foot:[.24,.08,0],toe:[.2,0,1],ua:[-.2,-.8,-.55],fa:[-.24,-.6,-.75],ep:[1,0,0],grip:NEU},{hip:[.90,.02],th:-2,ch:-2,hd:0,ua:[-.14,-1,.12],fa:[-.24,-1,.05]},()=>[X.stack(0,-1.3,1.8),X.rope([0,.2,-1.22])],[66,12]);
// glúteos
{const pv=(id,o={})=>{def(id,t=>{const r=E.pelvica.f(t);delete r.hh;if(o.arm==='bar')r.hh=[.36,.955,.15];else r.hand=[.48,.42,-.5];r.ep=[1,.2,.3];if(o.one){r.tl=[.02,lerp(.75,.35,t),1];r.sl=[0,-.55,.8];r.footR=[.10,.08,.46];r.kpR=[.1,1,.2]}return r},()=>[...E.pelvica.x().slice(0,3),...(o.x?o.x():[])],[66,14])};pv('pelvica_livre');pv('pelvica_uni',{one:1});pv('pelvica_smith',{arm:'bar',x:()=>[X.smith(-.05,1.5),X.barbell({on:'hips',p:[0,.955,.15],r:.2})]});pv('pelvica_db',{arm:'bar',x:()=>[(()=>{const k=X.d1('L');return{g:k.g,u(){k.g.position.copy(local('hips',[0,.955,.17]))}}})()]});
 const po=(id,o={})=>def(id,t=>{const c=lerp(-90,-124,t),u=uv(c),hip=[.11-.5*u[0],-.5-.5*u[1]];const r={hip,th:c,ch:c+4*t,hd:-86,foot:[.14,.08,.34],kp:[.1,1,.2],hand:[.28,.06,.04],ep:[1,.2,0]};if(o.one){r.footR=[.12,.08,.34];r.kpR=r.kp;r.tl=[.02,lerp(1,.75,t),lerp(.5,.8,t)];r.sl=[0,.5,.8]}if(o.frog){r.foot=[.045,.10,.30];r.kp=[1.6,.8,.1];r.toe=[.9,.15,.4]}return r},()=>[X.mat(-.1,1.9)],[64,14]);po('ponte');po('ponte_uni',{one:1});po('ponte_sapo',{frog:1})}
const Q4={hip:[.49,0],th:80,ch:78,hd:62,tl:[.02,-1,.0],sl:[0,-.03,-1],kp:[0,0,1],hand:[.18,.05,.50],ep:[.4,.1,-1]};
def('coice_4',{...Q4,tlR:Q4.tl,slR:Q4.sl},{tl:[.02,.12,-1],sl:[0,1,-.15],kp:[0,-1,.1],kpR:[0,0,1]},()=>[X.mat(.1,1.5)],[66,14]);def('hidrante',{...Q4,tlR:Q4.tl,slR:Q4.sl},{tl:[1,-.18,.05],sl:[.1,-.05,-1],kp:[1,0,.3],kpR:[0,0,1]},()=>[X.mat(.1,1.5)],[196,24]);def('birddog',{...Q4,tlR:Q4.tl,slR:Q4.sl,uaR:[.05,-1,.05],faR:[.0,-1,.05]},{tl:[.02,.05,-1],sl:[0,.05,-1],kp:[0,-1,0],kpR:[0,0,1],uaR:[.1,.12,1],faR:[.05,.12,1]},()=>[X.mat(.2,1.8)],[66,14]);
const CB_=(id,a,b,x,c)=>def(id,{hip:[.925,0],th:4,ch:10,hd:4,footR:[.08,.08,0],kp:[0,0,1],...a},b,x,c);
CB_('coice_polia',{th:18,ch:30,hd:14,tl:[.03,-1,.12],sl:[0,-1,-.06],hand:[.2,1.12,.62],ep:[.5,-1,0]},{tl:[.03,-.66,-.75],sl:[0,-.6,-.8]},()=>[X.stack(0,.95,1.8),X.box(.5,.04,.04,0,1.12,.64,'steel'),X.anklecab([0,.16,.88])],[68,10]);CB_('coice_maq',{th:30,ch:42,hd:20,tl:[.03,-.7,.6],sl:[0,-.75,-.66],hand:[.2,1.05,.70],ep:[.5,-1,0]},{tl:[.03,-.72,-.62],sl:[0,-.72,-.68]},()=>[X.stack(0,1.05,1.7),X.box(.5,.04,.04,0,1.05,.72,'steel'),X.box(.3,.09,.34,0,.98,.42,'pad'),X.box(.05,.95,.05,0,.47,.45,'frame'),(()=>{const o=box(.22,.05,.26,M.rub);return{g:o,u(){o.position.copy(J.aL).addScaledVector(J.t2L,.10);o.quaternion.setFromUnitVectors(V(0,1,0),J.t2L)}}})()],[68,10]);
CB_('abducao_polia',{th:0,ch:0,tl:[-.12,-1,.12],sl:[-.1,-1,.06],handR:[.36,1.08,.12],epR:[.5,-1,0],hh:[.165,.985,.05],ep:[1,.1,-.6]},{tl:[.72,-1,.02],sl:[.68,-1,.02]},()=>[X.post(-.85,.12,1.7,.16),X.box(.4,.04,.04,-.62,1.08,.12,'steel'),X.anklecab([-.80,.16,.12])],[16,10]);CB_('aducao_polia',{th:0,ch:0,tl:[.62,-1,.06],sl:[.58,-1,.04],hh:[.165,.985,.05],ep:[1,.1,-.6]},{tl:[-.18,-1,.14],sl:[-.2,-1,.08]},()=>[X.post(1.15,.06,1.7,.16),X.anklecab([1.10,.16,.06])],[16,10]);
{const e=E.abdutora;def('adutora',{...e.a,tl:[.72,-.02,1],sl:[.14,-1,.08]},{tl:[.12,-.02,1],sl:[.02,-1,.06]},()=>[...e.x().slice(0,2),(()=>{const a=[1,-1].map(()=>box(.05,.16,.2,M.pad));return{g:grp(a),u(){a.forEach((o,i)=>{const k=i?J.kR:J.kL,s=i?-1:1;o.position.copy(k).add(V(-s*.085,0,-.05))})}}})()],[24,22]);def('abducao_elastico',{...stand,foot:undefined,tl:[.02,-1,.0],sl:[.0,-1,-.03],footR:[.1,.08,0],hh:[.165,.985,.05],ep:[1,.1,-.6]},{tl:[.62,-1,.0],sl:[.6,-1,-.02]},()=>[X.band(()=>J.aL.clone().add(V(0,.05,.045)),()=>J.aR.clone().add(V(0,.05,.045))),X.band(()=>J.aL.clone().add(V(0,.05,-.045)),()=>J.aR.clone().add(V(0,.05,-.045)))],[16,10]);nn(E.abducao_elastico.a)}
const lado=(o={})=>({hip:[.13,0],th:90,ch:90,hd:84,ry:90,kp:[1,0,0],kpR:[-1,0,0],toe:[1,0,0],toeR:[-1,0,0],...o});
def('abducao_deitado',{...lado(),tl:[.03,.06,-1],sl:[.02,.02,-1],tlR:[-.03,.0,-1],slR:[-.02,-.0,-1],hand:[.24,.10,.36],ep:[1,.5,0],uaR:[-.1,-.02,1],faR:[-.05,.05,1],epR:[-1,0,0]},{tl:[.03,.72,-1],sl:[.02,.72,-1]},()=>[X.mat(-.0,2.1)],[58,18]);
// panturrilhas
const RAI=(id,x,o={})=>def(id,t=>{const b=ball([.10,o.y||.18,.10],lerp(-14,36,t));return{hip:[b.foot[1]+.838,b.foot[2]*.6],th:0,ch:0,...b,...(o.one?{footR:[.12,b.foot[1]+.14,-.24],kpR:[0,0,1],toeR:[0,-.7,.4]}:{}),...(o.a?o.a(b):SIDE)}},()=>[X.box(.6,.13,.26,0,.065,.13),...x()],o.c||[128,8]);
RAI('panturrilha_db',()=>[X.dumb()]);RAI('panturrilha_uni',()=>[X.d1('L')],{one:1,a:b=>({...SIDE,handR:[.22,1.35,.40],epR:[.5,-1,0]})});RAI('panturrilha_smith',()=>[X.smith(-.10),X.barbell({on:'chest',p:[0,1.455,-.125],l:1.9,r:.2})],{a:()=>HB,c:[158,8]});RAI('panturrilha_livre',()=>[],{a:()=>({hh:[.165,.985,.05],ep:[1,.1,-.6]})});
def('panturrilha_burrinho',t=>{const b=ball([.11,.18,.10],lerp(-14,36,t));return{hip:[b.foot[1]+.83,-.06],th:70,ch:80,hd:60,...b,hand:[.2,.78,.62],ep:[.6,-.4,.2]}},()=>[X.box(.6,.13,.26,0,.065,.13),X.box(.5,.08,.24,0,.70,.62,'pad'),X.box(.06,.66,.06,0,.33,.66,'frame'),X.box(.5,.05,.5,0,.025,.62,'frame')],[72,10]);
// core
const SU={hip:[.125,0],th:-88,ch:-88,hd:-80,foot:[.15,.08,.44],kp:[.1,1,.2]},HD={hhd:[.12,1.70,-.05],ep:[1,.05,-.1]},mt=()=>[X.mat(-.1,2.1)];
def('abdominal_polia',{hip:[.49,-.02],th:8,ch:22,hd:20,tl:[.05,-1,.05],sl:[0,-.02,-1],kp:[0,0,1],hhd:[.10,1.74,.12],ep:[.4,-1,.4]},{hip:[.48,-.10],th:34,ch:92,hd:96,tl:[.05,-1,.2]},()=>[X.mat(0,1.2),X.tower(.95,2.2,.45),X.rope([0,2.15,.45])],[66,10]);
def('abdominal_maq',{...seatd({ch:-8}),hand:[.24,1.36,.12],ep:[.6,-1,.2]},{th:4,ch:46,hd:48,hand:[.24,1.10,.55]},()=>[...chair(-8),X.stack(0,-.65,1.7),X.lev(.38,.80,-.05),X.box(.4,.08,.08,0,.30,.50,'pad')],[60,12]);
def('situp',{...SU,...ARMX},{th:-30,ch:-12,hd:-6},mt,[64,16]);def('bicicleta',{...SU,ch:-58,hd:-38,...HD,foot:undefined,yw:-28,tl:[.02,.75,.66],sl:[0,.05,1],tlR:[.02,.3,1],slR:[0,.1,1],kp:[0,1,0]},{yw:28,tl:[.02,.3,1],sl:[0,.1,1],tlR:[.02,.75,.66],slR:[0,.05,1]},mt,[64,16]);nn(E.bicicleta.a);
def('abdominal_declinado',{hip:[.66,0],th:-104,ch:-104,hd:-94,foot:[.13,.50,.62],kp:[.1,1,.1],toe:[0,.6,1],...ARMX},{th:-70,ch:-40,hd:-24},()=>[X.pad(.66,0,-108,-.10,.86),X.leg(.42,.05),X.leg(.22,-.70),X.box(.05,.5,.05,0,.25,.52,'frame'),X.box(.4,.09,.09,0,.55,.52,'pad')],[60,14]);
def('canivete',{hip:[.125,0],th:-88,ch:-89,hd:-84,tl:[.05,.04,1],sl:[0,.04,1],kp:[0,1,0],ua:[.1,.08,-1],fa:[.05,.08,-1],ep:[1,0,0]},{th:-66,ch:-42,hd:-30,tl:[.05,.85,.75],sl:[0,.85,.75],ua:[-.05,.25,1],fa:[-.05,.35,1]},mt,[62,14]);
def('toque_pes',{...SU,foot:undefined,tl:[.03,1,.08],sl:[0,1,.04],kp:[0,.1,-1],ua:[0,1,.1],fa:[-.05,1,.1],ep:[1,0,0]},{ch:-50,hd:-34,ua:[0,1,.55],fa:[-.05,1,.6]},mt,[62,14]);nn(E.toque_pes.a);
def('toque_calcanhar',{...SU,ch:-70,hd:-55,rl:0,yw:-22,ua:[.25,-.12,1],fa:[.1,-.12,1],ep:[1,0,0]},{yw:22},mt,[50,24]);
const HG={hip:[1.09,-.02],th:0,ch:-2,hd:-6,hand:[.30,2.15,0],ep:[.7,-1,0],kp:[0,0,1]};
def('pernas_barra',{...HG,tl:[.03,-1,.03],sl:[0,-1,.02]},{th:-22,ch:-6,tl:[.03,.12,1],sl:[0,.12,1]},()=>[X.pullup()],[54,6]);def('joelhos_barra',{...HG,tl:[.03,-1,.03],sl:[0,-1,.0]},{th:-22,ch:-4,tl:[.03,.3,1],sl:[0,-1,.12]},()=>[X.pullup()],[54,6]);
def('joelhos_paralela',{hip:[1.08,0],th:0,ch:0,hd:4,ua:[.28,-1,.05],fa:[.0,.0,1],ep:[.2,0,-1],grip:[0,1,0],tl:[.03,-1,.03],sl:[0,-1,0],kp:[0,0,1]},{th:-20,tl:[.03,.25,1],sl:[0,-1,.12]},()=>[X.box(.34,.62,.08,0,1.36,-.19,'pad'),X.box(.10,.06,.44,.27,1.225,.12,'pad'),X.box(.10,.06,.44,-.27,1.225,.12,'pad'),X.box(.06,1.7,.06,.27,.85,-.26,'frame'),X.box(.06,1.7,.06,-.27,.85,-.26,'frame'),X.box(.7,.05,.8,0,.025,-.05,'frame')],[46,10]);
def('infra',{...SU,foot:undefined,ch:-89,tl:[.03,1,.12],sl:[0,-.1,1],kp:[0,.6,.8],hand:[.27,.06,.06],ep:[1,.2,0]},{hip:[.24,-.05],th:-128,ch:-95,tl:[.03,.75,-.62],sl:[0,.7,.7]},mt,[62,14]);nn(E.infra.a);
def('prancha_lateral',t=>{const cy=.505+.004*Math.sin(t*Math.PI),p=Math.asin((cy-.18)/1.35),l=[Math.sin(p),Math.cos(p)],c=90-p/D;return{...lado({hip:[.18+.86*l[0],.86*l[1]],th:c,ch:c,hd:c}),tl:[0,-l[0],-l[1]],sl:[0,-l[0],-l[1]],uaR:[0,-1,.02],faR:[-1,0,.05],epR:[1,0,0],hh:[.16,1.0,.02],ep:[0,1,-.2]}},()=>[X.mat(.75,1.9)],[56,12]);E.prancha_lateral.iso=1;
def('roda',t=>{const a=lerp(58,22,t),h=[.07+.43*Math.cos(a*D),.43*Math.sin(a*D)],c=lerp(93,100,t),u=uv(c),s=[h[0]+.5*u[0],h[1]+.5*u[1]];return{hip:h,th:lerp(80,62,t),ch:c,hd:c-14,tl:[.03,-Math.cos(a*D),-Math.sin(a*D)],sl:[0,-.02,-1],kp:[0,0,1],hand:[.13,.09,lerp(s[1]+.55,s[1]+.06,t)],ep:[.6,0,-.6]}},()=>[X.mat(.35,1.9),X.wheel()],[66,12]);
def('russo',{hip:[.13,0],th:-34,ch:-34,hd:-20,foot:[.13,.12,.52],kp:[.1,1,.2],yw:-48,hc:[.04,1.22,.36],ep:[.8,-.8,0]},{yw:48},()=>[X.mat(0,1.6),X.plate()],[34,18]);
def('pallof',{hip:[.88,-.03],th:4,ch:4,foot:[.2,.08,0],hand:[.04,1.26,.20],ep:[1,-.4,-.4]},{hand:[.04,1.28,.62]},()=>[X.post(1.25,.15,1.8,1.28),X.cable([1.25,1.28,.15],.1)],[30,12]);
def('lenhador',{hip:[.86,-.04],th:6,ch:4,foot:[.26,.08,0],yw:42,hand:[.46,1.70,.34],handR:[-.40,1.70,.34],ep:[.6,-1,0]},{hip:[.80,-.08],th:14,ch:20,yw:-38,hand:[-.24,.86,.44],handR:[.30,.86,.44]},()=>[X.post(1.25,.15,2.2,2.0),X.cable([1.25,2.0,.15],.1)],[14,10]);
def('inseto',{...SU,foot:undefined,ch:-89,tl:[.03,1,.04],sl:[0,0,1],tlR:[.03,1,.04],slR:[0,0,1],kp:[0,1,1],uaR:[.05,1,.02],faR:[.0,1,.02],ua:[.05,1,.02],fa:[.0,1,.02],ep:[1,0,0]},{tl:[.03,.12,1],sl:[0,.05,1],uaR:[.1,.15,-1],faR:[.05,.12,-1]},mt,[62,18]);nn(E.inseto.a);
def('canoa',t=>({hip:[.125,0],th:-88,ch:-74+t,hd:-58,tl:[.04,.26,1],sl:[0,.26,1],kp:[0,1,0],ua:[.1,.36,-1],fa:[.05,.36,-1],ep:[1,0,0]}),mt,[62,14]);E.canoa.iso=1;

// ---- calistenia
{const hipDe=(S,c)=>{const u=uv(c);return[S[0]-.5*u[0],S[1]-.5*u[1]]};
 // quadros-chave: [[tempo, pose], ...]
 const kf=(ks,t)=>{let i=0;while(i<ks.length-2&&t>ks[i+1][0])i++;const[a,A_]=ks[i],[b,B_]=ks[i+1];const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return mix(A_,B_,u*u*(3-2*u))};
 // prancha com o ombro na altura s; devolve também a distância até as mãos
 const pl=s=>{const p=Math.asin((s-.1)/1.35),c=90-p/D;return{z:1.35*Math.cos(p),r:{hip:[.1+.86*Math.sin(p),.86*Math.cos(p)],th:c,ch:c,hd:c-22,foot:[.09,.1,0],kp:[0,-1,.2],toe:[0,-.85,.5]}}};
 const M_=(z=.62,l=1.8)=>()=>[X.mat(z,l)],iso=id=>E[id].iso=1,NM=[.165,.985,.05];
 const paral=(x=.27,h=.2,z=0)=>[1,-1].flatMap(s=>[X.box(.035,.035,.42,s*x,h-.02,z,'steel'),X.box(.16,.03,.04,s*x,.015,z-.16,'frame'),X.box(.16,.03,.04,s*x,.015,z+.16,'frame'),X.box(.03,h-.03,.03,s*x,h/2,z-.16,'frame'),X.box(.03,h-.03,.03,s*x,h/2,z+.16,'frame')]);
 // empurrar
 def('flexao_parede',t=>{const a=lerp(20.5,7.5,t);return{hip:[.08+.86*Math.cos(a*D),.86*Math.sin(a*D)],th:a,ch:a,hd:a-6,foot:[.1,.08,0],kp:[0,0,1],hand:[.27,1.34,.73],ep:[.7,-1,-.2],wr:0}},()=>[X.box(1.1,1.9,.06,0,.95,.80)],[112,10]);
 def('flexao_arqueiro',t=>{const l=lerp(.33,.54,t),{z,r}=pl(l),k=lerp(.17,0,t);return{...r,hipx:k,foot:[.2,.1,0],hand:[.49,.045,z],ep:[1,.5,-.6]}},M_(),[32,18]);
 def('flexao_pseudo',t=>{const{z,r}=pl(lerp(.27,.52,t));return{...r,hand:[.27,.045,z-.26],ep:[.4,.4,-1]}},M_(),[66,14]);
 def('flexao_uni',t=>{const{z,r}=pl(lerp(.31,.575,t));return{...r,foot:[.32,.1,0],hipx:.05,hand:[.14,.045,z],ep:[.7,.3,-1],hhR:[.03,1.03,-.15],epR:[1,.2,-.6]}},M_(),[50,16]);
 def('flexao_palma',t=>{const u=Math.min(1,t/.6),v=Math.max(0,(t-.6)/.4),{z,r}=pl(lerp(.28,.585,u)+.16*v);return{...r,hand:[lerp(.28,.03,v),lerp(.045,.40,v),z+.02],ep:[.9,.3,-1],grip:v>.5?NEU:[1,0,0]}},M_(),[44,14]);
 def('flexao_toque',t=>{const{z,r}=pl(.58);return{...r,foot:[.18,.1,0],hand:[.17,.045,z],ep:[.5,.2,-1],handR:[lerp(.17,-.12,t),lerp(.045,.47,t),z+.06*t],epR:[.8,-.6,.2]}},M_(),[40,14]);
 def('flexao_hindu',t=>{const g=Math.sin(t*Math.PI);return{hip:[lerp(.86,.24,t)-.10*g,lerp(.36,.80,t)],th:lerp(135,30,t),ch:lerp(137,18,t),hd:lerp(150,-4,t),foot:[.12,.1,0],kp:[0,-1,.3],toe:[0,-.85,.5],hand:[.27,.045,1.02],ep:[.5,.3,-1]}},M_(),[68,12]);
 def('flexao_pike_elevada',t=>{const s=lerp(.42,.60,t),c=168,h=hipDe([s,.73],c);return{hip:h,th:140,ch:c,hd:178,foot:[.1,.50,0],kp:[0,-.3,1],toe:[0,-.85,.5],hand:[.28,.045,.80],ep:[1,.3,-.3]}},()=>[X.mat(.75,1.1),X.box(.7,.40,.4,0,.20,-.06)],[68,12]);
 // parada de mão
 const pm=(s,le=.1)=>({hip:[s+.5,0],th:180,ch:180,hd:186,tl:[.03,1,le],sl:[0,1,le],kp:[0,0,-1],toe:[.02,1,-.1],hand:[.24,.045,-.02],ep:[1,.2,-.5]}),wall=()=>[X.mat(-.1,1),X.box(1.4,2.15,.06,0,1.075,.30)];
 def('flexao_parada',t=>pm(lerp(.44,.69,t),.13),wall,[128,8]);
 def('parada_parede',t=>pm(.69,.13+.004*t),wall,[128,8]);iso('parada_parede');
 def('parada_livre',t=>pm(.69,.02*(t-.5)),()=>[X.mat(0,1)],[128,8]);iso('parada_livre');
 def('ra',t=>({hip:hipDe([.45+.006*t,.13],112),th:112,ch:104,hd:80,tl:[.42,-.72,.55],sl:[-.35,.30,-1],kp:[.5,0,1],hand:[.21,.045,0],ep:[1,.2,-.4]}),()=>[X.mat(-.1,1.2)],[48,12]);iso('ra');
 const pc=(id,tl,sl,c=[66,10],sh=[.80,.17])=>{def(id,t=>({hip:hipDe([sh[0]+.004*Math.sin(t*3.1),sh[1]],91),th:91,ch:91,hd:68,tl,sl,kp:[0,-1,.2],hand:[.27,.235,0],ep:[.2,.1,-1],grip:NEU}),()=>[X.mat(-.3,1.9),...paral()],c);iso(id)};
 pc('planche_grupada',[.06,-.60,.80],[0,-.05,-1]);pc('planche_aberta',[.62,.04,-1],[.62,.04,-1],[42,20]);pc('planche',[.03,.04,-1],[0,.04,-1]);
 // apoio
 const ap=(id,h,tl,sl,x,c)=>{def(id,t=>({hip:[h+.585-.5+.004*t,-.02],th:0,ch:4,hd:0,tl,sl,kp:[0,1,.3],hand:[.28,h+.035,.02],ep:[.3,.1,-1],grip:NEU,shr:-8}),x,c);iso(id)};
 ap('suporte',1.155,[.02,-1,.05],[0,-1,-.02],()=>[X.dips()],[40,10]);ap('l_grupado',.2,[.04,.12,1],[0,-.55,-.2],()=>paral(),[58,12]);ap('l_sit',.2,[.03,.03,1],[0,.03,1],()=>paral(),[58,12]);
 E.l_grupado.f=t=>({hip:[.31,-.02],th:0,ch:6,hd:0,tl:[.04,.62,.78],sl:[0,-.62,.5],kp:[0,1,.6],hand:[.28,.235,.02],ep:[.3,.1,-1],grip:NEU,shr:-8});
 // barra
 const HL={...HG,hip:[1.03,-.02],hand:[.24,2.15,0],tl:[.02,-1,.05],sl:[0,-1,-.04]};def('suspensao',t=>({...HL,hip:[1.03,-.02+.01*t]}),()=>[X.pullup()],[146,6]);iso('suspensao');
 def('escapular',{...HL,hip:[1.02,-.02],shr:14},{hip:[1.09,-.03],shr:-14,ch:-8},()=>[X.pullup()],[158,8]);
 chin('barra_negativa',.40,{ep:[.7,-1,0],x:()=>[X.box(.5,.45,.35,0,.225,.45)]});{const e=E.barra_negativa,a=e.a;e.a={...a,...e.b};e.b=a}
 def('barra_arqueiro',{hipx:0,hip:[1.16,-.02],th:0,ch:-4,hd:-10,hand:[.52,2.15,0],ep:[.6,-1,-.1],tl:[.02,-1,.06],sl:[-.03,-.75,-.65]},{hipx:.27,hip:[1.47,-.09],ch:-10},()=>[X.pullup()],[170,6]);
 def('barra_l',{...HG,tl:[.03,.02,1],sl:[0,.02,1],hand:[.36,2.15,0]},{hip:[1.44,-.10],th:-6,ch:-16,ep:[.5,-1,-.3]},()=>[X.pullup()],[60,6]);
 def('muscle_up',t=>kf([[0,{hip:[1.08,.02],th:4,ch:-2,hd:-10,hand:[.30,2.15,0],ep:[.6,-1,0],tl:[.02,-1,.10],sl:[0,-1,.02],kp:[0,0,1]}],[.45,{hip:[1.55,-.26],th:-12,ch:-16,hd:-10,hand:[.30,2.15,0],ep:[.5,-1,-.3],tl:[.02,-1,.35],sl:[0,-1,.25],kp:[0,0,1]}],[.68,{hip:[1.74,-.24],th:26,ch:40,hd:14,hand:[.30,2.15,0],ep:[.4,.7,-1],tl:[.02,-1,.25],sl:[0,-1,.1],kp:[0,0,1]}],[1,{hip:[2.21,-.15],th:8,ch:12,hd:0,hand:[.30,2.15,0],ep:[.4,.2,-1],tl:[.02,-1,.05],sl:[0,-1,-.02],kp:[0,0,1]}]],t),()=>[X.pullup()],[58,4]);
 def('pes_barra',{...HG,tl:[.03,-1,.03],sl:[0,-1,.02]},{hip:[1.235,.14],th:-58,ch:-40,hd:-10,tl:[.04,1,-.16],sl:[0,1,-.16]},()=>[X.pullup()],[62,6]);
 const lv=(id,tl,sl,c,c0,S)=>{def(id,t=>({hip:hipDe([S[0]+.004*t,S[1]],c0),th:c0,ch:c0,hd:c0*.86,tl,sl,kp:[0,c0<0?1:-1,.1],hand:[.24,2.15,0],ep:[.4,0,c0<0?-1:1]}),()=>[X.pullup()],c);iso(id)};
 lv('front_grupado',[.05,.95,-.30],[0,-.7,.75],[58,6],-90,[1.59,-.17]);lv('front_lever',[.03,.02,1],[0,.02,1],[58,6],-90,[1.59,-.17]);lv('back_lever',[.03,.02,-1],[0,.02,-1],[58,6],90,[1.62,.24]);
 // abdômen
 def('dragon_flag',t=>{const c=lerp(-142,-101,t),u=uv(c);return{hip:hipDe([.52,-.38],c),th:c,ch:c+(-92-c)*.35,hd:-90,tl:[.03,-u[0],-u[1]],sl:[0,-u[0],-u[1]],kp:[0,1,0],hand:[.13,.44,-.93],ep:[1,.7,0]}},()=>[X.box(.36,.08,1.25,0,.38,-.36,'pad'),X.box(.06,.34,.06,0,.17,-.85,'frame'),X.box(.06,.34,.06,0,.17,.12,'frame'),X.box(.45,.04,.06,0,.02,-.85,'frame'),X.box(.45,.04,.06,0,.02,.12,'frame')],[62,12]);
 def('limpador',t=>{const k=lerp(-1,1,t)*1.1;return{hip:[.125,0],th:-88,ch:-89,hd:-84,tl:[Math.sin(k),Math.cos(k),.05],sl:[Math.sin(k),Math.cos(k),.05],tlR:[-Math.sin(k),Math.cos(k),.05],slR:[-Math.sin(k),Math.cos(k),.05],kp:[0,0,-1],kpR:[0,0,-1],ua:[1,-.05,-.1],fa:[1,-.05,-.1],ep:[0,1,0]}},()=>[X.mat(-.1,2)],[22,26]);
 def('urso',t=>{const f=k=>({f:[.12,.1,lerp(-.36,-.06,k)],h:[.2,lerp(.045,.045,k),lerp(.44,.68,k)]}),l=f(t),r=f(1-t);return{hip:[.60,-.02],th:92,ch:93,hd:66,foot:l.f,footR:r.f,toe:[0,-.8,.6],toeR:[0,-.8,.6],kp:[.1,-.2,1],hand:r.h,handR:l.h,ep:[.4,.1,-1]}},()=>[X.mat(.2,1.9)],[56,14]);
 {const p=pl(.585);def('minhoca',t=>kf([[0,{hip:[.89,-.12],th:135,ch:158,hd:165,foot:[.1,.08,0],kp:[0,0,1],toe:[.05,0,1],hand:[.22,.045,.36],ep:[.6,0,-1]}],[.5,{hip:[.80,.28],th:132,ch:142,hd:140,foot:[.1,.09,0],kp:[0,0,1],toe:[.03,-.5,.8],hand:[.22,.045,.98],ep:[.6,.1,-1]}],[1,{...p.r,hand:[.22,.045,p.z],ep:[.6,.2,-1]}]],t),M_(),[68,12])}
 // pernas
 const pu=E.agach_unipodal;def('pistol_caixa',{...pu.a,hip:[.52,-.33],th:26,ch:28},{...pu.b},()=>[X.box(.5,.42,.42,0,.21,-.42)],[60,10]);
 def('sissy',t=>{const k=lerp(58,0,t),b=lerp(-46,0,t),K=[.17+K2*Math.cos(k*D),-.05+K2*Math.sin(k*D)];return{hip:[K[0]+.445*Math.cos(b*D),K[1]+.43*Math.sin(b*D)],th:b,ch:b,hd:b*.7,foot:[.11,lerp(.17,.10,t),-.05],toe:[.03,lerp(-.75,-.1,t),1],kp:[.05,0,1],hh:NM,ep:[1,.1,-.6]}},()=>[],[66,8]);
 def('cossaco',t=>{const k=lerp(-1,1,t),w=Math.abs(k);return{hipx:.30*k,hip:[lerp(.70,.36,w*w),-.14-.08*w],th:lerp(12,30,w),ch:lerp(12,30,w),hd:8,foot:[.56,.08,0],toe:[.3,0,1],kp:[.5,.1,1],hand:[.05,1.0+.05*(1-w),.40],ep:[1,-.6,0],handR:[.05,1.0+.05*(1-w),.40],epR:[1,-.6,0]}},()=>[],[10,8]);
 E.cossaco.f=(f=>t=>{const r=f(t);delete r.hand;delete r.handR;delete r.epR;r.hc=[.045,1.30,.21];r.ep=[.6,-1,.1];return r})(E.cossaco.f);
 def('camarao',{hip:[.45,-.13],th:44,ch:46,hd:20,foot:[.07,.08,0],kp:[.1,.1,1],tlR:[.02,-.80,-.55],slR:[0,.42,-.9],kpR:[0,-.5,.6],ua:[.05,-.35,1],fa:[-.05,-.2,1],ep:[.4,-1,0]},{hip:[.905,0],th:2,ch:3,hd:0,tlR:[.02,-1,.02],slR:[0,.05,-1],ua:[.05,-.1,1],fa:[-.05,0,1]},()=>[X.mat(-.15,1.2)],[64,10]);
 def('salto_caixa',t=>kf([[0,{hip:[.58,-.24],th:42,ch:42,hd:16,foot:[.14,.08,0],toe:[.12,0,1],kp:[.2,.1,1],ua:[.1,-.7,-.75],fa:[.05,-.9,-.4],ep:[0,0,-1]}],[.55,{hip:[1.20,.22],th:18,ch:18,hd:6,foot:[.14,.66,.36],toe:[.1,-.2,1],kp:[.2,.2,1],ua:[.1,.1,1],fa:[.0,.3,1],ep:[.3,-1,0]}],[1,{hip:[1.10,.42],th:34,ch:34,hd:12,foot:[.15,.52,.62],toe:[.12,0,1],kp:[.2,.1,1],ua:[.1,-.4,1],fa:[-.05,.1,1],ep:[.3,-1,0]}]],t),()=>[X.box(.75,.44,.55,0,.22,.66)],[62,10]);
 def('afundo_salto',t=>{const k=lerp(1,-1,t),g=1-k*k;return{hip:[.50+.56*g,0],th:4,ch:5,hd:2,foot:[.1,lerp(k>0?.08:.16,.30,g),.42*k],footR:[.1,lerp(k<0?.08:.16,.30,g),-.42*k],toe:[.03,k>0?-.4*g:-.75,.8],toeR:[.03,k<0?-.4*g:-.75,.8],kp:[.05,.1,1],kpR:[.05,.1,1],ua:[.15,-.8,-.5*k],fa:[0,.1,1],uaR:[.15,-.8,.5*k],faR:[0,.1,1],ep:[0,0,-1],epR:[0,0,-1]}},()=>[],[62,10]);
 {const{ua,fa,grip,ep,...a}=E.stepup.a;def('stepup_livre',{...a,hh:NM,ep:[1,.1,-.6]},E.stepup.b,()=>[X.step(.36,.40,.7,.42)],[62,10])}
 def('nordica_reversa',t=>{const a=lerp(48,4,t);return{hip:[.07+.43*Math.cos(a*D),-.43*Math.sin(a*D)],th:-a,ch:-a,hd:-a*.7,tl:[.04,-Math.cos(a*D),Math.sin(a*D)],sl:[0,-.02,-1],kp:[0,0,1],toe:[0,-.2,-1],hc:[-.06,1.32,.16],ep:[1,-.8,.3]}},()=>[X.mat(-.15,1.5)],[66,12]);
 // corpo inteiro
 {const p=pl(.56),hz=.42,q={...p.r,hip:[p.r.hip[0],p.r.hip[1]-p.z+hz],foot:[.12,.1,hz-p.z]};
 def('burpee',t=>kf([[0,{hip:[1.10,0],th:0,ch:-2,hd:-6,foot:[.1,.28,0],toe:[.03,-.8,.6],kp:[.1,0,1],hand:[.18,2.10,.05],ep:[1,.2,.2]}],[.22,{hip:[.90,-.01],th:4,ch:4,hd:0,foot:[.13,.08,0],toe:[.1,0,1],kp:[.1,0,1],hand:[.30,1.35,.42],ep:[1,-.6,0]}],[.55,{hip:[.40,-.10],th:62,ch:74,hd:45,foot:[.17,.1,0],toe:[.1,-.4,1],kp:[.4,.2,1],hand:[.17,.045,hz],ep:[.7,.1,-.6]}],[1,{...q,hand:[.2,.045,hz],ep:[.7,.2,-1]}]],t),()=>[X.mat(-.15,2)],[64,10])}
 def('polichinelo',t=>{const a=lerp(10,166,t)*D;return{hip:[lerp(.905,.86,t)+.07*Math.sin(t*Math.PI),0],th:0,ch:0,hd:0,foot:[lerp(.08,.42,t),.08+.07*Math.sin(t*Math.PI),0],toe:[.15,0,1],kp:[.1,0,1],ua:[Math.sin(a),-Math.cos(a),.05],fa:[Math.sin(a+.12),-Math.cos(a+.12),.1],ep:[.1,0,-1]}},()=>[],[14,6]);
 def('joelho_alto',t=>{const up=k=>({tl:[.03,lerp(-1,.12,k),lerp(.02,1,k)],sl:[0,-1,lerp(-.03,-.1,k)]}),l=up(1-t),r=up(t),br=k=>({ua:[.12,-1,lerp(-.55,.55,k)],fa:[-.05,lerp(-.1,.75,k),1]}),x=br(t),y=br(1-t);return{hip:[.935+.05*Math.sin(t*Math.PI),0],th:2,ch:4,hd:0,...l,tlR:r.tl,slR:r.sl,kp:[0,0,1],kpR:[0,0,1],toe:[.03,0,1],toeR:[.03,0,1],...x,uaR:y.ua,faR:y.fa,ep:[0,0,-1],epR:[0,0,-1]}},()=>[],[62,8]);
}
// ---- calistenia: variações de barra e de agachamento
{const S0=()=>[X.pullup()],un=(o,ks)=>{const r={...o};ks.forEach(k=>delete r[k]);return r},NM=[.165,.985,.05],BR=['ua','fa','grip','hand','hc','hh','ep'];
 const hipDe=(S,c)=>{const u=uv(c);return[S[0]-.5*u[0],S[1]-.5*u[1]]};
 const pn={tl:[.02,-1,.06],sl:[-.03,-.75,-.65]};
 chin('barra_aberta',.56,{ep:[.8,-1,0]});E.barra_aberta.a.hip=[1.17,-.02];E.barra_aberta.b.hip=[1.44,-.08];
 chin('barra_fechada',.09,{ep:[.6,-1,.1]});
 chin('barra_mista',.22,{ep:[.6,-1,0]});E.barra_mista.a.epR=[.1,-1,.5];E.barra_mista.a.handR=[.22,2.15,0];
 // comando: corpo de lado para a barra, uma mão à frente da outra
 def('barra_comando',{hip:[1.09,0],ry:0,th:0,ch:-2,hd:-10,hand:[-.02,2.15,.10],handR:[-.02,2.15,-.06],ep:[1,-1,.3],epR:[1,-1,-.2],grip:NEU,...pn,kp:[0,0,1]},{hip:[1.44,0],hipx:.10,ch:-4},()=>[{g:grp([-1,1].flatMap(s=>[box(.07,2.2,.07,M.frame,0,1.1,s*.78),box(.8,.05,.07,M.frame,0,.025,s*.78)]),(()=>{const c=cylX(.017,1.5,M.steel,0,0,0);c.rotation.y=Math.PI/2;c.position.set(0,2.15,0);const g=new T.Group();g.add(c);return g})())}],[52,6]);
 def('barra_peito',{...E.barrafixa.a},{hip:[1.60,-.22],th:-14,ch:-24,hd:-22,ep:[.6,-1,-.5]},S0,[146,6]);
 def('barra_typewriter',t=>{const k=lerp(-1,1,t);return{hipx:.26*k,hip:[1.47-.03*(1-k*k),-.09],th:0,ch:-10,hd:-12,hand:[.52,2.15,0],ep:[.6,-1,-.1],...pn}},S0,[170,6]);
 def('barra_uni',{hip:[1.08,-.02],hipx:-.13,th:0,ch:-2,hd:-10,hand:[.03,2.15,0],ep:[.5,-1,.2],...pn,uaR:[.16,-1,.05],faR:[.05,-1,.15],epR:[0,0,-1]},{hip:[1.45,-.08],hipx:-.12,ch:-10},S0,[150,6]);
 {const tw=s=>{const a=box(.05,.34,.03,M.pad,s*.2,1.98,0);return a};chin('barra_toalha',.2,{ep:[.5,-1,.1],neu:1,x:()=>[{g:grp(tw(1),tw(-1))}]});E.barra_toalha.a.hand=[.2,1.90,0];E.barra_toalha.b={...E.barra_toalha.b,hand:[.2,1.90,.02]};E.barra_toalha.a.hip=[.86,-.02];E.barra_toalha.b.hip=[1.20,-.12];E.barra_toalha.a.sl=[-.03,-.4,-1]}
 def('barra_isometrica',t=>({...E.barrafixa.a,...E.barrafixa.b,hip:[1.46+.004*t,-.09]}),S0,[146,6]);E.barra_isometrica.iso=1;
 def('barra_salto',{hip:[.98,-.05],th:4,ch:2,hd:-14,foot:[.13,.28,.0],toe:[.05,-.1,1],kp:[.1,0,1],hand:[.33,2.15,0],ep:[.6,-1,0]},{hip:[1.46,-.09],ch:-12,foot:[.12,.66,-.12],toe:[.03,-.8,.5]},()=>[X.pullup(),X.box(.7,.20,.5,0,.10,0)],[128,8]);
 def('barra_joelhos',{...E.barrafixa.a,tl:[.03,-1,.05],sl:[0,-1,-.02]},{hip:[1.46,-.12],th:-14,ch:-14,ep:[.5,-1,-.3],tl:[.04,.25,1],sl:[0,-1,.1]},S0,[60,6]);
 def('suspensao_uni',t=>({...E.barra_uni.a,hip:[1.04,-.02+.01*t]}),S0,[150,6]);E.suspensao_uni.iso=1;
 const hg={hip:[1.05,-.02],th:0,ch:-2,hd:-6,hand:[.30,2.15,0],ep:[.7,-1,0],kp:[0,0,1]};
 def('obliquo_barra',t=>{const k=lerp(-1,1,t),w=Math.abs(k);return{...hg,th:-20*w,ry:32*k,yw:-22*k,tl:[.7*k+.03,lerp(-1,.25,w),lerp(.05,.8,w)],tlR:[-.7*k+.03,lerp(-1,.25,w),lerp(.05,.8,w)],sl:[0,-1,lerp(0,.1,w)],slR:[0,-1,lerp(0,.1,w)]}},S0,[34,6]);
 def('limpador_barra',t=>{const k=lerp(-1,1,t)*.95,c=-62,h=hipDe([1.60,-.20],c),y=Math.cos(k),x=Math.sin(k);return{hip:h,th:c,ch:c+6,hd:-30,hand:[.30,2.15,0],ep:[.7,-1,0],tl:[x,y,.12],sl:[x,y,.05],tlR:[-x,y,.12],slR:[-x,y,.05],kp:[0,0,-1],kpR:[0,0,-1]}},S0,[24,8]);
 // remada invertida: mais fácil, mais difícil e supinada
 const ri=(id,o)=>def(id,t=>{const p=lerp(o.a,o.b,t)*D,u=[Math.sin(p),-Math.cos(p)],c=-90+p/D,fy=o.fy||.1,base=[fy+.85*u[0],.85*u[1]];if(o.kn){const s=lerp(.50,.86,t),h=hipDe([s,-1.10],-90+lerp(6,16,t));return{hip:h,th:-90+lerp(6,16,t),ch:-90+lerp(6,16,t),hd:-80,foot:[.14,.08,-.18],kp:[.1,1,.1],hand:[.32,1.0,-1.12],ep:[.7,-1,.3]}}return{hip:base,th:c,ch:c,hd:c+6,foot:[.09,fy,0],kp:[0,1,.2],toe:[0,1,.2],hand:[o.g||.32,1.0,o.hz||-1.17],ep:o.ep||[.7,-1,.3]}},()=>[...E.remada_invertida.x(),...(o.fy?[X.box(.7,o.fy-.06,.4,0,(o.fy-.06)/2,.02)]:[])],[64,14]);
 ri('remada_inv_joelhos',{kn:1});ri('remada_inv_pes',{a:0,b:18,fy:.46,hz:-1.27});ri('remada_inv_supinada',{a:15,b:34,g:.22,ep:[.15,-1,.6]});
 // agachamentos
 const AL=E.agach_livre,SQL=(id,a={},b={},x=()=>[],c=[42,12])=>def(id,{...AL.a,...a},{...AL.b,...b},x,c),MM={hhd:[.09,1.70,-.10],ep:[1,.1,-.2]},sb=o=>un(o,BR);
 const MQ=(id,a,b,x,c,m=MM)=>def(id,{...sb(AL.a),...m,...a},{...sb(AL.b),...b},x||(()=>[]),c||[42,12]);
 SQL('agach_fechado',{foot:[.07,.08,0],toe:[.05,0,1],kp:[.08,.1,1],hip:[.50,-.25]},{foot:[.07,.08,0],toe:[.05,0,1]});
 SQL('agach_sumo_livre',{hip:[.52,-.12],th:14,ch:12,hd:4,foot:[.44,.08,0],toe:[.8,0,1],kp:[1,.1,.7]},{hip:[.83,0],foot:[.44,.08,0],toe:[.8,0,1],kp:[1,.1,.7]},()=>[],[26,10]);
 MQ('agach_prisioneiro',{},{});
 MQ('agach_bracos',{},{},0,[52,10],{ua:[.22,.98,-.05],fa:[.05,1,.0],ep:[.3,0,-1]});
 {const e=E.agach_bracos;e.a={...e.a,ch:24};}
 SQL('agach_calcanhar',{hip:[.47,-.14],th:20,ch:18,hd:4,foot:[.16,.13,0],toe:[.15,-.35,1]},{foot:[.16,.13,0],toe:[.15,-.35,1],hip:[.955,.01]},()=>[X.box(.6,.05,.12,0,.025,-.03)]);
 SQL('agach_caixote',{hip:[.53,-.33],th:32,ch:30},{},()=>[X.box(.5,.43,.42,0,.215,-.44)],[52,10]);
 SQL('agach_pulso',{},{hip:[.62,-.22],th:28,ch:26,hd:8});
 def('agach_fundo',t=>({...sb(AL.a),hip:[.33+.004*t,-.16],th:26,ch:22,hd:4,foot:[.24,.08,0],toe:[.45,0,1],kp:[.6,.2,1],hc:[.03,1.28,.26],ep:[1,-.6,.1]}),()=>[],[36,12]);E.agach_fundo.iso=1;
 {const pst=()=>[X.box(.06,1.5,.06,0,.75,.62,'frame'),X.box(.5,.05,.4,0,.025,.62,'frame'),{g:cylX(.017,.5,M.steel,0,1.05,.58)}],hd_={hand:[.16,1.05,.56],ep:[.5,-1,0]};
 def('agach_assistido',{...sb(AL.a),...hd_,hip:[.45,-.26],th:18,ch:16},{...sb(AL.b)},pst,[56,10]);const p=E.agach_unipodal;
 def('pistol_apoio',{...sb(p.a),...hd_,hip:[.44,-.24],th:22,ch:22,tlR:[.10,-.02,1],slR:[.10,.02,1]},{...sb(p.b)},pst,[60,10]);}
 def('agach_patinador',{hip:[.47,-.20],th:48,ch:48,hd:18,foot:[.06,.08,0],kp:[.1,.1,1],tlR:[.04,-.62,-.78],slR:[0,-.05,-1],kpR:[0,-.3,.8],ua:[.05,-.4,1],fa:[-.05,-.1,1],ep:[.4,-1,0]},{hip:[.905,0],th:4,ch:4,hd:0,tlR:[.03,-1,.0],slR:[0,-.55,-.8],ua:[.1,-1,.1],fa:[.0,-.9,.4]},()=>[],[64,10]);
 def('salto_grupado',{hip:[.58,-.24],th:40,ch:40,hd:14,foot:[.13,.08,0],toe:[.1,0,1],kp:[.15,.1,1],ua:[.1,-.7,-.75],fa:[.05,-.9,-.4],ep:[0,0,-1]},{hip:[1.22,0],th:10,ch:14,hd:4,foot:[.12,.72,.18],toe:[.03,-.7,.7],ua:[.1,-.35,1],fa:[-.05,-.1,1]},()=>[X.mat(0,1.1)],[60,8]);
 {const p=E.parede,b=p.f?p.f(0):p.a;def('parede_uni',t=>({...(p.f?p.f(t):b),tlR:[.03,.03,1],slR:[0,.03,1],kpR:[0,1,0]}),p.x,p.c);E.parede_uni.iso=1}
 {const b=E.bulgaro,H={hh:NM,ep:[1,.1,-.6]};def('bulgaro_livre',{...sb(b.a),...H},{...sb(b.b)},()=>b.x().slice(0,-1),[62,10]);def('bulgaro_salto',t=>{const g=Math.max(0,(t-.55)/.45),m=mix(b.a,b.b,Math.min(1,t/.55));return{...sb(m),hip:[m.hip[0]+.16*g,m.hip[1]],foot:[.10,.08+.17*g,.24],toe:[.05,-.6*g,1],...H}},()=>b.x().slice(0,-1),[62,10])}
 for(const[id,de]of[['afundo_reverso_livre','afundo_reverso'],['passada_livre','passada'],['afundo_lateral_livre','afundo_lateral']]){const e=E[de],H=de==='afundo_lateral'?{hc:[.03,1.28,.24],ep:[1,-.6,.1]}:{hh:NM,ep:[1,.1,-.6]},lim=o=>un(o,[...BR,'uaR','faR','handR','epR','hcR','hhR']);e.f?def(id,t=>({...lim(e.f(t)),...H}),()=>[],e.c):def(id,{...lim(e.a),...H},lim(e.b),()=>[],e.c)}
 def('afundo_cruzado',{hip:[.50,-.04],th:16,ch:16,hd:6,foot:[.10,.08,.16],footR:[-.30,.16,-.46],toe:[.05,0,1],toeR:[.05,-.75,.66],kp:[.15,.1,1],kpR:[-.1,-.4,1],hh:NM,ep:[1,.1,-.6]},{hip:[.90,.02],th:2,ch:3,hd:0,foot:[.12,.08,.04],footR:[.12,.08,.0],toeR:[.05,0,1],kpR:[.1,0,1]},()=>[],[28,10]);
 def('stepup_lateral',{hip:[.86,-.06],hipx:-.16,th:20,ch:20,hd:8,foot:[.02,.44,.04],footR:[.34,.08,.02],kp:[.1,.2,1],hh:NM,ep:[1,.1,-.6]},{hip:[1.265,.02],hipx:-.03,th:2,ch:2,hd:0,footR:[.24,.36,.04]},()=>[X.box(.42,.36,.5,.12,.18,.04)],[28,10]);
}
// ---- cena
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,30);
scene.add(body,new T.HemisphereLight('#ffffff','#9aa6ba',.72));
const key=new T.DirectionalLight('#fff6ec',.95);key.position.set(2.2,4.2,2.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.8,right:1.8,top:2,bottom:-1.8,near:.5,far:10});key.shadow.bias=-.0008;key.shadow.normalBias=.012;scene.add(key,key.target);
const fill=new T.DirectionalLight('#bcd3ff',.38);fill.position.set(-3,2,1);const rim=new T.DirectionalLight('#dfe9ff',.45);rim.position.set(-.5,2.5,-3.2);scene.add(fill,rim);
const floor=new T.Mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.2}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
let ren=null,cur=null,kit={};
const canvas=document.createElement('canvas');
try{ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});ren.outputEncoding=T.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.setPixelRatio(1)}catch(e){ren=null}
let sz='';const fits={};
function fit(ex){const e=E[ex],pts=[];for(const t of[0,.5,1]){pose(e.f?e.f(t):mix(e.a,e.b,t));kit[ex].forEach(k=>k.u&&k.u());pts.push(local('head',[0,1.82,0]),local('head',[0,1.7,.1]),J.hip.clone());for(const s of['L','R'])for(const k of['h','e','s','k','a'])pts.push(J[k+s].clone());for(const s of['L','R'])pts.push(local('ft'+s,[s==='L'?.13:-.13,.0,.13]))
  for(const k of kit[ex])if(k.w){const p=k.g.position;pts.push(p.clone().add(V(k.w,k.r,0)),p.clone().add(V(-k.w,k.r,0)),p.clone().add(V(k.w,-k.r,0)),p.clone().add(V(-k.w,-k.r,0)))}}
 return pts}
function ext(pts,az,el){const f=V(-Math.sin(az)*Math.cos(el),-Math.sin(el),-Math.cos(az)*Math.cos(el)),r=V(Math.cos(az),0,-Math.sin(az)),u=new T.Vector3().crossVectors(r,f);let a=[9,9,9],b=[-9,-9,-9];
 for(const p of pts)[r,u,f].forEach((x,i)=>{const d=p.dot(x);a[i]=Math.min(a[i],d);b[i]=Math.max(b[i],d)});
 const c=[0,1,2].map(i=>(a[i]+b[i])/2);return{c:V(0,0,0).addScaledVector(r,c[0]).addScaledVector(u,c[1]).addScaledVector(f,c[2]),w:(b[0]-a[0])/2,h:(b[1]-a[1])/2,d:(b[2]-a[2])/2}}
function draw(target,o){ // o:{ex,t,roles,az,el,zoom}
 if(!ren)return false;const e=E[o.ex],w=target.width,h=target.height;if(!w||!h)return false;
 if(sz!==w+'x'+h){ren.setSize(w,h,false);sz=w+'x'+h}
 if(cur!==o.ex){if(cur)kit[cur].forEach(k=>k.g.visible=false);if(!kit[o.ex]){kit[o.ex]=e.x();kit[o.ex].forEach(k=>scene.add(k.g))}kit[o.ex].forEach(k=>k.g.visible=true);cur=o.ex}
 const PT=fits[o.ex]||(fits[o.ex]=fit(o.ex));
 colour(o.roles||{});pose(e.f?e.f(o.t):mix(e.a,e.b,o.t));kit[o.ex].forEach(k=>k.u&&k.u());
 const az=(o.cam?o.cam[0]:e.c[0]+(o.az||0))*D,el=Math.max(-4,Math.min(84,o.cam?o.cam[1]:e.c[1]))*D,F=ext(PT,az,el),asp=w/h,tg=Math.tan(15*D),ds=(Math.max((F.h+.09)/tg,(F.w+.09)/(tg*asp))+F.d*.7)*(o.zoom||1)*(e.zm||1),c=F.c;
 cam.aspect=asp;cam.updateProjectionMatrix();cam.position.set(c.x+Math.sin(az)*Math.cos(el)*ds,Math.max(.06,c.y+Math.sin(el)*ds),c.z+Math.cos(az)*Math.cos(el)*ds);cam.lookAt(c);
 key.target.position.set(c.x,.6,c.z);key.position.set(2.2*Math.cos(az)+2.2*Math.sin(az),4.2,c.z+2.4*Math.cos(az)-2*Math.sin(az));
 ren.render(scene,cam);const g=target.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(canvas,0,0);return true}
function pick(px,py){ // px,py em coordenadas normalizadas -1..1, sobre a última imagem desenhada
 const v=V(0,0,0),q=V(0,0,0);let best=0,bz=9;for(let i=0;i<nv;i++){v.fromArray(pos,i*3);q.set(0,0,0);for(let k=0;k<4;k++){const w=sw[i*4+k]/255;if(!w)continue;const n=si[i*4+k],b=bones[n];q.addScaledVector(v.clone().sub(restV[n]).applyQuaternion(b.quaternion).add(b.position),w)}
  q.project(cam);if(Math.abs(q.x-px)<.022*(1/cam.aspect)&&Math.abs(q.y-py)<.022&&q.z<bz&&mid[i]&&mid[i]!==30){bz=q.z;best=mid[i]}}return best}
const restV=ORDER.map(restOf);
return{draw,pick,ok:!!ren,ids:Object.keys(E),iso:id=>!!E[id].iso,cam:id=>[E[id].c[0],E[id].c[1]]}})();
