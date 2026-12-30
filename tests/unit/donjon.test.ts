import assert from "node:assert/strict";
import { test } from "node:test";
import { LOSS, rang, stage, typeOf, onGround, PACTES, ranger, W, AUTEL, CHARMES, climb, crans, create, grow, tempo, treeCost, BETS, epreuve, isRune, PATHS, price, purse, RUNES, SHOP, difficulty, FOES, pick, step, LEVELS, plan, need, STORY, WORLDS } from "../../public/donjon/sim.js";
import { awake, branch, drop, WAKE, WAKE_WOOD, find, FAMILIES, greffe, growth, worth, limbs, raised, read, SUBS, wild, wildId} from "../../public/donjon/branches.js";
import { boost, booster, CADEAUX, deckOf, OUVRE, FIRST, ELEMENTS, FUSIONS, levelsOf, POWERS, TYPES } from "../../public/donjon/cartes.js";
import { doree, doreesOf, OR } from "../../public/donjon/cartes.js";
import { DEFI_TREE, gilded, DEFI_VOIES } from "../../public/donjon/sim.js";
import { comptes, detail, force, RELIQUES } from "../../public/donjon/reliques.js";
import { GESTES, gesture, lesson, mastery, SKILLS, spentOn, VOIES, voiesOf } from "../../public/donjon/voies.js";
import { packScore, readScore, unpackScore } from "../../src/modules/challenges/sylve.ts";
import { grown, bot, play } from "../../tools/donjon/bots.mjs";

const run = (st: ReturnType<typeof create>, s: number, inp: object[] = []) => { for (let i = 0; i < s * 60; i++) step(st, inp as never[]); return st; };
const duo = () => { const st = create({ players: [{ stick: "arc" }, { stick: "arc" }], seed: 3 }); st.walls = []; st.zones = []; return st; };
const dummy = (st: ReturnType<typeof create>, x: number, y: number) => { st.foes = [{ ...st.foes[0], k: "squelette", x, y, hp: 999, max: 999, r: 12, dmg: 0, born: 0, slow: 0, burn: 0 }]; };

test("donjon : même graine et mêmes entrées, même partie", () => {
  assert.deepEqual(play(1, ["arc"], 7, 60), play(1, ["arc"], 7, 60));
});

test("donjon : la difficulté monte avec les salles, les niveaux et à deux", () => {
  for (let l = 1; l <= LEVELS; l++) for (let r = 1; r < 6; r++) {
    assert.ok(difficulty(l, r + 1).budget > difficulty(l, r).budget);
    if (l < LEVELS) assert.ok(difficulty(l + 1, r).hp > difficulty(l, r).hp && difficulty(l + 1, r).dmg > difficulty(l, r).dmg);
    assert.ok(difficulty(l, r, 2).budget > difficulty(l, r).budget);
  }
});

test("donjon : un tir qui traverse l'ami fait +50 %", () => {
  const first = (x: number) => { const st = duo(); dummy(st, 192, 300); st.players[0].x = 192; st.players[0].y = 500; st.players[1].x = x; st.players[1].y = x < 100 ? 520 : 400; st.players[1].cd = 99; run(st, 1.5); return st.ev.find((e: { k: string }) => e.k === "hit") as unknown as { n: number; b: number }; };
  const plain = first(40), crossed = first(192);
  assert.equal(plain.b, 0); assert.equal(crossed.b, 1);
  assert.equal(crossed.n, Math.round(SUBS.arc.dmg * tempo(0) * 1.5)); assert.equal(plain.n, Math.round(SUBS.arc.dmg * tempo(0)));
});

test("donjon : on relève l'ami en restant 3 s, les deux à terre c'est perdu", () => {
  const st = duo(); dummy(st, 30, 30); st.foes[0].born = 99;
  st.players[1].down = true; st.players[1].hp = 0; st.players[0].x = st.players[1].x + 20;
  run(st, 2.5); assert.ok(st.players[1].down);
  run(st, 0.7); assert.ok(!st.players[1].down && st.players[1].hp > 0);
  st.players.forEach((p: { down: boolean }) => (p.down = true)); step(st); assert.equal(st.phase, "lost");
});

test("donjon : déconnecté 20 s, l'autre continue seul", () => {
  const st = duo(); dummy(st, 30, 30); st.foes[0].born = 99; st.players[1].off = true;
  run(st, 19); assert.ok(!st.players[1].gone); run(st, 1.5); assert.ok(st.players[1].gone); assert.equal(st.phase, "fight");
});

test("donjon : la salle vide ouvre la porte ; l'XP ramassée fait monter de niveau et donne un bonus", () => {
  const st = create({ seed: 5 }); st.waves = 0; st.foes = []; step(st); assert.equal(st.phase, "exit"); assert.equal(st.room, 1); // la porte s'ouvre, la salle ne change pas
  const xp = (v: number) => st.loot.push({ id: 900, k: "xp", x: st.players[0].x, y: st.players[0].y, v, vx: 0, vy: 0, t: 1, go: 0 } as never);
  xp(need(1) - 1); step(st); assert.equal(st.phase, "exit"); assert.equal(st.lvl, 1); xp(1 + need(2)); step(st); assert.equal(st.phase, "pick"); assert.equal(st.lvl, 3);
  const of = () => (st.picks as unknown as { of: string[] }[])[0].of, a = of()[0], other = ["double", "rebond", "feu", "glace", "vol", "vitesse", "epines"].find((k) => !of().includes(k))!;
  assert.equal(pick(st, 0, other), false); st.players[0].powers = { [a]: 1 } as never; assert.ok(pick(st, 0, a)); assert.equal((st.players[0].powers as Record<string, number>)[a], 2);
  step(st); step(st); assert.equal(st.phase, "pick"); pick(st, 0, of()[0]); step(st); assert.equal(st.phase, "exit"); // deux niveaux d'un coup, deux choix
  for (let i = 0; i < 900 && st.phase === "exit"; i++) step(st, st.players.map((_: unknown, k: number) => bot(st, k)) as never); assert.equal(st.room, 2); assert.equal(st.phase, "enter"); assert.equal(st.foes.length, 0); run(st, 1.5); assert.equal(st.phase, "fight"); assert.ok(st.foes.length);
});

test("donjon : compagnons (la tortue bloque un coup puis se repose, le lapin accélère, le chat griffe)", () => {
  const hit = (pet: string) => { const st = create({ players: [{ stick: "arc", pet } as never], seed: 2 }), p = st.players[0]; st.walls = []; p.petCd = 0; p.inv = 0; p.cd = 99; dummy(st, p.x, p.y - 10); st.foes[0].dmg = 10; step(st); return p; };
  const turtle = hit("turtle"); assert.equal(turtle.hp, 100); assert.ok(turtle.petCd > 9);
  assert.equal(hit("dog").hp < 100 || hit("bunny").hp < 100, true);
  const run1 = (pet: string | null) => { const st = create({ players: [{ stick: "arc", pet } as never], seed: 2 }), y = st.players[0].y; step(st, [{ x: 0, y: -1 }] as never); return y - st.players[0].y; };
  assert.ok(run1("bunny") > run1("cat"));
  const st = create({ players: [{ stick: "arc", pet: "cat" } as never], seed: 2 }); st.walls = []; st.players[0].cd = 99; dummy(st, st.players[0].x, st.players[0].y - 90); run(st, 2.2);
  assert.ok(st.ev.some((e: { k: string }) => e.k === "pet"));
  assert.equal(create({ players: [{ stick: "arc", pet: "__proto__" } as never] }).players[0].pet, null);
});

test("donjon : terrain spécial de chaque monde, et partie complète dans chacun", () => {
  const dist = (world: number, zone: boolean) => { const st = create({ world, seed: 2 }), p = st.players[0], y = p.y; st.walls = []; st.zones = zone ? [{ x: p.x, y: p.y, r: 60 }] : []; step(st, [{ x: 0, y: -1 }] as never); return y - p.y; };
  assert.ok(dist(0, true) < dist(0, false)); assert.ok(dist(2, true) > dist(2, false));
  const st = create({ world: 1, seed: 2 }), p = st.players[0]; st.zones = [{ x: p.x, y: p.y, r: 60 }]; dummy(st, 20, 20); st.foes[0].born = 99; run(st, 3); assert.ok(p.hp < 100);
  WORLDS.forEach((_, w) => assert.ok(["won", "lost"].includes(play(1, ["epee"], 11, 600, w).phase)));
  for (const w of STORY) for (const l of [5, LEVELS]) { const n = Math.max(40, grown(stage(w, l))), go = (s: number) => play(l, ["epee-3.3"], s, 900, w, n, { mait: 8, duel: 5 }); let g = go(3); for (let s = 4; s < 13 && g.phase !== "won"; s++) g = go(s); /* un chef peut gagner une fois : on veut qu'il soit battable */ assert.equal(g.phase, "won"); assert.equal(g.room, plan(w, l).rooms); assert.ok(g.boss); assert.ok(g.seve > 0); assert.ok(g.found.length); assert.ok(branch(g.found.at(-1)).rare >= (l === LEVELS ? 2 : 1)); }
});

