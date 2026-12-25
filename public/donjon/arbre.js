// Les arbres, taillés dans le même bois que les branches (bois.js) : troncs tordus, écorce, racines, rameaux qui se divisent, feuilles par bouquets.
// Deux familles : l'arbre de vie, qui pousse dans le dos du héros, et les grands arbres des sanctuaires et des pactes.
import { blend, carveWood, drawWood } from "./bois.js";
const TAU = Math.PI * 2, rnd = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
const tints = new Map(), tint = (a, b, k) => { const q = a + b + k; let c = tints.get(q); if (!c) { if (tints.size > 400) tints.clear(); tints.set(q, (c = blend(a, b, k))); } return c; };

/** Un membre qui part de `o` vers l'angle `a`, se courbe de `curl` et s'affine de r0 à r1. */
function grow(o, a, len, r0, r1, curl, salt, wob = 0.35, flat = 1) {
  const n = Math.max(3, Math.min(8, Math.round(len / 3.4))), p = [o], r = [r0]; let [x, y] = o;
  for (let i = 1; i <= n; i++) { const b = a + curl * (i / n) + (rnd(salt * 7 + i) - 0.5) * wob * 2; x += (Math.cos(b) * len) / n; y += (Math.sin(b) * len * flat) / n; p.push([x, y]); r.push(r0 + (r1 - r0) * (i / n) ** 0.85); }
  return { p, r, salt };
}
/** Point, direction et épaisseur à la fraction q d'un membre. */
const along = (L, q) => { const k = q * (L.p.length - 1), i = Math.min(L.p.length - 2, Math.floor(k)), f = k - i, [a, b] = [L.p[i], L.p[i + 1]]; return { o: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], a: Math.atan2(b[1] - a[1], b[0] - a[0]), r: L.r[i] + (L.r[i + 1] - L.r[i]) * f }; };

// ---------- feuilles, fleurs ----------
const BLADE = new Path2D("M0 0Q.7 -.98 2.1 0Q.7 .98 0 0Z"), LIT = new Path2D("M0 0Q.7 -.98 2.1 0Q1 -.12 0 0Z"), RIB = new Path2D("M-.3 0H1.850M.45 0L.75 -.34M.85 0L1.200 -.32M.45 0L.75 .34M.85 0L1.200 .32"), PETAL = new Path2D("M0 0Q.75 -.75 1.500 -.35Q1.750 0 1.500 .35Q.75 .75 0 0Z");
function leaf(g, x, y, a, l, c, ink, ribs) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(l, l); g.lineCap = g.lineJoin = "round"; g.strokeStyle = tint(tint(c, "#16201a", 0.62), ink, 0.35); g.lineWidth = 0.3; g.stroke(BLADE); g.fillStyle = c; g.fill(BLADE); g.fillStyle = tint(c, "#fff3b8", 0.3); g.fill(LIT);
  if (ribs) { g.strokeStyle = tint(c, "#16201a", 0.45); g.lineWidth = 0.1; g.stroke(RIB); } g.restore();
}
function flower(g, x, y, s, a, c, ink) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineWidth = 0.3; g.lineJoin = "round"; g.strokeStyle = tint(tint(c, "#7a2740", 0.5), ink, 0.4); for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.stroke(PETAL); } for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.fillStyle = i % 2 ? c : tint(c, "#ffffff", 0.35); g.fill(PETAL); } g.fillStyle = "#e0912c"; g.beginPath(); g.arc(0, 0, 0.42, 0, TAU); g.fill(); g.restore(); }
function fruit(g, x, y, s, c, ink) { g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = 0.45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.3, y + 2); g.stroke(); const b = new Path2D(); b.ellipse(x + 0.3, y + 2 + s, s, s * 1.06, 0, 0, TAU); g.lineWidth = 0.8; g.strokeStyle = tint(tint(c, "#2a1018", 0.6), ink, 0.35); g.stroke(b); g.fillStyle = c; g.fill(b); g.save(); g.clip(b); g.globalAlpha *= 0.45; g.fillStyle = tint(c, "#2a1018", 0.55); g.beginPath(); g.arc(x - 0.5 * s + 0.3, y + 2 + s * 1.7, s * 1.05, 0, TAU); g.fill(); g.restore(); g.fillStyle = "#fff1c4"; g.beginPath(); g.ellipse(x + 0.3 + s * 0.35, y + 2 + s * 0.6, s * 0.2, s * 0.32, 0.6, 0, TAU); g.fill(); }

