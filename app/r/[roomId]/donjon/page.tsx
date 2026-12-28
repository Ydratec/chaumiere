import { redirect } from "next/navigation";
import { getRoomContext } from "@/src/modules/rooms/context";

// Sylve : page autonome (public/donjon) dans un cadre plein écran. Ouvert à tous les membres de la salle.
// ?salle : pour le défi du jour (app/api/sylve) et le bouton qui quitte le jeu, sur son accueil. ?app : sans le jeu à deux, qui demande un serveur à part (tools/donjon/serveur.mjs).
export default async function DonjonPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  return (
    <div className="fixed inset-0 z-50 bg-[#14111f]">
      <iframe src={`/donjon/index.html?app=1&salle=${encodeURIComponent(roomId)}`} title="Sylve" allow="autoplay" className="h-full w-full border-0" />
    </div>
  );
}
