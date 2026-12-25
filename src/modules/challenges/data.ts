// Défi du jour côté serveur (pas une server action) : graine secrète, chargement des essais et du classement.
import { createHash } from "node:crypto";
import { adminDb } from "@/src/lib/db/server";
import { paris } from "@/src/modules/questions/day";
import type { Grid } from "../games/orapa";
import { loadUnlocks } from "@/src/modules/farm/data";
import { GAME_LOCKS } from "@/src/modules/farm/projects";
import { CODE_MAX, codeDone, secretCode, type CodeAttempt, type CodeEntry, type Peg } from "./code-daily";
import { MOT_MAX, answerAt, motDone, type MotAttempt, type MotEntry } from "./mot-daily";
import { SOLUTIONS } from "./mots";
import { dailyGrid, scoreOf, seeded, type DailyAttempt, type DailyEntry } from "./orapa-daily";
import { kindOf, occurrence, type ChallengeKind } from "./rotation";
import { dailyCompte, type Compte } from "./puzzles/compte";
import { dailyHashi, type Hashi } from "./puzzles/hashi";
import { dailyPicross, type Picross } from "./puzzles/picross";
import { dailyQueens, type Queens } from "./puzzles/queens";
import { dailyRush, type Rush } from "./puzzles/rush";

/** Jour du défi (Paris) : il change à minuit. */
export const challengeDay = (at = new Date()) => paris(at).date;
export const yesterdayOf = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** Graine de la grille : secrète (le poivre du serveur), propre à la salle et au jour. */
export function seedOf(roomId: string, day: string, kind = "orapa") {
  const h = createHash("sha256").update(`${process.env.AUTH_PEPPER ?? ""}:${kind}:${roomId}:${day}`).digest();
  return h.readInt32LE(0);
}
export const gridOf = (roomId: string, day: string): Grid => dailyGrid(seedOf(roomId, day));
/** Code secret du jour (jamais envoyé au navigateur avant la fin). */
export const codeOf = (roomId: string, day: string): Peg[] => secretCode(seeded(seedOf(roomId, day, "code")));
/** Mot du jour : la liste est mélangée une fois pour la salle, puis parcourue (pas de mot répété avant la fin de la liste). */
export const motOf = (roomId: string, day: string, orapa: boolean) => answerAt(SOLUTIONS, seeded(seedOf(roomId, "liste", "mot")), occurrence(day, orapa));

/** Le défi de ce jour pour la salle (Orapa n'entre dans la rotation que s'il est débloqué). */
export async function kindFor(roomId: string, day = challengeDay()) {
  const orapa = (await loadUnlocks(roomId)).includes(GAME_LOCKS.orapa);
  return { kind: kindOf(day, orapa), orapa };
}

type Row = { user_id: string; log: DailyEntry[]; misses: number; solved_at: string | null; score: number | null; reward: number | null };

/** Marqueur de la ligne telle qu'on l'a lue (son updated_at), ou null si elle n'existe pas encore. */
export type Stamp = string | null;

/**
 * Enregistre un essai seulement si la ligne n'a pas changé depuis sa lecture (verrou optimiste).
 * Renvoie false si un autre envoi est passé entre-temps : sans ça, des essais envoyés en même temps
 * partaient tous du même état, et un seul comptait (toutes les réponses testées pour le prix d'une).
 */
export async function writeAttempt(roomId: string, uid: string, day: string, kind: ChallengeKind, stamp: Stamp, values: Record<string, unknown>) {
  const admin = adminDb();
  const updated_at = new Date().toISOString();
  if (stamp === null) {
    // Première écriture : la clé primaire refuse un second envoi simultané.
    const { error } = await admin.from("daily_challenges").insert({ room_id: roomId, user_id: uid, day, kind, ...values, updated_at });
    return !error;
  }
  const { data } = await admin.from("daily_challenges").update({ ...values, updated_at })
    .eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", kind).eq("updated_at", stamp).select("kind");
  return !!data?.length;
}

export async function loadAttempt(roomId: string, uid: string, day = challengeDay()): Promise<DailyAttempt & { stamp: Stamp }> {
  const { data } = await adminDb().from("daily_challenges").select("log, misses, solved_at, updated_at")
    .eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", "orapa").maybeSingle();
  return { log: (data?.log as DailyEntry[]) ?? [], misses: data?.misses ?? 0, solved: !!data?.solved_at, stamp: data?.updated_at ?? null };
}

