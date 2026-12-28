# Ditado para o WhatsApp (Windows)

Você fala, e o texto aparece na caixa de mensagem do WhatsApp já pontuado e corrigido. Nada é enviado sozinho: você lê e aperta enviar.

## Instalar (uma vez só)

1. Extraia a pasta do zip: botão direito, **Extrair tudo**. Deixe a pasta num lugar fixo, como Documentos.
2. Dê dois cliques em **instalar.bat**. Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**.
3. Quando ele perguntar do Claude, responda **S** e entre com a sua conta no navegador.

O instalador baixa cerca de 1 GB, quase tudo do modelo de voz. No fim, o ditado já fica ligado, e passa a abrir sozinho junto com o Windows.

**Para atualizar:** extraia o zip novo em qualquer lugar e abra o `instalar.bat` dele. Ele encontra a versão instalada, atualiza e mantém o seu `config.json`.

## Usar

1. No WhatsApp, abra a conversa e clique na caixa de mensagem.
2. Aperte **F9** e fale. O que você diz vai aparecendo no alto da tela.
3. Aperte **F9** de novo. O texto corrigido cai na caixa de mensagem e o aviso some.
4. Confira e envie.

Parado, o ditado não mostra nada na tela. Se o texto não cair na caixa, clique nela e aperte **Ctrl+V**: ele sempre fica copiado.

Para fechar o ditado, aperte F9 e clique com o botão direito no aviso vermelho. Para ele não abrir mais com o Windows, desligue **Ditado WhatsApp** em Configurações, Aplicativos, Inicialização.

## Ajustar

Abra os arquivos no Bloco de Notas, salve e abra o atalho **Ditado WhatsApp** de novo, depois de fechar o ditado.

| Em `config.json` | Para que serve |
| --- | --- |
| `tecla` | Outra tecla, de `F1` a `F24`. Em alguns notebooks é preciso segurar `Fn`. |
| `nomes` | Nomes que ele deve escrever certo: `["Marcos", "Fernanda"]` |
| `modelo_claude` | `"opus"`, `"sonnet"` ou `"haiku"` |
| `usar_claude` | `false` desliga a revisão do Claude |

O jeito de corrigir está em `instrucoes_claude.txt`, em português comum. Mude como quiser.

## Para onde vai o que você fala

O áudio é transcrito no seu computador e não sai dele. Só o texto vai para o Claude, pela sua conta, e conta no limite de uso dela. Sem internet, o texto ainda sai, mas sem a revisão.

Se algo falhar, veja o `ditado.log`. Ele guarda só erros, nunca as suas mensagens.
