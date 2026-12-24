// Le héros : une petite sentinelle masquée, cape sombre doublée d'or, dessiné et animé par le code (aucune image, net à toutes les tailles).
// Repère : pieds en (0, 0), environ 54 de haut. Il regarde vers l'angle `a`, dans toutes les directions.
import { carveWood, drawGrip, drawLeaf, drawWood } from "./bois.js";
import { branch, TINT } from "./branches.js";
export let LINE = "#4a2f2a"; // couleur des creux, reprise du monde
export const ROBES = [
  { cape: "#2d3560", capeD: "#191d3d", fold: "#46528a", lining: "#dfa045", mask: "#f6efdf", maskD: "#cdbfae", limb: "#1a1828", mark: "#c4452f", leaf: ["#7fae4e", "#a8cb62"] },
  { cape: "#7a2c42", capeD: "#471729", fold: "#a34a5c", lining: "#e6c07a", mask: "#f3e9e4", maskD: "#c9b3b0", limb: "#24141c", mark: "#2f7f86", leaf: ["#dfa136", "#f2c964"] },
];
const mix = (a, b, k) => a + (b - a) * k, ease = (k) => 1 - (1 - k) ** 3, clamp = (v) => Math.max(0, Math.min(1, v));

const edges = new Map(), rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Accorde les traits au monde. */
export function setMood(ink) { if (ink !== LINE) { LINE = ink; edges.clear(); } }
/** Le bord d'une forme : sa propre couleur, plus sombre. Pas de contour noir. */
function edge(c) { if (!/^#[0-9a-f]{6}$/i.test(c)) return LINE; let e = edges.get(c); if (!e) { const a = rgb(c), l = rgb(LINE); edges.set(c, (e = `rgb(${a.map((v, i) => Math.round(v * 0.62 + l[i] * 0.38)).join(" ")})`)); } return e; }
/** Forme pleine, au bord adouci. */
export function shape(g, d, fill, w = 1.5) { const p = typeof d === "string" ? new Path2D(d) : d; g.fillStyle = fill; g.fill(p); if (w) { g.strokeStyle = edge(fill); g.lineWidth = w * 0.7; g.lineJoin = g.lineCap = "round"; g.stroke(p); } }
export function stroke(g, d, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); }
export const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, 7); return p; };

