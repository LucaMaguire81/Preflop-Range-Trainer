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
let standardPracticeMode = false;

let rangeScenarioSelect;
let positionFilterSelect;
let spotFilterSelect;
let scenarioFilterSelect;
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
function getSpotFilter() {
  const value = state && state.settings ? state.settings.spotFilter : 'all';
  return typeof SPOT_GROUP_SET !== 'undefined' && SPOT_GROUP_SET.has(value) ? value : 'all';
}
function getScenarioFilter() {
  const value = state && state.settings ? state.settings.scenarioFilter : 'all';
  if (typeof value !== 'string' || !value || value === 'all') return 'all';
  return state.scenarios && state.scenarios[value] ? value : 'all';
}
function normalizeSessionSize(value) {
  const size = Number(value);
  return size === 0 || size === 20 || size === 50 || size === 100 ? size : 50;
}

function defaultState() {
  return {
    scenarios: {},
    progress: {},
    practice: { answered: 0, reportGenerated: false },
    settings: {
      includeFold: true,
      positionFilter: 'all',
      spotFilter: 'all',
      scenarioFilter: 'all',
      sessionSize: 50,
    },
    rangeSet: null,
    initialized: false,
  };
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function preserveCorruptValue(key, raw) {
  if (!raw) return null;
  const backupKey = key + '.corrupt.' + Date.now();
  try {
    localStorage.setItem(backupKey, raw);
    return backupKey;
  } catch {
    return null;
  }
}

function parseStoredJson(key, raw, label) {
  try {
    return JSON.parse(raw);
  } catch {
    const backup = preserveCorruptValue(key, raw);
    storageLoadError = {
      type: label,
      raw,
      message:
        'Saved ' +
        label +
        ' could not be read.' +
        (backup ? ' The original value was preserved in ' + backup + '.' : '') +
        ' It was not loaded; import or clear data explicitly to continue.',
    };
    return null;
  }
}

function normalizePractice(value) {
  const data = isPlainObject(value) ? value : {};
  return {
    answered: Number.isFinite(data.answered) ? Math.max(0, Math.floor(data.answered)) : 0,
    reportGenerated: data.reportGenerated === true,
  };
}

function normalizeLoadedSettings(data) {
  data.practice = normalizePractice(data.practice);
  if (!isPlainObject(data.settings))
    data.settings = {
      includeFold: true,
      positionFilter: 'all',
      spotFilter: 'all',
      scenarioFilter: 'all',
      sessionSize: 50,
    };
  if (typeof data.settings.includeFold !== 'boolean') data.settings.includeFold = true;
  if (!VALID_POSITION_SET.has(data.settings.positionFilter)) data.settings.positionFilter = 'all';
  if (typeof SPOT_GROUP_SET === 'undefined' || !SPOT_GROUP_SET.has(data.settings.spotFilter))
    data.settings.spotFilter = 'all';
  if (typeof data.settings.scenarioFilter !== 'string') data.settings.scenarioFilter = 'all';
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
      if (!storageLoadError)
        storageLoadError = {
          type: 'ranges',
          message: 'Saved ranges are invalid and were not loaded.',
        };
      return null;
    }
    data.progress = {};
    data.practice = undefined;
    if (progressRaw) {
      const progressData = parseStoredJson(PROGRESS_KEY, progressRaw, 'progress');
      if (progressData && isPlainObject(progressData.progress)) {
        data.progress = progressData.progress;
        data.practice = progressData.practice;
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
      if (!storageLoadError)
        storageLoadError = {
          type: 'ranges',
          message: 'Saved ranges are invalid and were not loaded.',
        };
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
    localStorage.setItem(
      SCENARIOS_KEY,
      JSON.stringify({
        version: 2,
        scenarios: state.scenarios,
        settings: state.settings,
        rangeSet: state.rangeSet,
        initialized: state.initialized,
      }),
    );
    storageWriteFailed = false;
  } catch {
    reportStorageFailure('Could not save ranges. Browser storage may be full or blocked.');
  }
}

function saveProgressNow() {
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        version: 2,
        progress: state.progress,
        practice: state.practice,
      }),
    );
    storageWriteFailed = false;
  } catch {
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
    const meta = {};
    if (isPlainObject(sc.meta)) {
      for (const key of META_KEYS) {
        const normalized =
          key === 'spot' ? normalizeSpotValue(sc.meta[key]) : normalizePositionValue(sc.meta[key]);
        if (normalized) meta[key] = normalized;
      }
    }
    const actions = [];
    for (const action of Array.isArray(sc.actions) ? sc.actions : []) {
      if (!isPlainObject(action)) continue;
      actions.push({
        display: typeof action.display === 'string' ? action.display : '',
        norm: typeof action.norm === 'string' ? action.norm : '',
        hands: Array.isArray(action.hands) ? action.hands : [],
      });
    }
    const out = buildScenarioRecord(
      name,
      typeof sc.description === 'string' ? sc.description : '',
      meta,
      actions,
      isPlainObject(sc.mix) ? sc.mix : null,
    );
    if (!out) continue;
    scenarios[name] = out;
  }
  data.scenarios = scenarios;
  for (const [key, value] of Object.entries(data.progress)) {
    if (!isPlainObject(value)) delete data.progress[key];
  }
  return normalizeLoadedSettings(data);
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
