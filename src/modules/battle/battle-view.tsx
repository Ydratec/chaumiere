"use client";

import { useEffect, useEffectEvent, useOptimistic, useState, useTransition } from "react";
import { Avatar } from "@/src/components/avatar";
import { Icon } from "@/src/components/icons";
import { browserDb } from "@/src/lib/db/client";
import { useSoftRefresh } from "@/src/lib/hooks/use-soft-refresh";
import { Chat, type Message } from "@/src/modules/chat/chat";
import { ItemIcon } from "@/src/modules/farm/art";
import type { Person } from "@/src/modules/rooms/context";
import { adminBattle, propose, stake, vote } from "./actions";
import type { BattleData } from "./data";
import type { Duel } from "./engine";

/** « 1 j 4 h », « 5 h 12 min », « 3 min » */
function left(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60_000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mn = m % 60;
  if (d) return `${d} j ${h} h`;
  if (h) return `${h} h ${String(mn).padStart(2, "0")}`;
  return `${mn} min`;
}

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const fmtDay = (t: number) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Europe/Paris" }).format(t).replace(":00", " h");

/**
 * Battle : 2 jours pour proposer (on voit les propositions des autres et on peut changer la sienne), puis un duel
 * par jour jusqu'à la finale ; on vote, on change d'avis, on argumente, on mise des pièces pour départager une égalité.
 */
export function BattleView({
  roomId, userId, people, names, coins, admin, data,
}: {
  roomId: string; userId: string; people: Record<string, Person>; names: Record<string, string>; coins: number; admin: boolean; data: BattleData;
}) {
  const { battle, phase, entries, live } = data;
  const now = useNow();
  const soft = useSoftRefresh(800);
  const refresh = useEffectEvent(() => soft());
  const [sb] = useState(browserDb);
  useEffect(() => {
    const filter = `battle_id=eq.${battle.id}`;
    const ch = sb
      .channel(`battle-${battle.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "battle_proposals", filter }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "battle_votes", filter }, () => refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "battle_stakes", filter }, () => refresh())
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [sb, battle.id]);
  // Changement de phase pendant qu'on regarde : on recharge à l'heure dite.
  const nextChange = phase === "soon" ? data.startsAt : phase === "proposals" ? data.proposalsEnd : live?.endsAt;
  useEffect(() => {
    if (!nextChange) return;
    const ms = nextChange - Date.now() + 2000;
    if (ms > 2 ** 31 - 1) return;
    const id = setTimeout(() => refresh(), Math.max(1000, ms));
    return () => clearTimeout(id);
  }, [nextChange]);

  const label = (k?: string) => entries.find((e) => e.key === k)?.label ?? k ?? "?";
  const person = (id: string, size: number) => <Avatar url={people[id]?.url} character={people[id]?.character} name={people[id]?.name ?? "?"} size={size} />;

  const thread = (title: string, placeholder: string) => (
    <Chat
      key={`battle-${battle.id}-${data.thread}`}
      battle={{ id: battle.id, duel: data.thread }}
      title={title}
      placeholder={placeholder}
      userId={userId}
      names={names}
      people={people}
      initial={data.messages as Message[]}
      initialReactions={[]}
    />
  );

  return (
    <div className="space-y-7">
      <section className="pt-2">
        <p className="eyebrow">
          Battle{phase === "duels" && live ? ` · ${live.roundName} · duel ${live.index + 1} sur ${data.duels.length}` : phase === "proposals" ? " · propositions" : ""}
        </p>
        <h2 className="mt-2 text-[1.9rem] font-bold leading-tight tracking-tight">{battle.question}</h2>
        <p className="mt-1.5 text-sm font-semibold text-zinc-500">
          {phase === "soon" && `Ça commence ${fmtDay(data.startsAt)}.`}
          {phase === "proposals" && `Propositions ouvertes encore ${left(data.proposalsEnd - now)}, puis un duel par jour jusqu'à la finale.`}
          {phase === "duels" && live && `Vote ouvert encore ${left(live.endsAt - now)}. Tu peux changer d'avis jusqu'au bout.`}
        </p>
      </section>

      {data.previous?.champion && <Previous summary={data.previous} person={person} />}

      {phase === "soon" && <Rules />}

      {phase === "proposals" && (
        <>
          <ProposeForm key={data.proposals.find((p) => p.user_id === userId)?.label ?? ""} roomId={roomId} battleId={battle.id} mine={data.proposals.find((p) => p.user_id === userId)?.label ?? ""} />
          <Proposals data={data} people={people} userId={userId} person={person} />
          {thread("Arguments", "Défends ta proposition…")}
        </>
      )}

      {phase === "duels" && live && live.a && live.b && (
        <>
          <DuelCard roomId={roomId} battleId={battle.id} duel={live} data={data} userId={userId} coins={coins} label={label} person={person} />
          {thread("Arguments", `Convaincs les autres…`)}
        </>
      )}

      {phase !== "proposals" && phase !== "soon" && data.duels.length > 0 && <Bracket duels={data.duels} label={label} />}
      {phase === "duels" && !data.duels.length && <p className="text-sm text-zinc-500">Pas assez de propositions pour un duel.</p>}

      {admin && <AdminTools roomId={roomId} />}
    </div>
  );
}

function Rules() {
  return (
    <div className="sticker band-pink space-y-2 p-4 pb-6 text-[15px] leading-snug">
      <p><b>1.</b> Pendant 2 jours, chacun propose sa réponse. Tu vois celles des autres et tu peux changer la tienne.</p>
      <p><b>2.</b> Ensuite, un arbre à élimination directe : un duel par jour jusqu&apos;à la finale.</p>
      <p><b>3.</b> Vote, change d&apos;avis, argumente pour convaincre. En cas d&apos;égalité, le camp qui a le plus de pièces misées passe.</p>
    </div>
  );
}

function ProposeForm({ roomId, battleId, mine }: { roomId: string; battleId: string; mine: string }) {
  const [text, setText] = useState(mine);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await propose(roomId, battleId, text);
      setError(r.error ?? "");
    });
  };
  const same = text.trim() === mine;
  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="Ta proposition" className="field min-w-0 flex-1" />
        <button disabled={pending || !text.trim() || same} className="btn shrink-0">{mine ? "Changer" : "Proposer"}</button>
      </div>
      {mine && same && <p className="px-1 text-sm text-zinc-500">Ta proposition : <b>{mine}</b>. Tu peux la changer jusqu&apos;à la fin des propositions.</p>}
      {error && <p role="alert" className="px-1 text-sm text-red-600">{error}</p>}
    </form>
  );
}