test("donjon : branches uniques, identiques partout, et identifiants douteux refusés", () => {
  const ids = Object.keys(FAMILIES).flatMap((f) => Array.from({ length: 400 }, () => find(f)));
  assert.equal(new Set(ids.map((i) => JSON.stringify([branch(i).main, branch(i).twigs, branch(i).leaves, branch(i).tree]))).size, new Set(ids).size);
  assert.equal(new Set(ids.map((i) => branch(i).sub)).size, 9);
  for (const i of ids) { const b = branch(i), S = SUBS[b.sub as keyof typeof SUBS]; assert.equal(Object.keys(b.powers).length * 2, b.rare); assert.ok(Math.abs(b.dmg / b.cd / (S.dmg / S.cd) - 1) < 1e-9); assert.ok(!/NaN|undefined/.test(b.main + b.twigs)); }
  const raw = branch("lance-k3f9a"), cut = branch("lance-k3f9a-3"); assert.equal(cut.main, raw.main); assert.equal(cut.name, raw.name); assert.ok(Math.abs(cut.dmg / raw.dmg - 1.1) < 1e-9);
  for (const x of ["", "__proto__", "constructor", "arc-", "arc-ZZ", "arc-1234567", "arc-1-4", "arc-1-", "arc-1-2-3", "arc-1.5", "arc-1.0.1", "arc.", ".1", null, 3, {}]) assert.equal(branch(x), null);
});

test("donjon : chaque sous-groupe se bat à sa façon", () => {
  const fight = (stick: string, at: number[][]) => { const st = create({ players: [{ stick }], seed: 2 }), p = st.players[0]; st.walls = []; p.x = 160; p.y = 400; dummy(st, 0, 0); const f = st.foes[0]; st.foes = at.map(([x, y], i) => ({ ...f, id: 90 + i, x: 160 + x, y: 400 + y, cd: 99 })); run(st, 1.1); return st.foes.map((o: { hp: number }) => o.hp < 999); };
  assert.deepEqual(fight("epee", [[0, -140]]), [false]); assert.deepEqual(fight("lance", [[0, -140]]), [true]);
  assert.deepEqual(fight("arc", [[0, -100], [0, -150]]), [true, false]); assert.deepEqual(fight("arbalete", [[0, -100], [0, -150]]), [true, true]);
});

test("donjon : casser une branche brute garde sa rareté et donne une arme jouable", () => {
  for (let i = 0; i < 200; i++) {
    const raw = drop(1), m = /^b-([0-9a-z]+)--0-\.(\d)$/.exec(raw)!, seed = parseInt(m[1], 36), T = wild(seed); assert.ok(branch(raw).dmg > 0);
    for (const cut of [4 + (i % 8), T.nodes.length - 1]) { const b = branch(`${wildId(seed, [cut])}.${m[2]}`); assert.equal(b.rare, Number(m[2])); assert.ok(b.dmg > 0 && b.limbs.length); assert.ok(!/null|NaN/.test(JSON.stringify(b.limbs))); assert.ok(b.raw.limbs.some((l: { cut: boolean }) => l.cut)); }
    const P = T.nodes.map((o: { x: number; y: number }) => [o.x, o.y]); assert.ok(limbs(T, P, [], 1, 5).length); // le morceau qui tombe
  }
});

test("donjon : une branche donne la même arme sur tous les appareils", () => { // valeurs figées : si elles bougent, les armes déjà gagnées changent
  assert.deepEqual([7919, 15838, 23757, 31676, 39595, 47514].map((s) => { const b = branch(wildId(s, [7])); return `${b.sub} ${b.tree}`; }), ["lance Bouleau","hache Chêne","fronde Ébène","hache Olivier","hache Cerisier","epee Olivier"]);
});

test("donjon : la forme de la branche annonce son arme", () => {
  let arcs = 0, vague = 0; const uncut: Record<string, number> = {};
  for (let i = 1; i <= 600; i++) {
    const T = wild(i * 7919), twigs = T.nodes.map((_: unknown, k: number) => k).filter((k: number) => k > 11 && T.nodes[k].p <= 11), bare = read(T, twigs), first = read(T, []);
    assert.equal(bare.vague, false); // toute branche donne une arme une fois ses rameaux cassés
    if (T.style === "courbe") { assert.equal(bare.sub, "arc"); arcs++; } else assert.notEqual(bare.sub, "arc"); // un arc vient d'une belle courbe, et de rien d'autre
    if (first.vague) vague++; else uncut[first.sub] = (uncut[first.sub] ?? 0) + 1;
  }
  console.log(`branches entières : ${vague} trop touffues sur 600`, JSON.stringify(uncut)); assert.ok(arcs > 120 && Math.max(...Object.values(uncut)) < 200);
});

test("donjon : une branche sauvage devient l'arme que sa forme évoque", () => {
  const all: Record<string, number> = {}; let sum = 0, tries = 0;
  for (let s = 0; s < 150; s++) {
    const T = wild(s * 7919), n = T.nodes.length, got = new Set<string>(); assert.ok(n <= 36); // un segment = un caractère
    for (let a = 4; a < n; a++) for (let b = a; b < n; b += 1) for (const c of [0, 4 + ((a * 3 + b) % (n - 4))]) { got.add(read(T, c ? [a, b, c] : [a, b]).sub); tries++; }
    got.forEach((k) => (all[k] = (all[k] ?? 0) + 1)); sum += got.size;
  }
  console.log(`armes possibles par branche : ${(sum / 150).toFixed(1)}`, JSON.stringify(all), tries);
  assert.equal(Object.keys(all).length, 9); assert.ok(sum / 150 >= 4);
  for (let i = 0; i < 300; i++) { const s = i * 7919, T = wild(s), b = branch(wildId(s, [5 + (i % 6)], T.nodes.map((_: unknown, k: number) => k).slice(1), [2, 3])); assert.ok(b && b.dmg > 0 && b.cd > 0 && !/NaN|undefined|Infinity/.test(JSON.stringify([b.main, b.twigs, b.box, b.tip, b.raw, b.at]))); }
  const s = Array.from({ length: 200 }, (_, i) => i).find((i) => wild(i).knots.some((k: { n: number }) => k.n < 4))!, T = wild(s), k = T.knots.find((q: { n: number }) => q.n < 4)!;
  assert.ok(!(k.k in branch(wildId(s)).powers)); assert.ok(k.k in branch(wildId(s, [], [k.n])).powers); // caché sous l'écorce, puis découvert
  for (const x of ["b-", "b-1", "b-1-1-0-", "b-1-zz-0-", "b-1--0-1111", "b-1--0-z", "b-1--99999999-"]) assert.equal(branch(x), null);
});

test("donjon : chaque monstre a son effet, chaque bois le sien", () => {
  const face = (k: string, x: number, y: number, s: number, more: object = {}, stick = "arc") => { const st = create({ players: [{ stick, arbre: WAKE_WOOD } as never], seed: 4 }), p = st.players[0]; st.walls = []; st.zones = []; p.x = 160; p.y = 300; p.inv = 0; p.cd = 99; dummy(st, 160 + x, 300 + y); Object.assign(st.foes[0], { k, cd: 0, dmg: 8, r: FOES[k as keyof typeof FOES].r, n: 0, a: Math.PI / 2, act: "", dx: 0, dy: 0 }, more); st.waves = 0; let ev: { k: string; e?: string }[] = []; for (let i = 0; i < s * 60; i++) { p.cd = 99; step(st); ev = ev.concat(st.ev); st.ev = []; } return { st, p, ev, f: st.foes[0] }; };
  const did = (r: { ev: { k: string; e?: string }[] }, k: string) => r.ev.some((e) => e.k === k || e.e === k);
  assert.ok(did(face("scorpion", 0, -90, 3), "psn")); assert.ok(did(face("givreur", 0, -150, 3), "gel")); assert.ok(did(face("ronce", 0, -150, 2), "rac")); assert.ok(did(face("poulpe", 0, -150, 3), "flaque"));
  assert.ok(did(face("gonfleur", 0, -50, 2), "boom")); assert.ok(did(face("taupe", 0, -120, 3), "terre")); assert.ok(did(face("follet", 0, -150, 1), "tele"));
  const t = face("tourbillon", 0, -70, 1); assert.ok(t.p.y < 270); assert.ok(face("boule", 90, -90, 4).f.r > 14);
  const blow = (k: string, y: number, stick = "arc", more = {}) => { const st = create({ players: [{ stick }], seed: 2 }), p = st.players[0]; st.walls = []; p.x = 160; p.y = 300; dummy(st, 160, 300 + y); Object.assign(st.foes[0], { k, a: Math.PI / 2, cd: 9, ...more }); run(st, 0.8); return { lost: 999 - (st.foes[0]?.hp ?? 0), st }; };
  assert.ok(blow("cuirasse", -100).lost < 4); assert.ok(blow("cuirasse", -100, "arc", { a: -Math.PI / 2 }).lost > 10); // de face, de dos
  assert.ok(blow("oursin", -150, "arc", { cd: 0 }).st.shots.some((s: { by: number }) => s.by < 0)); assert.equal(blow("mere", -100, "arc", { hp: 1 }).st.foes.filter((f: { k: string }) => f.k === "graine").length, 2);
  const st = create({ seed: 2 }); st.walls = []; dummy(st, 40, 40); st.foes = [{ ...st.foes[0], k: "soigneur", cd: 0 }, { ...st.foes[0], id: 77, x: 80, hp: 500, k: "ronce", cd: 99 }]; st.players[0].cd = 99; step(st); assert.ok(st.foes[1].hp > 500);
  for (let w = 0; w < 4; w++) assert.equal(Object.values(FOES).filter((f) => (f as { world?: number }).world === w).length, w ? 3 : 2);
  const mo = blow("momie", -100, "arc", { hp: 1 }).st.foes[0]; assert.equal(mo.act, "tas"); assert.ok(mo.hp > 0); assert.ok(did(face("idole", 0, -150, 2), "rayon")); assert.ok(face("cracheuse", 0, -100, 1.4).p.psn > 0); assert.ok(face("oeuf", 100, -200, 7).st.foes.filter((f: { k: string }) => f.k === "larve").length === 3);
  const of = (tree: string) => { let i = 0; while (wild(i).tree !== tree) i++; return wildId(i); };
  const oak = (arbre: number) => create({ players: [{ stick: of("Chêne"), arbre } as never] }).players[0].max; assert.equal(oak(0), 100); assert.equal(oak(WAKE_WOOD), 120 + 2 * WAKE_WOOD); // le bois dort au début
  const pace = (stick: string) => { const s = create({ players: [{ stick, arbre: WAKE_WOOD } as never], seed: 2 }), y = s.players[0].y; step(s, [{ x: 0, y: -1 }] as never); return y - s.players[0].y; }; assert.ok(pace(of("Érable")) > pace(of("Pin")));
  const touch = (stick: string) => face("squelette", 0, -10, 0.1, { cd: 9 }, stick); assert.ok(touch(of("Olivier")).p.hp > touch(of("Pin")).p.hp); assert.ok(touch(of("Acacia")).f.hp < 999);
});

