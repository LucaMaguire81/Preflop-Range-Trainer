'use strict';

function getDrillScenarios() {
  if (drillFocus) {
    const sc = state.scenarios[drillFocus.scenarioName];
    return sc ? [sc] : [];
  }
  const filter = getPositionFilter();
  const scenarios = Object.values(state.scenarios);
  if (filter === 'all') return scenarios;
  return scenarios.filter((sc) => scenarioHero(sc) === filter);
}

function actionHandsInScenario(sc, actionNorm) {
  const hands = new Set();
  for (const action of sc.actions) {
    if (normAction(action.display) !== actionNorm) continue;
    for (const hand of action.hands) hands.add(hand);
  }
  if (sc.mix) {
    for (const [hand, parts] of Object.entries(sc.mix)) {
      if (parts.some((part) => part.norm === actionNorm && part.weight > 0)) hands.add(hand);
    }
  }
  return hands;
}

let scenarioIndexCache = null;
let poolCache = null;

function invalidateDrillCaches() {
  scenarioIndexCache = null;
  poolCache = null;
}

function getScenarioIndex() {
  if (scenarioIndexCache && scenarioIndexCache.ref === state.scenarios) return scenarioIndexCache;
  const bySpotHero = new Map();
  const bySpotHeroOpener = new Map();
  for (const sc of Object.values(state.scenarios)) {
    const meta = resolveScenarioMeta(sc);
    if (!meta.spot || !meta.hero) continue;
    const heroKey = meta.spot + '|' + meta.hero;
    if (!bySpotHero.has(heroKey)) bySpotHero.set(heroKey, sc);
    for (const opponent of [meta.opener, meta.aggressor, meta.villain]) {
      if (!opponent) continue;
      const opponentKey = meta.spot + '|' + meta.hero + '|' + opponent;
      if (!bySpotHeroOpener.has(opponentKey)) bySpotHeroOpener.set(opponentKey, sc);
    }
  }
  scenarioIndexCache = { ref: state.scenarios, bySpotHero, bySpotHeroOpener };
  return scenarioIndexCache;
}

function openingRangeForHero(hero) {
  const rfi = getScenarioIndex().bySpotHero.get('rfi|' + hero);
  return rfi ? new Set(rfi.inRange) : null;
}

function threeBetRangeFor(hero, opener) {
  const source = getScenarioIndex().bySpotHeroOpener.get('vs_rfi|' + hero + '|' + opener);
  if (!source) return null;
  let hands = actionHandsInScenario(source, '3bet');
  if (!hands.size) {
    for (const action of source.actions) {
      if (actionCategory(action.display) !== 'Raise') continue;
      for (const hand of action.hands) hands.add(hand);
    }
    if (source.mix) {
      for (const [hand, parts] of Object.entries(source.mix)) {
        if (parts.some((part) => actionCategory(part.display) === 'Raise' && part.weight > 0))
          hands.add(hand);
      }
    }
  }
  return hands.size ? hands : null;
}

function priorRangeForScenario(sc) {
  const meta = resolveScenarioMeta(sc);
  if (meta.spot === 'vs_3bet' || meta.spot === 'vs_squeeze') return openingRangeForHero(meta.hero);
  if (meta.spot === 'vs_4bet')
    return threeBetRangeFor(meta.hero, meta.opener || meta.aggressor || meta.villain);
  return null;
}

function getPool() {
  const includeFold = !!state.settings.includeFold;
  const filter = getPositionFilter();
  const focusKey = drillFocus
    ? drillFocus.scenarioName + '|' + (drillFocus.hands || []).join(',')
    : '';
  if (
    poolCache &&
    poolCache.ref === state.scenarios &&
    poolCache.includeFold === includeFold &&
    poolCache.filter === filter &&
    poolCache.focusKey === focusKey
  ) {
    return poolCache.pool;
  }

  const pool = [];
  const scs = getDrillScenarios();
  const focusHands =
    drillFocus && Array.isArray(drillFocus.hands) && drillFocus.hands.length
      ? new Set(drillFocus.hands)
      : null;
  for (const sc of scs) {
    const available = new Set(getAvailableActions(sc));
    const priorHands = priorRangeForScenario(sc);
    const hands = includeFold ? ALL_HANDS : sc.inRange;
    for (const hand of hands) {
      if (focusHands && !focusHands.has(hand)) continue;
      if (priorHands && !priorHands.has(hand)) continue;
      const category = actionCategory(sc.handAction[hand] || 'Fold');
      if (!available.has(category)) continue;
      pool.push({ sc, hand, key: sc.name + '::' + hand });
    }
  }
  poolCache = { ref: state.scenarios, includeFold, filter, focusKey, pool };
  return pool;
}

