// Emberfall Tactics — canvas renderer: terrain, units, highlights, effects.
import { COLS, ROWS, TILE, MAP } from "./config.js";
import { G, active, tileChar } from "./engine.js";

const hash = (x, y, s = 0) => {
  let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791);
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
};
const rr = (c, x, y, w, h, r) => {
  c.beginPath(); c.roundRect(x, y, w, h, r);
};

function drawTile(c, x, y, t) {
  const px = x * TILE, py = y * TILE, ch = MAP[y][x];
  const alt = (x + y) % 2 === 0;
  if (ch === "~" || ch === "=") {
    const g = c.createLinearGradient(px, py, px, py + TILE);
    g.addColorStop(0, "#2a6ea8"); g.addColorStop(1, "#174a78");
    c.fillStyle = g; c.fillRect(px, py, TILE, TILE);
    c.strokeStyle = "#bfe6ff88"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 22 + Math.sin(t * 2 + x * 1.7 + i * 2.1) * 2.5;
      const wx = px + 8 + hash(x, y, i) * 26;
      c.beginPath(); c.arc(wx, wy, 9, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.beginPath(); c.arc(wx + 24, wy + 3, 7, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
    if (ch === "=") { // plank bridge
      c.fillStyle = "#8a5a30"; c.fillRect(px, py + 13, TILE, TILE - 26);
      for (let i = 0; i < 5; i++) {
        c.fillStyle = i % 2 ? "#9c6838" : "#7d5128";
        c.fillRect(px + i * (TILE / 5) + 1, py + 15, TILE / 5 - 2, TILE - 30);
      }
      c.fillStyle = "#5e3b1c";
      c.fillRect(px, py + 9, TILE, 6); c.fillRect(px, py + TILE - 15, TILE, 6);
      c.fillStyle = "#3d2712";
      for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(px + 8 + i * 15, py + 12, 2.2, 0, 7); c.arc(px + 8 + i * 15, py + TILE - 12, 2.2, 0, 7); c.fill(); }
    }
    return;
  }
  const base = ch === "H" ? (alt ? "#8f7a4a" : "#85703f")
    : ch === "F" ? (alt ? "#3d6034" : "#37592f")
    : ch === "S" ? "#6e5a8a"
    : (alt ? "#5d7f3e" : "#55763a");
  c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
  // meadow texture: grass tufts / pebbles
  c.strokeStyle = "#ffffff22"; c.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const gx = px + 8 + hash(x, y, i) * (TILE - 16), gy = py + 10 + hash(y, x, i + 9) * (TILE - 18);
    c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 2.5, gy - 6);
    c.moveTo(gx + 3, gy); c.lineTo(gx + 4.5, gy - 7); c.stroke();
  }
  if (ch === "F") {
    const trees = [[20, 30, 1], [50, 22, 0.8], [38, 52, 0.92]];
    for (const [tx, ty, s] of trees) {
      c.fillStyle = "#4a3018"; c.fillRect(px + tx - 2.5 * s, py + ty + 12 * s, 5 * s, 9 * s);
      for (let i = 0; i < 3; i++) {
        const w = (30 - i * 7) * s, top = py + ty - 22 * s + i * 11 * s;
        c.fillStyle = ["#24481f", "#2d5a27", "#38702f"][i];
        c.beginPath();
        c.moveTo(px + tx - w / 2, top + 16 * s); c.lineTo(px + tx, top); c.lineTo(px + tx + w / 2, top + 16 * s);
        c.closePath(); c.fill();
      }
      c.fillStyle = "#ffb45e"; // ember-lit tips
      c.beginPath(); c.arc(px + tx, py + ty - 22 * s, 2.2 * s, 0, 7); c.fill();
    }
  }
  if (ch === "H") {
    c.fillStyle = "#a68d55";
    c.beginPath(); c.ellipse(px + 38, py + 52, 30, 17, 0, Math.PI, 0); c.fill();
    c.strokeStyle = "#6e5a33"; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(px + 38, py + 52, 30, 17, 0, Math.PI, 0); c.stroke();
    c.beginPath(); c.ellipse(px + 38, py + 52, 21, 12, 0, Math.PI, 0); c.stroke();
    c.fillStyle = "#bfa268";
    c.beginPath(); c.ellipse(px + 38, py + 46, 21, 13, 0, Math.PI, 0); c.fill();
    c.fillStyle = "#8a8f96";
    for (const [rx, ry, r] of [[16, 58, 6], [60, 60, 7.5], [50, 30, 4.5]]) {
      c.beginPath(); c.arc(px + rx, py + ry, r, 0, 7); c.fill();
      c.fillStyle = "#a9aeb6"; c.beginPath(); c.arc(px + rx - r * 0.3, py + ry - r * 0.35, r * 0.55, 0, 7); c.fill();
      c.fillStyle = "#8a8f96";
    }
    c.strokeStyle = "#ffd98a"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px + 38, py + 20); c.lineTo(px + 38, py + 34); c.stroke();
    c.fillStyle = "#e85d3d";
    c.beginPath(); c.moveTo(px + 38, py + 20); c.lineTo(px + 50, py + 24); c.lineTo(px + 38, py + 28); c.fill();
  }
  if (ch === "S") {
    c.strokeStyle = "#d9c8ff"; c.lineWidth = 3;
    c.beginPath(); c.arc(px + 38, py + 40, 26, 0, 7); c.stroke();
    c.strokeStyle = "#ffb45e88"; c.lineWidth = 2;
    c.beginPath(); c.arc(px + 38, py + 40, 19, 0, 7); c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + t * 0.4;
      c.fillStyle = "#8d7bb5";
      c.beginPath(); c.arc(px + 38 + Math.cos(a) * 26, py + 40 + Math.sin(a) * 26, 4, 0, 7); c.fill();
    }
    const bob = Math.sin(t * 2.4) * 3, glow = 0.55 + Math.sin(t * 3.2) * 0.2;
    const g = c.createRadialGradient(px + 38, py + 34 + bob, 2, px + 38, py + 34 + bob, 30);
    g.addColorStop(0, `rgba(255,190,90,${glow})`); g.addColorStop(1, "rgba(255,122,42,0)");
    c.fillStyle = g; c.beginPath(); c.arc(px + 38, py + 34 + bob, 30, 0, 7); c.fill();
    c.fillStyle = "#ffb45e";
    c.beginPath();
    c.moveTo(px + 38, py + 16 + bob); c.lineTo(px + 47, py + 34 + bob);
    c.lineTo(px + 38, py + 50 + bob); c.lineTo(px + 29, py + 34 + bob);
    c.closePath(); c.fill();
    c.fillStyle = "#ffe9a8";
    c.beginPath(); c.moveTo(px + 38, py + 16 + bob); c.lineTo(px + 43, py + 34 + bob); c.lineTo(px + 38, py + 50 + bob); c.lineTo(px + 33, py + 34 + bob); c.closePath(); c.fill();
    c.fillStyle = "#fff3d6"; c.font = "bold 11px Trebuchet MS"; c.textAlign = "center";
    c.fillText("◆ SHRINE", px + 38, py + TILE - 5);
  }
}

