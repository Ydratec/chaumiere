import assert from "node:assert/strict";
import test from "node:test";
import { cleanQuestions, keyOf, questionError, rowsOf, scoreboard, validLive, type LiveQ } from "../../src/modules/live/engine.ts";

const members = ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase() }));
const ans = (o: Record<string, string>) => Object.entries(o).map(([user_id, content]) => ({ user_id, content }));

test("live : un questionnaire reçu est remis au propre", () => {
  assert.deepEqual(cleanQuestions("x"), []);
  assert.deepEqual(cleanQuestions([{ kind: "pirate", text: "non" }, null, { kind: "vote", text: "  Qui   ? ", options: ["a"], answer: "0" }]), [{ kind: "vote", text: "Qui ?" }]);
  const [q] = cleanQuestions([{ kind: "choice", text: "Ok", options: ["a", "b"], answer: "5" }]);
  assert.equal(q.answer, undefined); // bonne réponse hors des choix
  assert.equal(cleanQuestions(Array.from({ length: 99 }, () => ({ kind: "open", text: "?" }))).length, 40);
});

test("live : questions prêtes ou non", () => {
  assert.ok(questionError({ kind: "choice", text: "Alors ?", options: ["a", ""] }, 9));
  assert.ok(questionError({ kind: "choice", text: "Alors ?", options: ["a", "A"] }, 9));
  assert.equal(questionError({ kind: "choice", text: "Alors ?", options: ["a", "b", "c"] }, 9), null);
  assert.ok(questionError({ kind: "duo", text: "Quel duo ?" }, 2));
  assert.equal(questionError({ kind: "rank", text: "Classe", options: ["x", "y", "z"] }, 1), null);
});

test("live : réponses valables selon le format", () => {
  const rank: LiveQ = { kind: "rank", text: "Classe", options: ["x", "y", "z"] };
  assert.ok(validLive(rank, '["2","0","1"]', members, "a"));
  assert.ok(!validLive(rank, '["2","0"]', members, "a"));
  assert.ok(!validLive({ kind: "with", text: "Avec qui ?" }, "a", members, "a"));
  assert.ok(validLive({ kind: "vote", text: "Qui ?" }, "a", members, "a"));
  assert.ok(!validLive({ kind: "open", text: "Quoi ?" }, "x".repeat(201), members, "a"));
});

test("live : résultats, bonnes réponses et classement", () => {
  const open: LiveQ = { kind: "open", text: "Champion ?" }, duo: LiveQ = { kind: "duo", text: "Quel duo ?" };
  const oa = ans({ a: "La France", b: "france", c: "Brésil" }), da = ans({ a: '["b","a"]', b: '["a","b"]', c: '["b","c"]' });
  assert.deepEqual(rowsOf(open, oa, members).map((r) => [r.label, r.voters]), [["La France", ["a", "b"]], ["Brésil", ["c"]]]);
  assert.equal(rowsOf(duo, da, members)[0].key, keyOf(duo, '["b","a"]'));
  const played = [{ idx: 0, q: open, answers: oa, correct: ["france"] }, { idx: 1, q: duo, answers: da, correct: [] as string[] }];
  const s = scoreboard(played, ["c", "a", "b"])!;
  assert.equal(s.total, 1);
  assert.deepEqual(s.rows.map((r) => [r.id, r.pts, r.rank]), [["a", 1, 0], ["b", 1, 0], ["c", 0, 2]]);
  assert.equal(scoreboard(played.slice(1), ["a"]), null);
});

test("live : curseur de 0 à 10", () => {
  const q: LiveQ = { kind: "scale", text: "Content ?" };
  for (const [c, ok] of [["0", true], ["10", true], ["11", false], ["-1", false], ["2.5", false], ["", false]] as const) assert.equal(validLive(q, c, members, "a"), ok);
  assert.deepEqual(rowsOf(q, ans({ a: "3", b: "10", c: "3" }), members).map((r) => [r.key, r.voters]), [["10", ["b"]], ["3", ["a", "c"]]]);
  assert.equal(cleanQuestions([q]).length, 1);
});
