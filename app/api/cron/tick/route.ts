// Appelée toutes les 5 minutes par Supabase (pg_cron, voir supabase/setup/notifications_cron.sql) :
// envoie les notifications programmées (question du jour à l'heure de chaque salle, récoltes prêtes).
import { adminDb } from "@/src/lib/db/server";
import { ITEMS, isItem } from "@/src/modules/farm/catalog";
import { SERRE_OPEN } from "@/src/modules/farm/closed";
import { producedOf, type Tile } from "@/src/modules/farm/rules";
import { chapterOf } from "@/src/modules/farm/story";
import { activeEvents } from "@/src/modules/farm/story/events";
import { chapterDay, questOpensAt } from "@/src/modules/farm/story/state";
import { activeNews } from "@/src/modules/news/news";
import { notify, throttle } from "@/src/modules/notifications/push";
import { notifyHour, paris, questionDay } from "@/src/modules/questions/day";
import { loadBattle } from "@/src/modules/battle/data";


export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return new Response("Non autorisé", { status: 401 });
  // Serre fermée : plus de notifications de récolte ni d'histoire (leur code reste en dessous).
  const [farm, question, story, news, battle] = await Promise.all([SERRE_OPEN ? harvests() : 0, dailyQuestion(), SERRE_OPEN ? storyNews() : 0, newsPush(), battlePush()]);
  return Response.json({ farm, question, story, news, battle });
}

/** Récoltes et productions devenues prêtes depuis le dernier passage (une notification par serre). */
async function harvests() {
  const { data } = await adminDb()
    .from("farm_tiles").update({ notified: true })
    .eq("notified", false).not("item", "is", null).lte("ready_at", new Date().toISOString())
    .select("room_id, user_id, kind, item");
  const byFarm = new Map<string, { room: string; user: string; items: string[] }>();
  for (const t of data ?? []) {
    const k = `${t.room_id}:${t.user_id}`;
    const out = producedOf(t as unknown as Tile);
    if (!byFarm.has(k)) byFarm.set(k, { room: t.room_id, user: t.user_id, items: [] });
    if (out && isItem(out)) byFarm.get(k)!.items.push(ITEMS[out].name);
  }
  await Promise.all(
    [...byFarm.values()].map((f) =>
      notify([f.user], "farm", {
        title: "Ta serre",
        body: f.items.length > 1 ? `${f.items.length} productions sont prêtes.` : `${f.items[0] ?? "Une production"} : c'est prêt !`,
        url: `/r/${f.room}/farm`,
        tag: `farm-${f.room}`,
      }),
    ),
  );
  return byFarm.size;
}

/** Une fois par « jour de question » et par salle, à l'heure où la question change (9 h si c'est la nuit). */
async function dailyQuestion() {
  const now = new Date();
  const hour = paris(now).hour;
  const admin = adminDb();
  const { data: rooms } = await admin.from("rooms").select("id, name, question_hour");
  let sent = 0;
  for (const r of rooms ?? []) {
    if (notifyHour(r.question_hour) !== hour) continue;
    const { data: members } = await admin.from("room_members").select("user_id").eq("room_id", r.id);
    const day = questionDay(r.question_hour, now);
    const to = await throttle((members ?? []).map((m) => m.user_id), `question:${day}:${r.id}`); // une seule fois par jour
    await notify(to, "question", { title: r.name, body: "La question du jour vous attend.", url: `/r/${r.id}/question`, tag: `question-${r.id}` });
    sent += to.length;
  }
  return sent;
}

