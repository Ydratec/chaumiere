// Tout le son du jeu, fabriqué sur place : bruits, ambiance de chaque monde, musique de chef. Aucun fichier.
// `mode` : 2 tout, 1 les bruits seulement, 0 rien.
const R = Math.random, T = 1.059463; // un demi-ton
let A = null, out, sfx, music, hall, hiss_, mode = 2, scene = "", next = 0, beat = 0, bed = [];

function ready() {
  if (A) return true;
  try {
    A = new AudioContext(); out = A.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.connect(A.destination);
    sfx = A.createGain(); music = A.createGain(); sfx.connect(out); music.connect(out);
    hiss_ = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = hiss_.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const echo = A.createDelay(1), back = A.createGain(), soft = A.createBiquadFilter(); echo.delayTime.value = 0.37; back.gain.value = 0.42; soft.frequency.value = 1500; hall = A.createGain(); hall.connect(echo); echo.connect(soft).connect(back).connect(echo); soft.connect(music); // un écho, comme dans une grotte
    level();
  } catch { A = null; }
  return !!A;
}
function level() { if (!A) return; sfx.gain.setTargetAtTime(mode ? 0.8 : 0, A.currentTime, 0.05); music.gain.setTargetAtTime(mode > 1 ? 0.5 : 0, A.currentTime, 0.15); }
export function volume(m) { mode = m; level(); }
/** Les navigateurs n'autorisent le son qu'après un geste, et l'arrêtent en arrière-plan. */
export function wake() { if (ready() && A.state !== "running" && !document.hidden) A.resume().catch(() => {}); }
document.addEventListener("visibilitychange", () => (document.hidden ? A?.suspend() : A?.resume())?.catch(() => {}));

const ramp = (g, t, v, len, rise = 0.004) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + rise + len); };
/** Une note qui glisse de f à to. */
function tone(f, to, len, v, { type = "sine", at = 0, into = sfx, rise } = {}) {
  const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); ramp(g, t, v, len, rise); o.connect(g).connect(into); o.start(t); o.stop(t + len + 0.1 + (rise ?? 0)); return g;
}
/** Un souffle filtré, qui glisse de f à to. */
function air(f, to, len, v, { q = 1.2, at = 0, into = sfx, rise } = {}) {
  const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = hiss_; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); ramp(g, t, v, len, rise); s.connect(b).connect(g).connect(into); s.start(t, R() * 1.5); s.stop(t + len + 0.1 + (rise ?? 0));
}
const w = (k = 0.08) => 1 + (R() - 0.5) * 2 * k; // jamais deux fois exactement le même bruit