function Proposals({ data, people, userId, person }: {
  data: BattleData; people: Record<string, Person>; userId: string; person: (id: string, size: number) => React.ReactNode;
}) {
  const waiting = Object.keys(people).filter((id) => !data.proposals.some((p) => p.user_id === id));
  return (
    <section>
      <h3 className="eyebrow mb-4">{data.entries.length} proposition{data.entries.length > 1 ? "s" : ""}</h3>
      {!data.entries.length && <p className="text-sm text-zinc-500">Personne n&apos;a encore proposé : lance-toi !</p>}
      <ul className="space-y-2.5">
        {data.entries.map((e) => (
          <li key={e.key} className={`sticker flex items-center justify-between gap-3 px-4 py-3 ${e.by.includes(userId) ? "band-pink pb-4" : ""}`}>
            <span className="min-w-0 truncate font-display text-lg font-bold">{e.label}</span>
            <span className="flex shrink-0 -space-x-2">{e.by.map((id) => <span key={id}>{person(id, 28)}</span>)}</span>
          </li>
        ))}
      </ul>
      {data.entries.length > 0 && <p className="mt-2 px-1 text-xs text-zinc-500">Deux propositions identiques ne font qu&apos;une case dans l&apos;arbre.</p>}
      {waiting.length > 0 && (
        <div className="mt-4 flex items-center gap-2">
          <span className="flex -space-x-1.5 opacity-50">{waiting.map((id) => <span key={id}>{person(id, 24)}</span>)}</span>
          <span className="text-xs text-zinc-500">n&apos;{waiting.length > 1 ? "ont" : "a"} pas encore proposé</span>
        </div>
      )}
    </section>
  );
}

