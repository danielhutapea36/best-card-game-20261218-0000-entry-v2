// The 16-card catalogue: 12 creatures, 4 spells.
// Every card is an original Ember Court design — no borrowed names.
//
// Keywords:
//   Kindle — your creatures of this faction gain +1 ATK (battlecry on play).
//   Guard  — foes must strike this creature before your hero or others.
//   Tidecall — heal your hero 3 when this creature enters play.

export const CARDS = [
  // Flame — hits hard.
  { id: 'cinder-imp', name: 'Cinder Imp', faction: 'flame', kind: 'creature', cost: 1, atk: 2, hp: 1, text: '' },
  { id: 'ember-fox', name: 'Ember Fox', faction: 'flame', kind: 'creature', cost: 2, atk: 3, hp: 2, text: '' },
  { id: 'flame-herald', name: 'Flame Herald', faction: 'flame', kind: 'creature', cost: 3, atk: 3, hp: 3, text: 'Kindle: Flame +1 ATK' },
  { id: 'pyre-drake', name: 'Pyre Drake', faction: 'flame', kind: 'creature', cost: 5, atk: 6, hp: 5, text: '' },
  // Tide — heals and draws.
  { id: 'brook-sprite', name: 'Brook Sprite', faction: 'tide', kind: 'creature', cost: 1, atk: 1, hp: 2, text: 'Tidecall: heal 3' },
  { id: 'river-otter', name: 'River Otter', faction: 'tide', kind: 'creature', cost: 2, atk: 2, hp: 3, text: '' },
  { id: 'tide-singer', name: 'Tide Singer', faction: 'tide', kind: 'creature', cost: 3, atk: 2, hp: 4, text: 'Tidecall: heal 3' },
  { id: 'deep-whale', name: 'Deep Whale', faction: 'tide', kind: 'creature', cost: 6, atk: 5, hp: 8, text: 'Tidecall: heal 3' },
  // Thorn — guards.
  { id: 'bramble-sprout', name: 'Bramble Sprout', faction: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 3, text: 'Guard' },
  { id: 'thorn-warden', name: 'Thorn Warden', faction: 'thorn', kind: 'creature', cost: 2, atk: 2, hp: 4, text: 'Guard' },
  { id: 'root-giant', name: 'Root Giant', faction: 'thorn', kind: 'creature', cost: 4, atk: 4, hp: 6, text: 'Guard' },
  // Ember — grows rich.
  { id: 'coin-moth', name: 'Coin Moth', faction: 'ember', kind: 'creature', cost: 2, atk: 2, hp: 2, text: '' },
  // Spells.
  { id: 'flare-bolt', name: 'Flare Bolt', faction: 'flame', kind: 'spell', cost: 2, text: 'Deal 3 damage to any target.' },
  { id: 'spring-rain', name: 'Spring Rain', faction: 'tide', kind: 'spell', cost: 2, text: 'Heal your hero 5. Draw a card.' },
  { id: 'root-snare', name: 'Root Snare', faction: 'thorn', kind: 'spell', cost: 2, text: 'Deal 2 damage. Draw a card.' },
  { id: 'golden-hoard', name: 'Golden Hoard', faction: 'ember', kind: 'spell', cost: 3, text: 'Gain 2 embers. Draw a card.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function isGuard(card) {
  return card.kind === 'creature' && /Guard/.test(card.text);
}

export function hasKindle(card) {
  return /Kindle/.test(card.text);
}

export function hasTidecall(card) {
  return /Tidecall/.test(card.text);
}
