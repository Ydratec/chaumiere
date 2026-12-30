// La copie de la partie sur le serveur (app/api/sylve/sauvegarde). Le téléphone reste maître : on joue toujours sur ses données, le serveur n'en garde qu'un double.
// Importé avant tout le reste : game.js ne lit la partie qu'une fois la bonne version en place. Hors de l'app (pas de ?salle=), ne fait rien.
const URL_ = "/api/sylve/sauvegarde", PRE = "donjon:", ICI = ["son"]; // ICI : ce qui reste propre à l'appareil
const store = globalThis.localStorage, inApp = !!globalThis.location && new URLSearchParams(location.search).has("salle");
const num = (d, k) => { const v = Number(d[k]); return Number.isFinite(v) ? v : 0; };
/** Vrai si la partie b est plus avancée que a : le niveau atteint, puis celui du héros, puis la sève. */
export const farther = (a, b) => { for (const k of ["etape", "arbre", "seve"]) if (num(a, k) !== num(b, k)) return num(b, k) > num(a, k); return false; };
/** Que faire à l'ouverture. moi : { id, rev, sale } (sale : des changements pas encore envoyés) ; eux : ce que garde le serveur ({ rev, par, data }), ou null. */
export function choose(moi, mine, eux) {
  if (!eux) return Object.keys(mine).length ? "envoyer" : "rien";
  if (eux.par === moi.id || eux.rev === moi.rev) return moi.sale ? "envoyer" : "rien"; // la dernière version vient d'ici
  if (eux.rev > moi.rev && !moi.sale) return "prendre";
  return farther(mine, eux.data) ? "prendre" : "envoyer"; // jouée des deux côtés : la plus avancée
}
const keys_ = () => Object.keys(store).filter((k) => k.startsWith(PRE) && !ICI.includes(k.slice(PRE.length)));
const all = () => Object.fromEntries(keys_().map((k) => [k.slice(PRE.length), store.getItem(k)]));
const put = (data) => { for (const k of keys_()) store.removeItem(k); for (const k in data) if (!ICI.includes(k)) store.setItem(PRE + k, data[k]); };
let sync = null, timer = 0, turn = 0, stuck = false;
const note = () => { try { store.setItem("sylve:sync", JSON.stringify(sync)); } catch {} };
const fresh = (sale) => ({ id: Math.random().toString(36).slice(2, 12), qui: "", rev: 0, sale });
async function send(leaving = false) {
  clearTimeout(timer); timer = 0; if (!sync?.sale || stuck) return; const at = turn;
  try {
    const r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/json" }, keepalive: leaving, body: JSON.stringify({ qui: sync.qui, rev: sync.rev, par: sync.id, data: all() }) });
    if (r.status === 409) stuck = true; if (!r.ok) return; // 409 : jouée ailleurs entre-temps, on choisira à la prochaine ouverture
    const o = await r.json(); sync.rev = o.rev; sync.qui = o.qui; if (at === turn) sync.sale = false; note();
  } catch {} // pas de réseau : `sale` reste, on réessaie au prochain changement ou à la prochaine ouverture
}
/** Quelque chose a changé : on l'envoie d'ici cinq secondes. */
export function changed() { if (!sync) return; turn++; if (!sync.sale) { sync.sale = true; note(); } timer ||= setTimeout(send, 5000); }

if (inApp) try {
  try { sync = JSON.parse(store.getItem("sylve:sync")); } catch {} sync ??= fresh(keys_().length > 0);
  addEventListener("visibilitychange", () => { if (document.hidden) send(true); }); addEventListener("online", () => send());
  const r = await fetch(URL_, { cache: "no-store", signal: AbortSignal.timeout(2500) });
  if (r.ok) {
    const { qui, save } = await r.json();
    if (sync.qui && sync.qui !== qui) { // un autre compte sur ce téléphone : chacun retrouve sa partie
      store.setItem(`sylve:compte:${sync.qui}`, JSON.stringify({ sync, data: all() })); const old = JSON.parse(store.getItem(`sylve:compte:${qui}`)); put(old?.data ?? {}); sync = old?.sync ?? fresh(false);
    }
    const mine = all(), what = choose(sync, mine, save); sync.qui = qui;
    if (what === "prendre") { if (sync.sale) store.setItem("sylve:avant", JSON.stringify(mine)); put(save.data); sync.sale = false; } else sync.sale = what === "envoyer";
    if (save) sync.rev = save.rev; note(); if (sync.sale) send();
  }
} catch {} // le serveur ne répond pas : on joue avec ce qu'on a
