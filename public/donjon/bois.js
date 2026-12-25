// Le bois : une branche dessinée pour de vrai. Fibres, écorce propre à chaque essence, nœuds, cassures, feuilles nervurées.
// Entrée : des membres { p: points, r: demi-largeurs, cut: bout cassé, root: départ cassé, salt } ; le dernier est le tronc. Tout est tiré du sel : même branche, même dessin.
import { WOODS } from "./branches.js";
const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const wave = (s, k) => { const i = Math.floor(s), f = s - i, u = f * f * (3 - 2 * f); return (rnd(i + k * 57) * (1 - u) + rnd(i + 1 + k * 57) * u) * 2 - 1; };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mélange deux couleurs « #rrggbb ». */
export const blend = (a, b, k) => { const A = rgb(a), B = rgb(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("")}`; };
const STEP = 0.8, LX = -0.3, LY = -0.95; // pas entre deux coupes, direction de la lumière

/** Coupes régulières le long d'un membre : position, normale, demi-largeur. */
function slices({ p, r, salt, flare }) {
  const o = [], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))]; let s = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], l = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(l / STEP));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      o.push({ x: f(0), y: f(1), r: r[i] + (r[i + 1] - r[i]) * t, s: s + l * t });
    }
    s += l;
  }
  o.forEach((q, i) => {
    const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; q.tx = (b.x - a.x) / l; q.ty = (b.y - a.y) / l; q.nx = -q.ty; q.ny = q.tx; q.lit = q.nx * LX + q.ny * LY;
    const base = q.r * (1 + (flare ? 0.55 * Math.exp(-q.s / 1.6) : 0)); q.a = base * (1 + 0.1 * wave(q.s * 0.42, salt) + 0.05 * wave(q.s * 1.5, salt + 3)); q.b = base * (1 + 0.1 * wave(q.s * 0.42, salt + 7) + 0.05 * wave(q.s * 1.5, salt + 9)); // deux bords qui vivent chacun leur vie
  });
  return o;
}
/** Un point de l'écorce : coupe i (réel), travers q (-1 à 1). */
const on = (S, i, q) => { const k = Math.max(0, Math.min(S.length - 1, i)), a = S[Math.floor(k)], b = S[Math.ceil(k)], f = k - Math.floor(k), w = q < 0 ? a.b : a.a; return [a.x + (b.x - a.x) * f + a.nx * w * q, a.y + (b.y - a.y) * f + a.ny * w * q]; };
const poly = (P, l) => { l.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y))); P.closePath(); };
const line = (P, l) => l.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y)));
/** Une bande le long du bois : centre et demi-largeur en travers. */
const band = (P, S, from, to, mid, half) => { const u = [], v = []; for (let i = from; i <= to; i++) { const m = mid(S[i], i), h = half(S[i], i); u.push(on(S, i, m - h)); v.unshift(on(S, i, m + h)); } if (u.length > 1) poly(P, [...u, ...v]); };

const SKINS = { // l'écorce de chaque essence. d : creux, h : arêtes claires, k : pleins sombres
  sillons(S, e, d, h, k, z) { for (const q of [-0.68, -0.3, 0.08, 0.46, 0.8]) for (let i = e + rnd(z + q * 9) * 5; i < S.length - 2;) { const l = 4 + rnd(i + z + q) * 9, a = [], b = []; for (let j = 0; j <= l && i + j < S.length - 1; j++) { const w = q + 0.13 * wave((i + j) * 0.45, z + q * 31); a.push(on(S, i + j, w)); b.push(on(S, i + j, w - 0.13)); } line(d, a); line(h, b.slice(1, -1)); i += l + 1.5 + rnd(i * 3 + z) * 3; } },
  ecailles(S, e, d, h) { for (let i = e, n = 0; i < S.length - 3; i += 2.6, n++) for (const q of n % 2 ? [-0.62, 0, 0.62] : [-0.32, 0.32, 0.9]) { const c = [[0, -0.26], [2, -0.3], [3.1, -0.05], [2.4, 0.25], [0.3, 0.28]].map(([a, b]) => on(S, i + a, Math.max(-0.97, Math.min(0.97, q + b)))); line(d, c); line(h, [on(S, i + 0.6, Math.max(-0.95, q - 0.16)), on(S, i + 2, Math.max(-0.95, q - 0.17))]); } },
  bandes(S, e, d, h, k, z) { for (let i = e; i < S.length - 1; i += 1 + rnd(i * 7 + z) * 2.2) { const q = rnd(i * 5 + z) * 1.8 - 1, l = 0.25 + rnd(i * 9 + z) * 0.85; line(d, [0, 0.5, 1].map((t) => on(S, i + Math.sin(t * 3.14) * 0.35, Math.min(0.96, Math.max(-0.96, q + l * t))))); if (rnd(i * 11 + z) < 0.16) poly(k, [[-1, 0], [0, -0.32], [1.4, -0.05], [0.2, 0.3]].map(([a, b]) => on(S, i + a, Math.max(-0.9, Math.min(0.9, q + 0.4 + b))))); } },
  points(S, e, d, h, k, z) { for (let i = e; i < S.length - 1; i += 1.3) { const q = rnd(i * 5 + z) * 1.7 - 0.85, [x, y] = on(S, i, q), c = S[Math.floor(i)]; const a = Math.atan2(c.ny, c.nx); h.moveTo(x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3); h.ellipse(x, y, 0.3, 0.14, a, 0, 6.3); } SKINS.lisse(S, e, d, h, k, z); },
  lisse(S, e, d, h, k, z) { for (const q of [-0.45, 0.1, 0.6]) for (let i = e + rnd(z + q) * 9; i < S.length - 3; i += 13 + rnd(i + z) * 9) line(d, Array.from({ length: 9 }, (_, j) => on(S, Math.min(S.length - 1, i + j), q + 0.1 * wave((i + j) * 0.3, z + q * 13)))); },
  epines(S, e, d, h, k, z) { SKINS.sillons(S, e, d, h, k, z); for (let i = e + 3; i < S.length - 3; i += 6 + rnd(i + z) * 5) { const s = rnd(i * 3 + z) < 0.5 ? -1 : 1, c = S[Math.floor(i)], [x, y] = on(S, i, s * 0.9); poly(k, [on(S, i - 1, s * 0.85), [x + c.nx * s * 2 + c.tx * 0.9, y + c.ny * s * 2 + c.ty * 0.9], on(S, i + 1, s * 0.85)]); } },
};
/** Prépare tous les tracés d'une branche ; à garder, on les redessine ensuite très vite. */
export function carveWood(limbs, tree, { burl, knots = [] } = {}) {
  const P = () => new Path2D(), o = { tree, bodies: [], edge: P(), dark: P(), shine: P(), d: P(), h: P(), k: P(), pale: P(), fibre: P(), rim: P(), ring: P(), eye: P(), eyeIn: P(), eyeRing: P(), burl, trunk: null };
  limbs.forEach((L, n) => {
    const S = slices(L), N = S.length, body = P(), trunk = n === limbs.length - 1, skip = trunk ? 0 : Math.min(N - 2, Math.ceil((L.r[0] * 1.3) / STEP)), z = L.salt * 13 + 1; if (trunk) o.trunk = S;
    const end = S[N - 1], up = S.map((_, i) => on(S, i, -1)), down = S.map((_, i) => on(S, i, 1)).reverse(), bud = [end.x + end.tx * end.r * 0.9, end.y + end.ty * end.r * 0.9];
    poly(body, L.cut ? [...up, ...down] : [...up, bud, ...down]); o.bodies.push(body); o.edge.addPath(body);
    band(o.dark, S, skip, N - 1, (q) => -0.56 * q.lit, (q, i) => 0.4 * Math.min(1, (N - i) / 2)); band(o.shine, S, skip, N - 1, (q) => 0.42 * q.lit, (q, i) => (0.17 + 0.07 * wave(i * 0.5, z)) * Math.min(1, (N - i) / 3, (i - skip + 1) / 3));
    SKINS[WOODS[tree].skin](S, skip, o.d, o.h, o.k, z);
    const eyes = trunk ? [...knots.map((x) => x * N)] : []; for (let i = skip + 7 + rnd(z) * 9; i < N - 5; i += 13 + rnd(i + z) * 12) eyes.push(i);
    for (const i of eyes) { // un nœud : les fibres le contournent
      if (i > N - 3) continue; const c = S[Math.floor(i)], [x, y] = on(S, i, rnd(i + z) * 0.7 - 0.35), a = Math.atan2(c.ty, c.tx), r = Math.max(0.4, c.r * 0.42); if (r < 0.45) continue;
      for (const [path, k] of [[o.eye, 1], [o.eyeRing, 0.72], [o.eyeRing, 1.45], [o.eyeIn, 0.36]]) { path.moveTo(x + Math.cos(a) * r * 1.35 * k, y + Math.sin(a) * r * 1.35 * k); path.ellipse(x, y, r * 1.35 * k, r * k, a, 0, 6.3); }
    }
    const snap = (c, dir, seed) => { // bois clair, en échardes
      const teeth = 7, l = [], w = c.r * 1.02, tip = []; for (let i = 0; i <= teeth; i++) { const q = -1 + (2 * i) / teeth, long = i % 2 ? c.r * (0.7 + 1.5 * rnd(seed + i * 3)) : c.r * 0.12 * rnd(seed + i); const e = [c.x + c.nx * w * q + c.tx * dir * long, c.y + c.ny * w * q + c.ty * dir * long]; l.push(e); if (i % 2) tip.push([[c.x + c.nx * w * q * 0.9 - c.tx * dir * c.r * 0.7, c.y + c.ny * w * q * 0.9 - c.ty * dir * c.r * 0.7], e]); }
      const back = [1, 0.5, 0, -0.5, -1].map((q, i) => { const b = c.r * (i % 2 ? 1.1 : 0.45); return [c.x + c.nx * w * q - c.tx * dir * b, c.y + c.ny * w * q - c.ty * dir * b]; }); poly(o.pale, [...l, ...back]); tip.forEach((t) => line(o.fibre, t)); line(o.rim, back);
    };
    if (L.cut) snap(end, 1, z + 5);
    if (L.root) { const c = S[0], a = Math.atan2(c.ty, c.tx); o.pale.moveTo(c.x + Math.cos(a) * c.r * 0.5, c.y + Math.sin(a) * c.r * 0.5); o.pale.ellipse(c.x, c.y, c.r * 0.5, c.r * 1.02, a, 0, 6.3); for (const k of [0.68, 0.36]) { o.ring.moveTo(c.x + Math.cos(a) * c.r * 0.5 * k, c.y + Math.sin(a) * c.r * 0.5 * k); o.ring.ellipse(c.x, c.y, c.r * 0.5 * k, c.r * k, a, 0, 6.3); } }
  });
  return o;
}
const TONES = new Map();
function tones(tree, wood, light, ink, bark = WOODS[tree].bark) { const key = tree + ink + bark; let t = TONES.get(key); if (!t) { const b = bark, pale = parseInt(b.slice(1, 3), 16) > 180; TONES.set(key, (t = { bark: b, edge: blend(blend(b, "#20120c", 0.55), ink, 0.25), dark: blend(b, "#1c1016", pale ? 0.42 : 0.5), shine: blend(b, "#fff0d2", pale ? 0.8 : 0.42), groove: blend(b, "#160c0a", pale ? 0.72 : 0.62), pale: blend(light, "#fff2d6", 0.45), fibre: blend(wood, "#7a4a24", 0.4) })); } return t; }
/** Pose une branche préparée sur la toile. */
export function drawWood(g, o, { wood, light, ink, bark }) {
  const t = tones(o.tree, wood, light, ink, bark), a = g.globalAlpha, m = g.getTransform(), fine = Math.hypot(m.a, m.b) > 3; g.lineCap = g.lineJoin = "round"; // en combat, la branche est trop petite pour montrer ses détails
  g.strokeStyle = t.edge; g.lineWidth = 1.1; g.stroke(o.edge);
  g.fillStyle = t.bark; for (const b of o.bodies) g.fill(b);
  g.globalAlpha = a * 0.55; g.fillStyle = t.dark; g.fill(o.dark); g.globalAlpha = a * 0.75; g.fillStyle = t.shine; g.fill(o.shine);
  g.globalAlpha = a * 0.6; g.strokeStyle = t.shine; g.lineWidth = 0.2; if (fine) g.stroke(o.h); g.globalAlpha = a * 0.85; g.strokeStyle = t.groove; g.lineWidth = 0.27; g.stroke(o.d); g.fillStyle = t.groove; g.fill(o.k);
  g.globalAlpha = a; g.fillStyle = t.dark; g.fill(o.eye); g.strokeStyle = t.groove; g.lineWidth = 0.22; if (fine) g.stroke(o.eyeRing); g.fillStyle = "#1a0f0c"; g.fill(o.eyeIn);
  g.strokeStyle = t.edge; g.lineWidth = 0.5; g.stroke(o.pale); g.fillStyle = t.pale; g.fill(o.pale); g.strokeStyle = t.fibre; g.lineWidth = 0.22; if (fine) { g.stroke(o.fibre); g.stroke(o.ring); }
  if (o.burl) { const [x, y, u, v] = o.burl, p = new Path2D(); p.ellipse(...o.burl, 0, 0, 6.3); g.globalAlpha = a; g.strokeStyle = t.edge; g.lineWidth = 1.1; g.stroke(p); g.fillStyle = t.bark; g.fill(p); g.globalAlpha = a * 0.5; g.fillStyle = t.dark; const s = new Path2D(); s.ellipse(x + u * 0.16, y + v * 0.24, u * 0.8, v * 0.72, 0, 0, 6.3); g.fill(s); g.globalAlpha = a; g.fillStyle = t.bark; const m = new Path2D(); m.ellipse(x - u * 0.1, y - v * 0.14, u * 0.78, v * 0.74, 0, 0, 6.3); g.fill(m); g.lineWidth = 0.35; for (const [k, c] of [[0.72, t.groove], [0.5, t.shine], [0.3, t.groove]]) { g.strokeStyle = c; const r = new Path2D(); r.ellipse(x - u * 0.1, y - v * 0.12, u * k, v * k * 0.9, 0.4, 0.4, 6); g.stroke(r); }  g.globalAlpha = a; } // la loupe, par-dessus le bout
}
/** Une feuille : deux moitiés, une nervure et ses branches. */
export function drawLeaf(g, x, y, a, l, green) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(l, l); const dark = blend(green, "#1d2a16", 0.55), half = (k) => new Path2D(`M0 0Q.7 ${-0.98 * k} 2.1 0Q1 ${-0.12 * k} 0 0Z`); g.lineJoin = g.lineCap = "round";
  g.strokeStyle = dark; g.lineWidth = 0.22; g.stroke(new Path2D("M-.35 0H.1M0 0Q.7 -.98 2.1 0Q.7 .98 0 0Z")); g.fillStyle = green; g.fill(new Path2D("M0 0Q.7 -.98 2.1 0Q.7 .98 0 0Z")); g.fillStyle = blend(green, "#fff3b8", 0.32); g.fill(half(1)); g.strokeStyle = blend(green, "#fff8d8", 0.6); g.lineWidth = 0.06; if (Math.hypot(g.getTransform().a, g.getTransform().b) > 3 * l) g.stroke(new Path2D("M0 0H1.900M.4 0L.7 -.36M.8 0L1.150 -.35M1.200 0L1.500 -.22M.4 0L.7 .36M.8 0L1.150 .35M1.200 0L1.500 .22")); g.restore();
}
/** La poignée : de la ficelle serrée autour du bois, là où l'on tient. */
export function drawGrip(g, S, color, ink) {
  let m = 0; S.forEach((q, i) => { if (Math.hypot(q.x, q.y) < Math.hypot(S[m].x, S[m].y)) m = i; }); const dark = blend(color, ink, 0.6), light = blend(color, "#fff6de", 0.45); g.lineCap = "round";
  for (let i = Math.max(1, m - 4); i <= Math.min(S.length - 2, m + 4); i += 1.15) { const [a, b] = on(S, i - 0.25, -1.14), [c, d] = on(S, i + 0.55, 1.14); for (const [col, w, s] of [[dark, 1.2, 0], [color, 0.85, 0], [light, 0.25, -0.16]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a + s, b + s); g.lineTo(c + s, d + s); g.stroke(); } }
}
