// Les logos des bonus et des charmes : du bois à l'encre, et une seule couleur pour ce qu'on imagine.
const wood = (d) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#0c0a14" stroke-width="6.4"/><path d="${d}" stroke="#b07c4a" stroke-width="4"/></g>`;
const fill = (d, c) => `<path d="${d}" fill="${c}" stroke="#0c0a14" stroke-width="1.6" stroke-linejoin="round"/>`;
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
  // les voies de l'arbre
  "v-racines": ["", wood("M24 6V22M24 22Q12 24 10 40M24 22Q36 24 38 40M24 22V42M17 27Q8 27 5 34M31 27Q40 27 43 34") + leaf(25, 9, -20)],
  "v-bois": ["", wood("M9 40L31 15") + fill("M25 7Q38 5 42 18Q36 25 31 22L24 15Q22 10 25 7Z", "#c9d2dc") + line("M29 11Q36 11 38 18", "#ffffff", 2) + line("M8 21L13 24M6 29L12 30M22 40L20 34M31 38L26 33", "#e8b84e", 2.6)],
  "v-feuilles": ["", wood("M7 41Q21 32 30 17") + leaf(13, 36, -110) + leaf(20, 30, -5) + leaf(23, 26, -120) + leaf(28, 20, 0) + leaf(30, 17, -70) + line("M34 34H43M30 40H40", "#7fd0c4", 2.6)],
  "graine-or": ["", fill("M24 6C35 13 38 25 32 35Q24 44 16 35C10 25 13 13 24 6Z", "#e8b84e") + line("M24 11Q17 22 21 36M24 11Q31 22 27 36", "#8d5c1a", 1.8) + leaf(24, 8, -40)],
  // pouvoirs des compagnons
  griffe: ["#fbdccb", wood("M7 33L41 25") + fill("M17 6Q9 22 9 41Q19 25 17 6Z", "#e8643c") + fill("M28 5Q20 22 20 43Q31 25 28 5Z", "#e8643c") + fill("M39 6Q31 22 31 41Q42 25 39 6Z", "#e8643c")],
  aboie: ["#efe0f7", fill("M5 17L8 7L15 12Q22 12 24 18L31 21Q32 25 28 26L22 27L28 31Q26 36 19 35L17 42H5Q3 28 5 17Z", "#a37adb") + '<circle cx="17" cy="19" r="1.9" fill="#2a1c18"/><circle cx="30" cy="22" r="2" fill="#2a1c18"/>' + wood("M35 18Q38 25 34 32M41 12Q47 25 40 38")],
  soin: ["#dcf1d3", wood("M24 11V39M10 25H38") + leaf(25, 12, -30) + leaf(37, 24, -70) + leaf(12, 27, 100)],
  bouclier: ["#fbebc4", fill("M24 6L39 11V23C39 33 32 39 24 43C16 39 9 33 9 23V11Z", "#e6b242") + wood("M24 14V34M16 22H32")],
  souffle: ["#d6eef0", wood("M8 19H29Q37 19 36 12Q33 7 28 11M8 27H36Q43 28 40 35Q36 39 32 35") + line("M8 35H23", "#3f9aa3", 3.6)],
  esquive: ["#e9def8", line("M24 8A16 16 0 1 0 24 40A16 16 0 1 0 24 8", "#8d5fd0", 3, "4 5.5") + wood("M12 37Q22 33 23 24T36 11") + fill("M41 7L38.5 17.500L31 9.500Z", "#8d5fd0")],
  // le reste des bonus
  epines: ["", fill("M24 5L28 17L24 21L20 17Z", "#8fbf5c") + fill("M43 24L31 28L27 24L31 20Z", "#8fbf5c") + fill("M24 43L20 31L24 27L28 31Z", "#8fbf5c") + fill("M5 24L17 20L21 24L17 28Z", "#8fbf5c") + line("M36 12A17 17 0 0 1 41 18M12 36A17 17 0 0 1 7 30", "#d9efb0", 2.4)],
  foudre: ["", fill("M29 4L11 26H22L17 44L37 20H25Z", "#8fb8ff") + line("M26 10L17 22", "#ffffff", 2)],
  venin: ["", fill("M24 5C28 16 37 20 36 30C35 38 30 42 24 42S13 38 12 30C11 20 20 16 24 5Z", "#8fc94a") + '<circle cx="20" cy="29" r="3" fill="#0c0a14"/><circle cx="28" cy="29" r="3" fill="#0c0a14"/>' + line("M20 36Q24 34 28 36", "#0c0a14", 2)],
  critique: ["", line("M24 6A18 18 0 1 0 24.100 6M24 2V12M24 36V46M2 24H12M36 24H46", "#e8b84e", 2.6) + fill("M24 14L27 21L34 24L27 27L24 34L21 27L14 24L21 21Z", "#ffe6a6")],
  armure: ["", fill("M10 10Q24 3 38 10V24Q37 36 24 43Q11 36 10 24Z", "#8c9ac4") + line("M24 9V40M12 20Q24 26 36 20", "#dfe6fb", 2)],
  vigueur: ["", fill("M24 41C10 31 7 25 8 19C9 12 19 10 24 18C29 10 39 12 40 19C41 25 38 31 24 41Z", "#e0606a") + line("M24 21V33M18 27H30", "#fff1ea", 3.4)],
  aimant: ["", line("M11 10V25A13 13 0 0 0 37 25V10", "#dd5247", 8) + line("M11 9V12M37 9V12", "#f4ead6", 8) + line("M18 7L21 10M30 7L27 10M24 5V9", "#ffe6a6", 2)],
  perce: ["", line("M17 9A15 15 0 0 0 17 39M31 9A15 15 0 0 1 31 39", "#7fd0c4", 2.6) + wood("M5 24H33") + fill("M45 24L32 17L35 24L32 31Z", "#d8fff4")],
  dos: ["", wood("M12 24H36") + fill("M4 24L15 16V32Z", "#c69af0") + fill("M44 24L33 16V32Z", "#f4ead6")],
  second: ["", line("M12 14A15 15 0 1 1 9 27", "#f2c964", 3) + fill("M18 6L8 14L20 18Z", "#f2c964") + leaf(24, 34, -90) + leaf(24, 28, -30) + leaf(24, 28, 205)],
  rage: ["", fill("M24 43C14 38 9 31 9 21Q4 16 6 6Q13 14 24 14T42 6Q44 16 39 21C39 31 34 38 24 43Z", "#c4452f") + line("M15 22L21 27M33 22L27 27", "#ffe6a6", 3)],
  elan: ["", line("M5 15H19M3 24H16M7 33H18", "#7fd0f0", 2.8) + fill("M20 41C34 38 44 27 42 7C28 9 19 20 20 41Z", "#bfe8fa") + line("M20 41Q28 26 37 14", "#3a6f8c", 2)],
  floraison: ["", [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 24 24)">${fill("M24 23Q15 14 24 5Q33 14 24 23Z", "#f0a0b8")}</g>`).join("") + '<circle cx="24" cy="24" r="4.600" fill="#ffe08a" stroke="#0c0a14" stroke-width="1.400"/>'],
  garde: ["", fill("M24 5L39 11V23C39 33 32 39 24 43C16 39 9 33 9 23V11Z", "#5f86c8") + fill("M24 14L32 24L24 34L16 24Z", "#dcebfb")],
  brasier: ["", wood("M24 44V28") + fill("M24 3C28 11 40 17 37 27C35 35 29 36 24 36S13 35 11 27C9 18 18 17 17 9C21 11 23 14 23 17C26 13 25 8 24 3Z", "#ef6a2e") + leaf(20, 27, -60) + leaf(28, 30, -130)],
  grele: ["", fill("M28 3L14 21H23L19 33L34 15H25Z", "#8fb8ff") + line("M12 34V44M8 36L16 42M16 36L8 42M34 32V42M30 34L38 40M38 34L30 40", "#e6f5ff", 2.2)],
  sangsue: ["", fill("M24 4C29 16 38 21 37 31C36 39 30 43 24 43S12 39 11 31C10 21 19 16 24 4Z", "#b8324a") + line("M19 30Q20 36 25 37", "#ffc4c4", 2.4) + leaf(24, 12, -20)],
  roncier: ["", line("M24 7A17 17 0 1 0 24.100 7", "#8a5a36", 5) + [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 24 24)">${fill("M24 0L27 9H21Z", "#a9d26a")}</g>`).join("") + fill("M24 16L32 24L24 32L16 24Z", "#dcf1d3")],
  // sanctuaire
  "a-soin": ["", fill("M7 25H41Q40 39 24 41Q8 39 7 25Z", "#5f7fae") + line("M12 26Q18 30 24 26T36 26", "#d6eef8", 2.4) + leaf(24, 20, -90) + line("M16 18V10M32 18V12", "#a9dcf0", 2.6)],
  "p-lame": ["", fill("M6 38L30 8L42 4L40 16L12 42Z", "#4a3350") + line("M11 38L38 8", "#c2314f", 2.4) + line("M5 28L18 42", "#f0677a", 4)],
  "p-sang": ["", fill("M24 4Q38 22 38 31Q37 44 24 44T10 31Q10 22 24 4Z", "#c2314f") + line("M17 30Q18 37 24 38", "#ffb9c0", 3)],
  "p-fievre": ["", fill("M26 3L10 27H22L18 45L38 19H26Z", "#f0677a") + line("M8 10L13 15M40 34L35 30", "#c2314f", 3)],
  "p-ombre": ["", fill("M24 4Q38 6 38 24V44L31 38L24 44L17 38L10 44V24Q10 6 24 4Z", "#4a3350") + line("M18 21V26M30 21V26", "#f0677a", 4)],
  "p-faim": ["", fill("M24 6Q35 20 35 27Q34 36 24 36T13 27Q13 20 24 6Z", "#e9862f") + line("M24 36V45M24 38L14 45M24 38L34 45", "#c2314f", 3)],
  "p-non": ["", line("M12 12L36 36M36 12L12 36", "#a99bb0", 4)],
  "a-force": ["", fill("M6 38L30 8L42 4L40 16L12 42Z", "#dfe6fb") + line("M11 38L38 8", "#8c9ac4", 2) + line("M5 28L18 42", "#e8b84e", 4)],
  "a-don": ["", wood("M24 45V20M24 30L13 20M24 26L34 16") + leaf(13, 20, 210) + leaf(34, 16, -40) + leaf(24, 20, -80) + fill("M24 2L26 8L32 9L26 11L24 17L22 11L16 9L22 8Z", "#ffe6a6")],
  // charmes
  coeur: ["", fill("M24 42C9 31 6 24 8 17C10 9 20 9 24 17C28 9 38 9 40 17C42 24 39 31 24 42Z", "#e8a032") + line("M15 19Q15 25 20 30", "#fff0bf", 2.8)],
  plume: ["", fill("M9 42C7 25 18 8 41 5C42 24 30 37 14 36Z", "#c9d6f2") + line("M7 44Q18 26 34 12M17 29L16 21M23 23L23 14M20 29L29 28", "#5c6ea3", 2)],
  racine: ["", wood("M24 4V22M24 20Q12 26 9 43M24 20Q36 26 39 43M24 20V44M15 32L6 32M33 32L43 31")],
  carapace: ["", fill("M24 6Q42 10 41 27Q36 41 24 42Q12 41 7 27Q6 10 24 6Z", "#6f8f62") + line("M24 7V41M9 20L24 26L39 20M12 35L24 26L36 35", "#d3e4b0", 2)],
  oeil: ["", fill("M4 24Q24 4 44 24Q24 44 4 24Z", "#f4ead6") + '<circle cx="24" cy="24" r="8" fill="#4f9a9c" stroke="#0c0a14" stroke-width="1.600"/><circle cx="24" cy="24" r="3.400" fill="#0c0a14"/>'],
  givre: ["", fill("M24 4C30 16 37 22 36 31C35 39 30 43 24 43S13 39 12 31C11 22 18 16 24 4Z", "#a9dcf8") + line("M24 18V38M16 23L32 33M32 23L16 33", "#ffffff", 2.2)],
  abeille: ["", fill("M22 21Q8 6 5 17Q5 26 21 25Z", "#eef4fb") + fill("M26 21Q40 6 43 17Q43 26 27 25Z", "#eef4fb") + fill("M24 14Q34 18 32 31Q29 41 24 44Q19 41 16 31Q14 18 24 14Z", "#e8b23a") + line("M17 26H31M17 33H31", "#0c0a14", 3.4)],
  braise: ["", fill("M10 26L16 12L30 8L40 20L37 35L22 41Z", "#6b2a24") + line("M16 14L23 24L18 36M23 24L37 22M23 24L29 38", "#ff9a45", 2.8)],
  aiguille: ["", fill("M43 5L16 36L12 32Z", "#e6ecf9") + line("M14 34L6 42", "#c4452f", 4) + line("M6 42Q14 46 20 40T36 40", "#c4452f", 2)],
  orage: ["", fill("M14 5Q34 8 34 24Q34 36 20 44Q24 30 16 22Q10 14 14 5Z", "#f4ead6") + line("M27 14L20 24H27L22 34", "#5a8cf0", 3)],
  boussole: ["", line("M24 5A19 19 0 1 0 24.100 5", "#e8b84e", 3) + fill("M24 10L29 24H19Z", "#dd5247") + fill("M24 38L19 24H29Z", "#f4ead6")],
  miroir: ["", fill("M24 4Q38 6 37 20Q35 32 24 33T11 20Q10 6 24 4Z", "#9fb8d8") + line("M17 12L30 25M26 9L33 16", "#f4faff", 2.4) + wood("M24 35V45")],
  couronne: ["", fill("M6 38L5 14L16 24L24 7L32 24L43 14L42 38Z", "#e8b84e") + '<circle cx="24" cy="31" r="3.600" fill="#0c0a14"/>' + line("M8 38H40", "#fff0bf", 2.4)],
  masque: ["", fill("M24 44C12 38 8 28 9 17Q10 6 24 6T39 17C40 28 36 38 24 44Z", "#f4ead6") + fill("M15 18Q22 19 21 27Q15 28 15 18Z", "#0c0a14") + fill("M33 18Q26 19 27 27Q33 28 33 18Z", "#0c0a14") + line("M25 6L22 13L26 18L23 24", "#c4452f", 2.4)],
  graine: ["", fill("M24 44Q9 38 11 24Q13 13 24 12Q35 13 37 24Q39 38 24 44Z", "#a8703f") + line("M17 24Q18 34 24 38", "#e8c090", 2.4) + leaf(24, 13, -120) + leaf(24, 13, -50)],
  // marchand, paris, chemins
  "m-vie": ["", fill("M6 24H42Q41 40 24 42Q7 40 6 24Z", "#8a5a36") + fill("M8 24Q24 17 40 24Q24 30 8 24Z", "#e8a032") + line("M17 15Q13 11 17 6M25 15Q21 10 25 5M33 15Q29 11 33 6", "#f4ead6", 2.4)],
  "m-force": ["", fill("M5 32L36 24L43 31L13 41Z", "#8c9ac4") + fill("M5 32L36 24L36 18L6 25Z", "#c4cee8") + line("M14 20L20 9M25 17L29 8M8 17L9 10", "#ffe6a6", 2.4)],
  "m-bonus": ["", fill("M14 17Q6 30 9 38Q24 47 39 38Q42 30 34 17Z", "#b98552") + fill("M12 8Q24 15 36 8L33 18H15Z", "#d6a874") + line("M14 18H34", "#c4452f", 3.4) + leaf(24, 34, -90) + leaf(24, 34, -30) + leaf(24, 34, 205)],
  "b-sang": ["", fill("M24 4C29 16 38 21 37 31C36 39 30 43 24 43S12 39 11 31C10 21 19 16 24 4Z", "#c9364a") + line("M19 30Q20 36 25 37", "#ffc4c4", 2.4)],
  "b-union": ["", fill("M24 16Q40 12 41 27Q39 43 24 43Q9 43 7 27Q8 12 24 16Z", "#3a2440") + line("M13 25Q14 34 20 37", "#a583d6", 2.6) + wood("M24 16V7") + leaf(24, 8, -10)],
  "b-os": ["", fill("M12 30Q4 30 6 37Q8 40 12 38Q12 45 18 43Q21 41 19 36L35 19Q43 20 42 13Q40 9 36 11Q36 3 30 5Q27 8 29 13Z", "#f4ead6") + line("M16 33L32 16", "#cbb893", 2)],
  rien: ["", line("M10 24H36M27 13L38 24L27 35", "#cbb893", 4)],
  elite: ["", wood("M9 40L37 9M39 40L11 9") + fill("M30 4L43 3L41 16Z", "#dfe6fb") + fill("M18 4L5 3L7 16Z", "#dfe6fb")],
  marchand: ["", fill("M24 5C27 14 36 21 35 31C34 39 29 43 24 43S14 39 13 31C12 21 21 14 24 5Z", "#e9a432") + line("M18 30Q19 36 24 38", "#fff0bf", 2.8)],
  pari: ["", fill("M24 44C12 38 8 28 9 17Q10 6 24 6T39 17C40 28 36 38 24 44Z", "#3a2440") + fill("M15 18Q22 19 21 27Q15 28 15 18Z", "#ef6a45") + fill("M33 18Q26 19 27 27Q33 28 33 18Z", "#ef6a45")],
  // runes : un signe taillé dans un galet
  ...Object.fromEntries(Object.entries({
    sillage: "M12 33Q20 33 22 25T34 15M27 34Q30 30 27 26M34 33Q38 28 34 22", echo: "M16 34V14L26 24M26 34V14L36 24", marche: "M24 10V25M24 25L14 38M24 25L34 38M15 18L24 22L33 18", germe: "M24 38V20M24 28Q14 27 13 16Q23 16 24 26M24 22Q26 12 35 11Q35 21 24 23",
    patience: "M14 11H34L14 37H34Z", renvoi: "M12 16H30Q37 17 36 24T29 32H13M19 25L12 32L19 39", sceau: "M24 10V38M10 24H38M14 14L34 34M34 14L14 34", ancre: "M24 11V37M16 18H32M12 27Q14 37 24 37T36 27",
    retour: "M35 14Q36 34 20 33H13M20 26L13 33L20 40", moisson: "M16 38L30 13M30 13Q14 9 11 24", meute: "M12 34L17 16L22 34M26 34L31 16L36 34M14 28H34", jumelle: "M17 11V37M31 11V37M17 17L31 31",
  }).map(([k, d]) => [k, ["", fill("M9 13Q17 3 30 5Q43 9 43 24Q42 40 27 43Q10 44 6 31Q4 20 9 13Z", "#8d8578") + line("M12 14Q18 7 28 8", "#c9c1b0", 2.4) + line(d, "#1d1614", 5) + line(d, "#ffd98a", 2.6)]])),
};
const seals = new Map();
/** La même icône, à dessiner sur le terrain (vide le temps qu'elle se charge). */
export function seal(g, k, x, y, z) { let i = seals.get(k); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48">${ICONS[k][1]}</svg>`)}`; seals.set(k, i); } if (i.complete && i.naturalWidth) g.drawImage(i, x - z / 2, y - z / 2, z, z); }
export const icon = (k) => { const [, d] = ICONS[k], e = document.createElement("span"); e.className = "logo"; e.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`; return e; }; // innerHTML : uniquement les dessins ci-dessus
