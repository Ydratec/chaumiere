// La carte des niveaux. Le relief de chaque monde est peint une fois ; tout ce qui bouge (créatures, souches, héros, nuages) est redessiné sur une seule toile, là où l'on regarde.
import { drawFoe } from "./betes.js";
import { ell, setMood, shape, stroke } from "./hero.js";
import { dice, drawBlock, drawLitter, SCENES } from "./mondes.js";
import { FOES, LEVELS, plan, STORY } from "./sim.js";

export const MAPH = 1480; const LIP = 100, NIGHT = "#1d1416", { sin, cos, min, max, floor, PI } = Math;
/** Où se trouve le niveau `l` d'un monde. */
export const way = (l) => { const q = (l - 1) / (LEVELS - 1); return [195 + sin(q * PI * 5) * 112 + sin(l * 2.3) * 11 * sin(q * PI), l === LEVELS ? 90 : 1360 - (l - 1) * 64]; };
/** Le chemin, d'un bout à l'autre du monde : 0 en bas, LEVELS + 1 en haut. */
const road = (a) => { if (a <= 1) { const [x, y] = way(1); return [195 + (x - 195) * a, MAPH + (y - MAPH) * a]; } if (a >= LEVELS) return [195, 90 - 90 * (a - LEVELS)]; const l = floor(a), p = way(l), q = way(l + 1); return [way(a)[0], p[1] + (q[1] - p[1]) * (a - l)]; };
const PTS = Array.from({ length: (LEVELS + 1) * 12 + 1 }, (_, i) => road(i / 12)), WHOLE = [[195, MAPH + 30], ...PTS, [195, -LIP]];
/** Les collines, de la plus lointaine à la plus proche : leur crête. */
const hills = (w) => { const r = dice(w * 71 + 3), sharp = [0.15, 0, 0.8, 0, 0.5, 0.5, 0, 1, 0, 0.6][w]; return Array.from({ length: 12 }, (_, i) => { const a = r() * 6, b = r() * 6, h = 15 + r() * 13, y = i * 126 - (i ? 8 : 44) + r() * 24; return (x) => { const s = x / 62 + b, tri = 1 - Math.abs(((s / PI) % 2) - 1) * 2; return y + sin(x / 88 + a) * h + (sin(s) * (1 - sharp) - tri * sharp) * 9; }; }); };
/** Ce qui peuple un monde : rochers, mares, touffes, créatures, toujours loin du chemin. */
const homes = new Map(), home = (w) => {
  if (homes.has(w)) return homes.get(w); const r = dice(w * 977 + 5), put = [], free = (x, y, d) => PTS.every(([a, b]) => Math.hypot(a - x, b - y) > d) && Math.hypot(195 - x, 90 - y) > d + 55 && put.every((o) => Math.hypot(o.x - x, (o.y - y) * 1.2) > d * 0.5 + o.d), kinds = Object.keys(FOES).filter((k) => FOES[k].world === w);
  for (const [k, n, d] of [["mare", 3, 62], ["bloc", 13, 57], ["bete", 7, 50], ["brin", 34, 30]]) for (let i = 0, c = 0; i < 400 && c < n; i++) { const x = 20 + r() * 350, y = 40 + r() * (MAPH - 110); if (free(x, y, d)) { put.push({ k, x, y, d: d * 0.5, n: floor(r() * 90), kind: kinds[c % kinds.length], ph: r() * 6 }); c++; } }
  homes.set(w, put); return put;
};
const lines = (g, pts, color, width, dash = []) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
const POOL = ["#5fb0a8", "#3f8f92", "#a9dcf5", "#5f9a94", "#d9a85e", "#d98a3e", "#5d7f45", "#ff7a2e", "#5f9fe0", "#15122e"];
/** Le relief d'un monde, peint une fois. `done` : le niveau jusqu'où le chemin est tracé ; négatif, le monde est encore fermé. */
const kept = new Map();
export function land(w, done) {
  const key = `${w}|${done}`; if (kept.has(key)) return kept.get(key);
  const c = document.createElement("canvas"), g = c.getContext("2d"), S = SCENES[w], r = dice(w * 977 + 9), Q = 1.5; c.width = 390 * Q; c.height = (MAPH + LIP) * Q; g.scale(Q, Q); g.translate(0, LIP); setMood(S.ink);
  const put = home(w), all = hills(w).sort((a, b) => a(195) - b(195)), walked = done >= LEVELS ? WHOLE : WHOLE.slice(0, max(0, done) * 12 + 2); let first = true;
  for (const f of all) {
    const p = new Path2D(); p.moveTo(-9, MAPH + 9); for (let x = -9; x <= 400; x += 7) p.lineTo(x, f(x)); p.lineTo(400, MAPH + 9); p.closePath(); const top = f(195);
    if (!first) { g.save(); g.globalAlpha = 0.3; g.fillStyle = S.sky[5]; g.translate(0, -9); g.fill(p); g.restore(); } first = false; // l'ombre au pied de la colline d'avant
    g.save(); g.fillStyle = S.sky[3]; g.fill(p); g.clip(p); const l = g.createLinearGradient(0, top - 20, 0, top + 150); l.addColorStop(0, `${S.sky[1]}b0`); l.addColorStop(0.25, `${S.sky[1]}00`); l.addColorStop(1, `${S.sky[4]}ff`); g.fillStyle = l; g.fillRect(-9, top - 60, 409, MAPH);
    g.fillStyle = S.sky[4]; for (let i = 0; i < 62; i++) { const x = r() * 390, y = f(x) + 8 + r() * r() * 130, n = 12 + r() * 40, h = 0.7 + r() * 1.8, d = f(x + n) - f(x); g.globalAlpha = 0.25 + r() * 0.45; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + n / 2, y + d / 2 - h, x + n, y + d); g.quadraticCurveTo(x + n / 2, y + d / 2 + h, x, y); g.fill(); } g.globalAlpha = 1; // creusé à la gouge, dans le sens de la pente
    lines(g, WHOLE, S.ink, 21); lines(g, WHOLE, S.stone[2], 15); lines(g, WHOLE, S.stone[1], 2.5, [1, 13]); if (done > 0) { lines(g, walked, S.mask, 15); lines(g, walked, S.stone[1], 3, [2, 15]); } g.restore();
    g.lineJoin = "round"; g.strokeStyle = S.ink; g.lineWidth = 3; g.stroke(p); g.save(); g.translate(0, 3.4); g.strokeStyle = S.sky[2]; g.globalAlpha = 0.75; g.lineWidth = 2; g.stroke(p); g.restore();
  }
  for (const o of put) if (o.k === "mare") { const e = (q, d = 0) => ell(o.x, o.y + d, 40 * q, 19 * q); g.save(); g.fillStyle = S.ink; g.fill(e(1.1)); g.fillStyle = S.stone[0]; g.fill(e(1.03, -1)); g.fillStyle = S.ink; g.fill(e(0.9)); g.fillStyle = POOL[w]; g.fill(e(0.85, 1.6)); g.restore(); for (const [x, y] of [[-40, 6], [37, 9], [-12, 21]]) drawLitter(g, S, w, o.x + x, o.y + y, o.n + 1 + Math.abs(x)); }
  for (const o of put.filter((o) => o.k === "brin").sort((a, b) => a.y - b.y)) drawLitter(g, S, w, o.x, o.y, o.n);
  if (done < 0) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.62; g.fillStyle = "#17121c"; g.fillRect(0, -LIP, 390, MAPH + LIP); }
  if (kept.size > 11) kept.delete(kept.keys().next().value); kept.set(key, c); return c;
}

