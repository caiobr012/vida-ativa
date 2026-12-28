# VidaAtiva

App de treino e saúde: fichas, registro de séries, calendário, evolução e alimentação.

## Como está organizado

| Pasta | O que tem |
|---|---|
| `public/` | O app, sem etapa de build |
| `public/data.js` | Catálogo com 247 exercícios, músculos, modalidades |
| `public/alimentos.js` | Alimentos por 100 g, gerados por `ferramentas/alimentos.py` |
| `public/medidas.js` | Medidas caseiras (colher, fatia, unidade) em gramas |
| `public/rig.js`, `body.js` | Modelo anatômico 3D e o movimento de cada exercício |
| `public/nucleo.js` | Utilidades, estado, gráficos e janelas |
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
- Excluir a conta apaga registros e links.

## Fontes dos alimentos

- Medidas caseiras: Silva, M. R. *Medidas caseiras*. Faculdade de Nutrição, UFG. As marcadas com `~` em `medidas.js` são estimativas.
- Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. Campinas: NEPA/UNICAMP, 2011.
- USDA FoodData Central, SR Legacy (domínio público), lido da compilação da TempoLife (tempolife.app, CC-BY-4.0).

## Ainda não tem

- Recuperação de senha por e-mail (precisa de um serviço de envio).
- Sincronização automática com o Strava. Por enquanto, importe GPX ou TCX.
- Valores nutricionais e textos dos exercícios precisam de revisão profissional.
