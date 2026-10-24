'use strict';

function isInPosition(hero, villain) {
  const heroIdx = POSTFLOP_ORDER.indexOf(hero);
  const villainIdx = POSTFLOP_ORDER.indexOf(villain);
  return heroIdx !== -1 && villainIdx !== -1 && heroIdx > villainIdx;
}

function formatBb(value) {
  return String(value) + 'bb';
}

function getScenarioSizing(meta) {
  const spot = meta && meta.spot;
  const hero = meta && meta.hero;
  const opener = meta && meta.opener;
  const aggressor = (meta && (meta.aggressor || meta.villain)) || null;
  const openPos = opener || hero;
  const openSize = openPos === 'SB' ? 3 : 2.5;

  let threeBetPos = null;
  let threeBetOpener = null;
  if (spot === 'vs_rfi') {
    threeBetPos = hero;
    threeBetOpener = opener;
  } else if (spot === 'vs_3bet') {
    threeBetPos = aggressor;
    threeBetOpener = hero;
  } else if (spot === 'vs_4bet') {
    threeBetPos = hero;
    threeBetOpener = opener;
  }
  const threeBet =
    threeBetPos && threeBetOpener ? (isInPosition(threeBetPos, threeBetOpener) ? 7.5 : 10) : 10;
  const fourBet = spot === 'vs_squeeze' ? 24 : 20;
  const squeeze = 11;
  const allIn = 100;

  let raiseSize = openSize;
  let raiseLabel = 'Raise ' + formatBb(openSize);
  let callSize = openSize;
  let potNote;

  if (spot === 'rfi') {
    raiseSize = openSize;
    raiseLabel = 'Open ' + formatBb(openSize);
    callSize = openSize;
    potNote = 'Open ' + formatBb(openSize);
  } else if (spot === 'vs_rfi') {
    raiseSize = threeBet;
    raiseLabel = '3-Bet ' + formatBb(threeBet);
    callSize = openSize;
    potNote = 'Open ' + formatBb(openSize) + ' · 3-Bet ' + formatBb(threeBet);
  } else if (spot === 'vs_3bet') {
    raiseSize = fourBet;
    raiseLabel = '4-Bet ' + formatBb(fourBet);
    callSize = threeBet;
    potNote =
      'Open ' +
      formatBb(openSize) +
      ' · 3-Bet ' +
      formatBb(threeBet) +
      ' · 4-Bet ' +
      formatBb(fourBet);
  } else if (spot === 'vs_4bet') {
    raiseSize = allIn;
    raiseLabel = '5-Bet All-in ' + formatBb(allIn);
    callSize = fourBet;
    potNote =
      'Open ' +
      formatBb(openSize) +
      ' · 3-Bet ' +
      formatBb(threeBet) +
      ' · 4-Bet ' +
      formatBb(fourBet) +
      ' · All-in ' +
      formatBb(allIn);
  } else if (spot === 'vs_limp') {
    raiseSize = 4.5;
    raiseLabel = 'Raise ' + formatBb(raiseSize);
    callSize = 1;
    potNote = 'Limp ' + formatBb(1);
  } else if (spot === 'squeeze') {
    raiseSize = squeeze;
    raiseLabel = 'Squeeze ' + formatBb(squeeze);
    callSize = openSize;
    potNote =
      'Open ' +
      formatBb(openSize) +
      ' · Call ' +
      formatBb(openSize) +
      ' · Squeeze ' +
      formatBb(squeeze);
  } else if (spot === 'vs_squeeze') {
    raiseSize = fourBet;
    raiseLabel = '4-Bet ' + formatBb(fourBet);
    callSize = squeeze;
    potNote =
      'Open ' +
      formatBb(openSize) +
      ' · Call ' +
      formatBb(openSize) +
      ' · Squeeze ' +
      formatBb(squeeze) +
      ' · 4-Bet ' +
      formatBb(fourBet);
  } else {
    potNote = '';
  }

  return {
    spot,
    hero,
    opener,
    aggressor,
    openSize,
    threeBet,
    fourBet,
    squeeze,
    allIn,
    raiseSize,
    callSize,
    potNote,
    openLabel: 'Open ' + formatBb(openSize),
    threeBetLabel: '3-Bet ' + formatBb(threeBet),
    fourBetLabel: '4-Bet ' + formatBb(fourBet),
    squeezeLabel: 'Squeeze ' + formatBb(squeeze),
    allInLabel: 'All-in ' + formatBb(allIn),
    raiseLabel,
    callLabel: 'Call ' + formatBb(callSize),
  };
}

