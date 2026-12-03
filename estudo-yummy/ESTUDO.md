# Estudo completo: @yummyworldstory — como os vídeos são feitos

**Base:** os 4 reels enviados pelo Lucas, postados entre outubro e novembro de 2026:

| # | Vídeo | Duração |
|---|---|---|
| 1 | Churros | 17 s |
| 2 | Crème Brûlée | 30 s |
| 3 | Dakgalbi | 25 s |
| 4 | Cheese Tonkatsu | 25 s |

**Como foi analisado:**
- um quadro por segundo e, nas transições, todos os 30 quadros por segundo;
- detecção de cortes por diferença entre quadros;
- **fluxo óptico** (OpenCV) para medir o movimento de câmera: zoom, deslize, subida e rotação;
- **nitidez por região** (Laplaciano numa grade 3×5) para medir foco e profundidade de campo;
- **cor e luz:** temperatura (vermelho ÷ azul), saturação, contraste e vinheta;
- **áudio:** espectrograma e detecção de cada efeito sonoro com tempo, duração e tipo;
- ausência de fala confirmada por transcrição.

Tudo o que está em `analise/` foi gerado nessa análise, incluindo `resumo-visual.txt` (números por plano) e `*-sons.json` (lista de sons de cada vídeo).

---

## 1. Resumo em uma frase

Uma receita real contada **sem fala e sem texto na tela**. Os **ingredientes e utensílios são bonequinhos fofos com textura de comida de verdade** e fazem cada etapa sozinhos, numa **cozinha com luz dourada de fim de tarde**. A câmera fica quase parada, como se filmasse uma **miniatura com lente macro**. O vídeo termina com o **prato pronto, realista, num momento satisfatório**. O som é só **ASMR de cozinha e vozinhas**, montado efeito por efeito.

---

## 2. Tipo de animação

**É vídeo gerado por inteligência artificial (imagem → vídeo), não animação 3D tradicional nem stop motion.** A medição mostra isto:

| Sinal | O que medimos | Por que indica IA |
|---|---|---|
| Planos longos e contínuos | De 4 a 14,6 s sem corte (o Tonkatsu tem um plano de 14,6 s) | É o tamanho de um clipe de IA de vídeo, de 5 a 10 s, às vezes estendido |
| Transformações sem corte | O ovo vira massa-personagem, o forno "aparece" em volta da forminha | IA faz metamorfoses naturais; em 3D isso daria muito trabalho |
| Física de líquido e partículas muito realista | Óleo espirrando, farinha explodindo, açúcar caindo | Típico de Kling, Veo, Hailuo e Sora |
| Personagem com textura fotográfica | Carne marmorizada, crosta de empanado, brilho da gema | Mistura "brinquedo + foto" que a IA faz fácil |
| Pequenas incoerências | Rostinhos que aparecem e somem e objetos que mudam levemente de forma entre etapas | Assinatura de geração por IA |

**Como o movimento dos personagens é feito:**
- Os bonequinhos se mexem pouco e devagar: pulinhos, abraços, rebolados e "suor". O movimento interno do personagem, medido como resíduo do fluxo óptico, fica entre 0,03 e 0,3 px por quadro, ou seja, ações suaves e sem pressa.
- Ações principais: **pular** de um lugar para outro (para dentro da tigela, da panela, do prato), **se deixar cobrir** (farinha, ovo, açúcar), **abraçar ou espremer** (o saco de confeitar se espreme sozinho), **nadar** no óleo, **suar** no forno e **se refrescar** na geladeira.
- Cada etapa da receita vira uma **ação do personagem**, nunca uma mão humana. Mãos e talheres humanos só aparecem **no final** (a colher quebrando a casquinha, o garfo tirando o churro).

---

## 3. Câmera

Valores medidos por fluxo óptico em cada plano (detalhe em `analise/resumo-visual.txt`):

