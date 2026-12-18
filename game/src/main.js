// Ember Court — boot, 60 Hz loop, events, and a 17-check self-test.
// ?seed=N sets the game seed. ?shot=title|play|win|loss renders a fixed
// scene. ?selftest=1&seed=N runs the checks and prints SELFTEST n/17.

import { H, LAYOUT, W } from './config.js';
import { makeRng } from './rng.js';
import { CARD_BY_ID } from './cards.js';
import { attack, canPlay, endTurn, newGame, playCard, startDuel, winner } from './state.js';
import { takeEnemyTurn } from './ai.js';
import { draw } from './render.js';
import { handleClick, handleKey, makeUi } from './input.js';
import { sfx, setMuted } from './audio.js';
import { buildShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state;
let ui = makeUi();
let enemyThinking = false;

function freshState() {
  if (params.get('shot')) {
    state = buildShot(params.get('shot'), seed);
  } else {
    state = newGame(seed, makeRng(seed));
  }
  state.uiSelected = null;
  ui = makeUi();
  enemyThinking = false;
}

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = W * scale + 'px';
  canvas.style.height = H * scale + 'px';
}

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}

function announce() {
  const w = winner(state);
  statusEl.textContent =
    state.phase === 'title'
      ? 'Ember Court title screen. Press Enter to begin the duel.'
      : state.phase === 'win'
        ? 'You win the court.'
        : state.phase === 'loss'
          ? 'The Duchess prevails.'
          : `Turn ${state.turn}. Your life ${state.player.life}, Duchess life ${state.enemy.life}. Your embers ${state.player.embers}.`;
}

function onEvent(kind) {
  if (kind === 'begin') {
    startDuel(state);
    sfx.play();
  } else if (kind === 'restart') {
    freshState();
    startDuel(state);
  } else if (kind === 'endturn') {
    if (state.phase !== 'play' || state.active !== 'player') return;
    endTurn(state);
    runEnemyTurn();
  } else if (kind === 'play' || kind === 'spell') {
    sfx.play();
    maybeEnd();
  } else if (kind === 'attack') {
    sfx.attack();
    maybeEnd();
  } else if (kind === 'denied' || kind === 'blocked') {
    sfx.denied();
  } else if (kind === 'select' || kind === 'targeting') {
    sfx.play();
  }
  announce();
}

function maybeEnd() {
  if (state.phase === 'win') sfx.win();
  if (state.phase === 'loss') sfx.loss();
}

function runEnemyTurn() {
  if (state.phase !== 'play' || state.active !== 'enemy' || enemyThinking) return;
  enemyThinking = true;
  setTimeout(() => {
    takeEnemyTurn(state);
    enemyThinking = false;
    maybeEnd();
    if (state.phase === 'play') endTurn(state);
    announce();
  }, 500);
}

canvas.addEventListener('click', (e) => {
  const p = toLogical(e);
  // Keep render's selection highlight in sync with input's selection.
  const before = ui.selected;
  handleClick(state, ui, p.x, p.y, onEvent);
  state.uiSelected = ui.selected;
  if (ui.selected !== before) announce();
});
canvas.addEventListener('mousemove', (e) => {
  const p = toLogical(e);
  ui.hoverHand = -1;
  if (state.phase === 'play') {
    const n = state.player.hand.length;
    const total = n * (LAYOUT.cardW + LAYOUT.cardGap) - LAYOUT.cardGap;
    let x = 640 - total / 2;
    state.player.hand.forEach((id, i) => {
      if (p.x >= x && p.x <= x + LAYOUT.cardW && p.y >= LAYOUT.playerHandY && p.y <= LAYOUT.playerHandY + LAYOUT.cardH) ui.hoverHand = i;
      x += LAYOUT.cardW + LAYOUT.cardGap;
    });
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'm' || e.key === 'M') {
    handleKey(state, ui, e.key, (kind) => {
      if (kind === 'begin' || kind === 'restart' || kind === 'endturn') onEvent(kind);
      if (kind === 'begin') state.uiSelected = null;
    });
    if (e.key === 'm' || e.key === 'M') setMuted(ui.muted);
    state.uiSelected = ui.selected;
  }
});
window.addEventListener('resize', resize);

function loop() {
  draw(ctx, state, ui);
  requestAnimationFrame(loop);
}

// ---- self-test: 17 checks over the real rules ----

