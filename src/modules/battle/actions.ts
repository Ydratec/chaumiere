"use server";

import { revalidatePath } from "next/cache";
import { adminDb } from "@/src/lib/db/server";
import { isSuperAdmin } from "@/src/modules/admin/guard";
import { getRoomContext } from "@/src/modules/rooms/context";
import { HOUR, MAX_STAKE, normalize, phaseOf, resolve, type Stake, type Vote } from "./engine";
import { currentBattle } from "./data";

type Result = { error?: string };
const done = (roomId: string): Result => {
  revalidatePath(`/r/${roomId}`, "layout");
  return {};
};

/** Propose (ou change) sa réponse, tant que les propositions sont ouvertes. */
export async function propose(roomId: string, battleId: string, label: string): Promise<Result> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  const b = await currentBattle(roomId);
  if (!b || b.id !== battleId) return { error: "Cette battle est terminée." };
  if (phaseOf(Date.parse(b.starts_at), null) !== "proposals") return { error: "Les propositions sont fermées." };
  const text = String(label ?? "").trim().replace(/\s+/g, " ");
  const key = normalize(text);
  if (!key || text.length > 60) return { error: "Écris une réponse (60 caractères au plus)." };
  const { error } = await adminDb().from("battle_proposals").upsert(
    { battle_id: b.id, user_id: c.user.id, label: text, key, updated_at: new Date().toISOString() },
    { onConflict: "battle_id,user_id" },
  );
  return error ? { error: "Impossible d'enregistrer, réessaie." } : done(roomId);
}

/** Le duel du jour, s'il est bien ouvert et que `key` en fait partie. */
async function liveDuel(roomId: string, battleId: string, duel: number, key: string) {
  const b = await currentBattle(roomId);
  if (!b || b.id !== battleId || !b.bracket) return null;
  const admin = adminDb();
  const [{ data: votes }, { data: stakes }] = await Promise.all([
    admin.from("battle_votes").select("duel, user_id, key").eq("battle_id", b.id),
    admin.from("battle_stakes").select("duel, user_id, key, coins").eq("battle_id", b.id),
  ]);
  const { live } = resolve({ startsAt: Date.parse(b.starts_at), bracket: b.bracket, votes: votes as Vote[], stakes: stakes as Stake[], seed: b.id });
  return live && live.index === duel && (live.a === key || live.b === key) ? b : null;
}

/** Vote (ou change d'avis) dans le duel du jour. */
export async function vote(roomId: string, battleId: string, duel: number, key: string): Promise<Result> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  if (!(await liveDuel(roomId, battleId, duel, key))) return { error: "Ce duel est terminé." };
  const { error } = await adminDb().from("battle_votes").upsert({ battle_id: battleId, duel, user_id: c.user.id, key }, { onConflict: "battle_id,duel,user_id" });
  return error ? { error: "Vote impossible, réessaie." } : done(roomId);
}

/** Mise des pièces sur un camp du duel du jour (elles départagent une égalité de voix ; elles sont dépensées). */
export async function stake(roomId: string, battleId: string, duel: number, key: string, coins: number): Promise<Result> {
  const c = await getRoomContext(roomId);
  if (!c) return { error: "Non autorisé." };
  const n = Math.floor(Number(coins));
  if (!(n >= 10 && n <= MAX_STAKE)) return { error: `Mise entre 10 et ${MAX_STAKE} pièces.` };
  if (!(await liveDuel(roomId, battleId, duel, key))) return { error: "Ce duel est terminé." };
  const { error } = await adminDb().rpc("battle_stake", { r: roomId, u: c.user.id, b: battleId, d: duel, k: key, n });
  if (error) return { error: error.code === "23514" ? "Pas assez de pièces." : "Mise impossible, réessaie." };
  return done(roomId);
}

/** Outils de test (super-admins) : avancer la battle de la salle d'un jour, ou tout effacer (elle repart au lancement). */
export async function adminBattle(roomId: string, what: "skip" | "reset"): Promise<Result> {
  const c = await getRoomContext(roomId);
  if (!c || !isSuperAdmin(c.user)) return { error: "Non autorisé." };
  const admin = adminDb();
  if (what === "reset") {
    await admin.from("battles").delete().eq("room_id", roomId);
    return done(roomId);
  }
  const b = await currentBattle(roomId);
  if (!b) return { error: "Pas de battle." };
  const start = Date.parse(b.starts_at);
  // Avant le début : on la fait commencer maintenant ; ensuite : un jour plus tôt (fin des propositions ou duel suivant).
  const at = Date.now() < start ? Date.now() - 60_000 : start - 24 * HOUR;
  await admin.from("battles").update({ starts_at: new Date(at).toISOString() }).eq("id", b.id);
  return done(roomId);
}
