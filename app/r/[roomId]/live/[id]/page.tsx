import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/src/components/icons";
import { loadLive } from "@/src/modules/live/data";
import { LiveView } from "@/src/modules/live/live-view";
import { getRoomContext } from "@/src/modules/rooms/context";

export default async function LiveSessionPage({ params }: { params: Promise<{ roomId: string; id: string }> }) {
  const { roomId, id } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  const state = await loadLive(ctx, id);
  if (!state) redirect(`/r/${roomId}/live`);
  return (
    <>
      <Link href={`/r/${roomId}/live`} className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-500"><Icon name="back" size={16} /> En direct</Link>
      <LiveView key={id} roomId={roomId} me={ctx.user.id} people={ctx.people} initial={state} />
    </>
  );
}
