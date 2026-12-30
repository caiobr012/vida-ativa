import { q, Erro, rota, usuario, limite } from './_lib.js';
import { horaEm, soma } from './_pontos.js';
// Foto que comprova o treino no PumpGame: uma por dia, vista só por quem está em uma liga com a pessoa.
// A imagem é apagada 24 horas depois; fica só a marca de que o dia foi comprovado.
export const limpar = () => q('update provas set img=null where img is not null and vence<now()');
// o plano grátis do banco tem 5 GB de tráfego por mês; perto disso as fotos param de abrir e o resto continua
const TETO = +process.env.TETO_FOTOS || 3.5e9;
const MES = "to_char(now(),'YYYY-MM')";
// a foto é na hora: vale até 2 horas depois do fim do treino, no relógio de quem treinou
const PRAZO = 120;
const agora = (v) => { try { return horaEm(String(v || 'America/Sao_Paulo')); } catch { return horaEm('America/Sao_Paulo'); } };

// tira os blocos do JPEG que podem levar localização, aparelho e data
export function semDados(b) {
  if (b.length < 200 || b.readUInt16BE(0) !== 0xffd8 || b.readUInt16BE(b.length - 2) !== 0xffd9) return null;
  const p = [b.subarray(0, 2)];
  for (let i = 2; i + 4 <= b.length;) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1], n = b.readUInt16BE(i + 2);
    if (m === 0xda) { p.push(b.subarray(i)); return Buffer.concat(p); }
    if (n < 2 || i + 2 + n > b.length) return null;
    if (m !== 0xe1 && m !== 0xed && m !== 0xfe) p.push(b.subarray(i, i + 2 + n));
    i += 2 + n;
  }
  return null;
}

export default rota(async (req, res) => {
  const u = await usuario(req);
  await limpar();
  if (req.method === 'GET' && req.query.u) {
    const [f] = await q(`select encode(img,'base64') img,greatest(1,extract(epoch from vence-now()))::int s from provas p where p.usuario::text=$1 and p.dia=$2 and p.img is not null
      and (p.usuario=$3 or exists (select 1 from membros a join membros b on a.liga=b.liga where a.usuario=$3 and b.usuario=p.usuario)) and coalesce((select bytes from uso where mes=${MES}),0)<$4`, [String(req.query.u), String(req.query.d || ''), u.id, TETO]);
    if (!f) throw new Erro(404, 'Foto não encontrada.');
    await q(`insert into uso(mes,bytes) values (${MES},$1) on conflict (mes) do update set bytes=uso.bytes+excluded.bytes`, [f.img.length]);
    res.setHeader('Cache-Control', `private, max-age=${f.s}`);
    res.setHeader('Content-Type', 'image/jpeg');
    res.statusCode = 200;
    res.end(Buffer.from(f.img, 'base64'));
    return;
  }
  // treinos recentes que valem para alguma liga em andamento e ainda precisam de foto
  if (req.method === 'GET') return { falta: (await q(`select f.id,f.dia d,f.titulo t,f.fim from feitos f where f.usuario=$1 and f.fim>=$2 and not exists (select 1 from provas p where p.usuario=f.usuario and p.dia=f.dia)
    and exists (select 1 from membros m join ligas l on l.id=m.liga where m.usuario=f.usuario and f.dia>=m.entrou and f.dia>=l.inicio and f.dia<=coalesce(l.fim,'9999')) order by f.dia desc,f.criado_em desc`, [u.id, soma(agora(req.query.fuso), -PRAZO)])).map(({ fim, ...f }) => ({ ...f, ate: soma(fim, PRAZO) })) };
  if (req.method === 'PUT') {
    await limite('prova:' + u.id, 15, 60);
    const [f] = await q('select id,dia,fim from feitos where usuario=$1 and id=$2', [u.id, String(req.body.feito || '')]);
    if (!f) throw new Erro(400, 'Este treino ainda não chegou à liga ou não atingiu o mínimo para pontuar.');
    const h = agora(req.body.fuso);
    if (!f.fim || soma(f.fim, PRAZO) < h) throw new Erro(400, 'O prazo da foto passou: ela vale até 2 horas depois do fim do treino.');
    if (f.dia > h.slice(0, 10)) throw new Erro(400, 'Este treino está marcado para outro dia.');
    const img = semDados(Buffer.from(String(req.body.img || '').slice(0, 220_000), 'base64'));
    if (!img || img.length > 150_000) throw new Erro(400, 'Não consegui ler essa foto. Tente outra.');
    await q(`insert into provas(usuario,dia,feito,img,v,vence) values ($1,$2,$3,$4,extract(epoch from clock_timestamp())::int,now()+interval '24 hours')
      on conflict (usuario,dia) do update set feito=excluded.feito,img=excluded.img,v=greatest(excluded.v,provas.v+1),vence=excluded.vence`, [u.id, f.dia, f.id, img]);
    return { ok: true };
  }
  if (req.method === 'DELETE') {
    const de = String(req.body.usuario || u.id);
    // a própria pessoa ou quem administra uma liga em que ela está
    const r = await q('delete from provas p where p.usuario::text=$1 and p.dia=$2 and (p.usuario=$3 or exists (select 1 from ligas l join membros m on m.liga=l.id where l.dono=$3 and m.usuario=p.usuario)) returning 1', [de, String(req.body.dia || ''), u.id]);
    if (!r.length) throw new Erro(404, 'Esta foto não existe mais.');
    return { ok: true };
  }
  throw new Erro(405, 'Método não aceito.');
});
