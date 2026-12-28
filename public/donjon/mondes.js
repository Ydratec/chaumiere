// L'apparence des mondes. Pour en ajouter un : une fiche dans SCENES, son nom et son terrain dans WORLDS (sim.js), un motif de sol dans decor.js
// (ou un motif existant), et si on veut des créatures à part : une tête dans `feature`, un boss dans BOSS.
import { elderHooks, paintElder } from "./arbre.js";
import { ell, shape, stroke } from "./hero.js";
import { SHAPE } from "./decor.js";
import { drawAnimal } from "./animaux.js";
import { seal } from "./icones.js";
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
  {
    zone: 0, rays: 0.5, mist: 0.5, ground: 6, // le marais : eau verte, mousse, spores qui montent
    sky: ["#8fb09a", "#e6e8bf", "#fff6c8", "#a9b77e", "#6f8a5e", "#3c5648", "#4f6a55", "#88a688"],
    ink: "#20382f", body: "#5f7a5a", bodyD: "#43583f", mask: "#f4efcf", accent: "#d8482f", stone: ["#c3cba0", "#8a9a72", "#5d6e54"], dust: "#d3dca6", burst: ["#f4efcf", "#a9c46a", "#d98a5a"],
    ambient(emit, dt) {
      if (R() < dt * 12) emit({ x: R() * 320, y: 20 + R() * 570, vx: -5 + R() * 10, vy: -12 - R() * 10, life: 4.5, size: 2 + R() * 1.6, color: R() < 0.6 ? "#e8f29a" : "#ffe6b0", alpha: 0.85, shape: SHAPE.dot, sway: 16, rot: R() * 6 });
      if (R() < dt * 4) emit({ x: R() * 320, y: R() * 560, vy: -8, life: 3, size: 3 + R() * 4, color: "#d3f0a0", alpha: 0.6, shape: SHAPE.bubble });
      if (R() < dt * 1.2) emit({ x: -20, y: 40 + R() * 420, vx: 40 + R() * 20, vy: -8 + R() * 16, life: 8, size: 4.5, color: "#7fae4e", alpha: 0.85, shape: SHAPE.petal, rot: R() * 6, spin: 3, sway: 34 }); // libellules
    },
  },
  {
    zone: 1, rays: 0.2, mist: 0.34, ground: 7, // la fournaise : basalte noir, lave dans les fentes
    sky: ["#3a2430", "#d8623a", "#ffc65c", "#8b6460", "#543c44", "#24141e", "#2e1a24", "#5e3338"],
    ink: "#1e1018", body: "#6a4a50", bodyD: "#45303a", mask: "#ffe0b0", accent: "#ff5a22", stone: ["#8f7a7a", "#5b484e", "#372a33"], dust: "#b8928a", burst: ["#ffc65c", "#ff7a2e", "#7a4a4a"],
    ambient(emit, dt) {
      if (R() < dt * 22) emit({ x: R() * 340, y: 120 + R() * 480, vx: -8 + R() * 20, vy: -40 - R() * 40, life: 2.6, size: 2.6 + R() * 2.4, color: R() < 0.5 ? "#ff8a3a" : "#ffcf6a", alpha: 0.95, glow: 0.8, sway: 18, rot: R() * 6 });
      if (R() < dt * 9) emit({ x: -40 + R() * 380, y: -30 + R() * 420, vx: 10 + R() * 14, vy: 22 + R() * 16, life: 4, size: 2.4, color: "#b0a09c", alpha: 0.7, shape: SHAPE.petal, rot: R() * 6, spin: 2, sway: 16 }); // cendres
    },
  },
  {
    zone: 2, rays: 0.9, mist: 0.55, ground: 8, // les nuages : prairies de coton au-dessus du vide
    sky: ["#5f9fe0", "#dff0ff", "#fffbe0", "#f3f6ff", "#b9d2f2", "#6a8fc8", "#a8c4ec", "#c8defa"],
    ink: "#27406e", body: "#6f97d0", bodyD: "#4c6fa8", mask: "#ffffff", accent: "#ef6a55", stone: ["#ffffff", "#c3d8f5", "#8fb0de"], dust: "#ffffff", burst: ["#ffffff", "#bcd8fa", "#ffd45e"],
    ambient(emit, dt) {
      if (R() < dt * 9) emit({ x: -80 + R() * 380, y: R() * 580, vx: 130 + R() * 90, vy: -4 + R() * 8, life: 1.7, size: 24 + R() * 16, color: "#ffffff", alpha: 0.6, shape: SHAPE.streak, rot: 0 });
      if (R() < dt * 5) emit({ x: -40, y: R() * 560, vx: 46 + R() * 26, vy: -6 + R() * 12, life: 8, size: 14 + R() * 14, color: "#ffffff", alpha: 0.4, sway: 8 });
      if (R() < dt * 1.4) emit({ x: -20, y: R() * 460, vx: 60 + R() * 30, vy: 10, life: 6, size: 6, color: R() < 0.5 ? "#ef6a55" : "#ffd45e", alpha: 0.9, shape: SHAPE.petal, rot: R() * 6, spin: 2, sway: 30 }); // plumes
    },
  },
  {
    zone: 3, rays: 0.3, mist: 0.22, ground: 9, // la mer d'étoiles : un miroir noir où passent les constellations
    sky: ["#1f1c46", "#8f6fb8", "#ffe9a8", "#5b568e", "#332f63", "#15122e", "#1d1a3e", "#4a4080"],
    ink: "#15122c", body: "#5a5496", bodyD: "#3a366c", mask: "#fff3cf", accent: "#ff6a7a", stone: ["#c8bcf0", "#7d72b8", "#4a4382"], dust: "#d8d0ff", burst: ["#fff3cf", "#cfc8ff", "#ff9fb0"],
    ambient(emit, dt) {
      if (R() < dt * 14) emit({ x: R() * 320, y: R() * 580, vx: -3 + R() * 6, vy: -6 - R() * 6, life: 4, size: 4 + R() * 3, color: R() < 0.6 ? "#ffffff" : "#ffe08a", alpha: 0.9, shape: SHAPE.spark, pulse: 3 + R() * 4, sway: 6 });
      if (R() < dt * 0.5) emit({ x: -60 + R() * 240, y: -30 + R() * 200, vx: 260, vy: 150, life: 1.1, size: 30, color: "#fff6d6", alpha: 0.9, shape: SHAPE.streak, rot: 0.52 }); // étoile filante
    },
  },
];

