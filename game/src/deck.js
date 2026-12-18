// Deck building and drawing. Each side gets two copies of every card
// (32 cards), shuffled with the seeded RNG.

import { CARDS } from './cards.js';
import { shuffle } from './rng.js';

export function buildDeck(rng) {
  const two = [];
  for (const c of CARDS) two.push(c.id, c.id);
  return shuffle(rng, two);
}

export function drawCards(state, side, n) {
  const s = state[side];
  for (let i = 0; i < n; i++) {
    if (s.deck.length === 0) {
      // Empty deck: rising fatigue damage, no card drawn.
      s.fatigue += 1;
      s.life -= s.fatigue;
      state.log.push(`${side} takes ${s.fatigue} fatigue damage.`);
      continue;
    }
    if (s.hand.length >= 10) {
      // Hand full: the drawn card is burned.
      s.deck.pop();
      state.log.push(`${side} burns a card (hand full).`);
      continue;
    }
    s.hand.push(s.deck.pop());
  }
}
