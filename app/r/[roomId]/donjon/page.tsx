import Link from "next/link";
import { redirect } from "next/navigation";
import { isSuperAdmin } from "@/src/modules/admin/guard";
import { getRoomContext } from "@/src/modules/rooms/context";

// Bouts de bois : page autonome (public/donjon) dans un cadre plein écran. Réservé au super-admin pendant la mise au point.
// ?app : sans le jeu à deux, qui demande un serveur à part (tools/donjon/serveur.mjs).
export default async function DonjonPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  if (!isSuperAdmin(ctx.user)) redirect(`/r/${roomId}`);
  return (
    <div className="fixed inset-0 z-50 bg-[#edc6a8]">
      <iframe src="/donjon/index.html?app=1" title="Bouts de bois" allow="autoplay" className="h-full w-full border-0" />
      <Link href={`/r/${roomId}/games`} aria-label="Quitter le jeu" className="absolute left-0 top-1/2 flex h-14 w-7 -translate-y-1/2 items-center justify-center rounded-r-xl bg-[#6b4530]/70 font-bold text-[#fdeccb]">‹</Link>
    </div>
  );
}
