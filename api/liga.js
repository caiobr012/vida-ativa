import { q, Erro, rota, usuario, novoId, limite, passarLigas } from './_lib.js';
import { MODS, mais, segunda, hojeEm, recalcular } from './_pontos.js';
const txt = (v, t) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, t);
const EMOJI = ['🔥', '👏', '💪', '😂'];
const MAX = 50;
const fuso = (v) => { try { return new Intl.DateTimeFormat('pt-BR', { timeZone: String(v) }).resolvedOptions().timeZone; } catch { return 'America/Sao_Paulo'; } };

async function daLiga(id, u) {
  const [l] = await q('select l.* from ligas l join membros m on m.liga=l.id where l.id=$1 and m.usuario=$2', [txt(id, 40), u.id]);
  if (!l) throw new Erro(404, 'Você não está mais nesta liga.');
  return { ...l, hoje: hojeEm(l.fuso) };
}
const soDono = (l, u) => { if (l.dono !== u.id) throw new Erro(403, 'Só quem criou a liga pode fazer isso.'); };
const minhas = (u) => q('select l.id,l.nome,l.fim,l.dono=$1 as minha,(select count(*)::int from membros x where x.liga=l.id) n from ligas l join membros m on m.liga=l.id where m.usuario=$1 order by m.quando desc', [u.id]);

async function abrir(id, u) {
  const l = await daLiga(id, u), seg = segunda(l.hoje);
  const [membros, feitos, mural, esc, reac] = await Promise.all([
    q('select u.id,u.nome,f.v as foto,m.time_nome as time,m.entrou from membros m join usuarios u on u.id=m.usuario left join fotos f on f.usuario=u.id where m.liga=$1 order by m.quando', [l.id]),
    q("select f.usuario u,f.dia d,f.modo m,f.pts p from feitos f join membros m on m.usuario=f.usuario join provas v on v.usuario=f.usuario and v.dia=f.dia where m.liga=$1 and f.dia>=greatest(m.entrou,$2::text) and f.dia<=$3", [l.id, l.inicio || '9999', l.fim || '9999']),
    // só pontua o dia com foto; o mural mostra os treinos mesmo antes de a liga começar
    q("select f.usuario u,f.id,f.dia d,f.modo m,f.pts p,f.bonus b,f.titulo t,f.detalhe x,v.usuario is not null c,case when v.feito=f.id and v.img is not null and v.vence>now() then v.v end fv,extract(epoch from v.vence-now())::int fs from feitos f join membros m on m.usuario=f.usuario left join provas v on v.usuario=f.usuario and v.dia=f.dia where m.liga=$1 and f.dia>=m.entrou and f.dia<=$2 order by f.dia desc,f.criado_em desc limit 60", [l.id, l.fim || '9999']),
    // a escalação da próxima rodada só aparece para o próprio dono do time
    q('select usuario u,semana,desde,time from escalacoes where liga=$1 and (desde<=$2 or usuario=$3) order by semana', [l.id, l.inicio && l.inicio <= l.hoje ? l.hoje : '', u.id]),
    q('select dono u,feito f,usuario q,emoji e from reacoes where liga=$1', [l.id]),
  ]);
  return { liga: { id: l.id, nome: l.nome, dono: l.dono, codigo: l.codigo, inicio: l.inicio, fim: l.fim, rodadas: l.rodadas, hoje: l.hoje, seg }, eu: u.id, membros, feitos, mural, esc, reac };
}

function validarTime(t, ids) {
  const outros = ids.length, tit = Math.min(3, outros), lista = Array.isArray(t?.t) ? t.t : [];
  const um = (x) => { if (!x || !ids.includes(x.u) || !MODS.includes(x.m)) throw new Erro(400, 'Confira os atletas escalados: alguém pode ter saído da liga.'); return { u: x.u, m: x.m }; };
  if (!tit) throw new Erro(400, 'Convide alguém para a liga antes de escalar.');
  if (lista.length !== tit) throw new Erro(400, tit === 1 ? 'Escale 1 titular.' : `Escale ${tit} titulares.`);
  const time = { t: lista.map(um), cap: Number.isInteger(t.cap) && t.cap >= 0 && t.cap < tit ? t.cap : 0, r: t.r ? um(t.r) : null };
  const todos = [...time.t, ...(time.r ? [time.r] : [])].map((x) => x.u);
  if (new Set(todos).size !== todos.length) throw new Erro(400, 'O mesmo atleta não pode ocupar duas vagas.');
  return time;
}

