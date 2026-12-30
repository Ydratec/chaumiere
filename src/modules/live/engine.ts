// Questions en direct : règles pures (testées dans tests/unit/live.test.ts). Mêmes formats que les questions de la
// Chaumière (questions/formats.ts), plus un curseur de 0 à 10 (scale), et avec deux libertés : un « tu préfères » a de 2 à 6 choix, et un classement peut
// porter sur une liste écrite par l'auteur au lieu des membres.
import { normalize } from "../battle/engine.ts";
import { candidates, choiceTally, duoTally, isKind, parseList, rankTally, validAnswer, type Ans, type Kind as QuestionKind } from "../questions/formats.ts";
import { tally } from "../questions/tally.ts";

export type Kind = QuestionKind | "scale";
export const SCALE = 10; // un curseur va de 0 à 10
const isLiveKind = (k: unknown): k is Kind => k === "scale" || isKind(k);
export type LiveQ = { kind: Kind; text: string; options?: string[]; answer?: string };
export type LiveMember = { id: string; name: string };
/** Une ligne de résultat : `key` désigne la réponse (sert à marquer la bonne), `ids` les personnes qu'elle montre. */
export type Row = { key: string; label?: string; ids?: string[]; voters: string[]; avg?: number | null };

export const MAX_QUESTIONS = 40;
export const SECONDS = [0, 15, 30, 60];
export const hasOptions = (kind: Kind) => kind === "choice" || kind === "rank";
export const maxOptions = (kind: Kind) => (kind === "rank" ? 8 : 6);

const line = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Questionnaire reçu du navigateur, remis au propre (un brouillon incomplet est accepté : voir questionError). */
export function cleanQuestions(raw: unknown): LiveQ[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_QUESTIONS).filter((q) => isLiveKind(q?.kind)).map((q) => {
    const kind = q.kind as Kind;
    const out: LiveQ = { kind, text: line(q.text, 200) };
    if (hasOptions(kind) && Array.isArray(q.options)) out.options = q.options.slice(0, maxOptions(kind)).map((o: unknown) => line(o, 60));
    if (kind === "choice" && typeof q.answer === "string" && validAnswer("choice", q.answer, [], out.options)) out.answer = q.answer;
    return out;
  });
}

/** Ce qui empêche de lancer cette question (null si elle est prête). */
export function questionError(q: LiveQ, members: number): string | null {
  if (q.text.length < 3) return "Écris la question.";
  if (q.kind === "choice" || (q.kind === "rank" && q.options)) {
    const o = q.options ?? [], min = q.kind === "rank" ? 3 : 2;
    if (o.length < min || o.some((x) => !x)) return `Remplis tous les choix (au moins ${min}).`;
    if (new Set(o.map((x) => x.toLowerCase())).size !== o.length) return "Deux choix sont identiques.";
  }
  if ((q.kind === "duo" || (q.kind === "rank" && !q.options)) && members < 3) return "Il faut au moins 3 membres pour ce format.";
  if (q.kind === "with" && members < 2) return "Il faut au moins 2 membres pour ce format.";
  return null;
}

/** Ce qu'on peut choisir ou classer : les membres, ou la liste de l'auteur (id = son numéro). */
export function pickable(q: LiveQ, members: LiveMember[], me: string): LiveMember[] {
  if (q.kind === "rank" && q.options) return q.options.map((name, i) => ({ id: String(i), name }));
  return q.kind === "scale" ? [] : candidates(members, q.kind, me);
}

export const validLive = (q: LiveQ, content: string, members: LiveMember[], me: string) =>
  q.kind === "scale" ? /^\d{1,2}$/.test(content) && Number(content) <= SCALE : content.length <= (q.kind === "open" ? 200 : 1000) && validAnswer(q.kind, content, pickable(q, members, me).map((m) => m.id), q.options);

/** Clé d'une réponse : deux réponses équivalentes ont la même (« La Fraise » = « fraises », duo A+B = B+A). */
export function keyOf(q: LiveQ, content: string) {
  if (q.kind === "open") return normalize(content) || content.trim().toLowerCase();
  if (q.kind === "duo") return JSON.stringify([...(parseList(content) ?? [])].sort());
  return content;
}

export function rowsOf(q: LiveQ, answers: Ans[], members: LiveMember[]): Row[] {
  switch (q.kind) {
    case "vote":
    case "with":
      return tally(answers, members).rows.filter((r) => r.voters.length).map((r) => ({ key: r.id, ids: [r.id], voters: r.voters }));
    case "choice":
      return choiceTally(answers, q.options?.length ?? 0).rows.map((r) => ({ key: String(r.i), label: q.options![r.i], voters: r.voters }));
    case "duo":
      return duoTally(answers).rows.map((r) => ({ key: JSON.stringify(r.pair), ids: r.pair, voters: r.voters }));
    case "scale": // une ligne par note donnée, de la plus haute à la plus basse
      return [...new Set(answers.map((a) => Number(a.content)))].sort((a, b) => b - a)
        .map((n) => ({ key: String(n), label: String(n), voters: answers.filter((a) => Number(a.content) === n).map((a) => a.user_id) }));
    case "rank":
      return rankTally(answers, pickable(q, members, "")).rows.map((r) => ({ key: r.id, ...(q.options ? { label: r.name } : { ids: [r.id] }), voters: [], avg: r.avg }));
    case "open": {
      const groups = new Map<string, Row>();
      for (const a of answers) {
        const key = keyOf(q, a.content), g = groups.get(key);
        if (g) g.voters.push(a.user_id);
        else groups.set(key, { key, label: a.content, voters: [a.user_id] });
      }
      return [...groups.values()].sort((a, b) => b.voters.length - a.voters.length);
    }
  }
}

/** Peut-on désigner une bonne réponse ? (pas pour un classement ni un curseur) */
export const markable = (q: LiveQ) => q.kind !== "rank" && q.kind !== "scale";

export type Played = { idx: number; q: LiveQ; answers: Ans[]; correct: string[] };
/** Un point par bonne réponse trouvée ; null tant qu'aucune bonne réponse n'est connue. Égalités : même rang. */
export function scoreboard(played: Played[], players: string[]) {
  const judged = played.filter((p) => p.correct.length);
  if (!judged.length) return null;
  const rows = players.map((id) => ({
    id, pts: judged.filter((p) => p.answers.some((a) => a.user_id === id && p.correct.includes(keyOf(p.q, a.content)))).length,
  })).sort((a, b) => b.pts - a.pts);
  return { total: judged.length, rows: rows.map((r) => ({ ...r, rank: rows.findIndex((x) => x.pts === r.pts) })) };
}
