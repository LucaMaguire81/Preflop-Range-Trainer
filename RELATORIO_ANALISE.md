# Relatório de Análise — Preflop Range Trainer

Data: 2026-10-24
Âmbito: análise consolidada por 5 especialistas, em modo só de leitura.
Baseline verificado: `npm test` = 20/20 PASS; `npm run check` = Syntax OK.

---

## 1. Resumo executivo

O projeto está funcional, leve e bem acima da média em separação parser/dados e higiene de XSS. A refatoração para `src/` melhorou a organização, mas a aplicação ainda tem uma falha grave de produto: import/export e importação por imagem existem no código mas não têm UI, e `clearEverything()` rebenta. A repetição espaçada está implementada mas não governa o drill; `pickQuestion()` é código morto e cada sessão é o pool inteiro. A persistência grava todo o estado a cada resposta e falha silenciosamente em caso de quota ou dados corrompidos. A suite de 20 testes passa, mas não cobre import/export, persistência real, SRS, `vs_4bet` nem mixes. As três prioridades são: (1) resolver import/export e perda de dados; (2) ligar o SRS ao drill e corrigir a avaliação de `vs_4bet`; (3) tornar a persistência robusta e alinhar testes/documentação. Acessibilidade e data quality vêm logo a seguir.

---

## 2. Tabela de notas

| Agente | Nota | Justificação |
|---|---:|---|
| Arquiteto de Software Sénior | 5/10 | A intenção de camadas é clara, mas globais mutáveis, domínio a ler estado de UI, scheduling morto e normalização quadruplicada impedem fronteiras reais. |
| Engenheiro de QA e Segurança | 5/10 | Parser e XSS são sólidos, mas import/export está ausente da UI, `clearEverything` falha, o export de mixes corrompe dados e os testes não cobrem o que o README declara. |
| Designer de UX/UI e Acessibilidade | 6/10 | O fluxo de treino e a identidade visual estão bem resolvidos, mas a falta de import/export, feedback textual e acessibilidade da grelha/mesa limitam o uso real. |
| Coach de Poker Profissional | 6/10 | A base técnica e o parser são bons, mas o erro de avaliação em `vs_4bet`, a ausência de disclaimer/stack depth e a fila que ignora o SRS reduzem a fiabilidade pedagógica. |
| Engenheiro de Performance e DevOps | 6/10 | App vanilla muito leve, mas persistência síncrona, renders desperdiçados, código morto carregado e ausência de CI/lint/deploy são riscos reais. |

---

## 3. Pontos fortes do projeto

1. **Parser robusto e isolado.** `src/core/parser.js` cobre notação complexa, rejeita sobreposições e pesos inválidos e produz erros acionáveis.
2. **Dados separados da lógica.** `src/data/sample-ranges.js` e `src/data/exact-ranges.js` mantêm as ranges fora do HTML e funcionam via `file://` sem `fetch`.
3. **Pegada excecional.** Aproximadamente 29 KB gzip de JS e 5 KB de CSS, sem dependências de runtime; arranque e testes rápidos.
4. **Higiene de XSS e dependências.** Uso consistente de `escapeHtml`/`textContent`; sem segredos e sem dependências de runtime.
5. **Fluxo de drill claro.** Estados vazio → start → pergunta → resposta → next → sessão completa estão separados e compreensíveis.
6. **Mesa e regressões de domínio.** `buildTableState` cobre seis lugares, blinds, dealer, pot e warnings; há testes concretos de action order “wrapped”.
7. **Documentação e configuração de base.** `README`, `AGENTS`, `docs/`, `.editorconfig`, lockfile, tasks de VS Code e script de sintaxe.

---

## 4. Achados por agente

### 4.1 Arquiteto de Software Sénior

#### Crítico

- **O agendamento espaçado existe, mas não governa o drill.**
  Evidência: `src/domain/drill.js:86-95` constrói a fila com `getPool()` baralhado; `src/domain/drill.js:97-128` define `pickQuestion()` com `due`/`mistakes`, mas não há chamadas; `src/ui/drill.js:76-92` atualiza `box`/`due` e `src/ui/drill.js:278-296` usa `due` apenas no texto.
  Problema: a sessão pergunta todas as mãos elegíveis uma vez, ignorando o SRS. O contador “due” é enganador e o código de seleção é morto.
  Recomendação: criar um único módulo de seleção usado pela fila e pela UI; remover `pickQuestion` ou torná-lo a fonte única; testar que uma mão errada/vencida é escolhida antes de uma correta com `due` futuro.

- **Estado global mutável sem API; domínio e UI partilham as mesmas variáveis.**
  Evidência: `src/state/store.js:3-20` declara `state`, `session`, `current`, `answered`, `lastKey`, `mistakes`, `sessionQueue`, `sessionIndex`, `drillFocus` e referências DOM; o domínio lê/muta esses globais em `src/domain/drill.js:4-5`, `:102-109` e `:126`; a UI substitui estado em `src/ui/io.js:142` e `src/ui/app.js:59`.
  Problema: `store.js` é um saco de globais, não uma store. Não há encapsulamento nem testabilidade sem jsdom.
  Recomendação: expor uma API explícita (`getState`, `setScenarios`, `recordAnswer`, sessão de drill); mover estado de sessão para um controlador e referências DOM para `ui/app.js`.

#### Alto

- **Import/export e image builder são código morto na aplicação atual.**
  Evidência: `index.html` só tem tabs Drill, Stats, Weakness e Ranges; não existem `#importText`, `#importStatus`, `#imageGrid` nem `#imagePreview`. `src/state/store.js:16-17` declara `importText`/`importStatus` sem atribuição; `src/ui/io.js:35-36` usaria `importText.value`; `src/ui/image-import.js:73-75` sai se `#imageGrid` não existir.
  Problema: cerca de 500 linhas sem entrada de UI; `handleImport`, `restoreBackup`, `rangesToText`, `download` e `clearEverything` não têm wiring. README e docs anunciam funcionalidades inexistentes.
  Recomendação: decidir explicitamente entre restaurar a UI ou remover os módulos; adicionar teste de existência/wiring.

- **A ordem dos scripts não corresponde ao grafo real de dependências.**
  Evidência: `index.html:204-207` carrega `stats.js`, `weakness.js`, `state/store.js` e só depois `drill.js`; `src/domain/stats.js:17` e `src/domain/weakness.js:42` acedem a `state`, declarado em `src/state/store.js:3`.
  Problema: funciona apenas porque as funções são chamadas depois de todos os scripts avaliados; a ordem é frágil e não é verificada.
  Recomendação: alinhar a ordem com as dependências reais ou passar `state` explicitamente; adicionar teste de carregamento por camada.

