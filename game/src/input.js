// Mouse + keyboard input, hit-testing in one place.
// Click a hand card to play it (spells that need a target ask for one
// next), click a ready creature then a target to attack.

import { LAYOUT } from './config.js';
import { CARD_BY_ID } from './cards.js';
import { attack, canAttack, canPlay, playCard } from './state.js';

export function makeUi() {
  return {
    beginButton: { x: 490, y: 540, w: 300, h: 56 },
    endTurnButton: { x: 1090, y: 286, w: 150, h: 40 },
    selected: null, // board index of the player's creature chosen to attack
    pendingSpell: null, // hand index of a spell waiting for a target
    hoverHand: -1,
    muted: false,
  };
}

// Geometry helpers — the same math render.js uses to place cards.
export function handRects(state) {
  const n = state.player.hand.length;
  const total = n * (LAYOUT.cardW + LAYOUT.cardGap) - LAYOUT.cardGap;
  let x = 640 - total / 2;
  return state.player.hand.map((id, i) => {
    const r = { x, y: LAYOUT.playerHandY, w: LAYOUT.cardW, h: LAYOUT.cardH, index: i, id };
    x += LAYOUT.cardW + LAYOUT.cardGap;
    return r;
  });
}

export function boardRects(state, side) {
  const y = side === 'enemy' ? LAYOUT.enemyBoardY : LAYOUT.playerBoardY;
  const n = state[side].board.length;
  const total = n * (LAYOUT.cardW + LAYOUT.cardGap) - LAYOUT.cardGap;
  let x = 640 - total / 2;
  return state[side].board.map((m, i) => {
    const r = { x, y, w: LAYOUT.cardW, h: LAYOUT.cardH, index: i, minion: m };
    x += LAYOUT.cardW + LAYOUT.cardGap;
    return r;
  });
}

function inside(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function heroRect(side) {
  const y = side === 'enemy' ? LAYOUT.enemyHero.y : LAYOUT.playerHero.y;
  return { x: 640 - 210, y: y - 28, w: 420, h: 56 };
}

export function handleClick(state, ui, px, py, onEvent) {
  if (state.phase === 'title') {
    if (inside(px, py, ui.beginButton)) onEvent('begin');
    return;
  }
  if (state.phase === 'win' || state.phase === 'loss') return;
  if (state.active !== 'player') return;

  // A spell waiting for a target: enemy creature, enemy hero, or own creature.
  if (ui.pendingSpell !== null) {
    const card = CARD_BY_ID[state.player.hand[ui.pendingSpell]];
    const foeRects = boardRects(state, 'enemy');
    for (const r of foeRects) {
      if (inside(px, py, r)) {
        const done = playCard(state, 'player', ui.pendingSpell, { type: 'minion', side: 'enemy', index: r.index });
        ui.pendingSpell = null;
        if (done.ok) onEvent('spell');
        return;
      }
    }
    if (inside(px, py, heroRect('enemy'))) {
      const done = playCard(state, 'player', ui.pendingSpell, { type: 'hero', side: 'enemy' });
      ui.pendingSpell = null;
      if (done.ok) onEvent('spell');
      return;
    }
    if (inside(px, py, heroRect('player')) && card.id === 'flare-bolt') {
      const done = playCard(state, 'player', ui.pendingSpell, { type: 'hero', side: 'player' });
      ui.pendingSpell = null;
      if (done.ok) onEvent('spell');
      return;
    }
    ui.pendingSpell = null; // clicked elsewhere: cancel targeting
    return;
  }

  // A creature selected to attack: pick a target.
  if (ui.selected !== null) {
    const foeRects = boardRects(state, 'enemy');
    for (const r of foeRects) {
      if (inside(px, py, r)) {
        const done = attack(state, 'player', ui.selected, { type: 'minion', side: 'enemy', index: r.index });
        if (done.ok) onEvent('attack');
        ui.selected = null;
        return;
      }
    }
    if (inside(px, py, heroRect('enemy'))) {
      const done = attack(state, 'player', ui.selected, { type: 'hero', side: 'enemy' });
      if (done.ok) onEvent('attack');
      else if (done.reason === 'guard') onEvent('blocked');
      ui.selected = null;
      return;
    }
    ui.selected = null; // clicked elsewhere: deselect
    return;
  }

  // End turn.
  if (inside(px, py, ui.endTurnButton)) {
    onEvent('endturn');
    return;
  }

  // Play a hand card.
  for (const r of handRects(state)) {
    if (inside(px, py, r)) {
      const card = CARD_BY_ID[r.id];
      if (!canPlay(state, 'player', r.index).ok) {
        onEvent('denied');
        return;
      }
      if (card.kind === 'spell' && (card.id === 'flare-bolt' || card.id === 'root-snare')) {
        ui.pendingSpell = r.index; // needs a target
        onEvent('targeting');
        return;
      }
      const done = playCard(state, 'player', r.index, null);
      if (done.ok) onEvent('play');
      return;
    }
  }

  // Select one of your ready creatures to attack with.
  for (const r of boardRects(state, 'player')) {
    if (inside(px, py, r)) {
      if (r.minion.ready && canAttack(state, 'player', r.index, { type: 'hero', side: 'enemy' }).ok) {
        ui.selected = r.index;
        onEvent('select');
      } else {
        onEvent('denied');
      }
      return;
    }
  }
}

export function handleKey(state, ui, key, onEvent) {
  if (key === 'm' || key === 'M') {
    ui.muted = !ui.muted;
    return;
  }
  if (key === 'Escape') {
    ui.selected = null;
    ui.pendingSpell = null;
    if (state.phase === 'play') {
      state.phase = 'title';
    }
    return;
  }
  if (key === 'Enter') {
    if (state.phase === 'title') onEvent('begin');
    else if (state.phase === 'win' || state.phase === 'loss') onEvent('restart');
    else if (state.phase === 'play' && state.active === 'player') onEvent('endturn');
  }
}