test("donjon : rareté sous l'écorce, greffe et arbre", () => {
  const ids = Array.from({ length: 4000 }, () => drop(0)), n = [0, 1, 2, 3, 4].map((r) => ids.filter((i) => branch(i).rare === r).length); assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] > 0 && !n[3] && !n[4]); assert.ok(Array.from({ length: 2000 }, () => branch(drop(1)).rare).includes(4)); // épiques et légendaires viennent plus loin
  assert.ok(Array.from({ length: 50 }, () => branch(drop(1, 2)).rare).every((r) => r > 1));
  for (let r = 0; r < 4; r++) { const a = branch(`epee-k3f.${r}`), b = branch(raised(a.id)); assert.equal(b.rare, r + 1); assert.ok(b.dmg > a.dmg); assert.equal(a.main, b.main); for (const k in a.powers) assert.ok(b.powers[k] >= a.powers[k]); }
  const p = (arbre: unknown) => create({ players: [{ stick: "arc-1.0", arbre } as never] }).players[0].max; const base = p(0); assert.equal(p(10), base + 20); assert.equal(p(200), base + 400); assert.equal(p("x"), base);
});

test("donjon : la sève fait monter de niveau, et l'arme s'éveille avec le héros", () => {
  assert.deepEqual(climb(9, 0), [9, 0]); assert.deepEqual(climb(treeCost(0) + treeCost(1) + 3, 0), [3, 2]); assert.ok(climb(1e6, 0)[1] > 200); // pas de maximum
  const id = "epee-k3f.4", sum = (o: object) => Object.values(o).reduce((a: number, b) => a + (b as number), 0); assert.equal(sum(awake(id, 0)), 0); WAKE.forEach((l, i) => { assert.equal(sum(awake(id, l - 1)), i); assert.equal(sum(awake(id, l)), i + 1); }); assert.deepEqual(awake(id, 99), branch(id).powers);
  assert.ok(tempo(0) > tempo(5)); assert.equal(tempo(14), 1); assert.equal(tempo(99), 1);
  const p = create({ players: [{ stick: id }] }).players[0], q = create({ players: [{ stick: id, arbre: 20 } as never] }).players[0]; for (let l = 1; l <= 20; l++) grow(p, l); assert.equal(p.max, q.max); assert.equal(p.hp, q.hp); assert.deepEqual(p.powers, q.powers); // monter en jouant ou avant de jouer : pareil
});

test("donjon : la greffe donne des niveaux entre armes du même type, sans maximum", () => {
  const l = ["arc-1.1", "arc-2.1", "epee-3.1", "arc-4.0", "arc-5.3"], out = greffe(l, "arc-1.1", ["arc-2.1", "arc-4.0"])!; assert.equal(out.id, "arc-1.1~3"); assert.deepEqual(out.bundle, ["arc-1.1~3", "epee-3.1", "arc-5.3"]); assert.equal(branch(out.id).lv, 2); assert.ok(branch(out.id).dmg > branch("arc-1.1").dmg);
  assert.equal(greffe(out.bundle, out.id, ["arc-5.3"])!.id, "arc-1.1~11"); assert.equal(worth("arc-1.1~11"), 13); assert.deepEqual(growth(3), [2, 0]);
  for (const bad of [["epee-3.1"], ["arc-1.1"], ["arc-2.1", "arc-2.1"], ["arc-9.1"], []]) assert.equal(greffe(l, "arc-1.1", bad), null); assert.equal(greffe(l, "arc-1.1", ["arc-2.1"], ["arc-2.1"] as never), null);
  assert.equal(branch("arc-1.1~15").rare, 2); assert.equal(branch("arc-1.4~900").rare, 4); assert.equal(raised("arc-1.1~15"), "arc-1.2~15"); for (const k of ["arc-1.1~0", "arc-1.1~x", "arc-1.1~3~3"]) assert.equal(branch(k), null);
  let last = 0; for (let p = 1; p < 400; p++) { const d = branch(`epee-k3f.0~${p}`).dmg; assert.ok(d >= last); last = d; }
});

test("donjon : il y a toujours quelque chose à découvrir jusqu'au bout du voyage", () => {
  const at = [...Object.values(POWERS), ...Object.values(RELIQUES)].map((o: any) => o.from ?? 0).concat(Object.values(RUNES).map((r) => r.at), Object.values(CHARMES).flatMap((c) => (c.gain[0] === "etape" ? [Number(c.gain[1]) + 1] : [])), Object.values(OUVRE)).filter((n) => n > 1).sort((a, b) => a - b);
  for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] <= 10, `${at[i - 1]} → ${at[i]}`); assert.ok(at.at(-1)! >= 195);
  const own = (level: number, far?: number) => create({ level, players: [{ stick: "arc", far } as never], seed: 3 }).players[0].sac; assert.ok(own(1).length >= 9); assert.ok(!own(1).includes("r-soleil")); assert.ok(own(1, 195).includes("r-soleil"));
});

const solo = (more: object = {}, opt: object = {}) => { const st = create({ players: [{ stick: "arc", ...more } as never], seed: 2, ...opt } as never); st.walls = []; st.zones = []; st.pots = []; return st; };

test("donjon : la ruée traverse les coups, va loin et se recharge", () => {
  const go = (d: boolean) => { const st = solo(), p = st.players[0], y = p.y; dummy(st, 20, 20); st.foes[0].born = 99; for (let i = 0; i < 12; i++) step(st, [{ x: 0, y: -1, d }] as never); return { p, far: y - p.y }; };
  assert.ok(go(true).far > go(false).far + 30); assert.ok(go(true).p.dashCd > 1);
  const st = solo(), p = st.players[0]; p.inv = 0; dummy(st, p.x, p.y - 20); Object.assign(st.foes[0], { dmg: 10, cd: 9 }); step(st, [{ x: 0, y: -1, d: true }] as never); assert.equal(p.hp, p.max);
});

test("donjon : charmes limités par les crans, inconnus refusés, bonus unis", () => {
  const of = (charmes: unknown, arbre = 0) => solo({ charmes, arbre }).players[0]; assert.equal(crans(0), 3); assert.equal(crans(99), 6);
  assert.deepEqual(of(["couronne", "coeur"]).charmes, ["couronne"]); assert.deepEqual(of(["coeur", "coeur", "__proto__", 4, null]).charmes, ["coeur"]); for (const x of [null, "coeur", {}, 3]) assert.deepEqual(of(x).charmes, []);
  assert.equal(of(["coeur"]).max, 125); assert.equal(of(["braise"]).powers.feu, 1); for (const k in CHARMES) { const c = CHARMES[k as "coeur"] as { give?: string; cost: number }; assert.ok(c.cost > 0 && c.cost < 4 && (!c.give || c.give in POWERS)); }
  for (const f of Object.values(FUSIONS)) assert.ok(f.of.every((k) => k in POWERS));
  const st = solo(), p = st.players[0]; p.powers = { feu: 1 } as never; st.phase = "pick"; st.picks = [{ of: ["floraison"], done: "" }] as never; assert.ok(pick(st, 0, "floraison")); assert.ok(st.ev.some((e: { k: string; f?: string }) => e.k === "fusion" && e.f === "brasier"));
  const two = solo({ charmes: ["graine"] }), q = two.players[0]; q.inv = 0; q.hp = 1; dummy(two, q.x, q.y); two.foes[0].dmg = 50; step(two); assert.ok(!q.down && q.hp > 1); // on se relève une fois
});

