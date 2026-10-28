'use strict';

// Regression tests for the Preflop Range Trainer UI.
// Run with: npm test
// Requires jsdom (test-only; the app itself has no dependencies).

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { loadAppHtml } = require('./helpers/load-app');

const html = loadAppHtml();
const LEGACY_KEY = 'preflopRangeTrainer.v1';
const SCENARIOS_KEY = 'preflopRangeTrainer.scenarios.v1';
const PROGRESS_KEY = 'preflopRangeTrainer.progress.v1';

const dom = new JSDOM(html, {
  url: 'http://localhost/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  beforeParse(window) {
    window.confirm = () => true;
    window.fetch = () => new Promise(() => {});
  },
});
const { window } = dom;

function createApp(seed) {
  const seeded = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.confirm = () => true;
      window.fetch = () => new Promise(() => {});
      if (seed && typeof seed === 'string') {
        window.localStorage.setItem(LEGACY_KEY, seed);
      } else if (seed) {
        if (seed.scenarios) window.localStorage.setItem(SCENARIOS_KEY, seed.scenarios);
        if (seed.progress) window.localStorage.setItem(PROGRESS_KEY, seed.progress);
        if (seed.legacy) window.localStorage.setItem(LEGACY_KEY, seed.legacy);
      }
    },
  });
  return { dom: seeded, window: seeded.window };
}

function storageSnapshot(win) {
  return {
    scenarios: win.localStorage.getItem(SCENARIOS_KEY),
    progress: win.localStorage.getItem(PROGRESS_KEY),
    legacy: win.localStorage.getItem(LEGACY_KEY),
  };
}

function page(code) {
  return JSON.parse(JSON.stringify(window.eval(code)));
}

function resetApp() {
  window.eval(`
    state = defaultState();
    state.scenarios = parseInput(SAMPLE_TEXT).scenarios;
    state.initialized = true;
    refreshAll();
    newSession();
  `);
  const startBtn = window.document.getElementById('startDrillBtn');
  if (startBtn && window.document.getElementById('question').style.display === 'none')
    startBtn.click();
}

function tableFor(text, name) {
  return page(`(() => {
    const parsed = parseInput(${JSON.stringify(text)});
    const sc = parsed.scenarios[${JSON.stringify(name)}];
    const ts = buildTableState(sc);
    return {
      warnings: ts.warnings,
      seats: Object.fromEntries(ts.seats.map(seat => [seat.pos, seat.badge])),
      heroToAct: ts.seats.find(seat => seat.hero).toAct,
      hero: ts.meta.hero,
      spot: ts.meta.spot,
    };
  })()`);
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('start screen appears before the first drill question', () => {
  window.eval('newSession();');
  assert.notStrictEqual(window.document.getElementById('drillStart').style.display, 'none');
  assert.strictEqual(window.document.getElementById('question').style.display, 'none');
  window.document.getElementById('startDrillBtn').click();
  assert.strictEqual(window.document.getElementById('drillStart').style.display, 'none');
  assert.strictEqual(window.document.getElementById('question').style.display, 'block');
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, true);
});

test('initial question renders and Next starts disabled', () => {
  resetApp();
  assert.notStrictEqual(window.document.getElementById('question').style.display, 'none');
  assert.ok(window.document.getElementById('qScenario').textContent.length > 0);
  assert.ok(window.document.querySelectorAll('#qActions .action-btn').length > 0);
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, true);
});

test('answering enables Next and Next starts a new question', () => {
  resetApp();
  window.document.querySelector('#qActions .action-btn').click();
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, false);
  assert.ok(window.document.getElementById('qFeedback').textContent.length > 0);
  window.document.getElementById('nextBtn').click();
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, true);
});

test('keyboard 1 answers and Enter advances without double-firing', () => {
  resetApp();
  const body = window.document.body;
  body.dispatchEvent(new window.KeyboardEvent('keydown', { key: '1', bubbles: true }));
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, false);
  const feedback = window.document.getElementById('qFeedback').textContent;
  assert.ok(feedback.length > 0);
  body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.strictEqual(window.document.getElementById('nextBtn').disabled, true);
  assert.notStrictEqual(window.document.getElementById('qFeedback').textContent, feedback);
});

test('tabs switch and range grid renders 169 cells', () => {
  resetApp();
  window.document.querySelector('.tabs button[data-tab="ranges"]').click();
  assert.ok(window.document.getElementById('tab-ranges').classList.contains('active'));
  assert.ok(!window.document.getElementById('tab-drill').classList.contains('active'));
  assert.strictEqual(window.document.querySelectorAll('#rangeGrid .cell').length, 169);
  assert.ok(window.document.querySelectorAll('#rangeLegend .legend-item').length > 0);
  window.document.querySelector('.tabs button[data-tab="stats"]').click();
  assert.ok(window.document.getElementById('tab-stats').classList.contains('active'));
  window.document.querySelector('.tabs button[data-tab="drill"]').click();
  assert.ok(window.document.getElementById('tab-drill').classList.contains('active'));
});

test('parser accepts valid range text and rejects invalid text', () => {
  const result = page(`(() => {
    const parsed = parseInput('### Test RFI\\nHero: UTG\\nSpot: rfi\\nOpener: UTG\\nAggressor: UTG\\nRaise: AA');
    let error = '';
    try { parseInput('not a valid range'); } catch (e) { error = e.message; }
    return { names: Object.keys(parsed.scenarios), error };
  })()`);
  assert.deepStrictEqual(result.names, ['Test RFI']);
  assert.ok(result.error.length > 0);
});

test('BUG 2: vs_squeeze wrapped action order has no warning', () => {
  const text = `### SB vs BTN Squeeze
Hero: SB
Spot: vs_squeeze
Opener: SB
Aggressor: BTN
Caller: CO
Squeeze: AA
Call: KK`;
  const result = tableFor(text, 'SB vs BTN Squeeze');
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.hero, 'SB');
  assert.strictEqual(result.spot, 'vs_squeeze');
  assert.strictEqual(result.heroToAct, true);
  assert.deepStrictEqual(result.seats, {
    UTG: 'Fold',
    MP: 'Fold',
    CO: 'Call',
    BTN: 'Squeeze',
    SB: 'Open',
    BB: 'Fold',
  });
});

test('BUG 2: vs_4bet allows opener === aggressor and wraps to hero', () => {
  const text = `### BB vs UTG 4-Bet
Hero: BB
Spot: vs_4bet
Opener: UTG
Aggressor: UTG
Raise: AA
Call: KK
All-in: JJ`;
  const result = tableFor(text, 'BB vs UTG 4-Bet');
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.hero, 'BB');
  assert.strictEqual(result.spot, 'vs_4bet');
  assert.strictEqual(result.heroToAct, true);
  assert.deepStrictEqual(result.seats, {
    UTG: '4-Bet',
    MP: 'Fold',
    CO: 'Fold',
    BTN: 'Fold',
    SB: 'Fold',
    BB: '3-Bet',
  });
});

test('BUG 2: vs_3bet wrapped action order has no warning', () => {
  const text = `### BB vs UTG 3-Bet
Hero: BB
Spot: vs_3bet
Opener: BB
Aggressor: UTG
4-Bet: AA
Call: KK`;
  const result = tableFor(text, 'BB vs UTG 3-Bet');
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.heroToAct, true);
  assert.deepStrictEqual(result.seats, {
    UTG: '3-Bet',
    MP: 'Fold',
    CO: 'Fold',
    BTN: 'Fold',
    SB: 'Fold',
    BB: 'Open',
  });
});

test('BUG 2: vs_squeeze wrapped caller and waiting seats are correct', () => {
  const text = `### CO vs SB Squeeze
Hero: CO
Spot: vs_squeeze
Opener: CO
Aggressor: SB
Caller: BTN
Squeeze: AA
Call: KK`;
  const result = tableFor(text, 'CO vs SB Squeeze');
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.heroToAct, true);
  assert.deepStrictEqual(result.seats, {
    UTG: 'Fold',
    MP: 'Fold',
    CO: 'Open',
    BTN: 'Call',
    SB: 'Squeeze',
    BB: 'Waiting',
  });
});

