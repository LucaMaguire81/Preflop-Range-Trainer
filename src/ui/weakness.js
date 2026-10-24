'use strict';

function weaknessPriorityBadge(priority) {
  if (priority >= 40) return { className: 'critical', label: 'High priority' };
  return { className: 'warning', label: 'Needs training' };
}

function weaknessCardHtml(group) {
  const badge = weaknessPriorityBadge(group.priority);
  const trainHand = group.worstHand && group.worstHand.wrong > 0 ? group.worstHand.hand : '';
  const trainHandAttr = trainHand ? ' data-weakness-hand="' + escapeHtml(trainHand) + '"' : '';
  const wrongHand =
    group.worstHand && group.worstHand.wrong > 0
      ? '<div class="weakness-meta">Most missed hand: <b>' +
        escapeHtml(group.worstHand.hand) +
        '</b> (' +
        group.worstHand.wrong +
        ' incorrect in ' +
        group.worstHand.attempts +
        ' responses).</div>'
      : '';
  const opponent = group.opponent ? ' · vs ' + escapeHtml(group.opponent) : '';
  return (
    '<div class="weakness-card-head">' +
    '<div>' +
    '<div class="weakness-title">' +
    escapeHtml(group.name) +
    '</div>' +
    '<div class="weakness-meta">' +
    escapeHtml(group.spotLabel) +
    ' · Hero ' +
    escapeHtml(group.hero) +
    opponent +
    '</div>' +
    '</div>' +
    '<span class="weakness-badge ' +
    badge.className +
    '">' +
    badge.label +
    '</span>' +
    '</div>' +
    '<div class="weakness-metrics">' +
    '<div class="weakness-metric"><b>' +
    Math.round(group.accuracy * 100) +
    '%</b><span>Accuracy</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.attempts +
    '</b><span>Responses</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.correct +
    '</b><span>Correct</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.wrong +
    '</b><span>Incorrect</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.distinctHands +
    '</b><span>Hands</span></div>' +
    '</div>' +
    '<div class="weakness-bar"><i style="width:' +
    Math.round(group.accuracy * 100) +
    '%"></i></div>' +
    '<div class="weakness-meta">This situation currently has the highest training priority in your saved history. ' +
    'It combines ' +
    group.wrong +
    ' incorrect answers with ' +
    Math.round(group.accuracy * 100) +
    '% accuracy across ' +
    group.attempts +
    ' responses.</div>' +
    '<div class="weakness-meta">Recommended next step: train this range and review the missed hands.</div>' +
    wrongHand +
    '<div class="weakness-actions"><button class="btn primary" type="button" data-weakness-train="' +
    escapeHtml(group.name) +
    '"' +
    trainHandAttr +
    ' aria-label="Train ' +
    escapeHtml(group.name) +
    '">Train this weakness</button></div>'
  );
}

function weaknessItemHtml(group) {
  const badge = weaknessPriorityBadge(group.priority);
  const trainHand = group.worstHand && group.worstHand.wrong > 0 ? group.worstHand.hand : '';
  const trainHandAttr = trainHand ? ' data-weakness-hand="' + escapeHtml(trainHand) + '"' : '';
  const opponent = group.opponent ? ' · vs ' + escapeHtml(group.opponent) : '';
  const worstHand =
    group.worstHand && group.worstHand.wrong > 0
      ? '<div class="weakness-meta">Most missed: <b>' +
        escapeHtml(group.worstHand.hand) +
        '</b></div>'
      : '';
  return (
    '<div class="weakness-name">' +
    '<div class="weakness-title">' +
    escapeHtml(group.name) +
    '</div>' +
    '<div class="weakness-meta">' +
    escapeHtml(group.spotLabel) +
    ' · Hero ' +
    escapeHtml(group.hero) +
    opponent +
    '</div>' +
    worstHand +
    '<span class="weakness-badge ' +
    badge.className +
    '">' +
    badge.label +
    '</span>' +
    '</div>' +
    '<div class="weakness-metric"><b>' +
    Math.round(group.accuracy * 100) +
    '%</b><span>Accuracy</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.attempts +
    '</b><span>Responses</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.correct +
    '</b><span>Correct</span></div>' +
    '<div class="weakness-metric"><b>' +
    group.wrong +
    '</b><span>Incorrect</span></div>' +
    '<button class="btn" type="button" data-weakness-train="' +
    escapeHtml(group.name) +
    '"' +
    trainHandAttr +
    ' aria-label="Train ' +
    escapeHtml(group.name) +
    '">Train</button>'
  );
}