| Comportamento | Quanto aparece | Detalhe |
|---|---|---|
| **Câmera parada** (tripé) | É a maioria dos planos | Tremor menor que 0,1 px por quadro: totalmente fixa, nada de câmera na mão |
| **Aproximação lenta** (push-in) | Final de quase todos os vídeos e algumas etapas | 0,5 a 2% de zoom por segundo, quase imperceptível, que dá sensação de "respiração" |
| **Deslize lateral curto** | Poucos planos | 20 a 65 px ao longo do plano inteiro |
| **Movimento rápido** | Só nas transições | Até 200 px/s quando a câmera "acompanha" o personagem pulando para outro lugar |
| **Afastamento** | Raro (Dakgalbi, 1,7–12,5 s) | Zoom de 0,85×, para mostrar a tigela enchendo |

- **Altura:** sempre **na altura da bancada**, baixa, olhando os ingredientes de frente ou levemente de cima (uns 15–30°). Isso dá a sensação de **miniatura**, como se a gente fosse do tamanho dos personagens.
- **Enquadramento:** vertical 9:16, com o personagem principal no **centro ou no terço de baixo** (o ponto mais nítido medido fica na 3ª ou 4ª linha de 5) e muito espaço de cenário em cima.
- **Exceção:** o Dakgalbi gira 10° num plano para acompanhar a frigideira. A geladeira do Crème Brûlée tem câmera frontal.

---

## 4. Profundidade de campo e foco

**Profundidade rasa em todos os planos: o personagem nítido e o fundo bem desfocado.**

| Medida | Valor |
|---|---|
| Nitidez do sujeito ÷ nitidez do fundo | Normalmente **7× a 60×**, chegando a **168×** no prato final do Tonkatsu |
| Fundo | Desfocado com "bokeh" (manchas de luz redondas, potes e plantas viram borrões) |
| Primeiro plano | Às vezes há objetos desfocados na frente (alho, folhas, beira do pilão), dando camadas |
| Ponto de foco | Fixo no personagem principal, no meio ou no terço de baixo do quadro |

- **Troca de foco (rack focus):** quase não tem. O foco fica no personagem.
- Em dois momentos a proporção entre sujeito e fundo muda bastante dentro do plano: no Churros (7,4–11,5 s) e no Crème Brûlée (7,2–11,9 s). Isso acontece porque **o personagem se move para dentro ou para fora do plano de foco**, não por uma troca de foco planejada.
- **Lente simulada:** aparência de **macro / 85–100 mm com abertura bem grande (f/1.4–f/2)**. Esse desfoque forte é o que faz tudo parecer miniatura.
- **No prato final o desfoque fica ainda mais forte** (de 33× até 168×). É a "foto de comercial", só com o prato nítido.

---

## 5. Luz e cor

| Medida | Valor típico | O que significa |
|---|---|---|
| Temperatura (vermelho ÷ azul) | **2,1 a 3,3** | Imagem muito quente, laranja e dourada |
| Exceção fria | 0,84 (dentro da geladeira) | Usa o frio de propósito para contrastar |
| Saturação | 150 a 185 (de 255) | Cores fortes, mas não estouradas |
| Contraste | 41 a 61 | Médio: sombras suaves, sem preto duro |
| Vinheta | Centro de 10 a 50 pontos mais claro que as bordas | Bordas escurecidas que levam o olho ao centro |

- **Luz:** sempre **sol de fim de tarde ("golden hour") entrando por uma janela lateral**, com raios e manchas de luz na bancada (sombra de planta ou de vidro), contraluz dourado nas bordas da comida e brilho na gordura, na gema e no óleo.
- **Paleta:** laranja, mel e madeira dominando, com **uma cor de contraste por vídeo**: o azul dos azulejos portugueses (Churros), o verde da planta e das folhas (Dakgalbi, Tonkatsu), o azul gelado da geladeira (Crème Brûlée).
- **Fritura e forno:** a luz fica mais escura e alaranjada (luminosidade cai de ~130 para ~65–77 no Dakgalbi), com o fogo como luz principal.

---

## 6. Cenário

- **Cozinha rústica e aconchegante:**
  - bancada de madeira escura com veios, ou piso de terracota (Churros);
  - ao fundo: potes de vidro com temperos, moedor de pimenta de madeira, tábuas, panelas de cobre penduradas, plantinha na janela;
  - utensílios "de catálogo": panela de cobre, ferro fundido, forminha de cerâmica branca canelada (ramequim), tigela de vidro, prato de cerâmica com borda azul.