test("donjon : sanctuaire, jarres et Abîme", () => {
  const st = solo({}, { level: 5 }); st.waves = 0; st.foes = []; while (st.room < 4) { step(st, [bot(st, 0)] as never); if (st.phase === "fight") { st.foes = []; st.waves = 0; } if (st.phase === "pick") pick(st, 0, (st.picks as unknown as { of: string[] }[])[0].of[0]); }
  assert.equal(st.kind, "repos"); assert.ok(st.autel); for (let i = 0; i < 1200 && st.phase !== "pick"; i++) step(st, [bot(st, 0)] as never); assert.deepEqual((st.picks as unknown as { of: string[] }[])[0].of, Object.keys(AUTEL)); assert.ok(pick(st, 0, "a-force")); assert.ok(st.players[0].force > 1);
  const s2 = solo(), p = s2.players[0]; dummy(s2, 20, 20); s2.foes[0].born = 99; s2.pots = [{ id: 1, x: p.x, y: p.y }] as never; step(s2); assert.equal(s2.pots.length, 0); assert.ok(s2.ev.some((e: { k: string }) => e.k === "jarre"));
  const deep = play(1, ["epee-k3f.4"], 5, 420, 0, 59, { abime: true }) as { room: number; phase: string; world: number }; console.log(`Abîme : palier ${deep.room}`, deep.phase); assert.ok(deep.room > 5); assert.notEqual(deep.phase, "won");
});

test("donjon : un monstre rejoint le héros caché dans un couloir d'une case", () => {
  const st = create({ world: 3, seed: 2 }), p = st.players[0]; st.phase = "fight"; st.walls = [{ x: 32, y: 160, w: 32, h: 96 }]; st.zones = []; st.pots = []; p.x = 11; p.y = 212; dummy(st, 74, 214); const f = st.foes[0]; Object.assign(f, { k: "squelette", id: 1, born: 0, hp: 1e6, max: 1e6, cd: 1, act: "", actT: 0, ph: 1, n: 0, a: 0, hit: 0, dx: 0, dy: 0 }); p.hp = p.max = 1e6;
  let near = 999; for (let i = 0; i < 600; i++) { step(st, [{ x: 0, y: 0 }] as never); near = Math.min(near, Math.hypot(f.x - p.x, f.y - p.y)); } assert.ok(near < 26, `${near}`);
});

type St = ReturnType<typeof create>;
const until = (st: St, f: () => boolean, max = 12000) => { for (let i = 0; i < max && !f(); i++) { step(st, [bot(st, 0)] as never); if (st.phase === "fight") { st.foes = []; st.waves = 0; } if (st.phase === "pick" && !f()) pick(st, 0, st.altar === "pacte" ? "p-non" : st.altar === "marchand" ? "rien" : (st.picks as unknown as { of: string[] }[])[0].of[0]); } };
const offers = (st: St) => (st.picks as unknown as { of: string[] }[])[0].of;

test("donjon : la proposition s'affiche toute seule, on peut la refuser, et elle ouvre ce qu'elle dit", () => {
  const long = { world: STORY[2], level: 17 }, at = (seed: number) => { const st = solo({}, { ...long, seed }); until(st, () => st.altar === "chemin" && st.phase === "pick"); return st; }, seen = new Set<string>();
  for (let seed = 1; seed < 25; seed++) {
    const st = at(seed), of = offers(st); assert.ok(of.length === 3 && of[2] === "rien" && of.slice(0, 2).every((k) => k in PATHS && !(PATHS as Record<string, { off?: boolean }>)[k].off)); assert.equal(st.autel, null); assert.equal(st.room % 3, 0);
    const no = structuredClone(st); assert.ok(pick(no, 0, "rien")); step(no); step(no); assert.equal(no.phase, "exit");
    const k = of[seed % 2]; assert.ok(pick(st, 0, k)); step(st); step(st); assert.equal(st.phase, "pick"); if (k !== "inconnu") assert.equal(st.altar, k); seen.add(st.altar);
  }
  assert.ok(["marchand", "relique", "repos"].every((k) => seen.has(k)));
  for (const s of [{ level: 5 }, { level: 20 }, { world: STORY[1], level: 15 }]) for (let seed = 1; seed < 4; seed++) { const st = solo({}, { ...s, seed }), all = new Set<string>(); until(st, () => { if (st.phase === "pick") all.add(st.altar); return st.room >= 7 || st.phase === "won"; }, 9000); assert.ok(!all.has("chemin") && !all.has("pacte")); } // rien de tout ça dans les parties courtes
});

test("donjon : le marchand se paie avec la sève de la partie, jamais à crédit", () => {
  const st = solo({}, { world: STORY[1], level: 17 }), p = st.players[0], open = () => { step(st); step(st); }; Object.assign(st, { phase: "exit", offres: ["marchand"], stock: Object.keys(SHOP), due: 0 }); step(st); assert.equal(st.altar, "marchand");
  const item = "m-vie", cost = price(st, item); st.seve = 0; assert.equal(pick(st, 0, item), false); assert.equal(st.phase, "pick");
  st.seve = cost; assert.ok(pick(st, 0, item)); assert.equal(purse(st, p), 0); open(); assert.equal(st.altar, "marchand"); assert.ok(!offers(st).includes(item)); assert.ok(pick(st, 0, "rien")); open(); assert.equal(st.phase, "exit"); // un seul de chaque, et on repart quand on veut
});

test("donjon : les paris coûtent de la vie sans jamais tuer", () => {
  for (const k of Object.keys(BETS)) for (const seed of [1, 2, 3, 4]) { const st = solo({}, { level: 9, seed }), p = st.players[0]; Object.assign(st, { phase: "exit", offres: ["pari"], due: 0 }); step(st); assert.equal(st.altar, "pari"); const hp = (p.hp = 40), force = p.force; assert.ok(pick(st, 0, k)); assert.ok(p.hp >= 1 && !p.down); if (k === "b-os") assert.ok(p.force > force !== p.hp < hp); else assert.ok(p.hp < hp); if (k === "b-sang") assert.equal(st.due, 2); if (k === "b-union") assert.ok(Object.values(FUSIONS).some((f) => f.of.every((o) => o in p.powers))); }
});

test("donjon : chaque rune change le combat", () => {
  assert.ok(!isRune("__proto__") && !isRune(null)); assert.equal(solo({ rune: "zzz" }).players[0].rune, "");
  const at = (rune: string, s: number, foes: number[][], inp: object = {}, more: object = {}) => { const st = solo({ rune }), p = st.players[0]; p.x = 160; p.y = 400; dummy(st, 0, 0); const f = st.foes[0]; st.foes = foes.map(([x, y], i) => ({ ...f, id: 90 + i, k: "ronce", x: 160 + x, y: 400 + y, cd: 99 })); Object.assign(p, more); run(st, s, [inp]); return { st, p, lost: st.foes.reduce((a: number, o: { hp: number }) => a + 999 - o.hp, 0) }; };
  const far = [[0, -150]], up = { x: 1, y: 0 };
  assert.equal(at("", 1, far, up).lost, 0); assert.ok(at("marche", 1, far, up).lost > 0);
  assert.ok(at("patience", 1, far, {}, { since: 9 }).lost > 2 * at("", 1, far, {}, { since: 9 }).lost); assert.ok(at("meute", 1, far).lost > at("", 1, far).lost); assert.ok(at("echo", 1, far, {}, { echo: true }).lost > at("", 1, far).lost);
  assert.ok(at("sceau", 5, [[0, -150], [30, -165]]).lost > at("", 5, [[0, -150], [30, -165]]).lost); assert.ok(at("retour", 5, far).lost > at("", 5, far).lost);
  const dash = (rune: string, set: (st: St) => void = () => {}) => { const st = solo({ rune }), p = st.players[0]; p.x = 160; p.y = 400; p.cd = 99; dummy(st, 160, 330); st.foes[0].cd = 99; set(st); step(st, [{ x: 1, y: 0, d: true }] as never); for (let i = 0; i < 9; i++) step(st, [{ x: 1, y: 0 }] as never); return { st, p }; };
  assert.ok(dash("sillage").st.fires.length > 1); assert.equal(dash("").st.fires.length, 0); assert.ok(dash("ancre").st.foes[0].y > 360); assert.ok(dash("jumelle").p.dashCd < 0.1);
  const os = (st: St) => { st.shots = [{ id: 1, by: -1, k: "os", x: 190, y: 400, vx: -10, vy: 0, r: 5, dmg: 5, life: 5, bounce: 0, hit: [] }] as never; }; assert.ok(dash("renvoi", os).st.shots.every((s: { by: number }) => s.by === 0)); assert.ok(dash("", os).st.shots.every((s: { by: number }) => s.by < 0));
  const kill = (rune: string, more = {}) => { const st = solo({ rune }), p = st.players[0]; Object.assign(p, more); dummy(st, 160, 200); Object.assign(st.foes[0], { hp: -1, by: 0 }); st.foes.push({ ...st.foes[0], id: 5, x: 40, y: 40, hp: 99 }); step(st); return { st, p }; };
  assert.equal(kill("germe").st.fires.length, 1); assert.ok(kill("moisson", { reap: 9, hp: 50 }).p.hp > 50);
  assert.ok(Object.values(RUNES).every((r) => r.at % LEVELS === 0 || r.at % LEVELS === 15)); // toutes données par un chef
});

test("donjon : le défi du jour est le même pour tous et se termine toujours", () => {
  assert.deepEqual(epreuve(42), epreuve(42)); for (let d = 0; d < 60; d++) { const e = epreuve(d * 7919); assert.ok(branch(e.stick) && isRune(e.rune) && STORY.includes(e.world)); }
  const a = (pet: string) => create({ defi: true, players: [{ stick: "arc", pet } as never], seed: 9 }); assert.deepEqual(a("cat").foes, a("bunny").foes); assert.ok(a("cat").players[0].mute); // l'animal ne donne pas d'avantage
  const st = play(1, ["epee-k3f.2"], 5, 900, 0, 18, { defi: true }) as St; assert.equal(st.phase, "lost"); assert.ok(st.room > 3); assert.equal(st.found.length, 0);
});

