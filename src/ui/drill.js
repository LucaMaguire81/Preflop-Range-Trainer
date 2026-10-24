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
    if (category === 'Call' && resolveScenarioMeta(sc).spot === 'rfi') {
      btn.disabled = true;
      btn.title = 'No bet to call in an RFI spot';
    }
    btn.addEventListener('click', () => submitAnswer(category));
    actionsEl.appendChild(btn);
  });

  const feedback = document.getElementById('qFeedback');
  feedback.textContent = '';
  feedback.className = 'feedback';

  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = true;

  answered = false;
  lastKey = current.key;
}

function submitAnswer(chosenAction) {
  if (answered || !current) return;
  answered = true;

  const { sc, hand, key } = current;
  const correctParts = correctActionsFor(sc, hand);
  const correctCategories = new Set(correctParts.map(part => actionCategory(part.display)));
  const chosenCategory = actionCategory(chosenAction);
  const isCorrect = correctCategories.has(chosenCategory);

  const p = isPlainObject(state.progress[key]) ? state.progress[key] : {};
  p.box = Number.isFinite(p.box) ? p.box : 0;
  p.seen = Number.isFinite(p.seen) ? p.seen : 0;
  p.correct = Number.isFinite(p.correct) ? p.correct : 0;
  p.wrong = Number.isFinite(p.wrong) ? p.wrong : 0;
  p.seen += 1;
  p.last = Date.now();

  if (isCorrect) {
    p.correct = (p.correct || 0) + 1;
    p.box = Math.min((p.box || 0) + 1, INTERVALS.length - 1);
    p.due = Date.now() + INTERVALS[p.box];
    session.correct++;
    session.streak++;
    mistakes = mistakes.filter(k => k !== key);
  } else {
    p.wrong = (p.wrong || 0) + 1;
    p.box = 0;
    p.due = Date.now();
    session.wrong++;
    session.streak = 0;
    if (!mistakes.includes(key)) mistakes.push(key);
  }
  session.total++;
  state.progress[key] = p;
  saveState();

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
  feedback.innerHTML = escapeHtml(hand) + ': <b>' + escapeHtml(correctLabel) + '</b>';

  document.getElementById('nextBtn').disabled = false;
  document.getElementById('nextBtn').focus();
  updateStats();
  updateDueCount();
  renderCumulativeStats();
  if (document.getElementById('tab-weakness') && document.getElementById('tab-weakness').classList.contains('active')) {
    renderWeaknessHunter();
  }
}

function setDrillEmptyText() {
  const emptyText = document.getElementById('drillEmptyText');
  if (!emptyText) return;
  if (drillFocus) {
    emptyText.textContent = 'No drillable hands for the focused range. Try enabling Include fold hands or clear the focus.';
    return;
  }
  const filter = getPositionFilter();
  if (!Object.keys(state.scenarios).length) {
    emptyText.textContent = 'No ranges loaded yet. Load the Divisão Cobre ranges to start.';
  } else if (!getDrillScenarios().length) {
    emptyText.textContent = filter !== 'all'
      ? 'No scenarios match the ' + filter + ' position filter. Choose All positions or change the filter.'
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
  updateDueCount();
  updateStats();
  renderWeaknessHunter();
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
    if (startBtn) startBtn.focus();
  }
  updateDueCount();
  updateStats();
}

function renderDrillFocus() {
  const bar = document.getElementById('drillFocusBar');
  const label = document.getElementById('drillFocusLabel');
  if (drillFocus && !state.scenarios[drillFocus.scenarioName]) drillFocus = null;
  if (bar) bar.hidden = !drillFocus;
  if (label) label.textContent = drillFocus ? drillFocus.scenarioName : '';
  if (positionFilterSelect) {
    positionFilterSelect.disabled = !!drillFocus;
    positionFilterSelect.title = drillFocus ? 'Position filter is paused while a weakness focus is active.' : '';
  }
}

function resetSessionState() {
  session = { correct: 0, wrong: 0, streak: 0, total: 0 };
  mistakes = [];
  lastKey = null;
  current = null;
  answered = false;
  sessionQueue = buildSessionQueue();
  sessionIndex = 0;
}

function newSession() {
  drillFocus = null;
  resetSessionState();
  renderDrillFocus();
  showDrillStart();
}

function startNormalDrill() {
  drillFocus = null;
  resetSessionState();
  renderDrillFocus();
  switchTab('drill');
  startQuestion();
}

function startFocusedDrill(scenarioName) {
  if (!state.scenarios[scenarioName]) return;
  drillFocus = { scenarioName };
  resetSessionState();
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
  if (sessionQueue.length) {
    const done = Math.min(sessionIndex, sessionQueue.length);
    el.textContent = 'Session: ' + done + ' / ' + sessionQueue.length;
    return;
  }
  const pool = getPool();
  if (!pool.length) {
    el.textContent = '';
    return;
  }
  const now = Date.now();
  const due = pool.filter(item => {
    const p = state.progress[item.key];
    return !p || (p.due || 0) <= now;
  }).length;
  el.textContent = due + ' due / ' + pool.length + ' hands' + (due === 0 ? ' · early review' : '');
}
