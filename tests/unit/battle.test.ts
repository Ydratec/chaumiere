// Lancer : node --test 'tests/unit/*.test.ts'
import assert from "node:assert/strict";
import test from "node:test";
import { buildBracket, DUEL_MS, entries, normalize, phaseOf, PROPOSAL_MS, resolve } from "../../src/modules/battle/engine.ts";

test("battle : les propositions identiques sont fusionnées", () => {
  assert.equal(normalize("La Fraise"), "fraise");
  assert.equal(normalize("fraises"), "fraise");
  assert.equal(normalize("  l'ANANAS !"), normalize("ananas"));
  assert.equal(normalize("Pâtes carbonara"), normalize("pates carbonaras"));
  assert.notEqual(normalize("pomme"), normalize("poire"));
  const e = entries([
    { user_id: "b", label: "fraises", key: "fraise", updated_at: "2026-12-10T16:05:00Z" },
    { user_id: "a", label: "La fraise", key: "fraise", updated_at: "2026-12-10T16:01:00Z" },
    { user_id: "c", label: "Mangue", key: "mangue", updated_at: "2026-12-10T16:02:00Z" },
  ]);
  assert.deepEqual(e, [{ key: "fraise", label: "La fraise", by: ["a", "b"] }, { key: "mangue", label: "Mangue", by: ["c"] }]);
});

test("battle : arbre complété sans que deux qualifiés d'office se rencontrent", () => {
  assert.deepEqual(buildBracket(["a"]), ["a"]);
  assert.deepEqual(buildBracket(["a", "b"]), ["a", "b"]);
  assert.deepEqual(buildBracket(["a", "b", "c"]), ["a", null, "b", "c"]);
  for (let n = 2; n <= 20; n++) {
    const br = buildBracket(Array.from({ length: n }, (_, i) => `k${i}`));
    for (let i = 0; i < br.length; i += 2) assert.ok(br[i] !== null || br[i + 1] !== null);
    assert.equal(br.filter(Boolean).length, n);
    // n entrées → n − 1 duels, un par jour
    assert.equal(resolve({ startsAt: 0, bracket: br, now: 0 }).duels.length, n - 1);
  }
});

test("battle : un duel par jour, votes puis pièces puis hasard", () => {
  const t0 = 1_000_000;
  const bracket = ["fraise", null, "mangue", "kiwi"]; // fraise qualifiée d'office ; duel 0 mangue/kiwi, duel 1 finale
  const at = (d: number) => t0 + PROPOSAL_MS + d * DUEL_MS + 1;

  let r = resolve({ startsAt: t0, bracket, now: at(0) });
  assert.equal(r.live?.index, 0);
  assert.equal(r.duels[1].a, "fraise");
  assert.equal(r.duels[1].b, undefined); // vainqueur pas encore connu
  assert.equal(r.duels[1].fromB, 0);
  assert.equal(r.duels[1].roundName, "Finale");
  assert.equal(r.duels[0].roundName, "Demi-finale");
  assert.equal(r.endsAt, t0 + PROPOSAL_MS + 2 * DUEL_MS);

  const votes = [
    { duel: 0, user_id: "a", key: "kiwi" }, { duel: 0, user_id: "b", key: "mangue" },
    { duel: 1, user_id: "a", key: "fraise" }, { duel: 1, user_id: "b", key: "fraise" },
  ];
  const stakes = [{ duel: 0, user_id: "c", key: "kiwi", coins: 100 }, { duel: 0, user_id: "d", key: "mangue", coins: 50 }];
  r = resolve({ startsAt: t0, bracket, votes, stakes, now: at(1) });
  assert.deepEqual([r.duels[0].winner, r.duels[0].by], ["kiwi", "coins"]); // égalité de voix : les pièces départagent
  assert.equal(r.duels[1].b, "kiwi");
  assert.equal(r.champion, undefined);

  r = resolve({ startsAt: t0, bracket, votes, stakes, now: at(2) });
  assert.equal(r.champion, "fraise");
  assert.equal(r.duels[1].by, "votes");

  // Égalité parfaite : tirage au sort, toujours le même pour une même battle.
  const luck = (seed: string) => resolve({ startsAt: t0, bracket: ["x", "y"], seed, now: at(1) }).duels[0];
  assert.equal(luck("b1").by, "luck");
  assert.equal(luck("b1").winner, luck("b1").winner);
});

test("battle : phases", () => {
  assert.equal(phaseOf(100, null, 50), "soon");
  assert.equal(phaseOf(100, null, 100), "proposals");
  assert.equal(phaseOf(100, null, 100 + PROPOSAL_MS), "duels");
  assert.equal(phaseOf(100, 100 + PROPOSAL_MS, 100 + PROPOSAL_MS), "done"); // personne n'a proposé
  assert.equal(resolve({ startsAt: 0, bracket: ["solo"], now: PROPOSAL_MS }).champion, "solo");
});