test('BUG 2: vs_4bet with villain after hero has no warning', () => {
  const text = `### CO vs UTG 4-Bet
Hero: CO
Spot: vs_4bet
Opener: UTG
Aggressor: BTN
Raise: AA
Call: KK`;
  const result = tableFor(text, 'CO vs UTG 4-Bet');
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.heroToAct, true);
  assert.deepStrictEqual(result.seats, {
    UTG: 'Open',
    MP: 'Fold',
    CO: '3-Bet',
    BTN: '4-Bet',
    SB: 'Waiting',
    BB: 'Waiting',
  });
});

test('all 6 hero-bottom rotations render hero at slot 0 without warnings', () => {
  const results = page(`(() => {
    const out = [];
    for (const hero of ['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB']) {
      const text = '### ' + hero + ' RFI\\nHero: ' + hero + '\\nSpot: rfi\\nOpener: ' + hero + '\\nAggressor: ' + hero + '\\nRaise: AA';
      const parsed = parseInput(text);
      const sc = parsed.scenarios[hero + ' RFI'];
      const ts = buildTableState(sc);
      renderTable(sc);
      const heroSeat = document.querySelector('#tableSeats .seat.hero');
      out.push({
        hero,
        warnings: ts.warnings,
        toAct: ts.seats.find(seat => seat.hero).toAct,
        slot: heroSeat && heroSeat.dataset.slot,
        seatCount: document.querySelectorAll('#tableSeats .seat').length,
      });
    }
    return out;
  })()`);
  assert.strictEqual(results.length, 6);
  for (const result of results) {
    assert.deepStrictEqual(result.warnings, [], result.hero + ' warnings');
    assert.strictEqual(result.toAct, true, result.hero + ' toAct');
    assert.strictEqual(result.slot, '0', result.hero + ' slot');
    assert.strictEqual(result.seatCount, 6, result.hero + ' seat count');
  }
});

test('action button labels match feedback labels for every spot', () => {
  const cases = [
    {
      name: 'UTG RFI',
      text: '### UTG RFI\nHero: UTG\nSpot: rfi\nOpener: UTG\nAggressor: UTG\nRaise: AA',
      category: 'Raise',
      hand: 'AA',
      expected: 'Open 2.5bb',
    },
    {
      name: 'SB RFI',
      text: '### SB RFI\nHero: SB\nSpot: rfi\nOpener: SB\nAggressor: SB\nRaise: AA',
      category: 'Raise',
      hand: 'AA',
      expected: 'Open 3bb',
    },
    {
      name: 'BB vs BTN RFI',
      text: '### BB vs BTN RFI\nHero: BB\nSpot: vs_rfi\nOpener: BTN\nAggressor: BTN\n3-Bet: AA',
      category: 'Raise',
      hand: 'AA',
      expected: '3-Bet 10bb',
    },
    {
      name: 'CO vs BTN 3-Bet',
      text: '### CO vs BTN 3-Bet\nHero: CO\nSpot: vs_3bet\nOpener: CO\nAggressor: BTN\n4-Bet: AA',
      category: 'Raise',
      hand: 'AA',
      expected: '4-Bet 20bb',
    },
    {
      name: 'BB vs UTG 4-Bet',
      text: '### BB vs UTG 4-Bet\nHero: BB\nSpot: vs_4bet\nOpener: UTG\nAggressor: UTG\nRaise: AA\nAll-in: JJ',
      category: 'All-in',
      hand: 'JJ',
      expected: 'All-in 100bb',
    },
    {
      name: 'BTN Squeeze',
      text: '### BTN Squeeze\nHero: BTN\nSpot: squeeze\nOpener: UTG\nAggressor: BTN\nCaller: MP\nSqueeze: AA',
      category: 'Raise',
      hand: 'AA',
      expected: 'Squeeze 11bb',
    },
    {
      name: 'SB vs BTN Squeeze',
      text: '### SB vs BTN Squeeze\nHero: SB\nSpot: vs_squeeze\nOpener: SB\nAggressor: BTN\nCaller: CO\n4-Bet: AA',
      category: 'Raise',
      hand: 'AA',
      expected: '4-Bet 24bb',
    },
  ];
  for (const item of cases) {
    const result = page(`(() => {
      const parsed = parseInput(${JSON.stringify(item.text)});
      const sc = parsed.scenarios[${JSON.stringify(item.name)}];
      return {
        button: actionButtonLabel(${JSON.stringify(item.category)}, sc),
        feedback: correctActionLabel(sc, ${JSON.stringify(item.hand)}),
      };
    })()`);
    assert.strictEqual(result.button, item.expected, item.name + ' button');
    assert.strictEqual(result.feedback, item.expected, item.name + ' feedback');
  }
});

test('a session includes every eligible hand once', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = false;
    state.settings.positionFilter = 'BTN';
    state.settings.sessionSize = 0;
    newSession();
    const pool = getPool();
    const questions = sessionQueue.map(item => ({ name: item.sc.name, hand: item.hand, key: item.key }));
    const poolKeys = new Set(pool.map(item => item.key));
    const queueKeys = new Set(questions.map(item => item.key));
    return {
      poolLength: pool.length,
      queueLength: questions.length,
      uniqueKeys: queueKeys.size,
      missing: [...poolKeys].filter(key => !queueKeys.has(key)).length,
      scenarios: new Set(questions.map(item => item.name)).size,
    };
  })()`);
  assert.strictEqual(result.queueLength, result.poolLength);
  assert.strictEqual(result.uniqueKeys, result.queueLength);
  assert.strictEqual(result.missing, 0);
  assert.ok(result.scenarios > 1);
});

test('drill only asks hands consistent with the previous action', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'all';

    const vs3 = state.scenarios['UTG vs MP 3-Bet'];
    const rfi = new Set(state.scenarios['UTG RFI'].inRange);
    const pool3 = getPool().filter(item => item.sc.name === vs3.name);
    const bad3 = pool3.filter(item => !rfi.has(item.hand)).map(item => item.hand);

    const vs4 = state.scenarios['MP vs UTG 4-Bet'];
    const threeBet = actionHandsInScenario(state.scenarios['MP vs UTG RFI'], '3bet');
    const pool4 = getPool().filter(item => item.sc.name === vs4.name);
    const bad4 = pool4.filter(item => !threeBet.has(item.hand)).map(item => item.hand);

    return {
      bad3,
      bad4,
      count3: pool3.length,
      count4: pool4.length,
      trashIn3: pool3.some(item => item.hand === '72o'),
    };
  })()`);
  assert.deepStrictEqual(result.bad3, []);
  assert.deepStrictEqual(result.bad4, []);
  assert.ok(result.count3 > 0);
  assert.ok(result.count4 > 0);
  assert.strictEqual(result.trashIn3, false);
});

test('position-only filter restricts drill scenarios and pool to that hero', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(SAMPLE_TEXT).scenarios;
    state.settings.positionFilter = 'BTN';
    const btnScenarios = getDrillScenarios().map(sc => ({ name: sc.name, hero: scenarioHero(sc) }));
    const poolHeroes = [...new Set(getPool().map(item => scenarioHero(item.sc)))];
    state.settings.positionFilter = 'all';
    const allCount = getDrillScenarios().length;
    return { btnScenarios, poolHeroes, allCount };
  })()`);
  assert.ok(result.btnScenarios.length > 0);
  for (const sc of result.btnScenarios) assert.strictEqual(sc.hero, 'BTN', sc.name);
  assert.deepStrictEqual(result.poolHeroes, ['BTN']);
  assert.ok(result.allCount > result.btnScenarios.length);
});

test('spot and specific spot filters restrict the drill pool', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.settings.positionFilter = 'all';
    state.settings.spotFilter = 'vs_rfi';
    state.settings.scenarioFilter = 'all';
    const spotGroups = [...new Set(getDrillScenarios().map(sc => scenarioSpotGroup(sc)))];
    const spotPool = [...new Set(getPool().map(item => scenarioSpotGroup(item.sc)))];
    state.settings.spotFilter = 'vs_3bet';
    state.settings.scenarioFilter = 'UTG vs MP 3-Bet';
    const specific = getDrillScenarios().map(sc => sc.name);
    const specificPool = [...new Set(getPool().map(item => item.sc.name))];
    state.settings.spotFilter = 'rfi';
    state.settings.scenarioFilter = 'all';
    populateScenarioFilterOptions(false);
    const optionValues = [...document.getElementById('scenarioFilter').options]
      .map(option => option.value)
      .filter(value => value !== 'all');
    return {
      spotGroups,
      spotPool,
      specific,
      specificPool,
      optionValues,
      allRfi: optionValues.every(name => scenarioSpotGroup(state.scenarios[name]) === 'rfi'),
    };
  })()`);
  assert.deepStrictEqual(result.spotGroups, ['vs_rfi']);
  assert.deepStrictEqual(result.spotPool, ['vs_rfi']);
  assert.deepStrictEqual(result.specific, ['UTG vs MP 3-Bet']);
  assert.deepStrictEqual(result.specificPool, ['UTG vs MP 3-Bet']);
  assert.ok(result.optionValues.length > 0);
  assert.strictEqual(result.allRfi, true);
});

