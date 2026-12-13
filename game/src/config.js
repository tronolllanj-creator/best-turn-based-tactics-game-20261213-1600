export const CONFIG = {
  W: 1280, H: 480,
  cols: 12, rows: 9, tile: 46, // board tiles are 46px, 12x9 fills the left of 1280x480,
  boardX: 10, boardY: 56, sideX: 574,
};

export const PALETTE = {
  slate: "#1c2430",
  board: "#3d4a3a",
  forest: "#274d33",
  hill: "#8a744a",
  river: "#2a5a8c",
  vent: "#3a2a26",
  ember: "#ff7a2e",
  parchment: "#efe3c2",
  ink: "#2b2118",
  brass: "#c9962e",
  gold: "#ffd94d",
  blue: "#3a86c8",
  red: "#c83a3a",
  moveBlue: "rgba(58,134,200,0.45)",
  attackRed: "rgba(200,58,58,0.45)",
  abilityPurple: "rgba(154,95,192,0.45)",
  line: "rgba(255,255,255,0.06)",
};

export const TERRAIN = {
  ".": { name: "Plain",	  cost: 1, desc: "Open ground" },
  F: { name: "Forest",	cost: 2, desc: "Cover, -20 hit -2 dmg" },
  H: { name: "Hill",	cost: 2, desc: "High ground, +1 range +1 hit" },
  R: { name: "River",	cost: 3, desc: "Running water, slow" },
  V: { name: "Ember Vent", cost: 1, desc: "Burning rock, 3 dmg/turn" },
};

export const BUTTONS = {
  ability: { x: 910, y: 410, w: 168, h: 44 },
  endTurn: { x: 1092, y: 410, w: 168, h: 44 },
};
