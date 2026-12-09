import Link from "next/link";
import type { BattleData } from "./data";

/** Autocollant de la battle sur l'accueil : la question, et ce qu'il y a à faire aujourd'hui. */
export function BattleTeaser({ roomId, userId, data }: { roomId: string; userId: string; data: BattleData }) {
  const { phase, live, entries } = data;
  const label = (k?: string) => entries.find((e) => e.key === k)?.label ?? "?";
  const proposed = data.proposals.some((p) => p.user_id === userId);
  const voted = data.votes.some((v) => v.user_id === userId);
  const todo = (phase === "proposals" && !proposed) || (phase === "duels" && !!live && !voted);
  const when = new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "numeric", timeZone: "Europe/Paris" }).format(data.startsAt);
  return (
    <Link href={`/r/${roomId}/battle`} className="sticker band-pink relative block rotate-[0.6deg] p-4 pb-6 transition active:scale-[0.98]">
      {todo && <span className="badge absolute -right-2 -top-2.5">1</span>}
      <span className="inline-block rounded-full bg-ink px-2.5 py-0.5 text-[13px] font-extrabold text-[#FFC6D3]">Battle</span>
      <span className="mt-2 block font-display text-xl font-bold leading-tight">{data.battle.question}</span>
      <span className="mt-2 block text-sm font-bold">
        {phase === "soon" && `Ça commence ${when}`}
        {phase === "proposals" && (proposed ? `${entries.length} proposition${entries.length > 1 ? "s" : ""} · on peut encore changer` : "Propose ta réponse")}
        {phase === "duels" && live && live.a && live.b && (
          <>{live.roundName} : {label(live.a)} <span className="text-zinc-500">vs</span> {label(live.b)}{voted ? "" : " · à toi de voter"}</>
        )}
      </span>
    </Link>
  );
}
