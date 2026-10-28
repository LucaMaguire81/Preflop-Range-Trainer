'use strict';

function renderQuestion() {
  if (!current) return;
  const { sc, hand } = current;
  document.getElementById('qScenario').textContent = sc.name;
  document.getElementById('qDescription').textContent = sc.description || '';

  const cardsEl = document.getElementById('qCards');
  cardsEl.innerHTML = '';
  const cards = makeCards(hand);
  for (const card of cards) {
    const el = document.createElement('div');
    el.className = 'card' + (card.suit === '♥' || card.suit === '♦' ? ' red' : '');
    el.textContent = card.rank + card.suit;
    cardsEl.appendChild(el);
  }

  document.getElementById('qNotation').textContent = hand;
  renderTable(sc);

  const actionsEl = document.getElementById('qActions');
  actionsEl.innerHTML = '';
  const availableActions = getAvailableActions(sc);
  availableActions.forEach((category) => {
    const key = ACTION_ORDER.indexOf(category) + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'action-btn';
    btn.style.setProperty('--action-color', actionColor(category));
    btn.style.setProperty('--action-text', actionTextColor(category));
    btn.dataset.action = category;
    btn.dataset.key = String(key);
    const keySpan = document.createElement('span');
    keySpan.className = 'key';
    keySpan.textContent = String(key);
    btn.appendChild(keySpan);
    btn.appendChild(document.createTextNode(actionButtonLabel(category, sc)));
    btn.addEventListener('click', () => submitAnswer(category));
    actionsEl.appendChild(btn);
  });

  const actionHint = document.getElementById('actionHint');
  if (actionHint) {
    if (resolveScenarioMeta(sc).spot === 'rfi') {
      actionHint.hidden = false;
      actionHint.textContent = 'Call is unavailable in RFI spots because there is no bet to call.';
    } else {
      actionHint.hidden = true;
      actionHint.textContent = '';
    }
  }

  const feedback = document.getElementById('qFeedback');
  feedback.textContent = '';
  feedback.className = 'feedback';

  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;

  answered = false;
  lastKey = current.key;
  const scenarioHeading = document.getElementById('qScenario');
  if (scenarioHeading) scenarioHeading.focus({ preventScroll: true });
}

function scenariosMatchingSpotFilters() {
  const position = getPositionFilter();
  const spot = getSpotFilter();
  return Object.values(state.scenarios)
    .filter(
      (sc) =>
        (spot === 'all' || scenarioSpotGroup(sc) === spot) &&
        (position === 'all' || scenarioHero(sc) === position),
    )
    .map((sc) => sc.name)
    .sort((a, b) => a.localeCompare(b));
}

function populateScenarioFilterOptions(saveIfChanged) {
  if (!scenarioFilterSelect) return;
  const names = scenariosMatchingSpotFilters();
  let selected = getScenarioFilter();
  let reset = false;
  if (selected !== 'all' && !names.includes(selected)) {
    selected = 'all';
    state.settings.scenarioFilter = 'all';
    reset = true;
  }
  scenarioFilterSelect.innerHTML = '';
  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'All specific spots';
  scenarioFilterSelect.appendChild(allOption);
  for (const name of names) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    scenarioFilterSelect.appendChild(option);
  }
  scenarioFilterSelect.value = selected;
  scenarioFilterSelect.disabled = !!drillFocus || names.length === 0;
  if (reset && saveIfChanged) saveScenariosState();
}

function submitAnswer(chosenAction) {
  if (answered || !current) return;
  answered = true;

  const { sc, hand } = current;
  const result = recordAnswer(sc, hand, chosenAction);
  const { correctCategories, chosenCategory, isCorrect } = result;
  saveProgress();
  updateStandardPracticeUI();

  const buttons = [...document.querySelectorAll('#qActions .action-btn')];
  for (const btn of buttons) {
    btn.disabled = true;
    const btnCategory = actionCategory(btn.dataset.action);
    if (correctCategories.has(btnCategory)) btn.classList.add('correct');
    if (btnCategory === chosenCategory && !isCorrect) btn.classList.add('wrong');
  }

  const feedback = document.getElementById('qFeedback');
  const correctLabel = correctActionLabel(sc, hand);
  const chosenLabel = actionButtonLabel(chosenCategory, sc);
  feedback.className = 'feedback ' + (isCorrect ? 'good' : 'bad');
  feedback.textContent = isCorrect
    ? 'Correct. You chose ' + chosenLabel + '.'
    : 'Incorrect. You chose ' + chosenLabel + '. Correct: ' + correctLabel + '.';

  document.getElementById('nextBtn').disabled = false;
  document.getElementById('nextBtn').focus({ preventScroll: true });
  updateStats();
  updateDueCount();
  markTabDirty('stats', 'weakness');
}

