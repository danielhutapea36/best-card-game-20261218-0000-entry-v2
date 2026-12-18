// Deterministic screenshot scenes, built through the real rules.
// ?shot=title|play|win|loss&seed=N — a fixed clock, settled positions,
// no Math.random anywhere in the path.

import { makeRng } from './rng.js';
import { CARD_BY_ID } from './cards.js';
import { attack, endTurn, newGame, playCard, startDuel } from './state.js';
import { takeEnemyTurn } from './ai.js';

// A simple scripted player: play the first affordable creature, then
// attack face with everything ready. Used to drive real games forward.
export function scriptedPlayerTurn(state) {
  for (;;) {
    let idx = -1;
    for (let i = 0; i < state.player.hand.length; i++) {
      const c = CARD_BY_ID[state.player.hand[i]];
      if (c.kind === 'creature' && state.player.embers >= c.cost && state.player.board.length < 7) {
        idx = i;
        break;
      }
    }
    if (idx < 0) break;
    playCard(state, 'player', idx, null);
    if (state.phase !== 'play') return;
  }
  const ready = state.player.board.map((m, i) => ({ m, i })).filter(({ m }) => m.ready);
  for (const { m, i } of ready) {
    if (state.phase !== 'play') return;
    const idx = state.player.board.indexOf(m);
    if (idx < 0) continue;
    const guardIdx = state.enemy.board.findIndex((x) => /Guard/.test(CARD_BY_ID[x.id].text));
    if (guardIdx >= 0) attack(state, 'player', idx, { type: 'minion', side: 'enemy', index: guardIdx });
    else attack(state, 'player', idx, { type: 'hero', side: 'enemy' });
  }
}

function playRounds(state, rounds) {
  for (let r = 0; r < rounds; r++) {
    if (state.phase !== 'play') return;
    scriptedPlayerTurn(state);
    if (state.phase !== 'play') return;
    endTurn(state); // enemy turn starts
    takeEnemyTurn(state);
    if (state.phase !== 'play') return;
    endTurn(state); // back to player
  }
}

export function buildShot(kind, seed) {
  const rng = makeRng(seed);
  const state = newGame(seed, rng);
  if (kind === 'title') return state;

  startDuel(state);
  if (kind === 'play') {
    playRounds(state, 3);
    // Make sure the mid-game shot shows both boards and both hands.
    if (state.phase === 'play' && state.player.board.length === 0) {
      state.player.hand.unshift('thorn-warden');
      state.player.embers = 10;
      playCard(state, 'player', 0, null);
    }
    return state;
  }
  if (kind === 'win') {
    playRounds(state, 2);
    if (state.phase !== 'play') return state;
    state.enemy.life = 3;
    state.player.hand = ['flare-bolt'];
    state.player.embers = 5;
    playCard(state, 'player', 0, { type: 'hero', side: 'enemy' });
    return state;
  }
  // loss
  playRounds(state, 2);
  if (state.phase !== 'play') return state;
  state.player.life = 1;
  // The Duchess lands the final blow with a ready creature.
  if (state.enemy.board.length === 0) {
    state.enemy.board.push({ id: 'cinder-imp', atk: 2, hp: 1, maxHp: 1, ready: true, justPlayed: false });
  }
  const idx = state.enemy.board.findIndex((m) => m.ready);
  if (idx >= 0) {
    const saved = state.active;
    state.active = 'enemy';
    attack(state, 'enemy', idx, { type: 'hero', side: 'player' });
    state.active = saved;
  } else {
    state.player.life = 0;
    state.phase = 'loss';
  }
  return state;
}
