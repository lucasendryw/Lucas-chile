# Ditado para o WhatsApp (Windows)

Você fala, e o texto aparece na caixa de mensagem do WhatsApp já pontuado e corrigido. Nada é enviado sozinho: você lê e aperta enviar.

## Instalar (uma vez só)

1. Extraia a pasta do zip: botão direito, **Extrair tudo**. Deixe a pasta num lugar fixo, como Documentos.
2. Dê dois cliques em **instalar.bat**. Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**.
3. Quando ele perguntar do Claude, responda **S** e entre com a sua conta no navegador.

O instalador baixa cerca de 2 GB, quase tudo do modelo de voz. No fim, aparece o atalho **Ditado WhatsApp** na área de trabalho. Depois disso, ele abre sozinho junto com o Windows.

## Usar

1. Abra o **Ditado WhatsApp**. Uma plaquinha aparece na parte de baixo da tela.
2. No WhatsApp, abra a conversa e clique na caixa de mensagem.
3. Aperte **F9**, fale e aperte **F9** de novo. Clicar na plaquinha faz o mesmo.
4. Espere o "Pronto!", confira e envie.

Se o texto não cair na caixa, clique nela e aperte **Ctrl+V**: ele sempre fica copiado. Para fechar o ditado, clique na plaquinha com o botão direito.

Para ele não abrir mais com o Windows, desligue **Ditado WhatsApp** em Configurações, Aplicativos, Inicialização.

## Ajustar

Abra os arquivos no Bloco de Notas, salve e reabra o ditado.

| Em `config.json` | Para que serve |
| --- | --- |
| `tecla` | Outra tecla, de `F1` a `F24`. Em alguns notebooks é preciso segurar `Fn`. |
| `nomes` | Nomes que ele deve escrever certo: `["Marcos", "Fernanda"]` |
| `modelo_transcricao` | Num computador lento, use `"small"`: mais leve, mas erra mais. |
| `modelo_claude` | `"opus"`, `"sonnet"` ou `"haiku"` |
| `usar_claude` | `false` desliga a revisão do Claude |

O jeito de corrigir está em `instrucoes_claude.txt`, em português comum. Mude como quiser.

## Para onde vai o que você fala

O áudio é transcrito no seu computador e não sai dele. Só o texto vai para o Claude, pela sua conta, e conta no limite de uso dela. Sem internet, o texto ainda sai, mas sem a revisão.

Se algo falhar, veja o `ditado.log`. Ele guarda só erros, nunca as suas mensagens.