/** Nouvel acte de l'histoire ou début d'un événement : une seule notification par salle, en journée (dès 10 h). */
async function storyNews() {
  const now = new Date();
  const hour = paris(now).hour;
  if (hour < 10 || hour >= 22) return 0;
  const admin = adminDb();
  const { data: rooms } = await admin.from("rooms").select("id, chapter, chapter_started_at");
  let sent = 0;
  for (const r of rooms ?? []) {
    const ch = chapterOf(r.chapter);
    if (!ch) continue;
    const day = chapterDay(r.chapter_started_at, now.getTime());
    const act = ch.acts.filter((a) => a.day === day && ch.quests.some((q) => q.act === a.n)).at(0);
    const events = activeEvents(day).filter((e) => e.day === day);
    // Quêtes datées sorties depuis moins de 16 h (envoyées en journée, de 10 h à 22 h).
    const quests = ch.quests.filter((q) => {
      const at = questOpensAt(q, r.chapter_started_at);
      return at !== null && now.getTime() >= at && now.getTime() < at + 16 * 3_600_000;
    });
    if (!act && !events.length && !quests.length) continue;
    const { data: members } = await admin.from("room_members").select("user_id").eq("room_id", r.id);
    const everyone = (members ?? []).map((m) => m.user_id as string);
    if (act) {
      const to = await throttle(everyone, `act:${r.chapter}:${act.n}:${r.id}`);
      await notify(to, "farm", act.n === 1
        ? { title: ch.title, body: "L'histoire commence : un courrier de Mirabelle vous attend à la serre…", url: `/r/${r.id}/farm`, tag: `act-${r.id}` }
        : { title: `Épisode ${act.n} · ${act.title}`, body: "Un courrier de Mirabelle est arrivé à la serre…", url: `/r/${r.id}/farm`, tag: `act-${r.id}` });
      sent += to.length;
    }
    for (const q of quests) {
      const to = await throttle(everyone, `quest:${r.chapter}:${q.id}:${r.id}`);
      await notify(to, "farm", { title: `Nouvel épisode · ${q.title}`, body: "Une nouvelle scène t'attend dans ta serre…", url: `/r/${r.id}/farm`, tag: `quest-${q.id}` });
      sent += to.length;
    }
    for (const e of events) {
      const to = await throttle(everyone, `event:${r.chapter}:${e.id}:${r.id}`);
      await notify(to, "farm", { title: e.title, body: e.text, url: `/r/${r.id}/farm`, tag: `event-${e.id}` }, { level: "room", topic: "farm" });
      sent += to.length;
    }
  }
  return sent;
}

/** Annonces en cours (news.ts) : une seule notification par personne et par salle, en journée (10 h – 22 h). */
async function newsPush() {
  const now = new Date();
  const hour = paris(now).hour;
  const news = activeNews(now.getTime());
  if (!news.length || hour < 10 || hour >= 22) return 0;
  const { data: members } = await adminDb().from("room_members").select("room_id, user_id");
  let sent = 0;
  for (const n of news) {
    const seen = new Set<string>(); // une personne dans plusieurs salles : une seule notification
    for (const m of members ?? []) {
      if (seen.has(m.user_id)) continue;
      seen.add(m.user_id);
      const to = await throttle([m.user_id], `news:${n.id}`);
      if (!to.length) continue;
      await notify(to, "farm", { title: n.push.title, body: n.push.body, url: `/r/${m.room_id}/farm`, tag: `news-${n.id}` }, { level: "room", topic: "farm" });
      sent++;
    }
  }
  return sent;
}

/** Battle : une notification quand les propositions ouvrent, puis à chaque nouveau duel (une seule fois chacune, en journée). */
async function battlePush() {
  const hour = paris(new Date()).hour;
  if (hour < 9 || hour >= 22) return 0;
  const { data: rooms } = await adminDb().from("rooms").select("id");
  let sent = 0;
  for (const r of rooms ?? []) {
    const b = await loadBattle(r.id).catch(() => null);
    if (!b || b.phase === "soon" || b.phase === "done") continue;
    const label = (k?: string) => b.entries.find((e) => e.key === k)?.label ?? "?";
    const step = b.phase === "proposals" ? "p" : b.live?.index;
    if (step === undefined || (b.live && (!b.live.a || !b.live.b))) continue;
    const { data: members } = await adminDb().from("room_members").select("user_id").eq("room_id", r.id);
    const to = await throttle((members ?? []).map((m) => m.user_id as string), `battle:${b.battle.id}:${step}`);
    await notify(to, "question", b.live
      ? { title: `Battle · ${b.live.roundName}`, body: `${label(b.live.a)} contre ${label(b.live.b)} : à toi de voter !`, url: `/r/${r.id}/battle`, tag: `battle-${r.id}` }
      : { title: "Nouvelle battle !", body: `${b.battle.question} Tu as 2 jours pour proposer ta réponse.`, url: `/r/${r.id}/battle`, tag: `battle-${r.id}` });
    sent += to.length;
  }
  return sent;
}
