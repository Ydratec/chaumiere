// Combat du donjon : règles pures, sans affichage. Le même fichier tourne dans le navigateur (seul) et sur le serveur (à deux).
// Une partie = create(...) puis step(st, entrées) à pas fixe. Même graine + mêmes entrées = même partie.
import { boost, deckOf, doreesOf, elementOf, FUSIONS, levelsOf, MAX_STACK, OUVRE, POWERS, TYPES } from "./cartes.js";
import { comptes, force, isRelique, PLACES, porte, RELIQUES } from "./reliques.js";
import { awake, branch, drop, SUBS, WAKE_WOOD } from "./branches.js";
import { gesture, spentOn, STYLE, VITE, voiesOf } from "./voies.js";
export const W = 320, H = 576, T = 32, DT = 1 / 60, LEVELS = 20;
/** La porte, en haut au milieu : demi-largeur du passage. GAP : longueur du pont jusqu'à la salle suivante. */
export const GATE = 36, GAP = 80, NEXT = H + GAP;
export const SPEED = 128, HERO_R = 11;

/** Ce que propose un sanctuaire, au milieu du chemin. */
export const AUTEL = {
  "a-soin": { name: "Boire à la source", desc: "Rend 60 % de ta vie." }, "a-force": { name: "Aiguiser ton arme", desc: "+12 % de dégâts jusqu'à la fin." }, "a-don": { name: "Prier l'arbre", desc: "Une carte de ton deck au choix, tout de suite." }, "a-carte": { name: "Arroser tes cartes", desc: "Les cartes que tu as déjà prises gagnent 3 niveaux jusqu'à la fin." },
};
/** Le marchand, payé avec la sève ramassée dans la partie (cost : part de ce que rapporte un niveau), et la table des paris. */
export const SHOP = {
  "m-vie": { name: "Soupe de racines", desc: "Rend 40 % de ta vie.", cost: 0.12 }, "m-force": { name: "Pierre à aiguiser", desc: "+12 % de dégâts jusqu'à la fin.", cost: 0.18 },
  "m-bonus": { name: "Sachet de graines", desc: "Une carte de ton deck au choix.", cost: 0.22 }, "m-tri": { name: "Sécateur", desc: "Retire une carte de ton deck jusqu'à la fin : les autres viendront plus souvent.", cost: 0.08 },
  "m-relique": { name: "Vieux coffret", desc: "Une relique, à choisir parmi trois.", cost: 0.3 },
};
export const BETS = {
  "b-sang": { name: "Donner ton sang", desc: "Tu perds 30 % de ta vie. Tu prends deux cartes de ton deck." }, "b-union": { name: "Manger le fruit noir", desc: "Tu perds la moitié de ta vie. Tu reçois deux cartes qui vont ensemble." },
  "b-os": { name: "Lancer l'os", desc: "Une chance sur deux : +35 % de dégâts jusqu'à la fin, ou la moitié de ta vie en moins." },
};
export const RIEN = { rien: { name: "Passer ton chemin", desc: "" } };
/** Ce qu'on propose entre deux salles, à l'écran. inconnu : on ne sait qu'après. off : désactivé pour l'instant, il suffit de l'enlever pour le remettre. */
export const PATHS = { elite: { name: "Combat rude", desc: "des champions, et une relique à la clé", off: true }, marchand: { name: "Marchand", desc: "il se paie en sève" }, pari: { name: "Pari", desc: "de la vie contre un gros bonus", off: true }, relique: { name: "Relique", desc: "à choisir parmi trois" }, inconnu: { name: "Inconnu", desc: "tu verras bien" } };
/** Les runes, à graver sur une arme : une seule par arme. at : le niveau de l'histoire dont le chef la donne. */
export const RUNES = {
  sillage: { name: "Sillage", desc: "Ta ruée laisse du feu derrière toi.", at: 20 },
  echo: { name: "Écho", desc: "Après une ruée, ta première attaque part deux fois.", at: 35 },
  marche: { name: "Marche", desc: "Tu attaques aussi en marchant, mais 40 % moins fort. À l'épée : +15 % de dégâts.", at: 55 },
  germe: { name: "Germe", desc: "Les monstres vaincus laissent des ronces qui blessent les autres.", at: 75 },
  patience: { name: "Patience", desc: "Après 2 secondes sans attaquer, ton coup fait trois fois plus mal.", at: 95 },
  renvoi: { name: "Renvoi", desc: "Ta ruée renvoie les tirs que tu traverses.", at: 100 },
  sceau: { name: "Sceau", desc: "Le cinquième coup sur un même monstre éclate autour de lui.", at: 120 },
  ancre: { name: "Ancre", desc: "Ta ruée attire les monstres vers l'endroit que tu quittes.", at: 135 },
  retour: { name: "Retour", desc: "Un tir sur trois traverse tout, puis revient vers toi. À l'épée : un coup sur trois compte double.", at: 140 },
  moisson: { name: "Moisson", desc: "Tous les dix monstres vaincus, tu regagnes 10 % de ta vie.", at: 160 },
  meute: { name: "Meute", desc: "+8 % de dégâts par monstre dans la salle.", at: 180 },
  jumelle: { name: "Jumelle", desc: "Deux ruées de suite, puis une recharge un peu plus longue.", at: 200 },
};
export const isRune = (k) => typeof k === "string" && Object.hasOwn(RUNES, k);
/** Le pacte : une salle finie sans être touché, et quelqu'un attend. Un grand don contre une perte, jusqu'à la fin de la partie. On peut refuser. */
export const PACTES = {
  "p-lame": { name: "Lame noire", desc: "+30 % de dégâts.", prix: "20 % de vie maximale en moins" },
  "p-sang": { name: "Serment de sang", desc: "Deux cartes de ton deck au hasard, tout de suite.", prix: "15 % de vie maximale en moins" },
  "p-fievre": { name: "Fièvre", desc: "Attaque 25 % plus vite, deux fois.", prix: "Tu encaisses 25 % de plus" },
  "p-ombre": { name: "Ombre gardienne", desc: "Une fois, tu te relèves au lieu de tomber.", prix: "10 % de dégâts en moins" },
  "p-faim": { name: "Racine avide", desc: "+60 % de sève jusqu'à la fin.", prix: "15 % de vie maximale en moins" },
  "p-main": { name: "Main avide", desc: "Trois cartes de ton deck au hasard, tout de suite.", prix: "Trois ronces glissées dans ton deck" },
  "p-non": { name: "Refuser", desc: "Tu passes ton chemin, sans rien perdre." },
};
/** Les charmes : on en porte selon ses crans. gain : comment l'obtenir ([compteur, valeur]) ; give : bonus offert dès le départ. */
export const CHARMES = {
  coeur: { name: "Cœur d'ambre", desc: "+25 points de vie.", cost: 1, gain: ["etape", 1] },
  plume: { name: "Plume de héron", desc: "La ruée se recharge 30 % plus vite.", cost: 1, gain: ["niveau", 3] },
  racine: { name: "Racine profonde", desc: "Rend 8 points de vie à chaque salle.", cost: 1, gain: ["morts", 100] },
  carapace: { name: "Carapace", desc: "Le premier coup de chaque salle ne te fait rien.", cost: 2, gain: ["etape", 49] },
  oeil: { name: "Œil de verre", desc: "Un coup sur six fait le double.", cost: 2, gain: ["intact", 3], give: "critique" },
  givre: { name: "Larme de givre", desc: "Tes attaques ralentissent.", cost: 1, gain: ["morts", 600], give: "glace" },
  abeille: { name: "Abeille d'or", desc: "+25 % de sève.", cost: 1, gain: ["niveau", 20] },
  braise: { name: "Braise de la Reine", desc: "Tes attaques brûlent.", cost: 2, gain: ["etape", 67], give: "feu" },
  aiguille: { name: "Aiguille", desc: "Ta ruée blesse les monstres traversés.", cost: 2, gain: ["abime", 10], give: "elan" },
  orage: { name: "Dent d'orage", desc: "Tes attaques appellent la foudre.", cost: 2, gain: ["etape", 88], give: "foudre" },
  boussole: { name: "Boussole", desc: "Une branche de plus à la fin du niveau.", cost: 1, gain: ["niveau", 40] },
  miroir: { name: "Miroir terni", desc: "+25 % de dégâts tant que ta vie est pleine.", cost: 2, gain: ["abime", 25] },
  couronne: { name: "Couronne creuse", desc: "Quatre cartes au choix au lieu de trois.", cost: 3, gain: ["etape", 128] },
  masque: { name: "Masque fendu", desc: "+30 % de dégâts, mais 30 % de vie en moins.", cost: 3, gain: ["morts", 4000] },
  graine: { name: "Graine patiente", desc: "Une fois par partie, tu te relèves.", cost: 3, gain: ["etape", 170], give: "second" },
};
export const crans = (tree) => 3 + [9, 19, 34].filter((l) => tree >= l).length;
const wear = (l, tree) => { let c = crans(tree); return Array.isArray(l) ? [...new Set(l)].filter((k) => typeof k === "string" && Object.hasOwn(CHARMES, k) && (c -= CHARMES[k].cost) >= 0) : []; };
const has = (p, k) => p.charmes.includes(k);
const fusion = (p, k) => FUSIONS[k].of.every((o) => n(p, o));
/** L'histoire : les lieux dans l'ordre (index dans WORLDS). Chaque lieu : 10 niveaux, puis son boss (niveau 11) ; un gardien à mi-chemin. */
export const STORY = [0, 4, 5, 1, 6, 3, 7, 2, 8, 9];
/** Étape dans toute l'histoire, à partir de 1. Après le dernier monde, on repart du premier, plus dur : `tour` compte ces voyages, et il n'y a pas de fin. */
export const stage = (world, level, tour = 0) => (tour * STORY.length + Math.max(0, STORY.indexOf(world) >= 0 ? STORY.indexOf(world) : 1)) * LEVELS + level;
/** La force que demande une étape. Un monde vaut 11 crans, quel que soit son nombre de niveaux : difficulté, gains et créatures se règlent là-dessus. */
const cran = (level) => 1 + ((level - 1) * 10) / (LEVELS - 1), FULL = 66;
export const rang = (n) => Math.floor((n - 1) / LEVELS) * 11 + cran(((n - 1) % LEVELS) + 1);
/** Un niveau est une suite de salles, de plus en plus longue : 4 au début, 23 au bout du premier tour, 30 au plus. `boss` attend dans la dernière ; `mini`, un chef au milieu des plus longs ; `repos`, un sanctuaire toutes les six salles et juste avant un chef. */
export const plan = (world, level, tour = 0) => {
  const n = stage(world, level, tour) - 1, rooms = Math.min(30, 4 + Math.floor(Math.min(n, 40) / 4) + Math.floor(Math.max(0, n - 40) / 8)), boss = level === LEVELS ? WORLDS[world].boss ?? "roi" : level % 10 === 5 ? "brute" : "", half = Math.ceil(rooms / 2);
  return { rooms, boss, rival: level === 10 ? 4 : 0, mini: rooms < 12 ? 0 : half % 6 ? half : half + 1, repos: Array.from({ length: rooms - 1 }, (_, i) => i + 1).filter((r) => (r % 6 === 0 && r < rooms - 1 && !(boss && r === rooms - 2)) || (boss && r === rooms - 1)) };
};
/** XP pour passer du niveau `l` au suivant, dans une partie : chaque niveau donne un bonus au choix. */
export const need = (l) => 2.5 + 2.9 * l;
/** Sève : l'expérience du héros, gardée d'une partie à l'autre. Ici, ce que valent, par point de budget, les monstres d'une étape. */
const at = (st) => (st.defi ? 2 + st.room * 3 + st.room ** 2 * 0.16 : st.abime ? 4 + st.room * 1.3 : rang(stage(st.world, st.level, st.tour))); // où l'on en est, dans l'histoire ou au fond de l'Abîme
const hard = (st) => { const D = harder(st), q = st.abime && !st.defi ? Math.max(0, st.room - 30) : 0; D.hp *= 1 + 0.02 * q; D.dmg *= 1 + 0.004 * q; return D; }; // au fond de l'Abîme, les monstres suivent les reliques
const harder = (st) => {
  const D = difficulty(st.abime ? 1 + Math.min(9, st.room / 2) * 1.9 : st.level, st.abime ? 1 + ((st.room - 1) % 5) : st.room, here(st).length, st.world, at(st) - 1);
  if (st.abime || st.rooms < 8) return D; // un long niveau commence doucement, le temps de prendre des cartes, et finit plus dur
  const q = Math.min(1, (at(st) - 6) / 45), e = 1 - 0.5 * q * Math.max(0, 1 - (st.room - 1) / (st.rooms * 0.4)) + 0.18 * q * Math.max(0, st.room / st.rooms - 0.5) * 2; D.hp *= e; D.dmg *= 1 + (e - 1) * 0.8; return D;
};
const sapRate = (st) => { if (st.abime) return (12 + 2 * at(st)) / (6 * hard(st).budget); const { world, level } = st, s = at(st), { rooms } = plan(world, level, st.tour); let b = 0; for (let r = 1; r <= rooms; r++) b += 1.2 * difficulty(level, r, 1, world, s - 1).budget; return (12 + 2 * s) / b; };
/** Le niveau du héros, compté à partir de 0 (l'écran affiche un de plus), sans maximum. Chaque niveau donne +2 % de dégâts, +2 points de vie, et un point à placer dans l'arbre (voies.js). */
export const treeCost = (n) => 10 + 6 * n;
export const might = (p) => 1 + 0.02 * p.arbre + 0.05 * spentOn(p.voies, "bois"), sturdy = (p) => 100 + 2 * p.arbre + 5 * spentOn(p.voies, "racines");
/** La sève gagnée fait monter tout seul : renvoie [sève restante, niveau]. */
export function climb(seve, tree) { while (seve >= treeCost(tree)) seve -= treeCost(tree++); return [seve, tree]; }
/** Au début les gestes sont amples : moins d'attaques, mais chacune compte autant de plus. Le rythme normal vient avec le niveau. */
export const tempo = (tree) => 1 + 0.35 * Math.max(0, 1 - tree / 14);
/** Mondes : noms et terrain spécial. L'apparence est dans mondes.js (même ordre).
 *  zone : slow = on s'enlise, geyser = brûle par moments, ice = on file plus vite, light = on attaque plus vite */
export const WORLDS = [
  { name: "Le Désert", type: "pierre", zone: "slow", boss: "reine", brute: "Le Gardien ensablé", reine: "La Reine des scorpions" },
  { name: "La Cité engloutie", type: "eau", zone: "geyser", calls: "oursin", brute: "Le Gardien de corail", roi: "La Reine méduse" },
  { name: "Les Cimes blanches", type: "glace", zone: "ice", calls: "boule", brute: "Le Gardien gelé", roi: "Le Grand Cerf de givre" },
  { name: "Le Jardin des lanternes", type: "insecte", zone: "light", calls: "graine", brute: "Le Gardien de mousse", roi: "Le Papillon de nuit" },
  { name: "Le Temple", type: "ombre", zone: "light", boss: "pretre", brute: "Le Gardien du seuil", pretre: "Le Masque d'or" },
  { name: "Le Nid", type: "insecte", zone: "slow", boss: "roi", brute: "Le Gardien rongé", roi: "Le Ver des dunes" },
  { name: "Le Marais", type: "plante", zone: "slow", calls: "rainette", brute: "Le Gardien tourbeux", roi: "Le Vieux Crapaud" },
  { name: "La Fournaise", type: "feu", zone: "geyser", calls: "lezard", brute: "Le Gardien de basalte", roi: "La Salamandre" },
  { name: "L'Archipel des nuages", type: "air", zone: "ice", calls: "cerfvolant", brute: "Le Gardien des vents", roi: "Le Héron d'orage" },
  { name: "La Mer d'étoiles", type: "ombre", zone: "light", calls: "astre", brute: "Le Gardien éteint", roi: "L'Éclipse" },
];
/** Compagnons : l'animal de chacun, avec un petit pouvoir. `cd` : secondes entre deux actions. */
export const PET_POWERS = {
  griffe: { desc: "Saute sur un monstre proche.", cd: 2.5 },
  aboie: { desc: "Repousse et ralentit les monstres proches.", cd: 5 },
  vitesse: { desc: "Te fait courir un peu plus vite." },
  soin: { desc: "Te rend un peu de vie de temps en temps.", cd: 6 },
  bouclier: { desc: "Bloque un coup, puis se repose 10 secondes.", cd: 10 },
  glace: { desc: "Ralentit un monstre proche.", cd: 3.5 },
  feu: { desc: "Met le feu à un monstre proche.", cd: 4 },
  souffle: { desc: "Efface les tirs qui s'approchent.", cd: 5 },
  esquive: { desc: "Un coup sur cinq te traverse." },
};
export const PETS = {
  cat: ["Chat", "griffe"], dog: ["Chien", "aboie"], bunny: ["Lapin", "vitesse"], duck: ["Canard", "soin"], turtle: ["Tortue", "bouclier"], fish: ["Poisson", "glace"], unicorn: ["Licorne", "soin"],
  penguin: ["Pingouin", "glace"], dragon: ["Dragon", "feu"], fox: ["Renard", "griffe"], whale: ["Baleine", "souffle"], schrodinger: ["Chat de Schrödinger", "esquive"], frog: ["Grenouille", "griffe"], shark: ["Requin", "griffe"],
};
/** Ce que coûte un article à cet endroit du jeu, et ce qu'un joueur peut encore dépenser. */
export const price = (st, k) => Math.max(2, Math.round(SHOP[k].cost * (12 + 2 * at(st)))), purse = (st, p) => st.seve - p.spent;
/** Le défi du jour : même monde de départ, même arme, même rune et même niveau de héros pour tout le monde. */
export const DEFI_TREE = 18, DEFI_VOIES = { seve: 5, ecorce: 3, entaille: 5, echardes: 2, coupantes: 3 };
export function epreuve(seed) { const o = { rng: seed | 0 }, one = (l) => l[Math.floor(rnd(o) * l.length)]; return { world: one(STORY), stick: `${one(Object.keys(SUBS))}-${Math.floor(rnd(o) * 36 ** 5).toString(36)}.2`, rune: one(Object.keys(RUNES)), deck: (() => { const l = Object.keys(POWERS), d = []; while (d.length < 12) d.push(l.splice(Math.floor(rnd(o) * l.length), 1)[0]); return d; })() }; }
export const isPet = (k) => typeof k === "string" && Object.hasOwn(PETS, k);
const petPower = (p) => (p.pet && !p.mute ? PETS[p.pet][1] : "");
/** Les monstres. cost : prix dans le budget d'une salle ; from : première salle ; world : propre à ce monde ; pack : arrivent en bande ; fx : [effet, durée] au contact.
 *  Effets sur le héros : psn (poison), gel (ralenti), rac (cloué au sol). */
