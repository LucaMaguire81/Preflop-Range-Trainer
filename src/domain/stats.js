'use strict';

function formatStatCount(value) {
  return value > 0 ? String(value) : '0';
}

function formatStatAccuracy(correct, wrong) {
  const denominator = correct + wrong;
  return denominator > 0 ? Math.round((correct / denominator) * 100) + '%' : 'N/A';
}

function iterateProgress(callback) {
  for (const [key, progress] of Object.entries(state.progress || {})) {
    if (!isPlainObject(progress)) continue;
    const separator = key.lastIndexOf('::');
    if (separator <= 0) continue;
    const scenarioName = key.slice(0, separator);
    const hand = key.slice(separator + 2);
    if (!ALL_HAND_SET.has(hand)) continue;
    const sc = state.scenarios[scenarioName];
    if (!sc) continue;
    const correct = Number.isFinite(progress.correct) ? Math.max(0, progress.correct) : 0;
    const wrong = Number.isFinite(progress.wrong) ? Math.max(0, progress.wrong) : 0;
    let seen = Number.isFinite(progress.seen) ? Math.max(0, progress.seen) : 0;
    if (seen === 0 && (correct || wrong)) seen = correct + wrong;
    if (seen === 0 && !correct && !wrong) continue;
    callback({ key, scenarioName, hand, sc, progress, correct, wrong, seen });
  }
}

function computeCumulativeStats() {
  const totals = { seen: 0, correct: 0, wrong: 0 };
  const byPosition = {};
  for (const pos of POSITIONS) byPosition[pos] = { seen: 0, correct: 0, wrong: 0 };

  iterateProgress(({ sc, correct, wrong, seen }) => {
    const hero = scenarioHero(sc);
    if (!hero || !VALID_POSITION_SET.has(hero)) return;
    totals.seen += seen;
    totals.correct += correct;
    totals.wrong += wrong;
    byPosition[hero].seen += seen;
    byPosition[hero].correct += correct;
    byPosition[hero].wrong += wrong;
  });

  return { totals, byPosition };
}
