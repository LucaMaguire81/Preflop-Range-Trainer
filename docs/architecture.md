# Arquitetura

## Princípios

- Vanilla HTML/CSS/JS, sem build step e sem dependências em runtime.
- Compatível com `file://` e HTTP.
- Scripts clássicos carregados por ordem; não usar ES modules nem `fetch` para
  dados locais.
- Parser, domínio, estado e UI separados por responsabilidade.
- Dados de ranges em `src/data/`, fora da lógica.

## Camadas

| Camada | Local | Responsabilidade |
|---|---|---|
| Entry point | `index.html` | Markup, links de CSS e ordem dos scripts |
| Core | `src/core/` | Parser, constantes e utilitários puros |
| Data | `src/data/` | `SAMPLE_TEXT` e `EXACT_RANGES_TEXT` |
| Domain | `src/domain/` | Cenários, mesa, drill, estatísticas e weaknesses |
| State | `src/state/` | Estado mutável, persistência e agendamento |
| UI | `src/ui/` | Renderização, eventos, import/export e imagem |
| Dev | `src/dev/` | Auto-reload apenas em localhost |
| Tests | `tests/` | Testes de regressão com jsdom |

## Ordem de carregamento

A ordem em `index.html` é intencional. Como os scripts são clássicos, partilham
o ambiente global e as declarações `let`/`const` ficam no ambiente lexical
global. Um ficheiro pode usar funções definidas noutro, desde que a chamada
aconteça depois de todos os scripts terem sido executados.

```text
src/core/parser.js
src/core/constants.js
src/core/utils.js
src/data/sample-ranges.js
src/data/exact-ranges.js
src/domain/scenarios.js
src/domain/table.js
src/domain/stats.js
src/domain/weakness.js
src/state/store.js
src/domain/drill.js
src/ui/colors.js
src/ui/table.js
src/ui/stats.js
src/ui/weakness.js
src/ui/ranges.js
src/ui/drill.js
src/ui/image-import.js
src/ui/io.js
src/ui/app.js
src/dev/autoreload.js
```

Regras práticas:

- Não mover código entre ficheiros sem verificar dependências de topo.
- Não criar declarações globais duplicadas.
- `src/ui/app.js` é carregado por último porque chama `init()`.
- `src/dev/autoreload.js` tem `data-dev`; os testes ignoram-no.

## Dados

`SAMPLE_TEXT` é ilustrativo e serve para o botão de carregar exemplo.
`EXACT_RANGES_TEXT` contém as 59 ranges da Divisão Cobre. Ambos são constantes
JS, não JSON, para evitar `fetch` e preservar `file://`.

## Testes

`tests/regression.test.js` carrega `index.html` com jsdom. O helper
`tests/helpers/load-app.js` substitui cada `<script src="...">` pelo conteúdo
do ficheiro correspondente, mantendo a ordem, e ignora scripts com `data-dev`.

## Compatibilidade

- Não usar `type="module"`.
- Não usar `import`/`export`.
- Não carregar dados com `fetch`/XHR local.
- Manter caminhos relativos a partir da raiz do projeto.
