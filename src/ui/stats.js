'use strict';

function renderCumulativeStats() {
  const { totals, byPosition } = computeCumulativeStats();
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('statTotalSeen', formatStatCount(totals.seen));
  setText('statTotalCorrect', formatStatCount(totals.correct));
  setText('statTotalWrong', formatStatCount(totals.wrong));
  setText('statTotalAccuracy', formatStatAccuracy(totals.correct, totals.wrong));

  const tbody = document.querySelector('#positionStats tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  for (const pos of POSITIONS) {
    const row = document.createElement('tr');
    row.dataset.position = pos;
    const values = [
      ['position', pos],
      ['seen', formatStatCount(byPosition[pos].seen)],
      ['correct', formatStatCount(byPosition[pos].correct)],
      ['wrong', formatStatCount(byPosition[pos].wrong)],
      ['accuracy', formatStatAccuracy(byPosition[pos].correct, byPosition[pos].wrong)],
    ];
    for (const [stat, text] of values) {
      const cell = document.createElement(stat === 'position' ? 'th' : 'td');
      if (stat === 'position') cell.scope = 'row';
      cell.dataset.stat = stat;
      cell.textContent = text;
      row.appendChild(cell);
    }
    tbody.appendChild(row);
  }
}
