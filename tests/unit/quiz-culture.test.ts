import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "../../public/quiz/culture.js";

/** Même réponse écrite autrement (« Mario » et « Super Mario », « Jacques Brel » et « Brel »). */
const same = (x: Item, y: Item) => x.a.some((a) => y.a.some((b) => Q.norm(a) === Q.norm(b)));
type Item = { c: string; l: number; q?: string; a: string[]; no?: string[] };
const Q = (globalThis as unknown as { QuizCulture: {
  match(g: string, ok: string[], no?: string[]): boolean; norm(s: string): string; plan(n: number, room?: string): string[];
  theme(n: number): { t: string; c: string }; dayNum(k: string): number; dailyItem<T>(pool: T[], slot: string, n: number, room?: string): T; CATS: string[];
} }).QuizCulture;
const bank = JSON.parse(readFileSync(new URL("../../public/quiz/culture.json", import.meta.url), "utf8")) as Record<string, Item[]>;

test("réponse libre : accents, articles et petites fautes tolérés", () => {
  const ok: [string, string[]][] = [["dostoievsky", ["Fiodor Dostoïevski", "Dostoïevski"]], ["le minautore", ["Le Minotaure"]], ["femur", ["Le fémur"]], ["Gorbatchov", ["Gorbatchev"]],
    ["hiroglyphe", ["Les hiéroglyphes", "hiéroglyphe"]], ["tchaikowski", ["Tchaïkovski"]], ["coeur", ["Le cœur"]], ["nouvelle zelande", ["La Nouvelle-Zélande"]], ["Nietszche", ["Nietzsche"]], ["jean de lafontaine", ["Jean de La Fontaine"]]];
  for (const [g, a] of ok) assert.ok(Q.match(g, a), g);
});

test("réponse libre : une réponse proche mais fausse est refusée", () => {
  const ko: [string, string[], string[]?][] = [["Louis XV", ["Louis XIV"], ["Louis XV"]], ["Louis 15", ["Louis XIV", "Louis 14"], ["Louis XV"]], ["Manet", ["Monet"]], ["Mars", ["Mercure"]], ["Nagasaki", ["Hiroshima"]], ["", ["Mars"]], ["le", ["Le fer"]],
    ["Simone Weil", ["Simone Veil", "Veil"], ["Simone Weil"]], ["Napoléon 3", ["Napoléon"], ["Napoléon III"]], ["Obélix", ["Astérix"], ["Obélix"]]];
  for (const [g, a, no] of ko) assert.equal(Q.match(g, a, no), false, g);
});

test("banque : chaque réponse acceptée passe, chaque réponse refusée échoue, aucune autre réponse du thème n'est confondue", () => {
  for (const k of ["libre", "quisuis"]) for (const x of bank[k]) {
    for (const a of x.a) assert.ok(Q.match(a, x.a, x.no), `${a} refusé`);
    for (const a of x.no ?? []) assert.equal(Q.match(a, x.a, x.no), false, `${a} accepté`);
    for (const y of bank[k]) if (y !== x && y.c === x.c && !same(x, y)) assert.equal(Q.match(y.a[0], x.a, x.no), false, `${y.a[0]} accepté pour ${x.a[0]}`);
  }
});

test("banque : assez fournie, sans doublon, curseurs jouables", () => {
  assert.ok(Object.values(bank).reduce((t, l) => t + l.length, 0) >= 3400);
  for (const l of Object.values(bank)) assert.equal(new Set(l.map((x) => JSON.stringify([x.q, x.a, (x as { k?: string[] }).k]))).size, l.length);
  for (const x of bank.estim as unknown as { q: string; v: number; lo: number; hi: number; st: number }[]) {
    assert.ok(x.lo < x.v && x.v < x.hi && (x.v - x.lo) % x.st === 0, x.q);
    assert.ok(Math.abs(x.v - (x.lo + x.hi) / 2) / (x.hi - x.lo) > 0.06, `${x.q} : réponse au milieu`);
  }
});

test("défi du jour : un thème par jour, sept questions, un « Qui suis-je ? » pour finir", () => {
  const d = Q.dayNum("2026-12-15"); // un mardi
  assert.equal(Q.theme(d).t, "Sciences");
  assert.equal(new Set(Array.from({ length: 7 }, (_, i) => Q.theme(d + i).t)).size, 7);
  for (let n = d; n < d + 60; n++) {
    const p = Q.plan(n, "salle"), c = Q.theme(n).c;
    assert.equal(p.length, 7); assert.equal(new Set(p).size, 7); assert.match(p[6], /^quisuis:/);
    if (c !== "geo") assert.ok(p.filter((s) => s.endsWith(":" + c)).length >= 3);
    assert.deepEqual(p, Q.plan(n, "salle"));
  }
});

test("défi du jour : aucune question de culture générale reposée pendant dix semaines", () => {
  const d = Q.dayNum("2026-12-15"), seen = new Set<string>();
  for (let n = d; n < d + 70; n++) for (const s of Q.plan(n, "salle")) {
    const [k, c] = s.split(":"); if (!c) continue;
    const x = Q.dailyItem(bank[k].filter((i) => i.c === c), s, n, "salle"), id = k + JSON.stringify(x);
    assert.ok(!seen.has(id), `${id} reposée le jour ${n - d}`); seen.add(id);
  }
});
