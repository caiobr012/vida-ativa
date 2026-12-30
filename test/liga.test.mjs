// Precisa de DATABASE_URL apontando para um banco de teste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servidor } from './servidor.mjs';
import { q } from '../api/_lib.js';
import { mais, segunda, hojeEm, horaEm, soma } from '../api/_pontos.js';
await new Promise((r) => servidor.listen(0, r));
const base = `http://localhost:${servidor.address().port}`;
test.after(() => { servidor.close(); setTimeout(() => process.exit(), 100).unref(); });
const pessoa = async (nome) => {
  let ck = '';
  const f = async (metodo, url, corpo) => {
    const r = await fetch(base + url, { method: metodo, headers: { ...(corpo ? { 'content-type': 'application/json' } : {}), cookie: ck }, body: corpo && JSON.stringify(corpo) });
    const c = r.headers.get('set-cookie'); if (c) ck = c.split(';')[0];
    const bin = r.headers.get('content-type')?.startsWith('image/');
    return { s: r.status, b: bin ? Buffer.from(await r.arrayBuffer()) : await r.json(), h: r.headers };
  };
  f.id = (await f('POST', '/api/auth?acao=criar', { nome, email: `${nome}${Date.now()}@t.dev`, senha: 'segredo123', aceito: true })).b.usuario.id;
  f.liga = (acao, x) => f('POST', '/api/liga', { acao, ...x });
  return f;
};
const fuso = 'America/Manaus', hoje = hojeEm(fuso), seg = segunda(hoje);
const corrida = (id, dia, dist = 5) => ({ id, mod: 'corrida', ini: dia + (dia === hoje ? horaEm(fuso).slice(10) : 'T07:00'), dur: 30, dist, nota: 'segredo', m: {} });
const [A, B, C, D, E, X] = await Promise.all(['Ana', 'Bia', 'Caio', 'Davi', 'Eva', 'Xis'].map(pessoa));
let id, codigo;

