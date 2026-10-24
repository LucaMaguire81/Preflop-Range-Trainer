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
│   │   ├── parser.js           # notação de ranges
│   │   ├── constants.js
│   │   └── utils.js
│   ├── data/
│   │   ├── sample-ranges.js
│   │   └── exact-ranges.js     # 59 ranges da Divisão Cobre
│   ├── domain/
│   │   ├── scenarios.js
│   │   ├── table.js
│   │   ├── drill.js
│   │   ├── stats.js
│   │   └── weakness.js
│   ├── state/
│   │   └── store.js            # estado, persistência e agendamento
│   ├── ui/
│   │   ├── colors.js
│   │   ├── table.js
│   │   ├── drill.js
│   │   ├── stats.js
│   │   ├── weakness.js
│   │   ├── ranges.js
│   │   ├── image-import.js
│   │   ├── io.js
│   │   └── app.js              # eventos, tabs e init
│   └── dev/
│       └── autoreload.js       # reload automático em localhost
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

No VS Code:

- **Live Server**: clicar em *Go Live* (porta 5173).
- **Terminal > Run Task**: `Servir app (porta 5173)`.
- **F5**: `Abrir app no Chrome (localhost:5173)` (com a app já servida).

## Testes e verificação

```bash
npm test        # testes de regressão com jsdom
npm run check   # node --check em todos os ficheiros JS
```

`npm test` carrega `index.html`, resolve os `<script src>` através de
`tests/helpers/load-app.js` e verifica parser, sample data, DOM,
import/export, persistência e agendamento.

## Formato de import

Formato em blocos:

```text
### Nome do cenário | descrição opcional
Raise: AA, KK, QQ, AKs
Call: 77-99, AQs
```

Formato CSV:

```text
scenario,action,range
UTG RFI,Raise,"AA,KK,QQ,AKs"
```

A notação completa, regras de normalização e limitações estão em
[`docs/range-format.md`](docs/range-format.md).

## Git

O remote `origin` aponta para
`https://github.com/LucaMaguire81/Preflop-Range-Trainer.git`.

## Agentes do opencode

O projeto inclui agentes em `.opencode/agents/` para revisão de poker, QA,
parser de ranges e frontend. Para evitar conflitos, só um agente deve editar
`src/` de cada vez; o parser continua isolado em `src/core/parser.js`.
