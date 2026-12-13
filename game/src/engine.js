// Emberfall Tactics — rules engine: turns, movement, combat, abilities, enemy AI.
import { COLS, ROWS, MAP, TERRAIN, CLASSES, HEROES, WAVES } from "./config.js";

export const G = {
  units: [], round: 1, wave: 1, difficulty: "normal",
  queue: [], qIndex: -1, activeId: null,
  mode: "title", // title | move | attack | ability | busy | over
  moved: false, acted: false,
  cursor: { x: 2, y: 4 }, hover: null,
  log: [], floaters: [], flashes: [],
  stats: { kills: 0, damage: 0, heroesLost: 0 },
  result: null, banner: null, shake: 0,
};
let nextId = 1;
export const hooks = { onChange() {}, onBanner() {}, onEnd() {}, sfx() {} };

export const key = (x, y) => x + "," + y;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const tileChar = (x, y) => MAP[y][x];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const unitAt = (x, y) => G.units.find(u => u.alive && u.x === x && u.y === y);
export const active = () => G.units.find(u => u.id === G.activeId) || null;
export const heroes = () => G.units.filter(u => u.team === "hero");
export const foes = () => G.units.filter(u => u.team === "foe");

function makeUnit(spec, team) {
  const c = CLASSES[spec.cls];
  const hard = team === "foe" && G.difficulty === "hard";
  const hp = Math.round(c.hp * (hard ? 1.25 : 1));
  return {
    id: nextId++, name: spec.name, cls: spec.cls, team, x: spec.x, y: spec.y,
    px: spec.x, py: spec.y, slide: [], hp, maxHp: hp,
    move: c.move, dmg: c.dmg + (hard ? 2 : 0), range: c.range, speed: c.speed,
    ability: c.ability || null, abilityName: c.abilityName || null,
    label: c.label, color: c.color, cloak: c.cloak, weapon: c.weapon,
    alive: true, done: false, flash: 0, guard: false,
  };
}

export function log(msg) { G.log.unshift(msg); G.log = G.log.slice(0, 7); }

export function newGame(difficulty) {
  G.difficulty = difficulty; G.round = 1; G.wave = 1; G.result = null;
  G.stats = { kills: 0, damage: 0, heroesLost: 0 }; G.log = []; G.floaters = [];
  G.units = HEROES.map(h => makeUnit(h, "hero"));
  spawnWave(1);
  log("The Ash Horde crosses the Ember River. Hold the ford!");
  startRound();
}

export function spawnWave(n) {
  for (const s of WAVES[n - 1]) G.units.push(makeUnit(s, "foe"));
}

function startRound() {
  const alive = G.units.filter(u => u.alive);
  alive.forEach(u => u.done = false);
  G.queue = alive.sort((a, b) =>
    b.speed - a.speed || (a.team === b.team ? a.id - b.id : a.team === "hero" ? -1 : 1)).map(u => u.id);
  G.qIndex = -1;
  advance();
}

export function advance() {
  if (G.result) return;
  G.qIndex++;
  while (G.qIndex < G.queue.length) {
    const u = G.units.find(v => v.id === G.queue[G.qIndex]);
    if (u && u.alive) { beginTurn(u); return; }
    G.qIndex++;
  }
  G.round++;
  log(`— Round ${G.round} —`);
  startRound();
}

function beginTurn(u) {
  G.activeId = u.id; G.moved = false; G.acted = false; u.guard = false;
  G.cursor = { x: u.x, y: u.y };
  if (u.team === "hero") {
    G.mode = "move";
    log(`${u.name} (${u.label}) — your move.`);
    hooks.onChange();
  } else {
    G.mode = "busy";
    hooks.onChange();
    setTimeout(() => { if (!G.result && active() === u) aiTurn(u); }, 520);
  }
}

function endUnitTurn(u) {
  u.done = true;
  hooks.onChange();
  setTimeout(() => { if (!G.result) advance(); }, u.team === "foe" ? 430 : 120);
}

// ---- movement -------------------------------------------------------------
// Dijkstra over terrain costs; cannot pass through foes, may pass allies,
// may only stop on a free tile.
export function reachable(u) {
  const best = new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, path: [{ x: u.x, y: u.y }] }]]);
  const frontier = [best.get(key(u.x, u.y))];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inGrid(x, y)) continue;
      const t = terrainAt(x, y);
      if (!isFinite(t.cost)) continue;
      const occ = unitAt(x, y);
      if (occ && occ.team !== u.team) continue;
      const cost = cur.cost + t.cost;
      if (cost > u.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x, y, cost, path: [...cur.path, { x, y }] };
        best.set(k, node); frontier.push(node);
      }
    }
  }
  for (const [k, n] of best) {
    const occ = unitAt(n.x, n.y);
    if (occ && occ !== u) best.delete(k);
  }
  return best;
}