const star = (r1, r2, n = 5) => { let d = ""; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1; d += `${i ? "L" : "M"}${(Math.cos((i * Math.PI) / n) * r).toFixed(2)} ${(Math.sin((i * Math.PI) / n) * r).toFixed(2)}`; } return `${d}Z`; };
/** L'arme imaginée, dans un trait de lumière : une par sous-groupe. Arcs : la visée est vers +y. */
const DREAMS = {
  arc: (g, lit, c, u) => { lit("M-29 -5Q-20 8 0 8T29 -5", 2.6); stroke(g, `M-29 -5L0 ${-5 - u * 13}L29 -5`, "#fff", 1); if (u) stroke(g, `M0 ${-5 - u * 13}V13M-3 9L0 13L3 9`, c, 1.6); },
  fronde: (g, lit, c, u) => { lit("M-13 9Q-13 0 0 -2Q13 0 13 9", 2.8); stroke(g, `M-13 9L0 ${2 - u * 16}L13 9`, "#fff", 1.3); shape(g, ell(0, 2 - u * 16, 3.6, 3.2), "#cbb894", 1); },
  arbalete: (g, lit, c, u) => { lit("M-23 0Q-12 13 0 13T23 0", 3.2); lit("M0 -16V15", 2.4); stroke(g, `M-23 0L0 ${-1 - u * 11}L23 0`, "#fff", 1.1); if (u) stroke(g, `M0 ${-1 - u * 11}V20M-3.5 15L0 20L3.5 15`, "#fff", 1.8); },
  harpe: (g, lit, c, u) => { lit("M-25 -6Q-20 12 2 12Q22 11 27 -10", 2.6); for (const q of [-14, -5, 4, 13]) stroke(g, `M${q} ${10 - Math.abs(q) * 0.25}L${q * 0.8} ${-6 - u * 7}`, "#fff", 0.9); lit("M-25 -6L27 -10", 1.4); },
  epee: (g, lit, c) => { const b = "M4 -5L33 -4L42 0L33 4L4 5Z"; g.save(); g.globalAlpha *= 0.35; g.fillStyle = c; g.fill(new Path2D(b)); g.restore(); lit(b); lit("M3 -10Q0 0 3 10", 2.4); stroke(g, "M8 0H33", "#fff", 1); },
  dague: (g, lit, c) => { const b = "M3 -4Q16 -7 27 0Q16 4 3 4Z"; g.save(); g.globalAlpha *= 0.4; g.fillStyle = c; g.fill(new Path2D(b)); g.restore(); lit(b); lit("M2 -7V7", 2.2); stroke(g, "M7 -1Q16 -3 22 -.5", "#fff", 1); },
  hache: (g, lit, c) => { const b = "M15 -4Q19 -15 31 -19Q42 -3 32 14Q21 11 15 4Z"; g.save(); g.globalAlpha *= 0.4; g.fillStyle = c; g.fill(new Path2D(b)); g.restore(); lit(b, 2); stroke(g, "M31 -14Q38 -3 32 9", "#fff", 1.2); },
  lance: (g, lit, c) => { const b = "M34 -5L56 0L34 5L38 0Z"; lit("M-16 0H36", 1.6); g.save(); g.globalAlpha *= 0.5; g.fillStyle = c; g.fill(new Path2D(b)); g.restore(); lit(b, 1.8); stroke(g, "M31 0Q25 6 20 5M31 0Q26 -6 21 -7", "#fff", 1.2); },
  sceptre: (g, lit) => { halo(g, 13); g.fillStyle = "#fff"; g.fill(new Path2D(star(8, 3))); lit("M12 0A12 12 0 1 1 -12 0A12 12 0 1 1 12 0"); },
  torche: (g, lit) => { halo(g, 14); const f = "M-7 7Q-12 -1 -4 -5Q-4 -12 4 -14Q3 -7 8 -4Q12 4 5 8Q0 10 -7 7Z"; g.save(); g.rotate(1.57); g.fillStyle = "#ffd27d"; g.fill(new Path2D(f)); lit(f, 2); g.fillStyle = "#fff"; g.fill(ell(0, 3, 3, 4)); g.restore(); },
  baguette: (g, lit) => { halo(g, 9); g.fillStyle = "#fff"; g.fill(new Path2D(star(9, 2.4, 4))); lit("M8 -9L10 -11M9 8L12 10M-2 -12V-14", 1.6); },
  crosse: (g, lit) => { halo(g, 11); stroke(g, "M-6 -9L3 -2L-3 2L7 9", "#fff", 2.6); lit("M-9 -5A11 11 0 0 1 5 -10M9 5A11 11 0 0 1 -5 10", 1.6); },
};
const halo = (g, r) => { g.save(); g.globalAlpha *= 0.4; g.fill(ell(0, 0, r, r)); g.restore(); };
const carved = new Map(), prints = new Map(); // prints : la branche déjà dessinée, à la taille du combat
/** Une branche (voir branches.js), poignée en (0, 0), pointe vers la droite. dream : force de l'arme imaginée ; pull : corde tendue ; raw : encore brute, sans poignée. */
export function drawStick(g, id, dream = 0, pull = 0, raw = false) {
  const m = g.getTransform(), z = Math.hypot(m.a, m.b);
  if (z > 3) return drawBranch(g, id, dream, pull, raw); // gros plan : au trait
  const key = `${id}|${raw}|${LINE}`, q = Math.min(3, Math.ceil(z * 2.4) / 2), [x0, y0, x1, y1] = branch(id).box, X = x0 - 12, Y = y0 - 12; let p = prints.get(key);
  if (!p || p.q < q) { const c = document.createElement("canvas"), k = c.getContext("2d"); c.width = Math.ceil((x1 - x0 + 24) * q); c.height = Math.ceil((y1 - y0 + 24) * q); k.setTransform(q, 0, 0, q, -X * q, -Y * q); drawBranch(k, id, 0, 0, raw); if (prints.size > 40) prints.clear(); prints.set(key, (p = { c, q })); }
  g.drawImage(p.c, X, Y, p.c.width / p.q, p.c.height / p.q); if (dream > 0.02) drawDream(g, branch(id), dream, pull);
}
function drawBranch(g, id, dream, pull, raw) {
  const b = branch(id), all = b.main + b.twigs; let o = carved.get(id); if (!o) { if (carved.size > 300) carved.clear(); carved.set(id, (o = carveWood(b.limbs, b.tree, { burl: b.burl }))); }
  if (b.rare) { g.save(); g.globalAlpha *= 0.08 + b.rare * 0.045; for (const w of [1.5, 3, 4.5]) stroke(g, all, TINT[b.rare], b.w + w + b.rare * w * 0.3); g.restore(); } // sa rareté luit autour
  drawWood(g, o, { wood: b.wood, light: b.light, ink: LINE }); if (!raw) drawGrip(g, o.trunk, b.ribbon ?? "#d8bd8a", LINE);
  for (const [x, y, u, v] of b.marks ?? []) { stroke(g, `M${x} ${y}L${u} ${v}`, LINE, 2.2); stroke(g, `M${x} ${y}L${u} ${v}`, "#f6e2bd", 1.1); } // les entailles
  for (const [x, y, r, l] of b.leaves) { drawLeaf(g, x, y, r + 1.1, l * 0.72, b.green); drawLeaf(g, x, y, r, l, b.green); }
  const [x, y] = b.at, [ex, ey] = b.end;
  if (b.extra === "ruban") { stroke(g, `M${x - 1.5} ${y - 2.6}L${x} ${y + 2.6}M${x + 1.5} ${y - 2.6}L${x + 3} ${y + 2.6}`, b.ribbon, 1.9); stroke(g, `M${x + 1} ${y + 2.4}Q${x - 2} ${y + 6} ${x - 5} ${y + 5}`, b.ribbon, 1.5); }
  else if (b.extra === "peinture") stroke(g, `M${x + 1} ${y - 1.4}V${y + 1.4}M${x + 4} ${y - 1.4}V${y + 1.4}M${x + 7} ${y - 1.2}V${y + 1.2}`, b.ribbon, 1.5);
  else if (b.extra === "mousse") for (let q = 0; q < 14; q++) { g.fillStyle = ["#5d8338", "#7ba54a", "#a3c768"][q % 3]; g.fill(ell(x - 1 + ((q * 5) % 14) * 0.5, y - 1.9 + ((q * 7) % 5) * 0.28, 0.95, 0.75)); }
  else if (b.extra === "champignon") { stroke(g, `M${x + 3} ${y - 1}V${y - 4}`, "#f4efe2", 1.6); shape(g, `M${x - 0.5} ${y - 4}Q${x + 3} ${y - 9} ${x + 6.5} ${y - 4}Z`, "#d9503c", 0.9); }
  else if (b.extra === "baies") for (const [q, r] of [[0, 2], [2.6, 3.4], [-1.6, 4.4]]) shape(g, ell(ex + q, ey + r, 1.5, 1.5), "#d23c4b", 0.8);
  else if (b.extra === "plume") { g.save(); g.translate(x, y + 2); g.rotate(2.2); shape(g, "M0 0Q5 -4 12 0Q5 2.5 0 0Z", "#f4efe2", 0.9); stroke(g, "M0 0L9 -.5", b.ribbon, 0.9); g.restore(); }
  if (b.rare > 1) for (const q of [b.at, b.end, b.tip].slice(0, b.rare - 1)) { g.fillStyle = b.rare > 3 ? "#ffe39a" : "#ffffff"; g.save(); g.translate(q[0] + 5, q[1]); g.fill(new Path2D(star(2.6, 0.9, 4))); g.restore(); } // étincelles dans le bois
  if (dream > 0.02) drawDream(g, b, dream, pull);
}
function drawDream(g, b, dream, pull) {
  const c = b.glow; g.save(); g.globalAlpha *= dream; g.fillStyle = c; if (b.fam === "baton") g.translate(b.tip[0], b.tip[1]); else if (b.dx) g.translate(b.dx, 0);
  DREAMS[b.sub](g, (p, w = 1.6) => { g.save(); g.globalAlpha *= 0.28; stroke(g, p, c, w * 4); g.restore(); stroke(g, p, c, w); }, c, pull);
  g.restore();
}
/** Portrait d'une branche, centré, pour les menus. */
export function stickPicture(id, size, dream = 0, raw = false) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), b = branch(id), aura = !dream || b.fam === "arc" ? null : b.fam === "baton" ? [b.tip[0] - 13, b.tip[1] - 13, b.tip[0] + 13, b.tip[1] + 13] : [0, b.sub === "hache" ? -20 : -8, (b.dx ?? 0) + { epee: 43, dague: 28, hache: 38, lance: 57 }[b.sub], b.sub === "hache" ? 15 : 8];
  const [x0, y0, x1, y1] = b.box.map((v, i) => (aura ? (i < 2 ? Math.min : Math.max)(v, aura[i]) : v)), s = Math.min(1.75, 50 / Math.hypot(x1 - x0, y1 - y0)), bow = dream && b.fam === "arc", z = bow ? 0.9 : s;
  c.width = c.height = size * 3; c.style.width = c.style.height = `${size}px`; g.scale((size * 3) / 60, (size * 3) / 60); g.translate(30, 30); g.rotate(-0.8); g.scale(z, z); g.translate(bow ? 0 : -(x0 + x1) / 2, bow ? -3 : -(y0 + y1) / 2);
  drawStick(g, id, dream, 0, raw); return c;
}

