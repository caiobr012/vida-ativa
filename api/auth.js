import { q, Erro, rota, cifrar, confere, abrirSessao, fecharSessao, usuario, limite, ip, tokenHash, hash, passarLigas } from './_lib.js';
const email = (v) => {
  const e = String(v || '').trim().toLowerCase();
  if (e.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Erro(400, 'Confira o e-mail.');
  return e;
};
const senha = (v) => {
  if (typeof v !== 'string' || v.length < 8) throw new Erro(400, 'Use uma senha com pelo menos 8 caracteres.');
  if (v.length > 200) throw new Erro(400, 'A senha é longa demais.');
  return v;
};
const nome = (v) => {
  const n = String(v || '').trim().slice(0, 60);
  if (!n) throw new Erro(400, 'Informe seu nome.');
  return n;
};
const pub = async (u) => ({ usuario: u && { id: u.id, nome: u.nome, email: u.email, foto: (await q('select v from fotos where usuario=$1', [u.id]))[0]?.v || null } });

export default rota(async (req, res) => {
  if (req.method === 'GET') { await q('select 1'); return pub(await usuario(req, false)); }
  if (req.method !== 'POST') throw new Erro(405, 'Método não aceito.');
  const b = req.body;
  switch (req.query.acao) {
    case 'criar': {
      const e = email(b.email), n = nome(b.nome), s = senha(b.senha);
      if (b.aceito !== true) throw new Erro(400, 'É preciso autorizar o uso dos seus dados para criar a conta.');
      await limite('criar:' + ip(req), 10, 60);
      const [u] = await q('insert into usuarios(email,nome,senha,consentiu_em) values ($1,$2,$3,now()) on conflict (email) do nothing returning id,nome,email', [e, n, await cifrar(s)]);
      if (!u) throw new Erro(409, 'Já existe uma conta com este e-mail. Tente entrar.');
      await abrirSessao(req, res, u.id);
      return pub(u);
    }
    case 'entrar': {
      const e = email(b.email);
      await limite('entrar:' + ip(req), 30, 15);
      await limite('entrar:' + e, 10, 15);
      const [u] = await q('select * from usuarios where email=$1', [e]);
      if (!(await confere(String(b.senha || '').slice(0, 200), u?.senha))) throw new Erro(401, 'E-mail ou senha incorretos.');
      await q('delete from tentativas where chave=$1', ['entrar:' + e]);
      await abrirSessao(req, res, u.id);
      return pub(u);
    }
    case 'recuperar': {
      // o código é gerado por quem administra o banco (veja o README), vale uma vez e por 15 minutos
      const e = email(b.email), nova = senha(b.nova), c = String(b.codigo || '').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 40);
      await limite('recuperar:' + ip(req), 10, 15);
      await limite('recuperar:' + e, 10, 15);
      const cifrada = await cifrar(nova);
      const [u] = await q(`with r as (delete from recuperacoes r using usuarios u where r.usuario=u.id and u.email=$1 and r.codigo=$2 and r.expira>now() returning r.usuario)
        update usuarios set senha=$3 from r where usuarios.id=r.usuario returning usuarios.id,usuarios.nome,usuarios.email`, [e, hash(c), cifrada]);
      if (!u) throw new Erro(400, 'Código inválido ou vencido. Confira o e-mail e o código.');
      await q('delete from sessoes where usuario=$1', [u.id]);
      await q('delete from tentativas where chave=$1', ['entrar:' + e]);
      await abrirSessao(req, res, u.id);
      return pub(u);
    }
    case 'sair': await fecharSessao(req, res); return { ok: true };
    case 'nome': {
      const u = await usuario(req), n = nome(b.nome);
      await q('update usuarios set nome=$2 where id=$1', [u.id, n]);
      return pub({ ...u, nome: n });
    }
    case 'senha': {
      const u = await usuario(req);
      await limite('senha:' + u.id, 10, 15);
      if (!(await confere(String(b.atual || '').slice(0, 200), u.senha))) throw new Erro(400, 'A senha atual não confere.');
      await q('update usuarios set senha=$2 where id=$1', [u.id, await cifrar(senha(b.nova))]);
      await q('delete from sessoes where usuario=$1 and token<>$2', [u.id, tokenHash(req)]);
      return { ok: true };
    }
    case 'excluir': {
      const u = await usuario(req);
      await limite('senha:' + u.id, 10, 15);
      if (!(await confere(String(b.senha || '').slice(0, 200), u.senha))) throw new Erro(400, 'A senha não confere.');
      await passarLigas(u.id);
      await q('delete from usuarios where id=$1', [u.id]);
      await fecharSessao(req, res);
      return { ok: true };
    }
    default: throw new Erro(404, 'Ação desconhecida.');
  }
});
