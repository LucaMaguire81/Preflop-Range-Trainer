'use strict';

function loadExactRanges(confirmReplace) {
  const existing = Object.keys(state.scenarios).length;
  if (
    confirmReplace &&
    existing &&
    !confirm('Replace the current ' + existing + ' scenario(s) with the 59 Divisão Cobre charts?')
  ) {
    return;
  }
  let parsed;
  try {
    parsed = parseInput(EXACT_RANGES_TEXT);
  } catch (e) {
    setStatus('Could not load the built-in ranges: ' + e.message, 'bad');
    return;
  }
  state.scenarios = parsed.scenarios;
  state.rangeSet = EXACT_RANGE_SET;
  state.initialized = true;
  invalidateScenarioCaches();
  pruneProgress();
  clearBuilderGrid();
  saveState();
  refreshAll();
  newSession();
  setStatus(
    'Loaded ' + Object.keys(parsed.scenarios).length + ' exact Divisão Cobre scenarios.',
    'good',
  );
}

function handleImport(mode) {
  if (!importText) {
    setStatus('Import controls are not available.', 'bad');
    return;
  }
  const text = importText.value;
  if (!text.trim()) {
    setStatus('Paste ranges first.', 'bad');
    return;
  }
  let parsed;
  try {
    parsed = parseInput(text);
  } catch (e) {
    setStatus(e.message, 'bad');
    return;
  }

  const incomingNames = Object.keys(parsed.scenarios);
  if (mode === 'replace') {
    const existing = Object.keys(state.scenarios).length;
    if (
      existing &&
      !confirm(
        'Replace the current ' +
          existing +
          ' scenario(s) with ' +
          incomingNames.length +
          ' imported scenario(s)?',
      )
    ) {
      return;
    }
    state.scenarios = parsed.scenarios;
  } else {
    const merged = { ...state.scenarios };
    let added = 0;
    let overwritten = 0;
    for (const name of incomingNames) {
      if (merged[name]) {
        if (!confirm('Scenario "' + name + '" already exists. Overwrite?')) continue;
        overwritten++;
      } else {
        added++;
      }
      merged[name] = parsed.scenarios[name];
    }
    if (!added && !overwritten) {
      setStatus('No scenarios imported.', 'bad');
      return;
    }
    state.scenarios = merged;
  }

  state.rangeSet = 'custom';
  state.initialized = true;
  invalidateScenarioCaches();
  pruneProgress();
  clearBuilderGrid();
  saveState();
  refreshAll();
  newSession();
  setStatus('Imported ' + incomingNames.length + ' scenario(s).', 'good');
}

function resetProgress() {
  if (!confirm('Reset all learning progress and stats? Your ranges will be kept.')) return;
  state.progress = {};
  state.practice = { answered: 0, reportGenerated: false };
  standardPracticeMode = false;
  saveProgressNow();
  newSession();
  markTabDirty('stats', 'weakness');
  renderActiveTab();
  setStatus('Learning progress and stats reset.', 'good');
}

function clearEverything() {
  if (!confirm('Remove all ranges and progress? This cannot be undone.')) return;
  const next = defaultState();
  next.initialized = true;
  next.rangeSet = 'empty';
  state = next;
  standardPracticeMode = false;
  invalidateScenarioCaches();
  if (importText) importText.value = '';
  clearBuilderGrid();
  saveState();
  refreshAll();
  newSession();
  setStatus('Everything cleared. Import ranges or load the sample to start again.', 'good');
}
