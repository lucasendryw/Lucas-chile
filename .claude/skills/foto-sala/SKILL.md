---
name: foto-sala
description: Transforma PDFs pedagógicos para imprimir (painéis, cartazes, calendários, jogos, atividades, crachás, bandeirolas, plaquinhas) em fotos realistas do produto já impresso, montado e em uso numa sala de aula, geradas no Google Flow pelo Playwright. Use sempre que a pessoa pedir foto, imagem, mockup, demonstração ou "foto na sala de aula" de um PDF ou produto pedagógico, mesmo sem citar o Flow, e também para lotes como "faz a foto de todos os PDFs que criei essa semana".
---

# Foto do produto na sala de aula

Pedido: $ARGUMENTS

O resultado é uma foto que pareça tirada por uma professora com um celular comum: produto fiel ao PDF, bem montado, com alunos usando de verdade. A pessoa não é técnica. Fale português simples e trabalhe sozinho até o fim, parando só nos pontos marcados com **Pare**.

## Escolher os arquivos

- **Caminho de PDF:** só ele. **Pasta:** os PDFs dela.
- **Pedido em palavras** ("todos que criei ultimamente"): use os PDFs citados na conversa. Se não houver, procure na pasta do projeto, depois em Downloads, Documentos e Área de Trabalho, pela data de modificação. "Ultimamente" quer dizer 7 dias. Deixe de fora o que não é material de sala de aula (boleto, contrato) e versões repetidas do mesmo produto, ficando com a mais nova.
- **Nada informado:** pergunte qual PDF.
- Pule os que já têm foto em `finais/`, a não ser que a pessoa peça para refazer.
- **Pare** se forem mais de 5 arquivos: mostre a lista e a quantidade de fotos e espere o ok, porque cada geração pode gastar créditos.

Faça um produto por vez, do começo ao fim, sem levar cenário, nomes ou descrição de um para o outro. O padrão são 2 fotos por produto, com ângulos e alunos diferentes.

Tudo de um produto fica em `fotos-sala/<nome-do-pdf>/`, ao lado do PDF:

```
analise.md  paginas/  contato-01.png  paginas.json  montagem.json  montagem.png (e montagem-2, se precisar)
prompt-1.txt  prompt-2.txt  originais/  finais/
```

Os scripts estão em `${CLAUDE_SKILL_DIR}/scripts`. Rode com `uv run`, que instala sozinho o que falta. Sem `uv`, instale com pip os pacotes do topo de cada script e use `python`. Nos comandos abaixo, `PASTA` é o caminho completo da pasta do produto.

## 1. Entender o produto

```bash
uv run "${CLAUDE_SKILL_DIR}/scripts/paginas.py" "produto.pdf" "PASTA"
```

Olhe todas as folhas de contato e abra em tamanho cheio a capa e uma página de cada tipo de peça. A capa costuma mostrar o produto montado e o modo de usar: siga a montagem dela, mas não a trate como peça. Sem capa nem instruções, deduza o uso pelas peças e marque na análise o que é dedução. Se achar defeito no próprio produto (palavra errada, peça que não encaixa em nenhuma), siga em frente e avise na entrega.

Escreva em `analise.md`:

- o que é, para que serve, que idade usa e quem mexe nele;
- cada peça: quantidade, cores, desenhos e textos exatos;
- o que se recorta, emenda, repete ou preenche à mão;
- onde fica na vida real: parede, porta, mural, mesa, mão do aluno, varal, chão;
- o tamanho montado em cm, comparado com a altura da criança (4 anos, cerca de 1 m; 7 anos, 1,20 m; 10 anos, 1,40 m);
- a ação que explica o produto em 2 segundos: escrever o nome, apontar o dia, encaixar a peça, jogar em dupla;
- o formato da foto, que acompanha a proporção do produto montado: deitado para painel largo ou jogo espalhado na mesa, em pé para cartaz, porta ou produto alto.

## 2. Montar o produto

Geradores de imagem trocam letras e inventam desenhos. Por isso o produto não é descrito para o Flow desenhar: ele vai pronto, montado com as páginas verdadeiras, como imagem de referência. É o passo que mais decide a qualidade.

Escreva `PASTA/montagem.json`, ao lado de `paginas/`, e rode o script. Ele grava `montagem.png` e avisa se uma peça sai do painel ou cobre outra.

```bash
uv run "${CLAUDE_SKILL_DIR}/scripts/montar.py" "PASTA/montagem.json"
```

```json
{
  "largura_cm": 135, "altura_cm": 120, "fundo": "#fbd9e8",
  "itens": [
    {"pagina": 21, "caixa": [0, 1.75, 21, 6.95], "x": 0, "y": 0, "repetir": 7},
    {"emendar": [18, 19, 20], "x": 29, "y": 7},
    {"pagina": 2, "x": 2, "y": 30, "textos": [{"x": 2.8, "y": 13.2, "texto": "Ana Clara"}]}
  ]
}
```

- Tudo em centímetros. `x` e `y` são o canto da peça no painel, já recortada. O tamanho recortado está em `peca_cm` de `paginas.json` (esquerda, topo, direita, base).
- Folha com várias peças (dominó, cartas, plaquinhas): use uma entrada por peça, com a `caixa` que já vem pronta em `pecas_soltas_cm`, e dê um `nome` a cada uma para se achar.
- `caixa` aproveita só um pedaço da folha. `textos` e `caixa` usam as medidas da folha original, a partir do canto de cima à esquerda.
- `textos`: o `y` é a linha onde a letra se apoia. Opcionais: `altura` (cm) e `cor`.
- `emendar` junta as folhas de um letreiro e tira a parte repetida. `repetir` põe cópias lado a lado, para bordas.
- Opcionais: `largura` (muda o tamanho; sem ela, sai no tamanho real), `girar` (graus, sentido horário; `x` e `y` viram o canto da peça já girada), `recortar: false` (mantém a folha inteira, para atividade que não se corta).

