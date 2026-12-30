// Ce qu'on voit d'un combat : l'impact propre à chaque arme, la chute propre à chaque sorte de monstre, et l'annonce des coups (toujours la même couleur, dans tous les mondes).
import { ell, shape, stroke } from "./hero.js";
import { SUBS } from "./branches.js";
import { FLAT, FOES, ruse } from "./sim.js";
import { still } from "./lumiere.js";
import { SHAPE } from "./decor.js";

export const DANGER = "#e8291f"; const PALE = "#fff3e0", INK = "#1a1218", TAU = Math.PI * 2, { sin, cos, min, max, PI } = Math;
const line = (l, shut = true) => `${l.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")}${shut ? "Z" : ""}`;
const out = (k) => 1 - (1 - min(1, max(0, k))) ** 3;

// ---------- impacts ----------
/** Par arme : de combien le monstre recule à l'écran, et combien de temps tout se fige. */
const KICK = { hache: [11, 0.05], arbalete: [9, 0.03], lance: [9, 0], fronde: [6, 0], epee: [5, 0], sceptre: [5, 0], arc: [4, 0], baguette: [2.5, 0], dague: [2, 0] };
let cuts = [], halt = 0, calm = 0;
/** L'arme touche : le monstre recule et blanchit, la marque du coup s'ouvre. m : son mouvement affiché. */
export function strike(e, m, big) {
  const [k, stop] = KICK[e.s] ?? [0, 0], z = (e.b ? 1.4 : 1) * (big ? 0.35 : 1);
  if (m) { m.flash = e.s ? 0.75 : 0.4; if (e.s) { m.kx = cos(e.a) * k * z; m.ky = sin(e.a) * k * z * FLAT; m.sq = big ? 0.3 : 1; if ((e.s === "arc" || e.s === "arbalete") && (m.pins ??= []).push({ x: -cos(e.a) * 5, y: -12 - Math.random() * 10, a: e.a + (Math.random() - 0.5) * 0.3, z: e.s === "arc" ? 1 : 1.4, t: 0 }) > 4) m.pins.shift(); } }
  if (e.s) { cuts.push({ s: e.s, a: e.a, x: e.x, y: e.y + (big ? 6 : 0), b: e.b ? 1.35 : 1, r: Math.random() - 0.5, t: 0 }); if (cuts.length > 24) cuts.shift(); }
  if ((stop || e.b && e.s) && calm <= 0) { halt = max(stop, 0.03); calm = 0.3; }
}
/** Le temps à jouer : rien tant que l'impact retient tout. */
export function freeze(dt) { calm -= dt; if (halt > 0) { halt -= dt; return 0; } return dt; }
/** Le recul se résorbe. */
export function settle(m, dt) { const k = Math.exp(-15 * dt); m.kx = (m.kx ?? 0) * k; m.ky = (m.ky ?? 0) * k; m.sq = (m.sq ?? 0) * k; m.flash = max(0, (m.flash ?? 0) - dt * 6); m.pins = m.pins?.filter((p) => (p.t += dt) < 1.6); }
/** Une lame de lumière, effilée aux deux bouts. */
const blade = (g, L, w, c) => { const d = `M${-L} 0Q0 ${-w} ${L} 0Q0 ${w} ${-L} 0Z`; shape(g, d, "#ffffff", 0); stroke(g, d, c, 1.5); };
const star = (n, R, r, a = 0) => line(Array.from({ length: n * 2 }, (_, i) => { const q = a + (i * PI) / n, d = i % 2 ? r : R; return [cos(q) * d, sin(q) * d]; }));
const MARK = { // q : 0 → 1
  epee(g, q, S) { g.rotate(PI / 2 - 0.7); blade(g, 27 * out(q * 3), 7 * (1 - q), S.tint); },
  dague(g, q, S, r) { for (const s of [-1, 1]) { const k = max(0, q * 1.5 - (s > 0 ? 0.3 : 0)); if (!k) continue; g.save(); g.rotate(PI / 2 + s * 0.75 + r); blade(g, 15 * out(k * 3), 4.5 * (1 - min(1, k)), S.tint); g.restore(); } },
  hache(g, q, S) { g.save(); g.rotate(PI / 2 - 0.35); blade(g, 33 * out(q * 4), 15 * (1 - q), S.tint); g.restore(); for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.9); g.translate(12 + 20 * out(q), 0); shape(g, `M0 ${-4 * (1 - q)}L${13 * (1 - q)} 0L0 ${4 * (1 - q)}Z`, "#ffffff", 1.2); g.restore(); } },
  lance(g, q, S) { g.translate(-14 + 34 * out(q), 0); blade(g, 34, 6 * (1 - q), S.tint); },
  arc(g, q, S) { for (const s of [-0.6, 0, 0.6]) { g.save(); g.rotate(PI + s); g.translate(5 + 9 * out(q), 0); blade(g, 6 * (1 - q), 2.4, S.tint); g.restore(); } },
  arbalete(g, q, S) { shape(g, star(6, 17 * out(q * 3) * (1 - q * 0.5), 5, 0.2), "#ffffff", 0); g.translate(24 * out(q), 0); blade(g, 24, 4.5 * (1 - q), S.tint); },
  fronde(g, q, S, r) { const z = out(q * 4) * (1 - q * 0.6); shape(g, star(7, 16 * z, 8 * z, r), q < 0.25 ? "#ffffff" : S.glow, 1.4); shape(g, star(7, 8 * z, 4 * z, r), "#ffffff", 0); },
  sceptre(g, q, S, r) { const z = 10 + 24 * out(q); g.globalAlpha *= 1 - q; stroke(g, star(5, z, z * 0.45, r + q), S.tint, 5 * (1 - q) + 1); stroke(g, star(5, z, z * 0.45, r + q), "#ffffff", 3 * (1 - q)); },
  baguette(g, q, S, r) { for (let i = 0; i < 4; i++) { g.save(); g.rotate(r + q * 1.6 + (i * PI) / 2); g.translate(5 + 12 * out(q), 0); shape(g, star(4, 5 * (1 - q), 1.7 * (1 - q)), i % 2 ? S.glow : "#ffffff", 0.9); g.restore(); } },
};
const LAST = { hache: 0.26, sceptre: 0.3, dague: 0.16 };
export function drawCuts(g, dt) {
  cuts = cuts.filter((e) => (e.t += dt) < (LAST[e.s] ?? 0.2));
  for (const e of cuts) { g.save(); g.translate(e.x, e.y); if (!["sceptre", "fronde", "baguette"].includes(e.s)) g.rotate(e.a); g.scale(e.b, e.b); MARK[e.s]?.(g, e.t / (LAST[e.s] ?? 0.2), SUBS[e.s], e.r); g.restore(); }
}
/** Les flèches restées plantées, dans le repère du monstre. */
export function drawPins(g, m, c) { for (const p of m.pins ?? []) { g.save(); g.globalAlpha = min(1, (1.6 - p.t) * 3); g.translate(p.x, p.y); g.rotate(p.a + sin(p.t * 60) * 0.22 * max(0, 1 - p.t * 5)); g.scale(p.z, p.z); stroke(g, "M-15 0H1", INK, 3.4); stroke(g, "M-15 0H1", c, 1.7); shape(g, "M-16 -3L-11 0L-16 3L-19 3L-16 0L-19 -3Z", "#ffffff", 0.9); g.restore(); } }