function updateDrillEmptyActions() {
  const exactBtn = document.getElementById('emptyExactBtn');
  const clearFilterBtn = document.getElementById('clearFilterBtn');
  const hasScenarios = Object.keys(state.scenarios).length > 0;
  const hasFilter =
    getPositionFilter() !== 'all' || getSpotFilter() !== 'all' || getScenarioFilter() !== 'all';
  const filterBlocks = hasScenarios && !drillFocus && hasFilter && !getDrillScenarios().length;
  if (exactBtn) exactBtn.hidden = hasScenarios;
  if (clearFilterBtn) clearFilterBtn.hidden = !filterBlocks;
}

function clearPositionFilter() {
  state.settings.positionFilter = 'all';
  state.settings.spotFilter = 'all';
  state.settings.scenarioFilter = 'all';
  if (positionFilterSelect) positionFilterSelect.value = 'all';
  if (spotFilterSelect) spotFilterSelect.value = 'all';
  populateScenarioFilterOptions(false);
  saveScenariosState();
  exitStandardPractice();
  newSession();
}

function setDrillEmptyText() {
  updateDrillEmptyActions();
  const emptyText = document.getElementById('drillEmptyText');
  if (!emptyText) return;
  if (drillFocus) {
    emptyText.textContent =
      'No drillable hands for the focused range. Try enabling Include fold hands or clear the focus.';
    return;
  }
  const filter = getPositionFilter();
  if (!Object.keys(state.scenarios).length) {
    emptyText.textContent = 'No ranges loaded yet. Load the Divisão Cobre ranges to start.';
  } else if (!getDrillScenarios().length) {
    emptyText.textContent =
      filter !== 'all' || getSpotFilter() !== 'all' || getScenarioFilter() !== 'all'
        ? 'No scenarios match the current position or spot filters. Choose All positions / All spots or change the filters.'
        : 'No scenarios match the current filters.';
  } else {
    emptyText.textContent = 'No drillable hands match the current filters.';
  }
}

function showSessionComplete() {
  const emptyEl = document.getElementById('drillEmpty');
  const startEl = document.getElementById('drillStart');
  const completeEl = document.getElementById('drillComplete');
  const questionEl = document.getElementById('question');
  current = null;
  answered = false;
  if (emptyEl) emptyEl.style.display = 'none';
  if (startEl) startEl.style.display = 'none';
  if (questionEl) questionEl.style.display = 'none';
  if (completeEl) completeEl.style.display = 'block';
  const summary = document.getElementById('sessionSummary');
  if (summary) {
    const total = session.total;
    const pct = total ? Math.round((session.correct / total) * 100) : 0;
    summary.textContent = session.correct + ' / ' + total + ' correct (' + pct + '%)';
  }
  const heading = document.getElementById('sessionCompleteHeading');
  if (heading) heading.focus({ preventScroll: true });
  updateDueCount();
  updateStats();
  markTabDirty('stats', 'weakness');
}

