'use strict';

function comboCount(hand) {
  const info = handInfoForDisplay(hand);
  if (!info) return 0;
  if (info.kind === 'pair') return 6;
  if (info.kind === 's') return 4;
  return 12;
}

function handInfoForDisplay(hand) {
  const m = /^([AKQJT98765432])([AKQJT98765432])([so]?)$/.exec(hand);
  if (!m) return null;
  let a = m[1];
  let b = m[2];
  const kind = m[3];
  if (RANK_VALUE[a] < RANK_VALUE[b]) {
    const tmp = a;
    a = b;
    b = tmp;
  }
  if (a === b) return { hi: a, lo: a, kind: 'pair' };
  return { hi: a, lo: b, kind: kind || 'both' };
}

function sortHands(hands) {
  return [...hands].sort((a, b) => HAND_ORDER.get(a) - HAND_ORDER.get(b));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