test("donjon : score du défi rangé en un nombre, impossible refusé", () => {
  assert.deepEqual(unpackScore(packScore({ room: 12, kills: 345 })), { room: 12, kills: 345 }); assert.ok(packScore({ room: 3, kills: 0 }) > packScore({ room: 2, kills: 9999 }));
  assert.deepEqual(readScore({ room: 9, kills: 80 }, 120), { room: 9, kills: 80 }); assert.equal(readScore({ room: 90, kills: 80 }, 60), null);
  for (const b of [{}, { room: "9", kills: 1 }, { room: 9.5, kills: 1 }, { room: 9, kills: -1 }, { room: 9, kills: 1e6 }, { room: 0, kills: 0 }, { room: NaN, kills: 0 }]) assert.equal(readScore(b, 1e6), null); assert.equal(readScore({ room: 9, kills: 1 }, NaN), null);
});

test("donjon : les bâtons restent rares, et les légendaires pour la fin", () => {
  const share = (luck: number, r: number) => { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; let k = 0; for (let i = 0; i < 6000; i++) if (branch(drop(luck, 0, rnd)).rare >= r) k++; return k / 6000; };
  assert.equal(share(0.25, 3), 0); assert.equal(share(0.6, 4), 0); assert.ok(share(1, 4) > 0 && share(1, 4) < 0.03); assert.ok(share(1, 3) < 0.15);
  const l = Array.from({ length: 40 }, (_, s) => play(3, ["epee-3.1"], s, 600, 0, 12)); assert.ok(l.reduce((a, g) => a + g.found.length, 0) / 40 < 1);
});

test("donjon : le pacte vient après une salle parfaite, et coûte ce qu'il dit", () => {
  const go = (hit: boolean, seed = 2) => { const st = solo({}, { world: STORY[2], level: 17, seed }); st.room = 2; st.waves = 0; st.foes = []; if (hit) st.players[0].touched = 1; step(st); return st; };
  const all = Array.from({ length: 60 }, (_, i) => i + 1); assert.ok(all.every((s) => !go(true, s).offres.length)); const lucky = all.filter((s) => (go(false, s).offres as string[])[0] === "pacte"); assert.ok(lucky.length > 6 && lucky.length < 32); const st = go(false, lucky[0]); step(st); assert.equal(st.altar, "pacte"); assert.equal(st.phase, "pick");
  const of = (st.picks as unknown as { of: string[] }[])[0].of; assert.equal(of.length, 3); assert.equal(of[2], "p-non"); assert.ok(of.every((k) => k in PACTES)); assert.ok(pick(st, 0, "p-non")); assert.equal(st.players[0].max, 100);
  const take = (k: string) => { const g = solo(); g.phase = "pick"; g.altar = "pacte"; g.picks = [{ of: [k], done: "" }] as never; assert.ok(pick(g, 0, k)); return g.players[0] as unknown as { max: number; hp: number; force: number; frag: number; faim: number; powers: Record<string, number> }; };
  const l = take("p-lame"); assert.equal(l.max, 80); assert.equal(l.hp, 80); assert.ok(l.force > 1.29); assert.equal(take("p-fievre").powers.vitesse, 2); assert.equal(take("p-fievre").frag, 1.25); assert.equal(take("p-ombre").powers.second, 1); assert.equal(take("p-faim").faim, 1.6); assert.equal(Object.values(take("p-sang").powers).reduce((a, b) => a + b, 0), 2);
});

test("donjon : un chef change deux fois de façon et s'essouffle après chaque tour", () => {
  for (const world of STORY) { const st = create({ world, level: LEVELS, seed: 5, players: [{ stick: "arc", arbre: Math.max(54, grown(stage(world, LEVELS))) }] }); st.room = st.rooms - 1; st.foes = []; st.waves = 0; st.phase = "exit"; st.players[0].y = -30; const p = st.players[0], seen = new Set<string>(), moods = new Set<number>(); let marks = 0;
    for (let i = 0; i < 60 * 70; i++) { p.hp = p.max; p.cd = 9; st.due = 0; step(st, [{ x: Math.sin(i / 40), y: 0 }] as never); st.ev = []; const f = st.foes.find((o: { id: number; k: string }) => o.id && ["brute", "reine", "pretre", "roi"].includes(o.k)) as unknown as { act: string; hp: number; max: number; rage?: number } | undefined; if (!f) continue; if (i === 1500) f.hp = f.max * 0.6; if (i === 2800) f.hp = f.max * 0.3; seen.add(f.act); moods.add(f.rage ?? 0); marks = Math.max(marks, st.marks.length); for (const m of st.marks as { x: number }[]) assert.ok(m.x > 0 && m.x < W); }
    assert.ok(seen.has("souffle"), `monde ${world}`); assert.deepEqual([...moods].sort(), [0, 1, 2]); assert.ok(marks < 60);
  }
});

test("donjon : un piège du sol touche là où on le voit, aplati par la vue de biais", () => {
  const z = { x: 100, y: 100, r: 30 }; assert.ok(onGround(z, { x: 128, y: 100 })); assert.ok(onGround(z, { x: 100, y: 117 })); assert.ok(!onGround(z, { x: 100, y: 120 }));
});

test("donjon : les compétences de l'arbre", () => {
  const of = (voies: unknown, arbre = 60, more = {}, opt = {}) => solo({ voies, arbre, ...more }, opt).players[0], none = voiesOf(null), full = Object.fromEntries(Object.entries(SKILLS).map(([k, s]) => [k, Math.min(s.max, 5)]));
  assert.equal(of({ seve: 5, ecorce: 5 }).max, of({}).max + 50);
  assert.deepEqual(of({ seve: 5, ecorce: 5 }, 9).voies, none); assert.equal(of({ seve: 5, ecorce: 5 }, 9, { graines: 1 }).voies.ecorce, 5); // plus de points que de niveaux : refusé
  for (const x of [null, "x", 4, { seve: -3 }, { seve: 1.5 }, { seve: "9" }, { ecorce: 5 }, { racines: 12 }]) assert.deepEqual(of(x).voies, none);
  assert.equal(voiesOf({ seve: 4, ecorce: 1 }).ecorce, 0); assert.equal(voiesOf({ seve: 99 }).seve, 5); assert.deepEqual(voiesOf(full), full); // il faut finir la précédente
  for (const [k, s] of Object.entries(SKILLS)) { assert.ok(VOIES[s.voie as keyof typeof VOIES] && s.from.every((o) => SKILLS[o as keyof typeof SKILLS].voie === s.voie), k); for (let r = 1; r <= Math.min(s.max, 6); r++) assert.ok(s.say(r).length > 5 && (r < 2 || s.say(r) !== s.say(r - 1)), `${k} : chaque rang change quelque chose`); }
  assert.deepEqual(of(full, 60, {}, { defi: true }).voies, of({}, 18, {}, { defi: true }).voies); assert.ok(spentOn(DEFI_VOIES) <= DEFI_TREE); // au défi, tout le monde pareil
  assert.equal(solo({ arbre: 60, voies: { entaille: 5 } }).due, 0); assert.equal(solo({ arbre: 60, voies: { entaille: 5, depart: 2 } }).due, 2);
  const st = solo({ arbre: 60, voies: { coupantes: 5, doublon: 1 } }), p = st.players[0]; dummy(st, 20, 20); let c = 0; for (let i = 0; i < 40; i++) { const t = p.dashT; step(st, [{ x: 0, y: -1, d: true }] as never); if (p.dashT > t) c++; } assert.equal(c, 2); // deux ruées de suite, pas trois
  const two = solo({ arbre: 60, voies: { seve: 5, ecorce: 5, ronces: 5, repousse: 1 } }), q = two.players[0]; for (const dead of [false, true]) { q.inv = 0; q.hp = 1; dummy(two, q.x, q.y); two.foes[0].dmg = 500; step(two); assert.equal(q.down, dead); }
  const hit = (voies: object) => { const s = solo({ arbre: 60, voies }), h = s.players[0]; h.cd = 99; h.bite = 99; h.inv = 0; dummy(s, h.x, h.y); Object.assign(s.foes[0], { hp: 1e4, max: 1e4, dmg: 10 }); step(s); return [h.max - h.hp, 1e4 - s.foes[0].hp]; };
  const [a0] = hit({ seve: 5 }), [a1] = hit({ seve: 5, ecorce: 5 }), [, back] = hit({ seve: 5, ecorce: 5, ronces: 3 }); assert.ok(Math.abs(a1 / a0 - 0.85) < 0.01, `${a1 / a0}`); assert.ok(back > 0, "les ronces rendent les coups");
  const boom = (voies: object) => { const s = solo({ arbre: 60, voies }), h = s.players[0]; h.cd = 99; dummy(s, 60, 60); s.foes.push({ ...s.foes[0], id: 91, x: 80 }); s.foes.forEach((f: object) => Object.assign(f, { hp: 1e4, max: 1e4, cd: 99, by: 0 })); s.foes[0].hp = 0; step(s); return 1e4 - s.foes[0].hp; };
  assert.equal(boom({}), 0); assert.ok(boom({ entaille: 5, echardes: 5, eclats: 2 }) > 0, "un monstre vaincu éclate");
});