// ---------- chutes ----------
/** Ce qui reste d'un monstre, selon ce dont il est fait. n : durée ; c : couleurs de ses éclats. */
const FALL = {
  pierre: { n: 0.95, c: ["#cbb79c", "#9c8570", "#fff3e0"] }, glace: { n: 0.8, c: ["#ffffff", "#bfe3ff", "#7fb6ee"] }, ombre: { n: 0.8, c: ["#5a4a78", "#2c2440", "#cbb9ea"] }, insecte: { n: 0.95, c: ["#c8b43c", "#7a5a2c", "#f3ffa8"] },
  plante: { n: 0.9, c: ["#8fbf5c", "#5d8a3c", "#f6b4c6"] }, feu: { n: 0.8, c: ["#ff7a2e", "#ffcf6a", "#3a2a2a"] }, eau: { n: 0.85, c: ["#8fdce6", "#ffffff", "#4aa3b8"] }, air: { n: 0.75, c: ["#ffffff", "#d6ecff", "#bcd8fa"] },
};
let bodies = [];
/** Il tombe : on garde sa dernière image et on la défait. type : clé de TYPES. */
export function fall(e, type, emit) {
  const F = FALL[type] ?? FALL.ombre, big = e.r > 18, s = still(e.id), a = e.a ?? -PI / 2, R = Math.random;
  for (let i = 0; i < (big ? 46 : 13); i++) { const q = type === "feu" || type === "ombre" || type === "air" ? -PI / 2 + (R() - 0.5) * 1.6 : a + (R() - 0.5) * 2.4, v = (big ? 170 : 110) * (0.3 + R() * 0.7); emit({ x: e.x + (R() - 0.5) * e.r, y: e.y - 8 - R() * e.r * 1.4, vx: cos(q) * v, vy: sin(q) * v * 0.7 - 26, life: 0.45 + R() * 0.5, size: (big ? 6 : 4) * (0.6 + R() * 0.8), color: F.c[i % 3], shape: type === "feu" ? SHAPE.soft : type === "eau" ? SHAPE.bubble : type === "glace" ? SHAPE.spark : SHAPE.petal, drag: 2.2, g: type === "feu" || type === "ombre" || type === "air" ? -60 : 260, spin: 6, rot: R() * 6, glow: type === "feu" ? 0.6 : 0 }); }
  if (!s) return; const n = type === "glace" ? 9 : 7, cut = Array.from({ length: n }, (_, i) => ((i + (R() - 0.5) * 0.5) / n) * TAU);
  bodies.push({ ...s, type: FALL[type] ? type : "ombre", c: F.c, x: e.x, y: e.y, r: e.r, a, t: 0, n: F.n * (big ? 1.7 : 1), side: cos(a) < 0 ? -1 : 1, parts: cut.map((q, i) => { const w = ((cut[(i + 1) % n] - q + TAU) % TAU) / 2, mid = q + w, d = e.r * 0.8; return { q, w, x: cos(mid) * d, y: sin(mid) * d * 1.2, vx: cos(mid) * 34 + cos(a) * (40 + R() * 50), vy: sin(mid) * 14 + sin(a) * 22, vz: 45 + R() * 75, sp: (R() - 0.5) * 11 }; }) });
  if (bodies.length > 8) bodies.shift(); // ponytail: huit chutes à la fois, assez pour un téléphone ; au-delà la plus vieille disparaît
}
const put = (g, b) => g.drawImage(b.img, -b.R, -b.R * 1.4, b.R * 2, b.R * 2); // les pieds en (0, 0)
const DROP = {
  shards(g, b, t, q, calm_) { // des morceaux qui volent, retombent et restent là
    const H = b.r * 1.5, fast = b.type === "glace" ? 1.35 : 1; g.globalAlpha = min(1, (1 - q) * 3);
    for (const p of b.parts) {
      const s = t * fast, up = H - p.y, land = (p.vz + Math.sqrt(p.vz * p.vz + 4 * 230 * max(0, up - 4))) / 460, k = min(s, land), z = up + p.vz * k - 230 * k * k; g.save(); g.translate(p.x + p.vx * k, p.vy * k - z); g.rotate(calm_ ? 0 : p.sp * k); g.translate(-p.x, -p.y); // autour du milieu du corps
      const R = b.R * 1.5; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i < 4; i++) g.lineTo(cos(p.q + (p.w * 2 * i) / 3) * R, sin(p.q + (p.w * 2 * i) / 3) * R); g.closePath(); g.clip(); g.translate(0, H); put(g, b); g.restore();
    }
  },
  ombre(g, b, t, q) { const n = 11, h = (b.R * 2) / n, S = b.img.height / n; for (let i = 0; i < n; i++) { const k = max(0, q * 1.5 - (i / n) * 0.5); g.globalAlpha = max(0, 1 - k * 1.1); g.drawImage(b.img, 0, i * S, b.img.width, S, -b.R + sin(i * 2.4 + t * 7) * 15 * k + cos(b.a) * 26 * k, -b.R * 1.4 + i * h - (n - i) * 3.4 * k, b.R * 2, max(0.5, h * (1 - k * 0.5))); } },
  insecte(g, b, t, q) { const k = min(1, t / 0.32); g.globalAlpha = min(1, (1 - q) * 3.4); g.translate(cos(b.a) * 32 * out(t / 0.5), sin(b.a) * 14 * out(t / 0.5) - sin(k * PI) * 26 - b.r * (0.95 + 0.25 * k)); g.rotate(b.side * PI * out(k) + (k < 1 ? 0 : sin(t * 34) * 0.1 * (1 - q))); g.translate(0, b.r * 1.1); put(g, b); }, // sur le dos, il gigote encore
  plante(g, b, t, q) { const k = out(q * 1.25); g.globalAlpha = min(1, (1 - q) * 3.4); g.transform(1, 0, b.side * -0.75 * k, 1, 0, 0); g.scale(1 + 0.3 * k + 0.12 * sin(q * 20) * (1 - q), 1 - 0.84 * k); put(g, b); },
  feu(g, b, t, q, calm_, emit) { // consumé des pieds à la tête
    const top = -b.R * 1.4, y = 6 - (b.r * 3.4 + 8) * q, w = b.R; g.save(); g.beginPath(); g.moveTo(-w, top); g.lineTo(w, top); for (let i = 8; i >= -8; i--) g.lineTo((i / 8) * w, y + sin(i * 2.7 + t * 24) * 3.5); g.closePath(); g.clip(); put(g, b); g.restore();
    g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.75 * (1 - q); g.fillStyle = "#ff7a2e"; g.fill(ell(0, y, b.r * 1.1, 5)); if (Math.random() < 0.6) emit({ x: b.x + (Math.random() - 0.5) * b.r * 1.8, y: b.y + y, vy: -50, life: 0.5, size: 6, color: "#ffb04e", glow: 0.6 });
  },
  eau(g, b, t, q) { const k = out(q * 2.2); g.globalAlpha = 0.7 * min(1, (1 - q) * 2.5); g.fillStyle = b.c[0]; g.fill(ell(0, 3, b.r * 2.3 * k, b.r * 2.3 * k * 0.42)); g.fillStyle = "#ffffff"; g.fill(ell(-b.r * 0.7 * k, 1, b.r * 0.5 * k, b.r * 0.13 * k)); if (q < 0.45) { g.globalAlpha = 1 - q * 2.2; g.scale(1 + 0.9 * k, max(0.04, 1 - k * 0.95)); put(g, b); } }, // il redevient flaque
  air(g, b, t, q) { g.globalAlpha = 1 - q; g.translate(sin(t * 16) * 10 * q, -64 * q * q - b.r); g.scale(cos(t * 21) * (1 - q * 0.75), 1 - q * 0.55); g.translate(0, b.r); put(g, b); },
};
/** Les chutes en cours : [profondeur, dessin], à ranger avec le reste. */
export function falls(g, dt, emit, calm_) {
  bodies = bodies.filter((b) => (b.t += dt) < b.n);
  return bodies.map((b) => [b.y + 5, () => { const q = b.t / b.n; g.save(); g.translate(b.x, b.y + 7); if (calm_) { g.globalAlpha = 1 - q; put(g, b); } else (DROP[b.type] ?? DROP.shards)(g, b, b.t, q, calm_, emit); g.restore(); }]);
}

