# AGENTS.md

Contexto para agentes e contribuidores que trabalhem neste repositório.

## Visão geral

Preflop Range Trainer: app de treino de poker pré-flop. É um único
`index.html` autocontido com HTML, CSS e JavaScript inline. Não há build step
nem dependências de runtime.

## Comandos

```bash
npm install       # instala jsdom (test-only)
npm run dev       # http://localhost:5173 via python3 http.server
npm test          # node tests/regression.test.js
node --check /tmp/extracted-script.js   # sintaxe do JS extraído
```

## Regras

- Manter tudo em `index.html`; não introduzir frameworks, bundler ou
  dependências no app.
- A app tem de funcionar tanto via `file://` como por HTTP.
- A secção do parser está delimitada por `// ===== PARSER START =====` e
  `// ===== PARSER END =====`. Alterações de notação ficam nessa secção.
- Uma ação por mão. Mãos não listadas são `Fold`.
- Formatos públicos: blocos (`### Cenário | descrição` + `Ação: range`) e CSV
  (`scenario,action,range`). Não mudar sem atualizar a ajuda in-app e o sample.
- Usar `escapeHtml` em dados introduzidos pelo utilizador; nunca `innerHTML`
  com dados não escapados.
- Só um agente deve editar `index.html` de cada vez.
- Testes temporários vão para `/tmp`; não adicionar test frameworks ao projeto.
- Não fazer commit/push sem pedido explícito.

## Agentes disponíveis

- `poker-reviewer`: revisão de domínio de poker, read-only.
- `qa-tester`: testes e regressões, read-only sobre a app.
- `range-parser`: parser e notação de ranges.
- `ui-engineer`: HTML/CSS/JS fora do parser.

## Testes

`tests/regression.test.js` usa jsdom, carrega `index.html` e cobre parser,
sample data, DOM smoke, import/export, persistência e agendamento.
