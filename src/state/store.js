'use strict';

let state = null;
let session = { correct: 0, wrong: 0, streak: 0, total: 0 };
let current = null;
let answered = false;
let lastKey = null;
let mistakes = [];
let sessionQueue = [];
let sessionIndex = 0;
let drillFocus = null;

let rangeScenarioSelect;
let positionFilterSelect;
let includeFoldCheckbox;
let sessionSizeSelect;
let importText;
let importStatus;
let builderActionSelect;
let builderGrid = {};
let lastBuiltScenarioName = null;
let storageLoadError = null;
let legacyMigrationPending = false;
let scenariosCorrupt = false;
let progressCorrupt = false;
let storageWriteFailed = false;
let progressSaveTimer = null;

function getPositionFilter() {
  const value = state && state.settings ? state.settings.positionFilter : 'all';
  return VALID_POSITION_SET.has(value) ? value : 'all';
}
function normalizeSessionSize(value) {
  const size = Number(value);
  return size === 0 || size === 20 || size === 50 || size === 100 ? size : 50;
}

function defaultState() {
  return {
    scenarios: {},
    progress: {},
    settings: { includeFold: true, positionFilter: 'all', sessionSize: 50 },
    rangeSet: null,
    initialized: false,
  };
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function preserveCorruptValue(key, raw) {
  if (!raw) return null;
  const backupKey = key + '.corrupt.' + Date.now();
  try {
    localStorage.setItem(backupKey, raw);
    return backupKey;
  } catch (e) {
    return null;
  }
}

function parseStoredJson(key, raw, label) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    const backup = preserveCorruptValue(key, raw);
    storageLoadError = {
      type: label,
      raw,
      message: 'Saved ' + label + ' could not be read.' +
        (backup ? ' The original value was preserved in ' + backup + '.' : '') +
        ' It was not loaded; import or clear data explicitly to continue.',
    };
    return null;
  }
}

function normalizeLoadedSettings(data) {
  if (!isPlainObject(data.settings)) data.settings = { includeFold: true, positionFilter: 'all', sessionSize: 50 };
  if (typeof data.settings.includeFold !== 'boolean') data.settings.includeFold = true;
  if (!VALID_POSITION_SET.has(data.settings.positionFilter)) data.settings.positionFilter = 'all';
  data.settings.sessionSize = normalizeSessionSize(data.settings.sessionSize);
  if (typeof data.initialized !== 'boolean') {
    data.initialized = Object.keys(data.scenarios).length > 0;
  }
  return data;
}

function loadState() {
  storageLoadError = null;
  legacyMigrationPending = false;
  scenariosCorrupt = false;
  progressCorrupt = false;

  const scenariosRaw = readStorage(SCENARIOS_KEY);
  const progressRaw = readStorage(PROGRESS_KEY);
  const legacyRaw = readStorage(STORAGE_KEY);

  if (scenariosRaw) {
    const data = parseStoredJson(SCENARIOS_KEY, scenariosRaw, 'ranges');
    if (!isPlainObject(data) || !isPlainObject(data.scenarios)) {
      scenariosCorrupt = true;
      if (!storageLoadError) storageLoadError = { type: 'ranges', message: 'Saved ranges are invalid and were not loaded.' };
      return null;
    }
    data.progress = {};
    if (progressRaw) {
      const progressData = parseStoredJson(PROGRESS_KEY, progressRaw, 'progress');
      if (progressData && isPlainObject(progressData.progress)) {
        data.progress = progressData.progress;
      } else if (!progressData) {
        progressCorrupt = true;
      }
    }
    return normalizeLoadedSettings(data);
  }

  if (legacyRaw) {
    const data = parseStoredJson(STORAGE_KEY, legacyRaw, 'ranges');
    if (!isPlainObject(data) || !isPlainObject(data.scenarios)) {
      scenariosCorrupt = true;
      if (!storageLoadError) storageLoadError = { type: 'ranges', message: 'Saved ranges are invalid and were not loaded.' };
      return null;
    }
    if (!isPlainObject(data.progress)) data.progress = {};
    legacyMigrationPending = true;
    return normalizeLoadedSettings(data);
  }

  return null;
}

function reportStorageFailure(message) {
  if (storageWriteFailed) return;
  storageWriteFailed = true;
  const text = message || 'Could not save data. Check browser storage permissions or free space.';
  if (typeof setStatus === 'function') {
    setStatus(text, 'bad');
    return;
  }
  const el = document.getElementById('importStatus');
  if (el) {
    el.textContent = text;
    el.className = 'status bad';
  }
}

function saveScenariosState() {
  try {
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify({
      version: 2,
      scenarios: state.scenarios,
      settings: state.settings,
      rangeSet: state.rangeSet,
      initialized: state.initialized,
    }));
    storageWriteFailed = false;
  } catch (e) {
    reportStorageFailure('Could not save ranges. Browser storage may be full or blocked.');
  }
}

function saveProgressNow() {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({
      version: 2,
      progress: state.progress,
    }));
    storageWriteFailed = false;
  } catch (e) {
    reportStorageFailure('Could not save progress. Browser storage may be full or blocked.');
  }
}