- **Um cenário por vídeo.** Cada etapa pode trocar o "canto" da cozinha (bancada, fogão, forno, geladeira, mesa), mas sempre com a mesma decoração e a mesma luz.
- **Nada moderno ou feio:** sem eletrodoméstico de plástico, sem bagunça e sem pessoas.

---

## 7. Formato dos alimentos e dos personagens

Regras de design (veja `analise/personagens.jpg`):

- **Rosto mínimo:**
  - **dois olhinhos pretos de "miçanga"**, pequenos e redondos, às vezes com um pontinho de brilho;
  - **boca simples** (risquinho sorrindo, "ω" de gatinho, "o" de susto, "> <" apertado);
  - **bochechas cor-de-rosa** esfumadas;
  - **sem nariz e sem sobrancelha**;
  - o rosto é pequeno e fica no **meio ou na parte de baixo** do alimento, então o "corpo" é o próprio alimento.
- **Corpo é a comida de verdade**, com a textura real:
  - carne marmorizada;
  - crosta de empanado com farelo;
  - gema brilhante e translúcida;
  - molho gochujang vermelho e brilhante, com aspecto de gel;
  - açúcar granulado;
  - folhas de repolho com nervuras.
- **Formato arredondado e "fofinho":**
  - silhueta de gota, bolinha ou pão de queijo;
  - proporção baixinha (quase 1:1);
  - quando o alimento é comprido (churros, cebolinha), ele vira um bonequinho de corpo comprido.
- **Dois tipos de bracinhos e perninhas:**
  1. **toquinhos gordinhos** da mesma matéria da comida: carne com perninhas de carne, gema com bracinhos de gema, creme com pezinhos de creme. É o tipo principal.
  2. **palitinhos finos e brancos** com mãozinhas simples: legumes dançando (repolho, cebola, batata-doce, cebolinha) e bolinhos de arroz.
- **Utensílios também são personagens:**
  - o martelinho de carne de madeira com rostinho;
  - o saco de confeitar de pano que se espreme e depois "desmaia" vazio;
  - a chaminha do maçarico, uma chama brilhante com rostinho;
  - o cubinho de açúcar;
  - a fava de baunilha.
- **Personagem que se transforma:** a massa ou mistura "nasce" como bonequinho, e o personagem principal muda de forma pela receita (massa → churro, creme → crème brûlée).
- **Final sem rosto:** no prato pronto, os rostinhos somem e a comida fica **100% realista**, como foto de comercial.

---

## 8. Transições

Todos os pontos de troca foram vistos quadro a quadro (`analise/transicoes.jpg`). São 5 tipos:

| Tipo | Como funciona | Exemplo (tempo) |
|---|---|---|
| **1. Metamorfose dentro do plano** | Sem corte: um ingrediente se transforma ou funde com outro | Churros 3,7–4,1 s: o ovo se quebra sobre a massa e a massa "acorda" como personagem |
| **2. Cenário que se forma em volta** | Sem corte: a câmera aproxima e o novo ambiente surge ao redor do personagem | Crème Brûlée 16,0–16,4 s: o forno se abre e "engole" a forminha sem corte |
| **3. Pulo para fora / chegada no próximo** | O personagem pula e sai do quadro, e no plano seguinte ele cai ou entra voando | Tonkatsu 17,4–17,8 s: o empanado pula do óleo e cai no prato; Crème Brûlée 20,6 s: pula da geladeira e o açúcar cai |
| **4. Câmera que acompanha o pulo** | Movimento rápido (até 200 px/s) acompanhando o personagem até o próximo lugar | Crème Brûlée 2,7–3,4 s: a gema pula e a câmera viaja até a tigela; Dakgalbi 12,5–13,1 s: a carne voa pela janela e cai na frigideira |
| **5. Corte seco** | Troca direta de cenário, sempre quando a etapa anterior "terminou" (panela vazia, bancada limpa) | Churros 7,40 s e 11,53 s; Churros 16,27 s para o prato final |

