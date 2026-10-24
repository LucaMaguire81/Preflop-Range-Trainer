'use strict';

function rebuildScenario(name, description, meta, actions) {
  const handAction = {};
  for (const hand of ALL_HANDS) handAction[hand] = 'Fold';
  const inRange = new Set();
  const outActions = [];
  const seen = new Set();
  for (const action of actions) {
    const display = String(action.display || '').trim();
    const norm = normAction(display);
    if (!display || !norm || norm === 'fold' || seen.has(norm)) continue;
    const hands = [];
    for (const hand of action.hands || []) {
      if (!ALL_HAND_SET.has(hand) || inRange.has(hand)) continue;
      hands.push(hand);
      inRange.add(hand);
      handAction[hand] = display;
    }
    if (!hands.length) continue;
    seen.add(norm);
    outActions.push({ norm, display, hands: hands.sort((a, b) => HAND_ORDER.get(a) - HAND_ORDER.get(b)) });
  }
  if (!outActions.length) return null;
  const drillActions = outActions.map(action => action.display);
  drillActions.push('Fold');
  const normalizedMeta = {};
  for (const key of META_KEYS) {
    if (!meta || meta[key] == null || meta[key] === '') continue;
    const normalized = key === 'spot' ? normalizeSpotValue(meta[key]) : normalizePositionValue(meta[key]);
    if (normalized) normalizedMeta[key] = normalized;
  }
  return {
    name,
    description: description || '',
    meta: normalizedMeta,
    actions: outActions,
    handAction,
    inRange: [...inRange],
    drillActions,
  };
}

function builderActionForHand(hand) {
  for (const [action, hands] of Object.entries(builderGrid)) {
    if (hands.has(hand)) return action;
  }
  return null;
}

function actionAbbreviation(action) {
  const norm = normAction(action);
  if (norm === 'fold') return 'F';
  if (norm === 'call') return 'C';
  if (norm === 'raise' || norm === 'open' || norm === 'rfi') return 'R';
  if (norm === '3bet') return '3B';
  if (norm === '4bet' || norm === '5bet') return '4B';
  if (norm === 'squeeze') return 'SQ';
  if (norm === 'allin' || norm === 'jam' || norm === 'shove') return 'AI';
  return String(action).slice(0, 2).toUpperCase();
}

function renderBuilderLegend() {
  const legendEl = document.getElementById('builderLegend');
  if (!legendEl) return;
  legendEl.innerHTML = '';
  const current = builderActionSelect ? builderActionSelect.value : 'Raise';
  const actions = new Set([current, ...Object.keys(builderGrid)]);
  for (const action of actions) {
    const count = (builderGrid[action] || new Set()).size;
    if (!count && action !== current) continue;
    const item = document.createElement('div');
    item.className = 'legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = actionColor(action);
    const label = document.createElement('span');
    label.textContent = action + ' (' + count + ')';
    item.appendChild(swatch);
    item.appendChild(label);
    legendEl.appendChild(item);
  }
}

function builderCellAriaLabel(hand, action, current) {
  const assigned = action || 'Fold';
  return hand + ': ' + assigned + '. Press Enter or Space to assign ' + current + '.';
}

function renderBuilderGrid() {
  const gridEl = document.getElementById('builderGrid');
  if (!gridEl) return;
  const focused = document.activeElement && document.activeElement.dataset
    ? document.activeElement.dataset.hand
    : null;
  gridEl.innerHTML = '';
  const current = builderActionSelect ? builderActionSelect.value : 'Raise';
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const hand = handFromGrid(row, col);
      const action = builderActionForHand(hand);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell range-builder-cell';
      btn.dataset.hand = hand;
      btn.dataset.row = String(row);
      btn.dataset.col = String(col);
      btn.setAttribute('role', 'gridcell');
      btn.setAttribute('aria-pressed', String(action === current));
      btn.setAttribute('aria-label', builderCellAriaLabel(hand, action, current));
      btn.title = hand + ': ' + (action || 'Fold');
      const color = actionColor(action || 'Fold');
      btn.style.background = color;
      btn.style.color = textColorForHex(color);
      const handSpan = document.createElement('span');
      handSpan.className = 'cell-hand';
      handSpan.textContent = hand;
      const actionSpan = document.createElement('span');
      actionSpan.className = 'cell-action';
      actionSpan.setAttribute('aria-hidden', 'true');
      actionSpan.textContent = actionAbbreviation(action || 'Fold');
      btn.appendChild(handSpan);
      btn.appendChild(actionSpan);
      btn.addEventListener('click', () => toggleBuilderHand(hand));
      btn.addEventListener('keydown', (event) => handleBuilderCellKeydown(event, row, col, hand));
      gridEl.appendChild(btn);
    }
  }
  renderBuilderLegend();
  if (focused) {
    const next = gridEl.querySelector('[data-hand="' + focused + '"]');
    if (next) next.focus();
  }
}

function toggleBuilderHand(hand) {
  const action = builderActionSelect ? builderActionSelect.value : 'Raise';
  if (normAction(action) === 'fold') {
    for (const hands of Object.values(builderGrid)) hands.delete(hand);
    renderBuilderGrid();
    return;
  }
  if (!builderGrid[action]) builderGrid[action] = new Set();
  if (builderGrid[action].has(hand)) {
    builderGrid[action].delete(hand);
  } else {
    for (const [otherAction, hands] of Object.entries(builderGrid)) {
      if (otherAction !== action) hands.delete(hand);
    }
    builderGrid[action].add(hand);
  }
  renderBuilderGrid();
}