export const FOES = {
  squelette: { hp: 32, r: 12, speed: 58, dmg: 12, cost: 1, from: 1, type: "ombre" },
  moucheron: { hp: 9, r: 7, speed: 88, dmg: 5, cost: 1.4, from: 2, fly: true, pack: 3, type: "insecte" },
  fantome: { hp: 24, r: 12, speed: 46, dmg: 10, cost: 1.4, from: 3, fly: true, type: "ombre" },
  archer: { hp: 26, r: 12, speed: 40, dmg: 10, cost: 1.8, from: 4, type: "pierre" },
  gonfleur: { hp: 30, r: 13, speed: 66, dmg: 16, cost: 1.5, from: 6, type: "feu" },
  mere: { hp: 44, r: 15, speed: 40, dmg: 12, cost: 2, from: 7, type: "plante" },
  graine: { hp: 11, r: 8, speed: 80, dmg: 6, type: "plante" },
  taupe: { hp: 36, r: 13, speed: 24, dmg: 14, cost: 2, from: 8, type: "pierre" },
  cuirasse: { hp: 44, r: 14, speed: 42, dmg: 14, cost: 2, from: 9, type: "pierre" },
  soigneur: { hp: 30, r: 11, speed: 48, dmg: 6, cost: 2, from: 13, type: "plante" },
  scorpion: { hp: 34, r: 13, speed: 50, dmg: 8, cost: 1.7, from: 2, world: 0, fx: ["psn", 4], type: "insecte" },
  tourbillon: { hp: 40, r: 14, speed: 26, dmg: 9, cost: 2, from: 6, world: 0, fly: true, type: "air" },
  oursin: { hp: 46, r: 14, speed: 30, dmg: 12, cost: 1.7, from: 2, world: 1, type: "eau" },
  poulpe: { hp: 34, r: 13, speed: 42, dmg: 8, cost: 2, from: 5, world: 1, type: "eau" },
  boule: { hp: 40, r: 12, speed: 80, dmg: 14, cost: 1.7, from: 2, world: 2, type: "glace" },
  givreur: { hp: 28, r: 12, speed: 38, dmg: 8, cost: 2, from: 5, world: 2, type: "glace" },
  ronce: { hp: 40, r: 13, speed: 0, dmg: 8, cost: 1.7, from: 2, world: 3, type: "plante" },
  follet: { hp: 26, r: 11, speed: 20, dmg: 9, cost: 2, from: 5, world: 3, fly: true, type: "feu" },
  momie: { hp: 38, r: 13, speed: 40, dmg: 13, cost: 1.9, from: 1, world: 4, type: "ombre" },
  scarabee: { hp: 36, r: 12, speed: 78, dmg: 12, cost: 1.7, from: 3, world: 4, type: "insecte" },
  idole: { hp: 54, r: 14, speed: 0, dmg: 14, cost: 2, from: 6, world: 4, type: "pierre" },
  larve: { hp: 10, r: 8, speed: 74, dmg: 6, cost: 1.4, from: 1, world: 5, pack: 3, type: "insecte" },
  oeuf: { hp: 40, r: 14, speed: 0, dmg: 5, cost: 1.9, from: 3, world: 5, type: "insecte" },
  cracheuse: { hp: 34, r: 13, speed: 40, dmg: 8, cost: 2, from: 6, world: 5, type: "insecte" },
  meduse: { hp: 32, r: 13, speed: 34, dmg: 11, cost: 1.9, from: 3, world: 1, fly: true, type: "eau" },
  loup: { hp: 34, r: 13, speed: 62, dmg: 11, cost: 1.8, from: 3, world: 2, fx: ["gel", 1.2], type: "glace" },
  mante: { hp: 32, r: 12, speed: 54, dmg: 11, cost: 2, from: 3, world: 3, type: "insecte" },
  rainette: { hp: 34, r: 12, speed: 0, dmg: 12, cost: 1.7, from: 1, world: 6, type: "eau" },
  moustique: { hp: 15, r: 9, speed: 72, dmg: 7, cost: 1.8, from: 2, world: 6, fly: true, pack: 2, fx: ["psn", 2.5], type: "insecte" },
  bolet: { hp: 46, r: 14, speed: 18, dmg: 9, cost: 2, from: 4, world: 6, type: "plante" },
  lezard: { hp: 32, r: 12, speed: 92, dmg: 11, cost: 1.8, from: 1, world: 7, type: "feu" },
  cendre: { hp: 24, r: 11, speed: 70, dmg: 10, cost: 1.8, from: 2, world: 7, fly: true, type: "feu" },
  fondeur: { hp: 52, r: 14, speed: 30, dmg: 14, cost: 2.1, from: 4, world: 7, type: "pierre" },
  cerfvolant: { hp: 26, r: 12, speed: 84, dmg: 9, cost: 1.8, from: 1, world: 8, fly: true, type: "air" },
  souffleur: { hp: 38, r: 14, speed: 30, dmg: 9, cost: 1.9, from: 2, world: 8, fly: true, type: "air" },
  nuee: { hp: 34, r: 13, speed: 34, dmg: 12, cost: 2.1, from: 4, world: 8, fly: true, type: "air" },
  comete: { hp: 36, r: 12, speed: 34, dmg: 14, cost: 1.9, from: 1, world: 9, fly: true, type: "glace" },
  astre: { hp: 40, r: 13, speed: 26, dmg: 10, cost: 2, from: 2, world: 9, fly: true, type: "ombre" },
  image: { hp: 34, r: 12, speed: 165, dmg: 10, cost: 2, from: 4, world: 9, fly: true, type: "ombre" },
  // ceux qui jouent ensemble, à partir du deuxième monde
  porteur: { hp: 58, r: 14, speed: 58, dmg: 13, cost: 3.6, from: 12, team: { 1: "poulpe", 2: "givreur", 5: "cracheuse" }, type: "pierre" },
  tambour: { hp: 38, r: 13, speed: 44, dmg: 9, cost: 2.4, from: 18, type: "plante" },
  cavalier: { hp: 52, r: 17, speed: 56, dmg: 15, cost: 3, from: 14, type: "insecte" },
  lancier: { hp: 30, r: 12, speed: 62, dmg: 12, type: "insecte" },
  jumeau: { hp: 38, r: 12, speed: 54, dmg: 10, cost: 3, from: 16, pack: 2, type: "ombre" },
  rival: { hp: 250, r: 12, speed: 72, dmg: 14, boss: true, ring: 8 },
  brute: { hp: 330, r: 21, speed: 44, dmg: 18, boss: true, ring: 9 },
  reine: { hp: 460, r: 24, speed: 50, dmg: 15, boss: true, ring: 10, calls: "scorpion", fx: ["psn", 3] },
  pretre: { hp: 450, r: 22, speed: 30, dmg: 16, boss: true, ring: 12, calls: "momie", fly: true, tele: true },
  roi: { hp: 700, r: 26, speed: 34, dmg: 20, boss: true, ring: 14 },
};
/** Peut-on le toucher ? Pas s'il sort du sol ou s'il creuse dessous, ni quand la momie est en tas. */
export const reachable = (f) => f.born <= 0 && f.act !== "esquive" && f.act !== "dessous" && f.act !== "tas";
/** Le rival : un autre voyageur masqué, croisé une fois par monde. Il ne meurt pas et ne tue pas : le perdant s'en va. Chaque duel gagné lui apprend un coup. */
export const RIVAL = "Vesper", SHIELD = { cuirasse: 5, porteur: 9 };
/** Le type d'un monstre ; un chef a celui de son monde, le rival n'en a pas. */
export const typeOf = (world, k) => TYPES[FOES[k].type ?? (k === "rival" ? "" : WORLDS[world].type)];
export const bossName = (world, k) => (k === "rival" ? RIVAL : FOES[k].boss ? WORLDS[world][k] : "");

// ---------- difficulté : tout se règle ici ----------
export const difficulty = (level, room, players = 1, world = 0, l = rang(stage(world, level)) - 1) => {
  level = cran(level); if (room > 8) room = 8 + (room - 8) * 0.4; // les longs niveaux durent sans noyer
  const up = Math.min(1, l / 6), far = Math.max(0, l - 11); // les deux premiers niveaux restent doux, puis ça se corse ; `far` : l'arbre choisi et la maîtrise rendent plus fort qu'avant
  return {
    budget: (3.2 + room * 0.62 + Math.min(level, 10) * 0.22) * (1 + 0.012 * l) * (1 + 0.25 * up) * (players > 1 ? 1.6 : 1),
    hp: (1 + 0.1 * l) * (1 + 0.04 * (room - 1)) * (1 + 0.35 * up) * (1 + 0.014 * far),
    dmg: (1 + 0.065 * l) * (1 + 0.55 * up) * (1 + 0.012 * far),
    boss: 1.3 / (1 + 0.012 * l) * (players > 1 ? 1.8 : 1), // un chef se gagne en lisant ses coups : sa vie et sa force montent moins vite que celles des autres
    bossDmg: 1 / (1 + 0.018 * l),
    waves: level > 6 && room > 2 ? 3 : 2,
  };
};

