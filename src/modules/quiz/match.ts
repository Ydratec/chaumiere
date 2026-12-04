// Quiz en ligne : règles des parties à plusieurs (duel, partie aux points, à élimination, survie).
// Survie : chacun joue jusqu’à sa première erreur, la partie dure tant qu’il reste quelqu’un ; la plus longue série gagne
// (à série égale, les points départagent). Jouable en duel, y compris « chacun son tour ».
// Module pur (sans base) : utilisé par l'API (app/api/quiz/[roomId]/match) et testé dans tests/unit/quiz-match.test.ts.
// Le jeu (public/quiz) fabrique les mêmes questions chez tous les joueurs à partir de la graine de la partie,
// et calcule l'horloge commune ; le serveur garde les réponses et note quand tout le monde a répondu.
import { QUIZ_GAMES } from "./scores.ts";

export type Mode = "duel" | "party";
export type Rules = "points" | "elim" | "survie";
export type Answer = { i: number; good: boolean; pts: number; pick?: string | null; pt?: [number, number] | null };
export type MatchPlayer = { user_id: string; answers: Answer[]; left: boolean };

export const ELIM_QUESTIONS = 40; // plafond de questions d'une partie à élimination
export const SURVIE_QUESTIONS = 60; // plafond d'une partie de survie (série record)
export const MAX_PLAYERS = 12;
export const COUNTDOWN_MS = 4000; // décompte avant la première question

/** Nombre de questions d'une partie aux points : 7 (5 pour l'itinéraire, plus long), comme en solo. */
export const pointsQuestions = (game: string) => (game === "route" ? 5 : 7);

/** Défi sur mesure : game = "mix", cat = les jeux mélangés, séparés par des points (ex. "flag.cap.world"). */
export const MIX = "mix";
/** Nombres de questions au choix pour une partie aux points (sinon, celui du jeu). */
export const QUESTION_COUNTS = [5, 7, 10, 15];

export type NewMatch = { mode: Mode; rules: Rules; game: string; level: "facile" | "expert"; cat: string; n: number };

/** Jeux d'un défi sur mesure (2 à 16, sans doublon, tous connus) ; null si invalide. */
export function mixGames(cat: string): string[] | null {
  if (!/^[a-z]{2,10}(\.[a-z]{2,10}){1,15}$/.test(cat)) return null;
  const ids = cat.split(".");
  if (new Set(ids).size !== ids.length || ids.some((g) => !(g in QUIZ_GAMES) || g === "daily")) return null;
  return ids;
}

/** Lit et vérifie une demande de création de partie ; null si invalide. */
export function readNewMatch(body: unknown): NewMatch | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const mode = b.mode === "duel" || b.mode === "party" ? b.mode : null;
  const rules: Rules = b.rules === "elim" ? "elim" : b.rules === "survie" ? "survie" : "points";
  const game = String(b.game ?? ""), level = b.level === "expert" ? "expert" : b.level === "facile" ? "facile" : null;
  if (!mode || !level) return null;
  if (mode === "duel" && rules === "elim") return null;
  let cat = "";
  if (game === MIX) {
    if (typeof b.cat !== "string" || !mixGames(b.cat)) return null;
    cat = b.cat;
  } else {
    if (!(game in QUIZ_GAMES) || game === "daily") return null;
    cat = typeof b.cat === "string" && /^[a-z]{0,20}$/.test(b.cat) ? b.cat : "";
  }
  const n = rules === "elim" ? ELIM_QUESTIONS : rules === "survie" ? SURVIE_QUESTIONS : QUESTION_COUNTS.includes(Number(b.n)) ? Number(b.n) : pointsQuestions(game);
  return { mode, rules, game, level, cat, n };
}

