'use strict';

function builderColor(action) {
  const norm = normAction(action);
  const custom = imageColors[norm];
  return /^#[0-9a-fA-F]{6}$/.test(custom || '') ? custom : actionColor(action);
}

function syncBuilderColor() {
  const input = document.getElementById('imageColor');
  if (!input) return;
  const action = imageActionSelect ? imageActionSelect.value : 'Raise';
  const color = builderColor(action);
  if (/^#[0-9a-fA-F]{6}$/.test(color)) input.value = color;
}

function actionColor(action) {
  const norm = normAction(action);
  if (COMMON_COLORS[norm]) return COMMON_COLORS[norm];
  let hash = 0;
  for (let i = 0; i < norm.length; i++) hash = (hash * 31 + norm.charCodeAt(i)) >>> 0;
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

function relativeLuminance(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0;
  const channels = [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16) / 255);
  const linear = channels.map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function textColorForHex(hex) {
  return relativeLuminance(hex) > 0.18 ? '#0f1216' : '#FFFFFF';
}

function scenarioColor(sc, action) {
  const norm = normAction(action);
  const colors = sc && isPlainObject(sc.colors) ? sc.colors : null;
  const custom = colors && typeof colors[norm] === 'string' ? colors[norm] : '';
  return /^#[0-9a-fA-F]{6}$/.test(custom) ? custom : actionColor(action);
}

function scenarioTextColor(sc, action) {
  return textColorForHex(scenarioColor(sc, action));
}

function actionTextColor(action) {
  return textColorForHex(actionColor(action));
}
