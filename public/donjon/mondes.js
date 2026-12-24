// L'apparence des mondes. Pour en ajouter un : une fiche dans SCENES, son nom et son terrain dans WORLDS (sim.js), un motif de sol dans decor.js
// (ou un motif existant), et si on veut des créatures à part : une tête dans `feature`, un boss dans BOSS.
import { ell, shape, stroke } from "./hero.js";
import { SHAPE } from "./decor.js";
const R = Math.random, TAU = Math.PI * 2;

/**
 * sky : [haut du ciel, horizon, soleil, sol clair, sol sombre, ombre, falaise, reliefs lointains]
 * ink : contours et texte ; body/bodyD/mask : créatures ; accent : danger ; stone : [dessus, face, face sombre]
 * ambient(emit, dt) : ce qui flotte dans l'air ; dust : ce que soulèvent les pas ; burst : ce que devient un monstre vaincu
 */
export const SCENES = [
  {
    ground: 0, zone: 0, rays: 0.35, mist: 0.3,
    sky: ["#edc6a8", "#fbeeda", "#fff8e6", "#f3dcb8", "#dcb387", "#b27f6c", "#c08d6d", "#ddb091"],
    ink: "#54302b", body: "#8d5a4b", bodyD: "#6b4039", mask: "#fbeeda", accent: "#d4472f", stone: ["#f0d6b0", "#cf9f7a", "#a87459"], dust: "#f8e6c8", burst: ["#fbeeda", "#e9b98d", "#d9775a"],
    ambient(emit, dt) {
      if (R() < dt * 26) emit({ x: -60 + R() * 330, y: -20 + R() * 620, vx: 130 + R() * 120, vy: 8 + R() * 14, life: 1.5, size: 16 + R() * 18, color: "#fff6e2", alpha: 0.5, shape: SHAPE.streak, rot: 0.08 });
      if (R() < dt * 14) emit({ x: -20 + R() * 340, y: R() * 580, vx: 50 + R() * 60, vy: -6 + R() * 10, life: 3, size: 1.3, color: "#fffaf0", alpha: 0.9, shape: SHAPE.dot, sway: 14 });
      if (R() < dt * 0.55) emit({ x: -30, y: R() * 480, vx: 62 + R() * 40, vy: 8 + R() * 12, life: 6, size: 6.5, color: "#cf5b43", alpha: 0.9, shape: SHAPE.petal, rot: R() * 6, spin: 1.6, sway: 30 }); // lambeaux de tissu
    },
  },
  {
    ground: 1, zone: 1, rays: 1, mist: 0.18,
    sky: ["#a8d0cf", "#e4f3e9", "#fcffe9", "#cfe6da", "#97c3bd", "#558a91", "#5d9093", "#93c0bf"],
    ink: "#1e4650", body: "#4b8590", bodyD: "#33646f", mask: "#eefaf0", accent: "#e0673f", stone: ["#bcdcd0", "#7fb0aa", "#578a8c"], dust: "#effaf2", burst: ["#eefaf0", "#a7d8cf", "#f2b79c"],
    ambient(emit, dt) {
      if (R() < dt * 7) emit({ x: R() * 320, y: 60 + R() * 540, vy: -26 - R() * 26, life: 4, size: 2 + R() * 4, color: "#ffffff", alpha: 0.75, shape: SHAPE.bubble, sway: 12, rot: R() * 6 });
      if (R() < dt * 16) emit({ x: R() * 320, y: R() * 580, vx: -8 + R() * 16, vy: -6 + R() * 10, life: 4, size: 1.2 + R(), color: "#fdfff0", alpha: 0.8, shape: SHAPE.dot, sway: 8 });
      if (R() < dt * 0.35) { const y = 60 + R() * 460, d = R() < 0.5 ? 1 : -1; for (let i = 0; i < 9; i++) emit({ x: (d > 0 ? -20 : 340) - d * R() * 50, y: y + R() * 40, vx: d * (52 + R() * 8), life: 7.5, size: 4, color: i % 3 ? "#5d9aa2" : "#f0a584", alpha: 0.6, shape: SHAPE.petal, rot: 0, sway: 5 }); } // banc de poissons
    },
  },
  {
    ground: 2, zone: 2, rays: 0.3, mist: 0.42,
    sky: ["#b9c8e4", "#f3eef4", "#fffaf2", "#dfe4f3", "#aebbdc", "#6f7fb0", "#8f9cbf", "#b0bedd"],
    ink: "#313a63", body: "#6d7cab", bodyD: "#4c5a88", mask: "#ffffff", accent: "#c2447a", stone: ["#e6ecf9", "#93a4cd", "#6c7db0"], dust: "#ffffff", burst: ["#ffffff", "#c9d6f2", "#e7a9c4"],
    ambient(emit, dt) {
      if (R() < dt * 42) emit({ x: -80 + R() * 400, y: -40 + R() * 500, vx: 34 + R() * 34, vy: 42 + R() * 40, life: 3.4, size: 1.2 + R() * 2.2, color: "#ffffff", alpha: 0.95, shape: SHAPE.dot, sway: 22, rot: R() * 6 });
      if (R() < dt * 5) emit({ x: -80 + R() * 300, y: R() * 560, vx: 150, vy: 34, life: 1.4, size: 26, color: "#ffffff", alpha: 0.55, shape: SHAPE.streak, rot: 0.22 });
    },
  },
  {
    ground: 3, zone: 3, rays: 0.25, mist: 0.36,
    sky: ["#867eb2", "#ecc8c4", "#ffe7c0", "#b9b6d2", "#8583af", "#544f7e", "#5b5686", "#9288b6"],
    ink: "#2c2650", body: "#5a5389", bodyD: "#403a6a", mask: "#ffe9c4", accent: "#e8563f", stone: ["#c5c2da", "#827fac", "#5f5a8a"], dust: "#d8d5ea", burst: ["#ffe7c0", "#ffc978", "#cbb9ea"],
    ambient(emit, dt) {
      if (R() < dt * 8) emit({ x: R() * 320, y: 20 + R() * 560, vx: -10 + R() * 20, vy: -12 - R() * 8, life: 4.5, size: 7, color: "#ffd27d", alpha: 0.75, sway: 20, glow: 0.7, pulse: 3 + R() * 3, rot: R() * 6 }); // lucioles
      if (R() < dt * 5) emit({ x: -40 + R() * 330, y: -40 + R() * 460, vx: 16 + R() * 14, vy: 24 + R() * 14, life: 5, size: 4, color: R() < 0.6 ? "#f6c3cf" : "#fbe5dc", alpha: 0.9, shape: SHAPE.petal, rot: R() * 6, spin: 1.2, sway: 22 });
      if (R() < dt * 0.3) emit({ x: R() * 320, y: 590, vx: 5, vy: -24, life: 14, size: 9, end: 5, color: "#ffb765", alpha: 0.85, glow: 0.35, sway: 9 }); // lanterne qui s'envole
    },
  },
  {
    ground: 4, zone: 3, rays: 0.75, mist: 0.24, // le temple : pierre mauve à l'ombre, puits de lumière dorée
    sky: ["#8c7f9c", "#ecd2b6", "#ffeab6", "#dcc7b6", "#a3909c", "#5d4f70", "#6f5d79", "#95859e"],
    ink: "#3a2c48", body: "#75628a", bodyD: "#56466c", mask: "#ffe6ae", accent: "#d9552f", stone: ["#e6d2ba", "#a994a0", "#7b6883"], dust: "#f0dfc6", burst: ["#ffe6ae", "#d9b98a", "#a08bb4"],
    ambient(emit, dt) {
      if (R() < dt * 20) emit({ x: R() * 340, y: R() * 580, vx: 6 + R() * 8, vy: 5 + R() * 9, life: 4, size: 1.3, color: "#fff0c4", alpha: 0.9, shape: SHAPE.dot, sway: 12 });
      if (R() < dt * 2.2) emit({ x: R() * 320, y: -20 + R() * 200, vy: 46, life: 2.6, size: 2.2, color: "#f0d9ae", alpha: 0.8, shape: SHAPE.dot }); // filets de sable
      if (R() < dt * 3) emit({ x: R() < 0.5 ? R() * 30 : 290 + R() * 30, y: R() * 560, vy: -26, life: 1.4, size: 6, color: "#ffb45e", alpha: 0.7, glow: 0.6, sway: 8 });
    },
  },
  {
    ground: 5, zone: 0, rays: 0.18, mist: 0.4, // le nid : galeries d'ambre sous la dune
    sky: ["#6d3a44", "#dd9470", "#ffdca0", "#c98a6e", "#8a4e4e", "#472838", "#582f3c", "#84474a"],
    ink: "#34182a", body: "#7a3d4a", bodyD: "#562838", mask: "#ffd99a", accent: "#ff6a3a", stone: ["#e0a070", "#a35c50", "#6f3a42"], dust: "#e6b48c", burst: ["#ffd99a", "#e08a54", "#a34d58"],
    ambient(emit, dt) {
      if (R() < dt * 9) emit({ x: R() * 320, y: 20 + R() * 560, vx: -6 + R() * 12, vy: -12 - R() * 10, life: 4, size: 5, color: "#ffb04e", alpha: 0.75, glow: 0.7, sway: 16, pulse: 3 + R() * 3, rot: R() * 6 }); // spores
      if (R() < dt * 8) emit({ x: R() * 320, y: -20 + R() * 300, vy: 60 + R() * 40, life: 2.4, size: 1.8, color: "#f0c090", alpha: 0.7, shape: SHAPE.dot });
    },
  },
];

const wind = (t, k = 0) => Math.sin(t * 1.7 + k) * 0.6 + Math.sin(t * 3.1 + k * 2) * 0.4;