export function rangeOf(u, x = u.x, y = u.y) {
  const bonus = (u.weapon === "bow" && terrainAt(x, y).rangeBonus) ? 1 : 0;
  return [u.range[0], u.range[1] + bonus];
}
export const inRange = (u, tx, ty, x = u.x, y = u.y) => {
  const [lo, hi] = rangeOf(u, x, y), d = Math.abs(tx - x) + Math.abs(ty - y);
  return d >= lo && d <= hi;
};
export const attackTargets = u =>
  G.units.filter(v => v.alive && v.team !== u.team && inRange(u, v.x, v.y));

// ---- combat ---------------------------------------------------------------
export function damageCalc(att, def, base = att.dmg) {
  const raw = Math.max(1, base - terrainAt(def.x, def.y).def);
  return def.guard ? Math.max(1, Math.ceil(raw / 2)) : raw;
}

export function endTurn(u) { G.mode = 'busy'; endUnitTurn(u); }

export function waitTurn(u) {
  u.guard = true;
  log(`${u.name} waits and guards (half damage until next turn).`);
  hooks.sfx("select");
  G.mode = "busy";
  endUnitTurn(u);
}
export function counterCalc(att, def) {
  if (def.hp - damageCalc(att, def) <= 0) return 0;
  return inRange(def, att.x, att.y) ? damageCalc(def, att) : 0;
}

function floater(u, text, color) {
  G.floaters.push({ x: u.x, y: u.y, text, color, t: 0 });
}
function hurt(u, amount, source) {
  u.hp -= amount; u.flash = 1;
  floater(u, "-" + amount, u.team === "hero" ? "#ff9a7a" : "#ffd98a");
  if (source && source.team === "hero") G.stats.damage += amount;
  if (u.hp <= 0 && u.alive) {
    u.alive = false; u.hp = 0;
    floater(u, "✕", "#ffffff");
    log(`${u.name} falls!`);
    if (u.team === "foe") G.stats.kills++; else G.stats.heroesLost++;
    hooks.sfx("fall");
  }
}

export function doMove(u, node) {
  u.slide = node.path.slice(1).map(p => ({ x: p.x, y: p.y }));
  u.x = node.x; u.y = node.y;
  G.moved = true; G.cursor = { x: u.x, y: u.y };
  hooks.sfx("step");
  hooks.onChange();
}

export function doAttack(att, def) {
  G.acted = true; G.mode = "busy";
  const dmg = damageCalc(att, def);
  log(`${att.name} strikes ${def.name} for ${dmg}.`);
  hooks.sfx("hit"); G.shake = Math.max(G.shake, 0.35);
  hurt(def, dmg, att);
  const counter = def.alive ? counterCalc(att, def) : 0;
  hooks.onChange();
  setTimeout(() => {
    if (counter > 0 && att.alive) {
      log(`${def.name} counters for ${counter}.`);
      hooks.sfx("hit"); hurt(att, counter, def);
    }
    hooks.onChange();
    if (!checkEnd()) endUnitTurn(att);
  }, 480);
}

function knockback(u, fromX, fromY) {
  const dx = Math.sign(u.x - fromX), dy = Math.sign(u.y - fromY);
  const x = u.x + dx, y = u.y + dy;
  if (inGrid(x, y) && isFinite(terrainAt(x, y).cost) && !unitAt(x, y)) {
    u.slide = [{ x, y }]; u.x = x; u.y = y; return true;
  }
  return false;
}

