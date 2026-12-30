// Questions en direct. GET ?id= : l'état de la partie ; POST { id, action } : join | answer | next | reveal | mark | end.
// Chaque réponse est l'état à jour, avec l'heure du serveur (`now`) pour caler le chrono de chaque téléphone.
import { adminDb } from "@/src/lib/db/server";
import { loadLive } from "@/src/modules/live/data";
import { markable, validLive, type LiveQ } from "@/src/modules/live/engine";
import { getRoomContext } from "@/src/modules/rooms/context";

export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => Response.json({ error }, { status });
const UUID = /^[0-9a-f-]{36}$/i;
type Params = { params: Promise<{ roomId: string }> };

export async function GET(req: Request, { params }: Params) {
  const ctx = await getRoomContext((await params).roomId);
  if (!ctx) return fail("Non autorisé.", 401);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const state = UUID.test(id) ? await loadLive(ctx, id) : null;
  return state ? Response.json(state) : fail("Partie introuvable.", 404);
}

export async function POST(req: Request, { params }: Params) {
  const ctx = await getRoomContext((await params).roomId);
  if (!ctx) return fail("Non autorisé.", 401);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const id = String(body?.id ?? "");
  const cur = UUID.test(id) ? await loadLive(ctx, id) : null;
  if (!body || !cur) return fail("Partie introuvable.", 404);
  const db = adminDb(), me = ctx.user.id, s = cur.session, idx = Number(body.idx);
  const one = () => db.from("live_questions").select("q").eq("session_id", id).eq("idx", idx).maybeSingle<{ q: LiveQ }>();

  if (body.action === "join") {
    await db.rpc("live_join", { s: id, u: me });
  } else if (body.action === "answer") {
    if (!cur.question || s.idx !== idx) return fail("Trop tard, la question est fermée.", 409);
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!validLive(cur.question, content, ctx.members.map((m) => ({ id: m.user_id, name: m.username })), me)) return fail("Réponse illisible.");
    const { data, error } = await db.rpc("live_answer", { s: id, u: me, i: idx, c: content });
    if (error) return fail("Réponse pas envoyée, réessaie.", 503);
    if (!data) return fail("Trop tard, la question est fermée.", 409);
  } else {
    if (s.host !== me) return fail("Seule la personne qui a lancé la partie peut faire ça.", 403);
    // Les filtres sur status et idx rendent un double appui sans effet.
    const from = (status: string) => db.from("live_sessions").update(patch).eq("id", id).eq("status", status).eq("idx", idx);
    let patch: Record<string, unknown> = {};
    switch (body.action) {
      case "next": {
        const i = s.status === "lobby" ? 0 : s.idx + 1;
        patch = i >= s.n
          ? { status: "done", closes_at: null }
          : { status: "question", idx: i, answered: [], closes_at: s.seconds ? new Date(Date.now() + (s.seconds + 1) * 1000).toISOString() : null };
        if (s.status === "lobby" || s.status === "results") await from(s.status);
        break;
      }
      case "reveal":
        patch = { status: "results" };
        await from("question");
        break;
      case "end": // dans le salon d'attente : on annule ; ensuite : on garde ce qui a été joué
        if (s.status === "lobby") {
          await db.from("live_sessions").delete().eq("id", id).eq("status", "lobby");
          return Response.json({ cancelled: true });
        }
        await db.from("live_sessions").update({ status: "done", closes_at: null }).eq("id", id);
        break;
      case "mark": {
        const { data } = await one();
        const key = typeof body.key === "string" ? body.key.slice(0, 1000) : "";
        const open = s.status === "done" || (s.status === "results" && s.idx === idx);
        if (!data || !key || !open || !markable(data.q)) return fail("Impossible ici.", 409);
        await db.rpc("live_mark", { s: id, i: idx, k: key });
        break;
      }
      default:
        return fail("Action inconnue.");
    }
  }
  const state = await loadLive(ctx, id);
  return state ? Response.json(state) : fail("Partie introuvable.", 404);
}
