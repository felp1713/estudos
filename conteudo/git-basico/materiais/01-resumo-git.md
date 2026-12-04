# Os três estados do Git

Um arquivo rastreado pelo Git está sempre em um destes estados:

| Estado | Onde está | Comando que leva até ele |
|---|---|---|
| Modificado | só na sua pasta de trabalho | (editar o arquivo) |
| Preparado (staged) | na área de preparação | `git add` |
| Commitado | no histórico do repositório | `git commit` |

## Fluxo do dia a dia

```bash
git status            # o que mudou?
git add arquivo.rb    # prepara
git commit -m "msg"   # grava no histórico
git log --oneline     # confere
```

## Desfazendo

- `git restore arquivo.rb` descarta mudanças **não preparadas** (cuidado: não tem volta).
- `git restore --staged arquivo.rb` tira da área de preparação, mantendo a edição.

Fonte: [Pro Git, capítulo 2](https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%C3%A7%C3%B5es-no-Reposit%C3%B3rio).
