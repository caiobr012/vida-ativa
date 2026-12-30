// Pontos do PumpGame. Calculados no servidor a partir dos registros da pessoa, nunca enviados pelo navegador.
import { q } from './_lib.js';
export const MODS = ['musculacao', 'calistenia', 'corrida', 'caminhada', 'ciclismo', 'natacao', 'crossfit', 'escalada', 'futebol', 'volei', 'outra'];
export const BASE = 10;
const n = (v) => (Number.isFinite(+v) ? +v : 0);
const NOME = { calistenia: 'Calistenia', corrida: 'Corrida', caminhada: 'Caminhada', ciclismo: 'Pedal', natacao: 'Natação', crossfit: 'CrossFit', escalada: 'Escalada', futebol: 'Futebol', volei: 'Vôlei', outra: 'Outra atividade' };

// ---------- datas em texto, AAAA-MM-DD
export const mais = (d, k) => new Date(Date.parse(d + 'T00:00Z') + k * 864e5).toISOString().slice(0, 10);
export const segunda = (d) => mais(d, -((new Date(d + 'T00:00Z').getUTCDay() + 6) % 7));
export const horaEm = (fuso, t = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: fuso, dateStyle: 'short', timeStyle: 'short' }).format(t).replace(' ', 'T');
export const soma = (h, min) => new Date(Date.parse(h + 'Z') + min * 6e4).toISOString().slice(0, 16);
export const hojeEm = (fuso, t = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: fuso }).format(t);

// grau de escalada: V4 (boulder), 6a+ ou 7sup (via), VIIa (brasileiro em romanos)
export function grau(s) {
  const t = String(s || '').trim().toLowerCase().replace(/\s+/g, '');
  let m = t.match(/^v(\d{1,2})(?![a-z])/);
  if (m) return ['v', +m[1]];
  m = t.match(/^(\d{1,2}|x{0,1}(?:ix|iv|v?i{0,3}))([a-c]?)(\+|sup)?/);
  if (!m || !m[1]) return null;
  const r = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 }[m[1]] ?? +m[1];
  return r ? ['f', r * 10 + (m[2] ? 'abc'.indexOf(m[2]) * 2 + 1 : 0) + (m[3] ? 1 : 0)] : null;
}
const valida = (a) => {
  const d = n(a.dur), m = a.m || {};
  switch (a.mod) {
    case 'musculacao': case 'calistenia': return d >= 30 || a.series >= 8;
    case 'corrida': return d >= 20 || n(a.dist) >= 3;
    case 'crossfit': return !!m.wod || d >= 20;
    case 'escalada': return d >= 45;
    default: return d >= 30;
  }
};