- **Normalização de cenários duplicada em quatro locais.**
  Evidência: `src/core/parser.js:373-480` (`buildScenarios`), `src/state/store.js:63-165` (`normalizeLoadedState`) e `src/ui/image-import.js:3-42` (`rebuildScenario`); validação de settings repetida em `store.js:43-45`, `:161-163` e `ui/app.js:65-67`.
  Problema: três pipelines para o mesmo objeto de cenário, com regras divergentes (ex.: `mix`); qualquer mudança exige lembrar-se de vários sítios.
  Recomendação: extrair um único `normalizeScenario`/`buildScenario` para core/domínio e deixar store/UI com envelope e apresentação.

- **`saveState` serializa todas as ranges em cada resposta.**
  Evidência: `src/state/store.js:55-60` faz `JSON.stringify(state)` para uma chave; `src/ui/drill.js:93` chama `saveState()` em cada resposta.
  Problema: o estado inclui 59 cenários completos; cada clique serializa tudo de forma síncrona e a escrita cresce com o uso.
  Recomendação: separar chaves de `ranges` e `progress`, gravar progresso por resposta e ranges só em import/reset; aplicar debounce e tratar quota.

- **Regras de negócio na UI e apresentação no domínio.**
  Evidência: `src/ui/drill.js:68-92` atualiza `box`, `due`, `correct`, `wrong`, `streak` e erros; `src/domain/scenarios.js:41-79` constrói strings como `'Open 2.5bb'` e `potNote`.
  Problema: o scheduler está no handler de UI e o domínio produz texto de apresentação; nenhum dos dois é testável isoladamente.
  Recomendação: mover `recordAnswer` para domínio/state e limitar `ui/drill.js` a eventos/render; manter valores numéricos no domínio.

- **Estatísticas e weaknesses duplicam a agregação de progresso com semânticas diferentes.**
  Evidência: `src/domain/stats.js:17-32` e `src/domain/weakness.js:42-57` repetem parsing de `lastIndexOf('::')`, validação e sanitização; `stats.js:29-32` usa `seen` com fallback, `weakness.js:54-56` usa sempre `correct + wrong`.
  Problema: as duas análises podem discordar quando `seen` diverge; correções têm de ser feitas duas vezes.
  Recomendação: criar um iterador comum `iterateProgress()` e uma política única para `seen`.

- **Os testes não cobrem o que a documentação diz que cobrem.**
  Evidência: `README.md:90-99` promete import/export, persistência e agendamento; a suite tem 20 casos, mas só um testa export TXT (`tests/regression.test.js:506`), sem import, reload, `due`/`box` ou `pickQuestion`.
  Problema: as áreas mais frágeis não têm rede de segurança; quase todos os testes usam `window.eval` sobre globais internos.
  Recomendação: adicionar testes de reload, import/CSV, agendamento e export; extrair funções puras para testar sem jsdom.

#### Médio

- **`normalizeLoadedState` tem ~100 linhas e muta a entrada.**
  Evidência: `src/state/store.js:63-165`; muta `sc.name` (`:69`) e substitui `data.scenarios` (`:157`).
  Problema: migração, validação e construção no mesmo local, com efeitos colaterais.
  Recomendação: dividir em `normalizeEnvelope`, `normalizeScenario` e `normalizeSettings`, devolvendo novos objetos.

- **Funções demasiado grandes e com baixa coesão.**
  Evidência: `src/ui/image-import.js:281-368` (`addImageRange`, ~88 linhas) e `:144-235` (`detectHandsFromImage`, ~92 linhas); `src/state/store.js:63-165` (~102 linhas).
  Problema: merge, validação, canvas e decisão de mãos no mesmo bloco.
  Recomendação: extrair `mergeIncomingActions`, `validateImageMeta`, `sampleGridColors` e `classifyCells`.

- **Não há análise estática; `npm run check` só valida sintaxe.**
  Evidência: `package.json:8-12`; `scripts/check-syntax.js:29` executa apenas `node --check`.
  Problema: variáveis não usadas, globais não declarados e código morto passam despercebidos.
  Recomendação: ESLint com `no-unused-vars`, `no-undef`, `no-redeclare` e `no-unreachable`.

- **Mostrar/esconder painéis do drill está repetido e disperso.**
  Evidência: `src/ui/drill.js:138-158`, `:160-192`, `:194-217` repetem `getElementById` e `style.display`.
  Problema: adicionar um estado novo obriga a alterar várias funções.
  Recomendação: `setDrillView('empty'|'start'|'question'|'complete')`.

- **`getAvailableActions` ignora o cenário e devolve sempre quatro categorias.**
  Evidência: `src/domain/scenarios.js:143-145` devolve `ACTION_ORDER.slice()`; a UI compensa com exceção para Call em RFI (`src/ui/drill.js:39-42`).
  Problema: o domínio não modela as ações reais; a UI conhece regras de negócio.
  Recomendação: derivar categorias das ações do cenário mais `Fold`.

- **O domínio da mesa é não determinístico.**
  Evidência: `src/domain/table.js:3-12` baralha nomes; `:176-179` e `:215-217` escolhem caller aleatoriamente.
  Problema: a mesma entrada produz mesas diferentes e esconde metadados incompletos.
  Recomendação: manter aleatoriedade na UI e tornar `buildTableState` determinística; emitir warning se faltar caller.

#### Baixo

- **`getPool`/`priorRangeForScenario` recomputam varrimentos e conjuntos.**
  Evidência: `src/domain/drill.js:36-39`, `:41-59`, `:61-66` e `:68-83`.
  Problema: complexidade próxima de O(nº cenários²), recalculada sem cache.
  Recomendação: indexar por `spot`/`hero`/`opener` e memoizar por versão de `state.scenarios`.

- **Mensagem de erro do CSV contradiz a implementação.**
  Evidência: `src/core/parser.js:353-366`: 2 colunas lançam erro específico, mas a mensagem genérica diz “expected 2 to 4 CSV columns”.
  Problema: induz o utilizador em erro.
  Recomendação: corrigir para “expected 3 or 4 CSV columns” e alinhar docs.

---

### 4.2 Engenheiro de QA e Segurança

Resultados: `npm test` 20/20 PASS; `npm run check` PASS; parser, sample, DOM smoke, XSS e segredos PASS; import/export FAIL; persistência e agendamento PARCIAIS.

#### Crítico

- **Import/export e importação por imagem não existem na UI; o código falha se chamado.**
  Evidência: `index.html` sem `<textarea>`/botões de import/export; `src/ui/io.js:36` usa `importText.value`, mas `importText` nunca é atribuído em `src/ui/app.js:143-190`; `src/ui/image-import.js` referencia IDs inexistentes.
  Problema: funcionalidades documentadas são inacessíveis; `handleImport()` lança `TypeError` em jsdom.
  Recomendação: restaurar markup/wiring ou remover código morto; testar import e exports via DOM.

#### Alto

