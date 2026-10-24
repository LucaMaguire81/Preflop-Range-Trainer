'use strict';

function refreshAll() {
  populateSelect(rangeScenarioSelect);
  includeFoldCheckbox.checked = !!state.settings.includeFold;
  if (positionFilterSelect) positionFilterSelect.value = getPositionFilter();
  renderDrillFocus();
  renderRanges();
  renderCumulativeStats();
  renderWeaknessHunter();
}

function setStatus(message, kind) {
  if (!importStatus) return;
  importStatus.textContent = message;
  importStatus.className = 'status' + (kind ? ' ' + kind : '');
}

function setImageStatus(message, kind) {
  const el = document.getElementById('imageStatus');
  if (!el) return;
  el.textContent = message;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function switchTab(name) {
  for (const btn of document.querySelectorAll('.tabs button')) {
    const selected = btn.dataset.tab === name;
    btn.classList.toggle('active', selected);
    btn.setAttribute('aria-selected', String(selected));
  }
  for (const tab of document.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.id === 'tab-' + name);
  }
  if (name === 'ranges') renderRanges();
  if (name === 'stats') renderCumulativeStats();
  if (name === 'weakness') renderWeaknessHunter();
  if (name === 'drill') {
    renderDrillFocus();
    updateDueCount();
  }
}

function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try {
      data = JSON.parse(String(reader.result || ''));
    } catch (e) {
      setStatus('That file is not valid JSON.', 'bad');
      return;
    }
    if (!isPlainObject(data) || !isPlainObject(data.scenarios)) {
      setStatus('Backup file is missing a valid "scenarios" object.', 'bad');
      return;
    }
    if (!confirm('Restore this backup? It will replace the current ranges and progress.')) return;
    state = normalizeLoadedState({
      scenarios: data.scenarios,
      progress: isPlainObject(data.progress) ? data.progress : {},
      settings: isPlainObject(data.settings) ? data.settings : { includeFold: true, positionFilter: 'all' },
      initialized: true,
    });
    if (!isPlainObject(state.settings)) state.settings = { includeFold: true, positionFilter: 'all' };
    if (typeof state.settings.includeFold !== 'boolean') state.settings.includeFold = true;
    if (!VALID_POSITION_SET.has(state.settings.positionFilter)) state.settings.positionFilter = 'all';
    state.initialized = true;
    saveState();
    refreshAll();
    newSession();
    setStatus('Backup restored: ' + Object.keys(state.scenarios).length + ' scenario(s).', 'good');
  };
  reader.onerror = () => setStatus('Could not read that backup file.', 'bad');
  reader.readAsText(file);
}

function wireEvents() {
  for (const btn of document.querySelectorAll('.tabs button')) {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  }

  if (positionFilterSelect) {
    positionFilterSelect.addEventListener('change', () => {
      const value = positionFilterSelect.value;
      state.settings.positionFilter = VALID_POSITION_SET.has(value) ? value : 'all';
      saveState();
      newSession();
    });
  }
  rangeScenarioSelect.addEventListener('change', renderRanges);
  includeFoldCheckbox.addEventListener('change', () => {
    state.settings.includeFold = includeFoldCheckbox.checked;
    saveState();
    newSession();
  });

  document.getElementById('newSessionBtn').addEventListener('click', newSession);
  document.getElementById('startDrillBtn').addEventListener('click', startQuestion);
  document.getElementById('completeNewSessionBtn').addEventListener('click', newSession);
  document.getElementById('nextBtn').addEventListener('click', startQuestion);
  document.getElementById('emptyExactBtn').addEventListener('click', () => loadExactRanges(false));
  document.getElementById('resetStatsBtn').addEventListener('click', resetProgress);
  const clearFocusBtn = document.getElementById('clearDrillFocusBtn');
  if (clearFocusBtn) clearFocusBtn.addEventListener('click', newSession);
  const weaknessTab = document.getElementById('tab-weakness');
  if (weaknessTab) {
    weaknessTab.addEventListener('click', (event) => {
      const trainBtn = event.target.closest('[data-weakness-train]');
      if (trainBtn) {
        startFocusedDrill(trainBtn.dataset.weaknessTrain);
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
        const button = document.querySelector('#qActions .action-btn[data-key="' + event.key + '"]');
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

function init() {
  rangeScenarioSelect = document.getElementById('rangeScenario');
  positionFilterSelect = document.getElementById('positionFilter');
  includeFoldCheckbox = document.getElementById('includeFold');
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

  const loaded = loadState();
  if (loaded) {
    state = normalizeLoadedState(loaded);
    const names = Object.keys(state.scenarios);
    let oldSample = false;
    if (!state.rangeSet && names.length) {
      try {
        const sampleNames = new Set(Object.keys(parseInput(SAMPLE_TEXT).scenarios));
        oldSample = names.every(name => sampleNames.has(name));
      } catch (e) {
        oldSample = false;
      }
    }
    if (!state.initialized || !names.length || oldSample) {
      try {
        state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
        state.rangeSet = EXACT_RANGE_SET;
      } catch (e) {
        state.scenarios = {};
      }
      state.initialized = true;
      saveState();
    }
  } else {
    state = defaultState();
    try {
      state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
      state.rangeSet = EXACT_RANGE_SET;
    } catch (e) {
      state.scenarios = {};
    }
    state.initialized = true;
    saveState();
  }

  pruneProgress();
  saveState();
  wireEvents();
  refreshAll();
  renderImageGrid();
  newSession();
}

init();
