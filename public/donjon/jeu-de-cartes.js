// Une carte à l'écran : son cadre, son tableau, son reflet, son dos. Les mouvements viennent des cartes de l'app (src/modules/tcg) :
// elle s'incline sous le doigt, la lumière glisse dessus, et plus elle a de niveaux plus elle brille.
const el = (tag, cls = "", ...inside) => { const e = document.createElement(tag); e.className = cls; e.append(...inside); return e; };
/** La famille d'un bonus : la couleur de son cadre. */
export const KIND = { frappe: "Attaque", nature: "Nature", vie: "Survie", chance: "Chance", ombre: "Malédiction", objet: "Charme", rune: "Rune", bete: "Créature" };
const KINDS = { nature: ["feu", "glace", "venin", "foudre", "floraison", "epines", "malice"], vie: ["vol", "armure", "vigueur", "second", "garde", "rosee", "riposte"], chance: ["aimant", "eventail", "reflet"], ombre: ["ronce"] };
export const kindOf = (k) => Object.keys(KINDS).find((f) => KINDS[f].includes(k)) ?? "frappe";
/** Le fini d'une carte selon son niveau (0 = le premier) : reflet au 3e, holographique au 6e, arc-en-ciel au 10e. */
export const finish = (l) => (l >= 9 ? "arc" : l >= 5 ? "holo" : l >= 2 ? "brille" : "");

