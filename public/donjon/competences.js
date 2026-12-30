// L'arbre des compétences, dessiné d'un bloc : ciel, terre en coupe, et un seul grand arbre dont chaque rameau porte une compétence. Le bois qui n'a pas encore poussé reste en transparence.
import { carveWood, drawLeaf, drawWood } from "./bois.js";
import { SKILLS } from "./voies.js";
/** Le tableau (en points) et la place de chaque compétence dessus. */
export const PLAN = [360, 584], AT = {
  entaille: [106, 268], echardes: [40, 216], depart: [124, 196], eclats: [42, 146], achever: [120, 124], hache: [46, 76], aubier: [120, 56],
  coupantes: [254, 268], doublon: [320, 216], vent: [236, 196], bourrasque: [318, 146], volee: [240, 124], esquive: [314, 76], cime: [240, 56],
  seve: [180, 404], ecorce: [100, 426], baies: [260, 426], ronces: [42, 486], calme: [318, 486], repousse: [180, 490], souche: [180, 552],
};
const GROUND = 342, Z = 5, FORK = [180, 312], rnd = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
/** Un rameau courbe de a à b, qui s'affine. */
function limb(a, b, r0, r1, salt, bend = 0.16) {
  const n = 12, dx = b[0] - a[0], dy = b[1] - a[1], k = (rnd(salt) < 0.5 ? -1 : 1) * bend, p = [], r = [];
  for (let i = 0; i <= n; i++) { const q = i / n, s = Math.sin(q * Math.PI) * k + Math.sin(q * 9 + salt) * 0.02 * Math.sin(q * Math.PI); p.push([(a[0] + dx * q - dy * s) / Z, (a[1] + dy * q + dx * s) / Z]); r.push((r0 + (r1 - r0) * q) / Z); }
  return { p, r, salt };
}
const size = (k) => { let d = 0; for (let o = k; SKILLS[o].from.length; o = SKILLS[o].from[0]) d++; return 11 - d * 1.7; }; // plus on s'éloigne du tronc, plus c'est fin
function board(g) {
  const flat = (d, c, w = 0) => { const p = new Path2D(d); g.fillStyle = c; g.fill(p); if (w) { g.strokeStyle = "#1a1012"; g.lineWidth = w; g.lineJoin = "round"; g.stroke(p); } };
  g.fillStyle = "#a9d3cf"; g.fillRect(0, 0, 360, 584); g.fillStyle = "#f7e3b0"; g.beginPath(); g.arc(180, 214, 78, 0, 7); g.fill();
  flat("M0 262Q50 214 104 250Q150 278 196 246Q262 200 360 258V360H0Z", "#86bcb4"); flat("M0 306Q70 268 142 300Q210 326 270 296Q320 274 360 298V360H0Z", "#5f9f8c");
  flat(`M-6 ${GROUND + 4}Q50 ${GROUND - 9} 118 ${GROUND - 1}T246 ${GROUND - 3}T366 ${GROUND + 3}V590H-6Z`, "#6b4636", 2.6);
  flat("M0 392Q80 380 170 394T360 386V584H0Z", "#573729"); flat("M0 468Q110 452 200 470T360 460V584H0Z", "#452a21");
  g.lineCap = "round"; for (let i = 0; i < 46; i++) { const x = 6 + i * 7.7 + rnd(i) * 4, y = GROUND - 1 + Math.sin(i) * 2; g.strokeStyle = i % 2 ? "#3f7a4a" : "#79b05c"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x, y - 5, x + (rnd(i + 9) - 0.5) * 9, y - 7 - rnd(i + 3) * 8); g.stroke(); }
  for (const [x, y, r] of [[20, 378, 9], [338, 380, 11], [146, 452, 7], [226, 452, 8], [92, 536, 13], [268, 540, 11], [24, 560, 10], [340, 556, 9]]) { flat(`M${x - r} ${y + r * 0.6}L${x - r * 0.8} ${y - r * 0.4}L${x} ${y - r * 0.8}L${x + r * 0.9} ${y - r * 0.3}L${x + r} ${y + r * 0.6}Z`, "#8d7f7c", 2); flat(`M${x - r * 0.7} ${y - r * 0.3}L${x} ${y - r * 0.7}L${x + r * 0.2} ${y - r * 0.1}Z`, "#b5a7a0"); }
}
/** v : les rangs. w : largeur de l'arbre à l'écran ; wide : celle du cadre, que le paysage remplit. */
export function grove(c, v, w, wide) {
  const q = (w / 360) * Math.min(3, window.devicePixelRatio || 1), g = c.getContext("2d"), m = ((wide / w - 1) * 360) / 2; c.width = Math.round((360 + 2 * m) * q); c.height = Math.round(584 * q); c.style.width = `${wide}px`; c.style.left = `${(w - wide) / 2}px`; g.scale(q, q); g.save(); g.scale((360 + 2 * m) / 360, 1); board(g); g.restore(); g.translate(m, 0);
  const alive = [[], []], dead = [[], []]; Object.entries(AT).forEach(([k, at], i) => { const { from } = SKILLS[k], up = SKILLS[k].voie !== "racines"; for (const [n, o] of (from.length ? from : [null]).entries()) { const s = size(k), a = o ? AT[o] : up ? FORK : [180, GROUND + 8], on = v[k] > 0 && (!o || v[o] >= SKILLS[o].max); (on ? alive : dead)[up ? 0 : 1].push(limb(a, at, s + (o ? 0 : 3), Math.max(2.4, s - 2.5), i * 3 + n + 2)); } });
  const trunk = limb([180, GROUND + 26], [180, 296], 19, 13, 5, 0.02); trunk.flare = true; const wood = { wood: "#c89a68", light: "#ecc995", ink: "#1a1012", bark: "#8a5f3e" }, roots = { ...wood, bark: "#c39a6b" };
  g.save(); g.scale(Z, Z);
  for (const i of [0, 1]) { // les branches, puis les racines, plus claires que la terre
    const paint_ = i ? roots : wood, l = dead[i]; if (l.length) { const ghost = document.createElement("canvas"), h = ghost.getContext("2d"); ghost.width = 360 * q; ghost.height = c.height; h.scale(q * Z, q * Z); drawWood(h, carveWood(l, "Chêne"), paint_); g.globalAlpha = 0.34; g.drawImage(ghost, 0, 0, 360 / Z, 584 / Z); g.globalAlpha = 1; } // d'un seul tenant : pas de croisement plus sombre
    if (alive[i].length) drawWood(g, carveWood(alive[i], "Chêne"), paint_);
  }
  drawWood(g, carveWood([trunk], "Chêne"), wood); g.restore();
  for (const [k, [x, y]] of Object.entries(AT)) { const n = Math.min(5, v[k]), root = SKILLS[k].voie === "racines"; if (root) continue; for (let i = 0; i < n * 3; i++) { const a = i * 2.4 + x; drawLeaf(g, x + Math.cos(a) * 21, y + Math.sin(a) * 21, a + (rnd(i + y) - 0.5), 7.5 + rnd(i + x) * 3, (SKILLS[k].voie === "bois" ? ["#c9502f", "#e2843c", "#a8402c"] : ["#3f9a6b", "#7dbb58", "#2f8a86"])[i % 3]); } }
}
