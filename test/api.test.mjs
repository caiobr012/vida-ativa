// Precisa de DATABASE_URL apontando para um banco de teste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servidor } from './servidor.mjs';
await new Promise((r) => servidor.listen(0, r));
const base = `http://localhost:${servidor.address().port}`;
test.after(() => { servidor.close(); setTimeout(() => process.exit(), 100).unref(); });
const cliente = () => {
  let ck = '';
  return async (metodo, url, corpo, h = {}) => {
    const r = await fetch(base + url, { method: metodo, headers: { ...(corpo ? { 'content-type': 'application/json' } : {}), cookie: ck, ...h }, body: corpo && JSON.stringify(corpo) });
    const c = r.headers.get('set-cookie'); if (c) ck = c.split(';')[0];
    return { s: r.status, b: await r.json(), c };
  };
};
const n = Date.now(), A = cliente(), B = cliente(), X = cliente();
const conta = (k) => ({ nome: 'Pessoa ' + k, email: `${k}${n}@teste.dev`, senha: 'segredo-' + k + '-123', aceito: true });

test('cadastro valida, exige consentimento e abre sessão protegida', async () => {
  assert.equal((await A('POST', '/api/auth?acao=criar', { ...conta('a'), senha: '123' })).s, 400);
  assert.equal((await A('POST', '/api/auth?acao=criar', { ...conta('a'), aceito: false })).s, 400);
  const r = await A('POST', '/api/auth?acao=criar', conta('a'));
  assert.equal(r.s, 200); assert.match(r.c, /HttpOnly; SameSite=Lax/); assert.equal(r.b.usuario.senha, undefined);
  assert.equal((await B('POST', '/api/auth?acao=criar', conta('a'))).s, 409);
  assert.equal((await B('POST', '/api/auth?acao=criar', conta('b'))).s, 200);
});
test('dados ficam isolados por conta e revisões antigas são recusadas', async () => {
  assert.equal((await X('GET', '/api/dados')).s, 401);
  assert.equal((await A('PUT', '/api/dados', { rev: 0, dados: { peso: 80 } })).b.rev, 1);
  assert.equal((await B('GET', '/api/dados')).b.dados, null);
  assert.equal((await A('PUT', '/api/dados', { rev: 1, dados: { peso: 79 } })).b.rev, 2);
  const c = await A('PUT', '/api/dados', { rev: 1, dados: { peso: 1 } });
  assert.equal(c.s, 409); assert.deepEqual(c.b.dados, { peso: 79 });
});
test('link é público, filtra campos e só o dono desativa', async () => {
  const d = { tipo: 'ficha', ref: 'f1', dados: { nome: 'Treino A', segredo: 1, it: [{ ex: 'supino', meta: '3x10', peso: 80, md: { lado: 30, jt: 'neg', car: 'xx', cor: 99, cad: [3, 1, 900], pir: [12, 'a', 8], sub: ['flexao'], nota: 'Banco 4', da: 0, x: '<b>' } }] } };
  assert.equal((await X('POST', '/api/links', d)).s, 401);
  const { b: { id } } = await A('POST', '/api/links', d);
  const p = await X('GET', '/api/links?id=' + id);
  assert.deepEqual(p.b, { tipo: 'ficha', autor: 'Pessoa a', dados: { nome: 'Treino A', tm: {}, it: [{ ex: 'supino', meta: '3x10', bi: 0, md: { lado: 30, cor: 6, da: 0, jt: 'neg', cad: [3, 1, 30], pir: [12, 8], sub: ['flexao'], nota: 'Banco 4' } }] } });
  assert.equal((await A('POST', '/api/links', { ...d, dados: { ...d.dados, nome: 'Treino A2' } })).b.id, id);
  await B('DELETE', '/api/links?id=' + id, {});
  assert.equal((await X('GET', '/api/links?id=' + id)).b.dados.nome, 'Treino A2');
  const pl = await A('POST', '/api/links', { tipo: 'plano', ref: 't1', dados: { nome: 'ABC', fichas: [{ nome: 'A', tm: { n: 4, d: 90, x: 1 }, it: [{ ex: 'supino', s: 40, nota: 'x', c: { aq: 1, ws: 2, ds: 99, z: 1 } }] }] } });
  assert.deepEqual((await X('GET', '/api/links?id=' + pl.b.id)).b.dados, { nome: 'ABC', fichas: [{ nome: 'A', tm: { n: 4, d: 90 }, it: [{ ex: 'supino', meta: '', bi: 0, s: 40, c: { aq: 1, ws: 2, bs: 0, ds: 20 } }] }] });
  const at = await A('POST', '/api/links', { tipo: 'atividade', ref: 'r1', dados: { mod: 'corrida', dist: 5, rota: [[1, 2]], nota: 'x' } });
  assert.equal((await X('GET', '/api/links?id=' + at.b.id)).b.dados.rota, undefined);
  await A('DELETE', '/api/links?id=' + id, {});
  assert.equal((await X('GET', '/api/links?id=' + id)).s, 404);
  assert.equal((await A('POST', '/api/links', { tipo: 'constructor', ref: 'x', dados: {} })).s, 400);
});
test('bloqueia outra origem, senha errada repetida, e encerra sessões', async () => {
  assert.equal((await A('POST', '/api/auth?acao=sair', {}, { origin: 'https://outro.site' })).s, 403);
  let s; for (let i = 0; i < 11; i++) s = (await X('POST', '/api/auth?acao=entrar', { email: conta('b').email, senha: 'errada' })).s;
  assert.equal(s, 429);
  const A2 = cliente(); assert.equal((await A2('POST', '/api/auth?acao=entrar', conta('a'))).s, 200);
  assert.equal((await A('POST', '/api/auth?acao=senha', { atual: conta('a').senha, nova: 'nova-senha-456' })).s, 200);
  assert.equal((await A2('GET', '/api/dados')).s, 401);
  assert.equal((await A('GET', '/api/dados')).s, 200);
});
test('excluir a conta apaga tudo', async () => {
  assert.equal((await A('POST', '/api/auth?acao=excluir', { senha: 'errada' })).s, 400);
  const { b: { id } } = await A('POST', '/api/links', { tipo: 'ficha', ref: 'z', dados: { nome: 'Z', it: [] } });
  assert.equal((await A('POST', '/api/auth?acao=excluir', { senha: 'nova-senha-456' })).s, 200);
  assert.equal((await X('GET', '/api/links?id=' + id)).s, 404);
  assert.equal((await A('GET', '/api/auth')).b.usuario, null);
});

