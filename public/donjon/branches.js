// Les branches : une branche = un identifiant court (« lance-k3f9a », puis « -3 » pour le soin de la taille), et tout le reste en découle : forme, bois, nom, statistiques.
// Le même identifiant donne la même branche partout (téléphone, serveur). Pur, sans affichage : le dessin est dans hero.js.
export const FAMILIES = { arc: "Arcs", epee: "Lames", baton: "Magie" };
/** Sous-groupes. cd : secondes entre deux attaques. Tirs : speed, r. Coups : range, wide (demi-angle), push.
 *  pierce : traverse ; bounce : rebonds offerts ; home : tête chercheuse */
export const SUBS = {
  arc: { fam: "arc", dream: "Arc", desc: "Tire loin et droit.", cd: 0.55, dmg: 18, range: 999, speed: 430, r: 5, glow: "#58c9a2", tint: "#2f9c80" },
  fronde: { fam: "arc", dream: "Lance-pierre", desc: "Cailloux rapides qui rebondissent, à courte portée.", cd: 0.34, dmg: 14, range: 260, speed: 380, r: 5, bounce: 1, glow: "#e0b04c", tint: "#a8741f" },
  arbalete: { fam: "arc", dream: "Arbalète", desc: "Un carreau lent à charger, qui traverse tout.", cd: 1.1, dmg: 32, range: 999, speed: 620, r: 6, pierce: true, glow: "#6bb7c9", tint: "#23748a" },
  epee: { fam: "epee", dream: "Épée", desc: "Grand coup devant toi, même en marchant.", cd: 0.45, dmg: 13, range: 60, wide: 1.47, move: true, glow: "#6fb4ee", tint: "#3f8fd0" },
  dague: { fam: "epee", dream: "Dague", desc: "Très rapide, mais il faut être tout près.", cd: 0.24, dmg: 8, range: 46, wide: 1.2, move: true, glow: "#7fd6c2", tint: "#2c9a83" },
  hache: { fam: "epee", dream: "Hache", desc: "Lente et large, elle repousse les monstres.", cd: 0.85, dmg: 22, range: 62, wide: 1.9, push: 24, move: true, glow: "#f0a070", tint: "#c4602c" },
  lance: { fam: "epee", dream: "Lance", desc: "Pique loin, tout droit.", cd: 0.5, dmg: 13, range: 92, wide: 0.6, move: true, glow: "#a9a4ee", tint: "#5d57c0" },
  sceptre: { fam: "baton", dream: "Sceptre", desc: "Grosse étoile lente, qui traverse les monstres.", cd: 1, dmg: 25, range: 999, speed: 290, r: 10, pierce: true, glow: "#b184ea", tint: "#8d5fd0" },
  baguette: { fam: "baton", dream: "Baguette", desc: "Petites lueurs qui suivent les monstres.", cd: 0.5, dmg: 17, range: 420, speed: 240, r: 6, home: 5, glow: "#f2c74e", tint: "#b98512" },
};
export const RARITY = ["Commune", "Belle", "Rare", "Épique", "Légendaire"], TINT = ["#cfae80", "#6fb060", "#4b93da", "#9a68dc", "#f0b02c"];
/** Par rareté : multiplicateur de dégâts et niveaux de pouvoir offerts. */
const GRADE = [[1, []], [1.1, []], [1.2, [1]], [1.32, [2]], [1.45, [2, 1]]];
export const BONUS = [0, 0.03, 0.06, 0.1]; // dégâts en plus, selon le soin apporté à l'établi
const DEFAULT = { arc: "arc", epee: "epee", baton: "sceptre" }, GIFTS = ["double", "rebond", "feu", "glace", "vol", "vitesse"];
const TREES = [ // essence, bois, reflet, feuille
  ["Chêne", "#7d5535", "#b5865a", "#6f9a45"], ["Noisetier", "#8f6238", "#c9965f", "#8dba53"], ["Bouleau", "#d9cfbd", "#f7f1e4", "#a5c55c"], ["Saule", "#8a7a4d", "#c0ae78", "#a3bd73"],
  ["Olivier", "#8b7f6b", "#bdb29b", "#8fa37a"], ["Cerisier", "#7a3b32", "#b5695a", "#f0a5b8"], ["Frêne", "#a08c6c", "#d2bf9c", "#7fb069"], ["Pin", "#96562f", "#cd8854", "#3f7d5c"],
  ["Érable", "#8a5a40", "#c08b6a", "#df6a35"], ["Ébène", "#4a3a3c", "#806a6d", "#5a8c78"], ["Acacia", "#a3743c", "#d8a968", "#c9c04f"], ["Bois flotté", "#a9a59b", "#d9d6cc", "#9fb8a8"],
];
/** Ce que chaque bois sait faire (`fx`, appliqué dans sim.js), et son écorce : couleur et motif. */
export const WOODS = {
  "Olivier": { fx: "paisible", desc: "tu encaisses 12 % de moins", bark: "#8d8677", skin: "sillons" }, "Acacia": { fx: "epineux", desc: "pique les monstres qui te touchent", bark: "#6f5235", skin: "epines" }, "Ébène": { fx: "dense", desc: "25 % plus fort contre les gardiens et les boss", bark: "#35292b", skin: "lisse" },
  "Saule": { fx: "tendre", desc: "te soigne un peu à chaque salle", bark: "#716a49", skin: "sillons" }, "Frêne": { fx: "elance", desc: "porte 12 % plus loin", bark: "#8d8873", skin: "points" }, "Bois flotté": { fx: "porte", desc: "ni les pièges du sol ni les flaques ne te gênent", bark: "#b5b0a3", skin: "lisse" },
  "Pin": { fx: "resine", desc: "sa résine englue parfois les monstres", bark: "#8f4d32", skin: "ecailles" }, "Bouleau": { fx: "braise", desc: "enflamme parfois les monstres", bark: "#e9e4d8", skin: "bandes" }, "Chêne": { fx: "solide", desc: "20 points de vie en plus", bark: "#5f4b3c", skin: "sillons" },
  "Cerisier": { fx: "eclat", desc: "un coup sur huit fait le double", bark: "#6f3230", skin: "bandes" }, "Érable": { fx: "vif", desc: "tu cours 8 % plus vite", bark: "#745d52", skin: "ecailles" }, "Noisetier": { fx: "souple", desc: "attaque 10 % plus vite", bark: "#7d5c3e", skin: "points" },
};
const TALES = ["qui siffle", "qui chante", "qui gratte", "qui boude", "qui se souvient", "de minuit", "du dimanche", "de l'orage", "du vieux renard", "du premier matin", "des corbeaux", "des marées", "des géants", "du chemin perdu", "du fond du jardin", "de la cabane", "sans ombre", "aux mille nœuds", "du capitaine", "des grandes vacances", "du dernier hiver", "tombé du ciel", "du dragon endormi", "de grand-père", "des lucioles", "du loup gentil", "de la rivière", "des trois sorcières", "du roi caché", "volé au castor"];
const EXTRAS = ["", "", "ruban", "ruban", "mousse", "champignon", "baies", "plume", "peinture"], RIBBONS = ["#d4472f", "#3f8fd0", "#e6b242", "#8d5fd0", "#f4efe2", "#2f9c80"];