function drawWeapon(c, u, cx, cy, s) {
  c.lineCap = "round";
  const hx = cx + 15 * s, hy = cy + 2 * s; // hand
  if (u.weapon === "sword") {
    c.strokeStyle = "#dfe6ee"; c.lineWidth = 4.5 * s;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 15 * s, hy - 20 * s); c.stroke();
    c.strokeStyle = "#f2c14e"; c.lineWidth = 3.5 * s;
    c.beginPath(); c.moveTo(hx - 4 * s, hy - 5 * s); c.lineTo(hx + 5 * s, hy + 3 * s); c.stroke();
  } else if (u.weapon === "bow") {
    c.strokeStyle = "#7d5128"; c.lineWidth = 3.5 * s;
    c.beginPath(); c.arc(hx + 2 * s, hy - 8 * s, 15 * s, -1.25, 1.25); c.stroke();
    c.strokeStyle = "#f3e9d2"; c.lineWidth = 1.4 * s;
    const a = 1.25;
    c.beginPath();
    c.moveTo(hx + 2 * s + Math.cos(-a) * 15 * s, hy - 8 * s + Math.sin(-a) * 15 * s);
    c.lineTo(hx + 2 * s + Math.cos(a) * 15 * s, hy - 8 * s + Math.sin(a) * 15 * s);
    c.stroke();
  } else if (u.weapon === "staff") {
    c.strokeStyle = "#6b4a26"; c.lineWidth = 3.5 * s;
    c.beginPath(); c.moveTo(hx, hy + 16 * s); c.lineTo(hx + 4 * s, hy - 24 * s); c.stroke();
    const g = c.createRadialGradient(hx + 4 * s, hy - 27 * s, 1, hx + 4 * s, hy - 27 * s, 10 * s);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, u.color); g.addColorStop(1, "transparent");
    c.fillStyle = g; c.beginPath(); c.arc(hx + 4 * s, hy - 27 * s, 10 * s, 0, 7); c.fill();
    c.fillStyle = u.color; c.beginPath(); c.arc(hx + 4 * s, hy - 27 * s, 4.5 * s, 0, 7); c.fill();
  } else if (u.weapon === "hammer") {
    c.strokeStyle = "#6b4a26"; c.lineWidth = 4 * s;
    c.beginPath(); c.moveTo(hx - 3 * s, hy + 12 * s); c.lineTo(hx + 9 * s, hy - 16 * s); c.stroke();
    c.fillStyle = "#9aa3ae";
    c.save(); c.translate(hx + 11 * s, hy - 19 * s); c.rotate(0.5);
    rr(c, -11 * s, -7 * s, 22 * s, 14 * s, 3 * s); c.fill();
    c.fillStyle = "#c3ccd6"; rr(c, -11 * s, -7 * s, 22 * s, 5 * s, 2 * s); c.fill();
    c.restore();
  } else if (u.weapon === "axe") {
    c.strokeStyle = "#6b4a26"; c.lineWidth = 3.5 * s;
    c.beginPath(); c.moveTo(hx - 2 * s, hy + 13 * s); c.lineTo(hx + 8 * s, hy - 17 * s); c.stroke();
    c.fillStyle = "#c3ccd6";
    c.beginPath();
    c.moveTo(hx + 8 * s, hy - 20 * s); c.quadraticCurveTo(hx + 22 * s, hy - 14 * s, hx + 19 * s, hy - 1 * s);
    c.quadraticCurveTo(hx + 12 * s, hy - 6 * s, hx + 7 * s, hy - 6 * s);
    c.closePath(); c.fill();
  } else { // club
    c.strokeStyle = "#7d5128"; c.lineWidth = 8 * s;
    c.beginPath(); c.moveTo(hx, hy + 8 * s); c.lineTo(hx + 13 * s, hy - 15 * s); c.stroke();
    c.fillStyle = "#9c6838"; c.beginPath(); c.arc(hx + 14 * s, hy - 17 * s, 6.5 * s, 0, 7); c.fill();
  }
}