/** L'arbre de vie, enraciné dans le dos. Il pousse avec le niveau du héros (0 à 59) : un germe sur l'épaule, puis un tronc, des branches, des fleurs, des fruits.
 *  `leaves` (0 à 1 chacune) = la vie qui reste ; il fleurit à la victoire. Pied en (0, 0). */
export const STAGES = [[0, "Germe"], [2, "Pousse"], [5, "Jeune plant"], [9, "Arbuste"], [14, "Arbrisseau"], [20, "Jeune arbre"], [26, "Arbre feuillu"], [33, "Arbre en fleurs"], [41, "Arbre fruitier"], [50, "Grand arbre"], [59, "Arbre étoilé"]];
export const stageOf = (level) => STAGES.findLastIndex(([l]) => level >= l);
export const leafCount = (level) => 3 + Math.floor(level * 0.46);
const CROWN = [[1, 3, -8, 0], [0.55, -8, -5, 1], [0.74, 9, -6, 4], [0.86, -10, -6, 7], [0.62, 13, -5, 11], [0.44, -13, -5, 16], [0.93, 10, -9, 21], [0.5, 17, -3, 27], [0.78, -16, -8, 33], [1, -7, -10, 41]]; // rameaux : départ le long du tronc, bout, niveau où il sort
const LEAF = new Path2D("M-1 0Q4 -5.4 10 0Q4 5.4 -1 0Z"), GLOSS = new Path2D("M0 -.3Q4 -4.300 8.600 -.4Z"), VEINS = new Path2D("M0 0H7.500M2.600 0L4.200 -1.800M4.800 0L6.300 -1.300M3 0L4.600 1.700"), dot = (x, y, r) => ell(x, y, r, r);
const line = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(p); };
function drawTree(g, o, lean, C) {
  const level = o.level ?? 0, n = o.leaves, G = level / 59, tall = 9 + 27 * G ** 0.62, fat = 0.5 + 0.62 * G ** 0.7, tx = lean * (0.35 + 0.65 * G) + (o.sx ?? 0) * (0.4 + 0.7 * G) + Math.sin(o.t * 1.9) * (0.6 + G), ty = -tall + (o.sy ?? 0) * 0.6, at = (q) => [2 * q * (1 - q) * lean * 0.15 + q * q * tx, -2 * q * (1 - q) * tall * 0.63 + q * q * ty];
  const trunk = `M0 0Q${lean * 0.15} ${-tall * 0.63} ${tx} ${ty}`, twigs = new Path2D(), tips = [], mids = [], twins = [];
  for (const [i, [q, dx, dy, from]] of CROWN.entries()) {
    if (level < from) break; const z = i ? Math.min(1, 0.4 + (level - from) * 0.075) : 0.35 + 0.65 * G ** 0.4, [x, y] = at(q), w = Math.sin(o.t * 3 + i * 1.7) * 0.9 * z, u = dx * z, v = dy * z, ex = x + u + w, ey = y + v;
    twigs.moveTo(x, y); twigs.quadraticCurveTo(x + u * 0.6, y, ex, ey); tips.push([ex, ey, Math.atan2(v, u)]); mids.push([x + u * 0.55, y + v * 0.35, u < 0 ? 2.6 : 0.5]); twins.push([ex, ey, Math.atan2(v, u) + (u < 0 ? 1.3 : -1.3)]);
  }
  const foot = level > 13 ? (level > 49 ? "M0 0Q-6 1 -11 7M0 0Q6 1 10 8M-2 1Q-3 5 -5 10M1 1Q3 5 4 10" : "M0 0Q-5 2 -8 6M0 0Q4 2 7 7M0 0Q-1 4 0 8") : level > 4 ? "M0 0Q-3 1 -5 3M0 0Q3 1 5 3M0 0V4" : "", bark = level < 5 ? "#7d9a45" : level < 14 ? "#8a7040" : "#8a5a36", T = new Path2D(trunk), F = new Path2D(foot); // jeune, la tige est verte
  if (level < 2) shape(g, "M-3.400 0Q-3.600 -3.600 0 -3.800Q3.600 -3.600 3.400 0Q0 2.600 -3.400 0Z", "#a8703f", 1); // la graine, encore là
  for (const [p, w] of [[F, 2.5], [twigs, 1.1 + 1.5 * fat], [T, 3 * fat + 0.3]]) { line(g, p, edge(bark), w + 1.2); } for (const [p, w] of [[F, 2.5], [twigs, 1.1 + 1.5 * fat], [T, 3 * fat + 0.3]]) line(g, p, bark, w);
  if (level > 8) { g.save(); g.translate(0.5, -0.5); line(g, T, "#c08a58", 0.7); g.restore(); let d = ""; for (const q of [0.14, 0.3, 0.52, 0.7]) { const [x, y] = at(q); d += `M${x - 1.1} ${y}q1 -.8 1.800 .2`; } line(g, new Path2D(d), "#4f3020", 0.55); }
  if (level > 19) { const [x, y] = at(0.36); line(g, ell(x + 0.2, y, 0.7, 1), "#4f3020", 0.5); for (const [u, v] of [[-2.4, 1], [1.8, 0.6], [-0.6, -1.6]]) { g.fillStyle = "#8fb65a"; g.fill(ell(u, v, 1.7, 1)); } } // nœud, et mousse au pied
  const dry = n.reduce((a, b) => a + b, 0) < n.length * 0.34, m = g.getTransform(), close = Math.hypot(m.a, m.b) > 3.2, size = 0.6 + 0.3 * Math.min(1, level / 16), gold = level > 58, spots = [...tips, ...mids, ...twins], N = Math.min(n.length, spots.length); // presque nu : couleurs d'automne
  for (let i = 0; i < N; i++) {
    const k = n[i] * size; if (n[i] < 0.05) continue; const [x, y, r] = spots[i], c = dry ? "#e2703a" : gold && i % 3 === 0 ? "#ffd25e" : C.leaf[i % 2];
    g.save(); g.translate(x, y); g.rotate(r + Math.sin(o.t * 4 + i * 2) * 0.16); g.scale(k, k); shape(g, LEAF, c, 1.1); g.fillStyle = "rgb(255 255 225 / .28)"; g.fill(GLOSS); if (close || N < 15) line(g, VEINS, dry ? "#a8451f" : edge(c), 0.42); g.restore();
  }
  const life = N ? n.reduce((a, b) => a + b, 0) / n.length : 0;
  if (o.win || level > 32) tips.forEach(([x, y], i) => { // fleurs : une par bout de rameau
    if (!o.win && (i % 2 || i / tips.length > life)) return; g.fillStyle = i % 4 ? "#ffe3ea" : "#ffffff"; for (let j = 0; j < 5; j++) g.fill(dot(x + Math.cos(j * 1.257) * 1.9, y + Math.sin(j * 1.257) * 1.9, 1.5)); g.fillStyle = "#f3b63f"; g.fill(dot(x, y, 1.1));
  });
  if (level > 40) mids.forEach(([x, y], i) => { if (i % 2 === 0 || i / mids.length > life) return; const s = Math.sin(o.t * 2.4 + i) * 0.5; line(g, new Path2D(`M${x} ${y}L${x + s} ${y + 3}`), "#6b4a2a", 0.6); shape(g, dot(x + s, y + 4.8, 2.1), gold ? "#ffcf4a" : "#e2632f", 0.9); g.fillStyle = "#fff1c4"; g.fill(dot(x + s - 0.7, y + 4.1, 0.6)); }); // fruits
  if (gold) for (let i = 0; i < 5; i++) { const a = o.t * 0.7 + i * 1.257, z = 0.6 + 0.4 * Math.sin(o.t * 3 + i * 2); g.save(); g.translate(tx + Math.cos(a) * 17, ty - 2 + Math.sin(a) * 9); g.scale(z, z); g.fillStyle = "#fff0b0"; g.fill(TWINKLE); g.restore(); }
}
const TWINKLE = new Path2D(star(2.8, 0.8, 4));
/** Portrait de l'arbre à ce niveau, pour les menus. */
export function treePicture(level, size, dark = false) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), tall = 9 + 27 * (level / 59) ** 0.62, high = tall + 22, z = 1 / Math.max(28, high + 8); c.width = c.height = size * 3; c.style.width = c.style.height = `${size}px`; if (dark) c.style.filter = "brightness(0) opacity(.22)";
  g.scale(size * 3 * z, size * 3 * z); g.translate(0.5 / z, 1 / z - 11); shape(g, "M-15 4Q-12 -2.500 -3 -2Q8 -3 14 3Q16 7 9 8Q-4 10 -12 8Q-17 7 -15 4Z", "#9a7048", 1); drawTree(g, { t: 0.4, level, leaves: Array(leafCount(level)).fill(1) }, 3, ROBES[0]); shape(g, "M-13 5Q-6 2.500 0 4Q7 2.500 13 5Q12 8 5 8.500Q-6 9.500 -13 5Z", "#8a623d", 0); return c;
}