// ---------- l'arbre de vie ----------
const CROWN = [[1, 2, -7, 0], [0.55, -8, -5, 1], [0.7, 9, -6, 4], [0.84, -10, -7, 7], [0.6, 13, -6, 11], [0.44, -13, -5, 16], [0.93, 10, -9, 21], [0.5, 16, -4, 27], [0.76, -16, -8, 33], [0.97, -6, -10, 41]]; // rameaux : départ le long du tronc, bout, niveau où il sort
export const trunkTall = (level) => 9 + 27 * (Math.min(59, level) / 59) ** 0.62;
const lives = new Map();
function skeleton(level) {
  let T = lives.get(level); if (T) return T; const G = level / 59, tall = trunkTall(level), fat = 0.75 + 2 * G ** 0.7, limbs = [], tips = [], ends = [], mids = [];
  const trunk = grow([0, 1.5], -Math.PI / 2 - 0.12, tall + 1.5, fat, Math.max(0.45, fat * 0.4), 0.26, 5, 0.16 + 0.12 * G); trunk.flare = level > 8;
  for (const [i, [q, dx, dy, from]] of CROWN.entries()) {
    if (level < from) break; const z = i ? Math.min(1, 0.42 + (level - from) * 0.07) : 0.4 + 0.6 * G ** 0.4, s = along(trunk, q), side = Math.sign(dx), len = Math.hypot(dx, dy) * z * 1.08, to = Math.atan2(dy, dx), r = Math.min(s.r * 0.8, 0.45 + 0.9 * G * (z + 0.2)), L = grow(s.o, to + side * 0.34, len, r, 0.24, -side * 0.75, 20 + i, 0.22); limbs.push(L); const e = along(L, 1); tips.push([...e.o, e.a]); { const m = along(L, 0.55); mids.push([...m.o, m.a - side * 0.9]); }
    if (level > from + 4) for (const [k, c] of [[0.42, 1], [0.7, -1]]) { const m = along(L, k), S = grow(m.o, m.a + c * 0.8, len * (0.34 + 0.16 * rnd(i + k)), Math.max(0.28, m.r * 0.7), 0.18, -c * 0.5, 40 + i * 3 + c, 0.2); limbs.push(S); const f = along(S, 1); ends.push([...f.o, f.a]); }
    else { const m = along(L, 0.8); ends.push([...m.o, m.a + side * 0.9]); }
  }
  if (level > 4) for (const [k, a] of [[0, 2.75], [1, 0.4], [2, 2.1], [3, 1], [4, 3.05], [5, 0.1]].slice(0, level > 49 ? 6 : level > 13 ? 4 : 2)) limbs.push(grow([Math.cos(a) * fat * 0.5, 0.6], a, 3 + 7 * G + rnd(k) * 2.5, fat * 0.55, 0.22, a > 1.57 ? -0.5 : 0.5, 70 + k, 0.35, 0.7));
  const spots = []; for (let i = 0; i < Math.max(tips.length, ends.length, mids.length); i++) for (const l of [tips, ends, mids]) if (l[i]) spots.push(l[i]); limbs.push(trunk);
  T = { trunk, tips, spots, wood: carveWood(limbs, level < 9 ? "Noisetier" : "Chêne") }; if (lives.size > 80) lives.clear(); lives.set(level, T); return T;
}
/** o : level, leaves (0 à 1 chacune), t, win ; C : la robe ; dry : couleurs d'automne ; ink : le trait du monde. */
function paintLife(g, o, C, ink, t) {
  const level = o.level ?? 0, T = skeleton(level), m = g.getTransform(), z = Math.hypot(m.a, m.b), all = o.leaves.length, life = o.leaves.reduce((a, b) => a + b, 0) / (all || 1), dry = life < 0.34, gold = level > 58, size = level < 5 ? 2.7 : level < 14 ? 2.3 : 2.05, bunch = level < 5 ? 1 : level < 14 ? 4 : 7, ribs = z > 4;
  const each = (back) => { for (let i = 0; i < all; i++) { const n = o.leaves[i]; if (n < 0.05) continue; for (let k = 0; k < bunch; k++) { const s = T.spots[(i + k * all) % T.spots.length], turn = Math.floor((i + k * all) / T.spots.length); // un bouquet se partage entre plusieurs rameaux : aucun ne reste nu
      const deep = bunch > 1 && k % 2 === 0; if (deep !== back) continue; const h = i * 5 + k, a = s[2] + [0, 0.95, -0.95, 1.7, -1.7, 0.45, -0.45][turn % 7] + (rnd(h) - 0.5) * 0.7 + (t ? Math.sin(t * 2.6 + h) * 0.1 : 0), d = bunch > 2 ? rnd(h + 3) * 1.8 : 0, c = dry ? (h % 2 ? "#d9622f" : "#eda04a") : gold && h % 3 === 0 ? "#ffd25e" : C.leaf[h % 2]; leaf(g, s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d, a, size * n * (0.82 + rnd(h + 9) * 0.36), back ? tint(c, "#1f3b3a", 0.34) : c, ink, ribs); } } };
  if (level < 2) { g.fillStyle = "#a8703f"; g.strokeStyle = tint("#4a2a18", ink, 0.4); g.lineWidth = 0.9; const s = new Path2D("M-3.400 .6Q-3.800 -3 -.4 -3.400L.2 -1.600L1 -3.300Q3.700 -2.600 3.400 .6Q0 2.900 -3.400 .6Z"); g.stroke(s); g.fill(s); g.lineWidth = 0.35; g.stroke(new Path2D("M-2.300 -.6Q-1.500 1 -.6 1.300M2.300 -.8Q1.700 .8 .9 1.300")); } // la graine fendue
  each(true); drawWood(g, T.wood, { wood: "#c89a68", light: "#ecc995", ink, bark: level < 14 ? tint("#7b8f45", "#86603c", Math.round((level / 14) * 8) / 8) : "#80573a" }); each(false);
  if (level > 19) for (let i = 0; i < 9; i++) { const q = rnd(i) * 0.3, s = along(T.trunk, q); g.fillStyle = ["#5d8338", "#7ba54a", "#a3c768"][i % 3]; g.beginPath(); g.ellipse(s.o[0] - s.r * (0.3 + rnd(i + 5) * 0.6), s.o[1], 0.95, 0.7, 0, 0, TAU); g.fill(); } // mousse
  if (o.win || level > 32) T.tips.forEach(([x, y, a], i) => { if (o.win || (i % 2 === 0 && i / T.tips.length < life)) flower(g, x, y, 1.75, a, i % 4 ? "#f7b9c8" : "#ffeef0", ink); });
  if (level > 40) T.spots.forEach(([x, y], i) => { if (i % 5 === 2 && i / T.spots.length < life) fruit(g, x, y + 0.6, 1.75, gold ? "#ffc23c" : "#d8482f", ink); });
}
const prints = new Map();
/** L'arbre de vie, pied en (0, 0), penché de `lean` à la cime. En combat, on garde son image tant qu'aucune feuille ne bouge. */
export function drawLife(g, o, lean, C, ink) {
  const level = Math.min(59, o.level ?? 0), tall = trunkTall(level), G = level / 59, m = g.getTransform(), z = Math.hypot(m.a, m.b), tx = lean * (0.35 + 0.65 * G) + (o.sx ?? 0) * (0.4 + 0.7 * G) + Math.sin(o.t * 1.9) * (0.6 + G);
  g.save(); g.transform(1, 0, -tx / (tall + 8), 1, 0, 0);
  if (z > 3.2) paintLife(g, o, C, ink, o.t);
  else {
    const q = Math.min(3, Math.ceil(z * 2.4) / 2), l = o.leaves.map((n) => Math.round(n * 3) / 3), key = `${level}|${l.map((n) => Math.round(n * 3)).join("")}|${o.win ? 1 : 0}|${C.leaf[0]}|${ink}|${q}`; let c = prints.get(key);
    if (!c) { if (prints.size > 24) { const [k, v] = prints.entries().next().value; prints.delete(k); c = v; } else c = document.createElement("canvas"); c.width = Math.ceil(84 * q); c.height = Math.ceil(84 * q); const k = c.getContext("2d"); k.setTransform(q, 0, 0, q, 42 * q, 68 * q); paintLife(k, { ...o, leaves: l }, C, ink, 0); prints.set(key, c); }
    g.drawImage(c, -42, -68, 84, 84);
  }
  g.restore();
  if (level > 58) for (let i = 0; i < 5; i++) { const a = o.t * 0.7 + i * 1.257, s = 0.6 + 0.4 * Math.sin(o.t * 3 + i * 2), x = tx + Math.cos(a) * 19, y = -tall - 2 + Math.sin(a) * 10; g.fillStyle = "#fff0b0"; g.beginPath(); for (let k = 0; k < 8; k++) { const r = (k % 2 ? 0.7 : 2.7) * s; g.lineTo(x + Math.cos((k * Math.PI) / 4) * r, y + Math.sin((k * Math.PI) / 4) * r); } g.fill(); }
}
/** La motte, pour les portraits : terre hachurée, cailloux, brins d'herbe. front : ce qui passe devant les racines. */
export function drawSoil(g, front, ink) {
  const line = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(new Path2D(d)); };
  if (!front) { const p = new Path2D("M-17 5.500Q-15 1.500 -10 1.700Q-6 -.8 -1 0Q5 -1.400 9 1.200Q15 1 17 5Q13 9 6 8.600Q-1 10.400 -8 8.800Q-15 9 -17 5.500Z"); g.strokeStyle = tint("#2c1a1c", ink, 0.4); g.lineWidth = 1; g.lineJoin = "round"; g.stroke(p); g.fillStyle = "#6d4c3a"; g.fill(p); g.fillStyle = "#8f6748"; g.fill(new Path2D("M-13 3.400Q-8 .6 -1 1.200Q6 -.2 13 3Q7 3.600 2 3.200Q-6 4.800 -13 3.400Z")); return; }
  line("M-14 6.600l3 1M-9 6.400l3.500 1.300M-3 7.400l3.200 .8M3 6.800l3 -.2M8 6.600l3 -1M12.500 4.800l2 -.6M-12 5l2.400 .4M6 4.900l2.600 -.3", "#3b2524", 0.45);
  for (const [x, y, r] of [[-11.5, 6.8, 1.9], [10.6, 6.6, 2.2], [7.4, 7.8, 1.2]]) { const p = new Path2D(`M${x - r} ${y + r * 0.6}L${x - r * 0.8} ${y - r * 0.3}L${x - r * 0.1} ${y - r * 0.8}L${x + r * 0.8} ${y - r * 0.4}L${x + r} ${y + r * 0.6}Z`); g.strokeStyle = tint("#2c1a1c", ink, 0.4); g.lineWidth = 0.8; g.stroke(p); g.fillStyle = "#8b7f86"; g.fill(p); g.fillStyle = "#b9adb0"; g.fill(new Path2D(`M${x - r * 0.1} ${y - r * 0.8}L${x + r * 0.8} ${y - r * 0.4}L${x + r * 0.3} ${y}L${x - r * 0.4} ${y - r * 0.2}Z`)); }
  for (let i = 0; i < 11; i++) { const x = [-14, -13, -12.2, 12.8, 13.6, 14.4, -6, -5.2, 4.6, 5.4, 0.5][i], h = 3 + rnd(i) * 3; line(`M${x} 6.200Q${x + (rnd(i + 4) - 0.5) * 1.5} ${6 - h * 0.6} ${x + (rnd(i + 8) - 0.5) * 4} ${6.2 - h}`, i % 2 ? "#5d8338" : "#8fb65a", 0.55); }
}