export type Ranking = { user: string; solved: boolean; failed: boolean; score: number; waves: number; misses: number; at: string | null }[];

/** Classement d'un jour : ceux qui ont trouvé (meilleur score, puis le plus tôt), puis ceux qui cherchent encore, puis les ratés. */
export async function ranking(roomId: string, day: string, kind: ChallengeKind = "orapa"): Promise<Ranking> {
  const { data } = await adminDb().from("daily_challenges").select("user_id, log, misses, solved_at, score, reward")
    .eq("room_id", roomId).eq("day", day).eq("kind", kind);
  const max = kind === "code" ? CODE_MAX : kind === "mot" ? MOT_MAX : Infinity;
  const rank = (r: { solved: boolean; failed: boolean }) => (r.solved ? 0 : r.failed ? 2 : 1);
  return ((data ?? []) as Row[])
    .map((r) => ({
      user: r.user_id, solved: !!r.solved_at, failed: !r.solved_at && r.log.length >= max,
      score: r.score ?? (kind === "orapa" ? scoreOf(r) : r.log.length), waves: r.log.length, misses: r.misses, at: r.solved_at,
    }))
    .sort((a, b) => rank(a) - rank(b) || (a.solved ? a.score - b.score || Date.parse(a.at!) - Date.parse(b.at!) : 0));
}

export type DailyView = {
  day: string;
  attempt: DailyAttempt & { score: number; reward: number | null };
  solution: Grid | null; // seulement une fois trouvée
  today: Ranking;
  yesterday: Ranking;
  yesterdayKind: ChallengeKind;
};

export async function loadDaily(roomId: string, uid: string): Promise<DailyView> {
  const day = challengeDay();
  const yesterdayKind = (await kindFor(roomId, yesterdayOf(day))).kind;
  const [attempt, today, yesterday, { data: mine }] = await Promise.all([
    loadAttempt(roomId, uid, day),
    ranking(roomId, day, "orapa"),
    ranking(roomId, yesterdayOf(day), yesterdayKind),
    adminDb().from("daily_challenges").select("reward").eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", "orapa").maybeSingle(),
  ]);
  return {
    day,
    attempt: { ...attempt, score: scoreOf(attempt), reward: mine?.reward ?? null },
    solution: attempt.solved ? gridOf(roomId, day) : null,
    today,
    yesterday: yesterday.filter((r) => r.solved),
    yesterdayKind,
  };
}


/** Code secret et Mot du jour : un essai par ligne du journal. */
export type SimpleAttempt<E> = { log: E[]; solved: boolean };
export type SimpleView<E> = {
  day: string;
  attempt: SimpleAttempt<E> & { done: boolean; reward: number | null };
  solution: string[] | string | null; // seulement une fois le défi fini
  today: Ranking;
  yesterday: Ranking;
  yesterdayKind: ChallengeKind;
};

export async function loadSimple<E>(roomId: string, uid: string, kind: "code" | "mot", day = challengeDay()): Promise<SimpleAttempt<E> & { stamp: Stamp }> {
  const { data } = await adminDb().from("daily_challenges").select("log, solved_at, updated_at")
    .eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", kind).maybeSingle();
  return { log: (data?.log as E[]) ?? [], solved: !!data?.solved_at, stamp: data?.updated_at ?? null };
}

export async function loadSimpleView(roomId: string, uid: string, kind: "code" | "mot", orapa: boolean): Promise<SimpleView<CodeEntry | MotEntry>> {
  const day = challengeDay(), yday = yesterdayOf(day), yesterdayKind = kindOf(yday, orapa);
  const [attempt, today, yesterday, { data: mine }] = await Promise.all([
    loadSimple<CodeEntry | MotEntry>(roomId, uid, kind, day),
    ranking(roomId, day, kind),
    ranking(roomId, yday, yesterdayKind),
    adminDb().from("daily_challenges").select("reward").eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", kind).maybeSingle(),
  ]);
  const done = kind === "code" ? codeDone(attempt as CodeAttempt) : motDone(attempt as MotAttempt);
  return {
    day,
    attempt: { ...attempt, done, reward: mine?.reward ?? null },
    solution: done ? (kind === "code" ? codeOf(roomId, day) : motOf(roomId, day, orapa)) : null,
    today,
    yesterday: yesterday.filter((r) => r.solved),
    yesterdayKind,
  };
}

