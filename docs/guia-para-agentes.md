# Guia para agentes de IA

Este guia ensina um agente de IA (hoje, o Claude Code) a criar e adaptar conteúdo para o app. Leia inteiro antes de criar ou alterar conteúdo. As regras de ouro também estão no [`CLAUDE.md`](../CLAUDE.md), que o Claude Code carrega sozinho ao abrir o projeto.

## Regras de ouro

1. **Nunca edite, apague ou recrie `progresso.json`.** Ele é escrito só pelo app. Você só lê.
2. **Nunca apague nem recrie uma pasta de assunto**, e não rode `git checkout`/`git restore`/`git clean` em `conteudo/`. Isso apaga o histórico do usuário.
3. **Ids são estáveis.** Ao reescrever conteúdo, mantenha o `id` de tudo que já existe; o progresso é ligado pelo id. Para algo novo, use um id novo (nunca reutilize o id de outra coisa).
4. **Valide depois de escrever:** `docker compose exec app npm run validar <slug>` (o app precisa estar no ar; se não estiver, use `docker compose run --rm app npm run validar <slug>`). Corrija até dar `✔ <slug>: 0 erros`.
5. **Não invente fontes.** Todo link precisa ser real e conferido. Duração que você não mediu leva `"estimado": true`. Se não achou uma fonte oficial, diga isso no texto.

## Estrutura de pastas

```
conteudo/
  <slug>/                  # kebab-case, ex.: git-basico. Começando com "_" não aparece no Início.
    assunto.json           # ÚNICO obrigatório
    trilha.json            # opcional: módulos
    materiais/*.md         # opcional: textos; ordem e título vêm de assunto.json › materiais
    quizzes/<id>.json      # opcional: uma rodada por arquivo; <id> = nome do arquivo (ex.: rodada-2)
    flashcards.json        # opcional
    desafios.json          # opcional
    glossario.json         # opcional: termos destacados nos textos com card explicativo
    treino/                # opcional: arquivos de treino (ex.: desafios.rb) onde o usuário resolve
    progresso.json         # ESCRITO SÓ PELO APP
```