// ---------- obstacles ----------
/** Hasard toujours pareil pour un même lieu : un rocher garde sa forme. */
const dice = (n) => () => { n = (Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const poly = (P, close = true) => { const p = new Path2D(); P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; };
const veil = (g, x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const l = g.createRadialGradient(0, 0, 0.2, 0, 0, 1); l.addColorStop(0, c); l.addColorStop(1, `${c}00`); g.globalAlpha = a; g.fillStyle = l; g.fillRect(-1, -1, 2, 2); g.restore(); };
/** Un rocher à facettes, posé en (c, base) : soleil en haut à droite, pied fondu dans le sol. */
function rock(g, W, c, base, a, h, r, sharp = 0) {
  const [top, face, dark] = W.stone, j = (k) => (r() - 0.5) * k, T = sharp ? 0.1 : 0.34;
  const P = [[-a, 1], [-a * 1.04 + j(a * 0.1), -h * 0.36 + j(4)], [-a * (0.8 - sharp * 0.25) + j(a * 0.16), -h * 0.74 + j(4)], [-a * T + j(a * 0.24), -h], [a * T + j(a * 0.24), -h * (0.97 - r() * 0.1)], [a * (0.82 - sharp * 0.25) + j(a * 0.14), -h * 0.7 + j(4)], [a * 1.04 + j(a * 0.1), -h * 0.32 + j(4)], [a, 1], [a * 0.4, 4], [-a * 0.45, 4]].map(([x, y]) => [c + x, base + y]);
  const l = g.createLinearGradient(0, base - h, 0, base + 3); l.addColorStop(0, face); l.addColorStop(0.62, dark); l.addColorStop(1, W.sky[4]); g.lineJoin = "round"; g.fillStyle = g.strokeStyle = l; g.lineWidth = 3; g.fill(poly(P)); g.stroke(poly(P));
  const m = [c - a * 0.3 + j(a * 0.3), base - h * 0.5], q = [c + a * 0.42 + j(a * 0.2), base - h * 0.55]; g.save(); g.clip(poly(P));
  g.globalAlpha = 0.85; g.fillStyle = top; g.fill(poly([P[2], P[3], P[4], P[5], q, m])); g.globalAlpha = 0.5; g.fillStyle = face; g.fill(poly([q, P[5], P[6], P[7], P[8]])); g.globalAlpha = 0.5; g.fillStyle = W.sky[5]; g.fill(poly([P[0], P[1], P[2], m, P[9]]));
  g.globalAlpha = 0.45; g.strokeStyle = W.sky[5]; g.lineWidth = 1.1; g.stroke(poly([m, [m[0] + a * 0.16, base - h * 0.3], [m[0] - a * 0.02, base - h * 0.12]], false)); g.stroke(poly([q, [q[0] - a * 0.1, base - h * 0.32]], false)); g.restore();
  g.save(); g.globalAlpha = a < 7 ? 0.35 : 0.9; g.strokeStyle = W.sky[2]; g.lineWidth = a < 7 ? 0.8 : 1.3; g.stroke(poly([P[3], P[4], P[5], P[6]], false)); g.restore();
}
/** Une pierre taillée d'un mur en ruine, plus ou moins cassée. */
function hewn(g, W, x0, x1, back, base, h, r, glyph) {
  const [top, face, dark] = W.stone, a = r() * 5, b = r() * 5, l = g.createLinearGradient(0, base - h, 0, base + 2); l.addColorStop(0, face); l.addColorStop(0.7, dark); l.addColorStop(1, W.sky[4]);
  const F = poly([[x0, base + 1], [x0 + 0.5, base - h + a], [(x0 + x1) / 2, base - h + (a + b) / 2 + r() * 2], [x1 - 0.5, base - h + b], [x1, base + 1]]); g.lineJoin = "round"; g.fillStyle = g.strokeStyle = l; g.lineWidth = 1.5; g.fill(F); g.stroke(F);
  const U = poly([[x0 + 0.5, base - h + a], [x0 + 2.5, back - h + b], [x1 - 1.5, back - h + a], [x1 - 0.5, base - h + b], [(x0 + x1) / 2, base - h + (a + b) / 2 + 1]]); g.fillStyle = g.strokeStyle = top; g.fill(U); g.stroke(U);
  g.save(); g.globalAlpha = 0.5; g.strokeStyle = W.sky[5]; g.lineWidth = 1.2; g.stroke(poly([[x0, base], [x0 + 0.5, base - h + a]], false)); if (glyph) { const c = (x0 + x1) / 2, y = base - h * 0.5; g.stroke(ell(c, y, 3.6, 3.6)); g.stroke(poly([[c, y - 6], [c, y + 6]], false)); } else g.stroke(poly([[x0 + 5, base - h + 7], [x0 + 9, base - h + 13], [x0 + 6, base - h + 18]], false)); g.restore();
  g.save(); g.globalAlpha = 0.8; g.strokeStyle = W.sky[2]; g.lineWidth = 1.1; g.stroke(poly([[x1 - 1.5, back - h + a], [x1 - 0.5, base - h + b]], false)); g.restore();
}
/** Touffe, éclat, corail, racine : ce qui pousse au pied des pierres et par terre. */
function tuft(g, W, k, x, y, s, r) {
  if (k === 0 || k === 3 || k === 4 && r() < 0.35) { const c = k === 3 ? ["#4d6a62", "#7f9a86", "#a9bfa0"] : [W.sky[5], W.bodyD, W.stone[1]]; for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 1.7 + (r() - 0.5) * 0.3, l = s * (8 + r() * 6); stroke(g, `M${x + i - 2.5} ${y}Q${x + i - 2.5 + Math.sin(a) * l * 0.35} ${y - l * 0.7} ${x + Math.sin(a) * l} ${y - Math.cos(a) * l}`, c[i % 3], 1.3); } }
  else if (k === 1) for (let i = 0; i < 4; i++) { const a = (i / 3 - 0.5) * 1.5, l = s * (9 + r() * 8), X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l, c = i % 2 ? "#d98a70" : "#4f9484"; stroke(g, `M${x} ${y}Q${x} ${y - l * 0.5} ${X} ${Y}M${(x + X) / 2} ${(y + Y) / 2}l${3 * s} ${-4 * s}`, c, 2.2); g.fillStyle = c; g.fill(ell(X, Y, 1.7, 1.7)); }
  else if (k === 2) for (const [q, l] of [[-4, 9], [0, 15], [4, 8]]) { shape(g, `M${x + q * s - 2.6} ${y}L${x + q * s * 1.6} ${y - l * s}L${x + q * s + 2.6} ${y}Z`, W.stone[1], 0); stroke(g, `M${x + q * s * 1.6} ${y - l * s}L${x + q * s + 2} ${y - 1}`, "#ffffff", 1); }
  else if (k === 5) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.7 + (r() - 0.5) * 0.4, l = s * (9 + r() * 9); stroke(g, `M${x + i * 3 - 3} ${y}Q${x + Math.sin(a) * l * 0.2} ${y - l * 0.8} ${x + Math.sin(a) * l + 3} ${y - Math.cos(a) * l}`, W.bodyD, 2.2); veil(g, x + Math.sin(a) * l + 3, y - Math.cos(a) * l, 5, 5, "#ffb04e", 0.7); }
  else for (let i = 0; i < 2; i++) rock(g, W, x + i * 7 - 3, y + i, 3.5 + r() * 2, 5 + r() * 4, r);
}
const BASE = ["#f3dcb8", "#6fa79c", "#ffffff", "#73907f", "#d9c3ae", "#8a4e4e"], images = new Map(); // ce qui s'amasse au pied ; et les obstacles déjà dessinés
const MX = 34, MT = 64, MB = 24;
function build(g, w, W, k, r) {
  const { x, y } = w, X = x + w.w, Y = y + w.h, ruin = k === 1 || k === 4, cut = (l, n) => { const v = Array.from({ length: n }, () => 0.7 + r() * 0.6), s = v.reduce((a, b) => a + b, 0); let q = 0; return v.map((o) => [q, (q += (o / s) * l)]); };
  veil(g, x + w.w / 2, Y - 2, w.w / 2 + 28, 19, BASE[k], 0.75);
  if (ruin) for (const [a, b] of cut(w.h, Math.max(1, Math.round(w.h / 34)))) for (const [u, v] of cut(w.w, Math.max(1, Math.round(w.w / 26)))) hewn(g, W, x + u, x + v, y + a, y + b, 24 + r() * (r() < 0.35 ? 26 : 9), r, r() < 0.3);
  else if (w.w >= 56 && w.h >= 56) { rock(g, W, x + w.w * 0.3, y + w.h * 0.55, w.w * 0.32, w.h * 0.6 + 14, r, k === 5); rock(g, W, x + w.w * 0.58, Y - 4, w.w * 0.45, w.h + 15, r, k === 5); rock(g, W, x + w.w * 0.2, Y, w.w * 0.22, 26, r); }
  else for (const [a, b] of cut(w.h, Math.max(1, Math.round(w.h / 36)))) for (const [u, v] of cut(w.w, Math.max(1, Math.round(w.w / 34)))) rock(g, W, x + (u + v) / 2, y + b, (v - u) / 2 + 2.5, b - a + 13 + r() * 16, r, k === 5);
  if (k === 2) { g.save(); g.globalCompositeOperation = "source-atop"; const l = g.createLinearGradient(0, y - 30, 0, y + 4); l.addColorStop(0, "#ffffff"); l.addColorStop(0.55, "#ffffffcc"); l.addColorStop(1, "#ffffff00"); g.fillStyle = l; g.fillRect(x - MX, y - MT, w.w + 2 * MX, MT + 6); g.restore(); }
  if (k === 3 || k === 1) { g.save(); g.globalCompositeOperation = "source-atop"; for (let i = 0; i < w.w / 9; i++) veil(g, x + r() * w.w, y - 14 + r() * (w.h + 8), 8 + r() * 8, 4 + r() * 4, k === 3 ? "#7f9f7c" : "#5fa08f", 0.75); g.restore(); } // mousse, algues
  g.save(); g.globalCompositeOperation = "source-atop"; const l = g.createLinearGradient(0, Y - 15, 0, Y + 3); l.addColorStop(0, `${BASE[k]}00`); l.addColorStop(1, `${BASE[k]}cc`); g.fillStyle = l; g.fillRect(x - MX, Y - 16, w.w + 2 * MX, 40); g.restore(); // le pied prend la couleur du sol
  for (let i = 0; i < 2 + w.w / 26; i++) veil(g, x + r() * w.w, Y + 1 + r() * 3, 13 + r() * 12, 4.5 + r() * 3, BASE[k], 0.95); veil(g, x - 2, Y - 5, 12, 12, BASE[k], 0.8); // amas poussés par le vent
  for (let i = 0; i < 3; i++) { const q = r() < 0.5 ? x - 3 - r() * 10 : X + 3 + r() * 10; rock(g, W, q, Y - 4 + r() * 9, 2.5 + r() * 3.5, 4 + r() * 6, r); }
  tuft(g, W, k, x + 2 + r() * 8, Y + 3, 0.8 + r() * 0.4, r); if (w.w > 40) tuft(g, W, k, X - 4 - r() * 14, Y + 4, 0.7 + r() * 0.5, r);
}
/** L'image d'un obstacle, faite une fois puis gardée. */
function kept(g, key, x, y, w, h, paint) {
  const m = g.getTransform(), q = Math.min(3, Math.ceil(Math.hypot(m.a, m.b) * 2) / 2); let c = images.get(key);
  if (!c || c.q !== q) { c = document.createElement("canvas"); c.q = q; c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const o = c.getContext("2d"); o.setTransform(q, 0, 0, q, -x * q, -y * q); paint(o); if (images.size > 60) images.clear(); images.set(key, c); }
  g.drawImage(c, x, y, w, h);
}
const spot = (x, y, n = 0) => Math.round(x * 31 + (((y % 656) + 656) % 656) * 977 + n * 7919) + 1; // la salle quittée descend de 656 : elle garde ses formes
/** Un obstacle, et la petite vie qu'il porte (feu, lanterne, ambre). */
export function drawBlock(g, w, W, k, t) {
  const n = spot(w.x, w.y, w.w), c = w.x + w.w / 2, T = w.y - 16, live = n % 3 > 0;
  kept(g, `${k}|${n}|${w.h}`, w.x - MX, w.y - MT, w.w + 2 * MX, w.h + MT + MB, (o) => build(o, w, W, k, dice(n)));
  if (k === 4 && live) { const a = wind(t * 2.4, w.x) * 2; veil(g, c, T - 10, 44, 44, "#ffc56a", 0.7); shape(g, `M${c - 9} ${T - 3}H${c + 9}L${c + 4} ${T + 8}H${c - 4}Z`, W.bodyD, 0); shape(g, `M${c - 7} ${T - 3}Q${c - 6 + a} ${T - 11} ${c + a * 1.6} ${T - 21}Q${c + 8 + a} ${T - 10} ${c + 7} ${T - 3}Z`, "#ff9a45", 0); shape(g, `M${c - 3.5} ${T - 3}Q${c - 2} ${T - 8} ${c + a} ${T - 13}Q${c + 4} ${T - 7} ${c + 3.5} ${T - 3}Z`, "#fff0b0", 0); }
  if (k === 3 && live) { const a = wind(t * 0.7, w.x) * 3; stroke(g, `M${c - 12} ${T + 12}Q${c - 14} ${T - 26} ${c + 4} ${T - 28}`, W.bodyD, 2.6); stroke(g, `M${c + 4} ${T - 28}L${c + 4 + a * 0.4} ${T - 22}`, W.bodyD, 1); veil(g, c + 4 + a, T - 14, 40, 40, "#ffd98e", 0.75); shape(g, ell(c + 4 + a * 0.6, T - 15, 6, 7.5), "#ffe2a4", 1); stroke(g, `M${c + a * 0.6} ${T - 20}h8M${c + a * 0.6} ${T - 10}h8`, W.bodyD, 1.6); }
  if (k === 5 && live) for (const [q, u, v] of [[-8, 14, -4], [1, 22, 2], [9, 11, 5]]) { const e = c + q, b = 0.6 + 0.4 * Math.sin(t * 2 + w.x + q); veil(g, e, T - u * 0.3, 15, u * 0.9, "#ffb04e", 0.5 * b); shape(g, `M${e - 4} ${T + 9}L${e + v - 1.5} ${T - u + 4}L${e + v + 1.5} ${T - u + 6}L${e + 5} ${T + 9}Z`, "#e8923a", 0.8); stroke(g, `M${e} ${T + 5}L${e + v} ${T - u + 8}`, "#ffe2a0", 1.2); }
}
/** Ce qui traîne au sol d'une salle, sans gêner : touffes, cailloux. */
export function drawLitter(g, W, k, x, y, n) { kept(g, `s${k}|${n % 9}`, x - 16, y - 24, 32, 32, (o) => { const r = dice(n % 9 + 3); veil(o, x, y, 13, 5, BASE[k], 0.5); if (n % 3) tuft(o, W, k, x, y, 0.65 + r() * 0.4, r); else for (let i = 0; i < 3; i++) rock(o, W, x - 7 + i * 6 + r() * 3, y + r() * 4 - 2, 2 + r() * 2.6, 3 + r() * 4, r); }); }
/** Une jarre à casser. */
export function drawPot(g, W, o, t) {
  const { x, y } = o, a = Math.sin(t * 2 + x) * 0.6; veil(g, x, y + 7, 15, 6, W.sky[5], 0.6); veil(g, x, y - 4, 20, 20, "#ffe2a0", 0.28 + a * 0.08);
  shape(g, `M${x - 5} ${y - 12}Q${x - 12} ${y - 6} ${x - 9} ${y + 3}Q${x - 6} ${y + 8} ${x} ${y + 8}T${x + 9} ${y + 3}Q${x + 12} ${y - 6} ${x + 5} ${y - 12}Z`, W.bodyD, 1.2); shape(g, `M${x + 1} ${y - 11}Q${x + 10} ${y - 6} ${x + 7.5} ${y + 2}Q${x + 5} ${y + 6} ${x + 1} ${y + 7}Q${x + 5} ${y - 2} ${x + 1} ${y - 11}Z`, W.body, 0); shape(g, ell(x, y - 12.5, 6.5, 2.4), W.body, 1);
  stroke(g, `M${x - 8} ${y - 3}Q${x} ${y} ${x + 8} ${y - 3}`, W.mask, 1.1); for (const q of [-3, 3]) { g.fillStyle = "#ffe2a0"; g.fill(ell(x + q, y + 2.4, 1.1, 1.9)); }
}
/** L'autel d'un sanctuaire : un jeune arbre pâle dans un cercle de pierres. */
export function drawAltar(g, W, o, t) {
  const { x, y } = o, b = o.used ? 0.25 : 1, r = dice(11); veil(g, x, y - 26, 90, 80, "#ffe9b4", 0.55 * b); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; if (Math.sin(a) < 0.25) rock(g, W, x + Math.cos(a) * 34, y + Math.sin(a) * 15, 5 + r() * 2.5, 9 + r() * 7, r); }
  const s = Math.sin(t * 1.3) * 1.2, d = `M${x - 1} ${y + 4}Q${x - 5} ${y - 22} ${x + s * 0.4} ${y - 40}M${x - 3} ${y - 14}Q${x - 16} ${y - 24} ${x - 21 + s} ${y - 40}M${x - 2} ${y - 24}Q${x + 12} ${y - 32} ${x + 18 + s} ${y - 48}M${x - 1} ${y + 3}Q${x - 9} ${y + 4} ${x - 15} ${y + 8}M${x} ${y + 3}Q${x + 8} ${y + 3} ${x + 14} ${y + 8}`; stroke(g, d, W.ink, 6); stroke(g, d, "#efe4cd", 3.6);
  for (let i = 0; i < 15; i++) { const [u, v] = [[0, -42], [-20, -42], [17, -49]][i % 3], a = i * 2.4, q = 4 + (i % 4) * 3; g.save(); g.translate(x + u + s + Math.cos(a) * q, y + v + Math.sin(a) * q * 0.8); g.rotate(a + s * 0.2); shape(g, "M0 0Q4 -4.500 10 0Q4 4.500 0 0Z", o.used ? W.stone[1] : i % 2 ? "#f7d37e" : "#ffeeb8", 0.8); g.restore(); }
  for (let i = 9; i--;) { const a = (i / 9) * TAU + 0.3; if (Math.sin(a) >= 0.25) rock(g, W, x + Math.cos(a) * 34, y + Math.sin(a) * 15, 5 + r() * 2.5, 9 + r() * 6, r); }
}

