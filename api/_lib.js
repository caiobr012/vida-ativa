import pg from 'pg';
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(_scrypt);

export class Erro extends Error {
  constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; }
}

// ---------- banco
let pool, pronto;
const TABELAS = `
create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  nome text not null,
  senha text not null,
  consentiu_em timestamptz not null,
  criado_em timestamptz not null default now()
);
create table if not exists sessoes (
  token text primary key,
  usuario uuid not null references usuarios(id) on delete cascade,
  expira timestamptz not null
);
create table if not exists dados (
  usuario uuid primary key references usuarios(id) on delete cascade,
  conteudo jsonb not null,
  rev integer not null default 1,
  atualizado_em timestamptz not null default now()
);
create table if not exists links (
  id text primary key,
  usuario uuid not null references usuarios(id) on delete cascade,
  tipo text not null,
  ref text not null,
  conteudo jsonb not null,
  criado_em timestamptz not null default now(),
  unique (usuario, tipo, ref)
);
create table if not exists recuperacoes (
  usuario uuid primary key references usuarios(id) on delete cascade,
  codigo text not null,
  expira timestamptz not null
);
create table if not exists fotos (
  usuario uuid primary key references usuarios(id) on delete cascade,
  img bytea not null,
  v integer not null
);
create table if not exists ligas (
  id text primary key,
  nome text not null,
  dono uuid not null references usuarios(id) on delete cascade,
  codigo text not null unique,
  fuso text not null,
  inicio text,
  fim text,
  criado_em timestamptz not null default now()
);
do $$ begin
  -- inicio vazio: liga em preparação. As ligas antigas, que começavam no meio da semana, voltam para a preparação.
  if not exists (select 1 from information_schema.columns where table_schema=current_schema() and table_name='ligas' and column_name='rodadas') then
    alter table ligas alter column inicio drop not null;
    alter table ligas add column rodadas integer not null default 0;
    update ligas set rodadas=(select case when x is null then 0 when x<=6 then 4 when x<=10 then 8 else 12 end from (select round((fim::date-inicio::date)/7.0) x) y), inicio=null, fim=null;
  end if;
end $$;
create table if not exists membros (
  liga text not null references ligas(id) on delete cascade,
  usuario uuid not null references usuarios(id) on delete cascade,
  entrou text not null,
  time_nome text not null default '',
  quando timestamptz not null default now(),
  primary key (liga, usuario)
);
create index if not exists membros_u on membros (usuario);
create table if not exists feitos (
  usuario uuid not null references usuarios(id) on delete cascade,
  id text not null,
  dia text not null,
  modo text not null,
  pts integer not null,
  bonus jsonb not null,
  titulo text not null,
  detalhe text not null,
  criado_em timestamptz not null default now(),
  primary key (usuario, id)
);
alter table feitos add column if not exists fim text;
create index if not exists feitos_d on feitos (usuario, dia);
create table if not exists provas (
  usuario uuid not null references usuarios(id) on delete cascade,
  dia text not null,
  feito text not null,
  img bytea,
  v integer not null,
  vence timestamptz not null,
  primary key (usuario, dia)
);
create table if not exists uso (mes text primary key, bytes bigint not null default 0);
create table if not exists escalacoes (
  liga text not null references ligas(id) on delete cascade,
  usuario uuid not null references usuarios(id) on delete cascade,
  semana text not null,
  desde text not null,
  time jsonb not null,
  primary key (liga, usuario, semana)
);
create table if not exists reacoes (
  liga text not null references ligas(id) on delete cascade,
  dono uuid not null references usuarios(id) on delete cascade,
  feito text not null,
  usuario uuid not null references usuarios(id) on delete cascade,
  emoji text not null,
  primary key (liga, dono, feito, usuario)
);
create table if not exists tentativas (chave text not null, quando timestamptz not null default now());
create index if not exists tentativas_i on tentativas (chave, quando);
`;
export async function q(sql, args) {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Erro(503, 'As contas ainda não foram ativadas neste site.');
  pool ||= new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 5000 });
  pronto ||= pool
    // a trava evita que duas funções criem as tabelas ao mesmo tempo
    .query(`begin; select pg_advisory_xact_lock(72110);${TABELAS}commit;`)
    .catch((e) => { pronto = null; throw e; });
  await pronto;
  return (await pool.query(sql, args)).rows;
}

