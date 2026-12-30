"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { browserDb } from "@/src/lib/db/client";
import { AnswerInput } from "./answer-input";
import type { LiveState, SessionRow } from "./data";
import { markable, type Played } from "./engine";
import { Face, nameOf, Results, Scores, type People } from "./results";

const POLL_MS = 5000; // filet de sécurité si le temps réel décroche (téléphone en veille, réseau)

/** Une partie en direct : salon d'attente, question, résultat, question suivante… jusqu'au récapitulatif. */
export function LiveView({ roomId, me, people, initial }: { roomId: string; me: string; people: People; initial: LiveState }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [offset, setOffset] = useState(0); // heure du serveur moins celle du téléphone
  const [gone, setGone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState<{ idx: number; content: string } | null>(null); // réponse affichée avant confirmation
  const s = state.session, host = s.host === me, id = s.id, over = s.status === "done";

  const apply = (next: LiveState) => {
    setOffset(next.now - Date.now());
    setState((cur) => (next.now >= cur.now ? next : cur)); // une réponse arrivée en retard n'écrase pas une plus récente
  };
  const load = useEffectEvent(async () => {
    const r = await fetch(`/api/live/${roomId}?id=${id}`, { cache: "no-store" }).catch(() => null);
    if (r?.status === 404) setGone(true);
    else if (r?.ok) apply(await r.json());
  });
  const post = async (action: string, extra: object = {}) => {
    const r = await fetch(`/api/live/${roomId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action, ...extra }) }).catch(() => null);
    const data = await r?.json().catch(() => null);
    if (!r?.ok || !data) { setError(data?.error ?? "Pas de réseau, réessaie."); return false; }
    setError("");
    if (data.cancelled) router.replace(`/r/${roomId}/live`);
    else apply(data);
    return true;
  };
  const drive = async (action: string, extra: object = {}) => {
    setBusy(true);
    await post(action, { idx: s.idx, ...extra });
    setBusy(false);
  };
  const send = async (content: string) => {
    setSending({ idx: s.idx, content });
    await post("answer", { idx: s.idx, content });
    setSending(null);
  };

  const onRow = useEffectEvent((row: SessionRow) => {
    if (row.status !== s.status || row.idx !== s.idx || row.rev !== s.rev) return void load();
    // seul le nombre de joueurs ou de réponses a bougé : pas besoin de redemander l'état
    setState((cur) => ({ ...cur, session: { ...cur.session, players: row.players, answered: row.answered } }));
  });
  const join = useEffectEvent(() => { if (!s.players.includes(me) && !over) void post("join"); });
  const [sb] = useState(browserDb);
  useEffect(() => {
    const t = setTimeout(() => join()); // ouvrir la page, c'est rejoindre la partie
    const ch = sb.channel(`live-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "live_sessions", filter: `id=eq.${id}` }, (p) => onRow(p.new as SessionRow))
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [sb, id]);
  useEffect(() => {
    if (over) return;
    const tick = () => { if (document.visibilityState === "visible") void load(); };
    const t = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    // L'écran reste allumé pendant la partie (quand le téléphone le permet).
    let lock: { release: () => Promise<void> } | undefined;
    navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {});
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); void lock?.release().catch(() => {}); };
  }, [over]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [s.idx, s.status]); // nouvelle question ou résultat : on repart du haut
  // Fin du chrono : le serveur ferme la question à la première demande.
  const closes = s.status === "question" && s.closes_at ? Date.parse(s.closes_at) : null;
  useEffect(() => {
    if (!closes) return;
    const t = setTimeout(() => void load(), Math.max(0, closes - offset - Date.now()) + 1200);
    return () => clearTimeout(t);
  }, [closes, offset]);

  if (gone) return <p className="sticker p-5 text-center font-semibold">Cette partie a été annulée. <Link href={`/r/${roomId}/live`} className="underline">Retour</Link></p>;

  const mine = sending?.idx === s.idx ? sending.content : state.mine;
  const waiting = s.players.filter((p) => !s.answered.includes(p));
  const progress = <p className="eyebrow">{s.title} · {Math.min(s.idx + 1, s.n)} sur {s.n}</p>;
  const title = (t: string) => <h2 className="mt-2 break-words text-[1.7rem] font-bold leading-tight tracking-tight">{t}</h2>;
  const mark = (idx: number) => (key: string) => post("mark", { idx, key });
  const dock = "sticky bottom-[6.5rem] z-[5]"; // au-dessus de la barre d'onglets

  return (
    <div className="space-y-6">
      {s.status === "lobby" && (
        <>
          <section className="pt-2">
            <p className="eyebrow">En direct</p>
            {title(s.title)}
            <p className="mt-1.5 text-sm font-semibold text-zinc-500">
              {s.n} question{s.n > 1 ? "s" : ""}{s.seconds ? `, ${s.seconds} secondes chacune` : ""}. Lancé par {host ? "toi" : nameOf(people, me, s.host)}.
            </p>
          </section>
          <section>
            <h3 className="tape tape-sky mb-4">{s.players.length} joueur{s.players.length > 1 ? "s" : ""}</h3>
            <div className="grid grid-cols-4 gap-3">
              {s.players.map((p) => (
                <span key={p} className="animate-pop flex flex-col items-center gap-1 text-center">
                  <Face people={people} id={p} size={56} />
                  <span className="w-full truncate text-xs font-extrabold">{nameOf(people, me, p)}</span>
                </span>
              ))}
            </div>
          </section>
          {host ? (
            <div className="space-y-3">
              <button disabled={busy} onClick={() => drive("next")} className="btn w-full">Commencer</button>
              <button disabled={busy} onClick={() => drive("end")} className="w-full text-sm font-semibold text-zinc-500">Annuler la partie</button>
            </div>
          ) : <p className="text-center font-semibold text-zinc-600">Tu es dedans ! Ça commence dès que {nameOf(people, me, s.host)} lance.</p>}
        </>
      )}

      {s.status === "question" && state.question && (
        <>
          <section className="pt-2">{progress}{title(state.question.text)}</section>
          {closes && <Countdown key={closes} closes={closes - offset} seconds={s.seconds} />}
          <AnswerInput key={`${s.idx}`} q={state.question} mine={mine} people={people} me={me} onSend={send} />
          <section aria-live="polite" className="sticker flex items-center gap-3 px-3.5 py-2.5">
            <span className="font-display text-xl font-extrabold tabular-nums">{s.answered.length}/{s.players.length}</span>
            <span className="flex flex-1 flex-wrap gap-1">
              {[...s.answered, ...waiting].map((p) => <span key={p} title={nameOf(people, me, p)} className={`transition-opacity ${s.answered.includes(p) ? "" : "opacity-30 grayscale"}`}><Face people={people} id={p} size={28} /></span>)}
            </span>
          </section>
          {mine !== null && <p className="text-center text-sm font-semibold text-zinc-600">Réponse enregistrée. Le résultat s&apos;affiche dès que tout le monde a répondu.</p>}
          {host && <button disabled={busy} onClick={() => drive("reveal")} className="btn-soft w-full">Montrer le résultat maintenant</button>}
        </>
      )}

      {s.status === "results" && state.played[0] && (
        <>
          <section className="pt-2">{progress}{title(state.played[0].q.text)}</section>
          <Judged key={s.idx} played={state.played[0]} people={people} me={me} onMark={host ? mark(s.idx) : undefined} />
          {state.scores && <Scores scores={state.scores} people={people} me={me} />}
          {host
            ? <button disabled={busy} onClick={() => drive("next")} className={`btn w-full ${dock}`}>{s.idx + 1 < s.n ? "Question suivante" : "Terminer"}</button>
            : <p className="text-center text-sm font-semibold text-zinc-600">{nameOf(people, me, s.host)} lance la suite.</p>}
        </>
      )}

      {over && (
        <>
          <section className="pt-2">
            <p className="eyebrow">Résultats</p>
            {title(s.title)}
            <p className="mt-1.5 text-sm font-semibold text-zinc-500">
              {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(Date.parse(s.created_at))}, avec {s.players.length} joueur{s.players.length > 1 ? "s" : ""}
            </p>
            {host && <p className="mt-2 text-sm text-zinc-600">Des pronos ? Reviens ici quand vous connaîtrez la vérité : désigne les bonnes réponses, et le classement se fait tout seul.</p>}
          </section>
          {state.scores && <Scores scores={state.scores} people={people} me={me} />}
          {!state.played.length && <p className="text-sm text-zinc-500">Aucune réponse dans cette partie.</p>}
          {state.played.map((p) => (
            <section key={p.idx} className="space-y-3">
              <h3 className="break-words text-xl font-bold leading-tight">{p.idx + 1}. {p.q.text}</h3>
              <Judged played={p} people={people} me={me} onMark={host ? mark(p.idx) : undefined} />
            </section>
          ))}
        </>
      )}

      {error && <p role="alert" className="text-center text-sm font-semibold text-red-600">{error}</p>}
      {host && (s.status === "question" || s.status === "results") && (
        <details className="text-center text-sm text-zinc-500">
          <summary className="cursor-pointer">Arrêter la partie</summary>
          <button disabled={busy} onClick={() => drive("end")} className="btn-soft mt-2">Arrêter et voir le récapitulatif</button>
        </details>
      )}
    </div>
  );
}

