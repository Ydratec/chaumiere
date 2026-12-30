// Le héros : une petite sentinelle masquée, cape sombre doublée d'or, dessiné et animé par le code (aucune image, net à toutes les tailles).
// Repère : pieds en (0, 0), environ 54 de haut. Il regarde vers l'angle `a`, dans toutes les directions.
import { drawLife, drawSoil, trunkTall } from "./arbre.js";
import { blend, carveWood, drawGrip, drawLeaf, drawWood } from "./bois.js";
import { branch } from "./branches.js";
export let LINE = "#4a2f2a"; // couleur des creux, reprise du monde
export const ROBES = [
  { cape: "#2d3560", capeD: "#191d3d", fold: "#46528a", lining: "#dfa045", mask: "#f6efdf", maskD: "#cdbfae", limb: "#1a1828", mark: "#c4452f", leaf: ["#7fae4e", "#a8cb62"] },
  { cape: "#7a2c42", capeD: "#471729", fold: "#a34a5c", lining: "#e6c07a", mask: "#f3e9e4", maskD: "#c9b3b0", limb: "#24141c", mark: "#2f7f86", leaf: ["#dfa136", "#f2c964"] },
  { cape: "#e6ddca", capeD: "#9d917c", fold: "#fffaf0", lining: "#b5332c", mask: "#25202f", maskD: "#120f19", limb: "#1a1828", eye: "#ff5a45", mark: "#e6ddca", leaf: ["#c4452f", "#e8735a"] }, // Vesper, le rival : le héros en négatif
];
const mix = (a, b, k) => a + (b - a) * k, ease = (k) => 1 - (1 - k) ** 3, clamp = (v) => Math.max(0, Math.min(1, v));

const edges = new Map(), rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Accorde les traits au monde. */
export function setMood(ink) { if (ink !== LINE) { LINE = ink; edges.clear(); } }
/** Le bord d'une forme : sa propre couleur, plus sombre. Pas de contour noir. */
function edge(c) { if (!/^#[0-9a-f]{6}$/i.test(c)) return LINE; let e = edges.get(c); if (!e) { const a = rgb(c), l = rgb(LINE); edges.set(c, (e = `rgb(${a.map((v, i) => Math.round(v * 0.26 + l[i] * 0.5)).join(" ")})`)); } return e; }
const paths = new Map();
/** Le tracé d'un dessin écrit en texte : lu une fois, puis gardé. */
export function pathOf(d) { if (typeof d !== "string") return d; let p = paths.get(d); if (!p) { if (paths.size > 3000) paths.clear(); paths.set(d, (p = new Path2D(d))); } return p; }
/** Forme pleine, au bord adouci. */
export function shape(g, d, fill, w = 1.5) { const p = pathOf(d); g.fillStyle = fill; g.fill(p); if (w) { g.strokeStyle = edge(fill); g.lineJoin = g.lineCap = "round"; g.lineWidth = w * 0.8; g.stroke(p); if (w > 0.95) { g.save(); g.translate(-0.4, 0.4); g.lineWidth = w * 0.55; g.stroke(p); g.restore(); } } } // le second passage grossit le trait d'un côté, comme une plume
export function stroke(g, d, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(pathOf(d)); }
export const ell = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, 7); return p; };

