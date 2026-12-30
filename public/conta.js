// Conta e sincronização. O app grava primeiro no aparelho e depois envia para a conta.
// Se dois aparelhos mudaram os dados, os registros são juntados um a um pelo id.
const Conta=(()=>{
const K='vidaativa.conta',LISTAS=['med','marcos','planos','treinos','sess','ativ','agenda','ref','agua','alim'];
let m={};try{m=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
const C={on:null,user:m.user||null};
// a base precisa ser uma cópia: se dividir listas com S, um registro novo pareceria já sincronizado
const cp=o=>o==null?null:JSON.parse(JSON.stringify(o));
const guardar=()=>{try{localStorage.setItem(K,JSON.stringify(m))}catch(e){}};
const can=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const enviar=()=>{const{live,demo,...r}=S;return JSON.parse(JSON.stringify(r))};
C.api=async(metodo,url,corpo)=>{const r=await fetch(url,{method:metodo,credentials:'same-origin',headers:metodo==='GET'?{}:{'Content-Type':'application/json'},body:metodo==='GET'?undefined:JSON.stringify(corpo||{})});let b;try{b=await r.json()}catch(e){b={erro:'O servidor não respondeu como esperado.'}}if(!r.ok)throw Object.assign(new Error(b.erro||'Erro'),{status:r.status,b});return b};
function juntar(base,meu,dele){base=base||{};const r={...dele,...meu};
 for(const l of LISTAS){const B=new Map((base[l]||[]).map(x=>[x.id,can(x)])),D=new Map((dele[l]||[]).map(x=>[x.id,x])),M=new Map((meu[l]||[]).map(x=>[x.id,x]));
  r[l]=[...new Set([...D.keys(),...M.keys()])].flatMap(id=>{const a=M.get(id),b=D.get(id);if(a&&b)return[can(a)!==B.get(id)?a:b];return B.has(id)?[]:[a||b]})}
 r.user={...meu.user,...dele.user};if(base.user)for(const k in meu.user)if(meu.user[k]!==base.user[k])r.user[k]=meu.user[k];return r}
async function adotar(u){const d=await C.api('GET','/api/dados'),R=d.dados?{...blank(),...d.dados}:null,vivo=S.live;
 if(m.uid===u.id)S=R?cp(juntar(m.base,S,R)):S;else if(!m.uid&&S.ok&&!S.demo)S=R?juntar(null,S,R):S;else S=R||blank();
 S.live=S.live||(m.uid&&m.uid!==u.id?null:vivo)||null;S.demo=false;S.ok=1;if(!S.user.nome)S.user.nome=u.nome.split(' ')[0];
 m={uid:u.id,user:u,rev:d.rev,base:cp(d.dados),sujo:!d.dados||can(enviar())!==can(d.dados)};C.user=u;saveLocal();guardar();if(m.sujo)subir()}
let t,rodando;
async function subir(){clearTimeout(t);if(!C.user||rodando||!m.sujo)return;rodando=1;
 try{const e=enviar(),r=await C.api('PUT','/api/dados',{rev:m.rev,dados:e});m.rev=r.rev;m.base=e;m.sujo=can(enviar())!==can(e)}
 catch(e){if(e.status===409){const R={...blank(),...(e.b.dados||{})};S=cp(juntar(m.base,S,R));m.base=cp(e.b.dados);m.rev=e.b.rev;saveLocal();if(!dl.open)render()}else if(e.status===401){C.user=null;m.user=null;toast('Sua sessão terminou. Entre de novo para sincronizar.');render()}else{rodando=0;guardar();t=setTimeout(subir,30000);return}}
 rodando=0;guardar();if(m.sujo)t=setTimeout(subir,300)}
async function baixar(){if(!C.user||m.sujo||rodando||dl.open)return subir();try{const d=await C.api('GET','/api/dados');if(d.rev!==m.rev&&d.dados&&!m.sujo){const v=S.live;S={...blank(),...d.dados,live:v};m.rev=d.rev;m.base=cp(d.dados);guardar();saveLocal();render()}}catch(e){}}
C.mudou=()=>{if(!C.user)return;m.sujo=true;guardar();clearTimeout(t);t=setTimeout(subir,800)};
C.iniciar=async()=>{try{const r=await C.api('GET','/api/auth');C.on=true;if(r.usuario)await adotar(r.usuario);else{C.user=null;m.user=null;guardar()}}catch(e){C.on=!!m.uid&&!e.status;if(!C.on)C.user=null}render()};
C.entrar=async(acao,corpo)=>{const r=await C.api('POST','/api/auth?acao='+acao,corpo);C.on=true;await adotar(r.usuario)};
C.sair=async()=>{if(m.sujo)await subir();if(m.sujo)throw new Error('Ainda há registros por enviar. Conecte-se à internet e tente de novo.');await C.api('POST','/api/auth?acao=sair');C.limpar()};
C.limpar=()=>{C.user=null;m={};S=blank();saveLocal();guardar()};
C.nome=u=>{C.user=m.user=u;guardar()};
C.pendente=()=>!!m.sujo;
// envia já o que falta, sem esperar o intervalo
C.agora=async()=>{for(let i=0;i<40&&rodando;i++)await new Promise(r=>setTimeout(r,100));await subir()};
addEventListener('online',()=>subir());document.addEventListener('visibilitychange',()=>document.hidden?subir():baixar());
return C})();