export function runSelfTest() {
  const results = [];
  const check = (name, fn) => {
    try {
      const ok = fn();
      results.push([name, ok === true]);
      if (ok !== true) console.error('SELFTEST FAIL:', name);
    } catch (err) {
      results.push([name, false]);
      console.error('SELFTEST FAIL:', name, err);
    }
  };
  const mk = (s) => newGame(s, makeRng(s));

  check('title boot', () => {
    const st = mk(7);
    return st.phase === 'title';
  });
  check('hands of 4', () => {
    const st = mk(7);
    return st.player.hand.length === 4 && st.enemy.hand.length === 4;
  });
  check('life and embers', () => {
    const st = mk(7);
    return st.player.life === 30 && st.enemy.life === 30 && st.player.embers === 1 && st.player.maxEmbers === 1;
  });
  check('play a creature', () => {
    const st = mk(7);
    startDuel(st);
    st.player.hand = ['cinder-imp'];
    st.player.embers = 5;
    const r = playCard(st, 'player', 0, null);
    return r.ok && st.player.board.length === 1 && st.player.hand.length === 0;
  });
  check('summoning sickness', () => {
    const st = mk(7);
    startDuel(st);
    st.player.hand = ['cinder-imp'];
    st.player.embers = 5;
    playCard(st, 'player', 0, null);
    return st.player.board[0].ready === false;
  });
  check('chain +1 ATK', () => {
    const st = mk(7);
    startDuel(st);
    st.player.hand = ['cinder-imp', 'ember-fox'];
    st.player.embers = 10;
    playCard(st, 'player', 0, null);
    playCard(st, 'player', 0, null);
    return st.player.board[1].atk === 4; // 3 base + 1 chain
  });
  check('enemy turn returns', () => {
    const st = mk(7);
    startDuel(st);
    endTurn(st);
    takeEnemyTurn(st);
    endTurn(st);
    return st.active === 'player' && st.phase === 'play' && st.turn === 2;
  });
  check('attack the hero', () => {
    const st = mk(7);
    startDuel(st);
    st.player.board = [{ id: 'ember-fox', atk: 3, hp: 2, maxHp: 2, ready: true, justPlayed: false }];
    const r = attack(st, 'player', 0, { type: 'hero', side: 'enemy' });
    return r.ok && st.enemy.life === 27;
  });
  check('Guard blocks face attacks', () => {
    const st = mk(7);
    startDuel(st);
    st.enemy.board = [{ id: 'thorn-warden', atk: 2, hp: 4, maxHp: 4, ready: false, justPlayed: true }];
    st.player.board = [{ id: 'ember-fox', atk: 3, hp: 2, maxHp: 2, ready: true, justPlayed: false }];
    const r = attack(st, 'player', 0, { type: 'hero', side: 'enemy' });
    return r.ok === false && r.reason === 'guard' && st.enemy.life === 30;
  });
  check('Flare Bolt deals 3', () => {
    const st = mk(7);
    startDuel(st);
    st.player.hand = ['flare-bolt'];
    st.player.embers = 5;
    playCard(st, 'player', 0, { type: 'hero', side: 'enemy' });
    return st.enemy.life === 27;
  });
  check('Spring Rain heals 5', () => {
    const st = mk(7);
    startDuel(st);
    st.player.life = 20;
    st.player.hand = ['spring-rain'];
    st.player.embers = 5;
    playCard(st, 'player', 0, null);
    return st.player.life === 25;
  });
  check('lethal bolt wins', () => {
    const st = mk(7);
    startDuel(st);
    st.enemy.life = 3;
    st.player.hand = ['flare-bolt'];
    st.player.embers = 5;
    playCard(st, 'player', 0, { type: 'hero', side: 'enemy' });
    return st.phase === 'win' && winner(st) === 'player';
  });
  check('zero life loses', () => {
    const st = mk(7);
    startDuel(st);
    st.player.life = 1;
    st.enemy.board = [{ id: 'cinder-imp', atk: 2, hp: 1, maxHp: 1, ready: true, justPlayed: false }];
    st.active = 'enemy';
    attack(st, 'enemy', 0, { type: 'hero', side: 'player' });
    return st.phase === 'loss' && winner(st) === 'enemy';
  });
  check('fatigue on empty deck', () => {
    const st = mk(7);
    startDuel(st);
    st.player.deck = [];
    st.player.life = 30;
    endTurn(st);
    takeEnemyTurn(st);
    endTurn(st); // back to player: draws from an empty deck
    return st.player.fatigue === 1 && st.player.life === 29;
  });
  check('Tidecall heals 3', () => {
    const st = mk(7);
    startDuel(st);
    st.player.life = 20;
    st.player.hand = ['brook-sprite'];
    st.player.embers = 5;
    playCard(st, 'player', 0, null);
    return st.player.life === 23;
  });
  check('Kindle buffs faction', () => {
    const st = mk(7);
    startDuel(st);
    st.player.board = [{ id: 'cinder-imp', atk: 2, hp: 1, maxHp: 1, ready: true, justPlayed: false }];
    st.player.hand = ['flame-herald'];
    st.player.embers = 10;
    playCard(st, 'player', 0, null);
    return st.player.board[0].atk === 3 && st.player.board[1].atk === 4;
  });
  check('all four screenshot states build', () => {
    for (const kind of ['title', 'play', 'win', 'loss']) {
      const shot = buildShot(kind, 7);
      if (!shot || !shot.player || !shot.enemy) return false;
    }
    return true;
  });

  const passed = results.filter(([, ok]) => ok).length;
  console.log(`SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`);
  window.__selftest = { passed, total: results.length, results };
  return passed === results.length;
}

freshState();
resize();
announce();
if (params.get('selftest') === '1') {
  runSelfTest();
}
loop();