const wind = (t, k = 0) => Math.sin(t * 1.7 + k) * 0.6 + Math.sin(t * 3.1 + k * 2) * 0.4;

// ---------- obstacles ----------
/** Hasard toujours pareil pour un même lieu : un rocher garde sa forme. */
export const dice = (n) => () => { n = (Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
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
  else if (k === 6) { for (const [q, h, r_] of [[-5, 7, 3.4], [2, 11, 4.6], [8, 6, 3]]) { const c = r() < 0.5 ? "#c4503c" : "#e0a050"; stroke(g, `M${x + q * s} ${y}V${y - h * s}`, "#efe3bd", 2.2 * s); shape(g, `M${x + q * s - r_ * s} ${y - h * s + 1}Q${x + q * s} ${y - h * s - r_ * 1.7 * s} ${x + q * s + r_ * s} ${y - h * s + 1}Z`, c, 0.9); } for (const q of [-8, 12]) stroke(g, `M${x + q * s} ${y}Q${x + q * s} ${y - 9 * s} ${x + (q + 3) * s} ${y - 15 * s}`, "#7f9a5a", 1.4); }
  else if (k === 7) { for (let i = 0; i < 3; i++) rock(g, W, x + i * 7 - 7, y + (i % 2) * 2, 3.5 + r() * 2, 7 + r() * 9, r, 1); stroke(g, `M${x - 9} ${y + 3}l5 2l6 -2l7 3`, "#ff8a3a", 1.7); }
  else if (k === 8) { for (const [q, z, h] of [[-6, 6, 5], [1, 8, 7], [8, 5, 4]]) veil(g, x + q * s, y - h * s * 0.5, z * s * 1.5, h * s * 1.4, "#ffffff", 1); if (r() < 0.6) for (const [q, c] of [[-4, "#ef6a55"], [5, "#ffd45e"]]) { stroke(g, `M${x + q} ${y - 1}Q${x + q + 1} ${y - 8} ${x + q + 3} ${y - 12 * s}`, "#6aa06a", 1.2); shape(g, ell(x + q + 3, y - 12 * s, 2.6, 2.6), c, 0.8); } }
  else if (k === 9) { for (const [q, h, a] of [[-5, 9, -0.35], [1, 16, 0.05], [7, 10, 0.4]]) { const X = x + q * s + a * h * s, Y = y - h * s; shape(g, `M${x + q * s - 2.6} ${y}L${X - 1.6} ${Y + 4}L${X} ${Y}L${X + 1.8} ${Y + 4}L${x + q * s + 2.8} ${y}Z`, r() < 0.5 ? "#cfc8ff" : "#ffd0e0", 0.9); stroke(g, `M${x + q * s} ${y - 1}L${X} ${Y + 4}`, "#ffffff", 0.9); } }
  else for (let i = 0; i < 2; i++) rock(g, W, x + i * 7 - 3, y + i, 3.5 + r() * 2, 5 + r() * 4, r);
}
const BASE = ["#f3dcb8", "#6fa79c", "#ffffff", "#73907f", "#d9c3ae", "#8a4e4e", "#6f8a5e", "#543c44", "#ffffff", "#4a4486"], images = new Map(); // ce qui s'amasse au pied ; et les obstacles déjà dessinés
const MX = 34, MT = 64, MB = 24;
function build(g, w, W, k, r) {
  const { x, y } = w, X = x + w.w, Y = y + w.h, ruin = k === 1 || k === 4, cut = (l, n) => { const v = Array.from({ length: n }, () => 0.7 + r() * 0.6), s = v.reduce((a, b) => a + b, 0); let q = 0; return v.map((o) => [q, (q += (o / s) * l)]); };
  veil(g, x + w.w / 2, Y - 2, w.w / 2 + 28, 19, BASE[k], 0.75); const sharp = k === 5 || k === 7 || k === 9;
  if (ruin) for (const [a, b] of cut(w.h, Math.max(1, Math.round(w.h / 34)))) for (const [u, v] of cut(w.w, Math.max(1, Math.round(w.w / 26)))) hewn(g, W, x + u, x + v, y + a, y + b, 24 + r() * (r() < 0.35 ? 26 : 9), r, r() < 0.3);
  else if (w.w >= 56 && w.h >= 56) { rock(g, W, x + w.w * 0.3, y + w.h * 0.55, w.w * 0.32, w.h * 0.6 + 14, r, sharp); rock(g, W, x + w.w * 0.58, Y - 4, w.w * 0.45, w.h + 15, r, sharp); rock(g, W, x + w.w * 0.2, Y, w.w * 0.22, 26, r); }
  else for (const [a, b] of cut(w.h, Math.max(1, Math.round(w.h / 36)))) for (const [u, v] of cut(w.w, Math.max(1, Math.round(w.w / 34)))) rock(g, W, x + (u + v) / 2, y + b, (v - u) / 2 + 2.5, b - a + 13 + r() * 16, r, sharp);
  if (k === 2 || k === 8) { g.save(); g.globalCompositeOperation = "source-atop"; const l = g.createLinearGradient(0, y - 30, 0, y + 4); l.addColorStop(0, "#ffffff"); l.addColorStop(0.55, "#ffffffcc"); l.addColorStop(1, "#ffffff00"); g.fillStyle = l; g.fillRect(x - MX, y - MT, w.w + 2 * MX, MT + 6); g.restore(); }
  if (k === 3 || k === 1 || k === 6) { g.save(); g.globalCompositeOperation = "source-atop"; for (let i = 0; i < w.w / 9; i++) veil(g, x + r() * w.w, y - 14 + r() * (w.h + 8), 8 + r() * 8, 4 + r() * 4, k === 3 ? "#7f9f7c" : k === 6 ? "#8fae52" : "#5fa08f", 0.75); g.restore(); } // mousse, algues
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
  if (k === 6 && live) for (const [q, h, z] of [[-9, 13, 8], [4, 21, 12], [13, 11, 7]]) { const e = c + q, a = wind(t * 0.6, w.x + q) * 0.8; stroke(g, `M${e} ${T + 9}Q${e - 2} ${T - h * 0.4} ${e + a} ${T - h}`, W.ink, 5); stroke(g, `M${e} ${T + 9}Q${e - 2} ${T - h * 0.4} ${e + a} ${T - h}`, "#efe3bd", 3.4); shape(g, `M${e + a - z} ${T - h + 2}Q${e + a - z * 0.8} ${T - h - z * 1.1} ${e + a} ${T - h - z * 1.1}Q${e + a + z * 0.8} ${T - h - z * 1.1} ${e + a + z} ${T - h + 2}Q${e + a} ${T - h - 2} ${e + a - z} ${T - h + 2}Z`, q === 4 ? "#c4503c" : "#e0a050", 1.2); g.fillStyle = "#f6ead0"; g.fill(ell(e + a - z * 0.35, T - h - z * 0.4, z * 0.16, z * 0.13)); g.fill(ell(e + a + z * 0.3, T - h - z * 0.55, z * 0.14, z * 0.11)); }
  if (k === 7 && live) { const b = 0.6 + 0.4 * Math.sin(t * 2.2 + w.x); veil(g, c, T + 8, w.w * 0.5 + 16, 30, "#ff7a2e", 0.6 * b); const d = `M${c - 11} ${T - 6}L${c - 5} ${T + 2}L${c - 8} ${T + 10}L${c} ${T + 17}M${c - 5} ${T + 2}L${c + 5} ${T - 2}L${c + 11} ${T + 6}`; stroke(g, d, "#ff6a22", 3.4); stroke(g, d, "#ffe08a", 1.3 * b); }
  if (k === 8 && live) { const a = wind(t * 1.3, w.x) * 3; stroke(g, `M${c} ${T + 10}V${T - 30}`, W.ink, 3.6); stroke(g, `M${c} ${T + 10}V${T - 30}`, "#b07c4a", 2); for (const [i, q] of [[0, "#ef6a55"], [1, "#ffd45e"]]) shape(g, `M${c} ${T - 29 + i * 11}Q${c + 12} ${T - 33 + a + i * 11} ${c + 24 - i * 4} ${T - 25 + a + i * 11}Q${c + 12} ${T - 23 + a + i * 10} ${c} ${T - 20 + i * 11}Z`, q, 1); }
  if (k === 9 && live) { const b = 0.5 + 0.5 * Math.sin(t * 1.6 + w.x), y = T - 13 + Math.sin(t * 1.3 + w.x) * 3; veil(g, c, y, 38, 38, "#ffe9a8", 0.35 + 0.35 * b); shape(g, `M${c} ${y - 12}L${c + 3} ${y - 3}L${c + 12} ${y}L${c + 3} ${y + 3}L${c} ${y + 12}L${c - 3} ${y + 3}L${c - 12} ${y}L${c - 3} ${y - 3}Z`, "#fff3cf", 1); }
  if (k === 5 && live) for (const [q, u, v] of [[-8, 14, -4], [1, 22, 2], [9, 11, 5]]) { const e = c + q, b = 0.6 + 0.4 * Math.sin(t * 2 + w.x + q); veil(g, e, T - u * 0.3, 15, u * 0.9, "#ffb04e", 0.5 * b); shape(g, `M${e - 4} ${T + 9}L${e + v - 1.5} ${T - u + 4}L${e + v + 1.5} ${T - u + 6}L${e + 5} ${T + 9}Z`, "#e8923a", 0.8); stroke(g, `M${e} ${T + 5}L${e + v} ${T - u + 8}`, "#ffe2a0", 1.2); }
}
/** Ce qui traîne au sol d'une salle, sans gêner : touffes, cailloux. */
export function drawLitter(g, W, k, x, y, n) { kept(g, `s${k}|${n % 9}`, x - 16, y - 24, 32, 32, (o) => { const r = dice(n % 9 + 3); veil(o, x, y, 13, 5, BASE[k], 0.5); if (n % 3) tuft(o, W, k, x, y, 0.65 + r() * 0.4, r); else for (let i = 0; i < 3; i++) rock(o, W, x - 7 + i * 6 + r() * 3, y + r() * 4 - 2, 2 + r() * 2.6, 3 + r() * 4, r); }); }
/** La fente d'une pierre qui cache un passage : de la lumière en sort, de plus en plus. */
export function drawCrack(g, w, t) {
  const x = w.x + w.w / 2, y = w.y + w.h - 5, z = 3 - w.fente, b = 0.65 + 0.35 * Math.sin(t * 3); veil(g, x, y - 12, 30 + z * 8, 26, "#ffe2a0", (0.4 + z * 0.2) * b);
  const d = ["M0 0L-3 -8L2 -15L-2 -24L1 -31", "M-3 -8L-11 -12L-14 -19M2 -15L10 -18", "M-2 -24L-9 -29M10 -18L15 -26M-1 -3L9 -6"].slice(0, 1 + z).join(""); g.save(); g.translate(x, y); g.beginPath(); g.rect(-w.w / 2 + 2, -w.h - 12, w.w - 4, w.h + 16); g.clip(); stroke(g, d, "#1a1218", 4.6); stroke(g, d, "#ffd98a", 1.6 + z * 0.4); g.restore();
}
/** Le passage ouvert : des marches qui descendent vers une lueur. */
export function drawHole(g, W, o, t) {
  const { x, y } = o, [top, face, dark] = W.stone; veil(g, x, y + 3, 40, 24, "#ffe2a0", 0.4 + 0.15 * Math.sin(t * 3)); const r = dice(5); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; if (Math.sin(a) < 0.3) rock(g, W, x + Math.cos(a) * 24, y + Math.sin(a) * 14, 4 + r() * 3, 5 + r() * 4, r); }
  shape(g, ell(x, y + 2, 21, 12.6), "#150f1c", 1.4); g.save(); g.clip(ell(x, y + 2, 21, 12.6)); for (let i = 0; i < 4; i++) { shape(g, `M${x - 15 + i * 2} ${y - 6 + i * 5}H${x + 15 - i * 2}V${y - 1.5 + i * 5}H${x - 15 + i * 2}Z`, [top, face, dark, "#2a2030"][i], 0.6); } veil(g, x, y + 12, 18, 9, "#ffd27d", 0.8); g.restore();
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; if (Math.sin(a) >= 0.3) rock(g, W, x + Math.cos(a) * 24, y + Math.sin(a) * 14 + 3, 4 + r() * 3, 4 + r() * 3, r); }
}
/** Ce qui attend dans une salle cachée : un coffre, une source, ou un ermite dans sa souche. */
export function drawFind(g, W, o, t) {
  const { x, y, k, used } = o, bob = Math.sin(t * 2.2); veil(g, x, y + 5, 46, 17, W.sky[5], 0.6); if (!used) veil(g, x, y - 18, 64, 56, "#ffe2a0", 0.5 + bob * 0.08);
  if (k === "coffre") {
    shape(g, `M${x - 25} ${y - 14}H${x + 25}L${x + 23} ${y + 8}Q${x} ${y + 12} ${x - 23} ${y + 8}Z`, "#7a4e30", 1.5); for (const q of [-13, 0, 13]) stroke(g, `M${x + q} ${y - 12}V${y + 9}`, "#54331f", 1.2);
    if (used) { shape(g, `M${x - 25} ${y - 14}L${x - 22} ${y - 33}Q${x} ${y - 41} ${x + 22} ${y - 33}L${x + 25} ${y - 14}Z`, "#54331f", 1.5); shape(g, ell(x, y - 14, 23, 4), "#1b1214", 0.8); } else { shape(g, `M${x - 26} ${y - 13}Q${x - 26} ${y - 30} ${x} ${y - 31}Q${x + 26} ${y - 30} ${x + 26} ${y - 13}Z`, "#94623d", 1.5); stroke(g, `M${x - 13} ${y - 28}V${y - 14}M${x + 13} ${y - 28}V${y - 14}`, "#54331f", 1.2); shape(g, `M${x - 6} ${y - 18}H${x + 6}V${y - 7}Q${x} ${y - 3} ${x - 6} ${y - 7}Z`, "#e8b84e", 1.1); stroke(g, `M${x} ${y - 13}V${y - 9}`, "#54331f", 2); }
    for (const q of [-1, 1]) shape(g, `M${x + q * 20} ${y - 14}H${x + q * 25}L${x + q * 23} ${y + 7}L${x + q * 18} ${y + 8}Z`, "#c99a45", 1);
  } else if (k === "etabli") {
    for (const q of [-1, 1]) stroke(g, `M${x + q * 26} ${y - 14}L${x + q * 29} ${y + 8}M${x + q * 16} ${y - 14}L${x + q * 15} ${y + 5}`, "#54331f", 4.4); shape(g, `M${x - 35} ${y - 19}L${x - 29} ${y - 28}H${x + 30}L${x + 36} ${y - 19}L${x + 34} ${y - 12}H${x - 33}Z`, "#7a4e30", 1.5); shape(g, `M${x - 35} ${y - 19}L${x - 29} ${y - 28}H${x + 30}L${x + 36} ${y - 19}Z`, "#a8744a", 1); stroke(g, `M${x - 27} ${y - 24}H${x + 12}M${x - 20} ${y - 21.5}H${x + 27}`, "#7a4e30", 1);
    stroke(g, `M${x + 14} ${y - 24}L${x + 23} ${y - 37}`, "#8a6248", 3); shape(g, `M${x + 17} ${y - 40}L${x + 21} ${y - 44}L${x + 32} ${y - 36}L${x + 28} ${y - 32}Z`, W.stone[0], 1.1); shape(g, `M${x - 30} ${y - 25}L${x - 25} ${y - 33}L${x - 20} ${y - 25}Z`, "#e8b84e", 0.9);
    if (!used) { const v = y - 40 + bob * 2; veil(g, x - 4, v, 26, 22, "#ffd98a", 0.9); shape(g, `M${x - 4} ${v - 12}L${x - 1} ${v - 3}L${x + 8} ${v}L${x - 1} ${v + 3}L${x - 4} ${v + 12}L${x - 7} ${v + 3}L${x - 16} ${v}L${x - 7} ${v - 3}Z`, "#fff3cf", 1); }
  } else if (k === "source") {
    for (const [r, c] of [[34, W.stone[2]], [30, W.stone[0]]]) shape(g, ell(x, y - 1, r, r * 0.5), c, 1.3); shape(g, ell(x, y - 2, 25, 11.5), used ? W.stone[1] : "#4aa8a0", 1); if (!used) { for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; g.globalAlpha = 1 - q; g.strokeStyle = "#dffff4"; g.lineWidth = 1.4; g.stroke(ell(x, y - 2, 25 * q, 11.5 * q)); } g.globalAlpha = 1; for (let i = 0; i < 5; i++) { const q = (t * 0.7 + i * 0.2) % 1; shape(g, ell(x + Math.sin(i * 2.4) * 14, y - 4 - q * 30, 1.6, 2.4), "#c9fff0", 0); } }
    shape(g, `M${x - 5} ${y - 12}L${x - 7} ${y - 38}Q${x} ${y - 46} ${x + 7} ${y - 38}L${x + 5} ${y - 12}Z`, W.stone[1], 1.3); stroke(g, `M${x} ${y - 36}V${y - 18}M${x} ${y - 26}L${x - 4} ${y - 31}M${x} ${y - 22}L${x + 4} ${y - 27}`, used ? W.stone[2] : "#c9fff0", 1.6);
  } else {
    shape(g, `M${x - 27} ${y + 7}Q${x - 20} ${y - 8} ${x - 22} ${y - 34}L${x - 13} ${y - 42}L${x - 7} ${y - 37}L${x + 2} ${y - 45}L${x + 10} ${y - 38}L${x + 21} ${y - 41}Q${x + 18} ${y - 8} ${x + 28} ${y + 7}Q${x} ${y + 14} ${x - 27} ${y + 7}Z`, "#7a5238", 1.6); stroke(g, `M${x - 17} ${y - 32}Q${x - 14} ${y - 10} ${x - 20} ${y + 5}M${x + 17} ${y - 35}Q${x + 14} ${y - 10} ${x + 21} ${y + 5}`, "#54331f", 1.4); shape(g, ell(x, y - 13, 12.5, 18), "#1b1214", 1.2);
    const h = y - 13 + bob * 1.2; shape(g, `M${x - 10} ${h + 14}Q${x - 10} ${h - 6} ${x} ${h - 8}Q${x + 10} ${h - 6} ${x + 10} ${h + 14}Z`, "#5f7d4d", 1); shape(g, `M${x - 6} ${h - 7}Q${x} ${h - 11} ${x + 6} ${h - 7}Q${x + 7} ${h + 2} ${x} ${h + 7}Q${x - 7} ${h + 2} ${x - 6} ${h - 7}Z`, "#f6efdf", 1); const blink = t % 4 < 0.12; for (const q of [-2.8, 2.8]) blink ? stroke(g, `M${x + q - 1.2} ${h - 1}h2.400`, "#1a1828", 1) : shape(g, ell(x + q, h - 1, 1.3, 2.1), "#1a1828", 0); shape(g, `M${x - 5} ${h + 3}Q${x} ${h + 17} ${x + 5} ${h + 3}Q${x} ${h + 7} ${x - 5} ${h + 3}Z`, "#ffffff", 0.7);
    stroke(g, `M${x + 21} ${y - 38}Q${x + 32} ${y - 44} ${x + 33} ${y - 34}`, "#54331f", 2.2); veil(g, x + 33, y - 26, 24, 24, "#ffd98e", used ? 0.2 : 0.8); shape(g, ell(x + 33, y - 26, 4.6, 6.4), "#ffe2a4", 1);
  }
}
/** Une jarre à casser. */
export function drawPot(g, W, o, t) {
  const { x, y } = o, a = Math.sin(t * 2 + x) * 0.6; veil(g, x, y + 7, 15, 6, W.sky[5], 0.6); veil(g, x, y - 4, 20, 20, "#ffe2a0", 0.28 + a * 0.08);
  shape(g, `M${x - 5} ${y - 12}Q${x - 12} ${y - 6} ${x - 9} ${y + 3}Q${x - 6} ${y + 8} ${x} ${y + 8}T${x + 9} ${y + 3}Q${x + 12} ${y - 6} ${x + 5} ${y - 12}Z`, W.bodyD, 1.2); shape(g, `M${x + 1} ${y - 11}Q${x + 10} ${y - 6} ${x + 7.5} ${y + 2}Q${x + 5} ${y + 6} ${x + 1} ${y + 7}Q${x + 5} ${y - 2} ${x + 1} ${y - 11}Z`, W.body, 0); shape(g, ell(x, y - 12.5, 6.5, 2.4), W.body, 1);
  stroke(g, `M${x - 8} ${y - 3}Q${x} ${y} ${x + 8} ${y - 3}`, W.mask, 1.1); for (const q of [-3, 3]) { g.fillStyle = "#ffe2a0"; g.fill(ell(x + q, y + 2.4, 1.1, 1.9)); }
}
/** L'autel d'un sanctuaire : un vieil arbre dans un cercle de pierres, pâle au sanctuaire, noir et rouge pour un pacte. */
export function drawAltar(g, W, o, t) {
  const { x, y } = o, b = o.used ? 0.25 : 1, r = dice(11), dark = o.pacte; veil(g, x, y - 26, 90, 80, dark ? "#c2314f" : "#ffe9b4", 0.55 * b); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; if (Math.sin(a) < 0.25) rock(g, W, x + Math.cos(a) * 34, y + Math.sin(a) * 15, 5 + r() * 2.5, 9 + r() * 7, r); }
  const kind = dark ? "pacte" : "sanctuaire", coat = (part) => kept(g, `arbre${kind}${part}${o.used ? 1 : 0}${W.ink}`, x - 80, y - 116, 160, 142, (c) => { c.translate(x, y + 2); paintElder(c, kind, part, W.ink, o.used); });
  veil(g, x, y + 5, 34, 13, W.sky[5], 0.55);
  for (const part of [0, 1, 2, 3]) { const s = part === 1 ? 0 : Math.sin(t * (1 + part * 0.17) + part * 1.9) * 0.016; g.save(); g.transform(1, 0, -s, 1, s * y, 0); coat(part); g.restore(); if (part === 1 && !o.used) elderHooks(kind).forEach(([u, v], i) => { // ce qui pend aux branches
    const l = 7 + (i * 5) % 8, q = Math.sin(t * 1.6 + i * 2) * 1.6, a = x + u, b = y + 2 + v; stroke(g, `M${a} ${b}Q${a} ${b + l * 0.6} ${a + q} ${b + l}`, W.ink, 0.9); veil(g, a + q, b + l + 3, 11, 11, dark ? "#ff4a58" : "#ffe9a8", 0.6);
    if (dark) { shape(g, `M${a + q} ${b + l - 0.5}Q${a + q + 3.4} ${b + l + 4} ${a + q} ${b + l + 7}Q${a + q - 3.4} ${b + l + 4} ${a + q} ${b + l - 0.5}Z`, "#d42f48", 0.9); stroke(g, `M${a + q + 0.8} ${b + l + 2.6}V${b + l + 4.4}`, "#ffc2c4", 0.8); }
    else { shape(g, `M${a + q - 3.2} ${b + l + 5}Q${a + q - 2.8} ${b + l} ${a + q} ${b + l - 0.3}Q${a + q + 2.8} ${b + l} ${a + q + 3.2} ${b + l + 5}Z`, "#f6efdf", 0.9); stroke(g, `M${a + q} ${b + l + 5.4}v2`, W.accent, 1.5); } }); }
  for (let i = 9; i--;) { const a = (i / 9) * TAU + 0.3; if (Math.sin(a) >= 0.25) rock(g, W, x + Math.cos(a) * 34, y + Math.sin(a) * 15, 5 + r() * 2.5, 9 + r() * 6, r); }
}

