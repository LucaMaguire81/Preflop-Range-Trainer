'use strict';

function readFileIntoEditor(file) {
  const reader = new FileReader();
  reader.onload = () => {
    importText.value = String(reader.result || '');
    setStatus('Loaded "' + file.name + '". Click "Replace ranges" to apply it.', 'good');
  };
  reader.onerror = () => setStatus('Could not read that file.', 'bad');
  reader.readAsText(file);
}

function loadExactRanges(confirmReplace) {
  const existing = Object.keys(state.scenarios).length;
  if (confirmReplace && existing && !confirm('Replace the current ' + existing + ' scenario(s) with the 59 Divisão Cobre charts?')) {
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
  pruneProgress();
  saveState();
  refreshAll();
  newSession();
  setStatus('Loaded ' + Object.keys(parsed.scenarios).length + ' exact Divisão Cobre scenarios.', 'good');
}

function handleImport() {
  const text = importText.value;
  if (!text.trim()) {
    setStatus('Paste or load ranges first.', 'bad');
    return;
  }
  let parsed;
  try {
    parsed = parseInput(text);
  } catch (e) {
    setStatus(e.message, 'bad');
    return;
  }

  const existing = Object.keys(state.scenarios).length;
  const incoming = Object.keys(parsed.scenarios).length;
  if (existing && !confirm('Replace the current ' + existing + ' scenario(s) with ' + incoming + ' imported scenario(s)?')) {
    return;
  }

  state.scenarios = parsed.scenarios;
  state.rangeSet = 'custom';
  state.initialized = true;
  pruneProgress();
  saveState();
  refreshAll();
  newSession();
  setStatus('Imported ' + incoming + ' scenario(s) and ' + Object.keys(parsed.scenarios).reduce((sum, name) => sum + parsed.scenarios[name].actions.length, 0) + ' action range(s).', 'good');
}

function rangesToText() {
  const lines = [];
  const metaLabels = {
    hero: 'Hero',
    spot: 'Spot',
    opener: 'Opener',
    aggressor: 'Aggressor',
    caller: 'Caller',
    villain: 'Villain',
  };
  const names = Object.keys(state.scenarios).sort((a, b) => a.localeCompare(b));
  for (const name of names) {
    const sc = state.scenarios[name];
    lines.push('### ' + sc.name + (sc.description ? ' | ' + sc.description : ''));
    const explicitMeta = isPlainObject(sc.meta) ? sc.meta : {};
    const resolvedMeta = resolveScenarioMeta(sc);
    for (const key of ['hero', 'spot', 'opener', 'aggressor', 'caller', 'villain']) {
      const value = explicitMeta[key] || ((key === 'hero' || key === 'spot') ? resolvedMeta[key] : null);
      if (value) lines.push(metaLabels[key] + ': ' + value);
    }
    for (const action of sc.actions) {
      if (!action.hands.length) continue;
      lines.push(action.display + ': ' + sortHands(action.hands).join(', '));
    }
    if (sc.mix) {
      const groups = new Map();
      for (const hand of Object.keys(sc.mix)) {
        const parts = sc.mix[hand];
        const key = parts.map(part => normAction(part.display) + ':' + part.weight).join('|');
        if (!groups.has(key)) groups.set(key, { parts, hands: [] });
        groups.get(key).hands.push(hand);
      }
      for (const group of groups.values()) {
        const spec = group.parts
          .map(part => part.display + ' ' + Math.round(part.weight * 100))
          .join(' / ');
        lines.push('Mix ' + spec + ': ' + sortHands(group.hands).join(', '));
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

function download(filename, text, mime) {
  const type = mime || 'text/plain';
  let url;
  let revoke = false;
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof Blob !== 'undefined') {
    url = URL.createObjectURL(new Blob([text], { type }));
    revoke = true;
  } else {
    url = 'data:' + type + ';charset=utf-8,' + encodeURIComponent(text);
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (revoke) URL.revokeObjectURL(url);
    a.remove();
  }, 1000);
}

function resetProgress() {
  if (!confirm('Reset all learning progress and stats? Your ranges will be kept.')) return;
  state.progress = {};
  saveState();
  newSession();
  renderCumulativeStats();
  renderWeaknessHunter();
  setStatus('Learning progress and stats reset.', 'good');
}

function clearEverything() {
  if (!confirm('Remove all ranges and progress? This cannot be undone.')) return;
  state = defaultState();
  state.initialized = true;
  saveState();
  importText.value = '';
  imageGrid = {};
  renderImageGrid();
  refreshAll();
  newSession();
  setStatus('Everything cleared. Import ranges or load the sample to start again.', 'good');
}