function badgeLabel(action, sizing) {
  const norm = normAction(action);
  if (!norm) return action;
  if (norm === 'fold') return 'Fold';
  if (norm === 'toact') return 'To act';
  if (norm === 'waiting') return 'Waiting';
  if (norm === 'call') return sizing.callLabel;
  if (norm === 'open' || norm === 'rfi') return sizing.openLabel;
  if (norm === 'raise') return sizing.raiseLabel;
  if (norm === '5bet') return sizing.allInLabel;
  if (norm === '3bet') return sizing.threeBetLabel;
  if (norm === '4bet') return sizing.fourBetLabel;
  if (norm === 'squeeze') return sizing.squeezeLabel;
  if (norm === 'allin' || norm === 'jam' || norm === 'shove') return sizing.allInLabel;
  return action;
}

function betAmountForBadge(badge, sizing) {
  const norm = normAction(badge);
  if (norm === 'open' || norm === 'raise' || norm === 'rfi') return sizing.openSize;
  if (norm === '3bet') return sizing.threeBet;
  if (norm === '4bet') return sizing.fourBet;
  if (norm === 'squeeze') return sizing.squeeze;
  if (norm === 'call') return sizing.callSize;
  if (norm === 'allin' || norm === 'jam' || norm === 'shove' || norm === '5bet')
    return sizing.allIn;
  return 0;
}

function actionCategory(action) {
  const norm = normAction(action);
  if (norm === 'fold') return 'Fold';
  if (norm === 'call') return 'Call';
  if (norm === 'allin' || norm === 'jam' || norm === 'shove' || norm === '5bet') return 'All-in';
  return 'Raise';
}

function getAvailableActions(sc) {
  const categories = new Set(['Fold']);
  for (const action of sc.actions || []) categories.add(actionCategory(action.display));
  if (sc.mix) {
    for (const parts of Object.values(sc.mix)) {
      for (const part of parts) categories.add(actionCategory(part.display));
    }
  }
  return ACTION_ORDER.filter((action) => categories.has(action));
}

function actionButtonLabel(category, sc) {
  const meta = resolveScenarioMeta(sc);
  const sizing = getScenarioSizing(meta);
  if (category === 'Fold') return 'Fold';
  if (category === 'Call')
    return meta.spot === 'rfi' ? 'Call' : 'Call ' + formatBb(sizing.callSize);
  if (category === 'Raise') return sizing.raiseLabel;
  if (category === 'All-in') return 'All-in ' + formatBb(sizing.allIn);
  return category;
}

function handMix(sc, hand) {
  const mix = sc && sc.mix && sc.mix[hand];
  return Array.isArray(mix) && mix.length ? mix : null;
}

function correctActionsFor(sc, hand) {
  return handMix(sc, hand) || [{ display: sc.handAction[hand] || 'Fold', weight: 1 }];
}

function correctActionLabel(sc, hand) {
  const sizing = getScenarioSizing(resolveScenarioMeta(sc));
  const mix = handMix(sc, hand);
  if (!mix) return badgeLabel(sc.handAction[hand] || 'Fold', sizing);
  return mix
    .map((part) => badgeLabel(part.display, sizing) + ' (' + Math.round(part.weight * 100) + '%)')
    .join(' / ');
}

function normalizePositionValue(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase();
  return VALID_POSITION_SET.has(normalized) ? normalized : null;
}

function normalizeSpotValue(value) {
  if (typeof value !== 'string') return null;
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return VALID_SPOT_SET.has(normalized) ? normalized : null;
}

function positionTokens(name) {
  const text = String(name || '').toUpperCase();
  const out = [];
  const re = /\b(UTG|MP|CO|BTN|SB|BB)\b/g;
  let match;
  while ((match = re.exec(text))) out.push({ pos: match[1], index: match.index });
  return out;
}