function drawUnit(c, u, t) {
  const cx = (u.px + 0.5) * TILE, baseY = (u.py + 0.5) * TILE + 24;
  const s = u.cls === "ashlord" ? 1.2 : u.cls === "brute" || u.cls === "warden" ? 1.1 : 1;
  const bob = Math.sin(t * 2.6 + u.id * 1.7) * 1.6;
  const isActive = active() === u && !G.result;
  // base ring + shadow
  c.fillStyle = "#00000045";
  c.beginPath(); c.ellipse(cx, baseY + 4, 24 * s, 8, 0, 0, 7); c.fill();
  c.strokeStyle = u.team === "hero" ? "#ffd98a" : "#ff5a3c";
  c.lineWidth = isActive ? 4 : 2.6;
  c.beginPath(); c.ellipse(cx, baseY + 4, 24 * s, 8.5, 0, 0, 7); c.stroke();
  if (isActive) {
    const p = 1 + Math.sin(t * 5) * 0.1;
    c.strokeStyle = "#ffffffcc"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(cx, baseY + 4, 29 * s * p, 10.5 * p, 0, 0, 7); c.stroke();
    // bouncing arrow over active unit
    const ay = baseY - 74 * s + Math.sin(t * 5) * 4;
    c.fillStyle = "#ffe9a8";
    c.beginPath(); c.moveTo(cx - 8, ay); c.lineTo(cx + 8, ay); c.lineTo(cx, ay + 11); c.closePath(); c.fill();
    c.strokeStyle = "#6b2d12"; c.lineWidth = 1.6; c.stroke();
  }
  const cy = baseY - 22 * s + bob;
  // cloak / body
  c.fillStyle = u.cloak;
  c.beginPath();
  c.moveTo(cx - 15 * s, baseY + 2);
  c.quadraticCurveTo(cx - 16 * s, cy - 8 * s, cx - 8 * s, cy - 16 * s);
  c.lineTo(cx + 8 * s, cy - 16 * s);
  c.quadraticCurveTo(cx + 16 * s, cy - 8 * s, cx + 15 * s, baseY + 2);
  c.closePath(); c.fill();
  // chest plate / tunic
  c.fillStyle = u.color;
  rr(c, cx - 9.5 * s, cy - 15 * s, 19 * s, 21 * s, 6 * s); c.fill();
  c.fillStyle = "#00000030"; rr(c, cx - 9.5 * s, cy + 1 * s, 19 * s, 5 * s, 2 * s); c.fill();
  c.fillStyle = "#f2c14e"; c.beginPath(); c.arc(cx, cy - 6 * s, 3.2 * s, 0, 7); c.fill();
  if (u.cls === "knight" || u.cls === "ashlord") { // shield
    c.fillStyle = u.cls === "ashlord" ? "#3d2712" : "#c3ccd6";
    c.beginPath();
    c.moveTo(cx - 21 * s, cy - 12 * s); c.lineTo(cx - 9 * s, cy - 12 * s);
    c.lineTo(cx - 9 * s, cy + 4 * s); c.quadraticCurveTo(cx - 15 * s, cy + 12 * s, cx - 21 * s, cy + 4 * s);
    c.closePath(); c.fill();
    c.fillStyle = u.color; c.beginPath(); c.arc(cx - 15 * s, cy - 3 * s, 3.6 * s, 0, 7); c.fill();
  }
  // head
  const hy = cy - 26 * s;
  c.fillStyle = u.team === "hero" ? "#f2c49b" : "#c99a7a";
  c.beginPath(); c.arc(cx, hy, 10.5 * s, 0, 7); c.fill();
  if (u.team === "hero") {
    c.fillStyle = u.color;
    c.beginPath(); c.arc(cx, hy - 2.5 * s, 10.5 * s, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    c.fillRect(cx - 10.5 * s, hy - 4 * s, 4 * s, 9 * s);
    c.fillStyle = "#2a1608";
    c.beginPath(); c.arc(cx - 3.6 * s, hy + 1 * s, 1.5 * s, 0, 7); c.arc(cx + 3.6 * s, hy + 1 * s, 1.5 * s, 0, 7); c.fill();
    c.strokeStyle = "#2a1608"; c.lineWidth = 1.4 * s;
    c.beginPath(); c.arc(cx, hy + 4 * s, 3.4 * s, 0.25, Math.PI - 0.25); c.stroke();
  } else {
    c.fillStyle = u.cloak; // hood
    c.beginPath(); c.arc(cx, hy - 1 * s, 12 * s, Math.PI * 0.85, Math.PI * 2.15); c.fill();
    c.fillRect(cx - 12 * s, hy - 3 * s, 4.5 * s, 12 * s);
    c.fillRect(cx + 7.5 * s, hy - 3 * s, 4.5 * s, 12 * s);
    c.fillStyle = "#ffcf4d";
    c.beginPath(); c.arc(cx - 3.6 * s, hy + 1 * s, 1.7 * s, 0, 7); c.arc(cx + 3.6 * s, hy + 1 * s, 1.7 * s, 0, 7); c.fill();
    if (u.cls === "ashlord") { // horned crown
      c.strokeStyle = "#f2c14e"; c.lineWidth = 3 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx - 9 * s, hy - 8 * s); c.quadraticCurveTo(cx - 16 * s, hy - 16 * s, cx - 13 * s, hy - 21 * s); c.stroke();
      c.beginPath(); c.moveTo(cx + 9 * s, hy - 8 * s); c.quadraticCurveTo(cx + 16 * s, hy - 16 * s, cx + 13 * s, hy - 21 * s); c.stroke();
    }
  }
  drawWeapon(c, u, cx, cy, s);
  if (u.flash > 0) {
    c.fillStyle = `rgba(255,70,40,${u.flash * 0.45})`;
    c.beginPath(); c.arc(cx, cy - 12 * s, 24 * s, 0, 7); c.fill();
  }
  if (u.done && !isActive) { // already acted this round
    c.fillStyle = "rgba(20,14,36,0.38)";
    c.beginPath(); c.arc(cx, cy - 10 * s, 25 * s, 0, 7); c.fill();
  }
  // HP bar + name
  const bw = 46, bx = cx - bw / 2, by = baseY - 66 * s;
  c.fillStyle = "#000000b0"; rr(c, bx - 1.5, by - 1.5, bw + 3, 10, 4); c.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? "#57c84e" : frac > 0.25 ? "#f2c14e" : "#e85d3d";
  if (frac > 0) { rr(c, bx, by, bw * frac, 7, 3); c.fill(); }
  c.font = "bold 10.5px Trebuchet MS"; c.textAlign = "center";
  c.fillStyle = "#000000a8";
  const label = `${u.name} ${u.hp}`;
  const tw = c.measureText(label).width + 9;
  rr(c, cx - tw / 2, by - 15, tw, 13, 4); c.fill();
  c.fillStyle = u.team === "hero" ? "#ffe9a8" : "#ffb59d";
  c.fillText(label, cx, by - 5);
}

