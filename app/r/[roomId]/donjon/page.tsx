import Link from "next/link";
import { redirect } from "next/navigation";
import { getRoomContext } from "@/src/modules/rooms/context";

// Sylve : page autonome (public/donjon) dans un cadre plein écran. Ouvert à tous les membres de la salle.
// ?salle : pour le défi du jour (app/api/sylve). ?app : sans le jeu à deux, qui demande un serveur à part (tools/donjon/serveur.mjs).
export default async function DonjonPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  return (
    <div className="fixed inset-0 z-50 bg-[#14111f]">
      <iframe src={`/donjon/index.html?app=1&salle=${encodeURIComponent(roomId)}`} title="Sylve" allow="autoplay" className="h-full w-full border-0" />
      <Link href={`/r/${roomId}/games`} aria-label="Quitter le jeu" className="absolute left-0 top-1/2 flex h-14 w-7 -translate-y-1/2 items-center justify-center rounded-r-xl bg-[#4d4470]/80 font-bold text-[#f7efde]">‹</Link>
    </div>
  );
}
