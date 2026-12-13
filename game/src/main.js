// Emberfall Tactics — UI wiring, input, panels, screenshot scenes.
import { COLS, ROWS, TILE, TERRAIN } from "./config.js";
import {
  G, hooks, newGame, active, heroes, foes, unitAt, tileChar, terrainAt,
  reachable, attackTargets, inRange, damageCalc, counterCalc,
  doMove, doAttack, doAbility, abilityTiles, volleyCross, seizeShrine,
  waitTurn, endTurn, spawnWave, log, key,
} from "./engine.js";
import { draw } from "./render.js";
import { sfx, toggleMute, isMuted } from "./audio.js";

const $ = id => document.getElementById(id);
const canvas = $("board"), ctx = canvas.getContext("2d");
const shot = new URLSearchParams(location.search).get("shot");
let moveCache = null, cacheKey = "";

hooks.sfx = sfx;
hooks.onChange = () => { moveCache = null; updateUI(); };
hooks.onBanner = (title, sub) => showBanner(title, sub);
hooks.onEnd = () => showEnd();

function showBanner(title, sub = "") {
  const b = $("banner");
  b.innerHTML = `${title}<small>${sub}</small>`;
  b.classList.add("show");
  setTimeout(() => b.classList.remove("show"), shot ? 60000 : 1900);
}

// ---- view / highlights ----------------------------------------------------
function currentView() {
  const u = active(), view = { hover: G.hover };
  if (!u || u.team !== "hero" || G.result) return view;
  if (G.mode === "move") {
    if (!G.moved) {
      const ck = `${u.id}:${u.x},${u.y}:${G.round}:${G.qIndex}`;
      if (!moveCache || cacheKey !== ck) { moveCache = reachable(u); cacheKey = ck; }
      view.moveTiles = moveCache;
      const at = G.hover && moveCache.get(key(G.hover.x, G.hover.y));
      if (at) view.path = at.path;
    }
    if (!G.acted) view.atkTargets = attackTargets(u);
  } else if (G.mode === "attack") {
    view.atkTargets = attackTargets(u);
  } else if (G.mode === "ability") {
    const tiles = abilityTiles(u);
    if (u.ability === "volley" && G.hover && tiles.some(p => p.x === G.hover.x && p.y === G.hover.y)) {
      view.abiTiles = volleyCross(G.hover.x, G.hover.y);
      view.abiColor = "rgba(140,230,110,0.45)";
    } else if (u.ability === "mend") {
      view.abiTiles = tiles; view.abiColor = "rgba(110,230,140,0.4)";
    } else {
      view.abiTiles = tiles; view.abiColor = "rgba(190,120,255,0.4)";
    }
    view.atkTargets = u.ability === "bash"
      ? foes().filter(v => v.alive && Math.abs(v.x - u.x) + Math.abs(v.y - u.y) === 1) : [];
  }
  return view;
}