function rnd(st) { // mulberry32 : l'état du hasard fait partie de la partie
  let t = (st.rng = (st.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const hyp = Math.hypot, dist = (a, b) => hyp(a.x - b.x, a.y - b.y);
/** Le sol est vu de biais : un rond posé par terre est aplati, à l'écran comme pour les coups (decor.js garde le même chiffre). */
export const FLAT = 0.6;
export const onGround = (z, p, r = z.r) => hyp(z.x - p.x, (z.y - p.y) / FLAT) < r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const here = (st) => st.players.filter((p) => !p.gone);
const targets = (st) => st.players.filter((p) => !p.gone && !p.off && !p.down);
const n = (p, k) => p.powers[k] ?? 0;
/** La force d'une carte : son niveau, gagné hors de la partie (`cartes`) et pendant (`nv`). */
const b = (p, k) => boost(k, (p.cartes[k] ?? 0) + (p.nv[k] ?? 0), Math.min(1, (p.pd[k] ?? 0) / (p.powers[k] || 1)));
/** Reste-t-il un exemplaire doré à prendre ? Ils sortent les premiers. */
export const gilded = (p, k) => { const c = (l) => (l ?? []).filter((o) => o === k).length; return c(p.joue) < c(p.or); };
/** La porte reste fermée tant qu'on n'a pas choisi son chemin. */
/** Ce que sait faire le bois de son bâton (WOODS dans branches.js). */
const fx = (p) => (p.arbre >= WAKE_WOOD && branch(p.stick)?.fx) || "";

/** defi : l'Abîme du défi du jour, sans rien d'autre que ce que donne epreuve().
 * Phases : fight (vagues), pick (pouvoir), exit (porte ouverte), enter (on traverse), won, lost.
 * @param {{ world?: number, level?: number, tour?: number, players?: any[], seed?: number, abime?: boolean, defi?: boolean }} o
 * @returns {any} l'état de la partie */
export function create({ world = 0, level = 1, tour = 0, players = [{ stick: "arc" }], seed = 1, abime = false, defi = false }) {
  const st = { rng: seed | 0, base: abime || defi ? seed | 0 : Math.imul(stage(world, level, tour), 0x2545f491), t: 0, debut: 0, world, level, tour, abime: abime || defi, defi, first: Math.max(0, STORY.indexOf(world)), offres: [], stock: [], partis: [], next: "", fini: 0, fires: [], room: 0, rooms: abime || defi ? 999 : plan(world, level, tour).rooms, kind: "", autel: null, marks: [], pots: [], pacte: 0, trou: null, secrets: 0, duel: Math.max(0, ...players.map((p) => (Number.isSafeInteger(p.duel) ? Math.min(p.duel, 999) : 0))), boss: "", xp: 0, lvl: 1, due: 0, owed: 0, seve: 0, found: [], loot: [], phase: "fight", id: 1, waves: 0, pickT: 0,
    walls: [], zones: [], pools: [], foes: [], shots: [], ev: [], picks: null,
    players: players.map((p, i) => ({ i, name: p.name ?? "", stick: branch(p.stick) ? p.stick : "arc", pet: isPet(p.pet) ? p.pet : null, color: Number.isInteger(p.color) && p.color >= 0 && p.color < 8 ? p.color : 0, arbre: Number.isInteger(p.arbre) ? clamp(p.arbre, 0, 9999) : 0, voies: grown(p, defi), mait: !defi && Number.isInteger(p.mait) ? clamp(p.mait, 0, 999) : 0, gn: 0, bk: 0, res: 1, resCd: 0, bite: 1, vent: false, again: true, petCd: 2, mute: defi, rune: isRune(p.rune) ? p.rune : "", spent: 0, nth: 0, echo: false, reap: 0, twin: false, charmes: wear(p.charmes, Number.isInteger(p.arbre) ? p.arbre : 0), dashT: 0, dashCd: 0, dx: 0, dy: 0, dash: [], atk: 0, force: 1, garde: 0, shell: true, touched: 0, t0: 0, frag: 1, faim: 1, x: W / 2, y: H - 60, a: -Math.PI / 2, hp: 100, max: 100, powers: {},
      cd: 0.4, since: 9, inv: 0, hurt: 0, psn: 0, gel: 0, rac: 0, mv: false, aim: false, down: false, downT: 0, rev: 0, up: 9, jeu: defi ? epreuve(seed).deck : deckOf(p.deck), joue: [], cartes: defi ? {} : levelsOf(p.cartes), or: defi ? [] : doreesOf(p.or), pd: {}, nv: {}, tri: 0, rel: [], pris: [], compte: null, sac: some({ rng: (seed + 7919 * (i + 1)) | 0 }, Object.keys(RELIQUES).filter((k) => (RELIQUES[k].from ?? 0) <= Math.max(stage(world, level, tour), Number.isInteger(p.far) ? p.far : 0)), 99), don: 0, nb: 0, serie: 0, bat: 0, lum: 0, det: 0, still: 0, lv: branch(p.stick)?.lv ?? 0, orage: 0, chasse: 0, sil: false, off: false, offT: 0, gone: false, kills: 0 })) };
  st.players.forEach((p) => { p.compte = comptes(p.pris, {}); p.powers = awake(p.stick, p.arbre); for (const c of p.charmes) { const g = CHARMES[c].give; if (g) p.powers[g] = Math.min(POWERS[g].max ?? MAX_STACK, n(p, g) + 1); }
    p.hp = p.max = Math.round((sturdy(p) + (fx(p) === "solide" ? 20 : 0) + (has(p, "coeur") ? 25 : 0)) * (has(p, "masque") ? 0.7 : 1)); });
  st.due = Math.max(...st.players.map((p) => p.voies.depart));
  enterRoom(st);
  return st;
}
/** Les points placés dans l'arbre, s'ils tiennent dans ce que le héros a gagné. */
function grown(p, defi) { const v = voiesOf(defi ? DEFI_VOIES : p.voies); return spentOn(v) <= (Number.isInteger(p.arbre) ? p.arbre : 0) + (Number.isSafeInteger(p.graines) ? clamp(p.graines, 0, 9999) : 0) ? v : voiesOf(); }

/** Il monte de niveau en pleine partie : vie, et ce que son arme vient d'apprendre. */
export function grow(p, level) {
  const old = awake(p.stick, p.arbre), fresh = awake(p.stick, level), was = fx(p) === "solide"; let life = 2 * (level - p.arbre); p.arbre = level; if (!was && fx(p) === "solide") life += 20;
  for (const k in fresh) p.powers[k] = Math.min(POWERS[k].max ?? MAX_STACK, n(p, k) + fresh[k] - (old[k] ?? 0)); p.max += life; if (!p.down) p.hp += life;
}

const LAYOUTS = [ // arène de 10 × 18 cases de 32 : [colonne, ligne, largeur, hauteur]. 0 et 6 : arènes de boss.
  [], [[1.5, 5.5, 2, 1], [6.5, 6.5, 2, 1], [2, 11, 1, 1], [6, 10.5, 2, 1]], [[4, 5, 2, 2], [0, 10, 3, 1], [7, 10, 3, 1]],
  [[1, 5, 1, 3], [8, 6, 1, 3], [4, 11, 2, 1]], [[3, 8, 3, 1], [5, 9, 2, 1]], [[0, 7, 3, 1], [6, 10, 4, 1]], [[1.5, 5, 1, 1], [7.5, 5, 1, 1], [1.5, 12, 1, 1], [7.5, 12, 1, 1]],
  [[2, 5, 1, 2], [3, 6, 2, 1], [7, 9, 1, 2], [5, 10, 2, 1]], [[4.5, 4.5, 1, 1], [2, 7.5, 1, 1], [7, 7.5, 1, 1], [4.5, 10.5, 1, 1]], [[0, 5, 2, 1], [8, 5, 2, 1], [3.5, 8, 3, 1], [0, 11.5, 2, 1], [8, 11.5, 2, 1]],
  [[2.5, 4.5, 1, 2], [6.5, 9.5, 1, 2], [7, 5, 2, 1], [1, 10.5, 2, 1]], [[4.5, 5, 1, 3], [1.5, 9, 1, 1], [7.5, 9, 1, 1], [3, 12, 1, 1]], [[1, 6, 2, 2], [6.5, 11, 2, 1], [6, 5, 1, 1]], [[6, 4.5, 3, 1], [1, 8, 3, 1], [6, 11.5, 3, 1]],
];
LAYOUTS.push( // d'autres plans : portes, piliers, couloirs, chicanes, enclos
  [[0, 5, 4, 1], [6, 5, 4, 1], [4, 9, 2, 2]], [[2, 5, 1, 1], [4.5, 6.5, 1, 1], [7, 8, 1, 1], [4.5, 9.5, 1, 1], [2, 11, 1, 1]], [[3, 5, 1, 5], [6, 7, 1, 5]], [[0, 5, 6, 1], [4, 9, 6, 1]],
  [[2, 6, 6, 1], [2, 10, 6, 1]], [[4, 6, 2, 1], [4, 9, 2, 1], [1, 7.5, 1, 1], [8, 7.5, 1, 1], [4, 12, 2, 1]], [[2, 5, 2, 2], [6, 5, 2, 2], [2, 10, 2, 2], [6, 10, 2, 2]], [[0, 6, 1, 5], [9, 6, 1, 5], [4, 8, 2, 2]],
  [[1, 5, 3, 1], [1, 6, 1, 2], [6, 10, 3, 1], [8, 8, 1, 2]], [[4, 5, 1, 2], [5, 8, 1, 2], [4, 11, 1, 2]], [[1, 5, 1, 1], [3, 7, 1, 1], [5, 9, 1, 1], [7, 11, 1, 1]], [[0, 8, 4, 1], [6, 8, 4, 1], [2, 5, 1, 1], [7, 5, 1, 1], [2, 11, 1, 1], [7, 11, 1, 1]],
  [[2, 5, 6, 1], [2, 6, 1, 2], [7, 6, 1, 2]], [[2, 9, 1, 3], [7, 9, 1, 3], [2, 12, 6, 1]], [[3, 5, 1, 1], [6, 5, 1, 1], [1, 8, 1, 1], [4.5, 8, 1, 1], [8, 8, 1, 1], [3, 11, 1, 1], [6, 11, 1, 1]], [[0, 5, 1, 2], [2.5, 8, 2, 1], [6, 6, 2, 1], [8.5, 10, 1.5, 1], [4, 12, 2, 1]],
);
/** Un niveau est toujours le même (murs, pièges, jarres, monstres) : on peut l'apprendre et recommencer. `fn` tire ses hasards de st.base (le niveau ; ou la graine, au défi et dans l'Abîme) et de l'endroit `n`, sans toucher au hasard de la partie (cartes, reliques, butin). */
function fige(st, n, fn) { const k = st.rng; st.rng = Math.imul(st.base ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b); const r = fn(); st.rng = k; return r; }
/** Le plan d'une salle : chacun sert une fois avant de revenir, à l'endroit ou en miroir. */
const layout = (st) => { const l = fige(st, -7, () => some(st, LAYOUTS.slice(1), LAYOUTS.length - 1)), n = Math.floor(st.room) - 2, flip = fige(st, st.room * 64 + 1, () => rnd(st) < 0.5); return l[n % l.length].map(([x, y, w, h]) => [flip ? 10 - x - w : x, y, w, h]); };
const some = (st, l, c) => { const out = [], left = [...l]; while (out.length < c && left.length) out.push(left.splice(Math.floor(rnd(st) * left.length), 1)[0]); return out; };
const quiet = (st) => !!st.kind && st.kind !== "elite" && st.kind !== "rival";
/** Une chose n'arrive qu'à partir de son étape (OUVRE, cartes.js) : le début reste simple. */
const ouvert = (st, k) => st.abime || stage(st.world, st.level, st.tour) >= OUVRE[k], riche = (st) => ouvert(st, "reliques");
/** Au premier niveau, personne n'a encore de carte : pas d'expérience ni de choix. */
const joueurs = (st) => st.players.some((p) => p.jeu.length || p.joue.length);
/** La salle est finie : la porte s'ouvre. Une fois sur trois, une proposition s'affiche avant de repartir (jamais au début : les parties y sont courtes). */
function unlock(st) {
  const r = Math.floor(st.room), P = plan(st.world, st.level, st.tour);
  if (riche(st) && (st.kind === "elite" || st.room === 1 || st.boss)) for (const p of here(st)) p.don++;
  st.phase = "exit"; st.fini = st.t; st.next = ""; st.offres = st.kind === "repos" ? ["repos"] : !quiet(st) && ouvert(st, "chemins") && r % 3 === 0 && !P.repos.includes(r + 1) ? ["chemin"] : []; st.ev.push({ k: "door" });
}
const lieux = (st) => Object.keys(PATHS).filter((k) => !PATHS[k].off && (k !== "relique" || riche(st)));
/** Chacun a répondu : on ouvre ce qui a été choisi. À deux, si les avis diffèrent, le sort tranche. */
function suite(st) {
  if (st.altar === "chemin") {
    const l = st.picks.map((c) => c.done).filter((k) => PATHS[k]); let k = l[Math.floor(rnd(st) * l.length)]; if (!k) return;
    if (k === "inconnu") { const o = [...lieux(st).filter((q) => q !== "inconnu"), "repos"]; k = o[Math.floor(rnd(st) * o.length)]; }
    if (k === "elite") st.next = k; else st.offres.unshift(k); st.partis = []; if (k === "marchand") st.stock = Object.keys(SHOP).filter((q) => q !== "m-relique" || riche(st));
  } else if (st.altar === "marchand") { st.picks.forEach((c, i) => { if (!SHOP[c.done]) st.partis.push(i); }); if (st.stock.length && here(st).some((p) => !st.partis.includes(p.i))) st.offres.unshift("marchand"); } // il reste ouvert tant qu'on achète
}
function enterRoom(st) {
  const hidden = st.next === "cache"; st.room = hidden ? st.room + 0.5 : Math.floor(st.room) + 1; st.trou = null; // une demi-salle : la cache ne compte pas
  st.phase = st.room > 1 ? "enter" : "fight"; st.gateT = 0; st.picks = null; st.shots = []; st.foes = []; st.pools = [];
  if (st.abime && !hidden) st.world = STORY[(st.first + Math.floor((st.room - 1) / 5)) % STORY.length]; // tous les cinq paliers, un autre monde et un chef
  const P = plan(st.world, st.level, st.tour), boss = (st.boss = st.abime ? (st.room % 10 === 0 ? WORLDS[st.world].boss ?? "roi" : st.room % 5 === 0 ? "brute" : "") : st.room === st.rooms ? P.boss : st.room === P.mini ? "brute" : ""), D = hard(st);
  st.kind = !boss && (st.abime ? st.room % 10 === 9 : P.repos.includes(st.room)) ? "repos" : boss ? "" : !hidden && !st.defi && (st.abime ? st.room % 10 === 8 : st.room === P.rival) ? "rival" : st.next; st.next = ""; st.offres = []; st.fires = [];
  const calm_ = quiet(st); st.autel = calm_ ? { x: W / 2, y: 262, used: false, k: hidden ? ["coffre", "ermite", "source", ...(here(st).every((p) => branch(p.stick).rare < 3) ? ["etabli"] : [])].at(Math.floor(rnd(st) * 4)) ?? "coffre" : st.kind } : null; st.marks = [];
  st.walls = (boss ? LAYOUTS[boss === "brute" || boss === "reine" ? 0 : 6] : hidden ? [[0, 2, 2, 2], [8, 2, 2, 2], [0, 5, 2, 3], [8, 5, 2, 3], [0, 9, 2, 2], [8, 9, 2, 2], [0, 12, 3, 2], [7, 12, 3, 2]] : st.kind === "rival" ? LAYOUTS[6] : calm_ ? [[1, 7, 1, 1], [8, 7, 1, 1], [2, 4.5, 1, 1], [7, 4.5, 1, 1]] : st.room === 1 ? LAYOUTS[0] : layout(st)).map(([x, y, w, h]) => ({ x: x * T, y: y * T, w: w * T, h: h * T }));
  st.zones = [];
  if (!st.defi && ouvert(st, "chemins") && st.room >= 2 && !boss && !calm_ && st.kind !== "rival" && st.walls.length && st.secrets <= st.room / 12) fige(st, st.room * 64 + 4, () => { if (rnd(st) >= 0.08) return; const l = st.walls.filter((w) => w.w * w.h <= 2 * T * T), w = (l.length ? l : st.walls)[Math.floor(rnd(st) * (l.length || st.walls.length))]; w.fente = 3; st.secrets++; });
  if (st.room >= 2 && !boss && !calm_ && st.kind !== "rival") fige(st, st.room * 64 + 2, () => { for (let k = 0; k < 3; k++) {
    const r = 26 + rnd(st) * 12, z = { x: 40 + rnd(st) * (W - 80), y: 130 + rnd(st) * (H - 290), r };
    if (!inWall(st, z.x, z.y, r * 0.8) && st.zones.every((o) => dist(o, z) > o.r + r)) st.zones.push(z);
  } });
  st.pots = []; if (!boss) fige(st, st.room * 64 + 3, () => { for (let k = 0; k < 40 && st.pots.length < (hidden ? 6 : 2 + (st.room % 3)); k++) { const o = { id: st.id++, x: 24 + rnd(st) * (W - 48), y: 70 + rnd(st) * (H - 230) }; if (!blocked(st, o.x, o.y, 16) && Math.abs(o.x - W / 2) > 30 && (!st.autel || dist(o, st.autel) > 62) && st.pots.every((q) => dist(q, o) > 34)) st.pots.push(o); } });
  here(st).forEach((p, k, all) => { if (st.room > 1 && !hidden && p.voies.seve && !p.down) p.hp = Math.min(p.max, p.hp + p.max * 0.015 * p.voies.seve); p.shell = true; p.t0 = p.touched; if (!fusion(p, "hallali")) p.chasse = 0; if (st.room > 1 && n(p, "rosee") && !p.down) p.hp = Math.min(p.max, p.hp + p.max * Math.min(0.5, 0.06 * n(p, "rosee") * b(p, "rosee") * (fusion(p, "source") ? 2 : 1))); if (st.room > 1 && has(p, "racine") && !p.down) p.hp = Math.min(p.max, p.hp + 8); p.gx = W / 2 + (all.length > 1 ? (k ? 40 : -40) : 0); if (st.room > 1) { if (p.y > -20) { p.x = W / 2; p.y = -20; } p.y += NEXT; } else { p.x = p.gx; p.y = H - 60; } p.inv = 1; p.a = -Math.PI / 2; p.psn = p.gel = p.rac = 0; if (st.room > 1 && fx(p) === "tendre" && !p.down) p.hp = Math.min(p.max, p.hp + 7); });
  st.waves = boss || calm_ || st.kind === "rival" ? 0 : D.waves;
  if (st.phase === "fight") begin(st);
}
/** Tout le monde est entré : la porte se referme, les monstres arrivent. */
function begin(st) {
  const D = hard(st);
  if (quiet(st)) return unlock(st); st.phase = "fight"; st.debut = st.t;
  if (st.boss) { const f = spawn(st, st.boss, W / 2, 120, D, D.boss); f.lot = 5; f.dmg *= D.bossDmg; }
  else if (st.kind === "rival") { const f = spawn(st, "rival", W / 2, 130, D, D.boss * (1 + 0.07 * st.duel)); f.lot = 5; f.dmg *= D.bossDmg; f.sub = Object.keys(SUBS)[(st.duel * 5 + st.world) % Object.keys(SUBS).length]; }
  else fige(st, st.room * 64 + 10 + st.waves, () => wave(st, D));
}
function spawn(st, k, x, y, D, extra = 1) {
  const F = FOES[k], hp = Math.round(F.hp * D.hp * extra);
  st.foes.push({ id: st.id++, k, x, y, hp, max: hp, r: F.r, dmg: F.dmg * D.dmg, born: 0.8, cd: 1.2 + rnd(st) * 1.5, act: "", actT: 0, dx: 0, dy: 0, burn: 0, burnD: 0, slow: 0, hit: 0, n: 0, a: Math.PI / 2, ph: rnd(st) * 6 });
  return st.foes.at(-1);
}
function wave(st, D) {
  const of = D.waves; st.waves--; if (of > 1 && st.waves < of - 1) st.ev.push({ k: "wave", n: of - st.waves, of });
  // chaque vague a son caractère : trois sortes de monstres au plus, dont une propre au monde si possible
  const all = Object.keys(FOES).filter((k) => FOES[k].cost && FOES[k].from <= (FOES[k].world === undefined ? at(st) : cran(st.level)) && (FOES[k].world ?? st.world) === st.world), own = all.filter((k) => FOES[k].world === st.world), kinds = [];
  if (own.length) kinds.push(own[Math.floor(rnd(st) * own.length)]);
  if (all.length < 4) kinds.splice(0, 9, ...all); else while (kinds.length < 3) { const k = all[Math.floor(rnd(st) * all.length)]; if (!kinds.includes(k)) kinds.push(k); }
  let b = D.budget / D.waves * (D.waves > 1 ? 1.25 : 1);
  while (b >= 0.9) {
    const ok = kinds.filter((k) => FOES[k].cost <= b + 0.1);
    if (!ok.length) { if (b < 1) break; ok.push("squelette"); }
    const k = ok[Math.floor(rnd(st) * ok.length)];
    b -= FOES[k].cost;
    let x = W / 2, y = 90; // loin des joueurs et hors des murs
    const far_ = st.rng; for (let i = 0; i < 40; i++) {
      x = 30 + rnd(st) * (W - 60); y = 40 + rnd(st) * (H * 0.75);
      if (!blocked(st, x, y, 16) && here(st).every((p) => dist(p, { x, y }) > 140)) break;
    } st.rng = far_ + 0x6d2b79f5 | 0; // où que soit le héros, la suite de la vague ne change pas
    for (let i = 0; i < (FOES[k].pack ?? 1); i++) { // une bande arrive groupée, mais jamais dans un mur
      if (FOES[k].team && !i) for (const q of [-1, 1]) { const m = FOES[k].team[st.world] ?? "archer", o = !blocked(st, x + q * 26, y - 26, 13); spawn(st, m, o ? x + q * 26 : x + q, o ? y - 26 : y, D).lot = FOES[k].cost / 3; }
      const u = FOES[k].pack ? x + (i - 1) * 20 : x, v = FOES[k].pack ? y + (i % 2) * 14 : y, ok = !blocked(st, u, v, FOES[k].r + 1); spawn(st, k, ok ? u : x + i, ok ? v : y, D).lot = FOES[k].cost / (FOES[k].team ? 3 : FOES[k].pack ?? 1); // ce qu'il laissera
    }
    if (k === "jumeau") { const [a, c] = st.foes.slice(-2); a.tw = c.id; c.tw = a.id; c.side = 1; }
    const luck = rnd(st), el = ["vif", "dur", "epineux", "givre"][Math.floor(rnd(st) * 4)]; if (!FOES[k].pack && (st.kind === "elite" ? st.foes.filter((f) => f.el).length < 2 : at(st) > 2 && !st.foes.some((f) => f.el) && luck < 0.1 + Math.min(0.15, at(st) * 0.005))) { const f = st.foes.at(-1); f.el = el; f.hp = f.max = Math.round(f.max * (f.el === "dur" ? 2.4 : 1.6)); f.r *= 1.12; f.lot *= 2.2; } // un champion
  }
}

// ---------- murs ----------
const inWall = (st, x, y, r) => st.walls.some((w) => { const cx = clamp(x, w.x, w.x + w.w), cy = clamp(y, w.y, w.y + w.h); return (x - cx) ** 2 + (y - cy) ** 2 < r * r; });
export const blocked = (st, x, y, r) => (st.phase === "exit" && y < r && y > -50 && Math.abs(x - W / 2) < GATE - r ? false : x < r || y < r || x > W - r || y > H - r || inWall(st, x, y, r));
/** Avance en glissant le long des murs. Renvoie true si on a pu bouger. */
function slide(st, o, dx, dy, r, fly) {
  if (fly) { o.x = clamp(o.x + dx, r, W - r); o.y = clamp(o.y + dy, r, H - r); return true; }
  const x0 = o.x, y0 = o.y;
  if (!blocked(st, o.x + dx, o.y, r)) o.x += dx;
  if (!blocked(st, o.x, o.y + dy, r)) o.y += dy;
  return Math.abs(o.x - x0) + Math.abs(o.y - y0) > (Math.abs(dx) + Math.abs(dy)) * 0.35;
}
const inPool = (st, p) => st.pools.some((z) => onGround(z, p));
const inZone = (st, p) => st.zones.some((z) => onGround(z, p));
/** Déplacement du héros : exporté pour que le téléphone affiche le sien sans attendre le serveur. */
export function moveHero(st, p, inp, dt = DT) {
  let x = Number.isFinite(inp?.x) ? inp.x : 0, y = Number.isFinite(inp?.y) ? inp.y : 0;
  const l = Math.hypot(x, y);
  if (l < 0.15) return false;
  if (p.rac > 0) return false; // cloué au sol
  if (p.dashT > 0) return true;
  const wood = fx(p), zone = (inZone(st, p) ? { slow: 0.5, ice: 1.45 }[WORLDS[st.world].zone] ?? 1 : 1) * (inPool(st, p) ? 0.55 : 1), soft = wood === "porte" ? Math.max(1, zone) : zone;
  const k = (SPEED * soft * (p.gel > 0 ? 0.55 : 1) * (wood === "vif" ? 1.08 : 1) * (petPower(p) === "vitesse" ? 1.12 : 1) * (1 + 0.025 * (p.voies?.vent ?? 0)) * dt * Math.min(1, 0.55 + l * 0.45)) / l;
  slide(st, p, x * k, y * k, HERO_R);
  if (st.phase === "exit" && y < 0 && p.y < 40) slide(st, p, clamp(W / 2 - p.x, -SPEED * dt, SPEED * dt) * -y / l, 0, HERO_R); // vers le haut, on est guidé vers la porte
  return true;
}
export function sees(st, a, b) {
  const d = dist(a, b), m = Math.ceil(d / 6); // plus large que les tirs (5) : si on se voit, le tir passe
  for (let i = 1; i < m; i++) if (inWall(st, a.x + ((b.x - a.x) * i) / m, a.y + ((b.y - a.y) * i) / m, 6)) return false;
  return true;
}
/** Prochaine case (grille de 16 px) sur le chemin le plus court de `p` vers `f`. */
export function path(st, p, f, r = 11) {
  const G = 16, cx = W / G, cy = H / G, at = (o) => Math.min(cy - 1, Math.floor(o.y / G)) * cx + Math.min(cx - 1, Math.floor(o.x / G));
  const mid = (i) => ({ x: (i % cx) * G + 8, y: Math.floor(i / cx) * G + 8 }), from = Array(cx * cy).fill(-1), goal = at(p), q = [at(f)];
  from[q[0]] = q[0];
  for (let k = 0; k < q.length && from[goal] < 0; k++) {
    const i = q[k];
    for (const [d, ok] of [[1, i % cx < cx - 1], [-1, i % cx > 0], [cx, i + cx < cx * cy], [-cx, i >= cx]]) {
      const j = i + d;
      if (ok && from[j] < 0 && (j === goal || !blocked(st, mid(j).x, mid(j).y, r))) { from[j] = i; q.push(j); }
    }
  }
  return from[goal] >= 0 ? mid(from[goal]) : r > 8 ? path(st, p, f, 8) : f; // rien ? on se serre : les couloirs d'une case comptent aussi
}
/** Les geysers jaillissent-ils ? */
export const geyserOn = (t) => t % 3 > 1.9;

// ---------- dégâts ----------
/** arm : { s: arme, a: sens du coup }, quand c'est l'arme elle-même qui touche. */
function hitFoe(st, p, f, dmg, cross, from, arm) {
  if (f.act === "souffle") { dmg *= 1.5; cross = true; } // essoufflé, il encaisse plus
  const wood = fx(p); if (p.rel.length) { p.bat++; if (p.bat % 5 === 0 && porte(p, "r-tambour")) cross = true; } dmg *= might(p) * force(st, p, f, FOES[f.k].boss) * (1 + 0.5 * n(p, "rage") * b(p, "rage") * (1 - p.hp / p.max)) * (has(p, "masque") ? 1.3 : 1) * (has(p, "miroir") && p.hp >= p.max ? 1.25 : 1) * (1 + 0.02 * p.mait) * (f.hp >= f.max ? 1 + 0.15 * p.voies.entaille : 1) * (p.mait >= STYLE && branch(p.stick).fam === "arc" && dist(p, f) > 150 ? 1.25 : 1) * (p.rune === "meute" ? 1 + 0.08 * Math.min(8, st.foes.length) : 1);
  let w = 0; if (ouvert(st, "elements")) { // les éléments de tes cartes contre le type du monstre
    const t = typeOf(st.world, f.k), mine = []; for (const k in p.powers) if (n(p, k)) { const e = elementOf(k); if (e) mine.push(e); }
    if (t && mine.includes(t.craint)) { w = 1; dmg *= 1.5 + 0.4 * n(p, "prisme") * b(p, "prisme"); } else if (t && mine.length && mine.every((e) => e === t.tient)) { w = -1; dmg *= 0.75; }
  }
  if (n(p, "aube") && st.t - st.debut < 6) dmg *= 1 + 0.3 * n(p, "aube") * b(p, "aube");
  if (n(p, "achever") && f.hp < f.max / 3) dmg *= 1 + 0.5 * n(p, "achever") * b(p, "achever");
  if (n(p, "verre")) dmg *= 1 + 0.4 * n(p, "verre") * b(p, "verre");
  if (n(p, "chasse")) dmg *= 1 + 0.04 * n(p, "chasse") * b(p, "chasse") * Math.min(10, p.chasse);
  if (n(p, "malice")) dmg *= 1 + 0.12 * n(p, "malice") * b(p, "malice") * ((f.burn > 0 ? 1 : 0) + (f.psnT > 0 ? 1 : 0) + (f.slow > 0 ? 1 : 0));
  if (n(p, "face") && st.foes.length === 1) dmg *= 1 + 0.25 * n(p, "face") * b(p, "face");
  if (n(p, "carrure")) dmg *= 1 + 0.05 * n(p, "carrure") * b(p, "carrure") * Math.min(8, Math.floor(p.max / 50));
  if (n(p, "enracine") && p.still >= 1) dmg *= 1 + 0.25 * n(p, "enracine") * b(p, "enracine");
  if (n(p, "acharne")) { dmg *= 1 + 0.05 * n(p, "acharne") * b(p, "acharne") * Math.min(12, f.ach ?? 0); f.ach = (f.ach ?? 0) + 1; }
  let axe = false; if (n(p, "critique") && rnd(st) < 0.16 * n(p, "critique")) { dmg *= 1 + b(p, "critique"); cross = true; if (n(p, "soif") && !p.down) p.hp = Math.min(p.max, p.hp + p.max * 0.005 * n(p, "soif") * b(p, "soif") * (fusion(p, "carnage") ? 2 : 1)); axe = fusion(p, "couperet") && !FOES[f.k].boss; }
  if (n(p, "venin")) { f.psn = Math.min(5 * n(p, "venin"), (f.psnT > 0 ? f.psn : 0) + 1); f.psnT = 4; f.psnD = 1.5 * b(p, "venin") * might(p) * force(st, p); }
  if (from && f.n < SHIELD[f.k] && Math.cos(Math.atan2(from.y - f.y, from.x - f.x) - f.a) > 0.45) { dmg *= 0.12; f.n++; st.ev.push({ k: f.n >= SHIELD[f.k] ? "brise" : "bloc", x: f.x + Math.cos(f.a) * 14, y: f.y + Math.sin(f.a) * 10 }); }
  if (wood === "dense" && FOES[f.k].boss) dmg *= 1.25;
  if (wood === "eclat" && rnd(st) < 0.125) { dmg *= 2; cross = true; }
  if (wood === "braise" && rnd(st) < 0.2) { f.burnD = Math.max(f.burn > 0 ? f.burnD : 0, 4); f.burn = 2.5; }
  if (wood === "resine" && rnd(st) < 0.25) f.slow = Math.max(f.slow, 1.5);
  if (f.k === "oursin" && f.cd <= 0) { f.cd = 1.3; for (let i = 0; i < 6; i++) foeShot(st, f, (i / 6) * Math.PI * 2 + f.ph, 130); }
  if (p.mait >= STYLE && branch(p.stick).fam === "baton") f.slow = Math.max(f.slow, 0.9);
  f.hp -= dmg; f.hit = 0.12; if (!FOES[f.k].boss && f.hp < f.max * 0.03 * p.voies.achever || axe && f.hp < f.max * 0.25) f.hp = 0;
  if (n(p, "feu")) { f.burn = 3; f.burnD = 4 * n(p, "feu") * b(p, "feu") * might(p) * force(st, p); }
  if (n(p, "glace")) f.slow = Math.max(f.slow, 1 + 0.5 * n(p, "glace") * b(p, "glace"));
  st.ev.push({ k: "hit", x: f.x, y: f.y - f.r, n: Math.round(dmg), b: cross ? 1 : 0, id: f.id, ...(w && { w }), ...arm });
  f.by = p.i; if (arm) { f.ha = arm.a; f.hs = arm.s; }
  const F = FOES[f.k]; if (arm?.s === "hache" && !F.boss) f.cale = 0.22; // la hache l'arrête net
  if (n(p, "vent") && !F.boss && F.speed && f.act !== "charge") { const d = dist(f, p) || 1, v = (5 + 3 * n(p, "vent")) * b(p, "vent"); slide(st, f, ((f.x - p.x) / d) * v, ((f.y - p.y) / d) * v, Math.min(f.r * 0.8, 9.5), F.fly); }
  if (n(p, "lumiere") && ++p.lum % 4 === 0) { f.slow = Math.max(f.slow, 1.5); st.ev.push({ k: "eclat", x: f.x, y: f.y }); if (!F.boss) { f.cd = Math.max(f.cd, 0.5 + 0.3 * n(p, "lumiere") * b(p, "lumiere")); if (f.act === "prepare" || f.act === "vise" || f.act === "enfle") f.act = ""; } }
  if (n(p, "detonation") && ++p.det % 10 === 0) { st.ev.push({ k: "sceau", x: f.x, y: f.y }); near_(st, p, f, 70, 16 * n(p, "detonation") * b(p, "detonation"), (o) => { if (fusion(p, "poudre")) { o.burn = 3; o.burnD = Math.max(o.burnD, 4 * n(p, "feu") * b(p, "feu") * might(p)); } }); }
  if (n(p, "fournaise") && rnd(st) < 0.2) { st.ev.push({ k: "braise", x: f.x, y: f.y }); near_(st, p, f, 62, 9 * n(p, "fournaise") * b(p, "fournaise"), (o) => { o.burn = 3; o.burnD = Math.max(o.burnD, 4 * n(p, "fournaise") * b(p, "fournaise") * might(p)); }); }
  if (p.rune === "sceau" && (f.mk = (f.mk ?? 0) + 1) > 4) { f.mk = 0; st.ev.push({ k: "sceau", x: f.x, y: f.y }); for (const o of st.foes) if (reachable(o) && dist(o, f) < 56 + o.r) { const d = 18 * might(p); o.hp -= d; o.hit = 0.12; o.by = p.i; st.ev.push({ k: "hit", x: o.x, y: o.y - o.r, n: Math.round(d), b: 1, id: o.id }); } } // sans passer par hitFoe : un éclat n'en déclenche pas un autre
}
/** Blesse ceux qui entourent un point, sans passer par hitFoe : un éclat n'en déclenche pas un autre. */
function near_(st, p, c, r, dmg, also) { const d = dmg * might(p) * force(st, p); for (const o of st.foes) if (o !== c && o.hp > 0 && reachable(o) && dist(o, c) < r + o.r) { o.hp -= d; o.hit = 0.12; o.by = p.i; also?.(o); st.ev.push({ k: "hit", x: o.x, y: o.y - o.r, n: Math.round(d), b: 0, id: o.id }); } }
function hurtHero(st, p, dmg, effect) {
  if (p.inv > 0 || p.down || p.off || p.gone) return;
  const power = petPower(p);
  if ((power === "bouclier" && p.petCd <= 0) || (power === "esquive" && rnd(st) < 0.2)) {
    if (power === "bouclier") p.petCd = PET_POWERS.bouclier.cd;
    p.inv = 0.7; st.ev.push({ k: "pet", i: p.i, p: power, x: p.x, y: p.y }); return;
  }
  if (p.voies.esquive && rnd(st) < 0.03 * p.voies.esquive) { p.inv = 0.5; st.ev.push({ k: "evite", x: p.x, y: p.y }); return; }
  if (n(p, "garde") && p.garde <= 0 || has(p, "carapace") && p.shell) { if (n(p, "garde") && p.garde <= 0) p.garde = 14 / b(p, "garde"); else p.shell = false; p.inv = 0.7; st.ev.push({ k: "pet", i: p.i, p: "bouclier", x: p.x, y: p.y }); return; }
  if (fx(p) === "paisible") dmg *= 0.88; dmg *= Math.max(0.3, 1 - 0.12 * n(p, "armure") * b(p, "armure")) * (1 + 0.3 * n(p, "verre")) * (p.hp < p.max / 3 ? Math.max(0.4, 1 - 0.25 * n(p, "sursis") * b(p, "sursis")) : 1) * p.frag * (1 - 0.03 * p.voies.ecorce) * (p.mait >= STYLE && branch(p.stick).fam === "epee" ? 0.85 : 1) * Math.max(0.6, 1 - 0.05 * p.compte.vie * porte(p, "r-peau")); p.touched++; p.serie = 0;
  if (effect) { p[effect[0]] = Math.max(p[effect[0]], effect[1] * (1 - 0.12 * p.voies.calme)); st.ev.push({ k: "mal", i: p.i, e: effect[0], x: p.x, y: p.y }); }
  p.hp -= dmg; p.inv = 0.7; p.hurt = 0.3;
  st.ev.push({ k: "ouch", i: p.i, x: p.x, y: p.y - 30, n: Math.round(dmg) });
  if (p.voies.ronces) { st.ev.push({ k: "ronces", x: p.x, y: p.y }); for (const f of st.foes) if (reachable(f) && dist(f, p) < 80 + f.r) hitFoe(st, p, f, 10 * p.voies.ronces); }
  if (n(p, "riposte")) { st.ev.push({ k: "fleur", x: p.x, y: p.y }); for (const f of st.foes) if (reachable(f) && dist(f, p) < 95 + f.r) hitFoe(st, p, f, 20 * n(p, "riposte") * b(p, "riposte") * (fusion(p, "tessons") ? 3 : 1)); }
  if (p.hp <= 0 && n(p, "second")) { delete p.powers.second; p.hp = p.max * 0.45 * b(p, "second"); p.inv = 2.5; p.up = 0; st.ev.push({ k: "up", x: p.x, y: p.y }); return; }
  if (p.hp <= 0 && p.again && p.voies.repousse) { p.again = false; p.hp = p.max * (0.15 + 0.09 * p.voies.repousse); p.inv = 2.5; p.up = 0; st.ev.push({ k: "up", x: p.x, y: p.y }); for (const f of st.foes) if (reachable(f) && dist(f, p) < 150 && FOES[f.k].speed) { const d = dist(f, p) || 1, m = FOES[f.k].boss ? 20 : 80; f.slow = Math.max(f.slow, 2); slide(st, f, ((f.x - p.x) / d) * m, ((f.y - p.y) / d) * m, Math.min(f.r * 0.8, 9.5), FOES[f.k].fly); } return; }
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.downT = 0; p.rev = 0; }
}
const foeShot = (st, f, a, speed, more) => st.shots.push({ id: st.id++, by: -1, k: "os", x: f.x, y: f.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 5, dmg: f.dmg * 0.9, life: 5, bounce: 0, hit: [], boost: false, ...more });

// ---------- compagnon ----------
function petStep(st, p) {
  const power = petPower(p), P = PET_POWERS[power], L = spentOn(p.voies, "feuilles"), strong = 1 + 0.08 * L;
  if (!p.mute && p.voies.coupantes && (p.bite -= DT) <= 0) { const l = st.foes.filter((f) => reachable(f) && dist(f, p) < 170).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 1 + p.voies.volee); for (const f of l) { hitFoe(st, p, f, (3 + p.voies.coupantes) * strong); st.ev.push({ k: "pet", i: p.i, p: "crocs", x: f.x, y: f.y }); } p.bite = l.length ? 2.4 / (1 + 0.02 * L) : 0.2; }
  if (!P?.cd || (p.petCd -= DT) > 0 || power === "bouclier") return;
  const near = st.foes.filter((f) => reachable(f) && dist(f, p) < (power === "aboie" ? 95 : 140)).sort((a, b) => dist(a, p) - dist(b, p)), f = near[0];
  let x = p.x, y = p.y;
  if (power === "soin") { if (p.hp >= p.max) return; p.hp = Math.min(p.max, p.hp + 3 * strong); }
  else if (power === "souffle") { const n0 = st.shots.length; st.shots = st.shots.filter((s) => s.by >= 0 || dist(s, p) > 85); if (st.shots.length === n0) return; }
  else if (!f) return;
  else if (power === "aboie") for (const o of near) { const d = dist(o, p) || 1, m = FOES[o.k].boss ? 6 : 34; o.slow = Math.max(o.slow, 1.5); slide(st, o, ((o.x - p.x) / d) * m, ((o.y - p.y) / d) * m, o.r * 0.8, FOES[o.k].fly); }
  else {
    ({ x, y } = f); hitFoe(st, p, f, (power === "griffe" ? 9 : 4) * strong);
    if (power === "glace") f.slow = Math.max(f.slow, 2);
    if (power === "feu") { f.burnD = Math.max(f.burn > 0 ? f.burnD : 0, 5); f.burn = 3; }
  }
  p.petCd = P.cd / (1 + 0.02 * L); st.ev.push({ k: "pet", i: p.i, p: power, x, y });
}

// ---------- héros ----------
const DASH = 0.17;
/** Secondes entre deux ruées. */
export const dashWait = (p) => (p.rune === "jumelle" ? 2.3 : 1.7) * 0.78 ** (p.powers.elan ?? 0) * (p.charmes?.includes("plume") ? 0.7 : 1) / (1 + 0.015 * spentOn(p.voies ?? {}, "feuilles"));
/** Où est la i-ième épine sur c. */
export const thorn = (p, i, c, t) => { const a = t * 2.7 + (i / c) * Math.PI * 2; return [p.x + Math.cos(a) * 44, p.y - 6 + Math.sin(a) * 34]; };
/** Secondes entre deux attaques. */
export const swing = (p, S) => (S.cd * tempo(p.arbre)) / (1 + 0.25 * n(p, "vitesse") * b(p, "vitesse")) / (fx(p) === "souple" ? 1.1 : 1) / (S.speed ? LOSS.double ** n(p, "double") : 1);
/** À la lame, Rebond allonge la portée. */
const far_ = (p) => 1 + 0.25 * n(p, "rebond") * Math.min(1.5, b(p, "rebond"));
function attack(st, p, S, foe) {
  const G = gesture(p.mait), move = G > 0 && ++p.gn % (p.mait >= VITE ? 3 : 4) === 0, big = p.voies.hache > 0 && ++p.bk % 5 === 0, slow = tempo(p.arbre), third = p.rune === "retour" && ++p.nth % 3 === 0, dmg = S.dmg * slow * (p.rune === "patience" && p.since >= 2 ? 3 : 1) * (p.rune === "marche" ? (S.move ? 1.15 : p.mv ? 0.6 : 1) : 1) * (third && !S.speed ? 2 : 1) * (big ? 1.5 + 0.3 * p.voies.hache : 1) * (p.vent ? 1 + 0.15 * p.voies.vent : 1) * (p.sil ? 1 + 0.8 * n(p, "lancee") * b(p, "lancee") : 1); p.vent = p.sil = false; if (move) st.ev.push({ k: "geste", i: p.i, x: p.x, y: p.y, s: S.sub }); p.since = 0; st.ev.push({ k: "tir", s: S.sub, x: p.x, y: p.y, i: p.i }); p.cd = swing(p, S);
  if (p.echo) { p.echo = false; p.cd = 0.1; }
  const mates = targets(st).filter((q) => q !== p), shot = (a, v, o) => st.shots.push({ id: st.id++, by: p.i, k: S.sub, x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 5, dmg: dmg * 0.5 * G, life: 0.8, bounce: 0, pass: 0, hit: [], boost: false, ret: false, ...o });
  if (p.voies.echardes && (p.ech = (p.ech ?? 0) + 1) % 4 === 0) for (let i = 0; i < 2 + p.voies.echardes; i++) shot((i * 6.283) / (2 + p.voies.echardes) + p.a, 330, { k: "arc", dmg: 9, life: 0.45, leaf: 1 });
  if (n(p, "foudre") && ++p.atk % (6 - n(p, "foudre")) === 0) { const l = st.foes.filter((f) => reachable(f) && dist(f, p) < 300).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 1 + n(p, "foudre")); for (const f of l) { hitFoe(st, p, f, 15 * b(p, "foudre")); if (fusion(p, "grele")) f.slow = Math.max(f.slow, 2.5); } if (l.length) st.ev.push({ k: "bolt", x: p.x, y: p.y, l: [[p.x, p.y - 20], ...l.map((f) => [f.x, f.y])] }); }
  if (!S.speed) { // épée : balayage devant soi, casse les tirs ennemis ; dos à dos avec l'ami, +50 %
    const R = S.range * far_(p), boost = mates.some((q) => dist(p, q) < 60), spin = move && S.sub === "dague", wide = n(p, "dos") || spin ? 3.2 : S.wide;
    if (spin) p.inv = Math.max(p.inv, 0.35);
    if (move && S.sub === "epee") shot(p.a, 340, { dmg: dmg * G, r: 15, pass: 99, life: 0.75 }); if (move && S.sub === "lance") shot(p.a, 560, { dmg: dmg * 1.6 * G, r: 8, pass: 99, life: 0.8 });
    if (move && S.sub === "hache") for (let i = 1; i < 6; i++) { const x = p.x + Math.cos(p.a) * (40 + i * 34), y = p.y + Math.sin(p.a) * (40 + i * 34); if (x < 0 || y < 0 || x > W || y > H) break; st.ev.push({ k: "terre", x, y }); for (const f of st.foes) if (reachable(f) && f.fen !== p.gn && onGround({ x, y }, f, 30 + f.r)) { f.fen = p.gn; hitFoe(st, p, f, dmg * 0.8 * G, false, null, { s: "hache", a: p.a }); } }
    const front = (o, r) => dist(p, o) < R + r && Math.cos(Math.atan2(o.y - p.y, o.x - p.x) - p.a) > (wide > 3 ? -2 : Math.cos(wide));
    for (const f of st.foes) if (reachable(f) && front(f, f.r)) {
      hitFoe(st, p, f, dmg * (spin ? 2 * G : 1) * (1 + 0.5 * n(p, "double") * b(p, "double") + 0.15 * n(p, "perce") * b(p, "perce")) * (boost ? 1.5 : 1), boost, p, { s: S.sub, a: Math.atan2(f.y - p.y, f.x - p.x) });
      if (S.push) { const d = dist(f, p) || 1, m = FOES[f.k].boss ? 4 : S.push; slide(st, f, ((f.x - p.x) / d) * m, ((f.y - p.y) / d) * m, f.r * 0.8, FOES[f.k].fly); }
    }
    st.shots = st.shots.filter((s) => s.by >= 0 || !front(s, 4));
    st.ev.push({ k: "slash", x: p.x, y: p.y, a: p.a, r: R, w: wide, s: S.sub });
    return;
  }
  const front = 1 + n(p, "double"), a0 = Math.atan2(foe.y - p.y, foe.x - p.x);
  if (move) {
    if (S.sub === "fronde") for (const q of [-0.22, 0.22]) shot(a0 + q, S.speed, { dmg: dmg * 0.9 * G, life: (S.range + 30) / S.speed, bounce: 1 + n(p, "rebond") });
    if (S.sub === "sceptre") for (const q of [-0.42, 0.42]) shot(a0 + q, S.speed, { r: 8, dmg: dmg * 0.7 * G, life: 2 });
    if (S.sub === "baguette") for (const q of [-0.9, 0.9, 2.6]) shot(a0 + q, S.speed, { r: 6, dmg: dmg * 0.6 * G, life: 1.8 });
  }
  const heavy = move && S.sub === "arc" ? 2 * G : 1, extra = move && S.sub === "arbalete" ? { boom: 60, bG: G } : {};
  for (let i = 0; i < front + n(p, "dos"); i++) {
    const back = i >= front, c = front, k = back ? 0 : i - (c - 1) / 2, a = a0 + (back ? Math.PI : 0), off = k * Math.min(16, S.r * 2 + 4);
    st.shots.push({ id: st.id++, by: p.i, k: S.sub, x: p.x - Math.sin(a) * off, y: p.y + Math.cos(a) * off, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, r: heavy > 1 ? 9 : S.r, dmg: dmg * heavy * (back ? 0.75 * b(p, "dos") : i ? 0.75 * b(p, "double") : 1), life: Math.min(3, (S.range + 30) / S.speed), bounce: n(p, "rebond") + (S.bounce ?? 0), pass: third || heavy > 1 ? 99 : n(p, "perce"), hit: [], boost: false, ret: third, ...extra });
  }
}
function heroStep(st, p, inp) {
  for (const k of ["inv", "hurt"]) p[k] = Math.max(0, p[k] - DT);
  p.since += DT; p.up += DT; p.still = p.mv ? 0 : p.still + DT;
  if (n(p, "tonnerre") && !p.down && st.phase === "fight" && (p.orage += DT) >= 4) { const f = st.foes.filter(reachable).sort((a, b) => b.hp - a.hp)[0]; if (f) { p.orage = 0; st.ev.push({ k: "foudre", x: f.x, y: f.y }); hitFoe(st, p, f, 24 * n(p, "tonnerre") * b(p, "tonnerre")); } }
  if (p.off) { p.offT += DT; p.mv = false; if (p.offT > 20) p.gone = true; return; }
  if (p.down) {
    p.mv = false; p.downT += DT;
    const near = targets(st).some((q) => q !== p && dist(p, q) < 44);
    p.rev = clamp(p.rev + (near ? DT / 3 : -DT / 6), 0, 1);
    if (p.rev >= 1) { p.down = false; p.hp = p.max * 0.4; p.inv = 2; p.up = 0; st.ev.push({ k: "up", x: p.x, y: p.y }); }
    return;
  }
  petStep(st, p);
  p.garde = Math.max(0, p.garde - DT); p.dashCd = Math.max(0, p.dashCd - DT); if (!p.res && (p.resCd -= DT) <= 0) p.res = 1;
  if (n(p, "epines") && st.phase === "fight") { const c = 2 * n(p, "epines") + (fusion(p, "roncier") ? 2 : 0); for (let i = 0; i < c; i++) { const [x, y] = thorn(p, i, c, st.t); for (const f of st.foes) if (reachable(f) && !(f.orb > st.t) && hyp(f.x - x, f.y - y) < f.r + 8) { f.orb = st.t + 0.5; hitFoe(st, p, f, 7 * b(p, "epines")); } } }
  const second = p.dashCd > 0 && p.voies.doublon > 0 && p.res > 0;
  if (inp?.d && (p.dashCd <= 0 || second) && p.dashT <= 0 && p.rac <= 0) { // la ruée : courte, rapide, et rien ne touche
    const l = hyp(inp.x || 0, inp.y || 0), a = l > 0.15 ? Math.atan2(inp.y, inp.x) : p.a; p.dx = Math.cos(a); p.dy = Math.sin(a); p.dashT = DASH; p.dash = []; p.inv = Math.max(p.inv, DASH + 0.1); if (second) { p.res = 0; p.resCd = dashWait(p) * (2.5 - 0.5 * p.voies.doublon); } else { p.twin = p.rune === "jumelle" && !p.twin; p.dashCd = p.twin ? 0.05 : dashWait(p); } p.vent = p.voies.vent > 0; p.sil = n(p, "lancee") > 0;
    if (n(p, "rafale")) { st.ev.push({ k: "souffle_", x: p.x, y: p.y }); near_(st, p, p, 85, 10 * n(p, "rafale") * b(p, "rafale"), (o) => { const F = FOES[o.k], d = dist(o, p) || 1; if (!F.boss && F.speed) slide(st, o, ((o.x - p.x) / d) * 46, ((o.y - p.y) / d) * 46, Math.min(o.r * 0.8, 9.5), F.fly); }); }
    if (p.voies.bourrasque) for (let i = 0, c = 2 + p.voies.bourrasque; i < c; i++) st.shots.push({ id: st.id++, by: p.i, k: "arc", x: p.x, y: p.y, vx: Math.cos(p.a + (i * 6.283) / c) * 300, vy: Math.sin(p.a + (i * 6.283) / c) * 300, r: 5, dmg: 12, life: 0.5, bounce: 0, pass: 1, hit: [], boost: false, leaf: 1 }); p.echo = p.rune === "echo"; st.ev.push({ k: "dash", i: p.i, x: p.x, y: p.y });
    if (p.rune === "ancre") { for (const f of st.foes) { const e = dist(f, p); if (reachable(f) && !FOES[f.k].boss && FOES[f.k].speed && e < 150 && e > 8) { const m = Math.min(e - 6, 55); f.slow = Math.max(f.slow, 0.8); slide(st, f, ((p.x - f.x) / e) * m, ((p.y - f.y) / e) * m, Math.min(f.r * 0.8, 9.5), FOES[f.k].fly); } } st.ev.push({ k: "ancre", x: p.x, y: p.y }); }
  }
  if (p.dashT > 0) {
    p.dashT -= DT; p.a = Math.atan2(p.dy, p.dx); p.mv = true; p.aim = false; for (let i = 0; i < 2; i++) slide(st, p, p.dx * 215 * DT, p.dy * 215 * DT, HERO_R);
    if (p.rune === "sillage" && !st.fires.some((o) => o.t > 1.5 && dist(o, p) < 18)) burn(st, p, "feu", p.x, p.y, 17, 1.8);
    if (p.rune === "renvoi") for (const s of st.shots) if (s.by < 0 && dist(s, p) < s.r + 30) { Object.assign(s, { by: p.i, k: "arc", vx: -s.vx * 1.5, vy: -s.vy * 1.5, dmg: 22, life: 2, bounce: 0, pass: 1, hit: [], boost: false, fx: undefined }); st.ev.push({ k: "renvoi", x: s.x, y: s.y }); }
    if (n(p, "elan")) for (const f of st.foes) if (reachable(f) && !p.dash.includes(f.id) && dist(f, p) < f.r + 16) { p.dash.push(f.id); hitFoe(st, p, f, 16 * n(p, "elan") * b(p, "elan")); }
    return;
  }
  for (const k of ["psn", "gel", "rac"]) if (p[k] > 0) { p[k] = Math.max(0, p[k] - DT); if (k === "psn") p.hp = Math.max(Math.min(1, p.hp), p.hp - 3.5 * DT); } // le poison n'achève pas
  if (fx(p) !== "porte" && st.pools.some((z) => z.a && onGround(z, p))) p.psn = Math.max(p.psn, 0.6); // l'acide
  const S = branch(p.stick);
  p.mv = moveHero(st, p, inp);
  p.cd -= DT * (WORLDS[st.world].zone === "light" && inZone(st, p) ? 1.4 : 1) * (p.gel > 0 ? 0.7 : 1);
  const R = S.range * (S.speed ? 1 : far_(p));
  let best = null, score = Infinity;
  if (st.phase === "fight") for (const f of st.foes) {
    if (!reachable(f)) continue;
    const d = dist(p, f) - f.r, s = d + (S.speed && !FOES[f.k].fly && !sees(st, p, f) ? 500 : 0);
    if (d < R && s < score) { best = f; score = s; }
  }
  p.aim = !!best && (S.move || !p.mv || p.rune === "marche");
  if (p.aim) p.a = Math.atan2(best.y - p.y, best.x - p.x);
  else if (p.mv) p.a = Math.atan2(inp.y, inp.x);
  if (p.aim && p.cd <= 0) attack(st, p, S, best);
  else if (!p.aim) p.cd = Math.max(p.cd, 0.12); // petit temps d'armement à l'arrêt
  if (st.phase === "fight" && WORLDS[st.world].zone === "geyser" && geyserOn(st.t) && inZone(st, p) && S.fx !== "porte") hurtHero(st, p, 8 * (1 + 0.03 * at(st)));
}