// ---------- annonces ----------
/** Une surface dangereuse au sol : le contour dit où, le remplissage dit quand (il touche le bord : ça tombe). */
function danger(g, path, inner, q) { g.save(); g.fillStyle = DANGER; g.globalAlpha = q > 0.86 ? 0.5 : 0.17; g.fill(path); g.globalAlpha = 0.36; g.fill(inner); g.lineJoin = "round"; g.globalAlpha = 0.85; g.strokeStyle = PALE; g.lineWidth = 4; g.stroke(path); g.globalAlpha = 1; g.strokeStyle = DANGER; g.lineWidth = 2.2; g.stroke(path); g.restore(); }
export const zone = (g, x, y, r, q) => danger(g, ell(x, y + 5, r, r * FLAT), ell(x, y + 5, max(0.1, r * min(1, q)), max(0.1, r * min(1, q) * FLAT)), q);
/** Un couloir en flèche : par là, tout droit. */
function lane(g, x, y, a, l, w, q, tip = min(w * 0.7, 14)) { const h = w / 2, d = (L) => new Path2D(line([[8, -h], [L - tip, -h], [L, 0], [L - tip, h], [8, h]])); g.save(); g.translate(x, y + 3); g.rotate(a); danger(g, d(l), d(8 + tip + (l - 8 - tip) * min(1, q)), q); g.restore(); }
const RUSH = { comete: 700, cavalier: 304, squelette: 81, fantome: 81, moustique: 116 };
/** Ce que le monstre s'apprête à faire. m.act0 : la durée de sa préparation ; free(l) : jusqu'où la voie est libre. */
export function warn(g, v, f, m, free) {
  if (f.born > 0) return; const F = FOES[f.k], q = 1 - max(0, f.actT) / (m.act0 || 1), a = Math.atan2(f.dy, f.dx), wise = ruse(v), { x, y, act } = f, near = () => { const p = v.players.filter((o) => !o.down && !o.gone).sort((A, B) => Math.hypot(A.x - x, A.y - y) - Math.hypot(B.x - x, B.y - y))[0]; return p ? Math.atan2(p.y - y, p.x - x) : a; };
  if (act === "racine") zone(g, f.dx, f.dy, 24, q); else if (act === "enfle") zone(g, x, y, f.k === "bolet" ? 54 : 60, q); else if (act === "decharge") zone(g, x, y, 58, q); else if (act === "sort") zone(g, x, y, 30, q);
  else if (act === "coup") { const c = (r) => { const p = new Path2D(); p.moveTo(0, 0); p.arc(0, 0, max(0.1, r), a - 1.3, a + 1.3); p.closePath(); return p; }; g.save(); g.translate(x, y + 4); g.scale(1, FLAT + 0.2); danger(g, c(78), c(78 * q), q); g.restore(); }
  else if (act === "prepare") { const l = F.boss ? 255 : RUSH[f.k] ?? 113; lane(g, x, y, a, min(l, free(a, l)) + f.r, f.r * 1.9, q); }
  else if (act === "pulse") for (let i = 0; i < 7; i++) lane(g, x, y, (i / 7) * TAU + (f.n + 1) * 0.45, 62, 9, q);
  else if (act === "gonfle") { const n = f.back ? 7 : F.ring; for (let i = 0; i < n; i++) lane(g, x, y, (i / n) * TAU + f.n * 0.2, 78, 9, q); }
  else if (act === "eventail") for (let i = -2; i < 3; i++) lane(g, x, y, near() + i * 0.24, 105, 9, q);
  else if (act === "vise") {
    if (f.k === "idole") lane(g, x, y, a, free(a, 620), 13, q, 3);
    else if (f.k === "fondeur") for (const s of wise ? [-0.22, 0.22] : [0]) lane(g, x, y, near() + s, 280, 26, q);
    else if (f.k === "follet") for (const s of wise ? [-0.9, -0.3, 0, 0.3, 0.9] : [-0.3, 0, 0.3]) lane(g, x, y, near() + s, 90, 9, q);
    else if (f.k === "poulpe" || f.k === "cracheuse") { lane(g, x, y, a, max(30, f.n - 26), 9, q); zone(g, x + f.dx * f.n, y + f.dy * f.n, 32, q); }
    else if (f.k !== "souffleur") for (const s of f.k === "jumeau" ? [-0.13, 0.13] : f.k === "archer" && wise && (f.n + 1) % 3 === 0 ? [-0.26, 0, 0.26] : [0]) lane(g, x, y, a + s, 130, 9, q);
  }
}
/** On change de salle : ce qui est affiché suit la vue, ou disparaît. */
export function scrollFx(dy) { if (dy === null) { cuts = []; bodies = []; halt = 0; } else for (const l of [cuts, bodies]) for (const o of l) o.y += dy; }