test('Weakness Hunter requires enough sample before naming a weakness', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'all';
    state.progress = {};
    const seed = (scenario, hand, correct, wrong) => {
      state.progress[scenario + '::' + hand] = {
        box: 0, seen: correct + wrong, correct, wrong, last: Date.now(), due: 0,
      };
    };
    for (const hand of ['AA', 'KK', 'QQ', 'JJ', 'TT']) seed('UTG RFI', hand, 2, 2);
    for (const hand of ['AA', 'KK', 'QQ', 'JJ', 'TT']) seed('MP RFI', hand, 4, 0);
    for (const hand of ['AA', 'KK', 'QQ', 'JJ', 'TT']) seed('CO RFI', hand, 0, 1);
    const stats = collectWeaknessStats();
    renderWeaknessHunter();
    return {
      analyzed: stats.groups.length,
      attempts: stats.totals.attempts,
      accuracy: stats.totals.accuracy,
      needs: stats.weaknesses.map(group => group.name),
      principal: document.getElementById('weaknessMain').textContent,
      summaryAnalyzed: document.getElementById('weaknessAnalyzed').textContent,
      summaryNeeds: document.getElementById('weaknessNeeds').textContent,
      summaryAccuracy: document.getElementById('weaknessAccuracy').textContent,
      summaryAttempts: document.getElementById('weaknessAttempts').textContent,
      stateVisible: document.getElementById('weaknessState').style.display,
    };
  })()`);
  assert.strictEqual(result.analyzed, 3);
  assert.strictEqual(result.attempts, 45);
  assert.ok(Math.abs(result.accuracy - 30 / 45) < 0.0001);
  assert.deepStrictEqual(result.needs, ['UTG RFI']);
  assert.ok(result.principal.includes('UTG RFI'));
  assert.strictEqual(result.summaryAnalyzed, '3');
  assert.strictEqual(result.summaryNeeds, '1');
  assert.strictEqual(result.summaryAccuracy, '67%');
  assert.strictEqual(result.summaryAttempts, '45');
  assert.strictEqual(result.stateVisible, 'none');
});

test('Weakness Hunter handles no history and insufficient data', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.progress = {};
    renderWeaknessHunter();
    const emptyText = document.getElementById('weaknessState').textContent;
    const emptyVisible = document.getElementById('weaknessState').style.display;
    const mainHidden = document.getElementById('weaknessMain').hidden;

    state.progress['CO RFI::AA'] = { box: 0, seen: 1, correct: 0, wrong: 1, last: Date.now(), due: 0 };
    renderWeaknessHunter();
    const insufficientText = document.getElementById('weaknessState').textContent;
    const insufficientVisible = document.getElementById('weaknessState').style.display;
    const insufficientMainHidden = document.getElementById('weaknessMain').hidden;

    return { emptyText, emptyVisible, mainHidden, insufficientText, insufficientVisible, insufficientMainHidden };
  })()`);
  assert.ok(result.emptyText.includes('No answers saved yet'));
  assert.strictEqual(result.emptyVisible, 'block');
  assert.strictEqual(result.mainHidden, true);
  assert.ok(result.insufficientText.includes('not enough data'));
  assert.strictEqual(result.insufficientVisible, 'block');
  assert.strictEqual(result.insufficientMainHidden, true);
});

test('Train this weakness focuses the existing drill on that scenario', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'BTN';
    startFocusedDrill('UTG RFI');
    const focused = {
      name: drillFocus && drillFocus.scenarioName,
      queueLength: sessionQueue.length,
      allFocused: sessionQueue.every(item => item.sc.name === 'UTG RFI'),
      questionVisible: document.getElementById('question').style.display,
      focusBarHidden: document.getElementById('drillFocusBar').hidden,
      positionDisabled: document.getElementById('positionFilter').disabled,
    };
    newSession();
    return { ...focused, cleared: drillFocus === null, positionEnabled: !document.getElementById('positionFilter').disabled };
  })()`);
  assert.strictEqual(result.name, 'UTG RFI');
  assert.ok(result.queueLength > 0);
  assert.strictEqual(result.allFocused, true);
  assert.strictEqual(result.questionVisible, 'block');
  assert.strictEqual(result.focusBarHidden, false);
  assert.strictEqual(result.positionDisabled, true);
  assert.strictEqual(result.cleared, true);
  assert.strictEqual(result.positionEnabled, true);
});

test('Weakness Hunter lists every missed hand from saved progress', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(SAMPLE_TEXT).scenarios;
    state.initialized = true;
    state.progress = {
      'MP RFI::AA': { box: 0, seen: 3, correct: 2, wrong: 1, last: 100, due: 0 },
      'BTN RFI::KK': { box: 0, seen: 2, correct: 0, wrong: 2, last: 200, due: 0 },
      'CO RFI::QQ': { box: 2, seen: 2, correct: 2, wrong: 0, last: 300, due: 0 },
    };
    const missed = collectMissedHands();
    renderWeaknessHunter();
    const listText = document.getElementById('weaknessMissedList').textContent;
    return {
      hands: missed.map(item => item.hand),
      scenarios: missed.map(item => item.scenarioName),
      wrapHidden: document.getElementById('weaknessMissedWrap').hidden,
      repeatText: document.getElementById('repeatMissedBtn').textContent,
      listText,
    };
  })()`);
  assert.deepStrictEqual(result.hands, ['KK', 'AA']);
  assert.deepStrictEqual(result.scenarios, ['BTN RFI', 'MP RFI']);
  assert.strictEqual(result.wrapHidden, false);
  assert.ok(result.repeatText.includes('(2)'));
  assert.ok(result.listText.includes('AA') && result.listText.includes('KK'));
  assert.ok(!result.listText.includes('QQ'));
});

test('Repeat all missed drills only the saved missed hands', () => {
  const result = page(`(() => {
    state.scenarios = parseInput(SAMPLE_TEXT).scenarios;
    state.initialized = true;
    state.progress = {
      'MP RFI::AA': { box: 0, seen: 3, correct: 2, wrong: 1, last: 100, due: 0 },
      'BTN RFI::KK': { box: 0, seen: 2, correct: 0, wrong: 2, last: 200, due: 0 },
      'CO RFI::QQ': { box: 2, seen: 2, correct: 2, wrong: 0, last: 300, due: 0 },
    };
    const missed = collectMissedHands();
    startMissedDrill(missed);
    const queueKeys = sessionQueue.map(item => item.key);
    return {
      entries: drillFocus.entries.length,
      queueKeys,
      onlyMissed: queueKeys.every(key => ['MP RFI::AA', 'BTN RFI::KK'].includes(key)),
      questionVisible: document.getElementById('question').style.display,
      focusBarHidden: document.getElementById('drillFocusBar').hidden,
      focusLabel: document.getElementById('drillFocusLabel').textContent,
    };
  })()`);
  assert.strictEqual(result.entries, 2);
  assert.deepStrictEqual(result.queueKeys.sort(), ['BTN RFI::KK', 'MP RFI::AA']);
  assert.strictEqual(result.onlyMissed, true);
  assert.strictEqual(result.questionVisible, 'block');
  assert.strictEqual(result.focusBarHidden, false);
  assert.ok(result.focusLabel.includes('Missed hands'));
});

