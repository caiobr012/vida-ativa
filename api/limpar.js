import { rota } from './_lib.js';
import { limpar } from './prova.js';
// Chamado uma vez por dia pela Vercel. Só apaga fotos que já venceram.
export default rota(async () => { await limpar(); return { ok: true }; });
