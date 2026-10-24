# Preflop Range Trainer

Aplicação web para treinar decisões de poker pré-flop. Reúne as 59 ranges da
Divisão Cobre, organizadas por RFI, vs RFI, vs 3-bet, vs 4-bet, limp e squeeze.
O drill apresenta a mesa com fichas e pot, e a página de estatísticas acompanha
a evolução. A aplicação está em fase **beta**.

## Stack

- HTML, CSS e JavaScript vanilla.
- Sem build step e sem dependências em runtime.
- Funciona via `file://` ou servido por HTTP.
- Scripts clássicos carregados por ordem; não usa ES modules nem `fetch` para
  dados locais, para preservar o suporte a `file://`.
- `jsdom` é usado apenas nos testes.

## Funcionalidades

- Drill com repetição espaçada (SRS), tamanho de sessão configurável e foco
  por cenário ou por mão falhada.
- Stats cumulativas e Weakness Hunter.
- Aba Ranges com a grelha 13×13.
- Aba Import com importação por texto (blocos ou CSV), modos “adicionar” e
  “substituir”, e criação/edição de ranges numa grelha 13×13.
- Persistência local de ranges e progresso em chaves separadas.
- Sem exportação de ficheiros, backup/restauro ou importação de imagens.

## Estrutura

```text
.
├── index.html                  # entry point: markup + ordem dos scripts
├── assets/
│   └── polarize-logo.png       # logótipo e favicon
├── src/
│   ├── styles/
│   │   └── app.css
│   ├── core/
│   │   ├── parser.js           # notação e normalização de cenários
│   │   ├── constants.js
│   │   └── utils.js
│   ├── data/
│   │   ├── sample-ranges.js
│   │   └── exact-ranges.js     # 59 ranges da Divisão Cobre
│   ├── domain/
│   │   ├── scenarios.js
│   │   ├── table.js
│   │   ├── drill.js            # SRS, pool e recordAnswer
│   │   ├── stats.js            # iterateProgress
│   │   └── weakness.js
│   ├── state/
│   │   └── store.js            # estado, persistência e migração
│   ├── ui/
│   │   ├── colors.js
│   │   ├── table.js
│   │   ├── drill.js
│   │   ├── stats.js
│   │   ├── weakness.js
│   │   ├── ranges.js
│   │   ├── range-builder.js    # grelha de criação/edição
│   │   ├── io.js               # import por texto, reset e clear
│   │   └── app.js              # tabs, eventos, render lazy e init
│   └── dev/
│       └── autoreload.js       # reload automático só com ?dev=1
├── tests/
│   ├── regression.test.js
│   └── helpers/
│       └── load-app.js
├── docs/
│   ├── architecture.md
│   └── range-format.md
├── scripts/
│   └── check-syntax.js
├── .opencode/                  # agentes especializados do opencode
├── .vscode/                    # tasks, launch, settings e extensões
├── package.json
├── AGENTS.md
└── README.md
```

A ordem dos scripts em `index.html` é intencional. Detalhes em
[`docs/architecture.md`](docs/architecture.md).

## Como correr

Requisitos: Node.js 18+ e Python 3 (ou a extensão Live Server).

```bash
npm install     # instala o jsdom (só para testes)
npm run dev     # serve em http://localhost:5173
```

Também podes abrir `index.html` diretamente no browser via `file://`.

O auto-reload de desenvolvimento só é carregado com `?dev=1`, por exemplo
`http://localhost:5173/?dev=1`.

No VS Code:

- **Live Server**: clicar em _Go Live_ (porta 5173).
- **Terminal > Run Task**: `Servir app (porta 5173)`.
- **F5**: `Abrir app no Chrome (localhost:5173)` (com a app já servida).

## Testes e verificação

```bash
npm test          # testes de regressão com jsdom
npm run check     # node --check em todos os ficheiros JS
npm run lint      # ESLint
npm run format:check
```

`npm test` carrega `index.html`, resolve os `<script src>` através de
`tests/helpers/load-app.js` e cobre parser, import por texto, grid builder,
persistência e migração, corrupção de dados, quota, SRS, Weakness Hunter,
acessibilidade, caching e carregamento.

O workflow em `.github/workflows/ci.yml` corre `npm ci`, `npm run check`,
`npm test`, `npm run lint` e `npm run format:check`.

## Importar e criar ranges

Formato em blocos:

```text
### Nome do cenário | descrição opcional
Hero: UTG
Spot: rfi
Opener: UTG
Aggressor: UTG
Raise: AA, KK, QQ, AKs
Call: 77-99, AQs
```

Formato CSV:

```text
scenario,action,range
UTG RFI,Raise,"AA,KK,QQ,AKs"
```

Na aba **Import** podes colar texto e escolher **Add to existing** ou
**Replace all**. Nomes duplicados pedem confirmação antes de sobrescrever.

A grelha de criação permite escolher nome, Hero, Spot e ação, pintar células
com clique/arrastar ou teclado (setas + Enter/Espaço) e guardar. Depois de
guardar, **Train now** abre o drill focado nesse cenário.

A notação completa, regras de normalização, metadados e limitações estão em
[`docs/range-format.md`](docs/range-format.md).

## Persistência

- Ranges e settings: `preflopRangeTrainer.scenarios.v1`.
- Progresso e agendamento: `preflopRangeTrainer.progress.v1`.
- O formato antigo `preflopRangeTrainer.v1` é migrado automaticamente.
- Dados corrompidos são preservados numa chave `.corrupt.<timestamp>` e nunca
  são substituídos silenciosamente pelas 59 ranges.

## Git

O remote `origin` aponta para
`https://github.com/LucaMaguire81/Preflop-Range-Trainer.git`.

## Agentes do opencode

O projeto inclui agentes em `.opencode/agents/` para revisão de poker, QA,
parser de ranges e frontend. Para evitar conflitos, só um agente deve editar
`src/` de cada vez; o parser continua isolado em `src/core/parser.js`.