test('vs_4bet exposes a single all-in action and evaluates it as correct', () => {
  const result = page(`(() => {
    const parsed = parseInput('### BB vs BTN 4-Bet\\nHero: BB\\nSpot: vs_4bet\\nOpener: BTN\\nAggressor: BTN\\nAll-in: AA\\nCall: KK');
    state.scenarios = parsed.scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'all';
    state.progress = {};
    const sc = state.scenarios['BB vs BTN 4-Bet'];
    current = { sc, hand: 'AA', key: sc.name + '::AA' };
    answered = false;
    renderQuestion();
    const buttons = [...document.querySelectorAll('#qActions .action-btn')];
    const labels = buttons.map(btn => ({ action: btn.dataset.action, label: btn.textContent }));
    const allIn = buttons.find(btn => btn.dataset.action === 'All-in');
    if (allIn) allIn.click();
    return {
      labels,
      nextDisabled: document.getElementById('nextBtn').disabled,
      feedbackClass: document.getElementById('qFeedback').className,
      feedback: document.getElementById('qFeedback').textContent,
    };
  })()`);
  assert.ok(
    !result.labels.some((item) => item.action === 'Raise'),
    'vs_4bet must not expose Raise',
  );
  assert.ok(
    result.labels.some((item) => item.action === 'All-in' && item.label.includes('All-in')),
  );
  assert.strictEqual(result.nextDisabled, false);
  assert.ok(result.feedbackClass.includes('good'), result.feedback);
});

test('CSV with too many columns reports 3 or 4 columns', () => {
  const message = page(`(() => {
    try { parseInput('scenario,action,range,description,extra\\nA,Raise,AA,x,y'); }
    catch (error) { return error.message; }
    return '';
  })()`);
  assert.ok(message.includes('expected 3 or 4 CSV columns'), message);
});

test('parseInput strips a UTF-8 BOM in block and CSV input', () => {
  const result = page(`(() => {
    const bom = String.fromCharCode(0xFEFF);
    const block = parseInput(bom + '### Test\\nRaise: AA');
    const csv = parseInput(bom + 'scenario,action,range\\nTest,Raise,AA');
    return { block: Object.keys(block.scenarios), csv: Object.keys(csv.scenarios) };
  })()`);
  assert.deepStrictEqual(result.block, ['Test']);
  assert.deepStrictEqual(result.csv, ['Test']);
});

test('reserved scenario names are rejected by parser and store', () => {
  const result = page(`(() => {
    const parserErrors = [];
    for (const name of ['__proto__', 'constructor', 'prototype']) {
      try { parseInput('### ' + name + '\\nRaise: AA'); }
      catch (error) { parserErrors.push(error.message); }
    }
    let storeError = '';
    try {
      const raw = JSON.parse('{"scenarios":{"__proto__":{"name":"__proto__","actions":[{"display":"Raise","norm":"raise","hands":["AA"]}]}}}');
      normalizeLoadedState(raw);
    } catch (error) { storeError = error.message; }
    return { parserErrors, storeError };
  })()`);
  assert.strictEqual(result.parserErrors.length, 3);
  for (const message of result.parserErrors)
    assert.ok(message.toLowerCase().includes('reserved'), message);
  assert.ok(result.storeError.toLowerCase().includes('reserved'), result.storeError);
});

test('an empty ### header is an error', () => {
  const message = page(`(() => {
    try { parseInput('### \\nRaise: AA'); }
    catch (error) { return error.message; }
    return '';
  })()`);
  assert.ok(message.toLowerCase().includes('empty'), message);
});

test('the exact ranges parse to 59 scenarios', () => {
  const count = page(`Object.keys(parseInput(EXACT_RANGES_TEXT).scenarios).length`);
  assert.strictEqual(count, 59);
});

test('keyboard shortcut limit follows ACTION_ORDER length', () => {
  resetApp();
  const result = page(`(() => {
    const original = ACTION_ORDER.slice();
    ACTION_ORDER.push('Test action');
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.dataset.action = 'Test action';
    btn.dataset.key = '5';
    let clicked = false;
    btn.addEventListener('click', () => { clicked = true; });
    document.getElementById('qActions').appendChild(btn);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    ACTION_ORDER.length = 0;
    ACTION_ORDER.push(...original);
    btn.remove();
    return { clicked };
  })()`);
  assert.strictEqual(result.clicked, true);
});

test('import text adds a scenario and it survives reload', () => {
  resetApp();
  const result = page(`(() => {
    const before = Object.keys(state.scenarios).length;
    document.getElementById('importText').value = '### Custom RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA';
    document.getElementById('importAddBtn').click();
    return {
      before,
      after: Object.keys(state.scenarios).length,
      names: Object.keys(state.scenarios),
      status: document.getElementById('importStatus').textContent,
    };
  })()`);
  assert.strictEqual(result.after, result.before + 1);
  assert.ok(result.names.includes('Custom RFI'));
  assert.ok(result.status.includes('Imported'));
  const raw = storageSnapshot(window);
  const reloaded = createApp(raw);
  const names = reloaded.window.eval('Object.keys(state.scenarios)');
  assert.ok(names.includes('Custom RFI'));
  reloaded.dom.window.close();
});

test('invalid import text shows an error and leaves state unchanged', () => {
  resetApp();
  const result = page(`(() => {
    const before = Object.keys(state.scenarios).sort();
    document.getElementById('importText').value = 'not a valid range';
    document.getElementById('importAddBtn').click();
    return {
      before,
      after: Object.keys(state.scenarios).sort(),
      status: document.getElementById('importStatus').textContent,
      kind: document.getElementById('importStatus').className,
    };
  })()`);
  assert.deepStrictEqual(result.after, result.before);
  assert.ok(result.status.length > 0);
  assert.ok(result.kind.includes('bad'));
});

test('replace all asks for confirmation and changes state only after confirming', () => {
  resetApp();
  const result = page(`(() => {
    const before = Object.keys(state.scenarios).sort();
    let calls = 0;
    const original = window.confirm;
    window.confirm = () => { calls++; return false; };
    document.getElementById('importText').value = '### Only One\\nRaise: AA';
    document.getElementById('importReplaceBtn').click();
    const afterNo = Object.keys(state.scenarios).sort();
    window.confirm = () => { calls++; return true; };
    document.getElementById('importReplaceBtn').click();
    const afterYes = Object.keys(state.scenarios).sort();
    window.confirm = original;
    return { before, afterNo, afterYes, calls };
  })()`);
  assert.deepStrictEqual(result.afterNo, result.before);
  assert.deepStrictEqual(result.afterYes, ['Only One']);
  assert.ok(result.calls >= 2);
});

test('grid builder saves a scenario that survives reload and enters the drill pool', () => {
  resetApp();
  const result = page(`(() => {
    document.getElementById('builderScenarioName').value = 'Grid RFI';
    document.getElementById('builderHero').value = 'UTG';
    document.getElementById('builderSpot').value = 'rfi';
    document.getElementById('builderAction').value = 'Raise';
    renderBuilderGrid();
    const cell = document.querySelector('#builderGrid [data-hand="AA"]');
    const labelBefore = cell.getAttribute('aria-label');
    cell.click();
    const labelAfter = cell.getAttribute('aria-label');
    document.getElementById('builderSaveBtn').click();
    return {
      exists: !!state.scenarios['Grid RFI'],
      inPool: getPool().some(item => item.sc.name === 'Grid RFI' && item.hand === 'AA'),
      labelBefore,
      labelAfter,
      status: document.getElementById('importStatus').textContent,
    };
  })()`);
  assert.strictEqual(result.exists, true);
  assert.strictEqual(result.inPool, true);
  assert.ok(result.labelAfter.includes('AA') && result.labelAfter.includes('Raise'));
  const raw = storageSnapshot(window);
  const reloaded = createApp(raw);
  const names = reloaded.window.eval('Object.keys(state.scenarios)');
  assert.ok(names.includes('Grid RFI'));
  reloaded.dom.window.close();
});

test('clear all keeps the app empty after reload', () => {
  resetApp();
  const count = page(`(() => {
    window.confirm = () => true;
    document.getElementById('clearAllBtn').click();
    return Object.keys(state.scenarios).length;
  })()`);
  assert.strictEqual(count, 0);
  const raw = storageSnapshot(window);
  const reloaded = createApp(raw);
  const reloadedCount = reloaded.window.eval('Object.keys(state.scenarios).length');
  assert.strictEqual(reloadedCount, 0);
  reloaded.dom.window.close();
});