// Ability targeting helpers for UI + preview.
export function abilityTiles(u) {
  const tiles = [];
  if (u.ability === "bash" || u.ability === "slam") {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (inGrid(u.x + dx, u.y + dy)) tiles.push({ x: u.x + dx, y: u.y + dy });
  } else if (u.ability === "volley") {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
      if (inRange(u, x, y)) tiles.push({ x, y });
  } else if (u.ability === "mend") {
    for (const v of heroes()) if (v.alive && dist(u, v) <= 3) tiles.push({ x: v.x, y: v.y });
  }
  return tiles;
}
export const volleyCross = (x, y) =>
  [{ x, y }, { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]
    .filter(p => inGrid(p.x, p.y));

export function doAbility(u, tx, ty) {
  G.acted = true; G.mode = "busy";
  if (u.ability === "bash") {
    const def = unitAt(tx, ty);
    log(`${u.name} shield-bashes ${def.name}!`);
    hooks.sfx("bash"); G.shake = 0.5;
    const pushed = knockback(def, u.x, u.y);
    hurt(def, damageCalc(u, def, 6) + (pushed ? 0 : 3), u);
    if (pushed) log(`${def.name} is hurled back!`); else log(`${def.name} slams into an obstacle (+3).`);
  } else if (u.ability === "volley") {
    log(`${u.name} looses a piercing volley!`);
    hooks.sfx("volley");
    for (const p of volleyCross(tx, ty)) {
      G.flashes.push({ x: p.x, y: p.y, t: 0, color: "#a5e86b" });
      const v = unitAt(p.x, p.y);
      if (v && v.team === "foe") hurt(v, damageCalc(u, v, 7), u);
    }
  } else if (u.ability === "mend") {
    const v = unitAt(tx, ty);
    const healed = Math.min(14, v.maxHp - v.hp);
    v.hp += healed; floater(v, "+" + healed, "#8fe388");
    G.flashes.push({ x: v.x, y: v.y, t: 0, color: "#8fe388" });
    log(`${u.name} mends ${v.name} (+${healed} HP).`);
    hooks.sfx("heal");
  } else if (u.ability === "slam") {
    log(`${u.name} slams the earth!`);
    hooks.sfx("bash"); G.shake = 0.7;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const v = unitAt(u.x + dx, u.y + dy);
      G.flashes.push({ x: u.x + dx, y: u.y + dy, t: 0, color: "#f2a94b" });
      if (v && v.team === "foe") { hurt(v, damageCalc(u, v, 7), u); if (v.alive) knockback(v, u.x, u.y); }
    }
  }
  hooks.onChange();
  setTimeout(() => { if (!checkEnd()) endUnitTurn(u); }, 560);
}

export function seizeShrine(u) {
  G.acted = true; G.mode = "busy";
  log(`${u.name} seizes the Ember Shrine!`);
  hooks.sfx("win");
  finish(true, `${u.name} raised the Ember Banner over the shrine, and the horde broke and fled.`);
}

function checkEnd() {
  if (heroes().every(u => !u.alive)) {
    finish(false, "The last hero fell as embers drifted over the river. The ford is lost… this time.");
    return true;
  }
  if (foes().every(u => !u.alive)) {
    if (G.wave === 1) {
      G.wave = 2; spawnWave(2);
      heroes().forEach(u => { if (u.alive) u.hp = Math.min(u.maxHp, u.hp + 6); });
      log("Wave 2 — Varg the Ashlord leads the second charge! Heroes catch their breath (+6 HP).");
      hooks.onBanner("⚔ WAVE 2", "Varg, the Ashlord, has come for the shrine");
      hooks.sfx("horn");
      G.round++;
      setTimeout(() => { if (!G.result) startRound(); }, 900);
      hooks.onChange();
      return true;
    }
    finish(true, "Both ash-waves lie broken on the riverbank. Emberfall stands!");
    return true;
  }
  return false;
}

function finish(won, text) {
  G.result = { won, text };
  G.mode = "over";
  hooks.sfx(won ? "win" : "lose");
  hooks.onChange();
  setTimeout(() => hooks.onEnd(), 650);
}

// ---- enemy AI -------------------------------------------------------------
function aiTurn(u) {
  const reach = reachable(u);
  let best = null;
  for (const node of reach.values()) {
    for (const h of heroes().filter(v => v.alive)) {
      if (!inRange(u, h.x, h.y, node.x, node.y)) continue;
      const dmg = Math.max(1, u.dmg - terrainAt(h.x, h.y).def);
      const kill = dmg >= h.hp;
      const counter = kill ? 0 : (inRange(h, node.x, node.y) ? Math.max(1, h.dmg - terrainAt(node.x, node.y).def) : 0);
      // Focus the wounded, finish kills, avoid suicidal counters, prefer cover.
      let score = dmg * 3 + (kill ? 90 : 0) + (h.maxHp - h.hp) * 0.8
        - counter * 2.2 + terrainAt(node.x, node.y).def * 4 - node.cost * 0.3;
      if (h.cls === "cleric") score += 9; // raiders hunt the healer
      if (!best || score > best.score) best = { score, node, target: h };
    }
  }
  if (best) {
    if (best.node.x !== u.x || best.node.y !== u.y) doMove(u, best.node);
    setTimeout(() => { if (u.alive && best.target.alive && !G.result) doAttack(u, best.target); }, 380);
    return;
  }
  // No attack in reach: advance on the nearest hero, favouring cover.
  const targets = heroes().filter(v => v.alive);
  let bestNode = null, bestScore = -Infinity;
  for (const node of reach.values()) {
    const d = Math.min(...targets.map(h => Math.abs(h.x - node.x) + Math.abs(h.y - node.y)));
    const score = -d * 10 + terrainAt(node.x, node.y).def * 3 - node.cost * 0.2;
    if (score > bestScore) { bestScore = score; bestNode = node; }
  }
  if (bestNode && (bestNode.x !== u.x || bestNode.y !== u.y)) doMove(u, bestNode);
  else log(`${u.name} holds position.`);
  endUnitTurn(u);
}