function startQuestion() {
  const emptyEl = document.getElementById('drillEmpty');
  const startEl = document.getElementById('drillStart');
  const completeEl = document.getElementById('drillComplete');
  const questionEl = document.getElementById('question');

  if (!sessionQueue.length) {
    current = null;
    answered = false;
    if (startEl) startEl.style.display = 'none';
    if (completeEl) completeEl.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'block';
    if (questionEl) questionEl.style.display = 'none';
    setDrillEmptyText();
    updateDueCount();
    updateStats();
    return;
  }

  if (sessionIndex >= sessionQueue.length) {
    showSessionComplete();
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (startEl) startEl.style.display = 'none';
  if (completeEl) completeEl.style.display = 'none';
  if (questionEl) questionEl.style.display = 'block';
  current = sessionQueue[sessionIndex++];
  renderQuestion();
  updateStats();
  updateDueCount();
}

function showDrillStart() {
  const emptyEl = document.getElementById('drillEmpty');
  const startEl = document.getElementById('drillStart');
  const completeEl = document.getElementById('drillComplete');
  const questionEl = document.getElementById('question');
  current = null;
  answered = false;
  if (!Object.keys(state.scenarios).length || !sessionQueue.length) {
    if (startEl) startEl.style.display = 'none';
    if (completeEl) completeEl.style.display = 'none';
    if (questionEl) questionEl.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'block';
    setDrillEmptyText();
  } else {
    if (emptyEl) emptyEl.style.display = 'none';
    if (completeEl) completeEl.style.display = 'none';
    if (questionEl) questionEl.style.display = 'none';
    if (startEl) startEl.style.display = 'block';
    const startBtn = document.getElementById('startDrillBtn');
    if (startBtn) startBtn.focus({ preventScroll: true });
  }
  updateDrillEmptyActions();
  updateDueCount();
  updateStats();
}

function renderDrillFocus() {
  const bar = document.getElementById('drillFocusBar');
  const label = document.getElementById('drillFocusLabel');
  if (drillFocus && Array.isArray(drillFocus.entries)) {
    drillFocus.entries = drillFocus.entries.filter(
      (entry) => state.scenarios[entry.scenarioName] && ALL_HAND_SET.has(entry.hand),
    );
    if (!drillFocus.entries.length) drillFocus = null;
  } else if (drillFocus && !state.scenarios[drillFocus.scenarioName]) {
    drillFocus = null;
  }
  if (bar) bar.hidden = !drillFocus;
  if (label) {
    if (!drillFocus) {
      label.textContent = '';
    } else if (Array.isArray(drillFocus.entries)) {
      label.textContent =
        (drillFocus.label || 'Missed hands') + ' · ' + drillFocus.entries.length + ' hands';
    } else {
      label.textContent =
        drillFocus.scenarioName +
        (drillFocus.hands && drillFocus.hands.length ? ' · ' + drillFocus.hands.join(', ') : '');
    }
  }
  if (positionFilterSelect) {
    positionFilterSelect.disabled = !!drillFocus;
    positionFilterSelect.title = drillFocus
      ? 'Position filter is paused while a weakness focus is active.'
      : '';
  }
  if (spotFilterSelect) {
    spotFilterSelect.disabled = !!drillFocus;
    spotFilterSelect.title = drillFocus
      ? 'Spot filter is paused while a weakness focus is active.'
      : '';
  }
  if (scenarioFilterSelect) {
    scenarioFilterSelect.disabled = !!drillFocus || scenarioFilterSelect.options.length <= 1;
    scenarioFilterSelect.title = drillFocus
      ? 'Specific spot filter is paused while a weakness focus is active.'
      : '';
  }
}

function resetSessionState() {
  session = { correct: 0, wrong: 0, streak: 0, total: 0 };
  mistakes = [];
  lastKey = null;
  current = null;
  answered = false;
  invalidateDrillCaches();
  sessionQueue = buildSessionQueue();
  sessionIndex = 0;
  updateStandardPracticeUI();
}

function newSession() {
  drillFocus = null;
  resetSessionState();
  renderDrillFocus();
  showDrillStart();
}

function updateStandardPracticeUI() {
  const practice =
    state && state.practice ? state.practice : { answered: 0, reportGenerated: false };
  const answered = Number.isFinite(practice.answered) ? Math.max(0, practice.answered) : 0;
  const target = typeof STANDARD_PRACTICE_TARGET === 'number' ? STANDARD_PRACTICE_TARGET : 500;
  const done = Math.min(answered, target);
  const pct = target ? Math.round((done / target) * 100) : 0;
  const bar = document.getElementById('practiceProgressBar');
  if (bar) bar.style.width = pct + '%';
  const text = document.getElementById('practiceProgressText');
  if (text) {
    text.textContent =
      answered + ' / ' + target + ' hands' + (answered >= target ? ' · report unlocked' : '');
  }
  const reportBtn = document.getElementById('generateReportBtn');
  if (reportBtn) reportBtn.disabled = answered < target;
  const startBtn = document.getElementById('standardPracticeBtn');
  if (startBtn) {
    startBtn.textContent = standardPracticeMode
      ? 'Restart standard practice'
      : 'Start standard practice';
  }
  const status = document.getElementById('standardPracticeStatus');
  if (status) {
    status.textContent = standardPracticeMode
      ? 'Standard practice active: all loaded scenarios and hands, no filters.'
      : 'Train every loaded scenario and hand with no filters.';
  }
}

function exitStandardPractice() {
  if (!standardPracticeMode) return;
  standardPracticeMode = false;
  updateStandardPracticeUI();
}

function startStandardPractice() {
  standardPracticeMode = true;
  drillFocus = null;
  resetSessionState();
  renderDrillFocus();
  switchTab('drill');
  startQuestion();
}

function generatePracticeReport() {
  const practice =
    state && state.practice ? state.practice : { answered: 0, reportGenerated: false };
  const answered = Number.isFinite(practice.answered) ? practice.answered : 0;
  const target = typeof STANDARD_PRACTICE_TARGET === 'number' ? STANDARD_PRACTICE_TARGET : 500;
  if (answered < target) return;
  state.practice = { answered, reportGenerated: true };
  saveProgressNow();
  switchTab('weakness');
  updateStandardPracticeUI();
}

function startNormalDrill() {
  standardPracticeMode = false;
  drillFocus = null;
  resetSessionState();
  renderDrillFocus();
  switchTab('drill');
  startQuestion();
}

function startFocusedDrill(scenarioName, hands) {
  if (!state.scenarios[scenarioName]) return;
  standardPracticeMode = false;
  drillFocus = {
    scenarioName,
    hands: Array.isArray(hands) && hands.length ? hands.slice() : null,
  };
  resetSessionState();
  renderDrillFocus();
  switchTab('drill');
  if (!sessionQueue.length) {
    showDrillStart();
    return;
  }
  startQuestion();
}

function startMissedDrill(entries) {
  const valid = (Array.isArray(entries) ? entries : []).filter(
    (entry) => entry && state.scenarios[entry.scenarioName] && ALL_HAND_SET.has(entry.hand),
  );
  if (!valid.length) return;
  standardPracticeMode = false;
  const unique = [];
  const seen = new Set();
  for (const entry of valid) {
    const key = entry.scenarioName + '::' + entry.hand;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ scenarioName: entry.scenarioName, hand: entry.hand });
  }
  drillFocus = { entries: unique, label: 'Missed hands' };
  resetSessionState();
  sessionQueue = selectSessionItems(getPool(), 0, Date.now());
  sessionIndex = 0;
  renderDrillFocus();
  switchTab('drill');
  if (!sessionQueue.length) {
    showDrillStart();
    return;
  }
  startQuestion();
}

function updateStats() {
  document.getElementById('statCorrect').textContent = session.correct;
  document.getElementById('statWrong').textContent = session.wrong;
  document.getElementById('statAccuracy').textContent = session.total
    ? Math.round((session.correct / session.total) * 100) + '%'
    : 'N/A';
  document.getElementById('statStreak').textContent = session.streak;
}

function updateDueCount() {
  const el = document.getElementById('dueCount');
  if (!el) return;
  const pool = getPool();
  if (!pool.length) {
    el.textContent = '';
    return;
  }
  const counts = getSrsCounts(pool);
  if (sessionQueue.length) {
    const done = Math.min(sessionIndex, sessionQueue.length);
    el.textContent =
      'Session: ' +
      done +
      ' / ' +
      sessionQueue.length +
      ' · ' +
      counts.due +
      ' due / ' +
      counts.total +
      ' hands';
    return;
  }
  el.textContent =
    counts.due +
    ' due / ' +
    counts.fresh +
    ' new / ' +
    counts.total +
    ' hands' +
    (counts.due === 0 ? ' · early review' : '');
}