function inferScenarioMeta(name) {
  const text = String(name || '');
  const upper = text.toUpperCase();
  const tokens = positionTokens(text);
  const out = {};
  if (!tokens.length) return out;

  const first = tokens[0].pos;
  const vsIndex = upper.search(/\bVS\b/);
  const hasVs = vsIndex !== -1;
  const afterVs = hasVs ? (tokens.find((t) => t.index > vsIndex) || {}).pos || null : null;
  const hasSqueeze = /\bSQUEEZE\b/.test(upper);
  const has4Bet = /\b4[\s-]?BET\b/.test(upper);
  const has3Bet = /\b3[\s-]?BET\b/.test(upper);
  const hasRfi = /\bRFI\b|\bOPEN\b|\bRAISE\b/.test(upper);
  const startsWithSqueeze = new RegExp('^\\s*' + first + '\\s+SQUEEZE\\b').test(upper);

  if (hasSqueeze) {
    out.spot = startsWithSqueeze ? 'squeeze' : hasVs ? 'vs_squeeze' : 'squeeze';
  } else if (has4Bet) {
    out.spot = 'vs_4bet';
  } else if (has3Bet) {
    out.spot = 'vs_3bet';
  } else if (hasRfi) {
    out.spot = hasVs ? 'vs_rfi' : 'rfi';
  } else if (hasVs) {
    out.spot = 'vs_rfi';
  }

  out.hero = first;
  const callerMatch = /\b(UTG|MP|CO|BTN|SB|BB)\s+(?:CALL|CALLS|CALLED)\b/.exec(upper);
  const caller = callerMatch ? callerMatch[1] : null;

  if (out.spot === 'rfi') {
    out.opener = first;
    out.aggressor = first;
  } else if (out.spot === 'vs_rfi') {
    out.opener = afterVs || (tokens[1] && tokens[1].pos) || null;
    out.aggressor = out.opener;
  } else if (out.spot === 'vs_3bet') {
    out.opener = first;
    out.aggressor = afterVs || (tokens[1] && tokens[1].pos) || null;
    out.villain = out.aggressor;
  } else if (out.spot === 'vs_4bet') {
    out.aggressor = afterVs || (tokens[1] && tokens[1].pos) || null;
    out.villain = out.aggressor;
    const heroIdx = POSITIONS.indexOf(first);
    const villainIdx = POSITIONS.indexOf(out.villain);
    out.opener = null;
    for (let i = 0; i < heroIdx; i++) {
      if (i !== villainIdx) {
        out.opener = POSITIONS[i];
        break;
      }
    }
  } else if (out.spot === 'squeeze') {
    out.opener = afterVs || (tokens[1] && tokens[1].pos) || null;
    out.caller = caller;
    out.aggressor = first;
    out.villain = first;
  } else if (out.spot === 'vs_squeeze') {
    out.opener = first;
    out.aggressor = afterVs || (tokens[1] && tokens[1].pos) || null;
    out.villain = out.aggressor;
    out.caller = caller;
  }
  return out;
}

let scenarioMetaCache = new WeakMap();

function resolveScenarioMeta(sc) {
  const cacheable = sc && typeof sc === 'object';
  if (cacheable && scenarioMetaCache.has(sc)) return scenarioMetaCache.get(sc);
  const meta = isPlainObject(sc && sc.meta) ? sc.meta : {};
  const inferred = inferScenarioMeta(sc && sc.name);
  const out = {};
  for (const key of ['hero', 'spot', 'opener', 'aggressor', 'caller', 'villain']) {
    const metaValue =
      key === 'spot' ? normalizeSpotValue(meta[key]) : normalizePositionValue(meta[key]);
    if (metaValue) out[key] = metaValue;
    else if (inferred[key]) out[key] = inferred[key];
  }

  if (out.spot === 'rfi') {
    if (!out.opener) out.opener = out.hero;
    if (!out.aggressor) out.aggressor = out.opener;
  } else if (out.spot === 'vs_rfi') {
    if (!out.aggressor) out.aggressor = out.opener;
  } else if (out.spot === 'vs_3bet') {
    if (!out.opener) out.opener = out.hero;
    if (!out.aggressor) out.aggressor = out.villain;
    if (!out.villain) out.villain = out.aggressor;
  } else if (out.spot === 'vs_4bet') {
    if (!out.aggressor) out.aggressor = out.villain;
    if (!out.villain) out.villain = out.aggressor;
  } else if (out.spot === 'squeeze') {
    if (!out.aggressor) out.aggressor = out.hero;
    if (!out.villain) out.villain = out.aggressor;
  } else if (out.spot === 'vs_squeeze') {
    if (!out.aggressor) out.aggressor = out.villain;
    if (!out.villain) out.villain = out.aggressor;
    if (!out.opener) out.opener = out.hero;
  }

  const warnings = [];
  if (!out.hero) warnings.push('Hero position could not be determined.');
  if (!out.spot) warnings.push('Spot could not be determined.');
  const result = { ...out, warnings };
  if (cacheable) scenarioMetaCache.set(sc, result);
  return result;
}

function invalidateScenarioCaches() {
  scenarioMetaCache = new WeakMap();
  if (typeof invalidateDrillCaches === 'function') invalidateDrillCaches();
}
function scenarioHero(sc) {
  return resolveScenarioMeta(sc).hero || null;
}
const SPOT_GROUPS = [
  { spot: 'rfi', label: 'RFI (Open)' },
  { spot: 'vs_rfi', label: 'vs RFI' },
  { spot: 'vs_3bet', label: 'vs 3-Bet' },
  { spot: 'vs_4bet', label: 'vs 4-Bet' },
  { spot: 'vs_limp', label: 'vs Limp' },
  { spot: 'squeeze', label: 'Squeeze' },
  { spot: 'vs_squeeze', label: 'vs Squeeze' },
  { spot: 'other', label: 'Other' },
];
const SPOT_GROUP_SET = new Set(SPOT_GROUPS.map((group) => group.spot));

function scenarioSpotGroup(sc) {
  const spot = resolveScenarioMeta(sc).spot;
  return SPOT_GROUP_SET.has(spot) ? spot : 'other';
}