// ---- panels ---------------------------------------------------------------
function updateUI() {
  $("roundpill").textContent = `Round ${G.round} · Wave ${G.wave}${G.difficulty === "hard" ? " · ☠ Hard" : ""}`;
  $("diffbtn").textContent = G.difficulty === "hard" ? "☠ Hard" : "Normal";
  // turn order
  const rows = G.queue.map(id => G.units.find(u => u.id === id)).filter(u => u && u.alive);
  $("turnorder").innerHTML = rows.map(u => `
    <div class="to-row ${u === active() ? "active" : ""} ${u.done ? "done" : ""}">
      <span class="dot" style="background:${u.color}"></span>
      <span>${u.team === "hero" ? "◆" : "☠"} ${u.name}</span>
      <span style="color:#b9a5e8;font-size:11.5px">${u.label}</span>
      ${u.done ? '<span class="chk">✓</span>' : ""}
      <span class="hp">${u.hp}/${u.maxHp} HP</span>
    </div>`).join("");
  // unit card: hovered unit wins, else the active unit
  const hovered = G.hover && unitAt(G.hover.x, G.hover.y);
  const u = hovered || active();
  if (u) {
    const terr = terrainAt(u.x, u.y);
    $("unitcard").innerHTML = `
      <div><span class="name" style="color:${u.color}">${u.name}</span>
      <span class="cls">${u.label.toUpperCase()}${u.guard ? " · 🛡 GUARDING" : ""}</span></div>
      <div class="hpbar"><i class="${u.hp / u.maxHp <= 0.3 ? "low" : ""}" style="width:${100 * u.hp / u.maxHp}%"></i></div>
      <div class="stats">HP <b>${u.hp}/${u.maxHp}</b> · Move ${u.move} · Damage ${u.dmg} ·
      Range ${u.range[0]}${u.range[1] > u.range[0] ? "–" + u.range[1] : ""} · Speed ${u.speed}<br>
      ${u.abilityName ? `✦ <b>${u.abilityName}</b> · ` : ""}on ${terr.name}${terr.def ? ` (−${terr.def} dmg taken)` : ""}</div>`;
  }
  updatePreview();
  // buttons
  const a = active(), heroTurn = a && a.team === "hero" && !G.result &&
    (G.mode === "move" || G.mode === "attack" || G.mode === "ability");
  const onShrine = heroTurn && tileChar(a.x, a.y) === "S" && !G.acted;
  $("atkbtn").disabled = !heroTurn || G.acted || attackTargets(a).length === 0;
  $("atkbtn").classList.toggle("armed", G.mode === "attack");
  $("abibtn").disabled = !heroTurn || G.acted ||
    (!onShrine && a.ability === "bash" && !foes().some(v => v.alive && Math.abs(v.x - a.x) + Math.abs(v.y - a.y) === 1)) ||
    (!onShrine && a.ability === "slam" && !foes().some(v => v.alive && Math.abs(v.x - a.x) + Math.abs(v.y - a.y) === 1));
  $("abibtn").textContent = onShrine ? "◆ Seize Shrine!" : `✦ ${a ? a.abilityName || "Ability" : "Ability"}`;
  $("abibtn").classList.toggle("armed", G.mode === "ability" || onShrine);
  $("waitbtn").disabled = !heroTurn;
  $("waitbtn").textContent = "🛡 Wait & Guard";
  $("endbtn").disabled = !heroTurn;
  $("log").innerHTML = G.log.map(m => `<div>${m}</div>`).join("");
  $("status").textContent = G.log[0] || "";
}