test('saving a duplicate scenario asks before overwriting', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput('### Dupe\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios;
    state.initialized = true;
    saveState();
    let calls = 0;
    const original = window.confirm;
    window.confirm = () => { calls++; return false; };
    document.getElementById('builderScenarioName').value = 'Dupe';
    document.getElementById('builderHero').value = 'UTG';
    document.getElementById('builderSpot').value = 'rfi';
    document.getElementById('builderAction').value = 'Call';
    renderBuilderGrid();
    document.querySelector('#builderGrid [data-hand="KK"]').click();
    document.getElementById('builderSaveBtn').click();
    const afterNo = state.scenarios.Dupe.handAction.AA;
    window.confirm = () => { calls++; return true; };
    document.getElementById('builderSaveBtn').click();
    const afterYes = {
      aa: state.scenarios.Dupe.handAction.AA,
      kk: state.scenarios.Dupe.handAction.KK,
    };
    window.confirm = original;
    return { calls, afterNo, afterYes };
  })()`);
  assert.ok(result.calls >= 2);
  assert.strictEqual(result.afterNo, 'Raise');
  assert.strictEqual(result.afterYes.kk, 'Call');
});

test('builder grid supports arrow navigation and Enter toggling', () => {
  resetApp();
  const result = page(`(() => {
    document.getElementById('builderAction').value = 'Raise';
    renderBuilderGrid();
    const aa = document.querySelector('#builderGrid [data-hand="AA"]');
    aa.focus();
    aa.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const nextHand = document.activeElement && document.activeElement.dataset.hand;
    aa.focus();
    aa.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const aaAfter = document.querySelector('#builderGrid [data-hand="AA"]');
    return {
      nextHand,
      pressed: aaAfter.getAttribute('aria-pressed'),
      label: aaAfter.getAttribute('aria-label'),
    };
  })()`);
  assert.strictEqual(result.nextHand, 'AKs');
  assert.strictEqual(result.pressed, 'true');
  assert.ok(result.label.includes('AA') && result.label.includes('Raise'));
});

test('Train now focuses the saved scenario and switches to Drill', () => {
  resetApp();
  const result = page(`(() => {
    document.getElementById('builderScenarioName').value = 'Grid Train';
    document.getElementById('builderHero').value = 'UTG';
    document.getElementById('builderSpot').value = 'rfi';
    document.getElementById('builderAction').value = 'Raise';
    renderBuilderGrid();
    document.querySelector('#builderGrid [data-hand="AA"]').click();
    document.getElementById('builderSaveBtn').click();
    document.getElementById('builderTrainBtn').click();
    return {
      focus: drillFocus && drillFocus.scenarioName,
      drillActive: document.getElementById('tab-drill').classList.contains('active'),
      questionVisible: document.getElementById('question').style.display,
    };
  })()`);
  assert.strictEqual(result.focus, 'Grid Train');
  assert.strictEqual(result.drillActive, true);
  assert.strictEqual(result.questionVisible, 'block');
});

test('import status region is exposed to assistive technology', () => {
  resetApp();
  const attrs = page(`(() => {
    const el = document.getElementById('importStatus');
    return { role: el.getAttribute('role'), live: el.getAttribute('aria-live') };
  })()`);
  assert.strictEqual(attrs.role, 'status');
  assert.strictEqual(attrs.live, 'polite');
});

test('recordAnswer updates SRS box and due in the domain', () => {
  resetApp();
  const result = page(`(() => {
    const sc = parseInput('### Test RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios['Test RFI'];
    state.progress = {};
    session = { correct: 0, wrong: 0, streak: 0, total: 0 };
    mistakes = [];
    const now = Date.now();
    const correct = recordAnswer(sc, 'AA', 'Raise', now);
    const afterCorrect = { ...state.progress[sc.name + '::AA'] };
    const wrong = recordAnswer(sc, 'AA', 'Fold', now + 1);
    const afterWrong = { ...state.progress[sc.name + '::AA'] };
    return {
      correct,
      afterCorrect,
      wrong,
      afterWrong,
      session,
      mistakes,
      key: sc.name + '::AA',
    };
  })()`);
  assert.strictEqual(result.correct.isCorrect, true);
  assert.strictEqual(result.afterCorrect.box, 1);
  assert.ok(result.afterCorrect.due > Date.now());
  assert.strictEqual(result.wrong.isCorrect, false);
  assert.strictEqual(result.afterWrong.box, 0);
  assert.ok(result.afterWrong.due <= Date.now() + 50);
  assert.strictEqual(result.session.correct, 1);
  assert.strictEqual(result.session.wrong, 1);
  assert.ok(result.mistakes.includes(result.key));
});

test('SRS selects due and failed hands before new and future hands', () => {
  resetApp();
  const result = page(`(() => {
    const parsed = parseInput('### Priority\\nHero: UTG\\nSpot: rfi\\nRaise: AA, KK, QQ, JJ');
    state.scenarios = parsed.scenarios;
    state.settings.includeFold = false;
    state.settings.positionFilter = 'all';
    const sc = state.scenarios.Priority;
    const now = Date.now();
    state.progress = {};
    state.progress[sc.name + '::AA'] = { box: 0, seen: 2, correct: 1, wrong: 1, last: now - 1000, due: now - 1000 };
    state.progress[sc.name + '::QQ'] = { box: 1, seen: 1, correct: 1, wrong: 0, last: now - 1000, due: now - 500 };
    state.progress[sc.name + '::KK'] = { box: 3, seen: 2, correct: 2, wrong: 0, last: now - 1000, due: now + 100000 };
    const pool = getPool();
    const queue = selectSessionItems(pool, 4, now);
    const counts = getSrsCounts(pool, now);
    return { order: queue.map(item => item.hand), counts };
  })()`);
  assert.deepStrictEqual(result.order, ['AA', 'QQ', 'JJ', 'KK']);
  assert.strictEqual(result.counts.due, 2);
  assert.strictEqual(result.counts.fresh, 1);
  assert.strictEqual(result.counts.future, 1);
});

test('session size setting limits the queue and defaults to 50', () => {
  resetApp();
  const result = page(`(() => {
    const defaults = defaultState().settings.sessionSize;
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'all';
    state.settings.sessionSize = 20;
    newSession();
    const small = sessionQueue.length;
    state.settings.sessionSize = 0;
    newSession();
    const all = sessionQueue.length;
    const pool = getPool().length;
    return { defaults, small, all, pool };
  })()`);
  assert.strictEqual(result.defaults, 50);
  assert.strictEqual(result.small, 20);
  assert.strictEqual(result.all, result.pool);
});

test('RFI drills keep full fold coverage while other spots sample folds', () => {
  resetApp();
  const result = page(`(() => {
    state.settings.positionFilter = 'all';
    state.settings.spotFilter = 'all';
    state.settings.scenarioFilter = 'all';
    state.settings.includeFold = true;
    state.scenarios = parseInput('### UTG RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA, KK, QQ').scenarios;
    const rfi = getPool();
    state.scenarios = parseInput('### BTN vs UTG\\nHero: BTN\\nSpot: vs_rfi\\nOpener: UTG\\n3-Bet: AA, KK\\nCall: QQ, JJ').scenarios;
    const focus = getPool().map(item => item.hand);
    return {
      rfiSize: rfi.length,
      focusSize: focus.length,
      core: ['AA', 'KK', 'QQ', 'JJ'].every(hand => focus.includes(hand)),
      border: focus.includes('AKo') && focus.includes('KQo'),
      trivialFold: focus.includes('72o'),
    };
  })()`);
  assert.strictEqual(result.rfiSize, 169);
  assert.ok(result.focusSize < 169);
  assert.strictEqual(result.core, true);
  assert.strictEqual(result.border, true);
  assert.strictEqual(result.trivialFold, false);
});

test('focus drills always include previously missed folds', () => {
  resetApp();
  const result = page(`(() => {
    state.settings.positionFilter = 'all';
    state.settings.spotFilter = 'all';
    state.settings.scenarioFilter = 'all';
    state.settings.includeFold = true;
    state.scenarios = parseInput('### BTN vs UTG\\nHero: BTN\\nSpot: vs_rfi\\nOpener: UTG\\n3-Bet: AA\\nCall: KK').scenarios;
    state.progress = { 'BTN vs UTG::72o': { box: 0, seen: 1, correct: 0, wrong: 1, last: 1, due: 0 } };
    invalidateDrillCaches();
    const hands = getPool().map(item => item.hand);
    return { hasMissedFold: hands.includes('72o') };
  })()`);
  assert.strictEqual(result.hasMissedFold, true);
});

test('ranges and progress are stored in separate localStorage keys', () => {
  resetApp();
  const result = page(`(() => {
    state.progress = { 'UTG RFI::AA': { box: 1, seen: 1, correct: 1, wrong: 0, last: 1, due: 2 } };
    saveScenariosState();
    saveProgressNow();
    return {
      scenarios: localStorage.getItem('preflopRangeTrainer.scenarios.v1'),
      progress: localStorage.getItem('preflopRangeTrainer.progress.v1'),
      legacy: localStorage.getItem('preflopRangeTrainer.v1'),
    };
  })()`);
  assert.ok(result.scenarios && result.scenarios.includes('UTG RFI'));
  assert.ok(result.progress && result.progress.includes('UTG RFI::AA'));
  assert.strictEqual(result.legacy, null);
});

test('legacy state migrates to the new localStorage keys', () => {
  const legacy = JSON.stringify({
    scenarios: {
      'Legacy RFI': {
        name: 'Legacy RFI',
        description: '',
        meta: { hero: 'UTG', spot: 'rfi' },
        actions: [{ norm: 'raise', display: 'Raise', hands: ['AA'] }],
        handAction: {},
        inRange: ['AA'],
        drillActions: ['Raise', 'Fold'],
      },
    },
    progress: {
      'Legacy RFI::AA': { box: 2, seen: 3, correct: 2, wrong: 1, last: 1, due: 9999999999999 },
    },
    settings: { includeFold: false, positionFilter: 'all', sessionSize: 20 },
    initialized: true,
    rangeSet: 'custom',
  });
  const app = createApp(legacy);
  const result = app.window.eval(`({
    scenario: !!state.scenarios['Legacy RFI'],
    box: state.progress['Legacy RFI::AA'].box,
    sessionSize: state.settings.sessionSize,
    scenariosKey: localStorage.getItem('preflopRangeTrainer.scenarios.v1'),
    progressKey: localStorage.getItem('preflopRangeTrainer.progress.v1'),
  })`);
  assert.strictEqual(result.scenario, true);
  assert.strictEqual(result.box, 2);
  assert.strictEqual(result.sessionSize, 20);
  assert.ok(result.scenariosKey && result.scenariosKey.includes('Legacy RFI'));
  assert.ok(result.progressKey && result.progressKey.includes('Legacy RFI::AA'));
  app.dom.window.close();
});

test('corrupt ranges are preserved and are not replaced by the exact ranges', () => {
  const app = createApp({ scenarios: '{bad json' });
  const result = app.window.eval(`({
    count: Object.keys(state.scenarios).length,
    status: document.getElementById('importStatus').textContent,
    stored: localStorage.getItem('preflopRangeTrainer.scenarios.v1'),
    backups: Object.keys(localStorage).filter(key => key.includes('.corrupt.')),
  })`);
  assert.strictEqual(result.count, 0);
  assert.ok(result.status.toLowerCase().includes('could not be read'), result.status);
  assert.strictEqual(result.stored, '{bad json');
  assert.ok(result.backups.length > 0);
  app.dom.window.close();
});

test('corrupt progress preserves ranges and shows a warning', () => {
  const scenariosState = JSON.stringify({
    version: 2,
    scenarios: {
      'Saved RFI': {
        name: 'Saved RFI',
        description: '',
        meta: { hero: 'UTG', spot: 'rfi' },
        actions: [{ norm: 'raise', display: 'Raise', hands: ['AA'] }],
        handAction: {},
        inRange: ['AA'],
        drillActions: ['Raise', 'Fold'],
      },
    },
    settings: { includeFold: false, positionFilter: 'all', sessionSize: 50 },
    initialized: true,
    rangeSet: 'custom',
  });
  const app = createApp({ scenarios: scenariosState, progress: '{bad progress' });
  const result = app.window.eval(`({
    scenario: !!state.scenarios['Saved RFI'],
    progressCount: Object.keys(state.progress).length,
    status: document.getElementById('importStatus').textContent,
  })`);
  assert.strictEqual(result.scenario, true);
  assert.strictEqual(result.progressCount, 0);
  assert.ok(result.status.toLowerCase().includes('progress could not be read'), result.status);
  assert.strictEqual(
    app.window.localStorage.getItem('preflopRangeTrainer.progress.v1'),
    '{bad progress',
  );
  app.dom.window.close();
});

test('progress writes are debounced and can be flushed', () => {
  resetApp();
  const result = page(`(() => {
    localStorage.removeItem('preflopRangeTrainer.progress.v1');
    const original = Storage.prototype.setItem;
    state.progress = { 'UTG RFI::AA': { box: 0, seen: 1, correct: 0, wrong: 1, last: 1, due: 1 } };
    saveProgress();
    const immediate = localStorage.getItem('preflopRangeTrainer.progress.v1');
    flushProgressSave();
    const flushed = localStorage.getItem('preflopRangeTrainer.progress.v1');
    Storage.prototype.setItem = original;
    return { immediate, flushed };
  })()`);
  assert.strictEqual(result.immediate, null);
  assert.ok(result.flushed && result.flushed.includes('UTG RFI::AA'));
});

test('a storage quota failure shows a visible warning', () => {
  resetApp();
  const result = page(`(() => {
    const original = Storage.prototype.setItem;
    storageWriteFailed = false;
    Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); };
    try {
      state.progress = { 'UTG RFI::AA': { box: 0, seen: 1, correct: 0, wrong: 1, last: 1, due: 1 } };
      saveProgressNow();
    } finally {
      Storage.prototype.setItem = original;
    }
    return {
      text: document.getElementById('importStatus').textContent,
      className: document.getElementById('importStatus').className,
    };
  })()`);
  assert.ok(result.text.toLowerCase().includes('could not save'), result.text);
  assert.ok(result.className.includes('bad'));
});

test('feedback announces correct and incorrect answers textually', () => {
  resetApp();
  const result = page(`(() => {
    const sc = parseInput('### Feedback Test\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios['Feedback Test'];
    state.scenarios = { 'Feedback Test': sc };
    state.progress = {};
    current = { sc, hand: 'AA', key: 'Feedback Test::AA' };
    renderQuestion();
    document.querySelector('#qActions [data-action="Raise"]').click();
    const correct = document.getElementById('qFeedback').textContent;
    current = { sc, hand: 'AA', key: 'Feedback Test::AA' };
    renderQuestion();
    document.querySelector('#qActions [data-action="Fold"]').click();
    const wrong = document.getElementById('qFeedback').textContent;
    return {
      correct,
      wrong,
      live: document.getElementById('qFeedback').getAttribute('aria-live'),
    };
  })()`);
  assert.ok(result.correct.includes('Correct'), result.correct);
  assert.ok(result.correct.includes('Open 2.5bb'), result.correct);
  assert.ok(result.wrong.includes('Incorrect'), result.wrong);
  assert.ok(result.wrong.includes('Fold'), result.wrong);
  assert.ok(result.wrong.includes('Correct:'), result.wrong);
  assert.strictEqual(result.live, 'polite');
});

test('due count is announced politely', () => {
  resetApp();
  const attrs = page(`(() => {
    const el = document.getElementById('dueCount');
    return { role: el.getAttribute('role'), live: el.getAttribute('aria-live') };
  })()`);
  assert.strictEqual(attrs.role, 'status');
  assert.strictEqual(attrs.live, 'polite');
});

test('focus moves to the question, session summary and tab headings', () => {
  resetApp();
  const questionFocus = page('document.activeElement && document.activeElement.id');
  assert.strictEqual(questionFocus, 'qScenario');
  const completion = page(`(() => {
    sessionQueue = [];
    showSessionComplete();
    return document.activeElement && document.activeElement.id;
  })()`);
  assert.strictEqual(completion, 'sessionCompleteHeading');
  const tabFocus = page(`(() => {
    switchTab('stats');
    return document.activeElement && document.activeElement.id;
  })()`);
  assert.strictEqual(tabFocus, 'statsHeading');
});

test('tabs expose ARIA relationships and arrow-key roving focus', () => {
  resetApp();
  const result = page(`(() => {
    switchTab('drill', false);
    const drill = document.getElementById('tabBtn-drill');
    const stats = document.getElementById('tabBtn-stats');
    const before = {
      drillControls: drill.getAttribute('aria-controls'),
      statsControls: stats.getAttribute('aria-controls'),
      panelLabelledBy: document.getElementById('tab-stats').getAttribute('aria-labelledby'),
      drillTabIndex: drill.getAttribute('tabindex'),
      statsTabIndex: stats.getAttribute('tabindex'),
    };
    drill.focus();
    drill.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    return {
      before,
      focused: document.activeElement && document.activeElement.id,
      statsSelected: stats.getAttribute('aria-selected'),
      statsTabIndexAfter: stats.getAttribute('tabindex'),
      statsActive: document.getElementById('tab-stats').classList.contains('active'),
    };
  })()`);
  assert.strictEqual(result.before.drillControls, 'tab-drill');
  assert.strictEqual(result.before.statsControls, 'tab-stats');
  assert.strictEqual(result.before.panelLabelledBy, 'tabBtn-stats');
  assert.strictEqual(result.before.drillTabIndex, '0');
  assert.strictEqual(result.before.statsTabIndex, '-1');
  assert.strictEqual(result.focused, 'tabBtn-stats');
  assert.strictEqual(result.statsSelected, 'true');
  assert.strictEqual(result.statsTabIndexAfter, '0');
  assert.strictEqual(result.statsActive, true);
});

test('weakness Train buttons include the scenario in their accessible name', () => {
  const html = page(`(() => {
    const group = {
      name: 'UTG RFI', spotLabel: 'RFI', hero: 'UTG', opponent: '',
      priority: 50, accuracy: 0.5, attempts: 20, correct: 10, wrong: 10,
      distinctHands: 5, worstHand: { hand: 'AA', wrong: 3, attempts: 4 },
    };
    return { card: weaknessCardHtml(group), item: weaknessItemHtml(group) };
  })()`);
  assert.ok(html.card.includes('aria-label="Train UTG RFI"'), html.card);
  assert.ok(html.item.includes('aria-label="Train UTG RFI"'), html.item);
});

test('table shows positions and provides an accessible game summary', () => {
  resetApp();
  const result = page(`(() => {
    renderTable(state.scenarios['UTG RFI']);
    return {
      positions: [...document.querySelectorAll('#tableSeats .seat-position')].map(el => el.textContent).sort(),
      summary: document.getElementById('tableA11ySummary').textContent,
      role: document.getElementById('positionTable').getAttribute('role'),
      describedBy: document.getElementById('positionTable').getAttribute('aria-describedby'),
    };
  })()`);
  assert.deepStrictEqual(result.positions, ['BB', 'BTN', 'CO', 'MP', 'SB', 'UTG']);
  assert.ok(result.summary.includes('UTG'), result.summary);
  assert.ok(result.summary.includes('Pot'), result.summary);
  assert.strictEqual(result.role, null);
  assert.strictEqual(result.describedBy, 'tableA11ySummary');
});

test('tabs have headings and the page has a skip link', () => {
  const result = page(`(() => ({
    skip: document.querySelector('.skip-link') && document.querySelector('.skip-link').getAttribute('href'),
    main: !!document.getElementById('main'),
    headings: ['drillHeading', 'statsHeading', 'weaknessHeading', 'rangesHeading', 'importHeading']
      .every(id => !!document.getElementById(id)),
  }))()`);
  assert.strictEqual(result.skip, '#main');
  assert.strictEqual(result.main, true);
  assert.strictEqual(result.headings, true);
});

test('action set is derived from the scenario actions', () => {
  const result = page(`(() => {
    const rfi = parseInput('### RFI Test\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios['RFI Test'];
    const vs = parseInput('### Vs Test\\nHero: BB\\nSpot: vs_rfi\\nOpener: BTN\\nAggressor: BTN\\n3-Bet: AA\\nCall: KK').scenarios['Vs Test'];
    return { rfi: getAvailableActions(rfi), vs: getAvailableActions(vs) };
  })()`);
  assert.deepStrictEqual(result.rfi, ['Fold', 'Raise']);
  assert.deepStrictEqual(result.vs, ['Fold', 'Call', 'Raise']);
});

test('RFI explains why Call is unavailable', () => {
  resetApp();
  const result = page(`(() => {
    const sc = parseInput('### RFI Hint\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios['RFI Hint'];
    state.scenarios = { 'RFI Hint': sc };
    current = { sc, hand: 'AA', key: 'RFI Hint::AA' };
    renderQuestion();
    return {
      hintHidden: document.getElementById('actionHint').hidden,
      hint: document.getElementById('actionHint').textContent,
      hasCall: !!document.querySelector('#qActions [data-action="Call"]'),
    };
  })()`);
  assert.strictEqual(result.hasCall, false);
  assert.strictEqual(result.hintHidden, false);
  assert.ok(result.hint.toLowerCase().includes('call'), result.hint);
});

test('empty drill state shows the right actions for filters', () => {
  resetApp();
  const filtered = page(`(() => {
    state.scenarios = parseInput('### UTG RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios;
    state.settings.positionFilter = 'BTN';
    newSession();
    return {
      exactHidden: document.getElementById('emptyExactBtn').hidden,
      clearHidden: document.getElementById('clearFilterBtn').hidden,
    };
  })()`);
  assert.strictEqual(filtered.exactHidden, true);
  assert.strictEqual(filtered.clearHidden, false);
  const cleared = page(`(() => {
    document.getElementById('clearFilterBtn').click();
    return {
      filter: state.settings.positionFilter,
      exactHidden: document.getElementById('emptyExactBtn').hidden,
      clearHidden: document.getElementById('clearFilterBtn').hidden,
      startVisible: document.getElementById('drillStart').style.display,
    };
  })()`);
  assert.strictEqual(cleared.filter, 'all');
  assert.strictEqual(cleared.exactHidden, true);
  assert.strictEqual(cleared.clearHidden, true);
  assert.strictEqual(cleared.startVisible, 'block');
  const empty = page(`(() => {
    state.scenarios = {};
    state.settings.positionFilter = 'all';
    newSession();
    return {
      exactHidden: document.getElementById('emptyExactBtn').hidden,
      clearHidden: document.getElementById('clearFilterBtn').hidden,
    };
  })()`);
  assert.strictEqual(empty.exactHidden, false);
  assert.strictEqual(empty.clearHidden, true);
});

test('reset action is labelled as progress and stats', () => {
  const labels = page(`(() => ({
    stats: document.getElementById('resetStatsBtn').textContent.trim(),
    importTab: document.getElementById('resetProgressBtn').textContent.trim(),
  }))()`);
  assert.strictEqual(labels.stats, 'Reset progress & stats');
  assert.strictEqual(labels.importTab, 'Reset progress & stats');
});

test('CSS includes reduced motion, mobile and contrast safeguards', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles', 'app.css'), 'utf8');
  assert.ok(css.includes('prefers-reduced-motion'), 'reduced motion');
  assert.ok(css.includes('min-height: 44px'), 'touch targets');
  assert.ok(css.includes('position: static'), 'mobile header');
  assert.ok(css.includes('paint-order: stroke fill'), 'mixed cell contrast');
});

test('resolveScenarioMeta is memoized per scenario', () => {
  resetApp();
  const same = page(`(() => {
    const sc = state.scenarios['UTG RFI'];
    return resolveScenarioMeta(sc) === resolveScenarioMeta(sc);
  })()`);
  assert.strictEqual(same, true);
});

test('drill pool is cached and invalidated when scenarios change', () => {
  resetApp();
  const result = page(`(() => {
    const first = getPool();
    const second = getPool();
    state.scenarios = parseInput('### New RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios;
    const third = getPool();
    return {
      same: first === second,
      changed: third !== second,
      names: [...new Set(third.map(item => item.sc.name))],
    };
  })()`);
  assert.strictEqual(result.same, true);
  assert.strictEqual(result.changed, true);
  assert.deepStrictEqual(result.names, ['New RFI']);
});

test('answering does not render hidden stats tabs', () => {
  resetApp();
  const result = page(`(() => {
    let statsCalls = 0;
    let weaknessCalls = 0;
    const originalStats = renderCumulativeStats;
    const originalWeakness = renderWeaknessHunter;
    renderCumulativeStats = () => { statsCalls++; };
    renderWeaknessHunter = () => { weaknessCalls++; };
    document.querySelector('#qActions .action-btn').click();
    const afterAnswer = { statsCalls, weaknessCalls };
    switchTab('stats');
    const afterStatsTab = { statsCalls, weaknessCalls };
    renderCumulativeStats = originalStats;
    renderWeaknessHunter = originalWeakness;
    return { afterAnswer, afterStatsTab };
  })()`);
  assert.strictEqual(result.afterAnswer.statsCalls, 0);
  assert.strictEqual(result.afterAnswer.weaknessCalls, 0);
  assert.strictEqual(result.afterStatsTab.statsCalls, 1);
});

test('stats and weakness use the same seen policy', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput('### Seen RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios;
    state.progress = { 'Seen RFI::AA': { box: 1, seen: 10, correct: 2, wrong: 1, last: 1, due: 0 } };
    const stats = computeCumulativeStats();
    const weakness = collectWeaknessStats();
    return { statsSeen: stats.totals.seen, weaknessAttempts: weakness.totals.attempts };
  })()`);
  assert.strictEqual(result.statsSeen, 10);
  assert.strictEqual(result.weaknessAttempts, 10);
});

test('parser and store share scenario normalization', () => {
  const result = page(`(() => {
    const sc = parseInput('### Shared\\nHero: UTG\\nSpot: rfi\\nRaise: AA\\nMix Call 50 / Fold 50: KK').scenarios.Shared;
    const rebuilt = buildScenarioRecord(sc.name, sc.description, sc.meta, sc.actions, sc.mix);
    return { same: JSON.stringify(sc) === JSON.stringify(rebuilt) };
  })()`);
  assert.strictEqual(result.same, true);
});

test('index loads store before domain consumers and leaves autoreload out by default', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const order = [...html.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(order.indexOf('src/core/parser.js') < order.indexOf('src/state/store.js'));
  assert.ok(order.indexOf('src/state/store.js') < order.indexOf('src/domain/stats.js'));
  assert.ok(order.indexOf('src/state/store.js') < order.indexOf('src/domain/weakness.js'));
  assert.ok(order.indexOf('src/state/store.js') < order.indexOf('src/domain/drill.js'));
  assert.ok(order.indexOf('src/domain/scenarios.js') < order.indexOf('src/domain/weakness.js'));
  assert.ok(!order.includes('src/dev/autoreload.js'));
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'app.js'), 'utf8');
  assert.ok(app.includes("get('dev')") && app.includes("'1'"));
});