// ---------- les grands arbres ----------
const ELDERS = { // le vieil arbre pâle des sanctuaires ; l'arbre noir des pactes
  sanctuaire: { wood: "Bouleau", seed: 3, wob: 0.3, leaf: ["#f2c45c", "#ffe08e", "#e39a3c"], deep: "#7d4a34", bark: "#ddd2c0" },
  pacte: { wood: "Ébène", seed: 11, wob: 0.62, leaf: ["#b8243f", "#e24a5c", "#8f1836"], deep: "#2c1030", bark: "#4b3548" },
};
const elders = new Map();
function elder(kind) {
  let T = elders.get(kind); if (T) return T; const E = ELDERS[kind], s = E.seed, limbs = [], leaves = [], hooks = [], trunk = grow([0, 2], -Math.PI / 2 + (kind === "pacte" ? 0.34 : -0.2), 19, 3.1, 1.9, kind === "pacte" ? -0.7 : 0.45, s, E.wob * 0.7); trunk.flare = true;
  const bough = (o, a, len, r, deep, n) => { // un rameau, qui en porte d'autres
    const c = (a > -1.57 ? -1 : 1) * (0.35 + rnd(n) * 0.5), L = grow(o, a, len, r, Math.max(0.22, r * 0.42), c, n, E.wob); limbs.push(L); if (deep) for (const [q, k] of [[0.45, -1], [0.72, 1], [1, rnd(n + 2) < 0.5 ? -0.4 : 0.4]]) { const m = along(L, q); bough(m.o, m.a + k * (0.55 + rnd(n + q * 9) * 0.4), len * (0.5 + rnd(n + q) * 0.18), Math.max(0.3, m.r * 0.78), deep - 1, n * 3 + Math.round(q * 10)); }
    else for (let i = 0; i < 6; i++) { const m = along(L, 0.25 + i * 0.15), b = m.a + (i % 2 ? 1 : -1) * (0.4 + rnd(n + i) * 0.9), d = rnd(n * 2 + i) * 1.4; leaves.push([m.o[0] + Math.cos(b) * d, m.o[1] + Math.sin(b) * d, b, 1 + rnd(n + i * 5) * 0.55, Math.floor(rnd(n * 5 + i) * 3), rnd(n * 7 + i)]); }
    if (deep === 1 && rnd(n + 6) < 0.6) hooks.push(along(L, 0.8).o);
  };
  [[0.62, -2.75, 11, 1.5], [0.8, -0.35, 11.5, 1.5], [0.95, -2.2, 12, 1.4], [1, -1.45, 11, 1.5], [0.9, -0.85, 11, 1.3]].forEach(([q, a, l, r], i) => bough(along(trunk, q).o, a + (rnd(s + i) - 0.5) * 0.3, l, r, 2, s * 10 + i * 7));
  [3.05, 2.5, 1.9, 1.2, 0.6, 0.1].forEach((a, i) => limbs.push(grow([Math.cos(a) * 1.6, 1.4], a, 7 + rnd(i + s) * 4, 1.5, 0.3, (rnd(i + 3) - 0.5) * 0.9, 90 + i + s, 0.5, 0.6))); limbs.push(trunk);
  T = { E, leaves, hooks: hooks.filter((h) => h[1] < -14).slice(0, 6), wood: carveWood(limbs, E.wood, { knots: [0.45] }), trunk }; elders.set(kind, T); return T;
}
/** Une couche du grand arbre, pied en (0, 0), à l'échelle SPAN. part : 0 feuillage du fond, 1 bois, 2 et 3 feuillage de devant. */
export const SPAN = 2.2;
export function paintElder(g, kind, part, ink, used) {
  const T = elder(kind), E = T.E; g.save(); g.scale(SPAN, SPAN);
  if (part === 1) { drawWood(g, T.wood, { wood: "#c9a27a", light: "#f0dcb8", ink, bark: used ? tint(E.bark, "#77707a", 0.5) : E.bark }); if (kind === "pacte") { const s = along(T.trunk, 0.52); g.fillStyle = "#1a0a18"; g.beginPath(); g.ellipse(s.o[0], s.o[1], 1.5, 2.1, s.a + 1.57, 0, TAU); g.fill(); if (!used) { g.fillStyle = "#ff5a5f"; g.beginPath(); g.ellipse(s.o[0], s.o[1], 0.55, 1.5, s.a + 1.57, 0, TAU); g.fill(); } } }
  else T.leaves.forEach(([x, y, a, l, c, k], i) => { if ((k < 0.42 ? 0 : k < 0.72 ? 2 : 3) !== part || (used && i % 9)) return; const col = used ? "#8b7f86" : E.leaf[c]; leaf(g, x, y, a, l * (part ? 1 : 1.12), part ? col : tint(col, E.deep, 0.5), ink, true); });
  g.restore();
}
/** Où pendent les clochettes et les graines de sang. */
export const elderHooks = (kind) => elder(kind).hooks.map(([x, y]) => [x * SPAN, y * SPAN]);
