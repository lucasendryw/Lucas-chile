# Preenche Fácil

Extensão do Chrome que reconhece os campos de um formulário e preenche com os seus dados.

## Instalar

1. Baixe esta pasta (se vier em `.zip`, extraia) e guarde num lugar fixo.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**, no canto superior direito.
3. Clique em **Carregar sem compactação** e escolha a pasta `extensao-preenche-facil`.
4. A página **Meus dados** abre sozinha. Preencha e clique em **Salvar**.

## Usar

Na página do formulário, clique no ícone da extensão ou aperte `Alt+Shift+P`.
Se o atalho não funcionar, defina outro em `chrome://extensions/shortcuts`.

## Como se comporta

- Só age quando você aciona e nunca envia o formulário.
- Não mexe em campos que já têm algo escrito.
- Ignora senha, cartão, campos invisíveis e dados de outras pessoas (cônjuge, responsável etc.).
- Os dados ficam só neste navegador, sem criptografia própria: quem usa o seu perfil do Chrome consegue vê-los.

## Limitações

- Listas que não são campos comuns de seleção (menus desenhados pelo site) precisam ser preenchidas à mão.
- Formulários incorporados de outro site dentro da página não são alcançados.
