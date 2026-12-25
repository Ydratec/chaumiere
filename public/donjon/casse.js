// Casser une branche à la main : on attrape un rameau, il plie, les fibres lâchent, il casse. L'arme obtenue change à chaque fois.
// La forme et ce qu'elle vaut viennent de branches.js, le dessin de bois.js.
import { carveWood, drawLeaf, drawWood } from "./bois.js";
import { branch, limbs, TINT, wild, wildId } from "./branches.js";
import { drawStick, LINE } from "./hero.js";
import { SHAPE } from "./decor.js";
import { noise } from "./son.js";

const R = Math.random, hyp = Math.hypot, TURN = -1.25; // la branche est posée presque debout
/** Les cassures déjà faites sur une branche brute, et sa rareté. */
export function open(raw) { const m = /^b-([0-9a-z]+)-([0-9a-z]*)-0-\.([0-4])$/.exec(raw); return m && branch(raw) ? { seed: parseInt(m[1], 36), cuts: [...m[2]].map((c) => parseInt(c, 36)), rare: Number(m[3]) } : null; }
/** Le segment qui cède quand on tire sur le nœud n : la base du rameau, ou le tronc à cet endroit (0 : trop près de la main). */
export function weak(T, n) { const N = T.nodes; while (n > 11 && N[n].p > 11 && N[n].p === n - 1) n--; return n > 11 ? n : n >= 4 ? n : 0; }