Seções ausentes somem do menu do assunto. A aba Revisão aparece quando há quiz ou cartões. Campos que terminam em `Md` aceitam Markdown (GFM: tabelas, listas, blocos de código com linguagem, como ` ```ruby `). O molde completo está em `conteudo/_exemplo/`: copie e adapte.

## Referência dos esquemas

Campos com `?` são opcionais. Todos os `id` são strings únicas dentro do assunto (questões são únicas entre **todos** os quizzes do assunto).

**`assunto.json`**

```json
{
  "titulo": "Exemplo: Git básico",
  "objetivo": "O que o usuário vai conseguir fazer ao final.",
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
- Abertas são autoavaliadas: o usuário vê `respostaMd` + `explicacaoMd` e clica "Acertei" ou "Errei".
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
    "arquivoLocal?": "C:\\Dev\\estudos\\conteudo\\<slug>\\treino\\arquivo.rb",
    "linguagem?": "ruby",
    "codigoInicial?": "def soma(a, b)\n  # seu código\nend\n",
    "testesCodigo?": "require \"minitest/autorun\"\nclass SomaTest < Minitest::Test\n  def test_basico\n    assert_equal 5, soma(2, 3)\n  end\nend\n"
  }]
}
```

`dificuldade` é `"facil"`, `"medio"` ou `"dificil"` (sem acento).
- **IDE integrada (opcional):** quando o desafio define `linguagem` (`"ruby"`, `"javascript"` ou `"typescript"`), `codigoInicial` e `testesCodigo`, o app exibe um editor CodeMirror 6 ao lado do enunciado e executa os testes no container (`Minitest::Test` em Ruby; `test("nome", () => { expect(...).toEqual(...) })` ou `assert` em JS/TS). O rascunho do código é salvo automaticamente em `progresso.json` (`desafios.<id>.codigo`).
- **Sem IDE:** deixe `linguagem`/`testesCodigo` de fora para desafios conceituais, de linha de comando ou resolvidos no editor local (`arquivoLocal`).

**`glossario.json`**

```json
{
  "termos": [{
    "id": "ex-g-staging",
    "termo": "área de preparação",
    "apelidos?": ["staging area", "index"],
    "categoria?": "Git",
    "definicaoMd": "Explicação curta e didática (1 a 3 frases)."
  }]
}
```

Todo termo (e seus `apelidos`) é destacado automaticamente nos textos Markdown (materiais, prática/checkpoint da trilha, enunciados/gabaritos do quiz e desafios): passar o mouse abre um card explicativo (clicar fixa; no celular, tocar abre o card). O cabeçalho do assunto também ganha um botão `Glossário (N)` com busca.

## Como ler o `progresso.json`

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

- `quizzes.<id>.tentativas`: cada rodada completa. `resposta` é o que o usuário escreveu (abertas) ou o texto da opção escolhida.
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

## Receitas

**(a) Criar um assunto novo**

1. Escolha um slug em kebab-case e confira que `conteudo/<slug>/` não existe.
2. Copie a estrutura de `conteudo/_exemplo/` (sem `progresso.json`) e reescreva cada arquivo para o assunto. Só `assunto.json` é obrigatório; comece pelo que o usuário pediu.
3. Monte a trilha com um `resultado` concreto por módulo e um `checkpointMd` que prove o resultado. Fontes reais, com link conferido; estimativas marcadas.
4. Rode `docker compose exec app npm run validar <slug>` e corrija até 0 erros. O assunto aparece no Início sozinho.

**(b) Nova rodada de quiz a partir dos erros**

1. Leia `conteudo/<slug>/progresso.json`. Em `revisao`, separe as chaves com algum `"acertou": false` no `historico` (priorize as que estão na etapa 0 ou erraram mais de uma vez). Em `quizzes.*.tentativas`, veja também o que o usuário respondeu nas erradas (`resposta`) para entender o equívoco.
2. Ache as questões e cartões originais pelos ids (`q:<id>` está em `quizzes/*.json`, `c:<id>` em `flashcards.json`).
3. Crie `quizzes/rodada-N.json` (N = próximo número) com questões **novas** sobre os mesmos conceitos, de ângulos diferentes. Ids novos e únicos (ex.: `r2-q1`); nunca reaproveite ids.
4. Não altere nem apague as rodadas anteriores. Valide.

**(c) Adicionar módulo ou material**

- Material: crie `materiais/NN-nome.md` e acrescente `{ "id", "titulo", "arquivo" }` em `assunto.json › materiais` (a ordem da lista é a ordem no app). Para ligar a uma lição, use `"material": "<id>"`. Links entre materiais podem usar o nome do arquivo (`[veja](02-estudo.md)`); o app converte.
- Módulo: acrescente ao fim de `trilha.json › modulos` com um id novo. Não renumere nem troque ids de módulos existentes (o progresso de concluído está ligado a eles).
- Valide.

**(d) Resumir onde o usuário está**

Leia o `progresso.json` e o conteúdo e responda: módulos concluídos (e quando), percentual da trilha, última tentativa de cada quiz (acertos/total), itens vencidos hoje, pontos fracos (itens com mais erros no `historico`, agrupados por `revisar`/`modulo`/`tags`), desafios resolvidos e tempos versus `tempoMin`. Termine com a sugestão do próximo passo.

## Validação

```bash
docker compose exec app npm run validar            # todos os assuntos (inclusive _exemplo)
docker compose exec app npm run validar <slug>     # um assunto
```

Cada erro sai como `<slug>/<arquivo> › <caminho do campo>: <mensagem>`, e o comando termina com código 1 se houver erro. Os mesmos erros aparecem no app, em vermelho, no topo do assunto.

## Boas práticas pedagógicas (as que já usamos)

- **Resultado por módulo:** escreva o que o usuário vai *conseguir fazer* ("prever a saída de…", "escolher entre… e justificar"), não o que vai "ver".
- **Checkpoint por módulo:** uma pergunta ou tarefa curta que prova o resultado.
- **Explicação em 1 linha** em cada questão: o porquê, direto. Detalhes vão para o material.
- **Recordação ativa:** prefira questões abertas e cartões (responder de memória antes de ver) a reler.
- **Erros voltam:** cada nova rodada parte do `progresso.json`.
- **Fontes verificadas com link:** documentação oficial primeiro. Nada de link inventado ou "de memória".
- **Marque estimativas:** duração não medida leva `"estimado": true`.
- **Não invente:** se não sabe (prazo, fonte, detalhe), deixe de fora ou diga que é uma lacuna.