/** Une souche, sur laquelle on se tient : claire et feuillue une fois gagnée, rouge pour le niveau à jouer, éteinte avant. */
function stump(g, x, y, l, state, big, t, S, hide) {
  const a = big ? 40 : 25, b = a * 0.5, h = big ? 20 : 15, [top, side] = state === "fait" ? [S.mask, "#a8764c"] : state === "suivant" ? ["#ffe2a0", "#d84f2a"] : ["#8d807c", "#544a4b"];
  g.save(); g.translate(x, y); if (state === "suivant") for (let i = 0; i < 2; i++) { const q = (t * 0.6 + i / 2) % 1; g.globalAlpha = 1 - q; g.strokeStyle = "#ffd45e"; g.lineWidth = 4 * (1 - q) + 1; g.stroke(ell(0, 5, a * (1 + q * 0.75), b * (1 + q * 0.75))); } g.globalAlpha = 0.3; g.fillStyle = S.sky[5]; g.fill(ell(6, h - 1, a * 1.25, b)); g.globalAlpha = 1;
  g.lineJoin = "round"; const body = new Path2D(`M${-a} 0L${-a - 3} ${h}L${-a * 0.62} ${h + b * 0.55}L${-a * 0.2} ${h + b * 0.8}L${a * 0.3} ${h + b * 0.78}L${a * 0.72} ${h + b * 0.5}L${a + 4} ${h - 1}L${a} 0Z`); g.fillStyle = side; g.fill(body); g.strokeStyle = NIGHT; g.lineWidth = 2.6; g.stroke(body);
  stroke(g, `M${-a * 0.6} ${b}V${h + b * 0.3}M${-a * 0.1} ${b + 3}V${h + b * 0.5}M${a * 0.5} ${b}V${h + b * 0.3}`, "#0000004d", 2); const o = ell(0, 0, a, b); g.fillStyle = top; g.fill(o); g.strokeStyle = NIGHT; g.stroke(o); g.globalAlpha = 0.35; g.strokeStyle = side; g.lineWidth = 1.3; g.stroke(ell(1, 0.5, a * 0.8, b * 0.78)); g.globalAlpha = 1;
  if (state === "fait") for (const q of [-1, 1]) { const k = sin(t * 1.6 + l + q) * 1.6; stroke(g, `M${q * a} 5Q${q * (a + 7)} 0 ${q * (a + 7) + k} -9`, "#3f6a34", 2.2); for (const [u, v, z] of [[4, -6, 1], [9, -10, -1]]) shape(g, `M${q * (a + u) + k} ${v}q${z * 7} -8 ${z * 11} -2q${-z * 4} 7 ${-z * 11} 2Z`, "#7fb24a", 1.4); }
  if (!hide) { g.font = `800 ${big ? 26 : 23}px Alegreya, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = NIGHT; g.fillText(l, 0, 1.5); } g.restore();
}
/** L'image d'une chose qui bouge, redessinée quelques fois par seconde seulement, chacune à son tour. `paint` dessine autour de (0, 0). */
const looks = new Map(); let turn = 0;
function calm(g, key, x, y, R, up, t, every, paint) {
  const q = g.getTransform().a, px = Math.ceil(R * 2 * q); let c = looks.get(key); if (!c) { c = document.createElement("canvas"); c.at = -9; looks.set(key, c); if (looks.size > 60) looks.delete(looks.keys().next().value); }
  if (c.width !== px || t < c.at || t - c.at > every * (0.85 + (turn++ % 4) * 0.1)) { c.at = t; c.width = c.height = px; const o = c.getContext("2d"); o.setTransform(q, 0, 0, q, R * q, (R + up) * q); paint(o); }
  g.drawImage(c, x - R, y - R - up, px / q, px / q);
}
/** Un nuage dessiné à l'encre. */
const cloud = (g, x, y, s, c, a) => { g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a; shape(g, "M-46 12C-66 10 -62 -12 -42 -10C-42 -30 -14 -34 -8 -18C4 -34 32 -28 30 -10C52 -14 62 10 42 12Z", c, 2.2); g.globalAlpha = a * 0.5; stroke(g, "M-32 -2q7 -9 15 -2M-2 -12q8 -7 17 1M10 4q8 -6 17 0", NIGHT, 1.6); g.restore(); };
/** Ce qui vole dans l'air de chaque monde : [couleurs, chute, dérive, taille]. */
const AIR = [["#fff1d0", 6, 60, 2], ["#d8fff4", -22, 5, 2.6], ["#ffffff", 34, 12, 2.6], ["#ffe9a0", -8, 9, 2.4], ["#ffe2b0", 5, 10, 1.8], ["#ffb04e", -10, 6, 2.4], ["#e8f29a", -14, 8, 2.6], ["#ff9a45", -46, 9, 2.6], ["#ffffff", 3, 80, 2.4], ["#ffffff", -5, 3, 2.2]];

/** Tout ce qui vit, entre `y0` et `y1` sur la carte entière. `v` : { t, tour, far, first, at, hero(g, x, y), names }. */
export function live(g, y0, y1, v) {
  const { t } = v, N = STORY.length, list = [], add = (y, f) => list.push([y, f]), over = [];
  for (let n = 0; n < N; n++) {
    const oy = (N - 1 - n) * MAPH; if (oy > y1 + 90 || oy + MAPH < y0 - 90) continue; const w = STORY[n], S = SCENES[w], start = v.first + n * LEVELS, shutd = start > v.far, seen = (y) => oy + y > y0 - 120 && oy + y < y1 + 130, here = min(LEVELS, v.far - start + 1), gone = shutd ? 1e9 : way(here)[1];
    if (!shutd) for (const o of home(w)) {
      if (!seen(o.y)) continue; const Y = oy + o.y;
      if (o.k === "mare") add(-1e6, () => { g.save(); g.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const q = (t * 0.28 + i / 3 + o.ph) % 1; g.globalAlpha = (1 - q) * 0.8; g.strokeStyle = w === 7 ? "#ffe08a" : "#ffffff"; g.stroke(ell(o.x + (i - 1) * 9, Y + 1, 25 * q, 11 * q)); } g.restore(); });
      else if (o.k === "bloc") add(Y + 14, () => { setMood(S.ink); calm(g, `p${w}.${o.n}.${o.x}`, o.x, Y, 74, 24, t, 0.13, (g) => { g.translate(-o.x, -o.y); drawBlock(g, { x: o.x - 24, y: o.y - 14, w: 48, h: 28 }, S, w, t); }); });
      else if (o.k === "bete" && o.kind) { // les créatures rôdent là où l'on n'est pas encore passé
        const far = o.y < gone + 40, a = t * 0.45 + o.ph, X = o.x + sin(a) * 15, Z = Y + sin(a * 2) * 5, vx = cos(a) * 20;
        if (far) add(Z, () => { g.save(); g.globalAlpha = 0.28; g.fillStyle = S.sky[5]; g.fill(ell(X + 3, Z + 7, 15, 5)); g.restore(); calm(g, `b${w}.${o.x}`, X, Z, 46, 18, t, 0.07, (g) => drawFoe(g, { k: o.kind, x: 0, y: 0, r: FOES[o.kind].r, hp: 1, max: 1, born: 0, hit: 0, act: "", actT: 0, ph: o.ph, a: vx < 0 ? PI : 0, n: 0, dx: 1, dy: 0, cd: 1, slow: 0, shield: 0 }, { dir: vx < 0 ? -1 : 1, vx, vy: 3, age: 9, trail: Array.from({ length: 13 }, (_, i) => ({ x: -Math.sign(vx) * i * 7, y: sin(i * 0.7 - t * 4) * 6 })) }, w, t)); });
        else add(Y, () => { const q = sin(t * 5 + o.ph) * 5, x = o.x + sin(t * 0.7 + o.ph) * 24, y = Y - 18 + sin(t * 1.1 + o.ph) * 12; for (const e of [-1, 1]) shape(g, `M${x} ${y}q${e * (4 + q)} -9 ${e * (8 + q)} -2q${-e * 1} 7 ${-e * (8 + q)} 4Z`, o.n % 2 ? "#ffd45e" : "#f08a6a", 1.1); }); // derrière toi, des papillons
      }
    }
    for (let l = 1; l <= LEVELS; l++) {
      const [x, y] = way(l), Y = oy + y; if (!seen(y)) continue; const s = start + l - 1, state = s < v.far ? "fait" : s === v.far ? "suivant" : "", boss = plan(w, l, v.tour).boss, up = boss && s >= v.far && !shutd;
      const bare = up || Math.abs(v.at - s) < 0.35; add(Y, () => state === "suivant" ? stump(g, x, Y, l, state, !!boss, t, S, bare) : calm(g, `s${w}.${l}.${state}${bare}`, x, Y, 62, -4, t, state ? 0.1 : 9, (g) => stump(g, 0, 0, l, state, !!boss, t, S, bare)));
      if (up) add(Y + 1, () => { const z = boss === "brute" ? 0.92 : 1; calm(g, `c${w}.${l}`, x, Y + 1, 125, 40, t, 0.07, (g) => { g.scale(z, z); drawFoe(g, { k: boss, x: 0, y: 0, r: FOES[boss].r, hp: 1, max: 1, born: 0, hit: 0, act: "", actT: 0, ph: 1, a: 1.2, n: 0, dx: 0, dy: 1, cd: 1, shield: 1, slow: 0 }, { dir: sin(t * 0.4) < 0 ? -1 : 1, vx: 1, vy: 0, age: 9, trail: Array.from({ length: 13 }, (_, i) => ({ x: -i * 9, y: sin(i * 0.7) * 9 })) }, w, t); }); g.save(); g.lineJoin = "round"; g.font = "800 23px Alegreya, serif"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = NIGHT; g.strokeText(l, x, Y + 33); g.fillStyle = "#fff"; g.fillText(l, x, Y + 33); g.restore(); });
      else if (boss && state === "fait") add(Y - 1, () => { const q = sin(t * 2.4 + l) * 3; stroke(g, `M${x + 33} ${Y + 4}V${Y - 48}`, NIGHT, 6); stroke(g, `M${x + 33} ${Y + 4}V${Y - 48}`, "#b07c4a", 3); shape(g, `M${x + 34} ${Y - 47}Q${x + 48} ${Y - 52 + q} ${x + 62} ${Y - 43 + q}L${x + 54} ${Y - 36 + q}L${x + 61} ${Y - 27 + q}Q${x + 47} ${Y - 33 + q} ${x + 34} ${Y - 27}Z`, "#d84f2a", 2); });
    }
    if (shutd) over.push(() => { for (let i = 0; i < 15; i++) { const y = oy + 60 + i * 96, k = ((i * 137 + t * (5 + (i % 3) * 3)) % 560) - 85; if (y > y0 - 60 && y < y1 + 60) cloud(g, k, y + sin(t * 0.5 + i) * 5, 1 + (i % 4) * 0.22, i % 2 ? "#4d4558" : "#625a70", 0.94); } });
    else over.push(() => { const [c, fall, drift, z] = AIR[w]; g.save(); g.fillStyle = c; for (let i = 0; i < 46; i++) { const y = oy + ((((i * 347 + t * fall * (0.7 + (i % 5) * 0.15)) % MAPH) + MAPH) % MAPH); if (y < y0 || y > y1) continue; const x = ((((i * 91 + (drift > 20 ? t * drift : 0)) % 420) + 420) % 420) - 15 + sin(t * 0.9 + i) * min(drift, 14); g.globalAlpha = 0.45 + 0.45 * sin(t * 2 + i * 1.7); g.fill(ell(x, y, drift > 20 ? z * 4.5 : z, drift > 20 ? z * 0.45 : z)); } // et l'ombre d'un nuage qui passe
      g.globalAlpha = 0.1; g.fillStyle = S.sky[5]; for (let i = 0; i < 3; i++) { const x = ((i * 210 + t * 14) % 640) - 125, y = oy + 260 + i * 470; const p = new Path2D(); for (const [a, b, q] of [[-34, 4, 34], [0, -8, 44], [40, 5, 32]]) p.addPath(ell(x + a, y + b, q, q * 0.5)); g.fill(p); } g.restore(); });
  }
  const [hx, hy] = spotOf(v.at - v.first); add(hy + 2, () => v.hero(g, hx, hy)); list.sort((a, b) => a[0] - b[0]); for (const [, f] of list) f(); for (const f of over) f();
}
/** Position du `n`-ième niveau du voyage (compté de 0, avec virgule entre deux) sur la carte entière. */
export function spotOf(n) { const N = STORY.length, i = min(N - 1, max(0, floor(n / LEVELS))), a = n - i * LEVELS + 1, oy = (N - 1 - i) * MAPH; if (a <= LEVELS || i === N - 1) { const [x, y] = road(min(a, LEVELS)); return [x, oy + y]; } const q = a - LEVELS, [x, y] = q < 0.5 ? road(LEVELS + q * 2) : road(q * 2 - 1); return [x, oy + y - (q < 0.5 ? 0 : MAPH)]; }