- **`clearEverything()` lança `TypeError` e deixa a UI inconsistente.**
  Evidência: `src/ui/io.js:140-150`; `importText.value = ''` na linha 145 com `importText` `undefined`.
  Problema: o estado em memória já foi substituído antes do erro; `saveState`, `refreshAll` e `newSession` não correm.
  Recomendação: guardar `if (importText) ...` e só mutar estado depois das validações; adicionar teste com `confirm` stubado.

- **Export JSON não existe e o export TXT não tem chamador.**
  Evidência: `grep JSON.stringify` só encontra `src/state/store.js:57`; `rangesToText` (`src/ui/io.js:65`) e `download` (`:109`) não são chamados.
  Problema: o requisito “TXT and JSON export” não é cumprido; o teste de export TXT não exercita download.
  Recomendação: implementar export JSON e ligar ambos a botões; testar `Blob`/`URL`.

- **Export TXT de mixes com pesos iguais não faz round-trip.**
  Evidência: `src/ui/io.js:99` arredonda cada peso; `src/core/parser.js:320` exige soma 100 ± 0.001.
  Problema: `33.3/33.3/33.4` exporta `33/33/33` e o parser rejeita com “Mix weights must add up to 100”.
  Recomendação: distribuir o resto do arredondamento ou exportar com precisão suficiente; testar mixes de 2, 3, 6 e 7 vias.

- **A cobertura de testes não corresponde ao README.**
  Evidência: `README.md:99` promete parser, sample, DOM, import/export, persistência e agendamento; `tests/regression.test.js:60-547` não testa `handleImport`, download, export JSON, reload, `box`/`due`, `includeFold` nem `clearEverything`.
  Problema: a suite verde não deteta os bugs acima.
  Recomendação: adicionar testes de import válido/inválido com estado prévio, clear-all, exports, reload e SRS.

- **“Clear all” não é durável: ao recarregar, as 59 ranges voltam.**
  Evidência: `src/ui/app.js:163` recarrega `EXACT_RANGES_TEXT` quando `!names.length`; `state.initialized=true` não impede.
  Problema: um estado explicitamente vazio é interpretado como nunca inicializado.
  Recomendação: distinguir “nunca inicializado” de “explicitamente vazio” com flag/`rangeSet`.

#### Médio

- **Cenário chamado `__proto__` é silenciosamente descartado.**
  Evidência: `src/core/parser.js:476` e `src/state/store.js:155` usam `scenarios[name] = out`; `parseInput("### __proto__...")` perde o cenário.
  Problema: perda silenciosa de dados, não poluição de protótipo.
  Recomendação: `Object.create(null)`/`Map` ou rejeitar nomes reservados.

- **Teclado só responde a 1–4, não a 1–9.**
  Evidência: `src/ui/app.js:124` usa `/^[1-4]$/`; `ACTION_ORDER` tem quatro categorias.
  Problema: o requisito “keyboard 1–9” não é cumprido e futuras ações não são suportadas.
  Recomendação: derivar o limite de `ACTION_ORDER.length`.

- **O agendamento (`box`/`due`) não escolhe perguntas.**
  Evidência: `src/domain/drill.js:97` define `pickQuestion`, nunca chamado; `buildSessionQueue` (`:86`) baralha todo o pool.
  Problema: mãos com `due` futuro voltam na sessão seguinte.
  Recomendação: usar `pickQuestion` ou remover o SRS e documentar o modelo.

- **`localStorage` corrompido provoca perda silenciosa de progresso.**
  Evidência: `src/state/store.js:36-53` devolve `null` em qualquer erro; `src/ui/app.js:143-190` trata como primeira execução.
  Problema: JSON inválido faz recarregar as 59 charts sem aviso.
  Recomendação: preservar o valor bruto, avisar e oferecer backup; validar `mix`/`progress`.

- **Import com BOM UTF-8 falha.**
  Evidência: `src/core/parser.js:487-493` não remove `\uFEFF`; `\uFEFF### Test` não corresponde aos regex de bloco/CSV.
  Problema: ficheiros de Windows/Excel são rejeitados.
  Recomendação: `String(text).replace(/^\uFEFF/, '')`; testar bloco e CSV.

#### Baixo

- **Delimitadores do TXT não são escapados.**
  Evidência: `src/ui/io.js:65-107` usa `|`, `:` e `/`; o parser divide por esses caracteres (`parser.js:243`, `:283`, `:290`).
  Problema: nomes/ações com esses caracteres não fazem round-trip.
  Recomendação: validar/rejeitar ou documentar escaping.

- **Pesos de mix muito pequenos são exportados como `0`.**
  Evidência: `src/ui/io.js:99`; `parser.js:314` rejeita `weight <= 0`.
  Problema: mixes válidos tornam-se inválidos após export.
  Recomendação: precisão decimal ou mínimo de 1% com redistribuição.

- **Cabeçalho `### ` vazio é tratado como comentário.**
  Evidência: `src/core/parser.js:241` exige conteúdo; `:258` ignora linhas `#`.
  Problema: cabeçalho mal formado associa ações ao cenário anterior.
  Recomendação: detetar `^###\s*$` e lançar erro.

- **Falha de quota/`localStorage` é silenciosa.**
  Evidência: `src/state/store.js:55-60`; `catch` vazio.
  Problema: o utilizador continua a treinar sem saber que não está a guardar.
  Recomendação: estado “não guardado” visível e retry/aviso.

- **`restoreBackup` e image import são código morto.**
  Evidência: `src/ui/app.js:44` não é referenciado em `wireEvents`; `src/ui/image-import.js` usa IDs inexistentes.
  Problema: superfície de manutenção e falhas se chamados.
  Recomendação: remover ou religar à UI; testar integração.

---

### 4.3 Designer de UX/UI e Acessibilidade

#### Crítico

- **A aba Import/Export não existe na interface.**
  Evidência: `index.html:16-21` lista só Drill, Stats, Weakness Hunter e Ranges; `index.html:24-178` não tem `#tab-import`, textarea, file picker nem export. `src/ui/io.js:3-151` existe mas não tem wiring.
  Problema: o utilizador não consegue importar, exportar, carregar sample, limpar tudo ou restaurar backup; `importText` indefinido rebentaria.
  Recomendação: restaurar uma aba Import real com textarea, file input, sample, replace, export TXT/JSON, reset/clear, ajuda e estados de erro; adicionar testes DOM.

#### Alto

- **Mensagens de estado e erro são silenciosamente descartadas.**
  Evidência: `src/ui/app.js:13-17` faz `if (!importStatus) return;`; `importStatus` nunca é atribuído; não há `#importStatus` nem `role="status"`.
  Problema: erros de load/reset/backup não têm feedback.
  Recomendação: região persistente com `role="status"`/`aria-live="polite"`, inicializada no `init`.

