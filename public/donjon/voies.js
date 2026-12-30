// Ce que le joueur choisit et apprend : les compétences de son arbre, et la maîtrise de chaque arme. Aucune des deux n'a de maximum.
/** Les trois parties de l'arbre. each : ce que rapporte chaque point qu'on y met, quelle que soit la compétence. */
export const VOIES = { racines: { name: "Encaisser", each: "+5 de vie" }, bois: { name: "Frapper", each: "+5 % de dégâts" }, feuilles: { name: "Filer", each: "ruée plus fréquente" } };
/** Les compétences : la partie où elles poussent, leur dernier rang, ce qui les ouvre (l'une de `from`, apprise jusqu'au bout), et ce qu'elles font au rang r. La dernière de chaque partie n'a pas de fin. */
export const SKILLS = {
  seve: { voie: "racines", name: "Sève vive", max: 5, from: [], say: (r) => `Tu regagnes ${pc(1.5 * r)} de ta vie à chaque nouvelle salle` },
  ecorce: { voie: "racines", name: "Écorce", max: 5, from: ["seve"], say: (r) => `Tu prends ${3 * r} % de dégâts en moins` },
  baies: { voie: "racines", name: "Baies mûres", max: 5, from: ["seve"], say: (r) => `Les cœurs ramassés soignent ${20 * r} % de plus` },
  ronces: { voie: "racines", name: "Ronces", max: 5, from: ["ecorce"], say: (r) => `Quand on te touche, des ronces font ${10 * r} dégâts autour de toi` },
  calme: { voie: "racines", name: "Sang froid", max: 5, from: ["baies"], say: (r) => `Poison, froid et entraves durent ${12 * r} % moins longtemps` },
  repousse: { voie: "racines", name: "Repousse", max: 5, from: ["ronces", "calme"], say: (r) => `Une fois par partie, tu te relèves avec ${15 + 9 * r} % de ta vie` },
  souche: { voie: "racines", name: "Vieille souche", max: 9999, from: ["repousse"], say: (r) => `+${5 * r} de vie` },
  entaille: { voie: "bois", name: "Entaille", max: 5, from: [], say: (r) => `Le premier coup sur un monstre fait +${15 * r} %` },
  echardes: { voie: "bois", name: "Échardes", max: 5, from: ["entaille"], say: (r) => `Une attaque sur quatre jette ${2 + r} échardes` },
  depart: { voie: "bois", name: "Sur ta lancée", max: 2, from: ["entaille"], say: (r) => `Tu commences chaque partie avec ${r > 1 ? "deux cartes" : "une carte"} au choix` },
  eclats: { voie: "bois", name: "Éclats", max: 5, from: ["echardes"], say: (r) => `Un monstre vaincu éclate : ${5 * r} dégâts autour de lui` },
  achever: { voie: "bois", name: "Coup de grâce", max: 5, from: ["depart"], say: (r) => `Un monstre à moins de ${3 * r} % de vie tombe d'un coup, sauf les chefs` },
  hache: { voie: "bois", name: "Coup de hache", max: 5, from: ["eclats", "achever"], say: (r) => `Une attaque sur cinq fait +${50 + 30 * r} % de dégâts` },
  aubier: { voie: "bois", name: "Cœur de chêne", max: 9999, from: ["hache"], say: (r) => `+${5 * r} % de dégâts` },
  coupantes: { voie: "feuilles", name: "Feuilles coupantes", max: 5, from: [], say: (r) => `Une feuille part toute seule sur le monstre le plus proche : ${3 + r} dégâts` },
  doublon: { voie: "feuilles", name: "Deuxième ruée", max: 3, from: ["coupantes"], say: (r) => `Deux ruées de suite${r > 1 ? `, et la deuxième revient ${r > 2 ? "deux fois" : "un tiers"} plus vite` : ""}` },
  vent: { voie: "feuilles", name: "Vent dans le dos", max: 5, from: ["coupantes"], say: (r) => `Tu cours ${pc(2.5 * r)} plus vite, et le coup après une ruée fait +${15 * r} %` },
  bourrasque: { voie: "feuilles", name: "Bourrasque", max: 5, from: ["doublon"], say: (r) => `Ta ruée lance ${2 + r} feuilles coupantes` },
  volee: { voie: "feuilles", name: "Volée", max: 3, from: ["vent"], say: (r) => `Tes feuilles touchent ${1 + r} monstres à la fois` },
  esquive: { voie: "feuilles", name: "Esquive", max: 5, from: ["bourrasque", "volee"], say: (r) => `${3 * r} % de chances d'éviter un coup` },
  cime: { voie: "feuilles", name: "Cime", max: 9999, from: ["esquive"], say: (r) => `Ruée ${pc(1.5 * r)} plus fréquente, feuilles ${8 * r} % plus coupantes` },
};
const pc = (v) => `${String(v).replace(".", ",")} %`;
/** Peut-on y mettre un point (sans compter ceux qu'il reste) ? */
export const opened = (v, k) => !SKILLS[k].from.length || SKILLS[k].from.some((o) => v[o] >= SKILLS[o].max);
/** Un arbre valable, quoi qu'on reçoive : ce qui n'est pas permis vaut 0.
 * @returns {Record<string, number>} */
export function voiesOf(o) { const v = {}; for (const [k, { max }] of Object.entries(SKILLS)) v[k] = Number.isSafeInteger(o?.[k]) && o[k] > 0 && opened(v, k) ? Math.min(max, o[k]) : 0; return v; }
export const spentOn = (v, voie) => { let n = 0; for (const k in v) if (!voie || SKILLS[k]?.voie === voie) n += v[k]; return n; };

/** Ce que chaque arme apprend à faire, une attaque sur quatre (une sur trois à partir du niveau 12). */
export const GESTES = {
  arc: ["Flèche lourde", "traverse tout, et frappe deux fois plus fort"], fronde: ["Poignée de cailloux", "deux pierres de plus"], arbalete: ["Carreau de foudre", "explose sur sa cible"],
  epee: ["Lame de vent", "le coup s'envole devant toi"], dague: ["Valse", "deux coups tout autour, sans rien craindre"], hache: ["Fente", "la terre se fend devant toi"], lance: ["Javelot", "la lance part et traverse tout"],
  sceptre: ["Constellation", "deux étoiles de plus"], baguette: ["Nuée", "trois lueurs de plus"],
};
export const STYLES = { arc: ["Œil sûr", "+25 % sur les monstres éloignés"], epee: ["Garde haute", "15 % de dégâts en moins"], baton: ["Engourdir", "tes sorts ralentissent les monstres"] };
export const GESTE = 3, STYLE = 7, VITE = 12, FORT = 6; // paliers de maîtrise ; ensuite, le geste gagne 25 % tous les FORT niveaux
/** Monstres à vaincre avec une arme pour passer de `m` au niveau suivant. */
export const lesson = (m) => 25 + 20 * m;
/** Le niveau atteint après `v` monstres, et ce qui est entamé : [niveau, reste]. */
export function mastery(v) { let m = 0; while (v >= lesson(m)) v -= lesson(m++); return [m, v]; }
export const gesture = (m) => (m < GESTE ? 0 : 1 + 0.25 * Math.max(0, Math.floor((m - VITE) / FORT)));