// ---------- senha
const N = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function cifrar(senha) {
  const sal = randomBytes(16);
  return `s1$${sal.toString('base64url')}$${(await scrypt(senha, sal, 32, N)).toString('base64url')}`;
}
export async function confere(senha, guardada) {
  // sem usuário, faz a mesma conta para não revelar pelo tempo se o e-mail existe
  const [, sal, h] = (guardada || `s1$${'A'.repeat(22)}$${'A'.repeat(43)}`).split('$');
  const x = await scrypt(senha, Buffer.from(sal, 'base64url'), 32, N);
  return timingSafeEqual(x, Buffer.from(h, 'base64url')) && !!guardada;
}

// ---------- sessão
const DIAS = 60;
export const hash = (t) => createHash('sha256').update(t).digest('hex');
const seguro = (req) => (req.headers['x-forwarded-proto'] || '').startsWith('https');
const nomeCookie = (req) => (seguro(req) ? '__Host-va' : 'va');
const gravar = (req, res, v, max) =>
  res.setHeader('Set-Cookie', `${nomeCookie(req)}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${max}${seguro(req) ? '; Secure' : ''}`);
const token = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(nomeCookie(req) + '='))?.split('=')[1];
export async function abrirSessao(req, res, id) {
  const t = randomBytes(32).toString('base64url');
  await q(`insert into sessoes values ($1,$2,now()+interval '${DIAS} days')`, [hash(t), id]);
  await q('delete from sessoes where expira < now()');
  gravar(req, res, t, DIAS * 86400);
}
export async function fecharSessao(req, res) {
  const t = token(req);
  if (t) await q('delete from sessoes where token=$1', [hash(t)]);
  gravar(req, res, '', 0);
}
export async function usuario(req, obrigatorio = true) {
  const t = token(req);
  const u = t && (await q('select u.id,u.nome,u.email,u.senha from sessoes s join usuarios u on u.id=s.usuario where s.token=$1 and s.expira>now()', [hash(t)]))[0];
  if (!u && obrigatorio) throw new Erro(401, 'Entre na sua conta para continuar.');
  return u || null;
}
export const tokenHash = (req) => { const t = token(req); return t ? hash(t) : ''; };

// ---------- limite de tentativas
export async function limite(chave, max, minutos) {
  await q("delete from tentativas where quando < now()-interval '1 day'");
  const [{ n }] = await q('select count(*)::int n from tentativas where chave=$1 and quando > now()-make_interval(mins=>$2)', [chave, minutos]);
  if (n >= max) throw new Erro(429, 'Muitas tentativas. Espere alguns minutos e tente de novo.');
  await q('insert into tentativas(chave) values ($1)', [chave]);
}
export const ip = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

// ---------- entrada e saída
export const rota = (f) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'GET') {
      // só aceita pedidos feitos pelo próprio site
      const o = req.headers.origin;
      if (o && new URL(o).host !== (req.headers['x-forwarded-host'] || req.headers.host)) throw new Erro(403, 'Origem não permitida.');
      if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new Erro(415, 'Formato não aceito.');
      if (!req.body || typeof req.body !== 'object') throw new Erro(400, 'Pedido inválido.');
    }
    const r = await f(req, res);
    if (!res.writableEnded) res.status(200).json(r);
  } catch (e) {
    if (!(e instanceof Erro)) console.error('erro interno', e.code || '', e.message);
    res.status(e.status || 500).json({ erro: e instanceof Erro ? e.message : 'Algo deu errado aqui. Tente de novo em instantes.', ...(e.extra || {}) });
  }
};
// quem sai ou apaga a conta passa as ligas que criou para a pessoa mais antiga de cada uma
export const passarLigas = (u, liga = null) => q(`update ligas l set dono=(select m.usuario from membros m where m.liga=l.id and m.usuario<>$1 order by m.quando limit 1)
  where l.dono=$1 and ($2::text is null or l.id=$2) and exists (select 1 from membros m where m.liga=l.id and m.usuario<>$1)`, [u, liga]);
export const novoId = () => randomBytes(12).toString('base64url');
