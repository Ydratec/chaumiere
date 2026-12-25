// Défi du jour de Sylve. GET : mon essai et les classements d'aujourd'hui et d'hier.
// POST { t: "start" } : prend l'unique essai du jour et donne la graine (jamais avant : on pourrait s'entraîner dessus).
// POST { t: "score", day, room, kills, over } : où en est la partie ; le score ne peut que monter, et plus rien ne passe après la fin.
import { adminDb } from "@/src/lib/db/server";
import { challengeDay, seedOf, yesterdayOf } from "@/src/modules/challenges/data";
import { packScore, readScore, unpackScore } from "@/src/modules/challenges/sylve";
import { getRoomContext } from "@/src/modules/rooms/context";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ roomId: string }> };
type Row = { user_id: string; day: string; score: number | null };
const KIND = "sylve", no = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(_req: Request, { params }: Params) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) return no("Non autorisé", 401);
  const day = challengeDay();
  const { data, error } = await adminDb().from("daily_challenges").select("user_id, day, score")
    .eq("room_id", roomId).eq("kind", KIND).in("day", [day, yesterdayOf(day)]).order("score", { ascending: false }).returns<Row[]>();
  if (error) return no("Classement indisponible pour l'instant.", 503);
  const board = (d: string) => data.filter((r) => r.day === d).map((r) => ({ name: ctx.names[r.user_id] ?? "Ancien membre", me: r.user_id === ctx.user.id, ...unpackScore(r.score ?? 0) }));
  const today = board(day), mine = today.find((r) => r.me);
  return Response.json({ day, mine: mine && { room: mine.room, kills: mine.kills }, seed: mine ? seedOf(roomId, day, KIND) : undefined, board: today, before: board(yesterdayOf(day)) });
}

export async function POST(req: Request, { params }: Params) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) return no("Non autorisé", 401);
  const body = (await req.json().catch(() => null)) as { t?: unknown; day?: unknown; room?: unknown; kills?: unknown; over?: unknown } | null;
  const day = challengeDay(), admin = adminDb(), now = new Date(), key = { room_id: roomId, user_id: ctx.user.id, kind: KIND };
  if (body?.t === "start") {
    // La clé primaire refuse un second essai, même envoyé en même temps.
    const { error } = await admin.from("daily_challenges").insert({ ...key, day, log: [{ start: now.toISOString() }], score: packScore({ room: 1, kills: 0 }) });
    if (error) return error.code === "23505" ? no("Tu as déjà joué aujourd'hui.", 409) : no("Le défi ne répond pas. Réessaie.", 503);
    return Response.json({ day, seed: seedOf(roomId, day, KIND) });
  }
  if (body?.t !== "score" || (body.day !== day && body.day !== yesterdayOf(day))) return no("Ce défi est terminé.", 400); // hier : une partie commencée avant minuit
  const { data: row } = await admin.from("daily_challenges").select("log, solved_at").match({ ...key, day: body.day }).maybeSingle<{ log: { start?: string }[]; solved_at: string | null }>();
  if (!row || row.solved_at) return no("Ce défi est terminé.", 409);
  const score = readScore(body, (now.getTime() - Date.parse(row.log[0]?.start ?? "")) / 1000);
  if (!score) return no("Score refusé.", 400);
  const { error } = await admin.from("daily_challenges").update({ score: packScore(score), updated_at: now.toISOString(), ...(body.over === true && { solved_at: now.toISOString() }) })
    .match({ ...key, day: body.day }).is("solved_at", null).lte("score", packScore(score));
  return error ? no("Le défi ne répond pas. Réessaie.", 503) : Response.json({ ok: true });
}