/** Ce que chaque arme fait entendre. */
const SHOTS = {
  arc: () => { tone(330 * w(), 120, 0.1, 0.16, { type: "triangle" }); air(2600, 900, 0.09, 0.16); }, fronde: () => { air(1500 * w(), 500, 0.07, 0.24); tone(210 * w(), 90, 0.06, 0.14, { type: "triangle" }); },
  arbalete: () => { tone(170 * w(0.04), 55, 0.13, 0.3, { type: "triangle" }); air(3200, 1200, 0.05, 0.3); },
  epee: () => air(900 * w(), 3000, 0.13, 0.28, { q: 1.6, rise: 0.03 }), dague: () => air(2200 * w(), 4200, 0.07, 0.18, { q: 2, rise: 0.015 }), hache: () => { air(300 * w(), 1300, 0.22, 0.42, { rise: 0.06 }); tone(90, 50, 0.16, 0.2); }, lance: () => air(1500 * w(), 2600, 0.1, 0.26, { q: 3, rise: 0.02 }),
  sceptre: () => { tone(392 * w(0.02), 784, 0.3, 0.1); tone(588 * w(0.02), 1176, 0.25, 0.06, { at: 0.04 }); },
  baguette: () => tone(880 * w(0.06), 1320, 0.12, 0.08),
};
const SOUNDS = {
  ...SHOTS,
  hit: () => { air(700 * w(0.2), 260, 0.06, 0.26); tone(190 * w(0.12), 80, 0.07, 0.17, { type: "triangle" }); }, crit: () => { air(1400, 300, 0.12, 0.4); tone(740 * w(0.03), 370, 0.14, 0.13, { type: "triangle" }); },
  "h-hache": () => { tone(130 * w(), 42, 0.2, 0.42, { type: "triangle" }); air(620, 140, 0.16, 0.5, { q: 0.7 }); air(2600, 1200, 0.03, 0.24, { q: 3 }); }, "h-epee": () => { air(2400 * w(), 700, 0.08, 0.3, { q: 1.6 }); tone(230 * w(), 90, 0.07, 0.14, { type: "triangle" }); }, "h-dague": () => air(3600 * w(), 1500, 0.04, 0.24, { q: 2.5 }), "h-lance": () => { air(1800 * w(), 420, 0.07, 0.32, { q: 2 }); tone(260 * w(), 70, 0.08, 0.18, { type: "triangle" }); },
  "h-arc": () => { tone(290 * w(), 130, 0.05, 0.2, { type: "triangle" }); air(1500 * w(), 500, 0.04, 0.24, { q: 2 }); }, "h-arbalete": () => { tone(170 * w(), 50, 0.14, 0.36, { type: "triangle" }); air(1300, 260, 0.09, 0.42); }, "h-fronde": () => { air(1000 * w(), 700, 0.035, 0.34, { q: 4 }); tone(400 * w(), 210, 0.04, 0.12, { type: "triangle" }); },
  "h-sceptre": () => { tone(660 * w(0.02), 990, 0.22, 0.1); tone(180, 80, 0.12, 0.18, { type: "triangle" }); }, "h-baguette": () => tone(1180 * w(0.05), 790, 0.08, 0.08),
  die: () => { air(900 * w(0.2), 130, 0.28, 0.3, { q: 0.8 }); tone(240 * w(0.2), 60, 0.24, 0.13, { type: "triangle" }); }, bigdie: () => { tone(120, 28, 1.5, 0.5); air(700, 70, 1.6, 0.6, { q: 0.5 }); [392, 494, 587, 784].forEach((f, i) => tone(f, f, 1.2, 0.12, { type: "triangle", at: 0.5 + i * 0.14 })); },
  ouch: () => { tone(150, 52, 0.22, 0.46, { type: "triangle" }); air(420, 160, 0.16, 0.4, { q: 0.8 }); }, dash: () => air(700 * w(), 2900, 0.2, 0.32, { q: 0.9, rise: 0.05 }),
  xp: () => { const f = 880 * T ** ([0, 2, 4, 7, 9][(R() * 5) | 0]); tone(f, f * 1.02, 0.1, 0.05); }, seve: () => { tone(420 * w(0.04), 640, 0.13, 0.12); }, coeur: () => [523, 784].forEach((f, i) => tone(f, f, 0.26, 0.12, { at: i * 0.08 })),
  bois: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.42, 0.11, { type: "triangle", at: i * 0.07 })); air(1900, 1300, 0.05, 0.3); },
  niveau: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, 0.55, 0.12, { type: "triangle", at: i * 0.075 })), bonus: () => [330, 494, 659].forEach((f, i) => tone(f, f, 0.5, 0.11, { type: "triangle", at: i * 0.06 })),
  jarre: () => { for (let i = 0; i < 4; i++) air((2200 + R() * 2400), 1500, 0.05, 0.26, { q: 5, at: i * 0.022 }); }, porte: () => { air(240, 120, 0.8, 0.5, { q: 0.8, rise: 0.12 }); tone(70, 48, 0.8, 0.26, { rise: 0.08 }); },
  pierre: () => { tone(196, 194, 0.7, 0.2, { type: "triangle" }); tone(294, 292, 0.7, 0.13, { at: 0.05 }); air(500, 220, 0.16, 0.4); }, boom: () => { tone(110, 34, 0.4, 0.5); air(900, 100, 0.42, 0.5, { q: 0.5 }); }, foudre: () => { air(5200, 700, 0.18, 0.4, { q: 0.7 }); tone(900, 90, 0.12, 0.09, { type: "sawtooth" }); },
  bloc: () => { tone(620 * w(), 560, 0.12, 0.13, { type: "square" }); air(3100, 2000, 0.05, 0.22, { q: 4 }); }, terre: () => { air(260, 90, 0.24, 0.55, { q: 0.7 }); tone(80, 40, 0.18, 0.28); }, rage: () => { tone(82, 58, 0.9, 0.4, { type: "sawtooth", rise: 0.12 }); air(300, 700, 0.8, 0.4, { rise: 0.2 }); },
  tele: () => tone(900, 260, 0.2, 0.08), rayon: () => { tone(1100, 160, 0.3, 0.11, { type: "sawtooth" }); air(3000, 500, 0.28, 0.34); }, fleur: () => { air(1200, 2600, 0.14, 0.2); tone(660, 990, 0.16, 0.07); },
  paye: () => [988, 1319].forEach((f, i) => tone(f, f, 0.16, 0.08, { type: "triangle", at: i * 0.07 })), perdu: () => [330, 311, 233, 165].forEach((f, i) => tone(f, f * 0.99, 0.6, 0.15, { type: "triangle", at: i * 0.2 })), gagne: () => [392, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.6, 0.14, { type: "triangle", at: [0, 0.12, 0.24, 0.36, 0.5, 0.7][i] })),
  touche: () => air(1500 * w(), 900, 0.035, 0.2, { q: 2 }),
};
const GAP = { hit: 0.045, xp: 0.05, die: 0.06, terre: 0.06, seve: 0.06, bloc: 0.08 }, heard = {}; // dix coups d'un coup ne font pas dix fois le bruit
export function play(k) { if (!mode || A?.state !== "running" || !SOUNDS[k] || A.currentTime - (heard[k] ?? -1) < (GAP[k] ?? (k?.startsWith("h-") ? 0.045 : 0.03))) return; heard[k] = A.currentTime; SOUNDS[k](); }
/** Un craquement de bois. */
export function noise(len, f, v) { wake(); if (mode && A) air(f, f * 0.8, len, v * 1.3); }
/** Une note de plus en plus haute : le compte des reliques. */
export function blip(i) { wake(); if (mode && A) tone(392 * 1.19 ** i, 400 * 1.19 ** i, 0.16, 0.14, { type: "triangle" }); }

