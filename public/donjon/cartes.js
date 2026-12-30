// Les cartes : chaque bonus d'une partie en est une. On compose un deck avant de partir, et tout ce que le jeu propose en est tiré.
// Pur, sans affichage : partagé par le navigateur et le serveur, comme sim.js.

/** max : exemplaires utiles dans une partie (3 par défaut). from : étape de l'histoire à partir de laquelle on peut la trouver. flat : elle n'a pas de niveau. */
export const POWERS = {
  double: { name: "Double attaque", desc: "Un tir de plus, mais tu tires 15 % moins vite. À l'épée : +50 % de dégâts." },
  rebond: { name: "Rebond", desc: "Tes tirs rebondissent sur les murs, en perdant 30 % de leur force. À l'épée : portée +25 %." },
  feu: { name: "Feu", desc: "Brûle les monstres : 4 dégâts par seconde, pendant 3 secondes." },
  glace: { name: "Glace", desc: "Ralentit les monstres touchés pendant une seconde et demie." },
  vol: { name: "Vol de vie", desc: "Chaque monstre vaincu te rend 3 points de vie." },
  vitesse: { name: "Vitesse", desc: "Attaque 25 % plus vite." },
  epines: { name: "Épines", desc: "Deux épines tournent autour de toi et blessent les monstres." },
  critique: { name: "Coup critique", desc: "Un coup sur six fait le double de dégâts." },
  armure: { name: "Armure", desc: "Tu encaisses 12 % de moins." },
  vigueur: { name: "Vigueur", desc: "+25 points de vie, tout de suite." },
  foudre: { name: "Foudre", desc: "Régulièrement, ton attaque appelle un éclair." },
  venin: { name: "Venin", desc: "Chaque coup empoisonne un peu plus le monstre." },
  vent: { name: "Vent", desc: "Tes coups repoussent les monstres.", from: 14 },
  lumiere: { name: "Lumière", desc: "Un coup sur quatre éblouit le monstre et l'arrête un instant.", from: 14 },
  aimant: { name: "Aimant", desc: "Le butin vient de loin et l'expérience compte 20 % de plus." },
  perce: { name: "Perce", desc: "Tes tirs traversent un monstre de plus, en perdant un tiers de leur force. À l'épée : +15 % de dégâts." },
  dos: { name: "Dans le dos", desc: "Tu tires aussi derrière toi. À l'épée : tu frappes tout autour.", max: 1, from: 32 },
  second: { name: "Second souffle", desc: "Une fois, tu te relèves au lieu de tomber.", max: 1, from: 25 },
  rage: { name: "Rage", desc: "Plus tu es blessé, plus tu frappes fort.", from: 43 },
  elan: { name: "Élan", desc: "Ta ruée blesse et se recharge plus vite." },
  floraison: { name: "Floraison", desc: "Les monstres vaincus éclatent et blessent leurs voisins." },
  garde: { name: "Garde", desc: "Bloque un coup toutes les 14 secondes.", max: 1, from: 15 },
  fournaise: { name: "Fournaise", desc: "Un coup sur cinq fait jaillir des flammes sur les monstres voisins.", from: 36 },
  banquise: { name: "Banquise", desc: "Un monstre vaincu gèle tous ceux qui l'entourent.", from: 22 },
  tonnerre: { name: "Tonnerre", desc: "Toutes les 4 secondes, la foudre tombe sur le monstre le plus solide.", from: 57 },
  spores: { name: "Spores", desc: "Un monstre vaincu empoisonne tous ceux qui l'entourent.", from: 47 },
  rafale: { name: "Rafale", desc: "Ta ruée souffle et blesse les monstres autour de toi.", from: 69 },
  aube: { name: "Aube", desc: "+30 % de dégâts pendant les 6 premières secondes de chaque salle.", from: 103 },
  prisme: { name: "Prisme", desc: "Tes coups font 40 % de plus sur un monstre qui craint un de tes éléments.", from: 97 },
  achever: { name: "Achever", desc: "+50 % de dégâts sur un monstre à moins d'un tiers de sa vie.", from: 12 },
  rosee: { name: "Rosée", desc: "Rend 6 % de ta vie à chaque nouvelle salle.", from: 19 },
  lancee: { name: "Contre-pied", desc: "Le coup qui suit une ruée fait +80 %.", from: 39 },
  riposte: { name: "Riposte", desc: "Quand on te blesse, tout ce qui t'entoure est blessé aussi.", from: 29 },
  chasse: { name: "Chasse", desc: "+4 % de dégâts par monstre vaincu dans la salle, jusqu'à dix.", from: 52 },
  acharne: { name: "Acharnement", desc: "Chaque coup sur un même monstre fait 5 % de plus que le précédent.", from: 63 },
  malice: { name: "Malice", desc: "+12 % de dégâts pour chaque mal du monstre : feu, poison, froid.", from: 79 },
  verre: { name: "Verre", desc: "+40 % de dégâts, mais tu encaisses 30 % de plus.", from: 91 },
  eventail: { name: "Main pleine", desc: "Une carte de plus à chaque choix.", max: 1, flat: true, from: 117 },
  reflet: { name: "Reflet", desc: "La prochaine carte que tu prends compte double.", max: 1, flat: true, from: 142 },
  cueillette: { name: "Cueillette", desc: "Les monstres laissent deux fois plus souvent un cœur.", from: 74 },
  face: { name: "Face à face", desc: "+25 % de dégâts quand il ne reste qu'un monstre.", from: 85 },
  carrure: { name: "Carrure", desc: "+5 % de dégâts pour 50 points de vie maximale, jusqu'à +40 %.", from: 110 },
  contagion: { name: "Contagion", desc: "Un monstre vaincu passe son feu, son poison et son froid à ses voisins.", from: 125, max: 1 },
  sursis: { name: "Dos au mur", desc: "Sous un tiers de ta vie, tu encaisses 25 % de moins.", from: 133 },
  enracine: { name: "Enraciné", desc: "+25 % de dégâts après une seconde sans bouger.", from: 152 },
  detonation: { name: "Détonation", desc: "Une touche sur dix éclate et blesse les monstres autour.", from: 166 },
  soif: { name: "Soif", desc: "Un coup critique te rend 0,5 % de ta vie.", from: 182 },
};
/** Les six éléments. Une carte prise donne le sien à tous tes coups. */
export const ELEMENTS = {
  feu: { le: "le feu", c: "#ef7d3a", of: ["feu", "fournaise"] }, glace: { le: "la glace", c: "#5b9fe0", of: ["glace", "banquise"] }, foudre: { le: "la foudre", c: "#8fb8ff", of: ["foudre", "tonnerre"] },
  venin: { le: "le poison", c: "#8fc94a", of: ["venin", "spores"] }, vent: { le: "le vent", c: "#7fd0c0", of: ["vent", "rafale"] }, lumiere: { le: "la lumière", c: "#ffd45e", of: ["lumiere", "aube"] },
};
export const elementOf = (k) => Object.keys(ELEMENTS).find((e) => ELEMENTS[e].of.includes(k)) ?? "";
/** Les types de monstres : ce que chacun craint (×1,5), et ce à quoi il résiste (×0,75, si tu n'as que ça). */
export const TYPES = {
  pierre: { name: "Pierre", craint: "vent", tient: "foudre" }, eau: { name: "Eau", craint: "foudre", tient: "glace" }, plante: { name: "Plante", craint: "feu", tient: "venin" }, feu: { name: "Feu", craint: "glace", tient: "feu" },
  glace: { name: "Glace", craint: "feu", tient: "glace" }, insecte: { name: "Insecte", craint: "venin", tient: "vent" }, air: { name: "Air", craint: "foudre", tient: "vent" }, ombre: { name: "Ombre", craint: "lumiere", tient: "venin" },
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
  epidemie: { of: ["contagion", "spores"], name: "Épidémie", desc: "La contagion et les spores portent deux fois plus loin." },
  poudre: { of: ["detonation", "feu"], name: "Poudrière", desc: "Tes détonations mettent le feu." },
  carnage: { of: ["soif", "rage"], name: "Carnage", desc: "La soif rend deux fois plus de vie." },
};
/** La famille d'une carte : frappe (rouge), nature (verte), vie (bleue), chance (dorée), ombre. C'est la couleur de son cadre, et ce que comptent les reliques. */
const KINDS = { nature: ["feu", "glace", "venin", "foudre", "floraison", "epines", "malice", "vent", "lumiere", "fournaise", "banquise", "tonnerre", "spores", "rafale", "aube", "prisme", "contagion", "detonation"], vie: ["vol", "armure", "vigueur", "second", "garde", "rosee", "riposte", "sursis", "soif"], chance: ["aimant", "eventail", "reflet", "cueillette"], ombre: ["ronce"] };
export const kindOf = (k) => Object.keys(KINDS).find((f) => KINDS[f].includes(k)) ?? "frappe";
export const MAX_STACK = 3, DECK = 12, LEAST = 8;
/** Ce que le jeu découvre peu à peu : l'étape de l'histoire à partir de laquelle chaque chose existe. Une nouveauté à la fois, étalées sur les trois premiers mondes ; ensuite, les cartes (from), les reliques, les runes et les charmes prennent le relais jusqu'au bout du voyage. Le défi du jour est fermé pour l'instant : le rouvrir, c'est lui remettre une étape ici, et son annonce dans NEUF (game.js). */
export const OUVRE = { cartes: 2, heros: 3, carnet: 8, deck: 11, elements: 14, reliques: 17, greffe: 21, runes: 28, charmes: 34, chemins: 44, abime: 55 };
/** Les premières cartes : quatre paquets de trois, toutes à garder, au bout de ces niveaux-là. Avec la douzième, le deck est plein et l'on peut commencer à le composer. Le cinquième paquet complète les éléments. */
export const CADEAUX = { 1: ["double", "feu", "vitesse"], 3: ["critique", "vol", "glace"], 6: ["armure", "epines", "vigueur"], 10: ["rebond", "foudre", "floraison"], 13: ["vent", "lumiere", "venin"] };
export const FIRST = Object.keys(CADEAUX).filter((l) => l < OUVRE.deck).flatMap((l) => CADEAUX[l]);
export const isCard = (k) => typeof k === "string" && Object.hasOwn(POWERS, k);
/** Combien d'exemplaires d'une carte le deck accepte, si on les possède (game.js y veille). */
export const most = (k) => POWERS[k].max ?? MAX_STACK;
export const tally = (deck) => { const o = {}; for (const k of deck) o[k] = (o[k] ?? 0) + 1; return o; };
/** Un deck reçu du navigateur ou du réseau : lui-même s'il est permis (vide au tout début), sinon celui du départ. */
export function deckOf(l) { if (!Array.isArray(l) || l.length > DECK || !l.every(isCard)) return [...FIRST]; const c = tally(l); return Object.keys(c).every((k) => c[k] <= most(k)) ? [...l] : [...FIRST]; }
export const levelsOf = (o) => Object.fromEntries(Object.keys(POWERS).flatMap((k) => (!POWERS[k].flat && Number.isSafeInteger(o?.[k]) && o[k] > 0 ? [[k, Math.min(999, o[k])]] : [])));
/** Exemplaires en trop qu'il faut pour passer du niveau `l` au suivant. Aucun maximum. */
export const upgrade = (l) => 2 + l;
/** Ce qu'apporte le niveau d'une carte. Celles qui agissent sur la vitesse ou la défense plafonnent à +50 %, sinon plus rien ne te toucherait. */
const SOFT = ["vitesse", "armure", "second", "garde"];
/** or : la part de dorées parmi les exemplaires pris, de 0 à 1. */
export const boost = (k, l, or = 0) => (SOFT.includes(k) ? 1 + (0.5 * (l + 5 * or)) / (l + 5 + 5 * or) : (1 + 0.1 * l) * (1 + 0.5 * or));
/** Les cartes dorées : de vrais exemplaires, moitié plus forts. Une sur cent dans les paquets. La liste compte chaque exemplaire possédé. */
export const OR = 0.01, doreesOf = (l) => (Array.isArray(l) ? l.filter((k, i) => isCard(k) && !POWERS[k].flat && l.slice(0, i).filter((o) => o === k).length < most(k)) : []);
export const doree = (l, owned, rnd = Math.random) => l.find((k) => rnd() < OR && !POWERS[k].flat && owned.filter((o) => o === k).length < most(k)) ?? "";
/** Trois cartes à gagner, parmi celles que l'étape `far` permet ; au moins une nouvelle tant qu'il en reste. */
export function booster(far, owned, rnd = Math.random) {
  const out = [], pull = (l) => l.length && out.push(l[Math.floor(rnd() * l.length)]), can = Object.keys(POWERS).filter((k) => (POWERS[k].from ?? 0) <= far && !(POWERS[k].flat && owned.includes(k)));
  pull(can.filter((k) => !owned.includes(k))); while (out.length < 3) pull(can.filter((k) => !out.includes(k))); return out;
}
