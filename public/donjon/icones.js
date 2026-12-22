// Les logos des bonus : chacun est fait de petits bouts de bois, avec une seule couleur pour ce qu'on imagine.
const wood = (d) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#2a1c18" stroke-width="6.4"/><path d="${d}" stroke="#8a5a36" stroke-width="4"/><path d="${d}" stroke="#c99763" stroke-width="1.2" transform="translate(-.5 -.8)"/></g>`;
const fill = (d, c) => `<path d="${d}" fill="${c}" stroke="#2a1c18" stroke-width="1.6" stroke-linejoin="round"/>`;
const line = (d, c, w = 3.4, dash = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
const leaf = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})">${fill("M0 0Q5 -6 12 0Q5 6 0 0Z", "#7fae4e")}</g>`;
const ICONS = {
  // pouvoirs
  double: ["#cfeee0", wood("M9 33L25 17M20 41L36 25") + fill("M31 11L28.5 21.500L20.5 13.500Z", "#2f9c80") + fill("M42 19L39.5 29.500L31.5 21.500Z", "#2f9c80")],
  rebond: ["#d5e6f7", wood("M8 39H40") + line("M9 12L22 32L33 15", "#3f8fd0", 3.6, "5 5.5") + fill("M38 7L37 18.500L28.5 13Z", "#3f8fd0")],
  feu: ["#ffe0c2", fill("M24 5C27 13 36 17 34 27C33 33 28 35 24 35C19 35 14 32 14 26C14 21 18 20 18 14C21 16 22 18 22 20C25 16 25 11 24 5Z", "#ef7d3a") + fill("M24 21C26 25 29 26 28 30C27 33 21 33 20 30C19 27 23 26 24 21Z", "#ffd27d") + wood("M11 41L37 34M11 34L37 41")],
  glace: ["#dcebfb", wood("M24 8V40M10 16L38 32M38 16L10 32") + line("M19 10L24 15L29 10M19 38L24 33L29 38M9 22L15.5 19L14 12M39 26L32.5 29L34 36M39 22L32.5 19L34 12M9 26L15.5 29L14 36", "#5b9fe0", 2.8)],
  vol: ["#fbd9d6", fill("M24 41C10 31 7 25 8 19C9 12 19 10 24 18C29 10 39 12 40 19C41 25 38 31 24 41Z", "#dd5247") + wood("M24 33V9M24 25L31 19") + leaf(24, 10, -35)],
  vitesse: ["#fdeebb", line("M28 7L14 25H27L19 41", "#f2b92f", 13) + wood("M28 7L14 25H27L19 41")],
  // pouvoirs des compagnons
  griffe: ["#fbdccb", wood("M7 33L41 25") + fill("M17 6Q9 22 9 41Q19 25 17 6Z", "#e8643c") + fill("M28 5Q20 22 20 43Q31 25 28 5Z", "#e8643c") + fill("M39 6Q31 22 31 41Q42 25 39 6Z", "#e8643c")],
  aboie: ["#efe0f7", fill("M5 17L8 7L15 12Q22 12 24 18L31 21Q32 25 28 26L22 27L28 31Q26 36 19 35L17 42H5Q3 28 5 17Z", "#a37adb") + '<circle cx="17" cy="19" r="1.9" fill="#2a1c18"/><circle cx="30" cy="22" r="2" fill="#2a1c18"/>' + wood("M35 18Q38 25 34 32M41 12Q47 25 40 38")],
  soin: ["#dcf1d3", wood("M24 11V39M10 25H38") + leaf(25, 12, -30) + leaf(37, 24, -70) + leaf(12, 27, 100)],
  bouclier: ["#fbebc4", fill("M24 6L39 11V23C39 33 32 39 24 43C16 39 9 33 9 23V11Z", "#e6b242") + wood("M24 14V34M16 22H32")],
  souffle: ["#d6eef0", wood("M8 19H29Q37 19 36 12Q33 7 28 11M8 27H36Q43 28 40 35Q36 39 32 35") + line("M8 35H23", "#3f9aa3", 3.6)],
  esquive: ["#e9def8", line("M24 8A16 16 0 1 0 24 40A16 16 0 1 0 24 8", "#8d5fd0", 3, "4 5.5") + wood("M12 37Q22 33 23 24T36 11") + fill("M41 7L38.5 17.500L31 9.500Z", "#8d5fd0")],
};
export const icon = (k) => { const [, d] = ICONS[k], e = document.createElement("span"); e.className = "logo"; e.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 .8C33 .4 45 7 47 18C49.500 31 41 46 27 47.300C12 48.500 1.500 38 .9 25C.4 11 11 1.400 24 .8Z" fill="#6d4a33"/><path d="M24 3.200C32 3 42.500 8.500 44.500 19C46.500 30 39 43.500 27 44.800C13.500 46 4 36.500 3.400 25C3 12.500 12.500 3.700 24 3.200Z" fill="#ecd3a4"/><g fill="none" stroke="#c89f68" stroke-width="1" opacity=".75"><path d="M24 7C31 7 39.500 12 41 20C42.500 29 36.500 39.500 27 41C16 42 8 34 7.300 25C7 15 14 7.500 24 7Z"/><path d="M25 12C31 12 36 16 36.500 22C37 29 32 35.500 26 36C18 36.500 13 31 12.500 25C12.500 18 17 12.500 25 12Z"/></g><g transform="translate(4.3 4.3) scale(.82)">${d}</g></svg>`; return e; }; // innerHTML : uniquement les dessins ci-dessus
