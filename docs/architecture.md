# Arquitetura

## Princípios

- Vanilla HTML/CSS/JS, sem build step e sem dependências em runtime.
- Compatível com `file://` e HTTP.
- Scripts clássicos carregados por ordem; não usar ES modules nem `fetch` para
  dados locais.
- Parser, domínio, estado e UI separados por responsabilidade.
- Dados de ranges em `src/data/`, fora da lógica.
- Cache explícito de metadata, índices de cenários e pool do drill, invalidado
  quando os cenários mudam.

## Camadas

| Camada      | Local         | Responsabilidade                                        |
| ----------- | ------------- | ------------------------------------------------------- |
| Entry point | `index.html`  | Markup, links de CSS e ordem dos scripts                |
| Core        | `src/core/`   | Parser, normalização canónica, constantes e utilitários |
| Data        | `src/data/`   | `SAMPLE_TEXT` e `EXACT_RANGES_TEXT`                     |
| Domain      | `src/domain/` | Cenários, mesa, SRS/drill, estatísticas e weaknesses    |
| State       | `src/state/`  | Estado mutável, persistência, migração e agendamento    |
| UI          | `src/ui/`     | Render, eventos, import por texto e grid builder        |
| Dev         | `src/dev/`    | Auto-reload opcional com `?dev=1`                       |
| Tests       | `tests/`      | Testes de regressão com jsdom                           |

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
src/state/store.js
src/domain/scenarios.js
src/domain/table.js
src/domain/stats.js
src/domain/weakness.js
src/domain/drill.js
src/ui/colors.js
src/ui/table.js
src/ui/stats.js
src/ui/weakness.js
src/ui/ranges.js
src/ui/drill.js
src/ui/range-builder.js
src/ui/io.js
src/ui/app.js
```

Regras práticas:

- Não mover código entre ficheiros sem verificar dependências de topo.
- Não criar declarações globais duplicadas.
- `src/state/store.js` é carregado antes das camadas de domínio que leem
  `state`.
- `src/ui/app.js` é carregado por último porque chama `init()`.
- `src/dev/autoreload.js` não é carregado por omissão; `loadDevAutoreload()`
  injeta-o apenas em localhost com `?dev=1`.

## Normalização de cenários

`buildScenarioRecord()` em `src/core/parser.js` é a fonte única para construir
o objeto canónico de cenário (`actions`, `handAction`, `inRange`,
`drillActions` e `mix`). É usado pelo parser, pela migração de estado e pelo
grid builder. Evita divergências entre import, restauro e edição.

## SRS e drill

- `recordAnswer()` em `src/domain/drill.js` atualiza `box`, `due`,
  `correct`, `wrong`, `streak` e `mistakes`.
- `selectSessionItems()` escolhe primeiro mãos vencidas/falhadas, depois novas,
  depois corretas com `due` futuro.
- `buildSessionQueue()` respeita `state.settings.sessionSize` (20/50/100/All).
- `getSrsCounts()` é a fonte única para o contador `due` da UI.

## Dados e persistência

`SAMPLE_TEXT` é ilustrativo. `EXACT_RANGES_TEXT` contém as 59 ranges da
Divisão Cobre. Ambos são constantes JS, não JSON, para evitar `fetch` e
preservar `file://`.

Chaves de `localStorage`:

- `preflopRangeTrainer.scenarios.v1`: cenários, settings, `rangeSet` e
  `initialized`.
- `preflopRangeTrainer.progress.v1`: progresso e agendamento.
- `preflopRangeTrainer.v1`: formato antigo, lido uma vez para migração.

O progresso é gravado com debounce de 250 ms e `flushProgressSave()` corre em
`pagehide`. Falhas de quota mostram aviso visível. Dados corrompidos são
preservados em `*.corrupt.<timestamp>`.

## Testes

`tests/regression.test.js` carrega `index.html` com jsdom. O helper
`tests/helpers/load-app.js` substitui cada `<script src="...">` pelo conteúdo
do ficheiro correspondente, mantendo a ordem. Como o auto-reload já não está
no `index.html`, os testes não o carregam.

## Compatibilidade

- Não usar `type="module"`.
- Não usar `import`/`export`.
- Não carregar dados com `fetch`/XHR local.
- Manter caminhos relativos a partir da raiz do projeto.
