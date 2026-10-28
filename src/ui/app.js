'use strict';

const dirtyTabs = { drill: true, stats: true, weakness: true, ranges: true, import: true };

function markTabDirty(...names) {
  for (const name of names) dirtyTabs[name] = true;
}

function renderTab(name) {
  if (name === 'ranges') renderRanges();
  else if (name === 'stats') renderCumulativeStats();
  else if (name === 'weakness') renderWeaknessHunter();
  else if (name === 'import') renderBuilderGrid();
  else if (name === 'drill') {
    renderDrillFocus();
    updateDueCount();
  }
  dirtyTabs[name] = false;
}

function renderActiveTab() {
  const active = document.querySelector('.tab.active');
  if (active) renderTab(active.id.slice(4));
}

function refreshAll() {
  populateSelect(rangeScenarioSelect);
  includeFoldCheckbox.checked = !!state.settings.includeFold;
  if (positionFilterSelect) positionFilterSelect.value = getPositionFilter();
  if (spotFilterSelect) spotFilterSelect.value = getSpotFilter();
  populateScenarioFilterOptions(false);
  if (sessionSizeSelect) sessionSizeSelect.value = String(state.settings.sessionSize);
  updateStandardPracticeUI();
  renderDrillFocus();
  markTabDirty('drill', 'stats', 'weakness', 'ranges', 'import');
  renderActiveTab();
}

function setStatus(message, kind) {
  const el = importStatus || document.getElementById('importStatus');
  if (!el) return;
  el.textContent = message;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function switchTab(name, focusPanel) {
  for (const btn of document.querySelectorAll('.tabs button')) {
    const selected = btn.dataset.tab === name;
    btn.classList.toggle('active', selected);
    btn.setAttribute('aria-selected', String(selected));
    btn.setAttribute('tabindex', selected ? '0' : '-1');
  }
  for (const tab of document.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.id === 'tab-' + name);
  }
  renderTab(name);
  if (focusPanel !== false) {
    const panel = document.getElementById('tab-' + name);
    const heading = panel && panel.querySelector('h2, h3');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus();
    }
  }
}

function wireEvents() {
  const tabButtons = [...document.querySelectorAll('.tabs button')];
  for (const btn of tabButtons) {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    btn.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = tabButtons.indexOf(btn);
      let nextIndex;
      if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabButtons.length - 1;
      else if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabButtons.length;
      else nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      const next = tabButtons[nextIndex];
      switchTab(next.dataset.tab, false);
      next.focus();
    });
  }

  if (positionFilterSelect) {
    positionFilterSelect.addEventListener('change', () => {
      const value = positionFilterSelect.value;
      state.settings.positionFilter = VALID_POSITION_SET.has(value) ? value : 'all';
      populateScenarioFilterOptions(false);
      saveScenariosState();
      exitStandardPractice();
      newSession();
    });
  }
  if (spotFilterSelect) {
    spotFilterSelect.addEventListener('change', () => {
      const value = spotFilterSelect.value;
      state.settings.spotFilter = SPOT_GROUP_SET.has(value) ? value : 'all';
      populateScenarioFilterOptions(false);
      saveScenariosState();
      exitStandardPractice();
      newSession();
    });
  }
  if (scenarioFilterSelect) {
    scenarioFilterSelect.addEventListener('change', () => {
      const value = scenarioFilterSelect.value;
      state.settings.scenarioFilter = value !== 'all' && state.scenarios[value] ? value : 'all';
      saveScenariosState();
      exitStandardPractice();
      newSession();
    });
  }
  rangeScenarioSelect.addEventListener('change', renderRanges);
  if (sessionSizeSelect) {
    sessionSizeSelect.addEventListener('change', () => {
      state.settings.sessionSize = Number(sessionSizeSelect.value);
      saveScenariosState();
      newSession();
    });
  }
  includeFoldCheckbox.addEventListener('change', () => {
    state.settings.includeFold = includeFoldCheckbox.checked;
    saveScenariosState();
    exitStandardPractice();
    newSession();
  });

  document.getElementById('newSessionBtn').addEventListener('click', newSession);
  const standardPracticeBtn = document.getElementById('standardPracticeBtn');
  if (standardPracticeBtn) standardPracticeBtn.addEventListener('click', startStandardPractice);
  const generateReportBtn = document.getElementById('generateReportBtn');
  if (generateReportBtn) generateReportBtn.addEventListener('click', generatePracticeReport);
  document.getElementById('startDrillBtn').addEventListener('click', startQuestion);
  document.getElementById('completeNewSessionBtn').addEventListener('click', newSession);
  document.getElementById('nextBtn').addEventListener('click', startQuestion);
  document.getElementById('emptyExactBtn').addEventListener('click', () => loadExactRanges(true));
  document.getElementById('resetStatsBtn').addEventListener('click', resetProgress);
  const clearFilterBtn = document.getElementById('clearFilterBtn');
  if (clearFilterBtn) clearFilterBtn.addEventListener('click', clearPositionFilter);
  const importAddBtn = document.getElementById('importAddBtn');
  if (importAddBtn) importAddBtn.addEventListener('click', () => handleImport('add'));
  const importReplaceBtn = document.getElementById('importReplaceBtn');
  if (importReplaceBtn) importReplaceBtn.addEventListener('click', () => handleImport('replace'));
  const builderName = document.getElementById('builderScenarioName');
  if (builderName) builderName.addEventListener('change', prefillBuilderFromScenario);
  if (builderActionSelect) builderActionSelect.addEventListener('change', renderBuilderGrid);
  const builderClearBtn = document.getElementById('builderClearBtn');
  if (builderClearBtn)
    builderClearBtn.addEventListener('click', () => {
      clearBuilderGrid();
      setStatus('Grid cleared.', 'good');
    });
  const builderSaveBtn = document.getElementById('builderSaveBtn');
  if (builderSaveBtn) builderSaveBtn.addEventListener('click', saveBuiltScenario);
  const builderTrainBtn = document.getElementById('builderTrainBtn');
  if (builderTrainBtn) builderTrainBtn.addEventListener('click', trainBuiltScenario);
  const loadExactBtn = document.getElementById('loadExactBtn');
  if (loadExactBtn) loadExactBtn.addEventListener('click', () => loadExactRanges(true));
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  if (resetProgressBtn) resetProgressBtn.addEventListener('click', resetProgress);
  const clearAllBtn = document.getElementById('clearAllBtn');
  if (clearAllBtn) clearAllBtn.addEventListener('click', clearEverything);
  const clearFocusBtn = document.getElementById('clearDrillFocusBtn');
  if (clearFocusBtn) clearFocusBtn.addEventListener('click', newSession);
  const weaknessTab = document.getElementById('tab-weakness');
  if (weaknessTab) {
    weaknessTab.addEventListener('click', (event) => {
      const trainBtn = event.target.closest('[data-weakness-train]');
      if (trainBtn) {
        startFocusedDrill(
          trainBtn.dataset.weaknessTrain,
          trainBtn.dataset.weaknessHand ? [trainBtn.dataset.weaknessHand] : null,
        );
        return;
      }
      const missedAllBtn = event.target.closest('[data-missed-repeat-all]');
      if (missedAllBtn) {
        startMissedDrill(collectMissedHands());
        return;
      }
      const missedBtn = event.target.closest('[data-missed-scenario]');
      if (missedBtn) {
        startFocusedDrill(missedBtn.dataset.missedScenario, [missedBtn.dataset.missedHand]);
        return;
      }
      if (event.target.closest('[data-weakness-start-drill]')) startNormalDrill();
    });
  }

  document.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (!document.getElementById('tab-drill').classList.contains('active')) return;
    if (!answered && current) {
      const keyNumber = Number(event.key);
      if (/^[1-9]$/.test(event.key) && keyNumber <= ACTION_ORDER.length) {
        const button = document.querySelector(
          '#qActions .action-btn[data-key="' + event.key + '"]',
        );
        if (button) {
          event.preventDefault();
          button.click();
        }
      }
      return;
    }
    if (answered) {
      if (tag === 'BUTTON') return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        startQuestion();
      }
    }
  });
}