// ---------- monstres ----------
/** Les coups de chaque chef, dans l'ordre. Il en garde deux pour plus tard : un sous les deux tiers de sa vie, l'autre sous le tiers. Après chaque tour, il s'essouffle : c'est le moment de frapper.
 *  sillon : une fissure court vers toi ; ronde : un cercle, puis son centre ; croix : deux lignes, puis les diagonales ; vague : un mur de tirs avec un trou ; rebonds : des tirs qui reviennent. */
const PATTERNS = {
  rivalarc: ["eventail", "coup", "saut", "eventail", "rebonds", "charge", "vague", "ronde", "croix"], rivalepee: ["coup", "charge", "coup", "eventail", "sillon", "coup", "saut", "ronde", "croix"], rivalbaton: ["spirale", "coup", "saut", "ronde", "eventail", "croix", "rebonds", "sillon", "vague"],
  brute: ["charge", "anneau", "sillon", "pluie", "ronde"], reine: ["charge", "eventail", "appel", "sillon", "ronde"], pretre: ["saut", "spirale", "appel", "croix", "vague"],
  roi5: ["charge", "sillon", "appel", "anneau", "ronde"], roi1: ["vague", "pluie", "appel", "rebonds", "spirale"], roi3: ["eventail", "saut", "appel", "spirale", "ronde"], roi2: ["charge", "rebonds", "pluie", "sillon", "croix"],
  roi6: ["bond", "pluie", "bond", "appel", "ronde"], roi7: ["couronne", "charge", "sillon", "appel", "rebonds"], roi8: ["rafale", "eventail", "saut", "croix", "rafale"], roi9: ["trou", "spirale", "saut", "rebonds", "couronne"],
};
export const ruse = (st) => at(st) > 11;
function foeStep(st, f) {
  const F = FOES[f.k], D = hard(st);
  f.hit = Math.max(0, f.hit - DT);
  if (f.born > 0) { f.born -= DT; return; }
  if (f.burn > 0) { f.burn -= DT; f.hp -= f.burnD * DT; }
  if (f.psnT > 0) { f.psnT -= DT; f.hp -= f.psn * f.psnD * DT; }
  f.slow = Math.max(0, f.slow - DT);
  const T_ = targets(st);
  if (!T_.length) return;
  const p = T_.reduce((a, b) => (dist(f, a) <= dist(f, b) ? a : b)), d = dist(f, p) || 1;
  const k = (f.slow > 0 ? (F.boss ? 0.8 : 0.55) : 1) * DT;
  let vx = (p.x - f.x) / d, vy = (p.y - f.y) / d, v = F.speed * (f.el === "vif" ? 1.4 : 1) * (f.vite > st.t ? 1.4 : 1);
  f.cd -= k * (f.vite > st.t ? 1.4 : 1); f.actT -= k;
  if (f.k === "fantome") { const w = Math.sin(st.t * 2.2 + f.ph) * 0.9; [vx, vy] = [vx - vy * w, vy + vx * w]; }
  const wise = ruse(st); // passé le premier monde, les bêtes communes ont un second coup
  if (f.k === "archer") {
    if (f.act === "vise") { v = 0; if (f.actT <= 0) { const a = Math.atan2(f.dy, f.dx); for (const q of wise && ++f.n % 3 === 0 ? [-0.26, 0, 0.26] : [0]) foeShot(st, f, a + q, 175); f.act = ""; f.cd = 1.9; } }
    else if (f.cd <= 0 && sees(st, f, p)) { f.act = "vise"; f.actT = 0.55; f.dx = vx; f.dy = vy; v = 0; }
    else if (d < 130) { vx = -vx; vy = -vy; } else if (d < 210 && sees(st, f, p)) v = 0;
  }
  const near = (r, x = f.x, y = f.y) => T_.filter((q) => onGround({ x, y }, q, r + HERO_R)), aim = Math.atan2(vy, vx);
  let under = false;
  switch (f.k) {
    case "moucheron": { const w = Math.sin(st.t * 5 + f.ph) * 1.1; [vx, vy] = [vx - vy * w, vy + vx * w]; break; }
    case "gonfleur": // s'approche, enfle, et explose : aussi sur les siens
      if (f.act === "enfle") { v = 0; if (f.actT <= 0) { st.ev.push({ k: "boom", x: f.x, y: f.y, r: 60 }); near(60).forEach((q) => hurtHero(st, q, f.dmg)); for (const o of st.foes) if (o !== f && reachable(o) && onGround(f, o, 60 + o.r)) { o.hp -= 30; o.hit = 0.12; } f.hp = 0; } }
      else if (d < 62) { f.act = "enfle"; f.actT = 0.8; v = 0; } break;
    case "cuirasse": { const t = Math.atan2(Math.sin(aim - f.a), Math.cos(aim - f.a)); f.a += clamp(t, -1.5 * k, 1.5 * k); if (Math.abs(t) > 1.2) v *= 0.3; if (wise && f.n > 4) v = F.speed * 1.7; break; } // se tourne lentement : on le prend à revers
    case "soigneur": // fuit et soigne les autres
      if (st.foes.some((o) => o.k !== "soigneur")) { if (d < 150) { vx = -vx; vy = -vy; v *= 0.8; } else if (d < 230) v = 0; } // seul, il vient au contact
      if (f.cd <= 0) { const sick = st.foes.filter((o) => o !== f && o.born <= 0 && o.hp < o.max && dist(o, f) < 150); f.cd = sick.length ? 2.4 : 0.4; for (const o of sick) { o.hp = Math.min(o.max, o.hp + (FOES[o.k].boss ? 10 : 14)); st.ev.push({ k: "soin", x: o.x, y: o.y, fx: f.x, fy: f.y }); } } break;
    case "tambour": // reste en arrière ; ceux qui l'entendent vont plus vite et frappent plus souvent
      if (f.act === "roule") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 3.4; st.ev.push({ k: "tambour", x: f.x, y: f.y }); for (const o of st.foes) if (o !== f && dist(o, f) < 190) o.vite = st.t + 2.8; } }
      else if (f.cd <= 0 && st.foes.some((o) => o.k !== "tambour" && o.born <= 0 && dist(o, f) < 190)) { f.act = "roule"; f.actT = 0.6; v = 0; } else if (st.foes.some((o) => o.k !== "tambour")) { if (d < 150) { vx = -vx; vy = -vy; } else if (d < 230) v = 0; } break;
    case "taupe": // creuse, puis surgit sous les pieds
      if (f.act === "dessous") { under = true; v = 118; if ((d < 14 || f.actT <= 0) && !blocked(st, f.x, f.y, 11)) { f.act = "sort"; f.actT = 0.6; v = 0; } }
      else if (f.act === "sort") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 2.2; st.ev.push({ k: "terre", x: f.x, y: f.y }); near(30).forEach((q) => hurtHero(st, q, f.dmg)); } }
      else if (f.cd <= 0) { f.act = "dessous"; f.actT = 3; } break;
    case "meduse": // dérive, puis se décharge autour d'elle
      if (f.act === "decharge") { v = 0; if (f.actT <= 0) { st.ev.push({ k: "decharge", x: f.x, y: f.y, r: 58 }); near(58).forEach((q) => hurtHero(st, q, f.dmg)); f.act = ""; f.cd = 2; } } else if (f.cd <= 0 && d < 95) { f.act = "decharge"; f.actT = 0.8; v = 0; } break;
    case "squelette": case "fantome": if (!wise) break; // et sinon, comme les suivants
    case "scorpion": case "loup": case "mante": case "lancier": // vise, bondit (la mante, deux fois de suite)
      if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = f.k === "squelette" || f.k === "fantome" ? 0.3 : 0.42; } } else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 270; if (f.actT <= 0) { f.act = ""; f.cd = f.k === "mante" && f.n++ % 2 === 0 ? 0.05 : f.k === "squelette" || f.k === "fantome" ? 2.6 : 1.8; } }
      else if (f.cd <= 0 && d < (f.k === "squelette" || f.k === "fantome" ? 95 : 130) && (F.fly || sees(st, f, p))) { f.act = "prepare"; f.actT = f.k === "mante" ? 0.42 : 0.55; f.dx = vx; f.dy = vy; v = 0; } break;
    case "porteur": { // se met entre les siens et toi ; seul, il avance
      const t = Math.atan2(Math.sin(aim - f.a), Math.cos(aim - f.a)); f.a += clamp(t, -1.9 * k, 1.9 * k); const l = st.foes.filter((o) => o.k !== "porteur" && FOES[o.k].cost && reachable(o)).sort((a, b) => dist(a, f) - dist(b, f))[0];
      if (l && f.n < SHIELD.porteur) { const e = dist(l, p) || 1, x = l.x + ((p.x - l.x) / e) * 34, y = l.y + ((p.y - l.y) / e) * 34, q = hyp(x - f.x, y - f.y); if (q < 5) v = 0; else { vx = (x - f.x) / q; vy = (y - f.y) / q; } } else if (f.n >= SHIELD.porteur) v *= 1.5; break; }
    case "cavalier": // tourne autour de toi, puis traverse l'arène au galop
      if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.95; } } else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 320; if (f.actT <= 0) { f.act = ""; f.cd = 1.9; } }
      else if (f.cd <= 0 && d < 300 && sees(st, f, p)) { f.act = "prepare"; f.actT = 0.7; f.dx = vx; f.dy = vy; v = 0; } else if (d < 190) { const q = Math.sin(f.ph) > 0 ? 1 : -1; [vx, vy] = d < 120 ? [-vx, -vy] : [-vy * q, vx * q]; } break;
    case "jumeau": { // l'un bondit pendant que l'autre vise, puis ils échangent ; à terre, il attend quatre secondes que l'autre le relève
      if (f.act === "tas") { v = 0; under = true; if (f.actT <= 0) { f.act = ""; f.cd = 1; st.ev.push({ k: "up", x: f.x, y: f.y }); } break; }
      const mate = st.foes.find((o) => o.id === f.tw), alone = !mate || mate.act === "tas"; if (alone) v *= 1.45;
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { for (const q of [-0.13, 0.13]) foeShot(st, f, Math.atan2(f.dy, f.dx) + q, 165); f.act = ""; f.cd = 1.7; } }
      else if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.42; } } else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 270; if (f.actT <= 0) { f.act = ""; f.cd = 1.5; } }
      else if (!alone && (Math.floor(st.t / 5) + (f.side ?? 0)) % 2) { if (f.cd <= 0 && sees(st, f, p)) { f.act = "vise"; f.actT = 0.6; f.dx = vx; f.dy = vy; v = 0; } else if (d < 140) { vx = -vx; vy = -vy; } else if (d < 210) v = 0; }
      else if (f.cd <= 0 && d < 130 && sees(st, f, p)) { f.act = "prepare"; f.actT = 0.5; f.dx = vx; f.dy = vy; v = 0; } break; }
    case "rival": // voit venir les coups, et s'écarte d'une ruée
      if (!f.act && !(f.esq > st.t)) { const s = st.shots.find((o) => o.by >= 0 && dist(o, f) < 62 && o.vx * (f.x - o.x) + o.vy * (f.y - o.y) > 0), hit = !s && p.since < 0.05 && d < 85; if (s || hit) { const a = s ? Math.atan2(s.vy, s.vx) + (rnd(st) < 0.5 ? 1.57 : -1.57) : aim + Math.PI; f.act = "esquive"; f.actT = 0.2; f.dx = Math.cos(a); f.dy = Math.sin(a); f.esq = st.t + Math.max(1.1, 2.6 - 0.12 * st.duel); st.ev.push({ k: "dash", i: 2, x: f.x, y: f.y }); } } break;
    case "tourbillon": near(125).forEach((q) => { const e = dist(f, q) || 1; if (q.rac <= 0) slide(st, q, ((f.x - q.x) / e) * 36 * DT, ((f.y - q.y) / e) * 36 * DT, HERO_R); }); break; // aspire
    case "momie": if (f.act === "tas") { v = 0; under = true; if (f.actT <= 0) f.act = ""; } else if (wise && f.n) v *= 1.5; break; // se relève une fois, enragée
    case "idole": // un rayon droit, annoncé, qui s'arrête aux murs
      if (f.act === "vise") { if (f.actT <= 0) { let l = 20; while (l < 620 && !blocked(st, f.x + f.dx * l, f.y + f.dy * l, 3)) l += 6; const u = f.x + f.dx * l, w = f.y + f.dy * l; st.ev.push({ k: "rayon", x: f.x, y: f.y, u, v: w }); for (const q of T_) { const a = clamp((q.x - f.x) * f.dx + (q.y - f.y) * f.dy, 0, l); if (hyp(q.x - f.x - f.dx * a, q.y - f.y - f.dy * a) < HERO_R + 5) hurtHero(st, q, f.dmg); } f.act = ""; f.cd = 2.4; } }
      else if (f.cd <= 0 && sees(st, f, p)) { f.act = "vise"; f.actT = 0.95; f.dx = vx; f.dy = vy; } break;
    case "oeuf": // à casser vite, sinon il éclot
      if (f.act === "eclot") { if (f.actT <= 0) { f.hp = 0; f.n = 1; for (let i = -1; i < 2; i++) spawn(st, "larve", f.x + i, f.y, D).born = 0.2; } } else if (!f.dx) { f.dx = 1; f.cd = 5; } else if (f.cd <= 0) { f.act = "eclot"; f.actT = 1.2; } break;
    case "poulpe": case "cracheuse": case "givreur": // de loin : flaque d'encre, ou éclat qui gèle
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { if (f.k !== "givreur") foeShot(st, f, Math.atan2(f.dy, f.dx), 165, { k: f.k === "poulpe" ? "encre" : "acide", r: 7, life: Math.max(0.4, f.n / 165) }); else foeShot(st, f, Math.atan2(f.dy, f.dx), 170, { k: "givre", r: 6, fx: ["gel", 2] }); f.act = ""; f.cd = 2.3; } }
      else if (f.cd <= 0 && d < 280 && sees(st, f, p)) { f.act = "vise"; f.actT = 0.6; f.dx = vx; f.dy = vy; f.n = d; v = 0; } else if (d < 120) { vx = -vx; vy = -vy; } else if (d < 200 && sees(st, f, p)) v = 0; break;
    case "boule": case "scarabee": // roule tout droit, rebondit, grossit
      if (!f.dx && !f.dy || f.n > 3) { f.dx = vx; f.dy = vy; f.n = 0; } if (f.k === "boule" && f.r < 20 && !blocked(st, f.x, f.y, (f.r + 1) * 0.8)) f.r += 0.9 * k; v = F.speed + (f.r - 12) * 7; vx = f.dx; vy = f.dy;
      if (blocked(st, f.x + vx * v * k, f.y, f.r * 0.8)) { f.dx = vx = -vx; f.n++; } if (blocked(st, f.x, f.y + vy * v * k, f.r * 0.8)) { f.dy = vy = -vy; f.n++; } break;
    case "rainette": // ne marche pas : elle saute là où le cercle l'annonce
      if (f.act === "racine") { v = 0; if (f.actT < 0.45) { under = true; const e = hyp(f.dx - f.x, f.dy - f.y); if (e > 1) { vx = (f.dx - f.x) / e; vy = (f.dy - f.y) / e; v = e / Math.max(f.actT, DT); } } if (f.actT <= 0) { st.ev.push({ k: "terre", x: f.x, y: f.y }); near(24).forEach((q) => hurtHero(st, q, f.dmg)); f.act = ""; f.cd = wise && ++f.n % 3 ? 0.35 : 1.5; } }
      else if (f.cd <= 0) for (const q of [Math.min(1, 135 / d), 0.5, 0.25]) { const x = f.x + (p.x - f.x) * q, y = f.y + (p.y - f.y) * q; if (blocked(st, x, y, 11)) continue; f.act = "racine"; f.actT = 0.85; f.dx = x; f.dy = y; break; } break;
    case "moustique": // pique, puis s'enfuit
      if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.4; } } else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 290; if (f.actT <= 0) { f.act = ""; f.cd = 2.2; } }
      else if (f.cd > 0.7) { const w = Math.sin(st.t * 6 + f.ph) * 1.2; [vx, vy] = [-vx - vy * w, -vy + vx * w]; } else if (f.cd <= 0 && d < 150) { f.act = "prepare"; f.actT = 0.45; f.dx = vx; f.dy = vy; v = 0; } break;
    case "bolet": // gonfle son chapeau, et ses spores empoisonnent le sol
      if (f.act === "enfle") { v = 0; if (f.actT <= 0) { st.pools.push({ x: f.x, y: f.y, r: 54, t: 4.5, a: 1 }); if (st.pools.length > 5) st.pools.shift(); st.ev.push({ k: "flaque", x: f.x, y: f.y, a: 1 }); near(54).forEach((q) => hurtHero(st, q, f.dmg, ["psn", 2])); f.act = ""; f.cd = 3.4; } } else if (f.cd <= 0 && d < 140) { f.act = "enfle"; f.actT = 0.8; v = 0; } break;
    case "lezard": { // court sans s'arrêter : le sol brûle derrière lui
      f.a += clamp(Math.atan2(Math.sin(aim - f.a), Math.cos(aim - f.a)), -2.3 * k, 2.3 * k); if (blocked(st, f.x + Math.cos(f.a) * 16, f.y + Math.sin(f.a) * 16, 8)) f.a += 4.2 * k * (Math.sin(f.ph) > 0 ? 1 : -1) + 0.03; vx = Math.cos(f.a); vy = Math.sin(f.a); if (f.cd <= 0) { f.cd = 0.3; menace(st, { x: f.x, y: f.y, r: 17, t: 0.75, dmg: f.dmg * 0.7, feu: 1 }); } break; }
    case "cendre": { const w = Math.sin(st.t * 3 + f.ph) * 0.8; [vx, vy] = [vx - vy * w, vy + vx * w]; if (d < 24) v = 0; if (f.cd <= 0 && d < 90) { f.cd = 1.25; menace(st, { x: f.x, y: f.y + 8, r: 25, t: 0.7, dmg: f.dmg, feu: 1 }); } break; } // vole au-dessus de toi et lâche des braises
    case "fondeur": // frappe le sol : une fissure court jusqu'à toi, et plus loin
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { for (const q of wise ? [-0.22, 0.22] : [0]) for (let i = 1; i < 8; i++) { const x = f.x + Math.cos(aim + q) * i * 40, y = f.y + Math.sin(aim + q) * i * 40; if (x < 8 || y < 8 || x > W - 8 || y > H - 8) break; menace(st, { x, y, r: 21, t: 0.5 + i * 0.1, dmg: f.dmg, feu: 1 }); } f.act = ""; f.cd = 2.8; } }
      else if (f.cd <= 0 && d < 280) { f.act = "vise"; f.actT = 0.55; v = 0; } else if (d < 90) { vx = -vx; vy = -vy; } break;
    case "cerfvolant": { // tourne autour de toi et tire sans s'arrêter
      const q = Math.sin(f.ph) > 0 ? 1 : -1, far = clamp((d - 135) / 45, -1, 1); [vx, vy] = [vx * far - vy * q, vy * far + vx * q]; const e = hyp(vx, vy) || 1; vx /= e; vy /= e; if (f.cd <= 0 && d < 240) { f.cd = wise ? 1.5 : 1.9; foeShot(st, f, aim, 150); } break; }
    case "souffleur": // gonfle ses joues, puis te repousse
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { f.act = "vent"; f.actT = 1.3; f.n = 0; } }
      else if (f.act === "vent") { v = 0; for (const q of T_) { const e = dist(f, q) || 1; if (e < 230 && q.rac <= 0 && ((q.x - f.x) * f.dx + (q.y - f.y) * f.dy) / e > 0.7) slide(st, q, f.dx * 88 * DT, f.dy * 88 * DT, HERO_R); } if (f.actT < 1.05 - f.n * 0.4) { f.n++; foeShot(st, f, Math.atan2(f.dy, f.dx) + (f.n - 2) * 0.22, 170); } if (f.actT <= 0) { f.act = ""; f.cd = 2.2; } }
      else if (f.cd <= 0 && d < 210) { f.act = "vise"; f.actT = 0.6; f.dx = vx; f.dy = vy; v = 0; } break;
    case "nuee": // trois éclairs de suite, là où tu te trouves
      if (f.act === "orage") { v = 0; if (f.actT <= 0) { menace(st, { x: p.x, y: p.y, r: 23, t: 0.75, dmg: f.dmg, vif: 1 }); if (++f.n > 2) { f.act = ""; f.cd = 2.6; } else f.actT = 0.42; } } else if (f.cd <= 0 && d < 260) { f.act = "orage"; f.actT = 0.5; f.n = 0; v = 0; } else if (d < 110) { vx = -vx; vy = -vy; } break;
    case "comete": // traverse tout jusqu'au mur, et reste sonnée
      if (f.act === "souffle") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 0.8; } } else if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 2; } }
      else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 350; const x = f.x + vx * v * k, y = f.y + vy * v * k; if (f.actT <= 0 || x < f.r || y < f.r || x > W - f.r || y > H - f.r) { v = 0; f.act = "souffle"; f.actT = 1.5; st.ev.push({ k: "terre", x: f.x, y: f.y }); if (wise) for (let i = 0; i < 6; i++) foeShot(st, f, i * 1.047 + f.ph, 120); } }
      else if (f.cd <= 0) { f.act = "prepare"; f.actT = 0.75; f.dx = vx; f.dy = vy; v = 0; } break;
    case "astre": // une couronne d'éclats, encore et encore
      if (f.act === "pulse") { v = 0; if (f.actT <= 0) { f.n++; for (let i = 0; i < 7; i++) foeShot(st, f, (i / 7) * 6.283 + f.n * 0.45, 105, { life: 3 }); f.act = ""; f.cd = 2.7; } } else if (f.cd <= 0 && d < 300) { f.act = "pulse"; f.actT = 0.8; v = 0; } break;
    case "image": { // ton image à l'envers : elle bouge quand tu bouges, tire quand tu tires, et s'essouffle toutes les cinq secondes
      if (f.act === "souffle") { v *= 0.55; if (f.actT <= 0) { f.act = ""; f.n = 0; } break; } if ((f.n += k) > 5) { f.act = "souffle"; f.actT = 1.8; v = 0; break; }
      const x = clamp(W - p.x, 20, W - 20), y = clamp(H - p.y, 30, H - 30), e = hyp(x - f.x, y - f.y); vx = (x - f.x) / (e || 1); vy = (y - f.y) / (e || 1); v = Math.min(v, e * 6); if (f.cd <= 0 && p.since < 0.06) { f.cd = 0.95; foeShot(st, f, aim, 165); } break; }
    case "ronce": // plantée : ses racines visent l'endroit où tu es
      if (f.act === "racine") { if (f.actT <= 0) { st.ev.push({ k: "terre", x: f.dx, y: f.dy }); near(22, f.dx, f.dy).forEach((q) => hurtHero(st, q, f.dmg, ["rac", 1.1])); f.act = ""; f.cd = 2.1; } }
      else if (f.cd <= 0 && d < 330) { f.act = "racine"; f.actT = 0.85; f.dx = p.x; f.dy = p.y; } break;
    case "follet": // se téléporte, puis tire trois lueurs
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { for (let i = -1; i < 2; i++) foeShot(st, f, aim + i * 0.3, 150); if (wise) for (const q of [-0.9, 0.9]) foeShot(st, f, aim + q, 120); f.act = ""; f.cd = 2.2; } }
      else if (f.cd <= 0) { for (let i = 0; i < 12; i++) { const a = rnd(st) * 6.28, r = 115 + rnd(st) * 50, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!blocked(st, x, y, 14)) { st.ev.push({ k: "tele", x: f.x, y: f.y, u: x, v: y }); f.x = x; f.y = y; break; } } f.act = "vise"; f.actT = 0.65; v = 0; } break;
  }
  if (F.boss) {
    const mood = f.hp < f.max * 0.33 ? 2 : f.hp < f.max * 0.66 ? 1 : 0;
    if (mood > (f.rage || 0)) { f.rage = mood; f.act = ""; f.cd = 0.9; f.beat = 0; st.shots = st.shots.filter((s) => s.by >= 0); st.marks = []; st.ev.push({ k: "rage", x: f.x, y: f.y }); put(st, "coeur", f.x, f.y, 0.15); } // il change de façon : l'arène se vide, et il laisse un cœur
    if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.85; } }
    else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 300; if (f.actT <= 0) { if (f.rage > 1 && !f.again) { f.again = true; f.act = "prepare"; f.actT = 0.42; f.dx = (p.x - f.x) / d; f.dy = (p.y - f.y) / d; } else { f.again = false; f.act = ""; f.cd = 1.4; } } } // à bout, il charge deux fois
    else if (f.act === "souffle") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 0.5; } }
    else if (f.act === "esquive") { vx = f.dx; vy = f.dy; v = 400; if (f.actT <= 0) { f.act = ""; f.cd = Math.min(f.cd, 0.35); } }
    else if (f.act === "coup") { v = 0; if (f.actT <= 0) { const a = Math.atan2(f.dy, f.dx); st.ev.push({ k: "slash", x: f.x, y: f.y, a, r: 78, w: 1.3, s: "epee", foe: 1 }); for (const q of T_) if (dist(f, q) < 78 + HERO_R * 0.6 && Math.cos(Math.atan2(q.y - f.y, q.x - f.x) - a) > 0.27) hurtHero(st, q, f.dmg); f.act = ""; f.cd = 0.75; } }
    else if (f.act === "vague") { v = 0; if (f.actT <= 0) { const low = p.y < 200, hole = 50 + rnd(st) * (W - 100); for (let x = 12; x < W; x += 23) if (Math.abs(x - hole) > 38) foeShot(st, f, low ? -Math.PI / 2 : Math.PI / 2, 112, { x, y: low ? H - 12 : 12, life: 6 }); f.actT = 1.5; if (--f.left <= 0) { f.act = ""; f.cd = 1.9; } } }
    else if (f.act === "gonfle") { v = 0; if (f.actT <= 0) {
      const c = F.ring; const back = f.back; if (f.rage && !back) menace(st, { x: p.x, y: p.y, r: 27, t: 0.9, dmg: f.dmg * 0.8 }); for (let i = 0; i < (back ? 7 : c); i++) foeShot(st, f, (i / (back ? 7 : c)) * Math.PI * 2 + f.n * 0.2, back ? 105 : 125, back ? { bounce: 1, life: 4.5 } : {});
      f.act = ""; f.cd = 1.5; } }
    else if (f.act === "eventail") { v = 0; if (f.actT <= 0) { for (let i = -2; i < 3; i++) foeShot(st, f, aim + i * 0.24, 150); f.actT = 0.42; if (--f.left <= 0) { f.act = ""; f.cd = 1.4; } } }
    else if (f.act === "spirale") { v = 0; if ((f.left -= k) <= 0) { f.left = 0.13; f.spin = (f.spin ?? 0) + 0.37; for (const q of [0, Math.PI]) foeShot(st, f, f.spin + q, 118); } if (f.actT <= 0) { f.act = ""; f.cd = 1.5; } }
    else if (f.act === "pluie") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 1.3; } }
    else if (f.act === "bond") { v = 0; if (f.actT < 0.5) { under = true; const e = hyp(f.dx - f.x, f.dy - f.y); if (e > 1) { vx = (f.dx - f.x) / e; vy = (f.dy - f.y) / e; v = e / Math.max(f.actT, DT); } } if (f.actT <= 0) { if (f.rage) for (let i = 0; i < 8; i++) foeShot(st, f, i * 0.785 + f.n, 120); if (--f.left > 0) { f.actT = 0.95; f.dx = clamp(p.x, 30, W - 30); f.dy = clamp(p.y, 40, H - 30); menace(st, { x: f.dx, y: f.dy, r: 52, t: 0.95, dmg: f.dmg }); } else { f.act = ""; f.cd = 1.2; } } }
    else if (f.act === "rafale" || f.act === "trou") { // le vent te chasse, ou le vide t'aspire
      v = 0; const s = f.act === "trou" ? -62 : 70; for (const q of T_) { const e = dist(f, q) || 1; if (q.rac <= 0) slide(st, q, ((q.x - f.x) / e) * s * DT, ((q.y - f.y) / e) * s * DT, HERO_R); }
      if ((f.left -= k) <= 0) { f.left = f.rage ? 0.42 : 0.55; if (s > 0) for (const q of [-0.35, 0.35]) foeShot(st, f, aim + q + Math.sin(st.t * 3) * 0.3, 150); else { const q = rnd(st) * 6.283; foeShot(st, f, Math.atan2(-Math.sin(q), -Math.cos(q)), 125, { x: clamp(f.x + Math.cos(q) * 210, 12, W - 12), y: clamp(f.y + Math.sin(q) * 210, 12, H - 12), life: 1.6 }); } }
      if (f.actT <= 0) { if (s < 0) for (let i = 0; i < 12; i++) foeShot(st, f, i * 0.5236 + f.n, 130); f.act = ""; f.cd = 1.6; } }
    else {
      if (f.cd <= 0) {
        const L = f.k === "rival" ? PATTERNS[`rival${SUBS[f.sub]?.fam ?? "epee"}`].slice(0, 5 + st.duel) : PATTERNS[f.k === "roi" ? `roi${st.world}` : f.k] ?? PATTERNS.roi5, size = L.length - 2 + (f.rage || 0), tired = f.beat >= size; f.dx = vx; f.dy = vy; v = 0;
        const fresh = f.rage && !f.beat, move = tired ? "souffle" : L[fresh ? size - 1 : (f.beat - (f.rage ? 1 : 0) + size) % size]; f.beat = tired ? 0 : (f.beat || 0) + 1; f.n++; f.back = move === "rebonds"; // fâché, il commence par son nouveau coup
        const mark = (x, y, t) => x > 8 && y > 8 && x < W - 8 && y < H - 8 && menace(st, { x, y, r: 27, t, dmg: f.dmg * 0.9, ...(st.world === 7 && { feu: 1 }) }), rest = (t) => { f.act = "pluie"; f.actT = t; };
        if (tired) { f.act = "souffle"; f.actT = 2.4; st.ev.push({ k: "souffle", x: f.x, y: f.y }); }
        else if (move === "coup") { if (d < 96) { f.act = move; f.actT = f.rage ? 0.42 : 0.52; } else { f.act = "prepare"; f.actT = 0.42; } }
        else if (move === "sillon") { for (const q of f.rage ? [-0.5, 0, 0.5] : [0]) for (let i = 1; i < 12; i++) mark(f.x + Math.cos(aim + q) * i * 42, f.y + Math.sin(aim + q) * i * 42, 0.65 + i * 0.07); rest(1.1); }
        else if (move === "ronde") { for (let i = 0; i < 9; i++) mark(p.x + Math.cos(i * 0.698) * 80, p.y + Math.sin(i * 0.698) * 80 * FLAT, 0.95); mark(p.x, p.y, 1.75); rest(1.5); }
        else if (move === "croix") { for (let i = -7; i < 8; i++) { mark(p.x + i * 46, p.y, 0.95); if (i) mark(p.x, p.y + i * 36, 0.95); if (f.rage > 1 && i) for (const q of [-1, 1]) mark(p.x + i * 34, p.y + q * i * 34, 1.75); } rest(1.4); }
        else if (move === "bond") { f.act = move; f.actT = 0.95; f.left = 2 + (f.rage || 0); f.dx = clamp(p.x, 30, W - 30); f.dy = clamp(p.y, 40, H - 30); menace(st, { x: f.dx, y: f.dy, r: 52, t: 0.95, dmg: f.dmg }); }
        else if (move === "couronne") { const a = rnd(st) * 6.283; for (let r = 1; r < 7; r++) { const c = 5 * r + 1; for (let i = 0; i < c - (r > 1 ? 2 : 0); i++) mark(f.x + Math.cos(a * r + (i / c) * 6.283) * r * 52, f.y + Math.sin(a * r + (i / c) * 6.283) * r * 52 * 0.8, 0.45 + r * 0.24); } rest(1.7); } // des cercles qui s'éloignent, chacun avec une brèche
        else if (move === "rafale" || move === "trou") { f.act = move; f.actT = move === "trou" ? 2.6 : 1.9; f.left = 0.5; }
        else if (move === "vague") { f.act = move; f.actT = 0.7; f.left = f.rage > 1 ? 2 : 1; }
        else if (move === "appel") { for (let i = -1; i < 2; i += 2) if (st.foes.length < 5) spawn(st, F.calls ?? WORLDS[st.world].calls ?? "larve", clamp(f.x + i * 60, 20, W - 20), clamp(f.y + 20, 20, H - 20), D); f.cd = 1.4; }
        else if (move === "pluie") { f.act = "pluie"; f.actT = 0.9; for (let i = 0; i < 6; i++) { const q = T_[i % T_.length], a = rnd(st) * 6.28, r = i < T_.length ? 0 : 45 + rnd(st) * 90; menace(st, { x: clamp(q.x + Math.cos(a) * r, 24, W - 24), y: clamp(q.y + Math.sin(a) * r, 24, H - 24), r: 27, t: 0.95 + (i % 3) * 0.16, dmg: f.dmg * 0.9 }); } }
        else if (move === "eventail") { f.act = move; f.actT = 0.6; f.left = 3; } else if (move === "spirale") { f.act = move; f.actT = 2; f.left = 0.5; }
        else { if (move === "saut") for (let i = 0; i < 12; i++) { const x = 50 + rnd(st) * (W - 100), y = 70 + rnd(st) * (H - 240); if (!blocked(st, x, y, 24) && hyp(x - p.x, y - p.y) > 110) { st.ev.push({ k: "tele", x: f.x, y: f.y, u: x, v: y }); f.x = x; f.y = y; break; } } f.act = move === "charge" ? "prepare" : "gonfle"; f.actT = f.rage ? 0.62 : 0.75; }
      }
    }
  }
  if (f.cale > 0) { f.cale -= DT; if (f.act !== "charge" && !under) v = 0; }
  const fly = F.fly || under, body = F.boss || f.k === "boule" || f.k === "scarabee" ? f.r * 0.8 : Math.min(f.r * 0.8, 9.5);
  if (v && !fly && f.k !== "boule" && f.k !== "scarabee" && f.act !== "charge" && !sees(st, f, p)) { // un mur entre les deux : on le contourne
    if (!f.way || (f.wayT -= DT) <= 0 || dist(f, f.way) < 3) { f.way = path(st, f, p); f.wayT = 0.5; }
    const e = dist(f, f.way) || 1; vx = (f.way.x - f.x) / e; vy = (f.way.y - f.y) / e;
  } else f.way = null;
  if (v && !slide(st, f, vx * v * k, vy * v * k, f.way ? Math.min(body, 7.9) : body, fly) && (f.act === "charge" || f.act === "esquive")) f.actT = 0;
  for (const g of st.foes) if (g !== f && g.born <= 0) { const e = dist(f, g), m = (f.r + g.r) * 0.85; if (e < m && e > 0.01 && !F.boss && F.speed && !under) slide(st, f, ((f.x - g.x) / e) * 40 * DT, ((f.y - g.y) / e) * 40 * DT, body, F.fly); }
  if (!under && f.act !== "esquive" && f.act !== "sort" && f.act !== "souffle" && f.hp > 0) for (const q of T_) if (dist(f, q) < f.r + HERO_R - 3) { if (fx(q) === "epineux" && q.inv <= 0) hitFoe(st, q, f, 14, false); hurtHero(st, q, f.dmg, F.fx); }
}

