import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/src/components/icons";
import { adminDb } from "@/src/lib/db/server";
import { isSuperAdmin } from "@/src/modules/admin/guard";
import { BattleView } from "@/src/modules/battle/battle-view";
import { loadBattle } from "@/src/modules/battle/data";
import { getRoomContext } from "@/src/modules/rooms/context";

export default async function BattlePage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  const [data, { data: wallet }] = await Promise.all([
    loadBattle(roomId),
    adminDb().from("farm_items").select("qty").eq("room_id", roomId).eq("user_id", ctx.user.id).eq("item", "coins").maybeSingle(),
  ]);
  if (!data) return <p className="text-sm text-zinc-500">La battle n&apos;est pas encore prête.</p>;
  return (
    <>
    <Link href={`/r/${roomId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-500"><Icon name="back" size={16} /> Accueil</Link>
    <BattleView
      roomId={roomId}
      userId={ctx.user.id}
      people={ctx.people}
      names={ctx.names}
      coins={wallet?.qty ?? 0}
      admin={isSuperAdmin(ctx.user)}
      data={data}
    />
    </>
  );
}
