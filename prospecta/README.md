# Prospecta

Acha empresas sem site no Google Maps e guarda as que interessam.

## Configuração

| Variável | Para quê |
| --- | --- |
| `GOOGLE_MAPS_API_KEY` | Chave do Google Cloud com a **Places API (New)** ativada |
| `APP_SENHA` | Senha para entrar no sistema |

Na Vercel, conecte também um armazenamento **Blob privado** ao projeto; é nele que ficam os leads.

## Usar no computador

Copie `.env.example` para `.env`, preencha e rode `npm install` e `npm run dev`.
Os leads ficam em `.dados/leads.json`.

## Como a busca funciona

O Google devolve no máximo 60 empresas por área. Quando uma área vem cheia, ela é dividida em
quatro e cada parte é buscada de novo. Cada clique em Buscar ou Continuar gasta cerca de 30 consultas.
Quem só tem Instagram, Linktree ou parecido aparece como "sem site próprio" (lista em `lib/google.js`).

Testes: `npm test` (usa um Google simulado, não gasta consultas).
