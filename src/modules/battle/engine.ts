// Battle : règles pures (testées dans tests/unit/battle.test.ts). Tout le déroulé se déduit de starts_at,
// de l'arbre figé à la fin des propositions, des votes et des mises : pas d'état « en cours » stocké.

export const HOUR = 3_600_000;
export const PROPOSAL_MS = 48 * HOUR; // 2 jours pour proposer
export const DUEL_MS = 24 * HOUR; // un duel par jour
/** Première battle de chaque salle : jeudi 10 décembre 2026, 16 h (Paris). */
export const LAUNCH = Date.parse("2026-12-10T16:00:00+01:00");

/** Clé qui fusionne les propositions identiques : « La Fraise », « fraises », « fraise » → « fraise ». */
export function normalize(label: string) {
  let s = label
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "' ")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(/^(le|la|les|l'|un|une|des|du|de la|de l'|the|a|an) /, "").replace(/'/g, "").replace(/\s+/g, " ").trim();
  // Pluriel simple, mot par mot (les mots courts restent tels quels : « bus », « gaz »…).
  return s.split(" ").map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w)).join(" ");
}

export type Proposal = { user_id: string; label: string; key: string; updated_at: string };
export type Entry = { key: string; label: string; by: string[] };

/** Entrées distinctes : l'intitulé affiché est celui de la première personne à l'avoir proposé. */
export function entries(proposals: Proposal[]): Entry[] {
  const out = new Map<string, Entry>();
  for (const p of [...proposals].sort((a, b) => a.updated_at.localeCompare(b.updated_at))) {
    const e = out.get(p.key);
    if (e) e.by.push(p.user_id);
    else out.set(p.key, { key: p.key, label: p.label, by: [p.user_id] });
  }
  return [...out.values()];
}

/**
 * Arbre de départ à partir des clés déjà mélangées : complété à une puissance de 2 avec des « qualifiés d'office »
 * (null), placés d'abord dans les premières paires pour qu'un null ne rencontre jamais un autre null.
 */
export function buildBracket(keys: string[]): (string | null)[] {
  if (keys.length < 2) return [...keys];
  let size = 1;
  while (size < keys.length) size *= 2;
  const byes = size - keys.length;
  const out: (string | null)[] = [];
  let i = 0;
  for (let p = 0; p < size / 2; p++) {
    out.push(keys[i++]);
    out.push(p < byes ? null : keys[i++]);
  }
  return out;
}

/** Mélange (Fisher-Yates) avec un tirage fourni (Math.random par défaut). */
export function shuffle<T>(xs: T[], rand = Math.random) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Slot = { key: string } | { duel: number } | null;
export type Vote = { duel: number; user_id: string; key: string };
export type Stake = { duel: number; user_id: string; key: string; coins: number };
export type Duel = {
  index: number;
  round: number;
  /** Nom du tour : « Finale », « Demi-finale »… */
  roundName: string;
  /** Concurrents (undefined tant que le duel précédent n'est pas fini : `fromA` / `fromB` disent lequel). */
  a?: string;
  b?: string;
  fromA?: number;
  fromB?: number;
  startsAt: number;
  endsAt: number;
  status: "done" | "live" | "next";
  votes: Record<string, number>;
  coins: Record<string, number>;
  winner?: string;
  /** Comment le gagnant a été départagé. */
  by?: "votes" | "coins" | "luck";
};

/** Nombre déterministe dans [0, 1) tiré d'une chaîne (pour un tirage au sort qui ne change pas à chaque affichage). */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 2 ** 32;
}

const ROUND_NAMES = ["Finale", "Demi-finale", "Quart de finale", "Huitième de finale"];

/**
 * Déroulé complet de la battle à l'instant `now` : duels (un par jour, à la suite des propositions), vainqueurs,
 * fin de la battle et champion. `seed` (l'id de la battle) fixe les tirages au sort en cas d'égalité parfaite.
 */
export function resolve(
  { startsAt, bracket, votes = [], stakes = [], seed = "", now = Date.now() }:
  { startsAt: number; bracket: (string | null)[]; votes?: Vote[]; stakes?: Stake[]; seed?: string; now?: number },
) {
  const first = startsAt + PROPOSAL_MS;
  // 1. La forme de l'arbre (indépendante des votes).
  const shape: { a: Slot; b: Slot; round: number }[] = [];
  let slots: Slot[] = bracket.map((k) => (k ? { key: k } : null));
  let round = 0;
  while (slots.length > 1) {
    const next: Slot[] = [];
    for (let i = 0; i < slots.length; i += 2) {
      const [x, y] = [slots[i], slots[i + 1] ?? null];
      if (!x || !y) next.push(x ?? y);
      else {
        shape.push({ a: x, b: y, round });
        next.push({ duel: shape.length - 1 });
      }
    }
    slots = next;
    round++;
  }
  const rounds = shape.length ? shape[shape.length - 1].round + 1 : 0;

  // 2. Les résultats, duel après duel.
  const duels: Duel[] = [];
  const keyOf = (s: Slot) => (!s ? undefined : "key" in s ? s.key : duels[s.duel]?.winner);
  shape.forEach(({ a: sa, b: sb, round: r }, index) => {
    const a = keyOf(sa), b = keyOf(sb);
    const startsAt = first + index * DUEL_MS, endsAt = startsAt + DUEL_MS;
    const count = (list: { key: string; n: number }[]) => {
      const out: Record<string, number> = {};
      for (const k of [a, b]) if (k) out[k] = list.filter((x) => x.key === k).reduce((s, x) => s + x.n, 0);
      return out;
    };
    const v = count(votes.filter((x) => x.duel === index).map((x) => ({ key: x.key, n: 1 })));
    const c = count(stakes.filter((x) => x.duel === index).map((x) => ({ key: x.key, n: x.coins })));
    const d: Duel = {
      index, round: r, roundName: ROUND_NAMES[rounds - 1 - r] ?? `Tour ${r + 1}`,
      a, b, fromA: sa && "duel" in sa ? sa.duel : undefined, fromB: sb && "duel" in sb ? sb.duel : undefined,
      startsAt, endsAt, status: now >= endsAt ? "done" : now >= startsAt ? "live" : "next", votes: v, coins: c,
    };
    if (d.status === "done" && a && b) {
      if (v[a] !== v[b]) Object.assign(d, { winner: v[a] > v[b] ? a : b, by: "votes" });
      else if (c[a] !== c[b]) Object.assign(d, { winner: c[a] > c[b] ? a : b, by: "coins" });
      else Object.assign(d, { winner: hash01(`${seed}:${index}`) < 0.5 ? a : b, by: "luck" });
    }
    duels.push(d);
  });

  const endsAt = first + shape.length * DUEL_MS;
  const champion = now >= endsAt ? keyOf(slots[0] ?? null) : undefined;
  return { duels, endsAt, champion, live: duels.find((d) => d.status === "live") };
}

export type Phase = "soon" | "proposals" | "duels" | "done";
/** Où en est la battle (l'arbre n'est connu qu'à la fin des propositions). */
export function phaseOf(startsAt: number, endsAt: number | null, now = Date.now()): Phase {
  if (now < startsAt) return "soon";
  if (now < startsAt + PROPOSAL_MS) return "proposals";
  return endsAt !== null && now >= endsAt ? "done" : "duels";
}

/** Combien de mise au plus en une fois. */
export const MAX_STAKE = 5_000;
