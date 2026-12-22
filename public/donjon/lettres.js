// L'écriture du jeu : des lettres faites de petits bouts de bois. Grille de 4 × 6, chaque trait est une suite de points « xy ».
const G = {
  A: "062046 1434", B: "0006 0030413303 3344453606", C: "4130100105163645", D: "0006 002042442606", E: "40000646 0333", F: "400006 0333", G: "41301001051636454323", H: "0006 4046 0343", I: "0006", J: "3035261605", K: "0006 400346", L: "000646", M: "0600234046",
  N: "06004640", O: "103041453616050110", P: "06003041423303", Q: "103041453616050110 3446", R: "06003041423303 2346", S: "413010010213334445361605", T: "0040 2026", U: "000516364540", V: "002640", W: "0016233640", X: "0046 4006", Y: "002340 2326", Z: "00400646", "-": "0323", "!": "0004 0506",
};
const SIGNS = { "\u0301": "M1.4 -1L2.8 -2.2", "\u0300": "M2.6 -1L1.2 -2.2", "\u0302": "M1 -1L2 -2.2L3 -1", "\u0327": "M2 6L1.6 7.4" };
export const NS = "http://www.w3.org/2000/svg";
/** Un tracé en bois : creux, écorce, reflet. Couleurs : variables CSS --creux, --bois, --reflet. */
export const twig = (d, w = 1.15) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="var(--creux)" stroke-width="${w * 1.45}"/><path d="${d}" stroke="var(--bois)" stroke-width="${w}"/><path d="${d}" stroke="var(--reflet)" stroke-width="${w * 0.26}" transform="translate(${-w * 0.14} ${-w * 0.2})"/></g>`;
const svg = (box, inner) => { const e = document.createElementNS(NS, "svg"); e.setAttribute("viewBox", box); e.setAttribute("aria-hidden", "true"); e.innerHTML = inner; return e; };
/** Écrit `text` dans `e` ; les lecteurs d'écran lisent le texte normal. */
export function write(e, text) {
  let n = 0; e.classList.add("lettres"); e.setAttribute("aria-label", text); if (!/^H\d$/.test(e.tagName) && e.tagName !== "BUTTON") e.setAttribute("role", "text");
  e.replaceChildren(...text.normalize("NFD").toUpperCase().split(/\s+/).map((word) => {
    let x = 0, d = "", wide = 0;
    for (const c of word) {
      if (SIGNS[c]) { d += SIGNS[c].replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${x - wide - 1.9 + Number(a) + (wide - 4) / 2} ${b}`); continue; }
      if (c === "'" || c === "’") { d += `M${x + 0.6} -.4L${x} 1.4`; x += 2.2; wide = 0.6; continue; }
      if (!G[c]) continue; wide = 0;
      for (const s of G[c].split(" ")) for (let i = 0; i < s.length; i += 2) { const w = () => (((++n * 7919) % 11) - 5) * 0.035, a = Number(s[i]); wide = Math.max(wide, a); d += `${i ? "L" : "M"}${(x + a + w()).toFixed(2)} ${(Number(s[i + 1]) + w()).toFixed(2)}`; }
      x += wide + 1.9;
    }
    return svg(`-1 -2.9 ${(x + 0.1).toFixed(1)} 10.2`, twig(d));
  }));
  return e;
}
const SIGN = {
  avant: ["0 0 12 16", twig("M9 2L3 8L9 14", 2)], apres: ["0 0 12 16", twig("M3 2L9 8L3 14", 2)], pause: ["0 0 14 16", twig("M4 2L3.600 14M10.200 2.300L10.500 14", 2.3)],
  fagot: ["0 0 48 40", twig("M8 30L40 8M7 22L42 15M9 13L41 27M6 26L43 20M10 34L38 5", 3.6) + '<path d="M20 11Q28 20 23 31M24 9Q32 19 27 30" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round"/>'],
  casser: ["0 0 48 40", twig("M4 30L21 20M27 17L43 6M12 25L9 14M35 12L41 21", 4.4) + '<path d="M20 15L23.500 18.500L22 21L25.500 22.500L24.500 26M25 11L26 15M19 27L21.500 25M29 23L32 25" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'],
  arbre: ["0 0 48 48", twig("M24 46Q23 34 24 24M24 34L14 25M24 29L34 19M24 25L20 13M18 47L24 42L31 47", 3.4) + [[14, 24, 200], [33, 19, -30], [20, 13, 250], [24, 23, -70], [14, 24, 120], [34, 19, 50], [20, 13, 320]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0Q5 -6 13 0Q5 6 0 0Z" fill="#7fae4e" stroke="#4d7433" stroke-width="1"/>`).join("")],
  forge: ["0 0 48 40", '<path d="M3 13H40Q46 13 47 9V17Q42 24 31 24L34 34H12L15 24Q5 23 3 13Z" fill="#6d5a55" stroke="#3a2c2a" stroke-width="1.800" stroke-linejoin="round"/><path d="M5 14.500H41" stroke="#a8948d" stroke-width="2" stroke-linecap="round"/><path d="M22 9L20 2M28 8L31 1M16 9L11 4" stroke="#e9862f" stroke-width="2.400" stroke-linecap="round"/>'],
  seve: ["0 0 20 26", '<path d="M10 1.500C12 8 18.500 12 18 18C17.500 23 13.500 25 10 25C6 25 2 22.500 2 17.500C2 12 8 8 10 1.500Z" fill="#e9a432" stroke="#8d5c1a" stroke-width="1.300"/><path d="M6 17.500Q6.500 21 9.500 21.800" fill="none" stroke="#ffe7ac" stroke-width="1.800" stroke-linecap="round"/>'],
  pas: ["0 0 14 26", twig("M7.300 2L6.700 24", 3)], fait: ["0 0 14 26", twig("M7.300 9L6.700 24", 3) + '<path d="M7 9Q1 5 6 0Q12 4 7 9Z" fill="#7fae4e" stroke="#4d7433" stroke-width=".8"/>'],
  boss: ["0 0 26 26", '<path d="M13 25Q5 21 5 12Q1 9 1.500 2Q6 7 13 6.500Q20 7 24.500 2Q25 9 21 12Q21 21 13 25Z" fill="var(--bois)" stroke="var(--creux)" stroke-width="1.300" stroke-linejoin="round"/><path d="M8 13L11.500 15.500M18 13L14.500 15.500" stroke="#ffe3a0" stroke-width="2.200" stroke-linecap="round"/>'],
};
export const sign = (k) => svg(...SIGN[k]);
