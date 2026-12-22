// Combat du donjon : règles pures, sans affichage. Le même fichier tourne dans le navigateur (seul) et sur le serveur (à deux).
// Une partie = create(...) puis step(st, entrées) à pas fixe. Même graine + mêmes entrées = même partie.
import { awake, branch, drop, SUBS, WAKE_WOOD } from "./branches.js";
export const W = 320, H = 576, T = 32, DT = 1 / 60, LEVELS = 11;
/** La porte, en haut au milieu : demi-largeur du passage. GAP : longueur du pont jusqu'à la salle suivante. */
export const GATE = 36, GAP = 80, NEXT = H + GAP;
export const SPEED = 128, HERO_R = 11;

/** Pouvoirs, cumulables jusqu'à 3 fois. */
export const POWERS = {
  double: { name: "Double attaque", desc: "Un tir de plus. À l'épée : +50 % de dégâts." },
  rebond: { name: "Rebond", desc: "Tes tirs rebondissent sur les murs. À l'épée : portée +25 %." },
  feu: { name: "Feu", desc: "Brûle les monstres pendant 3 secondes." },
  glace: { name: "Glace", desc: "Ralentit les monstres touchés." },
  vol: { name: "Vol de vie", desc: "Chaque monstre vaincu te rend de la vie." },
  vitesse: { name: "Vitesse", desc: "Attaque 25 % plus vite." },
};
/** L'histoire : les lieux dans l'ordre (index dans WORLDS). Chaque lieu : 10 niveaux, puis son boss (niveau 11) ; un gardien à mi-chemin. */
export const STORY = [0, 4, 5];
/** Étape dans toute l'histoire, à partir de 1 : règle la difficulté et les gains. */
export const stage = (world, level) => Math.max(0, STORY.indexOf(world) >= 0 ? STORY.indexOf(world) : 1) * LEVELS + level;
/** Un niveau est une suite de salles ; `boss` attend dans la dernière. */
export const plan = (world, level) => ({ rooms: [3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 4][level - 1], boss: level === LEVELS ? WORLDS[world].boss ?? "roi" : level === 5 ? "brute" : "" });
/** XP pour passer du niveau `l` au suivant, dans une partie : chaque niveau donne un bonus au choix. */
export const need = (l) => 2.5 + 2.5 * l;
/** Sève : l'expérience du héros, gardée d'une partie à l'autre. Ici, ce que valent, par point de budget, les monstres d'une étape. */
const sapRate = (world, level) => { const s = stage(world, level), { rooms } = plan(world, level); let b = 0; for (let r = 1; r <= rooms; r++) b += 1.2 * difficulty(level, r, 1, world).budget; return (12 + 2 * s) / b; };
/** Le niveau du héros, compté à partir de 0 (l'écran affiche un de plus) : son arbre pousse avec lui. +5 % de dégâts et +4 points de vie par niveau. */
export const MAX_TREE = 59, treeCost = (n) => 10 + 6 * n;
/** La sève gagnée fait monter tout seul : renvoie [sève restante, niveau]. */
export function climb(seve, tree) { while (tree < MAX_TREE && seve >= treeCost(tree)) seve -= treeCost(tree++); return [seve, tree]; }
/** Au début les gestes sont amples : moins d'attaques, mais chacune compte autant de plus. Le rythme normal vient avec le niveau. */
export const tempo = (tree) => 1 + 0.35 * Math.max(0, 1 - tree / 14);
/** Mondes : noms et terrain spécial. L'apparence est dans mondes.js (même ordre).
 *  zone : slow = on s'enlise, geyser = brûle par moments, ice = on file plus vite, light = on attaque plus vite */
