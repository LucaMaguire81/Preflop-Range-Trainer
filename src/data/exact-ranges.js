'use strict';

const EXACT_RANGE_SET = 'divisao-cobre-v1';
const EXACT_RANGES_TEXT = `### BB vs Raiser + SB Caller | Divisão Cobre exact chart · BB vs one raiser and an SB caller
Hero: BB
Spot: squeeze
Opener: UTG
Aggressor: BB
Caller: SB
Villain: BB
Call: 22, 33, 43s, 44, 54s, 55, 64s, 65s, 66, 75s, 76s, 77, 86s, 87s, 88, 96s, 97s, 98s, A2s, A3s, A4s, A5o, A6s, A7s, A8s, A9o, J6s, J7s, J8s, J9o, J9s, JTo, JTs, K2s, K3s, K4s, K5s, K6s, K7s, K8s, K9o, Q2s, Q3s, Q4s, Q5s, Q6s, Q7s, Q8s, Q9o, Q9s, QJo, QTo, T6s, T7s, T8s, T9o, T9s
Squeeze: 99, A5s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, QJs, QQ, QTs, TT

### BB/SB vs 1 Limp | Divisão Cobre exact chart · BB or SB vs one limper, raise 5x
Hero: BB
Spot: vs_limp
Opener: MP
Aggressor: BB
Call: 22, 32s, 33, 43s, 44, 54s, 55, 65s, 66, 75s, 76s, 86s, 87s, 97s, 98s, A2o, A2s, A3o, A3s, A4o, A5o, A6o, A6s, A7o, A7s, A8o, A9o, J7s, J8s, J9o, J9s, JTo, K2s, K3s, K4s, K5s, K6s, K7s, K8s, K9o, KTo, Q7s, Q8s, Q9o, Q9s, QTo, T7s, T8s, T9o, T9s
Raise: 77, 88, 99, A4s, A5s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, JTs, K9s, KJo, KJs, KK, KQo, KQs, KTs, QJo, QJs, QQ, QTs, TT

### BB/SB vs 2 Limps | Divisão Cobre exact chart · BB or SB vs two limpers, raise 6x
Hero: BB
Spot: vs_limp
Opener: MP
Aggressor: BB
Caller: CO
Call: 22, 32s, 33, 43s, 44, 54s, 55, 65s, 66, 75s, 76s, 86s, 87s, 97s, 98s, A2o, A2s, A3o, A3s, A4o, A5o, A6o, A6s, A7o, A7s, A8o, A9o, J7s, J8s, J9o, J9s, JTo, K2s, K3s, K4s, K5s, K6s, K7s, K8s, K9o, KTo, Q7s, Q8s, Q9o, Q9s, QTo, T7s, T8s, T9o, T9s
Raise: 77, 88, 99, A4s, A5s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, JTs, K9s, KJo, KJs, KK, KQo, KQs, KTs, QJo, QJs, QQ, QTs, TT

### BB vs BTN RFI | Divisão Cobre exact chart · BB faces a BTN open
Hero: BB
Spot: vs_rfi
Opener: BTN
Aggressor: BTN
3-Bet: A5s, AA, AJs, AKo, AKs, AQs, ATs, JJ, KJs, KK, KQs, KTs, QJs, QQ, T9s, TT
Call: 22, 33, 43s, 44, 53s, 54s, 55, 64s, 65s, 66, 74s, 75s, 76s, 77, 85s, 86s, 87s, 88, 96s, 97s, 98s, 99, A2s, A3s, A4s, A5o, A6s, A7s, A8o, A8s, A9o, A9s, AJo, AQo, ATo, J5s, J6s, J7s, J8s, J9o, J9s, JTo, JTs, K2s, K3s, K4s, K5s, K6s, K7s, K8s, K9o, K9s, KJo, KQo, KTo, Q2s, Q3s, Q4s, Q5s, Q6s, Q7s, Q8s, Q9o, Q9s, QJo, QTo, QTs, T6s, T7s, T8s, T9o

### BB vs BTN 4-Bet | Divisão Cobre exact chart · BB 3-bets, BTN 4-bets
Hero: BB
Spot: vs_4bet
Opener: BTN
Aggressor: BTN
Villain: BTN
All-in: AA, AKo, AKs, KK, QQ
Call: AQs, JJ, KQs, TT

### BB vs CO RFI | Divisão Cobre exact chart · BB faces a CO open
Hero: BB
Spot: vs_rfi
Opener: CO
Aggressor: CO
3-Bet: A5s, AA, AJs, AKo, AKs, AQs, JJ, KK, KQs, QQ, TT
Call: 22, 33, 43s, 44, 53s, 54s, 55, 64s, 65s, 66, 75s, 76s, 77, 86s, 87s, 88, 97s, 98s, 99, A2s, A3s, A4s, A6s, A7s, A8s, A9s, AJo, AQo, ATo, ATs, J7s, J8s, J9s, JTs, K2s, K3s, K4s, K5s, K6s, K7s, K8s, K9s, KJo, KQo, KTo, KTs, Q7s, Q8s, Q9s, QJo, QJs, QTs, T7s, T8s, T9s
Mix 3-Bet 50 / Call 50: KJs
Mix Call 50 / Fold 50: 74s, 85s, 96s, JTo, QTo

### BB vs CO 4-Bet | Divisão Cobre exact chart · BB 3-bets, CO 4-bets
Hero: BB
Spot: vs_4bet
Opener: CO
Aggressor: CO
Villain: CO
All-in: AA, AKo, AKs, KK, QQ
Call: AQs, JJ, TT

### BB vs MP RFI | Divisão Cobre exact chart · BB faces a MP open
Hero: BB
Spot: vs_rfi
Opener: MP
Aggressor: MP
3-Bet: AA, AKo, AKs, KK, QQ
Call: 22, 33, 44, 54s, 55, 65s, 66, 76s, 77, 87s, 88, 97s, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AJo, AJs, AQo, ATs, J9s, JTs, K5s, K6s, K7s, K8s, K9s, KJs, KQo, KTs, Q9s, QJs, QTs, T8s, T9s, TT
Mix 3-Bet 50 / Call 50: AQs, JJ, KQs
Mix Call 50 / Fold 50: 43s, 53s, 64s, 74s, 75s, 86s, ATo, J8s, K2s, K3s, K4s, KJo, Q8s, T7s

### BB vs MP 4-Bet | Divisão Cobre exact chart · BB 3-bets, MP 4-bets
Hero: BB
Spot: vs_4bet
Opener: MP
Aggressor: MP
Villain: MP
All-in: AA, KK
Call: AKs
Mix All-in 50 / Fold 50: AKo

### BB vs Raiser + Caller | Divisão Cobre exact chart · BB vs one raiser and one caller
Hero: BB
Spot: squeeze
Opener: UTG
Aggressor: BB
Caller: MP
Villain: BB
Call: 22, 33, 44, 54s, 55, 65s, 66, 76s, 77, 86s, 87s, 88, 97s, 98o, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AJo, ATo, ATs, J8s, J9s, JTs, K5s, K6s, K7s, K8s, K9s, KJo, KQo, KTs, Q8s, Q9s, QJs, QTs, T8s, T9s
Squeeze: AA, AJs, AKo, AKs, AQo, AQs, JJ, KJs, KK, KQs, QQ, TT

### BB vs SB RFI | Divisão Cobre exact chart · BB faces a SB open
Hero: BB
Spot: vs_rfi
Opener: SB
Aggressor: SB
3-Bet: 88, 99, A4s, A5s, AA, AJs, AKo, AKs, AQo, AQs, ATs, J4s, J5s, JJ, JTs, K6o, KJs, KK, KQs, KTs, QJs, QQ, TT
Call: 22, 32s, 33, 42s, 43s, 44, 52s, 53s, 54s, 55, 63s, 64s, 65s, 66, 74s, 75s, 76o, 76s, 77, 84s, 85s, 86s, 87o, 87s, 94s, 95s, 96s, 97s, 98o, 98s, A2o, A2s, A3o, A3s, A4o, A5o, A6o, A6s, A7o, A7s, A8o, A8s, A9o, A9s, ATo, J2s, J3s, J6s, J7s, J8o, J8s, J9o, J9s, JTo, K2s, K3s, K4s, K5s, K6s, K7o, K7s, K8o, K8s, K9o, K9s, KJo, KTo, Q2s, Q3s, Q4s, Q5s, Q6s, Q7s, Q8o, Q8s, Q9o, Q9s, QJo, QTo, QTs, T2s, T3s, T4s, T5s, T6s, T7s, T8o, T8s, T9o, T9s
Mix 3-Bet 50 / Call 50: AJo, KQo

### BB vs SB 4-Bet | Divisão Cobre exact chart · BB 3-bets, SB 4-bets
Hero: BB
Spot: vs_4bet
Opener: SB
Aggressor: SB
Villain: SB
All-in: AA, AKo, AKs, JJ, KK, QQ
Call: 88, 99, AJs, AQo, AQs, KJs, KQs, TT

### BB vs SB Limp | Divisão Cobre exact chart · BB vs an SB limp, raise 4x
Hero: BB
Spot: vs_limp
Opener: SB
Aggressor: BB
Call: 22, 32o, 32s, 33, 42o, 42s, 43o, 43s, 44, 52o, 52s, 53o, 53s, 54o, 55, 62o, 62s, 63o, 63s, 64o, 65o, 72o, 72s, 73o, 73s, 74o, 74s, 75o, 76o, 82o, 82s, 83o, 83s, 84o, 84s, 85o, 85s, 86o, 87o, 92o, 92s, 93o, 93s, 94o, 94s, 95o, 95s, 96o, 96s, 97o, 98o, A2o, A3o, A4o, A6o, J2o, J2s, J3o, J3s, J4o, J4s, J5o, J5s, J6o, J7o, J8o, K2o, K2s, K3o, K3s, K4o, K5o, K6o, K7o, Q2o, Q2s, Q3o, Q3s, Q4o, Q4s, Q5o, Q5s, Q6o, Q7o, Q8o, T2o, T2s, T3o, T3s, T4o, T4s, T5o, T5s, T6o, T6s, T7o, T8o
Raise: 54s, 64s, 65s, 66, 75s, 76s, 77, 86s, 87s, 88, 97s, 98s, 99, A2s, A3s, A4s, A5o, A5s, A6s, A7o, A7s, A8o, A8s, A9o, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J6s, J7s, J8s, J9o, J9s, JJ, JTo, JTs, K4s, K5s, K6s, K7s, K8o, K8s, K9o, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, Q6s, Q7s, Q8s, Q9o, Q9s, QJo, QJs, QQ, QTo, QTs, T7s, T8s, T9o, T9s, TT

### BB vs UTG RFI | Divisão Cobre exact chart · BB faces a UTG open
Hero: BB
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: AA, AKo, AKs, KK, QQ
Call: 22, 33, 44, 54s, 55, 65s, 66, 76s, 77, 87s, 88, 97s, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AJo, AJs, AQo, ATs, J9s, JTs, K5s, K6s, K7s, K8s, K9s, KJs, KQo, KTs, Q9s, QJs, QTs, T8s, T9s, TT
Mix 3-Bet 50 / Call 50: AQs, JJ, KQs
Mix Call 50 / Fold 50: 43s, 53s, 64s, 74s, 75s, 86s, ATo, J8s, K2s, K3s, K4s, KJo, Q8s, T7s

### BB vs UTG 4-Bet | Divisão Cobre exact chart · BB 3-bets, UTG 4-bets
Hero: BB
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Villain: UTG
All-in: AA, KK
Call: AKs
Mix All-in 50 / Fold 50: AKo

### BTN RFI | Divisão Cobre exact chart · BTN open
Hero: BTN
Spot: rfi
Opener: BTN
Aggressor: BTN
Raise: 22, 33, 44, 55, 65s, 66, 75s, 76s, 77, 86s, 87s, 88, 96s, 97s, 98o, 98s, 99, A2s, A3s, A4o, A4s, A5o, A5s, A6o, A6s, A7o, A7s, A8o, A8s, A9o, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J5s, J6s, J7s, J8s, J9o, J9s, JJ, JTo, JTs, K2s, K3s, K4s, K5s, K6s, K7s, K8o, K8s, K9o, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, Q2s, Q3s, Q4s, Q5s, Q6s, Q7s, Q8s, Q9o, Q9s, QJo, QJs, QQ, QTo, QTs, T6s, T7s, T8o, T8s, T9o, T9s, TT
Mix Raise 50 / Fold 50: 43s, 54s, 64s, 74s, J4s

### BTN vs BB 3-Bet | Divisão Cobre exact chart · BTN opens, BB 3-bets
Hero: BTN
Spot: vs_3bet
Opener: BTN
Aggressor: BB
Villain: BB
4-Bet: AA, AKs, KK, QQ
All-in: AKo, TT
Call: 77, 88, 99, A5s, AJs, AQo, AQs, ATs, JTs, KJs, KQs, KTs, QJs, QTs
Mix 4-Bet 50 / Call 50: JJ
Mix 4-Bet 50 / Fold 50: AJo, KQo
Mix Call 50 / Fold 50: 55, 65s, 66, 76s, 87s, 98s, A4s, J9s, K9s, Q9s, T9s

### BTN vs CO RFI | Divisão Cobre exact chart · BTN faces a CO open
Hero: BTN
Spot: vs_rfi
Opener: CO
Aggressor: CO
3-Bet: A4s, A5s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATs, JJ, KJs, KK, KQo, KQs, QQ
Call: 66, 77, 88, 99, A9s, JTs, KTs, QJs, QTs, T9s, TT
Mix Call 50 / Fold 50: 22, 33, 44, 55, 76s, 87s, 98s, A7s, A8s, ATo, K9s

### BTN vs CO 4-Bet | Divisão Cobre exact chart · BTN 3-bets, CO 4-bets
Hero: BTN
Spot: vs_4bet
Opener: CO
Aggressor: CO
Villain: CO
All-in: AA, AKo, AKs, KK, QQ
Call: AQs, KQs, TT
Mix All-in 50 / Call 50: JJ
Mix Call 50 / Fold 50: AJs, AQo

### BTN vs MP RFI | Divisão Cobre exact chart · BTN faces a MP open
Hero: BTN
Spot: vs_rfi
Opener: MP
Aggressor: MP
3-Bet: AA, AJs, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 66, 77, 88, 99, A5s, ATs, JTs, KJs, QJs, T9s, TT
Mix Call 50 / Fold 50: 22, 33, 44, 55, 87s, 98s, A4s, A8s, A9s, AJo, KQo, KTs, QTs

### BTN vs MP 4-Bet | Divisão Cobre exact chart · BTN 3-bets, MP 4-bets
Hero: BTN
Spot: vs_4bet
Opener: MP
Aggressor: MP
Villain: MP
All-in: AA, AKo, KK, QQ
Mix All-in 50 / Call 50: AKs
Mix Call 50 / Fold 50: JJ

### BTN vs Raiser + Caller | Divisão Cobre exact chart · in position vs one raiser and one caller
Hero: BTN
Spot: squeeze
Opener: UTG
Aggressor: BTN
Caller: MP
Villain: BTN
Call: 22, 33, 44, 55, 66, 77, 87s, 88, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, J9s, JTs, K9s, KJs, KTs, Q9s, QJs, QTs, T9s
Squeeze: AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, KJo, KK, KQo, KQs, QQ, TT

### BTN vs SB 3-Bet | Divisão Cobre exact chart · BTN opens, SB 3-bets
Hero: BTN
Spot: vs_3bet
Opener: BTN
Aggressor: SB
Villain: SB
4-Bet: AA, AKs, KK, QQ
All-in: AKo, TT
Call: 77, 88, 99, A5s, AJs, AQo, AQs, ATs, JTs, K9s, KJs, KQs, KTs, QJs, QTs, T9s
Mix 4-Bet 50 / Call 50: A8s, A9s, AJo, JJ, KQo
Mix Call 50 / Fold 50: 55, 65s, 66, 76s, 87s, 98s, A4s, A7s, J9s, Q9s

### BTN vs UTG RFI | Divisão Cobre exact chart · BTN faces a UTG open
Hero: BTN
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: AA, AJs, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 66, 77, 88, 99, A5s, ATs, JTs, KJs, QJs, T9s, TT
Mix Call 50 / Fold 50: 22, 33, 44, 55, 87s, 98s, A4s, A8s, A9s, AJo, KQo, KTs, QTs

### BTN vs UTG 4-Bet | Divisão Cobre exact chart · BTN 3-bets, UTG 4-bets
Hero: BTN
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Villain: UTG
All-in: AA, AKo, KK, QQ
Mix All-in 50 / Call 50: AKs
Mix Call 50 / Fold 50: JJ

### CO RFI | Divisão Cobre exact chart · CO open
Hero: CO
Spot: rfi
Opener: CO
Aggressor: CO
Raise: 55, 66, 76s, 77, 87s, 88, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J8s, J9s, JJ, JTo, JTs, K7s, K8s, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, Q8s, Q9s, QJo, QJs, QQ, QTo, QTs, T8s, T9s, TT
Mix Raise 50 / Fold 50: 22, 33, 44, 54s, 65s, 97s, A9o, K5s, K6s, Q7s

### CO vs BB 3-Bet | Divisão Cobre exact chart · CO opens, BB 3-bets
Hero: CO
Spot: vs_3bet
Opener: CO
Aggressor: BB
Villain: BB
4-Bet: AA, AKo, AKs, KK, QQ
Call: 88, 99, AJs, AQs, ATs, JJ, KJs, KQs, TT
Mix 4-Bet 50 / Call 50: AQo
Mix Call 50 / Fold 50: 55, 65s, 66, 76s, 77, A5s, JTs, KTs, QJs, QTs, T9s

### CO vs BTN 3-Bet | Divisão Cobre exact chart · CO opens, BTN 3-bets
Hero: CO
Spot: vs_3bet
Opener: CO
Aggressor: BTN
Villain: BTN
4-Bet: AA, AJo, AKo, AKs, JJ, KK, QQ
Call: 66, 77, 88, 98s, 99, A4s, AJs, AQs, ATs, JTs, KJs, KQo, KQs, KTs, QJs, QTs, T9s
Mix 4-Bet 50 / All-in 50: AQo
Mix 4-Bet 50 / Call 50: A5s
Mix All-in 50 / Call 50: TT

### CO vs MP RFI | Divisão Cobre exact chart · CO faces a MP open
Hero: CO
Spot: vs_rfi
Opener: MP
Aggressor: MP
3-Bet: AA, AJs, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 77, 88, 99, ATs, KJs, QJs, TT
Mix Call 50 / Fold 50: 66, JTs, KTs, QTs

### CO vs MP 4-Bet | Divisão Cobre exact chart · CO 3-bets, MP 4-bets
Hero: CO
Spot: vs_4bet
Opener: MP
Aggressor: MP
Villain: MP
All-in: AA, AKo, KK
Mix All-in 50 / Call 50: AKs, QQ

### CO vs SB 3-Bet | Divisão Cobre exact chart · CO opens, SB 3-bets
Hero: CO
Spot: vs_3bet
Opener: CO
Aggressor: SB
Villain: SB
4-Bet: AA, AKo, AKs, KK, QQ
Call: 88, 99, AJs, AQs, ATs, JJ, KJs, KQs, KTs, TT
Mix 4-Bet 50 / Call 50: AQo
Mix 4-Bet 50 / Fold 50: AJo, KQo
Mix Call 50 / Fold 50: 55, 65s, 66, 76s, 77, A5s, JTs, QJs, QTs, T9s

### CO vs UTG RFI | Divisão Cobre exact chart · CO faces a UTG open
Hero: CO
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: AA, AJs, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 77, 88, 99, ATs, KJs, QJs, TT
Mix Call 50 / Fold 50: 66, JTs, KTs, QTs

### CO vs UTG 4-Bet | Divisão Cobre exact chart · CO 3-bets, UTG 4-bets
Hero: CO
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Villain: UTG
All-in: AA, AKo, KK
Mix All-in 50 / Call 50: AKs, QQ

### IP vs 1 Limp | Divisão Cobre exact chart · in position vs one limper, raise 4.5x
Hero: BTN
Spot: vs_limp
Opener: MP
Aggressor: BTN
Call: 22, 33, 44
Raise: 55, 66, 76s, 77, 87s, 88, 97s, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J8s, J9s, JJ, JTo, JTs, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, Q9s, QJo, QJs, QQ, QTo, QTs, T8s, T9s, TT
Mix Raise 50 / Fold 50: 54s, 65s, 86s, A8o, A9o, J7s, J9o, K4s, K5s, K6s, K7s, K8s, K9o, Q7s, Q8s, Q9o, T7s, T9o

### IP vs 2 Limps | Divisão Cobre exact chart · in position vs two limpers, raise 5.5x
Hero: BTN
Spot: vs_limp
Opener: MP
Aggressor: BTN
Caller: CO
Call: 22, 33, 44, 54s, 55, 65s, 66, 76s, 97s
Raise: 77, 87s, 88, 98s, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J8s, J9s, JJ, JTs, K9s, KJo, KJs, KK, KQo, KQs, KTs, Q9s, QJo, QJs, QQ, QTs, T8s, T9s, TT
Mix Raise 50 / Fold 50: JTo, K7s, K8s, KTo, Q8s, QTo

### MP RFI | Divisão Cobre exact chart · MP open
Hero: MP
Spot: rfi
Opener: MP
Aggressor: MP
Raise: 55, 66, 77, 88, 99, A2s, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, JTs, K8s, K9s, KJo, KJs, KK, KQo, KQs, KTs, Q9s, QJs, QQ, QTs, T9s, TT
Mix Raise 50 / Fold 50: 22, 33, 44, 76s, 87s, 98s, J9s, KTo, QJo

### MP vs BB 3-Bet | Divisão Cobre exact chart · MP opens, BB 3-bets
Hero: MP
Spot: vs_3bet
Opener: MP
Aggressor: BB
Villain: BB
4-Bet: AA, KK
Call: 88, 99, AJs, AKs, AQs, JJ, KQs, TT
Mix All-in 50 / Call 50: AKo, QQ

### MP vs BTN 3-Bet | Divisão Cobre exact chart · MP opens, BTN 3-bets
Hero: MP
Spot: vs_3bet
Opener: MP
Aggressor: BTN
Villain: BTN
4-Bet: AA, AKs, KK, QQ
Call: 88, 99, AJs, AQs, ATs, KJs, KQs, QJs, TT
Mix 4-Bet 50 / Fold 50: AQo
Mix All-in 50 / Call 50: AKo, JJ

### MP vs CO 3-Bet | Divisão Cobre exact chart · MP opens, CO 3-bets
Hero: MP
Spot: vs_3bet
Opener: MP
Aggressor: CO
Villain: CO
4-Bet: AA, AKs, KK, QQ
Call: 88, 99, AJs, AQs, KJs, KQs, QJs, TT
Mix 4-Bet 50 / Fold 50: AQo
Mix All-in 50 / Call 50: AKo, JJ

### MP vs SB 3-Bet | Divisão Cobre exact chart · MP opens, SB 3-bets
Hero: MP
Spot: vs_3bet
Opener: MP
Aggressor: SB
Villain: SB
4-Bet: AA, KK
Call: 88, 99, AJs, AKs, AQs, JJ, KQs, TT
Mix All-in 50 / Call 50: AKo, QQ

### MP vs UTG RFI | Divisão Cobre exact chart · MP faces a UTG open
Hero: MP
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: AA, AJs, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: ATs, TT
Mix Call 50 / Fold 50: 88, 99, KJs, QJs

### MP vs UTG 4-Bet | Divisão Cobre exact chart · MP 3-bets, UTG 4-bets
Hero: MP
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Villain: UTG
All-in: AA, KK
Mix All-in 50 / Call 50: AKs, QQ
Mix All-in 50 / Fold 50: AKo

### SB vs Raiser + Caller | Divisão Cobre exact chart · SB vs one raiser and one caller
Hero: SB
Spot: squeeze
Opener: UTG
Aggressor: SB
Caller: MP
Villain: SB
Call: 77, 88, 99, JTs, KTs, QTs
Squeeze: AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, KJo, KJs, KK, KQo, KQs, QJs, QQ, TT

### SB RFI | Divisão Cobre exact chart · SB open
Hero: SB
Spot: rfi
Opener: SB
Aggressor: SB
Raise: 22, 33, 44, 54s, 55, 64s, 65s, 66, 75s, 76s, 77, 85s, 86s, 87s, 88, 96s, 97s, 98o, 98s, 99, A2s, A3s, A4o, A4s, A5o, A5s, A6o, A6s, A7o, A7s, A8o, A8s, A9o, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, J4s, J5s, J6s, J7s, J8s, J9o, J9s, JJ, JTo, JTs, K2s, K3s, K4s, K5s, K6s, K7s, K8o, K8s, K9o, K9s, KJo, KJs, KK, KQo, KQs, KTo, KTs, Q2s, Q3s, Q4s, Q5s, Q6s, Q7s, Q8s, Q9o, Q9s, QJo, QJs, QQ, QTo, QTs, T6s, T7s, T8o, T8s, T9o, T9s, TT

### SB vs BB 3-Bet | Divisão Cobre exact chart · SB opens, BB 3-bets
Hero: SB
Spot: vs_3bet
Opener: SB
Aggressor: BB
Villain: BB
4-Bet: A4s, AA, AJo, AKs, JJ, KK, KQo, QQ
All-in: AKo, TT
Call: 66, 77, 88, 99, A5s, A8s, A9s, AJs, AQo, AQs, ATs, JTs, K9s, KJs, KQs, KTs, QJs, QTs, T9s
Mix Call 50 / Fold 50: 65s, 76s, 87s, 98s

### SB vs BTN RFI | Divisão Cobre exact chart · SB faces a BTN open
Hero: SB
Spot: vs_rfi
Opener: BTN
Aggressor: BTN
3-Bet: 88, 99, A4s, A5s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATs, JJ, JTs, KJo, KJs, KK, KQo, KQs, KTs, QJs, QQ, QTs, T9s, TT
Mix Call 50 / Fold 50: 55, 66, 77, A9s

### SB vs BTN 4-Bet | Divisão Cobre exact chart · SB 3-bets, BTN 4-bets
Hero: SB
Spot: vs_4bet
Opener: BTN
Aggressor: BTN
Villain: BTN
All-in: AA, AKo, AKs, JJ, KK, QQ
Call: 99, AJs, AQs, KQs, TT

### SB vs CO RFI | Divisão Cobre exact chart · SB faces a CO open
Hero: SB
Spot: vs_rfi
Opener: CO
Aggressor: CO
3-Bet: 99, A5s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATs, JJ, KJs, KK, KQo, KQs, QQ, T9s, TT
Call: 77, 88, JTs, KTs, QJs, QTs

### SB vs CO 4-Bet | Divisão Cobre exact chart · SB 3-bets, CO 4-bets
Hero: SB
Spot: vs_4bet
Opener: CO
Aggressor: CO
Villain: CO
All-in: AA, AKo, AKs, KK, QQ
Call: AQs, JJ, TT

### SB vs MP RFI | Divisão Cobre exact chart · SB faces a MP open
Hero: SB
Spot: vs_rfi
Opener: MP
Aggressor: MP
3-Bet: AA, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 99, AJs, JTs, KJs, QJs, TT
Mix Call 50 / Fold 50: 88, ATs, KQo, KTs, QTs, T9s

### SB vs MP 4-Bet | Divisão Cobre exact chart · SB 3-bets, MP 4-bets
Hero: SB
Spot: vs_4bet
Opener: MP
Aggressor: MP
Villain: MP
All-in: AA, KK
Mix All-in 50 / Call 50: AKs, QQ
Mix Call 50 / Fold 50: AKo

### SB vs UTG RFI | Divisão Cobre exact chart · SB faces a UTG open
Hero: SB
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: AA, AKo, AKs, AQo, AQs, JJ, KK, KQs, QQ
Call: 99, AJs, JTs, KJs, QJs, TT
Mix Call 50 / Fold 50: 88, ATs, KQo, KTs, QTs

### SB vs UTG 4-Bet | Divisão Cobre exact chart · SB 3-bets, UTG 4-bets
Hero: SB
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Villain: UTG
All-in: AA, KK
Mix All-in 50 / Call 50: AKs, QQ
Mix Call 50 / Fold 50: AKo

### UTG RFI | Divisão Cobre exact chart · UTG open
Hero: UTG
Spot: rfi
Opener: UTG
Aggressor: UTG
Raise: 66, 77, 88, 99, A3s, A4s, A5s, A6s, A7s, A8s, A9s, AA, AJo, AJs, AKo, AKs, AQo, AQs, ATo, ATs, JJ, JTs, K9s, KJo, KJs, KK, KQo, KQs, KTs, QJs, QQ, QTs, T9s, TT
Mix Raise 50 / Fold 50: 44, 55, 87s, 98s, A2s, J9s, K8s, KTo, Q9s, QJo

### UTG vs BB 3-Bet | Divisão Cobre exact chart · UTG opens, BB 3-bets
Hero: UTG
Spot: vs_3bet
Opener: UTG
Aggressor: BB
Villain: BB
4-Bet: AA, KK
Call: 88, 99, AJs, AKs, AQs, JJ, KQs, TT
Mix All-in 50 / Call 50: AKo, QQ

### UTG vs BTN 3-Bet | Divisão Cobre exact chart · UTG opens, BTN 3-bets
Hero: UTG
Spot: vs_3bet
Opener: UTG
Aggressor: BTN
Villain: BTN
4-Bet: AA, AKs, KK, QQ
All-in: AKo, JJ
Call: 77, 88, 99, AJs, AQs, ATs, KJs, KQs, QJs, TT
Mix 4-Bet 50 / Fold 50: AQo

### UTG vs CO 3-Bet | Divisão Cobre exact chart · UTG opens, CO 3-bets
Hero: UTG
Spot: vs_3bet
Opener: UTG
Aggressor: CO
Villain: CO
4-Bet: AA, AKs, KK, QQ
All-in: AKo
Call: 88, 99, AJs, AQs, KJs, KQs, QJs, TT
Mix All-in 50 / Call 50: JJ

### UTG vs MP 3-Bet | Divisão Cobre exact chart · UTG opens, MP 3-bets
Hero: UTG
Spot: vs_3bet
Opener: UTG
Aggressor: MP
Villain: MP
4-Bet: AA, KK
All-in: AKo
Call: 88, 99, AJs, AKs, AQs, JJ, TT
Mix All-in 50 / Call 50: QQ

### UTG vs SB 3-Bet | Divisão Cobre exact chart · UTG opens, SB 3-bets
Hero: UTG
Spot: vs_3bet
Opener: UTG
Aggressor: SB
Villain: SB
4-Bet: AA, KK
Call: 88, 99, AJs, AKs, AQs, JJ, KQs, TT
Mix All-in 50 / Call 50: AKo, QQ`;
