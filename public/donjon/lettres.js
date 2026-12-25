// Les petits signes du jeu, à l'encre.
const NS = "http://www.w3.org/2000/svg";
const svg = (box, inner) => { const e = document.createElementNS(NS, "svg"); e.setAttribute("viewBox", box); e.setAttribute("aria-hidden", "true"); e.innerHTML = inner; return e; };
const trait = (d) => ["0 0 32 32", `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`];
const plein = (d) => ["0 0 32 32", `<path d="${d}" fill="currentColor"/>`];
const SIGN = {
  avant: plein("M23 4L8 15.500L22 28L19 16Z"),
  croix: plein("M8 5L16 13L24 5L27 8L19 16L27 24L24 27L16 19L8 27L5 24L13 16L5 8Z"),
  apres: plein("M9 4L24 15.500L10 28L13 16Z"),
  pause: plein("M8 6L13 5L12.500 27L8.500 26ZM19 5.500L24 6.500L23.500 26L19.500 27Z"),
  son2: plein("M4 12H10L18 5V27L10 20H4ZM21.500 10.500Q26 16 21.500 21.500L23 23Q29.500 16 23 9Z"), son1: plein("M4 12H10L18 5V27L10 20H4ZM22 14H28V18H22Z"), son0: plein("M4 12H10L18 5V27L10 20H4ZM21 11L23 9L30 21L28 23Z"),
  seve: ["0 0 20 26", '<path d="M10 1.500C12 8 18.500 12 18 18C17.500 23 13.500 25 10 25C6 25 2 22.500 2 17.500C2 12 8 8 10 1.500Z" fill="#e9a432" stroke="#8d5c1a" stroke-width="1.300"/><path d="M6 17.500Q6.500 21 9.500 21.800" fill="none" stroke="#ffe7ac" stroke-width="1.800" stroke-linecap="round"/>'],
  ruee: trait("M4 11H14M2 17H12M5 23H13M16 26C24 25 29 19 28 7C20 8 15 14 16 26ZM16 26Q20 17 25 12"),
  masque: trait("M16 28C9 24 6 19 6 12Q3 9 4 3Q9 8 16 8T28 3Q29 9 26 12C26 19 23 24 16 28ZM11 14L14 18M21 14L18 18"),
};
export const sign = (k) => svg(...SIGN[k]);