- **Duração das transições:** de 0,17 a 0,37 s (5 a 11 quadros). São rápidas, quase não se percebem.
- **Lógica:** a transição **sempre segue o personagem**. Ele pula, voa ou mergulha e leva o espectador junto. Não tem fusão (dissolve), tela preta, efeito de "glitch" nem texto.
- **Ritmo de cortes:** Churros tem 6 planos em 17 s; Crème Brûlée tem 18 trechos em 30 s (o mais picado); Dakgalbi tem 7; Tonkatsu tem 8. Os planos de etapa duram 1,5 a 6 s; os "planos-relâmpago" de 0,2–0,3 s são só a passagem de uma transição.
- **Como é feito na produção:** nas transições sem corte (tipos 1, 2 e 4), a IA gera o clipe **do quadro inicial ao quadro final** (função "first frame / last frame" do Kling, Veo e Hailuo). Nas de pulo (tipo 3), dois clipes separados são emendados no editor, no movimento.

---

## 9. Efeitos sonoros

**Não tem música nem voz humana.**
- A transcrição não encontrou fala; o que apareceu foram "alucinações" do programa, como "Thanks for watching".
- O espectrograma não mostra notas de música contínuas.
- **Há silêncio real entre os sons:** de 15 a 25% do tempo fica abaixo de −50 dB, e no Dakgalbi chega a silêncio digital absoluto (−97 dB).

| Vídeo | Sons detectados | Sons por segundo | Pausas de silêncio |
|---|---|---|---|
| Churros | 18 | 1,1 | 9 |
| Crème Brûlée | 26 | 0,9 | 9 |
| Dakgalbi | 36 | 1,4 | 5 |
| Cheese Tonkatsu | 24 | 1,0 | 11 |

**Tipos de som (somando os 4 vídeos):**
1. **Chiado contínuo**, o mais comum (41 de 104 sons). Fritura, vapor, farinha caindo, açúcar ou farinha de rosca "chovendo". Duram de 0,5 a 3 s e são os mais altos do vídeo (pico perto de −9 dB). No Tonkatsu, a fritura ocupa de 13,5 a 20,5 s quase sem pausa.
2. **Impactos curtos** (27 sons). Martelinho na carne (Tonkatsu 0,25 / 0,59 / 1,03 s, um por batida), personagem caindo na tigela ou no prato, splash.
3. **Estalos agudos** (15 sons). Casca de ovo quebrando (Tonkatsu 9,8 s), casquinha de caramelo quebrando com a colher (Crème Brûlée 27,9–29,0 s, quatro estalinhos), crocância, vidro, brilho.
4. **Texturas médias** (14 sons). Líquido escorrendo, creme sendo despejado, mistura mexendo, ovo escorrendo.
5. **Vozinhas e "bips" de desenho** (6 sons, poucos mas marcantes). Tons que sobem ou descem (as "curvas" no espectrograma): "uiii", risadinha, gemidinho de calor. Aparecem nos momentos de reação do personagem (Tonkatsu 5,2 s, Crème Brûlée 2,7 s).
6. **Grave (thump)**, raro. Um personagem grande caindo.

**Como o som é montado:**
- **Um efeito por ação:** cada etapa tem o "seu" som, e os efeitos **não ficam empilhados**.
- **Pausas curtas entre ações** (0,2 a 0,6 s de silêncio), que dão ritmo e destacam o próximo som. É o estilo ASMR.
- **A etapa do calor é a mais barulhenta** e contínua (fritura, maçarico, forno): é o "clímax" sonoro.
- **O final tem sons "satisfatórios" pequenos** e bem audíveis: crack da casquinha, crocância do empanado cortado, queijo esticando.
- **Volume:** pico de −4,5 a −7,5 dB, mediana de −30 a −40 dB. É dinâmico, com muita diferença entre o som alto e o silêncio, sem música por baixo para "tapar".
- **Origem:** o silêncio digital absoluto entre os sons indica **efeitos de banco de sons (ou gerados por IA) colocados um a um numa linha do tempo de edição**, e não o áudio "nativo" gerado junto com o vídeo.
- **Limite da medição:** a sincronia som × movimento na imagem ficou entre 0,1 e 0,7 s pela medição automática. Isso é impreciso porque a maioria das ações é lenta. Nos impactos fortes (martelinho, casca de ovo, colher), o som cai na mesma hora da ação.