function srsInfo(item, now) {
  const progress = state.progress[item.key];
  const seen = progress && Number.isFinite(progress.seen) ? Math.max(0, progress.seen) : 0;
  const due = progress && Number.isFinite(progress.due) ? progress.due : 0;
  const wrong = progress && Number.isFinite(progress.wrong) ? Math.max(0, progress.wrong) : 0;
  const fresh = !progress || seen === 0;
  const dueNow = !fresh && due <= now;
  return {
    progress,
    seen,
    due,
    wrong,
    fresh,
    dueNow,
    future: !fresh && !dueNow,
  };
}

function getSrsCounts(pool, now) {
  const time = Number.isFinite(now) ? now : Date.now();
  const counts = { due: 0, fresh: 0, future: 0, total: pool.length };
  for (const item of pool) {
    const info = srsInfo(item, time);
    if (info.dueNow) counts.due++;
    else if (info.fresh) counts.fresh++;
    else counts.future++;
  }
  return counts;
}

function selectSessionItems(pool, size, now) {
  const time = Number.isFinite(now) ? now : Date.now();
  const ranked = pool.map((item, index) => {
    const info = srsInfo(item, time);
    let priority;
    let failed = 0;
    if (info.dueNow) {
      priority = 0;
      failed = info.wrong > 0 || (info.progress && (info.progress.box || 0) === 0) ? 0 : 1;
    } else if (info.fresh) {
      priority = 1;
    } else {
      priority = 2;
    }
    return { item, index, priority, failed, due: info.due };
  });
  ranked.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.failed !== b.failed) return a.failed - b.failed;
    if (a.due !== b.due) return a.due - b.due;
    return a.index - b.index;
  });
  if (ranked.length > 1 && ranked[0].item.key === lastKey) {
    const swapIndex = ranked.findIndex(
      (entry, index) => index > 0 && entry.priority === ranked[0].priority,
    );
    if (swapIndex > 0) {
      const first = ranked[0];
      ranked[0] = ranked[swapIndex];
      ranked[swapIndex] = first;
    }
  }
  const limit = size > 0 ? Math.min(size, ranked.length) : ranked.length;
  return ranked.slice(0, limit).map((entry) => entry.item);
}

function buildSessionQueue(now) {
  const configured = state.settings && state.settings.sessionSize;
  const size =
    configured === 0 || configured === 20 || configured === 50 || configured === 100
      ? configured
      : 50;
  return selectSessionItems(getPool(), size, now);
}

function recordAnswer(sc, hand, chosenAction, now) {
  const timestamp = Number.isFinite(now) ? now : Date.now();
  const key = sc.name + '::' + hand;
  const correctParts = correctActionsFor(sc, hand);
  const correctCategories = new Set(correctParts.map((part) => actionCategory(part.display)));
  const chosenCategory = actionCategory(chosenAction);
  const isCorrect = correctCategories.has(chosenCategory);

  const progress = isPlainObject(state.progress[key]) ? state.progress[key] : {};
  progress.box = Number.isFinite(progress.box) ? progress.box : 0;
  progress.seen = Number.isFinite(progress.seen) ? progress.seen : 0;
  progress.correct = Number.isFinite(progress.correct) ? progress.correct : 0;
  progress.wrong = Number.isFinite(progress.wrong) ? progress.wrong : 0;
  progress.seen += 1;
  progress.last = timestamp;

  if (isCorrect) {
    progress.correct += 1;
    progress.box = Math.min(progress.box + 1, INTERVALS.length - 1);
    progress.due = timestamp + INTERVALS[progress.box];
    session.correct++;
    session.streak++;
    mistakes = mistakes.filter((itemKey) => itemKey !== key);
  } else {
    progress.wrong += 1;
    progress.box = 0;
    progress.due = timestamp;
    session.wrong++;
    session.streak = 0;
    if (!mistakes.includes(key)) mistakes.push(key);
  }
  session.total++;
  state.progress[key] = progress;
  return { key, isCorrect, correctParts, correctCategories, chosenCategory, progress };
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