Se houver espaço para escrever, preencha só uma parte, com primeiros nomes brasileiros inventados, e deixe linhas vazias. Para produto de mesa, monte as folhas ou cartas como ficariam numa partida ou atividade em andamento, com `fundo` da cor da mesa. Evite peça de cabeça para baixo, porque o Flow erra as letras.

Uma montagem serve para as duas fotos. Faça `montagem-2.json` só se a segunda mostrar outro momento do uso.

Abra `montagem.png` e compare com o PDF, ampliando textos e emendas: nenhuma peça faltando, repetida, cortada, fora de ordem ou coberta. Corrija antes de seguir, porque defeito aqui aparece em todas as fotos.

## 3. Escrever o prompt da foto

Escreva um por foto, em inglês, em texto corrido, só com o que vale para este produto. Os textos do produto ficam em português, entre aspas. Cubra nesta ordem:

1. **Produto.** Comece com: `Use the attached image as the exact printed product. Keep every text, color, drawing, piece count and layout unchanged.` Depois diga o que é, os textos principais, onde está e o tamanho em relação às crianças.
2. **Papel de verdade.** Folhas A4 de impressora caseira, recortadas à mão, uma ou outra peça minimamente torta. Na parede: fita ou cola aparecendo de leve, algum canto levantado, sombra fina. Na mesa: peças soltas, plastificadas ou em papel grosso, com sombra pequena no tampo. Bonito e caprichado, não perfeito.
3. **Ação.** De 2 a 4 alunos da idade certa, fictícios, com uniforme simples de escola brasileira. Um usa o produto do jeito descoberto na análise e os outros acompanham, distraídos com a atividade, de costas ou de perfil, sem posar. O produto ocupa de 50% a 65% da foto, e ninguém tapa o título nem as partes principais. A mão encosta, aponta ou escreve, sem tirar peça do lugar: se a peça muda de posição, a foto deixa de bater com a referência.
4. **Sala.** Escola brasileira comum: parede de tinta simples com marcas de uso, carteiras, mochilas. Pouca coisa em volta, sem outros textos nem marcas.
5. **Jeito da foto.** `Casual snapshot taken quickly by a teacher with a handheld 2019 mid-range Samsung phone`, na altura do olho para parede (`eye level`) ou de pé, inclinada para baixo, para mesa (`standing, tilted down toward the table`). Enquadramento um pouco torto e descentralizado, lâmpada fluorescente misturada com luz de janela, branco levemente amarelado, janela meio estourada, tudo mais ou menos em foco e nada muito nítido. O produto continua legível.
6. **Evitar.** Luz de estúdio, fundo desfocado de retrato, cores saturadas, cara de propaganda, ilustração ou 3D, pele de plástico, sorriso posado, mãos deformadas, letras inventadas, marca d'água.

Não use "masterpiece", "8k", "ultra detailed", "cinematic" nem "professional": puxam a imagem para o visual polido de IA. Também não peça "bad photo" ou "low quality", que estragam o texto do produto. A falta de nitidez vem depois, no acabamento de celular.

## 4. Gerar no Google Flow

Use as ferramentas do Playwright (MCP). Se não existirem, escreva um script com navegador visível e perfil persistente numa pasta fixa do usuário, para o login ficar guardado.

1. Abra `https://labs.google/fx/tools/flow`. **Pare** se pedir login, captcha ou verificação: a pessoa resolve na janela. Não peça senha nem tente contornar.
2. Veja a tela antes de cada clique, porque os botões mudam de nome e lugar. Crie um projeto e escolha **imagem**, não vídeo, com o melhor modelo que aceite imagem de referência.
3. Envie a montagem daquela foto e confirme pela miniatura que ela está anexada ao pedido. Sem ela, o Flow inventa o produto.
4. Cole o prompt e escolha o formato decidido na análise.
5. Confira o custo na tela. **Pare** se for cobrar além do plano ou se os créditos acabarem.
6. Baixe em `originais/`, no tamanho original, sem upscale, que devolve a nitidez de IA.

## 5. Conferir

Abra cada foto, amplie o produto e compare com a montagem enviada:

- textos certos, com acentos; peças todas presentes, na ordem e nas cores certas;
- tamanho possível na vida real, preso ou apoiado de um jeito que funcione;
- mãos, dedos, rostos e canetas normais; a ação faz sentido;
- parece foto de professora, e não propaganda nem IA.

Se falhar, mude no prompt só o que causou o erro. São no máximo 4 tentativas por foto. Se o produto continuar errado, simplifique: câmera mais de frente, mais perto, menos alunos. Texto pequeno demais para ler naquela distância pode ficar indefinido, como numa foto real; título e textos grandes errados reprovam. Se nenhuma passar, mostre a melhor e diga o defeito, sem chamar de pronta.

## 6. Acabamento de celular

```bash
uv run "${CLAUDE_SKILL_DIR}/scripts/acabamento.py" "PASTA/originais/foto-1.png" "PASTA/finais/foto-1.jpg"
```

Compare antes e depois. O número no fim ajusta a força: `0.5` se perdeu leitura, `1.5` se ainda está nítida demais.

## Entregar

Mostre as fotos de `finais/` e diga, por produto, o que ele é, quantas tentativas usou e qualquer defeito que restou, na foto ou no próprio PDF. As fotos são demonstração do produto montado: se a pessoa quiser usá-las como foto enviada por cliente ou depoimento, avise que isso enganaria quem compra.
