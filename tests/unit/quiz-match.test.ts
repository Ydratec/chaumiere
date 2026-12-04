import assert from "node:assert/strict";
import { test } from "node:test";
import { aliveAt, allAnswered, ELIM_QUESTIONS, isWinner, mixGames, ranking, readAnswer, readNewMatch, streakOf, SURVIE_QUESTIONS, type MatchPlayer } from "../../src/modules/quiz/match.ts";

const p = (user_id: string, goods: (boolean | null)[], left = false): MatchPlayer => ({
  user_id, left, answers: goods.flatMap((g, i) => (g === null ? [] : [{ i, good: g, pts: g ? 10 : 0 }])),
});

test("quiz en ligne : création de partie vérifiée", () => {
  assert.deepEqual(readNewMatch({ mode: "duel", game: "flag", level: "expert", cat: "" }), { mode: "duel", rules: "points", game: "flag", level: "expert", cat: "", n: 7 });
  assert.equal(readNewMatch({ mode: "duel", rules: "elim", game: "flag", level: "facile" }), null); // pas d'élimination en duel
  assert.equal(readNewMatch({ mode: "party", game: "daily", level: "facile" }), null); // le défi du jour se joue seul
  assert.equal(readNewMatch({ mode: "party", game: "inconnu", level: "facile" }), null);
  assert.equal(readNewMatch({ mode: "party", rules: "elim", game: "world", level: "facile", cat: "ville" })?.rules, "elim");
});

test("quiz en ligne : réponses plafonnées", () => {
  assert.equal(readAnswer({ i: 2, good: true, pts: 18 }, 7)?.pts, 18);
  assert.equal(readAnswer({ i: 7, good: true, pts: 18 }, 7), null); // au-delà de la dernière question
  assert.equal(readAnswer({ i: 1, good: true, pts: 41 }, 7), null);
  assert.deepEqual(readAnswer({ i: 0, good: false, pts: 3, pt: [10, 20] }, 7)?.pt, [10, 20]);
});

test("quiz en ligne : élimination (personne ne sort si tous ratent)", () => {
  const players = [p("A", [true, true, false]), p("B", [true, false, null]), p("C", [false, false, true])];
  assert.deepEqual(aliveAt("elim", players, 0), ["A", "B", "C"]);
  assert.deepEqual(aliveAt("elim", players, 1), ["A", "B"]); // C rate la 1re
  assert.deepEqual(aliveAt("elim", players, 2), ["A"]); // B rate la 2e
  const allWrong = [p("A", [false]), p("B", [false])];
  assert.deepEqual(aliveAt("elim", allWrong, 1), ["A", "B"]);
  assert.deepEqual(aliveAt("points", players, 2), ["A", "B", "C"]);
});

test("quiz en ligne : la question se termine quand tous les joueurs en lice ont répondu", () => {
  const players = [p("A", [true, true]), p("B", [true, null]), p("C", [false, null])];
  assert.equal(allAnswered("points", players, 1), false); // B et C n'ont pas répondu
  assert.equal(allAnswered("elim", players, 1), false); // B est encore en lice
  assert.equal(allAnswered("elim", [p("A", [true, true]), p("C", [false, null])], 1), true); // C est éliminé
  assert.equal(allAnswered("points", [p("A", [true]), p("B", [null], true)], 0), true); // B a quitté
});

test("quiz en ligne : classement final", () => {
  const players = [p("A", [true, true, false]), p("B", [true, false, null]), p("C", [false, false, true])];
  assert.deepEqual(ranking("elim", players, 40).map((r) => [r.user, r.out]), [["A", null], ["B", 1], ["C", 0]]);
  assert.deepEqual(ranking("points", players, 7).map((r) => r.user), ["A", "B", "C"]); // 20, 10, 10 : B arrivé avant C
});

test("défi sur mesure : mélange de jeux et nombre de questions", () => {
  const m = readNewMatch({ mode: "party", game: "mix", cat: "flag.cap.world", level: "facile", n: 10 });
  assert.deepEqual(m, { mode: "party", rules: "points", game: "mix", level: "facile", cat: "flag.cap.world", n: 10 });
  assert.equal(readNewMatch({ mode: "duel", game: "mix", cat: "flag", level: "facile" }), null); // un seul jeu : pas un mélange
  assert.equal(readNewMatch({ mode: "duel", game: "mix", cat: "flag.flag", level: "facile" }), null); // doublon
  assert.equal(readNewMatch({ mode: "duel", game: "mix", cat: "flag.daily", level: "facile" }), null);
  assert.equal(readNewMatch({ mode: "duel", game: "mix", cat: "flag.inconnu", level: "facile" }), null);
  assert.equal(readNewMatch({ mode: "party", rules: "elim", game: "mix", cat: "geo.hdate", level: "expert", n: 5 })?.n, ELIM_QUESTIONS); // élimination : plafond fixe
  assert.equal(readNewMatch({ mode: "duel", game: "route", level: "facile", n: 99 })?.n, 5); // nombre refusé : celui du jeu
  assert.equal(readNewMatch({ mode: "duel", game: "geo", level: "facile", n: 15 })?.n, 15);
  assert.deepEqual(mixGames("geo.reveal.flag"), ["geo", "reveal", "flag"]);
});

test("quiz en ligne : survie (chacun jusqu'à sa première erreur, la plus longue série gagne)", () => {
  assert.equal(readNewMatch({ mode: "duel", rules: "survie", game: "flag", level: "facile" })?.n, SURVIE_QUESTIONS); // la survie se joue aussi en duel
  assert.equal(readNewMatch({ mode: "party", rules: "survie", game: "flag", level: "facile", n: 5 })?.rules, "survie");
  const players = [p("A", [true, true, false]), p("B", [true, false, null]), p("C", [false, null, null])];
  assert.deepEqual(players.map((x) => streakOf(x)), [2, 1, 0]);
  assert.deepEqual(aliveAt("survie", players, 1), ["A", "B"]);
  assert.deepEqual(aliveAt("survie", players, 3), []); // tous sortis : contrairement à l'élimination, personne n'est repêché
  assert.equal(allAnswered("survie", players, 1), true);
  const rank = ranking("survie", players, SURVIE_QUESTIONS);
  assert.deepEqual(rank.map((r) => [r.user, r.out]), [["A", 2], ["B", 1], ["C", 0]]);
  assert.equal(isWinner("survie", rank, "A"), true);
  assert.equal(isWinner("survie", rank, "B"), false);
  // même série : les deux gagnent (le classement les départage aux points)
  const tie = ranking("survie", [p("A", [true, false]), p("B", [true, false])], SURVIE_QUESTIONS);
  assert.equal(isWinner("survie", tie, "A") && isWinner("survie", tie, "B"), true);
  // personne n'a rien trouvé : pas de gagnant
  assert.equal(isWinner("survie", ranking("survie", [p("A", [false]), p("B", [false])], SURVIE_QUESTIONS), "A"), false);
});