/** La porte : deux pierres levées, fermées par des branches qui se retirent quand la salle est finie. open : 0 à 1. */
export function drawGate(g, W, k, open, t) {
  const c = 160, [top, face, dark] = W.stone;
  if (open > 0.02) { const l = g.createLinearGradient(0, -58, 0, 10); l.addColorStop(0, `${W.sky[2]}00`); l.addColorStop(0.5, `${W.sky[2]}cc`); l.addColorStop(1, `${W.sky[2]}00`); g.save(); g.globalAlpha = open * (0.75 + 0.15 * Math.sin(t * 2.4)); g.fillStyle = l; g.fillRect(c - 34, -58, 68, 68); g.restore(); }
  for (let i = 0; i < 9 && open < 0.98; i++) { const q = i % 2 ? 1 : -1, y = 2 - i * 5.6, e = q * (36 - 74 * (1 - open)), d = `M${c + q * 38} ${y}Q${c + q * 14} ${y - 13 - (i % 3) * 4} ${c - e * -0.2} ${y - 5}T${c + e} ${y - 11 + (i % 4) * 3}`; stroke(g, d, W.bodyD, 5.4); stroke(g, d, "#8a6248", 3.4); if (open < 0.3) shape(g, `M${c + e * 0.4} ${y - 7}q5 -6 10 -1q-4 5 -10 1Z`, k === 2 ? "#ffffff" : k === 3 ? "#f0b6c6" : "#93b36a", 0.7); }
  for (const q of [-1, 1]) {
    const x = c + q * 45; shape(g, `M${x - 10} 9L${x - 8 + q} -44L${x - 3} -52L${x + 6} -49L${x + 8 + q} -30L${x + 10} 9Q${x} 14 ${x - 10} 9Z`, face, 0); shape(g, `M${x - 10} 9L${x - 8 + q} -44L${x - 3} -52L${x - 2} 11Z`, dark, 0); shape(g, `M${x - 8 + q} -44L${x - 3} -52L${x + 6} -49L${x + 2} -42Z`, top, 0); g.save(); g.globalAlpha = 0.6; stroke(g, `M${x + 6 + q} -46L${x + 8.5} 6`, W.sky[2], 1.3); g.restore();
    g.save(); g.globalAlpha = 0.35 + open * 0.65; stroke(g, `M${x + 2} -30V-8M${x + 2} -22L${x - 2} -27M${x + 2} -16L${x + 6} -21`, open > 0.5 ? W.accent : W.mask, 1.8); g.restore();
  }
}

// ---------- créatures ----------
/** Ce qui change d'un monde à l'autre : oreilles, cornes, nageoires. (x, y) : sommet de la tête, s : échelle */
function feature(g, W, k, x, y, s, t) {
  const f = (d, c) => { g.save(); g.translate(x, y); g.scale(s, s); shape(g, d, c, 1); g.restore(); }, a = wind(t, x) * 2;
  if (k === 0) f(`M-3 2Q-2 -7 ${9 + a} -10Q3 -5 4 2Z`, W.body);
  if (k === 1) { f(`M-5 3Q-13 -3 ${-14 + a} -9Q-5 -6 -2 1Z`, "#e79a7e"); f(`M5 3Q13 -3 ${14 + a} -9Q5 -6 2 1Z`, "#e79a7e"); }
  if (k === 2) { f("M-5 3L-9 -9L-1 1Z", "#dfe9ff"); f("M5 3L9 -9L1 1Z", "#dfe9ff"); f("M-2 1L0 -12L2 1Z", "#ffffff"); }
  if (k === 4) { f("M-9 9Q-11 -7 0 -8Q11 -7 9 9L5 3Q0 -2 -5 3Z", "#e3b04c"); f("M-1.500 -8Q0 -13 1.500 -8Z", "#4f9a9c"); }
  if (k === 5) { f(`M-3 3Q-12 -2 ${-9 + a} -12Q-4 -7 0 1Z`, W.bodyD); f(`M3 3Q12 -2 ${9 + a} -12Q4 -7 0 1Z`, W.bodyD); }
  if (k === 3) { f(`M-2 2Q-13 0 ${-13 + a} -9Q-3 -8 -1 1Z`, "#8fae93"); f(`M2 2Q13 0 ${13 + a} -9Q3 -8 1 1Z`, "#8fae93"); }
}
const eye = (g, x, y, r, c) => { g.save(); g.globalAlpha *= 0.3; g.fillStyle = c; g.fill(ell(x, y, r * 1.9, r * 1.9)); g.restore(); g.fillStyle = c; g.fill(ell(x, y, r, r)); };

