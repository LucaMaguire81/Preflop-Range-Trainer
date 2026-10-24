'use strict';

function getDrillScenarios() {
  if (drillFocus) {
    const sc = state.scenarios[drillFocus.scenarioName];
    return sc ? [sc] : [];
  }
  const filter = getPositionFilter();
  const scenarios = Object.values(state.scenarios);
  if (filter === 'all') return scenarios;
  return scenarios.filter(sc => scenarioHero(sc) === filter);
}

function actionHandsInScenario(sc, actionNorm) {
  const hands = new Set();
  for (const action of sc.actions) {
    if (normAction(action.display) !== actionNorm) continue;
    for (const hand of action.hands) hands.add(hand);
  }
  if (sc.mix) {
    for (const [hand, parts] of Object.entries(sc.mix)) {
      if (parts.some(part => part.norm === actionNorm && part.weight > 0)) hands.add(hand);
    }
  }
  return hands;
}

function findScenarioByMeta(predicate) {
  for (const sc of Object.values(state.scenarios)) {
    const meta = resolveScenarioMeta(sc);
    if (predicate(sc, meta)) return sc;
  }
  return null;
}

function openingRangeForHero(hero) {
  const rfi = findScenarioByMeta((sc, meta) => meta.spot === 'rfi' && meta.hero === hero);
  return rfi ? new Set(rfi.inRange) : null;
}

function threeBetRangeFor(hero, opener) {
  const source = findScenarioByMeta((sc, meta) =>
    meta.spot === 'vs_rfi' && meta.hero === hero &&
    (meta.opener === opener || meta.aggressor === opener));
  if (!source) return null;
  let hands = actionHandsInScenario(source, '3bet');
  if (!hands.size) {
    for (const action of source.actions) {
      if (actionCategory(action.display) !== 'Raise') continue;
      for (const hand of action.hands) hands.add(hand);
    }
    if (source.mix) {
      for (const [hand, parts] of Object.entries(source.mix)) {
        if (parts.some(part => actionCategory(part.display) === 'Raise' && part.weight > 0)) hands.add(hand);
      }
    }
  }
  return hands.size ? hands : null;
}

function priorRangeForScenario(sc) {
  const meta = resolveScenarioMeta(sc);
  if (meta.spot === 'vs_3bet' || meta.spot === 'vs_squeeze') return openingRangeForHero(meta.hero);
  if (meta.spot === 'vs_4bet') return threeBetRangeFor(meta.hero, meta.opener || meta.aggressor || meta.villain);
  return null;
}

function getPool() {
  const pool = [];
  const scs = getDrillScenarios();
  const includeFold = !!state.settings.includeFold;
  for (const sc of scs) {
    const available = new Set(getAvailableActions(sc));
    const priorHands = priorRangeForScenario(sc);
    const hands = includeFold ? ALL_HANDS : sc.inRange;
    for (const hand of hands) {
      if (priorHands && !priorHands.has(hand)) continue;
      const category = actionCategory(sc.handAction[hand] || 'Fold');
      if (!available.has(category)) continue;
      pool.push({ sc, hand, key: sc.name + '::' + hand });
    }
  }
  return pool;
}

function buildSessionQueue() {
  const queue = getPool().map(item => ({ sc: item.sc, hand: item.hand, key: item.key }));
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  return queue;
}

function pickQuestion(pool) {
  if (!pool.length) return null;
  const now = Date.now();
  const byKey = new Map(pool.map(item => [item.key, item]));

  if (mistakes.length && Math.random() < 0.45) {
    const valid = mistakes.map(key => byKey.get(key)).filter(Boolean);
    if (valid.length) {
      let choice = valid[Math.floor(Math.random() * valid.length)];
      if (valid.length > 1 && choice.key === lastKey) {
        choice = valid[(valid.indexOf(choice) + 1) % valid.length];
      }
      mistakes = mistakes.filter(key => key !== choice.key);
      return choice;
    }
  }

  const due = pool.filter(item => {
    const p = state.progress[item.key];
    return !p || (p.due || 0) <= now;
  });

  let candidates = due;
  if (!candidates.length) {
    candidates = [...pool]
      .sort((a, b) => ((state.progress[a.key] && state.progress[a.key].due) || 0) - ((state.progress[b.key] && state.progress[b.key].due) || 0))
      .slice(0, Math.max(1, Math.ceil(pool.length * 0.25)));
  }

  const filtered = candidates.length > 1 ? candidates.filter(item => item.key !== lastKey) : candidates;
  return filtered[Math.floor(Math.random() * filtered.length)];
}

function makeCards(hand) {
  const info = handInfoForDisplay(hand);
  const suits = ['♠', '♥', '♦', '♣'];
  let suit1;
  let suit2;
  if (info.kind === 's') {
    suit1 = suits[Math.floor(Math.random() * suits.length)];
    suit2 = suit1;
  } else {
    suit1 = suits[Math.floor(Math.random() * suits.length)];
    do {
      suit2 = suits[Math.floor(Math.random() * suits.length)];
    } while (suit2 === suit1);
  }
  return [
    { rank: info.hi, suit: suit1 },
    { rank: info.lo, suit: suit2 },
  ];
}