// Les petites cartes : un seul dessin aplati, peint quand la page a le temps, puis gardé.
const small = new Map(), queue = []; let busy = false;
const work = () => { const t = performance.now(); while (queue.length && performance.now() - t < 7) queue.shift()(); busy = queue.length > 0; if (busy) requestAnimationFrame(work); };
function flat(key, make) {
  const c = el("canvas"), g = c.getContext("2d"), put = () => { let s = small.get(key); if (!s) { s = el("canvas"); s.width = s.height = 280; const o = s.getContext("2d"); for (const l of make()) o.drawImage(l, 0, 0, 280, 280); small.set(key, s); } g.drawImage(s, 0, 0); };
  c.width = c.height = 280; if (small.has(key)) put(); else { queue.push(put); if (!busy) { busy = true; requestAnimationFrame(work); } } return c;
}
/** fam : couleur du cadre ; art : () => [fond, figure] ; key : pour les petites cartes, le nom sous lequel garder le dessin ; pips : encoches du bas ; tag : ruban en travers ; logo : un objet posé sur le tableau. */
export function card({ fam, name, text = "", rank = "", art, key = "", logo = null, pips = 0, tag = "", cls = "", label = "" }) {
  const layers = key ? [flat(key, art)] : art(), body = el("span", "corps", el("span", "tableau", ...layers, ...(logo ? [el("span", "objet", logo)] : []), ...(tag ? [el("i", "ruban", tag)] : [])), ...(rank !== "" ? [el("i", "rang", rank)] : []), ...(name ? [el("b", "nom", name)] : []), ...(text ? [el("span", "texte", ...[text].flat())] : []), ...(pips ? [el("span", "encoches", ...Array.from({ length: pips }, () => el("i")))] : []), el("span", "lueur"));
  const e = el("button", `jc f-${fam} ${text ? "ecrite" : ""} ${cls}`, el("span", "pivot", body)); if (label || name) e.setAttribute("aria-label", label || name); return e;
}
const BACK = '<svg viewBox="0 0 124 176" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#c98a5c" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12H112V164H12Z" stroke-width="2.4"/><path d="M62 148V60M62 118Q40 112 36 88M62 104Q84 98 88 74M62 84Q48 78 46 62" stroke-width="5"/><path d="M20 20L34 34M104 20L90 34M20 156L34 142M104 156L90 142" stroke-width="2"/></g><g fill="#e06a42"><path d="M62 60Q46 44 62 22Q78 44 62 60ZM36 88Q18 82 22 62Q40 66 36 88ZM88 74Q86 52 104 48Q108 68 88 74ZM46 62Q34 54 38 40Q52 46 46 62Z"/></g><path d="M44 150Q62 140 80 150" stroke="#c98a5c" stroke-width="3" fill="none"/></svg>';
export const revers = () => { const r = el("span", "revers"); r.innerHTML = BACK; return r; };
/** Une carte face cachée. */
export const hidden = (label = "Carte à découvrir") => { const e = el("button", "jc cachee", el("span", "pivot", revers())); e.setAttribute("aria-label", label); return e; };
/** La carte suit le doigt ; un simple toucher déclenche `tap`. */
export function tilt(e, tap) {
  let p = null; const set = (x, y) => { e.style.setProperty("--x", x.toFixed(3)); e.style.setProperty("--y", y.toFixed(3)); }, c = (v) => Math.max(-1, Math.min(1, v));
  const to = (q) => { const r = e.getBoundingClientRect(); set(c(((q.clientX - r.left) / r.width - 0.5) * 2), c(((q.clientY - r.top) / r.height - 0.5) * 2)); }, off = () => { p = null; e.classList.remove("tenue"); set(0, 0); };
  e.classList.add("vive"); e.onpointerdown = (q) => { e.setPointerCapture(q.pointerId); p = { x: q.clientX, y: q.clientY, t: q.timeStamp }; e.classList.add("tenue"); to(q); };
  e.onpointermove = (q) => p && to(q); e.onpointercancel = off; e.onpointerup = (q) => { const o = p; off(); if (o && Math.hypot(q.clientX - o.x, q.clientY - o.y) < 8 && q.timeStamp - o.t < 400) tap?.(); };
  e.onclick = (q) => { q.stopPropagation(); if (q.detail === 0) tap?.(); }; return e; // detail 0 : au clavier
}
const SPARKS = ["#ff8a5c", "#ffd84d", "#a4cf5f", "#7fd0c4", "#ffffff"];
/** Le tour sur elle-même d'une carte qui s'améliore : éclair, onde, gerbe. */
export function burst(e) {
  e.classList.remove("eclat"); void e.offsetWidth; e.classList.add("eclat"); const b = el("span", "gerbe", el("i", "onde"));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, d = 120 + (i % 3) * 36, s = el("i", "grain"); s.style.cssText = `--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;background:${SPARKS[i % 5]};animation-delay:${350 + (i % 4) * 40}ms`; b.append(s); }
  e.append(b); setTimeout(() => { b.remove(); e.classList.remove("eclat"); }, 1500);
}
/** L'anneau de cartes : on le fait tourner du doigt ; toucher celle de devant la choisit. */
export function ring(host, list, { at = 0, change, choose }) {
  const N = list.length, STEP = 360 / N; let rot = at, d = null;
  const front = () => ((Math.round(rot) % N) + N) % N;
  const draw = () => list.forEach((e, k) => { const a = ((k - rot) * STEP * Math.PI) / 180, z = (Math.cos(a) + 1) / 2; e.style.transform = `translateX(${(Math.sin(a) * 118).toFixed(1)}%) translateZ(${((Math.cos(a) - 1) * 170).toFixed(0)}px) rotateY(${(-Math.sin(a) * 24).toFixed(1)}deg)`; e.style.zIndex = Math.round(z * 100); e.style.setProperty("--ombre", ((1 - z) * 0.72).toFixed(2)); e.tabIndex = k === front() ? 0 : -1; });
  const go = (r) => { rot = r; draw(); change(front()); };
  host.replaceChildren(...list); list.forEach((e, k) => { e.onclick = (q) => q.detail === 0 && (k === front() ? choose(k) : go(k)); });
  host.onpointerdown = (q) => { host.setPointerCapture(q.pointerId); d = { x: q.clientX, rot, k: list.indexOf(q.target.closest(".jc")) }; host.classList.add("tourne"); };
  host.onpointermove = (q) => { if (d) { rot = d.rot - (q.clientX - d.x) / 86; draw(); } };
  host.onpointerup = host.onpointercancel = (q) => { if (!d) return; const o = d; d = null; host.classList.remove("tourne"); if (Math.abs(q.clientX - o.x) < 8 && o.k >= 0) { rot = o.rot; if (o.k === front()) { go(Math.round(rot)); return choose(o.k); } return go(Math.round(rot) + ((((o.k - front()) % N) + N + N / 2) % N) - N / 2); } go(Math.round(rot)); };
  go(at);
}
/** Le paquet qu'on ouvre : d'un toucher, ou en le déchirant le long du pointillé. */
export function pack(art, open) {
  const side = (c) => el("span", c, el("span", "tableau", ...art().map((o) => o)), el("b", "", "Sylve")), low = side("paquet-bas"), top = side("paquet-haut"), line = el("i", "entaille"), e = el("button", "paquet", el("span", "pivot", low, top, line)); e.setAttribute("aria-label", "Ouvrir le paquet"); let cut = null, done = false;
  const go = () => { if (done) return; done = true; e.classList.add("ouvert"); open(); };
  tilt(e, go); const { onpointerdown: down, onpointermove: move, onpointerup: up, onpointercancel: off } = e;
  e.onpointerdown = (q) => { const r = e.getBoundingClientRect(); if (q.clientY - r.top < r.height * 0.2) { e.setPointerCapture(q.pointerId); cut = { x: q.clientX, w: r.width }; } else down(q); };
  e.onpointermove = (q) => { if (!cut) return move(q); const k = Math.min(1, Math.abs(q.clientX - cut.x) / cut.w); line.style.width = `${k * 100}%`; if (k > 0.6) { cut = null; go(); } };
  e.onpointerup = (q) => { if (!cut) return up(q); const tap = Math.abs(q.clientX - cut.x) < 8; cut = null; line.style.width = 0; if (tap) go(); }; e.onpointercancel = () => { cut = null; line.style.width = 0; off(); }; return e;
}
