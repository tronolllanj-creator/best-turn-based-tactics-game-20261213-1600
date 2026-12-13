// units.js — class table, three campaign maps, unit factory.
export const CLASSES = {
  knight:     { hp: 34, move: 4, range: 1, atk: 11, def: 4, hit: 90, spd: 7, ability: 'Charge',     cd: 3, label: 'Knight',     icon: 'K', color: '#3d6e9e', color2: '#7fb2e6' },
  archer:     { hp: 24, move: 4, range: 3, atk: 9,  def: 1, hit: 85, spd: 9, ability: 'Volley',     cd: 3, label: 'Archer',     icon: 'A', color: '#2e5d4b', color2: '#6cc0a0' },
  pyromancer: { hp: 22, move: 4, range: 2, atk: 12, def: 0, hit: 85, spd: 6, ability: 'Ember Nova', cd: 3, label: 'Pyromancer', icon: 'P', color: '#8a3324', color2: '#ff8a3d' },
  cleric:     { hp: 26, move: 4, range: 2, atk: 7,  def: 2, hit: 90, spd: 8, ability: 'Mend',       cd: 2, label: 'Cleric',     icon: 'C', color: '#6b5b9e', color2: '#bfa8ff' },
  wraith:     { hp: 20, move: 5, range: 1, atk: 9,  def: 1, hit: 80, spd: 8, ability: 'None',       cd: 0, label: 'Ash Wraith', icon: 'W', color: '#4a4452', color2: '#9e93b3' },
  brute:      { hp: 38, move: 3, range: 1, atk: 13, def: 3, hit: 75, spd: 4, ability: 'None',       cd: 0, label: 'Ash Brute',  icon: 'B', color: '#5b2e2e', color2: '#b05a4a' },
  hexer:      { hp: 18, move: 4, range: 3, atk: 10, def: 0, hit: 80, spd: 7, ability: 'None',       cd: 0, label: 'Cinder Hexer',icon: 'X', color: '#3a2b4a', color2: '#a06bd0' },
};

export const MAPS = [
  {
    name: 'Emberfall Standard',
    objective: 'Defeat all 7 ash wraiths',
    terrain: [
      '....FF....FF',
      '....FF....FF',
      '...FF..VV..F',
      '...FF..RR..F',
      'HHHHH...RR..',
      'HHHHH...RR..',
      'HHHHH...RR..',
      'HHHHH...RR..',
      '....F..FFFFFF',
    ],
    players: [
      ['knight', 0, 2, 'Kael Thorn, standard-bearer'],
      ['knight', 0, 4, 'Bram Holt'],
      ['archer', 1, 3, 'Sera Quill'],
      ['pyromancer', 1, 5, 'Mira Ashveil'],
      ['cleric', 0, 6, 'Noor Lantern'],
    ],
    enemies: [
      ['wraith', 8, 1, 'Ash Wraith I'],
      ['wraith', 8, 6, 'Ash Wraith II'],
      ['brute', 9, 4, 'Ash Brute I'],
      ['wraith', 9, 2, 'Ash Wraith III'],
      ['hexer', 11, 7, 'Cinder Hexer I'],
      ['wraith', 10, 5, 'Ash Wraith IV'],
      ['wraith', 11, 3, 'Ash Wraith V'],
    ],
  },
  {
    name: 'Cinder Ford',
    objective: 'Defeat all 8 ash wraiths',
    terrain: [
      '...F.RR...FF',
      '...F.RR...FF',
      '..FF.RR..VV.',
      '..FF.RR.....',
      '.HH.RR......',
      '.HH.RR......',
      '.HH.RR...VV.',
      '.HH.RR..FF..',
      '..FF.RR..F..',
    ],
    players: [
      ['knight', 0, 2, 'Kael Thorn'],
      ['knight', 0, 5, 'Bram Holt'],
      ['archer', 1, 3, 'Sera Quill'],
      ['pyromancer', 1, 6, 'Mira Ashveil'],
      ['cleric', 0, 4, 'Noor Lantern'],
    ],
    enemies: [
      ['wraith', 8, 0, 'Ash Wraith I'],
      ['wraith', 8, 4, 'Ash Wraith II'],
      ['brute', 9, 2, 'Ash Brute I'],
      ['wraith', 9, 6, 'Ash Wraith III'], // class key must exist in CLASSES
      ['wraith', 10, 1, 'Ash Wraith IV'],
      ['wraith', 10, 7, 'Ash Wraith V'],
      ['hexer', 11, 3, 'Cinder Hexer I'],
      ['wraith', 11, 5, 'Ash Wraith VI'],
    ],
  },
  {
    name: 'The Ashen Crown',
    objective: 'Defeat all 8 fallen',
    terrain: [
      '....FF....FF',
      '....FF....FF',
      '.H..VVVV..H.',
      '.H..VVVV..H.',
      '.HH.VVVV.HH.',
      '.HH.VVVV.HH.',
      '.H..VVVV..H.',
      '.H..........',
      '....FF....FF',
    ],
    players: [
      ['knight', 0, 1, 'Kael Thorn'],
      ['knight', 0, 4, 'Bram Holt'],
      ['archer', 1, 2, 'Sera Quill'],
      ['pyromancer', 1, 6, 'Mira Ashveil'],
      ['cleric', 0, 7, 'Noor Lantern'],
    ],
    enemies: [
      ['wraith', 8, 0, 'Ash Wraith I'],
      ['wraith', 8, 4, 'Ash Wraith II'],
      ['wraith', 9, 2, 'Ash Wraith III'],
      ['wraith', 9, 6, 'Ash Wraith IV'],
      ['brute', 10, 1, 'Ash Brute I'],
      ['brute', 10, 7, 'Ash Brute II'],
      ['hexer', 11, 3, 'Cinder Hexer I'],
      ['hexer', 11, 5, 'Cinder Hexer II'],
    ],
  },
];

// Build the living unit list for a map in the canonical STATE SHAPE.
export function makeUnits(mapIndex) {
  const m = MAPS[mapIndex];
  const units = [];
  let id = 1;
  for (const [cls, x, y, name] of m.players) {
    const c = CLASSES[cls];
    units.push({
      id: id++, name, cls, label: c.label, side: 'player',
      x, y, hp: c.hp, maxHp: c.hp,
      move: c.move, range: c.range, atk: c.atk, def: c.def,
      hit: c.hit, spd: c.spd, ability: c.ability,
      cd: 0, cdMax: c.cd, acted: false, alive: true,
      color: c.color, color2: c.color2, icon: c.icon,
    });
  }
  for (const [cls, x, y, name] of m.enemies) {
    const c = CLASSES[cls];
    units.push({
      id: id++, name, cls, label: c.label, side: 'enemy',
      x, y, hp: c.hp, maxHp: c.hp,
      move: c.move, range: c.range, atk: c.atk, def: c.def,
      hit: c.hit, spd: c.spd, ability: c.ability,
      cd: 0, cdMax: c.cd, acted: false, alive: true,
      color: c.color, color2: c.color2, icon: c.icon,
    });
  }
  return units;
}