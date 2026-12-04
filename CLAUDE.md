# Estudos

App pessoal de estudos do Felipe (React + Express num container Docker). Cada assunto é uma pasta em `conteudo/<slug>/` com JSON e Markdown; o app mostra o conteúdo e grava o progresso em `conteudo/<slug>/progresso.json`. O seu papel aqui, na maior parte das vezes, é **criar e adaptar conteúdo**, não mexer no código.

Antes de criar ou alterar conteúdo, leia a seção **"Guia para o Claude"** do [README.md](README.md#guia-para-o-claude): esquemas, como ler o progresso e receitas.

## Regras de ouro

- **Nunca edite, apague ou recrie `progresso.json`.** Só o app escreve nele. Você só lê.
- **Nunca apague nem recrie pastas de assunto**, e não rode `git checkout`, `git restore` nem `git clean` em `conteudo/`. Isso destrói o histórico do Felipe.
- **Ids estáveis:** ao reescrever conteúdo, mantenha os ids existentes; coisa nova ganha id novo, nunca reaproveitado.
- **Sempre valide depois de escrever:** `docker compose exec app npm run validar <slug>` (com o app parado: `docker compose run --rm app npm run validar <slug>`). Só termine com `0 erros`.
- **Não invente fontes:** todo link precisa ser real e conferido; durações não medidas levam `"estimado": true`.

## Ambiente

Windows + Docker Desktop. Não há Node nem Ruby no host: todo comando npm roda no container (`docker compose exec app ...` ou `docker compose run --rm app ...`). O app roda em http://localhost:3000 (`docker compose up -d`).
