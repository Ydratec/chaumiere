import Link from "next/link";
import type { SessionRow } from "./data";

/** Autocollant de l'accueil : la partie en cours à rejoindre, sinon l'entrée vers les questions en direct. */
export function LiveTeaser({ roomId, live, hostName }: { roomId: string; live?: SessionRow; hostName: string }) {
  return (
    <Link href={live ? `/r/${roomId}/live/${live.id}` : `/r/${roomId}/live`} className={`sticker relative flex -rotate-[0.6deg] items-center gap-3 p-4 pb-6 transition active:scale-[0.98] ${live ? "band-sun" : "band-lilac"}`}>
      <span className="min-w-0 flex-1">
        <span className="inline-block rounded-full bg-ink px-2.5 py-0.5 text-[13px] font-extrabold text-[#E2D6FF]">En direct</span>
        <span className="mt-2 block font-display text-xl font-bold leading-tight">{live ? live.title : "Tous en même temps"}</span>
        <span className="mt-1 block text-sm font-bold">{live ? `Lancé par ${hostName}, ${live.players.length} dans la partie` : "Crée tes questions, la salle répond en direct"}</span>
      </span>
      <span className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 font-display font-bold text-white">{live ? "Rejoindre" : "Voir"}</span>
    </Link>
  );
}
