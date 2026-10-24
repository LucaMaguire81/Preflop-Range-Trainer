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

function imageActionForHand(hand) {
  for (const [action, hands] of Object.entries(imageGrid)) {
    if (hands.has(hand)) return action;
  }
  return null;
}

function renderImageLegend() {
  const legendEl = document.getElementById('imageGridLegend');
  if (!legendEl) return;
  legendEl.innerHTML = '';
  const current = imageActionSelect ? imageActionSelect.value : 'Raise';
  const actions = new Set([current, ...Object.keys(imageGrid)]);
  for (const action of actions) {
    const count = (imageGrid[action] || new Set()).size;
    if (!count && action !== current) continue;
    const item = document.createElement('div');
    item.className = 'legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = builderColor(action);
    const label = document.createElement('span');
    label.textContent = action + ' (' + count + ')';
    item.appendChild(swatch);
    item.appendChild(label);
    legendEl.appendChild(item);
  }
}

function renderImageGrid() {
  const gridEl = document.getElementById('imageGrid');
  if (!gridEl) return;
  gridEl.innerHTML = '';
  const current = imageActionSelect ? imageActionSelect.value : 'Raise';
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const hand = handFromGrid(row, col);
      const action = imageActionForHand(hand);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell image-cell';
      btn.dataset.hand = hand;
      btn.textContent = hand;
      const color = builderColor(action || 'Fold');
      btn.style.background = color;
      btn.style.color = textColorForHex(color);
      btn.title = hand + ': ' + (action || 'Fold');
      btn.setAttribute('aria-pressed', String(action === current));
      btn.addEventListener('click', () => toggleImageHand(hand));
      gridEl.appendChild(btn);
    }
  }
  renderImageLegend();
}

function toggleImageHand(hand) {
  const action = imageActionSelect ? imageActionSelect.value : 'Raise';
  if (!imageGrid[action]) imageGrid[action] = new Set();
  if (imageGrid[action].has(hand)) {
    imageGrid[action].delete(hand);
  } else {
    for (const [otherAction, hands] of Object.entries(imageGrid)) {
      if (otherAction !== action) hands.delete(hand);
    }
    imageGrid[action].add(hand);
  }
  renderImageGrid();
}

function clearImageGrid() {
  imageGrid = {};
  renderImageGrid();
  setImageStatus('Grid cleared.', 'good');
}

function handleImageFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = document.getElementById('imagePreview');
    const empty = document.getElementById('imagePreviewEmpty');
    if (!img) return;
    img.src = String(reader.result || '');
    img.hidden = false;
    if (empty) empty.hidden = true;
    setImageStatus('Image loaded. Detect cells or use the manual grid.', 'good');
  };
  reader.onerror = () => setImageStatus('Could not read that image.', 'bad');
  reader.readAsDataURL(file);
}

function quantizeColor(r, g, b) {
  const q = value => Math.round(value / 16) * 16;
  return q(r) + ',' + q(g) + ',' + q(b);
}

function parseQuantizedColor(key) {
  const parts = String(key).split(',').map(Number);
  return { r: parts[0] || 0, g: parts[1] || 0, b: parts[2] || 0 };
}

function detectHandsFromImage(img) {
  const size = 390;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  try {
    ctx.drawImage(img, 0, 0, size, size);
  } catch (e) {
    return [];
  }
  let imageData;
  try {
    imageData = ctx.getImageData(0, 0, size, size).data;
  } catch (e) {
    return [];
  }
  const cell = size / 13;
  const samples = [];
  const sampleRegion = (x, y, w) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(size, Math.round(x + w));
    const y1 = Math.min(size, Math.round(y + w));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const idx = (py * size + px) * 4;
        r += imageData[idx];
        g += imageData[idx + 1];
        b += imageData[idx + 2];
        count++;
      }
    }
    if (!count) return { r: 0, g: 0, b: 0 };
    return { r: r / count, g: g / count, b: b / count };
  };

  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const x = col * cell;
      const y = row * cell;
      const inset = cell * 0.18;
      const w = cell * 0.22;
      const points = [
        [x + inset, y + inset],
        [x + cell - inset - w, y + inset],
        [x + inset, y + cell - inset - w],
        [x + cell - inset - w, y + cell - inset - w],
      ];
      let r = 0;
      let g = 0;
      let b = 0;
      for (const [px, py] of points) {
        const sample = sampleRegion(px, py, w);
        r += sample.r;
        g += sample.g;
        b += sample.b;
      }
      samples.push({ row, col, r: r / points.length, g: g / points.length, b: b / points.length });
    }
  }

  const counts = new Map();
  for (const sample of samples) {
    const key = quantizeColor(sample.r, sample.g, sample.b);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  let backgroundKey = null;
  let backgroundCount = -1;
  for (const [key, count] of counts) {
    if (count > backgroundCount) {
      backgroundCount = count;
      backgroundKey = key;
    }
  }
  const background = parseQuantizedColor(backgroundKey);
  const hands = [];
  for (const sample of samples) {
    const distance = Math.sqrt(
      Math.pow(sample.r - background.r, 2) +
      Math.pow(sample.g - background.g, 2) +
      Math.pow(sample.b - background.b, 2)
    );
    if (distance > 45) hands.push(handFromGrid(sample.row, sample.col));
  }
  return hands;
}

