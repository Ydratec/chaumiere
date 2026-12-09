// Battle : lecture (et création paresseuse) côté serveur. Le déroulé est calculé par engine.ts.
import { adminDb } from "@/src/lib/db/server";
import {
  buildBracket, entries, LAUNCH, phaseOf, PROPOSAL_MS, resolve, shuffle,
  type Entry, type Phase, type Proposal, type Stake, type Vote,
} from "./engine";
import { BATTLE_QUESTIONS, FIRST_QUESTION } from "./questions";

export type BattleRow = { id: string; room_id: string; question: string; starts_at: string; bracket: (string | null)[] | null };

/** Question de la prochaine battle : au hasard parmi celles pas encore jouées dans la salle. */
async function nextQuestion(roomId: string) {
  const { data } = await adminDb().from("battles").select("question").eq("room_id", roomId);
  const used = new Set((data ?? []).map((b) => b.question));
  const fresh = BATTLE_QUESTIONS.filter((q) => !used.has(q));
  const pool = fresh.length ? fresh : BATTLE_QUESTIONS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Fige l'arbre à la fin des propositions (une seule fois, même si deux visites arrivent en même temps). */
async function freeze(b: BattleRow) {
  const admin = adminDb();
  const { data } = await admin.from("battle_proposals").select("user_id, label, key, updated_at").eq("battle_id", b.id);
  const bracket = buildBracket(shuffle(entries((data ?? []) as Proposal[]).map((e) => e.key)));
  await admin.from("battles").update({ bracket }).eq("id", b.id).is("bracket", null);
}

/**
 * La battle en cours de la salle (créée si besoin) : la première commence à LAUNCH, chacune des suivantes à la fin
 * de la précédente. Fige l'arbre et enchaîne les battles terminées au passage.
 */
export async function currentBattle(roomId: string): Promise<BattleRow | null> {
  const admin = adminDb();
  for (let i = 0; i < 12; i++) {
    const { data: b, error } = await admin.from("battles").select("id, room_id, question, starts_at, bracket")
      .eq("room_id", roomId).order("starts_at", { ascending: false }).limit(1).maybeSingle<BattleRow>();
    if (error) return null; // migration 0041 pas encore passée : pas de battle, le reste de l'app marche
    const insert = (question: string, at: number) =>
      admin.from("battles").upsert({ room_id: roomId, question, starts_at: new Date(at).toISOString() }, { onConflict: "room_id,starts_at", ignoreDuplicates: true });
    if (!b) {
      await insert(FIRST_QUESTION, LAUNCH);
      continue;
    }
    const start = Date.parse(b.starts_at), now = Date.now();
    if (!b.bracket) {
      if (now < start + PROPOSAL_MS) return b;
      await freeze(b);
      continue;
    }
    const { endsAt } = resolve({ startsAt: start, bracket: b.bracket, now });
    if (now < endsAt) return b;
    await insert(await nextQuestion(roomId), endsAt);
  }
  return null;
}

export type Summary = { question: string; champion?: string; label?: string; by: string[] };

/** Tout ce qu'il faut pour afficher la battle en cours (et le résultat de la précédente). */
export async function loadBattle(roomId: string) {
  const b = await currentBattle(roomId);
  if (!b) return null;
  const admin = adminDb();
  const start = Date.parse(b.starts_at);
  const [{ data: props }, { data: votes }, { data: stakes }, { data: prev }] = await Promise.all([
    admin.from("battle_proposals").select("user_id, label, key, updated_at").eq("battle_id", b.id),
    admin.from("battle_votes").select("duel, user_id, key").eq("battle_id", b.id),
    admin.from("battle_stakes").select("duel, user_id, key, coins").eq("battle_id", b.id),
    admin.from("battles").select("id, room_id, question, starts_at, bracket").eq("room_id", roomId)
      .lt("starts_at", b.starts_at).order("starts_at", { ascending: false }).limit(1).maybeSingle<BattleRow>(),
  ]);
  const list: Entry[] = entries((props ?? []) as Proposal[]);
  const r = b.bracket ? resolve({ startsAt: start, bracket: b.bracket, votes: (votes ?? []) as Vote[], stakes: (stakes ?? []) as Stake[], seed: b.id }) : null;
  const phase: Phase = phaseOf(start, r?.endsAt ?? null);
  const thread = r?.live?.index ?? -1;
  const { data: messages } = await admin.from("battle_messages").select("id, user_id, content").eq("battle_id", b.id).eq("duel", thread).order("id");

  let previous: Summary | null = null;
  if (prev?.bracket) {
    const [{ data: pv }, { data: ps }, { data: pp }] = await Promise.all([
      admin.from("battle_votes").select("duel, user_id, key").eq("battle_id", prev.id),
      admin.from("battle_stakes").select("duel, user_id, key, coins").eq("battle_id", prev.id),
      admin.from("battle_proposals").select("user_id, label, key, updated_at").eq("battle_id", prev.id),
    ]);
    const res = resolve({ startsAt: Date.parse(prev.starts_at), bracket: prev.bracket, votes: (pv ?? []) as Vote[], stakes: (ps ?? []) as Stake[], seed: prev.id });
    const e = entries((pp ?? []) as Proposal[]).find((x) => x.key === res.champion);
    previous = { question: prev.question, champion: res.champion, label: e?.label, by: e?.by ?? [] };
  }

  return {
    battle: b,
    phase,
    startsAt: start,
    proposalsEnd: start + PROPOSAL_MS,
    entries: list,
    proposals: (props ?? []) as Proposal[],
    duels: r?.duels ?? [],
    live: r?.live ?? null,
    endsAt: r?.endsAt ?? null,
    votes: ((votes ?? []) as Vote[]).filter((v) => v.duel === thread),
    stakes: ((stakes ?? []) as Stake[]).filter((s) => s.duel === thread),
    thread,
    messages: messages ?? [],
    previous,
  };
}

export type BattleData = NonNullable<Awaited<ReturnType<typeof loadBattle>>>;
