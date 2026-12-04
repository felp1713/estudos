# Estudos

App pessoal para estudar com a ajuda do Claude. Cada assunto (trilha, materiais, quiz, cartões, desafios) é um conjunto de arquivos JSON e Markdown em `conteudo/`. O app mostra tudo de forma visual e grava o seu progresso em `progresso.json`, que o Claude lê depois para montar a próxima rodada focando nos seus erros.

- [Para o Felipe: como usar](#para-o-felipe-como-usar)
- [Guia para o Claude](#guia-para-o-claude)

---

## Para o Felipe: como usar

### Subir e parar

Precisa só do Docker Desktop. Na pasta `C:\Dev\estudos`:

```bash
docker compose up -d          # sobe (a primeira vez demora: instala as dependências)
docker compose logs -f app    # acompanha os logs (Ctrl+C sai dos logs, o app continua)
docker compose down           # para
```

Abra **http://localhost:3000**.

Se a porta 3000 estiver ocupada (por exemplo, por um túnel SSH), suba em outra porta: `PORTA=3100 docker compose up -d` e abra `http://localhost:3100`. No PowerShell: `$env:PORTA=3100; docker compose up -d`.

Depois de mudar `package.json` (dependências novas), rode `docker compose up -d --build` e, se precisar, `docker compose run --rm app npm install`.

### Onde ficam os dados

- `conteudo/<assunto>/`: o conteúdo de cada assunto (escrito pelo Claude).
- `conteudo/<assunto>/progresso.json`: o seu progresso (escrito **só pelo app**).
- `conteudo/<assunto>/treino/`: arquivos de treino (ex.: `desafios.rb`), onde você escreve as suas soluções.

O `progresso.json` fica no git: o git é o backup do seu histórico. **Faça um commit depois de cada sessão de estudo:**

```bash
git add conteudo && git commit -m "progresso: sessão de 04/12"
```

### O que tem em cada tela

- **Início:** os assuntos, com o percentual da trilha e quantos itens vencem hoje.
- **Trilha:** módulos em linha do tempo. Abra um módulo para ver lições, prática e checkpoint, e marque "Concluir módulo".
- **Materiais:** textos de estudo com índice lateral e código colorido.
- **Quiz:** uma questão por vez. As de múltipla escolha são corrigidas na hora. Nas abertas, você escreve, vê a resposta esperada e diz se acertou ou errou. Questão errada entra na revisão para amanhã.
- **Cartões:** vire com clique ou espaço; "Errei" (tecla 1) e "Acertei" (tecla 2).
- **Desafios:** enunciado, cronômetro, status, notas, dica e solução. Você resolve no seu editor, no arquivo indicado.
- **Revisão:** o que vence hoje (questões e cartões misturados) e a agenda dos próximos 30 dias.

Quando o Claude muda um arquivo de conteúdo, a tela atualiza sozinha. Se um arquivo estiver com erro, o assunto mostra um aviso vermelho com o arquivo e o campo, e o resto continua funcionando.

### Manter tela ativa

No topo de todas as telas há o botão **"Manter tela ativa"** (ligado por padrão). Ele usa a Screen Wake Lock API para o sistema não apagar a tela nem entrar em modo de inatividade (screensaver, Wallpaper Engine) enquanto você lê. Funciona no **Chrome e no Edge**, com a **aba visível**: quando você troca de aba ou minimiza, o navegador solta o bloqueio, e o app pede de novo quando a aba volta. A escolha fica salva no navegador. Passe o mouse no botão para ver o estado; em navegadores sem suporte ele aparece desabilitado.

### Como o Claude entra

Abra um chat do Claude Code nesta pasta e peça, por exemplo:

- "quero estudar X" → ele cria um assunto novo.
- "monta a próxima rodada de Kafka" → ele lê o seu `progresso.json` e cria um quiz focado nos erros.
- "onde eu estou em Kafka?" → ele resume o progresso.

---

## Guia para o Claude

Leia esta seção inteira antes de criar ou alterar conteúdo. As regras de ouro estão também no `CLAUDE.md`.

### Regras de ouro

1. **Nunca edite, apague ou recrie `progresso.json`.** Ele é escrito só pelo app. Você só lê.
2. **Nunca apague nem recrie uma pasta de assunto**, e não rode `git checkout`/`git restore`/`git clean` em `conteudo/`. Isso apaga o histórico do Felipe.
3. **Ids são estáveis.** Ao reescrever conteúdo, mantenha o `id` de tudo que já existe; o progresso é ligado pelo id. Para algo novo, use um id novo (nunca reutilize o id de outra coisa).
4. **Valide depois de escrever:** `docker compose exec app npm run validar <slug>` (o app precisa estar no ar; se não estiver, use `docker compose run --rm app npm run validar <slug>`). Corrija até dar `✔ <slug>: 0 erros`.
5. **Não invente fontes.** Todo link precisa ser real e conferido. Duração que você não mediu leva `"estimado": true`. Se não achou uma fonte oficial, diga isso no texto.

### Estrutura de pastas

```
conteudo/
  <slug>/                  # kebab-case, ex.: git-basico. Começando com "_" não aparece no Início.
    assunto.json           # ÚNICO obrigatório
    trilha.json            # opcional: módulos
    materiais/*.md         # opcional: textos; ordem e título vêm de assunto.json › materiais
    quizzes/<id>.json      # opcional: uma rodada por arquivo; <id> = nome do arquivo (ex.: rodada-2)
    flashcards.json        # opcional
    desafios.json          # opcional
    treino/                # opcional: arquivos de treino (ex.: desafios.rb) onde o Felipe resolve
    progresso.json         # ESCRITO SÓ PELO APP
```

Seções ausentes somem do menu do assunto. A aba Revisão aparece quando há quiz ou cartões. Campos que terminam em `Md` aceitam Markdown (GFM: tabelas, listas, blocos de código com linguagem, como ` ```ruby `). O molde completo está em `conteudo/_exemplo/`: copie e adapte.

### Referência dos esquemas

Campos com `?` são opcionais. Todos os `id` são strings únicas dentro do assunto (questões são únicas entre **todos** os quizzes do assunto).

**`assunto.json`**

```json
{
  "titulo": "Exemplo: Git básico",
  "objetivo": "O que o Felipe vai conseguir fazer ao final.",
  "nivel?": "iniciante",
  "prazo?": "2026-12-31",
  "tags?": ["git"],
  "materiais?": [{ "id": "resumo-git", "titulo": "Resumo: os três estados do Git", "arquivo": "01-resumo-git.md" }]
}
```

`prazo` é `AAAA-MM-DD`; deixe de fora se não souber. `arquivo` é relativo a `materiais/` e precisa existir.

**`trilha.json`**

```json
{
  "modulos": [{
    "id": "m1",
    "titulo": "Os três estados",
    "resultado": "Dizer em que estado um arquivo está olhando o git status.",
    "dia?": 1,
    "duracaoMin?": 30,
    "licoes?": [{
      "titulo": "Pro Git, 2.2: Gravando alterações",
      "fonte": "git-scm.com",
      "autor?": "Scott Chacon e Ben Straub",
      "url?": "https://git-scm.com/book/pt-br/v2/Fundamentos-do-Git-Gravando-Altera%C3%A7%C3%B5es-no-Reposit%C3%B3rio",
      "duracaoMin?": 20,
      "estimado?": true,
      "porque?": "É o livro oficial do Git, em português.",
      "pularSe?": "Você já usa git add e git commit todo dia.",
      "material?": "resumo-git"
    }],
    "praticaMd?": "Crie um repositório vazio e rode `git status` depois de cada passo.",
    "checkpointMd?": "Depois de `git add a.txt` e de editar `a.txt` de novo, o que o `git status` mostra?"
  }]
}
```

`material` é o `id` de um material de `assunto.json`: a lição abre esse material no app. Use `url` para fontes externas.

**`quizzes/<id>.json`**

```json
{
  "titulo": "Rodada 1",
  "modulo?": "m1",
  "questoes": [
    {
      "id": "ex-q1",
      "tipo": "multipla",
      "enunciadoMd": "Qual comando leva um arquivo modificado para a área de preparação?",
      "opcoes": ["`git commit`", "`git add`", "`git push`"],
      "correta": 1,
      "respostaMd": "`git add`",
      "explicacaoMd": "`git add` prepara; `git commit` grava o que já está preparado.",
      "revisar?": "m1",
      "tags?": ["git"]
    },
    {
      "id": "ex-q2",
      "tipo": "aberta",
      "enunciadoMd": "O que acontece aqui?\n\n```bash\necho oi > a.txt\ngit add a.txt\n```",
      "respostaMd": "A resposta esperada, curta.",
      "explicacaoMd": "Explicação em 1 linha.",
      "revisar?": "m1"
    }
  ]
}
```

- `tipo` é `"multipla"` ou `"aberta"`. Não há outros tipos: "ache o erro" e "o que retorna?" são `aberta` (ou `multipla`) com o código no `enunciadoMd`.
- Em `multipla`, `opcoes` (2 ou mais) e `correta` (índice começando em **0**) são obrigatórios. Não escreva "a)", "b)" nas opções: o app numera.
- Abertas são autoavaliadas: o Felipe vê `respostaMd` + `explicacaoMd` e clica "Acertei" ou "Errei".
- `revisar` é o `id` do módulo da trilha que cobre o assunto da questão (vira link no resumo do quiz).

**`flashcards.json`**

```json
{ "cartoes": [{ "id": "ex-fc-estados", "frente": "Os três estados de um arquivo no Git", "verso": "Modificado, preparado e commitado.", "modulo?": "m1", "tags?": [] }] }
```

`frente` e `verso` aceitam Markdown curto. `modulo` alimenta o filtro da tela de cartões.

**`desafios.json`**

```json
{
  "desafios": [{
    "id": "ex-d-historico",
    "titulo": "Histórico limpo",
    "dificuldade": "facil",
    "tempoMin?": 10,
    "enunciadoMd": "Faça 3 commits e mostre o histórico em uma linha por commit.",
    "exemplosMd?": "```bash\n$ git log --oneline\n```",
    "dicaMd?": "Procure a opção de formato curto do `git log`.",
    "solucaoMd?": "```bash\ngit log --oneline\n```",
    "arquivoLocal?": "C:\\Dev\\estudos\\conteudo\\<slug>\\treino\\arquivo.rb"
  }]
}
```

`dificuldade` é `"facil"`, `"medio"` ou `"dificil"` (sem acento). Arquivos de treino ficam em `conteudo/<slug>/treino/`, e `arquivoLocal` aponta para eles com o caminho do Windows (barras escapadas no JSON). O app não executa código: o Felipe resolve no editor e registra status, tempo e notas.

### Como ler o `progresso.json`

```json
{
  "versao": 1,
  "modulos":  { "m1": { "concluido": true, "concluidoEm": "2026-12-04" } },
  "quizzes":  { "rodada-1": { "tentativas": [{ "em": "2026-12-04T21:10:00",
                  "respostas": { "r1-q3": { "resposta": "texto ou opção", "acertou": false } } }] } },
  "revisao":  { "q:r1-q3":       { "etapa": 0, "proxima": "2026-12-05", "historico": [{ "em": "2026-12-04", "acertou": false }] },
                "c:fc-presence": { "etapa": 2, "proxima": "2026-12-11", "historico": [] } },
  "desafios": { "d-calculadora": { "status": "resolvido", "tempoMin": 12, "notasMd": "..." } }
}
```

- `quizzes.<id>.tentativas`: cada rodada completa. `resposta` é o que o Felipe escreveu (abertas) ou o texto da opção escolhida.
- `revisao`: chaves `q:<idQuestao>` e `c:<idCartao>`. **Erro** = qualquer item do `historico` com `"acertou": false`. Itens com muitos erros, ou `etapa` 0, são os pontos fracos.
- `etapa` vai de 0 a 4 e corresponde aos intervalos **1, 3, 7, 14, 30 dias**. `proxima` é a data em que o item vence (`<= hoje` = vencido).
- `desafios.<id>.status`: `a-fazer`, `tentando` ou `resolvido`; `tempoMin` é o tempo somado no cronômetro.
- Itens de progresso cujo id sumiu do conteúdo ficam no arquivo (histórico) e são ignorados pelo app.
- Datas no fuso de São Paulo, granularidade de dia.

**Regras da revisão espaçada** (erro em qualquer lugar sempre reagenda para amanhã; só a Revisão promove):

| Ação | Item fora da revisão | Item já na revisão |
|---|---|---|
| Quiz: errou | entra na etapa 0 (+1 dia) | volta para a etapa 0 |
| Quiz: acertou | nada | nada |
| Cartões: 1º estudo, "Errei" | entra na etapa 0 (+1 dia) | — |
| Cartões: 1º estudo, "Acertei" | entra na etapa 1 (+3 dias) | — |
| Cartões: estudo livre depois | — | só "Errei" mexe (volta para a etapa 0) |
| Revisão: acertou / errou | — | avança uma etapa (na última, +30 dias) / volta para a etapa 0 |

### Receitas

**(a) Criar um assunto novo**

1. Escolha um slug em kebab-case e confira que `conteudo/<slug>/` não existe.
2. Copie a estrutura de `conteudo/_exemplo/` (sem `progresso.json`) e reescreva cada arquivo para o assunto. Só `assunto.json` é obrigatório; comece pelo que o Felipe pediu.
3. Monte a trilha com um `resultado` concreto por módulo e um `checkpointMd` que prove o resultado. Fontes reais, com link conferido; estimativas marcadas.
4. Rode `docker compose exec app npm run validar <slug>` e corrija até 0 erros. O assunto aparece no Início sozinho.

**(b) Nova rodada de quiz a partir dos erros**

1. Leia `conteudo/<slug>/progresso.json`. Em `revisao`, separe as chaves com algum `"acertou": false` no `historico` (priorize as que estão na etapa 0 ou erraram mais de uma vez). Em `quizzes.*.tentativas`, veja também o que o Felipe respondeu nas erradas (`resposta`) para entender o equívoco.
2. Ache as questões e cartões originais pelos ids (`q:<id>` está em `quizzes/*.json`, `c:<id>` em `flashcards.json`).
3. Crie `quizzes/rodada-N.json` (N = próximo número) com questões **novas** sobre os mesmos conceitos, de ângulos diferentes. Ids novos e únicos (ex.: `r2-q1`); nunca reaproveite ids.
4. Não altere nem apague as rodadas anteriores. Valide.

**(c) Adicionar módulo ou material**

- Material: crie `materiais/NN-nome.md` e acrescente `{ "id", "titulo", "arquivo" }` em `assunto.json › materiais` (a ordem da lista é a ordem no app). Para ligar a uma lição, use `"material": "<id>"`. Links entre materiais podem usar o nome do arquivo (`[veja](02-estudo.md)`); o app converte.
- Módulo: acrescente ao fim de `trilha.json › modulos` com um id novo. Não renumere nem troque ids de módulos existentes (o progresso de concluído está ligado a eles).
- Valide.

**(d) Resumir onde o Felipe está**

Leia o `progresso.json` e o conteúdo e responda: módulos concluídos (e quando), percentual da trilha, última tentativa de cada quiz (acertos/total), itens vencidos hoje, pontos fracos (itens com mais erros no `historico`, agrupados por `revisar`/`modulo`/`tags`), desafios resolvidos e tempos versus `tempoMin`. Termine com a sugestão do próximo passo.

### Validação

```bash
docker compose exec app npm run validar            # todos os assuntos (inclusive _exemplo)
docker compose exec app npm run validar <slug>     # um assunto
```

Cada erro sai como `<slug>/<arquivo> › <caminho do campo>: <mensagem>`, e o comando termina com código 1 se houver erro. Os mesmos erros aparecem no app, em vermelho, no topo do assunto.

### Boas práticas pedagógicas (as que já usamos)

- **Resultado por módulo:** escreva o que o Felipe vai *conseguir fazer* ("prever a saída de…", "escolher entre… e justificar"), não o que vai "ver".
- **Checkpoint por módulo:** uma pergunta ou tarefa curta que prova o resultado.
- **Explicação em 1 linha** em cada questão: o porquê, direto. Detalhes vão para o material.
- **Recordação ativa:** prefira questões abertas e cartões (responder de memória antes de ver) a reler.
- **Erros voltam:** cada nova rodada parte do `progresso.json`.
- **Fontes verificadas com link:** documentação oficial primeiro. Nada de link inventado ou "de memória".
- **Marque estimativas:** duração não medida leva `"estimado": true`.
- **Não invente:** se não sabe (prazo, fonte, detalhe), deixe de fora ou diga que é uma lacuna.

### Desenvolvimento

- Stack: Node 24 (container), Express 5 + Vite (middleware, porta 3000, HMR), React 19, Tailwind 4, zod, chokidar (SSE para atualização ao vivo).
- `docker compose exec app npm test` (vitest), `npm run typecheck`, `npm run validar`.
- Código: `server/` (API, leitura do conteúdo, gravação atômica do progresso, eventos), `shared/` (esquemas zod e agendador de revisão, usados pelos dois lados), `src/` (telas), `scripts/validar.ts`.