/** Un membre ramené à M points réguliers, pour passer d'une forme à une autre. */
const M = 14, even = ({ p, r }) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return Array.from({ length: M }, (_, k) => { const v = (s.at(-1) * k) / (M - 1); let i = 1; while (i < s.length - 1 && s[i] < v) i++; const f = Math.min(1, (v - s[i - 1]) / (s[i] - s[i - 1] || 1)), m = (a, b) => a + (b - a) * f; return [m(p[i - 1][0], p[i][0]), m(p[i - 1][1], p[i][1]), m(r[i - 1], r[i])]; }); };
const long = (l) => hyp(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]);
/** Une séance, posée au sol en (x, y). spray : particules ; onForm(id, encours) : l'arme du moment, ou celle qu'on aurait en cassant ; onSnap(id, repris) : c'est cassé, ou recollé. */
export function breaker(raw, x, y, spray, onForm, onSnap) {
  const O = open(raw), T = wild(O.seed), N = T.nodes, kids = N.map((_, i) => N.map((o, q) => (q && o.p === i ? q : 0)).filter(Boolean)), look = { wood: T.wood, light: T.light, ink: LINE };
  const c = Math.cos(TURN), s = Math.sin(TURN), flat = N.map((o) => [o.x * c - o.y * s, o.x * s + o.y * c]), lo = [0, 1].map((k) => Math.min(...flat.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...flat.map((p) => p[k]))), ox = x - (lo[0] + hi[0]) / 2, oy = y - (lo[1] + hi[1]) / 2;
  let cuts = [...O.cuts], past = [], grab = null, bend = 0, speed = 0, seg = 0, heard = 0, t = 0, still = null, pieces = [], morph = null; const torn = {};
  const id = (l = cuts) => `${wildId(O.seed, l)}.${O.rare}`, gone = (i, l = cuts) => { for (; i; i = N[i].p) if (l.includes(i)) return true; return false; }, under = (i, top) => { for (; i; i = N[i].p) if (i === top) return true; return false; };
  /** Les nœuds une fois la branche pliée : surtout au point faible, un peu juste avant. */
  const pose = () => { const P = [[flat[0][0] + ox, flat[0][1] + oy]], A = [0]; for (let i = 1; i < N.length; i++) { const p = N[i].p; A[i] = A[p] + (i === seg ? bend * 0.78 : i === N[seg]?.p && i ? bend * 0.22 : 0) + Math.sin(t * 1.3 + i) * 0.0025; const u = flat[i][0] - flat[p][0], v = flat[i][1] - flat[p][1], a = Math.cos(A[i]), b = Math.sin(A[i]); P[i] = [P[p][0] + u * a - v * b, P[p][1] + u * b + v * a]; } P.A = A; return P; };
  const wood = (P, l, from = 0) => carveWood(limbs(T, P, l, 0.95, from), T.tree, { burl: T.burl > 0 && (from ? under(T.burl, from) : !gone(T.burl, l)) ? [...P[T.burl], 5, 4.4] : undefined });
  const foliage = (P, l, from = 0) => T.leaves.filter((o) => (from ? under(o.n, from) && !gone(o.n) : !gone(o.n, l))).map((o) => [...P[o.n], o.a + TURN + P.A[o.n], o.s]);
  const leaf = (g, l) => { for (const [a, b, r, z] of l) { drawLeaf(g, a, b, r + 1.1, z * 0.75, T.green); drawLeaf(g, a, b, r + Math.sin(t * 2 + a) * 0.05, z, T.green); } };
  const limit = (i) => 0.42 + N[i].r * 0.2, chips = (n, q, v = 26) => spray(n, { x: q[0], y: q[1], v, life: 0.55, size: 0.9, color: [T.light, T.wood, "#fff0d0"], shape: SHAPE.petal, drag: 3, spin: 6 });
  function snap(P) {
    const hit = P[N[seg].p], l = [...cuts.filter((i) => !under(i, seg)), seg], far = grab ? grab.pull : [0, 0], d = hyp(...far) || 1; if (l.length > 12) return;
    pieces.push({ w: wood(P, cuts, seg), l: foliage(P, cuts, seg), x: hit[0], y: hit[1], dx: 0, dy: 0, vx: (far[0] / d) * 34, vy: (far[1] / d) * 34 - 8, a: 0, va: Math.sign(bend) * 2.4, t: 0 }); if (pieces.length > 4) pieces.shift();
    chips(20, hit, 46); spray(6, { x: hit[0], y: hit[1], v: 22, life: 1.4, size: 1.5, color: T.green, shape: SHAPE.petal, drag: 2, spin: 4, g: 14 }); noise(0.05, 2600 - N[seg].r * 300, 0.9); noise(0.16, 720 - N[seg].r * 90, 0.8); setTimeout(() => noise(0.04, 3200, 0.3), 45); navigator.vibrate?.(35);
    past.push(cuts); cuts = l; delete torn[seg]; grab = null; seg = 0; bend = speed = 0; still = null; onSnap(id()); onForm(id(), false);
  }
  onForm(id(), false);
  return {
    x, y, span: [hi[0] - lo[0] + 8, hi[1] - lo[1] + 8], id: () => id(),
    grab(px, py) {
      if (morph) return false;
      const P = pose(); let best = 0, d = 6; for (let i = 1; i < N.length; i++) if (!gone(i)) { const a = P[N[i].p], b = P[i], u = b[0] - a[0], v = b[1] - a[1], k = Math.max(0, Math.min(1, ((px - a[0]) * u + (py - a[1]) * v) / (u * u + v * v))), q = hyp(px - a[0] - u * k, py - a[1] - v * k) - (i > 11 ? 0.8 : 0); if (q < d) { d = q; best = i; } }
      const w = best && weak(T, best); if (!w) { if (best) speed += 0.6; return false; }
      seg = w; bend = speed = 0; heard = 0; const o = P[N[w].p]; let tip = best; while (kids[tip].length && hyp(P[tip][0] - o[0], P[tip][1] - o[1]) < 7) tip = kids[tip][0];
      const q = P[tip]; grab = { x: px, y: py, pull: [0, 0], ax: q[0] - o[0], ay: q[1] - o[1] }; noise(0.03, 1500, 0.12); onForm(id([...cuts.filter((i) => !under(i, w)), w]), true); return true;
    },
    pull(px, py) { if (grab) grab.pull = [px - grab.x, py - grab.y]; },
    release() { if (!grab) return; grab = null; onForm(id(), false); },
    /** Recolle le dernier morceau cassé. */
    undo() {
      if (!cuts.length) return false; const old = cuts; cuts = past.pop() ?? cuts.slice(0, -1); pieces = []; still = null; grab = null; seg = 0; bend = speed = 0; for (const k in torn) delete torn[k];
      const P = pose(), back = old.find((i) => !cuts.includes(i)); if (back) spray(14, { x: P[back][0], y: P[back][1], v: 24, life: 0.8, size: 1.2, color: [T.green, "#fff3cf"], shape: SHAPE.petal, drag: 3, spin: 4 }); noise(0.05, 900, 0.25); onSnap(id(), true); onForm(id(), false); return true;
    },
    /** La branche prend la forme de son arme, puis `done`. */
    become(done) {
      const b = branch(id()), from = limbs(T, pose(), cuts, 0.95).map(even), trunk = from.pop(), [q, w] = [trunk[0], trunk.at(-1)], ux = w[0] - q[0], uy = w[1] - q[1], h = trunk[M >> 1], flip = b.sub === "arc" && ux * (h[1] - q[1]) - uy * (h[0] - q[0]) > 0; // l'arc garde le côté où la branche se courbait
      const rot = b.sub === "arc" ? Math.atan2(uy, ux) + (flip ? Math.PI : -Math.PI) / 2 : TURN, tall = (b.box[2] - b.box[0]) * Math.abs(Math.sin(rot)) + (b.box[3] - b.box[1]) * Math.abs(Math.cos(rot)), z = Math.min(1.25 * b.size, (hi[1] - lo[1]) / tall), C = Math.cos(rot) * z, S = Math.sin(rot) * z, mx = (b.box[0] + b.box[2]) / 2, my = (b.box[1] + b.box[3]) / 2, at = ([u, v]) => [x + (u - mx) * C - (v - my) * S, y + (u - mx) * S + (v - my) * C];
      const to = b.limbs.map((l) => even({ p: l.p.map(at), r: l.r.map((v) => v * z) })), main = to.pop(); if (flip) main.reverse(); from.sort((l, k) => long(k) - long(l)); to.sort((l, k) => long(k) - long(l));
      const pairs = Array.from({ length: Math.max(from.length, to.length) }, (_, i) => { const A = from[i], B = to[i]; if (A && B) return [A, B]; if (A) return [A, A.map(() => [...main[M >> 1].slice(0, 2), 0.1])]; const near = main.reduce((k, o, n) => (hyp(o[0] - B[0][0], o[1] - B[0][1]) < hyp(main[k][0] - B[0][0], main[k][1] - B[0][1]) ? n : k), 0); return [B.map(() => [...trunk[near].slice(0, 2), 0.1]), B]; });
      morph = { t: 0, pairs: [...pairs, [trunk, main]], rot, z, mx, my, done }; grab = null; seg = 0; bend = speed = 0; pieces = []; noise(0.5, 420, 0.25);
    },
    step(dt) {
      if (morph) { const was = morph.t; morph.t += dt; if (was < 0.75 && morph.t >= 0.75) { spray(26, { x, y, v: 48, life: 0.9, size: 1.3, color: [branch(id()).glow, T.light, "#fff3cf"], shape: SHAPE.petal, drag: 3, spin: 5 }); noise(0.12, 2400, 0.4); navigator.vibrate?.(25); } if (morph.t > 1.6) { const { done } = morph; morph.done = () => {}; done(); } return; }
      t += dt; for (const p of pieces) { p.t += dt; p.dx += p.vx * dt; p.dy += p.vy * dt; p.a += p.va * dt; const k = Math.exp(-4 * dt); p.vx *= k; p.vy *= k; p.va *= k; } pieces = pieces.filter((p) => p.t < 2.6); if (!seg) return;
      if (grab) { // on tire en travers ou dans le sens du bois : dans les deux cas ça plie
        const l = hyp(grab.ax, grab.ay) || 1, side = (grab.ax * grab.pull[1] - grab.ay * grab.pull[0]) / l, far = hyp(...grab.pull), want = (Math.sign(side || 1) * Math.max(Math.abs(side), far * 0.75)) / Math.max(8, l), m = limit(seg), q = Math.abs(want) / m;
        bend += (Math.max(-m, Math.min(m, want * (0.72 + 0.28 * Math.min(1, q)))) - bend) * (1 - Math.exp(-22 * dt)); torn[seg] = Math.max(torn[seg] ?? 0, Math.min(1, q));
        for (const v of [0.4, 0.65, 0.85]) if (heard < v && q > v) { heard = v; const P = pose(); chips(4, P[N[seg].p], 18); noise(0.03, 2100 + R() * 900, 0.2 + v * 0.35); navigator.vibrate?.(8); }
        if (q >= 1 && Math.abs(bend) > m * 0.86) snap(pose());
      } else { speed += (-190 * bend - 9 * speed) * dt; bend += speed * dt; if (Math.abs(bend) < 0.002 && Math.abs(speed) < 0.02) { bend = speed = 0; seg = 0; } }
    },
    draw(g, a, hint) {
      if (morph) {
        const k = Math.min(1, morph.t / 0.8), e = k * k * (3 - 2 * k), f = Math.max(0, Math.min(1, (morph.t - 0.62) / 0.25)), last = morph.pairs.length - 1; g.save();
        if (f < 1) { g.globalAlpha = a * (f > 0.5 ? 2 - 2 * f : 1); drawWood(g, carveWood(morph.pairs.map(([A, B], i) => { const l = A.map((o, n) => o.map((v, d) => v + (B[n][d] - v) * e)); return { p: l, r: l.map((o) => Math.max(0.1, o[2])), root: i === last, salt: (T.seed % 997) + i }; }), T.tree), look); }
        if (f) { g.globalAlpha = a * Math.min(1, f * 2); g.translate(x, y); g.rotate(morph.rot); const pop = morph.z * (1 + 0.12 * Math.sin(f * Math.PI)); g.scale(pop / branch(id()).size, pop / branch(id()).size); g.translate(-morph.mx * branch(id()).size, -morph.my * branch(id()).size); drawStick(g, id()); }
        return g.restore();
      }
      const P = pose(); if (seg || !still) still = { w: wood(P, cuts), l: foliage(P, cuts) }; const W = still;
      for (const p of pieces) { g.save(); g.globalAlpha = a * Math.min(1, (2.6 - p.t) * 1.2); g.translate(p.x + p.dx, p.y + p.dy); g.rotate(p.a); g.translate(-p.x, -p.y); drawWood(g, p.w, look); leaf(g, p.l); g.restore(); }
      g.save(); g.globalAlpha = a * 0.22; g.translate(1.3, 1.9); g.fillStyle = LINE; for (const b of W.w.bodies) g.fill(b); g.restore(); // son ombre au sol
      g.save(); g.globalAlpha = a; if (O.rare) { g.save(); g.lineJoin = "round"; g.strokeStyle = TINT[O.rare]; g.globalAlpha = a * (0.1 + O.rare * 0.02); for (const w of [2.5, 4, 5.5, 7]) { g.lineWidth = w; g.stroke(W.w.edge); } g.restore(); }
      drawWood(g, W.w, look);
      const q = seg ? Math.min(1, Math.abs(bend) / limit(seg)) : 0;
      if (q > 0.3) { // les fibres claires s'ouvrent du côté tendu
        const o = P[N[seg].p], n = P[seg], l = hyp(n[0] - o[0], n[1] - o[1]), ux = (n[0] - o[0]) / l, uy = (n[1] - o[1]) / l, k = -Math.sign(bend), r = N[seg].r * 0.95, w = (q - 0.3) * r * 1.5, at = (u, v) => [o[0] + ux * u - uy * v * k, o[1] + uy * u + ux * v * k], b = (l0) => { const p = new Path2D(); l0.forEach(([u, v], i) => (i ? p.lineTo(...at(u, v)) : p.moveTo(...at(u, v)))); return p; };
        const gap = b([[1 - w, r * 1.05], [1 - w * 0.4, r * 0.35], [1, r * (0.9 - q * 1.5)], [1 + w * 0.5, r * 0.4], [1 + w, r * 1.05]]); g.fillStyle = "#f3dcae"; g.fill(gap); g.strokeStyle = T.wood; g.lineWidth = 0.18; g.stroke(b([[1 - w * 0.6, r], [1 - w * 0.1, r * 0.2], [1 + w * 0.15, r * 0.95], [1 + w * 0.3, r * 0.3], [1 + w * 0.65, r]])); g.lineWidth = 0.32; g.strokeStyle = "#fff3d2"; for (const v of [-0.7, -0.2, 0.35, 0.8]) g.stroke(b([[1 + v * w, r * 0.9], [1 + v * w * 1.35, r * (1.1 + q * 0.75)]]));
      }
      leaf(g, W.l);
      if (hint && !grab) { // la toute première fois : par où tirer
        const k = N.map((_, i) => i).filter((i) => i > 11 && !kids[i].length && !gone(i))[0]; if (k) { const p = P[k], o = P[N[weak(T, k)].p], e = Math.atan2(p[1] - o[1], p[0] - o[0]), r = hyp(p[0] - o[0], p[1] - o[1]) + 2, f = (t * 0.7) % 1.3, z = Math.min(1, f) * 0.9; g.globalAlpha = a * Math.min(1, (1.3 - f) * 3); g.strokeStyle = "#fffaf0"; g.lineCap = "round"; g.lineWidth = 0.9; g.setLineDash([0.1, 1.7]); g.beginPath(); g.arc(o[0], o[1], r, e, e + z); g.stroke(); g.setLineDash([]); g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(o[0] + Math.cos(e + z) * r, o[1] + Math.sin(e + z) * r, 2.1, 0, 7); g.fill(); g.strokeStyle = LINE; g.lineWidth = 0.4; g.stroke(); }
      }
      g.restore();
    },
  };
}
