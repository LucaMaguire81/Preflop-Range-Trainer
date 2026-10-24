# Formato de ranges

## Formatos públicos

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

## Notação de mãos

- Pares: `AA`, `TT+`, `77-JJ`.
- Suited: `AKs`, `A2s+`.
- Offsuit: `AKo`, `ATo+`.
- Ambos: `AK`.
- Intervalos: `A5s-A2s`, `KQo-KTo`, `T9s-54s`.
- Listas separadas por vírgulas e/ou espaços.

A expansão produz sempre as 169 mãos canónicas.

## Regras

- Uma ação por mão.
- Mãos não listadas são implicitamente `Fold`.
- As ações de um cenário têm de ser disjuntas; sobreposições são erro.
- Nomes de ação são normalizados sem distinguir maiúsculas, espaços ou hífen:
  `3-Bet`, `3bet` e `3 Bet` são a mesma ação.
- Misturas de frequência (`Mix All-in 50 / Call 50`) são exportadas e
  preservadas, mas o modelo principal continua a ser uma ação por mão.

## Persistência e export

- O estado é guardado em `localStorage` com a chave `preflopRangeTrainer.v1`.
- O export TXT omite `Villain` quando este é inferido, mas mantém `Villain`
  quando foi declarado explicitamente.
- Formatos de import/export não devem mudar sem atualizar a ajuda in-app, o
  sample, este documento e os testes.

## Código relevante

- Parser: `src/core/parser.js`.
- Dados de exemplo: `src/data/sample-ranges.js`.
- Ranges exatas: `src/data/exact-ranges.js`.
- Import/export: `src/ui/io.js`.