test('liga: criar, convite e entrada', async () => {
  assert.equal((await A.liga('criar', { nome: ' ' })).s, 400);
  id = (await A.liga('criar', { nome: 'Turma', semanas: 4, fuso })).b.id;
  const l = (await A('GET', '/api/liga?id=' + id)).b; codigo = l.liga.codigo;
  assert.deepEqual([l.liga.inicio, l.liga.fim, l.liga.rodadas], [null, null, 4]);
  assert.equal((await X('GET', '/api/liga?id=' + id)).s, 404);
  const c = (await X('GET', '/api/liga?convite=' + codigo)).b;
  assert.deepEqual([c.nome, c.dono, c.n, c.dentro, c.id], ['Turma', 'Ana', 1, false, undefined]);
  for (const p of [B, C, D, E]) assert.equal((await p.liga('entrar', { codigo })).b.id, id);
  await B.liga('entrar', { codigo });
  assert.equal((await A('GET', '/api/liga?id=' + id)).b.membros.length, 5);
  assert.equal((await X.liga('entrar', { codigo: 'nada' })).s, 404);
});
const jpeg = (exif = 0) => { const s = (m, d) => Buffer.concat([Buffer.from([0xff, m, 0, d.length + 2]), d]); return Buffer.concat([Buffer.from([0xff, 0xd8]), s(0xe0, Buffer.from('JFIF')), ...(exif ? [s(0xe1, Buffer.from('Exif GPS -3.1,-60'))] : []), Buffer.from([0xff, 0xda]), Buffer.alloc(400, 7), Buffer.from([0xff, 0xd9])]).toString('base64'); };
test('pontos vêm dos registros, sem vazar observações, e somem se o treino for apagado', async () => {
  const dados = { ativ: [corrida('c1', hoje), corrida('velho', '2020-01-01')], sess: [{ id: 's1', ini: hoje + 'T11:00', dur: 40, nome: 'Peito', sets: [{ ex: 'supino', kg: 87, reps: 8 }] }] };
  assert.equal((await B('PUT', '/api/dados', { rev: 0, dados })).b.rev, 1);
  let l = (await A('GET', '/api/liga?id=' + id)).b;
  assert.deepEqual(l.mural.map((f) => [f.u, f.p, f.t]).sort(), [[B.id, 10, 'Corrida'], [B.id, 10, 'Peito']]);
  const soTexto = JSON.stringify(l, (k, v) => (['id', 'u', 'eu', 'dono', 'codigo'].includes(k) ? undefined : v));
  assert.ok(!/segredo|87|supino|@t\.dev/.test(soTexto), soTexto);
  await B('PUT', '/api/dados', { rev: 1, dados: { ...dados, sess: [] } });
  l = (await A('GET', '/api/liga?id=' + id)).b; assert.equal(l.mural.length, 1);
});
test('iniciar: mercado fecha no próximo domingo e a rodada 1 começa na segunda', async () => {
  assert.equal((await A('GET', '/api/liga?id=' + id)).b.feitos.length, 0); // em preparação nada conta
  assert.equal((await B('GET', '/api/prova?fuso=' + fuso)).b.falta.length, 0); // nem cobra foto
  assert.equal((await B.liga('iniciar', { id })).s, 403);
  const ini = mais(seg, 7);
  assert.equal((await A.liga('iniciar', { id })).b.inicio, ini);
  assert.equal((await A.liga('iniciar', { id })).s, 400);
  let l = (await A('GET', '/api/liga?id=' + id)).b;
  assert.deepEqual([l.liga.inicio, l.liga.fim], [ini, mais(ini, 27)]); assert.equal(new Date(mais(ini, -1) + 'T00:00Z').getUTCDay(), 0);
  assert.equal(l.feitos.length, 0); assert.equal(l.mural.length, 1);
  await A.liga('editar', { id, nome: 'Turma', rodadas: 8 }); assert.equal((await A('GET', '/api/liga?id=' + id)).b.liga.fim, mais(ini, 55));
  assert.equal((await B.liga('recomecar', { id })).s, 403); await A.liga('recomecar', { id });
  l = (await A('GET', '/api/liga?id=' + id)).b.liga; assert.deepEqual([l.inicio, l.fim, l.rodadas], [null, null, 8]);
  await A.liga('iniciar', { id }); await q('update ligas set inicio=$2,fim=$3 where id=$1', [id, seg, mais(seg, 27)]);
  assert.equal((await A('GET', '/api/liga?id=' + id)).b.feitos.length, 0); // sem foto não vale
});
test('foto do treino: comprova o dia, só a liga vê e some em 24 horas', async () => {
  const ver = async (p = A) => (await p('GET', '/api/liga?id=' + id)).b, url = `/api/prova?u=${B.id}&d=${hoje}`;
  assert.deepEqual((await B('GET', '/api/prova?fuso=' + fuso)).b.falta.map((f) => f.id), ['c1']);
  assert.equal((await A('PUT', '/api/prova', { fuso, feito: 'c1', img: jpeg() })).s, 400); // treino de outra pessoa
  assert.equal((await B('PUT', '/api/prova', { fuso, feito: 'c1', img: Buffer.from('<svg>'.repeat(99)).toString('base64') })).s, 400);
  assert.equal((await B('PUT', '/api/prova', { fuso, feito: 'c1', img: jpeg(1) })).s, 200);
  let l = await ver(); assert.equal(l.feitos.length, 1); assert.ok(l.mural[0].c && l.mural[0].fv);
  assert.equal((await B('GET', '/api/prova?fuso=' + fuso)).b.falta.length, 0);
  const f = await A('GET', url); assert.equal(f.h.get('content-type'), 'image/jpeg'); assert.ok(!f.b.includes('Exif')); assert.match(f.h.get('cache-control'), /private, max-age=8\d{4}/);
  assert.equal((await X('GET', url)).s, 404);
  assert.equal((await C('DELETE', '/api/prova', { usuario: B.id, dia: hoje })).s, 404); // só a pessoa ou quem administra
  assert.equal((await A('DELETE', '/api/prova', { usuario: B.id, dia: hoje })).s, 200); assert.equal((await ver()).feitos.length, 0);
  await B('PUT', '/api/prova', { fuso, feito: 'c1', img: jpeg() });
  await q("insert into uso(mes,bytes) values (to_char(now(),'YYYY-MM'),9e9) on conflict (mes) do update set bytes=9e9");
  assert.equal((await A('GET', url)).s, 404); assert.equal((await ver()).feitos.length, 1); // freio de tráfego não tira pontos
  await q('delete from uso');
  await q("update provas set vence=now()-interval '1 minute'");
  assert.equal((await A('GET', url)).s, 404); assert.equal((await fetch(base + '/api/limpar')).status, 200);
  assert.equal((await q('select count(img)::int n from provas'))[0].n, 0);
  l = await ver(); assert.equal(l.feitos.length, 1); assert.equal(l.mural[0].fv, null); // a foto some, o ponto fica
  const fim = (m) => q('update feitos set fim=$2 where usuario=$1', [B.id, soma(horaEm(fuso), m)]), manda = async () => (await B('PUT', '/api/prova', { fuso, feito: 'c1', img: jpeg() })).s;
  await q('delete from provas');
  await fim(-125); assert.equal(await manda(), 400); assert.equal((await B('GET', '/api/prova?fuso=' + fuso)).b.falta.length, 0); // passou de 2 horas
  await fim(-110); assert.equal((await B('GET', '/api/prova?fuso=' + fuso)).b.falta[0].ate, soma(horaEm(fuso), 10)); assert.equal(await manda(), 200);
});
test('rodada encerrada fica fechada', async () => {
  const antigo = mais(seg, -10);
  await q("insert into feitos(usuario,id,dia,modo,pts,bonus,titulo,detalhe) values ($1,'x1',$2,'corrida',10,'[]','Corrida','')", [B.id, antigo]);
  await B('PUT', '/api/dados', { rev: 2, dados: { ativ: [corrida('c1', hoje), corrida('x1', hoje, 9), corrida('x2', antigo)] } });
  assert.deepEqual((await q('select id,dia from feitos where usuario=$1 order by id', [B.id])).map((f) => [f.id, f.dia]), [['c1', hoje], ['x1', antigo]]);
});
test('escalação: validação, sempre para a próxima segunda, e segredo da próxima rodada', async () => {
  const t = (...u) => u.map((p) => ({ u: p.id, m: 'corrida' })), esc = (time) => A.liga('escalar', { id, time, nome: 'Raposas' });
  assert.equal((await esc({ t: t(B, C) })).s, 400);
  assert.equal((await esc({ t: t(A, B, C) })).s, 400);
  assert.equal((await esc({ t: t(B, C, X) })).s, 400);
  assert.equal((await esc({ t: t(B, C, D), cap: 0, r: t(B)[0] })).s, 400);
  assert.equal((await esc({ t: [{ u: B.id, m: 'xadrez' }, ...t(C, D)] })).s, 400);
  assert.equal((await esc({ t: t(B, C, D), cap: 1, r: t(E)[0] })).b.desde, mais(seg, 7));
  assert.equal((await esc({ t: t(B, C, E), cap: 9, r: t(D)[0] })).b.desde, mais(seg, 7));
  assert.equal((await A('GET', '/api/liga?id=' + id)).b.esc.length, 1);
  assert.equal((await B('GET', '/api/liga?id=' + id)).b.esc.length, 0);
  await q('update escalacoes set desde=$2,semana=$2 where liga=$1', [id, seg]);
  assert.equal((await B('GET', '/api/liga?id=' + id)).b.esc[0].time.cap, 0);
  assert.equal((await esc({ t: t(C, D, E) })).b.desde, mais(seg, 7));
  assert.equal((await B('GET', '/api/liga?id=' + id)).b.esc.length, 1);
});
test('reações só de quem está na liga', async () => {
  const r = (p, emoji, feito = 'c1') => p.liga('reagir', { id, dono: B.id, feito, emoji });
  assert.equal((await r(X, '🔥')).s, 404); assert.equal((await r(A, '🔥', 'nada')).s, 404);
  await r(A, '🔥'); await r(A, '👏'); await r(C, '💪');
  assert.deepEqual((await A('GET', '/api/liga?id=' + id)).b.reac.map((x) => x.e).sort(), ['👏', '💪'].sort());
  await r(A, '<b>'); assert.equal((await A('GET', '/api/liga?id=' + id)).b.reac.length, 1);
});
test('foto: só imagem, visível para a pessoa e para a liga', async () => {
  const img = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(400, 7), Buffer.from([0xff, 0xd9])]);
  assert.equal((await B('PUT', '/api/foto', { img: Buffer.from('<svg onload=alert(1)>'.repeat(20)).toString('base64') })).s, 400);
  const v = (await B('PUT', '/api/foto', { img: img.toString('base64') })).b.foto;
  assert.ok((await B('PUT', '/api/foto', { img: img.toString('base64') })).b.foto > v);
  const f = await A('GET', '/api/foto?u=' + B.id);
  assert.equal(f.h.get('content-type'), 'image/jpeg'); assert.ok(f.b.equals(img)); assert.match(f.h.get('cache-control'), /private/);
  assert.equal((await X('GET', '/api/foto?u=' + B.id)).s, 404);
  assert.ok((await B('GET', '/api/auth')).b.usuario.foto > v);
  assert.equal((await B('DELETE', '/api/foto', {})).b.foto, null);
  assert.equal((await A('GET', '/api/foto?u=' + B.id)).s, 404);
});
test('gerenciar: várias ligas, nome do time, edição e administração', async () => {
  const dois = (await A.liga('criar', { nome: 'Outra', semanas: 0, fuso })).b.id;
  assert.deepEqual((await A('GET', '/api/liga')).b.ligas.map((l) => [l.nome, l.minha]).sort(), [['Outra', true], ['Turma', true]]);
  await A.liga('time', { id, nome: 'Raposas' }); await A.liga('time', { id: dois, nome: 'Lobos' });
  assert.equal((await B('GET', '/api/liga?id=' + id)).b.membros.find((m) => m.id === A.id).time, 'Raposas');
  assert.equal((await B.liga('editar', { id, nome: 'X' })).s, 403);
  assert.equal((await A.liga('editar', { id, nome: '' })).s, 400);
  const fim = (await A('GET', '/api/liga?id=' + id)).b.liga.fim, ver = async () => { const l = (await A('GET', '/api/liga?id=' + id)).b.liga; return [l.nome, l.fim]; };
  await A.liga('editar', { id, nome: 'Turma 2', rodadas: null }); assert.deepEqual(await ver(), ['Turma 2', fim]);
  await A.liga('editar', { id, nome: 'Turma 2', rodadas: 0 }); assert.deepEqual(await ver(), ['Turma 2', null]);
  await A.liga('editar', { id, nome: 'Turma', rodadas: 1 }); assert.deepEqual(await ver(), ['Turma', mais(seg, 6)]);
  assert.equal((await A.liga('passar', { id, usuario: X.id })).s, 404);
  await A.liga('passar', { id, usuario: B.id }); assert.equal((await A.liga('editar', { id, nome: 'X' })).s, 403);
  await B.liga('passar', { id, usuario: A.id });
  assert.equal((await A.liga('excluir', { id: dois })).s, 200); assert.equal((await A('GET', '/api/liga')).b.ligas.length, 1);
});
test('saída, remoção e troca de dono', async () => {
  assert.equal((await B.liga('remover', { id, usuario: C.id })).s, 403);
  assert.equal((await A.liga('remover', { id, usuario: C.id })).s, 200);
  assert.equal((await C('GET', '/api/liga?id=' + id)).s, 404);
  const novo = (await A.liga('convite', { id })).b.codigo;
  assert.equal((await C.liga('entrar', { codigo })).s, 404);
  assert.equal((await X('GET', '/api/liga?convite=' + novo)).s, 200);
  assert.equal((await A('POST', '/api/auth?acao=excluir', { senha: 'segredo123' })).s, 200);
  const l = (await B('GET', '/api/liga?id=' + id)).b;
  assert.equal(l.liga.dono, B.id); assert.equal(l.membros.length, 3);
  await B.liga('sair', { id });
  assert.equal((await q('select 1 from feitos where usuario=$1', [B.id])).length, 0);
  assert.equal((await D.liga('excluir', { id })).s, 200);
  assert.equal((await E('GET', '/api/liga?id=' + id)).s, 404);
});
