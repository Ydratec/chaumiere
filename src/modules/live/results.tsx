"use client";

import { Avatar } from "@/src/components/avatar";
import type { Person } from "@/src/modules/rooms/context";
import { parseList } from "../questions/formats";
import { pickable, rowsOf, SCALE, type LiveMember, type Played, type Row } from "./engine";

export type People = Record<string, Person>;
/** Couleurs des choix, les mêmes en répondant et dans les résultats. */
export const COLORS = ["#FFC6D3", "#BFE3F5", "#CDEBB5", "#E2D6FF", "#FFE38A", "#FFCFA3"];
export const membersOf = (people: People): LiveMember[] => Object.entries(people).map(([id, p]) => ({ id, name: p.name }));
export const nameOf = (people: People, me: string, id: string) => (id === me ? "Moi" : (people[id]?.name ?? "Ancien membre"));

export function Face({ people, id, size }: { people: People; id: string; size: number }) {
  return <Avatar url={people[id]?.url} character={people[id]?.character} name={people[id]?.name ?? "?"} size={size} />;
}

/**
 * Résultat d'une question : une ligne par réponse, sa barre et les visages de ceux qui l'ont donnée.
 * `onMark` : l'animateur est en train de désigner la bonne réponse, toucher une ligne la choisit (ou la retire).
 */
export function Results({ played, people, me, onMark }: { played: Played; people: People; me: string; onMark?: (key: string) => void }) {
  const { q, answers, correct } = played;
  const members = membersOf(people);
  const rows = rowsOf(q, answers, members);
  if (!answers.length) return <p className="text-sm text-zinc-500">Personne n&apos;a répondu.</p>;

  if (q.kind === "scale") {
    const avg = answers.reduce((n, a) => n + Number(a.content), 0) / answers.length;
    return (
      <div className="sticker space-y-4 p-4">
        <div className="text-center">
          <p className="font-display text-6xl font-extrabold leading-none tabular-nums">{avg.toFixed(1).replace(".", ",")}</p>
          <p className="mt-1 text-sm font-bold text-zinc-500">de moyenne sur {SCALE}</p>
        </div>
        <span className="block h-4 overflow-hidden rounded-full border-2 border-ink bg-white"><span className="live-bar block h-full bg-[#FFD54A]" style={{ width: `${(avg / SCALE) * 100}%` }} /></span>
        <ul className="rows">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center gap-3 py-2">
              <span className="w-8 text-center font-display text-2xl font-extrabold tabular-nums">{r.label}</span>
              <span className="flex flex-1 flex-wrap gap-x-3 gap-y-1">
                {r.voters.map((v) => <span key={v} className={`flex items-center gap-1 text-sm ${v === me ? "font-extrabold" : "font-semibold"}`}><Face people={people} id={v} size={26} />{nameOf(people, me, v)}</span>)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (q.kind === "rank") {
    const label = new Map(pickable(q, members, "").map((m) => [m.id, q.options ? m.name : nameOf(people, me, m.id)]));
    return (
      <div className="space-y-3">
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.key} className="sticker flex items-center gap-3 rounded-2xl p-2.5">
              <span className="w-7 text-center font-display text-xl font-extrabold">{i + 1}</span>
              {r.ids && <Face people={people} id={r.ids[0]} size={32} />}
              <span className="min-w-0 flex-1 truncate font-semibold">{label.get(r.key)}</span>
              {r.avg != null && <span className="text-xs tabular-nums text-zinc-500">moyenne {r.avg.toFixed(1).replace(".", ",")}</span>}
            </li>
          ))}
        </ol>
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold">Le classement de chacun</summary>
          <div className="rows mt-2">
            {answers.map((a) => (
              <div key={a.user_id} className="py-2">
                <p className="font-semibold">{nameOf(people, me, a.user_id)}</p>
                <p className="text-zinc-600">{(parseList(a.content) ?? []).map((id, i) => `${i + 1}. ${label.get(id) ?? "?"}`).join(" · ")}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    );
  }

  const max = Math.max(1, ...rows.map((r) => r.voters.length));
  const title = (r: Row) => r.label ?? r.ids!.map((id) => nameOf(people, me, id)).join(" & ");
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => {
        const good = correct.includes(r.key);
        const body = (
          <>
            <span className="flex items-center gap-2.5">
              {r.ids && <span className="flex shrink-0 -space-x-2">{r.ids.map((id) => <Face key={id} people={people} id={id} size={32} />)}</span>}
              <span className="min-w-0 flex-1 break-words font-display text-lg font-bold leading-tight">{title(r)}</span>
              {good && <span className="shrink-0 rounded-full border-2 border-ink bg-[#93D673] px-2 py-0.5 text-xs font-extrabold">Bonne réponse</span>}
              <span className="shrink-0 font-display text-xl font-extrabold tabular-nums">{r.voters.length}</span>
            </span>
            <span className="mt-2 flex items-center gap-2">
              <span className="h-3.5 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-ink bg-white">
                <span className="live-bar block h-full" style={{ width: `${(r.voters.length / max) * 100}%`, background: good ? "#93D673" : COLORS[(q.kind === "choice" ? Number(r.key) : i) % COLORS.length] }} />
              </span>
            </span>
            {r.voters.length > 0 && (
              <span className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1">
                {r.voters.map((v) => (
                  <span key={v} className={`flex items-center gap-1 text-xs ${v === me ? "font-extrabold" : "font-semibold text-zinc-600"}`}>
                    <Face people={people} id={v} size={22} />{nameOf(people, me, v)}
                  </span>
                ))}
              </span>
            )}
          </>
        );
        const cls = `sticker block w-full rounded-2xl p-3 text-left ${good ? "bg-[#EEF9E6]" : ""}`;
        return (
          <li key={r.key}>
            {onMark
              ? <button type="button" aria-pressed={good} onClick={() => onMark(r.key)} className={`${cls} ring-4 ring-[#FFD54A]`}>{body}</button>
              : <div className={cls}>{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/** Classement (seulement quand au moins une bonne réponse est connue). */
export function Scores({ scores, people, me }: { scores: { total: number; rows: { id: string; pts: number; rank: number }[] }; people: People; me: string }) {
  return (
    <section>
      <h3 className="tape tape-leaf mb-3">Classement</h3>
      <ol className="sticker rows px-4 py-1">
        {scores.rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2">
            <span className="w-6 text-center font-display text-lg font-extrabold">{r.rank + 1}</span>
            <Face people={people} id={r.id} size={30} />
            <span className={`min-w-0 flex-1 truncate ${r.id === me ? "font-extrabold" : "font-semibold"}`}>{nameOf(people, me, r.id)}</span>
            <span className="font-display text-lg font-extrabold tabular-nums">{r.pts}<span className="text-sm text-zinc-500"> / {scores.total}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
