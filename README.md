# Preflop Range Trainer

Aplicação web para treinar decisões de poker pré-flop. Reúne as 59 ranges da
Divisão Cobre, organizadas por RFI, vs RFI, vs 3-bet, vs 4-bet, limp e squeeze.
O drill apresenta a mesa com fichas e pot, e a página de estatísticas acompanha
a evolução. A aplicação está em fase **beta**.

## Stack

- HTML, CSS e JavaScript vanilla num único ficheiro (`index.html`).
- Sem build step e sem dependências em runtime.
- Funciona via `file://` ou servido por HTTP.
- `jsdom` é usado apenas nos testes.

## Estrutura

```
.
├── index.html              # app completa (HTML + CSS + JS inline)
├── polarize-logo.png       # logótipo usado no cabeçalho e favicon
├── tests/
│   └── regression.test.js  # testes de regressão com jsdom
├── .opencode/              # agentes especializados do opencode
│   └── agents/
│       ├── poker-reviewer.md
│       ├── qa-tester.md
│       ├── range-parser.md
│       └── ui-engineer.md
├── .vscode/                # tasks, launch, settings e extensões recomendadas
├── package.json            # scripts e dependência de teste
└── AGENTS.md               # contexto e regras para agentes/contribuidores
```

## Como correr

Requisitos: Node.js 18+ e Python 3 (ou a extensão Live Server).

```bash
npm install     # instala o jsdom (só para testes)
npm run dev     # serve em http://localhost:5173
```

No VS Code também podes usar:

- **Live Server**: clicar em *Go Live* (porta 5173).
- **Terminal > Run Task**: `Servir app (porta 5173)`.
- **F5**: `Abrir app no Chrome (localhost:5173)` (com a app já servida).

## Testes

```bash
npm test
```

Equivalente a `node tests/regression.test.js`, que carrega o `index.html` em
jsdom e verifica parser, sample data, DOM, import/export e persistência.

## Formato de import

Formato em blocos:

```
### Nome do cenário | descrição opcional
Raise: AA, KK, QQ, AKs
Call: 77-99, AQs
```

Formato CSV:

```
scenario,action,range
UTG RFI,Raise,"AA,KK,QQ,AKs"
```

Notas:

- Notação suportada: `AA`, `TT+`, `77-JJ`, `AKs`, `AKo`, `AK`, `A2s+`, `KTs+`,
  `ATo+`, `A5s-A2s`, `KQo-KTo`, `T9s-54s` e listas separadas por vírgulas.
- As ações de um cenário têm de ser disjuntas.
- Mãos não listadas são implicitamente `Fold`.
- Nomes de ação são normalizados (`3-Bet`, `3bet` e `3 Bet` são iguais).

## Git

O remote `origin` aponta para
`https://github.com/LucaMaguire81/Preflop-Range-Trainer.git`.

## Agentes do opencode

O projeto inclui agentes em `.opencode/agents/` para revisão de poker, QA,
parser de ranges e frontend. Só um agente deve editar `index.html` de cada vez.