function detectImageGrid() {
  const img = document.getElementById('imagePreview');
  if (!img || img.hidden || !img.naturalWidth) {
    setImageStatus('Choose an image first.', 'bad');
    return;
  }
  const hands = detectHandsFromImage(img);
  if (!hands.length) {
    setImageStatus('No cells detected. The image may not be a clean 13×13 chart; use the manual grid instead.', 'bad');
    return;
  }
  const action = imageActionSelect ? imageActionSelect.value : 'Raise';
  imageGrid[action] = new Set(hands);
  for (const [otherAction, set] of Object.entries(imageGrid)) {
    if (otherAction === action) continue;
    for (const hand of hands) set.delete(hand);
  }
  renderImageGrid();
  setImageStatus('Detected ' + hands.length + ' cell(s) for ' + action + '. Review the grid before adding.', 'good');
}

function prefillImageMetaFromName() {
  const nameInput = document.getElementById('imageScenarioName');
  if (!nameInput) return;
  const name = nameInput.value.trim();
  const sc = name ? state.scenarios[name] : null;
  if (!sc) return;
  const meta = resolveScenarioMeta(sc);
  const setSelect = (id, value) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (value && [...el.options].some(option => option.value === value)) {
      el.value = value;
    } else if ([...el.options].some(option => option.value === '')) {
      el.value = '';
    }
  };
  setSelect('imageHero', meta.hero);
  setSelect('imageSpot', meta.spot);
  setSelect('imageOpener', meta.opener);
  setSelect('imageAggressor', meta.aggressor);
  setSelect('imageCaller', meta.caller);
}

function addImageRange() {
  const nameInput = document.getElementById('imageScenarioName');
  const name = nameInput ? nameInput.value.trim() : '';
  if (!name) {
    setImageStatus('Enter a scenario name.', 'bad');
    return;
  }
  const existing = state.scenarios[name];
  let meta = null;
  if (!existing) {
    const hero = normalizePositionValue(document.getElementById('imageHero').value);
    const spot = normalizeSpotValue(document.getElementById('imageSpot').value);
    if (!hero) {
      setImageStatus('Choose a hero position.', 'bad');
      return;
    }
    if (!spot) {
      setImageStatus('Choose a spot.', 'bad');
      return;
    }
    meta = { hero, spot };
    for (const key of ['opener', 'aggressor', 'caller']) {
      const el = document.getElementById('image' + key.charAt(0).toUpperCase() + key.slice(1));
      const value = el ? normalizePositionValue(el.value) : null;
      if (value) meta[key] = value;
    }
  }

  const incoming = [];
  for (const [action, hands] of Object.entries(imageGrid)) {
    if (normAction(action) === 'fold' || !hands.size) continue;
    incoming.push({ display: action, hands: [...hands] });
  }
  if (!incoming.length) {
    setImageStatus('Mark at least one non-fold hand in the grid.', 'bad');
    return;
  }

  if (existing) {
    const actions = existing.actions.map(action => ({ display: action.display, hands: new Set(action.hands) }));
    const actionByNorm = new Map(actions.map(action => [normAction(action.display), action]));
    const existingHandAction = { ...existing.handAction };
    const conflicts = [];
    for (const inc of incoming) {
      const incNorm = normAction(inc.display);
      let target = actionByNorm.get(incNorm);
      if (!target) {
        target = { display: inc.display, hands: new Set() };
        actions.push(target);
        actionByNorm.set(incNorm, target);
      }
      for (const hand of inc.hands) {
        const currentAction = existingHandAction[hand] || 'Fold';
        if (normAction(currentAction) !== 'fold' && normAction(currentAction) !== incNorm) {
          conflicts.push(hand + ' (' + currentAction + ')');
          continue;
        }
        target.hands.add(hand);
        existingHandAction[hand] = inc.display;
      }
    }
    if (conflicts.length) {
      const shown = conflicts.slice(0, 5).join(', ');
      setImageStatus('Not added: ' + shown + (conflicts.length > 5 ? '…' : '') + ' already belong to another action in "' + name + '".', 'bad');
      return;
    }
    const rebuilt = rebuildScenario(name, existing.description, existing.meta, actions.map(action => ({ display: action.display, hands: [...action.hands] })));
    if (!rebuilt) {
      setImageStatus('Could not merge those hands.', 'bad');
      return;
    }
    state.scenarios[name] = rebuilt;
  } else {
    const rebuilt = rebuildScenario(name, '', meta, incoming);
    if (!rebuilt) {
      setImageStatus('Could not create that scenario.', 'bad');
      return;
    }
    state.scenarios[name] = rebuilt;
  }

  state.initialized = true;
  state.rangeSet = 'custom';
  saveState();
  refreshAll();
  newSession();
  setImageStatus('Added to "' + name + '".', 'good');
}