/** La silhouette de chaque arme : poignée en (0, 0), visée vers la droite, `j` la fait varier. wood : morceaux [points, demi-largeurs, options], le dernier passe dans la main ; bare : bois mis à nu.
 *  cord : corde de `ends` tirée depuis x = nock ; ties : ficelles ; plates : pièces pleines ; buds : où poussent les feuilles ; gem : pierre du bout [x, y, rayon]. */
const SHAPES = {
  arc: (j) => { const h = 21 + j(2), b = -10 + j(1.2), c = 1.5 + j(0.8), e = j(1); return { wood: [[[[b + 1, -h], [b - 0.5, -h + 4], [c - 5, -12], [0.4, -5], [0, 0], [0.4, 5], [c - 5, 12], [b - 0.5, h - 4 + e], [b + 1, h + e]], [0.8, 1, 1.5, 1.9, 2.1, 1.9, 1.5, 1, 0.8]]], cord: { ends: [[b, -h + 2], [b, h - 2 + e]], nock: b }, ties: [[b, -h + 3, 0.2], [b, h - 3 + e, -0.2]], buds: [[c - 4, -13, -0.6], [c - 4, 13, 0.6]] }; },
  fronde: (j) => { const w = 9.5 + j(1.2), x = 17 + j(1.5); return { wood: [[[[3, 0], [6, -w * 0.75], [11, -w], [x, -w + j(0.8)]], [2.3, 2, 1.8, 1.7], { cut: true }], [[[3, 0], [6, w * 0.75], [11, w], [x, w + j(0.8)]], [2.3, 2, 1.8, 1.7], { cut: true }], [[[-12 + j(1.5), j(1)], [-4, j(0.6)], [4.5, 0]], [2.3, 2.3, 2.6], { root: true }]], cord: { ends: [[x - 2.5, -w], [x - 2.5, w]], nock: 9, pouch: true }, ties: [[x - 2.5, -w, 1.57], [x - 2.5, w, 1.57]], buds: [[-7, -2, -2.2]] }; },
  arbalete: (j) => { const h = 17 + j(1.5), x = 15 + j(1); return { wood: [[[[-5, 1], [-6.5, 4], [-5.5, 7]], [1.2, 1, 0.8]], [[[x - 8, -h], [x - 3, -h * 0.72], [x + 0.6, -5], [x + 1, 0], [x + 0.6, 5], [x - 3, h * 0.72], [x - 8, h]], [0.9, 1.4, 1.9, 2.1, 1.9, 1.4, 0.9]], [[[-16 + j(1), 1.5], [-9, 0.8], [0, 0], [10, 0], [x + 4, 0]], [3.4, 2.5, 2, 2, 1.8], { cut: true, root: true }]], cord: { ends: [[x - 7.5, -h + 1], [x - 7.5, h - 1]], nock: 1, bolt: x + 9 }, ties: [[x, -1.6, 0.8], [x, 1.6, -0.8]], buds: [[x - 4, -h * 0.75, -1.8], [-14, 3, 2]] }; },
  epee: (j) => { const l = 41 + j(3), g = 7.5 + j(1.2), c = j(1.2); return { wood: [[[[4, 0], [12, c * 0.4], [l - 7, c], [l, c]], [2.8, 2.7, 2.3, 0.5], { bare: true }], [[[5 + j(1), -g], [3.6, -g / 2], [3.4, 0], [3.6, g / 2], [5 + j(1), g]], [1.3, 1.5, 1.7, 1.5, 1.3]], [[[-9 + j(1), 0], [-7, 0], [-4, 0], [4, 0]], [2.5, 2.5, 1.7, 1.7], { root: true }]], groove: `M7 0Q14 ${c * 0.4} ${l - 9} ${c}`, buds: [[4.5, -g, -1.2], [4.5, g, 1.2]] }; },
  dague: (j) => { const l = 18 + j(1.6), c = j(1), s = 1; return { wood: [[[[3, 0], [7, 0.2 * s], [12, c * 0.6], [l, c + 0.6]], [2.7, 3.2, 2.5, 0.4], { bare: true }], [[[2.6, -4.6 + j(0.6)], [2.4, 0], [2.6, 4.6 + j(0.6)]], [1.2, 1.5, 1.2]], [[[-7.5 + j(0.8), 0], [-5.8, 0], [-3.5, 0], [3, 0]], [2.3, 2.3, 1.6, 1.6], { root: true }]], groove: `M5 .2Q9 .2 ${l - 5} ${c * 0.7}`, buds: [[2.6, -4.5, -1.4]] }; },
  hache: (j) => { const x = 20 + j(1.5), h = 13 + j(1.2), w = 8.5 + j(0.8); return { wood: [[[[-14 + j(1.5), j(1)], [-4, 0], [6, j(0.8)], [x + 5, 0]], [2.4, 1.9, 1.9, 2.3], { cut: true, root: true }]], plates: [[`M${x - 3.4} 3.4L${x - 3.2} -3Q${x - 3.6} ${-h * 0.62} ${x - w} ${-h + 1}Q${x} ${-h - 4.5} ${x + w} ${-h + 1}Q${x + 3.6} ${-h * 0.62} ${x + 3.2} -3L${x + 3.4} 3.4Q${x} 5 ${x - 3.4} 3.4Z`, "bare"], [`M${x - w} ${-h + 1}Q${x} ${-h - 4.5} ${x + w} ${-h + 1}L${x + w - 2.2} ${-h + 3}Q${x} ${-h - 1} ${x - w + 2.2} ${-h + 3}Z`, "edge"]], ties: [[x - 2, 0, 0.35], [x, 0, 0.35], [x + 2, 0, 0.35]], over: [x - w, -h - 3, x + w, 5], buds: [[4, -1.8, -1.2], [-9, 2, 2]] }; },
  lance: (j) => { const l = 44 + j(2.5), n = 29 + j(1.5); return { wood: [[[[n, 0], [n + 4, 0], [n + 8, 0], [l, j(0.6)]], [1.2, 3.7, 2.8, 0.4], { bare: true }], [[[-20 + j(2), j(1)], [-6, j(0.6)], [0, 0], [14, j(1)], [n + 1, 0]], [1.4, 1.6, 1.6, 1.5, 1.4], { root: true }]], groove: `M${n + 3} 0H${l - 4}`, ties: [[n - 3.4, 0, 0.3], [n - 1.8, 0, 0.3], [n - 0.2, 0, 0.3]], buds: [[n - 4, -1.6, -2.4], [n - 4, 1.6, 2.4]] }; },
  sceptre: (j) => { const x = 24 + j(1.5), r = 4.6 + j(0.4), q = r + 3; return { wood: [[[[x - q - 2, 0], [x - q + 1, -q * 0.75], [x, -q], [x + q * 0.7, -q * 0.75], [x + q * 0.85, -q * 0.3]], [1.9, 1.7, 1.4, 1.1, 0.7]], [[[x - q - 2, 0], [x - q + 1, q * 0.75], [x, q], [x + q * 0.7, q * 0.75], [x + q * 0.85, q * 0.3]], [1.9, 1.7, 1.4, 1.1, 0.7]], [[[-17 + j(1.5), j(1)], [-7, j(1)], [0, 0], [8, j(0.8)], [x - q - 0.5, 0]], [1.7, 1.8, 1.9, 1.9, 2.4], { root: true }]], gem: [x, 0, r], ties: [[x - q - 4.5, 0, 0.3], [x - q - 2.9, 0, 0.3]], buds: [[x - 1, -q - 1, -1.8], [x - 1, q + 1, 1.8]] }; },
  baguette: (j) => { const l = 27 + j(1.8), c = j(1.6); return { wood: [[[[-8 + j(0.8), 0], [-6, 0], [-3.5, 0], [0, 0], [3, 0], [4.6, 0], [15, c], [l, c * 0.3]], [1.9, 2, 1.3, 1.4, 1.8, 1.1, 0.95, 0.6], { root: true }]], vine: [5, l - 3, c], gem: [l + 1.6, c * 0.3, 1.9], buds: [[9, c - 1, -1.1]] }; },
};
const f1 = (v) => v.toFixed(1);
const curve = (p) => { // points → tracé, arrondi aux points du milieu
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 1; i < p.length; i++) { const a = p[i], b = p[i + 1]; d += !b ? `L${f1(a[0])} ${f1(a[1])}` : `Q${f1(a[0])} ${f1(a[1])} ${b === p.at(-1) ? `${f1(b[0])} ${f1(b[1])}` : `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2)}`}`; if (b && b === p.at(-1)) break; }
  return d;
};