function updatePreview() {
  const a = active(), h = G.hover, el = $("preview");
  if (!a || a.team !== "hero" || G.result) {
    el.innerHTML = G.result ? (G.result.won ? "🏆 The ford holds!" : "☠ The ford has fallen.")
      : a ? `☠ <b>${a.name}</b> is acting…` : "";
    return;
  }
  const target = h && unitAt(h.x, h.y);
  if (G.mode === "ability") {
    if (a.ability === "volley" && h && abilityTiles(a).some(p => p.x === h.x && p.y === h.y)) {
      const hits = volleyCross(h.x, h.y).map(p => unitAt(p.x, p.y)).filter(v => v && v.team === "foe");
      el.innerHTML = `✦ <b>Piercing Volley</b> — cross splash, 7 dmg (less on cover).<br>` +
        (hits.length ? hits.map(v => `<span class="hurt">${v.name} −${damageCalc(a, v, 7)} HP</span> (${v.hp}→${Math.max(0, v.hp - damageCalc(a, v, 7))})`).join(" · ")
                     : "No foe in the cross — pick a better tile.");
      return;
    }
    if (a.ability === "mend" && target && target.team === "hero") {
      const healed = Math.min(14, target.maxHp - target.hp);
      el.innerHTML = `✦ <b>Mend</b> — <span class="heal">${target.name} +${healed} HP</span> (${target.hp}→${target.hp + healed}). Click to heal.`;
      return;
    }
    if (a.ability === "bash" && target && target.team === "foe") {
      el.innerHTML = `✦ <b>Shield Bash</b> — <span class="hurt">${target.name} −${damageCalc(a, target, 6)} HP</span> and knocked back (no counter).`;
      return;
    }
    if (a.ability === "slam") {
      const hits = foes().filter(v => v.alive && Math.abs(v.x - a.x) + Math.abs(v.y - a.y) === 1);
      el.innerHTML = `✦ <b>Earth Slam</b> — hits every adjacent foe for 7 and shoves them back:<br>` +
        hits.map(v => `<span class="hurt">${v.name} −${damageCalc(a, v, 7)}</span>`).join(" · ") + ". Click Bram to slam.";
      return;
    }
    el.innerHTML = `✦ <b>${a.abilityName}</b> — pick a highlighted tile. <kbd>Esc</kbd> cancels.`;
    return;
  }
  if (target && target.team === "foe" && !G.acted && inRange(a, target.x, target.y)) {
    const dmg = damageCalc(a, target), counter = counterCalc(a, target);
    el.innerHTML = `⚔ <b>${a.name} → ${target.name}</b>: <span class="hurt">−${dmg} HP</span> (${target.hp}→${Math.max(0, target.hp - dmg)})` +
      (dmg >= target.hp ? " — <b>finishing blow!</b>" : counter ? `<br>Counter: <span class="hurt">−${counter} HP</span> to ${a.name} (${a.hp}→${Math.max(0, a.hp - counter)}).` : "<br>No counterattack.") +
      `<br>Click ${target.name} to strike.`;
    return;
  }
  if (h && G.mode === "move" && !G.moved && moveCache?.has(key(h.x, h.y))) {
    const terr = terrainAt(h.x, h.y);
    el.innerHTML = `Move <b>${a.name}</b> to ${terr.name}${terr.def ? ` (−${terr.def} dmg taken)` : ""}${tileChar(h.x, h.y) === "S" ? " — then <b>◆ Seize</b> to win!" : ""}.`;
    return;
  }
  if (target) {
    el.innerHTML = `<b>${target.name}</b> the ${target.label} — ${target.hp}/${target.maxHp} HP, damage ${target.dmg}, range ${target.range[0]}${target.range[1] > target.range[0] ? "–" + target.range[1] : ""}.`;
    return;
  }
  if (h) {
    const terr = terrainAt(h.x, h.y);
    el.innerHTML = `<b>${terr.name}</b>${terr.def ? ` — cover: −${terr.def} damage taken` : ""}${tileChar(h.x, h.y) === "~" ? " — impassable, use a bridge" : ""}. ` +
      (G.moved ? "Now attack, use an ability, or end the turn." : "Blue tiles are reachable.");
    return;
  }
  el.innerHTML = `<b>${a.name}</b> to act — move on blue, strike red-ringed foes.`;
}

// ---- input ----------------------------------------------------------------
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * COLS);
  const y = Math.floor((e.clientY - r.top) / r.height * ROWS);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}
canvas.addEventListener("mousemove", e => {
  const t = tileFromEvent(e);
  if (t && (!G.hover || t.x !== G.hover.x || t.y !== G.hover.y)) {
    G.hover = t; G.cursor = t; updateUI();
  }
});
canvas.addEventListener("mouseleave", () => { G.hover = null; updateUI(); });
canvas.addEventListener("click", e => { const t = tileFromEvent(e); if (t) confirmTile(t); });

function confirmTile(t) {
  const a = active();
  if (!a || a.team !== "hero" || G.result) return;
  G.cursor = t; G.hover = t;
  const target = unitAt(t.x, t.y);
  if (G.mode === "ability") {
    if (a.ability === "slam") { if (Math.abs(t.x - a.x) + Math.abs(t.y - a.y) <= 1) doAbility(a, a.x, a.y); return; }
    if (a.ability === "bash" && target && target.team === "foe" &&
        Math.abs(t.x - a.x) + Math.abs(t.y - a.y) === 1) { doAbility(a, t.x, t.y); return; }
    if (a.ability === "mend" && target && target.team === "hero" &&
        Math.abs(t.x - a.x) + Math.abs(t.y - a.y) <= 3) { doAbility(a, t.x, t.y); return; }
    if (a.ability === "volley" && abilityTiles(a).some(p => p.x === t.x && p.y === t.y)) {
      doAbility(a, t.x, t.y); return;
    }
    sfx("deny"); return;
  }
  if (target && target.team === "foe" && !G.acted && inRange(a, target.x, target.y)) {
    doAttack(a, target); return;
  }
  if (G.mode === "move" && !G.moved) {
    const node = reachable(a).get(key(t.x, t.y));
    if (node && (t.x !== a.x || t.y !== a.y)) { doMove(a, node); return; }
  }
  if (G.mode === "attack") { G.mode = "move"; updateUI(); return; }
  sfx("deny");
}