// devolve os treinos que valem ponto entre as datas; os anteriores entram só na comparação da pessoa com ela mesma
export function avaliar(doc, de, ate) {
  const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x.ini === 'string' && /^\d{4}-\d\d-\d\d/.test(x.ini) && x.id) : []);
  const sess = lista(doc.sess).map((s) => ({ ...s, mod: s.cal ? 'calistenia' : 'musculacao', sets: Array.isArray(s.sets) ? s.sets.filter((x) => n(x?.reps) > 0) : [] })).map((s) => ({ ...s, series: s.sets.length }));
  const tudo = [...sess, ...lista(doc.ativ).filter((a) => MODS.includes(a.mod)).map((a) => ({ ...a, sets: [], series: 0 }))].sort((a, b) => (a.ini < b.ini ? -1 : 1));
  const carga = {}, repet = {}, longe = {}, vez = {}, graus = {}; let wod = 0;
  const saida = [];
  for (const a of tudo) {
    const dia = a.ini.slice(0, 10), m = a.m || {}, b = [];
    if (dia > ate) continue;
    const med = a.mod === 'futebol' || a.mod === 'volei' ? n(a.dur) : n(a.dist);
    if (a.mod === 'musculacao' || a.mod === 'calistenia') {
      const cal = a.mod === 'calistenia', R = cal ? repet : carga;
      if (a.plan && a.cheia) b.push(['Ficha completa', 3]);
      let rec = false;
      const novo = {};
      for (const s of a.sets) if (s.t !== 'aq') novo[s.ex] = Math.max(novo[s.ex] || 0, cal ? n(s.kg) * 1000 + n(s.reps) : n(s.kg)); // na calistenia, mais repetições ou segundos com o mesmo peso
      for (const ex in novo) { if (R[ex] && novo[ex] > R[ex]) rec = true; R[ex] = Math.max(R[ex] || 0, novo[ex]); }
      if (rec) b.push([cal ? 'Recorde de repetições' : 'Recorde de carga', 2]);
    } else if (a.mod === 'crossfit') {
      if (m.wod && m.score) b.push(['WOD com resultado', 3]);
      if (wod && n(m.carga) > wod) b.push(['Recorde de carga', 2]);
      wod = Math.max(wod, n(m.carga));
    } else if (a.mod === 'escalada') {
      if (n(m.vias) >= 5) b.push(['5 vias ou mais', 3]);
      const g = grau(m.grau);
      if (g) { if (graus[g[0]] && g[1] > graus[g[0]]) b.push(['Grau novo', 2]); graus[g[0]] = Math.max(graus[g[0]] || 0, g[1]); }
    } else if (a.mod !== 'outra' && med) {
      const ant = (vez[a.mod] ||= []), rec = ant.filter((x) => x[0] >= mais(dia, -28));
      if (rec.length >= 2 && med > rec.reduce((s, x) => s + x[1], 0) / rec.length) b.push(['Acima da sua média', 3]);
      if (a.mod === 'corrida' && longe[a.mod] && med > longe[a.mod]) b.push(['Maior distância', 2]);
      longe[a.mod] = Math.max(longe[a.mod] || 0, med); ant.push([dia, med]);
    }
    if (dia < de || !valida(a)) continue;
    const dist = n(a.dist) ? String(Math.round(n(a.dist) * 10) / 10).replace('.', ',') + ' km' : '', h = Math.round(n(a.dur));
    saida.push({
      fim: soma(/T\d\d:\d\d/.test(a.ini) ? a.ini.slice(0, 16) : dia + 'T00:00', Math.min(1440, Math.max(0, n(a.dur)))),
      id: String(a.id).slice(0, 40), dia, modo: a.mod, pts: BASE + b.reduce((s, x) => s + x[1], 0), bonus: b,
      titulo: (a.mod === 'musculacao' || a.series ? String(a.nome || 'Musculação') : NOME[a.mod]).slice(0, 80),
      detalhe: [a.series ? a.series + (a.series === 1 ? ' série' : ' séries') : dist, h ? (h < 60 ? h + ' min' : Math.floor(h / 60) + ' h' + (h % 60 ? ' ' + (h % 60) + ' min' : '')) : ''].filter(Boolean).join(', '),
    });
  }
  return saida;
}

// Grava os treinos da rodada atual. A anterior aceita registros atrasados até o fim da segunda-feira e depois fica fechada.
export async function recalcular(usuario, doc) {
  if (!(await q('select 1 from membros where usuario=$1 limit 1', [usuario])).length) return;
  doc ||= (await q('select conteudo from dados where usuario=$1', [usuario]))[0]?.conteudo;
  if (!doc) return;
  const de = segunda(mais(hojeEm('Etc/GMT+5'), -1)), l = avaliar(doc, de, hojeEm('Etc/GMT-1')).slice(-200);
  await q(`with n as (select distinct on (id) * from jsonb_to_recordset($2::jsonb) as x(id text, dia text, modo text, pts int, bonus jsonb, titulo text, detalhe text, fim text)),
    d as (delete from feitos where usuario=$1 and dia>=$3 and id not in (select id from n))
    insert into feitos(usuario,id,dia,modo,pts,bonus,titulo,detalhe,fim) select $1,id,dia,modo,pts,bonus,titulo,detalhe,fim from n
    on conflict (usuario,id) do update set dia=excluded.dia,modo=excluded.modo,pts=excluded.pts,bonus=excluded.bonus,titulo=excluded.titulo,detalhe=excluded.detalhe,fim=excluded.fim where feitos.dia>=$3`, [usuario, JSON.stringify(l), de]);
}