---

## 10. Estrutura do roteiro (padrão dos 4 vídeos)

| Bloco | Tempo típico | O que acontece | Som |
|---|---|---|---|
| **Gancho** | 0–3 s | Já abre com o personagem fazendo algo: o ovo se quebrando, o martelinho batendo, a carne e o molho de mãos dadas | Impacto ou estalo logo no 1º segundo |
| **Ingredientes entram** | 3–12 s | Cada ingrediente aparece como personagem e "se coloca" na receita, na ordem real; cada etapa dura 1,5–4 s | Um efeito por ingrediente (farinha = chiado, ovo = crack, líquido = escorrer) |
| **Transformação** | meio | A mistura vira um personagem novo e maior (massa, empanado, creme) | Textura (mexer, escorrer) |
| **O calor (clímax)** | 60–80% do vídeo | Fritura, forno, frigideira ou maçarico; o personagem reage: nada no óleo, sua, coloca toalhinha na cabeça, a chaminha queima o açúcar | Chiado longo e contínuo, o trecho mais alto |
| **Final "água na boca"** | últimos 1–5 s | Prato pronto realista, sem rosto, com aproximação lenta e ação satisfatória: colher quebrando, queijo esticando, corte mostrando o recheio, churro no chocolate | Sons pequenos e nítidos (crack, crocante) |

### Passo a passo de cada vídeo

**Churros (17 s):**
- **0–1 s:** o cubinho de manteiga com rosto está na panela de cobre com água fervendo.
- **1–3 s:** a farinha cai como neve e o cobre; vira massa.
- **3,8–7,4 s:** o ovo se quebra sobre a massa, que "acorda" como personagem e se espalha.
- **7,4 s (corte):** o saco de confeitar de pano, com rosto, está no piso de terracota.
- **7,4–11,5 s:** a massa pula dentro do saco, que se espreme sozinho e "pari" um churro-personagem; o saco fica murcho e cansado.
- **11,5–13,4 s:** o churro mergulha na panela de óleo.
- **13,4–16,3 s:** ele rola no açúcar com canela e a xícara de chocolate espirra.
- **16,3–17 s:** final, prato de churros e um mergulhando no chocolate.

**Crème Brûlée (30 s):**
- **0–2,8 s:** o ovo-personagem se quebra e a gema sai andando; o cubinho de açúcar pula.
- **2,8–5 s:** a câmera acompanha a gema pulando para a tigela de vidro.
- **5–7 s:** a gema vira creme e o creme de leite é despejado.
- **7,2–12 s:** o creme vira um bonequinho, encontra a fava de baunilha e "derrete" de alegria.
- **12–16 s:** ele entra no ramequim na assadeira.
- **16–18 s:** o forno se forma em volta e ele sua com uma toalhinha na cabeça.
- **18–20,5 s:** na geladeira azul, ele se refresca, feliz.
- **20,5–24 s:** os cubinhos de açúcar cobrem o creme.
- **24–26 s:** a chaminha do maçarico queima o açúcar.
- **26–30 s:** final, casquinha dourada e a colher quebrando.

**Dakgalbi (25 s):**
- **0–1,7 s:** pedaços de frango e o molho gochujang de mãos dadas na bancada.
- **1,7–12,5 s:** um por um, eles pulam na tigela de vidro, junto com o alho e os temperos, e a câmera afasta devagar.
- **12,5–13,1 s:** a carne marinada voa pela janela, com céu azul.
- **13,1–17,9 s:** na frigideira de ferro, os legumes (repolho, cebolinha, cebola, batata-doce) dançam e a carne cai.
- **17,9–23,8 s:** fritura, bolinhos de arroz, folhas de perilla voando e o queijo pulando e derretendo.
- **23,8–25 s:** final, queijo esticando.

