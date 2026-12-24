// Les petits signes du jeu, en bois ou au trait.
const NS = "http://www.w3.org/2000/svg";
/** Un tracé en bois : creux, écorce, reflet. Couleurs : variables CSS --creux, --bois, --reflet. */
const twig = (d, w = 1.15) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="var(--creux)" stroke-width="${w * 1.45}"/><path d="${d}" stroke="var(--bois)" stroke-width="${w}"/><path d="${d}" stroke="var(--reflet)" stroke-width="${w * 0.26}" transform="translate(${-w * 0.14} ${-w * 0.2})"/></g>`;
const svg = (box, inner) => { const e = document.createElementNS(NS, "svg"); e.setAttribute("viewBox", box); e.setAttribute("aria-hidden", "true"); e.innerHTML = inner; return e; };
const trait = (d) => ["0 0 32 32", `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`];
const SIGN = {
  avant: ["0 0 12 16", twig("M9 2L3 8L9 14", 2)], apres: ["0 0 12 16", twig("M3 2L9 8L3 14", 2)], pause: ["0 0 14 16", twig("M4 2L3.600 14M10.200 2.300L10.500 14", 2.3)],
  fagot: ["0 0 48 40", twig("M8 30L40 8M7 22L42 15M9 13L41 27M6 26L43 20M10 34L38 5", 3.6) + '<path d="M20 11Q28 20 23 31M24 9Q32 19 27 30" fill="none" stroke="var(--accent)" stroke-width="2.600" stroke-linecap="round"/>'],
  casser: ["0 0 48 40", twig("M4 30L21 20M27 17L43 6M12 25L9 14M35 12L41 21", 4.4) + '<path d="M20 15L23.500 18.500L22 21L25.500 22.500L24.500 26M25 11L26 15M19 27L21.500 25M29 23L32 25" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'],
  arbre: ["0 0 48 48", twig("M24 46Q23 34 24 24M24 34L14 25M24 29L34 19M24 25L20 13M18 47L24 42L31 47", 3.4) + [[14, 24, 200], [33, 19, -30], [20, 13, 250], [24, 23, -70], [14, 24, 120], [34, 19, 50], [20, 13, 320]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0Q5 -6 13 0Q5 6 0 0Z" fill="#7fae4e" stroke="#4d7433" stroke-width="1"/>`).join("")],
  forge: ["0 0 48 40", '<path d="M3 13H40Q46 13 47 9V17Q42 24 31 24L34 34H12L15 24Q5 23 3 13Z" fill="#6d5a55" stroke="#3a2c2a" stroke-width="1.800" stroke-linejoin="round"/><path d="M5 14.500H41" stroke="#a8948d" stroke-width="2" stroke-linecap="round"/><path d="M22 9L20 2M28 8L31 1M16 9L11 4" stroke="#e9862f" stroke-width="2.400" stroke-linecap="round"/>'],
  seve: ["0 0 20 26", '<path d="M10 1.500C12 8 18.500 12 18 18C17.500 23 13.500 25 10 25C6 25 2 22.500 2 17.500C2 12 8 8 10 1.500Z" fill="#e9a432" stroke="#8d5c1a" stroke-width="1.300"/><path d="M6 17.500Q6.500 21 9.500 21.800" fill="none" stroke="#ffe7ac" stroke-width="1.800" stroke-linecap="round"/>'],
  carte: trait("M4 27L12 8L17 18L21 12L28 27ZM22 6a2 2 0 1 0 .1 0"), heros: trait("M16 29C9 25 6 20 6 14C6 9 10 7 16 7S26 9 26 14C26 20 23 25 16 29ZM8 8Q4 6 4 2M24 8Q28 6 28 2M12 15v3M20 15v3"),
  charme: trait("M16 11A9 9 0 1 0 16.100 11ZM16 15.500L18 19L21.500 20L18 21.500L16 25L14 21.500L10.500 20L14 19ZM10 11Q10 3 16 3T22 11"), enclume: trait("M4 11H22Q27 11 28 8V14Q25 19 19 19L21 26H9L11 19Q5 18 4 11ZM13 6L11 2M18 6L20 2"),
  carnet: trait("M7 4H23Q26 4 26 7V28H9Q6 28 6 25V7Q6 4 9 4M6 25Q6 22 9 22H26M12 10H20M12 15H18"), verrou: trait("M8 14H24V27H8ZM11 14V10Q11 5 16 5T21 10V14M16 19V22"),
  ruee: trait("M4 11H14M2 17H12M5 23H13M16 26C24 25 29 19 28 7C20 8 15 14 16 26ZM16 26Q20 17 25 12"), masque: trait("M16 28C9 24 6 19 6 12Q3 9 4 3Q9 8 16 8T28 3Q29 9 26 12C26 19 23 24 16 28ZM11 14L14 18M21 14L18 18"),
};
export const sign = (k) => svg(...SIGN[k]);