const cuts = new WeakMap(), prints = new Map(); // prints : la branche déjà dessinée, à la taille du combat
/** Une arme (voir branches.js), poignée en (0, 0), visée vers la droite. dream : éclat pendant l'attaque ; pull : corde tendue ; raw : la branche brute, telle qu'on la ramasse. */
export function drawStick(g, id, dream = 0, pull = 0, raw = false) {
  const b = branch(id), m = g.getTransform(), z = Math.hypot(m.a, m.b); raw = raw && !!b.raw; g.save(); if (!raw) g.scale(b.size, b.size);
  if (dream > 0.02 && !raw) { g.save(); const a = g.globalAlpha * dream, p = new Path2D(b.main + b.twigs + (b.plates[0]?.[0] ?? "")); g.strokeStyle = b.glow; g.lineCap = g.lineJoin = "round"; for (const [w, k] of [[11, 0.22], [7.5, 0.45]]) { g.lineWidth = w; g.globalAlpha = a * k; g.stroke(p); } g.restore(); }
  if (z > 3) drawBranch(g, b, raw); // gros plan : au trait
  else {
    const key = `${id}|${raw}|${LINE}`, q = Math.min(3, Math.ceil(z * 2.4) / 2), [x0, y0, x1, y1] = raw ? b.raw.box : b.box, X = x0 - 12, Y = y0 - 12; let p = prints.get(key);
    if (!p || p.q < q) { const c = document.createElement("canvas"), k = c.getContext("2d"); c.width = Math.ceil((x1 - x0 + 24) * q); c.height = Math.ceil((y1 - y0 + 24) * q); k.setTransform(q, 0, 0, q, -X * q, -Y * q); drawBranch(k, b, raw); if (prints.size > 40) prints.clear(); prints.set(key, (p = { c, q })); }
    g.drawImage(p.c, X, Y, p.c.width / p.q, p.c.height / p.q);
  }
  if (b.cord && !raw) drawCord(g, b, pull); g.restore();
}
/** La corde, l'élastique : ce qui bouge quand on vise, et ce qui va partir. */
function drawCord(g, b, pull) {
  const { ends: [[ax, ay], [bx, by]], nock, pouch, bolt } = b.cord, x = nock - pull * 9, d = `M${ax} ${ay}L${x} 0L${bx} ${by}`;
  stroke(g, d, LINE, pouch ? 2.5 : 1.6); stroke(g, d, pouch ? "#d98a72" : "#fbf3df", pouch ? 1.4 : 0.8);
  if (pouch) { shape(g, `M${x + 1.6} -3.4Q${x - 3} 0 ${x + 1.6} 3.4Q${x + 2.4} 0 ${x + 1.6} -3.4Z`, "#7a4a35", 1); if (pull) shape(g, ell(x + 1.4, 0, 2.6, 2.4), "#d8cbb0", 0.9); }
  else if (bolt || pull) { const e = bolt ?? 9; stroke(g, `M${x} 0H${e - 3}`, LINE, 2.3); stroke(g, `M${x} 0H${e - 3}`, b.light, 1.2); shape(g, `M${e} 0L${e - 5} -2.4L${e - 4} 0L${e - 5} 2.4Z`, "#f6efdf", 0.9); }
}
function drawBranch(g, b, raw) {
  const o = raw ? b.raw : b; let w = cuts.get(o); if (!w) { const l = o.limbs, bare = l.filter((q) => q.bare); cuts.set(o, (w = [bare.length && carveWood(bare, "Ébène"), carveWood(l.filter((q) => !q.bare), b.tree, { burl: o.burl })])); }
  const look = { wood: b.wood, light: b.light, ink: LINE }, pale = blend(b.light, "#fff4dc", 0.55);
  if (w[0]) { drawWood(g, w[0], { ...look, bark: pale }); if (b.groove) stroke(g, b.groove, blend(b.wood, "#5a3a24", 0.35), 0.55); }
  drawWood(g, w[1], look);
  if (!raw) {
    for (const [d, k] of b.plates) if (k === "edge") { g.fillStyle = "#fffaf0"; g.fill(new Path2D(d)); } else { shape(g, d, pale, 1.3); }
    for (const [x, y, a] of b.ties) { g.save(); g.translate(x, y); g.rotate(a); const l = b.sub === "hache" ? 4.2 : 2.5; stroke(g, `M0 ${-l}V${l}`, LINE, 1.7); stroke(g, `M0 ${-l}V${l}`, "#e3cd9f", 1.05); g.restore(); }
    if (b.vine) { const [p, q, c] = b.vine; let d = ""; for (let i = 0; i <= 24; i++) { const t = i / 24, x = p + (q - p) * t; d += `${i ? "L" : "M"}${x.toFixed(1)} ${(c * Math.min(1, (x - 4) / 8) + Math.sin(t * 15.7) * (2.6 - t * 1.4)).toFixed(1)}`; } stroke(g, d, blend(b.green, "#1d2a16", 0.55), 1.3); stroke(g, d, b.green, 0.7); }
    if (b.gem) { const [x, y, r] = b.gem; shape(g, ell(x, y, r, r), b.tint, 1.1); g.fillStyle = b.glow; g.fill(ell(x - r * 0.12, y - r * 0.12, r * 0.72, r * 0.72)); g.fillStyle = "#ffffff"; g.fill(ell(x - r * 0.3, y - r * 0.34, r * 0.28, r * 0.22)); }
    drawGrip(g, w[1].trunk, b.ribbon ?? "#d8bd8a", LINE);
  }
  for (const [x, y, r, l] of o.leaves) { drawLeaf(g, x, y, r + 1.1, l * 0.72, b.green); drawLeaf(g, x, y, r, l, b.green); }
  const [x, y] = b.at, [ex, ey] = b.end; if (raw) return;
  if (b.extra === "ruban") { stroke(g, `M${x - 1.5} ${y - 2.6}L${x} ${y + 2.6}M${x + 1.5} ${y - 2.6}L${x + 3} ${y + 2.6}`, b.ribbon, 1.9); stroke(g, `M${x + 1} ${y + 2.4}Q${x - 2} ${y + 6} ${x - 5} ${y + 5}`, b.ribbon, 1.5); }
  else if (b.extra === "peinture") stroke(g, `M${x + 1} ${y - 1.4}V${y + 1.4}M${x + 4} ${y - 1.4}V${y + 1.4}M${x + 7} ${y - 1.2}V${y + 1.2}`, b.ribbon, 1.5);
  else if (b.extra === "mousse") for (let q = 0; q < 14; q++) { g.fillStyle = ["#5d8338", "#7ba54a", "#a3c768"][q % 3]; g.fill(ell(x - 1 + ((q * 5) % 14) * 0.5, y - 1.9 + ((q * 7) % 5) * 0.28, 0.95, 0.75)); }
  else if (b.extra === "champignon") { stroke(g, `M${x + 3} ${y - 1}V${y - 4}`, "#f4efe2", 1.6); shape(g, `M${x - 0.5} ${y - 4}Q${x + 3} ${y - 9} ${x + 6.5} ${y - 4}Z`, "#d9503c", 0.9); }
  else if (b.extra === "baies") for (const [q, r] of [[0, 2], [2.6, 3.4], [-1.6, 4.4]]) shape(g, ell(ex + q, ey + r, 1.5, 1.5), "#d23c4b", 0.8);
  else if (b.extra === "plume") { g.save(); g.translate(x, y + 2); g.rotate(2.2); shape(g, "M0 0Q5 -4 12 0Q5 2.5 0 0Z", "#f4efe2", 0.9); stroke(g, "M0 0L9 -.5", b.ribbon, 0.9); g.restore(); }
}
/** Portrait d'une arme, ou d'une branche brute, centré, pour les menus. */
export function stickPicture(id, size, raw = false) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), b = branch(id), r = raw && b.raw, [x0, y0, x1, y1] = r ? r.box : b.box, turn = { arc: 0, arbalete: -0.8, fronde: -Math.PI / 2 }[r ? "" : b.sub] ?? -0.8, C = Math.abs(Math.cos(turn)), S = Math.abs(Math.sin(turn)), w = x1 - x0, h = y1 - y0, s = Math.min(b.sub === "dague" || b.sub === "baguette" ? 1.55 : 1.9, 54 / Math.max(w * C + h * S, w * S + h * C));
  c.width = c.height = size * 3; c.style.width = c.style.height = `${size}px`; g.scale((size * 3) / 60, (size * 3) / 60); g.translate(30, 30); g.rotate(turn); g.scale(s, s); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  drawStick(g, id, 0, 0, raw); return c;
}