function loadDevAutoreload() {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if (new URLSearchParams(location.search).get('dev') !== '1') return;
  const script = document.createElement('script');
  script.src = 'src/dev/autoreload.js';
  document.body.appendChild(script);
}

function init() {
  rangeScenarioSelect = document.getElementById('rangeScenario');
  positionFilterSelect = document.getElementById('positionFilter');
  spotFilterSelect = document.getElementById('spotFilter');
  scenarioFilterSelect = document.getElementById('scenarioFilter');
  includeFoldCheckbox = document.getElementById('includeFold');
  sessionSizeSelect = document.getElementById('sessionSize');
  importText = document.getElementById('importText');
  importStatus = document.getElementById('importStatus');
  builderActionSelect = document.getElementById('builderAction');
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

  let shouldSaveScenarios = false;
  let shouldSaveProgress = false;
  const loaded = loadState();

  if (scenariosCorrupt) {
    state = defaultState();
    state.initialized = true;
    state.rangeSet = 'corrupt';
  } else if (loaded) {
    try {
      state = normalizeLoadedState(loaded);
    } catch {
      const raw = readStorage(SCENARIOS_KEY) || readStorage(STORAGE_KEY);
      const backup = raw ? preserveCorruptValue(SCENARIOS_KEY, raw) : null;
      storageLoadError = {
        type: 'ranges',
        message:
          'Saved ranges are invalid and were not loaded.' +
          (backup ? ' The original value was preserved in ' + backup + '.' : '') +
          ' Import or clear data explicitly to continue.',
      };
      scenariosCorrupt = true;
      state = defaultState();
      state.initialized = true;
      state.rangeSet = 'corrupt';
    }
    if (!scenariosCorrupt) {
      const names = Object.keys(state.scenarios);
      let oldSample = false;
      if (!state.rangeSet && names.length) {
        try {
          const sampleNames = new Set(Object.keys(parseInput(SAMPLE_TEXT).scenarios));
          oldSample = names.every((name) => sampleNames.has(name));
        } catch {
          oldSample = false;
        }
      }
      if (!state.initialized || oldSample) {
        try {
          state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
          state.rangeSet = EXACT_RANGE_SET;
        } catch {
          state.scenarios = {};
        }
        state.initialized = true;
        shouldSaveScenarios = true;
        shouldSaveProgress = true;
      }
    }
  } else {
    state = defaultState();
    try {
      state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
      state.rangeSet = EXACT_RANGE_SET;
    } catch {
      state.scenarios = {};
    }
    state.initialized = true;
    shouldSaveScenarios = true;
    shouldSaveProgress = true;
  }

  pruneProgress();
  invalidateScenarioCaches();
  if (legacyMigrationPending) {
    shouldSaveScenarios = true;
    shouldSaveProgress = true;
  }
  if (scenariosCorrupt) {
    shouldSaveScenarios = false;
    shouldSaveProgress = false;
  }
  if (progressCorrupt) shouldSaveProgress = false;
  if (shouldSaveScenarios) saveScenariosState();
  if (shouldSaveProgress) saveProgressNow();
  if (storageLoadError && !storageWriteFailed) setStatus(storageLoadError.message, 'bad');
  wireEvents();
  window.addEventListener('pagehide', flushProgressSave);
  refreshAll();
  renderBuilderGrid();
  newSession();
  loadDevAutoreload();
}

init();