/** Hasard reproductible à partir d'un nombre. */
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- la branche naturelle, telle qu'on la ramasse ----------
const MAIN = 11, woods = new Map();
/** Une branche sauvage : des nœuds reliés à leur parent `p` (0 : le bout qu'on tient). Le segment i va de nodes[i].p à i ; 35 au plus. */
export function wild(seed) {
  if (woods.has(seed)) return woods.get(seed);
  const rng = dice(Math.imul(seed + 11, 2246822519)), j = (v) => (rng() * 2 - 1) * v, one = (l) => l[Math.floor(rng() * l.length)];
  const thin = rng() < 0.27, style = one(["droite", "droite", "courbe", "courbe", "volute", "bosse"]), side = rng() < 0.5 ? 1 : -1, fat = thin ? 0.68 : 0.9 + rng() * 0.2;
  const nodes = [{ x: 0, y: 0, p: -1, a: 0, r: 2.5 * fat }], add = (p, a, l, r) => { const o = nodes[p]; nodes.push({ x: o.x + Math.cos(a) * l, y: o.y + Math.sin(a) * l, p, a, r }); return nodes.length - 1; };
  let a = style === "courbe" ? -0.8 * side : 0;
  for (let i = 1; i <= MAIN; i++) {
    if (style === "volute" && i > 7) a += side * 1.02; else if (style === "courbe") a += side * 0.16 + j(0.03); else a = a * 0.55 + j(0.17);
    add(i - 1, a, style === "volute" && i > 7 ? 3.7 : 4.6 + j(0.5), (2.4 - (1.25 * i) / MAIN) * fat);
  }
  const twig = (k, da, n) => { let p = k, b = nodes[k].a + da; for (let i = 0; i < n; i++) { p = add(p, b, 4.4 + j(0.6), nodes[k].r * (0.82 - i * 0.14)); b += j(0.16) - da * 0.1; } };
  const free = new Set([2, 3, 4, 5, 6, 7, 8]), take = (k) => [k - 1, k, k + 1].forEach((q) => free.delete(q)), spot = (n) => { const ok = [...free].filter((k) => k + n <= 9 && (n < 2 || free.has(k + 1) && free.has(k + 2))); return ok.length ? one(ok) : 0; };
  const makes = {
    fourche: () => { const k = spot(0); if (k) { twig(k, (rng() < 0.5 ? 1 : -1) * (0.62 + j(0.1)), 3); take(k); } }, croix: () => { const k = spot(0); if (k) { twig(k, 1.2 + j(0.12), 3); twig(k, -1.2 + j(0.12), 3); take(k); } },
    peigne: () => { const k = spot(2), s = rng() < 0.5 ? 1 : -1; if (k) for (let q = 0; q < 3; q++) { twig(k + q, s * (1.15 + j(0.12)), 2); take(k + q); } }, balai: () => { const k = spot(0); if (k) { twig(k, 0.52 + j(0.1), 2); twig(k, -0.52 + j(0.1), 2); take(k); } },
    ergot: () => { const k = spot(0); if (k) { twig(k, (rng() < 0.5 ? 1 : -1) * (1.2 + j(0.15)), 2); take(k); } },
  };
  const all = Object.keys(makes); for (let i = 1; i < all.length; i++) for (let q = i; q && rng() < 0.5; q--) [all[q - 1], all[q]] = [all[q], all[q - 1]]; // mélange écrit à la main : `sort` au hasard donne un ordre différent selon le navigateur
  const names = all.slice(0, rng() < 0.65 ? 3 : 2).sort((a, b) => (b === "peigne" ? 1 : 0) - (a === "peigne" ? 1 : 0)); names.forEach((k) => makes[k]());
  const q = rng(), left = [...GIFTS], knots = Array.from({ length: q < 0.34 ? 0 : q < 0.72 ? 1 : q < 0.93 ? 2 : 3 }, () => ({ n: 2 + Math.floor(rng() * (nodes.length - 2)), k: left.splice(Math.floor(rng() * left.length), 1)[0] }));
  const tips = nodes.map((_, i) => i).filter((i) => i && !nodes.some((o) => o.p === i)), leaves = tips.flatMap((n) => (rng() < 0.55 ? [{ n, a: rng() * 6.28, s: 2.4 + rng() * 1.5 }] : []));
  const [name, wood, light, green] = one(TREES), T = { seed, nodes, knots, leaves, thin, style, features: names, tree: name, wood, light, green, tale: one(TALES), burl: style === "bosse" ? MAIN : -1 };
  if (woods.size > 500) woods.clear(); woods.set(seed, T); return T;
}
/** Ce qui reste quand on a cassé les segments `cuts` : le tronc (chemin le plus long), les bras, et l'arme que la forme évoque. */
export function read(T, cuts) {
  const N = T.nodes, off = new Set(cuts), keep = N.map(() => true), kids = N.map(() => []), deep = N.map(() => 0), seg = (i) => Math.hypot(N[i].x - N[N[i].p].x, N[i].y - N[N[i].p].y);
  for (let i = 1; i < N.length; i++) { keep[i] = keep[N[i].p] && !off.has(i); if (keep[i]) kids[N[i].p].push(i); }
  let wood = 0; for (let i = N.length - 1; i > 0; i--) if (keep[i]) { wood += seg(i); deep[N[i].p] = Math.max(deep[N[i].p], deep[i] + seg(i)); }
  const path = [0], along = [0], arms = [];
  for (let at = 0; kids[at].length;) {
    const next = kids[at].reduce((a, b) => (deep[a] + seg(a) >= deep[b] + seg(b) ? a : b)), after = deep[at];
    for (const k of kids[at]) if (k !== next) { const d = N[k].a - N[next].a; arms.push({ k, at, s: along.at(-1), l: deep[k] + seg(k), after, turn: Math.atan2(Math.sin(d), Math.cos(d)) }); }
    along.push(along.at(-1) + seg(next)); path.push(next); at = next;
  }
  const L = along.at(-1), big = arms.filter((a) => a.l > 6), turns = path.slice(2).map((k, i) => { const d = N[k].a - N[path[i + 1]].a; return Math.atan2(Math.sin(d), Math.cos(d)); }), sum = (l) => Math.abs(l.reduce((a, b) => a + b, 0)), sharp = Math.max(0, ...turns.map(Math.abs));
  const pair = big.find((a) => big.some((b) => b !== a && b.at === a.at && Math.sign(b.turn) !== Math.sign(a.turn))), fork = big.find((a) => Math.abs(a.turn) < 1 && a.after < a.l * 1.75), blade = L < 26 ? "dague" : "epee";
  const [sub, used] = pair && Math.abs(pair.turn) > 0.88 ? [pair.s < L * 0.36 ? blade : "arbalete", 2] // une croix : garde près de la main, arbalète plus haut
    : pair && pair.after < 14 ? ["sceptre", 2] : fork ? ["fronde", 1] : sum(turns.slice(-4)) > 2.1 ? ["sceptre", 0] : L > 20 && sharp < 0.5 && sum(turns) > 0.7 ? ["arc", 0]
    : big.some((a) => a.after < 17) ? ["hache", 1] : sharp > 0.8 || (T.burl > 0 && keep[T.burl]) ? ["hache", 0] : [T.thin && L < 36 ? "baguette" : L < 21 ? "dague" : L < 38 ? "epee" : "lance", 0];
  return { keep, path, along, arms, L, wood, sub, vague: big.length - used > 1, hold: (pair ?? fork)?.s }; // vague : trop de rameaux pour y voir une arme
}
/** Les membres à dessiner : un par rameau, le tronc en dernier, et un moignon à chaque cassure. P : position des nœuds ; from : le morceau qui part du segment `from`. */
export function limbs(T, P, cuts, z = 1, from = 0) {
  const N = T.nodes, off = new Set(cuts), out = [], r = (i) => Math.max(0.75, N[i].r * z), start = from ? N[from].p : 0;
  const walk = (at, k, root) => {
    const p = [P[at]], w = [r(at)]; let i = k; if (!root) w[0] = r(k);
    for (; i && i < N.length && !(off.has(i) && i !== from); i = N[i + 1]?.p === i ? i + 1 : 0) { p.push(P[i]); w.push(r(i)); N.forEach((o, q) => { if (o.p === i && q !== i + 1) walk(i, q, false); }); }
    const cut = !!i && i < N.length; if (p.length < 2) { if (!cut) return; const a = P[N[k].p], b = P[k], f = root ? 0.3 : 0.55; p.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); w.push(w[0] * 0.95); }
    if (!cut) w[w.length - 1] *= 0.6;
    out.push({ p, r: w, cut, root, flare: !root, salt: (T.seed % 997) + k });
  };
  walk(start, from || 1, true); return out;
}
const TYPICAL = { arc: [45, 34], fronde: [32, 24], arbalete: [52, 34], epee: [34, 30], dague: [17, 17], hache: [40, 34], lance: [55, 48], sceptre: [60, 46], baguette: [32, 28] }; // bois, longueur
/** L'arme taillée dans ce bois : tout ce qu'il faut pour la dessiner. `far` l'allonge, `heavy` l'épaissit. */
function carved(k, seed, heavy, far) {
  const rng = dice(seed), F = SHAPES[k]((v) => (rng() * 2 - 1) * v), parts = F.wood.map(([p, r, o = {}], i) => ({ p, r: r.map((v) => v * (1 + heavy * 0.6)), cut: false, flare: false, salt: (Math.abs(seed) % 997) + i, ...o })), main = parts.at(-1), g = F.gem;
  const X = [...parts.flatMap((l) => l.p), ...(g ? [[g[0] - g[2], g[1] - g[2]], [g[0] + g[2], g[1] + g[2]]] : []), ...(F.over ? [F.over.slice(0, 2), F.over.slice(2)] : []), ...(F.cord?.bolt ? [[F.cord.bolt, 0]] : [])], q = (f, i) => f(...X.map((p) => p[i]));
  const leaves = F.buds.flatMap(([x, y, a]) => (rng() < 0.6 ? [[x, y, a + rng() * 0.5, 2.3 + rng() * 1.1]] : []));
  return { size: 1 + far, limbs: parts, main: curve(main.p), twigs: parts.slice(0, -1).map((l) => curve(l.p)).join(""), cord: F.cord, ties: F.ties ?? [], plates: F.plates ?? [], groove: F.groove, vine: F.vine, gem: g, leaves, tip: g ?? main.p.at(-1), at: main.p[1], end: F.buds[0], box: [q(Math.min, 0) - 2, q(Math.min, 1) - 2, q(Math.max, 0) + 2, q(Math.max, 1) + 2] };
}
/** « b-graine-cassures-écorce ôtée-entailles » : la branche sauvage et tout ce qu'on lui a fait. */
export const wildId = (seed, cuts = [], bare = [], cutsKnife = []) => `b-${seed.toString(36)}-${cuts.map((i) => i.toString(36)).join("")}-${bare.reduce((a, i) => a + 2 ** i, 0).toString(36)}-${cutsKnife.map((i) => i.toString(36)).join("")}`;
const WILD = /^b-([0-9a-z]{1,6})-([0-9a-z]{0,12})-([0-9a-z]{1,7})-([0-9a-z]{0,3})$/;
function made(id) {
  const m = WILD.exec(id); if (!m) return null;
  const seed = parseInt(m[1], 36), T = wild(seed), N = T.nodes, nums = (t) => [...t].map((c) => parseInt(c, 36)), cuts = nums(m[2]), cutsKnife = nums(m[4]), mask = parseInt(m[3], 36), bare = N.map((_, i) => Math.floor(mask / 2 ** i) % 2 === 1);
  if ([...cuts, ...cutsKnife].some((i) => i < 1 || i >= N.length) || cuts.some((i) => i < 4)) return null;
  const V = read(T, cuts), S = SUBS[V.sub], [wood, long] = TYPICAL[V.sub], z = clamp(34 / V.L, 0.45, 1.25);
  // la branche brute, posée pointe vers la droite
  const far0 = N[V.path[Math.ceil(V.path.length * 0.6)] ?? V.path.at(-1)], turn = -Math.atan2(far0.y, far0.x), c = Math.cos(turn) * z, s = Math.sin(turn) * z, hold = S.fam === "arc" ? Math.max(0, (V.hold ?? V.L * 0.4) - 4) : Math.min(9, V.L * 0.27);
  const raw = ([x, y]) => [x * c - y * s, x * s + y * c], hi = Math.max(1, V.along.findIndex((v) => v >= hold)), f = (hold - V.along[hi - 1]) / (V.along[hi] - V.along[hi - 1]), A = N[V.path[hi - 1]], B = N[V.path[hi]], O = raw([A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f]);
  const P = N.map((o) => { const q = raw([o.x, o.y]); return [q[0] - O[0], q[1] - O[1]]; });
  const spot = (i) => V.along[V.path.indexOf(i)] / V.L, notches = cutsKnife.filter((i) => V.keep[i]), zone = (i) => { const q = V.path.includes(i) ? spot(i) : 1; return q < 0.36 ? 0 : q < 0.7 ? 1 : 2; }, z3 = [0, 0, 0]; notches.forEach((i) => z3[zone(i)]++);
  const powers = {}, seen = T.knots.filter((k) => V.keep[k.n] && bare[k.n]).slice(0, 2); seen.forEach((k) => (powers[k.k] = 1));
  const heavy = clamp((V.wood / wood - 1) * 0.4, -0.18, 0.18), far = clamp((V.L / long - 1) * 0.3, -0.1, 0.1), short = S.range < 900, reach = (1 + far) * (1 + 0.06 * z3[1]) * (WOODS[T.tree].fx === "elance" ? 1.12 : 1);
  const pts = P.filter((_, i) => V.keep[i]);
  return { ...S, id, sub: V.sub, vague: V.vague, seed, care: 0, tree: T.tree, fx: WOODS[T.tree].fx, name: `${T.tree} ${T.tale}`, rare: seen.length * 2, powers, notches: z3, dmg: S.dmg * (1 + heavy) * (1 + 0.06 * z3[2]), cd: (S.cd * (1 + heavy)) / (1 + 0.06 * z3[0]), range: short ? S.range * reach : S.range, ...(S.speed ? { speed: S.speed * (short ? 1 : reach) } : {}),
    temper: temper(V.sub, heavy, short ? far : 0), wood: T.wood, light: T.light, green: T.green, extra: "", ...carved(V.sub, Math.imul(seed + 3, 2654435761) ^ cuts.reduce((a, i) => a * 37 + i, 1), heavy, far),
    raw: { limbs: limbs(T, P, cuts, z * 0.9), burl: V.keep[T.burl] ? [...P[T.burl], 4.6 * z + 1, 4 * z + 1] : undefined, leaves: T.leaves.filter((l) => V.keep[l.n]).map((l) => [...P[l.n], l.a, l.s]), box: [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))] } };
}
const temper = (k, heavy, far) => [heavy > 0.07 ? ["lourde", "lourd"] : heavy < -0.07 ? ["légère", "léger"] : "", Math.abs(far) > 0.04 ? (far > 0 ? ["longue", "long"] : ["courte", "court"]) : ""].map((w) => w && w[["arc", "fronde", "sceptre"].includes(k) ? 1 : 0]).filter(Boolean).join(" et ");