test("donjon : la maîtrise n'a pas de fin et chaque arme apprend son geste", () => {
  assert.deepEqual(mastery(0), [0, 0]); assert.deepEqual(mastery(lesson(0) + lesson(1) + 4), [2, 4]); assert.ok(mastery(1e6)[0] > 100); assert.deepEqual(Object.keys(GESTES), Object.keys(SUBS)); assert.equal(gesture(2), 0); assert.equal(gesture(3), 1); assert.ok(gesture(30) > gesture(12));
  for (const sub of Object.keys(SUBS)) {
    const dealt = (mait: number) => { const st = solo({ stick: sub, mait }), p = st.players[0]; dummy(st, p.x, p.y - 40); Object.assign(st.foes[0], { hp: 1e6, max: 1e6, cd: 1e9 }); st.foes.push({ ...st.foes[0], id: 77, x: p.x + 30, y: p.y - 60 }); let g = 0; for (let i = 0; i < 1100; i++) { step(st); g += st.ev.filter((e: { k: string }) => e.k === "geste").length; st.ev = []; st.foes.forEach((f: object, i: number) => Object.assign(f, { x: p.x + i * 30, y: p.y - 40 - i * 20 })); } return [2e6 - st.foes[0].hp - st.foes[1].hp, g]; };
    const [a, x] = dealt(2), [b, y] = dealt(3), [c, z] = dealt(12); assert.equal(x, 0); assert.ok(y > 1 && z > y, sub); assert.ok(b > a * 1.04 && c > b, `${sub} ${a} ${b} ${c}`);
  }
});

test("donjon : le porteur couvre les siens, le cavalier continue à pied, les jumeaux tombent ensemble", () => {
  const st = solo(), p = st.players[0]; dummy(st, p.x, 200); Object.assign(st.foes[0], { hp: 500, max: 500, cd: 99 }); const S = { ...st.foes[0], id: 900, k: "porteur", y: 300, a: Math.PI / 2, n: 0 }; st.foes.push(S); st.foes[0].k = "archer";
  run(st, 2); assert.ok(S.n > 1 && st.foes[0].hp === 500, "le bouclier arrête les tirs"); S.n = 9; S.hp = 0; run(st, 2); assert.ok(st.foes[0].hp < 500);
  const c = solo(); dummy(c, 60, 60); Object.assign(c.foes[0], { k: "cavalier", hp: 0, lot: 1 }); step(c); assert.equal(c.foes[0].k, "lancier");
  const j = solo(); j.waves = 0; dummy(j, 60, 60); const [a] = j.foes; Object.assign(a, { k: "jumeau", id: 901, tw: 902, lot: 1 }); const b = { ...a, id: 902, tw: 901, x: 200 }; j.foes.push(b); a.hp = 0; step(j); assert.equal(j.foes.length, 2); assert.equal(a.act, "tas"); run(j, 4.2); assert.equal(a.act === "tas", false); assert.ok(a.hp > 0, "il se relève"); a.hp = 0; step(j); b.hp = 0; step(j); assert.equal(j.phase, "exit"); assert.equal(j.ev.filter((e: { k: string }) => e.k === "die").length, 2);
});

test("donjon : le rival attend une fois par monde, et son duel n'arrête jamais la partie", () => {
  for (const w of STORY) for (let l = 1; l <= LEVELS; l++) assert.equal(plan(w, l).rival, l === 10 ? 4 : 0);
  const meet = (duel: number) => { const st = solo({ duel }, { level: 10 }); st.room = 3; st.foes = []; st.waves = 0; st.phase = "exit"; st.next = ""; st.players[0].y = -40; step(st); assert.equal(st.kind, "rival"); for (let i = 0; i < 400 && st.phase !== "fight"; i++) step(st); assert.equal(st.foes[0].k, "rival"); st.foes[0].born = 0; st.ev = []; return st; };
  assert.ok(meet(6).foes[0].max > meet(0).foes[0].max);
  const lose = meet(0), p = lose.players[0]; p.inv = 0; p.hp = 1; Object.assign(lose.foes[0], { x: p.x, y: p.y, act: "", cd: 9, esq: 1e9 }); step(lose); assert.equal(lose.phase, "exit"); assert.ok(!p.down && p.hp > 1); assert.ok(lose.ev.some((e: { k: string; ok?: number }) => e.k === "adieu" && e.ok === 0)); assert.equal(lose.found.length + lose.loot.length, 0);
  const win = meet(2); win.foes[0].hp = 0; step(win); assert.equal(win.phase, "exit"); assert.ok(win.loot.some((l: { k: string }) => l.k === "bois")); assert.ok(!win.ev.some((e: { k: string }) => e.k === "die"));
});

test("donjon : une pierre fendue s'ouvre sur une salle cachée, qui ne compte pas", () => {
  const seen = new Set();
  for (let seed = 1; seed < 40; seed++) {
    const st = solo({}, { seed }), p = st.players[0]; st.phase = "exit"; st.foes = []; st.waves = 0; st.room = 2; st.walls = [{ x: 64, y: 300, w: 64, h: 32, fente: 3 }] as never; Object.assign(p, { x: 96, y: 352 });
    for (let i = 0; i < 400 && !st.trou; i++) step(st, [{ x: 0, y: p.y > 330 ? -1 : 1, d: i % 20 === 0 }] as never); assert.ok(st.trou, "elle cède"); assert.equal(st.walls.length, 0);
    Object.assign(p, st.trou, { dashT: 0 }); step(st); assert.equal(st.room, 2.5); assert.equal(st.kind, "cache"); for (let i = 0; i < 400 && st.phase !== "exit"; i++) step(st); st.pots = []; Object.assign(p, { x: st.autel!.x, y: st.autel!.y }); step(st); seen.add(st.autel!.k); assert.ok(st.ev.some((e: { k: string }) => e.k === "tresor"));
    if (!st.due) { Object.assign(p, { x: W / 2, y: -40 }); step(st); assert.equal(st.room, 3); }
  }
  assert.equal(seen.size, 4);
});

test("le deck : ce qu'on propose en vient, une carte prise n'y revient que s'il est vide", () => {
  const deck = ["feu", "feu", "glace", "vol", "vitesse", "epines", "critique", "armure"], st: any = create({ players: [{ deck }], level: 1, seed: 3 }), p = st.players[0]; let taken = 0;
  assert.equal(p.jeu.length, 8);
  while (taken < 8) { st.due = 1; st.phase = "exit"; step(st, [{}]); assert.equal(st.phase, "pick"); const c = st.picks[0]; assert.ok(c.of.every((k: string) => deck.includes(k)) && new Set(c.of).size === c.of.length); if (taken < 6) assert.equal(p.jeu.length, 8 - taken); pick(st, 0, c.of[0]); taken++; step(st, [{}]); }
  assert.ok(Object.keys(p.powers).every((k) => deck.includes(k)));
});
test("un deck reçu du réseau n'est cru que s'il est permis, un niveau aussi", () => {
  for (const bad of [null, "feu", Array(12).fill("feu"), Array(13).fill("feu"), ["__proto__", ...FIRST.slice(1)], [...FIRST.slice(2), "dos", "dos"]]) assert.deepEqual(deckOf(bad), FIRST);
  assert.deepEqual(levelsOf({ feu: 4, glace: -2, vol: 1.5, reflet: 3, constructor: 9, armure: 1e6 }), { feu: 4, armure: 999 });
  assert.ok(boost("feu", 200) > 20 && boost("armure", 999) <= 1.5);
});
test("reflet double la carte suivante ; une carte au complet se renforce ; la ronce ne fait rien et s'en va", () => {
  const st: any = create({ players: [{}], level: 1, seed: 3 }), p = st.players[0], take = (k: string) => { p.jeu = [k, "feu", "glace"]; st.phase = "pick"; st.altar = ""; st.back = "exit"; st.picks = [{ of: [k], done: "" }]; pick(st, 0, k); };
  p.powers = {}; take("reflet"); take("rage"); assert.equal(p.powers.rage, 2); assert.ok(!p.powers.reflet);
  p.powers.rage = 3; take("rage"); assert.equal(p.powers.rage, 3); assert.equal(p.nv.rage, 3);
  p.joue = []; take("ronce"); assert.ok(!p.jeu.includes("ronce") && !p.joue.includes("ronce") && !p.powers.ronce);
});
test("le sécateur retire une carte, la main avide en glisse trois mauvaises", () => {
  const st: any = create({ players: [{}], level: 1, seed: 3 }), p = st.players[0]; p.tri = 1; st.due = 1; st.phase = "exit"; step(st, [{}]);
  assert.ok(st.picks[0].tri); const k = st.picks[0].of[0], many = p.jeu.filter((o: string) => o === k).length; pick(st, 0, k); assert.equal(p.jeu.filter((o: string) => o === k).length, many - 1); assert.equal(p.joue.length, 0);
  st.phase = "pick"; st.altar = "pacte"; st.back = "exit"; st.picks = [{ of: ["p-main"], done: "" }]; pick(st, 0, "p-main"); assert.equal(p.jeu.filter((o: string) => o === "ronce").length, 3); assert.equal(p.joue.length, 3);
});
test("le tirage : trois cartes différentes, une nouvelle tant qu'il en reste, et rien d'interdit à cette étape", () => {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, all = Object.keys(POWERS) as (keyof typeof POWERS)[];
  for (let i = 0; i < 300; i++) { const l = booster(3, ["feu"], rnd); assert.equal(new Set(l).size, 3); assert.notEqual(l[0], "feu"); assert.ok(l.every((k: any) => ((POWERS as any)[k].from ?? 0) <= 3)); }
  assert.equal(booster(300, all, rnd).length, 3);
  assert.ok(Object.values(FUSIONS).every((F) => F.of.every((k) => k in POWERS)));
});
test("le défi du jour donne le même deck à tous, sans niveaux", () => {
  const a: any = create({ players: [{ deck: FIRST, cartes: { feu: 50 } }], seed: 99, defi: true, abime: true }), b: any = create({ players: [{}], seed: 99, defi: true, abime: true });
  assert.deepEqual(a.players[0].jeu, b.players[0].jeu); assert.equal(a.players[0].jeu.length, 12); assert.deepEqual(a.players[0].cartes, {});
});

