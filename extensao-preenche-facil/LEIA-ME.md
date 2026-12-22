# Preenche Fácil

Extensão do Chrome que reconhece os campos de um formulário e preenche com os seus dados.

## Instalar

No Windows, use o instalador da pasta `instalador-preenche-facil`, que também atualiza sozinho. À mão:

1. Baixe esta pasta (se vier em `.zip`, extraia) e guarde num lugar fixo.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**, no canto superior direito.
3. Clique em **Carregar sem compactação** e escolha a pasta `extensao-preenche-facil`.
4. A página **Meus dados** abre sozinha. Preencha e clique em **Salvar**.

## Usar

Na página do formulário, clique no ícone da extensão ou aperte `Alt+Shift+P`.
Se o atalho não funcionar, defina outro em `chrome://extensions/shortcuts`.

## Códigos por e-mail (Outlook, Hotmail e Gmail)

1. Entre no seu e-mail neste Chrome: `outlook.live.com` (Outlook e Hotmail) ou `mail.google.com`.
2. Em **Meus dados**, salve seu e-mail e clique em **Conectar ao meu e-mail**. O Chrome pede a permissão.
3. Preencha o cadastro com a extensão. Quando o mesmo site mostrar o campo do código, ela procura por até 1 minuto e meio e preenche. Se não começar sozinha, clique no ícone.

- Só entra sozinho o código cujo remetente tem o mesmo domínio do site. Nos outros casos, a extensão mostra código e remetente e você decide. **Se o remetente não tiver a ver com o site, não use**: pode ser golpe.
- No Outlook, olha os 3 primeiros e-mails de Destaques, depois de Outros e do Lixo Eletrônico. No Gmail, da entrada e do spam. Só depois olha os seguintes.
- Só olha e-mails dos últimos 10 minutos. Pode marcar como lida a mensagem do código.
- No Outlook, usa por script a aba que já estiver aberta. Se não houver, cria uma aba fixada e reaproveita sempre a mesma. Se você estiver escrevendo um e-mail nela, só lê o que está na tela.
- Não funciona com SMS, Yahoo e outros e-mails.
- No Outlook, a extensão usa a conta que estiver aberta. Deixe aberta a mesma que você cadastrou.

## Como se comporta

- Só age quando você aciona e nunca envia o formulário. Com o e-mail conectado, espera o campo do código por até 10 minutos na mesma aba e no mesmo site.
- Não mexe em campos que já têm algo escrito.
- Ignora senha, cartão, campos invisíveis e dados de outras pessoas (cônjuge, responsável etc.).
- Os dados ficam só neste navegador, sem criptografia própria: quem usa o seu perfil do Chrome consegue vê-los.

## Limitações

- Listas que não são campos comuns de seleção (menus desenhados pelo site) precisam ser preenchidas à mão.
- Formulários incorporados de outro site dentro da página não são alcançados.