- **O feedback não diz textualmente “certo” ou “errado”.**
  Evidência: `src/ui/drill.js:103-107` calcula `chosenLabel` mas não o usa; escreve apenas `hand + ': ' + correctLabel`; a distinção fica em `.feedback.good/bad` e pseudo-elementos CSS (`app.css:207-217`).
  Problema: leitores de ecrã e pessoas com daltonismo não recebem a informação principal.
  Recomendação: texto explícito em `aria-live` (“Correto. Escolheste Fold.” / “Incorreto. Escolheste Call. Correto: Fold.”).

- **A mesa não mostra posições e usa nomes aleatórios que mudam.**
  Evidência: `src/ui/table.js:23-39` gera nomes aleatórios; a posição só existe em `el.dataset.position` (`:31`), não renderizada.
  Problema: o utilizador não mapeia ações a posições e os nomes mudam entre perguntas.
  Recomendação: mostrar `UTG`/`MP`/`CO`/`BTN`/`SB`/`BB` como rótulo principal; nomes estáveis ou removidos; posição no nome acessível.

- **A mesa é exposta como uma única imagem sem estado do jogo.**
  Evidência: `index.html:82` usa `role="img"`; `src/ui/table.js:118-123` atualiza o `aria-label` só com hero/spot/warnings, sem ações, pot, apostas, blinds ou “és tu a agir”.
  Problema: leitores de ecrã perdem a informação que dá sentido à pergunta.
  Recomendação: gerar resumo textual de `tableState` com `aria-describedby` ou remover `role="img"`.

- **O foco não é gerido ao avançar, terminar sessão ou mudar de aba.**
  Evidência: `src/ui/drill.js:109-110` foca `nextBtn` após responder, mas `startQuestion` (`:160-192`) e `showSessionComplete` (`:138-158`) não focam a nova pergunta/fim; `src/ui/app.js:26-42` muda abas sem focar o painel; `resetProgress` (`io.js:130-137`) pode focar um botão em aba escondida.
  Problema: teclado/leitores de ecrã perdem contexto.
  Recomendação: heading da pergunta com `tabindex="-1"` e foco após render; anunciar “Pergunta X de Y”; focar heading do painel ao mudar de aba.

- **A grelha de ranges é inacessível e depende só da cor.**
  Evidência: `src/ui/ranges.js:84-115` cria 169 `<div class="cell">`; ação/combos só em `style.background` e `title`; texto visível é apenas a mão; sem `role`, foco ou `aria-label`; `app.css:236-247` só define cor/tamanho.
  Problema: leitor de ecrã lê 169 siglas sem ação; daltonismo não distingue Open/3-Bet/Call/All-in.
  Recomendação: grelha semântica com cabeçalhos e `aria-label` por célula, indicador não cromático e roving tabindex ou vista em lista.

- **No telemóvel, o texto da grelha fica ilegível.**
  Evidência: `app.css:663` — `.cell { font-size: clamp(5px, 2.1vw, 10px); }` no breakpoint de 640 px; grelha de 13 colunas (`:224`).
  Problema: a 320–375 px, células ~22–26 px e texto 5–8 px.
  Recomendação: células ≥28–32 px e texto ≥10–11 px, com scroll horizontal ou vista em lista/zoom; testar a 320 px e 200% zoom.

- **Falha de `localStorage` é silenciosa e pode perder progresso.**
  Evidência: `src/state/store.js:55-61` engole o erro.
  Problema: o progresso parece guardado e desaparece no reload.
  Recomendação: aviso persistente e export/backup.

- **“Load Divisão Cobre ranges” pode substituir ranges sem confirmação.**
  Evidência: `src/ui/drill.js:201-206` mostra `drillEmpty` quando `!sessionQueue.length`, mesmo com cenários existentes; `index.html:63-65` mantém `emptyExactBtn`; `src/ui/app.js:102` chama `loadExactRanges(false)`; `src/ui/io.js:14-16` só confirma se o argumento for verdadeiro.
  Problema: um filtro sem resultados pode levar a apagar ranges personalizadas e progresso.
  Recomendação: mostrar o CTA só sem cenários; noutros estados, “Change filter”/“Clear focus”; usar `loadExactRanges(true)`.

#### Médio

- **Tabs com ARIA parcial e sem padrão de teclado.**
  Evidência: `index.html:16-21` tem `role="tablist"`/`role="tab"`, mas sem `id`, `aria-controls`, `tabindex`; painéis sem `aria-labelledby`/`tabindex`; `src/ui/app.js:26-42` só alterna classes/`aria-selected`.
  Problema: setas/Home/End não funcionam e o painel não é anunciado como associado.
  Recomendação: completar `id`/`aria-controls`/`aria-labelledby`, roving tabindex e setas.

- **Alvos táteis abaixo de 44×44 px.**
  Evidência: `app.css:91-100` (tabs), `:132-141` (`.btn`), `:117-124` (select), `:655` (`.action-btn` no móvel).
  Problema: mais toques errados.
  Recomendação: `min-height/width: 44px` e mais espaçamento.

- **O cabeçalho sticky com tabs a quebrar consome o viewport móvel.**
  Evidência: `app.css:59-72` (`position: sticky`), `:90` (`flex-wrap: wrap`, `gap: 22px`), rótulos em `index.html:17-20`.
  Problema: a 360 px os tabs passam a duas linhas e o header fixo ocupa espaço permanente.
  Recomendação: scroll horizontal, rótulos compactos ou `sticky` desativado no móvel.

- **Contraste das células mistas falha com texto branco forçado.**
  Evidência: `src/ui/ranges.js:101-102` força `#fff` em gradientes; `src/core/constants.js:31` define `allin: '#e65100'`; contraste branco/laranja ~3,79:1.
  Problema: texto pequeno com contraste insuficiente.
  Recomendação: calcular cor por segmento ou usar contorno/sombra; adicionar indicador textual.

- **Botões “Train” repetidos sem contexto acessível.**
  Evidência: `src/ui/weakness.js:55` cria `<button>Train</button>` sem `aria-label`/`aria-describedby`.
  Problema: leitores de ecrã veem vários “Train” iguais.
  Recomendação: `aria-label="Train <cenário>"` ou `aria-describedby`; semântica de lista.

- **“Reset stats” mascara o alcance destrutivo.**
  Evidência: `index.html:125` diz “Reset stats”; `src/ui/io.js:130-137` limpa `state.progress` (histórico e agendamento).
  Problema: o rótulo sugere apenas estatísticas.
  Recomendação: “Reset progress & stats” e explicação do efeito.

- **Sem `prefers-reduced-motion`.**
  Evidência: `app.css:445-449` animação infinita `.seat.to-act`; não há media query.
  Problema: risco para sensibilidade vestibular.
  Recomendação: desativar animações não essenciais mantendo contorno/texto.