function saveProgress() {
  if (progressSaveTimer) clearTimeout(progressSaveTimer);
  progressSaveTimer = setTimeout(() => {
    progressSaveTimer = null;
    saveProgressNow();
  }, 250);
}

function flushProgressSave() {
  if (progressSaveTimer) {
    clearTimeout(progressSaveTimer);
    progressSaveTimer = null;
  }
  saveProgressNow();
}

function saveState() {
  saveScenariosState();
  saveProgressNow();
}

function normalizeLoadedState(data) {
  const scenarios = {};
  for (const [key, sc] of Object.entries(data.scenarios)) {
    if (!isPlainObject(sc)) continue;
    const name = typeof sc.name === 'string' && sc.name ? sc.name : key;
    if (!name) continue;
    if (isReservedScenarioName(name)) throw new Error(`Scenario name "${name}" is reserved.`);
    sc.name = name;
    sc.description = typeof sc.description === 'string' ? sc.description : '';
    const actions = [];
    const actionByNorm = new Map();
    const handAction = {};
    for (const h of ALL_HANDS) handAction[h] = 'Fold';
    const inRange = new Set();
    for (const a of Array.isArray(sc.actions) ? sc.actions : []) {
      if (!isPlainObject(a)) continue;
      const display = typeof a.display === 'string' ? a.display : '';
      const norm = typeof a.norm === 'string' && a.norm ? a.norm : normAction(display);
      if (!display || !norm || norm === 'fold') continue;
      const hands = [];
      for (const h of Array.isArray(a.hands) ? a.hands : []) {
        if (!ALL_HAND_SET.has(h) || inRange.has(h)) continue;
        hands.push(h);
        inRange.add(h);
      }
      let entry = actionByNorm.get(norm);
      if (!entry) {
        entry = { norm, display, hands: [] };
        actionByNorm.set(norm, entry);
        actions.push(entry);
      }
      entry.hands.push(...hands);
    }

    const mix = {};
    const usedInMix = new Set();
    if (isPlainObject(sc.mix)) {
      for (const [hand, parts] of Object.entries(sc.mix)) {
        if (!ALL_HAND_SET.has(hand) || inRange.has(hand) || !Array.isArray(parts)) continue;
        const clean = [];
        for (const part of parts) {
          if (!isPlainObject(part)) continue;
          const display = typeof part.display === 'string' ? part.display : '';
          const norm = normAction(display);
          const weight = Number(part.weight);
          if (!display || !norm || !Number.isFinite(weight) || weight <= 0) continue;
          clean.push({ display, norm, weight });
          if (norm !== 'fold') {
            usedInMix.add(norm);
            if (!actionByNorm.has(norm)) {
              const entry = { norm, display, hands: [] };
              actionByNorm.set(norm, entry);
              actions.push(entry);
            }
          }
        }
        if (clean.length < 2) continue;
        mix[hand] = clean;
        inRange.add(hand);
      }
    }

    for (const entry of actions) {
      for (const h of entry.hands) handAction[h] = entry.display;
    }
    for (const [hand, parts] of Object.entries(mix)) {
      const nonFold = parts.filter(part => part.norm !== 'fold').sort((a, b) => b.weight - a.weight);
      if (!nonFold.length) continue;
      handAction[hand] = nonFold[0].display;
    }

    const keptActions = actions.filter(entry => entry.hands.length || usedInMix.has(entry.norm));
    if (!keptActions.length) continue;
    for (const entry of keptActions) entry.hands.sort((x, y) => HAND_ORDER.get(x) - HAND_ORDER.get(y));
    const drillActions = keptActions.map(a => a.display);
    drillActions.push('Fold');
    const meta = {};
    if (isPlainObject(sc.meta)) {
      for (const key of META_KEYS) {
        const normalized = key === 'spot' ? normalizeSpotValue(sc.meta[key]) : normalizePositionValue(sc.meta[key]);
        if (normalized) meta[key] = normalized;
      }
    }
    const out = {
      name,
      description: sc.description,
      meta,
      actions: keptActions,
      handAction,
      inRange: [...inRange],
      drillActions,
    };
    if (Object.keys(mix).length) out.mix = mix;
    scenarios[name] = out;
  }
  data.scenarios = scenarios;
  for (const [key, value] of Object.entries(data.progress)) {
    if (!isPlainObject(value)) delete data.progress[key];
  }
  if (!isPlainObject(data.settings)) data.settings = { includeFold: true, positionFilter: 'all', sessionSize: 50 };
  if (typeof data.settings.includeFold !== 'boolean') data.settings.includeFold = true;
  if (!VALID_POSITION_SET.has(data.settings.positionFilter)) data.settings.positionFilter = 'all';
  data.settings.sessionSize = normalizeSessionSize(data.settings.sessionSize);
  return data;
}

function pruneProgress() {
  const valid = new Set();
  for (const sc of Object.values(state.scenarios)) {
    for (const h of ALL_HANDS) valid.add(sc.name + '::' + h);
  }
  for (const key of Object.keys(state.progress)) {
    if (!valid.has(key)) delete state.progress[key];
  }
}
