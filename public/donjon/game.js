// Affichage, commandes et réseau. Les règles : sim.js. Le paysage et les particules : decor.js. Les mondes et créatures : mondes.js. Le héros : hero.js.
import { changed } from "./sauvegarde.js"; // en premier : met la bonne partie en place avant qu'on la lise
import { typeOf, AUTEL, BETS, blocked, bossName, CHARMES, DEFI_TREE, epreuve, isRune, PATHS, price, purse, RIEN, RUNES, SHOP, climb, crans, create, dashWait, DT, gilded, FLAT, FOES, thorn, geyserOn, grow, H, NEXT, LEVELS, moveHero, pick, plan, ranger, need, stage, step, STORY, PACTES, might, swing, tempo, RIVAL, treeCost, W, WORLDS } from "./sim.js";
import { boost, booster, doree, doreesOf, CADEAUX, DECK, deckOf, elementOf, ELEMENTS, FUSIONS, isCard, kindOf, LEAST, levelsOf, most, OUVRE, POWERS, RONCE, tally, TYPES, upgrade } from "./cartes.js";
import { awake, BONUS, branch, drop, FAMILIES, find, forge, graft, raised, RARITY, SUBS, TINT, WAKE, WAKE_WOOD, wildId, WOODS } from "./branches.js";
import { GESTE, GESTES, gesture as punch, lesson, mastery, opened, SKILLS, spentOn, STYLE, STYLES, VOIES, voiesOf, VITE } from "./voies.js";
import { drawAnimal } from "./animaux.js";
import { breaker, open } from "./casse.js";
import { blip, meter, noise, play, setScene, tick, volume, wake } from "./son.js";
import { createDecor, SHAPE } from "./decor.js";
import { drawHero, drawStick, ell, leafCount, ROBES, setMood, shape, STAGES, stageOf, stickPicture, stroke } from "./hero.js";
import { icon, seal } from "./icones.js";
import { AT, grove, PLAN } from "./competences.js";
import { land, live, MAPH, spotOf, way } from "./carte.js";
import { detail, fois, force as strength, isRelique, RELIQUES } from "./reliques.js";
import { burst, card, finish, hidden, pack, ring as wheel, tilt } from "./jeu-de-cartes.js";
import { field, lair, rack, scene, stop } from "./tableaux.js";
import { sign } from "./lettres.js";
import { lit, tidy } from "./lumiere.js";
import { drawFoe } from "./betes.js";
import { DANGER, drawCuts, drawPins, fall, falls, freeze, scrollFx, settle, strike, warn, zone } from "./combat.js";
import { BEASTS, drawAltar, drawBlock, drawCrack, drawFind, drawFire, drawHole, drawGate, drawLitter, drawPot, SCENES } from "./mondes.js";

const $ = (id) => document.getElementById(id), R = Math.random;
let bare = null, dive = 0, aim = null, finger = null; // bare : la branche qu'on casse ; dive : où en est la plongée de la caméra (0 à 1)
const cv = $("jeu"), g = cv.getContext("2d");
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let decor; try { decor = createDecor($("fond"), $("air")); } catch (e) { console.error(e); decor = { ok: false, parts: [], resize() {}, emit() {}, step() {}, draw() {} }; } // sans WebGL : jouable, fond uni

for (const e of document.querySelectorAll("[data-signe]")) e.prepend(sign(e.dataset.signe));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(`donjon:${k}`)) ?? d; } catch { return d; } };
const save = (k, v) => { try { const key = `donjon:${k}`, s = JSON.stringify(v); if (localStorage.getItem(key) === s) return; localStorage.setItem(key, s); changed(); } catch {} };
const query = new URLSearchParams(location.search); // ?sp=cat&co=0 : le personnage de l'app, comme pour l'Usine
// Le fagot : toutes les branches trouvées. `held` : celle qu'on tient dans chaque style ; `fam` : le style choisi.
const starter = (f) => { let b; do b = branch(find(f)); while (b.rare || SUBS[b.sub] !== SUBS[branch(f).sub]); return b.id; }; // une première branche simple, mais déjà unique
let bundle = [...new Set(load("fagot", []))].filter((b) => branch(b)?.seed != null), held = load("mains", {}), fam = FAMILIES[load("bois")] ? load("bois") : "arc";
for (const f of Object.keys(FAMILIES)) { if (!bundle.some((b) => branch(b).fam === f)) bundle.push(starter(f)); if (!bundle.includes(held[f]) || branch(held[f]).fam !== f) held[f] = bundle.find((b) => branch(b).fam === f); }
if (query.has("branches")) for (let i = 0; i < 15; i++) bundle.push(drop(1, i % 5)); // ?branches=1 : une de chaque, pour essayer
let raws = load("brutes", [`${wildId((R() * 36 ** 6) | 0)}.1`]).filter(open); // ramassées, pas encore cassées ; la première est offerte
if (query.has("branches")) raws.push(drop(1), drop(1, 4));
let news = load("neuves", []).filter((n) => bundle.includes(n)); // ramassées, pas encore regardées
const keep = () => { save("brutes", raws); save("neuves", news); save("fagot", bundle); save("mains", held); save("bois", fam); };
/** Prend une branche en main (et la range dans le fagot si elle est nouvelle). */
function take(id) { if (!bundle.includes(id)) bundle.push(id); fam = branch(id).fam; held[fam] = id; stick = id; demo = 0; keep(); }
let stick = held[fam], demo = 0;
// L'histoire : `far`, la dernière étape ouverte (1 à 33) ; `world` et `level`, celle qu'on va jouer. `seve` : l'expérience du héros ; `tree` : son niveau (0 = le premier, affiché 1), et la taille de l'arbre dans son dos.
const TOUR = STORY.length * LEVELS, whole = (v, a, b) => (Number.isInteger(v) ? Math.max(a, Math.min(b, v)) : a);
if (load("etape") && !load("vingt")) { const f = load("etape") - 1; save("etape", Math.floor(f / 11) * LEVELS + Math.round((f % 11) * 1.9) + 1); } save("vingt", 1); // les mondes avaient onze niveaux
let far = whole(load("etape", load("ouverts", {})[0]), 1, 1e6), seve = whole(load("seve"), -1e4, 1e6), tree = whole(load("arbre"), 0, 9999), told = load("recits", []), world = 0, level = 1, tour = 0, began = 0;
[seve, tree] = climb(seve, tree); save("seve", seve); save("arbre", tree); // la sève gardée compte tout de suite
// L'arbre où l'on choisit : les points mis dans chaque voie, et les graines anciennes qui en donnent d'autres. La maîtrise : les monstres vaincus avec chaque arme. Les duels contre le rival.
let graines = whole(load("graines"), 0, 9999), voies = voiesOf(load("voies", {})); const spare = () => Math.max(0, tree + graines - spentOn(voies)); if (spentOn(voies) > tree + graines) voies = voiesOf();
const learned = { ...load("maitrise", {}) }, duels = { g: 0, p: 0, ...load("rival", {}) }, skill = (sub) => mastery(whole(learned[sub], 0, 1e7));
/** La couleur du feuillage dit la voie qu'on suit, dès qu'elle l'emporte. */
const HUE = { racines: ["#3b8763", "#74bd8a"], bois: ["#c4502f", "#ea8d47"], feuilles: ["#2b9c94", "#8adbc0"] }, leafOf = (v) => { const [a, b] = Object.keys(VOIES).map((k) => [k, spentOn(v ?? {}, k)]).sort((x, y) => y[1] - x[1]); return a && a[1] >= 8 && a[1] > b[1] ? HUE[a[0]] : undefined; };
// Les cartes. `cards` : { carte: [niveau, copies à dépenser pour l'améliorer, exemplaires trouvés] } : améliorer dépense les copies, jamais les exemplaires, qui disent combien on peut en mettre dans le deck ; `deck` : celles qu'on emporte ; `offers` : les tirages gagnés, pas encore choisis ([carte, carte, carte, exemplaires] ; 0 exemplaire : un cadeau du début, les trois se gardent).
const cards = Object.fromEntries(Object.entries(load("cartes", {})).filter(([k, v]) => isCard(k) && Array.isArray(v)).map(([k, v]) => [k, [whole(v[0], 0, 999), whole(v[1], 0, 9999), whole(v[2] ?? 1 + whole(v[1], 0, 9999) + (v[0] > 0 ? 2 : 0), 1, 9999)]]));
let offers = load("tirages", []).filter((o) => Array.isArray(o) && o.length >= 4 && o.slice(0, 3).every(isCard)), gold = doreesOf(load("dorees", [])); const open_ = (k) => far >= OUVRE[k];
for (const l in CADEAUX) if (l < far) for (const k of CADEAUX[l]) if (!offers.some((o) => !o[3] && o.includes(k))) cards[k] ??= [0, 0, 1]; // une vieille partie, ou un cadeau perdu
/** Combien on peut en mettre dans le deck : ceux qu'on a vraiment, trois au plus. */
const stock = (k) => Math.min(most(k), cards[k]?.[2] ?? 0), golds = (k) => gold.filter((o) => o === k).length;
let deck = deckOf(load("deck", [])).filter((k, i, l) => l.slice(0, i).filter((o) => o === k).length < stock(k)); const fill = () => { for (const k of Object.keys(cards)) if (deck.length < DECK && !deck.includes(k)) deck.push(k); }; if (deck.length < LEAST) fill();
const keepCards = () => { save("cartes", cards); save("dorees", gold); save("deck", deck); save("tirages", offers); }, levels = () => levelsOf(Object.fromEntries(Object.entries(cards).map(([k, [l]]) => [k, l]))), ripe = (k) => !POWERS[k].flat && cards[k]?.[1] >= upgrade(cards[k][0]);
/** Les paquets gagnés. first : l'étape qu'on vient de passer pour la première fois ; certaines offrent leurs cartes (CADEAUX), et rien d'autre avant que le deck s'ouvre. */
const promise = (many, first = 0) => { if (CADEAUX[first]) offers.push([...CADEAUX[first], 0]); if (CADEAUX[first] || !open_("deck")) return keepCards(); const worth = 1 + Math.floor((far - 1) / 40); while (many-- > 0 && offers.length < 9) { const l = booster(far, Object.keys(cards)), or = doree(l, gold); offers.push([...l.filter((k) => k !== or), ...(or ? [or] : []), worth, or]); } keepCards(); };
/** Tout ce que mon héros apporte dans une partie. */
const mine_ = () => ({ stick, pet, color, arbre: tree, charmes: worn, rune: runeOf(stick), voies, graines, mait: skill(branch(stick).sub)[0], duel: duels.g, deck, cartes: levels(), or: gold });
const go = (s) => { tour = Math.floor((s - 1) / TOUR); world = STORY[Math.floor((s - 1) / LEVELS) % STORY.length]; level = ((s - 1) % LEVELS) + 1; };
go(far);
const TALES = {
  0: "Un ver dort sous les dunes. Tu pars le réveiller avec un bout de bois. C'est une mauvaise idée, mais personne n'en a eu de meilleure.",
  4: "Sous le trône de la Reine, il y a un escalier. Ça descend longtemps, et ça sent la poussière.",
  5: "Le Masque était assis sur une trappe. Dessous, la terre est chaude. Quelque chose respire.",
  1: "Le trou du Ver s'est rempli d'eau. Tu plonges. Au fond, il y a des rues.",
  3: "Derrière le marais, un jardin. Il fait nuit, mais quelqu'un vient encore allumer les lanternes.",
  2: "La Salamandre s'éteint, et il se met à neiger. Le Cerf est tout en haut. Couvre-toi.",
  6: "La Méduse pleure, et l'eau remonte jusqu'aux champs. Tout y pousse trop vite. Quelque chose coasse, très fort.",
  7: "Le Papillon s'est brûlé les ailes. Tu suis la fumée. En bas, quelqu'un tape sur une enclume depuis mille ans.",
  8: "Le Cerf souffle sur la montagne, et le chemin continue dans le vide. Ne regarde pas entre les nuages.",
  9: "Plus haut que l'orage, il n'y a plus de ciel. Il y a une mer, et les étoiles sont tombées dedans.",
  fin: "L'Éclipse baisse les bras et te donne une graine. C'est tout ce qu'elle gardait. Au bout du chemin, tu reconnais le désert.",
};
// Ce qu'on a fait depuis le début. Les charmes s'en déduisent : rien d'autre à retenir que ceux qu'on porte.
const bilan = { tues: {}, abime: 0, intact: 0, gagnees: 0, branches: 0, ...load("bilan", {}) }, killed = () => Object.values(bilan.tues).reduce((a, b) => a + b, 0);
const score = (q) => ({ etape: far - 1, niveau: tree + 1, morts: killed(), abime: bilan.abime, intact: bilan.intact })[q], owns = (k) => score(CHARMES[k].gain[0]) >= CHARMES[k].gain[1], owned = () => Object.keys(CHARMES).filter(owns);
let worn = load("portes", []).filter((k) => CHARMES[k] && owns(k)), seenCharms = load("charmesvus", []);
const weight = () => worn.reduce((a, k) => a + CHARMES[k].cost, 0);
// Les runes : gagnées sur les chefs (donc déduites de l'étape), et celle que porte chaque arme.
const ownsRune = (k) => far > RUNES[k].at, runes = load("runes", {}), runeOf = (id) => (isRune(runes[id]) && ownsRune(runes[id]) ? runes[id] : "");
let seenRunes = load("runesvues", []); const freshRunes = () => Object.keys(RUNES).filter((k) => ownsRune(k) && !seenRunes.includes(k));
const pet = null; // les animaux sont au repos : leurs pouvoirs (sim.js) et leurs dessins (animaux.js) attendent qu'on leur redonne une place
const color = Math.max(0, Math.min(7, Number(query.get("co")) || 0));
let st = null, me = 0, paused = false, net = null; // net : { ws, code, token, snaps, x, y, hist, n } quand on joue à deux
keep();
let texts = [], slashes = [], bolts = [], shake = 0, hurt = 0, veil = 1, clock = 0, shown = "";

// ---------- son ----------
let loud = whole(load("son", 2), 0, 2); volume(loud); for (const k of ["pointerdown", "pointerup", "keydown"]) addEventListener(k, wake, { capture: true, passive: true });
const LOUD = ["Son coupé", "Bruits seulement", "Musique et bruits"], ears = () => { for (const b of document.querySelectorAll("[data-son]")) { b.replaceChildren(b.classList.contains("signe") ? sign(`son${loud}`) : LOUD[loud]); b.setAttribute("aria-label", LOUD[loud]); } };
for (const b of document.querySelectorAll("[data-son]")) b.onclick = () => { loud = (loud + 2) % 3; save("son", loud); volume(loud); ears(); if (b.classList.contains("signe")) note(LOUD[loud], 1600); play("touche"); };
document.addEventListener("click", (e) => { if (e.target.closest("button")) play("touche"); });

