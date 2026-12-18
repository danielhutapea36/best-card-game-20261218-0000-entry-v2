// Canvas rendering: title screen, table, heroes, cards, HUD, win / loss.
// Everything is drawn in code — no image files. Card text is drawn large
// enough to read at 1280x720.

import { FACTIONS, LAYOUT, W, H } from './config.js';
import { CARD_BY_ID } from './cards.js';

const BG = '#17110c';
const PANEL = '#241a12';
const PANEL_LINE = '#4a3520';
const CREAM = '#f2e7d5';
const MUTED = '#b39a78';
const GREEN = '#7fc97f';

export function draw(ctx, state, ui) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx);
  if (state.phase === 'title') {
    drawTitle(ctx, state, ui);
    return;
  }
  drawTable(ctx, state, ui);
  if (state.phase === 'win') drawEnd(ctx, true, state);
  if (state.phase === 'loss') drawEnd(ctx, false, state);
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241812');
  g.addColorStop(0.55, BG);
  g.addColorStop(1, '#1c130c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Faint ember dots.
  ctx.fillStyle = 'rgba(232,161,60,0.10)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173 + 41) % W;
    const y = (i * 97 + 23) % H;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- title ----

function drawTitle(ctx, state, ui) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8a13c';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBER COURT', W / 2, 190);
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('A duel of cards against the Ash Duchess', W / 2, 238);

  // Four faction glyphs.
  const factions = Object.values(FACTIONS);
  factions.forEach((f, i) => {
    const x = W / 2 - 270 + i * 180;
    const y = 330;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(f.glyph, x, y + 14);
    ctx.fillStyle = CREAM;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(f.name, x, y + 78);
  });

  ctx.fillStyle = MUTED;
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Both heroes start at 30 life. Embers grow by one each turn.', W / 2, 470);
  ctx.fillText('Chain one faction for +1 attack. Guard the board. First hero to 0 loses.', W / 2, 498);

  // Begin button.
  const b = ui.beginButton;
  ctx.fillStyle = '#e8a13c';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#241505';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Begin the Duel  (Enter)', W / 2, b.y + 38);

  ctx.fillStyle = MUTED;
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Click a card to play it · click a ready creature, then a target, to attack · Enter ends your turn · M mutes', W / 2, 660);
}

// ---- table ----

function drawTable(ctx, state, ui) {
  // Enemy hero (top) and player hero (bottom).
  drawHero(ctx, state, 'enemy', LAYOUT.enemyHero.x, LAYOUT.enemyHero.y, 'ASH DUCHESS');
  drawHero(ctx, state, 'player', LAYOUT.playerHero.x, LAYOUT.playerHero.y, 'YOU');

  // Boards.
  drawBoard(ctx, state, 'enemy', LAYOUT.enemyBoardY);
  drawBoard(ctx, state, 'player', LAYOUT.playerBoardY);

  // Hands.
  drawHand(ctx, state, 'enemy', LAYOUT.enemyHandY, ui);
  drawHand(ctx, state, 'player', LAYOUT.playerHandY, ui);

  // Turn strip + end-turn button.
  const strip = ui.endTurnButton;
  const stripY = LAYOUT.turnStripY;
  ctx.fillStyle = state.active === 'player' ? '#2c4a2c' : '#4a2c2c';
  roundRect(ctx, 40, stripY, 300, 40, 8);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.active === 'player' ? 'Your turn — Turn ' + state.turn : 'The Duchess is thinking…', 56, stripY + 26);
  ctx.textAlign = 'center';
  if (state.active === 'player' && state.phase === 'play') {
    ctx.fillStyle = '#e8a13c';
    roundRect(ctx, strip.x, strip.y, strip.w, strip.h, 10);
    ctx.fill();
    ctx.fillStyle = '#241505';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('End Turn (Enter)', strip.x + strip.w / 2, strip.y + 27);
  }

  // Log (last 3 lines).
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '15px Georgia, serif';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => ctx.fillText(line, 380, stripY + 10 + i * 18));

  // Hint when a creature is selected.
  if (ui.selected !== null && ui.selected !== undefined) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Choose a target: an enemy creature or the Duchess', W / 2, 708);
  }
}

