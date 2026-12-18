// The Ash Duchess — a readable AI. She plays her best-value cards first,
// guards when threatened, then attacks with everything ready. Every choice
// is simple enough that the player can see it coming and counter it.

import { CARD_BY_ID, isGuard } from './cards.js';
import { attack, canPlay, opponent, playCard } from './state.js';

function valueOf(state, card) {
  // Rough value: stats per ember, with a bonus for keywords and spells
  // that answer the board.
  let v = 0;
  if (card.kind === 'creature') {
    v = (card.atk + card.hp) / Math.max(1, card.cost);
    if (isGuard(card)) v += 0.6;
    if (/Kindle|Tidecall/.test(card.text)) v += 0.5;
    // Guard harder when her life is low.
    if (isGuard(card) && state.enemy.life <= 12) v += 1.0;
  } else if (card.id === 'flare-bolt') {
    v = 2.2; // lethal or removal is worth it
    if (state.player.life <= 3) v += 3;
  } else if (card.id === 'spring-rain') {
    v = state.enemy.life <= 20 ? 2.0 : 0.8;
  } else if (card.id === 'root-snare') {
    v = 1.6;
  } else if (card.id === 'golden-hoard') {
    v = 1.4;
  }
  return v;
}

export function takeEnemyTurn(state) {
  const log = [];
  // 1. Play cards, best value first, while she can afford one.
  for (;;) {
    let best = -1;
    let bestV = 1.0;
    for (let i = 0; i < state.enemy.hand.length; i++) {
      const card = CARD_BY_ID[state.enemy.hand[i]];
      if (!canPlay(state, 'enemy', i).ok) continue;
      const v = valueOf(state, card);
      if (v > bestV) {
        bestV = v;
        best = i;
      }
    }
    if (best < 0) break;
    const card = CARD_BY_ID[state.enemy.hand[best]];
    let target = null;
    if (card.id === 'flare-bolt' || card.id === 'root-snare') {
      // Aim at the player's biggest creature, else the hero.
      let bi = -1;
      let biggest = 0;
      state.player.board.forEach((m, i) => {
        if (m.atk > biggest) {
          biggest = m.atk;
          bi = i;
        }
      });
      target = bi >= 0 ? { type: 'minion', side: 'player', index: bi } : { type: 'hero', side: 'player' };
    }
    const before = state.log.length;
    playCard(state, 'enemy', best, target);
    log.push(...state.log.slice(before));
    if (state.phase !== 'play') return log; // game over mid-turn
  }

  // 2. Attack with everything ready: guards first, then face.
  const attackers = state.enemy.board
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.ready);
  for (const { m, i } of attackers) {
    if (state.phase !== 'play') break;
    // Re-find the index: earlier trades may have shifted the board.
    const idx = state.enemy.board.indexOf(m);
    if (idx < 0) continue;
    const guardIdx = state.player.board.findIndex((x) => isGuard(CARD_BY_ID[x.id]));
    if (guardIdx >= 0) {
      attack(state, 'enemy', idx, { type: 'minion', side: 'player', index: guardIdx });
    } else {
      attack(state, 'enemy', idx, { type: 'hero', side: 'player' });
    }
  }
  return log;
}