$("atkbtn").onclick = () => { G.mode = G.mode === "attack" ? "move" : "attack"; sfx("select"); updateUI(); };
$("abibtn").onclick = () => {
  const a = active(); if (!a) return;
  if (tileChar(a.x, a.y) === "S" && !G.acted) { seizeShrine(a); return; }
  G.mode = G.mode === "ability" ? "move" : "ability"; sfx("select"); updateUI();
};
$("waitbtn").onclick = () => { const a = active(); if (a && a.team === "hero") waitTurn(a); };
$("endbtn").onclick = () => { const a = active(); if (a && a.team === "hero") { log(`${a.name} ends the turn.`); endTurn(a); } };
$("restartbtn").onclick = () => startGame(G.difficulty);
$("diffbtn").onclick = () => startGame(G.difficulty === "hard" ? "normal" : "hard");
$("mutebtn").onclick = () => { $("mutebtn").textContent = toggleMute() ? "🔇" : "🔊"; };
$("helpbtn").onclick = () => $("helpov").classList.add("show");
$("helpclose").onclick = () => $("helpov").classList.remove("show");
$("startnormal").onclick = () => startGame("normal");
$("starthard").onclick = () => startGame("hard");
$("againbtn").onclick = () => startGame("normal");
$("againhard").onclick = () => startGame("hard");

document.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (k === "h") { $("helpov").classList.toggle("show"); return; }
  if (k === "escape") {
    $("helpov").classList.remove("show");
    if (G.mode === "attack" || G.mode === "ability") { G.mode = "move"; updateUI(); }
    return;
  }
  if ($("titleov").classList.contains("show")) {
    if (k === "enter" || k === " ") startGame("normal");
    return;
  }
  if (k === "f") { $("atkbtn").click(); return; }
  if (k === "e") { $("abibtn").click(); return; }
  if (k === "r") { startGame(G.difficulty); return; }
  if (k === " " || k === "spacebar") { e.preventDefault(); $("endbtn").click(); return; }
  if (k === "enter") { confirmTile({ ...G.cursor }); return; }
  const move = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k];
  if (move) {
    e.preventDefault();
    G.cursor = {
      x: Math.min(COLS - 1, Math.max(0, G.cursor.x + move[0])),
      y: Math.min(ROWS - 1, Math.max(0, G.cursor.y + move[1])),
    };
    G.hover = { ...G.cursor };
    updateUI();
  }
});

function startGame(diff) {
  $("titleov").classList.remove("show");
  $("endov").classList.remove("show");
  newGame(diff);
  showBanner("⚔ EMBERFALL", "Break both waves — or seize the shrine ◆");
  updateUI();
}

function showEnd() {
  if (!G.result) return;
  $("endtitle").textContent = G.result.won ? "🏆 VICTORY!" : "☠ DEFEAT";
  $("endtext").textContent = G.result.text;
  $("endstats").innerHTML = `
    <tr><td>Rounds</td><td>${G.round}</td><td>Foes felled</td><td>${G.stats.kills}</td></tr>
    <tr><td>Damage dealt</td><td>${G.stats.damage}</td><td>Heroes lost</td><td>${G.stats.heroesLost}</td></tr>
    <tr><td>Difficulty</td><td>${G.difficulty === "hard" ? "☠ Hard" : "Normal"}</td>
        <td>Heroes standing</td><td>${heroes().filter(u => u.alive).length}/4</td></tr>`;
  $("endov").classList.add("show");
  updateUI();
}