/** Une pierre dressée, avec le signe de ce qui attend sur ce chemin. picked : 1 choisie, -1 l'autre, 0 pas encore de choix. */
export function drawSign(g, W, o, picked, t) {
  const { x, y } = o, [top, face, dark] = W.stone; veil(g, x, y + 5, 34, 13, W.sky[5], 0.6); if (picked >= 0) { g.globalAlpha = picked ? 0.95 : 0.45 + 0.25 * Math.sin(t * 3 + x); g.strokeStyle = W.mask; g.lineWidth = picked ? 3.4 : 2.4; g.stroke(ell(x, y + 5, 30, 12)); g.globalAlpha = 1; }
  shape(g, `M${x - 21} ${y + 6}L${x - 23} ${y - 28}L${x - 13} ${y - 45}L${x + 9} ${y - 47}L${x + 21} ${y - 33}L${x + 22} ${y + 5}Q${x} ${y + 12} ${x - 21} ${y + 6}Z`, face, 1.6); shape(g, `M${x - 21} ${y + 6}L${x - 23} ${y - 28}L${x - 16} ${y - 39}L${x - 13} ${y + 8}Z`, dark, 0); shape(g, `M${x - 13} ${y - 45}L${x + 9} ${y - 47}L${x + 21} ${y - 33}L${x + 6} ${y - 40}Z`, top, 0);
  g.globalAlpha = picked < 0 ? 0.35 : 1; seal(g, o.k, x + 1, y - 18, 34); g.globalAlpha = 1;
}
/** Le marchand : une vieille tortue, son drap et ce qu'elle vend. */
export function drawStall(g, W, o, t) {
  const { x, y } = o; veil(g, x, y + 4, 70, 26, W.sky[5], 0.55); shape(g, `M${x - 46} ${y + 4}L${x - 36} ${y - 14}Q${x} ${y - 20} ${x + 38} ${y - 13}L${x + 47} ${y + 6}Q${x + 2} ${y + 15} ${x - 46} ${y + 4}Z`, "#a8503c", 1.4); stroke(g, `M${x - 40} ${y + 1}Q${x} ${y + 10} ${x + 41} ${y + 2}M${x - 33} ${y - 11}Q${x} ${y - 16} ${x + 34} ${y - 10}`, "#f0c98a", 1.6);
  g.save(); g.translate(x - 2, y - 13); g.scale(1.5, 1.5); drawAnimal(g, "turtle", 0, { t, run: 0, ph: 0 }); g.restore(); if (!o.used) o.left.forEach((k, i, l) => seal(g, k, x + (i - (l.length - 1) / 2) * 27, y - 1 + (i % 2) * 2, 21));
}
/** La table des paris : une dalle, un fruit, un os, et deux flammes rouges. */
export function drawBet(g, W, o, t) {
  const { x, y } = o, [top, face, dark] = W.stone; veil(g, x, y + 4, 62, 24, W.sky[5], 0.65); shape(g, `M${x - 26} ${y - 14}H${x + 25}L${x + 20} ${y + 7}Q${x} ${y + 12} ${x - 21} ${y + 6}Z`, dark, 1.4); shape(g, `M${x - 40} ${y - 21}L${x - 33} ${y - 30}H${x + 34}L${x + 41} ${y - 20}L${x + 36} ${y - 12}Q${x} ${y - 7} ${x - 37} ${y - 12}Z`, face, 1.5); shape(g, `M${x - 40} ${y - 21}L${x - 33} ${y - 30}H${x + 34}L${x + 41} ${y - 20}Q${x} ${y - 15} ${x - 40} ${y - 21}Z`, top, 0);
  if (!o.used) { seal(g, "b-union", x - 12, y - 33, 21); seal(g, "b-os", x + 14, y - 29, 23); }
  for (const q of [-1, 1]) { const u = x + q * 48, h = 13 + Math.sin(t * 9 + q) * 2.5; shape(g, `M${u - 3} ${y + 6}L${u - 4} ${y - 18}H${u + 4}L${u + 3} ${y + 6}Z`, "#e9dcc0", 1.1); if (!o.used) { shape(g, `M${u} ${y - 18 - h}Q${u + 7} ${y - 23} ${u} ${y - 17}Q${u - 7} ${y - 23} ${u} ${y - 18 - h}Z`, "#e2452f", 0.9); shape(g, ell(u, y - 21, 1.8, 3), "#ffd98a", 0); } }
}
/** Ce que les runes laissent au sol. */
export function drawFire(g, o, t) {
  const a = Math.min(1, o.t * 1.6); g.save(); g.globalAlpha = a; if (o.k === "feu") for (let i = 0; i < 3; i++) { const x = o.x + (i - 1) * 8, y = o.y + 9 + (i % 2) * 3, h = 13 + Math.sin(t * 11 + i * 2 + o.x) * 4; shape(g, `M${x} ${y - h}Q${x + 7} ${y - 4} ${x} ${y}Q${x - 7} ${y - 4} ${x} ${y - h}Z`, "#ef6a2e", 0.9); shape(g, ell(x, y - 3.5, 2, 3.4), "#ffd27d", 0); }
  else for (let i = 0; i < 7; i++) { const q = i * 0.9 + o.x, x = o.x + Math.cos(q) * o.r * 0.62, y = o.y + 7 + Math.sin(q) * o.r * 0.42; shape(g, `M${x - 3} ${y}L${x + Math.cos(q) * 4} ${y - 14 * a}L${x + 3} ${y}Z`, i % 2 ? "#6f8f3e" : "#8a5a36", 0.9); } g.restore();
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

/** Nom et avertissement, montrés à la première rencontre. */
export const BEASTS = {
  tambour: ["Le tambour", "son rythme presse les autres : fais-le taire d'abord"],
  porteur: ["Le porte-muraille", "il couvre les autres : passe derrière, ou use son bouclier"], cavalier: ["Le cavalier", "il traverse l'arène, et sans monture il continue à pied"], lancier: ["Le lancier", "il a perdu sa monture, pas sa lance"], jumeau: ["Les jumeaux", "si l'un tombe, tu as quatre secondes pour abattre l'autre"],
  squelette: ["Le marcheur", "il fonce droit sur toi"], fantome: ["Le voile", "il traverse la pierre"], archer: ["Le veilleur", "il vise, puis tire"], moucheron: ["Les moucherons", "fragiles, mais nombreux"], gonfleur: ["L'outre", "elle explose, même sur les siens"], mere: ["La cosse", "elle s'ouvre en deux graines"],
  cuirasse: ["Le porte-pierre", "prends-le à revers ou brise son bouclier"], soigneur: ["Le feuillu", "il soigne les autres, vise-le d'abord"], taupe: ["La fouisseuse", "elle surgit sous tes pieds, bouge"], scorpion: ["Le scorpion", "il bondit et empoisonne"], tourbillon: ["Le tourbillon", "il t'aspire vers lui"],
  oursin: ["L'oursin", "il lance ses piques quand on le frappe"], poulpe: ["Le cracheur", "son encre te ralentit"], boule: ["La boule de neige", "elle rebondit et grossit"], givreur: ["Le givreur", "ses éclats t'engourdissent"], ronce: ["La ronce", "ses racines te clouent sur place"], follet: ["Le follet", "il disparaît et revient ailleurs"],
  rainette: ["La rainette", "elle saute là où le cercle se dessine"], moustique: ["Les moustiques", "ils piquent, puis s'enfuient"], bolet: ["Le bolet", "ses spores empoisonnent le sol"], lezard: ["Le lézard de braise", "le sol brûle derrière lui"], cendre: ["La cendreuse", "elle lâche ses braises en passant au-dessus de toi"], fondeur: ["Le fondeur", "sa fissure court tout droit : fais un pas de côté"],
  cerfvolant: ["Le cerf-volant", "il tourne autour de toi sans cesser de tirer"], souffleur: ["Le joufflu", "il te pousse avec son souffle"], nuee: ["La nuée", "trois éclairs de suite : ne t'arrête pas"], comete: ["La comète", "elle s'assomme contre le mur, profites-en"], astre: ["L'astre mort", "quand il se rallume, il éclate en couronne"], image: ["L'image", "elle fait tout à l'envers de toi, et tire quand tu tires"],
  meduse: ["La lanterne vive", "elle se décharge quand tu approches"], loup: ["Le loup des neiges", "il s'aplatit, puis bondit"], mante: ["La mante", "elle frappe deux fois de suite"],
  momie: ["La momie", "elle se relève une fois"], scarabee: ["Le scarabée", "il fonce et rebondit sur les murs"], idole: ["L'idole", "quand son œil s'allume, écarte-toi"], larve: ["Les larves", "elles sortent par trois"], oeuf: ["L'œuf", "casse-le avant qu'il éclose"], cracheuse: ["La cracheuse", "son acide empoisonne le sol"],
};
