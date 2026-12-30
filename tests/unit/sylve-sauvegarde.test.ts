import assert from "node:assert/strict";
import { test } from "node:test";
import { choose, farther } from "../../public/donjon/sauvegarde.js";
import { loadSave, openSaves, readSave, storeSave } from "../../src/modules/challenges/sylve-sauvegarde.ts";

test("à l'ouverture, on garde la bonne partie", () => {
  const moi = { id: "a", rev: 3, sale: false }, loin = { etape: "30" }, pres = { etape: "9" };
  assert.equal(choose({ ...moi, rev: 0 }, {}, null), "rien");
  assert.equal(choose(moi, pres, null), "envoyer", "serveur vidé : le téléphone le remplit");
  assert.equal(choose({ ...moi, rev: 0 }, {}, { rev: 5, par: "b", data: loin }), "prendre", "téléphone neuf");
  assert.equal(choose(moi, loin, { rev: 5, par: "b", data: pres }), "prendre", "rien joué ici depuis : la plus récente");
  assert.equal(choose({ ...moi, sale: true }, loin, { rev: 5, par: "b", data: pres }), "envoyer");
  assert.equal(choose({ ...moi, sale: true }, pres, { rev: 5, par: "b", data: loin }), "prendre");
  assert.equal(choose({ ...moi, sale: true }, {}, { rev: 4, par: "a", data: loin }), "envoyer", "tout effacé ici : ça reste effacé");
  assert.ok(farther({ etape: "9", arbre: "3" }, { etape: "9", arbre: "10" })); assert.ok(!farther(pres, pres));
});

test("le serveur range les parties sans les mélanger ni écraser celle d'un autre appareil", () => {
  const db = openSaves(":memory:"), s = (rev: number, par: string, etape: string) => ({ rev, par, data: { etape } });
  assert.equal(loadSave(db, "u"), null);
  assert.equal(storeSave(db, "u", s(0, "a", "1"), 1e9), 1); assert.equal(storeSave(db, "u", s(1, "a", "2"), 1e9), 2);
  assert.equal(storeSave(db, "u", s(1, "a", "3"), 1e9), 3, "réponse perdue : le même appareil peut renvoyer");
  assert.equal(storeSave(db, "u", s(1, "b", "9"), 1e9), 0, "un autre appareil, en retard");
  assert.equal(loadSave(db, "u")!.data.etape, "3"); assert.equal(loadSave(db, "v"), null);
  for (let i = 0; i < 40; i++) storeSave(db, "u", s(3 + i, "b", "9"), 2e9 + i * 4e6);
  assert.equal((db.prepare("select count(*) n from passees").get() as { n: number }).n, 20);
  assert.equal(storeSave(db, "w", s(7, "a", "1")), 8, "fichier perdu : la numérotation reprend au-dessus");
});

test("une partie abîmée est refusée", () => {
  assert.ok(readSave({ rev: 0, par: "a1", data: { etape: "3" } }));
  for (const b of [null, 3, {}, { rev: -1, par: "a", data: {} }, { rev: 0, par: "A !", data: {} }, { rev: 0, par: "a", data: [] }, { rev: 0, par: "a", data: { etape: 3 } }, { rev: 0, par: "a", data: { __proto__x: "1" } }]) assert.equal(readSave(b), null);
});
