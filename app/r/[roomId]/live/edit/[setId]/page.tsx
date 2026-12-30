import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/src/components/icons";
import { loadSets } from "@/src/modules/live/data";
import { LiveEditor } from "@/src/modules/live/editor";
import { getRoomContext } from "@/src/modules/rooms/context";

export default async function LiveEditPage({ params }: { params: Promise<{ roomId: string; setId: string }> }) {
  const { roomId, setId } = await params;
  const ctx = await getRoomContext(roomId);
  if (!ctx) redirect("/");
  const set = (await loadSets(roomId, ctx.user.id)).find((s) => s.id === setId);
  if (!set) redirect(`/r/${roomId}/live`);
  return (
    <>
      <Link href={`/r/${roomId}/live`} className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-500"><Icon name="back" size={16} /> En direct</Link>
      <LiveEditor key={set.id} roomId={roomId} members={ctx.members.length} set={set} />
    </>
  );
}
