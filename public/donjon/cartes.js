// Les cartes : chaque bonus d'une partie en est une. On compose un deck avant de partir, et tout ce que le jeu propose en est tiré.
// Pur, sans affichage : partagé par le navigateur et le serveur, comme sim.js.

/** max : exemplaires utiles dans une partie (3 par défaut). from : étape de l'histoire à partir de laquelle on peut la trouver. flat : elle n'a pas de niveau. */
export const POWERS = {
  double: { name: "Double attaque", desc: "Un tir de plus. À l'épée : +50 % de dégâts." },
  rebond: { name: "Rebond", desc: "Tes tirs rebondissent sur les murs. À l'épée : portée +25 %." },
  feu: { name: "Feu", desc: "Brûle les monstres pendant 3 secondes." },
  glace: { name: "Glace", desc: "Ralentit les monstres touchés." },
  vol: { name: "Vol de vie", desc: "Chaque monstre vaincu te rend de la vie." },
  vitesse: { name: "Vitesse", desc: "Attaque 25 % plus vite." },
  epines: { name: "Épines", desc: "Deux épines tournent autour de toi et blessent les monstres." },
  critique: { name: "Coup critique", desc: "Un coup sur six fait le double de dégâts." },
  armure: { name: "Armure", desc: "Tu encaisses 12 % de moins." },
  vigueur: { name: "Vigueur", desc: "+25 points de vie, tout de suite." },
  foudre: { name: "Foudre", desc: "Régulièrement, ton attaque appelle un éclair." },
  venin: { name: "Venin", desc: "Chaque coup empoisonne un peu plus le monstre." },
  aimant: { name: "Aimant", desc: "Le butin vient de loin et l'expérience compte 20 % de plus." },
  perce: { name: "Perce", desc: "Tes tirs traversent un monstre de plus. À l'épée : +15 % de dégâts." },
  dos: { name: "Dans le dos", desc: "Tu tires aussi derrière toi. À l'épée : tu frappes tout autour.", max: 1 },
  second: { name: "Second souffle", desc: "Une fois, tu te relèves au lieu de tomber.", max: 1 },
  rage: { name: "Rage", desc: "Plus tu es blessé, plus tu frappes fort." },
  elan: { name: "Élan", desc: "Ta ruée blesse et se recharge plus vite." },
  floraison: { name: "Floraison", desc: "Les monstres vaincus éclatent et blessent leurs voisins." },
  garde: { name: "Garde", desc: "Bloque un coup toutes les 14 secondes.", max: 1 },
  achever: { name: "Achever", desc: "+50 % de dégâts sur un monstre presque vaincu.", from: 3 },
  rosee: { name: "Rosée", desc: "Rend 6 % de ta vie à chaque nouvelle salle.", from: 4 },
  lancee: { name: "Contre-pied", desc: "Le coup qui suit une ruée fait +80 %.", from: 6 },
  riposte: { name: "Riposte", desc: "Quand on te blesse, tout ce qui t'entoure est blessé aussi.", from: 8 },
  chasse: { name: "Chasse", desc: "+4 % de dégâts par monstre vaincu dans la salle, jusqu'à dix.", from: 10 },
  acharne: { name: "Acharnement", desc: "Chaque coup sur un même monstre fait 5 % de plus que le précédent.", from: 13 },
  malice: { name: "Malice", desc: "+12 % de dégâts pour chaque mal du monstre : feu, poison, froid.", from: 16 },
  verre: { name: "Verre", desc: "+40 % de dégâts, mais tu encaisses 30 % de plus.", from: 19 },
  eventail: { name: "Main pleine", desc: "Une carte de plus à chaque choix.", max: 1, flat: true, from: 23 },
  reflet: { name: "Reflet", desc: "La prochaine carte que tu prends compte double.", max: 1, flat: true, from: 27 },
};
/** Une carte qui ne sert à rien, glissée dans le deck par certains pactes. La prendre l'enlève. */
export const RONCE = { ronce: { name: "Ronce", desc: "Elle ne fait rien. La prendre l'enlève de ton deck." } };
/** Deux cartes qui vont ensemble en font une troisième, gratuite. */
export const FUSIONS = {
  brasier: { of: ["feu", "floraison"], name: "Feu de forêt", desc: "Les monstres qui éclatent mettent le feu." },
  grele: { of: ["foudre", "glace"], name: "Grêle", desc: "Tes éclairs gèlent." },
  sangsue: { of: ["venin", "vol"], name: "Sangsue", desc: "Un monstre empoisonné rend trois fois plus de vie." },
  roncier: { of: ["epines", "elan"], name: "Roncier", desc: "Deux épines de plus." },
  couperet: { of: ["critique", "achever"], name: "Couperet", desc: "Un coup critique achève un monstre sous le quart de sa vie." },
  tessons: { of: ["verre", "riposte"], name: "Tessons", desc: "Ta riposte fait trois fois plus mal." },
  hallali: { of: ["chasse", "acharne"], name: "Hallali", desc: "La chasse continue d'une salle à l'autre." },
  source: { of: ["rosee", "vigueur"], name: "Source", desc: "La rosée soigne deux fois plus." },
};
export const MAX_STACK = 3, DECK = 12, LEAST = 8;
export const START = ["double", "rebond", "feu", "glace", "vol", "vitesse", "epines", "critique", "armure", "vigueur"];
export const FIRST = [...START, "vitesse", "vigueur"];
export const isCard = (k) => typeof k === "string" && Object.hasOwn(POWERS, k);
/** Combien d'exemplaires d'une carte le deck accepte. */
export const most = (k) => POWERS[k].max ?? MAX_STACK;
export const tally = (deck) => { const o = {}; for (const k of deck) o[k] = (o[k] ?? 0) + 1; return o; };
/** Un deck reçu du navigateur ou du réseau : lui-même s'il est permis, sinon celui du départ. */
export function deckOf(l) { if (!Array.isArray(l) || l.length < LEAST || l.length > DECK || !l.every(isCard)) return [...FIRST]; const c = tally(l); return Object.keys(c).every((k) => c[k] <= most(k)) ? [...l] : [...FIRST]; }
export const levelsOf = (o) => Object.fromEntries(Object.keys(POWERS).flatMap((k) => (!POWERS[k].flat && Number.isSafeInteger(o?.[k]) && o[k] > 0 ? [[k, Math.min(999, o[k])]] : [])));
/** Exemplaires en trop qu'il faut pour passer du niveau `l` au suivant. Aucun maximum. */
export const upgrade = (l) => 2 + l;
/** Ce qu'apporte le niveau d'une carte. Celles qui agissent sur la vitesse ou la défense plafonnent à +50 %, sinon plus rien ne te toucherait. */
const SOFT = ["vitesse", "armure", "second", "garde"];
export const boost = (k, l) => (SOFT.includes(k) ? 1 + (0.5 * l) / (l + 5) : 1 + 0.1 * l);
/** Trois cartes à gagner, parmi celles que l'étape `far` permet ; au moins une nouvelle tant qu'il en reste. */
export function booster(far, owned, rnd = Math.random) {
  const out = [], pull = (l) => l.length && out.push(l[Math.floor(rnd() * l.length)]), can = Object.keys(POWERS).filter((k) => (POWERS[k].from ?? 0) <= far && !(POWERS[k].flat && owned.includes(k)));
  pull(can.filter((k) => !owned.includes(k))); while (out.length < 3) pull(can.filter((k) => !out.includes(k))); return out;
}