function focusBuilderCell(row, col) {
  const gridEl = document.getElementById('builderGrid');
  if (!gridEl) return;
  const target = gridEl.querySelector('[data-row="' + row + '"][data-col="' + col + '"]');
  if (target) target.focus();
}

function handleBuilderCellKeydown(event, row, col, hand) {
  let nextRow = row;
  let nextCol = col;
  if (event.key === 'ArrowLeft') nextCol = Math.max(0, col - 1);
  else if (event.key === 'ArrowRight') nextCol = Math.min(12, col + 1);
  else if (event.key === 'ArrowUp') nextRow = Math.max(0, row - 1);
  else if (event.key === 'ArrowDown') nextRow = Math.min(12, row + 1);
  else if (event.key === 'Home') { nextRow = 0; nextCol = 0; }
  else if (event.key === 'End') { nextRow = 12; nextCol = 12; }
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggleBuilderHand(hand);
    return;
  } else {
    return;
  }
  event.preventDefault();
  focusBuilderCell(nextRow, nextCol);
}

function clearBuilderGrid() {
  builderGrid = {};
  lastBuiltScenarioName = null;
  const trainBtn = document.getElementById('builderTrainBtn');
  if (trainBtn) trainBtn.disabled = true;
  renderBuilderGrid();
}

function setBuilderSelectValue(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  if (value && [...el.options].some(option => option.value === value)) el.value = value;
  else if ([...el.options].some(option => option.value === '')) el.value = '';
}

function prefillBuilderFromScenario() {
  const nameInput = document.getElementById('builderScenarioName');
  if (!nameInput) return;
  const name = nameInput.value.trim();
  const sc = name ? state.scenarios[name] : null;
  if (!sc) return;
  const meta = resolveScenarioMeta(sc);
  setBuilderSelectValue('builderHero', meta.hero);
  setBuilderSelectValue('builderSpot', meta.spot);
  builderGrid = {};
  for (const action of sc.actions) {
    if (normAction(action.display) === 'fold') continue;
    builderGrid[action.display] = new Set(action.hands);
  }
  if (sc.mix) {
    for (const [hand, parts] of Object.entries(sc.mix)) {
      const assigned = builderActionForHand(hand);
      if (assigned) continue;
      const nonFold = parts.filter(part => part.norm !== 'fold').sort((a, b) => b.weight - a.weight);
      if (!nonFold.length) continue;
      const action = nonFold[0].display;
      if (!builderGrid[action]) builderGrid[action] = new Set();
      builderGrid[action].add(hand);
    }
  }
  lastBuiltScenarioName = name;
  const trainBtn = document.getElementById('builderTrainBtn');
  if (trainBtn) trainBtn.disabled = false;
  renderBuilderGrid();
  setStatus('Loaded "' + name + '" into the grid.', 'good');
}

function saveBuiltScenario() {
  const nameInput = document.getElementById('builderScenarioName');
  const name = nameInput ? nameInput.value.trim() : '';
  if (!name) {
    setStatus('Enter a scenario name.', 'bad');
    return;
  }
  if (isReservedScenarioName(name)) {
    setStatus('Scenario name "' + name + '" is reserved.', 'bad');
    return;
  }
  const existing = state.scenarios[name];
  if (existing && !confirm('Scenario "' + name + '" already exists. Overwrite?')) {
    setStatus('Save cancelled.', 'good');
    return;
  }
  const inferred = inferScenarioMeta(name);
  const existingMeta = existing ? resolveScenarioMeta(existing) : null;
  const hero = normalizePositionValue(document.getElementById('builderHero').value) ||
    (existingMeta && existingMeta.hero) || inferred.hero;
  const spot = normalizeSpotValue(document.getElementById('builderSpot').value) ||
    (existingMeta && existingMeta.spot) || inferred.spot;
  if (!hero || !spot) {
    setStatus('Choose a hero and a spot, or use a name that infers them.', 'bad');
    return;
  }
  const incoming = [];
  for (const [action, hands] of Object.entries(builderGrid)) {
    if (normAction(action) === 'fold' || !hands.size) continue;
    incoming.push({ display: action, hands: [...hands] });
  }
  if (!incoming.length) {
    setStatus('Mark at least one non-fold hand in the grid.', 'bad');
    return;
  }
  const meta = existing ? { ...existing.meta } : { ...inferred };
  meta.hero = hero;
  meta.spot = spot;
  const rebuilt = rebuildScenario(name, existing ? existing.description : '', meta, incoming);
  if (!rebuilt) {
    setStatus('Could not create that scenario.', 'bad');
    return;
  }
  state.scenarios[name] = rebuilt;
  state.initialized = true;
  state.rangeSet = 'custom';
  pruneProgress();
  saveState();
  refreshAll();
  newSession();
  lastBuiltScenarioName = name;
  const trainBtn = document.getElementById('builderTrainBtn');
  if (trainBtn) trainBtn.disabled = false;
  setStatus('Saved "' + name + '".', 'good');
}

function trainBuiltScenario() {
  const nameInput = document.getElementById('builderScenarioName');
  const name = nameInput ? nameInput.value.trim() : '';
  if (!name || !state.scenarios[name]) {
    setStatus('Save a scenario before training it.', 'bad');
    return;
  }
  startFocusedDrill(name);
}
