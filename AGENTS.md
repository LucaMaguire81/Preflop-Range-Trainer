# AGENTS.md

Contexto para agentes e contribuidores que trabalhem neste repositório.

## Visão geral

Preflop Range Trainer: app de treino de poker pré-flop. É uma aplicação
vanilla HTML/CSS/JS organizada por camadas em `src/`, carregada por
`index.html` através de scripts clássicos ordenados. Não há build step nem
dependências de runtime.

## Comandos

```bash
npm install       # instala jsdom (test-only)
npm run dev       # http://localhost:5173 via python3 http.server
npm test          # node tests/regression.test.js
npm run check     # node --check em todos os ficheiros JS
npm run lint      # ESLint
npm run format:check  # Prettier
```

## Estrutura

- `index.html`: entry point e ordem dos scripts.
- `src/core/`: parser, normalização canónica, constantes e utilitários.
- `src/data/`: ranges de exemplo e ranges exatas.
- `src/domain/`: lógica de cenários, mesa, SRS/drill, estatísticas e weaknesses.
- `src/state/`: estado, persistência e agendamento.
- `src/ui/`: DOM, renderização, eventos, import por texto e grid builder.
- `src/dev/`: apenas ferramentas de desenvolvimento (auto-reload com `?dev=1`).
- `tests/`: testes de regressão e helper de carregamento.
- `docs/`: arquitetura e formato de ranges.

## Regras

- Não introduzir frameworks, bundler ou dependências no app.
- Manter scripts clássicos e a ordem definida em `index.html`. Não usar ES
  modules nem `fetch` para dados locais, porque a app tem de funcionar via
  `file://` e por HTTP.
- `buildScenarioRecord()` em `src/core/parser.js` é a fonte única de
  normalização de cenários; não duplicar essa lógica.
- A secção do parser está em `src/core/parser.js`, delimitada por
  `// ===== PARSER START =====` e `// ===== PARSER END =====`. Alterações de
  notação ficam nessa secção.
- Dados de ranges ficam em `src/data/`; não voltar a embutir ranges em
  `index.html`.
- Uma ação por mão. Mãos não listadas são `Fold`.
- Formatos públicos: blocos (`### Cenário | descrição` + `Ação: range`) e CSV
  (`scenario,action,range`). Não mudar sem atualizar a ajuda in-app, o sample e
  `docs/range-format.md`.
- Usar `escapeHtml` em dados introduzidos pelo utilizador; nunca `innerHTML`
  com dados não escapados.
- Só um agente deve editar `src/` de cada vez. Se houver trabalho paralelo,
  dividir por ficheiros não sobrepostos ou produzir apenas revisão.
- Testes temporários vão para `/tmp`; não adicionar test frameworks ao projeto.
- Não fazer commit/push sem pedido explícito.

## Agentes disponíveis

- `poker-reviewer`: revisão de domínio de poker, read-only.
- `qa-tester`: testes e regressões, read-only sobre a app.
- `range-parser`: parser em `src/core/parser.js` e notação de ranges.
- `ui-engineer`: HTML/CSS/JS de `src/ui/`, `src/styles/` e `index.html`.

## Testes

`tests/regression.test.js` usa jsdom, carrega os scripts referenciados por
`index.html` através de `tests/helpers/load-app.js` e cobre parser, import por
texto, grid builder, persistência/migração, corrupção e quota, SRS, Weakness
Hunter, acessibilidade, caching e carregamento.
