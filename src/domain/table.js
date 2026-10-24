'use strict';

function randomPlayerNames(count) {
  const pool = PLAYER_NAMES.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}
function ringIndex(pos) {
  return POSITIONS.indexOf(pos);
}
function ringDistance(from, to) {
  const a = ringIndex(from);
  const b = ringIndex(to);
  if (a === -1 || b === -1) return -1;
  return (b - a + POSITIONS.length) % POSITIONS.length;
}
function buildTableState(sc) {
  const meta = resolveScenarioMeta(sc);
  const sizing = getScenarioSizing(meta);
  const seats = POSITIONS.map(pos => ({
    pos,
    badge: '',
    action: '',
    hero: pos === meta.hero,
    dealer: pos === 'BTN',
    blind: pos === 'SB' ? 'SB' : (pos === 'BB' ? 'BB' : ''),
    toAct: false,
  }));
  const byPos = Object.fromEntries(seats.map(seat => [seat.pos, seat]));
  const warnings = [...meta.warnings];
  let complete = true;
  let potNote = '';

  const warn = (message) => {
    if (!warnings.includes(message)) warnings.push(message);
    complete = false;
  };
  const setBadge = (pos, badge) => {
    const seat = byPos[pos];
    if (!seat) return;
    seat.badge = badge;
    seat.action = badge;
  };
  const setWaitingAfter = (index) => {
    for (let i = index + 1; i < POSITIONS.length; i++) setBadge(POSITIONS[i], 'Waiting');
  };
  const setFoldBefore = (index, except) => {
    const skip = except || [];
    for (let i = 0; i < index; i++) {
      const pos = POSITIONS[i];
      if (skip.includes(pos)) continue;
      setBadge(pos, 'Fold');
    }
  };

  const hero = meta.hero;
  const spot = meta.spot;
  const heroIdx = POSITIONS.indexOf(hero);

  if (!hero || heroIdx === -1) {
    return { seats, meta, sizing, warnings, potNote, complete: false };
  }
  if (!spot) {
    return { seats, meta, sizing, warnings, potNote, complete: false };
  }

  if (spot === 'rfi') {
    setFoldBefore(heroIdx);
    setBadge(hero, 'To act');
    setWaitingAfter(heroIdx);
  } else if (spot === 'vs_rfi') {
    const opener = meta.opener;
    const openerIdx = POSITIONS.indexOf(opener);
    if (openerIdx === -1) warn('Opener position is unknown.');
    else if (openerIdx === heroIdx) warn('Opener and hero are the same seat.');
    else if (openerIdx > heroIdx) warn('Opener acts after hero, so this spot is incomplete.');
    if (openerIdx !== -1) {
      setFoldBefore(openerIdx);
      setBadge(opener, 'Open');
      for (let i = openerIdx + 1; i < heroIdx; i++) setBadge(POSITIONS[i], 'Fold');
    } else {
      setFoldBefore(heroIdx);
    }
    setBadge(hero, 'To act');
    setWaitingAfter(heroIdx);
    if (openerIdx !== -1) setBadge(opener, 'Open');
  } else if (spot === 'vs_3bet') {
    const villain = meta.aggressor || meta.villain;
    const villainIdx = POSITIONS.indexOf(villain);
    if (villainIdx === -1) warn('3-bettor position is unknown.');
    else if (villainIdx === heroIdx) warn('3-bettor and hero are the same seat.');
    if (villainIdx !== -1 && villainIdx !== heroIdx) {
      const villainDistance = ringDistance(hero, villain);
      for (let i = 0; i < POSITIONS.length; i++) {
        const pos = POSITIONS[i];
        if (pos === hero) {
          setBadge(hero, 'Open');
        } else if (pos === villain) {
          setBadge(villain, '3-Bet');
        } else if (i < heroIdx) {
          setBadge(pos, 'Fold');
        } else if (ringDistance(hero, pos) < villainDistance) {
          setBadge(pos, 'Fold');
        } else {
          setBadge(pos, 'Waiting');
        }
      }
    } else {
      setBadge(hero, 'Open');
      setWaitingAfter(heroIdx);
    }
  } else if (spot === 'vs_4bet') {
    const villain = meta.aggressor || meta.villain;
    const opener = meta.opener;
    const villainIdx = POSITIONS.indexOf(villain);
    const openerIdx = POSITIONS.indexOf(opener);
    if (villainIdx === -1) warn('4-bettor position is unknown.');
    else if (villainIdx === heroIdx) warn('4-bettor and hero are the same seat.');
    if (openerIdx === -1) warn('Opener position is unknown.');
    else if (openerIdx === heroIdx) warn('Opener and hero are the same seat.');
    else if (openerIdx > heroIdx) warn('Opener acts after hero, so this spot is incomplete.');
    if (villainIdx !== -1 && villainIdx !== heroIdx) {
      const villainDistance = ringDistance(hero, villain);
      for (let i = 0; i < POSITIONS.length; i++) {
        const pos = POSITIONS[i];
        if (pos === hero) {
          setBadge(hero, '3-Bet');
        } else if (pos === villain) {
          setBadge(villain, '4-Bet');
        } else if (pos === opener) {
          setBadge(opener, 'Open');
        } else if (i < heroIdx) {
          setBadge(pos, 'Fold');
        } else if (ringDistance(hero, pos) < villainDistance) {
          setBadge(pos, 'Fold');
        } else {
          setBadge(pos, 'Waiting');
        }
      }
    } else {
      if (openerIdx !== -1) setBadge(opener, 'Open');
      setBadge(hero, '3-Bet');
      setWaitingAfter(heroIdx);
    }
  } else if (spot === 'vs_limp') {
    const limpers = [meta.opener, meta.caller].filter(Boolean).filter((pos, index, arr) => arr.indexOf(pos) === index);
    for (const pos of limpers) {
      if (pos !== hero && byPos[pos]) setBadge(pos, 'Call');
    }
    for (let i = 0; i < heroIdx; i++) {
      const pos = POSITIONS[i];
      if (pos !== hero && !limpers.includes(pos)) setBadge(pos, 'Fold');
    }
    setBadge(hero, 'To act');
    setWaitingAfter(heroIdx);
  } else if (spot === 'squeeze') {
    const opener = meta.opener;
    const openerIdx = POSITIONS.indexOf(opener);
    if (openerIdx === -1) warn('Opener position is unknown.');
    else if (openerIdx === heroIdx) warn('Opener and hero are the same seat.');
    else if (openerIdx > heroIdx) warn('Opener acts after hero, so this squeeze spot is incomplete.');

    let caller = meta.caller;
    let callerIdx = POSITIONS.indexOf(caller);
    const validBetween = (index) => index > openerIdx && index < heroIdx;
    if (callerIdx === -1 || !validBetween(callerIdx) || caller === hero || caller === opener) {
      const candidates = [];
      for (let i = openerIdx + 1; i < heroIdx; i++) {
        const pos = POSITIONS[i];
        if (pos !== hero && pos !== opener) candidates.push(pos);
      }
      if (candidates.length) {
        caller = candidates[Math.floor(Math.random() * candidates.length)];
        callerIdx = POSITIONS.indexOf(caller);
      } else {
        caller = null;
        callerIdx = -1;
        warn('No valid caller seat exists between the opener and hero.');
      }
    }

    if (openerIdx !== -1) setBadge(opener, 'Open');
    if (caller) setBadge(caller, 'Call');
    for (let i = 0; i < heroIdx; i++) {
      const pos = POSITIONS[i];
      if (pos === opener || pos === caller) continue;
      setBadge(pos, 'Fold');
    }
    setBadge(hero, 'To act');
    setWaitingAfter(heroIdx);
    if (openerIdx !== -1) setBadge(opener, 'Open');
  } else if (spot === 'vs_squeeze') {
    const villain = meta.aggressor || meta.villain;
    const villainIdx = POSITIONS.indexOf(villain);
    if (villainIdx === -1) warn('Squeezer position is unknown.');
    else if (villainIdx === heroIdx) warn('Squeezer and hero are the same seat.');

    const villainDistance = villainIdx !== -1 && villainIdx !== heroIdx ? ringDistance(hero, villain) : -1;
    let caller = meta.caller;
    let callerIdx = POSITIONS.indexOf(caller);
    const validCaller = (index) => index !== -1 && index !== heroIdx && index !== villainIdx &&
      villainDistance > 0 && ringDistance(hero, POSITIONS[index]) > 0 &&
      ringDistance(hero, POSITIONS[index]) < villainDistance;
    if (!validCaller(callerIdx)) {
      const candidates = [];
      for (let distance = 1; distance < villainDistance; distance++) {
        const pos = POSITIONS[(heroIdx + distance) % POSITIONS.length];
        if (pos !== hero && pos !== villain) candidates.push(pos);
      }
      if (candidates.length) {
        caller = candidates[Math.floor(Math.random() * candidates.length)];
        callerIdx = POSITIONS.indexOf(caller);
      } else {
        caller = null;
        callerIdx = -1;
        warn('No valid caller seat exists between hero and the squeezer.');
      }
    }

    setBadge(hero, 'Open');
    if (caller) setBadge(caller, 'Call');
    if (villainIdx !== -1 && villain !== hero) setBadge(villain, 'Squeeze');
    for (let i = 0; i < POSITIONS.length; i++) {
      const pos = POSITIONS[i];
      if (pos === hero || pos === caller || pos === villain) continue;
      if (i < heroIdx) {
        setBadge(pos, 'Fold');
      } else if (villainDistance > 0 && ringDistance(hero, pos) < villainDistance) {
        setBadge(pos, 'Fold');
      } else {
        setBadge(pos, 'Waiting');
      }
    }
  } else {
    warn('Unsupported spot "' + spot + '".');
  }

  if (!byPos[hero].badge || byPos[hero].badge === 'Fold' || byPos[hero].badge === 'Waiting') {
    setBadge(hero, 'To act');
  }
  byPos[hero].toAct = true;

  const committed = { SB: 0.5, BB: 1 };
  for (const seat of seats) {
    const amount = betAmountForBadge(seat.badge, sizing);
    seat.betAmount = amount;
    if (amount > 0) committed[seat.pos] = amount;
  }
  const pot = Object.values(committed).reduce((total, value) => total + value, 0);
  potNote = sizing.potNote;
  return { seats, meta, sizing, warnings, potNote, pot, complete };
}
