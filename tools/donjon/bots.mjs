// Robots : jouent chaque niveau et affichent le taux de réussite et la durée. Usage : node tools/donjon/bots.mjs [parties] [monde, indice dans WORLDS]
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { climb, create, rang, onGround, path, pick, price, purse, sees, geyserOn, reachable, stage, step, STORY, H, HERO_R, LEVELS, W, WORLDS } from "../../public/donjon/sim.js";
import { branch, SUBS } from "../../public/donjon/branches.js";
import { opened, SKILLS, VOIES, voiesOf } from "../../public/donjon/voies.js";

/** Joueur moyen : garde ses distances (l'épée va au contact), esquive les tirs et décide 8 fois par seconde. */
export function bot(st, i) {
  const p = st.players[i], S = branch(p.stick);
  const mate = st.players.find((q) => q.i !== i && q.down && !q.gone);
  if (st.phase === "exit") { const c = st.trou ? path(st, p, st.trou) : st.kind === "cache" && !st.autel.used ? path(st, p, st.autel) : p.y < 24 ? { x: W / 2, y: p.y - 40 } : path(st, p, { x: W / 2, y: 20 }), l = Math.hypot(c.x - p.x, c.y - p.y) || 1; return { x: (c.x - p.x) / l, y: (c.y - p.y) / l }; }
  const foes = st.foes.filter(reachable);
  let x = 0, y = 0, danger = false;
  const push = (o, w) => { const d = Math.hypot(p.x - o.x, p.y - o.y) || 1; x += ((p.x - o.x) / d) * w; y += ((p.y - o.y) / d) * w; };
  for (const f of foes) {
    const d = Math.hypot(p.x - f.x, p.y - f.y), safe = S.move ? f.r + Math.max(26, S.range - 26) : f.r + 75;
    if (!["ronce", "idole", "oeuf"].includes(f.k) && d < safe || (f.act === "prepare" || f.act === "charge") && d < 170) { push(f, 2); danger = true; }
    if ((f.act === "enfle" || f.act === "sort") && d < 80) { push(f, 3); danger = true; }
    if (f.act === "racine" && Math.hypot(p.x - f.dx, p.y - f.dy) < 36 && st.t % 12 < 8) { push({ x: f.dx, y: f.dy + 1 }, 3); danger = true; }
  }
  for (const f of foes) if (f.k === "idole" && f.act === "vise" && st.t % 12 < 9) { const a = (p.x - f.x) * f.dx + (p.y - f.y) * f.dy, o = (p.x - f.x) * f.dy - (p.y - f.y) * f.dx; if (a > 0 && Math.abs(o) < 24) { x += (o > 0 ? 1 : -1) * f.dy * 3; y -= (o > 0 ? 1 : -1) * f.dx * 3; danger = true; } }
  for (const s of st.shots) if (s.by < 0) {
    const dx = p.x - s.x, dy = p.y - s.y, v = Math.hypot(s.vx, s.vy), along = (dx * s.vx + dy * s.vy) / v, off = (dx * s.vy - dy * s.vx) / v;
    if (along > 0 && along < 90 && Math.abs(off) < s.r + HERO_R + 6) { const k = off > 0 ? 1 : -1; x += (k * s.vy / v) * 3; y -= (k * s.vx / v) * 3; danger = true; }
  }
  if (WORLDS[st.world].zone === "geyser" && geyserOn(st.t + 0.4)) for (const z of st.zones) if (onGround(z, p, z.r + 8)) { push(z, 3); danger = true; }
  for (const m of st.marks) if (onGround(m, p, m.r + 14) && st.t % 12 < 10) { push({ x: m.x, y: m.y + 1 }, 4); danger = true; }
  const d = danger && p.dashCd <= 0 && st.shots.some((s) => s.by < 0 && Math.hypot(s.x - p.x, s.y - p.y) < 34);
  if (danger) { x += (W / 2 - p.x) / 150; y += (H / 2 - p.y) / 200; }
  else if (mate) { if (Math.hypot(mate.x - p.x, mate.y - p.y) > 30) { const c = path(st, p, mate); x = c.x - p.x; y = c.y - p.y; } }
  else if (foes.length) {
    const f = foes.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b)), d = Math.hypot(f.x - p.x, f.y - p.y);
    if (S.move ? d > f.r + S.range - 15 : d > Math.min(330, S.range - 20) || (d > 110 && st.t % 16 > 12) || !sees(st, p, f)) { const c = path(st, p, f); x = c.x - p.x; y = c.y - p.y; }
  }
  const l = Math.hypot(x, y);
  return l > 0.01 ? { x: x / l, y: y / l, d } : { x: 0, y: 0 };
}
/** Un arbre sans choix marqué : autant de points partout. */
export const spread = (n) => { const v = voiesOf(); for (let i = 0; i < n; i++) { const p = Object.keys(VOIES)[i % 3], k = Object.keys(SKILLS).find((o) => SKILLS[o].voie === p && v[o] < SKILLS[o].max && opened(v, o)); v[k]++; } return v; };
/** Le niveau d'un héros qui a bu toute la sève d'un passage jusqu'à l'étape n. */
export const grown = (n) => { let v = 0; for (let i = 1; i < n; i++) v += 12 + 2 * rang(i); return climb(v, 0)[1]; };
export function play(level, sticks, seed, limit = 600, world = 0, arbre = 0, more = {}) {
  const st = create({ world, level, tour: more.tour ?? 0, players: sticks.map((stick) => ({ stick, arbre, voies: more.voies ?? spread(arbre), mait: more.mait ?? 0, duel: more.duel ?? 0, charmes: more.charmes, rune: more.rune, deck: more.deck, cartes: more.cartes })), seed, abime: !!more.abime, defi: !!more.defi });
  let inp = [], k = 0;
  while (st.phase !== "won" && st.phase !== "lost" && st.t < limit) {
    if (st.phase === "pick") st.picks.forEach((c, i) => { const p = st.players[i], hurt = p.hp < p.max * 0.6; if (!c.done) pick(st, i, st.altar === "relique" ? c.of[more.sans && !c.lache ? c.of.length - 1 : 0] : c.of.includes("rien") ? (st.altar === "marchand" ? c.of.find((k) => k === "rien" || price(st, k) <= purse(st, p) && (k !== "m-vie" || hurt)) : hurt ? "rien" : c.of[st.room % 3]) : c.of[c.of[0] === "a-soin" && !hurt ? 1 : 0]); });
    if (k++ % 8 === 0 || st.t % 20 > 19) inp = sticks.map((_, i) => bot(st, i));
    step(st, inp); st.ev = [];
  }
  return st;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = Number(process.argv[2] ?? 30), world = Number(process.argv[3] ?? 0), only = process.argv[4];
  if (!only) for (const team of [...Object.keys(SUBS), "arc+arc", "arc+epee"]) spawn(process.execPath, ["--no-warnings", process.argv[1], N, world, team], { stdio: "inherit" }); // un processus par équipe
  else {
    const row = [];
    for (let l = 1; l <= LEVELS; l++) {
      // un joueur « normal » à cette étape : son arbre a bu toute la sève d'un passage, et sa branche a suivi
      const e = Math.floor(rang(stage(world, l))), arbre = grown(stage(world, l)), rare = e < 5 ? 0 : e < 12 ? 1 : e < 35 ? 2 : 3;
      const g = Array.from({ length: N }, (_, s) => play(l, only.split("+").map((k) => `${k}-${(s * 977 + 5).toString(36)}.${rare}`), s * 97 + 1, 400, world, arbre, { mait: Math.floor(e / 6), duel: STORY.indexOf(world) })), won = g.filter((s) => s.phase === "won"), stuck = g.filter((s) => s.phase === "fight" || s.phase === "pick").length;
      row.push(`${Math.round((won.length / N) * 100)}% s${(g.reduce((a, s) => a + s.room, 0) / N).toFixed(1)} ${won.length ? Math.round(won.reduce((a, s) => a + s.t, 0) / won.length) + "s" : "-"}${stuck ? ` BLOQUÉ×${stuck}` : ""}`);
    }
    console.log(only.padEnd(10), row.join(" | "));
  }
}
