# VidaAtiva

App de treino e saúde: fichas, registro de séries, calendário, evolução e alimentação.

## Como está organizado

| Pasta | O que tem |
|---|---|
| `public/` | O app, sem etapa de build |
| `public/data.js` | Catálogo com 327 exercícios, músculos, modalidades |
| `public/alimentos.js` | Alimentos por 100 g, gerados por `ferramentas/alimentos.py` |
| `public/medidas.js` | Medidas caseiras (colher, fatia, unidade) em gramas |
| `public/rig.js`, `body.js` | Modelo anatômico 3D e o movimento de cada exercício |
| `public/nucleo.js` | Utilidades, estado, gráficos e janelas |
| `public/pump.js`, `public/placar.js` | PumpGame: telas e contas do placar |
| `api/liga.js`, `api/foto.js`, `api/_pontos.js` | Ligas, fotos de perfil e pontos dos treinos |
| `public/folha.js` | Folha A4 do treino, em imagem ou PDF |
| `public/modelos.js` | Treinos prontos para salvar |
| `public/timer.js` | Timer do treino, avisos e controles na tela bloqueada |
| `public/conta.js` | Conta e sincronização entre aparelhos |
| `public/telas.js`, `acoes.js` | Telas e o que acontece em cada toque |
| `api/` | Funções da Vercel: conta (`auth`), registros (`dados`) e compartilhamento (`links`) |

## Ativar contas e compartilhamento

O app funciona sem banco, com os dados só no navegador. Para ativar as contas:

1. No projeto da Vercel, abra **Storage** e crie um banco **Neon (Postgres)**.
2. Conecte o banco ao projeto. A Vercel cria a variável `DATABASE_URL`.
3. Em **Deployments**, faça **Redeploy**.

As tabelas são criadas sozinhas no primeiro acesso.

## Senha esquecida

No Neon, abra **SQL Editor**, troque `EMAIL` pelo e-mail da conta (em minúsculas) e rode:

```sql
with c as (
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)) as codigo
), r as (
  insert into recuperacoes (usuario, codigo, expira)
  select u.id, encode(sha256(convert_to(c.codigo, 'UTF8')), 'hex'), now() + interval '15 minutes'
  from c, usuarios u where u.email = 'EMAIL'
  on conflict (usuario) do update set codigo = excluded.codigo, expira = excluded.expira
  returning usuario
)
select codigo from c where exists (select 1 from r);
```

O resultado é um código que vale uma vez, por 15 minutos. No app: **Entrar > Esqueci minha senha**. Só gere o código para quem você tem certeza que é o dono da conta.

## Rodar no computador

```bash
npm install
DATABASE_URL=postgres://... npm run dev   # http://localhost:3000
DATABASE_URL=postgres://... npm test      # use um banco de teste
```

## Privacidade

- Senhas guardadas com scrypt, e sessão em cookie que o JavaScript não lê.
- Cada conta só acessa os próprios registros.
- Um link mostra só o treino, a ficha ou o resultado escolhido. Percurso, observações e medidas nunca entram.
- A foto que comprova o treino no PumpGame é vista só pelas ligas da pessoa, perde os dados de localização e é apagada em 24 horas (`api/prova.js` e a limpeza diária em `api/limpar.js`).
- Excluir a conta apaga registros e links.

## Fontes dos alimentos

- Medidas caseiras: Silva, M. R. *Medidas caseiras*. Faculdade de Nutrição, UFG. As marcadas com `~` em `medidas.js` são estimativas.
- Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. Campinas: NEPA/UNICAMP, 2011.
- USDA FoodData Central, SR Legacy (domínio público), lido da compilação da TempoLife (tempolife.app, CC-BY-4.0).

## Ainda não tem

- Recuperação de senha por e-mail, sem depender de quem administra o banco (precisa de um serviço de envio).
- Sincronização automática com o Strava. Por enquanto, importe GPX ou TCX.
- Valores nutricionais e textos dos exercícios precisam de revisão profissional.
