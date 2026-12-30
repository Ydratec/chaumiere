// Les reliques : cinq places au plus, pour une partie. Elles regardent les cartes déjà prises et changent les dégâts, l'une après l'autre, de gauche à droite.
// Pur, sans affichage : partagé par le navigateur et le serveur, comme sim.js.
import { FUSIONS, kindOf } from "./cartes.js";

export const PLACES = 5;
const pct = (v) => `+${Math.round(v * 100)} %`, fois = (v) => `×${String(Math.round(v * 100) / 100).replace(".", ",")}`;
/** from : l'étape de l'histoire à partir de laquelle on peut la trouver. add(c, p, st) : ce qu'elle ajoute aux dégâts (0.1 = +10 %). mul : par combien elle multiplie ce qui précède. coup : comme mul, mais seulement au moment où un coup porte (f : le monstre). Les autres changent une règle, dans sim.js. c : les comptes de tally_. */
export const RELIQUES = {
  "r-dents": { name: "Collier de dents", desc: "+10 % de dégâts par carte rouge prise.", add: (c) => 0.1 * c.frappe },
  "r-mousse": { name: "Mousse vive", desc: "+12 % de dégâts par carte verte prise.", add: (c) => 0.12 * c.nature },
  "r-galet": { name: "Galet bleu", desc: "+16 % de dégâts par carte bleue prise.", add: (c) => 0.16 * c.vie },
  "r-piece": { name: "Pièce trouée", from: 46, desc: "+30 % de dégâts par carte jaune prise.", add: (c) => 0.3 * c.chance },
  "r-besace": { name: "Besace", desc: "+6 % de dégâts par carte prise, quelle que soit sa couleur.", add: (c) => 0.06 * c.tout },
  "r-nid": { name: "Nid de ronces", from: 94, desc: "+45 % de dégâts par ronce prise. Glisse trois ronces dans ton deck.", add: (c) => 0.45 * c.ombre },
  "r-lanterne": { name: "Lanterne", desc: "+4 % de dégâts par salle passée.", add: (c, p, st) => 0.04 * Math.max(0, Math.floor(st.room) - 1) },
  "r-crochet": { name: "Crochet", desc: "+2 % de dégâts par monstre vaincu, jusqu'à +60 %. Un coup reçu, et tout repart de zéro.", add: (c, p) => 0.02 * Math.min(30, p.serie) },
  "r-jumeaux": { name: "Masques jumeaux", desc: "×1,15 pour chaque carte prise au moins deux fois.", mul: (c) => 1.15 ** c.paires },
  "r-couleurs": { name: "Ruban tressé", from: 31, desc: "×1,5 si tu as pris une rouge, une verte et une bleue.", mul: (c) => (c.frappe && c.nature && c.vie ? 1.5 : 1) },
  "r-voile": { name: "Voile uni", from: 54, desc: "×1,4 tant que tes cartes n'ont pas plus de deux couleurs.", mul: (c) => (c.sortes <= 2 ? 1.4 : 1) },
  "r-poing": { name: "Main fermée", from: 61, desc: "×1,5 tant que tu as pris six cartes ou moins.", mul: (c) => (c.tout <= 6 ? 1.5 : 1) },
  "r-noeud": { name: "Nœud", from: 83, desc: "×1,3 par fusion de cartes.", mul: (c) => 1.3 ** c.unions },
  "r-souffle": { name: "Dernier souffle", from: 72, desc: "×2 quand il te reste moins d'un tiers de ta vie.", mul: (c, p) => (p.hp < p.max / 3 ? 2 : 1) },
  "r-tambour": { name: "Tambour fêlé", from: 25, desc: "Un coup sur cinq fait ×3.", coup: (p) => (p.bat % 5 === 0 ? 3 : 1), mot: "×3" },
  "r-corne": { name: "Corne brisée", desc: "×1,5 contre les chefs et les champions.", coup: (p, f, boss) => (boss || f.el ? 1.5 : 1), mot: "×1,5" },
  "r-miroir": { name: "Miroir d'eau", from: 121, desc: "Copie la relique placée à sa droite." },
  "r-greffon": { name: "Greffon", from: 136, desc: "+2 % de dégâts par niveau de ton arme.", add: (c, p) => 0.02 * p.lv },
  "r-sablier": { name: "Sablier", from: 157, desc: "×1,5 pendant les 8 premières secondes de chaque salle.", mul: (c, p, st) => (st.t - st.debut < 8 ? 1.5 : 1) },
  "r-soleil": { name: "Soleil d'or", from: 191, desc: "×1,25 par carte dorée prise.", mul: (c, p) => 1.25 ** Object.values(p.pd).reduce((a, v) => a + v, 0) },
  "r-coquille": { name: "Coquille double", from: 106, desc: "Une carte prise sur trois compte double." },
  "r-eponge": { name: "Éponge", desc: "Chaque carte prise te rend 15 % de ta vie." },
  "r-peau": { name: "Peau tannée", from: 38, desc: "Tu encaisses 5 % de moins par carte bleue prise, jusqu'à 40 %." },
};
export const isRelique = (k) => typeof k === "string" && Object.hasOwn(RELIQUES, k);
/** Ce que les reliques regardent. `pris` : les cartes prises dans la partie, dans l'ordre. */
export function comptes(pris, powers) {
  const c = { frappe: 0, nature: 0, vie: 0, chance: 0, ombre: 0, tout: pris.length, paires: 0, sortes: 0, unions: 0 }, seen = {};
  for (const k of pris) { c[kindOf(k)]++; seen[k] = (seen[k] ?? 0) + 1; }
  for (const k in seen) if (seen[k] > 1 && k !== "ronce") c.paires++;
  for (const f of ["frappe", "nature", "vie", "chance"]) if (c[f]) c.sortes++;
  for (const q in FUSIONS) if (FUSIONS[q].of.every((o) => powers[o])) c.unions++;
  return c;
}
/** La relique qui agit vraiment à cette place : un miroir prend celle de droite. */
export const vraie = (rel, i) => { while (rel[i] === "r-miroir") i++; return rel[i] ?? ""; };
/** Combien de fois une règle s'applique (deux avec un miroir). */
export const porte = (p, k) => { let c = 0; for (let i = 0; i < p.rel.length; i++) if (vraie(p.rel, i) === k) c++; return c; };
/** Par combien les dégâts sont multipliés. f : le monstre touché, pour les reliques qui n'agissent qu'au moment du coup. */
export function force(st, p, f = null, boss = false) {
  let v = p.force;
  for (let i = 0; i < p.rel.length; i++) { const R = RELIQUES[vraie(p.rel, i)]; if (!R) continue; if (R.add) v += R.add(p.compte, p, st); else if (R.mul) v *= R.mul(p.compte, p, st); else if (R.coup && f) v *= R.coup(p, f, boss); }
  return v;
}
/** Le même calcul, pas à pas, pour l'écran : [{ mot, v }] une entrée par relique. */
export function detail(st, p) {
  let v = p.force; return p.rel.map((_, i) => { const R = RELIQUES[vraie(p.rel, i)]; let mot = R?.mot ?? "";
    if (R?.add) { const a = R.add(p.compte, p, st); v += a; mot = pct(a); } else if (R?.mul) { const m = R.mul(p.compte, p, st); v *= m; mot = fois(m); } return { mot, v }; });
}
export { fois };
