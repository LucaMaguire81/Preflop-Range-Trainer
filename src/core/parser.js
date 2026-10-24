'use strict';

// ===== PARSER START =====
const RANK_ORDER = 'AKQJT98765432';
const RANKS = RANK_ORDER.split('');
const RANK_VALUE = Object.fromEntries(RANKS.map((r, i) => [r, 14 - i]));

function valueToRank(v) {
  return RANKS[14 - v];
}

function handFromGrid(row, col) {
  if (row === col) return RANKS[row] + RANKS[row];
  if (row < col) return RANKS[row] + RANKS[col] + 's';
  return RANKS[col] + RANKS[row] + 'o';
}

const ALL_HANDS = (() => {
  const out = [];
  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 13; j++) out.push(handFromGrid(i, j));
  }
  return out;
})();
const ALL_HAND_SET = new Set(ALL_HANDS);
const HAND_ORDER = new Map(ALL_HANDS.map((h, i) => [h, i]));

function normAction(action) {
  return String(action || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseSpec(spec) {
  const m = /^([AKQJT98765432])([AKQJT98765432])([so]?)$/.exec(spec);
  if (!m) throw new Error(`Invalid hand "${spec}"`);
  let hi = m[1];
  let lo = m[2];
  const kind = m[3];
  if (RANK_VALUE[hi] < RANK_VALUE[lo]) {
    const tmp = hi;
    hi = lo;
    lo = tmp;
  }
  return { hi, lo, kind, hiVal: RANK_VALUE[hi], loVal: RANK_VALUE[lo] };
}

function kindsFor(a, b) {
  if (a.kind && b.kind && a.kind !== b.kind) {
    throw new Error(`Range endpoints use different suit types ("${a.kind}" vs "${b.kind}")`);
  }
  if (a.kind) return [a.kind];
  if (b.kind) return [b.kind];
  return ['s', 'o'];
}

function expandSingle(token) {
  const m = /^([AKQJT98765432])([AKQJT98765432])([so]?)$/.exec(token);
  if (!m) throw new Error(`Invalid hand "${token}"`);
  let hi = m[1];
  let lo = m[2];
  const kind = m[3];
  if (RANK_VALUE[hi] < RANK_VALUE[lo]) {
    const tmp = hi;
    hi = lo;
    lo = tmp;
  }
  if (hi === lo) {
    if (kind) throw new Error(`Pairs cannot be suited or offsuit: "${token}"`);
    return [hi + hi];
  }
  if (!kind) return [hi + lo + 's', hi + lo + 'o'];
  return [hi + lo + kind];
}

function expandPlus(token) {
  const spec = parseSpec(token);
  if (spec.hi === spec.lo) {
    if (spec.kind) throw new Error(`Pairs cannot be suited or offsuit: "${token}"`);
    const out = [];
    for (let v = spec.hiVal; v <= 14; v++) {
      const r = valueToRank(v);
      out.push(r + r);
    }
    return out;
  }
  const kinds = spec.kind ? [spec.kind] : ['s', 'o'];
  const out = [];
  for (let v = spec.loVal; v < spec.hiVal; v++) {
    const lo = valueToRank(v);
    for (const k of kinds) out.push(spec.hi + lo + k);
  }
  return out;
}

function expandDash(token) {
  const parts = token.split('-');
  if (parts.length !== 2) throw new Error(`Invalid range "${token}"`);
  const a = parseSpec(parts[0]);
  const b = parseSpec(parts[1]);
  const aPair = a.hi === a.lo;
  const bPair = b.hi === b.lo;

  if (aPair || bPair) {
    if (!aPair || !bPair) throw new Error(`Pair range endpoints must both be pairs: "${token}"`);
    if (a.kind || b.kind) throw new Error(`Pairs cannot be suited or offsuit: "${token}"`);
    const out = [];
    const low = Math.min(a.hiVal, b.hiVal);
    const high = Math.max(a.hiVal, b.hiVal);
    for (let v = low; v <= high; v++) {
      const r = valueToRank(v);
      out.push(r + r);
    }
    return out;
  }

  const kinds = kindsFor(a, b);
  const out = [];

  if (a.hi === b.hi) {
    const high = a.hi;
    const maxLo = RANK_VALUE[high] - 1;
    const low = Math.min(a.loVal, b.loVal);
    const highLo = Math.max(a.loVal, b.loVal);
    for (let v = low; v <= highLo && v <= maxLo; v++) {
      const lo = valueToRank(v);
      for (const k of kinds) out.push(high + lo + k);
    }
    return out;
  }

  if (a.lo === b.lo) {
    const low = a.lo;
    const lowV = RANK_VALUE[low];
    const start = Math.min(a.hiVal, b.hiVal);
    const end = Math.max(a.hiVal, b.hiVal);
    for (let v = start; v <= end; v++) {
      if (v <= lowV) continue;
      const hi = valueToRank(v);
      for (const k of kinds) out.push(hi + low + k);
    }
    return out;
  }

  const gapA = a.hiVal - a.loVal;
  const gapB = b.hiVal - b.loVal;
  if (gapA === gapB) {
    const start = Math.min(a.hiVal, b.hiVal);
    const end = Math.max(a.hiVal, b.hiVal);
    for (let v = start; v <= end; v++) {
      const hi = valueToRank(v);
      const lo = valueToRank(v - gapA);
      if (RANK_VALUE[hi] <= RANK_VALUE[lo]) continue;
      for (const k of kinds) out.push(hi + lo + k);
    }
    return out;
  }

  throw new Error(
    `Unsupported range "${token}". Use matching high cards, matching low cards, matching gaps, or a pair range.`,
  );
}

function expandToken(token) {
  const cleaned = token.trim().replace(/\s+/g, '');
  if (!cleaned) return [];
  if (cleaned.endsWith('+')) return expandPlus(cleaned.slice(0, -1));
  if (cleaned.includes('-')) return expandDash(cleaned);
  return expandSingle(cleaned);
}

function parseRange(text) {
  const tokens = String(text)
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.length) throw new Error('Range is empty');
  const hands = new Set();
  for (const token of tokens) {
    let expanded;
    try {
      expanded = expandToken(token);
    } catch (e) {
      throw new Error(`"${token}": ${e.message}`, { cause: e });
    }
    for (const h of expanded) {
      if (!ALL_HAND_SET.has(h)) throw new Error(`Invalid hand "${h}" produced by "${token}"`);
      hands.add(h);
    }
  }
  return [...hands];
}

const META_KEYS = ['hero', 'spot', 'opener', 'aggressor', 'caller', 'villain'];
const META_KEY_SET = new Set(META_KEYS);
const VALID_POSITIONS = ['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'];
const VALID_POSITION_SET = new Set(VALID_POSITIONS);
const VALID_SPOTS = ['rfi', 'vs_rfi', 'vs_3bet', 'vs_4bet', 'vs_limp', 'squeeze', 'vs_squeeze'];
const VALID_SPOT_SET = new Set(VALID_SPOTS);

function normalizeMetaValue(key, rawValue, context) {
  const value = String(rawValue == null ? '' : rawValue).trim();
  if (!value) throw new Error(`${context}: a value is required.`);
  if (key === 'spot') {
    const normalized = value.toLowerCase().replace(/[\s-]+/g, '_');
    if (!VALID_SPOT_SET.has(normalized)) {
      throw new Error(
        `${context}: invalid spot "${value}". Valid spots: ${VALID_SPOTS.join(', ')}.`,
      );
    }
    return normalized;
  }
  const normalized = value.toUpperCase();
  if (!VALID_POSITION_SET.has(normalized)) {
    throw new Error(
      `${context}: invalid position "${value}". Valid positions: ${VALID_POSITIONS.join(', ')}.`,
    );
  }
  return normalized;
}

function parseMetaLine(line, scenario, lineNo) {
  const m = /^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/.exec(line);
  if (!m) return null;
  const key = m[1].toLowerCase();
  if (!META_KEY_SET.has(key)) return null;
  if (!scenario)
    throw new Error(`Line ${lineNo}: metadata "${m[1]}" found before a scenario header.`);
  const context = `Scenario "${scenario}", metadata "${m[1]}"`;
  return { key, value: normalizeMetaValue(key, m[2], context) };
}

function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  if (inQuotes) throw new Error('Unclosed CSV quote');
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseBlock(text) {
  const lines = text.split('\n');
  const rows = [];
  const metaByScenario = new Map();
  let scenario = null;
  let description = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (/^###\s*$/.test(line)) throw new Error(`Line ${i + 1}: scenario name is empty`);

    let m = /^###\s+(.+)$/.exec(line);
    if (m) {
      const parts = m[1].split('|');
      scenario = parts[0].trim();
      description = parts.slice(1).join('|').trim();
      if (!scenario) throw new Error(`Line ${i + 1}: scenario name is empty`);
      if (!metaByScenario.has(scenario)) metaByScenario.set(scenario, {});
      continue;
    }

    m = /^\[(.+)\]$/.exec(line);
    if (m) {
      scenario = m[1].trim();
      description = '';
      if (!scenario) throw new Error(`Line ${i + 1}: scenario name is empty`);
      if (!metaByScenario.has(scenario)) metaByScenario.set(scenario, {});
      continue;
    }

    if (/^#/.test(line)) continue;
    if (/^description\s*:/i.test(line)) {
      description = line.slice(line.indexOf(':') + 1).trim();
      for (const row of rows) {
        if (row.scenario === scenario && !row.description) row.description = description;
      }
      continue;
    }

    const metaLine = parseMetaLine(line, scenario, i + 1);
    if (metaLine) {
      metaByScenario.get(scenario)[metaLine.key] = metaLine.value;
      continue;
    }

    if (!scenario)
      throw new Error(
        `Line ${i + 1}: range found before a scenario header. Start with "### Scenario Name".`,
      );
    const idx = line.indexOf(':');
    if (idx === -1) throw new Error(`Line ${i + 1}: expected "Action: range".`);
    const label = line.slice(0, idx).trim();
    const range = line.slice(idx + 1).trim();
    if (!label || !range) throw new Error(`Line ${i + 1}: action and range are required.`);

    const mixMatch = /^mix\s+(.+)$/i.exec(label);
    if (mixMatch) {
      const specs = mixMatch[1]
        .split('/')
        .map((part) => part.trim())
        .filter(Boolean);
      if (specs.length < 2)
        throw new Error(`Line ${i + 1}: a Mix line needs at least two actions separated by "/".`);
      const mixActions = specs.map((spec) => {
        const weighted = /^(.*?)\s+(\d+(?:\.\d+)?)%?$/.exec(spec);
        let display = spec;
        let weight = 1 / specs.length;
        if (weighted && weighted[1].trim()) {
          display = weighted[1].trim();
          weight = Number(weighted[2]) / 100;
        }
        if (!display || !normAction(display))
          throw new Error(`Line ${i + 1}: invalid action in Mix line.`);
        if (!Number.isFinite(weight) || weight <= 0 || weight > 1)
          throw new Error(`Line ${i + 1}: invalid Mix weight.`);
        return { display, weight };
      });
      const sum = mixActions.reduce((total, action) => total + action.weight, 0);
      if (Math.abs(sum - 1) > 0.001)
        throw new Error(`Line ${i + 1}: Mix weights must add up to 100.`);
      rows.push({ scenario, mixActions, range, description });
      continue;
    }

    rows.push({ scenario, action: label, range, description });
  }
  for (const row of rows) row.meta = metaByScenario.get(row.scenario) || {};
  return rows;
}

function parseCSV(text) {
  const lines = text.split('\n');
  const rows = [];
  let checkedHeader = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    let fields;
    try {
      fields = parseCSVLine(line);
    } catch (e) {
      throw new Error(`Line ${i + 1}: ${e.message}`, { cause: e });
    }
    if (!checkedHeader) {
      checkedHeader = true;
      const low = fields.map((f) => f.toLowerCase());
      if (
        low[0] === 'scenario' &&
        (low.includes('range') || low.includes('hands') || low.includes('hand'))
      )
        continue;
    }
    let scenario;
    let action;
    let range;
    let description = '';
    if (fields.length === 2) {
      throw new Error(
        `Line ${i + 1}: CSV needs scenario,action,range (action column is required).`,
      );
    } else if (fields.length === 3) {
      scenario = fields[0];
      action = fields[1];
      range = fields[2];
    } else if (fields.length === 4) {
      scenario = fields[0];
      action = fields[1];
      range = fields[2];
      description = fields[3];
    } else {
      throw new Error(
        `Line ${i + 1}: expected 3 or 4 CSV columns, got ${fields.length}. Quote ranges that contain commas.`,
      );
    }
    if (!scenario || !action || !range)
      throw new Error(`Line ${i + 1}: scenario, action, and range are required.`);
    rows.push({ scenario, action, range, description });
  }
  return rows;
}

function isReservedScenarioName(name) {
  return name === '__proto__' || name === 'constructor' || name === 'prototype';
}

function buildScenarioRecord(name, description, meta, rawActions, rawMix) {
  const actions = [];
  const actionByNorm = new Map();
  const inRange = new Set();
  const handAction = {};
  for (const hand of ALL_HANDS) handAction[hand] = 'Fold';

  for (const action of rawActions || []) {
    const display = String(action.display || '').trim();
    const norm = action.norm || normAction(display);
    if (!display || !norm || norm === 'fold') continue;
    let entry = actionByNorm.get(norm);
    if (!entry) {
      entry = { norm, display, hands: [] };
      actionByNorm.set(norm, entry);
      actions.push(entry);
    }
    for (const hand of action.hands || []) {
      if (!ALL_HAND_SET.has(hand) || inRange.has(hand)) continue;
      entry.hands.push(hand);
      inRange.add(hand);
      handAction[hand] = entry.display;
    }
  }

  const mix = {};
  const usedInMix = new Set();
  for (const [hand, parts] of Object.entries(rawMix || {})) {
    if (!ALL_HAND_SET.has(hand) || inRange.has(hand) || !Array.isArray(parts)) continue;
    const normalized = [];
    for (const part of parts) {
      const display = String(part.display || '').trim();
      const norm = part.norm || normAction(display);
      const weight = Number(part.weight);
      if (!display || !norm || !Number.isFinite(weight) || weight <= 0) continue;
      normalized.push({ display, norm, weight });
    }
    if (normalized.length < 2) continue;
    const nonFold = normalized
      .filter((part) => part.norm !== 'fold')
      .sort((a, b) => b.weight - a.weight);
    for (const part of nonFold) {
      usedInMix.add(part.norm);
      if (!actionByNorm.has(part.norm)) {
        const entry = { norm: part.norm, display: part.display, hands: [] };
        actionByNorm.set(part.norm, entry);
        actions.push(entry);
      }
    }
    mix[hand] = normalized;
    if (nonFold.length) {
      inRange.add(hand);
      handAction[hand] = nonFold[0].display;
    }
  }

  const keptActions = actions.filter((entry) => entry.hands.length || usedInMix.has(entry.norm));
  if (!keptActions.length) return null;
  for (const entry of keptActions)
    entry.hands.sort((a, b) => HAND_ORDER.get(a) - HAND_ORDER.get(b));
  const drillActions = keptActions.map((entry) => entry.display);
  drillActions.push('Fold');
  const out = {
    name,
    description: description || '',
    meta: { ...(meta || {}) },
    actions: keptActions,
    handAction,
    inRange: [...inRange],
    drillActions,
  };
  if (Object.keys(mix).length) out.mix = mix;
  return out;
}

function buildScenarios(rows) {
  const raw = new Map();
  for (const row of rows) {
    const name = String(row.scenario).trim();
    if (!name) throw new Error('Scenario name cannot be empty.');
    if (isReservedScenarioName(name)) throw new Error(`Scenario name "${name}" is reserved.`);
    const mixSpecs = Array.isArray(row.mixActions) ? row.mixActions : null;
    const action = mixSpecs ? null : String(row.action).trim();
    const norm = mixSpecs ? null : normAction(action);
    if (!mixSpecs && !norm) throw new Error(`Scenario "${name}": action cannot be empty.`);

    if (!raw.has(name))
      raw.set(name, { name, description: '', meta: {}, actionMap: new Map(), mixMap: new Map() });
    const sc = raw.get(name);
    if (row.description && !sc.description) sc.description = String(row.description).trim();
    if (row.meta && typeof row.meta === 'object') {
      for (const key of META_KEYS) {
        if (row.meta[key] == null || row.meta[key] === '') continue;
        sc.meta[key] = normalizeMetaValue(
          key,
          row.meta[key],
          `Scenario "${name}", metadata "${key}"`,
        );
      }
    }

    let hands;
    try {
      hands = parseRange(row.range);
    } catch (e) {
      throw new Error(`Scenario "${name}", action "${mixSpecs ? 'Mix' : action}": ${e.message}`, {
        cause: e,
      });
    }

    if (mixSpecs) {
      const seen = new Set();
      for (const spec of mixSpecs) {
        const specNorm = normAction(spec.display);
        if (seen.has(specNorm))
          throw new Error(
            `Scenario "${name}": "${spec.display}" appears twice in the same Mix line.`,
          );
        seen.add(specNorm);
        if (specNorm !== 'fold' && !sc.actionMap.has(specNorm)) {
          sc.actionMap.set(specNorm, { display: spec.display, hands: new Set() });
        }
      }
      for (const h of hands) {
        if (sc.mixMap.has(h))
          throw new Error(`Scenario "${name}": ${h} is listed in more than one Mix line.`);
        for (const [, other] of sc.actionMap) {
          if (other.hands.has(h)) {
            throw new Error(
              `Scenario "${name}": ${h} is both in "${other.display}" and a Mix line.`,
            );
          }
        }
        sc.mixMap.set(
          h,
          mixSpecs.map((spec) => ({ display: spec.display, weight: spec.weight })),
        );
      }
      continue;
    }

    if (!sc.actionMap.has(norm)) sc.actionMap.set(norm, { display: action, hands: new Set() });
    const entry = sc.actionMap.get(norm);

    for (const h of hands) {
      if (sc.mixMap.has(h))
        throw new Error(`Scenario "${name}": ${h} is both in a Mix line and "${entry.display}".`);
      for (const [otherNorm, other] of sc.actionMap) {
        if (otherNorm !== norm && other.hands.has(h)) {
          throw new Error(
            `Scenario "${name}": ${h} is listed in both "${other.display}" and "${entry.display}". Ranges must not overlap.`,
          );
        }
      }
      entry.hands.add(h);
    }
  }

  const scenarios = {};
  for (const sc of raw.values()) {
    const actions = [];
    for (const [norm, entry] of sc.actionMap) {
      if (norm === 'fold') continue;
      actions.push({ norm, display: entry.display, hands: [...entry.hands] });
    }
    if (!actions.length) throw new Error(`Scenario "${sc.name}" has no non-fold actions.`);
    const mix = {};
    for (const [hand, parts] of sc.mixMap) {
      mix[hand] = parts.map((part) => ({
        display: part.display,
        norm: normAction(part.display),
        weight: part.weight,
      }));
    }
    const out = buildScenarioRecord(sc.name, sc.description, sc.meta, actions, mix);
    if (!out) throw new Error(`Scenario "${sc.name}" has no non-fold actions.`);
    scenarios[sc.name] = out;
  }

  if (!Object.keys(scenarios).length) throw new Error('No scenarios found.');
  return { scenarios };
}

function parseInput(text) {
  const cleaned = String(text)
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
  const lines = cleaned.split('\n');
  const first = lines.find((l) => l.trim());
  if (!first) throw new Error('No range data found.');
  const isBlock = lines.some((l) => /^\s*###\s+/.test(l)) || /^\s*\[[^\]]+\]\s*$/.test(first);
  const rows = isBlock ? parseBlock(cleaned) : parseCSV(cleaned);
  if (!rows.length) throw new Error('No ranges found.');
  return buildScenarios(rows);
}
// ===== PARSER END =====