export const WORLDS = [
  { name: "Le Désert", zone: "slow", boss: "reine", brute: "Le Gardien ensablé", reine: "La Reine des scorpions" },
  { name: "La Cité engloutie", zone: "geyser", brute: "Le Gardien de corail", roi: "La Reine méduse" },
  { name: "Les Cimes blanches", zone: "ice", brute: "Le Gardien gelé", roi: "Le Grand Cerf de givre" },
  { name: "Le Jardin des lanternes", zone: "light", brute: "Le Gardien de mousse", roi: "Le Papillon de nuit" },
  { name: "Le Temple", zone: "light", boss: "pretre", brute: "Le Gardien du seuil", pretre: "Le Masque d'or" },
  { name: "Le Nid", zone: "slow", boss: "roi", brute: "Le Gardien rongé", roi: "Le Ver des dunes" },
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
export const isPet = (k) => typeof k === "string" && Object.hasOwn(PETS, k);
const petPower = (p) => (p.pet ? PETS[p.pet][1] : "");
export const MAX_STACK = 3;
/** Les monstres. cost : prix dans le budget d'une salle ; from : première salle ; world : propre à ce monde ; pack : arrivent en bande ; fx : [effet, durée] au contact.
 *  Effets sur le héros : psn (poison), gel (ralenti), rac (cloué au sol). */
export const FOES = {
  squelette: { hp: 32, r: 12, speed: 58, dmg: 12, cost: 1, from: 1 },
  moucheron: { hp: 9, r: 7, speed: 88, dmg: 5, cost: 1.4, from: 2, fly: true, pack: 3 },
  fantome: { hp: 24, r: 12, speed: 46, dmg: 10, cost: 1.4, from: 3, fly: true },
  archer: { hp: 26, r: 12, speed: 40, dmg: 10, cost: 1.8, from: 4 },
  gonfleur: { hp: 30, r: 13, speed: 66, dmg: 16, cost: 1.5, from: 6 },
  mere: { hp: 44, r: 15, speed: 40, dmg: 12, cost: 2, from: 7 },
  graine: { hp: 11, r: 8, speed: 80, dmg: 6 },
  taupe: { hp: 36, r: 13, speed: 24, dmg: 14, cost: 2, from: 8 },
  cuirasse: { hp: 44, r: 14, speed: 42, dmg: 14, cost: 2, from: 9 },
  soigneur: { hp: 30, r: 11, speed: 48, dmg: 6, cost: 2, from: 13 },
  scorpion: { hp: 34, r: 13, speed: 50, dmg: 8, cost: 1.7, from: 2, world: 0, fx: ["psn", 4] },
  tourbillon: { hp: 40, r: 14, speed: 26, dmg: 9, cost: 2, from: 6, world: 0, fly: true },
  oursin: { hp: 46, r: 14, speed: 30, dmg: 12, cost: 1.7, from: 2, world: 1 },
  poulpe: { hp: 34, r: 13, speed: 42, dmg: 8, cost: 2, from: 5, world: 1 },
  boule: { hp: 40, r: 12, speed: 80, dmg: 14, cost: 1.7, from: 2, world: 2 },
  givreur: { hp: 28, r: 12, speed: 38, dmg: 8, cost: 2, from: 5, world: 2 },
  ronce: { hp: 40, r: 13, speed: 0, dmg: 8, cost: 1.7, from: 2, world: 3 },
  follet: { hp: 26, r: 11, speed: 20, dmg: 9, cost: 2, from: 5, world: 3, fly: true },
  momie: { hp: 38, r: 13, speed: 40, dmg: 13, cost: 1.9, from: 1, world: 4 },
  scarabee: { hp: 36, r: 12, speed: 78, dmg: 12, cost: 1.7, from: 3, world: 4 },
  idole: { hp: 54, r: 14, speed: 0, dmg: 14, cost: 2, from: 6, world: 4 },
  larve: { hp: 10, r: 8, speed: 74, dmg: 6, cost: 1.4, from: 1, world: 5, pack: 3 },
  oeuf: { hp: 40, r: 14, speed: 0, dmg: 5, cost: 1.9, from: 3, world: 5 },
  cracheuse: { hp: 34, r: 13, speed: 40, dmg: 8, cost: 2, from: 6, world: 5 },
  brute: { hp: 330, r: 21, speed: 44, dmg: 18, boss: true, ring: 9 },
  reine: { hp: 460, r: 24, speed: 50, dmg: 15, boss: true, ring: 10, calls: "scorpion", fx: ["psn", 3] },
  pretre: { hp: 450, r: 22, speed: 30, dmg: 16, boss: true, ring: 12, calls: "momie", fly: true, tele: true },
  roi: { hp: 700, r: 26, speed: 34, dmg: 20, boss: true, ring: 14 },
};
/** Peut-on le toucher ? Pas s'il sort du sol ou s'il creuse dessous, ni quand la momie est en tas. */
export const reachable = (f) => f.born <= 0 && f.act !== "dessous" && f.act !== "tas";
export const bossName = (world, k) => (FOES[k].boss ? WORLDS[world][k] : "");

// ---------- difficulté : tout se règle ici ----------
export const difficulty = (level, room, players = 1, world = 0) => {
  const l = stage(world, level) - 1;
  return {
    budget: (3.2 + room * 0.75 + Math.min(level, 10) * 0.22) * (1 + 0.012 * l) * (players > 1 ? 1.6 : 1),
    hp: (1 + 0.08 * l) * (1 + 0.05 * (room - 1)),
    dmg: 1 + 0.06 * l,
    boss: players > 1 ? 1.8 : 1,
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
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const here = (st) => st.players.filter((p) => !p.gone);
const targets = (st) => st.players.filter((p) => !p.gone && !p.off && !p.down);
const n = (p, k) => p.powers[k] ?? 0;
/** Ce que sait faire le bois de son bâton (WOODS dans branches.js). */
const fx = (p) => (p.arbre >= WAKE_WOOD && branch(p.stick)?.fx) || "";

/** Phases : fight (vagues), pick (pouvoir), exit (porte ouverte), enter (on traverse), won, lost.
 * @returns {any} l'état de la partie */
export function create({ world = 0, level = 1, players = [{ stick: "arc" }], seed = 1 }) {
  const st = { rng: seed | 0, t: 0, world, level, room: 0, rooms: plan(world, level).rooms, boss: "", xp: 0, lvl: 1, due: 0, owed: 0, seve: 0, found: [], loot: [], phase: "fight", id: 1, waves: 0, pickT: 0,
    walls: [], zones: [], pools: [], foes: [], shots: [], ev: [], picks: null,
    players: players.map((p, i) => ({ i, name: p.name ?? "", stick: branch(p.stick) ? p.stick : "arc", pet: isPet(p.pet) ? p.pet : null, color: Number.isInteger(p.color) && p.color >= 0 && p.color < 8 ? p.color : 0, arbre: Number.isInteger(p.arbre) ? clamp(p.arbre, 0, MAX_TREE) : 0, petCd: 2, x: W / 2, y: H - 60, a: -Math.PI / 2, hp: 100, max: 100, powers: {},
      cd: 0.4, since: 9, inv: 0, hurt: 0, psn: 0, gel: 0, rac: 0, mv: false, aim: false, down: false, downT: 0, rev: 0, up: 9, off: false, offT: 0, gone: false, kills: 0 })) };
  st.players.forEach((p) => { p.powers = awake(p.stick, p.arbre); p.hp = p.max = 100 + 4 * p.arbre + (fx(p) === "solide" ? 20 : 0); });
  enterRoom(st);
  return st;
}

/** Il monte de niveau en pleine partie : vie, et ce que son arme vient d'apprendre. */
export function grow(p, level) {
  const old = awake(p.stick, p.arbre), fresh = awake(p.stick, level), was = fx(p) === "solide"; let life = 4 * (level - p.arbre); p.arbre = level; if (!was && fx(p) === "solide") life += 20;
  for (const k in fresh) p.powers[k] = Math.min(MAX_STACK, n(p, k) + fresh[k] - (old[k] ?? 0)); p.max += life; if (!p.down) p.hp += life;
}

const LAYOUTS = [ // arène de 10 × 18 blocs de 32 px : [colonne, ligne, largeur, hauteur]
  [], [[2, 6, 2, 1], [6, 6, 2, 1], [2, 11, 2, 1], [6, 11, 2, 1]], [[4, 5, 2, 2], [1, 10, 2, 1], [7, 10, 2, 1]],
  [[1, 5, 1, 3], [8, 5, 1, 3], [4, 10, 2, 1]], [[3, 8, 4, 1]], [[1, 7, 3, 1], [6, 10, 3, 1]], [[2, 5, 1, 1], [7, 5, 1, 1], [4, 8, 2, 1], [2, 12, 1, 1], [7, 12, 1, 1]],
];
function enterRoom(st) {
  st.room++;
  st.phase = st.room > 1 ? "enter" : "fight"; st.gateT = 0; st.picks = null; st.shots = []; st.foes = []; st.pools = [];
  const P = plan(st.world, st.level), boss = (st.boss = st.room === st.rooms ? P.boss : ""), D = difficulty(st.level, st.room, here(st).length, st.world);
  st.walls = (boss ? LAYOUTS[boss === "brute" || boss === "reine" ? 0 : 6] : LAYOUTS[st.room === 1 ? 0 : 1 + Math.floor(rnd(st) * (LAYOUTS.length - 1))]).map(([x, y, w, h]) => ({ x: x * T, y: y * T, w: w * T, h: h * T }));
  st.zones = [];
  if (st.room >= 2 && !boss) for (let k = 0; k < 3; k++) {
    const r = 26 + rnd(st) * 12, z = { x: 40 + rnd(st) * (W - 80), y: 130 + rnd(st) * (H - 290), r };
    if (!inWall(st, z.x, z.y, r * 0.8) && st.zones.every((o) => dist(o, z) > o.r + r)) st.zones.push(z);
  }
  here(st).forEach((p, k, all) => { p.gx = W / 2 + (all.length > 1 ? (k ? 40 : -40) : 0); if (st.room > 1) { if (p.y > -20) { p.x = W / 2; p.y = -20; } p.y += NEXT; } else { p.x = p.gx; p.y = H - 60; } p.inv = 1; p.a = -Math.PI / 2; p.psn = p.gel = p.rac = 0; if (st.room > 1 && fx(p) === "tendre" && !p.down) p.hp = Math.min(p.max, p.hp + 7); });
  st.waves = boss ? 0 : D.waves;
  if (st.phase === "fight") begin(st);
}
/** Tout le monde est entré : la porte se referme, les monstres arrivent. */
function begin(st) {
  const D = difficulty(st.level, st.room, here(st).length, st.world);
  st.phase = "fight";
  if (st.boss) spawn(st, st.boss, W / 2, 120, D, D.boss).lot = 5;
  else wave(st, D);
}
function spawn(st, k, x, y, D, extra = 1) {
  const F = FOES[k], hp = Math.round(F.hp * D.hp * extra);
  st.foes.push({ id: st.id++, k, x, y, hp, max: hp, r: F.r, dmg: F.dmg * D.dmg, born: 0.8, cd: 1.2 + rnd(st) * 1.5, act: "", actT: 0, dx: 0, dy: 0, burn: 0, burnD: 0, slow: 0, hit: 0, n: 0, a: Math.PI / 2, ph: rnd(st) * 6 });
  return st.foes.at(-1);
}
function wave(st, D) {
  const of = D.waves; st.waves--; if (of > 1 && st.waves < of - 1) st.ev.push({ k: "wave", n: of - st.waves, of });
  // chaque vague a son caractère : trois sortes de monstres au plus, dont une propre au monde si possible
  const all = Object.keys(FOES).filter((k) => FOES[k].cost && FOES[k].from <= (FOES[k].world === undefined ? stage(st.world, st.level) : st.level) && (FOES[k].world ?? st.world) === st.world), own = all.filter((k) => FOES[k].world === st.world), kinds = [];
  if (own.length) kinds.push(own[Math.floor(rnd(st) * own.length)]);
  if (all.length < 4) kinds.splice(0, 9, ...all); else while (kinds.length < 3) { const k = all[Math.floor(rnd(st) * all.length)]; if (!kinds.includes(k)) kinds.push(k); }
  let b = D.budget / D.waves * (D.waves > 1 ? 1.25 : 1);
  while (b >= 0.9) {
    const ok = kinds.filter((k) => FOES[k].cost <= b + 0.1);
    if (!ok.length) { if (b < 1) break; ok.push("squelette"); }
    const k = ok[Math.floor(rnd(st) * ok.length)];
    b -= FOES[k].cost;
    let x = W / 2, y = 90; // loin des joueurs et hors des murs
    for (let i = 0; i < 40; i++) {
      x = 30 + rnd(st) * (W - 60); y = 40 + rnd(st) * (H * 0.75);
      if (!blocked(st, x, y, 16) && here(st).every((p) => dist(p, { x, y }) > 140)) break;
    }
    for (let i = 0; i < (FOES[k].pack ?? 1); i++) { // une bande arrive groupée, mais jamais dans un mur
      const u = FOES[k].pack ? x + (i - 1) * 20 : x, v = FOES[k].pack ? y + (i % 2) * 14 : y, ok = !blocked(st, u, v, FOES[k].r + 1); spawn(st, k, ok ? u : x + i, ok ? v : y, D).lot = FOES[k].cost / (FOES[k].pack ?? 1); // ce qu'il laissera
    }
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
const inPool = (st, p) => st.pools.some((z) => dist(z, p) < z.r);
const inZone = (st, p) => st.zones.some((z) => dist(z, p) < z.r);
/** Déplacement du héros : exporté pour que le téléphone affiche le sien sans attendre le serveur. */
export function moveHero(st, p, inp, dt = DT) {
  let x = Number.isFinite(inp?.x) ? inp.x : 0, y = Number.isFinite(inp?.y) ? inp.y : 0;
  const l = Math.hypot(x, y);
  if (l < 0.15) return false;
  if (p.rac > 0) return false; // cloué au sol
  const wood = fx(p), zone = (inZone(st, p) ? { slow: 0.5, ice: 1.45 }[WORLDS[st.world].zone] ?? 1 : 1) * (inPool(st, p) ? 0.55 : 1), soft = wood === "porte" ? Math.max(1, zone) : zone;
  const k = (SPEED * soft * (p.gel > 0 ? 0.55 : 1) * (wood === "vif" ? 1.08 : 1) * (petPower(p) === "vitesse" ? 1.12 : 1) * dt * Math.min(1, 0.55 + l * 0.45)) / l;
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
export function path(st, p, f) {
  const G = 16, cx = W / G, cy = H / G, at = (o) => Math.min(cy - 1, Math.floor(o.y / G)) * cx + Math.min(cx - 1, Math.floor(o.x / G));
  const mid = (i) => ({ x: (i % cx) * G + 8, y: Math.floor(i / cx) * G + 8 }), from = Array(cx * cy).fill(-1), goal = at(p), q = [at(f)];
  from[q[0]] = q[0];
  for (let k = 0; k < q.length && from[goal] < 0; k++) {
    const i = q[k];
    for (const [d, ok] of [[1, i % cx < cx - 1], [-1, i % cx > 0], [cx, i + cx < cx * cy], [-cx, i >= cx]]) {
      const j = i + d;
      if (ok && from[j] < 0 && (j === goal || !blocked(st, mid(j).x, mid(j).y, 11))) { from[j] = i; q.push(j); }
    }
  }
  return from[goal] < 0 ? f : mid(from[goal]);
}
/** Les geysers jaillissent-ils ? */
export const geyserOn = (t) => t % 3 > 1.9;

// ---------- dégâts ----------
function hitFoe(st, p, f, dmg, boost, from) {
  const wood = fx(p); dmg *= 1 + 0.05 * p.arbre;
  if (f.k === "cuirasse" && from && f.n < 5 && Math.cos(Math.atan2(from.y - f.y, from.x - f.x) - f.a) > 0.45) { dmg *= 0.12; f.n++; st.ev.push({ k: f.n > 4 ? "brise" : "bloc", x: f.x + Math.cos(f.a) * 14, y: f.y + Math.sin(f.a) * 10 }); }
  if (wood === "dense" && FOES[f.k].boss) dmg *= 1.25;
  if (wood === "eclat" && rnd(st) < 0.125) { dmg *= 2; boost = true; }
  if (wood === "braise" && rnd(st) < 0.2) { f.burnD = Math.max(f.burn > 0 ? f.burnD : 0, 4); f.burn = 2.5; }
  if (wood === "resine" && rnd(st) < 0.25) f.slow = Math.max(f.slow, 1.5);
  if (f.k === "oursin" && f.cd <= 0) { f.cd = 1.3; for (let i = 0; i < 6; i++) foeShot(st, f, (i / 6) * Math.PI * 2 + f.ph, 130); }
  f.hp -= dmg; f.hit = 0.12;
  if (n(p, "feu")) { f.burn = 3; f.burnD = 4 * n(p, "feu") * (1 + 0.05 * p.arbre); }
  if (n(p, "glace")) f.slow = Math.max(f.slow, 1 + 0.5 * n(p, "glace"));
  st.ev.push({ k: "hit", x: f.x, y: f.y - f.r, n: Math.round(dmg), b: boost ? 1 : 0 });
  f.by = p.i;
}
function hurtHero(st, p, dmg, effect) {
  if (p.inv > 0 || p.down || p.off || p.gone) return;
  const power = petPower(p);
  if ((power === "bouclier" && p.petCd <= 0) || (power === "esquive" && rnd(st) < 0.2)) {
    if (power === "bouclier") p.petCd = PET_POWERS.bouclier.cd;
    p.inv = 0.7; st.ev.push({ k: "pet", i: p.i, p: power, x: p.x, y: p.y }); return;
  }
  if (fx(p) === "paisible") dmg *= 0.88;
  if (effect) { p[effect[0]] = Math.max(p[effect[0]], effect[1]); st.ev.push({ k: "mal", i: p.i, e: effect[0], x: p.x, y: p.y }); }
  p.hp -= dmg; p.inv = 0.7; p.hurt = 0.3;
  st.ev.push({ k: "ouch", i: p.i, x: p.x, y: p.y - 30, n: Math.round(dmg) });
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.downT = 0; p.rev = 0; }
}
const foeShot = (st, f, a, speed, more) => st.shots.push({ id: st.id++, by: -1, k: "os", x: f.x, y: f.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 5, dmg: f.dmg * 0.9, life: 5, bounce: 0, hit: [], boost: false, ...more });

// ---------- compagnon ----------
function petStep(st, p) {
  const power = petPower(p), P = PET_POWERS[power];
  if (!P?.cd || (p.petCd -= DT) > 0 || power === "bouclier") return;
  const near = st.foes.filter((f) => reachable(f) && dist(f, p) < (power === "aboie" ? 95 : 140)).sort((a, b) => dist(a, p) - dist(b, p)), f = near[0];
  let x = p.x, y = p.y;
  if (power === "soin") { if (p.hp >= p.max) return; p.hp = Math.min(p.max, p.hp + 3); }
  else if (power === "souffle") { const n0 = st.shots.length; st.shots = st.shots.filter((s) => s.by >= 0 || dist(s, p) > 85); if (st.shots.length === n0) return; }
  else if (!f) return;
  else if (power === "aboie") for (const o of near) { const d = dist(o, p) || 1, m = FOES[o.k].boss ? 6 : 34; o.slow = Math.max(o.slow, 1.5); slide(st, o, ((o.x - p.x) / d) * m, ((o.y - p.y) / d) * m, o.r * 0.8, FOES[o.k].fly); }
  else {
    ({ x, y } = f); hitFoe(st, p, f, power === "griffe" ? 9 : 4);
    if (power === "glace") f.slow = Math.max(f.slow, 2);
    if (power === "feu") { f.burnD = Math.max(f.burn > 0 ? f.burnD : 0, 5); f.burn = 3; }
  }
  p.petCd = P.cd; st.ev.push({ k: "pet", i: p.i, p: power, x, y });
}

// ---------- héros ----------
function attack(st, p, S, foe) {
  const slow = tempo(p.arbre), dmg = S.dmg * slow; p.since = 0; p.cd = (S.cd * slow) / (1 + 0.25 * n(p, "vitesse")) / (fx(p) === "souple" ? 1.1 : 1);
  const mates = targets(st).filter((q) => q !== p);
  if (!S.speed) { // épée : balayage devant soi, casse les tirs ennemis ; dos à dos avec l'ami, +50 %
    const R = S.range * (1 + 0.25 * n(p, "rebond")), boost = mates.some((q) => dist(p, q) < 60);
    const front = (o, r) => dist(p, o) < R + r && Math.cos(Math.atan2(o.y - p.y, o.x - p.x) - p.a) > Math.cos(S.wide);
    for (const f of st.foes) if (reachable(f) && front(f, f.r)) {
      hitFoe(st, p, f, dmg * (1 + 0.5 * n(p, "double")) * (boost ? 1.5 : 1), boost, p);
      if (S.push) { const d = dist(f, p) || 1, m = FOES[f.k].boss ? 4 : S.push; slide(st, f, ((f.x - p.x) / d) * m, ((f.y - p.y) / d) * m, f.r * 0.8, FOES[f.k].fly); }
    }
    st.shots = st.shots.filter((s) => s.by >= 0 || !front(s, 4));
    st.ev.push({ k: "slash", x: p.x, y: p.y, a: p.a, r: R, w: S.wide, s: S.sub });
    return;
  }
  const fan = S.fan ?? 1, c = fan + n(p, "double"), a0 = Math.atan2(foe.y - p.y, foe.x - p.x);
  for (let i = 0; i < c; i++) {
    const k = i - (c - 1) / 2, a = a0 + (fan > 1 ? k * 0.2 : 0), off = fan > 1 ? 0 : k * (S.r * 2 + 4);
    st.shots.push({ id: st.id++, by: p.i, k: S.sub, x: p.x - Math.sin(a) * off, y: p.y + Math.cos(a) * off, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, r: S.r, dmg: dmg * (i >= fan ? 0.75 : 1), life: Math.min(3, (S.range + 30) / S.speed), bounce: n(p, "rebond") + (S.bounce ?? 0), hit: [], boost: false });
  }
}
function heroStep(st, p, inp) {
  for (const k of ["inv", "hurt"]) p[k] = Math.max(0, p[k] - DT);
  p.since += DT; p.up += DT;
  if (p.off) { p.offT += DT; p.mv = false; if (p.offT > 20) p.gone = true; return; }
  if (p.down) {
    p.mv = false; p.downT += DT;
    const near = targets(st).some((q) => q !== p && dist(p, q) < 44);
    p.rev = clamp(p.rev + (near ? DT / 3 : -DT / 6), 0, 1);
    if (p.rev >= 1) { p.down = false; p.hp = p.max * 0.4; p.inv = 2; p.up = 0; st.ev.push({ k: "up", x: p.x, y: p.y }); }
    return;
  }
  petStep(st, p);
  for (const k of ["psn", "gel", "rac"]) if (p[k] > 0) { p[k] = Math.max(0, p[k] - DT); if (k === "psn") p.hp = Math.max(Math.min(1, p.hp), p.hp - 3.5 * DT); } // le poison n'achève pas
  if (fx(p) !== "porte" && st.pools.some((z) => z.a && dist(z, p) < z.r)) p.psn = Math.max(p.psn, 0.6); // l'acide
  const S = branch(p.stick);
  p.mv = moveHero(st, p, inp);
  p.cd -= DT * (WORLDS[st.world].zone === "light" && inZone(st, p) ? 1.4 : 1) * (p.gel > 0 ? 0.7 : 1);
  const R = S.range * (S.speed ? 1 : 1 + 0.25 * n(p, "rebond"));
  let best = null, score = Infinity;
  if (st.phase === "fight") for (const f of st.foes) {
    if (!reachable(f)) continue;
    const d = dist(p, f) - f.r, s = d + (S.speed && !FOES[f.k].fly && !sees(st, p, f) ? 500 : 0);
    if (d < R && s < score) { best = f; score = s; }
  }
  p.aim = !!best && (S.move || !p.mv);
  if (p.aim) p.a = Math.atan2(best.y - p.y, best.x - p.x);
  else if (p.mv) p.a = Math.atan2(inp.y, inp.x);
  if (p.aim && p.cd <= 0) attack(st, p, S, best);
  else if (!p.aim) p.cd = Math.max(p.cd, 0.12); // petit temps d'armement à l'arrêt
  if (st.phase === "fight" && WORLDS[st.world].zone === "geyser" && geyserOn(st.t) && inZone(st, p) && S.fx !== "porte") hurtHero(st, p, 8);
}

// ---------- monstres ----------
function foeStep(st, f) {
  const F = FOES[f.k], D = difficulty(st.level, st.room, here(st).length, st.world);
  f.hit = Math.max(0, f.hit - DT);
  if (f.born > 0) { f.born -= DT; return; }
  if (f.burn > 0) { f.burn -= DT; f.hp -= f.burnD * DT; }
  f.slow = Math.max(0, f.slow - DT);
  const T_ = targets(st);
  if (!T_.length) return;
  const p = T_.reduce((a, b) => (dist(f, a) <= dist(f, b) ? a : b)), d = dist(f, p) || 1;
  const k = (f.slow > 0 ? (F.boss ? 0.8 : 0.55) : 1) * DT;
  let vx = (p.x - f.x) / d, vy = (p.y - f.y) / d, v = F.speed;
  f.cd -= k; f.actT -= k;
  if (f.k === "fantome") { const w = Math.sin(st.t * 2.2 + f.ph) * 0.9; [vx, vy] = [vx - vy * w, vy + vx * w]; }
  if (f.k === "archer") {
    if (f.act === "vise") { v = 0; if (f.actT <= 0) { foeShot(st, f, Math.atan2(f.dy, f.dx), 175); f.act = ""; f.cd = 1.9; } }
    else if (f.cd <= 0 && sees(st, f, p)) { f.act = "vise"; f.actT = 0.55; f.dx = vx; f.dy = vy; v = 0; }
    else if (d < 130) { vx = -vx; vy = -vy; } else if (d < 210 && sees(st, f, p)) v = 0;
  }
  const near = (r, x = f.x, y = f.y) => T_.filter((q) => hyp(q.x - x, q.y - y) < r + HERO_R), aim = Math.atan2(vy, vx);
  let under = false;
  switch (f.k) {
    case "moucheron": { const w = Math.sin(st.t * 5 + f.ph) * 1.1; [vx, vy] = [vx - vy * w, vy + vx * w]; break; }
    case "gonfleur": // s'approche, enfle, et explose : aussi sur les siens
      if (f.act === "enfle") { v = 0; if (f.actT <= 0) { st.ev.push({ k: "boom", x: f.x, y: f.y, r: 60 }); near(60).forEach((q) => hurtHero(st, q, f.dmg)); for (const o of st.foes) if (o !== f && reachable(o) && dist(o, f) < 60 + o.r) { o.hp -= 30; o.hit = 0.12; } f.hp = 0; } }
      else if (d < 62) { f.act = "enfle"; f.actT = 0.8; v = 0; } break;
    case "cuirasse": { const t = Math.atan2(Math.sin(aim - f.a), Math.cos(aim - f.a)); f.a += clamp(t, -1.5 * k, 1.5 * k); if (Math.abs(t) > 1.2) v *= 0.3; break; } // se tourne lentement : on le prend à revers
    case "soigneur": // fuit et soigne les autres
      if (st.foes.some((o) => o.k !== "soigneur")) { if (d < 150) { vx = -vx; vy = -vy; v *= 0.8; } else if (d < 230) v = 0; } // seul, il vient au contact
      if (f.cd <= 0) { const sick = st.foes.filter((o) => o !== f && o.born <= 0 && o.hp < o.max && dist(o, f) < 150); f.cd = sick.length ? 2.4 : 0.4; for (const o of sick) { o.hp = Math.min(o.max, o.hp + (FOES[o.k].boss ? 10 : 14)); st.ev.push({ k: "soin", x: o.x, y: o.y, fx: f.x, fy: f.y }); } } break;
    case "taupe": // creuse, puis surgit sous les pieds
      if (f.act === "dessous") { under = true; v = 118; if ((d < 14 || f.actT <= 0) && !blocked(st, f.x, f.y, 11)) { f.act = "sort"; f.actT = 0.6; v = 0; } }
      else if (f.act === "sort") { v = 0; if (f.actT <= 0) { f.act = ""; f.cd = 2.2; st.ev.push({ k: "terre", x: f.x, y: f.y }); near(30).forEach((q) => hurtHero(st, q, f.dmg)); } }
      else if (f.cd <= 0) { f.act = "dessous"; f.actT = 3; } break;
    case "scorpion": // vise, bondit, empoisonne
      if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.42; } } else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 270; if (f.actT <= 0) { f.act = ""; f.cd = 1.8; } }
      else if (f.cd <= 0 && d < 130 && sees(st, f, p)) { f.act = "prepare"; f.actT = 0.55; f.dx = vx; f.dy = vy; v = 0; } break;
    case "tourbillon": near(125).forEach((q) => { const e = dist(f, q) || 1; if (q.rac <= 0) slide(st, q, ((f.x - q.x) / e) * 36 * DT, ((f.y - q.y) / e) * 36 * DT, HERO_R); }); break; // aspire
    case "momie": if (f.act === "tas") { v = 0; under = true; if (f.actT <= 0) f.act = ""; } break; // se relève une fois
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
    case "ronce": // plantée : ses racines visent l'endroit où tu es
      if (f.act === "racine") { if (f.actT <= 0) { st.ev.push({ k: "terre", x: f.dx, y: f.dy }); near(22, f.dx, f.dy).forEach((q) => hurtHero(st, q, f.dmg, ["rac", 1.1])); f.act = ""; f.cd = 2.1; } }
      else if (f.cd <= 0 && d < 330) { f.act = "racine"; f.actT = 0.85; f.dx = p.x; f.dy = p.y; } break;
    case "follet": // se téléporte, puis tire trois lueurs
      if (f.act === "vise") { v = 0; if (f.actT <= 0) { for (let i = -1; i < 2; i++) foeShot(st, f, aim + i * 0.3, 150); f.act = ""; f.cd = 2.2; } }
      else if (f.cd <= 0) { for (let i = 0; i < 12; i++) { const a = rnd(st) * 6.28, r = 115 + rnd(st) * 50, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!blocked(st, x, y, 14)) { st.ev.push({ k: "tele", x: f.x, y: f.y, u: x, v: y }); f.x = x; f.y = y; break; } } f.act = "vise"; f.actT = 0.65; v = 0; } break;
  }
  if (F.boss) {
    if (f.act === "prepare") { v = 0; if (f.actT <= 0) { f.act = "charge"; f.actT = 0.85; } }
    else if (f.act === "charge") { vx = f.dx; vy = f.dy; v = 300; if (f.actT <= 0) { f.act = ""; f.cd = 1.5; } }
    else if (f.act === "gonfle") { v = 0; if (f.actT <= 0) {
      const c = F.ring; for (let i = 0; i < c; i++) foeShot(st, f, (i / c) * Math.PI * 2 + f.n * 0.2, 125);
      f.act = ""; f.cd = 1.5; } }
    else if (f.cd <= 0) {
      f.n++; const m = f.n % (f.k === "brute" ? 2 : 3);
      if (m === 2) { for (let i = -1; i < 2; i += 2) if (st.foes.length < 5) spawn(st, F.calls ?? (st.world === 5 ? "larve" : "squelette"), clamp(f.x + i * 60, 20, W - 20), clamp(f.y + 20, 20, H - 20), D); f.cd = 1.4; }
      else {
        if (m && F.tele) for (let i = 0; i < 12; i++) { const x = 50 + rnd(st) * (W - 100), y = 70 + rnd(st) * (H - 240); if (!blocked(st, x, y, 24) && hyp(x - p.x, y - p.y) > 110) { st.ev.push({ k: "tele", x: f.x, y: f.y, u: x, v: y }); f.x = x; f.y = y; break; } }
        f.act = m && !F.tele ? "prepare" : "gonfle"; f.actT = 0.75; f.dx = vx; f.dy = vy;
      }
      v = 0;
    }
  }
  const fly = F.fly || under, body = F.boss || f.k === "boule" || f.k === "scarabee" ? f.r * 0.8 : Math.min(f.r * 0.8, 9.5);
  if (v && !fly && f.k !== "boule" && f.k !== "scarabee" && f.act !== "charge" && !sees(st, f, p)) { // un mur entre les deux : on le contourne
    if (!f.way || (f.wayT -= DT) <= 0 || dist(f, f.way) < 3) { f.way = path(st, f, p); f.wayT = 0.5; }
    const e = dist(f, f.way) || 1; vx = (f.way.x - f.x) / e; vy = (f.way.y - f.y) / e;
  } else f.way = null;
  if (v && !slide(st, f, vx * v * k, vy * v * k, f.way ? Math.min(body, 9.5) : body, fly) && f.act === "charge") f.actT = 0;
  for (const g of st.foes) if (g !== f && g.born <= 0) { const e = dist(f, g), m = (f.r + g.r) * 0.85; if (e < m && e > 0.01 && !F.boss && F.speed && !under) slide(st, f, ((f.x - g.x) / e) * 40 * DT, ((f.y - g.y) / e) * 40 * DT, body, F.fly); }
  if (!under && f.act !== "sort" && f.hp > 0) for (const q of T_) if (dist(f, q) < f.r + HERO_R - 3) { if (fx(q) === "epineux" && q.inv <= 0) hitFoe(st, q, f, 14, false); hurtHero(st, q, f.dmg, F.fx); }
}

// ---------- tirs ----------
/** L'encre s'étale : on y patauge. */
function splash(st, s) { s.life = 0; st.pools.push({ x: s.x, y: s.y, r: 32, t: 5, a: s.k === "acide" ? 1 : 0 }); if (st.pools.length > 5) st.pools.shift(); st.ev.push({ k: "flaque", x: s.x, y: s.y, a: s.k === "acide" ? 1 : 0 }); }
function shotStep(st, s) {
  s.life -= DT;
  const S = SUBS[s.k]; // rien pour les tirs des monstres
  if (S?.home) { // tourne vers le monstre le plus proche
    const f = st.foes.filter((o) => reachable(o) && dist(o, s) < 190).sort((a, b) => dist(a, s) - dist(b, s))[0];
    if (f) { const v = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), d = Math.atan2(f.y - s.y, f.x - s.x) - a, b = a + clamp(Math.atan2(Math.sin(d), Math.cos(d)), -S.home * DT, S.home * DT); s.vx = Math.cos(b) * v; s.vy = Math.sin(b) * v; }
  }
  if ((s.k === "encre" || s.k === "acide") && s.life <= 0) return splash(st, s);
  const nx = s.x + s.vx * DT, ny = s.y + s.vy * DT, r = Math.min(s.r, 5);
  const hx = blocked(st, nx, s.y, r), hy = blocked(st, s.x, ny, r);
  if (hx || hy || blocked(st, nx, ny, r)) {
    if ((s.k === "encre" || s.k === "acide")) return splash(st, s);
    if (s.bounce <= 0) { s.life = 0; return; }
    s.bounce--; s.hit = [];
    if (hx || !hy) s.vx = -s.vx;
    if (hy || !hx) s.vy = -s.vy;
    return;
  }
  s.x = nx; s.y = ny;
  if (s.by < 0) { for (const p of targets(st)) if (dist(s, p) < s.r + HERO_R - 2) { hurtHero(st, p, s.dmg, s.fx); if ((s.k === "encre" || s.k === "acide")) splash(st, s); s.life = 0; } return; }
  const p = st.players[s.by];
  if (!s.boost) for (const q of targets(st)) if (q.i !== s.by && dist(s, q) < s.r + 18) { s.boost = true; s.dmg *= 1.5; st.ev.push({ k: "cross", x: s.x, y: s.y }); } // tir croisé
  for (const f of st.foes) if (reachable(f) && !s.hit.includes(f.id) && dist(s, f) < s.r + f.r) {
    hitFoe(st, p, f, s.dmg, s.boost, { x: f.x - s.vx, y: f.y - s.vy });
    if (S.splash) { st.ev.push({ k: "boom", x: s.x, y: s.y, r: S.splash }); for (const o of st.foes) if (o !== f && reachable(o) && dist(o, s) < S.splash + o.r) hitFoe(st, p, o, s.dmg * 0.6, s.boost); }
    if (S.chain) {
      const seen = [f];
      for (let i = 0; i < S.chain; i++) { const at = seen.at(-1), o = st.foes.filter((q) => reachable(q) && !seen.includes(q) && dist(q, at) < 120).sort((a, b) => dist(a, at) - dist(b, at))[0]; if (!o) break; seen.push(o); hitFoe(st, p, o, s.dmg * 0.6, s.boost); }
      if (seen.length > 1) st.ev.push({ k: "bolt", x: f.x, y: f.y, l: seen.map((o) => [o.x, o.y]) });
    }
    if (!S.pierce) { s.life = 0; return; }
    s.hit.push(f.id);
  }
}

