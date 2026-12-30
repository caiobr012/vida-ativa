import { q, Erro, rota, usuario, limite } from './_lib.js';
// Foto de perfil: o navegador já envia recortada e pequena. Só a própria pessoa e quem está em uma liga com ela conseguem ver.
export default rota(async (req, res) => {
  const u = await usuario(req);
  if (req.method === 'GET') {
    const de = String(req.query.u || '');
    const [f] = await q(`select img from fotos where usuario::text=$1 and (usuario=$2 or exists (select 1 from membros a join membros b on a.liga=b.liga where a.usuario=$2 and b.usuario=fotos.usuario))`, [de, u.id]);
    if (!f) throw new Erro(404, 'Foto não encontrada.');
    // o endereço muda a cada foto nova, então o navegador pode guardar
    res.setHeader('Cache-Control', 'private, max-age=2592000');
    res.setHeader('Content-Type', 'image/jpeg');
    res.statusCode = 200;
    res.end(f.img);
    return;
  }
  if (req.method === 'DELETE') { await q('delete from fotos where usuario=$1', [u.id]); return { foto: null }; }
  if (req.method !== 'PUT') throw new Erro(405, 'Método não aceito.');
  await limite('foto:' + u.id, 20, 60);
  const img = Buffer.from(String(req.body.img || '').slice(0, 200_000), 'base64');
  if (img.length < 200 || img.length > 120_000 || img.readUIntBE(0, 3) !== 0xffd8ff || img.readUInt16BE(img.length - 2) !== 0xffd9) throw new Erro(400, 'Não consegui ler essa foto. Tente outra.');
  const [r] = await q('insert into fotos(usuario,img,v) values ($1,$2,extract(epoch from clock_timestamp())::int) on conflict (usuario) do update set img=excluded.img,v=greatest(excluded.v,fotos.v+1) returning v', [u.id, img]);
  return { foto: r.v };
});