**Cheese Tonkatsu (25 s):**
- **0–4 s:** o martelinho com rosto amacia o bife-personagem, deitado com uma toalhinha.
- **4–6 s:** sal, pimenta e a "explosão" de farinha.
- **6–8 s:** o ovo se quebra e escorre.
- **8–11 s:** chuva de farinha de rosca.
- **11–14,5 s:** o empanado se levanta, anda e pula.
- **14,6–17,5 s:** mergulha no óleo e nada.
- **17,5 s:** pula para fora e cai no prato.
- **18–24,5 s:** chegam o repolho, a maionese, o arroz e o molho tonkatsu.
- **24,5–25 s:** final, corte mostrando o queijo derretido.

---

## 11. Por que viraliza

1. **Funciona em qualquer idioma:** sem fala e sem texto, o algoritmo distribui no mundo todo.
2. **Gancho no 1º segundo:** um bonequinho fofo fazendo algo absurdo, com um som marcante.
3. **Retenção natural:** a pessoa quer ver "como fica pronto", então a receita segura até o fim.
4. **Final satisfatório:** o prato realista com crack, queijo esticando ou corte. Dá vontade de rever e salvar.
5. **Curto (17–30 s):** fácil de assistir de novo.
6. **ASMR:** sons de cozinha com silêncio entre eles, um formato muito assistido no mundo inteiro.
7. **Identidade fixa:** mesma luz, mesmo tipo de personagem, mesma câmera. O perfil vira uma marca reconhecível.
8. **Pratos famosos e fotogênicos**, com legenda bilíngue: nome em coreano mais inglês e hashtags #foodanimation e #foodshorts.

---

## 12. Como replicar (receita de produção)

### 12.1 Planejamento (1 vídeo de 20–30 s)
1. Escolher um prato famoso e fotogênico (frito, gratinado, com queijo, caramelo ou recheio).
2. Dividir a receita em **6 a 9 etapas**, uma ação de personagem em cada.
3. Definir **o personagem principal** (o ingrediente que vira o prato) e **2 a 4 coadjuvantes** (ovo, açúcar, utensílio).
4. Escolher **uma cor de contraste** para o vídeo (azulejo azul, planta verde, geladeira fria).
5. Planejar **as transições pelo pulo**: em que etapa ele pula, voa ou mergulha para a próxima.
6. Planejar **o final**: o prato real e qual ação satisfatória (corte, colher, queijo, molho).

### 12.2 Imagens (uma por etapa; sempre o mesmo "bloco de estilo")
Ferramentas: Midjourney, ChatGPT (GPT-Image), Gemini (Nano Banana) ou Flux. **Use a imagem anterior como referência** para manter o cenário e o personagem iguais.

**Bloco de estilo (copiar em todas):**
```
cute 3D plush/clay food character, [INGREDIENTE] with real food texture, tiny black bead eyes,
small simple smiling mouth, soft pink blush cheeks, no nose, short stubby limbs made of the same food,
on a dark wooden kitchen counter, cozy rustic kitchen background (glass spice jars, wooden pepper mill,
potted herbs, copper pans), warm golden-hour sunlight through a side window, dappled light and soft shadows,
rim light on the food, macro lens 100mm f/1.8, very shallow depth of field, creamy bokeh background,
low camera at counter height, miniature diorama feel, warm orange palette, photorealistic, 9:16 vertical
```

**Final realista (sem rosto):**
```
photorealistic close-up of finished [PRATO] on a [PRATO/TIGELA], no faces, [AÇÃO: spoon cracking the
caramel top / cheese pull / knife cut revealing molten cheese], steam, warm golden-hour light, food
commercial photography, macro lens, very shallow depth of field, 9:16
```

### 12.3 Vídeo (imagem → vídeo, 5–10 s por etapa)
Ferramentas: Kling, Google Veo, Hailuo/MiniMax ou Sora. Use **"first frame + last frame"** para as transições sem corte.