// ---------- Jeux de réflexion (Picross, Embouteillage, Reines, Le compte est bon, Hashi) ----------

export type PuzzleKind = "picross" | "rush" | "queens" | "compte" | "hashi";
export const isPuzzle = (k: ChallengeKind): k is PuzzleKind => ["picross", "rush", "queens", "compte", "hashi"].includes(k);
export const TIMED: PuzzleKind[] = ["picross", "queens", "hashi"]; // score = temps (+1 min par vérification ratée)

export type PuzzleData =
  | { kind: "picross"; puzzle: Picross }
  | { kind: "rush"; puzzle: Rush; min: number }
  | { kind: "queens"; puzzle: Queens }
  | { kind: "compte"; puzzle: Compte }
  | { kind: "hashi"; puzzle: Hashi };

// Générer certaines grilles prend une à deux secondes : on garde celles du jour en mémoire.
const cache = new Map<string, PuzzleData>();
/** La grille du jour pour la salle (ce qui est envoyé au joueur : jamais la solution). */
export function puzzleFor(roomId: string, day: string, kind: PuzzleKind): PuzzleData {
  const key = `${kind}:${roomId}:${day}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rand = seeded(seedOf(roomId, day, kind));
  const data: PuzzleData =
    kind === "picross" ? { kind, puzzle: dailyPicross(rand).puzzle }
    : kind === "rush" ? (() => { const r = dailyRush(rand); return { kind, puzzle: r.puzzle, min: r.min }; })()
    : kind === "queens" ? { kind, puzzle: dailyQueens(rand).puzzle }
    : kind === "compte" ? { kind, puzzle: dailyCompte(rand) }
    : { kind, puzzle: dailyHashi(rand).puzzle };
  if (cache.size > 200) cache.clear();
  cache.set(key, data);
  return data;
}

type PuzzleRow = { log: { start?: string }[]; misses: number; solved_at: string | null; score: number | null; reward: number | null; updated_at: string };
/** stamp : marqueur de la ligne lue (voir writeAttempt). */
export type PuzzleAttempt = { startedAt: string; misses: number; solved: boolean; score: number | null; reward: number | null; stamp: Stamp };

/** L'essai du joueur ; le chronomètre part à la première ouverture du défi. */
export async function loadPuzzleAttempt(roomId: string, uid: string, kind: PuzzleKind, day = challengeDay(), start = false): Promise<PuzzleAttempt> {
  const admin = adminDb();
  const read = () => admin.from("daily_challenges").select("log, misses, solved_at, score, reward, updated_at")
    .eq("room_id", roomId).eq("user_id", uid).eq("day", day).eq("kind", kind).maybeSingle<PuzzleRow>();
  let row = (await read()).data;
  if (!row && start) {
    const startedAt = new Date().toISOString();
    await admin.from("daily_challenges").upsert({ room_id: roomId, user_id: uid, day, kind, log: [{ start: startedAt }], misses: 0 }, { ignoreDuplicates: true });
    // On relit la ligne (une seule fois par jour, à la première ouverture) : c'est elle qui fait foi, avec son marqueur.
    row = (await read()).data ?? { log: [{ start: startedAt }], misses: 0, solved_at: null, score: null, reward: null, updated_at: startedAt };
  }
  return {
    startedAt: row?.log?.[0]?.start ?? new Date().toISOString(),
    misses: row?.misses ?? 0, solved: !!row?.solved_at, score: row?.score ?? null, reward: row?.reward ?? null,
    stamp: row?.updated_at ?? null,
  };
}

export type PuzzleView = { day: string; data: PuzzleData; attempt: PuzzleAttempt; today: Ranking; yesterday: Ranking; yesterdayKind: ChallengeKind };

export async function loadPuzzleView(roomId: string, uid: string, kind: PuzzleKind, orapa: boolean): Promise<PuzzleView> {
  const day = challengeDay(), yday = yesterdayOf(day), yesterdayKind = kindOf(yday, orapa);
  const attempt = await loadPuzzleAttempt(roomId, uid, kind, day, true);
  const [today, yesterday] = await Promise.all([ranking(roomId, day, kind), ranking(roomId, yday, yesterdayKind)]);
  return { day, data: puzzleFor(roomId, day, kind), attempt, today, yesterday: yesterday.filter((r) => r.solved), yesterdayKind };
}