// ---------- ambiance et musique ----------
/** Par monde (même ordre que WORLDS) : note de fond, gamme en demi-tons, vent [fréquence, force], pause entre les notes, timbre. */
const PLACES = [
  { root: 110, scale: [0, 1, 4, 5, 7, 8, 10], wind: [420, 0.1], rest: 1.5, type: "triangle" }, { root: 98, scale: [0, 2, 3, 7, 9, 12], wind: [210, 0.16], rest: 1.9, type: "sine" }, { root: 123.5, scale: [0, 2, 4, 7, 11, 14], wind: [900, 0.07], rest: 2.3, type: "sine" },
  { root: 103.8, scale: [0, 2, 3, 7, 8, 12], wind: [520, 0.05], rest: 1.3, type: "triangle" }, { root: 92.5, scale: [0, 1, 4, 5, 8, 11], wind: [260, 0.08], rest: 2, type: "triangle" }, { root: 82.4, scale: [0, 1, 3, 6, 7, 10], wind: [160, 0.2], rest: 2.2, type: "triangle" },
  { root: 87.3, scale: [0, 3, 5, 7, 10, 12], wind: [330, 0.09], rest: 1.6, type: "sine" }, { root: 77.8, scale: [0, 1, 3, 5, 6, 10], wind: [140, 0.26], rest: 1.8, type: "triangle" }, { root: 130.8, scale: [0, 2, 4, 6, 9, 11, 14], wind: [1100, 0.13], rest: 1.5, type: "sine" }, { root: 116.5, scale: [0, 2, 5, 7, 9, 14, 16], wind: [240, 0.05], rest: 2.6, type: "sine" },
];
let place = PLACES[0], step_ = 3;
/** Le lieu : son bourdon et son vent, en fondu. boss : la musique de combat remplace les notes éparses. */
export function setScene(world, boss = false) {
  const key = `${world}.${boss}`; if (!A || A.state !== "running" || key === scene) return; const t = A.currentTime, moved = place !== PLACES[world] || !bed.length; scene = key; place = PLACES[world]; next = t + 0.4; beat = 0; if (!moved) return;
  for (const [n, g] of bed) { g.gain.setTargetAtTime(0, t, 0.6); n.stop(t + 4); } bed = [];
  const hold = (n, v, f) => { const g = A.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(v, t, 1.6); if (f) n.connect(f).connect(g); else n.connect(g); g.connect(music); n.start(); bed.push([n, g]); return g; };
  for (const [m, v] of [[1, 0.11], [1.004, 0.1], [1.5, 0.045]]) { const o = A.createOscillator(); o.type = "triangle"; o.frequency.value = place.root * m; hold(o, v); }
  const s = A.createBufferSource(), f = A.createBiquadFilter(), wave = A.createOscillator(), deep = A.createGain(); s.buffer = hiss_; s.loop = true; f.type = "bandpass"; f.Q.value = 0.8; f.frequency.value = place.wind[0]; wave.frequency.value = 0.11; deep.gain.value = place.wind[0] * 0.45; wave.connect(deep).connect(f.frequency); wave.start(); s.onended = () => wave.stop(); hold(s, place.wind[1], f);
}
const note = (i, oct = 2) => place.root * oct * T ** (place.scale[((i % place.scale.length) + place.scale.length) % place.scale.length] + 12 * Math.floor(i / place.scale.length));
/** À appeler souvent : écrit la suite de la musique un peu en avance. */
export function tick() {
  if (!A || A.state !== "running" || mode < 2 || !scene) return; const now = A.currentTime; if (next < now - 1) next = now;
  while (next < now + 0.3) {
    const at = Math.max(0, next - now);
    if (scene.endsWith("false")) { step_ = Math.max(-2, Math.min(9, step_ + Math.round((R() - 0.5) * 5))); const f = note(step_, 2); tone(f, f, 1.6, 0.1, { type: place.type, at, into: music, rise: 0.02 }); tone(f, f, 1.2, 0.07, { type: place.type, at, into: hall, rise: 0.02 }); next += place.rest * (R() < 0.35 ? 0.5 : 1) * (0.85 + R() * 0.3); }
    else { // le chef : tambours, basse obstinée, et un motif qui monte toutes les deux mesures
      const b = beat++ % 32, bar = b % 8; if (bar === 0 || bar === 3 || bar === 6) { tone(105, 38, 0.24, 0.5, { at, into: music }); } if (bar === 4) air(900, 300, 0.12, 0.34, { at, into: music, q: 0.7 }); if (b % 2) air(5200, 4200, 0.03, 0.09, { at, into: music });
      const low = note([0, 0, 2, 0, 0, 0, 4, 1][bar] - (b > 23 ? 1 : 0), 1); tone(low, low, 0.17, 0.2, { type: "sawtooth", at, into: music });
      if (b % 4 === 0 || b > 23) { const f = note([4, 2, 5, 4, 7, 5, 4, 1][(b >> 2) % 8] + (b > 23 ? bar : 0), 2); tone(f, f, 0.34, 0.12, { type: "triangle", at, into: music }); tone(f, f, 0.3, 0.05, { type: "triangle", at, into: hall }); } next += 0.2;
    }
  }
}
/** Pour les essais : le volume de sortie sur un court instant. */
export function meter() { const n = A.createAnalyser(), d = new Float32Array(2048); n.fftSize = 2048; out.connect(n); return () => { n.getFloatTimeDomainData(d); return { peak: Math.max(...d.map(Math.abs)), rms: Math.sqrt(d.reduce((a, b) => a + b * b, 0) / d.length), state: A.state }; }; }