/** L'arbre de vie, enraciné dans le dos. Il pousse avec le niveau du héros (0 à 59) : un germe sur l'épaule, puis un tronc, des branches, des fleurs, des fruits.
 *  `leaves` (0 à 1 chacune) = la vie qui reste ; il fleurit à la victoire. Pied en (0, 0). */
export const STAGES = [[0, "Germe"], [2, "Pousse"], [5, "Jeune plant"], [9, "Arbuste"], [14, "Arbrisseau"], [20, "Jeune arbre"], [26, "Arbre feuillu"], [33, "Arbre en fleurs"], [41, "Arbre fruitier"], [50, "Grand arbre"], [59, "Arbre étoilé"]];
export const stageOf = (level) => STAGES.findLastIndex(([l]) => level >= l);
export const leafCount = (level) => 3 + Math.floor(Math.min(59, level) * 0.46);
/** Portrait de l'arbre à ce niveau, pour les menus. */
export function treePicture(level, size, tint) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), high = trunkTall(level) + 24, z = 1 / Math.max(36, high + 10); c.width = c.height = size * 3; c.style.width = c.style.height = `${size}px`;
  g.scale(size * 3 * z, size * 3 * z); g.translate(0.5 / z, 1 / z - 11.5); drawSoil(g, false, LINE); drawLife(g, { t: 0.4, level, leaves: Array(leafCount(level)).fill(1) }, 1, tint ? { ...ROBES[0], leaf: tint } : ROBES[0], LINE); drawSoil(g, true, LINE); return c;
}

/**
 * o : a (regard), t (temps), walk (0 à 1), ph (phase du pas), sx/sy (vent dans la cape), stick, robe (0 ou 1), level (0 à 59 : la taille de l'arbre),
 *     arm (null | "wind" | "hit"), k (0 à 1 dans ce geste), leaves (arbre de vie), hurt, fall (0 debout, 1 couché), win
 */