test('weakness training can focus the worst hand', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.initialized = true;
    state.settings.includeFold = true;
    state.settings.positionFilter = 'all';
    state.progress = {};
    for (const hand of ['AA', 'KK', 'QQ', 'JJ', 'TT']) {
      state.progress['UTG RFI::' + hand] = { box: 0, seen: 4, correct: 2, wrong: 2, last: 1, due: 0 };
    }
    renderWeaknessHunter();
    const btn = document.querySelector('[data-weakness-train="UTG RFI"]');
    const hand = btn && btn.getAttribute('data-weakness-hand');
    if (btn) btn.click();
    return {
      hand,
      focusHands: drillFocus && drillFocus.hands,
      queueMatches: !!hand && sessionQueue.every(item => item.hand === hand),
    };
  })()`);
  assert.ok(result.hand && ['AA', 'KK', 'QQ', 'JJ', 'TT'].includes(result.hand), result.hand);
  assert.deepStrictEqual(result.focusHands, [result.hand]);
  assert.strictEqual(result.queueMatches, true);
});

test('standard practice ignores filters and covers every scenario and hand', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput(EXACT_RANGES_TEXT).scenarios;
    state.settings.positionFilter = 'BTN';
    state.settings.spotFilter = 'rfi';
    state.settings.includeFold = false;
    state.settings.sessionSize = 0;
    refreshAll();
    startStandardPractice();
    const names = [...new Set(sessionQueue.map(item => item.sc.name))];
    return {
      standard: standardPracticeMode,
      scenarioCount: names.length,
      utgHands: sessionQueue.filter(item => item.sc.name === 'UTG RFI').length,
      total: sessionQueue.length,
      pool: getPool().length,
    };
  })()`);
  assert.strictEqual(result.standard, true);
  assert.ok(result.scenarioCount > 1);
  assert.strictEqual(result.utgHands, 169);
  assert.strictEqual(result.total, result.pool);
});

