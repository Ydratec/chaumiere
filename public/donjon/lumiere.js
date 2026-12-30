// La lumière du paysage posée sur les personnages : même soleil (en haut à droite), même teinte, même grain, mêmes longues ombres que le décor (decor.js).
// Chacun garde son image d'une fois sur l'autre : on ne la refait que `every` secondes plus tard, mais on la déplace à chaque affichage (c'est ce qui rend le jeu fluide sur téléphone).
import { ell } from "./hero.js";
const pad = () => { const c = document.createElement("canvas"); c.width = c.height = 8; return c; };
const grain = pad(); { grain.width = grain.height = 96; const n = grain.getContext("2d"), d = n.createImageData(96, 96); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; d.data.set([v, v, v, Math.random() * 17], i); } n.putImageData(d, 0, 0); }
const rough = pad().getContext("2d").createPattern(grain, "repeat");
const SHADE = 0.5; // l'ombre portée est floue de loin : deux fois moins de points
const cast = new Map(), spare = []; // clé : { A, a, O, o (ombre), at, seen… }

const clear = (c, w) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, w, w); };
function render(s, W, x, y, R, q, rich, draw) {
  const { A, a, O, o } = s, px = s.px, foot = R * 1.4, [, , sun, , ground, shade] = W.sky;
  if (A.width < px || A.width > px * 1.6) A.width = A.height = px; else clear(a, A.width);
  a.save(); a.setTransform(q, 0, 0, q, (R - x) * q, (foot - y) * q); draw(a); a.restore();
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = "source-atop";
  const h = Math.min(R, 62) * q, l = a.createLinearGradient(R * q + h * 0.35, foot * q - h, R * q - h * 0.2, foot * q + 4 * q);
  l.addColorStop(0, `${sun}24`); l.addColorStop(0.45, `${ground}1c`); l.addColorStop(1, `${shade}40`); a.fillStyle = l; a.fillRect(0, 0, px, px); // soleil en haut, couleur du sol en bas
  a.fillStyle = rough; a.fillRect(0, 0, px, px);
  if (!rich) return;
  const n = (s.on = Math.ceil(px * SHADE)); if (O.width < n || O.width > n * 1.6) O.width = O.height = n; else clear(o, O.width); // ombre longue
  o.drawImage(A, 0, 0, px, px, 0, 0, n, n); o.globalCompositeOperation = "source-in"; o.fillStyle = shade; o.fillRect(0, 0, n, n);
}

/** Dessine `draw(ctx)` (dans le repère du jeu) éclairé par le monde W. (x, y) : le point posé au sol ; R : demi-largeur réservée ; q : pixels par unité ; rich : ombre portée et liseré ; key : à qui est cette image ; now : l'heure ; every : secondes entre deux dessins ; flash : éclat du coup reçu. */
export function lit(g, W, x, y, R, q, rich, draw, key, now, every, flash = 0) {
  const px = Math.ceil(R * 2 * q), foot = R * 1.4, shade = W.sky[5];
  let s = cast.get(key); if (!s) { s = spare.pop(); if (!s) { const A = pad(), O = pad(); s = { A, O, a: A.getContext("2d"), o: O.getContext("2d") }; } s.at = -9; cast.set(key, s); }
  s.seen = now;
  if (now - s.at >= every - 0.003 || now < s.at || s.px !== px || s.W !== W || s.rich !== rich) { s.px = px; s.W = W; s.rich = rich; s.at = now; render(s, W, x, y, R, q, rich, draw); }
  g.save(); g.fillStyle = shade; g.globalAlpha *= 0.4; g.fill(ell(x, y, Math.min(14, R * 0.17), 3.6)); g.restore();
  if (rich) { g.save(); g.globalAlpha *= 0.42; g.transform(1, 0, 0.8, -0.42, x - (x + 0.8 * y), y + 0.42 * y); g.drawImage(s.O, 0, 0, s.on, s.on, x - R, y - foot, px / q, px / q); g.restore(); } // couchée comme celles des pierres
  g.drawImage(s.A, 0, 0, px, px, x - R, y - foot, px / q, px / q); s.R = R; s.q = q;
  if (flash > 0.02) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = flash; g.drawImage(s.A, 0, 0, px, px, x - R, y - foot, px / q, px / q); g.restore(); } // il blanchit sous le coup
}
/** Copie de la dernière image de quelqu'un, pour le montrer tomber en morceaux : carré de R de demi-largeur, les pieds à R * 1.4 du haut. */
export function still(key) { const s = cast.get(key); if (!s?.R) return null; const c = document.createElement("canvas"); c.width = c.height = s.px; c.getContext("2d").drawImage(s.A, 0, 0, s.px, s.px, 0, 0, s.px, s.px); return { img: c, R: s.R }; }
/** Rend les images de ceux qu'on ne voit plus. */
export function tidy(now) { for (const [k, s] of cast) if (s.seen < now - 1 || s.seen > now) { cast.delete(k); if (spare.length < 12) spare.push(s); } }