- **O “Call” desativado em RFI só explica por `title`.**
  Evidência: `src/ui/drill.js:39-42`.
  Problema: botões desativados não recebem foco; sem hover no telemóvel.
  Recomendação: explicação visível ou `aria-describedby`; ou ocultar e explicar no contexto.

- **Testes e documentação não cobrem import/export nem acessibilidade.**
  Evidência: `README.md:97-99` promete import/export; não há testes DOM para import, export, clear, tabs por setas, foco, Space ou ARIA.
  Problema: regressões passam verdes.
  Recomendação: adicionar testes de DOM, foco, teclado e nomes acessíveis.

#### Baixo

- **Atalhos limitados a 1–4 e dígito no nome acessível.**
  Evidência: `src/ui/app.js:124` (`/^[1-4]$/`), `src/ui/drill.js:34-38`, `src/core/constants.js:37`.
  Problema: requisito 1–9 não cumprido; “1 Fold” inclui o dígito no nome.
  Recomendação: derivar teclas das ações, `aria-hidden` no span da tecla, `aria-keyshortcuts` e ignorar atalhos em controlos.

- **Headings incompletos e sem skip link.**
  Evidência: `index.html:16` navegação antes de `<main>` (`:24`); Drill (`:25`) e Ranges (`:107`) sem `h2`; cenário é `<div>` (`:78`).
  Problema: navegação por headings e skip link em falta.
  Recomendação: skip link, `h2` por aba e cenário como heading.

- **Estados vazios de Stats/Ranges sem orientação suficiente.**
  Evidência: `index.html:127-149` mostra zeros e tabela vazia; `src/ui/ranges.js:61-63` mostra texto sem CTA na própria aba.
  Problema: novo utilizador pode interpretar zeros como erro.
  Recomendação: estado vazio explícito com CTA.

- **O progresso (`dueCount`) não é anunciado.**
  Evidência: `index.html:54`; `src/ui/drill.js:278-297` atualiza texto sem `role="status"`.
  Problema: leitores de ecrã não ouvem a contagem.
  Recomendação: `aria-live="polite"` ou incluir no anúncio da pergunta.

- **O módulo de importação por imagem está órfão.**
  Evidência: `src/ui/image-import.js:73-76` sai sem `#imageGrid`; `index.html` não tem os IDs; `src/ui/app.js:189` chama `renderImageGrid()` sempre no-op.
  Problema: código morto e funcionalidade invisível.
  Recomendação: expor na aba Import ou remover.

---

### 4.4 Coach de Poker Profissional

#### Crítico

- **O botão “Raise” em `vs_4bet` está rotulado como all-in, mas é avaliado como Raise.**
  Evidência: `src/domain/scenarios.js:60-63` define `5-Bet All-in 100bb`; `:116` mapeia `5bet` para esse label; `:135-141` classifica `5bet` como `Raise` e `allin` como `All-in`; `src/ui/drill.js:24-45` e `:58-66` avaliam por categoria.
  Problema: o botão “Raise” mostra “5-Bet All-in 100bb”; clicar nele escolhe `Raise` e é marcado errado mesmo quando o label sugere all-in.
  Recomendação: em `vs_4bet`, remover o botão `Raise` ou mapear `5bet` para `All-in` com label consistente; adicionar teste de clique.

- **As ranges “exact” são apresentadas sem proveniência, stack depth ou disclaimer.**
  Evidência: `src/data/exact-ranges.js:3-4` (`Divisão Cobre exact chart`); `src/ui/app.js:165,176` carrega `EXACT_RANGES_TEXT` por omissão; `index.html:65` e `README.md:3` dizem “59 charts”; o sample só tem disclaimer no primeiro cenário (`src/data/sample-ranges.js:3`).
  Problema: o dataset principal pode ser interpretado como verdade GTO, sem pressupostos de stack/sizing/pool.
  Recomendação: disclaimer visível na UI e README, renomear “exact” para “reference” ou documentar origem/pressupostos.

- **A fila do drill ignora o SRS, os `due` e os erros.**
  Evidência: `src/domain/drill.js:86-95` e `:97-128`; `src/ui/drill.js:237` usa `buildSessionQueue`; `:278-296` mostra “due”.
  Problema: o valor pedagógico da repetição espaçada perde-se.
  Recomendação: usar `pickQuestion` ou fila que priorize `due`/`mistakes`; testar.

#### Alto

- **Uma “sessão” é o pool inteiro — milhares de perguntas.**
  Evidência: `src/domain/drill.js:86-95`; `src/ui/drill.js:179-181` só termina quando `sessionIndex >= sessionQueue.length`; `:281-283` mostra “Session: done / total”.
  Problema: com Fold ligado, o pool tem milhares de mãos; o utilizador nunca chega ao fim.
  Recomendação: tamanho de sessão configurável (20/50/100) e amostragem; modo “review all” separado.

- **Ranges idênticas para cenários diferentes (provável simplificação/copy-paste).**
  Evidência: `src/data/exact-ranges.js`: `BB vs MP RFI` = `BB vs UTG RFI`; `BTN vs MP RFI` = `BTN vs UTG RFI`; `CO vs MP RFI` = `CO vs UTG RFI`; também há pares idênticos em 4-Bet e 3-Bet.
  Problema: enfrentar openers diferentes deveria, em geral, ser diferente; sem documentação, o learner memoriza uma simplificação não declarada.
  Recomendação: rever/diferenciar ou documentar que é intencional; teste/check que sinalize ranges idênticas para revisão.

- **Ordenação de agressão não monotónica em vários `vs_3bet`.**
  Evidência: `exact-ranges.js:157-162`, `:219-223`, `:269-273`, `:434-437`, `:535-538` — offsuit mais agressivo que suited e pares mais baixos mais agressivos que pares altos.
  Problema: altamente suspeito; pode ser blockers/exploit, mas não está documentado.
  Recomendação: rever fronteiras; se intencional, documentar; teste de coerência.

- **O sizing de raise em `vs_limp` é sempre 4.5bb.**
  Evidência: `src/domain/scenarios.js:65-68` fixa `raiseSize = 4.5`; `exact-ranges.js:14` diz “raise 5x”, `:22` “6x”, `:115` “4x”, `:323` “4.5x”, `:332` “5.5x”.
  Problema: quatro dos cinco cenários mostram sizing errado.
  Recomendação: metadata `RaiseSize` usada em `getScenarioSizing`; testes por cenário.

- **Stack depth não é declarado; a app assume 100bb e sizings fixos.**
  Evidência: `src/domain/scenarios.js:38` (`allIn = 100`), `:19`, `:34`, `:36`, `:37`; `exact-ranges.js` não tem metadata de stack.
  Problema: decisões pré-flop dependem fortemente de stack depth.
  Recomendação: metadata `Stack` e mostrar na mesa; documentar pressupostos.