test('practice report requires 500 standard hands before it opens', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput('### UTG RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA, KK').scenarios;
    state.practice = { answered: 499, reportGenerated: false };
    refreshAll();
    const disabledAt499 = document.getElementById('generateReportBtn').disabled;
    generatePracticeReport();
    const generatedAt499 = state.practice.reportGenerated;
    state.practice.answered = 500;
    updateStandardPracticeUI();
    const disabledAt500 = document.getElementById('generateReportBtn').disabled;
    generatePracticeReport();
    return {
      disabledAt499,
      generatedAt499,
      disabledAt500,
      generatedAt500: state.practice.reportGenerated,
      weaknessActive: document.getElementById('tab-weakness').classList.contains('active'),
      reportHidden: document.getElementById('practiceReport').hidden,
    };
  })()`);
  assert.strictEqual(result.disabledAt499, true);
  assert.strictEqual(result.generatedAt499, false);
  assert.strictEqual(result.disabledAt500, false);
  assert.strictEqual(result.generatedAt500, true);
  assert.strictEqual(result.weaknessActive, true);
  assert.strictEqual(result.reportHidden, false);
});

test('standard practice answers increment and persist the 500-hand counter', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput('### UTG RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA').scenarios;
    state.progress = {};
    state.practice = { answered: 0, reportGenerated: false };
    const sc = state.scenarios['UTG RFI'];
    standardPracticeMode = true;
    recordAnswer(sc, 'AA', 'Raise');
    standardPracticeMode = false;
    recordAnswer(sc, 'AA', 'Raise');
    saveProgressNow();
    const stored = JSON.parse(localStorage.getItem('preflopRangeTrainer.progress.v1'));
    return { answered: state.practice.answered, stored: stored.practice.answered };
  })()`);
  assert.strictEqual(result.answered, 1);
  assert.strictEqual(result.stored, 1);
});