// ---------- tirs ----------
/** Du feu ou des ronces laissés par une rune : ne blessent que les monstres. */
function burn(st, p, k, x, y, r, t) { st.fires.push({ k, x, y, r, t, by: p.i }); if (st.fires.length > 24) st.fires.shift(); }
function fireStep(st) {
  for (const o of st.fires) { o.t -= DT; for (const f of st.foes) if (reachable(f) && f.hp > 0 && !FOES[f.k].fly && !(f.fireT > st.t) && dist(o, f) < o.r + f.r) { f.fireT = st.t + 0.4; hitFoe(st, st.players[o.by], f, 6); } }
  st.fires = st.fires.filter((o) => o.t > 0);
}
/** La rune Retour : le tir fait demi-tour, traverse tout et revient dans la main. */
function turn(s) { if (!s.ret) return false; Object.assign(s, { ret: false, back: true, life: 2.5, hit: [] }); return true; }
/** L'encre s'étale : on y patauge. */
function splash(st, s) { s.life = 0; st.pools.push({ x: s.x, y: s.y, r: 32, t: 5, a: s.k === "acide" ? 1 : 0 }); if (st.pools.length > 5) st.pools.shift(); st.ev.push({ k: "flaque", x: s.x, y: s.y, a: s.k === "acide" ? 1 : 0 }); }
/** Ce qu'un tir garde de sa force après avoir traversé un monstre, après un rebond ; et la cadence qui reste par tir en plus. */
export const LOSS = { pass: 0.67, bounce: 0.7, double: 0.85 };
function shotStep(st, s) {
  s.life -= DT;
  const S = SUBS[s.k]; // rien pour les tirs des monstres
  if (s.back) { const p = st.players[s.by], d = dist(s, p), v = Math.max(300, hyp(s.vx, s.vy)); if (d < 16 || s.life <= 0) return void (s.life = 0); s.vx = ((p.x - s.x) / d) * v; s.vy = ((p.y - s.y) / d) * v; s.x += s.vx * DT; s.y += s.vy * DT; for (const f of st.foes) if (reachable(f) && !s.hit.includes(f.id) && dist(s, f) < s.r + f.r) { hitFoe(st, p, f, s.dmg, s.boost, null, { s: s.k, a: Math.atan2(s.vy, s.vx) }); s.hit.push(f.id); } return; }
  if (s.life <= 0 && turn(s)) return;
  if (S?.home) { // tourne vers le monstre le plus proche
    const f = st.foes.filter((o) => reachable(o) && dist(o, s) < 190).sort((a, b) => dist(a, s) - dist(b, s))[0];
    if (f) { const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), d = Math.atan2(f.y - s.y, f.x - s.x) - a, b = a + clamp(Math.atan2(Math.sin(d), Math.cos(d)), -S.home * DT, S.home * DT); s.vx = Math.cos(b) * v; s.vy = Math.sin(b) * v; }
  }
  if ((s.k === "encre" || s.k === "acide") && s.life <= 0) return splash(st, s);
  const nx = s.x + s.vx * DT, ny = s.y + s.vy * DT, r = Math.min(s.r, 5);
  const hx = blocked(st, nx, s.y, r), hy = blocked(st, s.x, ny, r);
  if (hx || hy || blocked(st, nx, ny, r)) {
    if ((s.k === "encre" || s.k === "acide")) return splash(st, s);
    const w = s.by >= 0 && st.walls.find((o) => o.fente && nx > o.x - 7 && nx < o.x + o.w + 7 && ny > o.y - 7 && ny < o.y + o.h + 7); if (w) chip(st, w);
    if (s.bounce <= 0) { if (!turn(s)) { s.life = 0; } return; }
    s.bounce--; s.hit = []; if (s.by >= 0) s.dmg *= LOSS.bounce; if (s.by >= 0 && !s.rz && n(st.players[s.by], "rebond")) { s.rz = 1; s.dmg *= b(st.players[s.by], "rebond"); }
    if (hx || !hy) s.vx = -s.vx;
    if (hy || !hx) s.vy = -s.vy;
    return;
  }
  s.x = nx; s.y = ny;
  if (s.by < 0) { for (const p of targets(st)) if (dist(s, p) < s.r + HERO_R - 2) { hurtHero(st, p, s.dmg, s.fx); if ((s.k === "encre" || s.k === "acide")) splash(st, s); s.life = 0; } return; }
  const p = st.players[s.by];
  if (st.foes.length) for (const f of st.foes) if (f.k === "porteur" && f.n < SHIELD.porteur && reachable(f) && !s.hit.includes(-f.id) && hyp(s.x - f.x - Math.cos(f.a) * 17, s.y - f.y - Math.sin(f.a) * 15) < 19 && s.vx * Math.cos(f.a) + s.vy * Math.sin(f.a) < 0) { // son bouclier arrête aussi ce qui visait les autres
    f.n++; st.ev.push({ k: f.n >= SHIELD.porteur ? "brise" : "bloc", x: f.x + Math.cos(f.a) * 17, y: f.y + Math.sin(f.a) * 12 }); if (s.pass < 99 && !S.pierce) { if (!turn(s)) { s.life = 0; } return; } s.hit.push(-f.id);
  }
  if (!s.boost) for (const q of targets(st)) if (q.i !== s.by && dist(s, q) < s.r + 18) { s.boost = true; s.dmg *= 1.5; st.ev.push({ k: "cross", x: s.x, y: s.y }); } // tir croisé
  for (const f of st.foes) if (reachable(f) && !s.hit.includes(f.id) && dist(s, f) < s.r + f.r) {
    hitFoe(st, p, f, s.dmg, s.boost, { x: f.x - s.vx, y: f.y - s.vy }, s.leaf ? undefined : { s: s.k, a: Math.atan2(s.vy, s.vx) });
    const wide = s.boom; if (wide) { st.ev.push({ k: "boom", x: s.x, y: s.y, r: wide }); for (const o of st.foes) if (o !== f && reachable(o) && dist(o, s) < wide + o.r) hitFoe(st, p, o, s.dmg * 0.6 * (s.bG ?? 1), s.boost); }
    if (!S.pierce && s.pass-- <= 0) { s.life = 0; return; }
    if (n(p, "perce") && !s.pz) { s.pz = 1; s.dmg *= b(p, "perce"); }
    s.dmg *= n(p, "perce") ? 1 - (1 - LOSS.pass) / b(p, "perce") : LOSS.pass; s.hit.push(f.id);
  }
}