/** Lit une réponse envoyée par le jeu ; null si invalide. Les points sont plafonnés (20, ×2 à la dernière question). */
export function readAnswer(body: unknown, n: number): Answer | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const i = Number(b.i), pts = Number(b.pts);
  if (!Number.isInteger(i) || i < 0 || i >= n || !Number.isInteger(pts) || pts < 0 || pts > 40) return null;
  const pick = typeof b.pick === "string" ? b.pick.slice(0, 80) : null;
  const pt = Array.isArray(b.pt) && b.pt.length === 2 && b.pt.every((v) => typeof v === "number" && Number.isFinite(v)) ? [b.pt[0], b.pt[1]] as [number, number] : null;
  return { i, good: b.good === true, pts, pick, pt };
}

/**
 * Joueurs encore en lice au moment de la question `i` (avant d'y répondre).
 * Aux points : tous ceux qui n'ont pas quitté. À l'élimination : à chaque question, ceux qui ont raté (ou pas répondu)
 * sortent, sauf si tout le monde a raté (personne ne sort alors).
 */
export function aliveAt(rules: Rules, players: MatchPlayer[], i: number) {
  let alive = players.filter((p) => !p.left).map((p) => p.user_id);
  if (rules === "survie") return players.filter((p) => !p.left && streakOf(p, i) >= i).map((p) => p.user_id);
  if (rules !== "elim") return alive;
  for (let j = 0; j < i && alive.length > 1; j++) {
    const ok = alive.filter((u) => players.find((p) => p.user_id === u)?.answers.some((a) => a.i === j && a.good));
    if (ok.length) alive = ok;
  }
  return alive;
}

/** Série d'un joueur : bonnes réponses d'affilée depuis la première question (au plus `max`). */
export function streakOf(p: { answers: Answer[] }, max = Infinity) {
  let k = 0;
  while (k < max && p.answers.some((a) => a.i === k && a.good)) k++;
  return k;
}

/** Tous les joueurs en lice ont-ils répondu à la question `i` ? (La question se termine alors pour tout le monde.) */
export function allAnswered(rules: Rules, players: MatchPlayer[], i: number) {
  const alive = aliveAt(rules, players, i);
  return alive.length > 0 && alive.every((u) => players.find((p) => p.user_id === u)?.answers.some((a) => a.i === i));
}

/**
 * Classement final : aux points, par score ; à l'élimination, par question atteinte (le dernier en lice d'abord), puis score.
 * `out` = question à laquelle le joueur a été éliminé (null s'il est allé au bout).
 */
export function ranking(rules: Rules, players: MatchPlayer[], n: number) {
  const score = (p: MatchPlayer) => p.answers.reduce((t, a) => t + a.pts, 0);
  const out = new Map<string, number | null>(players.map((p) => [p.user_id, null]));
  if (rules === "survie") players.forEach((p) => { const k = streakOf(p, n); out.set(p.user_id, k >= n ? null : k); });
  if (rules === "elim") {
    for (let j = 0; j < n; j++) {
      const before = aliveAt(rules, players, j), after = aliveAt(rules, players, j + 1);
      before.filter((u) => !after.includes(u)).forEach((u) => out.set(u, j));
      if (after.length <= 1) break;
    }
  }
  return players
    .map((p) => ({ user: p.user_id, score: score(p), out: out.get(p.user_id) ?? null, left: p.left }))
    .sort((a, b) => (rules !== "points" ? (b.out ?? Infinity) - (a.out ?? Infinity) : 0) || b.score - a.score);
}

/** A-t-il gagné ? Élimination : le premier du classement ; survie : la plus longue série (ex aequo possibles) ;
 * aux points : le meilleur score (ex aequo possibles), s'il n'est pas nul. */
export function isWinner(rules: Rules, rank: ReturnType<typeof ranking>, user: string) {
  const top = rank[0], me = rank.find((x) => x.user === user);
  if (!top || !me) return false;
  if (rules === "elim") return top.user === user;
  if (rules === "survie") return (top.out ?? Infinity) > 0 && (me.out ?? Infinity) === (top.out ?? Infinity);
  return top.score > 0 && me.score === top.score;
}