export default rota(async (req) => {
  const convite = txt(req.query.convite, 40);
  if (req.method === 'GET' && convite) {
    const u = await usuario(req, false);
    const [l] = await q('select l.id,l.nome,l.fim,u.nome as dono,(select count(*)::int from membros m where m.liga=l.id) n,exists(select 1 from membros m where m.liga=l.id and m.usuario=$2) dentro from ligas l join usuarios u on u.id=l.dono where l.codigo=$1', [convite, u?.id || null]);
    if (!l) throw new Erro(404, 'Este convite não vale mais. Peça um novo para quem chamou você.');
    return { nome: l.nome, dono: l.dono.split(' ')[0], n: l.n, dentro: l.dentro, id: l.dentro ? l.id : undefined };
  }
  const u = await usuario(req);
  if (req.method === 'GET') return req.query.id ? abrir(req.query.id, u) : { ligas: await minhas(u) };
  if (req.method !== 'POST') throw new Erro(405, 'Método não aceito.');
  const b = req.body;
  switch (b.acao) {
    case 'criar': {
      const nome = txt(b.nome, 40), sem = [4, 8, 12].includes(b.semanas) ? b.semanas : 0, fz = fuso(b.fuso), hoje = hojeEm(fz);
      if (!nome) throw new Erro(400, 'Dê um nome para a liga.');
      await limite('liga:' + u.id, 10, 60);
      if ((await minhas(u)).length >= 10) throw new Erro(400, 'Você já está em 10 ligas. Saia de uma para criar outra.');
      const id = novoId();
      // nasce em preparação: só começa quando quem criou iniciar
      await q('insert into ligas(id,nome,dono,codigo,fuso,rodadas) values ($1,$2,$3,$4,$5,$6)', [id, nome, u.id, novoId(), fz, sem]);
      await q('insert into membros(liga,usuario,entrou) values ($1,$2,$3)', [id, u.id, hoje]);
      await recalcular(u.id);
      return { id };
    }
    case 'iniciar': {
      // o mercado fecha no próximo domingo (hoje, se já for domingo) e a rodada 1 começa na segunda
      const l = await daLiga(b.id, u); soDono(l, u);
      if (l.inicio) throw new Erro(400, 'Esta liga já foi iniciada.');
      const inicio = mais(segunda(l.hoje), 7);
      await q('update ligas set inicio=$2,fim=$3 where id=$1 and inicio is null', [l.id, inicio, l.rodadas ? mais(inicio, 7 * l.rodadas - 1) : null]);
      return { inicio };
    }
    case 'recomecar': {
      const l = await daLiga(b.id, u); soDono(l, u);
      await q('update ligas set inicio=null,fim=null where id=$1', [l.id]);
      return { ok: true };
    }
    case 'entrar': {
      await limite('entrarliga:' + u.id, 30, 15);
      const [l] = await q('select id,fuso,fim,(select count(*)::int from membros m where m.liga=ligas.id) n from ligas where codigo=$1', [txt(b.codigo, 40)]);
      if (!l) throw new Erro(404, 'Este convite não vale mais. Peça um novo para quem chamou você.');
      const hoje = hojeEm(l.fuso), ja = (await q('select 1 from membros where liga=$1 and usuario=$2', [l.id, u.id])).length;
      if (!ja) {
        if (l.fim && hoje > l.fim) throw new Erro(400, 'Esta liga já terminou.');
        if (l.n >= MAX) throw new Erro(400, `A liga já tem ${MAX} pessoas.`);
        if ((await minhas(u)).length >= 10) throw new Erro(400, 'Você já está em 10 ligas. Saia de uma para entrar em outra.');
        await q('insert into membros(liga,usuario,entrou) values ($1,$2,$3) on conflict do nothing', [l.id, u.id, hoje]);
        await recalcular(u.id);
      }
      return { id: l.id };
    }
    case 'escalar': {
      const l = await daLiga(b.id, u), seg = segunda(l.hoje);
      const ids = (await q('select usuario from membros where liga=$1 and usuario<>$2', [l.id, u.id])).map((x) => x.usuario), time = validarTime(b.time, ids);
      // o mercado fecha no domingo: todo time vale a partir da segunda seguinte
      const desde = mais(seg, 7), semana = desde;
      if (l.fim && desde > l.fim) throw new Erro(400, 'A liga termina antes da próxima rodada.');
      await q('insert into escalacoes(liga,usuario,semana,desde,time) values ($1,$2,$3,$4,$5) on conflict (liga,usuario,semana) do update set time=excluded.time,desde=excluded.desde', [l.id, u.id, semana, desde, JSON.stringify(time)]);
      return { semana, desde };
    }
    case 'reagir': {
      const l = await daLiga(b.id, u), e = String(b.emoji || '');
      const [f] = await q('select 1 from feitos f join membros m on m.usuario=f.usuario where m.liga=$1 and f.usuario::text=$2 and f.id=$3', [l.id, String(b.dono), txt(b.feito, 40)]);
      if (!f) throw new Erro(404, 'Este treino não está mais no mural.');
      if (!EMOJI.includes(e)) await q('delete from reacoes where liga=$1 and dono::text=$2 and feito=$3 and usuario=$4', [l.id, String(b.dono), txt(b.feito, 40), u.id]);
      else await q('insert into reacoes(liga,dono,feito,usuario,emoji) values ($1,$2,$3,$4,$5) on conflict (liga,dono,feito,usuario) do update set emoji=excluded.emoji', [l.id, b.dono, txt(b.feito, 40), u.id, e]);
      return { ok: true };
    }
    case 'sair': {
      const l = await daLiga(b.id, u);
      await passarLigas(u.id, l.id);
      await tirar(l.id, u.id);
      await q('delete from ligas where id=$1 and not exists (select 1 from membros where liga=$1)', [l.id]);
      return { ok: true };
    }
    case 'remover': {
      const l = await daLiga(b.id, u); soDono(l, u);
      if (b.usuario === u.id) throw new Erro(400, 'Para sair, use Sair da liga.');
      await tirar(l.id, String(b.usuario));
      return { ok: true };
    }
    case 'time': {
      const l = await daLiga(b.id, u);
      await q('update membros set time_nome=$3 where liga=$1 and usuario=$2', [l.id, u.id, txt(b.nome, 30)]);
      return { ok: true };
    }
    case 'editar': {
      const l = await daLiga(b.id, u); soDono(l, u);
      const nome = txt(b.nome, 40), seg = segunda(l.hoje);
      if (!nome) throw new Erro(400, 'Dê um nome para a liga.');
      // rodadas: null mantém, 0 tira o fim, N encerra N rodadas a partir da atual (ou da primeira, se ainda não começou)
      const muda = [0, 1, 4, 8, 12].includes(b.rodadas), de = l.inicio > seg ? l.inicio : seg;
      const fim = !muda ? l.fim : b.rodadas && l.inicio ? mais(de, 7 * b.rodadas - 1) : null;
      await q('update ligas set nome=$2,fim=$3,rodadas=$4 where id=$1', [l.id, nome, fim, muda && b.rodadas !== 1 ? b.rodadas : l.rodadas]);
      return { ok: true };
    }
    case 'passar': {
      const l = await daLiga(b.id, u); soDono(l, u);
      const r = await q('update ligas set dono=m.usuario from membros m where ligas.id=$1 and m.liga=ligas.id and m.usuario::text=$2 returning dono', [l.id, String(b.usuario)]);
      if (!r.length) throw new Erro(404, 'Essa pessoa não está mais na liga.');
      return { ok: true };
    }
    case 'convite': {
      const l = await daLiga(b.id, u); soDono(l, u);
      const codigo = novoId();
      await q('update ligas set codigo=$2 where id=$1', [l.id, codigo]);
      return { codigo };
    }
    case 'excluir': {
      const l = await daLiga(b.id, u); soDono(l, u);
      await q('delete from ligas where id=$1', [l.id]);
      return { ok: true };
    }
    default: throw new Erro(404, 'Ação desconhecida.');
  }
});
async function tirar(liga, quem) {
  await q('delete from reacoes where liga=$1 and (usuario::text=$2 or dono::text=$2)', [liga, quem]);
  await q('delete from escalacoes where liga=$1 and usuario::text=$2', [liga, quem]);
  await q('delete from membros where liga=$1 and usuario::text=$2', [liga, quem]);
  // quem não está em nenhuma liga não deixa treinos guardados aqui
  await q('delete from provas p where p.usuario::text=$1 and not exists (select 1 from membros m where m.usuario=p.usuario)', [quem]);
  await q('delete from feitos f where f.usuario::text=$1 and not exists (select 1 from membros m where m.usuario=f.usuario)', [quem]);
}
