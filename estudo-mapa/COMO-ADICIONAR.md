# Nova teoria para o Mapa do Grande Despertar: "Anos que não existiram (tempo fantasma)"

Origem: vídeo do perfil @questionalista ("Qual ano estamos?"), transcrito em `transcricao.txt`.

## Onde entra no site
- **Categoria:** História. O mapa não tinha nenhuma teoria sobre calendário ou cronologia falsa.
- **Ligações (5):** Cidade do Vaticano (o Papa Gregório XIII fez a reforma de 1582), Jesuítas (o jesuíta Cristóvão Clávio calculou a reforma), Lua (o vídeo defende um calendário lunar), Terra plana como PSYOP (o vídeo rejeita o modelo heliocêntrico) e O Grande Ano (ciclos astronômicos e eras).
- As ligações são de mão dupla no `app.js`, então **não precisa mexer nas outras teorias**.

## Como adicionar (2 passos)
1. **`dados.js`:** acrescentar o objeto de `entrada-dados.json` no fim da lista `window.DADOS` (antes do `];`).
2. **`pesq/ANOS_QUE_NAO_EXISTIRAM_TEMPO_FANTASMA.json`:** copiar o arquivo de `pesq/` deste estudo para a pasta `pesq/` do site. Ele preenche as abas "Visão geral" (Por dentro do tema, As versões que circulam, Curiosidades).

As abas "Vídeos" e "Fontes" ficam vazias até se pesquisar vídeos do YouTube e posts do Reddit sobre o tema.

## Teste feito
Cópia local do site com a teoria incluída: o total passou de 694 para 695 e a categoria História de 33 para 34. A busca por "tempo fantasma" encontra a teoria, a ficha abre e as 5 ligações aparecem no grafo (`teste-ficha.png`). Nenhum erro novo no console.