function DuelCard({ roomId, battleId, duel, data, userId, coins, label, person }: {
  roomId: string; battleId: string; duel: Duel; data: BattleData; userId: string; coins: number;
  label: (k?: string) => string; person: (id: string, size: number) => React.ReactNode;
}) {
  const [votes, setVote] = useOptimistic(data.votes, (all, key: string) => [...all.filter((v) => v.user_id !== userId), { duel: duel.index, user_id: userId, key }]);
  const [, start] = useTransition();
  const [error, setError] = useState("");
  const mine = votes.find((v) => v.user_id === userId)?.key;
  const pick = (key: string) =>
    start(async () => {
      if (key === mine) return;
      setVote(key);
      const r = await vote(roomId, battleId, duel.index, key);
      setError(r.error ?? "");
    });
  const sides = [duel.a!, duel.b!];
  const total = votes.length;
  const pot = (k: string) => data.stakes.filter((s) => s.key === k).reduce((n, s) => n + s.coins, 0);

  return (
    <section className="space-y-3">
      <div className="relative grid grid-cols-2 gap-3">
        {sides.map((k, i) => {
          const voters = votes.filter((v) => v.key === k).map((v) => v.user_id);
          const on = mine === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => pick(k)}
              aria-pressed={on}
              className={`sticker flex min-h-44 flex-col items-center justify-between gap-3 p-3.5 pb-5 text-center transition active:scale-[0.97] ${i ? "rotate-1" : "-rotate-1"} ${on ? (i ? "band-sky bg-[#EAF6FC]" : "band-pink bg-[#FFF0F3]") : ""}`}
            >
              <span className="font-display text-[1.45rem] font-extrabold leading-tight break-words">{label(k)}</span>
              <span className="flex flex-wrap justify-center -space-x-1.5">{voters.map((id) => <span key={id}>{person(id, 26)}</span>)}</span>
              <span className="text-sm font-extrabold">
                {voters.length} voix{total ? ` · ${Math.round((voters.length / total) * 100)} %` : ""}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-zinc-500">{pot(k)} <ItemIcon id="coins" size={13} /></span>
              <span className={`rounded-full border-2 border-ink px-3 py-0.5 font-display text-sm font-bold ${on ? "bg-ink text-white" : "bg-white"}`}>{on ? "Mon vote" : "Voter"}</span>
            </button>
          );
        })}
        <span className="sticker pointer-events-none absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 rotate-6 items-center justify-center rounded-full bg-[#FFD54A] font-display text-lg font-extrabold">VS</span>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <StakeBox roomId={roomId} battleId={battleId} duel={duel.index} sides={sides} label={label} coins={coins} mine={data.stakes.filter((s) => s.user_id === userId)} />
    </section>
  );
}

