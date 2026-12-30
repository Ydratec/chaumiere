"use client";

import { useState } from "react";
import { parseList } from "../questions/formats";
import { pickable, SCALE, type LiveQ } from "./engine";
import { COLORS, Face, membersOf, nameOf, type People } from "./results";

/** Répondre : toucher suffit (vote, avec qui, choix, duo) et on peut changer tant que la question est ouverte ;
 *  un classement ou une réponse libre part avec le bouton. */
export function AnswerInput({ q, mine, people, me, onSend }: { q: LiveQ; mine: string | null; people: People; me: string; onSend: (content: string) => void }) {
  const cands = pickable(q, membersOf(people), me);
  const saved = q.kind === "duo" || q.kind === "rank" ? parseList(mine ?? "") ?? [] : [];
  const [list, setList] = useState<string[]>(saved);
  const [text, setText] = useState(mine ?? "");

  if (q.kind === "open") {
    const t = text.trim();
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (t) onSend(t); }} className="space-y-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={200} placeholder="Ta réponse…" aria-label="Ta réponse" className="field resize-none" />
        <button disabled={!t || t === mine} className="btn w-full">{t && t === mine ? "Envoyée" : mine ? "Changer ma réponse" : "Envoyer"}</button>
      </form>
    );
  }

  if (q.kind === "scale") return <ScaleInput mine={mine} onSend={onSend} />;

  if (q.kind === "choice")
    return (
      <div className={`grid gap-3 ${cands.length && q.options!.length > 4 ? "" : "grid-cols-2"}`}>
        {q.options!.map((o, i) => {
          const on = mine === String(i);
          return (
            <button key={i} type="button" aria-pressed={on} onClick={() => !on && onSend(String(i))} style={{ background: COLORS[i] }}
              className={`sticker relative min-h-16 break-words p-3.5 text-center font-display text-xl font-bold leading-tight ${q.options!.length <= 4 ? "min-h-28" : ""} ${on ? "ring-4 ring-ink" : mine !== null ? "opacity-60" : ""}`}>
              {o}
            </button>
          );
        })}
      </div>
    );

  const multi = q.kind === "duo" || q.kind === "rank";
  const tap = (id: string) => {
    if (!multi) return id !== mine && onSend(id);
    if (list.includes(id)) return setList(list.filter((x) => x !== id));
    const next = q.kind === "duo" && list.length === 2 ? [list[1], id] : [...list, id];
    setList(next);
    if (q.kind === "duo" && next.length === 2) onSend(JSON.stringify(next));
  };
  const full = list.length === cands.length, sent = JSON.stringify(list) === mine;
  return (
    <div className="space-y-3">
      {q.kind === "rank" && <p className="text-sm font-semibold text-zinc-600">Touche dans l&apos;ordre, du premier au dernier.</p>}
      {q.kind === "duo" && <p className="text-sm font-semibold text-zinc-600">Choisis deux personnes.</p>}
      <div className={`grid gap-2.5 ${q.options ? "grid-cols-1" : "grid-cols-3"}`}>
        {cands.map((m) => {
          const at = list.indexOf(m.id), on = multi ? at >= 0 : mine === m.id;
          return (
            <button key={m.id} type="button" aria-pressed={on} onClick={() => tap(m.id)}
              className={`sticker relative flex items-center rounded-2xl p-3 ${q.options ? "gap-3 text-left" : "flex-col gap-1.5 text-center"} ${on ? "bg-indigo-100 ring-4 ring-ink" : ""}`}>
              {q.kind === "rank" && (on || q.options) && (
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-extrabold ${on ? "bg-ink text-white" : "border-2 border-dashed border-ink/40"} ${q.options ? "" : "absolute left-1.5 top-1.5"}`}>{on ? at + 1 : ""}</span>
              )}
              {!q.options && <Face people={people} id={m.id} size={48} />}
              <span className={q.options ? "min-w-0 flex-1 break-words font-semibold" : "w-full truncate text-sm font-semibold"}>{q.options ? m.name : nameOf(people, me, m.id)}</span>
            </button>
          );
        })}
      </div>
      {q.kind === "rank" && (
        <div className="flex gap-2">
          {list.length > 0 && <button type="button" onClick={() => setList([])} className="btn-soft">Recommencer</button>}
          <button type="button" disabled={!full || sent} onClick={() => onSend(JSON.stringify(list))} className="btn flex-1">
            {sent && full ? "Envoyé" : full ? "Valider mon classement" : `Encore ${cands.length - list.length}`}
          </button>
        </div>
      )}
    </div>
  );
}

/** Curseur de 0 à 10 : on règle, puis on valide (sinon un simple effleurement répondrait). */
function ScaleInput({ mine, onSend }: { mine: string | null; onSend: (content: string) => void }) {
  const [v, setV] = useState(Number(mine ?? SCALE / 2));
  return (
    <div className="space-y-4">
      <div className="sticker px-5 pb-5 pt-4 text-center">
        <output className="font-display text-6xl font-extrabold tabular-nums">{v}</output>
        <input type="range" min={0} max={SCALE} step={1} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Ta note" data-no-swipe
          className="live-range mt-3 w-full" style={{ "--v": `${(v / SCALE) * 100}%` } as React.CSSProperties} />
        <div className="mt-1 flex justify-between text-sm font-extrabold text-zinc-500"><span>0</span><span>{SCALE}</span></div>
      </div>
      <button type="button" disabled={String(v) === mine} onClick={() => onSend(String(v))} className="btn w-full">{String(v) === mine ? "Envoyée" : `Valider ${v} sur ${SCALE}`}</button>
    </div>
  );
}