- **Cobertura de squeeze muito estreita e `vs_squeeze` sem dados.**
  Evidência: `exact-ranges.js:4,87,203,411` — quatro squeezes, todos com `Opener: UTG`; `src/domain/scenarios.js:304-313` e `src/domain/table.js:197-238` implementam `vs_squeeze`, mas não há cenário.
  Problema: spot comum com cobertura mínima e spot implementado mas intreinável.
  Recomendação: adicionar squeeze com MP/CO/BTN/SB e pelo menos um `vs_squeeze`, ou rotular cobertura parcial.

- **`Villain` em squeeze está definido como o próprio Hero.**
  Evidência: `exact-ranges.js:10` (`Hero: BB`, `Villain: BB`), `:93`, `:209`, `:417`; `src/domain/scenarios.js:287-289` infere `villain = aggressor = hero`.
  Problema: metadata semanticamente errada.
  Recomendação: definir `Villain` como opener/caller ou remover; corrigir inferência.

#### Médio

- **`SB RFI` no sample está rotulado “3-bet-or-fold”, mas é um open.**
  Evidência: `sample-ranges.js:31` e `:36` (`Raise`).
  Problema: label confunde o contexto.
  Recomendação: “Example open-or-fold range”.

- **Só o primeiro cenário do sample tem disclaimer de “illustrative”.**
  Evidência: `sample-ranges.js:3`; restantes sem disclaimer (`:10,17,24,...`).
  Problema: cenários podem ser lidos como autoritativos.
  Recomendação: disclaimer a todos ou ao cabeçalho/README.

- **`Opener` é usado para limpers em `vs_limp`.**
  Evidência: `exact-ranges.js:17,25,118,326,335`; `src/domain/table.js:150-160` marca como `Call`.
  Problema: um limper não é opener; a mesa mostra “Call 1bb” em vez de “Limp 1bb”.
  Recomendação: campo `Limper` ou documentar `Opener`; badge “Limp”.

- **“Train this weakness” treina o cenário inteiro, não as mãos falhadas.**
  Evidência: `src/ui/drill.js:256-267` define `drillFocus = { scenarioName }`; `src/domain/weakness.js:100-105` identifica `worstHand`.
  Problema: o learner repete o cenário todo em vez de atacar a lacuna.
  Recomendação: foco ao nível da mão (`hands: [...]`) e fila prioritária.

- **Limitação de misturas: a avaliação aceita ambas as ações, mas a UI não explica.**
  Evidência: `src/domain/scenarios.js:162-173`; `src/ui/drill.js:63-66`; `docs/range-format.md:50-51`; `src/ui/ranges.js:78-82` e `:117-125`.
  Problema: pode dar a ilusão de que a frequência não importa; contagens tratam mixes como in-range.
  Recomendação: explicitar na UI, mostrar contagens ponderadas e distinguir Fold puro/parcial.

- **O drill é fold-heavy por omissão e não tem filtro por spot.**
  Evidência: `src/state/store.js:30` (`includeFold: true`); `src/domain/drill.js:71-75` usa `ALL_HANDS`; `:8-11` só filtra por posição.
  Problema: a maioria das perguntas são folds; não há treino só de “vs 3-bet”/“squeeze”.
  Recomendação: default `includeFold=false` num modo memorização ou modo “focus on in-range”; filtro por spot.

- **O action set mostra sempre quatro categorias.**
  Evidência: `src/domain/scenarios.js:143-145`; `src/ui/drill.js:24-45`; `:39-42` desativa Call em RFI mas mantém All-in.
  Problema: distratores e ações irrelevantes.
  Recomendação: derivar das ações do cenário mais `Fold`.

- **Nomes “BB/SB” e “IP” não correspondem ao Hero único.**
  Evidência: `exact-ranges.js:14,22` (“BB/SB vs 1 Limp”, Hero BB); `:323,332` (“IP vs 1 Limp”, Hero BTN).
  Problema: o nome promete cobertura que não existe.
  Recomendação: renomear para “BB vs 1 Limp”/“BTN vs 1 Limp” e evitar “IP”.

#### Baixo

- **Em `vs_4bet`, a mesa omite “Open” quando `opener === villain`.**
  Evidência: `src/domain/table.js:127-144` verifica villain antes de opener; `exact-ranges.js:39-44` tem ambos BTN.
  Problema: perde-se a história “open → 4-bet”.
  Recomendação: badge combinado “Open → 4-Bet” ou marcador separado.

- **Limpers aparecem como “Call 1bb”.**
  Evidência: `src/domain/table.js:150-160`; `src/domain/scenarios.js:65-69` usa “Limp 1bb”.
  Problema: terminologia inconsistente.
  Recomendação: badge/label “Limp”.

- **O “closest” do Weakness Hunter escolhe mais tentativas, não o mais próximo.**
  Evidência: `src/domain/weakness.js:136-139`.
  Problema: a mensagem pode apontar para o grupo mais praticado, não o mais próximo dos thresholds.
  Recomendação: distância normalizada aos thresholds ou renomear a mensagem.

- **Contagens da grelha tratam mixes 50% fold como in-range e sobrepõem legendas.**
  Evidência: `src/ui/ranges.js:78-82`; `:117-125`.
  Problema: composição do range distorcida.
  Recomendação: contagens ponderadas e explicação de mixes.

- **Documentação não cobre sintaxe `Mix` nem semântica de `Opener`/`Villain`.**
  Evidência: `docs/range-format.md:43-51`, `:20-21`.
  Problema: formato público incompleto.
  Recomendação: exemplo `Mix` e tabela de metadados.

- **Testes não cobrem `vs_4bet`, contagem, mixes nem fila SRS.**
  Evidência: `tests/regression.test.js:264-335` testa labels, não cliques; `:337-360` testa fila sem `due`; `:410-450` testa Weakness.
  Problema: bugs críticos passam.
  Recomendação: testes de clique `Raise` em `vs_4bet`, contagem de cenários, mixes e prioridade `due`/`mistakes`.

- **Nome “CO vs BTN 3-Bet” é ambíguo.**
  Evidência: `sample-ranges.js:85` (“Facing a 3-bet (4-bet spot)”).
  Problema: pode significar “CO 3-beta BTN” ou “CO enfrenta 3-bet do BTN”.
  Recomendação: “CO opens vs BTN 3-Bet”.

---

### 4.5 Engenheiro de Performance e DevOps

#### Alto

- **Persistência síncrona de todo o estado a cada resposta, com falha silenciosa.**
  Evidência: `src/state/store.js:55-59`; `src/ui/drill.js:93`.
  Medição: estado inicial ~200 804 caracteres; com 9 971 respostas ~1 116 185; `saveState()` ~14,6 ms nesse cenário.
  Problema: serialização síncrona na main thread e `catch` vazio esconde quota.
  Recomendação: separar `scenarios` (imutável) de `progress` (mutável), debounce/idle, tratar quota e avisar.