// ---- screenshot scenes (deterministic, ?shot=1..4) ------------------------
function place(u, x, y, hp) {
  u.x = x; u.y = y; u.px = x; u.py = y; u.slide = [];
  if (hp != null) u.hp = hp;
}
function setActive(u, mode, hover) {
  G.queue = G.units.filter(v => v.alive)
    .sort((a, b) => b.speed - a.speed || (a.team === b.team ? a.id - b.id : a.team === 'hero' ? -1 : 1)).map(v => v.id);
  G.qIndex = G.queue.indexOf(u.id);
  G.units.forEach(v => v.done = G.queue.indexOf(v.id) < G.qIndex);
  G.activeId = u.id; G.moved = false; G.acted = false; G.mode = mode;
  G.cursor = { ...hover }; G.hover = { ...hover };
  moveCache = null;
}
function setupShot(n) {
  newGame("normal");
  const [kael, sora, mira, bram] = heroes();
  const f = foes();
  $("titleov").classList.remove("show");
  if (n === 1) { // cover: Kael to act, move range + attack ring + forecast
    G.round = 3;
    place(kael, 5, 3, 27); place(sora, 4, 2, 21); place(mira, 3, 5, 19); place(bram, 5, 5, 34);
    place(f[0], 6, 3, 13); place(f[1], 9, 6, 20); place(f[2], 10, 3, 16);
    place(f[3], 11, 2, 17); place(f[4], 10, 6, 29);
    G.log = ["Sora's volley scorches the bridge!", "Kael (Ember Knight) — your move.",
             "Mira mends Bram (+9 HP).", "— Round 3 —"];
    G.floaters = [{ x: 6, y: 3, text: "-7", color: "#ffd98a", t: 0.35 }];
    setActive(kael, "move", { x: 6, y: 3 });
  } else if (n === 2) { // Sora's volley cross over the bridge
    G.round = 4;
    place(kael, 5, 4, 24); place(sora, 6, 2, 18); place(mira, 4, 6, 23); place(bram, 6, 5, 31);
    place(f[0], 7, 3, 15); place(f[1], 9, 6, 12); place(f[2], 8, 3, 16);
    place(f[3], 9, 3, 14); place(f[4], 10, 6, 36);
    G.log = ["Raiders crowd the Old Bridge…", "Sora (Gale Archer) — your move.", "— Round 4 —"];
    setActive(sora, "ability", { x: 8, y: 3 });
  } else if (n === 3) { // wave 2 arrives; Mira mends a wounded Kael
    G.wave = 2; G.round = 7;
    f.forEach(u => { u.alive = false; });
    spawnWave(2);
    const w2 = foes().filter(u => u.alive);
    place(kael, 6, 3, 11); place(sora, 4, 2, 15); place(mira, 5, 4, 20); place(bram, 6, 5, 26);
    place(w2[0], 9, 3, 20); place(w2[1], 9, 6, 20); place(w2[2], 11, 3, 16);
    place(w2[3], 11, 5, 17); place(w2[4], 9, 4, 36); place(w2[5], 11, 4, 44);
    G.log = ["Wave 2 — Varg the Ashlord leads the charge!", "Mira (Tide Cleric) — your move.", "Kael is badly wounded!"];
    showBanner("⚔ WAVE 2", "Varg, the Ashlord, has come for the shrine");
    $("banner").style.top = "15%";
    setActive(mira, "ability", { x: 6, y: 3 });
  } else { // victory at the shrine
    G.round = 9; G.stats = { kills: 9, damage: 148, heroesLost: 0 };
    f.forEach(u => { u.alive = false; });
    place(kael, 10, 4, 18); place(sora, 8, 3, 15); place(mira, 9, 5, 20); place(bram, 9, 3, 24);
    G.result = { won: true, text: "Kael raised the Ember Banner over the shrine, and the horde broke and fled." };
    G.mode = "over"; G.activeId = kael.id; G.hover = null;
    G.log = ["Kael seizes the Ember Shrine!", "The Ash Horde breaks and flees."];
    showEnd();
  }
  updateUI();
}

// ---- main loop -------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) {
    for (const u of G.units) {
      if (u.slide.length) {
        const target = u.slide[0];
        const dx = target.x - u.px, dy = target.y - u.py;
        const d = Math.hypot(dx, dy), step = dt * 6.5;
        if (d <= step) { u.px = target.x; u.py = target.y; u.slide.shift(); }
        else { u.px += dx / d * step; u.py += dy / d * step; }
      }
      u.flash = Math.max(0, u.flash - dt * 2.4);
    }
    G.floaters = G.floaters.filter(f => (f.t += dt / 1.15) < 1.15);
    G.flashes = G.flashes.filter(f => (f.t += dt * 1.7) < 1);
    G.shake = Math.max(0, G.shake - dt * 2.2);
  }
  draw(ctx, currentView(), shot ? 1.35 : now / 1000);
  requestAnimationFrame(frame);
}

if (shot) setupShot(Number(shot));
else { newGame("normal"); G.mode = "title"; updateUI(); }
requestAnimationFrame(frame);