export function drawHero(g, o) {
  const C = o.leaf ? { ...ROBES[o.robe ?? 0], leaf: o.leaf } : ROBES[o.robe ?? 0], { t } = o, B_ = branch(o.stick), stick = B_.fam, a = o.win ? Math.PI / 2 : o.a, fx = Math.cos(a), fy = Math.sin(a), rx = -fy, ry = fx; // (rx, ry) : son côté droit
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
  if (stick === "arc" && B_.sub !== "fronde") ang = (hand[0] < 0 ? Math.PI - 0.3 : 0.3) + s * 0.08; // un arc se porte debout, corde vers soi
  if (o.win) { hand = [-9, -47]; ang = -1.75 + Math.sin(t * 9) * 0.2; off = [12, -44]; dream = 1; }
  else if (o.arm) {
    const hit = o.arm === "hit", k = clamp(o.k);
    if (B_.sub === "lance") { const e = ease(k); hand = aim(hit ? mix(20, 9, e) : mix(9, 4, k)); ang = a; dream = hit ? 1 - k * 0.6 : k * 0.6; }
    else if (stick === "epee") { const q = a + (hit ? mix(-1.9, 1.5, ease(k)) : mix(-0.6, -1.9, k)); hand = aim(hit ? 15 : 12, q); ang = q; dream = hit ? 1 - k * 0.6 : k * 0.6; }
    else if (stick === "baton") {
      const up = [rx * 8 + fx * 2, -43 + bob], to = aim(17), q = hit ? ease(clamp(k * 3)) : 0, near = -Math.PI / 2 + Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)) * q;
      hand = hit ? [mix(up[0], to[0], q), mix(up[1], to[1], q)] : [mix(hand[0], up[0], ease(k)), mix(hand[1], up[1], ease(k))]; ang = hit ? near : -Math.PI / 2; dream = hit ? 1 - k * 0.5 : k * 0.8;
    } else { hand = aim(15); ang = a; pull = hit ? 0 : ease(k); off = aim(15 + (B_.cord?.nock ?? 0) - pull * 9); dream = hit ? 1 - k * 0.6 : 0.4 + k * 0.6; }
  }
  const sleeve = (from, to) => { // bras fin, pan de cape sur l'épaule, bracelet d'or
    const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], k = Math.min(1, 11 / l), e = [from[0] + dx * k * 0.8, from[1] + dy * k * 0.8];
    stroke(g, `M${from.join(" ")}Q${from[0] + dx * 0.5 + n[0] * 1.6} ${from[1] + dy * 0.5 + n[1] * 1.6} ${to.join(" ")}`, C.limb, 3.2); shape(g, ell(to[0], to[1], 2.5, 2.4), C.limb, 0.8); stroke(g, `M${to[0] - (dx / l) * 3.6 - n[0] * 1.8} ${to[1] - (dy / l) * 3.6 - n[1] * 1.8}l${n[0] * 3.6} ${n[1] * 3.6}`, C.lining, 1.3);
    shape(g, `M${from[0] - n[0] * 3.4 - dx / l} ${from[1] - n[1] * 3.4 - 1}Q${e[0] - n[0] * 4} ${e[1] - n[1] * 4} ${e[0] + (dx / l) * 2.6} ${e[1] + (dy / l) * 2.6}Q${e[0] + n[0] * 4} ${e[1] + n[1] * 4} ${from[0] + n[0] * 3.4 - dx / l} ${from[1] + n[1] * 3.4 - 1}Z`, C.cape, 1);
  };
  const armR = () => { g.save(); g.translate(...hand); g.rotate(ang); drawStick(g, o.stick, dream, pull); g.restore(); sleeve([rx * 6.4, -27 + bob + ry], hand); };
  const armL = () => sleeve([-rx * 6.4, -27 + bob - ry], off);
  const behind = (h) => h[1] < -27 + bob && fy < 0.2 || fy < -0.35;

  const tree = () => { if (!o.leaves) return; const lean = -fx * 13 + fy * 11 * (1 - Math.abs(fx)), G = Math.min(1, (o.level ?? 0) / 59), tall = trunkTall(o.level ?? 0); g.save(); g.translate(-fx * 6 + lean * 0.25 * (1 - G), Math.min(-24, tall - 57 - 4 * G) + bob); drawLife(g, o, lean, C, LINE); g.restore(); }; // la cime dépasse toujours de la capuche, même quand ce n'est qu'un germe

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
      else { g.fillStyle = C.eye ?? C.limb; g.fill(new Path2D(`M${x - q * 1.7} ${y - 4.4}Q${x + q * 3.2} ${y - 3.4} ${x + q * 2.5} ${y + 1.6}Q${x + q * 1.4} ${y + 4.4} ${x - q * 0.8} ${y + 3.6}Q${x - q * 2.7} ${y + 1} ${x - q * 1.7} ${y - 4.4}Z`)); g.fillStyle = "#ffe6ae"; g.fill(ell(x + 0.7, y - 1.2, 0.75, 1)); }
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