// ---------- choix de pouvoir ----------
export function pick(st, i, k) {
  const c = st.picks?.[i], p = st.players[i];
  if (st.phase !== "pick" || !c || c.done || !c.of.includes(k)) return false;
  if (SHOP[k]) { const cost = price(st, k); if (purse(st, p) < cost) return false; p.spent += cost; st.ev.push({ k: "paye", i, v: cost }); st.stock = st.stock.filter((o) => o !== k); }
  c.done = k;
  if (c.lache) { p.rel = p.rel.filter((o) => o !== k); p.sac.push(k); st.ev.push({ k: "score", i }); return true; }
  if (isRelique(k)) { p.sac = p.sac.filter((o) => o !== k); p.rel.push(k); if (k === "r-nid") p.jeu.push("ronce", "ronce", "ronce"); if (p.rel.length > PLACES) { c.of = [...p.rel]; c.lache = true; c.done = ""; } else st.ev.push({ k: "score", i }); return true; }
  if (c.tri) { p.jeu.splice(p.jeu.indexOf(k), 1); return true; }
  if (k === "rien" || PATHS[k]) return true;
  if (SHOP[k]) { if (k === "m-vie") p.hp = Math.min(p.max, p.hp + p.max * 0.4); else if (k === "m-force") p.force += 0.12; else if (k === "m-relique") p.don++; else { if (k === "m-tri") p.tri++; st.due++; } return true; }
  if (BETS[k]) {
    const lose = (q) => { p.hp = Math.max(1, p.hp * (1 - q)); }; let ok = 1; if (k === "b-sang") { lose(0.3); st.due += 2; } else if (k === "b-os") { ok = rnd(st) < 0.5 ? 1 : 0; if (ok) p.force += 0.35; else lose(0.5); }
    else { lose(0.5); const l = Object.keys(FUSIONS).filter((q) => !fusion(p, q)), q = l[Math.floor(rnd(st) * l.length)]; if (q) { for (const o of FUSIONS[q].of) if (!n(p, o)) { p.powers[o] = 1; p.pris.push(o); } p.compte = comptes(p.pris, p.powers); st.ev.push({ k: "fusion", i, f: q }); } else st.due += 2; }
    st.ev.push({ k: "pari", i, b: k, ok, x: p.x, y: p.y }); return true;
  }
  if (k === "p-non") return true;
  if (PACTES[k]) {
    const cut = { "p-lame": 0.8, "p-sang": 0.85, "p-faim": 0.85 }[k] ?? 1; p.max = Math.round(p.max * cut); p.hp = Math.min(p.max, p.hp);
    if (k === "p-lame") p.force += 0.3; else if (k === "p-ombre") { p.powers.second = 1; p.force = Math.max(0.5, p.force - 0.1); } else if (k === "p-faim") p.faim = 1.6;
    else if (k === "p-fievre") { p.frag *= 1.25; for (let q = 0; q < 2; q++) if (n(p, "vitesse") < MAX_STACK) gain(st, p, "vitesse"); }
    else { const l = choices(st, p, k === "p-main" ? 3 : 2); l.forEach((q) => play(st, p, q)); if (k === "p-main") p.jeu.push("ronce", "ronce", "ronce"); st.ev.push({ k: "don", i, l }); }
    return true;
  }
  if (AUTEL[k]) { if (k === "a-soin") p.hp = Math.min(p.max, p.hp + p.max * 0.6); else if (k === "a-force") p.force += 0.12; else if (k === "a-carte") { for (const q in p.powers) if (n(p, q) && !POWERS[q].flat) p.nv[q] = (p.nv[q] ?? 0) + 3; } else st.due++; return true; }
  play(st, p, k); return true;
}
function gain(st, p, k, or = 0) {
  p.pris.push(k); p.nb++; if (porte(p, "r-eponge") && !p.down) p.hp = Math.min(p.max, p.hp + p.max * 0.15 * porte(p, "r-eponge")); if (k === "ronce") { p.compte = comptes(p.pris, p.powers); if (p.rel.length) st.ev.push({ k: "score", i: p.i }); return; }
  const mirror = k !== "reflet" && n(p, "reflet"), twice = mirror || !POWERS[k].flat && porte(p, "r-coquille") && p.nb % 3 === 0; if (mirror) delete p.powers.reflet; if (twice) p.pris.push(k);
  const before = Object.keys(FUSIONS).filter((q) => fusion(p, q)); for (let i = twice ? 2 : 1; i; i--) { if (n(p, k) < (POWERS[k].max ?? MAX_STACK)) p.powers[k] = n(p, k) + 1; else p.nv[k] = (p.nv[k] ?? 0) + 3; if (or) p.pd[k] = (p.pd[k] ?? 0) + 1; if (k === "vigueur") { const v = Math.round(25 * boost(k, (p.cartes[k] ?? 0) + (p.nv[k] ?? 0), or)); p.max += v; p.hp += v; } } // déjà au bout : elle devient plus forte
  for (const q in FUSIONS) if (!before.includes(q) && fusion(p, q)) st.ev.push({ k: "fusion", i: p.i, f: q });
  p.compte = comptes(p.pris, p.powers); if (p.rel.length) st.ev.push({ k: "score", i: p.i });
}
/** Changer l'ordre de ses reliques : il compte, elles agissent de gauche à droite. */
export function ranger(st, i, l) { const p = st.players[i]; if (!p || st.picks || !Array.isArray(l) || l.length !== p.rel.length || new Set(l).size !== l.length || !l.every((k) => p.rel.includes(k))) return false; p.rel = [...l]; return true; }
/** Jouer une carte du deck : elle n'y revient que lorsqu'il est épuisé. */
function play(st, p, k) { const i = p.jeu.indexOf(k), or = i >= 0 && gilded(p, k) ? 1 : 0; if (i >= 0) { p.jeu.splice(i, 1); if (k !== "ronce") p.joue.push(k); } gain(st, p, k, or); }
/** Des cartes tirées du deck, toutes différentes. Deux exemplaires : deux fois plus de chances. */
function choices(st, p, many) {
  const can = () => p.jeu.filter((k) => !(POWERS[k]?.flat && n(p, k))); let l = can(); if (new Set(l).size < many && p.joue.length) { p.jeu.push(...p.joue); p.joue = []; l = can(); }
  const of = [], draw = (left) => { while (of.length < many && left.length) { const k = left[Math.floor(rnd(st) * left.length)]; of.push(k); left = left.filter((o) => o !== k); } }; draw(l); return of;
}
const hand = (p) => (has(p, "couronne") ? 4 : 3) + n(p, "eventail");
function openPicks(st, altar = "") {
  st.back = st.phase; st.phase = "pick"; st.pickT = 15; st.altar = altar; if (!altar) st.due--;
  const voies = altar === "chemin" ? some(st, lieux(st), 2) : [], owed = here(st).some((p) => p.don > 0); // une relique gagnée, ou celle du lieu
  st.picks = st.players.map((p) => {
    p.mv = p.aim = false; if (!p.down && (!altar || altar === "repos")) { p.hp = Math.min(p.max, p.hp + p.max * 0.12); p.inv = Math.max(p.inv, 1); }
    if (altar === "relique") { const mine = !owed || p.don > 0; if (p.don > 0) p.don--; return { of: [...p.sac.slice(0, 3), "rien"], done: p.gone || !mine ? "-" : "" }; }
    if (altar === "pacte") { const l = Object.keys(PACTES).filter((k) => k !== "p-non" && !(k === "p-ombre" && n(p, "second")) && !(k === "p-faim" && p.faim > 1)), of = []; while (of.length < 2) of.push(l.splice(Math.floor(rnd(st) * l.length), 1)[0]); return { of: [...of, "p-non"], done: p.gone ? "-" : "" }; }
    if (altar === "marchand") return { of: [...st.stock, "rien"], done: p.gone || st.partis.includes(p.i) ? "-" : "" };
    if (altar) return { of: altar === "chemin" ? [...voies, "rien"] : altar === "pari" ? [...Object.keys(BETS), "rien"] : Object.keys(AUTEL), done: p.gone ? "-" : "" };
    if (p.tri > 0) { p.tri--; const l = [...new Set(p.jeu)], of = l.filter((k) => k === "ronce"); while (of.length < 6 && of.length < l.length) { const k = l[Math.floor(rnd(st) * l.length)]; if (!of.includes(k)) of.push(k); } return { of, tri: true, done: p.gone || !of.length ? "-" : "" }; }
    const of = choices(st, p, hand(p));
    return { of, done: p.gone || !of.length ? "-" : "" };
  });
}
// ---------- ce qui tombe par terre ----------
/** La salle est vide : tout ce qui traîne vient au héros. */
const calm = (st) => !st.foes.length && st.waves < 1;
function put(st, k, x, y, v, id = "") { if (k === "xp" && !joueurs(st)) return; const a = rnd(st) * 6.283, q = 30 + rnd(st) * 60; st.loot.push({ id: st.id++, k, x: clamp(x, 14, W - 14), y: clamp(y, 14, H - 14), v, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, go: 0, ...(id && { b: id }) }); }
/** Un monstre laisse de l'XP, un peu de sève, parfois un cœur, très rarement une branche ; les chefs en donnent toujours une, la fin d'un niveau ordinaire une fois sur trois. */
function spill(st, f, last, prize) {
  const s = at(st), big = FOES[f.k].boss, c = Math.ceil(f.lot * 1.6); for (let i = 0; i < c; i++) put(st, "xp", f.x, f.y, f.lot / c);
  st.owed += (big ? (st.level === LEVELS && !st.abime ? 2 : 0.5) * (12 + 2 * s) : f.lot * sapRate(st)); const piece = Math.max(2, Math.round((12 + 2 * s) / 8)); while (st.owed >= piece) { st.owed -= piece; put(st, "seve", f.x, f.y, piece); }
  if (rnd(st) < 0.05 * (1 + Math.max(0, ...st.players.map((p) => n(p, "cueillette") * b(p, "cueillette"))))) put(st, "coeur", f.x, f.y, 0.15);
  if (st.defi) return; // au défi, on ne garde rien
  if (prize && rnd(st) < 0.35) put(st, "bois", f.x, f.y, 1, drop(Math.min(1, (s - 1) / (FULL - 1)), 1, () => rnd(st)));
  if (last && st.players.some((p) => has(p, "boussole"))) put(st, "bois", f.x, f.y, 1, drop(Math.min(1, (s - 1) / (FULL - 1)), 0, () => rnd(st)));
  if (last ? s > 1 && (st.boss || st.level === 2 && s < 3 || rnd(st) < 0.35) : s > 1 && rnd(st) < (f.el ? 0.04 : 0.003)) put(st, "bois", f.x, f.y, 1, drop(Math.min(1, (s - 1) / (FULL - 1)), last ? (st.level === LEVELS ? 2 : st.boss ? 1 : 0) : 0, () => rnd(st)));
}
function take(st, l, p) {
  l.v ||= 0; if (l.k === "xp") { st.xp += l.v * (1 + 0.2 * n(p, "aimant") * b(p, "aimant")); while (st.xp >= need(st.lvl) - 1e-6) { st.xp -= need(st.lvl++); st.due++; } } else if (l.k === "seve") st.seve += l.v = Math.round(l.v * (has(p, "abeille") ? 1.25 : 1) * p.faim); else if (l.k === "coeur") p.hp = Math.min(p.max, p.hp + p.max * l.v * (1 + 0.2 * p.voies.baies)); else st.found.push(l.b);
  st.ev.push({ k: "loot", l: l.k, x: l.x, y: l.y, i: p.i, v: l.v, ...(l.b && { b: l.b }) }); l.gone = true;
}
function lootStep(st, all = false) {
  const who = targets(st); if (!who.length) return; const over = calm(st);
  for (const l of st.loot) {
    l.t += DT; l.x = clamp(l.x + l.vx * DT, 12, W - 12); l.y = l.go ? l.y : clamp(l.y + l.vy * DT, 12, H - 12); l.vx *= 0.93; l.vy *= 0.93;
    const p = who.reduce((a, b) => (dist(a, l) < dist(b, l) ? a : b)), d = dist(p, l); if (all) { take(st, l, p); continue; }
    if (l.t > 0.35 && d < (l.k === "xp" ? 66 : 44) * (1 + 0.6 * n(p, "aimant") * b(p, "aimant")) || over && l.t > (l.k === "bois" ? 2.2 : 0.6)) l.go ||= 60; // tout près, ou une fois la salle calmée
    if (l.go) { l.go = Math.min(560, l.go + 900 * DT); const m = Math.min(d, l.go * DT); if (d > 1) { l.x += ((p.x - l.x) / d) * m; l.y += ((p.y - l.y) / d) * m; } if (d - m < 13) take(st, l, p); }
  }
  st.loot = st.loot.filter((l) => !l.gone);
}
/** Les jarres : on les casse en passant, d'un coup ou d'un tir. */
function potStep(st) {
  for (const o of st.pots) if (targets(st).some((p) => dist(p, o) < 21) || st.shots.some((s) => s.by >= 0 && dist(s, o) < s.r + 11) || st.ev.some((e) => e.k === "slash" && hyp(e.x - o.x, e.y - o.y) < e.r * 0.8)) {
    o.gone = true; st.ev.push({ k: "jarre", x: o.x, y: o.y }); const q = rnd(st); if (q < 0.12) put(st, "coeur", o.x, o.y, 0.12); else if (q < 0.45) put(st, "seve", o.x, o.y, Math.max(1, Math.round((12 + 2 * at(st)) / 16))); else put(st, "xp", o.x, o.y, 0.35);
  }
  st.pots = st.pots.filter((o) => !o.gone);
}
/** La pierre fendue : trois coups, un tir ou une ruée dedans, et elle s'ouvre sur un trou. */
function chip(st, w) { if (w.fenteT > st.t) return; w.fenteT = st.t + 0.18; w.fente--; const x = w.x + w.w / 2, y = w.y + w.h / 2; st.ev.push({ k: w.fente ? "fente" : "ouvre", x, y }); if (!w.fente) { st.walls = st.walls.filter((o) => o !== w); st.trou = { x, y }; } }
function crackStep(st) {
  const w = st.walls.find((o) => o.fente); if (!w) return; const near = (x, y, r) => hyp(x - clamp(x, w.x, w.x + w.w), y - clamp(y, w.y, w.y + w.h)) < r;
  if (targets(st).some((p) => p.dashT > 0 && near(p.x, p.y, HERO_R + 7)) || st.ev.some((e) => e.k === "slash" && !e.foe && near(e.x, e.y, e.r * 0.8))) chip(st, w);
}
/** La salle cachée : une graine ancienne à coup sûr (un point d'arbre de plus, pour toujours), et ce qu'on y trouve. */
function treasure(st) {
  const { x, y, k } = st.autel; st.ev.push({ k: "tresor", s: k, x, y });
  if (k === "coffre") { const v = Math.max(1, Math.round((12 + 2 * at(st)) / 12)); for (let i = 0; i < 8; i++) put(st, "seve", x, y + 14, v); put(st, "bois", x, y + 18, 1, drop(Math.min(1, (at(st) - 1) / (FULL - 1)), 1, () => rnd(st))); }
  else if (k === "ermite") st.due++; else if (k === "etabli") return; // l'arme gagne une rareté : c'est le fagot du joueur qui change (game.js)
  else for (const p of targets(st)) { p.max = Math.round(p.max * 1.15); p.hp = p.max; p.psn = p.gel = 0; }
}
/** Marque le sol : ça tombera là dans m.t secondes. */
const menace = (st, m) => st.marks.push({ T: m.t, ...m });
/** Les coups qui tombent du ciel, là où le sol est marqué. */
function markStep(st) { for (const m of st.marks) if ((m.t -= DT) <= 0) { st.ev.push({ k: m.feu ? "braise" : m.vif ? "foudre" : "terre", x: m.x, y: m.y }); for (const p of targets(st)) if (onGround(m, p, m.r + 6)) hurtHero(st, p, m.dmg); } st.marks = st.marks.filter((m) => m.t > 0); }
/** Personne d'autre que les parfaits : si l'un des héros n'a pris aucun coup dans cette salle, un pacte est parfois proposé. Une fois par niveau (dans l'Abîme, tous les dix paliers au plus). */
function temptation(st) {
  if (!ouvert(st, "chemins") || st.autel || st.boss || st.kind === "rival" || st.room < 2 || st.room >= st.rooms || (st.pacte && st.room - st.pacte < 10) || !here(st).some((p) => p.touched === p.t0) || rnd(st) > 0.3) return;
  st.pacte = st.room; st.offres = ["pacte"];
}
export function step(st, inputs = []) {
  if (st.phase === "won" || st.phase === "lost") { st.t += DT; st.players.forEach((p) => (p.downT += DT)); return st; }
  st.t += DT; if (st.due && !joueurs(st)) st.due = 0;
  if (st.phase === "pick") {
    st.players.forEach((p) => { p.up += DT; if (p.off && !p.gone && (p.offT += DT) > 20) p.gone = true; });
    if (here(st).length > 1) st.pickT -= DT; // seul, on prend son temps
    st.picks.forEach((c, i) => { if (!c.done && (st.pickT <= 0 || st.players[i].gone)) pick(st, i, c.of[Math.floor(rnd(st) * c.of.length)]); });
    if (st.picks.every((c) => c.done)) { suite(st); st.phase = st.back; st.picks = null; }
    return st;
  }
  if (st.phase === "enter") {
    for (const p of here(st)) { const dx = p.gx - p.x, dy = H - 60 - p.y, d = hyp(dx, dy), m = Math.min(d, SPEED * 1.1 * DT); p.since += DT; p.mv = d > 1; if (d > 1) { p.x += (dx / d) * m; p.y += (dy / d) * m; p.a = Math.atan2(dy, dx); } }
    if (here(st).every((p) => !p.mv)) begin(st);
    return st;
  }
  if (st.phase === "exit") { // on passe la porte à pied ; à deux, le premier attend l'autre, mais pas plus de 10 s
    st.players.forEach((p, i) => !p.gone && heroStep(st, p, inputs[i]));
    potStep(st); crackStep(st); lootStep(st); for (const s of [...st.shots]) shotStep(st, s); st.shots = st.shots.filter((s) => s.life > 0); if (st.due > 0) { openPicks(st); return st; } if (here(st).some((p) => p.don > 0)) { openPicks(st, "relique"); return st; }
    if (st.trou && targets(st).some((p) => dist(p, st.trou) < 20)) { lootStep(st, true); st.next = "cache"; enterRoom(st); return st; }
    if (st.offres.length && (st.t - st.fini > 0.6 || st.offres[0] !== "chemin")) { if (st.autel) st.autel.used = true; openPicks(st, st.offres.shift()); return st; } // le temps que le butin arrive
    if (st.kind === "cache" && st.autel && !st.autel.used && targets(st).some((p) => dist(p, st.autel) < 40)) { st.autel.used = true; treasure(st); }
    const all = targets(st), over = all.filter((p) => p.y < -20).length;
    if (over) st.gateT += DT;
    if (over && (over === all.length || st.gateT > 10)) { lootStep(st, true); enterRoom(st); }
    return st;
  }
  st.players.forEach((p, i) => !p.gone && heroStep(st, p, inputs[i])); potStep(st); crackStep(st); markStep(st); lootStep(st);
  for (const f of [...st.foes]) foeStep(st, f);
  for (const s of [...st.shots]) shotStep(st, s);
  if (st.fires.length) fireStep(st);
  st.shots = st.shots.filter((s) => s.life > 0);
  st.pools = st.pools.filter((z) => (z.t -= DT) > 0);
  for (const f of st.foes) if (f.hp <= 0) {
    if (f.k === "momie" && !f.n) { Object.assign(f, { n: 1, hp: f.max * 0.4, act: "tas", actT: 2, burn: 0 }); st.ev.push({ k: "tas", x: f.x, y: f.y }); continue; }
    if (f.k === "jumeau") { const o = st.foes.find((q) => q.id === f.tw); if (o && o.hp > 0 && o.act !== "tas") { Object.assign(f, { hp: f.max * 0.45, act: "tas", actT: 4, burn: 0, psnT: 0 }); st.ev.push({ k: "tas", x: f.x, y: f.y }); continue; } if (o && o.act === "tas") { f.lot = (f.lot ?? 0) + (o.lot ?? 0); o.lot = 0; o.hp = 0; o.act = "fini"; st.ev.push({ k: "die", f: "jumeau", id: o.id, a: o.ha, x: o.x, y: o.y, r: o.r, i: f.by }); } }
    if (f.act === "fini") continue;
    if (f.k === "rival") { st.ev.push({ k: "adieu", ok: 1, x: f.x, y: f.y }); put(st, "bois", f.x, f.y, 1, drop(Math.min(1, (at(st) - 1) / (FULL - 1)), 2, () => rnd(st))); }
    else st.ev.push({ k: "die", i: f.by, f: FOES[f.k].boss ? f.k + (f.k === "brute" ? "" : st.world) : f.k, x: f.x, y: f.y, r: f.r, id: f.id, a: f.ha, s: f.hs });
    const end = st.waves < 1 && (FOES[f.k].boss || st.foes.every((o) => o === f || o.hp <= 0 && !o.lot)); if (f.lot) spill(st, f, end && (st.room >= st.rooms || st.abime && !!st.boss), end && st.kind === "elite");
    if (f.k === "mere") for (const q of [-1, 1]) { const o = spawn(st, "graine", f.x + q, f.y, hard(st)); o.born = 0.3; } // se divise
    if (f.k === "cavalier") { spawn(st, "lancier", f.x, f.y, hard(st)).born = 0.35; } // sa monture tombe, il continue à pied
    if (f.el === "epineux") for (let i = 0; i < 8; i++) foeShot(st, f, (i / 8) * Math.PI * 2, 125);
    const p = st.players[f.by];
    if (p) { p.kills++; p.chasse++; p.serie++; if (p.rune === "germe") burn(st, p, "ronce", f.x, f.y, 26, 3); if (p.rune === "moisson" && ++p.reap % 10 === 0 && !p.down) { p.hp = Math.min(p.max, p.hp + p.max * 0.1); st.ev.push({ k: "moisson", x: p.x, y: p.y }); } if (n(p, "vol") && !p.down) p.hp = Math.min(p.max, p.hp + 3 * n(p, "vol") * b(p, "vol") * (fusion(p, "sangsue") && f.psnT > 0 ? 3 : 1)); }
    const q = st.players[f.by ?? 0]; if (q.voies.eclats) { st.ev.push({ k: "eclats", x: f.x, y: f.y }); near_(st, q, f, 60, 5 * q.voies.eclats); } if (n(q, "banquise")) { st.ev.push({ k: "gel", x: f.x, y: f.y }); near_(st, q, f, 78, 6 * n(q, "banquise") * b(q, "banquise"), (o) => { o.slow = Math.max(o.slow, 2.5); }); } if (n(q, "contagion") && (f.burn > 0 || f.psnT > 0 || f.slow > 0)) { st.ev.push({ k: "spores", x: f.x, y: f.y }); for (const o of st.foes) if (o !== f && o.hp > 0 && reachable(o) && dist(o, f) < (fusion(q, "epidemie") ? 180 : 90) + o.r) {
      if (f.burn > 0) { o.burnD = Math.max(o.burn > 0 ? o.burnD : 0, f.burnD); o.burn = 3; } if (f.psnT > 0) { o.psnD = Math.max(o.psnT > 0 ? o.psnD : 0, f.psnD); o.psn = Math.max(o.psnT > 0 ? o.psn : 0, f.psn); o.psnT = 4; } if (f.slow > 0) o.slow = Math.max(o.slow, 1.5); o.by = q.i; } }
    if (n(q, "spores")) { st.ev.push({ k: "spores", x: f.x, y: f.y }); near_(st, q, f, fusion(q, "epidemie") ? 156 : 78, 3, (o) => { o.psn = Math.max(o.psnT > 0 ? o.psn : 0, 2 * n(q, "spores")); o.psnT = 4; o.psnD = 1.5 * b(q, "spores") * might(q) * force(st, q); }); }
    if (n(q, "floraison")) { st.ev.push({ k: "fleur", x: f.x, y: f.y }); for (const o of st.foes) if (o !== f && o.hp > 0 && reachable(o) && dist(o, f) < 58 + o.r) { hitFoe(st, q, o, 11 * n(q, "floraison") * b(q, "floraison")); if (fusion(q, "brasier")) { o.burn = 3; o.burnD = Math.max(o.burnD, 5); } } }
  }
  if (st.foes.some((f) => f.hp <= 0 && FOES[f.k].boss)) st.foes.forEach((f) => (f.hp = 0)); // le chef tombe, sa troupe aussi
  st.foes = st.foes.filter((f) => f.hp > 0);
  const duel = st.foes.find((f) => f.k === "rival"); if (duel && !here(st).some((p) => !p.down)) { st.ev.push({ k: "adieu", ok: 0, x: duel.x, y: duel.y }); st.foes = []; for (const p of here(st)) p.up = 0; } // il a gagné, il s'en va : la partie continue
  else if (!here(st).some((p) => !p.down)) st.phase = "lost";
  if (st.phase === "lost") return st;
  if (!st.foes.length) {
    if (st.waves > 0) fige(st, st.room * 64 + 10 + st.waves, () => wave(st, hard(st)));
    else if (st.room >= st.rooms) { if (st.loot.length) return st; st.phase = "won"; st.shots = []; st.players.forEach((p) => { p.down = false; p.mv = p.aim = false; p.downT = 0; }); }
    else { st.shots = []; st.pools = []; st.marks = []; st.fires = []; unlock(st); for (const p of st.players) if (p.down && !p.gone) { p.down = false; p.hp = p.max * 0.3; p.up = 0; } temptation(st); }
  }
  if (st.due > 0 && st.phase === "fight" && !(calm(st) && st.room >= st.rooms)) openPicks(st);
  return st;
}
