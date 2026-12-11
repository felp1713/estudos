# Estudos

App pessoal e visual de estudos. **Quem escreve o conteúdo é um agente de IA** (hoje, o [Claude Code](https://claude.com/claude-code)); **o app mostra esse conteúdo e registra o progresso** de quem estuda. O agente lê esse progresso e monta a próxima rodada focando nos erros.

> ⚠️ **Projeto pessoal, feito para uso próprio.** Ele roda só no meu computador, para um único usuário, e foi construído rápido para resolver um problema específico: estudar para entrevistas técnicas e assuntos novos. Por isso **não tem autenticação, não trata segurança e não tem cobertura de testes completa**. Ele não é um exemplo de como eu estruturaria um produto em produção. As [limitações](#limitações-e-como-evoluir) estão documentadas no fim, junto com o que eu faria para resolver cada uma.

![Trilha de um assunto, com módulos em linha do tempo](docs/imagens/trilha.png)

---

## Sumário

- [Proposta](#proposta)
- [Como funciona](#como-funciona)
- [Funcionalidades](#funcionalidades)
- [Como rodar](#como-rodar)
- [Como usar com um agente de IA](#como-usar-com-um-agente-de-ia)
- [Formato do conteúdo](#formato-do-conteúdo)
- [Arquitetura](#arquitetura)
- [Desenvolvimento](#desenvolvimento)
- [Limitações e como evoluir](#limitações-e-como-evoluir)

---

## Proposta

Estudando com a ajuda de IA, eu acabava com vários arquivos Markdown: trilha de estudos, resumos, quiz com gabarito, flashcards, agenda de revisão espaçada e desafios de código. Esses arquivos tinham dois problemas:

1. **Não eram visuais.** Ler um gabarito em Markdown não é praticar um quiz.
2. **O ciclo "errei → reforço" dependia de eu anotar os erros à mão.** E esse ciclo é justamente a parte que mais ajuda a fixar.

O app resolve isso com uma divisão simples:

- **O agente de IA** pesquisa fontes, monta a trilha e escreve o conteúdo em arquivos JSON e Markdown, num formato documentado.
- **O app** transforma esses arquivos em telas (trilha, materiais, quiz, cartões, desafios, revisão) e grava cada resposta num arquivo de progresso.
- **Na próxima conversa**, o agente lê o progresso e cria material novo sobre o que eu errei.

Serve para qualquer assunto. Um assunto novo nunca exige mudar código.

## Como funciona

```
                 escreve conteúdo (JSON + Markdown)
 ┌──────────────┐ ─────────────────────────────────▶ ┌───────────────────────┐
 │  Agente de IA │                                    │ conteudo/<assunto>/   │
 │ (Claude Code) │ ◀───────────────────────────────── │   assunto.json        │
 └──────────────┘   lê progresso.json para montar     │   trilha.json, ...    │
                    a próxima rodada                   │   progresso.json  ◀─┐ │
                                                       └───────────┬───────┼─┘
                                         lê e observa (ao vivo)    │       │ grava respostas
                                                                   ▼       │
                                                       ┌───────────────────┴───┐
                                                       │   App (navegador)     │
                                                       │   você estuda aqui    │
                                                       └───────────────────────┘
```

- O conteúdo fica em arquivos locais. O agente os edita diretamente, sem API nem banco.
- O servidor observa a pasta `conteudo/`: quando o agente salva um arquivo, a tela atualiza sozinha.
- `progresso.json` é escrito **só pelo app**. O agente apenas lê.

## Funcionalidades

| Tela | O que faz |
|---|---|
| **Início** | Lista os assuntos com o percentual da trilha e quantos itens vencem hoje |
| **Trilha** | Módulos em linha do tempo, cada um com resultado esperado, lições (com links e duração), prática e checkpoint. Marca o módulo como concluído |
| **Materiais** | Leitor de Markdown com índice lateral, tabelas e código colorido |
| **Quiz** | Uma questão por vez. Múltipla escolha é corrigida na hora; questões abertas são autoavaliadas (você vê a resposta esperada e marca se acertou). Guarda o histórico das tentativas |
| **Cartões** | Flashcards que viram com clique ou espaço, com atalhos de teclado e filtro por módulo |
| **Desafios** | Enunciado, cronômetro, status, notas, dica e solução. O código é resolvido no seu editor |
| **Revisão** | Revisão espaçada (1, 3, 7, 14 e 30 dias): o que vence hoje e uma agenda dos próximos 30 dias |

Também tem:
- **Tema claro e escuro**, que segue o sistema operacional.
- **Atualização ao vivo** quando o conteúdo muda no disco.
- **Validação do conteúdo.** Um arquivo com erro aparece como aviso vermelho (arquivo + campo + mensagem) e não derruba o app.
- **"Manter tela ativa"** (Screen Wake Lock API), para o screensaver ou o papel de parede animado não entrar em modo de inatividade enquanto você lê. Funciona no Chrome/Edge, com a aba visível.

### Telas

As telas abaixo mostram o assunto de exemplo `git-basico` com um pouco de progresso simulado.

| Início | Trilha (tema escuro) |
|---|---|
| ![Início com a lista de assuntos](docs/imagens/inicio.png) | ![Trilha no tema escuro](docs/imagens/trilha-escuro.png) |
| **Materiais** | **Quiz** |
| ![Leitor de Markdown com índice lateral](docs/imagens/material.png) | ![Questão de múltipla escolha](docs/imagens/quiz.png) |
| **Cartões** | **Desafios** |
| ![Flashcard virado](docs/imagens/cartoes.png) | ![Desafio com cronômetro e notas](docs/imagens/desafios.png) |

<details>
<summary><strong>Revisão espaçada</strong> (itens de hoje e agenda dos próximos 30 dias)</summary>

![Revisão espaçada com agenda](docs/imagens/revisao.png)

</details>

O repositório vem com dois assuntos:
- `git-basico`: uma trilha pequena de Git, que aparece no Início.
- `_exemplo`: o mesmo conteúdo, usado como molde. Assuntos com `_` no começo do nome ficam ocultos.

## Como rodar

**Pré-requisito:** [Docker](https://www.docker.com/) com Docker Compose. Não precisa de Node instalado: tudo roda no container.

```bash
git clone https://github.com/felp1713/estudos.git
cd estudos
docker compose up -d          # a primeira vez demora: monta a imagem e instala as dependências
```

Abra **http://localhost:3000**.

```bash
docker compose logs -f app    # acompanhar os logs
docker compose down           # parar
```

- **Porta ocupada?** Use outra: `PORTA=3100 docker compose up -d` (PowerShell: `$env:PORTA=3100; docker compose up -d`) e abra `http://localhost:3100`.
- **Mudou dependências no `package.json`?** Rode `docker compose up -d --build`.

### Acessar pelo celular (fora de casa)

O app não tem login, então ele **não** deve ser exposto na internet. Para abrir no celular, uso o [Tailscale](https://tailscale.com/), uma rede privada entre os meus aparelhos:

1. Instale o Tailscale no computador e no celular e entre com a mesma conta.
2. No celular, abra `http://<nome-do-pc>.<sua-tailnet>.ts.net:3000` (o nome aparece em `tailscale status`). O servidor já aceita endereços `.ts.net` e IPs do Tailscale.
3. Se não abrir, libere a porta no firewall do Windows **só para a faixa do Tailscale** (`100.64.0.0/10`). Com o WSL em modo `mirrored`, pode ser preciso liberar também no firewall do Hyper-V (`New-NetFirewallHyperVRule`).

O computador precisa estar ligado, sem suspender e com o Docker aberto.

## Como usar com um agente de IA

O fluxo atual usa o **Claude Code** aberto na pasta do projeto. Ao abrir, ele carrega o [`CLAUDE.md`](CLAUDE.md), que traz as regras e aponta para o [guia para agentes](docs/guia-para-agentes.md). Esse guia tem os esquemas, como ler o progresso e receitas passo a passo.

Exemplos de pedido:

| Você pede | O agente faz |
|---|---|
| "Quero estudar Kafka para uma entrevista daqui a uma semana" | Cria `conteudo/kafka/` com trilha, materiais, quiz e cartões, usando fontes reais com link |
| "Monta a próxima rodada de Kafka" | Lê o `progresso.json`, encontra os erros e cria `quizzes/rodada-2.json` com questões novas sobre esses conceitos |
| "Onde eu estou em Kafka?" | Resume módulos concluídos, acertos por rodada, pontos fracos e o próximo passo |
| "Adiciona um material sobre consumer groups" | Cria o `.md`, registra no `assunto.json` e liga à lição da trilha |

Depois de escrever, o agente roda `docker compose exec app npm run validar <assunto>` e só termina quando der zero erros.

Outros agentes também funcionam. O formato é só JSON + Markdown, e o guia é texto comum: basta o agente ler o `docs/guia-para-agentes.md`.

## Formato do conteúdo

```
conteudo/
  <assunto>/            # nome em kebab-case; começando com "_" não aparece no Início
    assunto.json        # único obrigatório: título, objetivo, lista de materiais
    trilha.json         # módulos com resultado, lições, prática e checkpoint
    materiais/*.md      # textos de estudo
    quizzes/<id>.json   # uma rodada por arquivo (questões múltipla escolha ou abertas)
    flashcards.json
    desafios.json
    treino/             # arquivos onde você resolve os desafios
    progresso.json      # escrito só pelo app
```

Seções ausentes somem do menu. Os campos que terminam em `Md` aceitam Markdown. A referência completa de cada esquema está no [guia para agentes](docs/guia-para-agentes.md#referência-dos-esquemas).

**Conteúdo pessoal não vai para o git.** O `.gitignore` ignora tudo em `conteudo/`, exceto os dois assuntos de exemplo, e ignora todo `progresso.json`. Os seus assuntos e o seu histórico ficam só na sua máquina.

## Arquitetura

- **Um container Node 24.** O Express serve a API e o front React, com Vite em *middleware mode*, numa única porta (3000) e com HMR.
- **`shared/`**: esquemas zod do conteúdo e do progresso, e o agendador de revisão espaçada (funções puras). São usados pelo servidor e pelo cliente.
- **`server/`**: leitura e validação das pastas de assunto, gravação **atômica** do progresso (escreve num arquivo temporário e renomeia), e um watcher (chokidar) que avisa o navegador via **Server-Sent Events**.
- **`src/`**: telas em React 19 + Tailwind CSS 4, react-router e react-markdown.
- **`scripts/validar.ts`**: CLI de validação usada pelo agente.

| Rota | Função |
|---|---|
| `GET /api/assuntos` | lista com resumo e contagem de erros de validação |
| `GET /api/assuntos/:slug` | conteúdo completo + progresso + erros |
| `GET /api/assuntos/:slug/materiais/:id` | Markdown bruto de um material |
| `PUT /api/assuntos/:slug/progresso` | grava o progresso inteiro (409 se o arquivo atual estiver corrompido, para não sobrescrever o histórico) |
| `GET /api/eventos` | SSE: avisa qual assunto mudou no disco |

Algumas proteções que existem mesmo sem "segurança" (são para não perder dados, não contra ataques):
- `progresso.json` corrompido **bloqueia a gravação** em vez de ser sobrescrito.
- Um arquivo salvo pela metade pelo agente mostra erro e se recupera quando é corrigido.
- Itens renomeados não quebram a revisão: o histórico antigo fica no arquivo e é ignorado.
- Datas seguem o fuso local, então o dia não vira às 21h por causa do UTC.

## Desenvolvimento

```bash
docker compose exec app npm test            # vitest
docker compose exec app npm run typecheck   # tsc --noEmit
docker compose exec app npm run validar     # valida todos os assuntos
```

Com o app parado, troque `exec` por `run --rm`.

Os testes cobrem as partes onde um erro custa caro: o agendador de revisão (uma regra por teste), os esquemas, a leitura do conteúdo, a gravação do progresso, os eventos e a sincronização do progresso no cliente. **As telas não têm testes automatizados**; foram verificadas manualmente no navegador.

## Limitações e como evoluir

O app foi feito para uma pessoa, uma máquina e um uso específico. Se um dia ele precisar crescer, estes são os pontos e o caminho que eu seguiria:

| Limitação | Consequência | Como resolver |
|---|---|---|
| **Sem servidor: tudo fica salvo localmente** em arquivos | O conteúdo e o progresso existem só numa máquina. Não há sincronização entre dispositivos nem backup automático (como o conteúdo pessoal é ignorado pelo git, o backup é manual) | Banco de dados (PostgreSQL, ou SQLite para continuar simples) atrás de uma API hospedada. Enquanto isso, um repositório privado só para `conteudo/` serviria de backup |
| **Sem login nem usuários** | Não dá para separar conteúdo e progresso por pessoa. Qualquer um com acesso à porta vê e altera tudo | Autenticação (OAuth com GitHub/Google ou e-mail + senha), tabelas de usuário com conteúdo e progresso por conta, e autorização por recurso |
| **Sem segurança** | Sem validação de origem, sem limite de requisições, sem proteção de rede. É aceitável só porque roda em `localhost` para um único usuário | HTTPS, CORS restrito, rate limiting, sanitização do Markdown renderizado e cabeçalhos de segurança antes de expor em rede |
| **Testes cobrem o núcleo, não todos os fluxos** | Mudanças nas telas podem quebrar algo que funcionava sem nenhum teste avisar, e a chance de bugs cresce a cada evolução | Testes de componente (Testing Library) e testes de ponta a ponta (Playwright) para os fluxos principais (quiz, cartões, revisão), rodando em CI no GitHub Actions |
| **O agente escreve direto nos arquivos** | Depende de o agente seguir o guia. Um erro de formato só aparece na validação | Uma API ou servidor MCP para criar conteúdo, validando antes de gravar |
| **Sem proteção contra erro de renderização** | Um erro inesperado numa tela pode deixar a página em branco | *Error boundaries* no React, com mensagem e opção de voltar |
| **Pequenos ajustes conhecidos** | O cronômetro do desafio perde o tempo se a aba for fechada rodando; as notas só salvam ao sair do campo; o "hoje" não vira à meia-noite com o app parado na tela | Persistir o cronômetro a cada intervalo, salvar as notas com *debounce* e recalcular a data num timer |
| **App não executa código** | Os desafios são resolvidos no editor; o app só registra status e tempo | Rodar os testes do desafio num container isolado e mostrar o resultado na tela |