test('senha esquecida: código do README vale uma vez e derruba as outras sessões', async () => {
  const { readFile } = await import('node:fs/promises');
  const { q } = await import('../api/_lib.js');
  const sql = (await readFile(new URL('../README.md', import.meta.url), 'utf8')).match(/```sql\n([\s\S]*?)```/)[1];
  const mail = `rec${Date.now()}@t.dev`, C = cliente(), D = cliente();
  assert.equal((await C('POST', '/api/auth?acao=criar', { nome: 'Rec', email: mail, senha: 'antiga123', aceito: true })).s, 200);
  assert.deepEqual(await q(sql.replace('EMAIL', 'ninguem@t.dev')), []);
  const velho = (await q(sql.replace('EMAIL', mail)))[0].codigo, [{ codigo }] = await q(sql.replace('EMAIL', mail));
  assert.match(codigo, /^[0-9A-F]{12}$/);
  const rec = (x) => D('POST', '/api/auth?acao=recuperar', { email: mail, codigo, nova: 'nova12345', ...x });
  assert.equal((await rec({ codigo: velho })).s, 400);
  assert.equal((await rec({ codigo: '' })).s, 400);
  assert.equal((await rec({ email: 'outra@t.dev' })).s, 400);
  assert.equal((await rec({ nova: 'curta' })).s, 400);
  assert.equal((await rec({ codigo: ' ' + codigo.toLowerCase() + ' ' })).s, 200);
  assert.equal((await D('GET', '/api/auth')).b.usuario.email, mail);
  assert.equal((await C('GET', '/api/auth')).b.usuario, null);
  assert.equal((await rec()).s, 400);
  assert.equal((await C('POST', '/api/auth?acao=entrar', { email: mail, senha: 'antiga123' })).s, 401);
  assert.equal((await C('POST', '/api/auth?acao=entrar', { email: mail, senha: 'nova12345' })).s, 200);
  const [v] = await q(sql.replace('EMAIL', mail));
  await q("update recuperacoes set expira=now()-interval '1 second'");
  assert.equal((await rec({ codigo: v.codigo })).s, 400);
});