/**
 * o : a (regard), t (temps), walk (0 à 1), ph (phase du pas), sx/sy (vent dans la cape), stick, robe (0 ou 1), level (0 à 59 : la taille de l'arbre),
 *     arm (null | "wind" | "hit"), k (0 à 1 dans ce geste), leaves (arbre de vie), hurt, fall (0 debout, 1 couché), win
 */
export function drawHero(g, o) {
  const C = ROBES[o.robe ?? 0], { t } = o, B_ = branch(o.stick), stick = B_.fam, a = o.win ? Math.PI / 2 : o.a, fx = Math.cos(a), fy = Math.sin(a), rx = -fy, ry = fx; // (rx, ry) : son côté droit
  const back = fy < -0.35, front = Math.max(0, fy), walk = o.walk ?? 0, s = Math.sin(o.ph) * walk, breath = Math.sin(t * 2.4) * 0.5;
  const jump = o.win ? Math.abs(Math.sin(t * 6)) * 7 : 0, bob = -Math.abs(Math.cos(o.ph)) * 1.8 * walk + breath * 0.5 * (1 - walk);
  g.save();
  if (o.fall) { g.translate(o.fall * 17 * (fx < 0 ? -1 : 1), -o.fall * 5); g.rotate(o.fall * 1.45 * (fx < 0 ? 1 : -1)); }
  g.translate(0, -jump);
  if (o.hurt) { g.translate(-fx * 4 * o.hurt, 0); g.rotate(-fx * 0.16 * o.hurt); } else g.rotate(fx * 0.07 * walk);

  // jambes : deux traits d'encre, fines comme des brindilles
  for (const k of [-1, 1]) {
    const x = rx * 3.8 * k + fx * s * 7 * k, y = -0.6 + ry * 1.4 * k + fy * s * 3.4 * k - Math.max(0, s * k) * 2.4;
    stroke(g, `M${rx * 3 * k} -13Q${(x + rx * 3 * k) / 2 + fx * 1.6} -7 ${x} ${y - 1}`, C.limb, 3.4); shape(g, `M${x - 2.2} ${y - 2}Q${x + fx * 3} ${y - 3} ${x + fx * 4.6 + 2} ${y + 0.6}Q${x + fx * 2} ${y + 2} ${x - 2.8} ${y + 1}Z`, C.limb, 0.8);
  }

  // cape : deux rangs de longues feuilles de tissu, qui s'ouvrent devant et filent dans le vent
  const wx = o.sx ?? 0, wy = o.sy ?? 0, w1 = Math.sin(t * 4.6 + 1) * (0.7 + walk * 1.5), w2 = Math.sin(t * 5.3) * (0.7 + walk * 1.7), wide = 0.8 + 0.2 * Math.abs(fy), T = -31 + bob;
  const petals = (n, W, y, pull, c, trim, sag = 0) => { // n pointes, demi-largeur W au bas, y : le bas
    const cx = -fx * 2.4 * pull + wx * pull, X = (q) => cx + (q * 2 - 1) * W, Y = (q) => y + wy * 0.5 * pull - sag * (1 - Math.abs(q * 2 - 1)); let d = `M${-5.4 * wide} ${T}C${-8 * wide} ${T + 9} ${X(0) - 1} ${Y(0) - 13} ${X(0)} ${Y(0) - 3}`, hem = `M${X(0)} ${Y(0) - 3}`;
    for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, e = (i + 1) / n, f = i % 2 ? w1 : w2, z = `Q${X((i + 0.12) / n) + f * 0.4} ${Y(q) + 1} ${X(q) + f + wx * 0.12} ${Y(q) + 3.4 + (i % 2)}Q${X((i + 0.8) / n) + f * 0.3} ${Y(q)} ${X(e)} ${Y(e) - (i < n - 1 ? 5.4 : 3)}`; d += z; hem += z; }
    shape(g, `${d}C${X(1) + 1} ${Y(1) - 13} ${8 * wide} ${T + 9} ${5.4 * wide} ${T}Z`, c, 1.2); if (trim) stroke(g, hem, trim, 0.9);
    return { X, Y };
  };
  const cape = () => petals(5, 14.5 * wide, -6, 1, C.capeD, back ? C.lining : "");
  // geste du bras qui tient le bois
  const chest = [0, -24 + bob], aim = (d, an = a) => [chest[0] + Math.cos(an) * d, chest[1] + Math.sin(an) * d * 0.8];
  let hand = [rx * (11 + 3 * front) + fx * 7 * (1 - front) + fx * s * 3, -18 + bob + ry * 2 - s * 1.2], ang = -Math.PI / 2 + (fy > 0.3 ? -0.42 : Math.abs(fx) > 0.25 ? Math.sign(fx) * 0.85 : rx * 0.35) + s * 0.12, dream = 0, pull = 0;
  let off = [-rx * 11 + fx * 2 - fx * s * 4, -17 + bob - ry * 2 + s * 1.2]; // l'autre main
  if (o.win) { hand = [-9, -47]; ang = -1.75 + Math.sin(t * 9) * 0.2; off = [12, -44]; dream = 1; }
  else if (o.arm) {
    const hit = o.arm === "hit", k = clamp(o.k);
    if (B_.sub === "lance") { const e = ease(k); hand = aim(hit ? mix(20, 9, e) : mix(9, 4, k)); ang = a; dream = hit ? 1 - k * 0.6 : k * 0.6; }
    else if (stick === "epee") { const q = a + (hit ? mix(-1.9, 1.5, ease(k)) : mix(-0.6, -1.9, k)); hand = aim(hit ? 15 : 12, q); ang = q; dream = hit ? 1 - k * 0.6 : k * 0.6; }
    else if (stick === "baton") {
      const up = [rx * 8 + fx * 2, -43 + bob], to = aim(17), q = hit ? ease(clamp(k * 3)) : 0, near = -Math.PI / 2 + Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)) * q;
      hand = hit ? [mix(up[0], to[0], q), mix(up[1], to[1], q)] : [mix(hand[0], up[0], ease(k)), mix(hand[1], up[1], ease(k))]; ang = hit ? near : -Math.PI / 2; dream = hit ? 1 - k * 0.5 : k * 0.8;
    } else { hand = aim(15); ang = a - Math.PI / 2; pull = hit ? 0 : ease(k); off = aim(15 - 5 - pull * 13); dream = hit ? 1 - k * 0.6 : 0.4 + k * 0.6; }
  }
  const sleeve = (from, to) => { // bras fin, pan de cape sur l'épaule, bracelet d'or
    const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], k = Math.min(1, 11 / l), e = [from[0] + dx * k * 0.8, from[1] + dy * k * 0.8];
    stroke(g, `M${from.join(" ")}Q${from[0] + dx * 0.5 + n[0] * 1.6} ${from[1] + dy * 0.5 + n[1] * 1.6} ${to.join(" ")}`, C.limb, 3.2); shape(g, ell(to[0], to[1], 2.5, 2.4), C.limb, 0.8); stroke(g, `M${to[0] - (dx / l) * 3.6 - n[0] * 1.8} ${to[1] - (dy / l) * 3.6 - n[1] * 1.8}l${n[0] * 3.6} ${n[1] * 3.6}`, C.lining, 1.3);
    shape(g, `M${from[0] - n[0] * 3.4 - dx / l} ${from[1] - n[1] * 3.4 - 1}Q${e[0] - n[0] * 4} ${e[1] - n[1] * 4} ${e[0] + (dx / l) * 2.6} ${e[1] + (dy / l) * 2.6}Q${e[0] + n[0] * 4} ${e[1] + n[1] * 4} ${from[0] + n[0] * 3.4 - dx / l} ${from[1] + n[1] * 3.4 - 1}Z`, C.cape, 1);
  };
  const armR = () => { g.save(); g.translate(...hand); g.rotate(ang); drawStick(g, o.stick, dream, pull); g.restore(); sleeve([rx * 6.4, -27 + bob + ry], hand); };
  const armL = () => sleeve([-rx * 6.4, -27 + bob - ry], off);
  const behind = (h) => h[1] < -27 + bob && fy < 0.2 || fy < -0.35;

  const tree = () => { if (!o.leaves) return; const lean = -fx * 13 + fy * 11 * (1 - Math.abs(fx)), G = (o.level ?? 0) / 59, tall = 9 + 27 * G ** 0.62; g.save(); g.translate(-fx * 6 + lean * 0.25 * (1 - G), Math.min(-24, tall - 57 - 4 * G) + bob); drawTree(g, o, lean, C); g.restore(); }; // la cime dépasse toujours de la capuche, même quand ce n'est qu'un germe

  if (!back) { tree(); cape(); }
  if (behind(hand)) armR();
  if (behind(off)) armL();

  // le devant de la cape, plus court, ouvert sur une doublure d'or
  if (back) { cape(); const { X, Y } = petals(3, 11.5 * wide, -14, 0.6, C.cape, C.lining); g.save(); g.globalAlpha *= 0.7; for (const q of [0.33, 0.67]) stroke(g, `M${(q - 0.5) * 9} ${T + 6}Q${(q - 0.5) * 14} ${T + 14} ${X(q)} ${Y(q) - 6}`, C.capeD, 1); g.restore();
    const cx = X(0.5) * 0.5, cy = -20 + bob, z = 0.55 + 0.45 * -fy; g.save(); g.translate(cx, cy); g.scale(z, 1); stroke(g, "M0 5V-3M0 2.500L-3.400 -.8M0 .8L3.400 -2.400", C.lining, 0.9); stroke(g, ell(0, 0.6, 5.4, 6), C.lining, 0.6); g.restore();
  } else {
    petals(4, 11.4 * wide, -8.5, 0.5, C.cape, C.lining); const c = fx * 4.6, k = 0.4 + 0.6 * front, bx = c * 1.3 + wx * 0.3; shape(g, `M${c * 0.5 - 1.2 * k} ${T + 3}Q${bx - 5 * k} -18 ${bx - 5.4 * k} -9.500Q${bx} -5 ${bx + 5.4 * k} -9.500Q${bx + 5 * k} -18 ${c * 0.5 + 1.2 * k} ${T + 3}Z`, C.capeD, 0.8); stroke(g, `M${c * 0.5 - 1.2 * k} ${T + 3}Q${bx - 5 * k} -18 ${bx - 5.4 * k} -9.500M${c * 0.5 + 1.2 * k} ${T + 3}Q${bx + 5 * k} -18 ${bx + 5.4 * k} -9.500`, C.lining, 1.1);
    g.save(); g.globalAlpha *= 0.8; for (const q of [-1, 1]) stroke(g, `M${q * 5.4 * wide} ${T + 5}Q${q * 7.8 * wide + wx * 0.1} -20 ${q * 8.6 * wide + wx * 0.35} -13`, C.fold, 0.9); g.restore();
  }
  // col : une couronne de feuilles
  const leafy = (q, l, c) => { const a = Math.PI / 2 + q * 1.25, x = Math.sin(q * 1.25) * 5 * wide, y = T + 1; shape(g, `M${x - 3.2} ${y - 1}Q${x + Math.cos(a) * l * 0.5 - 3} ${y + l * 0.55} ${x - Math.cos(a) * l * 0.95} ${y + Math.sin(a) * l}Q${x + 3.4} ${y + l * 0.5} ${x + 3.2} ${y - 1}Z`, c, 0.9); };
  for (const q of [-1, 1, -0.5, 0.5, 0]) leafy(q, 8.5 + front, Math.abs(q) === 1 ? C.capeD : q ? C.cape : C.fold);

  // tête : capuche ronde, masque de bois pâle fendu d'un trait, deux rameaux en guise de cornes
  const hy = -40 + bob * 1.15, ox = fx * 1.6, mx = ox + fx * 3, ew = 8.7 - Math.abs(fx) * 1.3, tip = wx * 0.12;
  const horn = (q, c) => { const x = ox + q * (6 - Math.abs(fx) * 1.4), y = hy - 6.5; for (const [w, k] of [[3.6, edge(c)], [2.5, c]]) stroke(g, `M${x} ${y}Q${x + q * 6} ${y - 3} ${x + q * 6.4 + tip} ${y - 12}M${x + q * 5.2} ${y - 5.4}Q${x + q * 9.6} ${y - 6.4} ${x + q * 11 + tip} ${y - 9.6}`, k, w); };
  horn(fx > 0 ? 1 : -1, back ? C.maskD : C.maskD); shape(g, `M${ox - 10.4} ${hy + 1}Q${ox - 10.6} ${hy - 10.6} ${ox - fx * 2} ${hy - 11.4}Q${ox + 10.6} ${hy - 10.6} ${ox + 10.4} ${hy + 1}Q${ox + 8.6} ${hy + 9.6} ${ox} ${hy + 10.4}Q${ox - 8.6} ${hy + 9.6} ${ox - 10.4} ${hy + 1}Z`, back ? C.cape : C.capeD, 1.2);
  if (back) { stroke(g, `M${ox} ${hy - 10}Q${ox + 1.4} ${hy} ${ox} ${hy + 9}`, C.capeD, 1.1); stroke(g, `M${ox - 7.6} ${hy + 7}Q${ox} ${hy + 11.6} ${ox + 7.6} ${hy + 7}`, C.lining, 0.9); }
  else {
    const cy = hy + 0.4 + fy * 0.8, L = mx - ew, Q = mx + ew, m = new Path2D(`M${mx} ${cy - 10.4}C${mx + ew * 0.8} ${cy - 10.6} ${Q + 0.6} ${cy - 5} ${Q} ${cy + 0.6}C${Q - 0.4} ${cy + 5.6} ${mx + ew * 0.42} ${cy + 9.4} ${mx + fx} ${cy + 11}C${mx - ew * 0.42} ${cy + 9.4} ${L + 0.4} ${cy + 5.6} ${L} ${cy + 0.6}C${L - 0.6} ${cy - 5} ${mx - ew * 0.8} ${cy - 10.6} ${mx} ${cy - 10.4}Z`);
    shape(g, m, C.mask, 1.1); g.save(); g.clip(m); g.globalAlpha *= 0.7; g.fillStyle = C.maskD; g.fill(new Path2D(`M${L - 2} ${cy - 11}Q${L + 4.4} ${cy + 2} ${mx + 1} ${cy + 12}L${L - 3} ${cy + 12}Z`)); g.restore();
    const blink = t % 3.7 < 0.11 || o.fall > 0.6, gap = ew * (0.3 + 0.14 * front);
    for (const q of [-1, 1]) {
      const x = mx + fx * 2.3 + q * gap, y = cy + 1; if (front < 0.12 && q * fx < 0 && Math.abs(fx) > 0.9) continue;
      if (blink || o.win) stroke(g, o.win ? `M${x - 2} ${y + 1.2}Q${x} ${y - 2.6} ${x + 2} ${y + 1.2}` : `M${x - 1.9} ${y}H${x + 1.9}`, C.limb, 1.4);
      else { g.fillStyle = C.limb; g.fill(new Path2D(`M${x - q * 1.7} ${y - 4.4}Q${x + q * 3.2} ${y - 3.4} ${x + q * 2.5} ${y + 1.6}Q${x + q * 1.4} ${y + 4.4} ${x - q * 0.8} ${y + 3.6}Q${x - q * 2.7} ${y + 1} ${x - q * 1.7} ${y - 4.4}Z`)); g.fillStyle = "#ffe6ae"; g.fill(ell(x + 0.7, y - 1.2, 0.75, 1)); }
    }
    stroke(g, `M${mx + fx * 1.6} ${cy - 10}L${mx + fx * 2 - 0.8} ${cy - 7.4}L${mx + fx * 2 + 0.6} ${cy - 5}`, C.mark, 1.2); // la fente
    g.save(); g.globalAlpha *= 0.8; for (const q of [-1, 1]) if (front > 0.12 || q * fx > 0) stroke(g, `M${mx + fx * 2 + q * gap * 1.05} ${cy + 6}l${-q * 0.7} 2`, C.mark, 1.1); g.restore();
  }
  horn(fx > 0 ? -1 : 1, C.mask);
  if (back) tree();
  if (!behind(off)) armL();
  if (!behind(hand)) armR();
  g.restore();
}
