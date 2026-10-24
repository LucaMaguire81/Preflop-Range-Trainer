'use strict';

function badgeClass(badge) {
  const norm = normAction(badge);
  if (norm === 'fold') return 'badge-fold';
  if (norm === 'open' || norm === 'raise' || norm === 'rfi') return 'badge-open';
  if (norm === 'call') return 'badge-call';
  if (norm === '3bet') return 'badge-3bet';
  if (norm === '4bet') return 'badge-4bet';
  if (norm === 'squeeze') return 'badge-squeeze';
  if (norm === 'allin' || norm === 'jam' || norm === 'shove') return 'badge-allin';
  if (norm === 'toact') return 'badge-toact';
  return 'badge-waiting';
}

function renderTable(sc) {
  const tableState = buildTableState(sc);
  const seatsEl = document.getElementById('tableSeats');
  if (!seatsEl) return;
  seatsEl.innerHTML = '';
  const betsEl = document.getElementById('tableBets');
  if (betsEl) betsEl.innerHTML = '';
  const heroIdx = POSITIONS.indexOf(tableState.meta.hero);
  const opponents = tableState.seats.filter((seat) => !seat.hero);
  const names = randomPlayerNames(opponents.length);
  const nameByPos = Object.fromEntries(opponents.map((seat, index) => [seat.pos, names[index]]));

  for (const seat of tableState.seats) {
    const el = document.createElement('div');
    el.className = 'seat' + (seat.hero ? ' hero' : '') + (seat.toAct ? ' to-act' : '');
    el.dataset.position = seat.pos;
    const posIdx = POSITIONS.indexOf(seat.pos);
    const slot = heroIdx === -1 ? posIdx : (posIdx - heroIdx + POSITIONS.length) % POSITIONS.length;
    el.dataset.slot = String(slot);

    const positionEl = document.createElement('div');
    positionEl.className = 'seat-position';
    positionEl.textContent = seat.pos;
    el.appendChild(positionEl);

    const nameEl = document.createElement('div');
    nameEl.className = 'seat-name';
    nameEl.textContent = seat.hero ? 'You' : nameByPos[seat.pos] || 'Player';
    el.appendChild(nameEl);

    const badge = document.createElement('div');
    badge.className = 'seat-badge ' + badgeClass(seat.badge || 'Waiting');
    badge.textContent = badgeLabel(seat.badge || 'Waiting', tableState.sizing);
    el.appendChild(badge);

    const tags = document.createElement('div');
    tags.className = 'seat-tags';
    if (seat.dealer) {
      const chip = document.createElement('span');
      chip.className = 'chip dealer-chip';
      chip.textContent = 'D';
      chip.title = 'Dealer button';
      tags.appendChild(chip);
    }
    if (seat.blind) {
      const chip = document.createElement('span');
      chip.className = 'chip blind-chip';
      chip.textContent = seat.blind;
      chip.title = seat.blind + ' blind';
      tags.appendChild(chip);
    }
    if (tags.childNodes.length) el.appendChild(tags);

    if (seat.hero) {
      const heroLabel = document.createElement('span');
      heroLabel.className = 'hero-label';
      heroLabel.textContent = 'HERO';
      el.appendChild(heroLabel);
    }
    if (seat.toAct) {
      const turn = document.createElement('span');
      turn.className = 'your-turn';
      turn.textContent = 'YOUR TURN';
      el.appendChild(turn);
    }

    if (seat.betAmount) {
      const stack = document.createElement('div');
      stack.className = 'bet-stack';
      stack.dataset.slot = String(slot);
      stack.style.setProperty('--chip-color', actionColor(seat.badge));
      const chipCounts = {
        open: 2,
        raise: 2,
        rfi: 2,
        call: 1,
        '3bet': 3,
        '4bet': 4,
        squeeze: 4,
        '5bet': 5,
        allin: 5,
      };
      const count = chipCounts[normAction(seat.badge)] || 1;
      const chipStack = document.createElement('div');
      chipStack.className = 'chip-stack';
      for (let i = 0; i < count; i++) {
        const chip = document.createElement('span');
        chip.className = 'poker-chip';
        chipStack.appendChild(chip);
      }
      const amount = document.createElement('span');
      amount.className = 'bet-amount';
      amount.textContent = formatBb(seat.betAmount);
      stack.appendChild(chipStack);
      stack.appendChild(amount);
      if (betsEl) betsEl.appendChild(stack);
    }

    seatsEl.appendChild(el);
  }

  const potValueEl = document.getElementById('qPotValue');
  if (potValueEl) potValueEl.textContent = 'Pot ' + formatBb(tableState.pot);
  const potEl = document.getElementById('qPotNote');
  if (potEl) potEl.textContent = tableState.potNote || '';

  const statusEl = document.getElementById('positionTableStatus');
  if (statusEl) {
    if (tableState.warnings.length) {
      statusEl.textContent = tableState.warnings.join(' ');
      statusEl.className = 'table-status warn';
    } else {
      statusEl.textContent = '';
      statusEl.className = 'table-status';
    }
  }

  const summaryEl = document.getElementById('tableA11ySummary');
  if (summaryEl) {
    const heroText = tableState.meta.hero ? 'Hero ' + tableState.meta.hero + '.' : '';
    const spotText = tableState.meta.spot
      ? 'Spot ' + tableState.meta.spot.replace(/_/g, ' ') + '.'
      : '';
    const seatText = tableState.seats
      .map((seat) => {
        const action = badgeLabel(seat.badge || 'Fold', tableState.sizing);
        const bet = seat.betAmount ? ' ' + formatBb(seat.betAmount) : '';
        return (
          seat.pos +
          (seat.hero ? ' (hero)' : '') +
          ': ' +
          action +
          bet +
          (seat.toAct ? ', to act' : '')
        );
      })
      .join('. ');
    const warningText = tableState.warnings.length
      ? ' Warning: ' + tableState.warnings.join(' ')
      : '';
    summaryEl.textContent = [
      heroText,
      spotText,
      seatText,
      'Pot ' + formatBb(tableState.pot) + '.',
      tableState.potNote,
      warningText,
    ]
      .filter(Boolean)
      .join(' ');
  }
}