**Modelo de prompt:**
```
The cute [INGREDIENTE] character [AÇÃO LENTA E CLARA, ex.: hops into the glass bowl and wiggles happily].
Static locked-off camera at counter height (or: very slow push-in), shallow depth of field, realistic
[liquid/oil/flour] physics, gentle playful motion, warm golden sunlight, no humans, no text.
```

**Regras de câmera para colocar no prompt:**
- **"static camera" na maioria das etapas**, ou **"very slow push-in"** (aproximação lenta);
- câmera rápida **só** quando o personagem pula para outro lugar: "camera follows the character as it jumps into...";
- no final: "slow push-in on the finished dish".

**Ações que funcionam bem:**
- pular para dentro, ser coberto (farinha, ovo, açúcar), se espremer, nadar no óleo, suar com toalhinha;
- dançar (legumes), cair no prato, "derreter" de alegria.

### 12.4 Montagem (CapCut ou similar)
1. Ordenar os clipes e cortar o começo e o fim parados. Cada etapa fica com 1,5 a 4 s; o calor e o final podem ser mais longos.
2. Transições: **só corte seco**, emendado **no movimento do pulo**. Sem fusão, sem efeitos.
3. Cor: se precisar, esquentar a imagem e pôr uma vinheta leve. Os clipes já costumam vir quentes pelo prompt.
4. Duração final: **17 a 30 s**.
5. Sem texto na tela e sem legenda.

### 12.5 Som
- Montar **efeito por efeito** na linha do tempo, **um som por ação**, com **pausas curtas de silêncio** entre eles. **Sem música.**
- **Lista de sons para ter no banco:**
  - batida de martelinho, quebra de casca de ovo, farinha "puff", chuva de farinha de rosca ou açúcar;
  - líquido despejando ou escorrendo, mexer massa, splash no óleo;
  - **fritura contínua** (o trecho mais alto), maçarico, porta do forno abrindo, vapor;
  - crack de caramelo, crocância de empanado cortado, queijo esticando, colher em cerâmica;
  - **vozinhas fofas:** "uiii", risadinha, "hmm!", gemidinho de calor, "pop" de aparecer.
- Fontes: banco gratuito (Freesound, Pixabay), biblioteca do CapCut ou gerador de efeitos por IA, como o do ElevenLabs.
- Volume: o trecho do calor bem presente; o final com sons pequenos e bem nítidos.

### 12.6 Postagem
- Legenda: `[nome no idioma original] [Nome em inglês] | [descrição curta em inglês] #foodanimation #foodshorts #shorts`
- Capa: o personagem principal no momento mais fofo, ou o prato final.

---

## 13. Ferramentas e custo

- **Imagem e vídeo por IA são pagos** na maioria dos casos. Um vídeo de 25 s usa **6 a 9 clipes**, mais as gerações que dão errado (calcule 2 a 3 tentativas por clipe).
- **O mais difícil é a consistência:** manter o mesmo personagem e o mesmo cenário entre as etapas. Por isso sempre use a imagem anterior como referência.
- O motor de animação em código que usamos nos filmes do Away **não chega nesse visual fotográfico**. Para este formato, o caminho é IA de imagem + IA de vídeo + edição.

---

## 14. Limites deste estudo

- **Amostra pequena:** só 4 vídeos, sem o número de visualizações de cada um (o download não trouxe esse dado).
- **Ferramentas:** quais IA o perfil usa é uma inferência pelos sinais medidos; o perfil não informa.
- **Medição de sons:** a classificação automática pode confundir sons parecidos (por exemplo, chiado de fritura e farinha caindo); os exemplos citados foram conferidos com a imagem.
- **Direitos:** não repostar nem copiar os vídeos dele; usar só como referência de formato.

## Arquivos de apoio (`analise/`)
- `*-sheet.jpg`: 1 quadro por segundo de cada vídeo
- `transicoes.jpg`: transições quadro a quadro (30 fps)
- `personagens.jpg`: close dos personagens
- `espectros.png`: espectrograma do áudio dos 4 vídeos
- `resumo-visual.txt`: números de câmera, foco e cor por plano
- `*-sons.json`: lista de cada som (tempo, duração, tipo, volume)