- **Estatísticas/weaknesses recalculam metadata e renderizam tabs escondidas.**
  Evidência: `src/domain/stats.js:26` chama `scenarioHero` no loop; `src/domain/weakness.js:51` resolve metadata por resposta; `src/ui/drill.js:113` chama `renderCumulativeStats()` em cada resposta; `:157` chama `renderWeaknessHunter()` no fim.
  Medição: com 9 971 respostas, ~88,5 ms + ~109,5 ms em jsdom.
  Problema: trabalho invisível O(progresso) por resposta.
  Recomendação: pré-calcular metadata por cenário, agregar progresso uma vez e render só na tab ativa/dirty.

- **Sem CI/CD, artefacto de deploy ou validação além de sintaxe.**
  Evidência: não há `.github/workflows` nem deploy; `package.json:7-10`; `scripts/check-syntax.js` só faz `node --check`; `npm run dev` usa `python3 -m http.server` na raiz.
  Problema: não há garantia de testes antes de publicar nem separação dev/produção.
  Recomendação: CI com `npm run check`, `npm test` e lint; gerar `dist/` só com `index.html`, `src/`, `assets/`; publicar com cache/compressão.

#### Médio

- **19 scripts clássicos sem bundle, minificação ou cache-busting.**
  Evidência: `index.html:197-217`; CSS em `:8`; sem `defer`, hashes ou service worker.
  Medição: ~133 303 bytes JS raw / 29 289 gzip; ~22 906 CSS / 5 205 gzip; ~22 requests.
  Problema: volume baixo, mas muitos round-trips e sem cache de longo prazo.
  Recomendação: manter separado em dev, gerar bundle de produção por camada com hash, `defer` e cache `immutable`.

- **Código morto carregado no browser.**
  Evidência: `src/ui/image-import.js` (~12 KB) e `src/ui/io.js` sem chamadas; IDs inexistentes em `index.html`.
  Problema: downloads, parse e execução sem efeito; README anuncia funcionalidades ausentes.
  Recomendação: remover do `index.html`/apagar ou restaurar a UI; carregar condicionalmente.

- **Construção do pool em O(nº cenários²).**
  Evidência: `src/domain/drill.js:68-84`; `priorRangeForScenario` (`:61`) usa `findScenarioByMeta` (`:28`) que percorre todos os cenários.
  Medição: 59 cenários → 1 030 chamadas a `resolveScenarioMeta`; ~14,3 ms por pool.
  Problema: aceitável agora, degrada com imports maiores; pool reconstruído na fila e na contagem.
  Recomendação: índices por `(spot, hero, opener/aggressor)` e cache do pool invalidado por cenários/settings.

- **`resolveScenarioMeta` sem memoização.**
  Evidência: `src/domain/scenarios.js:265-299`; `src/ui/ranges.js:3-11` chama-o no `sort`; medições: `populateSelect` 359 chamadas, `getPool` 1 030.
  Problema: regex/inferência repetidas para o mesmo cenário.
  Recomendação: `WeakMap`/propriedade não enumerável e pré-cálculo na carga.

- **Arranque renderiza todas as tabs e carrega polling de dev.**
  Evidência: `src/ui/app.js:3-11` (`refreshAll` chama `renderRanges`, `renderCumulativeStats`, `renderWeaknessHunter`); `app.js:188-190` no `init`; `index.html:217` carrega sempre `src/dev/autoreload.js`, que faz `fetch(HEAD)` a cada 1,5 s.
  Medição: `renderRanges()` ~52 ms em jsdom com a tab escondida.
  Problema: first load desperdiçado e polling em produção.
  Recomendação: render lazy/dirty por tab; excluir autoreload do build de produção.

- **Sem lint nem formatação automática.**
  Evidência: sem `.eslintrc*`/`eslint.config.*`/`.prettierrc*`; `.vscode/settings.json` com `"editor.formatOnSave": false`; `package.json` sem lint/format.
  Problema: `node --check` não deteta código morto, globais ou estilo.
  Recomendação: ESLint + Prettier e scripts no CI.

- **Deploy/cache indefinidos.**
  Evidência: `package.json:7-8` e README apontam para `file://`/Live Server; sem headers, `dist` ou hashes.
  Problema: impossível cache de longo prazo com segurança nem garantir compressão/HTTP2.
  Recomendação: definir alvo (GitHub Pages/Netlify/Cloudflare), headers/cache e smoke test do artefacto.

#### Baixo

- **`jsdom` desatualizado, sem vulnerabilidades.**
  Evidência: `package.json` `^26.0.0`; lock 26.1.0; latest 29.1.1; `npm audit --omit=dev` 0.
  Problema: apenas dev; desfasamento de major.
  Recomendação: planear upgrade e Dependabot/Renovate.

- **Sem tags nem releases.**
  Evidência: `package.json` `0.1.0`; `git tag` vazio.
  Problema: sem pontos reproduzíveis de release/rollback.
  Recomendação: tags semver.

- **Assets/estilos com margem de otimização.**
  Evidência: `assets/polarize-logo.png` 18 887 bytes, 256×256, usado como favicon e header; 14 `style="..."` inline em `index.html`.
  Problema: impacto baixo, mas favicon maior que o necessário e estilos inline.
  Recomendação: favicon separado, logo otimizado, mover estilos inline para CSS.

---

## 5. Pontos de consenso

1. **Import/export ausente da UI e código morto.** Arquiteto (A2), QA (C1), UX (1) e Performance (M2). É o problema mais repetido e o de maior impacto de produto.
2. **SRS não governa o drill; `pickQuestion` é código morto.** Arquiteto (C1), QA (M3) e Coach (C3). A UI mostra `due`, mas a fila ignora-o.
3. **Persistência frágil: grava tudo, falha em silêncio e perde dados.** Arquiteto (A4), QA (M4/B4), UX (9) e Performance (A1). Inclui quota, JSON corrompido e `clearEverything`.
4. **Testes verdes não cobrem o que o README/docs prometem.** Arquiteto (A7), QA (A4), UX (19) e Coach (25). Faltam import/export, persistência real, SRS, `vs_4bet` e mixes.
5. **Código de image import carregado mas órfão.** Arquiteto (A2), QA (B5), UX (24) e Performance (M2). Deve ser removido ou religado.
6. **Action set fixo em quatro categorias.** Arquiteto (M5), UX (18) e Coach (18). A UI tem de compensar regras que deviam estar no domínio.
7. **Falta lint/CI e validação além de sintaxe.** Arquiteto (M3) e Performance (A3/M6). `node --check` não apanha globais, código morto ou estilo.
8. **Metadata e agregações recalculadas sem cache.** Arquiteto (B1) e Performance (M3/M4). `resolveScenarioMeta` e `getPool` são hotspots.
9. **Stats e weakness duplicam a leitura de progresso.** Arquiteto (A6) e Performance (A2). Podem divergir e duplicam custo.
10. **Ações destrutivas sem proteção suficiente.** QA (A1/A5) e UX (10). `clearEverything` falha e o load das ranges pode substituir dados sem confirmação.

