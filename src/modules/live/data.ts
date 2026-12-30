// Questions en direct : lecture côté serveur. Les réponses d'une question ne sortent qu'une fois la question fermée.
import { adminDb } from "@/src/lib/db/server";
import type { getRoomContext } from "@/src/modules/rooms/context";
import { scoreboard, type LiveQ, type Played } from "./engine";

export type Status = "lobby" | "question" | "results" | "done";
export type SessionRow = {
  id: string; room_id: string; host: string; title: string; n: number; seconds: number; status: Status; idx: number;
  closes_at: string | null; players: string[]; answered: string[]; rev: number; created_at: string;
};
export type SetRow = { id: string; title: string; seconds: number; questions: LiveQ[]; updated_at: string };
type Ctx = NonNullable<Awaited<ReturnType<typeof getRoomContext>>>;

export const LIVE_MS = 12 * 3600_000; // une partie jamais terminée n'est plus annoncée « en direct » au bout de 12 h
export const GRACE_MS = 1000; // réponses encore acceptées juste après le chrono (comme live_answer en SQL)
export const isLive = (s: Pick<SessionRow, "status" | "created_at">) => s.status !== "done" && Date.now() - Date.parse(s.created_at) < LIVE_MS;

/** Tout ce que le téléphone de `ctx.user` a le droit de savoir de la partie en ce moment. */
export async function loadLive(ctx: Ctx, id: string) {
  const db = adminDb();
  const get = () => db.from("live_sessions").select("*").eq("room_id", ctx.roomId).eq("id", id).maybeSingle<SessionRow>();
  let { data: s } = await get();
  if (!s) return null;
  // Chrono écoulé : le premier téléphone qui demande ferme la question pour tout le monde.
  if (s.status === "question" && s.closes_at && Date.now() > Date.parse(s.closes_at) + GRACE_MS) {
    await db.from("live_sessions").update({ status: "results" }).eq("id", id).eq("status", "question").eq("idx", s.idx);
    s = (await get()).data ?? s;
  }
  const upTo = s.status === "done" ? s.n - 1 : s.status === "results" ? s.idx : s.idx - 1; // dernière question dépouillée
  const [{ data: qs }, { data: as }] = s.status === "lobby" ? [{ data: [] }, { data: [] }] : await Promise.all([
    db.from("live_questions").select("idx, q, correct").eq("session_id", id).lte("idx", Math.max(upTo, s.status === "question" ? s.idx : 0)).order("idx")
      .returns<{ idx: number; q: LiveQ; correct: string[] }[]>(),
    db.from("live_answers").select("idx, user_id, content").eq("session_id", id).order("at")
      .returns<{ idx: number; user_id: string; content: string }[]>(),
  ]);
  const played: Played[] = (qs ?? []).filter((x) => x.idx <= upTo)
    .map((x) => ({ ...x, answers: (as ?? []).filter((a) => a.idx === x.idx).map(({ user_id, content }) => ({ user_id, content })) }))
    .filter((x) => s!.status !== "done" || x.answers.length > 0); // arrêtée avant la fin : pas les questions jamais posées
  return {
    now: Date.now(),
    session: s,
    question: s.status === "question" ? (qs ?? []).find((x) => x.idx === s!.idx)?.q ?? null : null,
    mine: (as ?? []).find((a) => a.idx === s!.idx && a.user_id === ctx.user.id)?.content ?? null,
    // pendant la partie, seulement la dernière question dépouillée ; à la fin, toutes
    played: s.status === "done" ? played : s.status === "results" ? played.slice(-1) : [],
    scores: scoreboard(played, s.players),
  };
}
export type LiveState = NonNullable<Awaited<ReturnType<typeof loadLive>>>;

/** Les dernières parties de la salle, la plus récente d'abord. */
export async function loadSessions(roomId: string, limit = 20) {
  const { data } = await adminDb().from("live_sessions").select("*").eq("room_id", roomId).order("created_at", { ascending: false }).limit(limit).returns<SessionRow[]>();
  return data ?? []; // migration 0042 pas encore passée : rien, le reste de l'app marche
}

export async function loadSets(roomId: string, owner: string) {
  const { data } = await adminDb().from("live_sets").select("id, title, seconds, questions, updated_at")
    .eq("room_id", roomId).eq("owner", owner).order("updated_at", { ascending: false }).returns<SetRow[]>();
  return data ?? [];
}
