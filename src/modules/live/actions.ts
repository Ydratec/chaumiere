"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { adminDb } from "@/src/lib/db/server";
import { notify, roomMembers } from "@/src/modules/notifications/push";
import { getRoomContext } from "@/src/modules/rooms/context";
import { cleanQuestions, questionError, SECONDS } from "./engine";
import type { SetRow } from "./data";

export type Draft = { title: string; seconds: number; questions: unknown };

/** Nouveau questionnaire vide, ouvert dans l'éditeur. */
export async function createSet(f: FormData) {
  const roomId = String(f.get("room_id"));
  const c = await getRoomContext(roomId);
  if (!c) redirect("/");
  const { data } = await adminDb().from("live_sets").insert({ room_id: roomId, owner: c.user.id }).select("id").single();
  redirect(data ? `/r/${roomId}/live/edit/${data.id}` : `/r/${roomId}/live`);
}

/** Enregistre le questionnaire (seulement le sien), même incomplet. */
export async function saveSet(roomId: string, setId: string, d: Draft): Promise<{ error?: string }> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  const { data, error } = await adminDb().from("live_sets").update({
    title: String(d.title ?? "").trim().slice(0, 60),
    seconds: SECONDS.includes(d.seconds) ? d.seconds : 0,
    questions: cleanQuestions(d.questions),
    updated_at: new Date().toISOString(),
  }).eq("id", setId).eq("room_id", roomId).eq("owner", c.user.id).select("id");
  return error || !data?.length ? { error: "Pas enregistré, réessaie." } : {};
}

export async function deleteSet(roomId: string, setId: string): Promise<{ error?: string }> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  const { error } = await adminDb().from("live_sets").delete().eq("id", setId).eq("room_id", roomId).eq("owner", c.user.id);
  return error ? { error: "Suppression impossible." } : {};
}

/** Lance le questionnaire enregistré : ouvre le salon d'attente et prévient la salle. */
export async function launchSet(roomId: string, setId: string): Promise<{ id?: string; error?: string }> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  const { data: set } = await adminDb().from("live_sets").select("*").eq("id", setId).eq("room_id", roomId).eq("owner", c.user.id).maybeSingle<SetRow>();
  if (!set) return { error: "Questionnaire introuvable." };
  if (!set.questions.length) return { error: "Ajoute au moins une question." };
  const bad = set.questions.findIndex((q) => questionError(q, c.members.length));
  if (bad >= 0) return { error: `Question ${bad + 1} : ${questionError(set.questions[bad], c.members.length)}` };
  const title = set.title || "Questions en direct";
  const { data: id, error } = await adminDb().rpc("live_launch", { r: roomId, u: c.user.id, t: title, secs: set.seconds, qs: set.questions });
  if (error || !id) return { error: "Impossible de lancer, réessaie." };
  after(async () =>
    notify(await roomMembers(roomId, c.user.id), "quiz", {
      title: `${c.names[c.user.id]} lance des questions en direct`, body: `${title} : rejoins la partie !`, url: `/r/${roomId}/live/${id}`, tag: `live-${id}`,
    }, { level: "room", topic: "live", sender: c.user.id }),
  );
  return { id: id as string };
}
