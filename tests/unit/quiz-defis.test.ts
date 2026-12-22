import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "../../public/quiz/culture.js";
import "../../public/quiz/defis.js";
import { mixGames } from "../../src/modules/quiz/match.ts";
import { QUIZ_GAMES } from "../../src/modules/quiz/scores.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const G = globalThis as any, Q = G.QuizCulture, X = G.QuizDefis;
const load = (f: string) => JSON.parse(readFileSync(new URL(`../../public/quiz/${f}.json`, import.meta.url), "utf8"));
const D = load("defis"), bank = load("culture");
const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const many = (k: string, f: (x: any) => void) => { for (const L of ["facile", "expert"]) for (let s = 0; s < 1500; s++) f(X.draw[k](D, L, rng(s))); };

test("défis : même graine, même question pour tous les joueurs", () => {
  for (const k of Object.keys(X.draw)) for (let s = 0; s < 50; s++) assert.deepEqual(X.draw[k](D, "facile", rng(s)), X.draw[k](D, "facile", rng(s)));
});
test("l'intrus : quatre membres d'un groupe et un seul d'un autre", () => many("intrus", (x) => {
  assert.equal(new Set([...x.four, x.ans]).size, 5);
  assert.ok(x.four.every((t: string) => x.A.x.includes(t)) && !x.A.x.includes(x.ans) && x.B.x.includes(x.ans));
}));
test("tri éclair : huit cartes, trois au moins de chaque côté, chacune du bon côté", () => many("tri", (x) => {
  assert.equal(new Set(x.cards.map((c: any) => c.t)).size, 8);
  for (const s of [0, 1]) assert.ok(x.cards.filter((c: any) => c.s === s).length >= 3);
  for (const c of x.cards) assert.ok([x.A, x.B][c.s].x.includes(c.t) && ![x.A, x.B][1 - c.s].x.includes(c.t));
}));
test("associer : cinq paires sans réponse en double", () => many("paires", (x) => {
  assert.equal(new Set(x.p.map((p: any) => p[0])).size, 5); assert.equal(new Set(x.p.map((p: any) => p[1])).size, 5);
}));
test("classement : cinq valeurs différentes, jamais déjà dans l'ordre", () => many("rang", (x) => {
  assert.equal(new Set(x.it.map((i: any) => i[1])).size, 5); assert.ok(X.sortedPairs(x.it) < 10);
}));
test("classement : chaque sujet peut sortir, dans les deux niveaux", () => {
  const seen = new Set<string>(); many("rang", (x) => seen.add(x.q)); assert.equal(seen.size, D.ranks.length);
});
test("rafale : chaque réponse est reconnue, et pas prise pour une autre", () => {
  for (const b of D.bursts) b.i.forEach((x: string[], i: number) => { for (const a of x) assert.equal(X.findIn(b.i, a, Q.match), i, `${b.q} : ${a}`); });
  const africa = D.bursts.find((b: any) => b.q.includes("pays d’Afrique")).i;
  assert.equal(X.sure(africa, "niger"), -1); // Nigeria est encore possible
  assert.equal(africa[X.sure(africa, "nigeria")][0], "Nigeria");
  assert.equal(africa[X.findIn(africa, "Ethiopi", Q.match)][0], "Éthiopie");
  assert.equal(X.findIn(africa, "Espagne", Q.match), -1);
});
test("lettres mêlées et quitte ou double : assez de questions, mauvais choix tous différents de la réponse", () => {
  const words = bank.libre.map(X.wordOf).filter(Boolean); assert.ok(words.length >= 250, String(words.length));
  const bets = bank.libre.filter((x: any) => X.wrongs(x).length >= 3); assert.ok(bets.length >= 250, String(bets.length));
  for (const x of bets) for (const n of X.wrongs(x)) assert.equal(Q.match(n, x.a, x.no), false, `${n} / ${x.a[0]}`);
});
test("tous les nouveaux jeux sont connus du serveur et mélangeables avec les autres", () => {
  for (const g of X.GAMES) assert.ok(g.id in QUIZ_GAMES, g.id);
  const all = Object.keys(QUIZ_GAMES).filter((g) => g !== "daily"); assert.equal(mixGames(all.join("."))?.length, all.length);
});
