import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/src/components/icons";
import { createSet } from "@/src/modules/live/actions";
import { isLive, loadSessions, loadSets } from "@/src/modules/live/data";
import { LiveTeaser } from "@/src/modules/live/teaser";
import { getRoomContext } from "@/src/modules/rooms/context";

const day = (t: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(Date.parse(t));

export default async function LivePage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  const [sessions, sets] = await Promise.all([loadSessions(roomId), loadSets(roomId, ctx.user.id)]);
  const live = sessions.filter(isLive), past = sessions.filter((s) => !isLive(s) && s.status !== "lobby");
  const count = (n: number) => `${n} question${n > 1 ? "s" : ""}`;
  const row = "ticket flex items-center justify-between gap-3 px-5 py-3";
  const name = (id: string) => (id === ctx.user.id ? "toi" : (ctx.names[id] ?? "un ancien membre"));

  return (
    <>
      <Link href={`/r/${roomId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-500"><Icon name="back" size={16} /> Accueil</Link>
      <section>
        <h2 className="text-[1.9rem] font-bold leading-tight tracking-tight">Questions en direct</h2>
        <p className="mt-1.5 text-[15px] leading-snug text-zinc-600">Tout le monde répond en même temps, et le résultat s&apos;affiche dans la foulée. Pas besoin de bonne réponse : pour des pronos, on la désigne quand on la connaît.</p>
      </section>
      {live.map((s) => <LiveTeaser key={s.id} roomId={roomId} live={s} hostName={name(s.host)} />)}

      <section className="space-y-3">
        <h3 className="tape tape-lilac">Mes questionnaires</h3>
        {sets.map((s) => (
          <Link key={s.id} href={`/r/${roomId}/live/edit/${s.id}`} className={row}>
            <span className="min-w-0"><span className="block truncate font-display text-lg font-bold leading-tight">{s.title || "Sans titre"}</span><span className="text-xs font-semibold text-zinc-500">{count(s.questions.length)}</span></span>
            <Icon name="arrow" size={18} />
          </Link>
        ))}
        <form action={createSet}>
          <input type="hidden" name="room_id" value={roomId} />
          <button className="btn w-full">Créer un questionnaire</button>
        </form>
        <p className="text-xs text-zinc-500">Toi seul vois tes questionnaires avant de les lancer.</p>
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h3 className="tape tape-sky">Déjà joués</h3>
          {past.map((s) => (
            <Link key={s.id} href={`/r/${roomId}/live/${s.id}`} className={row}>
              <span className="min-w-0"><span className="block truncate font-display text-lg font-bold leading-tight">{s.title}</span><span className="text-xs font-semibold text-zinc-500">{day(s.created_at)}, lancé par {name(s.host)}</span></span>
              <Icon name="arrow" size={18} />
            </Link>
          ))}
        </section>
      )}
    </>
  );
}
