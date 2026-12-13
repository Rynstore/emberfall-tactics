// Emberfall Tactics — map, terrain and unit classes (all original).

export const COLS = 12, ROWS = 9, TILE = 76;

// . plain   F forest   H hill   ~ river   = bridge   S Ember Shrine
export const MAP = [
  "..FF...~~F..",
  ".F..HH.~~...",
  "....H..~~.F.",
  "..F....==...",
  ".H....F~~.S.",
  "....F..~~...",
  "..FF...==.F.",
  ".F..HH.~~...",
  ".....F.~~..F",
];

export const TERRAIN = {
  ".": { name: "Meadow", cost: 1, def: 0 },
  F: { name: "Emberwood", cost: 2, def: 2 },
  H: { name: "Hill", cost: 2, def: 2, rangeBonus: 1 },
  "~": { name: "Ember River", cost: Infinity, def: 0 },
  "=": { name: "Old Bridge", cost: 1, def: 0 },
  S: { name: "Ember Shrine", cost: 1, def: 1 },
};

// range: [min, max] Manhattan distance. ability: id used by engine/render.
export const CLASSES = {
  knight: { label: "Ember Knight", hp: 32, move: 4, dmg: 10, range: [1, 1], speed: 6,
            ability: "bash", abilityName: "Shield Bash", color: "#e86a2a", cloak: "#8f2f16", weapon: "sword" },
  archer: { label: "Gale Archer", hp: 21, move: 4, dmg: 8, range: [2, 3], speed: 9,
            ability: "volley", abilityName: "Piercing Volley", color: "#3fae6a", cloak: "#1d5c3a", weapon: "bow" },
  cleric: { label: "Tide Cleric", hp: 23, move: 4, dmg: 5, range: [1, 2], speed: 7,
            ability: "mend", abilityName: "Mend", color: "#4aa3d8", cloak: "#1e4d73", weapon: "staff" },
  warden: { label: "Stone Warden", hp: 40, move: 3, dmg: 8, range: [1, 1], speed: 4,
            ability: "slam", abilityName: "Earth Slam", color: "#b08a4f", cloak: "#5c4423", weapon: "hammer" },
  raider: { label: "Ash Raider", hp: 20, move: 4, dmg: 7, range: [1, 1], speed: 6,
            color: "#c23b2e", cloak: "#4a1512", weapon: "axe" },
  cinder: { label: "Cinder Archer", hp: 16, move: 4, dmg: 6, range: [2, 3], speed: 8,
            color: "#e08a3c", cloak: "#5c2e10", weapon: "bow" },
  brute: { label: "Ash Brute", hp: 36, move: 3, dmg: 11, range: [1, 1], speed: 3,
           color: "#93355e", cloak: "#3d1230", weapon: "club" },
  hexer: { label: "Cinder Hexer", hp: 17, move: 4, dmg: 8, range: [1, 2], speed: 7,
           color: "#8a5fd6", cloak: "#35205e", weapon: "staff" },
  ashlord: { label: "Varg, the Ashlord", hp: 44, move: 4, dmg: 12, range: [1, 1], speed: 5,
             color: "#ffcf4d", cloak: "#571f08", weapon: "sword" },
};

export const HEROES = [
  { name: "Kael", cls: "knight", x: 2, y: 4 },
  { name: "Sora", cls: "archer", x: 1, y: 2 },
  { name: "Mira", cls: "cleric", x: 1, y: 6 },
  { name: "Bram", cls: "warden", x: 2, y: 5 },
];

export const WAVES = [
  [ // wave 1 — across the river, pushing for the bridges
    { name: "Raider", cls: "raider", x: 10, y: 3 },
    { name: "Raider", cls: "raider", x: 10, y: 6 },
    { name: "Cinder", cls: "cinder", x: 11, y: 4 },
    { name: "Hexer", cls: "hexer", x: 11, y: 2 },
    { name: "Brute", cls: "brute", x: 11, y: 7 },
  ],
  [ // wave 2 — the Ashlord himself
    { name: "Raider", cls: "raider", x: 10, y: 1 },
    { name: "Raider", cls: "raider", x: 10, y: 7 },
    { name: "Cinder", cls: "cinder", x: 11, y: 3 },
    { name: "Hexer", cls: "hexer", x: 11, y: 5 },
    { name: "Brute", cls: "brute", x: 10, y: 4 },
    { name: "Varg", cls: "ashlord", x: 11, y: 4 },
  ],
];
