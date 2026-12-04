#!/usr/bin/env node
// Copie locale complète d'Open Trivia DB (https://opentdb.com, licence CC BY-SA 4.0) pour le Géo Quiz.
// L'API ne propose pas de dump : on récupère chaque catégorie par paquets de 50 avec un jeton de session
// (jamais deux fois la même question), en respectant leur limite d'une requête toutes les 5 secondes.
// Durée : environ 10 minutes. Aucune dépendance (Node 18 ou plus).
//
//   node tools/quiz-data/opentdb-dump.mjs                 → écrit opentdb.json dans le dossier courant
//   node tools/quiz-data/opentdb-dump.mjs sortie.json     → autre nom de fichier
//   OPENTDB_URL=http://localhost:9000 node …              → autre serveur (tests)
import { writeFileSync } from "node:fs";

const BASE = process.env.OPENTDB_URL || "https://opentdb.com";
const OUT = process.argv[2] || "opentdb.json";
const PAUSE = Number(process.env.OPENTDB_PAUSE_MS ?? 5200); // leur limite : 1 requête / 5 s par adresse IP
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let last = 0;
async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const wait = last + PAUSE - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    try {
      const r = await fetch(BASE + path);
      if (r.status === 429) throw new Error("trop de requêtes (HTTP 429)");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      if (d.response_code === 5) throw new Error("trop de requêtes (code 5)");
      return d;
    } catch (e) {
      if (attempt >= 5) throw e;
      console.error(`  ${e.message}, nouvel essai dans ${attempt * 10} s`);
      await sleep(attempt * 10_000);
    }
  }
}
const dec = (s) => decodeURIComponent(s); // on demande les textes en encodage url3986 (pas d'entités HTML)

const { trivia_categories: cats } = await get("/api_category.php");
console.error(`${cats.length} catégories`);
const all = [];
for (const cat of cats) {
  const { category_question_count: c } = await get(`/api_count.php?category=${cat.id}`);
  const total = c.total_question_count;
  const { token } = await get("/api_token.php?command=request");
  let got = 0, amount = 50;
  while (got < total && amount > 0) {
    const d = await get(`/api.php?amount=${Math.min(amount, total - got)}&category=${cat.id}&token=${token}&encode=url3986`);
    if (d.response_code === 0) {
      for (const q of d.results) {
        all.push({
          category: dec(q.category), type: dec(q.type), difficulty: dec(q.difficulty),
          question: dec(q.question), correct_answer: dec(q.correct_answer), incorrect_answers: q.incorrect_answers.map(dec),
        });
      }
      got += d.results.length;
    } else if (d.response_code === 1) {
      amount = Math.floor(amount / 2); // pas assez de questions restantes pour ce paquet : on réduit
    } else if (d.response_code === 4) {
      break; // le jeton a tout rendu pour cette catégorie
    } else {
      throw new Error(`réponse inattendue (code ${d.response_code}) pour « ${cat.name} »`);
    }
  }
  console.error(`  ${cat.name} : ${got}/${total}`);
}
writeFileSync(OUT, JSON.stringify(all, null, 1));
console.error(`${all.length} questions écrites dans ${OUT}`);