const known = new Map();
/** @returns {any} la branche de cet identifiant, ou null s'il n'est pas valable. « arc », « epee », « baton » : modèles neutres. */
export function branch(id) {
  if (known.has(id)) return known.get(id);
  const cut = typeof id === "string" && /^(.+)\.([0-4])(?:~([1-9]\d{0,5}))?$/.exec(id);
  if (cut) { // « .r » : la rareté lue sous l'écorce ; « ~p » : les points reçus en greffe. La graine décide des pouvoirs, la rareté de leur nombre.
    const b = cut[1].includes(".") ? null : branch(cut[1]); if (!b) return null;
    const base = Number(cut[2]), pts = Number(cut[3] ?? 0), lv = growth(pts)[0], rare = Math.min(4, base + Math.floor(lv / CRAN)), [up, gifts] = GRADE[rare], rng = dice((b.seed ?? 1) * 31 + 5), own = Object.keys(b.powers), powers = {};
    for (const n of gifts) { let k = own.shift(); while (!k || powers[k]) k = GIFTS[Math.floor(rng() * GIFTS.length)]; powers[k] = n; }
    const o = { ...b, id, rare, base, pts, lv, powers, up, dmg: b.dmg * up * (1 + FORCE * lv) }; known.set(id, o); return o;
  }
  if (typeof id === "string" && id.startsWith("b-")) { const b = made(id); if (known.size > 2000) known.clear(); if (b) known.set(id, b); return b; }
  const m = typeof id === "string" && /^([a-z]+)(?:-([0-9a-z]{1,6})(?:-([1-3]))?)?$/.exec(id), k = m && (Object.hasOwn(DEFAULT, m[1]) && !m[2] ? DEFAULT[m[1]] : m[1]);
  if (!m || !Object.hasOwn(SUBS, k)) return null;
  const S = SUBS[k], seed = m[2] ? parseInt(m[2], 36) : null, care = Number(m[3] ?? 0); const s = Math.imul((seed ?? 7) + 1, 2654435761) ^ Math.imul(Object.keys(SUBS).indexOf(k) + 1, 40503);
  const rng = dice(s);
  const j = (v) => (rng() * 2 - 1) * v, one = (l) => l[Math.floor(rng() * l.length)];
  // caractère : lourde = plus fort mais plus lent, à puissance égale ; portée à part
  const q = rng(), rare = seed === null ? 0 : q < 0.62 ? 0 : q < 0.92 ? 1 : 2, heavy = seed === null ? 0 : j(0.18), far = seed === null ? 0 : j(0.1), powers = {};
  while (Object.keys(powers).length < rare) powers[one(GIFTS)] = 1; // rare : elle offre un pouvoir dès le départ ; légendaire : deux
  const [tree, wood, light, green] = one(TREES), fx = seed === null ? "" : WOODS[tree].fx, reach = fx === "elance" ? 1.12 : 1, b = { ...S, id, sub: k, seed, care, tree, fx, name: seed === null ? FAMILIES[S.fam] : `${tree} ${one(TALES)}`, rare: rare * 2, powers,
    dmg: S.dmg * (1 + heavy) * (1 + BONUS[care]), cd: S.cd * (1 + heavy), range: S.range > 900 ? S.range : S.range * (1 + far) * reach, ...(S.range > 900 ? { speed: S.speed * reach } : {}),
    temper: temper(k, heavy, S.range < 900 ? far : 0),
    wood, light, green, extra: one(EXTRAS), ribbon: one(RIBBONS), ...carved(k, s, heavy, far) };
  if (known.size > 2000) known.clear();
  known.set(id, b); return b;
}
/** Une branche trouvée : style au choix, sous-groupe et graine au hasard. Plus le niveau est dur (`luck`), plus on garde la meilleure de plusieurs. */
export function find(fam, luck = 0, rnd = Math.random) {
  const subs = Object.keys(SUBS).filter((k) => SUBS[k].fam === fam), one = () => branch(`${subs[Math.floor(rnd() * subs.length)]}-${Math.floor(rnd() * 36 ** 6).toString(36)}`);
  let b = one(); for (let i = 0; i < Math.floor(luck / 2); i++) { const c = one(); if (c.rare > b.rare) b = c; }
  return b.id;
}
/** Ce qu'on ramasse : une branche brute, à casser pour en faire une arme. luck : 0 au début, 1 à la fin de l'histoire ; min : rareté garantie (boss). */
export function drop(luck = 0, min = 0, rnd = Math.random) {
  const far = (from) => Math.max(0, luck - from) / (1 - from), epic = 9 * far(0.3), gold = 1.5 * far(0.65), rich = 1 + 19 * luck, fine = 17 + 17 * luck, odds = [100 - fine - rich - epic - gold, fine, rich, epic, gold]; // les épiques n'apparaissent qu'au troisième monde, les légendaires au cinquième
  let q = rnd() * 100, rare = 0; while (rare < 4 && (q -= odds[rare]) > 0) rare++;
  return `${wildId(Math.floor(rnd() * 36 ** 6))}.${Math.max(rare, min)}`;
}
/** Une arme s'éveille avec celui qui la tient : au début elle ne fait que frapper. WAKE : niveau du héros (0 = le premier) où chaque niveau de pouvoir se réveille ; WAKE_WOOD : où son bois montre ce qu'il sait faire. */
export const WAKE = [2, 7, 13], WAKE_WOOD = 4;
/** Les pouvoirs qu'elle donne vraiment à ce niveau. */
export function awake(id, level) { const out = {}; Object.entries(branch(id)?.powers ?? {}).flatMap(([k, n]) => Array(n).fill(k)).forEach((k, i) => { if (level >= (WAKE[i] ?? WAKE.at(-1))) out[k] = (out[k] ?? 0) + 1; }); return out; }
/** La greffe : une arme donne sa force à une autre du même type. Chaque arme vaut des points selon sa rareté, plus ceux qu'elle a déjà reçus ; assez de points, et l'autre gagne un niveau, sans maximum. Tous les CRAN niveaux, elle change aussi de rareté. */
export const CRAN = 5, FORCE = 0.03, dose = (l) => 1 + l;
export const worth = (id) => { const b = branch(id); return 2 ** (b.base ?? b.rare) + (b.pts ?? 0); };
/** Le niveau atteint avec `pts` points, et ce qui est entamé. */
export function growth(pts) { let l = 0; while (pts >= dose(l)) pts -= dose(l++); return [l, pts]; }
/** Ce qu'on peut greffer sur `id` : même type, et pas dans la main du héros. */
export const cuttings = (bundle, id, held = []) => bundle.filter((o) => o !== id && !held.includes(o) && branch(o).sub === branch(id)?.sub);
/** `main` reçoit les armes `gifts`, qui disparaissent. Renvoie { id, bundle }, ou null si ce n'est pas permis. */
export function greffe(bundle, main, gifts, held = []) {
  const ok = cuttings(bundle, main, held); if (!bundle.includes(main) || !gifts.length || new Set(gifts).size < gifts.length || !gifts.every((o) => ok.includes(o))) return null;
  const b = branch(main), id = graded(b, 0, gifts.reduce((a, o) => a + worth(o), 0)); return { id, bundle: [...new Set(bundle.filter((o) => !gifts.includes(o)).map((o) => (o === main ? id : o)))] };
}
const graded = (b, up, more) => { const pts = Math.min(999999, (b.pts ?? 0) + more); return `${b.id.replace(/\.[0-4](~\d+)?$/, "")}.${Math.min(4, (b.base ?? b.rare) + up)}${pts ? `~${pts}` : ""}`; };
/** La même, un cran de rareté au-dessus. */
export const raised = (id) => graded(branch(id), 1, 0);