/** Le résultat, et pour l'animateur le bouton pour désigner la ou les bonnes réponses. */
function Judged({ played, people, me, onMark }: { played: Played; people: People; me: string; onMark?: (key: string) => void }) {
  const [marking, setMarking] = useState(false);
  const can = onMark && markable(played.q) && played.answers.length > 0;
  return (
    <div className="space-y-3">
      {marking && <p className="text-sm font-semibold">Touche la bonne réponse (plusieurs possibles).</p>}
      <Results played={played} people={people} me={me} onMark={can && marking ? onMark : undefined} />
      {can && (
        <button type="button" onClick={() => setMarking(!marking)} className="btn-soft">
          {marking ? "C'est bon" : played.correct.length ? "Changer la bonne réponse" : "Désigner la bonne réponse"}
        </button>
      )}
    </div>
  );
}

function Countdown({ closes, seconds }: { closes: number; seconds: number }) {
  const [left, setLeft] = useState(seconds * 1000);
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, closes - Date.now())), 200);
    return () => clearInterval(t);
  }, [closes]);
  const s = Math.min(seconds, Math.ceil(left / 1000)), hurry = s <= 5;
  return (
    <div role="timer" aria-label={`${s} secondes`} className="flex items-center gap-3">
      <span className="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-white">
        <span className="block h-full transition-[width] duration-200 ease-linear" style={{ width: `${Math.min(100, left / (seconds * 10))}%`, background: hurry ? "#F0463C" : "#FFD54A" }} />
      </span>
      <span className={`w-8 text-right font-display text-2xl font-extrabold tabular-nums ${hurry ? "text-[#F0463C]" : ""}`}>{s}</span>
    </div>
  );
}