function StakeBox({ roomId, battleId, duel, sides, label, coins, mine }: {
  roomId: string; battleId: string; duel: number; sides: string[]; label: (k?: string) => string; coins: number; mine: { key: string; coins: number }[];
}) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState(sides[0]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const coin = (n: number) => <span className="inline-flex items-center gap-1">{n} <ItemIcon id="coins" size={14} /></span>;
  const put = (n: number) =>
    start(async () => {
      const r = await stake(roomId, battleId, duel, side, n);
      setError(r.error ?? "");
    });
  const already = mine.length ? mine.map((m) => `${m.coins} sur ${label(m.key)}`).join(", ") : null;

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="sticker flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium transition active:scale-95">
        <span>Miser des pièces pour départager une égalité</span>
        <span className="shrink-0 text-xs text-zinc-500">{already ? `Déjà misé : ${already}` : coin(coins)}</span>
      </button>
    );
  return (
    <div className="sticker space-y-3 rounded-2xl p-3.5">
      <p className="text-sm leading-snug">En cas d&apos;égalité de voix, le camp qui a le plus de pièces misées passe (sinon, tirage au sort). Les pièces misées sont dépensées, quel que soit le résultat.</p>
      <div className="grid grid-cols-2 gap-2">
        {sides.map((k) => (
          <button key={k} type="button" onClick={() => setSide(k)} aria-pressed={side === k}
            className={`truncate rounded-full border-2 border-ink px-3 py-1.5 font-display text-sm font-bold ${side === k ? "bg-ink text-white" : "bg-white"}`}>
            {label(k)}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {[50, 200, 1000].map((n) => (
          <button key={n} type="button" disabled={pending || coins < n} onClick={() => put(n)} className="btn-soft flex-1">+{coin(n)}</button>
        ))}
      </div>
      <p className="flex justify-between text-xs text-zinc-500">
        <span>Tu as {coin(coins)}</span>
        {already && <span>Déjà misé : {already}</span>}
      </p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="button" onClick={() => setOpen(false)} className="w-full text-sm font-semibold text-zinc-500">Fermer</button>
    </div>
  );
}

/** L'arbre, tour par tour : duels passés (vainqueur en gras), duel du jour, duels à venir. */
function Bracket({ duels, label }: { duels: Duel[]; label: (k?: string) => string }) {
  const rounds = [...new Set(duels.map((d) => d.round))];
  const side = (d: Duel, k: string | undefined, from: number | undefined) => {
    const name = k ? label(k) : from !== undefined ? `Gagnant du duel ${from + 1}` : "?";
    const won = d.winner && d.winner === k, lost = d.winner && d.winner !== k;
    return <span className={`min-w-0 flex-1 truncate ${won ? "font-extrabold" : ""} ${lost ? "text-zinc-400 line-through decoration-2" : ""} ${!k ? "italic text-zinc-400" : ""}`}>{name}</span>;
  };
  const why = { votes: "aux voix", coins: "aux pièces", luck: "au tirage au sort" } as const;
  return (
    <section>
      <h3 className="eyebrow mb-4">L&apos;arbre</h3>
      <div className="space-y-5">
        {rounds.map((r) => {
          const list = duels.filter((d) => d.round === r);
          return (
            <div key={r}>
              <p className="mb-2 font-display text-sm font-extrabold text-zinc-500">{list[0].roundName}</p>
              <ul className="space-y-2">
                {list.map((d) => (
                  <li key={d.index} className={`sticker px-3.5 py-2.5 text-[15px] ${d.status === "live" ? "band-sun pb-4" : ""}`}>
                    <div className="flex items-center gap-2">
                      <span className="w-6 shrink-0 font-display text-xs font-bold text-zinc-400">{d.index + 1}</span>
                      {side(d, d.a, d.fromA)}
                      <span className="shrink-0 font-display text-xs font-extrabold text-zinc-400">VS</span>
                      <span className="flex min-w-0 flex-1 justify-end text-right">{side(d, d.b, d.fromB)}</span>
                    </div>
                    <p className="mt-0.5 pl-8 text-xs text-zinc-500">
                      {d.status === "done" && d.winner ? `${d.votes[d.a!] ?? 0} – ${d.votes[d.b!] ?? 0}, gagné ${why[d.by!]}` : d.status === "live" ? "Aujourd'hui" : fmtShort(d.startsAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const fmtShort = (t: number) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(t);

function Previous({ summary, person }: { summary: NonNullable<BattleData["previous"]>; person: (id: string, size: number) => React.ReactNode }) {
  return (
    <div className="sticker band-sun flex items-center gap-3 p-3.5 pb-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-[#FFD54A]"><Icon name="trophy" size={22} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-zinc-500">{summary.question}</p>
        <p className="font-display text-lg font-extrabold leading-tight">{summary.label ?? summary.champion} a gagné la dernière battle</p>
      </div>
      <span className="flex shrink-0 -space-x-2">{summary.by.map((id) => <span key={id}>{person(id, 24)}</span>)}</span>
    </div>
  );
}

function AdminTools({ roomId }: { roomId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const run = (what: "skip" | "reset") =>
    start(async () => {
      const r = await adminBattle(roomId, what);
      setMsg(r.error ?? (what === "skip" ? "Avancée d'un jour." : "Battles effacées."));
    });
  return (
    <div className="rounded-2xl border-2 border-dashed border-zinc-300 p-3 text-sm">
      <p className="mb-2 font-semibold text-zinc-500">Test (super-admin, toute la salle le voit)</p>
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => run("skip")} className="btn-soft flex-1">Avancer d&apos;un jour</button>
        <button type="button" disabled={pending} onClick={() => run("reset")} className="btn-soft flex-1">Tout effacer</button>
      </div>
      {msg && <p className="mt-2 text-zinc-500">{msg}</p>}
    </div>
  );
}