---

## 6. Conflitos e trade-offs

- **Contagem “59 vs 58” (Coach vs código).** O Coach contou 58 cabeçalhos `^### `, mas o primeiro cenário começa na mesma linha da abertura do template literal. A verificação do coordenador com `parseInput(EXACT_RANGES_TEXT)` devolve **59**. Não é defeito; a documentação está correta.
- **Severidade de import/export.** QA classifica como Crítico, Performance como Médio (foco em bytes). O coordenador mantém **Crítico**: a funcionalidade é prometida no README, está inacessível e há risco de perda de dados em `clearEverything`.
- **Bundle/minificação vs. no-build/`file://`.** Performance recomenda bundle e cache; Arquiteto e AGENTS valorizam no-build e `file://`. Recomendação: manter o desenvolvimento sem bundler enquanto `file://` for requisito; se houver alvo de produção, gerar um artefacto `dist/` separado, sem mudar a app fonte.
- **Restaurar vs. remover import/export.** UX/QA querem restaurar; Performance sugere remover código morto. Recomendação: se import/export é requisito de produto (o README diz que é), restaurar; até lá, retirar os módulos do carregamento para não pagar código morto.
- **Refactor total de estado vs. pragmatismo.** Arquiteto propõe API explícita e controlador de drill; é correto, mas é L. Recomendação: fazer primeiro SRS + persistência + testes; depois extrair a API de estado de forma incremental.
- **Mesa: lógica boa vs. apresentação insuficiente.** Coach elogia `buildTableState`; UX aponta falta de posições e resumo acessível. Não há contradição: a lógica está boa, a apresentação precisa de posições e texto alternativo.
- **“Exact” ranges.** Coach considera o rótulo enganador; os restantes não avaliaram conteúdo. Recomendação: manter o dataset, mas adicionar disclaimer, stack depth e pressupostos — não renomear sem confirmar a origem.
- **Ranges idênticas entre cenários.** Pode ser simplificação intencional, não necessariamente erro GTO. Recomendação: documentar a intenção ou rever as fronteiras; não “corrigir” às cegas.

---

## 7. Roadmap priorizado

### Fazer já

| Ação | Impacto | Esforço | Agente de origem |
|---|---|---|---|
| Restaurar ou remover a UI de import/export e image import; corrigir `clearEverything` e o wiring | Alto | M | QA/UX/Arquiteto |
| Implementar export JSON e ligar TXT/JSON a botões; testar download | Alto | M | QA |
| Corrigir o mapeamento `vs_4bet` (`5-Bet All-in` vs `All-in`) e adicionar teste de clique | Alto | S | Coach |
| Ligar `pickQuestion` ao drill ou remover o SRS da UI; definir tamanho de sessão | Alto | M | Arquiteto/QA/Coach |
| Separar `scenarios`/`progress` na persistência, aplicar debounce e avisar quota/corrupção | Alto | M | Performance/QA/Arquiteto |
| Corrigir o round-trip de mixes no export TXT | Alto | S | QA |
| Adicionar feedback textual “Correto/Incorreto” com `aria-live` | Alto | S | UX |
| Impedir `loadExactRanges(false)` em estados filtrados e renomear “Reset stats” | Alto | S | UX |
| Adicionar disclaimer/proveniência e stack depth ao dataset e à UI | Alto | S/M | Coach |
| Adicionar testes de import/export, reload, SRS, mix round-trip, `vs_4bet` e clear-all | Alto | M | QA |

### A seguir

| Ação | Impacto | Esforço | Agente de origem |
|---|---|---|---|
| Introduzir API explícita de estado e reduzir globais de domínio/UI | Alto | L | Arquiteto |
| Memoizar `resolveScenarioMeta`/pool e renderizar só a tab ativa | Médio/Alto | M | Performance |
| Unificar normalização de cenários e agregação de progresso | Médio | M | Arquiteto |
| Acessibilidade: tabs ARIA, grelha semântica, foco, resumo da mesa, mobile | Alto | L | UX |
| Rever data quality: `vs_limp` sizing, `Villain` em squeeze, ranges idênticas, `vs_squeeze`, labels do sample | Médio | M | Coach |
| CI + ESLint + Prettier | Médio | M | Performance/Arquiteto |
| Derivar o action set das ações do cenário | Médio | S | Coach/UX |
| Mensagens de estado/erro persistentes e região `aria-live` | Alto | M | UX/QA |
| Weakness Hunter focado nas mãos falhadas e contagens ponderadas de mixes | Médio | M | Coach |
| Corrigir `__proto__`, BOM e delimitadores do TXT | Médio | S | QA |

### Mais tarde

| Ação | Impacto | Esforço | Agente de origem |
|---|---|---|---|
| Artefacto `dist/`, bundle/hash, cache e headers de produção | Médio | L | Performance |
| Tamanho de sessão configurável e filtro por spot | Médio | M | Coach |
| UI completa de image import ou remoção definitiva | Médio | M | UX/QA |
| Tags semver e releases | Baixo | S | Performance |
| Refactor completo de testabilidade do estado | Médio | L | Arquiteto |
| Expansão de cobertura de squeeze, stack variants e cenários em falta | Alto | L | Coach |
| Formatação automática e política de estilo | Baixo | S | Performance |

---

## 8. Quick wins (menos de 1 hora)

- Corrigir a mensagem de erro do CSV para “expected 3 or 4 CSV columns”.
- Guardar `if (importText)` em `clearEverything` ou remover a linha enquanto a UI não existe.
- Corrigir o arredondamento de mixes no export TXT e adicionar teste de round-trip.
- Adicionar `aria-label="Train <cenário>"` aos botões “Train”.
- Adicionar `role="status"`/`aria-live="polite"` ao feedback e ao `dueCount`.
- Marcar o span da tecla como `aria-hidden="true"` e adicionar `aria-keyshortcuts`.
- Adicionar `@media (prefers-reduced-motion: reduce)`.
- Renomear “Reset stats” para “Reset progress & stats”.
- Adicionar skip link, `h2` por aba e cenário como heading.
- Adicionar disclaimer visível e `Stack: 100bb` ao carregar as ranges.
- Corrigir o label “SB RFI | Example 3-bet-or-fold range”.
- Adicionar teste de contagem de cenários (59) e teste de clique no `vs_4bet`.
- Remover BOM no início do input (`\uFEFF`).
- Rejeitar nomes reservados (`__proto__`, `constructor`, `prototype`) no parser/store.
- Evitar `loadExactRanges(false)` quando existem cenários mas o filtro está vazio.
- Adicionar um workflow mínimo de CI com `npm run check` e `npm test`.
