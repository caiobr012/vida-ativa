import { q, Erro, rota, usuario } from './_lib.js';
import { recalcular } from './_pontos.js';
// Os registros de cada pessoa ficam em um documento com número de revisão.
// Quem grava informa a revisão que leu; se outro aparelho gravou antes, recebe 409 e junta os dois.
export default rota(async (req) => {
  const u = await usuario(req);
  const atual = async () => (await q('select rev,conteudo as dados from dados where usuario=$1', [u.id]))[0] || { rev: 0, dados: null };
  if (req.method === 'GET') return atual();
  if (req.method !== 'PUT') throw new Erro(405, 'Método não aceito.');
  const { rev, dados } = req.body;
  if (!Number.isInteger(rev) || !dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Erro(400, 'Pedido inválido.');
  const txt = JSON.stringify(dados);
  if (txt.length > 4_000_000) throw new Erro(413, 'Seus dados passaram do limite de tamanho.');
  const [r] = rev === 0
    ? await q('insert into dados(usuario,conteudo) values ($1,$2) on conflict do nothing returning rev', [u.id, txt])
    : await q('update dados set conteudo=$2,rev=rev+1,atualizado_em=now() where usuario=$1 and rev=$3 returning rev', [u.id, txt, rev]);
  if (!r) throw new Erro(409, 'Outro aparelho gravou antes.', await atual());
  // o PumpGame não pode impedir ninguém de salvar os próprios registros
  try { await recalcular(u.id, dados); } catch (e) { console.error('pontos', e.code || '', e.message); }
  return r;
});