const KIND = {
  squelette(g, f, m, W, k, t) { // le marcheur : petit fantassin en guenilles, masque clair
    const s = Math.sin(t * 9 + f.ph) * 1.4, d = m.dir;
    shape(g, ell(-4 + s, 8, 3.2, 2.3), W.bodyD, 0); shape(g, ell(4 - s, 8, 3.2, 2.3), W.bodyD, 0);
    shape(g, `M-11 6C-13 -6 -9 -22 ${d * 2} -23C10 -22 13 -6 11 6L7 ${3 + s}L3 7L-1 ${3 - s}L-5 7L-8 3Z`, W.body, 1.1);
    g.globalAlpha *= 0.5; stroke(g, `M-6 -4Q-7 0 -6 3M5 -4Q6 0 5 3`, W.bodyD, 1.4); g.globalAlpha /= 0.5;
    feature(g, W, k, d * 1.5, -21, 0.85, t + f.ph);
    shape(g, `M${d * 3.5 - 6} -15Q${d * 3.5} -21 ${d * 3.5 + 6} -15Q${d * 3.5 + 5} -6 ${d * 3.5} -4Q${d * 3.5 - 5} -6 ${d * 3.5 - 6} -15Z`, W.mask, 1);
    for (const q of [-2.4, 2.4]) { g.fillStyle = W.ink; g.fill(ell(d * 4.4 + q, -12.5, 1.1, 2)); }
  },
  fantome(g, f, m, W, k, t) { // le voile : une raie de tissu qui traverse la pierre
    const a = Math.sin(t * 4 + f.ph), b = Math.sin(t * 4 + f.ph - 1), y = -16 + a * 3; g.globalAlpha *= 0.86;
    for (const q of [-1, 0, 1]) stroke(g, `M${q * 4} ${y + 5}Q${q * 7 + b * 5} ${y + 15} ${q * 5 - a * 5} ${y + 24}`, W.bodyD, 2);
    shape(g, `M0 ${y - 9}Q9 ${y - 8} ${20} ${y - 3 + b * 7}Q12 ${y + 5} 5 ${y + 6}L0 ${y + 11}L-5 ${y + 6}Q-12 ${y + 5} -20 ${y - 3 + b * 7}Q-9 ${y - 8} 0 ${y - 9}Z`, W.mask, 1.1);
    g.globalAlpha *= 0.55; stroke(g, `M-13 ${y - 1 + b * 4}Q0 ${y - 7} 13 ${y - 1 + b * 4}`, W.accent, 1.3); g.globalAlpha /= 0.55;
    for (const q of [-3, 3]) { g.fillStyle = W.ink; g.fill(ell(q + m.dir, y - 1, 1.4, 1.9)); }
  },
  archer(g, f, m, W, k, t) { // le veilleur : une stèle qui flotte, avec un œil qui charge
    const y = -4 + Math.sin(t * 2.4 + f.ph) * 2, v = f.act === "vise" ? 1 - Math.max(0, f.actT) / 0.55 : 0;
    shape(g, `M0 ${y + 9}L-8 ${y - 8}L-6 ${y - 27}L0 ${y - 33}L6 ${y - 27}L8 ${y - 8}Z`, W.stone[1], 1.1); shape(g, `M0 ${y + 9}L8 ${y - 8}L6 ${y - 27}L0 ${y - 33}Z`, W.stone[2], 0);
    feature(g, W, k, 0, y - 32, 0.7, t + f.ph); stroke(g, `M-4 ${y - 6}L0 ${y - 1}L4 ${y - 6}`, W.mask, 1.1);
    const x = m.dir * 1.5; g.fillStyle = W.ink; g.fill(ell(x, y - 18, 5, 5)); eye(g, x + (f.dx ?? 0) * v * 2, y - 18 + (f.dy ?? 0) * v * 2, 2 + v * 2.2, v ? W.accent : W.mask);
  },
  brute(g, f, m, W, k, t) { // le gardien : des pierres tenues par une lueur
    const s = Math.sin(t * 3 + f.ph) * 2, hot = f.act ? W.accent : W.mask, [a, b, c] = W.stone;
    for (const q of [-1, 1]) shape(g, `M${q * 10 - 7} 4L${q * 10 - 5} -9H${q * 10 + 5}L${q * 10 + 7} 4Q${q * 10} 9 ${q * 10 - 7} 4Z`, c, 1.2);
    g.globalAlpha *= 0.4; g.fillStyle = hot; g.fill(ell(0, -26, 22, 20)); g.globalAlpha /= 0.4;
    shape(g, `M-19 ${-14 + s * 0.3}L-22 ${-34 + s * 0.4}L-9 ${-46 + s * 0.5}H10L22 ${-35 + s * 0.4}L18 ${-13 + s * 0.3}Q0 -4 -19 ${-14 + s * 0.3}Z`, b, 1.3); shape(g, `M-21 ${-34 + s * 0.4}L-9 ${-46 + s * 0.5}H10L21 ${-35 + s * 0.4}Q0 ${-27 + s} -21 ${-34 + s * 0.4}Z`, a, 0);
    stroke(g, `M-3 -24L2 -18L-2 -13M7 -24L10 -18`, hot, 1.8);
    for (const q of [-1, 1]) shape(g, `M${q * 27 - 8} ${-22 - s * q}L${q * 27 - 5} ${-31 - s * q}L${q * 27 + 6} ${-30 - s * q}L${q * 27 + 8} ${-17 - s * q}L${q * 27} ${-10 - s * q}Z`, b, 1.2);
    const h = m.dir * 4; feature(g, W, k, h, -57 + s * 0.6, 1.3, t); shape(g, `M${h - 9} ${-46 + s * 0.6}L${h - 8} ${-57 + s * 0.6}H${h + 8}L${h + 9} ${-46 + s * 0.6}Q${h} ${-41 + s * 0.6} ${h - 9} ${-46 + s * 0.6}Z`, a, 1.2);
    for (const q of [-4, 4]) eye(g, h + q + m.dir, -50 + s * 0.6, 1.7, f.act ? W.accent : W.ink);
  },
  meduse(g, f, m, W, k, t) { // une cloche de verre ; avant sa décharge, elle blanchit
    const p = Math.sin(t * 3 + f.ph), y = -20 + p * 2.5, hot = f.act === "decharge"; for (let i = -2; i < 3; i++) stroke(g, `M${i * 3.6} ${y + 6}q${Math.sin(t * 3 + i) * 5} 9 ${Math.sin(t * 3 + i - 1) * 6} 19`, i % 2 ? "#f0b49b" : W.mask, 1.6);
    if (hot) { g.save(); g.globalAlpha *= 0.4 + 0.3 * Math.sin(t * 40); g.fillStyle = "#fff"; g.fill(ell(0, y, 22, 20)); g.restore(); } shape(g, `M-13 ${y + 6}Q-15 ${y - 13} 0 ${y - 14}Q15 ${y - 13} 13 ${y + 6}Q9 ${y + 2 + p} 5 ${y + 7}T-4 ${y + 7}T-13 ${y + 6}Z`, hot ? "#eafff6" : W.body, 1.2); shape(g, `M-7 ${y - 1}Q0 ${y - 9} 7 ${y - 1}Q5 ${y + 5} 0 ${y + 5}T-7 ${y - 1}Z`, W.mask, 0.8); for (const q of [-2.6, 2.6]) { g.fillStyle = W.ink; g.fill(ell(q, y, 1.1, 2)); }
  },
  loup(g, f, m, W, k, t) { // échine basse, masque pâle ; il s'aplatit avant de bondir
    const d = m.dir, s = Math.sin(t * 13 + f.ph) * 3, c = f.act === "prepare" ? 4 : 0; g.save(); g.scale(d, 1); for (const [x, q] of [[-10, s], [-6, -s], [7, -s], [10, s]]) stroke(g, `M${x} -4L${x + q} 8`, W.bodyD, 3);
    shape(g, `M-13 -8Q-26 ${-14 + s * 0.4} -27 ${-24 + s}Q-20 -21 -12 ${-16 + c}Z`, W.bodyD, 1); shape(g, `M-15 ${-9 + c * 0.6}Q-12 ${-19 + c} -2 ${-18 + c}Q9 ${-20 + c} 15 ${-12 + c}Q13 0 2 -1Q-12 1 -15 ${-9 + c * 0.6}Z`, W.body, 1.2); for (const x of [-9, -4, 1, 6]) shape(g, `M${x - 3} ${-16 + c}L${x - 4} ${-23 + c}L${x + 2} ${-17 + c}Z`, W.bodyD, 0.7);
    shape(g, `M8 ${-17 + c}L8 ${-27 + c}L13 ${-21 + c}L18 ${-27 + c}L19 ${-16 + c}L27 ${-9 + c}Q20 ${-4 + c} 12 ${-6 + c}Q6 ${-10 + c} 8 ${-17 + c}Z`, W.mask, 1.1); shape(g, `M15 ${-14 + c}L20 ${-12 + c}L15 ${-10.500 + c}Z`, W.ink, 0); g.fillStyle = W.ink; g.fill(ell(26, -9 + c, 1.4, 1.1)); g.restore();
  },
  mante(g, f, m, W, k, t) { // deux lames repliées : elle frappe deux fois
    const d = m.dir, s = Math.sin(t * 10 + f.ph) * 2, up = f.act === "prepare" ? 9 : f.act === "charge" ? -6 : 0; g.save(); g.scale(d, 1); for (const x of [-8, -3, 2]) stroke(g, `M${x * 0.5} -7L${x * 1.6 - 3} -12L${x * 1.8 - 5 + s} 8`, W.bodyD, 1.7); shape(g, "M-4 -9Q-18 -13 -25 -2Q-15 2 -3 -4Z", W.body, 1.1); shape(g, `M-5 -5Q-7 -22 0 ${-28}Q7 -20 4 -5Z`, W.bodyD, 1.1);
    for (const q of [0, 1]) { const x = 3 + q * 4; stroke(g, `M1 -20L${x + 8} ${-14 - up * 0.6}`, W.body, 2.4); shape(g, `M${x + 6} ${-13 - up * 0.6}Q${x + 19} ${-22 - up * 1.5} ${x + 17} ${-34 - up}Q${x + 11} ${-24 - up} ${x + 5} ${-17 - up * 0.6}Z`, W.mask, 0.9); } shape(g, "M-6 -36Q1 -40 8 -35Q6 -26 2 -24Q-4 -27 -6 -36Z", W.mask, 1); for (const q of [-1.5, 3.5]) { g.fillStyle = W.ink; g.fill(ell(q, -32, 1.3, 2.3, 0.3)); } stroke(g, `M-3 -37Q-7 -44 ${-11 - s} -45M4 -37Q7 -45 ${12 + s} -46`, W.ink, 1); g.restore();
  },
  moucheron(g, f, m, W, k, t) { // des essaims d'ailes
    const y = -20 + Math.sin(t * 7 + f.ph) * 4, w = Math.sin(t * 38 + f.ph) * 5;
    g.globalAlpha *= 0.75; for (const q of [-1, 1]) shape(g, `M0 ${y - 2}Q${q * 6} ${y - 13 - w} ${q * 13} ${y - 8 - w}Q${q * 9} ${y} 0 ${y}Z`, "#ffffff", 0.9); g.globalAlpha /= 0.75;
    shape(g, ell(0, y + 1, 5.5, 6.5), W.body, 1.1); stroke(g, `M-4 ${y + 3}H4`, W.accent, 1.8); for (const q of [-2, 2]) eye(g, q + m.dir, y - 2, 1.2, W.mask); stroke(g, `M0 ${y + 8}V${y + 12}`, W.ink, 1.4);
  },
  gonfleur(g, f, m, W, k, t) { // une outre d'étoffe, pleine d'une braise qui gonfle
    const v = f.act === "enfle" ? 1 - Math.max(0, f.actT) / 0.8 : 0, r = 11 + v * 9 + Math.sin(t * 5 + f.ph) * 0.6, y = -r + 5, q = 0.35 + v * 0.65, hot = v && Math.sin(t * (14 + v * 40)) > 0;
    for (const e of [-5, 5]) shape(g, ell(e, 7, 3, 2), W.bodyD, 0); shape(g, `M-3 ${y - r - 5}Q${-r - 3} ${y - r * 0.7} ${-r} ${y + r * 0.35}Q0 ${y + r * 1.35} ${r} ${y + r * 0.35}Q${r + 3} ${y - r * 0.7} 3 ${y - r - 5}Z`, W.body, 1.1);
    const l = g.createRadialGradient(0, y, 0, 0, y, r); l.addColorStop(0, hot ? "#ffffff" : W.mask); l.addColorStop(0.4 + v * 0.2, W.accent); l.addColorStop(1, `${W.accent}00`); g.globalAlpha *= q; g.fillStyle = l; g.fill(ell(0, y, r * 0.92, r * 0.92)); g.globalAlpha /= q;
    stroke(g, `M-3 ${y - r - 3}Q${-r * 0.7} ${y - r * 0.3} ${-r * 0.4} ${y + r * 0.8}M3 ${y - r - 3}Q${r * 0.7} ${y - r * 0.3} ${r * 0.4} ${y + r * 0.8}`, W.bodyD, 1.3); shape(g, `M-5 ${y - r - 2}Q-9 ${y - r - 10} -1 ${y - r - 7}Q7 ${y - r - 13} 5 ${y - r - 2}Z`, W.mask, 0.8);
  },
  mere(g, f, m, W, k, t) { // une cosse de tissu ; deux graines luisent dedans
    const s = Math.sin(t * 5 + f.ph); shape(g, `M-15 6C-21 -10 -10 -26 ${m.dir * 3} ${-35 + s}C10 -26 21 -10 15 6Q8 11 4 6T-6 7T-15 6Z`, W.body, 1.1); shape(g, `M-3 7Q-11 -10 1 ${-27 + s}Q11 -10 5 7Z`, W.bodyD, 0);
    for (const [y, q] of [[-15, 0], [-4, 1]]) { const b = 0.75 + 0.25 * Math.sin(t * 4 + y); g.globalAlpha *= 0.35 * b; g.fillStyle = W.mask; g.fill(ell(q, y + s, 8, 9)); g.globalAlpha /= 0.35 * b; shape(g, `M${q} ${y - 6 + s}Q${q + 6} ${y + s} ${q} ${y + 5 + s}Q${q - 6} ${y + s} ${q} ${y - 6 + s}Z`, W.mask, 0.7); }
    stroke(g, `M-11 2Q-14 -10 -5 -23M11 2Q14 -10 6 -23`, W.mask, 1); feature(g, W, k, m.dir * 3, -31 + s, 0.8, t + f.ph);
  },
  graine(g, f, m, W, k, t) { const y = -Math.abs(Math.sin(t * 10 + f.ph)) * 5; shape(g, `M-7 ${y}Q-8 ${y - 11} 0 ${y - 16}Q8 ${y - 11} 7 ${y}Q0 ${y + 6} -7 ${y}Z`, W.mask, 1.1); shape(g, `M0 ${y - 15}Q6 ${y - 22} 9 ${y - 17}Q5 ${y - 14} 0 ${y - 15}Z`, "#8fae6a", 0.9); for (const q of [-2.4, 2.4]) { g.fillStyle = W.ink; g.fill(ell(q + m.dir, y - 5, 1.1, 1.9)); } },
  cuirasse(g, f, m, W, k, t) { // son bouclier regarde vers f.a ; il se fend, puis se brise
    const s = Math.sin(t * 6 + f.ph), c = Math.cos(f.a), z = Math.sin(f.a), shield = () => {
      if (f.n > 4) return; g.save(); g.translate(c * 14, z * 9 - 11); g.scale(0.45 + Math.abs(z) * 0.55, 1); shape(g, "M0 -17L13 -11V4Q10 14 0 19Q-10 14 -13 4V-11Z", W.stone[0], 1.4); shape(g, "M0 -10L7 -6V3Q5 9 0 12Q-5 9 -7 3V-6Z", W.stone[1], 0.9); if (f.n) stroke(g, ["", "M-9 -9L-2 -2", "M-9 -9L-2 -2L-5 8", "M-9 -9L-2 -2L-5 8M9 -7L2 1", "M-9 -9L-2 -2L-5 8M9 -7L2 1L6 11"][f.n], W.ink, 1.5); g.restore(); };
    if (z < 0) shield(); for (const q of [-5, 5]) shape(g, ell(q + s * q * 0.15, 8, 4, 2.6), W.bodyD, 0);
    shape(g, "M-13 6Q-16 -20 0 -25Q16 -20 13 6Q0 11 -13 6Z", W.body, 1.2); shape(g, "M-9 -13Q-9 -26 0 -28Q9 -26 9 -13Z", W.stone[2], 1.2); feature(g, W, k, 0, -27, 0.75, t); if (z > -0.4) for (const q of [-3, 3]) eye(g, q + c * 3, -15, 1.4, W.mask); if (z >= 0) shield();
  },
  soigneur(g, f, m, W, k, t) { // une lanterne de feuilles : sa lueur soigne
    const y = -17 + Math.sin(t * 3 + f.ph) * 3, b = 0.6 + 0.4 * Math.sin(t * 4 + f.ph), G = "#8fc48c", l = g.createRadialGradient(0, y, 1, 0, y, 24); l.addColorStop(0, "#e6ffd6"); l.addColorStop(0.35, "#a5e09a99"); l.addColorStop(1, "#a5e09a00");
    for (const a of [-2.7, -2.14, -1.57, -1, -0.44]) { g.save(); g.translate(0, y + 4); g.rotate(a + Math.sin(t * 2 + a) * 0.06); shape(g, "M3 0Q13 -6 24 0Q13 6 3 0Z", G, 0.9); stroke(g, "M6 0H19", "#dff3c8", 0.8); g.restore(); }
    shape(g, `M-8 ${y}Q-9 ${y + 11} 0 ${y + 20}Q9 ${y + 11} 8 ${y}Q0 ${y + 5} -8 ${y}Z`, W.body, 1); g.globalAlpha *= b; g.fillStyle = l; g.fill(ell(0, y, 24, 24)); g.globalAlpha /= b; shape(g, ell(0, y + 2, 4.6, 5.4), "#f4ffe4", 0);
  },
  taupe(g, f, m, W, k, t) { // elle creuse ; ses griffes sortent d'abord, puis une cagoule et deux lueurs
    const v = f.act === "sort" ? 1 - Math.max(0, f.actT) / 0.6 : 1, y = 16 * (1 - v), d = m.dir; g.save(); g.beginPath(); g.rect(-30, -50, 60, 57); g.clip();
    shape(g, `M-13 9Q-14 ${-14 + y} ${-d * 5} ${-28 + y}Q14 ${-22 + y} 13 9Z`, W.body, 1.1); shape(g, ell(d * 3, -11 + y, 7, 8), W.ink, 0); for (const q of [-2.8, 2.8]) eye(g, d * 4 + q, -11 + y, 1.4, W.mask); stroke(g, `M${-d * 8} ${-2 + y}Q${-d * 9} ${-14 + y} ${-d * 4} ${-24 + y}`, W.bodyD, 1.4); g.restore();
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) shape(g, `M${q * (10 + i * 3)} 4Q${q * (10 + i * 4)} ${-6 + i * 2} ${q * (15 + i * 3.6)} ${-11 + i * 3 + Math.sin(t * 8 + i) * 1.2}Q${q * (15 + i * 3)} -2 ${q * (13 + i * 3)} 5Z`, W.mask, 0.8); shape(g, "M-19 8Q-14 1 -7 4Q0 0 7 4Q14 1 19 8Q0 12 -19 8Z", W.sky[4], 0);
  },
  scorpion(g, f, m, W, k, t) {
    const d = m.dir, s = Math.sin(t * 14 + f.ph) * 1.6, up = f.act === "prepare" ? 5 : 0; g.save(); g.scale(d, 1);
    for (const x of [-7, -2, 3]) stroke(g, `M${x} 0L${x - 5 + s} 8M${x + 2} 0L${x + 6 - s} 8`, W.bodyD, 2); stroke(g, `M-9 -3Q-23 -8 -19 ${-20 - up}Q-15 ${-30 - up} -5 ${-26 - up}`, W.ink, 7); stroke(g, `M-9 -3Q-23 -8 -19 ${-20 - up}Q-15 ${-30 - up} -5 ${-26 - up}`, W.body, 4.8);
    shape(g, `M-8 ${-30 - up}Q0 ${-32 - up} 6 ${-21 - up}Q-3 ${-22 - up} -8 ${-30 - up}Z`, "#7fc04f", 1.1); shape(g, "M-13 -2Q-9 -11 3 -10Q12 -9 12 -2Q10 5 0 5Q-11 5 -13 -2Z", W.body, 1.2); stroke(g, "M-6 -8Q-5 -2 -7 4M0 -9Q1 -2 0 4", W.bodyD, 1.2);
    for (const q of [-1, 1]) { stroke(g, `M10 ${q * 3 - 2}L17 ${q * 6 - 3}`, W.bodyD, 2.4); shape(g, `M15 ${q * 6 - 4}Q22 ${q * 10 - 6} 26 ${q * 5 - 3}L21 ${q * 5 - 3}L25 ${q * 2 - 3}Q18 ${q * 2 - 4} 15 ${q * 6 - 4}Z`, W.mask, 1); } eye(g, 9, -5, 1.4, W.accent); g.restore();
  },
  tourbillon(g, f, m, W, k, t) { // il aspire tout vers lui
    for (let i = 6; i >= 0; i--) { const y = 6 - i * 6.5, r = 4 + i * 2.6, x = Math.sin(t * 5 + i * 0.7) * i * 0.7; g.globalAlpha *= 0.8; shape(g, ell(x, y, r, r * 0.36), i % 2 ? W.sky[3] : W.sky[4], 1); g.globalAlpha /= 0.8; const a = t * 9 + i * 1.3; stroke(g, `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r * 0.36}L${x + Math.cos(a + 0.9) * r} ${y + Math.sin(a + 0.9) * r * 0.36}`, "#ffffff", 1.8); }
    for (const q of [-4, 4]) eye(g, q + m.dir * 2, -20, 2, W.accent);
  },
  oursin(g, f, m, W, k, t) { // frappé, il lance ses piques
    const y = -10; for (const [n, len, c] of [[17, 22, W.bodyD], [13, 17, W.body]]) { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + f.ph + n, r = len + Math.sin(t * 3 + i * 2) * 1.8 + (f.hit > 0 ? 4 : 0); d += `M${Math.cos(a - 0.17) * 8} ${y + Math.sin(a - 0.17) * 8}L${Math.cos(a) * r} ${y + Math.sin(a) * r}L${Math.cos(a + 0.17) * 8} ${y + Math.sin(a + 0.17) * 8}Z`; } shape(g, d, c, 0.6); }
    shape(g, ell(0, y, 10, 9.6), W.bodyD, 0); g.globalAlpha *= 0.5; g.fillStyle = "#e79a7e"; g.fill(ell(m.dir, y, 7, 6.6)); g.globalAlpha /= 0.5; eye(g, m.dir * 2, y, 2.8, W.mask);
  },
  poulpe(g, f, m, W, k, t) { // une cloche de voile et ses rubans ; elle crache l'encre
    const v = f.act === "vise" ? 1 - Math.max(0, f.actT) / 0.6 : 0, p = Math.sin(t * 3 + f.ph), c = "#d99680"; for (let i = -3; i <= 3; i++) { const a = Math.sin(t * 4 + i * 1.3) * 3.5; stroke(g, `M${i * 3.4} -10Q${i * 5 + a} 0 ${i * 4.4 - a} ${8 - Math.abs(i)}`, i % 2 ? W.mask : c, i % 2 ? 1.6 : 3.4); }
    shape(g, `M${-14 - p} -9C-17 -27 -7 ${-37 - v * 4} 0 ${-38 - v * 4}C7 ${-37 - v * 4} 17 -27 ${14 + p} -9Q9 -13 5 -8T-4 -8T${-14 - p} -9Z`, c, 1.1); g.globalAlpha *= 0.4; shape(g, "M-10 -17Q-9 -29 0 -33Q-5 -26 -5 -15Z", "#ffffff", 0); g.globalAlpha /= 0.4;
    shape(g, ell(m.dir * 3, -18, 6.4, 5.4), W.ink, 0); for (const q of [-2.5, 2.5]) eye(g, m.dir * 4 + q, -18, 1.3 + v * 0.8, v ? W.accent : W.mask);
  },
  boule(g, f, m, W, k, t) { // un esprit roulé dans la neige : il grossit
    const r = f.r * 1.08, y = 6 - r, a = t * 6 * (f.dx < 0 ? -1 : 1), l = g.createRadialGradient(r * 0.3, y - r * 0.4, r * 0.1, 0, y, r * 1.1); l.addColorStop(0, "#ffffff"); l.addColorStop(0.55, W.sky[3]); l.addColorStop(1, W.stone[1]); g.fillStyle = l; g.fill(ell(0, y, r, r));
    g.save(); g.clip(ell(0, y, r, r)); for (let i = 0; i < 5; i++) { const q = a + i * 1.26, c = Math.cos(q), z = Math.sin(q); stroke(g, `M${c * r * 0.9} ${y + z * r * 0.9}Q${Math.cos(q + 0.7) * r * 0.75} ${y + Math.sin(q + 0.7) * r * 0.75} ${Math.cos(q + 1.1) * r * 0.35} ${y + Math.sin(q + 1.1) * r * 0.35}`, W.stone[1], 1.8); } g.restore();
    shape(g, ell(m.dir * 3, y, r * 0.42, r * 0.36), W.ink, 0); for (const q of [-1, 1]) eye(g, m.dir * 4 + q * r * 0.16, y, 1.6, W.accent);
  },
  givreur(g, f, m, W, k, t) { // un cristal qui souffle le froid
    const y = -6 + Math.sin(t * 2.6 + f.ph) * 2, v = f.act === "vise" ? 1 - Math.max(0, f.actT) / 0.6 : 0; g.globalAlpha *= 0.3 + v * 0.3; g.fillStyle = "#8fd0ff"; g.fill(ell(0, y - 11, 17 + v * 7, 17 + v * 7)); g.globalAlpha /= 0.3 + v * 0.3;
    for (let i = 0; i < 4; i++) { const a = t * 1.6 + (i / 4) * TAU, x = Math.cos(a) * 17, q = y - 11 + Math.sin(a) * 7; shape(g, `M${x} ${q - 6}L${x + 3} ${q}L${x} ${q + 6}L${x - 3} ${q}Z`, "#dff1ff", 0.9); }
    shape(g, `M0 ${y + 10}L-10 ${y - 8}L-5 ${y - 25}L0 ${y - 31}L6 ${y - 24}L10 ${y - 8}Z`, "#a9d8fb", 1.2); shape(g, `M0 ${y + 10}L10 ${y - 8}L6 ${y - 24}L0 ${y - 31}L2 ${y - 9}Z`, "#6fa9e0", 0); stroke(g, `M-5 ${y - 23}L-6 ${y - 9}`, "#ffffff", 1.6); for (const q of [-3.4, 3.4]) eye(g, q + m.dir, y - 11, 1.5 + v, W.ink);
  },
  ronce(g, f, m, W, k, t) { // plantée là ; ses racines voyagent sous terre
    const a = wind(t, f.ph) * 2, v = f.act === "racine"; for (const [x, u, w] of [[-18, 6, -26], [18, 6, -22], [-13, -2, -36], [12, -2, -34]]) { const d = `M0 6Q${x} ${u} ${x + a} ${w * 0.6}T${x * 0.7 + a * 2} ${w - (v ? 5 : 0)}`; stroke(g, d, W.ink, 5); stroke(g, d, "#5d8268", 3); shape(g, `M${x * 0.92} ${w * 0.4}l${x < 0 ? -6 : 6} -3l${x < 0 ? 4 : -4} 6Z`, W.mask, 0.8); }
    for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -13); g.rotate((i / 6) * TAU + a * 0.05); shape(g, "M2 -4Q14 -8 15 0Q14 8 2 4Z", v ? W.accent : "#d784a8", 1.1); g.restore(); } shape(g, ell(0, -13, 7, 7), W.bodyD, 1.1); eye(g, m.dir * 1.5, -13, 2.6, v ? W.accent : W.mask);
  },
  follet(g, f, m, W, k, t) { // une flamme qui disparaît et revient
    const y = -14 + Math.sin(t * 5 + f.ph) * 3, a = Math.sin(t * 9) * 3, v = f.act === "vise"; g.globalAlpha *= 0.3; g.fillStyle = "#8fe3d8"; g.fill(ell(0, y, 21, 21)); g.globalAlpha /= 0.3;
    shape(g, `M0 ${y + 13}C-14 ${y + 11} -13 ${y - 5} -6 ${y - 11}Q-5 ${y - 5} -2 ${y - 6}Q-4 ${y - 17} ${4 + a} ${y - 24}Q4 ${y - 14} 9 ${y - 8}C15 ${y + 3} 11 ${y + 12} 0 ${y + 13}Z`, "#7fd6cb", 1.2); shape(g, `M0 ${y + 11}C-8 ${y + 9} -7 ${y - 1} -1 ${y - 4}Q1 ${y - 9} ${3 + a * 0.5} ${y - 12}Q8 ${y + 2} 6 ${y + 6}Q4 ${y + 11} 0 ${y + 11}Z`, "#eafff6", 0);
    for (const q of [-3.4, 3.4]) { g.fillStyle = v ? W.accent : W.ink; g.fill(ell(q + m.dir, y + 3, 1.6, 2.6)); }
  },
  momie(g, f, m, W, k, t) { // en tas, elle se recoud ; puis elle se relève
    const s = Math.sin(t * 6 + f.ph) * 1.4, d = m.dir, L = "#ead9b8"; if (f.act === "tas") { const u = 1 - Math.max(0, f.actT) / 2; for (let i = 0; i < 5; i++) stroke(g, `M${-15 + i * 2} ${6 - i * 3 * (0.6 + u)}Q0 ${1 - i * 4 * (0.6 + u)} ${15 - i * 2} ${6 - i * 3 * (0.6 + u)}`, i % 2 ? L : "#cdb58c", 5); g.globalAlpha *= 0.3 + u * 0.7; for (const q of [-3, 3]) eye(g, q, -8 - u * 6, 1.4, W.accent); g.globalAlpha /= 0.3 + u * 0.7; return; }
    for (const q of [-5, 5]) shape(g, ell(q + s * q * 0.2, 7, 3.4, 2.6), "#cdb58c", 0); shape(g, `M-10 7Q-13 -14 ${d * 2 - 6} -25Q${d * 2} -31 ${d * 2 + 6} -25Q13 -14 10 7Z`, L, 1); shape(g, `M${d * 9} -15Q${d * 20} ${-14 + s} ${d * 21} ${-9 + s}L${d * 18} ${-6 + s}Q${d * 14} -9 ${d * 8} -8Z`, L, 0.9);
    for (const [y, q] of [[-3, 2], [-9, -2], [-16, 1]]) stroke(g, `M-11 ${y}Q0 ${y + 4 + q} 11 ${y - 1}`, "#b79a6c", 1.2); stroke(g, `M${-d * 8} -20Q${-d * 16} ${-16 + s * 2} ${-d * 19} ${-24 + s * 3}`, L, 2.4); shape(g, `M${d * 3 - 7} -23Q${d * 3} -19 ${d * 3 + 7} -23L${d * 3 + 6} -18Q${d * 3} -15 ${d * 3 - 6} -18Z`, W.ink, 0); for (const q of [-2.6, 2.6]) eye(g, d * 3 + q, -19.6, 1.3, W.accent);
  },
  scarabee(g, f, m, W, k, t) { // il fonce tout droit et rebondit sur les murs
    const a = Math.atan2(f.dy || 1, f.dx || 0), s = Math.sin(t * 24) * 2; g.save(); g.translate(0, -6); g.scale(1, 0.86); g.rotate(a); for (const x of [-6, 0, 6]) for (const q of [-1, 1]) stroke(g, `M${x} ${q * 8}L${x + s * q} ${q * 15}L${x - 4 + s * q} ${q * 18}`, W.bodyD, 2); shape(g, ell(-1, 0, 14, 11), "#3f8f92", 1.1); shape(g, "M9 -8Q19 -6 19 0Q19 6 9 8Q12 0 9 -8Z", "#e3b04c", 1); stroke(g, "M9 0H-14M7 -8Q-4 -10 -11 -6M7 8Q-4 10 -11 6", "#256a70", 1.3); g.globalAlpha *= 0.5; stroke(g, "M4 -5Q-3 -7 -8 -4", "#d8fff4", 2); g.globalAlpha /= 0.5; stroke(g, "M18 -3Q25 -7 24 -1M18 3Q25 7 24 1", W.bodyD, 1.8); g.restore();
  },
  idole(g, f, m, W, k, t) { // une statue dont l'œil s'allume
    const v = f.act === "vise" ? 1 - Math.max(0, f.actT) / 0.95 : 0, [a, b, c] = W.stone; shape(g, "M-15 9L-12 1H12L15 9Z", c, 0.8); shape(g, "M-10 2L-12 -20L-8 -36H8L12 -20L10 2Z", b, 1); shape(g, "M0 2L10 2L12 -20L8 -36H2Z", c, 0); shape(g, "M-13 -14Q-15 -38 0 -42Q15 -38 13 -14L8 -18V-30H-8V-18Z", "#e3b04c", 1); for (const y of [-33, -27, -21]) stroke(g, `M-12.500 ${y}L-8.500 ${y + 1}M12.500 ${y}L8.500 ${y + 1}`, "#4f9a9c", 1.5); stroke(g, "M-5 -8H5M-4 -3H4", a, 1.3);
    shape(g, ell(0, -24, 6.4, 4.2), W.ink, 0); if (v) { g.globalAlpha *= v * 0.6; g.fillStyle = W.accent; g.fill(ell(0, -24, 8 + v * 9, 8 + v * 9)); g.globalAlpha /= v * 0.6; } eye(g, (f.dx ?? 0) * 2, -24 + (f.dy ?? 0), 2 + v * 2, v ? "#fff1c0" : W.mask);
  },
  larve(g, f, m, W, k, t) { const n = Math.hypot(m.vx, m.vy) || 1, ux = m.vx / n, uy = m.vy / n; for (let i = 3; i >= 0; i--) { const w = Math.sin(t * 13 + i * 1.3 + f.ph) * 2.2, x = -ux * i * 5.4 - uy * w, y = -5 - uy * i * 4 + ux * w; shape(g, ell(x, y, 7 - i * 1.1, 6 - i), i % 2 ? "#e9a86e" : "#f6c78e", 0.8); } eye(g, ux * 3, -6 + uy * 2, 1.9, W.accent); },
  oeuf(g, f, m, W, k, t) { // on voit bouger dedans ; il éclot si on le laisse
    const h = f.act === "eclot", s = h ? Math.sin(t * 60) * 1.5 : 0, b = 0.5 + 0.5 * Math.sin(t * (h ? 16 : 3) + f.ph), l = g.createRadialGradient(0, -14, 1, 0, -12, 19); l.addColorStop(0, "#fff0b8"); l.addColorStop(0.45, "#ffb04e"); l.addColorStop(1, "#a34d38"); shape(g, `M${s} -33C15 -31 19 -6 11 3Q0 10 -11 3C-19 -6 -15 -31 ${s} -33Z`, "#a34d38", 1); g.fillStyle = l; g.fill(ell(s * 0.5, -13, 12, 16)); g.globalAlpha *= 0.55; const a = t * 2 + f.ph; stroke(g, `M${Math.cos(a) * 6} ${-13 + Math.sin(a) * 8}Q${-Math.sin(a) * 6} ${-13 + Math.cos(a) * 6} ${-Math.cos(a) * 6} ${-13 - Math.sin(a) * 8}`, "#7a2f2c", 4.5); g.globalAlpha /= 0.55; g.globalAlpha *= b * 0.35; g.fillStyle = "#ffb04e"; g.fill(ell(0, -13, 23, 25)); g.globalAlpha /= b * 0.35; if (h) stroke(g, "M-8 -24L-3 -18L-6 -11M7 -26L3 -19L8 -13", "#fff6d6", 1.8);
    for (const q of [-1, 1]) stroke(g, `M${q * 9} 3Q${q * 17} 3 ${q * 20} 9`, "#e0a070", 2);
  },
  cracheuse(g, f, m, W, k, t) { // un sac d'acide sur pattes
    const v = f.act === "vise" ? 1 - Math.max(0, f.actT) / 0.6 : 0, s = Math.sin(t * 10 + f.ph) * 1.6, d = m.dir; for (const q of [-1, 1]) for (const x of [5, 10]) stroke(g, `M${q * x} -6Q${q * (x + 9)} ${-14 + s * q} ${q * (x + 10)} 8`, W.bodyD, 2.3); const l = g.createRadialGradient(-d * 3, -19, 1, -d * 3, -17, 15 + v * 3); l.addColorStop(0, "#f3ffa8"); l.addColorStop(0.6, "#b9cf4a"); l.addColorStop(1, "#6f7f2c"); shape(g, ell(-d * 3, -17, 13 + v * 3, 13 + v * 3), "#6f7f2c", 1); g.fillStyle = l; g.fill(ell(-d * 3, -17, 12 + v * 3, 12 + v * 3)); shape(g, `M${d * 2} -14Q${d * 12} -17 ${d * 15} -8Q${d * 10} 1 ${d * 1} -3Z`, W.body, 1); shape(g, `M${d * 13} -9L${d * 20} -5L${d * 12} -4Z`, W.mask, 0.7); eye(g, d * 9, -10, 1.7, v ? W.accent : W.mask);
  },
  reine(g, f, m, W, k, t) { g.save(); g.scale(2.1, 2.1); KIND.scorpion(g, { ...f, act: f.act === "gonfle" ? "prepare" : f.act }, m, W, k, t * 0.7); g.restore(); g.save(); g.scale(m.dir, 1); for (const [x, h] of [[-14, 9], [-4, 13], [6, 12], [15, 8]]) shape(g, `M${x - 4} -19L${x - 2} ${-19 - h}L${x + 4} -18Z`, "#e3a44c", 1); g.restore(); },
  pretre(g, f, m, W, k, t) { // un masque immense porté par du vent, et deux mains
    const y = -34 + Math.sin(t * 2.2) * 4, h = f.act ? 1 : 0, s = Math.sin(t * 1.7) * 5; for (let i = -3; i <= 3; i++) { const a = Math.sin(t * 2.6 + i) * 7; stroke(g, `M${i * 5} ${y + 14}Q${i * 9 + a} ${y + 34} ${i * 8 - a} ${y + 52 - Math.abs(i) * 5}`, i % 2 ? W.bodyD : W.body, 8 - Math.abs(i)); }
    for (const q of [-1, 1]) { g.save(); g.translate(q * (39 + h * 5), y + 12 + s * q - h * 14); g.rotate(q * (0.3 - h * 0.8)); shape(g, "M-7 8Q-10 -3 -6 -12L-3 -3L-1 -15L2 -4L5 -13L6 -2Q12 -6 11 0Q9 9 0 11Z", "#e3b04c", 1); g.restore(); }
    shape(g, `M-25 ${y + 8}Q-31 ${y - 30} 0 ${y - 36}Q31 ${y - 30} 25 ${y + 8}L16 ${y + 2}V${y - 14}H-16V${y + 2}Z`, "#4f7f92", 1.2); for (let i = 0; i < 4; i++) stroke(g, `M${-27 + i} ${y - 16 + i * 7}L-17 ${y - 13 + i * 6}M${27 - i} ${y - 16 + i * 7}L17 ${y - 13 + i * 6}`, "#e3b04c", 2.6);
    shape(g, `M-17 ${y - 17}Q0 ${y - 25} 17 ${y - 17}L15 ${y + 6}Q8 ${y + 21} 0 ${y + 25}Q-8 ${y + 21} -15 ${y + 6}Z`, "#f0c765", 1.2); shape(g, `M0 ${y - 21}Q9 ${y - 21} 17 ${y - 17}L15 ${y + 6}Q8 ${y + 21} 0 ${y + 25}Z`, "#d9a13f", 0); for (const q of [-1, 1]) { shape(g, `M${q * 3} ${y - 4}Q${q * 8} ${y - 10} ${q * 14} ${y - 5}Q${q * 8} ${y + 1} ${q * 3} ${y - 4}Z`, W.ink, 0); eye(g, q * 8, y - 4.6, 1.7 + h, h ? W.accent : "#fff0c0"); } stroke(g, `M0 ${y - 3}L-2 ${y + 6}H2M-5 ${y + 13}Q0 ${y + (h ? 18 : 11)} 5 ${y + 13}`, "#8d5c1a", 1.8); shape(g, `M-4 ${y - 24}Q0 ${y - 40} 4 ${y - 24}Z`, W.accent, 1);
  },
  roi(g, f, m, W, k, t) { BOSS[k % 5 ? k : 0](g, f, m, W, t); },
};
const BOSS = [
  function ver(g, f, m, W) { // le corps suit la tête (m.trail : ses positions passées)
    for (let i = m.trail.length - 1; i > 0; i--) { const q = m.trail[i], r = 23 - i * 1.25, x = q.x - f.x, y = q.y - f.y - 6; shape(g, ell(x, y, r, r * 0.86), i % 2 ? W.body : "#a87059", 1.2); g.globalAlpha *= 0.3; g.fillStyle = "#fff"; g.fill(ell(x - r * 0.25, y - r * 0.4, r * 0.5, r * 0.22)); g.globalAlpha /= 0.3; }
    const a = Math.atan2(m.vy, m.vx), o = f.act ? 1 : 0.55; g.save(); g.translate(0, -12);
    for (const q of [-1, 1]) shape(g, `M${q * 14} -12Q${q * 30} -30 ${q * 38} -20Q${q * 28} -14 ${q * 20} -2Z`, "#c8553d", 1.2);
    shape(g, ell(0, 0, 27, 25), W.body, 1.4); g.rotate(a); shape(g, ell(9, 0, 14, 17 * (0.7 + o * 0.3)), W.ink, 1.2);
    for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU, c = Math.cos(q), s = Math.sin(q), r = 1 - o * 0.35; shape(g, `M${9 + c * 14 - s * 3} ${s * 16 + c * 3}L${9 + c * 14 * r} ${s * 16 * r}L${9 + c * 14 + s * 3} ${s * 16 - c * 3}Z`, W.mask, 0); }
    eye(g, 9, 0, 3 + o * 2, W.accent); g.restore();
  },
  function meduse(g, f, m, W, t) {
    const p = Math.sin(t * 2.6), y = -30 + p * 4;
    for (let i = -3; i <= 3; i++) { const a = Math.sin(t * 2.4 + i) * 9, b = Math.sin(t * 2.4 + i - 1.2) * 13; stroke(g, `M${i * 7} ${y + 8}C${i * 8 + a} ${y + 24} ${i * 8 - a} ${y + 34} ${i * 9 + b} ${y + 52}`, i % 2 ? "#f0b49b" : W.mask, i % 2 ? 4 : 2.2); }
    g.globalAlpha *= 0.92; shape(g, `M${-31 - p * 2} ${y + 9}C-33 ${y - 26 + p * 2} 33 ${y - 26 + p * 2} ${31 + p * 2} ${y + 9}Q24 ${y + 3} 16 ${y + 10}T0 ${y + 10}T-16 ${y + 10}T${-31 - p * 2} ${y + 9}Z`, W.body, 1.4); g.globalAlpha /= 0.92;
    g.globalAlpha *= 0.45; shape(g, `M-22 ${y - 3}C-18 ${y - 17} 6 ${y - 18} 12 ${y - 13}C2 ${y - 13} -12 ${y - 10} -22 ${y - 3}Z`, "#ffffff", 0); g.globalAlpha /= 0.45;
    for (let i = -2; i <= 2; i++) shape(g, `M${i * 7 - 3} ${y - 15 + Math.abs(i) * 2}L${i * 9} ${y - 29 + Math.abs(i) * 4}L${i * 7 + 3} ${y - 15 + Math.abs(i) * 2}Z`, "#f0b49b", 1);
    for (const q of [-8, 8]) eye(g, q + m.dir * 2, y - 1, f.act ? 4 : 3, f.act ? W.accent : W.mask);
  },
  function cerf(g, f, m, W, t) {
    const d = m.dir, s = Math.sin(t * 8) * Math.min(1, Math.hypot(m.vx, m.vy) / 30) * 5; g.save(); g.scale(d, 1);
    for (const [x, q] of [[-15, 1], [-9, -1], [10, -1], [15, 1]]) stroke(g, `M${x} -16L${x + s * q} 6`, q > 0 ? W.body : W.bodyD, 5);
    shape(g, "M-24 -20C-26 -36 -8 -38 6 -36C20 -36 24 -24 18 -14C6 -8 -18 -8 -24 -20Z", W.body, 1.4);
    shape(g, "M-20 -34Q-6 -44 10 -38Q14 -26 6 -24L1 -28L-4 -21L-9 -27L-15 -20Q-22 -26 -20 -34Z", "#ffffff", 0); // manteau de neige
    shape(g, "M8 -34C10 -46 14 -54 22 -56L31 -47Q33 -42 27 -42L22 -43C22 -34 20 -28 17 -24Z", W.body, 1.4); shape(g, "M17 -55L33 -46Q33 -42 27 -42L20 -44Z", W.mask, 1);
    for (const q of [0, 1]) { g.globalAlpha *= q ? 1 : 0.65; const x = 17 - q * 5; stroke(g, `M${x} -55C${x - 6} -66 ${x - 14} -68 ${x - 12} -82M${x - 7} -66L${x + 1} -76M${x - 11} -72L${x - 21} -78M${x + 2} -58Q${x + 10} -64 ${x + 11} -76`, W.ink, 4.6); stroke(g, `M${x} -55C${x - 6} -66 ${x - 14} -68 ${x - 12} -82M${x - 7} -66L${x + 1} -76M${x - 11} -72L${x - 21} -78M${x + 2} -58Q${x + 10} -64 ${x + 11} -76`, "#e3ecff", 2.6); if (!q) g.globalAlpha /= 0.65; }
    eye(g, 22, -50, f.act ? 3.2 : 2, f.act ? W.accent : W.ink); g.restore();
  },
  function papillon(g, f, m, W, t) {
    const b = 0.72 + 0.28 * Math.sin(t * (f.act ? 13 : 6)), y = -30 + Math.sin(t * 2) * 4;
    for (const q of [-1, 1]) {
      g.save(); g.translate(0, y); g.scale(q * b, 1); shape(g, "M3 4C22 6 34 20 26 33C16 36 6 22 2 10Z", W.bodyD, 1.2); shape(g, "M3 -2C14 -32 44 -36 50 -22C50 -4 26 10 3 6Z", W.body, 1.4);
      g.globalAlpha *= 0.35; g.fillStyle = "#ffd27d"; g.fill(ell(32, -16, 13, 11)); g.globalAlpha /= 0.35; shape(g, ell(32, -16, 7, 6), f.act ? W.accent : "#ffd27d", 1); g.fillStyle = W.ink; g.fill(ell(32, -16, 2.6, 2.6));
      stroke(g, "M8 -4Q22 -20 42 -26M8 0Q24 -4 42 -10", "#cbb9ea", 1.1); g.restore(); stroke(g, `M${q * 2} ${y - 13}Q${q * 5} ${y - 26} ${q * 14} ${y - 28}`, W.ink, 1.6);
    }
    shape(g, `M-5 ${y - 8}Q0 ${y - 17} 5 ${y - 8}Q6 ${y + 14} 0 ${y + 24}Q-6 ${y + 14} -5 ${y - 8}Z`, W.mask, 1.2); for (const q of [-2.4, 2.4]) { g.fillStyle = W.ink; g.fill(ell(q, y - 9, 1.4, 2)); }
  },
];
/** Nom et avertissement, montrés à la première rencontre. */
export const BEASTS = {
  squelette: ["Le marcheur", "il fonce droit sur toi"], fantome: ["Le voile", "il traverse la pierre"], archer: ["Le veilleur", "il vise, puis tire"], moucheron: ["Les moucherons", "fragiles, mais nombreux"], gonfleur: ["L'outre", "elle explose, même sur les siens"], mere: ["La cosse", "elle s'ouvre en deux graines"],
  cuirasse: ["Le porte-pierre", "prends-le à revers ou brise son bouclier"], soigneur: ["Le feuillu", "il soigne les autres, vise-le d'abord"], taupe: ["La fouisseuse", "elle surgit sous tes pieds, bouge"], scorpion: ["Le scorpion", "il bondit et empoisonne"], tourbillon: ["Le tourbillon", "il t'aspire vers lui"],
  oursin: ["L'oursin", "il lance ses piques quand on le frappe"], poulpe: ["Le cracheur", "son encre te ralentit"], boule: ["La boule de neige", "elle rebondit et grossit"], givreur: ["Le givreur", "ses éclats t'engourdissent"], ronce: ["La ronce", "ses racines te clouent sur place"], follet: ["Le follet", "il disparaît et revient ailleurs"],
  meduse: ["La lanterne vive", "elle se décharge quand tu approches"], loup: ["Le loup des neiges", "il s'aplatit, puis bondit"], mante: ["La mante", "elle frappe deux fois de suite"],
  momie: ["La momie", "elle se relève une fois"], scarabee: ["Le scarabée", "il fonce et rebondit sur les murs"], idole: ["L'idole", "quand son œil s'allume, écarte-toi"], larve: ["Les larves", "elles sortent par trois"], oeuf: ["L'œuf", "casse-le avant qu'il éclose"], cracheuse: ["La cracheuse", "son acide empoisonne le sol"],
};
/** Dessine un monstre, posé au sol en (f.x, f.y). m : son mouvement affiché ({ vx, vy, dir, trail }). */
export function drawFoe(g, f, m, k, t) {
  const W = SCENES[k], big = ["roi", "brute", "reine", "pretre"].includes(f.k);
  g.save(); g.translate(f.x, f.y);
  if (f.born > 0) { // il va sortir du sol ici
    const q = 1 - f.born / 0.8; g.globalAlpha = 0.25 + q * 0.6; g.strokeStyle = W.accent; g.lineWidth = 2; g.stroke(ell(0, 4, f.r * (2.1 - q * 1.1), f.r * (2.1 - q * 1.1) * 0.5)); g.fillStyle = W.sky[5]; g.globalAlpha = q * 0.5; g.fill(ell(0, 4, f.r * q, f.r * q * 0.45)); return g.restore();
  }
  if (f.act === "dessous") { const s = Math.sin(t * 22) * 1.5; shape(g, `M-14 7Q-10 ${-3 + s} 0 -4Q10 ${-3 - s} 14 7Q0 12 -14 7Z`, W.sky[4], 1.1); stroke(g, `M-6 2L-1 ${-1 + s}L5 3`, W.sky[5], 1.3); return g.restore(); } // une bosse qui court sous le sol
  const z = m.age < 0.25 ? m.age / 0.25 : 1; g.scale(1 + (1 - z) * 0.3, z);
  if (f.act === "prepare" || f.act === "gonfle") { g.translate(Math.sin(t * 70) * 1.4, 0); const s = 1 + 0.07 * Math.sin(t * 16); g.scale(f.act === "gonfle" ? s * 1.06 : s, 2 - s); }
  if (f.hit > 0) { g.translate(0, 1); g.scale(1.09, 0.93); }
  if (big) g.scale(1.12, 1.12);
  KIND[f.k](g, f, m, W, k, t);
  g.restore();
}