function weaknessStateHtml(message) {
  return (
    '<div>' +
    message +
    '</div>' +
    '<div style="margin-top:14px;"><button class="btn primary" type="button" data-weakness-start-drill>Start training</button></div>'
  );
}

function renderWeaknessHunter() {
  const summary = document.getElementById('weaknessSummary');
  if (!summary) return;
  const analyzedEl = document.getElementById('weaknessAnalyzed');
  const needsEl = document.getElementById('weaknessNeeds');
  const accuracyEl = document.getElementById('weaknessAccuracy');
  const attemptsEl = document.getElementById('weaknessAttempts');
  const stateEl = document.getElementById('weaknessState');
  const mainEl = document.getElementById('weaknessMain');
  const otherWrap = document.getElementById('weaknessOtherWrap');
  const listEl = document.getElementById('weaknessList');

  const stats = collectWeaknessStats();
  if (analyzedEl) analyzedEl.textContent = String(stats.groups.length);
  if (needsEl) needsEl.textContent = String(stats.weaknesses.length);
  if (accuracyEl)
    accuracyEl.textContent = stats.totals.attempts
      ? Math.round(stats.totals.accuracy * 100) + '%'
      : 'N/A';
  if (attemptsEl) attemptsEl.textContent = String(stats.totals.attempts);
  const hintEl = document.getElementById('weaknessHint');
  if (hintEl) {
    hintEl.textContent =
      'Only situations with at least ' +
      WEAKNESS_MIN_ATTEMPTS +
      ' responses and ' +
      WEAKNESS_MIN_HANDS +
      ' different hands are evaluated. Priority combines accuracy with the number of incorrect answers.' +
      (stats.weaknesses.length > 6 ? ' Showing the top 6 priorities.' : '');
  }

  if (mainEl) {
    mainEl.hidden = true;
    mainEl.innerHTML = '';
  }
  if (otherWrap) otherWrap.hidden = true;
  if (listEl) listEl.innerHTML = '';
  if (!stateEl) return;
  stateEl.style.display = 'none';
  stateEl.innerHTML = '';

  if (!stats.totals.attempts) {
    stateEl.innerHTML = weaknessStateHtml(
      'No answers saved yet. Complete a few hands in the Drill and the Weakness Hunter will start identifying patterns.',
    );
    stateEl.style.display = 'block';
    return;
  }

  if (!stats.eligible.length) {
    const closest = stats.closest;
    const detail = closest
      ? ' The closest situation is <b>' +
        escapeHtml(closest.name) +
        '</b> with ' +
        closest.attempts +
        ' of ' +
        WEAKNESS_MIN_ATTEMPTS +
        ' responses and ' +
        closest.distinctHands +
        ' of ' +
        WEAKNESS_MIN_HANDS +
        ' different hands.'
      : '';
    stateEl.innerHTML = weaknessStateHtml(
      'You already have saved answers, but not enough data for a reliable analysis yet. Keep training.' +
        detail,
    );
    stateEl.style.display = 'block';
    return;
  }

  if (!stats.weaknesses.length) {
    const eligibleCount = stats.eligible.length;
    stateEl.innerHTML = weaknessStateHtml(
      'No clear weaknesses with the current sample. ' +
        eligibleCount +
        ' ' +
        (eligibleCount === 1 ? 'situation has' : 'situations have') +
        ' enough data and are within the target range. Keep training for consistency.',
    );
    stateEl.style.display = 'block';
    return;
  }

  const main = stats.weaknesses[0];
  if (mainEl) {
    mainEl.innerHTML = weaknessCardHtml(main);
    mainEl.hidden = false;
  }
  const others = stats.weaknesses.slice(1, 6);
  if (others.length && otherWrap && listEl) {
    otherWrap.hidden = false;
    listEl.innerHTML = others
      .map((group) => '<div class="weakness-item">' + weaknessItemHtml(group) + '</div>')
      .join('');
  }
}