test('practice report identifies consolidated and weak positions', () => {
  resetApp();
  const result = page(`(() => {
    state.scenarios = parseInput(
      '### UTG RFI\\nHero: UTG\\nSpot: rfi\\nRaise: AA, KK, QQ, JJ, TT, 99\\n' +
      '### BTN RFI\\nHero: BTN\\nSpot: rfi\\nRaise: AA, KK, QQ, JJ, TT, 99',
    ).scenarios;
    state.progress = {};
    for (const hand of ['AA', 'KK', 'QQ', 'JJ', 'TT', '99']) {
      state.progress['UTG RFI::' + hand] = { box: 1, seen: 5, correct: 5, wrong: 0, last: 1, due: 2 };
      state.progress['BTN RFI::' + hand] = { box: 0, seen: 5, correct: 2, wrong: 3, last: 1, due: 2 };
    }
    const report = buildPracticeReport(collectWeaknessStats());
    return {
      consolidated: report.consolidated.map(entry => entry.label),
      improve: report.improve.map(entry => entry.label),
    };
  })()`);
  assert.ok(result.consolidated.includes('UTG'), result.consolidated.join(','));
  assert.ok(result.improve.includes('BTN'), result.improve.join(','));
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log('ok - ' + name);
  } catch (error) {
    failed++;
    console.error('not ok - ' + name);
    console.error(error && error.stack ? error.stack : error);
  }
}

window.close();
if (failed) {
  console.error('\n' + failed + ' test(s) failed.');
  process.exit(1);
}
console.log('\nAll ' + tests.length + ' tests passed.');
