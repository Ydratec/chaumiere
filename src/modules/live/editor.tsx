"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { deleteSet, launchSet, saveSet } from "./actions";
import type { SetRow } from "./data";
import { hasOptions, MAX_QUESTIONS, maxOptions, questionError, SECONDS, type Kind, type LiveQ } from "./engine";

const FORMATS: [Kind, string, string][] = [
  ["choice", "Choix", "Qui gagnera le Tournoi des Six Nations ?"],
  ["vote", "Vote", "Qui de nous changera de travail cette année ?"],
  ["open", "Ouverte", "Quel sera le film de l'année ?"],
  ["with", "Avec qui", "Avec qui partirais-tu en vacances ?"],
  ["duo", "Duo", "Quel duo pour organiser le prochain week-end ?"],
  ["rank", "Classement", "Classe-nous : qui… le plus ?"],
  ["scale", "Curseur", "À combien es-tu motivé pour ce soir ?"],
];
type Item = LiveQ & { id: number };

/** Écrire son questionnaire. Tout s'enregistre au fur et à mesure ; « Lancer » ouvre la partie pour la salle. */
export function LiveEditor({ roomId, members, set }: { roomId: string; members: number; set: SetRow }) {
  const router = useRouter();
  const nextId = useRef(set.questions.length);
  const [title, setTitle] = useState(set.title);
  const [seconds, setSeconds] = useState(set.seconds);
  const [items, setItems] = useState<Item[]>(() => set.questions.map((q, id) => ({ ...q, id })));
  const [status, setStatus] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");
  const [show, setShow] = useState(false); // montre ce qui manque, après un premier essai de lancement
  const [pending, start] = useTransition();
  const dirty = useRef(false);

  const save = async () => {
    dirty.current = false;
    setStatus("saving");
    const r = await saveSet(roomId, set.id, { title, seconds, questions: items }).catch(() => ({ error: "Pas de réseau : pas enregistré." }));
    setStatus(r.error ? "" : "saved");
    setError(r.error ?? "");
    if (r.error) dirty.current = true;
    return !r.error;
  };
  const autosave = useEffectEvent(() => { if (dirty.current) void save(); });
  useEffect(() => {
    const t = setTimeout(() => autosave(), 700);
    return () => clearTimeout(t);
  }, [title, seconds, items]);
  useEffect(() => () => autosave(), []); // on quitte la page juste après avoir écrit

  const touch = () => { dirty.current = true; };
  const patch = (id: number, p: Partial<LiveQ>) => { touch(); setItems((all) => all.map((q) => (q.id === id ? { ...q, ...p } : q))); };
  const setKind = (q: Item, kind: Kind) => patch(q.id, { kind, options: kind === "choice" ? (q.options ?? ["", ""]).slice(0, maxOptions(kind)) : undefined, answer: undefined });
  const add = () => {
    touch();
    const kind = items.at(-1)?.kind ?? "choice";
    const id = nextId.current++;
    setItems([...items, { id, kind, text: "", ...(kind === "choice" ? { options: ["", ""] } : {}) }]);
  };
  const remove = (id: number) => { touch(); setItems(items.filter((q) => q.id !== id)); };
  const move = (i: number, d: number) => {
    touch();
    const all = [...items];
    [all[i], all[i + d]] = [all[i + d], all[i]];
    setItems(all);
  };
  const trimmed = (q: LiveQ): LiveQ => ({ ...q, text: q.text.trim(), options: q.options?.map((o) => o.trim()) });
  const launch = () => start(async () => {
    setShow(true);
    const bad = items.findIndex((q) => questionError(trimmed(q), members));
    if (bad >= 0) return void document.getElementById(`q-${items[bad].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (!(await save())) return;
    const r = await launchSet(roomId, set.id);
    if (r.error) return setError(r.error);
    router.push(`/r/${roomId}/live/${r.id}`);
  });
  const chip = (on: boolean) => `rounded-full border-2 border-ink px-3 py-1 font-display text-sm font-bold ${on ? "bg-ink text-white" : "bg-white"}`;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <input value={title} onChange={(e) => { touch(); setTitle(e.target.value); }} maxLength={60} placeholder="Titre (Pronos 2027…)" aria-label="Titre" className="field font-display text-xl font-bold" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Temps par question</span>
          {SECONDS.map((n) => <button key={n} type="button" aria-pressed={seconds === n} onClick={() => { touch(); setSeconds(n); }} className={chip(seconds === n)}>{n ? `${n} s` : "Libre"}</button>)}
        </div>
      </section>

      {items.map((q, i) => {
        const err = show ? questionError(trimmed(q), members) : null;
        const opts = q.options;
        return (
          <section key={q.id} id={`q-${q.id}`} className="sticker space-y-3 p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">Question {i + 1}</h3>
              <div className="flex gap-1.5">
                <Tool label="Monter" d="M12 19V5m-6 6 6-6 6 6" off={i === 0} onClick={() => move(i, -1)} />
                <Tool label="Descendre" d="M12 5v14m-6-6 6 6 6-6" off={i === items.length - 1} onClick={() => move(i, 1)} />
                <Tool label="Supprimer la question" d="M6 6l12 12M18 6L6 18" onClick={() => remove(q.id)} />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FORMATS.map(([k, label]) => <button key={k} type="button" aria-pressed={q.kind === k} onClick={() => q.kind !== k && setKind(q, k)} className={chip(q.kind === k)}>{label}</button>)}
            </div>
            <textarea value={q.text} onChange={(e) => patch(q.id, { text: e.target.value })} maxLength={200} rows={2} placeholder={FORMATS.find(([k]) => k === q.kind)![2]} aria-label={`Question ${i + 1}`} className="field resize-none" />
            {q.kind === "scale" && <p className="text-xs text-zinc-500">Chacun règle un curseur de 0 à 10. Le résultat montre la moyenne et la note de chacun.</p>}
            {q.kind === "rank" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">On classe</span>
                <button type="button" aria-pressed={!opts} onClick={() => patch(q.id, { options: undefined })} className={chip(!opts)}>Les membres</button>
                <button type="button" aria-pressed={!!opts} onClick={() => !opts && patch(q.id, { options: ["", "", ""] })} className={chip(!!opts)}>Ma liste</button>
              </div>
            )}
            {hasOptions(q.kind) && opts && (
              <div className="space-y-2">
                {opts.map((o, j) => {
                  const good = q.answer === String(j);
                  return (
                    <div key={j} className="flex items-center gap-2">
                      {q.kind === "choice" && (
                        <button type="button" aria-pressed={good} aria-label={`Choix ${j + 1} : bonne réponse`} onClick={() => patch(q.id, { answer: good ? undefined : String(j) })}
                          className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink ${good ? "bg-[#93D673]" : "bg-white text-zinc-300"}`}>
                          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                      )}
                      <input value={o} maxLength={60} placeholder={`Choix ${j + 1}`} aria-label={`Choix ${j + 1}`} onChange={(e) => patch(q.id, { options: opts.map((x, k) => (k === j ? e.target.value : x)) })} className="field min-w-0 flex-1 py-2" />
                      {opts.length > (q.kind === "rank" ? 3 : 2) && (
                        <Tool label={`Retirer le choix ${j + 1}`} d="M6 6l12 12M18 6L6 18" onClick={() => patch(q.id, {
                          options: opts.filter((_, k) => k !== j),
                          answer: q.answer === undefined || good ? undefined : String(Number(q.answer) - (Number(q.answer) > j ? 1 : 0)),
                        })} />
                      )}
                    </div>
                  );
                })}
                {opts.length < maxOptions(q.kind) && <button type="button" onClick={() => patch(q.id, { options: [...opts, ""] })} className="btn-soft">Ajouter un choix</button>}
                {q.kind === "choice" && <p className="text-xs text-zinc-500">Coche la bonne réponse seulement s&apos;il y en a une. Pour un prono, tu pourras la désigner plus tard.</p>}
              </div>
            )}
            {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
          </section>
        );
      })}

      {items.length < MAX_QUESTIONS && (
        <button type="button" onClick={add} className="w-full rounded-[1.4rem] border-[2.5px] border-dashed border-ink/50 py-4 font-display text-lg font-bold">Ajouter une question</button>
      )}
      <div className="space-y-2">
        <button type="button" disabled={pending || !items.length} onClick={launch} className="btn w-full">{pending ? "Un instant…" : "Lancer en direct"}</button>
        <p className="min-h-5 text-center text-sm text-zinc-500">{status === "saving" ? "Enregistrement…" : status === "saved" ? "Enregistré" : ""}</p>
        {error && <p role="alert" className="text-center text-sm font-semibold text-red-600">{error}</p>}
      </div>
      <details className="text-center text-sm text-zinc-500">
        <summary className="cursor-pointer">Supprimer ce questionnaire</summary>
        <button type="button" disabled={pending} className="btn-soft mt-2" onClick={() => start(async () => {
          dirty.current = false;
          const r = await deleteSet(roomId, set.id);
          if (r.error) return setError(r.error);
          router.replace(`/r/${roomId}/live`);
        })}>Oui, supprimer</button>
      </details>
    </div>
  );
}

function Tool({ label, d, off, onClick }: { label: string; d: string; off?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={off} onClick={onClick} className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white disabled:opacity-25">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}
