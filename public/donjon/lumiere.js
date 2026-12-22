// La lumière du paysage posée sur les personnages : même soleil (en haut à droite), même teinte, même grain, mêmes longues ombres que le décor (decor.js).
import { ell } from "./hero.js";
const pad = () => { const c = document.createElement("canvas"); c.width = c.height = 8; return c; };
const A = pad(), B = pad(), a = A.getContext("2d"), b = B.getContext("2d");
const grain = pad(); { grain.width = grain.height = 96; const n = grain.getContext("2d"), d = n.createImageData(96, 96); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; d.data.set([v, v, v, Math.random() * 17], i); } n.putImageData(d, 0, 0); }
const rough = a.createPattern(grain, "repeat");

/** Dessine `draw(ctx)` (dans le repère du jeu) éclairé par le monde W. (x, y) : le point posé au sol ; R : demi-largeur réservée ; q : pixels par unité ; rich : ombre portée et liseré. */
export function lit(g, W, x, y, R, q, rich, draw) {
  const px = Math.ceil(R * 2 * q), foot = R * 1.4, [, , sun, , ground, shade] = W.sky;
  if (A.width < px + 4) { A.width = A.height = B.width = B.height = px + 4; }
  const clear = (c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, px + 4, px + 4); };
  const copy = (dx, dy) => b.drawImage(A, 0, 0, px, px, dx, dy, px, px), dye = (c) => { b.globalCompositeOperation = "source-in"; b.fillStyle = c; b.fillRect(0, 0, px, px); };
  clear(a); a.save(); a.setTransform(q, 0, 0, q, (R - x) * q, (foot - y) * q); draw(a); a.restore();
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = "source-atop";
  const h = Math.min(R, 62) * q, l = a.createLinearGradient(R * q + h * 0.35, foot * q - h, R * q - h * 0.2, foot * q + 4 * q);
  l.addColorStop(0, `${sun}59`); l.addColorStop(0.45, `${ground}1c`); l.addColorStop(1, `${shade}78`); a.fillStyle = l; a.fillRect(0, 0, px, px); // soleil en haut, couleur du sol en bas
  a.fillStyle = rough; a.fillRect(0, 0, px, px);
  const put = (c) => g.drawImage(c, 0, 0, px, px, x - R, y - foot, px / q, px / q);
  g.save(); g.fillStyle = shade; g.globalAlpha *= 0.4; g.fill(ell(x, y, Math.min(14, R * 0.17), 3.6)); g.restore();
  if (rich) {
    clear(b); copy(0, 0); dye(shade); g.save(); g.globalAlpha *= 0.42; g.transform(1, 0, 0.8, -0.42, x - (x + 0.8 * y), y + 0.42 * y); put(B); g.restore(); // ombre longue, couchée comme celles des pierres
    clear(b); copy(0, 0); b.globalCompositeOperation = "destination-out"; copy(-1.1 * q, 1.1 * q); dye(sun); a.globalAlpha = 0.8; a.drawImage(B, 0, 0, px, px, 0, 0, px, px); // liseré de soleil
  }
  put(A);
}
