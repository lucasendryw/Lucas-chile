# Instalador da Preenche Fácil (Windows)

Baixa a extensão para `PreencheFacil\extensao`, na sua pasta de usuário, e cria uma tarefa diária que baixa versões novas deste repositório. A extensão percebe a mudança e se recarrega.

Para publicar uma atualização, aumente `version` em `extensao-preenche-facil/manifest.json`; sem isso ninguém recebe.

Para desligar, abra o PowerShell e rode:

```powershell
Unregister-ScheduledTask -TaskName 'Preenche Facil - atualizar'
```

Quem consegue alterar este repositório consegue alterar a extensão instalada. Mantenha a verificação em duas etapas ligada no GitHub.
