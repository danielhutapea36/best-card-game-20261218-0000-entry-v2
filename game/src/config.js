// Ember Court — every number the game plays by, plus the four factions.
// All balance lives here so a tweak never touches the rules.

export const W = 1280;
export const H = 720;

export const START_LIFE = 30;
export const START_HAND = 4;
export const START_EMBERS = 1;
export const MAX_EMBERS = 10;
export const MAX_HAND = 10;
export const MAX_BOARD = 7;
export const FATIGUE_START = 1;

export const FACTIONS = {
  flame: { name: 'Flame', glyph: '▲', color: '#e5484d', dark: '#8f1d22', light: '#ffb3a7' },
  tide: { name: 'Tide', glyph: '●', color: '#2f7fe0', dark: '#17457f', light: '#b3d4ff' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#3aa655', dark: '#1d5c2e', light: '#b5e6c3' },
  ember: { name: 'Ember', glyph: '★', color: '#e8a13c', dark: '#8a5a12', light: '#ffe1a8' },
};

export const FACTION_ORDER = ['flame', 'tide', 'thorn', 'ember'];

// Layout (logical 1280x720 canvas). Cards are 104x132 so the hero panels,
// both boards and both hands all fit without overlapping.
export const LAYOUT = {
  enemyHero: { x: 640, y: 46 },
  playerHero: { x: 640, y: 662 },
  enemyBoardY: 144,
  playerBoardY: 336,
  enemyHandY: 82,
  playerHandY: 478,
  cardW: 104,
  cardH: 132,
  turnStripY: 286,
  cardGap: 10,
};