// ---------- choix de pouvoir ----------
export function pick(st, i, k) {
  const c = st.picks?.[i], p = st.players[i];
  if (st.phase !== "pick" || !c || c.done || !c.of.includes(k)) return false;
  p.powers[k] = n(p, k) + 1; c.done = k;
  return true;
}
function openPicks(st) {
  st.back = st.phase; st.phase = "pick"; st.pickT = 15; st.due--;
  st.picks = st.players.map((p) => {
    p.mv = p.aim = false; if (!p.down) { p.hp = Math.min(p.max, p.hp + p.max * 0.12); p.inv = Math.max(p.inv, 1); }
    const left = Object.keys(POWERS).filter((k) => n(p, k) < MAX_STACK), of = [];
    while (of.length < 3 && left.length) of.push(left.splice(Math.floor(rnd(st) * left.length), 1)[0]);
    return { of, done: p.gone || !of.length ? "-" : "" };
  });
}
// ---------- ce qui tombe par terre ----------
/** La salle est vide : tout ce qui traîne vient au héros. */
const calm = (st) => !st.foes.length && st.waves < 1;
function put(st, k, x, y, v, id = "") { const a = rnd(st) * 6.283, q = 30 + rnd(st) * 60; st.loot.push({ id: st.id++, k, x: clamp(x, 14, W - 14), y: clamp(y, 14, H - 14), v, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, go: 0, ...(id && { b: id }) }); }
/** Un monstre laisse de l'XP, un peu de sève, parfois un cœur ou une branche ; le dernier du niveau, toujours une branche. */
function spill(st, f, last) {
  const s = stage(st.world, st.level), big = FOES[f.k].boss, c = Math.ceil(f.lot * 1.6); for (let i = 0; i < c; i++) put(st, "xp", f.x, f.y, f.lot / c);
  st.owed += (big ? (st.level === LEVELS ? 2 : 0.5) * (12 + 2 * s) : f.lot * sapRate(st.world, st.level)); const piece = Math.max(2, Math.round((12 + 2 * s) / 8)); while (st.owed >= piece) { st.owed -= piece; put(st, "seve", f.x, f.y, piece); }
  if (rnd(st) < 0.05) put(st, "coeur", f.x, f.y, 0.15);
  if (last || rnd(st) < 0.02) put(st, "bois", f.x, f.y, 1, drop((s - 1) / (STORY.length * LEVELS - 1), last ? (st.level === LEVELS ? 2 : st.boss ? 1 : 0) : 0, () => rnd(st)));
}
function take(st, l, p) {
  l.v ||= 0; if (l.k === "xp") { st.xp += l.v; while (st.xp >= need(st.lvl) - 1e-6) { st.xp -= need(st.lvl++); st.due++; } } else if (l.k === "seve") st.seve += l.v; else if (l.k === "coeur") p.hp = Math.min(p.max, p.hp + p.max * l.v); else st.found.push(l.b);
  st.ev.push({ k: "loot", l: l.k, x: l.x, y: l.y, i: p.i, v: l.v, ...(l.b && { b: l.b }) }); l.gone = true;
}
function lootStep(st, all = false) {
  const who = targets(st); if (!who.length) return; const over = calm(st);
  for (const l of st.loot) {
    l.t += DT; l.x = clamp(l.x + l.vx * DT, 12, W - 12); l.y = l.go ? l.y : clamp(l.y + l.vy * DT, 12, H - 12); l.vx *= 0.93; l.vy *= 0.93;
    const p = who.reduce((a, b) => (dist(a, l) < dist(b, l) ? a : b)), d = dist(p, l); if (all) { take(st, l, p); continue; }
    if (l.t > 0.35 && d < (l.k === "xp" ? 66 : 44) || over && l.t > (l.k === "bois" ? 2.2 : 0.6)) l.go ||= 60; // tout près, ou une fois la salle calmée
    if (l.go) { l.go = Math.min(560, l.go + 900 * DT); const m = Math.min(d, l.go * DT); if (d > 1) { l.x += ((p.x - l.x) / d) * m; l.y += ((p.y - l.y) / d) * m; } if (d - m < 13) take(st, l, p); }
  }
  st.loot = st.loot.filter((l) => !l.gone);
}
export function step(st, inputs = []) {
  if (st.phase === "won" || st.phase === "lost") { st.t += DT; st.players.forEach((p) => (p.downT += DT)); return st; }
  st.t += DT;
  if (st.phase === "pick") {
    st.players.forEach((p) => { p.up += DT; if (p.off && !p.gone && (p.offT += DT) > 20) p.gone = true; });
    if (here(st).length > 1) st.pickT -= DT; // seul, on prend son temps
    st.picks.forEach((c, i) => { if (!c.done && (st.pickT <= 0 || st.players[i].gone)) pick(st, i, c.of[Math.floor(rnd(st) * c.of.length)]); });
    if (st.picks.every((c) => c.done)) { st.phase = st.back; st.picks = null; }
    return st;
  }
  if (st.phase === "enter") {
    for (const p of here(st)) { const dx = p.gx - p.x, dy = H - 60 - p.y, d = hyp(dx, dy), m = Math.min(d, SPEED * 1.1 * DT); p.since += DT; p.mv = d > 1; if (d > 1) { p.x += (dx / d) * m; p.y += (dy / d) * m; p.a = Math.atan2(dy, dx); } }
    if (here(st).every((p) => !p.mv)) begin(st);
    return st;
  }
  if (st.phase === "exit") { // on passe la porte à pied ; à deux, le premier attend l'autre, mais pas plus de 10 s
    st.players.forEach((p, i) => !p.gone && heroStep(st, p, inputs[i]));
    lootStep(st); if (st.due > 0) { openPicks(st); return st; }
    const all = targets(st), over = all.filter((p) => p.y < -20).length;
    if (over) st.gateT += DT;
    if (over && (over === all.length || st.gateT > 10)) { lootStep(st, true); enterRoom(st); }
    return st;
  }
  st.players.forEach((p, i) => !p.gone && heroStep(st, p, inputs[i])); lootStep(st);
  for (const f of [...st.foes]) foeStep(st, f);
  for (const s of [...st.shots]) shotStep(st, s);
  st.shots = st.shots.filter((s) => s.life > 0);
  st.pools = st.pools.filter((z) => (z.t -= DT) > 0);
  for (const f of st.foes) if (f.hp <= 0) {
    if (f.k === "momie" && !f.n) { Object.assign(f, { n: 1, hp: f.max * 0.4, act: "tas", actT: 2, burn: 0 }); st.ev.push({ k: "tas", x: f.x, y: f.y }); continue; }
    st.ev.push({ k: "die", x: f.x, y: f.y, r: f.r });
    if (f.lot) spill(st, f, st.room >= st.rooms && st.waves < 1 && (FOES[f.k].boss || st.foes.every((o) => o === f || o.hp <= 0 && !o.lot)));
    if (f.k === "mere") for (const q of [-1, 1]) { const o = spawn(st, "graine", f.x + q, f.y, difficulty(st.level, st.room, here(st).length, st.world)); o.born = 0.3; } // se divise
    const p = st.players[f.by];
    if (p) { p.kills++; if (n(p, "vol") && !p.down) p.hp = Math.min(p.max, p.hp + 3 * n(p, "vol")); }
  }
  if (st.foes.some((f) => f.hp <= 0 && FOES[f.k].boss)) st.foes.forEach((f) => (f.hp = 0)); // le chef tombe, sa troupe aussi
  st.foes = st.foes.filter((f) => f.hp > 0);
  if (!here(st).some((p) => !p.down)) st.phase = "lost";
  else if (!st.foes.length) {
    if (st.waves > 0) wave(st, difficulty(st.level, st.room, here(st).length, st.world));
    else if (st.room >= st.rooms) { if (st.loot.length) return st; st.phase = "won"; st.shots = []; st.players.forEach((p) => { p.down = false; p.mv = p.aim = false; p.downT = 0; }); }
    else { st.phase = "exit"; st.shots = []; st.pools = []; st.ev.push({ k: "door" }); for (const p of st.players) if (p.down && !p.gone) { p.down = false; p.hp = p.max * 0.3; p.up = 0; } }
  }
  if (st.due > 0 && st.phase === "fight" && !(calm(st) && st.room >= st.rooms)) openPicks(st);
  return st;
}
