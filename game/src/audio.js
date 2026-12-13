// Tiny WebAudio synth — no audio files, everything generated.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* sound is optional */ }
}

export function sfx(name) {
  switch (name) {
    case "step": tone(220, 0.07, "triangle", 0.05, 160); break;
    case "select": tone(660, 0.08, "sine", 0.07, 880); break;
    case "hit": tone(180, 0.16, "sawtooth", 0.13, 60); tone(900, 0.05, "square", 0.04, 300); break;
    case "bash": tone(110, 0.22, "sawtooth", 0.16, 45); break;
    case "volley": tone(1200, 0.18, "sine", 0.08, 500); tone(1500, 0.14, "sine", 0.06, 700, 0.07); break;
    case "heal": [523, 659, 784].forEach((f, i) => tone(f, 0.22, "sine", 0.08, null, i * 0.09)); break;
    case "fall": tone(320, 0.4, "triangle", 0.12, 70); break;
    case "horn": tone(196, 0.5, "sawtooth", 0.1); tone(294, 0.6, "sawtooth", 0.1, null, 0.18); break;
    case "win": [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.11, null, i * 0.13)); break;
    case "lose": [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.1, null, i * 0.16)); break;
    case "deny": tone(140, 0.12, "square", 0.06, 110); break;
  }
}
