// State and rules only: costs, chains, Kindle, Guard, combat, fatigue,
// win / loss. No drawing, no input, no sound — pure logic, unit-tested
// by the in-browser self-test (?selftest=1).

import { CARDS, CARD_BY_ID, isGuard, hasKindle, hasTidecall } from './cards.js';
import { buildDeck, drawCards } from './deck.js';
import { MAX_BOARD, MAX_EMBERS, START_EMBERS, START_HAND, START_LIFE } from './config.js';

export function newGame(seed, rng) {
  const state = {
    seed,
    turn: 1,
    phase: 'title', // title | play | win | loss
    active: 'player',
    lastFaction: { player: null, enemy: null },
    log: [],
    player: freshSide(rng),
    enemy: freshSide(rng),
  };
  drawCards(state, 'player', START_HAND);
  drawCards(state, 'enemy', START_HAND);
  state.player.embers = START_EMBERS;
  state.player.maxEmbers = START_EMBERS;
  state.enemy.embers = START_EMBERS;
  state.enemy.maxEmbers = START_EMBERS;
  return state;
}

function freshSide(rng) {
  return {
    life: START_LIFE,
    embers: 0,
    maxEmbers: 0,
    fatigue: 0,
    deck: buildDeck(rng),
    hand: [],
    board: [], // { id, atk, hp, maxHp, ready, justPlayed }
    name: '',
  };
}

export function opponent(side) {
  return side === 'player' ? 'enemy' : 'player';
}

export function winner(state) {
  if (state.player.life <= 0 && state.enemy.life <= 0) return 'draw';
  if (state.enemy.life <= 0) return 'player';
  if (state.player.life <= 0) return 'enemy';
  return null;
}

export function checkEnd(state) {
  const w = winner(state);
  if (w === 'player') state.phase = 'win';
  else if (w === 'enemy' || w === 'draw') state.phase = 'loss';
  return w;
}

// ---- playing cards ----

export function canPlay(state, side, handIndex) {
  const s = state[side];
  const card = CARD_BY_ID[s.hand[handIndex]];
  if (!card) return { ok: false, reason: 'no card' };
  if (state.active !== side || state.phase !== 'play') return { ok: false, reason: 'not your turn' };
  if (s.embers < card.cost) return { ok: false, reason: 'not enough embers' };
  if (card.kind === 'creature' && s.board.length >= MAX_BOARD) return { ok: false, reason: 'board full' };
  return { ok: true, card };
}

export function playCard(state, side, handIndex, target) {
  const check = canPlay(state, side, handIndex);
  if (!check.ok) return check;
  const card = check.card;
  const s = state[side];
  const foe = state[opponent(side)];
  s.hand.splice(handIndex, 1);
  s.embers -= card.cost;

  if (card.kind === 'creature') {
    // Chain: same faction as the last card you played gives +1 ATK.
    let atk = card.atk;
    if (state.lastFaction[side] === card.faction) {
      atk += 1;
      state.log.push(`Chain! ${card.name} gains +1 ATK.`);
    }
    state.lastFaction[side] = card.faction;
    const minion = { id: card.id, atk, hp: card.hp, maxHp: card.hp, ready: false, justPlayed: true };
    s.board.push(minion);
    if (hasKindle(card)) {
      for (const m of s.board) {
        if (CARD_BY_ID[m.id].faction === card.faction) m.atk += 1;
      }
      state.log.push(`Kindle: your ${card.faction} creatures gain +1 ATK.`);
    }
    if (hasTidecall(card)) {
      s.life = Math.min(START_LIFE, s.life + 3);
      state.log.push(`Tidecall: ${side} heals 3.`);
    }
    state.log.push(`${side} plays ${card.name} (${atk}/${card.hp}).`);
  } else {
    // Spells.
    state.lastFaction[side] = card.faction;
    applySpell(state, side, card, target);
  }
  checkEnd(state);
  return { ok: true, card };
}