function drawHero(ctx, state, side, x, y, label) {
  const s = state[side];
  const w = 420;
  const h = 56;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(label, x - w / 2 + 16, y - 2);
  // Life as a big number on the second row, with a heart bar beside it.
  ctx.fillStyle = s.life <= 10 ? '#e5484d' : GREEN;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('♥ ' + s.life, x - w / 2 + 16, y + 22);
  // Life bar.
  const bw = 130;
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 100, y + 12, bw, 12);
  ctx.fillStyle = s.life <= 10 ? '#e5484d' : GREEN;
  ctx.fillRect(x - 100, y + 12, (bw * Math.max(0, s.life)) / 30, 12);
  // Ember pips, top-right of the panel; ember count bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8a13c';
  ctx.font = 'bold 18px Georgia, serif';
  const pips = '●'.repeat(Math.min(10, s.maxEmbers));
  ctx.fillText(pips, x + w / 2 - 14, y - 2);
  ctx.fillStyle = CREAM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(s.embers + ' / ' + s.maxEmbers + ' embers', x + w / 2 - 14, y + 22);
  ctx.textAlign = 'center';
}

function drawBoard(ctx, state, side, y) {
  const s = state[side];
  const n = s.board.length;
  const total = n * (LAYOUT.cardW + LAYOUT.cardGap) - LAYOUT.cardGap;
  let x = W / 2 - total / 2;
  s.board.forEach((m, i) => {
    const card = CARD_BY_ID[m.id];
    drawCreature(ctx, card, m, x, y, side, i, state);
    x += LAYOUT.cardW + LAYOUT.cardGap;
  });
  if (n === 0) {
    ctx.fillStyle = 'rgba(179,154,120,0.5)';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(side === 'enemy' ? 'The Duchess has no creatures yet' : 'Your board is empty — play a creature', W / 2, y + 60);
  }
}

function drawHand(ctx, state, side, y, ui) {
  const s = state[side];
  if (side === 'enemy') {
    // Card backs, face down, count shown.
    const n = s.hand.length;
    const total = n * 46;
    let x = W / 2 - total / 2;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = '#3a2418';
      roundRect(ctx, x, y, 38, 54, 6);
      ctx.fill();
      ctx.strokeStyle = '#e8a13c';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, 38, 54, 6);
      ctx.stroke();
      ctx.fillStyle = '#e8a13c';
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', x + 19, y + 35);
      x += 46;
    }
    ctx.fillStyle = MUTED;
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('Duchess hand: ' + n + ' cards · deck ' + s.deck.length, 1240, y + 30);
    ctx.textAlign = 'center';
    return;
  }
  const n = s.hand.length;
  const total = n * (LAYOUT.cardW + LAYOUT.cardGap) - LAYOUT.cardGap;
  let x = W / 2 - total / 2;
  s.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const lift = ui.hoverHand === i ? -14 : 0;
    const afford = s.embers >= card.cost && state.active === 'player' && state.phase === 'play';
    drawCardFace(ctx, card, null, x, y + lift, afford);
    x += LAYOUT.cardW + LAYOUT.cardGap;
  });
  ctx.fillStyle = MUTED;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Your hand: ' + n + ' cards · deck ' + s.deck.length + ' · fatigue ' + s.fatigue, W / 2, y + LAYOUT.cardH + 16);
}

