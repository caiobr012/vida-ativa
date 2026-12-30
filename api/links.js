import { q, Erro, rota, usuario, novoId, limite } from './_lib.js';
const txt = (v, n) => String(v ?? '').slice(0, n);
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1e6, Math.max(0, n)) : 0; };
const lista = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const cod = (v) => { const s = txt(v, 40); if (!/^[a-z0-9_]+$/i.test(s)) throw new Erro(400, 'Pedido inválido.'); return s; };
const opc = (o, i) => { for (const c of ['n', 'd', 's']) if (i?.[c] != null) o[c] = Math.min(600, num(i[c])); return o; };
const qts = (o, i) => { if (i.c && typeof i.c === 'object') o.c = Object.fromEntries(['aq', 'ws', 'bs', 'ds'].map((k) => [k, Math.min(20, Math.round(num(i.c[k])))])); return o; };
// modificadores: só valores conhecidos
const mods = (o, i) => {
  const m = i?.md, r = {}; if (!m || typeof m !== 'object') return o;
  const n = (k, max) => { const v = Math.min(max, num(m[k])); if (m[k] != null && (v || k === 'da' || k === 'dp')) r[k] = v; };
  n('lado', 60); n('cor', 6); n('fa', 2); n('da', 600); n('dp', 600); n('pr', 600); n('pk', 100);
  if (['exp', 'neg', 'par', 'iso'].includes(m.jt)) r.jt = m.jt;
  if (['co', 'aj', 're'].includes(m.car)) r.car = m.car;
  if (Array.isArray(m.cad)) r.cad = [0, 1, 2].map((k) => Math.min(30, Math.round(num(m.cad[k]))));
  if (Array.isArray(m.pir)) r.pir = lista(m.pir, 20).map((x) => Math.min(600, Math.round(num(x)))).filter(Boolean);
  if (Array.isArray(m.sub)) r.sub = lista(m.sub, 3).map(cod);
  if (m.nota) r.nota = txt(m.nota, 160);
  if (Object.keys(r).length) o.md = r; return o;
};
const itens = (v) => lista(v, 60).map((i) => mods(qts(opc({ ex: cod(i.ex), meta: txt(i.meta, 80), bi: i.bi ? 1 : 0 }, i), i), i));
const ficha = (d) => ({ nome: txt(d.nome, 80), tm: opc({}, d.tm), it: itens(d.it) });
// Só entra no link o que está listado aqui. Percurso, observações e medidas nunca saem.
const FORMA = {
  ficha,
  plano: (d) => ({ nome: txt(d.nome, 80), fichas: lista(d.fichas, 30).map(ficha) }),
  treino: (d) => ({ nome: txt(d.nome, 80), ini: txt(d.ini, 16), dur: num(d.dur), grp: lista(d.grp, 30).map((g) => lista(g, 10).map(cod)), sets: lista(d.sets, 400).map((s) => ({ ex: cod(s.ex), kg: num(s.kg), reps: num(s.reps), t: txt(s.t, 6), ...(s.l ? { l: 1 } : {}) })) }),
  atividade: (d) => ({ mod: cod(d.mod), nome: txt(d.nome, 60), ini: txt(d.ini, 16), dur: num(d.dur), dist: num(d.dist), elev: num(d.elev) }),
};
export default rota(async (req) => {
  const id = txt(req.query.id, 40);
  if (req.method === 'GET' && id) {
    const [l] = await q('select l.tipo,l.conteudo as dados,u.nome as autor from links l join usuarios u on u.id=l.usuario where l.id=$1', [id]);
    if (!l) throw new Erro(404, 'Este link não existe ou foi desativado por quem compartilhou.');
    return l;
  }
  const u = await usuario(req);
  if (req.method === 'GET') return { links: await q("select id,tipo,ref,conteudo->>'nome' as nome,criado_em from links where usuario=$1 order by criado_em desc", [u.id]) };
  if (req.method === 'DELETE') { await q('delete from links where id=$1 and usuario=$2', [id, u.id]); return { ok: true }; }
  if (req.method !== 'POST') throw new Erro(405, 'Método não aceito.');
  const { tipo, ref, dados } = req.body;
  if (!Object.hasOwn(FORMA, tipo) || !dados || typeof dados !== 'object' || !ref) throw new Erro(400, 'Pedido inválido.');
  await limite('link:' + u.id, 60, 60);
  const [l] = await q('insert into links(id,usuario,tipo,ref,conteudo) values ($1,$2,$3,$4,$5) on conflict (usuario,tipo,ref) do update set conteudo=excluded.conteudo returning id', [novoId(), u.id, tipo, txt(ref, 60), JSON.stringify(FORMA[tipo](dados))]);
  return l;
});