test("donjon : les reliques comptent les cartes prises, de gauche à droite", () => {
  const st = solo(), p = st.players[0], has = (rel: string[], pris: string[], powers = {}) => { p.rel = rel; p.pris = pris; p.compte = comptes(pris, powers); return Math.round(force(st, p) * 1000) / 1000; };
  assert.equal(has([], []), 1); assert.equal(has(["r-dents"], ["critique", "rage"]), 1.2); assert.equal(has(["r-dents"], ["feu"]), 1);
  assert.equal(has(["r-dents", "r-poing"], ["critique", "rage"]), 1.8); assert.equal(has(["r-poing", "r-dents"], ["critique", "rage"]), 1.7); // l'ordre compte
  assert.equal(has(["r-miroir", "r-poing"], []), 2.25); assert.equal(has(["r-miroir", "r-miroir", "r-poing"], []), 3.375); assert.equal(has(["r-poing", "r-miroir"], []), 1.5); // un miroir au bout ne copie rien
  assert.equal(has(["r-jumeaux"], ["feu", "feu", "glace"]), 1.15); assert.equal(has(["r-couleurs"], ["feu", "rage", "vol"]), 1.5); assert.equal(has(["r-noeud"], ["feu", "floraison"], { feu: 1, floraison: 1 }), 1.3); assert.equal(has(["r-nid"], ["ronce", "ronce"]), 1.9);
  p.hp = p.max * 0.2; assert.equal(has(["r-souffle"], []), 2); p.hp = p.max;
  for (const [k, R] of Object.entries(RELIQUES)) { const v = has([k], ["feu", "rage", "vol", "vol"]); assert.ok(Number.isFinite(v) && v >= 1, k); assert.equal(detail(st, p).length, 1); assert.ok(R.name && R.desc); }
});

test("donjon : gagner, remplacer et ranger ses reliques", () => {
  const st = solo({}, { level: 17 }), p = st.players[0], offer = () => { p.don = 1; st.phase = "exit"; st.picks = null; st.due = 0; st.autel = null; step(st); assert.equal(st.altar, "relique"); return st.picks[0]; };
  for (let i = 0; i < 5; i++) { const c = offer(); assert.equal(c.of.length, 4); assert.ok(c.of.slice(0, 3).every((k: string) => !p.rel.includes(k))); assert.ok(pick(st, 0, c.of[0])); assert.equal(p.rel.length, i + 1); step(st); assert.equal(st.phase, "exit"); }
  const c = offer(), fresh = c.of[1], old = p.rel[2]; assert.ok(pick(st, 0, fresh)); assert.equal(c.done, ""); assert.equal(c.of.length, 6); assert.ok(pick(st, 0, old)); assert.equal(p.rel.length, 5); assert.ok(p.rel.includes(fresh) && !p.rel.includes(old) && p.sac.includes(old));
  step(st); const l = [...p.rel].reverse(); assert.ok(ranger(st, 0, l)); assert.deepEqual(p.rel, l);
  for (const bad of [null, "x", [], l.slice(1), [...l.slice(1), l[1]], [...l.slice(1), "r-faux"]]) assert.equal(ranger(st, 0, bad as never), false);
  const q = offer(); assert.ok(pick(st, 0, "rien")); assert.equal(p.rel.length, 5); assert.ok(q.done);
  const first = solo({}, { level: 17, seed: 9 }); first.waves = 0; first.foes = []; step(first); assert.equal(first.players[0].don, 1); const early = solo({}, { level: 10 }); early.waves = 0; early.foes = []; step(early); assert.equal(early.players[0].don, 0);
  const a = create({ defi: true, seed: 5, players: [{}] }), b = create({ defi: true, seed: 5, players: [{ stick: "epee" }] }); assert.deepEqual(a.players[0].sac, b.players[0].sac);
});

test("donjon : prendre une carte réveille les reliques", () => {
  const st = solo(), p = st.players[0], take = (k: string) => { st.phase = "pick"; st.altar = ""; st.back = "exit"; st.picks = [{ of: [k], done: "" }]; pick(st, 0, k); };
  p.rel = ["r-coquille", "r-eponge", "r-dents"]; p.hp = 50; take("critique"); assert.equal(p.compte.frappe, 1); assert.equal(p.hp, 50 + p.max * 0.15); assert.ok(st.ev.some((e: { k: string }) => e.k === "score")); take("feu"); take("rage"); assert.equal(p.powers.rage, 2); take("glace"); take("vol"); assert.equal(p.powers.vol, 1); take("perce"); assert.equal(p.powers.perce, 2);
  p.rel = ["r-crochet"]; p.serie = 10; assert.equal(force(st, p), 1.2);
});

test("donjon : au tout début, ni carte ni choix ; puis les choses arrivent une par une", () => {
  const st: any = play(1, ["arc"], 3, 400, 0, 0, { deck: [] }); assert.notEqual(st.phase, "fight"); assert.equal(st.due, 0); assert.equal(st.xp, 0); assert.deepEqual(st.players[0].pris, []); assert.deepEqual(st.found, []);
  assert.deepEqual(deckOf([]), []); assert.equal(FIRST.length, 12); assert.equal(new Set(FIRST).size, 12); assert.equal(Math.max(...Object.keys(CADEAUX).map(Number)), OUVRE.elements - 1); // la douzième carte arrive quand le deck s'ouvre
  const few: any = play(2, ["arc"], 3, 400, 0, 0, { deck: CADEAUX[1] }); assert.ok(few.players[0].pris.length > 0 && few.players[0].pris.every((k: string) => CADEAUX[1].includes(k)));
  const at = Object.values(OUVRE); assert.ok(at.every((v, i) => !i || v >= at[i - 1]));
});

test("donjon : les niveaux s'allongent, et l'histoire recommence sans fin, plus dure", () => {
  let last = 0; for (let n = 1; n <= 400; n++) { const w = STORY[Math.floor((n - 1) / LEVELS) % STORY.length], l = ((n - 1) % LEVELS) + 1, t = Math.floor((n - 1) / (STORY.length * LEVELS)), P = plan(w, l, t); assert.equal(stage(w, l, t), n); assert.ok(P.rooms >= last && P.rooms <= 30); last = P.rooms; assert.ok(!P.repos.includes(P.mini) && !P.repos.includes(P.rooms) && P.mini < P.rooms); assert.ok(n === 1 || rang(n) > rang(n - 1)); }
  assert.equal(plan(0, 1).rooms, 4); assert.ok(plan(STORY[5], LEVELS).rooms > 20);
  const hp = (tour: number) => { const st: any = create({ tour, seed: 4 }); return st.foes.reduce((a: number, f: any) => a + f.max / FOES[f.k as keyof typeof FOES].hp, 0) / st.foes.length; }; assert.ok(hp(1) > hp(0) * 4 && hp(2) > hp(1));
});

test("donjon : chaque monstre a un type, une carte de l'élément qu'il craint fait plus mal", () => {
  for (const k in FOES) if (k !== "rival") for (const w of STORY) assert.ok(typeOf(w, k), k);
  for (const e in ELEMENTS) { assert.ok(ELEMENTS[e as "feu"].of.every((k) => k in POWERS)); assert.ok(STORY.some((w) => TYPES[WORLDS[w].type as "eau"].craint === e), `aucun monde ne craint ${e}`); }
  const hurt = (level: number, k: string, powers: Record<string, number>) => { const st: any = create({ level, seed: 2, players: [{ stick: "arc", deck: [] }] }), p = st.players[0]; st.foes = []; st.waves = 0; st.walls = []; st.pots = []; p.x = 160; p.y = 400; Object.assign(p.powers, powers); dummy(st, 160, 300); const f = st.foes[0]; f.k = k; const w: number[] = []; for (let i = 0; i < 240 && !w.length; i++) { f.hp = f.max = 1e6; f.x = 160; f.y = 300; f.cd = 9; f.act = ""; step(st, [{}]); for (const e of st.ev) if (e.k === "hit") w.push(e.n, e.w ?? 0); st.ev = []; } return w; };
  const [base] = hurt(20, "bolet", {}), [more, mark] = hurt(20, "bolet", { feu: 1 }), [less, sign] = hurt(20, "bolet", { venin: 1 }); assert.ok(more > base * 1.4 && mark === 1 && less < base * 0.8 && sign === -1); assert.equal(hurt(20, "bolet", { venin: 1, feu: 1 })[1], 1);
  assert.equal(hurt(3, "bolet", { feu: 1 })[1], 0); // pas encore ouvert
});