function drawCardFace(ctx, card, minion, x, y, afford) {
  const f = FACTIONS[card.faction];
  const w = LAYOUT.cardW;
  const h = LAYOUT.cardH;
  ctx.fillStyle = afford === false ? '#2a2018' : '#f7ead2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  // Cost gem, top-left.
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.arc(x + 18, y + 18, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(card.cost), x + 18, y + 23);
  // Faction glyph, top-right.
  ctx.fillStyle = f.color;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(f.glyph, x + w - 20, y + 26);
  // Name on its own row, shrunk to fit the card.
  ctx.fillStyle = '#241505';
  ctx.textAlign = 'left';
  let size = 13;
  ctx.font = `bold ${size}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w - 16 && size > 9) {
    size -= 1;
    ctx.font = `bold ${size}px Georgia, serif`;
  }
  ctx.fillText(card.name, x + 8, y + 48);
  // Faction band.
  ctx.fillStyle = f.color;
  ctx.fillRect(x + 8, y + 54, w - 16, 3);
  // Art glyph, big and centred.
  ctx.fillStyle = f.dark;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.glyph, x + w / 2, y + 94);
  // Creature stats, or spell text over two lines.
  if (card.kind === 'creature') {
    const atk = minion ? minion.atk : card.atk;
    const hp = minion ? minion.hp : card.hp;
    ctx.fillStyle = '#241505';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(atk + '  /  ' + hp, x + w / 2, y + 114);
    if (card.text) {
      ctx.fillStyle = '#5a4020';
      let ts = 10;
      ctx.font = `italic ${ts}px Georgia, serif`;
      while (ctx.measureText(card.text).width > w - 8 && ts > 8) {
        ts -= 1;
        ctx.font = `italic ${ts}px Georgia, serif`;
      }
      ctx.fillText(card.text, x + w / 2, y + 126);
    }
  } else if (card.text) {
    ctx.fillStyle = '#5a4020';
    ctx.font = 'italic 11px Georgia, serif';
    wrapText(ctx, card.text, x + w / 2, y + 110, w - 14, 13);
  }
  ctx.textAlign = 'center';
}

function drawCreature(ctx, card, minion, x, y, side, index, state) {
  const selected = state.uiSelected === index && side === 'player';
  const canAct = side === 'player' && minion.ready && state.active === 'player' && state.phase === 'play';
  if (selected) {
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 4;
    roundRect(ctx, x - 4, y - 4, LAYOUT.cardW + 8, LAYOUT.cardH + 8, 12);
    ctx.stroke();
  } else if (canAct) {
    ctx.strokeStyle = 'rgba(127,201,127,0.8)';
    ctx.lineWidth = 2;
    roundRect(ctx, x - 2, y - 2, LAYOUT.cardW + 4, LAYOUT.cardH + 4, 11);
    ctx.stroke();
  }
  drawCardFace(ctx, card, minion, x, y, true);
  if (!minion.ready) {
    ctx.fillStyle = 'rgba(20,12,6,0.45)';
    roundRect(ctx, x, y, LAYOUT.cardW, LAYOUT.cardH, 10);
    ctx.fill();
    ctx.fillStyle = '#f2e7d5';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RESTING', x + LAYOUT.cardW / 2, y + LAYOUT.cardH / 2);
  }
}

// ---- end screens ----

function drawEnd(ctx, won, state) {
  ctx.fillStyle = 'rgba(10,6,3,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd98a' : '#e5484d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(won ? 'YOU WIN THE COURT!' : 'THE DUCHESS PREVAILS', W / 2, 300);
  ctx.fillStyle = CREAM;
  ctx.font = '24px Georgia, serif';
  ctx.fillText(
    won
      ? 'The Ash Duchess bows. The Ember Court is yours.'
      : 'Your hero falls to ash. The Duchess keeps the court.',
    W / 2,
    350,
  );
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`Final life — You ${Math.max(0, state.player.life)} · Duchess ${Math.max(0, state.enemy.life)} · ${state.turn} turns`, W / 2, 396);
  ctx.fillStyle = MUTED;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press Enter to play again', W / 2, 440);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh));
}