// ---------- commandes ----------
const joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, keys = new Set();
let rush = false; // la ruée demandée, jusqu'au prochain pas de calcul
cv.addEventListener("pointerdown", (e) => { if (joy.id !== null) return void (rush = true); joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.x = joy.y = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== joy.id) return;
  const R = 48; let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const l = Math.hypot(dx, dy);
  if (l > R) { joy.x0 += dx * (1 - R / l); joy.y0 += dy * (1 - R / l); dx *= R / l; dy *= R / l; } // le joystick suit le pouce
  joy.x = dx / R; joy.y = dy / R;
});
const lift = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; } };
cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
addEventListener("keydown", (e) => { if (e.target.tagName !== "INPUT") { keys.add(e.code); if (e.code === "Escape") pause(!paused); if (e.code === "Space" && st && !e.repeat) { rush = true; e.preventDefault(); } if (e.code.startsWith("Arrow") && st) e.preventDefault(); } });
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
$("ruee").addEventListener("pointerdown", (e) => { e.preventDefault(); rush = true; });
function input() {
  if (joy.id !== null) return { x: joy.x, y: joy.y };
  const on = (...c) => (c.some((k) => keys.has(k)) ? 1 : 0); // codes physiques : ZQSD et WASD au même endroit
  const x = on("ArrowRight", "KeyD") - on("ArrowLeft", "KeyA"), y = on("ArrowDown", "KeyS") - on("ArrowUp", "KeyW"), l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

// ---------- menus ----------
/** Chaque page : son titre, et où mène la flèche. */
const PAGES = { tas: ["", null], seve: ["Arbre", () => showHero()], armes: ["Armes", () => showHero()], forge: ["Forge", () => showHero()], runes: ["Runes", () => showHero()], deck: ["Deck", null], charmes: ["Charmes", null], carnet: ["Carnet", null], defi: ["Défi", () => menu()], plan: ["", () => menu()] }, TAB = { seve: "tas", runes: "tas", armes: "tas", forge: "tas", plan: "menu", defi: "menu" };
const panel = (id) => { if (id !== "taille") bare = finger = null; for (const s of document.querySelectorAll(".voile")) s.hidden = s.id !== id; $("menu").hidden = !!st || !!id; $("pause").hidden = $("ruee").hidden = !!id || !st; $("tete").hidden = !st;
  const page = TAB[id] ?? id ?? "menu", tab = !st && document.querySelector(`#onglets [data-page=${page}]`), [title, back] = PAGES[id] ?? []; $("entete").hidden = !title; $("titre").textContent = title ?? ""; $("retour").hidden = !back; $("retour").onclick = back ?? null;
  $("onglets").hidden = !tab; $("onglets").className = open_("heros") ? "" : "vide"; for (const [k, i] of [["heros", 1], ["deck", 2], ["charmes", 3], ["carnet", 4]]) $("onglets").children[i].hidden = !open_(k); for (const b of $("onglets").children) if (b === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  if (tab) { badge(tab.parentNode.children[1], news.length + raws.length + (open_("runes") ? freshRunes().length : 0) + spare()); badge(tab.parentNode.children[2], offers.length + Object.keys(cards).filter(ripe).length); badge(tab.parentNode.children[3], owned().filter((k) => !seenCharms.includes(k)).length); } };
/** Une carte ouverte en grand, par-dessus la page : on l'incline du doigt, et tout ce qu'on peut en faire est dessous. `shut_` : ce qu'on rafraîchit en la refermant. */
function zoom(c, body, shut_ = () => {}) {
  const fresh_ = $("fiche").hidden, close = () => { $("fiche").hidden = true; shut_(); }; $("fiche").hidden = false; $("ficheimage").replaceChildren(tilt(c)); c.classList.add("grande"); if (fresh_) c.classList.add("arrive"); $("fichecorps").replaceChildren(...body.filter(Boolean));
  $("fichefin").onclick = close; $("fiche").onclick = (e) => { if (e.target === $("fiche")) close(); }; return close;
}
const act = (text, cls, f, off = false) => { const b = el("button", cls, text); b.disabled = off; b.onclick = f; return b; };
const badge = (e, n) => { if (n) e.dataset.n = n; else delete e.dataset.n; };
const el = (tag, cls = "", ...inside) => { const e = document.createElement(tag); e.className = cls; e.append(...inside); return e; };
const line = (k, name, desc) => el("div", "ligne", icon(k), el("div", "", el("b", "", name), el("span", "", desc)));
let noteT; const note = (t, ms = 3000) => { clearTimeout(noteT); $("avis").textContent = t; $("avis").className = st ? "bas" : ""; if (ms) noteT = setTimeout(() => ($("avis").textContent = ""), ms); };
function dress(k) { const { ink, mask } = SCENES[k], S = document.documentElement.style; setMood(ink); S.setProperty("--encre", ink); S.setProperty("--clair", mask); }
const about = () => { const { boss, rooms } = plan(world, level, tour); return `Niveau ${level}, ${boss ? WORLDS[world][boss] : `${rooms} salles`}`; };
// ---------- carte des niveaux ----------
let walkAt = 0, mapT = 0; // où en est le héros sur la carte ; quand elle a été redessinée
/** Le monde `n` du voyage : une toile vide, peinte quand on s'en approche. */
const region = (w, first) => { const e = el("div", first > far ? "region close" : "region"); e.paint = () => { if (!e.firstChild?.getContext) { const c = land(w, first > far ? -1 : Math.min(LEVELS, far - first)); dress(world); e.prepend(c); } }; return e; };
function showMap(fresh = true) {
  if (fresh) {
    panel("plan"); walkAt = stage(world, level, tour);
    $("regions").replaceChildren(...STORY.map((w) => {
      const first = stage(w, 1, tour), done = Math.max(0, Math.min(LEVELS, far - first)), e = region(w, first); e.append(el("h3", "", WORLDS[w].name, el("small", "", first > far ? "Fermé" : `${done} sur ${LEVELS}`)));
      for (let l = 1; l <= LEVELS; l++) { const s = first + l - 1, [x, y] = way(l), b = el("button", s === far ? "suivant" : ""); b.style.left = `${x / 3.9}%`; b.style.top = `${(y / MAPH) * 100}%`; b.disabled = s > far; b.dataset.s = s; b.setAttribute("aria-label", `${WORLDS[w].name}, niveau ${l}`); b.onclick = () => { go(s); showMap(false); }; e.append(b); }
      return e;
    }).reverse());
  }
  for (const b of $("regions").querySelectorAll("button")) b.setAttribute("aria-pressed", Number(b.dataset.s) === stage(world, level, tour));
  $("plannom").replaceChildren(WORLDS[world].name, ...(open_("elements") ? [icon(TYPES[WORLDS[world].type].craint)] : []), el("small", "", about())); $("planjouer").textContent = stage(world, level, tour) < far ? "Refaire" : "Jouer"; $("planadeux").hidden = query.has("app");
  if (fresh) { $("regions").querySelector(".suivant").scrollIntoView({ block: "center" }); mapT = 0; drawMap(performance.now()); }
}
/** Le bout de carte où l'on en est, pour la carte de l'accueil. */
function vignette() {
  const c = el("canvas"), g = c.getContext("2d"), first = stage(STORY[0], 1, tour), at = stage(world, level, tour), [x, y] = spotOf(at - first), n = STORY.length - 1 - STORY.indexOf(world), L = land(world, level - 1 + (far > at ? 1 : 0)); c.width = 372; c.height = 528; const z = 372 / 215, X = Math.max(0, Math.min(175, x - 107)), Y = Math.max(n * MAPH, Math.min(n * MAPH + MAPH - 306, y - 125));
  g.scale(z, z); g.translate(-X, -Y); g.drawImage(L, 0, (n + 1) * MAPH - (L.height * 390) / L.width, 390, (L.height * 390) / L.width); live(g, Y, Y + 306, { t: 1, tour, far, first, at, hero: standing(false) }); dress(world); return c;
}
/** Le héros, debout sur la carte ou en chemin. `way_` : la direction, s'il marche. */
const standing = (way_, now = 0) => (g, x, y) => {
  const t = now / 1000, side = way_ ? -Math.sign(way_[0] || 1) : x > 195 ? -1 : 1, off = plan(world, level, tour).boss && !way_ && stage(world, level, tour) >= far ? 46 : 0; setMood(SCENES[world].ink); // devant un gardien, il attend à côté
  g.save(); g.translate(x + side * (off + 26), y + 9 + (off ? 6 : 0)); g.scale(0.8 * -side, 0.8); if (pet) drawAnimal(g, pet, color, { t, run: way_ ? 1 : 0, ph: now / 60 }); g.restore();
  g.save(); g.translate(x + side * off, y + (off ? 10 : 2)); g.scale(0.92, 0.92); drawHero(g, { a: way_ ? Math.atan2(way_[1], way_[0]) : Math.PI / 2, t, walk: way_ ? 1 : 0, ph: now / 75, sx: 0, sy: 0, stick, robe: 0, leaf: leafOf(voies), level: tree, leaves: Array(leafCount(tree)).fill(1), hurt: 0 }); g.restore();
};
/** La carte bouge : une seule toile, un peu plus haute que l'écran, qui suit le défilement. */
function drawMap(now) {
  if (now - mapT < 30) return; const dt = Math.min(0.1, (now - mapT) / 1000), P = $("plan"), c = $("vivant"), wide = $("regions").clientWidth, z = wide / 390, q = Math.min(2, devicePixelRatio || 1) * Math.max(0.6, glScale), more = 130, h = P.clientHeight + 2 * more, y = Math.round(P.scrollTop) - more; mapT = now;
  for (const e of $("regions").children) if (e.offsetTop < P.scrollTop + P.clientHeight + 500 && e.offsetTop + e.offsetHeight > P.scrollTop - 500) e.paint();
  const to = stage(world, level, tour), gap = to - walkAt, pace_ = Math.max(2.6, Math.abs(gap) / 0.7) * dt; walkAt = Math.abs(gap) <= pace_ ? to : walkAt + Math.sign(gap) * pace_; const moving = walkAt !== to, first = stage(STORY[0], 1, tour), [nx, ny] = spotOf(walkAt - first + Math.sign(gap) * 0.1), [ox, oy] = spotOf(walkAt - first);
  const W_ = Math.round(wide * q), H_ = Math.round(h * q); if (c.width !== W_ || c.height !== H_) { c.width = W_; c.height = H_; c.style.width = `${wide}px`; c.style.height = `${h}px`; } c.style.transform = `translateY(${y}px)`;
  const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W_, H_); g.setTransform(z * q, 0, 0, z * q, 0, -y * q); const t = CALM ? 1 : now / 1000;
  live(g, y / z, (y + h) / z, { t, tour, far, first, at: walkAt, hero: standing(moving && [nx - ox, ny - oy], CALM ? 1000 : now) }); dress(world);
}
function menu(news_ = true) {
  if (st) { veil = 1; decor.parts.length = 0; motion.clear(); }
  st = null; shown = ""; paused = false; texts = []; slashes = []; bolts = []; go(far); dress(world); // l'accueil propose toujours le niveau suivant ; les autres se choisissent sur la carte
  $("rang").replaceChildren(rank_("Héros niveau")); ears(); const B = plan(world, level, tour).boss, way_ = [
    { e: card({ fam: "frappe", name: WORLDS[world].name, text: B ? WORLDS[world][B] : `Niveau ${level}`, art: () => stop(world, B, level) }), go: () => solo(), label: far > 1 ? "Niveau suivant" : "Jouer" },
    ...(far < 2 ? [] : [
    { e: card({ fam: "nature", name: "Carte", text: tour ? `Voyage ${tour + 1}` : `${far - 1} sur ${TOUR}`, art: () => [vignette()] }), go: () => showMap(), label: "Choisir un niveau" }]),
    ...(!open_("abime") ? [] : [{
      e: card({ fam: "ombre", name: "L'Abîme", text: bilan.abime ? `Palier ${bilan.abime}` : "Sans fond", art: () => scene("abime") }), go: () => solo(true), label: "Descendre" }]),
    ...(!open_("defi") ? [] : [
    { e: card({ fam: "chance", name: "Défi du jour", text: "Un seul essai", art: () => scene("defi") }), go: showDefi, label: "Voir le défi" }]),
    ...(query.has("app") || far < 2 ? [] : [{ e: card({ fam: "vie", name: "À deux", text: "Avec un ami", art: () => scene("duo") }), go: () => panel("deux"), label: "Jouer à deux" }])];
  const say_ = (k) => { mode = k; const o = way_[k]; $("seul").textContent = o.label; $("seul").onclick = o.go; }; if (mode >= way_.length) mode = 0;
  wheel($("anneau"), way_.map((o) => o.e), { at: mode, change: say_, choose: (k) => way_[k].go() }); panel(); if (offers.some((o) => !o[3])) return showPack(menu); if (news_ !== false) herald(); // un cadeau s'ouvre toujours
}
/** Ce qui vient de s'ouvrir : une carte l'annonce, une seule fois, et y mène. */
const NEUF = {
  heros: ["frappe", "Ton héros", "Change d'arme, casse les branches trouvées, et apprends des compétences dans ton arbre.", () => scene("rage"), () => showHero()],
  deck: ["nature", "Ton deck", "Tu as douze cartes. Choisis celles que tu emportes : en jeu, seules celles-là sortiront.", () => scene("eventail"), () => showDeck()],
  elements: ["nature", "Les éléments", "Chaque monstre a un type, et craint un élément. Mets la bonne carte dans ton deck : tes coups feront bien plus mal.", () => scene("prisme"), () => showDeck()],
  reliques: ["relique", "Les reliques", "Après la première salle, tu en choisis une. Elle compte les cartes que tu prends et multiplie tes dégâts.", () => [field(5, 90, 0.08)], null, "r-miroir"],
  charmes: ["objet", "Les charmes", "Porte-les avant de partir : ils t'aident du début à la fin.", () => [field(4, 50, 0.05)], () => showCharms(), "coeur"],
  forge: ["frappe", "La forge", "Trois armes de même rareté en font une meilleure.", () => scene("feu"), () => showForge(stick)],
  runes: ["rune", "Les runes", "Les chefs vaincus en laissent. Grave-en une sur ton arme.", () => [field(2, 60, 0.1)], () => showRunes(), "echo"],
  abime: ["ombre", "L'Abîme", "Une descente sans fond. Jusqu'où iras-tu ?", () => scene("abime"), null],
};
let vues = load("annonces", null) ?? (far > 1 ? Object.keys(NEUF).filter(open_) : []); save("annonces", vues);
function herald(then = () => {}) {
  const k = Object.keys(NEUF).find((o) => open_(o) && !vues.includes(o)); if (!k) return then(); vues.push(k); save("annonces", vues); play("bonus");
  const [fam_, name, text, art, go_, logo] = NEUF[k], next = () => herald(then), close = zoom(card({ fam: fam_, name, text, art, logo: logo ? icon(logo) : null, tag: "Nouveau" }), [go_ && act("Aller voir", "fort", () => { $("fiche").hidden = true; if (st) menu(false); go_(); }), act("Continuer", go_ ? "" : "fort", () => close())], next);
}
/** La prochaine chose à découvrir, pour l'écran de victoire. */
const BIENTOT = { heros: ["o-tas", "Ton héros"], chemins: ["inconnu", "Marchand et rencontres"], deck: ["o-deck", "Composer ton deck"], elements: ["prisme", "Les éléments"], reliques: ["r-miroir", "Les reliques"], charmes: ["coeur", "Les charmes"], forge: ["feu", "La forge"], runes: ["echo", "Les runes"], abime: ["o-menu", "L'Abîme"] };
$("xpbarre").closest(".barre").prepend(icon("o-deck").firstElementChild); $("sevebarre").closest(".barre").prepend(sign("seve")); // une barre pour les cartes, une pour le héros
let mode = 0; // la carte de devant sur l'accueil
/** Un seul nombre pour comparer deux branches : dégâts par seconde, et 15 % par niveau de pouvoir. */
const force = (id) => { const b = branch(id); return Math.round((b.dmg / b.cd) * (1 + 0.15 * Object.values(awake(id, tree)).reduce((a, n) => a + n, 0))); };
/** Ce que l'arme ne sait pas encore faire : grisé, avec le niveau où ça viendra. */
function sleeps(e, x, at, now = 0, next = 1) { if (now) x.append(` (×${next} au niveau ${at + 1})`); else { e.className = "dort"; x.append(` (niveau ${at + 1})`); } }
/** Nom, caractère et bonus d'une branche. */
function describe(e, id) {
  const b = branch(id), t = document.createElement("b"), d = document.createElement("span"); t.textContent = b.name; { const r = document.createElement("em"); r.textContent = RARITY[b.rare]; t.append(r); t.className = `r${b.rare}`; }
  d.textContent = `${b.dream}${b.temper ? ` ${b.temper}` : ""}, force ${force(id)}`; const l = document.createElement("span"); l.className = "dons";
  if (b.fx) { const i = document.createElement("span"), x = document.createElement("em"), c = document.createElement("i"); c.className = "bois1"; c.style.borderColor = WOODS[b.tree].bark; x.textContent = WOODS[b.tree].desc; i.append(c, x); if (tree < WAKE_WOOD) sleeps(i, x, WAKE_WOOD); l.append(i); }
  if (b.care) { const i = document.createElement("span"), x = document.createElement("em"); x.textContent = `dégâts +${Math.round(BONUS[b.care] * 100)} %`; i.append("★".repeat(b.care), x); l.append(i); }
  const cut = b.notches?.map((n, k) => n && `${["attaque", "portée", "dégâts"][k]} +${n * 6} %`).filter(Boolean).join(", "); if (cut) { const i = document.createElement("span"), x = document.createElement("em"); x.textContent = cut; i.append(x); l.append(i); }
  l.append(...Object.keys(b.powers).map((k) => { const i = document.createElement("span"); const x = document.createElement("em"); const now = awake(id, tree)[k] ?? 0, before = Object.entries(b.powers).slice(0, Object.keys(b.powers).indexOf(k)).reduce((a, [, n]) => a + n, 0); x.textContent = POWERS[k].name + (Math.max(1, now) > 1 ? ` ×${now}` : ""); i.append(icon(k), x); if (now < b.powers[k]) sleeps(i, x, WAKE[before + now], now, now + 1); return i; })); if (runeOf(id)) { const k = runeOf(id), i = el("span", "", icon(k), el("em", "", `Rune : ${RUNES[k].name}`)); l.append(i); }
  const [m, rest] = skill(b.sub), G = GESTES[b.sub], bar_ = el("i"), known = (at, [n]) => el("span", m < at ? "dort" : "", el("em", "", m < at ? `${n} (maîtrise ${at})` : n)); bar_.style.width = `${(rest / lesson(m)) * 100}%`;
  e.replaceChildren(t, d, l, el("div", "maitrise", el("b", "", `Maîtrise ${m}`), el("span", "jauge", bar_), known(GESTE, G), known(STYLE, STYLES[b.fam])));
}
/** La vignette d'une branche dans une liste : son dessin, sa force, et si elle vaut mieux que celle qu'on tient. */
function tile(id, size, pressed) {
  const b = document.createElement("button"), B = branch(id), n = document.createElement("span"), d = force(id) - force(stick); b.setAttribute("aria-pressed", pressed); b.setAttribute("aria-label", `${B.name}, ${B.dream}, ${RARITY[B.rare]}`);
  n.textContent = force(id); n.className = d > 0 ? "plus" : ""; b.append(stickPicture(id, size), n); b.classList.add(`t${B.rare}`); return b;
}
const order = Object.keys(SUBS), ranked = (l) => l.sort((a, b) => branch(b).rare - branch(a).rare || order.indexOf(branch(a).sub) - order.indexOf(branch(b).sub));
/** Peut-on forger quelque chose ? */
const ready = () => bundle.some((o) => graft(bundle, o, Object.values(held)));
/** L'écran du héros : lui en grand, son compagnon, ses trois armes, et les branches de l'arme choisie. */
/** Le niveau du héros et ce qui manque pour le suivant. */
const rank_ = (name) => { const i = el("i"), have = Math.max(0, seve); i.style.width = `${(have / treeCost(tree)) * 100}%`; return el("div", "niveau", el("p", "", el("b", "", `${name} ${tree + 1}`), el("span", "", `${have} / ${treeCost(tree)}`)), el("span", "jauge", i)); };
/** Ses chiffres tels qu'il entrera en jeu : arme, arbre et charmes compris. */
function figures() {
  const p = create({ world: 0, level: 1, players: [mine_()], seed: 1 }).players[0], S = branch(stick), nb = (v, d = 1) => v.toFixed(d).replace(".", ","), hit = S.dmg * tempo(p.arbre) * might(p) * (1 + 0.02 * p.mait) * (p.charmes.includes("masque") ? 1.3 : 1);
  return [["Vie", p.max], ["Dégâts", Math.round(hit)], ["Attaques", `${nb(1 / swing(p, S))}/s`], ["Ruée", `${nb(dashWait(p))} s`]].map(([k, v]) => el("div", "", el("b", "", v), k));
}
function showHero() {
  panel("tas"); $("moi").replaceChildren(rank_("Niveau")); $("stats").replaceChildren(...figures()); describe($("tasdesc"), stick); $("tascarte").replaceChildren(tilt(armCard(stick), () => showArms(fam)));
  $("greffer").hidden = !open_("forge"); $("graver").hidden = !open_("runes"); $("greffer").onclick = () => showForge(stick); badge($("greffer"), ready() ? "!" : 0);
  badge($("changer"), news.length + raws.length); badge($("graver"), freshRunes().length); badge($("arbre"), spare());
}
/** Une arme en carte : le cadre dit sa rareté, le chiffre sa force. */
const armCard = (id, o = {}) => { const b = branch(id); return card({ fam: `r${b.rare}`, name: b.dream, rank: force(id), art: () => rack(id, b.rare, stickPicture(id, 150)), label: `${b.name}, ${b.dream}, ${RARITY[b.rare]}, force ${force(id)}`, ...o }); };
/** Toutes les armes, sur un écran entier. `shelf` : le style regardé. */
let shelf = fam;
function showArms(look = shelf) {
  shelf = look; panel("armes");
  $("bois").replaceChildren(...Object.entries(FAMILIES).map(([f, label]) => { const b = el("button", "", label); b.setAttribute("aria-pressed", f === shelf); badge(b, news.filter((o) => branch(o).fam === f).length); b.onclick = () => { showArms(f); $("armes").scrollTop = 0; }; return b; }));
  $("tasliste").replaceChildren(...ranked(bundle.filter((o) => branch(o).fam === shelf)).map((id) => { const b = armCard(id, { key: `arme${id}`, tag: id === stick ? "Équipée" : news.includes(id) ? "Nouvelle" : "", cls: id === stick ? "choisie" : "" }); b.onclick = () => openArm(id); return b; }));
  $("atelier").hidden = !raws.length; $("atelier").textContent = raws.length > 1 ? `Casser une branche (${raws.length})` : "Casser une branche";
}
function openArm(id) {
  news = news.filter((o) => o !== id); keep(); const text = el("p", "fiche"); describe(text, id);
  const close = zoom(armCard(id), [text, id === stick ? null : act("Équiper", "fort", () => { take(id); close(); }), branch(id).rare < 4 && open_("forge") && act("Améliorer à la forge", "", () => showForge(id))], () => showArms());
}
$("changer").onclick = () => showArms(news.length ? branch(news.at(-1)).fam : fam);
/** La forge : une arme sur l'enclume, deux branches de même rareté au feu. On voit ce que ça donnera avant de frapper. */
const MANY = ["communes", "belles", "rares", "épiques"];
function showForge(first) {
  let main = first && branch(first).rare < 4 ? first : null, gifts = [], busy = false; const hands = () => Object.values(held);
  const slot = (e, id, hint, off) => { e.replaceChildren(id ? stickPicture(id, e.id === "enclume" ? 104 : 72) : Object.assign(document.createElement("span"), { textContent: hint })); e.className = `pose ${id ? `plein t${branch(id).rare}` : ""}`; e.disabled = !id; e.setAttribute("aria-label", id ? `Retirer ${branch(id).name}` : hint); e.onclick = () => { if (busy) return; off(); show(); }; };
  function show(done = null) {
    const rare = main ? branch(main).rare : -1, can = main && bundle.filter((o) => o !== main && !hands().includes(o) && branch(o).rare === rare).length, left = 2 - gifts.length, ok = main && !left, up = ok && raised(main);
    slot($("enclume"), main, "Arme à améliorer", () => { main = null; gifts = []; }); slot($("feu1"), gifts[0], "À brûler", () => gifts.splice(0, 1)); slot($("feu2"), gifts[1], "À brûler", () => gifts.splice(1, 1));
    $("forgeaide").textContent = done ? `${branch(done).name} est maintenant ${RARITY[branch(done).rare].toLowerCase()} !` : !main ? "Choisis l'arme à améliorer." : can < 2 ? `Il te faut 2 autres branches ${MANY[rare]} à brûler, et tu en as ${can || "zéro"}. Tu en trouveras en jouant.` : left ? `Choisis ${left > 1 ? "2 branches" : "encore 1 branche"} ${left > 1 ? MANY[rare] : MANY[rare].slice(0, -1)} à brûler.` : "Les deux branches du feu vont disparaître.";
    const r = $("forgeres"); r.replaceChildren(); if (ok) { const A = branch(main), B = branch(up), row = (t, a, b, k = "") => { const p = document.createElement("p"), x = document.createElement("span"), y = document.createElement("b"); x.textContent = `${t}${a} → `; y.textContent = b; y.className = k; p.append(x, y); r.append(p); }; row("", RARITY[A.rare], RARITY[B.rare], `r${B.rare}`); row("Force ", force(main), force(up)); for (const k in B.powers) if (B.powers[k] !== A.powers[k]) { const p = document.createElement("p"), had = Object.values(awake(up, tree)).reduce((a, n) => a + n, 0), all = Object.values(B.powers).reduce((a, n) => a + n, 0); p.textContent = `${A.powers[k] ? "Pouvoir renforcé" : "Nouveau pouvoir"} : ${POWERS[k].name}${B.powers[k] > 1 ? ` ×${B.powers[k]}` : ""}${had < all ? ` (niveau ${WAKE[all - 1] + 1})` : ""}`; r.append(p); } }
    $("forger").disabled = !ok; $("forger").onclick = strike;
    const y = $("forgeliste").scrollTop, list = ranked(bundle.filter((o) => branch(o).rare < 4));
    $("forgeliste").replaceChildren(...list.map((id) => {
      const on = id === main || gifts.includes(id), mine = hands().includes(id), b = tile(id, 62, on); if (mine) { const m = document.createElement("i"); m.textContent = "équipée"; b.append(m); }
      if (main && rare < 4 && !on && (branch(id).rare !== rare || mine || !left)) b.classList.add("non");
      b.onclick = () => { if (busy) return; if (id === main) { main = null; gifts = []; } else if (gifts.includes(id)) gifts = gifts.filter((o) => o !== id); else if (!main || rare > 3) { main = id; gifts = []; } else if (mine) return note("Elle est équipée : elle ne peut pas brûler.", 2200); else if (branch(id).rare !== rare) return note(`Il faut la même rareté : ${RARITY[rare].toLowerCase()}.`, 2200); else if (left) gifts.push(id); else return note("Le feu est plein. Touche une branche posée pour la retirer.", 2400); show(); }; return b;
    })); $("forgeliste").scrollTop = y;
  }
  function strike() {
    const out = forge(bundle, main, gifts, hands()); if (busy || !out) return; busy = true; $("forger").disabled = true; $("atre").className = "frappe"; noise(0.06, 1900, 0.5); setTimeout(() => noise(0.07, 2300, 0.6), 260);
    setTimeout(() => {
      const f = branch(main).fam, inHand = held[f] === main; bundle = out.bundle; news = news.filter((o) => bundle.includes(o)); if (inHand) held[f] = out.id; if (runes[main]) { runes[out.id] = runes[main]; delete runes[main]; save("runes", runes); } if (stick === main) stick = out.id; keep();
      noise(0.18, 3000, 0.7); navigator.vibrate?.(40); main = out.id; gifts = []; busy = false; $("atre").className = "forge"; show(out.id); if (branch(out.id).rare > 3) $("enclume").disabled = true; setTimeout(() => ($("atre").className = ""), 900);
    }, CALM ? 0 : 620);
  }
  panel("forge"); $("atre").className = ""; $("forgeliste").scrollTop = 0; show();
}
/** Casser une branche brute, sur le sol du monde, pour en faire une arme. `back(id)` : où revenir ; id : l'arme, ou null si on remet à plus tard. */
function carve(raw, back) {
  let x = 150, y = 150; if (st) { const p = st.players[me], ok = (o) => !blocked(st, o[0], o[1], 34), l = [[p.x, p.y - 140], [p.x, p.y + 90], [W / 2, H * 0.4], [W / 2, H * 0.7], [90, H * 0.55], [230, H * 0.55]]; [x, y] = l.find(ok) ?? l[2]; }
  panel("taille"); $("tete").hidden = true; note("", 0); dive = 0; const leave = (id) => { bare = null; back(id); };
  const form = (id, trying) => { $("taetat").textContent = trying ? "Si tu casses ici :" : raw === id && !open(raw).cuts.length ? "Plie un rameau jusqu'à ce qu'il casse" : "Ton arme"; $("tabas").className = trying ? "essai" : ""; const no = branch(id).vague; $("taprendre").disabled = $("taranger").disabled = no; $("taplus").disabled = false; if (no) { $("taimage").replaceChildren(); $("tadesc").replaceChildren("Trop de rameaux pour y voir une arme."); } else { $("taimage").replaceChildren(stickPicture(id, 136)); describe($("tadesc"), id); } $("tarecoller").hidden = !open(raw).cuts.length; };
  bare = breaker(raw, x, y, spray, form, (id, back) => { raws[raws.indexOf(raw)] = raw = id; if (back) return keep(); met.casse = 1; save("vus", met); keep(); shake = Math.max(shake, 0.25); });
  const done = (own) => { const id = bare.id(); raws.splice(raws.indexOf(raw), 1); if (own) { take(id); net?.ws?.send(JSON.stringify({ t: "stick", stick: id, rune: runeOf(id), arbre: tree })); } else { bundle.push(id); news.push(id); keep(); } leave(id); };
  const turn = (own) => { for (const k of ["taprendre", "taranger", "taplus"]) $(k).disabled = true; $("tarecoller").hidden = true; if (CALM) done(own); else bare.become(() => done(own)); }; $("taprendre").onclick = () => turn(true); $("taranger").onclick = () => turn(false); $("taplus").onclick = () => leave(null); $("tarecoller").onclick = () => { finger = null; bare?.undo(); };
}
{ const z = $("taplan"), at = (e) => [(e.clientX - view[0]) / view[2], (e.clientY - view[1]) / view[2]], end = (e) => { if (finger === e.pointerId) { finger = null; bare?.release(); } };
  z.onpointerdown = (e) => { if (finger !== null || !bare || dive < 0.9) return; finger = e.pointerId; z.setPointerCapture(e.pointerId); if (!bare.grab(...at(e))) finger = null; };
  z.onpointermove = (e) => { if (bare && e.pointerId === finger) bare.pull(...at(e)); }; z.onpointerup = z.onpointercancel = end; }
$("atelier").onclick = () => carve(raws.at(-1), (id) => (id && raws.length ? $("atelier").onclick() : showArms(id ? branch(id).fam : shelf)));
/** L'arbre des compétences : on touche un médaillon, sa fiche s'ouvre dessous, et « Apprendre » y met un point. */
let chosen = "seve", hold = 0; const nodes = Object.fromEntries(Object.entries(AT).map(([k, [x, y]]) => { const e = el("button", `noeud ${SKILLS[k].voie}`, icon(`c-${k}`), el("i")); e.style.left = `${(x / PLAN[0]) * 100}%`; e.style.top = `${(y / PLAN[1]) * 100}%`; e.onclick = () => { chosen = k; showTree(); }; $("foret").append(e); return [k, e]; }));
function showTree() {
  if ($("seve").hidden) { panel("seve"); const next = Object.keys(SKILLS).find((k) => opened(voies, k) && voies[k] < SKILLS[k].max); if (voies[chosen] >= SKILLS[chosen].max || !opened(voies, chosen)) chosen = next; nodes[chosen].scrollIntoView({ block: "center" }); }
  const free = spare(), S = SKILLS[chosen], r = voies[chosen], open = opened(voies, chosen), done = r >= S.max, endless = S.max > 99, tells = (n) => S.say(n).replaceAll(" %", "\u00a0%").replaceAll(" :", "\u00a0:");
  $("titre").replaceChildren("Niveau ", el("small", "", tree + 1)); $("points").replaceChildren(el("b", "", free), free > 1 ? "points" : "point"); $("points").className = free ? "" : "calme"; $("sevejauge").style.width = `${Math.max(0, seve / treeCost(tree)) * 100}%`;
  const key = JSON.stringify(voies), w = $("foret").clientWidth; if ($("foret").dataset.k !== key + w) { $("foret").dataset.k = key + w; grove($("bois2"), voies, w, $("foretcadre").clientWidth); }
  for (const [k, e] of Object.entries(nodes)) { const s = SKILLS[k], n = voies[k], can = opened(voies, k), full = n >= s.max; e.className = `noeud ${s.voie} ${n ? "su" : can ? "libre" : "ferme"} ${full ? "plein" : ""} ${can && !full && free ? "pret" : ""}`; e.lastChild.textContent = s.max > 99 ? n || "∞" : `${n}/${s.max}`; e.setAttribute("aria-pressed", k === chosen); e.setAttribute("aria-label", `${s.name}, ${n ? `rang ${n}` : can ? "à apprendre" : "fermée"}`); }
  for (const [k, V] of Object.entries(VOIES)) { const n = spentOn(voies, k); $(`t-${k}`).replaceChildren(el("b", "", V.name), { racines: `+${5 * n} de vie`, bois: `+${5 * n} %`, feuilles: `+${String(1.5 * n).replace(".", ",")} %` }[k]); }
  const need_ = S.from.map((k) => SKILLS[k].name).join(" ou ");
  $("competence").replaceChildren(el("b", "", S.name, el("em", "", endless ? `rang ${r}` : `${r} / ${S.max}`)), el("p", "", tells(Math.max(1, r))), !open ? el("p", "suite", `Finis d'abord ${need_}`) : done ? el("p", "suite", "Apprise jusqu'au bout") : r ? el("p", "suite", `Ensuite : ${tells(r + 1).replace(/^./, (c) => c.toLowerCase())}`) : "");
  $("planter").disabled = !free || !open || done; $("planter").hidden = done; $("planter").textContent = r ? "Améliorer" : "Apprendre"; $("reprendre2").hidden = !spentOn(voies);
}
/** Un point dans la compétence choisie ; en restant appuyé, ils partent tous à la suite. */
function plant() {
  if (!spare() || !opened(voies, chosen) || voies[chosen] >= SKILLS[chosen].max) return clearInterval(hold);
  const old = voies[chosen], e = nodes[chosen]; voies = { ...voies, [chosen]: old + 1 }; save("voies", voies); play(old ? "seve" : "niveau"); navigator.vibrate?.(8); showTree(); if (!CALM) e.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
}
$("planter").addEventListener("pointerdown", () => { clearInterval(hold); hold = setTimeout(() => (hold = setInterval(plant, 110)), 420); }); for (const k of ["pointerup", "pointercancel", "blur"]) addEventListener(k, () => { clearInterval(hold); clearTimeout(hold); }); $("planter").onclick = plant;
$("reprendre2").onclick = () => { voies = voiesOf(); save("voies", voies); chosen = "seve"; showTree(); };
$("arbre").onclick = showTree;
/** Les charmes : ceux qu'on porte, ce qu'il reste de crans, et comment gagner les autres. */
const HOW = { etape: (v) => `Termine le niveau ${((v - 1) % LEVELS) + 1} : ${WORLDS[STORY[Math.floor((v - 1) / LEVELS)]].name}`, niveau: (v) => `Atteins le niveau ${v} avec ton héros`, morts: (v) => `Vaincs ${v} monstres (${killed()} pour l'instant)`, abime: (v) => `Atteins le palier ${v} de l'Abîme`, intact: () => "Finis un niveau sans être touché" };
const rows = (d) => d.split(" À l'épée : "), told_ = (k) => { const [a, b] = rows((POWERS[k] ?? RONCE[k]).desc); return b && !branch(stick).speed ? cap(b) : a; }; // le texte qui vaut pour l'arme en main
const cap = (t) => t.replace(/^./, (c) => c.toUpperCase()), fits = (F, l) => F.of.every((o) => l.includes(o));
/** La carte d'un bonus. big : ses deux plans, pour l'incliner ; sinon la petite, aplatie. l : son niveau (0 = le premier). */
const face = (k, { big = false, l = cards[k]?.[0] ?? 0, or = gold.includes(k), ...o } = {}) => card({ fam: kindOf(k), name: (POWERS[k] ?? RONCE[k]).name, rank: POWERS[k] && !POWERS[k].flat ? l + 1 : "", art: () => scene(k), key: big ? "" : k, ...o, cls: `${or ? "doree" : finish(l)} ${o.cls ?? ""}` });
/** Ce que craint un monde, et si le deck a de quoi. */
const fear = (w) => { const t = TYPES[WORLDS[w].type], E = ELEMENTS[t.craint], have = deck.some((k) => E.of.includes(k)), e = line(t.craint, `${WORLDS[w].name} craint ${E.le}`, have ? "Ton deck a ce qu'il faut" : "Rien dans ton deck pour en profiter"); if (!have) e.classList.add("dort"); return e; };
/** Contre qui une carte d'élément est bonne, ou mauvaise. */
const versus = (k) => { const e = elementOf(k), of = (q) => Object.values(TYPES).filter((t) => t[q] === e).map((t) => t.name.toLowerCase()).join(" et "); return e && open_("elements") ? line(e, `Fort contre : ${of("craint")}`, of("tient") ? `Faible contre : ${of("tient")}` : "") : null; };
/** Le deck, les combinaisons qu'il permet, et toutes les cartes. */
function showDeck() {
  panel("deck"); const own = Object.keys(POWERS).filter((k) => cards[k]), c = tally(deck); $("titre").append(" ", el("small", "", `${deck.length}/${DECK}`));
  $("decktirage").replaceChildren(...(offers.length ? [act(offers.length > 1 ? `Ouvrir un paquet (${offers.length})` : "Ouvrir un paquet", "fort", () => showPack(showDeck))] : []));
  $("deckcases").replaceChildren(...own.filter((k) => c[k]).flatMap((k) => Array.from({ length: c[k] }, (_, i) => { const e = face(k, { or: i < golds(k), name: "", rank: "", label: POWERS[k].name }); e.onclick = () => showCard(k); return e; })), ...Array.from({ length: DECK - deck.length }, () => el("i")));
  const l = Object.keys(FUSIONS).filter((q) => fits(FUSIONS[q], deck)); $("deckcombos").replaceChildren(...(open_("elements") ? [fear(world)] : []), ...l.map((q) => line(q, `${FUSIONS[q].name} (${FUSIONS[q].of.map((o) => POWERS[o].name).join(" et ")})`, FUSIONS[q].desc))); $("deckcombos").hidden = !l.length && !open_("elements");
  $("deckliste").replaceChildren(...own.map((k) => { const e = face(k, { pips: c[k] ?? 0, of: stock(k), cls: c[k] ? "" : "dehors", tag: ripe(k) ? "Améliorer" : "" }); e.onclick = () => showCard(k); return e; }), ...Object.keys(POWERS).filter((k) => !cards[k]).map((k) => { const e = hidden(), at = POWERS[k].from ?? 0; e.onclick = () => note(at > far ? `Dans les paquets à partir du niveau ${((at - 1) % LEVELS) + 1} : ${WORLDS[STORY[Math.floor((at - 1) / LEVELS)]].name}` : "Tu peux la trouver dans un paquet, en gagnant un niveau.", 2800); return e; }));
}
/** Ce que le niveau et la dorure ajoutent à l'effet, en %. */
const gain_ = (k, l, or = 0) => Math.round((boost(k, l, or) - 1) * 100);
/** Une carte en grand : ce qu'elle fait, avec qui elle va, l'ajouter, la retirer, l'améliorer. */
function showCard(k, up = false) {
  const P = POWERS[k], [l, spare_] = cards[k], n = deck.filter((o) => o === k).length, cost = upgrade(l), big = face(k, { big: true, text: rows(P.desc).map((t, i) => (i ? el("em", "", `Avec une lame : ${t}`) : t)) }), have_ = stock(k), or = Math.min(n, golds(k)), full = n < have_ && deck.length >= DECK, few = n && deck.length <= LEAST;
  const again = (up_) => { keepCards(); showCard(k, up_); }, bar = el("i"); bar.style.width = `${Math.min(1, spare_ / cost) * 100}%`; const less = act("−", "rond", () => { deck.splice(deck.indexOf(k), 1); again(); }, !n || few), more = act("+", "rond", () => { deck.push(k); again(); }, n >= have_ || full); less.setAttribute("aria-label", "Retirer du deck"); more.setAttribute("aria-label", "Ajouter au deck");
  zoom(big, [
    golds(k) ? el("p", "centre", el("b", "", `${golds(k)} dorée${golds(k) > 1 ? "s" : ""} : effet +${gain_(k, l, 1)} %`), or < golds(k) && n < have_ ? " Elle entre la première dans le deck." : "") : null, versus(k), ...Object.entries(FUSIONS).filter(([, F]) => F.of.includes(k)).map(([q, F]) => { const o = F.of.find((x) => x !== k), e = line(q, `Avec ${cards[o] ? POWERS[o].name : "une carte à découvrir"} : ${F.name}`, F.desc); if (!deck.includes(o)) e.classList.add("dort"); return e; }),
    el("div", "compte", less, el("p", "", el("b", "", `${n} dans ton deck`), few ? `${LEAST} cartes au moins` : full ? "Ton deck est plein" : have_ < most(k) ? `Tu en as ${have_}` : `${most(k)} au plus`), more),
    P.flat ? null : el("div", "monte", el("div", "", el("b", "", l ? `Effet +${gain_(k, l)} %` : "Premier niveau"), el("span", "jauge", bar), `${spare_} copie${spare_ > 1 ? "s" : ""} sur ${cost}`), act("Améliorer", ripe(k) ? "fort" : "", () => { cards[k] = [l + 1, spare_ - cost, cards[k][2]]; play("niveau"); again(true); }, !ripe(k)))], showDeck);
  if (up && !CALM) burst(big);
}
/** Le paquet gagné, comme dans l'app : on le déchire, on découvre les cartes une par une, puis on en garde une seule. */
function showPack(after) {
  panel("tirage"); const o = offers[0]; if (!o) return after(); const n = o[3], or = o[4] ?? "", l = o.slice(0, 3), gift = !n, table = $("table"), end = $("tiragefin"), say_ = (a, b = "") => { $("tiragetitre").textContent = a; $("tiragemot").textContent = b; };
  const done = (k) => { offers.shift(); keepCards(); offers.length ? showPack(after) : after(k); }, all = () => { for (const k of l) cards[k] ??= [0, 0, 1]; fill(); done(); };
  const take_ = (k) => { const have = cards[k]; cards[k] = have ? [have[0], have[1] + n, have[2] + n] : [0, n - 1, n]; if (k === or) gold.push(k); done(k); };
  const one = (k, i) => { const e = face(k, { big: true, or: k === or, text: told_(k), tag: k === or ? "Dorée" : gift ? "" : cards[k] ? `+${n} copie${n > 1 ? "s" : ""}` : "Nouvelle" }); e.style.setProperty("--i", i); return e; };
  const choose = () => {
    if ($("tirage").hidden) return; say_(gift ? "Elles sont à toi" : "Garde une carte", gift && !deck.length ? "En jeu, ramasse les lueurs vertes. Quand la barre verte est pleine, tu prends une carte" : "");
    const f = l.map(one); table.className = "main trois"; table.replaceChildren(...f); if (gift) { end.textContent = "Les prendre"; end.hidden = false; end.onclick = () => f[0].click(); } deal(f, (i) => (gift ? all() : take_(l[i])), undefined, gift);
  };
  const reveal = () => { // la pile : celle du dessus part d'un toucher ou d'un glissé
    if ($("tirage").hidden) return; let i = 0; const f = l.map(one); table.className = "pile"; table.replaceChildren(...f);
    const top = () => { say_(l[i] === or ? "Une carte dorée !" : `${i + 1} sur 3`, l[i] === or ? `Un exemplaire à l'effet +${gain_(or, cards[or]?.[0] ?? 0, 1)} %` : "Touche-la pour voir la suivante"); f.forEach((e, q) => { e.style.zIndex = 9 - q; e.style.setProperty("--d", Math.max(0, q - i)); e.inert = q !== i; e.classList.toggle("dessous", q > i); }); if (l[i] === or) { play("niveau"); navigator.vibrate?.([40, 60, 90]); if (!CALM) burst(f[i]); } else play("touche"); };
    const next = (way_ = -1) => { const e = f[i]; if (e.classList.contains("partie")) return; e.style.setProperty("--w", way_); e.classList.add("partie"); if (++i < f.length) top(); else setTimeout(choose, CALM ? 0 : 320); };
    f.forEach((e) => { tilt(e, () => next()); const { onpointerup: up, onpointerdown: down } = e; let x = 0; e.onpointerdown = (q) => { x = q.clientX; down(q); }; e.onpointerup = (q) => { const d = q.clientX - x; up(q); if (Math.abs(d) > 50) next(Math.sign(d)); }; }); top();
  };
  say_(gift ? (deck.length ? "Trois cartes de plus" : "Tes premières cartes") : offers.length > 1 ? `${offers.length} paquets` : "Un paquet", "Déchire-le, ou touche-le"); end.textContent = "Plus tard"; end.hidden = gift; end.onclick = after;
  table.className = ""; table.replaceChildren(pack(() => scene("duo"), () => { play("bonus"); end.hidden = true; setTimeout(reveal, CALM ? 0 : 750); }));
}
/** Distribue des cartes face cachée, qui se retournent ; celle qu'on touche est jouée, les autres tombent. */
function deal(l, take_, lively_ = () => true, every = false) {
  let gone = false; l.forEach((e, i) => { e.classList.add("donnee"); tilt(e, () => { if (gone || e.disabled) return; if (!lively_(i)) return take_(i); gone = true; play("touche"); l.forEach((o, q) => o.classList.add(every || q === i ? "prise" : "jetee")); setTimeout(() => take_(i), CALM ? 0 : 430); }); });
}
function showCharms() {
  panel("charmes"); const all = crans(tree), mine = owned(), fresh_ = mine.filter((k) => !seenCharms.includes(k)); $("titre").textContent = "Charmes";
  $("crans").replaceChildren(...Array.from({ length: all }, (_, i) => el("i", `cran ${i < weight() ? "pris" : ""}`)), el("span", "", all - weight() ? `${all - weight()} cran${all - weight() > 1 ? "s" : ""} libre${all - weight() > 1 ? "s" : ""}` : "Plus de cran libre"));
  $("charmeliste").replaceChildren(...Object.keys(CHARMES).map((k) => { const has_ = mine.includes(k), e = charmCard(k, has_, { key: `charme${k}${has_}`, tag: worn.includes(k) ? "Équipé" : fresh_.includes(k) ? "Nouveau" : "", cls: worn.includes(k) ? "choisie" : has_ ? "" : "close" }); e.onclick = () => openCharm(k); return e; }));
  seenCharms = mine; save("charmesvus", mine);
}
const charmCard = (k, has_, o = {}) => card({ fam: "objet", name: has_ ? CHARMES[k].name : "?", rank: CHARMES[k].cost, logo: icon(k), art: () => [field(has_ ? 4 : 5, 50, has_ ? 0.05 : 0.6)], ...o });
function openCharm(k) {
  const c = CHARMES[k], own = owned().includes(k), on = worn.includes(k), room_ = crans(tree) - weight();
  const close = zoom(charmCard(k, own, { text: own ? c.desc : `${HOW[c.gain[0]](c.gain[1])}.`, cls: own ? "" : "close" }), [own && el("p", "", `Il prend ${c.cost} cran${c.cost > 1 ? "s" : ""}${on ? "" : room_ < c.cost ? ` et il t'en reste ${room_}. Retire un autre charme, ou fais grandir ton arbre` : ` sur les ${room_} qui te restent`}.`), own && act(on ? "Retirer" : "Équiper", on ? "" : "fort", () => { worn = on ? worn.filter((q) => q !== k) : [...worn, k]; save("portes", worn); close(); }, !on && room_ < c.cost)], showCharms);
}
/** Graver une rune sur l'arme en main. */
const runeText = (k) => { const [far_, near] = RUNES[k].desc.split(" À l'épée : "); return near && !branch(stick).speed ? near.replace(/^./, (c) => c.toUpperCase()) : far_; };
const runeCard = (k, has_, o = {}) => card({ fam: "rune", name: has_ ? RUNES[k].name : "?", logo: icon(k), art: () => [field(has_ ? 2 : 5, 60, has_ ? 0.1 : 0.6)], ...o });
function showRunes() {
  panel("runes"); const fresh_ = freshRunes(), on = runeOf(stick); $("runearme").textContent = `${branch(stick).name} : ${on ? `rune ${RUNES[on].name}` : "pas encore de rune"}`;
  $("runeliste").replaceChildren(...Object.keys(RUNES).map((q) => { const has_ = ownsRune(q), e = !has_ ? hidden("Rune cachée") : runeCard(q, has_, { key: `rune${q}${has_}`, tag: q === on ? "Gravée" : fresh_.includes(q) ? "Nouvelle" : "", cls: q === on ? "choisie" : has_ ? "" : "close" }); e.onclick = () => openRune(q); return e; }));
  seenRunes = Object.keys(RUNES).filter(ownsRune); save("runesvues", seenRunes);
}
function openRune(k) {
  const on = runeOf(stick) === k, own = ownsRune(k), at = RUNES[k].at, boss = at % LEVELS === 0 ? "roi" : "brute", w = STORY[Math.ceil(at / LEVELS) - 1];
  const close = zoom(runeCard(k, own, { text: own ? runeText(k) : `Bats ${(WORLDS[w][boss] ?? WORLDS[w][WORLDS[w].boss]).replace(/^L[ea] /, (c) => c.toLowerCase())}, au niveau ${((at - 1) % LEVELS) + 1} : ${WORLDS[w].name}.`, cls: own ? "" : "close" }), [own && act(on ? "Effacer" : "Graver sur mon arme", on ? "" : "fort", () => { if (on) delete runes[stick]; else { runes[stick] = k; noise(0.09, 1800, 0.5); setTimeout(() => noise(0.07, 2300, 0.5), 130); } save("runes", runes); close(); })], showRunes);
}
$("graver").onclick = showRunes;
// ---------- défi du jour ----------
// Dans l'app (?salle=), le serveur donne la graine, retient l'essai et tient le classement de la salle. Ailleurs, on joue pour soi.
const salle = /^[0-9a-f-]{36}$/i.test(query.get("salle") ?? "") ? query.get("salle") : "", today = () => new Date().toLocaleDateString("sv");
if (salle) { $("sortie").hidden = false; $("sortie").onclick = () => (top.location.href = `/r/${salle}/games`); }
async function ask(body) {
  if (salle) { const r = await fetch(`/api/sylve/${salle}`, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}); const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.error ?? "Le défi ne répond pas. Réessaie."); return o; }
  const day = today(), seed = Number(day.replaceAll("-", "")); let mine = load("defi", null); if (mine?.day !== day) mine = null;
  if (body?.t === "start") { if (mine) throw new Error("Tu as déjà joué aujourd'hui."); save("defi", { day, room: 1, kills: 0 }); return { day, seed }; }
  if (body) { if (mine && body.day === day) save("defi", { day, room: body.room, kills: body.kills }); return {}; }
  const me_ = mine && { room: mine.room, kills: mine.kills }; return { day, mine: me_, seed: mine ? seed : undefined, board: me_ ? [{ name: "Toi", me: true, ...me_ }] : [], before: [] };
}
const kills = (n) => `${n} monstre${n > 1 ? "s" : ""}`;
let sending = Promise.resolve();
/** Envoie où on en est : à chaque palier, et à la fin. Gardé dans le navigateur tant que le serveur ne l'a pas reçu. */
function report(over = false) {
  if (!st?.defi) return; const o = { t: "score", day: st.day, room: st.room, kills: st.players[0].kills, over }; save("defiattente", o);
  sending = sending.then(() => ask(o)).then(() => { if (JSON.stringify(load("defiattente", null)) === JSON.stringify(o)) save("defiattente", null); }).catch(() => {}); return sending;
}
async function showDefi() {
  panel("defi"); $("defijouer").hidden = true; $("defiarme").replaceChildren(); $("defideck").replaceChildren(); $("defimot").textContent = "Je regarde le classement…"; for (const k of ["defirangs", "defiveille"]) $(k).replaceChildren(); $("defititre").hidden = $("defihier").hidden = true;
  try {
    await sending; const late = load("defiattente", null); if (late) { await ask(late).catch(() => {}); save("defiattente", null); }
    const d = await ask(); if ($("defi").hidden) return;
    const rows = (l) => l.map((r, i) => el("p", r.me ? "moi" : "", el("b", "", i + 1), el("span", "", r.name), el("span", "", `Palier ${r.room}`, el("small", "", kills(r.kills)))));
    $("defimot").textContent = d.mine ? `Tu as atteint le palier ${d.mine.room}. Le prochain défi arrive à minuit.` : "Descends le plus loin possible. Tout le monde a la même arme, la même rune et le même deck. Un seul essai par jour : si tu quittes, ton palier compte quand même.";
    if (d.seed !== undefined) { const e = epreuve(d.seed); const small_ = (k) => { const c = face(k, { l: 0, rank: "", name: "" }); c.onclick = () => zoom(face(k, { big: true, l: 0, rank: "", text: rows(POWERS[k].desc)[0] }), []); return c; }, arm = armCard(e.stick, { rank: "" }), rune = runeCard(e.rune, true), way_ = card({ fam: "frappe", name: WORLDS[e.world].name, art: () => stop(e.world, "", 3) }); arm.onclick = () => zoom(armCard(e.stick, { rank: "" }), []); rune.onclick = () => zoom(runeCard(e.rune, true, { text: RUNES[e.rune].desc }), []); $("defiarme").replaceChildren(way_, arm, rune); $("defideck").replaceChildren(...e.deck.map(small_)); }
    else $("defiarme").replaceChildren(hidden("Monde du jour"), hidden("Arme du jour"), hidden("Rune du jour")); $("defijouer").hidden = !!d.mine; $("defititre").hidden = !d.board.length; $("defirangs").replaceChildren(...rows(d.board)); $("defihier").hidden = !d.before.length; $("defiveille").replaceChildren(...rows(d.before));
  } catch (e) { $("defimot").textContent = e.message || "Pas de connexion. Réessaie."; }
}
$("defijouer").onclick = async () => {
  $("defijouer").disabled = true;
  try { const { day, seed } = await ask({ t: "start" }), e = epreuve(seed); me = 0; st = create({ world: e.world, level: 1, defi: true, players: [{ stick: e.stick, rune: e.rune, pet, color, arbre: DEFI_TREE }], seed }); st.day = day; fresh(); panel(); announce("Défi du jour", `${branch(e.stick).dream}, rune ${RUNES[e.rune].name}`); }
  catch (e) { $("defimot").textContent = e.message || "Pas de connexion. Réessaie."; } $("defijouer").disabled = false;
};
/** Le carnet : les créatures rencontrées, et les records. */
const HOME = Object.fromEntries(Object.keys(BEASTS).map((k) => [k, FOES[k].world ?? 0])), CHIEFS = Object.fromEntries([["brute", [WORLDS[0].brute, "chaque monde a le sien : il charge, puis éclate"]], ...STORY.map((w) => { const k = WORLDS[w].boss ?? "roi"; return [k + w, [WORLDS[w][k], `il règne sur ce monde : ${WORLDS[w].name}`]]; })]);
let records = false, arms = false;
function showBook() {
  panel("carnet"); $("pagearmes").setAttribute("aria-pressed", arms); $("pagebetes").setAttribute("aria-pressed", !records && !arms); $("pagerecords").setAttribute("aria-pressed", records); $("betes").hidden = records; $("records").hidden = !records; $("zero").hidden = !records; $("nonrien").onclick(); const all = { ...BEASTS, ...CHIEFS }, met_ = Object.keys(all).filter((k) => bilan.tues[k]);
  if (records) return $("records").replaceChildren(...[["Monstres vaincus", killed()], ["Créatures connues", `${met_.length} / ${Object.keys(all).length}`], ["Niveaux gagnés", bilan.gagnees], ["Gagnés sans être touché", bilan.intact], ["Palier le plus loin dans l'Abîme", bilan.abime || "Aucun"], ["Branches ramassées", bilan.branches], ["Charmes trouvés", `${owned().length} / ${Object.keys(CHARMES).length}`], ["Niveau du héros", tree + 1], ["Graines anciennes", graines], [`Duels gagnés contre ${RIVAL}`, `${duels.g} / ${duels.g + duels.p}`]].map(([a, b]) => el("p", "", a, el("b", "", b))));
  if (arms) return $("betes").replaceChildren(...Object.keys(SUBS).map((k) => { const id = find_(k), b = branch(id), pic = { fam: b.fam === "arc" ? "nature" : b.fam === "epee" ? "frappe" : "vie", name: SUBS[k].dream, rank: skill(k)[0], art: () => rack(id, 0, stickPicture(id, 150)) }, e = card({ ...pic, key: `maitre${id}` });
    e.onclick = () => { const S = SUBS[k], [m, rest] = skill(k), rows_ = [[GESTE, ...GESTES[k]], [STYLE, ...STYLES[S.fam]], [VITE, "Main sûre", `${GESTES[k][0].toLowerCase()} une attaque sur trois`]]; zoom(card(pic), [el("p", "", el("b", "", `Maîtrise ${m} : dégâts +${m * 2} %`), `Encore ${lesson(m) - rest} monstres à vaincre avec elle pour la suivante.`), ...rows_.map(([at, a, d]) => el("div", `palier ${m >= at ? "" : "dort"}`, el("i", "", at), el("span", "", el("b", "", a), cap(d))))]); }; return e; }));
  $("betes").replaceChildren(...Object.keys(all).map((k) => { const n = bilan.tues[k] ?? 0, boss = k in CHIEFS, w = boss ? (k === "brute" ? 0 : Number(k.replace(/\D/g, ""))) : HOME[k], kind = boss ? k.replace(/\d/g, "") : k, pic = { fam: boss ? "ombre" : "bete", name: n ? all[k][0] : "?", art: () => lair(k, kind, w, boss, !!n), cls: n ? "" : "close" }, e = card({ ...pic, key: `bete${k}${!!n}` });
    e.onclick = () => zoom(card({ ...pic, text: n ? `${cap(all[k][1])}.${open_("elements") ? ` Craint ${ELEMENTS[typeOf(w, kind).craint].le}.` : ""}` : `Tu ne l'as pas encore vaincue. ${boss ? "Elle garde" : "Elle vit dans"} ${WORLDS[w].name.replace(/^L/, "l")}.` }), n ? [el("p", "centre", el("b", "", `${n} victoire${n > 1 ? "s" : ""}`))] : []); return e; }));
}
/** Repartir de zéro : on demande une fois, puis on efface tout ce que le jeu retient, ici et sur le serveur. */
$("effacer").onclick = () => { $("effacer").hidden = true; $("surtout").hidden = false; $("surtout").scrollIntoView({ block: "end" }); };
$("nonrien").onclick = () => { $("effacer").hidden = false; $("surtout").hidden = true; };
$("ouitout").onclick = () => { for (const k of Object.keys(localStorage)) if (k.startsWith("donjon:")) localStorage.removeItem(k); changed(); location.reload(); };
const find_ = (k) => bundle.find((b) => branch(b).sub === k) ?? `${k}-7.0`;
$("pagearmes").onclick = () => { records = false; arms = true; showBook(); }; $("pagebetes").onclick = () => { records = arms = false; showBook(); }; $("pagerecords").onclick = () => { arms = false; records = true; showBook(); };
for (const b of $("onglets").children) b.prepend(icon(`o-${b.dataset.page}`));
for (const b of $("onglets").children) b.onclick = () => ({ menu, tas: showHero, deck: showDeck, charmes: showCharms, carnet: showBook })[b.dataset.page]();
/** Glisser à gauche ou à droite passe au sous-onglet d'à côté, sinon à l'onglet d'à côté ; dans une page sans onglet, vers la droite, on revient. */
const here_ = () => (st || !$("fiche").hidden ? "" : $("menu").hidden ? [...document.querySelectorAll(".voile")].find((s) => !s.hidden && s.id in PAGES)?.id ?? "" : "menu"), ON = "[aria-current=page],[aria-pressed=true]";
const sheets = (bar_ = "") => (bar_ === "pages" ? [$("betes"), $("records")] : bar_ === "bois" ? [$("tasliste")] : here_() === "menu" ? [$("feuille")] : [...($(here_())?.children ?? [])]);
function beside(d) {
  const id = here_(), near_ = (bar_) => { const l = [...$(bar_).children].filter((b) => !b.hidden); return l[l.findIndex((b) => b.matches(ON)) + d]; }, sub = { carnet: "pages", armes: "bois" }[id], a = sub && near_(sub); if (a) return [a, sub];
  if (document.querySelector(`#onglets [data-page="${id}"]`)) return [near_("onglets"), ""]; return [d < 0 && (id === "plan" ? $("planretour") : !$("retour").hidden && $("retour")), ""];
}
const across = (e) => { for (; e && e !== document.body; e = e.parentElement) if (e.id === "anneau" || e.id === "taplan" || e.tagName === "INPUT" || e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX) && !e.matches(".voile")) return true; return false; };
let drag = null, slid = 0; const pull = (x, l) => l.forEach((e) => (e.style.translate = x ? `${x}px` : ""));
addEventListener("pointerdown", (e) => { drag = here_() && e.isPrimary && !across(e.target) ? { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false, l: [] } : null; }, true);
addEventListener("pointermove", (e) => {
  if (!drag || !e.isPrimary) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) drag = null; else if (Math.abs(dx) > 12) drag.on = true; if (!drag?.on) return; }
  const [to, bar_] = beside(dx < 0 ? 1 : -1), l = sheets(to ? bar_ : ""); if (l[0] !== drag.l[0]) pull(0, drag.l); drag.l = l; pull(dx * (to ? 0.8 : 0.18), l);
}, true);
const lache = (e) => {
  const g = drag; drag = null; if (!g?.on || !e.isPrimary) return; const dx = e.clientX - g.x, [to] = beside(dx < 0 ? 1 : -1), from = g.l[0]?.style.translate; pull(0, g.l); slid = e.timeStamp;
  if (e.type === "pointerup" && to && (Math.abs(dx) > 70 || Math.abs(dx) > 24 && Math.abs(dx) / (e.timeStamp - g.t) > 0.35)) { slid = 0; to.click(); slid = e.timeStamp; } else if (!CALM) for (const o of g.l) o.animate([{ translate: from }, { translate: "0px" }], { duration: 180, easing: "ease-out" });
};
addEventListener("pointerup", lache, true); addEventListener("pointercancel", lache, true);
addEventListener("click", (e) => {
  if (slid && e.timeStamp - slid < 60 && e.detail) { slid = 0; e.stopPropagation(); return e.preventDefault(); } // la fin d'un glissé n'est pas un toucher
  const b = e.target.closest?.("#onglets button, #pages button, #bois button, #retour, #planretour, #arbre, #changer, #greffer, #graver"); if (!b || CALM) return; const l = [...b.parentNode.children], bar_ = b.parentNode.id, d = /retour/.test(b.id) ? -1 : bar_ === "onglets" || bar_ === "pages" || bar_ === "bois" ? Math.sign(l.indexOf(b) - l.findIndex((o) => o.matches(ON))) : 1;
  if (d) requestAnimationFrame(() => here_() && sheets(bar_).forEach((o) => o.animate([{ translate: `${d * 55}vw`, opacity: 0 }, { translate: "0px", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" })));
}, true);
$("planretour").onclick = menu; $("planjouer").onclick = () => solo(); $("planadeux").onclick = () => panel("deux");
/** Nouvelle partie à l'écran : on repart d'un air propre. */
function fresh() { headKey = barKey = ""; texts = []; slashes = []; bolts = []; shown = ""; paused = false; decor.parts.length = 0; motion.clear(); veil = 1; dress(st.world); mark(); }
let had = {}; // où j'en étais au départ, pour le récapitulatif de fin
const mark = () => { began = tree; had = { charms: owned(), runes: freshRunes(), seve, graines, learned: { ...learned } }; };
/** L'annonce d'un lieu ou d'un chef, en grand, un instant. */
function announce(a, b = "") { const e = $("carton"), n = el("div", ""); n.id = "carton"; n.setAttribute("aria-hidden", "true"); n.append(a, ...(b ? [el("small", "", b)] : [])); e.replaceWith(n); }
function solo(abime = false) {
  if (!abime && !told.includes(world)) { told.push(world); save("recits", told); dress(world); $("recititre").textContent = WORLDS[world].name; $("recitexte").textContent = TALES[world]; $("recisuite").onclick = () => solo(); return panel("recit"); }
  me = 0; st = create({ world: abime ? STORY[0] : world, level: abime ? 1 : level, tour: abime ? 0 : tour, abime, players: [mine_()], seed: (R() * 2 ** 31) | 0 }); fresh(); panel(); announce(abime ? "L'Abîme" : WORLDS[world].name, abime ? "Descends le plus loin possible" : `Niveau ${level}`);
}
function pause(v) { if (!st || (st.phase !== "fight" && st.phase !== "exit")) return; paused = v; showPowers(st.players[me]); panel(v ? "arret" : undefined); ears(); }
function showPowers(p) {
  const lvl = (k) => (st.defi ? 0 : cards[k]?.[0] ?? 0) + (p.nv?.[k] ?? 0);
  const f = Object.entries(FUSIONS).filter(([, F]) => F.of.every((o) => p.powers[o]));
  const B = branch(p.stick), can = [[GESTE, GESTES[B.sub]], [STYLE, STYLES[B.fam]]].filter(([at]) => p.mait >= at).map(([, [n, d]]) => { const e = line("graine-or", n, d.replace(/^./, (c) => c.toUpperCase()) + "."); e.firstChild.replaceWith(el("span", "logo", stickPicture(p.stick, 54))); return e; });
  $("mespouvoirs").replaceChildren(...can, ...(p.rune ? [line(p.rune, `Rune : ${RUNES[p.rune].name}`, RUNES[p.rune].desc.split(" À l'épée : ")[branch(p.stick).speed ? 0 : RUNES[p.rune].desc.includes(" À l'épée : ") ? 1 : 0].replace(/^./, (c) => c.toUpperCase()))] : []), ...f.map(([k, F]) => line(k, F.name, F.desc)), );
  showRelics(p); $("mescartes").replaceChildren(...Object.entries(p.powers).filter(([, v]) => v).map(([k, v]) => { const or = p.pd?.[k] ?? 0, up = POWERS[k].flat ? 0 : gain_(k, lvl(k), Math.min(1, or / v)), o = { l: lvl(k), pips: v, or: or > 0 }, e = face(k, o); e.onclick = () => zoom(face(k, { big: true, ...o, text: [told_(k), up ? el("em", "", `Effet +${up} %`) : ""] }), []); return e; }));
}
/** Une relique, en carte. */
const relic = (k, o = {}) => card({ fam: "relique", name: RELIQUES[k].name, logo: icon(k), art: () => [field(5, 90, 0.08)], ...o });
/** Ses reliques dans la pause : on les glisse pour changer l'ordre, on touche pour lire. */
function showRelics(p) {
  const host = $("mesreliques"), l = p.rel; $("reliquesbloc").hidden = !l.length; if (!l.length) return; const d = detail(st, p); $("maforce").textContent = fois(strength(st, p));
  const move = (a) => { if (net) { net.ws?.send(JSON.stringify({ t: "ordre", l: a })); p.rel = a; } else ranger(st, me, a); showRelics(p); };
  host.replaceChildren(...l.map((k, i) => {
    const e = relic(k, { name: "", key: k, tag: d[i].mot, label: RELIQUES[k].name }); let g = null;
    const read = () => { const q = p.rel.indexOf(k), swap = (n) => { const a = [...p.rel]; [a[q], a[q + n]] = [a[q + n], a[q]]; move(a); openRelic(); }; function openRelic() { const at_ = p.rel.indexOf(k); zoom(relic(k, { text: RELIQUES[k].desc }), [el("div", "compte", act("◀", "rond", () => swap(-1), !at_), el("p", "", el("b", "", `Place ${at_ + 1} sur ${p.rel.length}`), "Elles agissent de gauche à droite"), act("▶", "rond", () => swap(1), at_ === p.rel.length - 1))]); } openRelic(); };
    e.onpointerdown = (q) => { e.setPointerCapture(q.pointerId); g = { x: q.clientX, w: e.offsetWidth + 8, dx: 0 }; e.classList.add("glisse"); };
    e.onpointermove = (q) => { if (g) { g.dx = q.clientX - g.x; e.style.translate = `${g.dx}px`; } };
    e.onpointercancel = () => { g = null; e.classList.remove("glisse"); e.style.translate = ""; };
    e.onpointerup = () => { if (!g) return; const { dx, w } = g; e.onpointercancel(); if (Math.abs(dx) < 8) return read(); const to = Math.max(0, Math.min(l.length - 1, i + Math.round(dx / w))); if (to !== i) { const a = l.filter((o) => o !== k); a.splice(to, 0, k); move(a); } };
    e.onclick = (q) => { if (q.detail === 0) read(); }; return e;
  }));
}
/** Une carte vient d'être prise : les reliques sautent l'une après l'autre et le chiffre grimpe. */
let scoring = 0;
function tally_(p) {
  clearTimeout(scoring); const d = detail(st, p), slots = [...$("reliques").querySelectorAll(".jc")], n = $("force"); if (!slots.length || CALM) return;
  let i = 0; n.dataset.fixe = "1"; n.textContent = fois(p.force); const go_ = () => { if (i >= d.length || i >= slots.length) { delete n.dataset.fixe; n.classList.remove("bond"); void n.offsetWidth; n.classList.add("bond"); return; }
    const e = slots[i]; if (d[i].mot) { e.classList.remove("saute"); void e.offsetWidth; e.dataset.mot = d[i].mot; e.classList.add("saute"); n.textContent = fois(d[i].v); blip(i); } i++; scoring = setTimeout(go_, d[i - 1].mot ? 210 : 40); }; scoring = setTimeout(go_, 250);
}
/** Garde le carnet, et le palier atteint même si on s'arrête en route. */
const logbook = () => { if (st?.abime && !st.defi) bilan.abime = Math.max(bilan.abime, Math.floor(st.room)); save("bilan", bilan); };
const quit = () => { logbook(); if (net) { const n = net; net = null; n.ws?.close(); } note("", 0); if (st?.defi && st.phase !== "lost") report(true); st ??= {}; menu(); };
document.querySelectorAll("[data-quitter]").forEach((b) => (b.onclick = quit));
$("pause").onclick = () => pause(true); $("reprendre").onclick = () => pause(false);
$("creer").onclick = () => connect({ t: "create", ...mine_(), level, world, tour });
$("rejoindre").onsubmit = (e) => { e.preventDefault(); const code = $("code").value.trim(); if (code.length === 4) { $("code").blur(); connect({ t: "join", code, ...mine_() }); } else note("Le code a 4 lettres."); };
document.addEventListener("visibilitychange", () => { if (!document.hidden) return; if (st) logbook(); if (!net) pause(true); });

/** Fenêtres de choix et de fin, selon l'état de la partie. */
let wait = 0;
function windows() {
  if (paused) { if (st.phase === "fight" || st.phase === "exit") return; paused = false; }
  const c = st.picks?.[me], key = st.phase === "pick" ? `pick${st.lvl}.${st.due}${st.altar}${c.done}${c.of}` : st.phase;
  if (st.phase === "pick" && st.players.length > 1 && !c.done) $("choixinfo").textContent = `Choisis une carte (${Math.ceil(st.pickT)})`;
  if (key === shown || c?.done && st.players.length < 2) return;
  if (shown.startsWith("pick") && st.phase !== "pick" && (st.due > 0 || st.offres[0] && st.offres[0] !== "chemin" || st.players.some((p) => p.don > 0)) && ++wait < 8) return; wait = 0; // un autre choix suit : la fenêtre reste ouverte
  if (st.phase === "won" || st.phase === "lost") { if (st.players[me].downT < 1.4) return; } // laisser voir l'animation
  shown = key;
  if (st.phase === "fight" || st.phase === "exit" || st.phase === "enter") return panel();
  if (st.phase === "pick") {
    panel("choix"); note("", 0); if (!c.done && !st.altar) play("bonus"); const shop = st.altar === "marchand";
    $("choixtitre").textContent = { repos: "Le sanctuaire", marchand: "Le marchand", pari: "La table des paris", pacte: "Le pacte", chemin: "Et maintenant ?", relique: c.lache ? "Laquelle laisser ?" : "Une relique" }[st.altar] ?? (c.tri ? "Retirer une carte" : "Nouvelle carte"); if (st.players.length < 2) $("choixinfo").textContent = { repos: "L'arbre pâle t'offre une chose", marchand: `Il te reste ${purse(st, st.players[me])} de sève à dépenser`, pari: "Tu peux aussi ne rien prendre", chemin: "La suite du niveau attend", pacte: "Pas une égratignure : une ombre te propose un marché", relique: c.lache ? "Tu as cinq places, pas une de plus" : "Elle compte tes cartes et multiplie tes dégâts, jusqu'à la fin" }[st.altar] ?? (c.tri ? "Elle ne reviendra plus de la partie" : st.defi ? "" : "Tirées de ton deck");
    if (c.done) { $("choixinfo").textContent = "Ton ami choisit encore…"; $("sansrien").hidden = true; return $("cartes").replaceChildren(); }
    const p = st.players[me], send = (k) => (net ? net.ws?.send(JSON.stringify({ t: "pick", k })) : pick(st, me, k)), pass = c.of.find((k) => k === "rien" || k === "p-non"), of = c.of.filter((k) => k !== pass), near = !branch(p.stick).speed;
    $("sansrien").hidden = !pass; if (pass) { $("sansrien").textContent = shop ? "J'ai fini" : st.altar === "chemin" ? "Aucun des deux" : (RIEN[pass] ?? PACTES[pass]).name; $("sansrien").onclick = () => send(pass); }
    if (shop && $("cartes").firstChild?.dataset.k) return [...$("cartes").children].forEach((e) => { const sold = !of.includes(e.dataset.k); e.disabled = sold || price(st, e.dataset.k) > purse(st, p); if (sold) e.querySelector(".cout").textContent = "Pris"; }); // on achète : rien d'autre ne bouge
    const l = of.map((k, i) => {
      const bonus = POWERS[k] ?? RONCE[k], P = bonus ?? AUTEL[k] ?? SHOP[k] ?? BETS[k] ?? PACTES[k] ?? PATHS[k] ?? RELIQUES[k], had_ = p.powers[k] ?? 0, F = !had_ && !c.tri && Object.values(FUSIONS).find((q) => q.of.includes(k) && q.of.every((o) => o === k || p.powers[o])), full = POWERS[k] && !c.tri && had_ >= most(k), lv = POWERS[k] ? (st.defi ? 0 : cards[k]?.[0] ?? 0) + (p.nv?.[k] ?? 0) : 0;
      const [a, b] = rows(P.desc), text = [cap(b && near ? b : a)]; if (P.prix) text.push(el("em", "prix", `Mais : ${P.prix.replace(/^./, (q) => q.toLowerCase())}`)); if (F) text.push(el("em", "", `${F.name} : ${F.desc.replace(/^./, (q) => q.toLowerCase())}`)); if (full) text.push(el("em", "", "Déjà au complet : +3 niveaux")); const or = !!POWERS[k] && !c.tri && gilded(p, k), up = POWERS[k] && !POWERS[k].flat && !c.tri ? gain_(k, lv, or ? 1 : 0) : 0; if (up) text.push(el("em", "", `${or ? "Dorée : effet" : "Effet"} +${up} %`));
      const cost = SHOP[k] && price(st, k), tag = F ? "Fusion" : had_ && !c.tri && !full ? `×${had_ + 1}` : bonus && !c.tri && open_("elements") && elementOf(k) === TYPES[WORLDS[st.world].type].craint ? "Efficace" : "", e = isRelique(k) ? relic(k, { text, tag: c.lache ? (i === of.length - 1 ? "Nouvelle" : detail(st, p)[i].mot) : detail(st, { ...p, rel: [...p.rel, k] }).at(-1).mot.replace(/^(\+0 %|×1)$/, "") }) : bonus ? face(k, { big: true, or, l: lv, text, tag }) : card({ fam: { marchand: "objet", relique: "relique", inconnu: "ombre", elite: "frappe", pari: "chance" }[k] ?? { a: "nature", m: "chance", b: "frappe", p: "ombre" }[k[0]], name: P.name, text, logo: icon(k), art: () => [field(st.world, 70 + i, 0.15)] });
      if (cost) { e.querySelector(".tableau").append(el("i", "cout", sign("seve"), cost)); e.disabled = cost > purse(st, p); e.dataset.k = k; } e.style.setProperty("--i", i); return e;
    });
    $("cartes").className = `main ${l.length === 2 || l.length === 4 ? "deux" : "trois"}`; $("cartes").replaceChildren(...l); return deal(l, (i) => send(of[i]), () => !shop);
  }
  note("", 0); const won = st.phase === "won", here = stage(st.world, st.level, st.tour), next = won, best = bilan.abime;
  if (won) { bilan.gagnees++; if (!st.players[me].touched) bilan.intact++; } if (st.abime && !st.defi) bilan.abime = Math.max(best, Math.floor(st.room)); save("bilan", bilan); play(won ? "gagne" : "perdu"); report(true);
  const first = won && here === far ? here : 0; if (first && next) save("etape", ++far);
  if (next) go(Math.min(far, here + 1));
  const p = st.players[me], end = won && !st.abime && here % TOUR === 0, defi = !!st.defi, T = Math.floor(st.t), free = spare(), up = tree - began, sub = branch(p.stick).sub, [m0] = mastery(whole(had.learned[sub], 0, 1e7)), [m1, rest] = skill(sub);
  $("finlieu").textContent = defi ? "Défi du jour" : st.abime ? "L'Abîme" : `${WORLDS[st.world].name}, niveau ${st.level}`; $("fintitre").textContent = st.abime ? `Palier ${Math.floor(st.room)}` : won ? "Victoire" : "Défaite";
  $("finmot").textContent = defi ? "" : end ? TALES.fin : st.abime ? (st.room > best ? "Nouveau record !" : `Ton record : palier ${best}`) : won ? "" : `Tombé à la salle ${Math.floor(st.room)} sur ${st.rooms}. Tu gardes tout ce que tu as ramassé.`; $("finmot").hidden = !$("finmot").textContent;
  $("finchiffres").replaceChildren(...[[p.kills, p.kills > 1 ? "monstres vaincus" : "monstre vaincu"], [`${Math.floor(T / 60)}:${String(T % 60).padStart(2, "0")}`, "de jeu"], [p.touched || "Aucun", p.touched > 1 ? "coups reçus" : "coup reçu"]].map(([v, t]) => el("div", "", el("b", "", v), t)));
  const gain = (pic, title, plus, from, to) => { const i = el("i"); i.style.width = `${from * 100}%`; setTimeout(() => (i.style.width = `${to * 100}%`), 250); return el("div", "progres", pic, el("div", "", el("p", "", el("b", "", title), el("span", "", plus)), el("span", "jauge", i))); }, part = (v, n) => Math.max(0, Math.min(1, v / treeCost(n)));
  $("fingain").hidden = defi; if (!defi) $("fingain").replaceChildren(gain(el("span", "logo", sign("seve")), up ? `Niveau ${began + 1} → ${tree + 1}` : `Niveau ${tree + 1}`, `+${purse(st, p)} de sève`, up ? 0 : part(had.seve, tree), part(seve, tree)),
    gain(el("span", "logo", stickPicture(p.stick, 52)), m1 > m0 ? `${SUBS[sub].dream}, maîtrise ${m0} → ${m1}` : `${SUBS[sub].dream}, maîtrise ${m1}`, "", m1 > m0 ? 0 : mastery(whole(had.learned[sub], 0, 1e7))[1] / lesson(m1), rest / lesson(m1)));
  const seeds = graines - had.graines, charms = !open_("charmes") ? [] : owned().filter((k) => !had.charms.includes(k)), carvings = !open_("runes") ? [] : freshRunes().filter((k) => !had.runes.includes(k));
  $("gagnes").replaceChildren(...(seeds > 0 && !defi ? [line("graine-or", seeds > 1 ? `${seeds} graines anciennes` : "Graine ancienne", `${seeds > 1 ? `${seeds} points` : "Un point"} de plus pour ton arbre`)] : []), ...charms.map((k) => line(k, `Nouveau charme : ${CHARMES[k].name}`, CHARMES[k].desc)), ...carvings.map((k) => line(k, `Nouvelle rune : ${RUNES[k].name}`, runeText(k))));
  if (won) { const k = Object.keys(BIENTOT).find((o) => !open_(o)); if (k) $("gagnes").append(line(BIENTOT[k][0], `Bientôt : ${BIENTOT[k][1].replace(/^./, (c) => c.toLowerCase())}`, `Gagne encore ${OUVRE[k] - far > 1 ? `${OUVRE[k] - far} niveaux` : "un niveau"}`)); }
  if (free && !defi && open_("heros")) { const b = el("button", "", `Placer ${free > 1 ? `${free} points` : "un point"} dans ton arbre`); b.onclick = () => { quit(); showTree(); }; $("gagnes").append(b); } $("gagnes").hidden = !$("gagnes").children.length; $("trouvailles").hidden = !st.found.length;
  if (!defi) promise(won ? (st.boss ? 2 : 1) : st.abime ? Math.min(5, Math.floor(st.room / 10)) : 0, first); { const show = (k) => { panel("fin"); $("fincartes").hidden = defi || !offers.length && !k; $("fincartes").replaceChildren(...(k && !offers.length ? [line(k, `${POWERS[k].name} : gagnée`, cards[k][0] || cards[k][1] ? `Copies en réserve : ${cards[k][1]}` : "Ajoute-la à ton deck depuis le menu")] : [act(offers.length > 1 ? `Ouvrir mes paquets (${offers.length})` : "Ouvrir mon paquet", "paquetgagne", () => showPack(show))])); }; show(); }
  $("suite").textContent = defi ? "Voir le classement" : next ? "Niveau suivant" : "Rejouer"; $("finliste").scrollTop = 0;
  { const { abime } = st, gift = () => offers.some((o) => !o[3]), start = () => (gift() ? showPack(start) : herald(() => solo(abime))); $("suite").onclick = () => (defi ? (menu(), showDefi()) : net ? net.ws?.send(JSON.stringify({ t: "again", next })) : start()); }
  $("trouvailles").replaceChildren(...st.found.slice(-4).map((raw) => { const e = document.createElement("button"), t = document.createElement("b"), size = st.found.length > 1 ? 86 : 130; t.className = `r${branch(raw).rare}`; t.textContent = RARITY[branch(raw).rare]; e.append(stickPicture(raw, size, true), t, el("span", "", "Casser")); e.onclick = () => { const now = raws.find((o) => open(o).seed === open(raw).seed); if (now) carve(now, (id) => { panel("fin"); if (id) { t.textContent = branch(id).dream; e.replaceChildren(stickPicture(id, size), t); e.disabled = true; } }); }; return e; }));
  panel("fin");
}

// ---------- à deux ----------
function connect(first, tries = 0) {
  note("Connexion…", 0);
  const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/donjon-ws`);
  const n = (net = { ...(net ?? { snaps: [], hist: [], n: 0 }), ws });
  ws.onopen = () => ws.send(JSON.stringify(first));
  ws.onmessage = (e) => {
    if (net !== n) return;
    const m = JSON.parse(e.data);
    if (m.t === "err") { net = null; ws.close(); menu(); return note(m.text, 4000); }
    if (m.t === "room") {
      Object.assign(n, { code: m.code, token: m.token, snaps: [], hist: [], x: undefined }); me = m.me; tries = 0; shown = ""; note("", 0);
      if (m.sticks.length < 2) { ($("moncode").textContent = m.code); panel("attente"); }
    }
    if (m.t === "s") {
      const p = m.st.players[me];
      n.snaps.push({ at: performance.now(), st: m.st }); if (n.snaps.length > 12) n.snaps.shift();
      // Correction de mon héros : on compare la position du serveur à celle que j'avais prévue à cette commande.
      const h = n.hist.find((q) => q.n === m.n); n.hist = n.hist.filter((q) => q.n >= m.n);
      if (n.x === undefined || !h || m.st.room !== st?.room || p.down) { n.x = p.x; n.y = p.y; n.hist = []; }
      else { const ex = p.x - h.x, ey = p.y - h.y, k = Math.hypot(ex, ey) > 60 ? 1 : 0.15; n.x += ex * k; n.y += ey * k; for (const q of n.hist) { q.x += ex * k; q.y += ey * k; } }
      const first_ = !st || m.st.t < st.t; st = m.st; if (first_) { fresh(); panel(); } m.ev.forEach(effect);
    }
  };
  ws.onclose = () => {
    if (net !== n) return;
    if (!n.token || tries > 12) { net = null; menu(); return note("Connexion impossible.", 4000); }
    note("Connexion perdue, je réessaie…", 0);
    setTimeout(() => net === n && connect({ t: "back", code: n.code, token: n.token }, tries + 1), 1200);
  };
}
/** État à dessiner : 100 ms dans le passé et lissé pour les autres, tout de suite pour mon héros. */
function smooth() {
  const S = net.snaps, at = performance.now() - 100;
  let b = S.findIndex((s) => s.at >= at); if (b < 0) b = S.length - 1;
  const B = S[b], A = S[b - 1] ?? B, k = B === A ? 1 : Math.max(0, Math.min(1, (at - A.at) / (B.at - A.at)));
  if (A.st.room !== B.st.room) return { ...B.st, players: B.st.players };
  const mix = (l, old, key) => l.map((o) => { const q = old.find((z) => z[key] === o[key]); return q ? { ...o, x: q.x + (o.x - q.x) * k, y: q.y + (o.y - q.y) * k } : o; });
  const v = { ...B.st, t: A.st.t + (B.st.t - A.st.t) * k, foes: mix(B.st.foes, A.st.foes, "id"), shots: mix(B.st.shots, A.st.shots, "id"), loot: mix(B.st.loot, A.st.loot, "id"), players: mix(B.st.players, A.st.players, "i") };
  const mine = st.players[me], last = S[S.length - 1];
  if (!mine.down && last.st.room === v.room && last.st.phase === v.phase && (st.phase === "fight" || st.phase === "exit")) { const inp = input(), mv = Math.hypot(inp.x, inp.y) > 0.15; v.players[me] = { ...mine, x: net.x, y: net.y, mv, a: mv && !mine.aim ? Math.atan2(inp.y, inp.x) : mine.a, since: mine.since + (performance.now() - last.at) / 1000 }; }
  return v;
}

// ---------- effets ----------
const say = (x, y, s, c = "", z = 15, d = 0.8) => { for (let i = 0; i < 4; i++) { const o = texts.find((e) => e.t < e.d * 0.6 && Math.abs(e.y - y) < (e.z + z) * 0.45 && Math.abs(e.x - x) < (`${e.s}`.length * e.z + `${s}`.length * z) * 0.27); if (!o) break; y = o.y - (o.z + z) * 0.5; } texts.push({ x, y, s, c, z, d, t: 0 }); }; // au-dessus de ceux qui sont déjà là
function spray(n, o) { for (let i = 0; i < n; i++) { const a = o.a === undefined ? R() * 6.28 : o.a + (R() - 0.5) * (o.open ?? 1), v = (o.v ?? 60) * (0.35 + R() * 0.65); decor.emit({ ...o, x: o.x + (R() - 0.5) * (o.wide ?? 0), y: o.y + (R() - 0.5) * (o.wide ?? 0) * 0.6, vx: Math.cos(a) * v + (o.wx ?? 0), vy: Math.sin(a) * v + (o.wy ?? 0), life: (o.life ?? 0.6) * (0.6 + R() * 0.6), size: (o.size ?? 3) * (0.6 + R() * 0.7), color: Array.isArray(o.color) ? o.color[(R() * o.color.length) | 0] : o.color, rot: o.rot ?? R() * 6 }); } }
const ring = (x, y, r, color, life = 0.5) => decor.emit({ x, y: y + 14, size: r * 0.3, end: r, life, color, alpha: 0.8, shape: SHAPE.ring });
/** Assez de sève : le héros monte de niveau sur-le-champ, et son arbre pousse. */
function levelUp() {
  const old = tree; [seve, tree] = climb(seve, tree); save("seve", seve); if (tree === old) return; play("niveau"); save("arbre", tree); const p = st.players[me], name = STAGES[stageOf(tree)][1];
  if (net) net.ws?.send(JSON.stringify({ t: "stick", ...mine_() })); else grow(p, tree); // à deux, ses forces arrivent à la partie suivante
  ring(p.x, p.y - 20, 46, "#ffe08a", 0.8); spray(22, { x: p.x, y: p.y - 40, wide: 24, v: 60, wy: -26, life: 1.2, size: 6, color: ["#a8cb62", "#7fae4e", "#ffe08a"], shape: SHAPE.petal, drag: 2, spin: 3, sway: 14 }); say(p.x, p.y - 62, `Niveau ${tree + 1}`, "#3c7a34", 22, 1.6); navigator.vibrate?.(25);
  if (stageOf(tree) !== stageOf(old)) note(`Ton arbre pousse : ${name.toLowerCase()}`, 2600);
}
/** Ce qu'on entend pour chaque événement. */
/** Les monstres vaincus avec l'arme en main la font connaître. */
function learn_(v) {
  if (st.defi) return; const sub = branch(st.players[me].stick).sub, [old] = skill(sub); learned[sub] = whole(learned[sub], 0, 1e7) + v; save("maitrise", learned); const [m] = skill(sub); if (m === old) return;
  const p = st.players[me], what = m === GESTE ? GESTES[sub] : m === STYLE ? STYLES[SUBS[sub].fam] : m === VITE ? [GESTES[sub][0], "une attaque sur trois, maintenant"] : punch(m) > punch(old) && m > VITE ? [GESTES[sub][0], "encore plus fort"] : null; if (!net) p.mait = m; play("niveau");
  say(p.x, p.y - 62, `${SUBS[sub].dream} ${m}`, SUBS[sub].tint, 22, 1.6); ring(p.x, p.y - 20, 46, SUBS[sub].glow, 0.8); if (what) note(`${what[0]} : ${what[1]}`, 4400);
}
let bye = null; // le rival qui s'en va
/** L'établi oublié : l'arme en main gagne une rareté, sans rien brûler. */
function better() { const id = held[fam], up = raised(id), i = bundle.indexOf(id); if (i < 0 || branch(id).rare > 2) return ""; bundle[i] = up; bundle = [...new Set(bundle)]; if (runes[id]) { runes[up] = runes[id]; delete runes[id]; save("runes", runes); } take(up); return RARITY[branch(up).rare].toLowerCase(); }
const HEAR = { tambour: "terre", braise: "boom", foudre: "foudre", fente: "pierre", ouvre: "boom", tresor: "niveau", adieu: "porte", souffle: "tele", don: "niveau", dash: "dash", jarre: "jarre", decharge: "foudre", rage: "rage", door: "porte", boom: "boom", bolt: "foudre", bloc: "bloc", brise: "jarre", terre: "terre", tele: "tele", rayon: "rayon", fleur: "fleur", fusion: "niveau", up: "coeur", ouch: "ouch", paye: "paye", sceau: "boom", renvoi: "bloc", moisson: "coeur", ancre: "terre" };
function effect(e) {
  play(e.k === "tir" ? e.s : e.k === "hit" ? (e.b ? "crit" : e.s ? `h-${e.s}` : "hit") : e.k === "die" ? (e.r > 18 ? "bigdie" : "die") : e.k === "loot" ? e.l : e.k === "pari" ? (e.ok ? "bois" : "ouch") : HEAR[e.k]);
  const C = SCENES[st.world], y = e.y - 12;
  if (e.k === "hit") { say(e.x + (R() - 0.5) * 14, e.y - 12, e.w > 0 ? `${e.n} !` : e.n, e.w > 0 ? "#d8431f" : e.w < 0 ? "#8a8592" : e.b ? "#b8860b" : "", e.w > 0 ? (e.b ? 24 : 20) : e.w < 0 ? 13 : e.b ? 21 : 16, 0.65); const m = motion.get(e.id), big = (m?.r ?? 0) > 18; if (CALM) { if (m) m.flash = 0.5; } else strike(e, m, big);
    if (!e.s) spray(5, { x: e.x, y: e.y, v: 100, life: 0.35, size: 5, color: e.b ? "#ffd76a" : "#ffffff", shape: SHAPE.spark, drag: 4 }); else { const heavy = e.s === "hache", S = SUBS[e.s]; spray(heavy ? 12 : e.b ? 9 : 5, { x: e.x, y: e.y + 6, a: e.a, open: e.s === "lance" || e.s === "arbalete" ? 0.5 : 1.7, v: heavy ? 190 : 150, life: 0.38, size: 5, color: e.b ? ["#ffd76a", "#ffffff"] : ["#ffffff", S.glow], shape: SHAPE.spark, drag: 3.5 }); if (heavy) { spray(6, { x: e.x, y: e.y + 26, a: e.a, open: 2, v: 90, wy: -50, life: 0.6, size: 6, color: C.stone, shape: SHAPE.petal, g: 260, spin: 6 }); ring(e.x, e.y + 10, 30, "#ffffff", 0.25); if (!CALM) shake = Math.max(shake, 0.07); } } }
  else if (e.k === "ouch") { say(e.x, e.y - 26, `-${e.n}`, C.accent, 20); spray(12, { x: e.x, y: e.y + 10, v: 90, life: 0.6, size: 4.5, color: [C.accent, C.sky[1]], shape: SHAPE.petal, drag: 3, spin: 4 }); if (e.i === me) { hurt = Math.max(hurt, 0.6); if (!CALM) shake = 0.22; } }
  else if (e.k === "dash") { spray(16, { x: e.x, y, wide: 14, v: 40, life: 0.5, size: 6, color: ["#ffffff", ROBES[e.i].lining, C.dust], shape: SHAPE.petal, drag: 3, spin: 4 }); if (e.i === me) navigator.vibrate?.(8); }
  else if (e.k === "geste") { const S = SUBS[e.s]; ring(e.x, y - 4, 30, S.glow, 0.35); spray(9, { x: e.x, y: y - 6, v: 120, life: 0.4, size: 5, color: ["#ffffff", S.glow], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "tambour") { for (const q of [60, 120, 190]) ring(e.x, e.y - 10, q, C.accent, 0.4 + q / 400); }
  else if (e.k === "fente") { spray(12, { x: e.x, y: e.y, wide: 26, v: 90, wy: -30, life: 0.6, size: 6, color: [...C.stone, "#ffe2a0"], shape: SHAPE.petal, g: 240, spin: 6 }); if (!CALM) shake = Math.max(shake, 0.1); }
  else if (e.k === "ouvre") { spray(34, { x: e.x, y: e.y, wide: 50, v: 130, wy: -40, life: 1, size: 8, color: C.stone, shape: SHAPE.petal, g: 240, spin: 6 }); ring(e.x, e.y, 60, "#ffe2a0", 0.7); if (!CALM) shake = 0.3; note(st.phase === "fight" ? "Un passage ! Il attendra la fin du combat." : "Un passage ! Descends voir.", 2800); }
  else if (e.k === "tresor") {
    graines++; save("graines", graines); bilan.caches = (bilan.caches ?? 0) + 1; ring(e.x, y - 10, 70, "#ffd98a", 0.9); spray(30, { x: e.x, y: y - 12, wide: 30, v: 80, wy: -50, life: 1.3, size: 7, color: ["#ffd98a", "#fff3cf", "#e8b84e"], shape: SHAPE.petal, drag: 2, spin: 4 }); say(e.x, e.y - 62, "graine ancienne", "#b0700f", 21, 2); if (e.s === "ermite") learn_(25);
    const gift = e.s === "etabli" ? better() : ""; note(`Graine ancienne : un point de plus pour ton arbre. ${{ coffre: "Et le coffre est plein.", source: "La source te soigne et te rend plus solide pour cette partie.", ermite: "L'ermite t'apprend à mieux tenir ton arme.", etabli: gift ? `Et ton arme devient ${gift} dès la prochaine partie.` : "" }[e.s]}`, 5200);
  }
  else if (e.k === "adieu") { duels[e.ok ? "g" : "p"]++; save("rival", duels); bye = { x: e.x, y: e.y, t: 0, ok: e.ok }; ring(e.x, y, 60, "#ffffff", 0.7); note(e.ok ? `Tu as battu ${RIVAL}. Une branche reste au sol ; la prochaine fois, ce sera plus dur.` : `${RIVAL} a gagné ce duel et te laisse continuer.`, 4600); }
  else if (e.k === "jarre") { spray(12, { x: e.x, y: e.y - 6, v: 95, wy: -20, life: 0.6, size: 5, color: [C.body, C.bodyD, "#ffe2a0"], shape: SHAPE.petal, g: 240, spin: 6 }); noise(0.05, 2600, 0.25); }
  else if (e.k === "fleur") { ring(e.x, y, 58, "#f6b4c6", 0.4); spray(16, { x: e.x, y, v: 130, life: 0.6, size: 6, color: ["#f6b4c6", "#ffe3ea", "#ffe08a"], shape: SHAPE.petal, drag: 3, spin: 5 }); }
  else if (e.k === "decharge") { ring(e.x, y, e.r, "#eafff6", 0.35); spray(16, { x: e.x, y, v: 170, life: 0.3, size: 6, color: ["#ffffff", "#8fe0d0"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "rage") { ring(e.x, y, 90, C.accent, 0.7); if (!CALM) shake = 0.45; spray(30, { x: e.x, y, v: 150, life: 0.9, size: 7, color: [C.accent, "#ffd98a"], shape: SHAPE.petal, drag: 2, spin: 5 }); }
  else if (e.k === "souffle") { say(e.x, e.y - 58, "à bout de souffle !", "#b8860b", 20, 1.4); }
  else if (e.k === "don") { if (e.i === me) note(`Tu reçois : ${e.l.map((k) => (POWERS[k] ?? RONCE[k]).name).join(" et ")}.`, 3600); }
  else if (e.k === "fusion") { if (e.i === me) note(`Deux cartes s'unissent : ${FUSIONS[e.f].name}. ${FUSIONS[e.f].desc}`, 4200); }
  else if (e.k === "die") { // il se défait en sable et en étoffe, et une lueur s'élève
    bilan.tues[e.f] = (bilan.tues[e.f] ?? 0) + 1; if (e.i === me) learn_(e.r > 18 ? 12 : 1); const big = e.r > 18, kind = e.f.replace(/\d+$/, ""); fall(e, FOES[kind]?.type ?? WORLDS[st.world].type, decor.emit); spray(big ? 50 : 6, { x: e.x, y, wide: e.r * 1.6, v: big ? 150 : 60, wx: 22, wy: -14, life: big ? 1.8 : 1.1, size: big ? 6 : 4, color: C.burst, shape: SHAPE.petal, drag: 1.6, spin: 3, sway: 12 });
    spray(big ? 40 : 5, { x: e.x, y, wide: e.r * 2, v: 26, life: 0.9, size: big ? 22 : 13, color: C.dust, alpha: 0.5, drag: 1 });
    for (let i = 0; i < (big ? 14 : 2); i++) decor.emit({ x: e.x + (R() - 0.5) * e.r * 2, y, vy: -34 - R() * 30, life: 1.7, size: big ? 9 : 6, color: "#fff3cf", glow: 0.6, sway: 14, rot: R() * 6 });
    if (big && !CALM) shake = 0.5; ring(e.x, y, big ? 70 : 26, "#ffffff");
  }
  else if (e.k === "paye") { if (e.i === me && !st.defi) { seve -= e.v; save("seve", seve); } } // la sève dépensée ne fera pas pousser l'arbre
  else if (e.k === "score") { if (e.i === me) setTimeout(() => st?.players?.[me]?.rel?.length && tally_(st.players[me]), 60); }
  else if (e.k === "pari") { if (!e.ok) { hurt = 0.6; if (!CALM) shake = 0.3; } if (e.b === "b-os") say(e.x, e.y - 60, e.ok ? "gagné !" : "perdu…", e.ok ? "#b8860b" : C.accent, 22, 1.6); else if (e.b === "b-sang") hurt = 0.4; }
  else if (e.k === "sceau") { ring(e.x, y, 56, "#ffd98a", 0.35); spray(12, { x: e.x, y, v: 140, life: 0.4, size: 6, color: ["#ffd98a", "#ffffff"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "ancre") { ring(e.x, e.y, 60, C.mask, 0.35); for (let i = 0; i < 14; i++) { const a = R() * 6.28, d = 70 + R() * 60; decor.emit({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, vx: -Math.cos(a) * 170, vy: -Math.sin(a) * 170, life: 0.35, size: 6, color: C.mask, shape: SHAPE.petal }); } }
  else if (e.k === "renvoi") spray(6, { x: e.x, y, v: 90, life: 0.3, size: 5, color: "#ffffff", shape: SHAPE.spark });
  else if (e.k === "moisson") { say(e.x, e.y - 50, "+ vie", "#2f7d5b", 17); ring(e.x, y, 34, "#a8cb62", 0.5); }
  else if (e.k === "cross") { say(e.x, e.y - 30, "croisé !", "#b8860b", 16, 0.7); spray(8, { x: e.x, y, v: 80, life: 0.4, size: 6, color: "#ffd76a", shape: SHAPE.spark }); }
  else if (e.k === "wave") { if (e.n === e.of && st.room < st.rooms) spray(16, { x: W / 2, y: -10, wide: 70, v: 40, wy: 26, life: 1.6, size: 5, color: C.burst, shape: SHAPE.petal, spin: 3, sway: 18, drag: 1 }); } // la dernière : les racines de la porte se mettent à céder (voir gate)
  else if (e.k === "door") { ring(W / 2, 0, 70, "#ffffff", 0.9); spray(40, { x: W / 2, y: -14, wide: 80, v: 60, wy: -10, life: 1.4, size: 6, color: C.burst, shape: SHAPE.petal, spin: 3, sway: 16, drag: 1 }); if (!CALM) shake = 0.18; }
  else if (e.k === "slash") { slashes.push({ ...e, t: 0 }); for (let i = 0; i < 7; i++) { const a = e.a + e.w * (i / 3 - 1) * 0.8; decor.emit({ x: e.x + Math.cos(a) * e.r * 0.8, y: y + Math.sin(a) * e.r * 0.7, vx: -Math.sin(a) * 70, vy: Math.cos(a) * 70, life: 0.35, size: 4.5, color: i % 2 ? "#ffffff" : SUBS[e.s].glow, shape: SHAPE.spark }); } }
  else if (e.k === "boom") { ring(e.x, y, e.r, "#ffb066"); spray(26, { x: e.x, y, v: 130, life: 0.55, size: 11, color: ["#ff9d4d", "#ffd27d", "#ef6a3a"], drag: 3.5, glow: 0.3 }); if (!CALM) shake = Math.max(shake, 0.08); }
  else if (e.k === "bolt") { bolts.push({ l: e.l, t: 0 }); for (const [x, q] of e.l) spray(5, { x, y: q - 12, v: 90, life: 0.35, size: 5, color: ["#ffffff", "#8fb8ff"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "bloc") { say(e.x, e.y - 24, "bloqué", "", 14, 0.5); spray(5, { x: e.x, y, v: 100, life: 0.3, size: 5, color: ["#ffffff", C.stone[0]], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "brise") { say(e.x, e.y - 28, "brisé !", "#b8860b", 18, 0.8); spray(16, { x: e.x, y, v: 120, life: 0.7, size: 7, color: C.stone, shape: SHAPE.petal, drag: 2, g: 160, spin: 6 }); }
  else if (e.k === "soin") { say(e.x, e.y - 34, "+", "#2f7d5b", 20, 0.7); for (let i = 0; i < 7; i++) decor.emit({ x: e.fx + (e.x - e.fx) * i / 6, y: e.fy - 14 + (e.y - e.fy) * i / 6, vy: -16, life: 0.4 + i * 0.07, size: 5, color: "#8fdc9a", glow: 0.4 }); }
  else if (e.k === "eclat") { ring(e.x, y, 34, "#ffe9a8", 0.35); spray(12, { x: e.x, y, v: 130, life: 0.4, size: 7, color: ["#ffffff", "#ffd45e"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "gel") { ring(e.x, y, 78, "#d8f0ff", 0.4); spray(18, { x: e.x, y, v: 170, life: 0.5, size: 6, color: ["#ffffff", "#9fd4f2"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "evite") say(e.x, e.y - 40, "esquivé", "#2b9c94", 18, 0.7);
  else if (e.k === "ronces") { ring(e.x, y, 80, "#7fae4e", 0.35); spray(16, { x: e.x, y, v: 190, life: 0.35, size: 6, color: ["#5b8a3c", "#c6e6a0"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "eclats") { ring(e.x, y, 60, "#ea8d47", 0.3); spray(12, { x: e.x, y, v: 170, life: 0.4, size: 5, color: ["#ecc995", "#ea8d47"], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "spores") { ring(e.x, y, 78, "#c9e88a", 0.4); spray(20, { x: e.x, y, v: 110, life: 0.8, size: 5, color: ["#9ed65a", "#e8f29a"], shape: SHAPE.bubble, drag: 3 }); }
  else if (e.k === "souffle_") { ring(e.x, y, 85, "#ffffff", 0.35); spray(22, { x: e.x, y, v: 260, life: 0.4, size: 14, color: ["#ffffff", "#c9f0e6"], shape: SHAPE.streak, drag: 3 }); }
  else if (e.k === "braise") { ring(e.x, e.y, 24, "#ff8a3a", 0.35); spray(12, { x: e.x, y: e.y, wide: 20, v: 40, wy: -80, life: 0.55, size: 7, color: ["#ff6a2a", "#ffb04e", "#fff0b0"], glow: 0.6 }); }
  else if (e.k === "foudre") { bolts.push({ t: 0, l: [[e.x + 26, e.y - 190], [e.x - 8, e.y - 90], [e.x, e.y + 12]] }); ring(e.x, e.y, 28, "#ffffff", 0.35); spray(9, { x: e.x, y: e.y, v: 110, life: 0.35, size: 6, color: ["#ffffff", "#a8c8ff"], shape: SHAPE.spark, drag: 4 }); }
  else if (e.k === "terre") { ring(e.x, e.y, 30, C.sky[4], 0.4); spray(20, { x: e.x, y: e.y, v: 80, wy: -60, life: 0.6, size: 7, color: [C.sky[4], C.dust, C.bodyD], shape: SHAPE.petal, g: 220, spin: 5 }); }
  else if (e.k === "tele") { for (const [x, q] of [[e.x, e.y], [e.u, e.v]]) { ring(x, q - 12, 26, "#a5efe4"); spray(9, { x, y: q - 12, v: 60, life: 0.6, size: 6, color: ["#7fd6cb", "#eafff6"], glow: 0.4 }); } }
  else if (e.k === "flaque") spray(14, { x: e.x, y: e.y, v: 90, life: 0.45, size: 6, color: e.a ? ["#b9cf4a", "#f3ffa8"] : ["#2b4152", "#46657a"], drag: 3 });
  else if (e.k === "loot") {
    const c = { xp: "#dffcc0", seve: "#f5b13c", coeur: "#ef6a6a" }[e.l]; if (c) spray(e.l === "xp" ? 3 : 7, { x: e.x, y: e.y - 14, v: 46, wy: -20, life: 0.45, size: 4, color: c, glow: 0.6 });
    if (e.l === "seve" && st.defi) say(e.x, e.y - 34, `+${e.v}`, "#b0700f", 15, 0.7);
    else if (e.l === "seve") { seve += e.v; save("seve", seve); say(e.x, e.y - 34, `+${e.v}`, "#b0700f", 15, 0.7); levelUp(); if (!met.seve) { met.seve = 1; save("vus", met); note("De la sève : elle te fait monter de niveau, et pousser ton arbre", 4200); } }
    else if (e.l === "coeur") say(st.players[e.i].x, st.players[e.i].y - 50, "+ vie", "#c23a4a", 16, 0.8);
    else if (e.l === "bois") { const b = branch(e.b); raws.push(e.b); bilan.branches++; keep(); ring(e.x, e.y - 14, 46, TINT[b.rare], 0.8); spray(16 + b.rare * 8, { x: e.x, y: e.y - 14, v: 90, life: 0.9, size: 6, color: [TINT[b.rare], "#ffffff"], shape: SHAPE.petal, drag: 2, spin: 3 }); if (st.kind !== "cache" && st.kind !== "rival") note(`Branche ${RARITY[b.rare].toLowerCase()} : tu pourras la casser pour en faire une arme`, 3400); }
  }
  else if (e.k === "tas") spray(16, { x: e.x, y: e.y - 8, v: 80, wy: -30, life: 0.7, size: 6, color: ["#ead9b8", "#cdb58c"], shape: SHAPE.petal, g: 200, spin: 4 });
  else if (e.k === "rayon") { bolts.push({ ray: [e.x, e.y - 24, e.u, e.v - 12], t: 0 }); spray(14, { x: e.u, y: e.v - 12, v: 110, life: 0.4, size: 6, color: ["#fff1c0", C.accent], shape: SHAPE.spark, drag: 3 }); }
  else if (e.k === "mal") say(e.x, e.y - 52, { psn: "empoisonné", gel: "engourdi", rac: "enraciné" }[e.e], { psn: "#4b8a2a", gel: "#3f7fc0", rac: "#7a5a2c" }[e.e], 16, 1);
  else if (e.k === "up") { say(e.x, e.y - 46, "debout !", "#2f7d5b", 18, 1); ring(e.x, y, 50, "#ffffff", 0.8); spray(16, { x: e.x, y, v: 30, wy: -40, life: 1, size: 6, color: "#fff3cf", glow: 0.5 }); }
  else if (e.k === "pet") {
    const m = motion.get(`p${e.i}`); if (m) { m.act = 0; m.tx = e.x; m.ty = e.y; }
    const c = { soin: "#69b873", glace: "#7fb6ee", feu: "#ef8a45", bouclier: "#e0ab35", esquive: "#a583d6" }[e.p] ?? "#ffffff", wide = e.p === "aboie" || e.p === "souffle";
    ring(e.x, wide ? e.y : y, wide ? 92 : 26, c === "#ffffff" ? "#ffffff" : c); spray(wide ? 18 : 8, { x: e.x, y, v: wide ? 150 : 50, life: 0.6, size: 4.5, color: [c, "#ffffff"], shape: e.p === "feu" ? SHAPE.soft : SHAPE.petal, drag: 2.5, wy: e.p === "soin" || e.p === "feu" ? -40 : 0 });
    if (e.p === "soin") say(e.x, e.y - 48, "+3", "#2f7d5b", 17); else if (e.p === "bouclier" || e.p === "esquive") say(e.x, e.y - 52, e.p === "bouclier" ? "bloqué !" : "raté !", "", 17);
  }
}

// ---------- vue ----------
let dpr = 1, glScale = 1, view = [0, 0, 1], camX = 0;
/** Points par pixel du calque des personnages : tous dans les menus et en gros plan, 2 en combat (à 3, l'écran entier coûte plus du double pour une différence invisible). */
const fine = () => Math.min(st && !bare && !dive ? (glScale > 0.6 ? 2 : 1.5) : 3, devicePixelRatio || 1);
function size() { dpr = fine(); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); decor.resize(innerWidth, innerHeight, Math.min(1, dpr) * glScale); }
addEventListener("resize", size); size();
let base = null; // le cadrage normal ; la plongée sur une branche part de là et y revient
function place(v, dt) {
  if (!v) { // menu : le héros tient entre le titre et les réglages, ou seul au-dessus de son fagot
    const own = !$("tas").hidden; if (own || !$("menu").hidden) {
      const y0 = own ? 14 : document.querySelector("h1").getBoundingClientRect().bottom, y1 = (own ? $("tasbas") : $("feuille")).getBoundingClientRect().top + (own ? 2 : 6), s = Math.max(0.9, Math.min(own ? 3.4 : 3.6, innerWidth / (own ? 120 : 118), (y1 - y0) / 96)), goal = [innerWidth / 2 - 162 * s, y1 - 84 * s, s];
      base = base?.menu ? base.map((q, i) => q + (goal[i] - q) * (CALM ? 1 : soft(9, dt))) : goal; base.menu = true;
    } else if (!$("entete").hidden) { const s = innerHeight < 700 ? 0.86 : 0.95, goal = [innerWidth - 92 - 162 * s, $("entete").offsetHeight + 5 - 84 * s, s]; base = base?.menu ? base.map((q, i) => q + (goal[i] - q) * (CALM ? 1 : soft(9, dt))) : goal; base.menu = true; } // sur les pages, il attend en haut, posé sur le bord
  } else {
    const top = 92, s = Math.min(innerWidth / (W + 12), (innerHeight - top - 22) / (H + 24)); // le plateau tient toujours en entier
    camX += ((W / 2 - v.players[me].x) * 0.05 - camX) * (1 - Math.exp(-3 * dt)); // la vue suit un peu le héros
    const q = CALM ? 0 : shake * 12;
    base = [(innerWidth - W * s) / 2 + camX + (R() - 0.5) * q, top + 6 * s + Math.max(0, (innerHeight - top - 22 - (H + 24) * s) * 0.55) + (R() - 0.5) * q, s];
  }
  view = [...(base ?? view)];
  dive = CALM ? (bare ? 1 : 0) : Math.max(0, Math.min(1, dive + (bare ? dt : -dt) / 0.8)); if (bare) aim = { x: bare.x, y: bare.y, span: bare.span }; else if (!dive) aim = null;
  if (aim) { // tout droit vers la branche
    const low = $("taille").hidden ? innerHeight * 0.66 : $("tabas").getBoundingClientRect().top + 30, k = dive * dive * (3 - 2 * dive), full = Math.min((innerWidth * 0.78) / aim.span[0], (low - 90) / aim.span[1], 15), s = view[2] * (full / view[2]) ** k, X = view[0] + aim.x * view[2], Y = view[1] + aim.y * view[2];
    view = [X + (innerWidth / 2 - X) * k - aim.x * s, Y + ((low + 60) / 2 - Y) * k - aim.y * s, s];
  }
}

// ---------- mouvement affiché ----------
/** Pour chaque joueur (p0, p1) et chaque monstre : vitesse, sens, vent dans la cape, feuilles, traînée. */
const motion = new Map();
const soft = (r, dt) => 1 - Math.exp(-r * dt);
function moveFoe(f, dt) {
  let m = motion.get(f.id); if (!m) motion.set(f.id, (m = { x: f.x, y: f.y, vx: 0, vy: 0, dir: 1, age: 0, trail: Array.from({ length: 13 }, (_, i) => ({ x: f.x - i * 5, y: f.y - i * 3 })) }));
  m.seen = clock; if (dt <= 0) return m;
  m.vx += ((f.x - m.x) / dt - m.vx) * soft(8, dt); m.vy += ((f.y - m.y) / dt - m.vy) * soft(8, dt); m.x = f.x; m.y = f.y; m.r = f.r; settle(m, dt); if (m.act !== f.act) { m.act = f.act; m.act0 = f.actT; }
  if (Math.abs(m.vx) > 6) m.dir = m.vx < 0 ? -1 : 1;
  if (f.born <= 0) m.age += dt;
  m.trail[0] = { x: f.x, y: f.y };
  for (let i = 1; i < m.trail.length; i++) { const a = m.trail[i - 1], b = m.trail[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, l = 15; if (d > l) { b.x = a.x + ((b.x - a.x) / d) * l; b.y = a.y + ((b.y - a.y) / d) * l; } }
  return m;
}
function movePlayer(p, dt, C) {
  const key = `p${p.i}`; let m = motion.get(key);
  if (!m || Math.hypot(m.x - p.x, m.y - p.y) > 90) motion.set(key, (m = { x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, walk: 0, ph: 0, sx: 0, sy: 0, px: p.x - 22, py: p.y + 6, flip: false, act: 9, tx: 0, ty: 0, hop: 0, far: 0, foot: 0, leaves: Array(leafCount(p.i === me ? tree : p.arbre ?? 0)).fill(1) }));
  m.seen = clock; if (dt <= 0) return m;
  m.vx += ((p.x - m.x) / dt - m.vx) * soft(14, dt); m.vy += ((p.y - m.y) / dt - m.vy) * soft(14, dt); m.x = p.x; m.y = p.y;
  m.walk += ((p.mv ? 1 : 0) - m.walk) * soft(16, dt); m.ph += dt * 13 * m.walk;
  m.sx += (-m.vx * 0.09 + Math.sin(clock * 1.3) * 1.2 + 1 - m.sx) * soft(6, dt); m.sy += (Math.max(-5, Math.min(3, -m.vy * 0.05)) - m.sy) * soft(6, dt);
  m.a += Math.atan2(Math.sin(p.a - m.a), Math.cos(p.a - m.a)) * soft(p.since < 0.2 || p.aim ? 30 : 14, dt); // se tourne sans à-coup
  // compagnon
  const c = Math.cos(m.a), s = Math.sin(m.a), side = (m.side = c > 0.35 ? -1 : c < -0.35 ? 1 : m.side ?? -1), gx = p.x + side * 23, gy = p.y + 5 - s * 5, ox = m.px;
  m.far = Math.hypot(gx - m.px, gy - m.py); if (m.far > 3) { m.px += (gx - m.px) * soft(5, dt); m.py += (gy - m.py) * soft(5, dt); }
  if (Math.abs(m.px - ox) > 0.25) m.flip = m.px < ox;
  { const d = m.py - p.y; m.front = d > 1 ? true : d < -9 ? false : m.front ?? true; } // devant ou derrière le héros : il faut un vrai écart pour changer
  m.hop += dt * (m.far > 6 ? 13 : 3); m.act += dt;
  // arbre de vie : une feuille tombe à chaque part de vie perdue, et repousse avec elle
  const all = leafCount(p.i === me ? tree : p.arbre ?? 0), left = Math.ceil(Math.max(0, p.hp / p.max) * all); while (m.leaves.length < all) m.leaves.push(0); m.leaves.length = all;
  m.leaves.forEach((q, i) => {
    const goal = i < left ? 1 : 0; m.leaves[i] = q + (goal - q) * soft(goal ? 5 : 22, dt);
    if (!goal && q > 0.5 && m.leaves[i] <= 0.5) spray(2, { x: p.x - c * 14, y: p.y - 44, wide: 20, v: 45, wx: 26, wy: -22, life: 1.9, size: 6, color: leafOf(p.voies) ?? ROBES[p.i % 2].leaf, shape: SHAPE.petal, drag: 1.4, g: 34, spin: 3, sway: 22 });
  });
  // traces de pas et poussière
  const foot = Math.floor(m.ph / Math.PI);
  if (foot !== m.foot && m.walk > 0.5) {
    m.foot = foot; const q = foot % 2 ? 4 : -4, fx = p.x - s * q, fy = p.y + 9 + c * q * 0.5;
    decor.emit({ x: fx, y: fy, life: 4.5, size: 4.2, color: C.sky[5], alpha: 0.42, shape: SHAPE.petal, rot: m.a, under: true });
    spray(3, { x: fx, y: fy, v: 16, wx: -m.vx * 0.16, wy: -9, life: 0.6, size: 7, color: C.dust, alpha: 0.6, drag: 1.5 });
  }
  return m;
}

// ---------- dessin ----------
const words = new Map(); // chaque mot affiché en combat, dessiné une fois puis recopié
function text(s, x, y, z, c, line, z0 = z) { // z0 : sa taille de base ; z : celle du moment
  const q = Math.min(4, Math.ceil(view[2] * dpr * 2) / 2) * 1.15, key = `${s}|${z0}|${c}|${line}|${q}`; let w = words.get(key);
  if (!w) {
    const e = document.createElement("canvas"), o = e.getContext("2d"), font = `800 ${z0 * 1.12}px Alegreya, serif`; o.font = font; w = { e, w: o.measureText(s).width + 8, h: z0 * 1.7 + 6 }; e.width = Math.ceil(w.w * q); e.height = Math.ceil(w.h * q);
    o.scale(q, q); written(o, s, w.w / 2, z0 * 1.2 + 3, z0, c, line); if (words.size > 150) words.clear(); words.set(key, w);
  }
  const k = z / z0; g.drawImage(w.e, x - (w.w / 2) * k, y - (z0 * 1.2 + 3) * k, w.w * k, w.h * k);
}
function written(g, s, x, y, z, c, line) { g.font = `800 ${z * 1.12}px Alegreya, serif`; g.textAlign = "center"; g.lineWidth = 3.4; g.strokeStyle = line; g.lineJoin = "round"; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
/** Le geste du bras, selon le temps depuis la dernière attaque ou avant la prochaine. */
function gesture(p) {
  if (p.since < 0.24) return { arm: "hit", k: p.since / 0.24 };
  if (p.aim && p.cd < 0.24) return { arm: "wind", k: 1 - p.cd / 0.24 };
  return { arm: null, k: 0 };
}
/** Finesse du dessin des personnages : pleine en gros plan, comptée en combat. */
const pace = (n) => 1 / (glScale > 0.6 ? n : 30); // au plus n dessins par seconde ; le déplacement, lui, suit l'écran
const sharp = () => Math.min(view[2] * dpr, st ? 2.6 : 7);
function drawPet(p, m, t, C) {
  if (!p.pet) return;
  const jump = m.act < 0.4 ? Math.sin((m.act / 0.4) * Math.PI) : 0, x = m.px + (m.tx - m.px) * jump * 0.8, y = m.py + (m.ty - m.py) * jump * 0.8, run = m.far > 6 ? 1 : 0; // il bondit pour agir
  g.save(); if (p.off) g.globalAlpha = 0.35;
  lit(g, C, x, y + 9, 34, sharp(), glScale > 0.5, (g) => { g.translate(x, y + 9 - jump * 12); g.scale((jump ? m.tx < m.px : m.flip) ? -0.95 : 0.95, 0.95); drawAnimal(g, p.pet, p.color, { t: t + p.i, run: jump ? 1 : run, ph: m.hop }); }, `a${p.i}`, clock, pace(30));
  g.restore();
  if (p.pet === "turtle" && p.petCd <= 0 && !p.down && st) { g.save(); g.globalAlpha = 0.55 + 0.2 * Math.sin(t * 4); g.lineWidth = 1.8; g.strokeStyle = "#ffffff"; g.stroke(ell(p.x, p.y - 16, 21, 31)); g.restore(); } // bouclier prêt
}
function drawPlayer(p, v, m, C) {
  const mates = v.players.length > 1, won = v.phase === "won";
  if (p.off) g.globalAlpha = 0.35; else if (p.inv > 0 && !p.hurt && v.phase === "fight" && Math.floor(v.t * 14) % 2) g.globalAlpha = 0.6;
  g.save(); if (mates && p.i !== me) { g.strokeStyle = "#ffffff"; g.lineWidth = 1.6; g.stroke(ell(p.x, p.y + 10, 17, 6)); }
  const fall = p.down ? Math.min(1, p.downT / 0.35) ** 2 : p.up < 0.45 ? 1 - p.up / 0.45 : 0;
  lit(g, C, p.x, p.y + 10, 80, sharp(), glScale > 0.5, (g) => { g.translate(p.x, p.y + 10); drawHero(g, { a: m.a, t: v.t + p.i * 0.7, walk: p.down ? 0 : m.walk, ph: m.ph, sx: m.sx, sy: m.sy, stick: p.stick, robe: p.i, leaf: leafOf(p.voies), level: p.i === me && !v.defi ? tree : p.arbre ?? 0, leaves: m.leaves, ...(p.down ? {} : gesture(p)), hurt: p.hurt > 0 ? p.hurt / 0.3 : 0, fall, win: won }); }, `p${p.i}`, clock, pace(60));
  g.restore();
  g.globalAlpha = 1;
  if (!p.down && p.rac > 0) for (const q of [-9, 0, 9]) { const d = `M${p.x + q} ${p.y + 15}Q${p.x + q - 7} ${p.y + 3} ${p.x + q * 0.4} ${p.y - 1 - Math.abs(q) * 0.4}`; stroke(g, d, C.ink, 4.4); stroke(g, d, "#6f8f62", 2.6); } // racines
  if (!p.down && p.gel > 0) { g.globalAlpha = Math.min(0.8, p.gel); for (const q of [-13, -5, 5, 13]) shape(g, `M${p.x + q - 3} ${p.y + 13}L${p.x + q} ${p.y + 2 - (q % 2 ? 4 : 0)}L${p.x + q + 3} ${p.y + 13}Z`, "#d6efff", 1); g.globalAlpha = 1; } // givre
  if (!p.down && p.psn > 0 && R() < 0.12) decor.emit({ x: p.x + (R() - 0.5) * 20, y: p.y - 10 - R() * 24, vy: -24, life: 0.8, size: 4, color: "#86c44f", alpha: 0.9, shape: SHAPE.bubble }); // poison
  if (p.down && p.rev > 0) { g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.arc(p.x, p.y, 28, -1.57, -1.57 + p.rev * 6.28); g.stroke(); }
  else if (p.down && v.phase === "fight" && mates) text("reste à côté", p.x, p.y - 26, 14, C.ink, C.sky[1]);
  if (st && !won && !p.down) bar(p.x, p.y + 18, 34, p.hp / p.max, p.i === me ? "#4f9d6b" : "#d99a2b", C);
}
function bar(x, y, w, k, c, C) { g.fillStyle = C.sky[1]; g.globalAlpha = 0.85; g.beginPath(); g.roundRect(x - w / 2 - 1, y - 1, w + 2, 6, 3); g.fill(); g.globalAlpha = 1; g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y, w * Math.max(0.03, Math.min(1, k)), 4, 2); g.fill(); }

function drawShot(s, C, dt) {
  const a = Math.atan2(s.vy, s.vx), foe = s.by < 0, c = foe ? DANGER : s.boost ? "#d99a1c" : SUBS[s.k].tint, y = s.y - 13;
  g.save(); g.fillStyle = C.sky[5]; g.globalAlpha = 0.35; g.fill(ell(s.x - 3, s.y + 5, s.r + 1, (s.r + 1) * 0.45)); g.globalAlpha = 1; g.translate(s.x, y); g.rotate(a);
  const glow = (r) => { g.globalAlpha = 0.35; g.fillStyle = c; g.fill(ell(0, 0, r, r)); g.globalAlpha = 1; };
  if (foe) { g.fillStyle = "#fff3e0"; g.globalAlpha = 0.9; g.fill(ell(0, 0, s.r + 6.5, s.r + 6.5)); g.fillStyle = DANGER; g.fill(ell(0, 0, s.r + 4.5, s.r + 4.5)); g.globalAlpha = 1; } // tout ce qui blesse porte la même couleur
  if (s.leaf) { g.rotate(Math.sin(clock * 20 + s.id) * 0.5); shape(g, "M-9 0Q-2 -6 10 0Q-2 6 -9 0Z", "#8fbf5c", 1.1); stroke(g, "M-8 0H7", "#e4f2c0", 1); }
  else if (s.k === "epee") { glow(16); shape(g, "M12 0Q8 -17 -8 -21Q3 -9 3 0Q3 9 -8 21Q8 17 12 0Z", "#ffffff", 0); stroke(g, "M12 0Q8 -17 -8 -21Q3 -9 3 0Q3 9 -8 21Q8 17 12 0Z", c, 1.6); }
  else if (s.k === "lance") { shape(g, "M-30 -1.600H10V1.600H-30Z", "#8a6248", 0.9); shape(g, "M8 -5L26 0L8 5L12 0Z", "#ffffff", 0); stroke(g, "M8 -5L26 0L8 5L12 0ZM-34 -4L-10 -3M-38 4L-12 3", c, 1.4); }
  else if (s.k === "arc" || s.k === "arbalete") { const z = (s.k === "arc" ? 1 : 1.45) * (s.r > 8 || s.boom ? 1.5 : 1); if (z > 1.45) glow(12); g.scale(z, z); stroke(g, "M-16 0H9", c, 4.4); stroke(g, "M-14 0H9", "#ffffff", 1.8); shape(g, "M14 0L5 -4.6L7 0L5 4.6Z", "#ffffff", 0); stroke(g, "M14 0L5 -4.6L7 0L5 4.6Z", c, 1.3); }
  else if (s.k === "fronde") { glow(9); g.rotate(clock * 12); shape(g, "M-5 -2L-1 -5L4 -3L5 2L0 5L-4 3Z", "#e9d8b0", 1.3); }
  else if (s.k === "baguette") { glow(9); g.rotate(clock * 5); shape(g, "M8 0L2 2L0 8L-2 2L-8 0L-2 -2L0 -8L2 -2Z", "#ffffff", 0); stroke(g, "M8 0L2 2L0 8L-2 2L-8 0L-2 -2L0 -8L2 -2Z", c, 1.3); }
  else if (s.k === "sceptre") { g.globalAlpha = 0.35; g.fillStyle = c; g.fill(ell(0, 0, 15, 15)); g.globalAlpha = 1; g.rotate(clock * 9); let d = ""; for (let i = 0; i <= 10; i++) { const r = i % 2 ? 4.4 : 11; d += `${i ? "L" : "M"}${(Math.cos((i * Math.PI) / 5) * r).toFixed(1)} ${(Math.sin((i * Math.PI) / 5) * r).toFixed(1)}`; } shape(g, d, "#ffffff", 0); stroke(g, d, c, 1.7); }
  else if (s.k === "acide") { glow(11); shape(g, "M10 0Q4 -10 -6 -7L-14 -3L-9 0L-15 4L-6 7Q4 10 10 0Z", "#b9cf4a", 1.2); g.fillStyle = "#f3ffa8"; g.fill(ell(3, -3, 2.6, 1.8)); }
  else if (s.k === "encre") { shape(g, "M10 0Q4 -10 -6 -7L-14 -3L-9 0L-15 4L-6 7Q4 10 10 0Z", "#2b4152", 1.2); g.fillStyle = "#7f9fb2"; g.fill(ell(3, -3, 2.4, 1.6)); }
  else if (s.k === "givre") { g.globalAlpha = 0.4; g.fillStyle = "#8fd0ff"; g.fill(ell(0, 0, 12, 12)); g.globalAlpha = 1; shape(g, "M13 0L0 -5L-11 0L0 5Z", "#e6f5ff", 1.2); stroke(g, "M-8 0H9", "#6fa9e0", 1.2); }
  else shape(g, "M7 0Q0 -7 -7 0Q0 7 7 0Z", "#fff3e0", 1.1);
  g.restore();
  if (R() < dt * 40) decor.emit({ x: s.x - Math.cos(a) * 9, y: y - Math.sin(a) * 9, vx: -s.vx * 0.05 + (R() - 0.5) * 16, vy: -s.vy * 0.05 + (R() - 0.5) * 16, life: 0.45, size: s.r > 6 ? 6 : 4, color: R() < 0.5 ? "#ffffff" : c, alpha: 0.8, shape: foe ? SHAPE.soft : SHAPE.spark });
}
/** Ce qui est par terre : graines de lumière (XP), gouttes de sève, baies de vie, et branches sous un rai de lumière de la couleur de leur rareté. */
function drawLoot(l, C) {
  const h = 5 + Math.abs(Math.sin(l.t * 3 + l.id)) * 3 + (l.t < 0.35 ? Math.sin((l.t / 0.35) * Math.PI) * 14 : 0), x = l.x, y = l.y - h, big = l.k === "bois"; g.save();
  g.globalAlpha = 0.3; g.fillStyle = C.sky[5]; g.fill(ell(x - 2, l.y + 3, big ? 13 : 4.5, big ? 4 : 1.8)); g.globalAlpha = 1;
  if (big) {
    const b = branch(l.b), c = TINT[b.rare], k = Math.min(1, l.t * 2), tall = 70 + b.rare * 22, f = g.createLinearGradient(0, l.y - tall, 0, l.y + 4); f.addColorStop(0, `${c}00`); f.addColorStop(1, `${c}cc`); g.fillStyle = f; g.globalAlpha = k * (0.75 + 0.2 * Math.sin(l.t * 4)); g.beginPath(); g.moveTo(x - 7, l.y - tall); g.lineTo(x + 7, l.y - tall); g.lineTo(x + 15, l.y + 3); g.lineTo(x - 15, l.y + 3); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke(ell(x, l.y + 3, 16, 5.5)); g.globalAlpha = 1;
    g.translate(x, y - 4); g.rotate(-0.8 + Math.sin(l.t * 2) * 0.08); const [x0, y0, x1, y1] = (b.raw ?? b).box, z = Math.min(1, 34 / Math.hypot(x1 - x0, y1 - y0)); g.scale(z, z); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); drawStick(g, l.b, 0, 0, true);
  } else if (l.k === "xp") { g.fillStyle = "#e9ffb8"; g.globalAlpha = 0.45; g.fill(ell(x, y, 6.5, 6.5)); g.globalAlpha = 1; g.translate(x, y); g.rotate(l.t * 2 + l.id); shape(g, "M0 -5L1.500 -1.500L5 0L1.500 1.500L0 5L-1.500 1.500L-5 0L-1.500 -1.500Z", "#8fcf4a", 1.2); g.fillStyle = "#fbffe6"; g.fill(ell(0, 0, 1.6, 1.6)); }
  else if (l.k === "seve") { shape(g, `M${x} ${y - 6.5}Q${x + 1.5} ${y - 2.5} ${x + 4} ${y + 0.5}A4.200 4.200 0 1 1 ${x - 4} ${y + 0.5}Q${x - 1.5} ${y - 2.5} ${x} ${y - 6.5}Z`, "#f0a42c", 1.3); g.fillStyle = "#fff0bf"; g.fill(ell(x - 1.6, y + 1.2, 1, 1.7)); }
  else { shape(g, `M${x} ${y + 5}C${x - 9} ${y - 1} ${x - 5} ${y - 7} ${x} ${y - 3}C${x + 5} ${y - 7} ${x + 9} ${y - 1} ${x} ${y + 5}Z`, "#e5505c", 1.3); g.fillStyle = "#ffd3cf"; g.fill(ell(x - 2.4, y - 1.8, 1.2, 1)); }
  g.restore();
}
/** Chaque monstre laisse un peu de lui derrière. */
function foeAir(f, m, C, dt) {
  if (f.born > 0) { if (R() < dt * 26) spray(1, { x: f.x, y: f.y + 4, wide: f.r * 1.6, v: 8, wy: -34, life: 0.7, size: 9, color: C.dust, alpha: 0.7 }); return; }
  const fast = Math.hypot(m.vx, m.vy);
  if (fast > 20 && R() < dt * (f.act === "charge" ? 70 : 5)) spray(1, { x: f.x - m.vx * 0.05, y: f.y + 6, wide: f.r, v: 14, wy: -10, life: 0.8, size: f.act === "charge" ? 20 : 8, color: C.dust, alpha: 0.6 });
  if (f.burn > 0 && R() < dt * 22) decor.emit({ x: f.x + (R() - 0.5) * f.r, y: f.y - 8 - R() * 12, vy: -42, life: 0.5, size: 7, end: 1, color: R() < 0.5 ? "#ff9d4d" : "#ffd27d", glow: 0.3 });
  if (f.vite > st.t && R() < dt * 16) decor.emit({ x: f.x + (R() - 0.5) * f.r * 2, y: f.y + 4, vy: -52, life: 0.45, size: 5, color: C.accent, shape: SHAPE.spark, glow: 0.4 });
  if (f.slow > 0 && R() < dt * 9) decor.emit({ x: f.x + (R() - 0.5) * f.r * 2, y: f.y - R() * 20, vy: 12, life: 0.6, size: 4, color: "#e8f4ff", shape: SHAPE.spark });
  if (f.k === "fantome" && R() < dt * 5) decor.emit({ x: f.x, y: f.y - 8, life: 0.9, size: 3.4, color: C.mask, alpha: 0.7, shape: SHAPE.petal, rot: R() * 6, sway: 10 });
  if (f.act === "souffle" && R() < dt * 14) { const a = R() * 6.28; decor.emit({ x: f.x + Math.cos(a) * f.r, y: f.y - f.r - 22 + Math.sin(a) * 6, vx: -Math.sin(a) * 26, vy: -6, life: 0.8, size: 5, color: "#ffe08a", shape: SHAPE.spark, glow: 0.3 }); } // il voit des étoiles
  if (f.act === "gonfle" && R() < dt * 60) { const a = R() * 6.28, d = 50 + R() * 20; decor.emit({ x: f.x + Math.cos(a) * d, y: f.y - 14 + Math.sin(a) * d, vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90, life: 0.5, size: 5, color: C.accent, alpha: 0.8 }); } // il aspire la lumière
}
let place_ = 0, litter = [], room = -1, noting = 0, scroll = 0, gate = 0, tail = 0, prev = { walls: [], zones: [] }, now_ = prev; // scroll : la vue glisse d'une salle à l'autre ; prev : la salle quittée
const met = load("vus", {}); let learn = 0;
function draw(v, dt) {
  clock += dt; shake = Math.max(0, shake - dt); hurt = Math.max(0, hurt - dt * 1.8); veil = Math.max(0, veil - dt * 1.7);
  const k = v ? v.world : world, C = SCENES[k], t = v ? v.t : clock;
  if (v && room !== v.room) {
    for (const key of motion.keys()) if (typeof key === "number") motion.delete(key);
    if (v.room === room + 1 && v.room > 1 && v.world === place_) { // on passe la porte : tout ce qui est affiché garde sa place, le repère monte d'une salle
      const down = (l) => l.map((o) => ({ ...o, y: o.y + NEXT })); prev = { walls: down(now_.walls), zones: down(now_.zones) }; scroll += NEXT; tail = 1; gate = 0;
      for (const p of decor.parts) p.y += NEXT; scrollFx(NEXT); for (const o of texts) o.y += NEXT; for (const m of motion.values()) { m.y += NEXT; m.py += NEXT; m.ty += NEXT; }
    } else { scrollFx(null); veil = 1; scroll = tail = gate = 0; if (v.room > 1) { dress(v.world); decor.parts.length = 0; if (Number.isInteger(v.room) && v.world !== place_) announce(WORLDS[v.world].name, `Palier ${v.room}`); } }
    room = v.room; place_ = v.world; bye = null; if (v.boss) announce(WORLDS[v.world][v.boss]); else if (v.kind) announce(...{ repos: ["Sanctuaire", "Approche-toi de l'arbre"], marchand: ["Le marchand", "Approche-toi de lui"], pari: ["La table des paris", "Approche-toi si tu oses"], elite: ["Combat rude", "Une belle branche au bout"], cache: ["Salle cachée", ""], rival: [RIVAL, duels.g + duels.p ? `Duel numéro ${duels.g + duels.p + 1}` : "Un autre voyageur te défie"] }[v.kind]); if (v.room > 1) report();
    { const q = (n) => { const a = Math.sin(n * 12.9898 + v.room * 78.233 + v.level * 3.7) * 43758.5; return a - Math.floor(a); }; litter = Array.from({ length: 13 }, (_, i) => ({ x: 14 + q(i + 1) * 292, y: 20 + q(i + 50) * 530, n: i * 7 + v.room })).filter((o) => !blocked(v, o.x, o.y, 18)); }
  }
  if (!v) { room = -1; scroll = tail = gate = 0; } else now_ = { walls: v.walls, zones: v.zones };
  { const goal = v?.phase === "exit" ? Math.min(0, (v.players[me].y - 70) * 0.55) : 0, d = goal - scroll; scroll += Math.abs(d) > 200 ? Math.sign(d) * Math.min(Math.abs(d), 620 * dt) : d * soft(4.2, dt); if (Math.abs(d) < 0.3) scroll = goal; } // file, puis se pose
  gate += ((v?.phase === "exit" ? 1 : v?.phase === "fight" && v.waves < 1 ? 0.17 + 0.05 * Math.sin(clock * 6) : 0) - gate) * soft(3.2, dt); if (v?.phase !== "enter" && scroll < 30) tail = Math.max(0, tail - dt * 1.4);
  const past = scroll > 1; if (!past && prev.walls.length + prev.zones.length) prev = { walls: [], zones: [] };
  place(v, dt); view[1] -= scroll * view[2]; if (dive < 0.3) C.ambient(decor.emit, CALM ? dt * 0.3 : dt * lively); else if (dive < 0.95) for (const p of decor.parts) p.life = 0; // de si près, la poussière ferait des taches
  decor.step(dt);
  const walls = v ? [...v.walls, ...prev.walls] : [], zones = v ? [...v.zones, ...prev.zones] : [], gey = geyserOn(t);
  if (k === 1) for (const z of zones) if (gey ? R() < dt * 45 : t % 3 > 1.4 && R() < dt * 14) spray(1, { x: z.x, y: z.y, wide: z.r * 1.3, v: 10, wy: gey ? -130 : -26, life: 0.7, size: gey ? 6 : 3, color: "#ffffff", alpha: 0.9, shape: SHAPE.bubble, rot: 0 });
  if (k === 7) for (const z of zones) if (gey ? R() < dt * 45 : t % 3 > 1.4 && R() < dt * 14) spray(1, { x: z.x, y: z.y, wide: z.r * 1.3, v: 10, wy: gey ? -140 : -30, life: 0.7, size: gey ? 9 : 4, color: R() < 0.5 ? "#ff7a2e" : "#ffcf6a", alpha: 0.95, glow: 0.8 });
  if (k === 3 || k === 4 || k === 9) for (const z of zones) if (R() < dt * 6) spray(1, { x: z.x, y: z.y, wide: z.r * 1.5, v: 5, wy: -24, life: 1.6, size: 5, color: "#ffe2a0", glow: 0.5 });
  if (dpr !== fine()) size();
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const [ox, oy, S] = view; g.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr);
  const all = [];
  if (v) {
    if (!decor.ok) { g.fillStyle = C.sky[3]; g.fillRect(0, 0, W, H); }
    if (v.room < v.rooms) all.push([4, () => drawGate(g, C, k, gate, clock)]);
    if (gate > 0.4 && v.phase === "exit") { // par ici
      for (let i = 0; i < 3; i++) { g.globalAlpha = (0.25 + 0.75 * Math.max(0, Math.sin(clock * 5 - i * 0.9))) * gate; stroke(g, `M${W / 2 - 11} ${70 - i * 17}L${W / 2} ${61 - i * 17}L${W / 2 + 11} ${70 - i * 17}`, C.sky[2], 4); } g.globalAlpha = 1;
      if (v.players[me].y < -20 && v.players.length > 1) all.push([999, () => text("Ton ami arrive…", W / 2, 40, 16, C.ink, C.sky[1])]);
    }
    if (!past) for (const o of litter) all.push([-300, () => drawLitter(g, C, k, o.x, o.y, o.n)]);
    if (v.trou) all.push([-200, () => drawHole(g, C, v.trou, clock)]);
    if (v.autel) all.push([v.autel.y + 6, () => (v.kind === "cache" ? drawFind : drawAltar)(g, C, v.autel, clock)]);
    for (const o of v.fires) all.push([o.y + 4, () => drawFire(g, o, clock)]); for (const o of v.pots) all.push([o.y + 6, () => drawPot(g, C, o, clock)]);
    for (const m of v.marks) zone(g, m.x, m.y - 1, m.r, 1 - m.t / (m.T || 0.95));
    for (const l of v.loot) all.push([l.go ? 900 : l.y, () => drawLoot(l, C)]);
    for (const w of walls) all.push([w.y + w.h, () => { drawBlock(g, w, C, k, clock); if (w.fente) drawCrack(g, w, clock); }]);
    if (!met.fente && v.phase === "fight" && !noting && (met.pas ?? 0) > 2 && v.walls.some((w) => w.fente)) { met.fente = 1; save("vus", met); noting = 4; note("Une pierre fendue : frappe dessus, ou fonce dedans", 3800); }
    for (const f of v.foes) if (f.k === "jumeau" && f.born <= 0) { const o = v.foes.find((q) => q.id === f.tw); if (!o || o.born > 0 || f.id > o.id && f.act !== "tas" && o.act !== "tas") continue; const down = f.act === "tas", q = down ? Math.max(0, f.actT) / 4 : 1, x = (f.x + o.x) / 2, y_ = (f.y + o.y) / 2 + 10; if (o.act === "tas") continue; all.push([Math.min(f.y, o.y), () => { g.globalAlpha = down ? 0.55 + 0.35 * Math.sin(clock * 14) : 0.6; stroke(g, `M${f.x} ${f.y - 14}Q${x} ${y_} ${o.x} ${o.y - 14}`, C.accent, down ? 2.6 : 1.5); g.globalAlpha = 1; if (down) { g.lineWidth = 3.4; g.strokeStyle = C.accent; g.beginPath(); g.ellipse(f.x, f.y + 4, 20, 20 * FLAT, 0, -1.57, -1.57 + 6.28 * q); g.stroke(); } }]); } // le fil qui les relie ; à terre, le temps qu'il reste
    if (bye) { bye.t += dt; const q = bye.t; if (q > 1.5) bye = null; else { const f = { k: "rival", x: bye.x, y: bye.y - Math.max(0, q - 0.35) * 330, r: 12, born: 0, hit: 0, act: "", actT: 0, n: 0, dx: 0, dy: -1, ph: 0, id: "bye" }; all.push([f.y + 7, () => { g.save(); g.globalAlpha = Math.min(1, (1.5 - q) * 2); drawFoe(g, f, moveFoe(f, dt), k, t); g.restore(); }]); } }
    for (const z of v.pools) { g.globalAlpha = Math.min(0.62, z.t); g.fillStyle = z.a ? "#9db233" : "#2b4152"; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i * 0.1309, r = z.r * (1 + 0.12 * Math.sin(a * 3 + z.x) + 0.05 * Math.sin(a * 5 + clock * 2)); g.lineTo(z.x + Math.cos(a) * r, z.y + 6 + Math.sin(a) * r * FLAT); } g.fill(); g.fillStyle = z.a ? "#eaffa0" : "#6f93a8"; g.fill(ell(z.x - z.r * 0.3, z.y - 2, z.r * 0.3, z.r * 0.1)); g.globalAlpha = 1; }
    const fresh_ = v.foes.find((f) => f.born > 0 && BEASTS[f.k] && !met[f.k]); if (fresh_ && !noting && (met.pas ?? 0) > 2) { met[fresh_.k] = 1; save("vus", met); noting = 3.6; note(`${BEASTS[fresh_.k][0]} : ${BEASTS[fresh_.k][1]}`, 3400); } noting = Math.max(0, noting - dt);
    const typed = open_("elements"); for (const f of v.foes) {
      if (f.k === "tourbillon" && f.born <= 0) { g.strokeStyle = "#ffffff"; g.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const q = 1 - ((t * 0.55 + i / 3) % 1); g.globalAlpha = 0.55 * (1 - q); g.stroke(ell(f.x, f.y + 4, 125 * q, 125 * FLAT * q)); } g.globalAlpha = 1; }
      if (f.k === "souffleur" && (f.act === "vise" || f.act === "vent")) { const a = Math.atan2(f.dy, f.dx); g.globalAlpha = f.act === "vent" ? 0.3 : 0.18; g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, 230, a - 0.79, a + 0.79); g.fill(); g.globalAlpha = 1; } // jusqu'où il souffle
      const m = moveFoe(f, dt); foeAir(f, m, C, dt);
      warn(g, v, f, m, (a, max) => { let l = 20; while (l < max && !blocked(v, f.x + Math.cos(a) * l, f.y + Math.sin(a) * l, 3)) l += 6; return l; });
      if (f.el && f.born <= 0) { const c = { vif: "#7fd0f0", dur: "#e8b84e", epineux: "#9ed65a", givre: "#cfe6ff" }[f.el]; g.strokeStyle = c; g.lineWidth = 2.2; g.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5); g.stroke(ell(f.x, f.y + 5, f.r * 1.7, f.r * 1.7 * FLAT)); g.globalAlpha = 0.16; g.fillStyle = c; g.fill(ell(f.x, f.y + 5, f.r * 1.7, f.r * 1.7 * FLAT)); g.globalAlpha = 1; if (R() < dt * 12) decor.emit({ x: f.x + (R() - 0.5) * f.r * 2, y: f.y - R() * 24, vy: -30, life: 0.9, size: 5, color: c, glow: 0.7 }); } // un champion
      if (f.psnT > 0 && R() < dt * 10) decor.emit({ x: f.x + (R() - 0.5) * f.r * 1.6, y: f.y - 6 - R() * 20, vy: -26, life: 0.7, size: 3.6, color: "#9ed65a", shape: SHAPE.bubble });
      all.push([f.y + (f.born > 0 ? -400 : 7), () => { if (f.born > 0 || f.act === "dessous") drawFoe(g, f, m, k, t); else { const q = m.sq ?? 0; g.save(); g.translate(f.x + (m.kx ?? 0), f.y + 7 + (m.ky ?? 0)); g.transform(1 + 0.16 * q, 0, -0.022 * (m.kx ?? 0), 1 - 0.14 * q, 0, 0); g.translate(-f.x, -f.y - 7); lit(g, C, f.x, f.y + 7, bossName(k, f.k) ? (f.k === "roi" ? { 5: 230, 8: 135, 9: 125 }[k] ?? 110 : 110) : 46, sharp(), glScale > 0.5, (g) => drawFoe(g, f, m, k, t), f.id, clock, (glScale > 0.6 ? 0.066 : 0.08) * (0.9 + (f.id % 5) * 0.05), m.flash); g.translate(f.x, f.y); drawPins(g, m, SUBS.arc.tint); g.restore(); } if (!bossName(k, f.k) && f.act !== "dessous" && f.act !== "tas" && f.born <= 0 && (f.hp < f.max || f.el)) bar(f.x, f.y - ({ archer: 46, moucheron: 38, graine: 30, squelette: 38, fantome: 38, oursin: 38, gonfleur: 38, taupe: 34 }[f.k] ?? 48), 24, f.hp / f.max, C.accent, C), typed && seal(g, typeOf(k, f.k)?.craint, f.x - 20, f.y - ({ archer: 46, moucheron: 38, graine: 30, squelette: 38, fantome: 38, oursin: 38, gonfleur: 38, taupe: 34 }[f.k] ?? 48) + 2, 15); }]);
    }
    for (const p of v.players) if (!p.gone) { const m = movePlayer(p, dt, C); if (p.dashT > 0) spray(2, { x: p.x, y: p.y - 14, wide: 16, v: 14, life: 0.45, size: 9, color: [ROBES[p.i % 2].cape, ROBES[p.i % 2].fold], shape: SHAPE.petal, spin: 3 });
      if (p.powers.epines && !p.down) { const c = 2 * p.powers.epines + (p.powers.elan ? 2 : 0); for (let i = 0; i < c; i++) { const [x, y] = thorn(p, i, c, v.t); all.push([y + 8, () => { g.save(); g.translate(x, y - 6); g.rotate(v.t * 6 + i); shape(g, "M0 -9L2.600 -2.600L9 0L2.600 2.600L0 9L-2.600 2.600L-9 0L-2.600 -2.600Z", "#a9d26a", 1.2); g.restore(); }]); } }
      all.push([p.y + (p.down ? -20 : 10), () => drawPlayer(p, v, m, C)], [m.front ? Math.max(m.py + 9, p.y + 10.5) : Math.min(m.py + 9, p.y + 9.5), () => drawPet(p, m, t, C)]); }
  } else { // menu : le héros devant le paysage
    demo += dt; const q = (demo % 2.6) / 0.24, p = { i: 0, x: 150, y: 60, a: 1.05, hp: 100, max: 100, mv: false, stick, pet, color, voies, since: q >= 1 && q < 2 ? (q - 1) * 0.24 : 9, aim: q < 1, cd: 0.24 * (1 - q), inv: 0, hurt: 0, down: false, up: 9 };
    const m = movePlayer(p, dt, C); m.px += (199 - m.px) * soft(6, dt); m.py += (70 - m.py) * soft(6, dt); m.flip = true; m.far = 0;
    all.push([70, () => drawPlayer(p, { players: [p], t: clock, phase: "menu" }, m, C)], [75, () => drawPet(p, m, clock, C)]);
  }
  if (v) all.push(...falls(g, dt, decor.emit, CALM));
  if (dive > 0.95) all.length = 0; if (bare) { bare.step(dt); all.push([1e4, () => bare?.draw(g, Math.min(1, dive * 4), !met.casse)]); }
  all.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]());
  if (v?.kind === "cache") { const s = 400 + Math.sin(clock * 1.7) * 6, { x, y } = v.players[me], l = g.createRadialGradient(x, y - 40, 40, x, y - 40, s); l.addColorStop(0, "#0c081400"); l.addColorStop(0.45, "#0c08147a"); l.addColorStop(1, "#0c0814ee"); g.fillStyle = l; g.fillRect(-400, -500, 1120, 1600); } // sous terre, on ne voit clair qu'autour de soi
  v?.shots.forEach((s) => drawShot(s, C, dt));
  if (v) { drawCuts(g, dt); }
  slashes = slashes.filter((e) => (e.t += dt) < 0.2);
  for (const e of slashes) { // traînée de l'épée
    const q = e.t / 0.2, S = SUBS[e.s], w = e.w * 0.92; g.save(); g.translate(e.x, e.y - 12); g.scale(1, 0.86); g.globalAlpha = 1 - q; g.beginPath();
    if (e.s === "lance") { g.rotate(e.a); const r = e.r * Math.min(1, 0.6 + q); g.moveTo(r + 6, 0); g.lineTo(r * 0.55, -9 * (1 - q)); g.lineTo(12, 0); g.lineTo(r * 0.55, 9 * (1 - q)); }
    else { const to = e.a - w + 2 * w * Math.min(1, q * 1.7), from = e.a - w + 2 * w * q * q; g.arc(0, 0, e.r, from, to); g.arc(3 * Math.cos(e.a), 3 * Math.sin(e.a), e.r * (e.s === "hache" ? 0.5 : 0.62), to, from, true); }
    g.closePath(); g.fillStyle = "#ffffffcc"; g.fill(); g.strokeStyle = S.tint; g.lineWidth = 1.6; g.stroke(); g.restore();
  }
  bolts = bolts.filter((e) => (e.t += dt) < 0.22);
  for (const e of bolts) if (e.ray) for (const [c, w] of [[C.accent, 13], ["#ffd98a", 7], ["#ffffff", 3]]) { const q = 1 - e.t / 0.22, [a, b, x, y] = e.ray; g.globalAlpha = q; g.strokeStyle = c; g.lineWidth = w * q; g.lineCap = "round"; g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); } g.globalAlpha = 1;
  for (const e of bolts) if (e.l) for (const [c, w] of [["#2f66d6", 5], ["#ffffff", 2]]) { // éclair de monstre en monstre
    g.globalAlpha = 1 - e.t / 0.22; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); e.l.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y - 12); const [a, b] = e.l[i - 1]; for (let q = 1; q < 4; q++) g.lineTo(a + ((x - a) * q) / 4 + Math.sin(q * 9 + i + a) * 7, b - 12 + ((y - b) * q) / 4 + Math.cos(q * 7 + a) * 7); g.lineTo(x, y - 12); }); g.stroke();
  } g.globalAlpha = 1;
  texts = texts.filter((e) => (e.t += dt) < e.d);
  for (const e of texts) { const q = e.t / e.d; g.globalAlpha = 1 - q ** 3; text(e.s, e.x, e.y - 18 * (1 - (1 - q) ** 3), e.z * (q < 0.15 ? 0.7 + q * 2.6 : 1.09 - q * 0.09), e.c || C.ink, C.sky[1], e.z); } g.globalAlpha = 1;
  if (joy.id !== null && (v?.phase === "fight" || v?.phase === "exit")) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 0.4; g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.stroke(ell(joy.x0, joy.y0, 48, 48)); g.globalAlpha = 0.65; g.fillStyle = "#ffffff"; g.fill(ell(joy.x0 + joy.x * 48, joy.y0 + joy.y * 48, 19, 19)); g.globalAlpha = 1; }
  decor.draw({ view, cam: scroll, Y: v ? ((v.abime ? 60 : v.rooms) - v.room + 1) * NEXT : 0, up: Math.max(0, (gate - 0.23) / 0.77), dn: tail, old: past ? 1 : 0, world: C, walls, zones, t: clock, on: gey ? 1 : 0, hurt, veil, seed: v ? (v.level * 0.17) % 1 : 0.2 });
  if (v && (met.pas ?? 0) < 3 && v.phase === "fight") { // premiers pas
    const p = v.players[me], go = () => { met.pas = (met.pas ?? 0) + 1; save("vus", met); note("", 0); noting = 0.6; learn = 0; };
    if (!met.pas) { if (!learn) note("Glisse ton doigt pour avancer", 0); learn += p.mv ? dt + 0.001 : 0.0001; if (learn > 1.2) go(); } else if (met.pas > 1) { if (!learn) note("La ruée te fait traverser les coups : bouton à droite, ou Espace", 0); learn += dt * 0.1 + 0.0001; if (p.dashT > 0 || learn > 1) { go(); if (deck.length) { note("Ramasse les lueurs vertes pour gagner des cartes", 4200); noting = 4.4; } } } else { if (!learn) note("Arrête-toi : tu attaques tout seul", 0); learn += !p.mv && p.since < 0.3 ? dt + 0.001 : 0.0001; if (learn > 0.8) go(); }
  }
  tidy(clock); if (v) head(v); if (motion.size > 60) for (const [key, m] of motion) if (m.seen < clock - 2) motion.delete(key);
}
let headKey = "", barKey = "";
function head(v) {
  const boss = v.foes.find((f) => bossName(v.world, f.k)), p = v.players[me], key = `${v.world}.${v.level}.${v.room}.${boss?.id ?? ""}.${JSON.stringify(p.powers)}${p.rel}`;
  if (key !== headKey) {
    headKey = key; $("reliques").hidden = !p.rel.length; $("reliquesrang").replaceChildren(...p.rel.map((k) => relic(k, { name: "", key: k, label: RELIQUES[k].name }))); $("boss").hidden = !boss; $("lieu").replaceChildren(...(boss ? [bossName(v.world, boss.k), ...(open_("elements") && typeOf(v.world, boss.k) ? [icon(typeOf(v.world, boss.k).craint)] : [])] : [])); $("salle").textContent = v.kind === "cache" ? "Salle cachée" : v.abime ? `Palier ${v.room}` : `Salle ${v.room}/${v.rooms}`;
    $("pas").replaceChildren(...(boss ? [] : [...Object.keys(FUSIONS).filter((k) => FUSIONS[k].of.every((o) => p.powers[o])).map(icon), ...Object.entries(p.powers).filter(([, n]) => n).reverse().map(([k, n]) => { const e = icon(k); if (n > 1) e.dataset.n = n; return e; })]));
  }
  const F = $("force"); if (p.rel.length && !F.dataset.fixe) { const t = fois(strength(v, p)); if (F.textContent !== t) F.textContent = t; }
  const two = p.voies.doublon > 0 && p.res > 0, wait = Math.round(20 * (1 - Math.min(1, p.dashCd / dashWait(p)))) * 5, now = `${v.defi}.${v.lvl}.${v.xp}.${seve}.${tree}.${boss?.hp}.${wait}.${two}`; if (now === barKey) return; barKey = now; // on ne touche à la page que si un chiffre a changé
  $("niv").textContent = (v.defi ? DEFI_TREE : tree) + 1; $("sevebarre").closest(".barre").hidden = !!v.defi; $("sevebarre").style.width = `${Math.max(0, seve / treeCost(tree)) * 100}%`; $("xpbarre").closest(".barre").hidden = !deck.length && !v.defi; $("xpbarre").style.width = `${Math.min(100, (v.xp / need(v.lvl)) * 100)}%`; $("ruee").style.setProperty("--r", `${wait}%`); $("ruee").className = `${wait < 100 ? "vide" : ""} ${two ? "deux" : ""}`;
  if (boss) $("vie").firstElementChild.style.width = `${Math.max(0, (boss.hp / boss.max) * 100)}%`;
}

// ---------- boucle ----------
let last = performance.now(), acc = 0, sent = 0, lively = 1, slow = 0, seen = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now;
  if (raw < 0.2 && ++seen > 60) { slow += (raw - slow) * 0.03; if (slow > 0.021 && glScale > 0.5) { glScale *= 0.75; lively *= 0.7; slow = 0; seen = 0; size(); } } // téléphone à la peine : paysage moins fin, moins de particules
  setScene(st ? st.world : world, (!!st?.boss || st?.kind === "rival") && st.phase === "fight"); tick();
  if (!st && !$("plan").hidden) return drawMap(now); // la carte couvre tout : inutile de peindre derrière
  if (!st) return draw(null, dt);
  if (!paused || net) acc += net ? dt : freeze(dt); // à deux, rien ne se fige : le serveur, lui, n'attend pas
  const inp = paused ? { x: 0, y: 0 } : input(); inp.d = rush && !paused;
  while (acc >= DT) {
    acc -= DT;
    if (!net) { step(st, [inp]); inp.d = rush = false; st.ev.forEach(effect); st.ev = []; }
    else if ((st.phase === "fight" || st.phase === "exit") && !st.players[me].down) {
      const q = { x: net.x, y: net.y, pet: st.players[me].pet, stick: st.players[me].stick, voies: st.players[me].voies, arbre: st.players[me].arbre, gel: st.players[me].gel, rac: st.players[me].rac }; moveHero(st, q, inp); net.x = q.x; net.y = q.y;
      if (++sent % 2 === 0 && net.ws?.readyState === 1) { net.hist.push({ n: ++net.n, x: net.x, y: net.y }); if (net.hist.length > 120) net.hist.shift(); net.ws.send(JSON.stringify({ t: "i", x: inp.x, y: inp.y, d: inp.d, n: net.n })); rush = inp.d = false; }
    }
  }
  draw(net ? smooth() : st, paused && !net ? 0 : dt); windows();
}
await Promise.all(["500 16px Alegreya", "800 16px Alegreya", "16px Fell"].map((f) => document.fonts.load(f))).catch(() => {});
menu(); requestAnimationFrame(frame);
if (location.hash === "#test") window.donjon = { get st() { return st; }, get net() { return net; }, me: () => me, keys, meter, play, set: (f) => f(st), perf: () => ({ slow, glScale, parts: decor.parts.length }) }; // pour les essais automatiques
