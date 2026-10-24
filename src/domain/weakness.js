'use strict';

const WEAKNESS_MIN_ATTEMPTS = 20;
const WEAKNESS_MIN_HANDS = 5;
const WEAKNESS_MIN_WRONG = 3;
const WEAKNESS_MIN_WRONG_HANDS = 2;
const WEAKNESS_LOWER_BOUND = 0.7;
const WEAKNESS_TARGET = 0.8;

function wilsonLowerBound(correct, attempts, z) {
  if (!attempts) return 0;
  const confidence = z || 1.645;
  const p = correct / attempts;
  const z2 = confidence * confidence;
  const centre = p + z2 / (2 * attempts);
  const margin = confidence * Math.sqrt((p * (1 - p) + z2 / (4 * attempts)) / attempts);
  return Math.max(0, (centre - margin) / (1 + z2 / attempts));
}

function weaknessSpotLabel(spot) {
  const group = SPOT_GROUPS.find(item => item.spot === spot);
  return group ? group.label : 'Other';
}

function weaknessOpponent(meta) {
  if (!meta || !meta.spot || meta.spot === 'rfi') return '';
  if (meta.spot === 'vs_limp' || meta.spot === 'squeeze') {
    const positions = [meta.opener, meta.caller]
      .filter(Boolean)
      .filter((pos, index, arr) => arr.indexOf(pos) === index);
    return positions.join(' + ');
  }
  return meta.aggressor || meta.villain || meta.opener || '';
}

function collectWeaknessStats() {
  const byScenario = new Map();
  let totalAttempts = 0;
  let totalCorrect = 0;
  let totalWrong = 0;

  for (const [key, progress] of Object.entries(state.progress || {})) {
    if (!isPlainObject(progress)) continue;
    const separator = key.lastIndexOf('::');
    if (separator <= 0) continue;
    const scenarioName = key.slice(0, separator);
    const hand = key.slice(separator + 2);
    if (!ALL_HAND_SET.has(hand)) continue;
    const sc = state.scenarios[scenarioName];
    if (!sc) continue;
    const meta = resolveScenarioMeta(sc);
    if (!meta.hero) continue;

    const correct = Number.isFinite(progress.correct) ? Math.max(0, progress.correct) : 0;
    const wrong = Number.isFinite(progress.wrong) ? Math.max(0, progress.wrong) : 0;
    const attempts = correct + wrong;
    if (!attempts) continue;

    if (!byScenario.has(scenarioName)) {
      const spot = scenarioSpotGroup(sc);
      byScenario.set(scenarioName, {
        name: scenarioName,
        spot,
        spotLabel: weaknessSpotLabel(spot),
        hero: meta.hero,
        opponent: weaknessOpponent(meta),
        attempts: 0,
        correct: 0,
        wrong: 0,
        hands: new Set(),
        wrongHands: new Set(),
        handStats: new Map(),
      });
    }

    const group = byScenario.get(scenarioName);
    group.attempts += attempts;
    group.correct += correct;
    group.wrong += wrong;
    group.hands.add(hand);
    if (wrong > 0) group.wrongHands.add(hand);

    const handStats = group.handStats.get(hand) || { attempts: 0, correct: 0, wrong: 0 };
    handStats.attempts += attempts;
    handStats.correct += correct;
    handStats.wrong += wrong;
    group.handStats.set(hand, handStats);

    totalAttempts += attempts;
    totalCorrect += correct;
    totalWrong += wrong;
  }

  const groups = [];
  for (const group of byScenario.values()) {
    const accuracy = group.attempts ? group.correct / group.attempts : 0;
    const lower = wilsonLowerBound(group.correct, group.attempts);
    const distinctHands = group.hands.size;
    const wrongHands = group.wrongHands.size;
    let worstHand = null;
    for (const [hand, handStats] of group.handStats) {
      if (!worstHand || handStats.wrong > worstHand.wrong ||
          (handStats.wrong === worstHand.wrong && handStats.attempts < worstHand.attempts)) {
        worstHand = { hand, attempts: handStats.attempts, wrong: handStats.wrong };
      }
    }
    const eligible = group.attempts >= WEAKNESS_MIN_ATTEMPTS && distinctHands >= WEAKNESS_MIN_HANDS;
    const needsTraining = eligible && group.wrong >= WEAKNESS_MIN_WRONG &&
      wrongHands >= WEAKNESS_MIN_WRONG_HANDS && lower < WEAKNESS_LOWER_BOUND;
    const deficiency = Math.max(0, (WEAKNESS_TARGET - lower) / WEAKNESS_TARGET);
    const volume = group.wrong / (group.wrong + 8);
    const priority = needsTraining ? Math.round(100 * deficiency * volume) : 0;
    groups.push({
      ...group,
      accuracy,
      lower,
      distinctHands,
      wrongHands,
      eligible,
      needsTraining,
      priority,
      worstHand,
    });
  }

  const weaknesses = groups
    .filter(group => group.needsTraining)
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      if (a.lower !== b.lower) return a.lower - b.lower;
      return a.name.localeCompare(b.name);
    });

  const eligible = groups.filter(group => group.eligible);
  const closest = [...groups].sort((a, b) => {
    if (b.attempts !== a.attempts) return b.attempts - a.attempts;
    return b.distinctHands - a.distinctHands;
  })[0] || null;

  return {
    groups,
    eligible,
    weaknesses,
    closest,
    totals: {
      attempts: totalAttempts,
      correct: totalCorrect,
      wrong: totalWrong,
      accuracy: totalAttempts ? totalCorrect / totalAttempts : 0,
    },
  };
}
