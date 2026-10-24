'use strict';

function scenarioSearchOrder(sc) {
  const meta = resolveScenarioMeta(sc);
  const hero = POSITIONS.indexOf(meta.hero);
  const villain = POSITIONS.indexOf(meta.villain || meta.aggressor || meta.opener);
  return [hero === -1 ? 99 : hero, villain === -1 ? 99 : villain, String(sc.name || '')];
}

function populateSelect(select) {
  const previous = select.value;
  select.innerHTML = '';
  const groups = new Map();
  for (const name of Object.keys(state.scenarios)) {
    const sc = state.scenarios[name];
    const key = scenarioSpotGroup(sc);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sc);
  }
  for (const group of SPOT_GROUPS) {
    const items = groups.get(group.spot);
    if (!items || !items.length) continue;
    items.sort((a, b) => {
      const left = scenarioSearchOrder(a);
      const right = scenarioSearchOrder(b);
      for (let i = 0; i < left.length; i++) {
        if (left[i] < right[i]) return -1;
        if (left[i] > right[i]) return 1;
      }
      return 0;
    });
    const optgroup = document.createElement('optgroup');
    optgroup.label = group.label;
    for (const sc of items) {
      const opt = document.createElement('option');
      opt.value = sc.name;
      opt.textContent = sc.name;
      optgroup.appendChild(opt);
    }
    select.appendChild(optgroup);
  }
  if (previous && [...select.options].some((o) => o.value === previous)) {
    select.value = previous;
  } else if (select.options.length) {
    select.selectedIndex = 0;
  }
}

function renderRanges() {
  const meta = document.getElementById('rangeMeta');
  const gridEl = document.getElementById('rangeGrid');
  const legendEl = document.getElementById('rangeLegend');
  gridEl.innerHTML = '';
  legendEl.innerHTML = '';

  const sc = state.scenarios[rangeScenarioSelect.value];
  if (!sc) {
    meta.textContent =
      'No ranges loaded. Use the button in the Drill tab to load the Cobre ranges.';
    return;
  }

  let rangeCombos = 0;
  let mixedCount = 0;
  for (const hand of sc.inRange) {
    const mix = handMix(sc, hand);
    if (mix) {
      mixedCount++;
      rangeCombos +=
        comboCount(hand) *
        mix.reduce((sum, part) => sum + (part.norm === 'fold' ? 0 : part.weight), 0);
    } else {
      rangeCombos += comboCount(hand);
    }
  }
  rangeCombos = Math.round(rangeCombos * 10) / 10;
  const foldCount = ALL_HANDS.length - sc.inRange.length;
  meta.innerHTML =
    '<b>' +
    escapeHtml(sc.name) +
    '</b>' +
    (sc.description ? ' · ' + escapeHtml(sc.description) : '') +
    '<br>In range: ' +
    sc.inRange.length +
    ' hand types / ' +
    rangeCombos +
    ' combos · Fold: ' +
    foldCount +
    ' hand types' +
    (mixedCount ? ' · Mixed: ' + mixedCount + ' hand types' : '');

  const grid = document.createElement('div');
  grid.className = 'grid';
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      const hand = handFromGrid(row, col);
      const mix = handMix(sc, hand);
      const cell = document.createElement('div');
      cell.className = 'cell';
      if (mix) {
        cell.classList.add('mixed-cell');
        let cursor = 0;
        const stops = [];
        for (const part of mix) {
          const next = cursor + part.weight * 100;
          stops.push(
            scenarioColor(sc, part.display) +
              ' ' +
              cursor.toFixed(1) +
              '% ' +
              next.toFixed(1) +
              '%',
          );
          cursor = next;
        }
        cell.style.background = 'linear-gradient(90deg, ' + stops.join(', ') + ')';
        cell.style.color = '#fff';
        cell.title =
          hand +
          ': ' +
          mix.map((part) => part.display + ' ' + Math.round(part.weight * 100) + '%').join(' / ') +
          ' (' +
          comboCount(hand) +
          ' combos)';
      } else {
        const action = sc.handAction[hand] || 'Fold';
        cell.style.background = scenarioColor(sc, action);
        cell.style.color = scenarioTextColor(sc, action);
        cell.title = hand + ': ' + action + ' (' + comboCount(hand) + ' combos)';
      }
      cell.textContent = hand;
      grid.appendChild(cell);
    }
  }
  gridEl.appendChild(grid);

  const legendActions = [...sc.drillActions];
  for (const action of legendActions) {
    const norm = normAction(action);
    let count =
      norm === 'fold'
        ? foldCount
        : (sc.actions.find((a) => normAction(a.display) === norm) || { hands: [] }).hands.length;
    if (sc.mix) {
      for (const parts of Object.values(sc.mix)) {
        if (parts.some((part) => part.norm === norm)) count++;
      }
    }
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
