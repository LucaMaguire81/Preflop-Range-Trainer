# Formato de ranges

## Formatos de import

### Blocos

```text
### Nome do cenário | descrição opcional
Hero: UTG
Spot: rfi
Opener: UTG
Aggressor: UTG
Raise: AA, KK, QQ, AKs
Call: 77-99, AQs
```

- `###` inicia um cenário.
- O texto depois de `|` é a descrição.
- Linhas `Chave: valor` definem metadados e ações.
- Metadados reconhecidos: `Hero`, `Spot`, `Opener`, `Aggressor`, `Caller`,
  `Villain`.
- Spots: `rfi`, `vs_rfi`, `vs_3bet`, `vs_4bet`, `vs_limp`, `squeeze`,
  `vs_squeeze`.

### CSV

```text
scenario,action,range
UTG RFI,Raise,"AA,KK,QQ,AKs"
```

CSV aceita 3 colunas (`scenario,action,range`) ou 4 com descrição. Ranges com
vírgulas têm de ser citadas.

## Metadados

| Chave       | Significado                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------ |
| `Hero`      | Posição do jogador que está a ser treinado.                                                      |
| `Spot`      | Contexto da decisão (`rfi`, `vs_rfi`, `vs_3bet`, `vs_4bet`, `vs_limp`, `squeeze`, `vs_squeeze`). |
| `Opener`    | Primeiro jogador a entrar voluntariamente no pot; em `vs_limp` representa o limper.              |
| `Aggressor` | Último jogador a aumentar.                                                                       |
| `Caller`    | Jogador que fez call antes de um squeeze, quando aplicável.                                      |
| `Villain`   | Oponente principal; opcional. Se omitido, é inferido a partir do spot.                           |

`Hero` e `Spot` são os metadados mínimos para o drill funcionar. Os restantes
ajudam a construir a mesa e podem ser inferidos pelo nome do cenário.

## Notação de mãos

- Pares: `AA`, `TT+`, `77-JJ`.
- Suited: `AKs`, `A2s+`.
- Offsuit: `AKo`, `ATo+`.
- Ambos: `AK`.
- Intervalos: `A5s-A2s`, `KQo-KTo`, `T9s-54s`.
- Listas separadas por vírgulas e/ou espaços.

A expansão produz sempre as 169 mãos canónicas.

## Misturas

Sintaxe:

```text
Mix All-in 50 / Call 50: AKo, QQ
Mix Raise 33.3 / Call 33.3 / Fold 33.4: AQs
```

Regras:

- A linha começa por `Mix `.
- Cada parte tem uma ação e um peso percentual.
- São necessárias pelo menos duas partes.
- Os pesos têm de somar 100 ± 0,001.
- Uma mão não pode aparecer em mais de uma linha `Mix`.
- Uma mão `Mix` não pode aparecer também numa ação explícita.
- Uma ação `Mix` sem mãos explícitas continua a existir no conjunto de ações.

No drill, qualquer ação listada numa mistura é aceite como correta. A grelha
mostra as percentagens e o texto acessível inclui a mistura.

## Regras gerais

- Uma ação por mão (exceto misturas, que são avaliadas como qualquer ação
  listada).
- Mãos não listadas são implicitamente `Fold`.
- As ações explícitas de um cenário têm de ser disjuntas; sobreposições são
  erro.
- Nomes de ação são normalizados sem distinguir maiúsculas, espaços ou hífen:
  `3-Bet`, `3bet` e `3 Bet` são a mesma ação.
- Nomes de cenário reservados (`__proto__`, `constructor`, `prototype`) são
  rejeitados.
- `parseInput` remove um BOM UTF-8 no início do texto.

## Import e criação

- **Add to existing**: adiciona cenários novos; se o nome já existir, pede
  confirmação antes de sobrescrever.
- **Replace all**: pede confirmação e substitui todos os cenários.
- Erros do parser são mostrados na região de estado e não alteram o estado.
- O grid builder permite criar/editar cenários, escolher Hero/Spot/ação e
  pintar células com clique/arrastar ou teclado.

## Persistência

- Ranges e settings: `preflopRangeTrainer.scenarios.v1`.
- Progresso: `preflopRangeTrainer.progress.v1`.
- O formato antigo `preflopRangeTrainer.v1` é migrado automaticamente.
- Dados corrompidos são preservados em `*.corrupt.<timestamp>` e não são
  substituídos silenciosamente.

## Código relevante

- Parser e normalização: `src/core/parser.js`.
- Dados de exemplo: `src/data/sample-ranges.js`.
- Ranges exatas: `src/data/exact-ranges.js`.
- Import por texto: `src/ui/io.js`.
- Grid builder: `src/ui/range-builder.js`.
- Persistência: `src/state/store.js`.