function applySpell(state, side, card, target) {
  const s = state[side];
  const foe = state[opponent(side)];
  if (card.id === 'flare-bolt') {
    damageTarget(state, side, target ?? { type: 'hero', side: opponent(side) }, 3);
    state.log.push(`${side} casts Flare Bolt for 3.`);
  } else if (card.id === 'spring-rain') {
    s.life = Math.min(START_LIFE, s.life + 5);
    drawCards(state, side, 1);
    state.log.push(`${side} casts Spring Rain: heal 5, draw 1.`);
  } else if (card.id === 'root-snare') {
    damageTarget(state, side, target ?? { type: 'hero', side: opponent(side) }, 2);
    drawCards(state, side, 1);
    state.log.push(`${side} casts Root Snare for 2, draws 1.`);
  } else if (card.id === 'golden-hoard') {
    s.embers = Math.min(MAX_EMBERS, s.embers + 2);
    drawCards(state, side, 1);
    state.log.push(`${side} casts Golden Hoard: +2 embers, draw 1.`);
  }
}

function damageTarget(state, side, target, amount) {
  const foe = state[opponent(side)];
  if (target.type === 'hero') {
    state[target.side].life -= amount;
  } else {
    const m = state[target.side].board[target.index];
    if (m) {
      m.hp -= amount;
      if (m.hp <= 0) {
        state[target.side].board.splice(target.index, 1);
        state.log.push(`${CARD_BY_ID[m.id].name} falls.`);
      }
    }
  }
}

// ---- combat ----

export function canAttack(state, side, boardIndex, target) {
  const s = state[side];
  const m = s.board[boardIndex];
  if (!m) return { ok: false, reason: 'no creature' };
  if (state.active !== side || state.phase !== 'play') return { ok: false, reason: 'not your turn' };
  if (!m.ready) return { ok: false, reason: 'summoning sickness' };
  const foe = state[opponent(side)];
  if (target.type === 'hero') {
    const guard = foe.board.find((x) => isGuard(CARD_BY_ID[x.id]));
    if (guard) return { ok: false, reason: 'guard' };
  }
  return { ok: true, minion: m };
}

export function attack(state, side, boardIndex, target) {
  const check = canAttack(state, side, boardIndex, target);
  if (!check.ok) return check;
  const m = check.minion;
  const foe = state[opponent(side)];
  m.ready = false;
  if (target.type === 'hero') {
    foe.life -= m.atk;
    state.log.push(`${CARD_BY_ID[m.id].name} hits the ${target.side === 'enemy' ? 'Duchess' : 'hero'} for ${m.atk}.`);
  } else {
    const def = foe.board[target.index];
    if (!def) return { ok: false, reason: 'no target' };
    def.hp -= m.atk;
    m.hp -= def.atk;
    state.log.push(`${CARD_BY_ID[m.id].name} trades with ${CARD_BY_ID[def.id].name}.`);
    if (def.hp <= 0) {
      foe.board.splice(target.index, 1);
      state.log.push(`${CARD_BY_ID[def.id].name} falls.`);
    }
    if (m.hp <= 0) {
      state[side].board.splice(boardIndex, 1);
      state.log.push(`${CARD_BY_ID[m.id].name} falls.`);
    }
  }
  checkEnd(state);
  return { ok: true };
}

// ---- turns ----

export function startTurn(state, side) {
  const s = state[side];
  state.active = side;
  s.maxEmbers = Math.min(MAX_EMBERS, s.maxEmbers + 1);
  s.embers = s.maxEmbers;
  for (const m of s.board) {
    m.ready = true;
    m.justPlayed = false;
  }
  drawCards(state, side, 1);
  state.log.push(`${side} begins turn ${state.turn} with ${s.embers} embers.`);
  checkEnd(state);
}

export function endTurn(state) {
  if (state.phase !== 'play') return;
  const next = opponent(state.active);
  if (next === 'player') state.turn += 1;
  startTurn(state, next);
}

export function startDuel(state) {
  state.phase = 'play';
  state.active = 'player';
  state.log.push('The duel begins. You move first.');
}