export function draw(c, view, t) {
  c.save();
  if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake * 9, (Math.random() - 0.5) * G.shake * 9);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(c, x, y, t);
  // grid lines
  c.strokeStyle = "#0000002e"; c.lineWidth = 1;
  for (let x = 1; x < COLS; x++) { c.beginPath(); c.moveTo(x * TILE, 0); c.lineTo(x * TILE, ROWS * TILE); c.stroke(); }
  for (let y = 1; y < ROWS; y++) { c.beginPath(); c.moveTo(0, y * TILE); c.lineTo(COLS * TILE, y * TILE); c.stroke(); }

  // move-range highlight
  if (view.moveTiles) for (const n of view.moveTiles.values()) {
    c.fillStyle = "rgba(80,170,255,0.34)";
    c.fillRect(n.x * TILE + 2, n.y * TILE + 2, TILE - 4, TILE - 4);
    c.fillStyle = "rgba(220,240,255,0.9)";
    c.beginPath(); c.arc((n.x + 0.5) * TILE, (n.y + 0.5) * TILE, 4.5, 0, 7); c.fill();
  }
  // ability tiles
  if (view.abiTiles) for (const p of view.abiTiles) {
    c.fillStyle = view.abiColor || "rgba(190,120,255,0.36)";
    c.fillRect(p.x * TILE + 2, p.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // path preview
  if (view.path && view.path.length > 1) {
    c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.setLineDash([2, 9]); c.lineCap = "round";
    c.beginPath();
    view.path.forEach((p, i) => {
      const px = (p.x + 0.5) * TILE, py = (p.y + 0.5) * TILE;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    });
    c.stroke(); c.setLineDash([]);
  }
  // attack-range rings on targets
  if (view.atkTargets) for (const u of view.atkTargets) {
    const cx = (u.x + 0.5) * TILE, cy = (u.y + 0.5) * TILE;
    c.strokeStyle = "#ff3b2a"; c.lineWidth = 3.5;
    c.beginPath(); c.arc(cx, cy, 31 + Math.sin(t * 5) * 2.5, 0, 7); c.stroke();
    c.fillStyle = "#ff3b2a";
    for (const [dx, dy] of [[0, -38], [0, 38], [-38, 0], [38, 0]]) {
      c.beginPath(); c.arc(cx + dx, cy + dy, 3.4, 0, 7); c.fill();
    }
  }
  // hover + cursor
  if (view.hover) {
    c.strokeStyle = "#ffffff99"; c.lineWidth = 2.5;
    c.strokeRect(view.hover.x * TILE + 3, view.hover.y * TILE + 3, TILE - 6, TILE - 6);
  }
  if (G.mode !== "over" && G.mode !== "title") {
    const { x, y } = G.cursor, px = x * TILE, py = y * TILE, L = 17;
    c.strokeStyle = "#ffe9a8"; c.lineWidth = 4; c.lineCap = "round";
    for (const [sx, sy, dx, dy] of [[4, 4, 1, 1], [TILE - 4, 4, -1, 1], [4, TILE - 4, 1, -1], [TILE - 4, TILE - 4, -1, -1]]) {
      c.beginPath();
      c.moveTo(px + sx + dx * L, py + sy); c.lineTo(px + sx, py + sy); c.lineTo(px + sx, py + sy + dy * L);
      c.stroke();
    }
  }
  // flashes
  for (const f of G.flashes) {
    c.globalAlpha = Math.max(0, 1 - f.t);
    c.fillStyle = f.color;
    c.fillRect(f.x * TILE + 3, f.y * TILE + 3, TILE - 6, TILE - 6);
    c.globalAlpha = 1;
  }
  // units back-to-front
  const sorted = G.units.filter(u => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, u, t);
  // floating combat text
  c.textAlign = "center";
  for (const f of G.floaters) {
    const px = (f.x + 0.5) * TILE, py = f.y * TILE + 6 - f.t * 44;
    c.globalAlpha = Math.max(0, 1 - f.t * 0.85);
    c.font = "bold 25px Trebuchet MS";
    c.lineWidth = 5; c.strokeStyle = "#140e24";
    c.strokeText(f.text, px, py);
    c.fillStyle = f.color; c.fillText(f.text, px, py);
    c.globalAlpha = 1;
  }
  c.restore();
  // vignette
  const v = c.createRadialGradient(456, 342, 330, 456, 342, 640);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,6,22,0.34)");
  c.fillStyle = v; c.fillRect(0, 0, COLS * TILE, ROWS * TILE);
}
export { tileChar };
