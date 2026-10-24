'use strict';

const SAMPLE_TEXT = `### UTG RFI | Example opening range (illustrative, not solver-exact)
Hero: UTG
Spot: rfi
Opener: UTG
Aggressor: UTG
Raise: 77+, ATs+, KJs+, QJs, JTs, T9s, AJo+, KQo

### MP RFI | Example opening range
Hero: MP
Spot: rfi
Opener: MP
Aggressor: MP
Raise: 66+, A9s+, KTs+, QTs+, JTs, T9s, 98s, ATo+, KJo+, QJo

### CO RFI | Example opening range
Hero: CO
Spot: rfi
Opener: CO
Aggressor: CO
Raise: 55+, A2s+, K9s+, Q9s+, J9s+, T8s+, 97s+, 87s, 76s, 65s, A9o+, KTo+, QTo+, JTo

### BTN RFI | Example opening range
Hero: BTN
Spot: rfi
Opener: BTN
Aggressor: BTN
Raise: 22+, A2s+, K2s+, Q5s+, J7s+, T7s+, 96s+, 85s+, 75s+, 64s+, 54s, A2o+, K7o+, Q8o+, J8o+, T8o+, 98o, 87o

### SB RFI | Example 3-bet-or-fold range
Hero: SB
Spot: rfi
Opener: SB
Aggressor: SB
Raise: 22+, A2s+, K2s+, Q2s+, J4s+, T5s+, 95s+, 84s+, 74s+, 63s+, 53s+, 43s, A2o+, K5o+, Q7o+, J8o+, T8o+, 98o, 87o, 76o

### BB vs BTN RFI | Facing a button open
Hero: BB
Spot: vs_rfi
Opener: BTN
Aggressor: BTN
3-Bet: TT+, AQs+, AKo, A5s-A2s, KQs
Call: 22-99, A6s-AJs, KTs-KJs, QTs-QJs, JTs, T9s, 98s, 87s, 76s, AJo-AQo, KJo+, QJo

### MP vs UTG RFI | Facing an UTG open
Hero: MP
Spot: vs_rfi
Opener: UTG
Aggressor: UTG
3-Bet: QQ+, AKs, AKo, A5s
Call: 77-JJ, AQs, AJs, ATs, KQs, KJs, QJs, JTs, T9s, 98s, AQo

### CO vs MP RFI | Facing a middle-position open
Hero: CO
Spot: vs_rfi
Opener: MP
Aggressor: MP
3-Bet: JJ+, AQs+, AKo, A5s-A4s, KQs
Call: 66-TT, A9s-AJs, KTs-KJs, QTs-QJs, JTs, T9s, 98s, 87s, AJo-AQo, KJo+, QJo

### BTN vs CO RFI | Facing a cutoff open
Hero: BTN
Spot: vs_rfi
Opener: CO
Aggressor: CO
3-Bet: TT+, AJs+, KQs, AKo, A5s-A3s, KQo
Call: 22-99, A6s-ATs, KTs-KJs, QTs-QJs, JTs, T9s, 98s, 87s, 76s, AJo-AQo, KJo, QJo

### SB vs BTN RFI | 3-bet or fold
Hero: SB
Spot: vs_rfi
Opener: BTN
Aggressor: BTN
3-Bet: 22+, A2s+, K5s+, Q8s+, J9s+, T9s, 98s, A5o+, K9o+, QTo+, JTo

### BB vs SB RFI | Facing a small-blind open
Hero: BB
Spot: vs_rfi
Opener: SB
Aggressor: SB
3-Bet: 22+, A2s+, K7s+, Q9s+, J9s+, T9s, 98s, A8o+, KTo+, QTo+, JTo
Call: A2o-A7o, K2o-K9o, Q2o-Q9o, J2o-J9o, T2o-T9o, 92o-98o, 82o-87o, 72o-76o, 62o-65o, 52o-54o, 42o-43o, 32o

### CO vs BTN 3-Bet | Facing a 3-bet (4-bet spot)
Hero: CO
Spot: vs_3bet
Opener: CO
Aggressor: BTN
4-Bet: QQ+, AKs, AKo, A5s, A4s
Call: 22-JJ, AQs, AJs, ATs, KQs, KJs, QJs, JTs, T9s, 98s, 87s, AQo

### BTN Squeeze vs UTG open + MP call | Squeeze spot
Hero: BTN
Spot: squeeze
Opener: UTG
Aggressor: BTN
Caller: MP
Squeeze: TT+, AQs+, AKo, A5s-A2s, KQs, KQo
Call: 22-99, A6s-AJs, KTs-KJs, QTs-QJs, JTs, T9s, 98s, 87s, 76s, AJo-AQo, KJo, QJo
`;
