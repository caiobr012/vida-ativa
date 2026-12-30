import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { avaliar, grau, segunda } from '../api/_pontos.js';
const Placar = new Function((await readFile(new URL('../public/placar.js', import.meta.url), 'utf8')) + ';return Placar')();
const p = (doc, de = '2026-12-28', ate = '2027-01-03') => avaliar(doc, de, ate);
const S = (id, ini, kg, x = {}) => ({ id, ini: ini + 'T11:00', dur: 50, nome: 'Peito', sets: [{ ex: 'supino', kg, reps: 10, t: '' }], ...x });
const A = (id, ini, mod, dur, dist = 0, m = {}) => ({ id, ini: ini + 'T11:00', mod, dur, dist, m });

test('musculação: mínimo, ficha completa e recorde', () => {
  const r = p({ sess: [S('a', '2026-12-20', 50), S('b', '2026-12-28', 60, { plan: 'x', cheia: 1 }), S('c', '2026-12-29', 55, { dur: 10 }), S('d', '2026-12-30', 60), S('e', '2026-12-31', 60, { cheia: 1 })] });
  assert.deepEqual(r.map((x) => [x.id, x.pts]), [['b', 15], ['d', 10], ['e', 10]]);
  assert.equal(p({ sess: [S('a', '2026-12-20', 50), S('b', '2026-12-28', 99, { sets: [{ ex: 'supino', kg: 99, reps: 5, t: 'aq' }] })] })[0].pts, 10);
});
test('outras modalidades comparam a pessoa com ela mesma', () => {
  const r = p({ ativ: [A('1', '2026-12-10', 'corrida', 30, 5), A('2', '2026-12-15', 'corrida', 30, 4), A('3', '2026-12-28', 'corrida', 30, 4.8), A('4', '2026-12-29', 'corrida', 40, 6), A('5', '2026-12-30', 'corrida', 10, 2), A('6', '2026-12-30', 'futebol', 60), A('7', '2027-01-09', 'corrida', 60, 9)] });
  assert.deepEqual(r.map((x) => [x.id, x.pts]), [['3', 13], ['4', 15], ['6', 10]]);
  const e = p({ ativ: [A('1', '2026-12-10', 'escalada', 60, 0, { grau: 'V3' }), A('2', '2026-12-28', 'escalada', 60, 0, { vias: 5, grau: 'V4' }), A('3', '2026-12-29', 'escalada', 60, 0, { vias: 4, grau: '6a' }), A('4', '2026-12-30', 'crossfit', 5, 0, { wod: 'Fran', score: '4:10' })] });
  assert.deepEqual(e.map((x) => x.pts), [15, 10, 13]);
});
test('dados estranhos não quebram', () => {
  assert.deepEqual(p({ sess: 'x', ativ: [null, 3, { id: 'a' }, { id: 'b', ini: 'ontem', mod: 'corrida' }, { id: 'c', ini: '2026-12-28T10:00', mod: 'xadrez', dur: 90 }] }), []);
});
test('graus', () => {
  const v = (s) => grau(s)?.[1];
  assert.ok(v('6b') > v('6a+') && v('7a') > v('6c+') && v('VIIa') === v('7a') && v('VIsup') > v('VI') && v('v10') > v('V9'));
  assert.equal(grau('fácil'), null); assert.equal(grau(''), null);
});
const liga = (feitos, esc, n = 5) => ({ liga: { inicio: '2026-12-23', fim: null, hoje: '2027-01-02', seg: '2026-12-28' }, membros: 'abcde'.slice(0, n).split('').map((id) => ({ id, nome: id })), feitos: feitos.map(([u, d, m, p]) => ({ u, d, m, p })), esc });
test('calistenia: ficha de peso do corpo com recorde de repetições', () => {
  const s = (id, dia, reps) => ({ id, ini: dia + 'T08:00', dur: 40, nome: 'Barras', plan: 'p', cheia: 1, cal: 1, sets: [{ ex: 'barrafixa', kg: 0, reps }] });
  const r = avaliar({ sess: [s('a', '2026-12-28', 5), s('b', '2026-12-30', 6)], ativ: [{ id: 'c', mod: 'calistenia', ini: '2026-12-31T08:00', dur: 30, m: {} }] }, '2026-12-28', '2027-01-03');
  assert.deepEqual(r.map((x) => [x.modo, x.pts, x.titulo]), [['calistenia', 13, 'Barras'], ['calistenia', 15, 'Barras'], ['calistenia', 10, 'Calistenia']]);
});
test('atleta: melhor treino do dia e no máximo 5 dias', () => {
  const L = liga([['b', '2026-12-28', 'corrida', 10], ['b', '2026-12-28', 'musculacao', 15], ...['29', '30', '31'].map((d) => ['b', '2026-12-' + d, 'musculacao', 10]), ['b', '2027-01-01', 'musculacao', 13], ['b', '2027-01-02', 'corrida', 10]], []);
  assert.equal(Placar.atleta(L, 'b', '2026-12-28'), 58);
  assert.equal(Placar.atleta(L, 'b', '2026-12-28', 'corrida'), 20);
});
test('time: posição, capitão em dobro, e reserva de luxo', () => {
  const f = [['b', '2026-12-28', 'musculacao', 10], ['b', '2026-12-29', 'corrida', 15], ['c', '2026-12-29', 'corrida', 13], ['e', '2026-12-30', 'musculacao', 15]];
  const t = (cap, r = { u: 'e', m: 'musculacao' }) => Placar.time(liga(f, [{ u: 'a', semana: '2026-12-28', time: { t: [{ u: 'b', m: 'musculacao' }, { u: 'c', m: 'corrida' }, { u: 'd', m: 'corrida' }], cap, r } }]), 'a', '2026-12-28');
  assert.equal(t(0).total, 48); // 20 + 13 + 15 do reserva no lugar de d
  assert.ok(t(0).t[2].saiu && t(0).r.entrou);
  assert.equal(t(0, null).total, 33);
  assert.equal(Placar.time(liga(f, []), 'a', '2026-12-28'), null);
});
test('o time vale até ser trocado e o empate divide a posição', () => {
  const L = liga([['b', '2026-12-24', 'corrida', 10], ['b', '2026-12-28', 'corrida', 10], ['c', '2026-12-28', 'corrida', 10]], [{ u: 'a', semana: '2026-12-21', time: { t: [{ u: 'b', m: 'corrida' }], cap: 0, r: null } }], 3);
  assert.deepEqual(Placar.ranking(L, 'times', '').map((x) => [x.m.id, x.p, x.pos]), [['a', 40, 1], ['b', 0, 2], ['c', 0, 2]]);
  assert.deepEqual(Placar.ranking(L, 'atletas', '2026-12-28').map((x) => x.pos), [1, 1, 3]);
  assert.deepEqual(Placar.semanas({ liga: { inicio: null, seg: '2026-12-28' } }), []); assert.deepEqual(Placar.semanas({ liga: { inicio: '2027-01-04', seg: '2026-12-28', hoje: '2026-12-30' } }), []);
  assert.equal(segunda('2027-01-03'), '2026-12-28'); assert.equal(Placar.seg('2027-01-04'), '2027-01-04');
});