test("donjon : une carte dorée est moitié plus forte, très rare, et compte pour un seul exemplaire", () => {
  assert.equal(doree(["feu", "vol", "glace"], [], () => 0), "feu"); assert.equal(doree(["feu", "vol", "glace"], ["feu"], () => 0), "feu"); assert.equal(doree(["feu", "vol", "glace"], ["feu", "feu", "feu"], () => 0), "vol"); assert.equal(doree(["feu"], [], () => OR), ""); assert.deepEqual(doreesOf(["feu", "feu", "zzz", "__proto__", 3, "feu", "feu", "dos", "dos"]), ["feu", "feu", "feu", "dos"]); assert.deepEqual(doreesOf(null), []);
  for (const k of Object.keys(POWERS)) if (!(POWERS as Record<string, { flat?: boolean }>)[k].flat) for (const l of [0, 5, 40]) assert.ok(boost(k, l, 1) > boost(k, l)); assert.ok(boost("armure", 999, 1) <= 1.5); assert.equal(boost("feu", 0, 1), 1.5); assert.equal(boost("feu", 0, 0.5), 1.25);
  assert.deepEqual(create({ players: [{ stick: "arc", or: ["feu", "nul"] } as never], seed: 1 }).players[0].or, ["feu"]);
  const st: any = create({ players: [{ stick: "arc", deck: ["vigueur", "vigueur", "feu"], or: ["vigueur"] } as never], seed: 1 }), p = st.players[0], take = (k: string) => { const m = p.max; st.picks = [{ of: [k], done: "" }]; st.phase = "pick"; pick(st, 0, k); return p.max - m; };
  assert.ok(gilded(p, "vigueur") && !gilded(p, "feu")); assert.equal(take("vigueur"), 38); assert.ok(!gilded(p, "vigueur")); assert.equal(take("vigueur"), 25); assert.equal(p.pd.vigueur, 1); // une dorée sur deux : une seule compte moitié plus
});

test("donjon : le niveau et la dorure renforcent aussi Perce au tir et Rebond à la lame", () => {
  const through = (cartes: object) => { const st: any = create({ players: [{ stick: "arc", deck: [], cartes } as never], level: 1, seed: 2 }), p = st.players[0]; st.waves = 0; st.walls = []; st.zones = []; st.pots = []; dummy(st, 160, 300); const f = st.foes[0]; st.foes = [300, 220].map((y, i) => ({ ...f, id: 50 + i, x: 160, y, hp: 999, max: 999, cd: 99 })); p.powers = { perce: 1 }; p.x = 160; p.y = 400; p.cd = 0; step(st, [{}]); p.cd = 99; for (let i = 0; i < 90; i++) step(st, [{}]); return (999 - st.foes[1].hp) / (999 - st.foes[0].hp); };
  assert.ok(Math.abs(through({}) - 0.67) < 0.02, `${through({})}`); assert.ok(through({ perce: 10 }) > 0.8);
  const far = (cartes: object) => { const st: any = create({ players: [{ stick: "epee", deck: [], cartes } as never], level: 1, seed: 2 }), p = st.players[0]; st.waves = 0; st.walls = []; st.zones = []; st.pots = []; p.powers = { rebond: 3 }; p.x = 160; p.y = 400; for (let d = 40; d < 250; d += 2) { dummy(st, 160, 400 - d); Object.assign(st.foes[0], { hp: 999, max: 999, cd: 99, r: 10 }); p.cd = 0; p.since = 9; step(st, [{}]); if (st.foes[0].hp === 999) return d; } return 999; };
  assert.ok(far({ rebond: 10 }) > far({}));
});

test("donjon : un tir perd un tiers de sa force par monstre traversé, 30 % par rebond, et « Double attaque » ralentit les tirs", () => {
  const hits = (stick: string, powers: Record<string, number>, spots: number[][]) => { const st = solo({}, { players: [{ stick }], seed: 2 }), p = st.players[0]; st.walls = []; st.zones = []; st.pots = []; dummy(st, 160, 300); const f = st.foes[0]; st.foes = spots.map(([x, y], i) => ({ ...f, id: 50 + i, x, y, cd: 99 })); Object.assign(p.powers, powers); p.x = 160; p.y = 400; p.cd = 0; step(st); const s = st.shots[0], cd = p.cd; p.cd = 99; for (let i = 0; i < 90; i++) step(st); return { hp: st.foes.map((o: { hp: number }) => 999 - o.hp), s, cd }; };
  const row = hits("arbalete", {}, [[160, 320], [160, 280], [160, 240]]).hp; assert.ok(Math.abs(row[1] / row[0] - LOSS.pass) < 0.01 && Math.abs(row[2] / row[1] - LOSS.pass) < 0.01);
  const a = hits("arc", {}, [[160, 320]]), b = hits("arc", { double: 1 }, [[160, 320]]), c = hits("epee", {}, [[160, 365]]), d = hits("epee", { double: 1 }, [[160, 365]]); assert.ok(Math.abs(a.cd / b.cd - LOSS.double) < 0.01); assert.equal(c.cd, d.cd);
  const st = solo({}, { players: [{ stick: "fronde" }], seed: 2 }); st.walls = []; st.foes = []; st.waves = 9; st.shots = [{ id: 1, by: 0, k: "fronde", x: 160, y: 12, vx: 0, vy: -380, r: 5, dmg: 10, life: 2, bounce: 1, pass: 0, hit: [], boost: true, ret: false }] as never; for (let i = 0; i < 4; i++) step(st); assert.ok(Math.abs(st.shots[0].dmg - 10 * LOSS.bounce) < 0.01);
});
test("donjon : un niveau recommencé est identique, où que soit le héros ; et toutes ses salles se traversent", () => {
  const see = (seed: number, x: number, opt: object = {}) => { // la suite des salles et des vagues, en balayant les monstres
    const st: any = create({ players: [{ stick: "arc" }], seed, world: STORY[1], level: 17, ...opt } as never), out: unknown[] = []; let last = "";
    for (let i = 0; i < 20000 && st.room < 12 && st.phase !== "won"; i++) {
      const p = st.players[0]; p.hp = p.max; if (st.phase === "pick") pick(st, 0, st.altar === "pacte" ? "p-non" : st.picks[0].of.includes("rien") ? "rien" : st.picks[0].of[seed % st.picks[0].of.length]);
      if (st.phase === "exit") { p.x = 160; p.y = Math.min(p.y, 20); st.trou = null; } else if (st.phase === "fight") { p.x = x; const k = `${st.room}.${st.waves}`; if (k !== last) { last = k; out.push([k, st.walls.map((w: any) => [w.x, w.y, w.w, w.h]), st.zones, st.pots.length, st.foes.map((f: any) => [f.k, f.el])]); } st.foes = []; }
      step(st, [{ x: 0, y: st.phase === "exit" ? -1 : 0 }] as never); st.ev = [];
    } return out; };
  const a = see(1, 40); assert.ok(a.length > 12); assert.deepEqual(a, see(2, 280)); assert.notDeepEqual(a, see(1, 40, { level: 18 })); assert.notDeepEqual(see(1, 40, { abime: true }), see(2, 40, { abime: true }));
  const walls = new Set(a.map((o: any) => JSON.stringify(o[1])).filter((w) => w !== "[]")), rooms = new Set(a.map((o: any) => o[0].split(".")[0])); assert.ok(walls.size >= rooms.size - 4); // pas deux fois le même plan
  const seen = new Set<string>(); for (let level = 1; level < 21; level++) { const st: any = create({ players: [{ stick: "arc" }], world: STORY[2], level }); for (let r = 0; r < 14 && st.phase !== "won"; r++) { st.phase = "exit"; st.foes = []; st.waves = 0; st.offres = []; st.due = 0; st.trou = null; st.players[0].don = 0; st.players[0].x = 160; st.players[0].y = -30; step(st, [{ x: 0, y: -1 }] as never); if (st.phase === "exit") continue;
    seen.add(JSON.stringify(st.walls)); const q = [[160, 516]], ok = new Set(["160,516"]); while (q.length) { const [x, y] = q.pop()!; for (const [u, v] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) { const X = x + u, Y = y + v, k = `${X},${Y}`; if (X < 12 || X > 308 || Y < 12 || Y > 564 || ok.has(k) || st.walls.some((w: any) => X > w.x - 11 && X < w.x + w.w + 11 && Y > w.y - 11 && Y < w.y + w.h + 11)) continue; ok.add(k); q.push([X, Y]); } } assert.ok(ok.has("160,20"), JSON.stringify(st.walls)); } }
  assert.ok(seen.size > 35);
});
test("donjon : un coup d'arme dit quelle arme et dans quel sens ; la hache arrête net, sauf un chef", () => {
  const blow = (stick: string, k = "squelette") => { const st: any = solo({}, { players: [{ stick }], seed: 2 }), p = st.players[0]; p.x = 160; p.y = 300; dummy(st, 160, 262); Object.assign(st.foes[0], { k, hp: 9999, max: 9999, cd: 99 }); let ev: any; for (let i = 0; i < 200 && !ev; i++) { step(st, [{ x: 0, y: 0 }] as never); ev = st.ev.find((e: any) => e.k === "hit"); st.ev = []; } return { ev, f: st.foes[0] }; };
  for (const s of ["arc", "epee", "dague", "hache", "lance", "fronde", "arbalete", "sceptre", "baguette"]) { const { ev, f } = blow(s); assert.equal(ev.s, s); assert.equal(ev.id, f.id); assert.ok(Math.abs(ev.a + Math.PI / 2) < 0.4); assert.equal(f.cale > 0, s === "hache"); }
  assert.ok(!blow("hache", "brute").f.cale);
});
