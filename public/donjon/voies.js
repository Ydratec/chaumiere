// Ce que le joueur choisit et apprend : les trois voies de son arbre, et la maîtrise de chaque arme. Aucune des deux n'a de maximum.
/** Chaque niveau du héros, et chaque graine ancienne, donne un point à mettre dans une voie. steps : [points, nom, effet]. */
export const VOIES = {
  racines: { name: "Racines", desc: "Encaisser", each: "+5 de vie par point", steps: [[3, "Sève vive", "Tu regagnes un peu de vie à chaque nouvelle salle."], [8, "Peau de chêne", "12 % de dégâts en moins."], [15, "Sang froid", "Le poison, le froid et les racines te tiennent deux fois moins longtemps."], [25, "Repousse", "Une fois par partie, tu te relèves et tu repousses tout autour de toi."], [40, "Vieille souche", "Sous un tiers de vie, elle remonte toute seule."]] },
  bois: { name: "Bois", desc: "Frapper", each: "+5 % de dégâts par point", steps: [[3, "Entaille", "Le premier coup sur un monstre fait +50 %."], [8, "Sur ta lancée", "Tu commences chaque partie avec un bonus au choix."], [15, "Échardes", "Une attaque sur quatre jette des échardes tout autour."], [25, "Achever", "Un monstre presque mort tombe d'un seul coup."], [40, "Coup de hache", "Une attaque sur cinq frappe trois fois plus fort."]] },
  feuilles: { name: "Feuilles", desc: "Filer, avec ton animal", each: "Ruée plus fréquente, animal plus fort", steps: [[3, "Les crocs", "Ton animal mord les monstres, en plus de son pouvoir."], [8, "Deuxième ruée", "Tu peux faire deux ruées de suite."], [15, "Vent dans le dos", "Tu cours plus vite, et le coup après une ruée fait +60 %."], [25, "La meute", "Ton animal mord trois monstres à la fois."], [40, "Bourrasque", "Ta ruée lance huit feuilles coupantes."]] },
};
/** Au-delà du dernier palier : un bonus de départ de plus tous les vingt points. */
export const LATE = 20, late = (n) => Math.max(0, Math.floor((n - 40) / LATE));
export const voiesOf = (o) => Object.fromEntries(Object.keys(VOIES).map((k) => [k, Number.isSafeInteger(o?.[k]) && o[k] > 0 ? o[k] : 0]));
export const spentOn = (v) => Object.values(v).reduce((a, b) => a + b, 0);

/** Ce que chaque arme apprend à faire, une attaque sur quatre (une sur trois à partir du niveau 12). */
export const GESTES = {
  arc: ["Flèche lourde", "traverse tout, et frappe deux fois plus fort"], fronde: ["Poignée de cailloux", "deux pierres de plus"], arbalete: ["Carreau de foudre", "explose sur sa cible"], harpe: ["Accord", "des notes partent tout autour"],
  epee: ["Lame de vent", "le coup s'envole devant toi"], dague: ["Valse", "deux coups tout autour, sans rien craindre"], hache: ["Fente", "la terre se fend devant toi"], lance: ["Javelot", "la lance part et traverse tout"],
  sceptre: ["Constellation", "deux étoiles de plus"], torche: ["Braises", "le sol brûle là où ça tombe"], baguette: ["Nuée", "trois lueurs de plus"], crosse: ["Orage", "la foudre tombe sur trois monstres"],
};
export const STYLES = { arc: ["Œil sûr", "+25 % sur les monstres éloignés"], epee: ["Garde haute", "15 % de dégâts en moins"], baton: ["Engourdir", "tes sorts ralentissent les monstres"] };
export const GESTE = 3, STYLE = 7, VITE = 12, FORT = 6; // paliers de maîtrise ; ensuite, le geste gagne 25 % tous les FORT niveaux
/** Monstres à vaincre avec une arme pour passer de `m` au niveau suivant. */
export const lesson = (m) => 25 + 20 * m;
/** Le niveau atteint après `v` monstres, et ce qui est entamé : [niveau, reste]. */
export function mastery(v) { let m = 0; while (v >= lesson(m)) v -= lesson(m++); return [m, v]; }
export const gesture = (m) => (m < GESTE ? 0 : 1 + 0.25 * Math.max(0, Math.floor((m - VITE) / FORT)));
