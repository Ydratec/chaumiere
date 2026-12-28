// Serveur du prototype de donjon : sert public/ et calcule les parties à deux, en mémoire. Rien ne passe par la base.
//   pnpm donjon  ->  http://localhost:3100/donjon/       (RETARD=150 ajoute 150 ms de latence, pour essayer)
import { randomBytes, randomInt } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { create, DT, isPet, LEVELS, pick, ranger, step, STORY, WORLDS } from "../../public/donjon/sim.js";
import { branch } from "../../public/donjon/branches.js";

const PUBLIC = normalize(fileURLToPath(new URL("../../public", import.meta.url)));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff2": "font/woff2" };
const LAG = Number(process.env.RETARD ?? 0) / 2, MAX_ROOMS = 50;

const http = createServer(async (req, res) => {
  try {
    let path = normalize(join(PUBLIC, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    if (path !== PUBLIC && !path.startsWith(PUBLIC + sep)) throw 0;
    if ((await stat(path)).isDirectory()) {
      if (!req.url.split("?")[0].endsWith("/")) return res.writeHead(302, { location: `${req.url.split("?")[0]}/` }).end();
      path = join(path, "index.html"); await stat(path);
    }
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-cache" });
    createReadStream(path).on("error", () => res.destroy()).pipe(res);
  } catch { res.writeHead(404).end("Introuvable"); }
});

// ponytail: l'état complet part en JSON 20 fois par seconde (environ 3 Ko) ; passer en binaire si la 4G peine.
const pack = (o) => JSON.stringify(o, (k, v) => (k === "rng" || k === "hit" && Array.isArray(v) || k === "way" || k === "jeu" || k === "sac" || k === "pris" || k === "joue" || k === "cartes" ? undefined : typeof v === "number" ? Math.round(v * 100) / 100 : v));
const later = (f) => (LAG ? setTimeout(f, LAG) : f());
const send = (ws, o) => { const s = typeof o === "string" ? o : pack(o); later(() => ws?.readyState === 1 && ws.bufferedAmount < 200_000 && ws.send(s)); };
const rooms = new Map(); // code -> { level, seats: [{ ws, token, stick, inp, seq }], st, ev, empty }
const tell = (r, code) => r.seats.forEach((s, i) => send(s.ws, { t: "room", code, me: i, token: s.token, level: r.level, sticks: r.seats.map((x) => x.stick) }));
const begin = (r) => {
  r.st = create({ world: r.world, level: r.level, tour: r.tour, players: r.seats, seed: randomInt(2 ** 31) }); r.ev = [];
  r.seats.forEach((s, i) => { s.inp = null; if (!s.ws) r.st.players[i].off = true; });
};
const seat = (ws, { stick, pet, color, arbre, charmes, rune, voies, graines, mait, duel, deck, cartes, or }) => ({ ws, rune, voies, graines, mait, duel, deck, cartes, or, // create() vérifie tout ça
  token: randomBytes(12).toString("hex"), stick: branch(stick) ? stick : "arc", pet: isPet(pet) ? pet : null, color: Number(color) || 0, arbre: Math.trunc(Number(arbre)) || 0, charmes, inp: null, seq: 0 });
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

const wss = new WebSocketServer({ server: http, path: "/donjon-ws", maxPayload: 4096 });
wss.on("connection", (ws) => {
  let code = null, me = -1;
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true)); ws.on("error", () => {});
  ws.on("message", (raw) => later(() => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (!code) {
      if (m.t === "create" && rooms.size < MAX_ROOMS) {
        do code = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPRSTUVWXYZ"[randomInt(23)]).join(""); while (rooms.has(code));
        me = 0; rooms.set(code, { world: Math.max(0, Math.min(WORLDS.length - 1, Math.trunc(m.world) || 0)), level: Math.max(1, Math.min(LEVELS, Math.trunc(m.level) || 1)), tour: Math.max(0, Math.min(999, Math.trunc(m.tour) || 0)), seats: [seat(ws, m)], st: null, ev: [], empty: 0 });
        return tell(rooms.get(code), code);
      }
      const c = String(m.code ?? "").toUpperCase(), r = rooms.get(c);
      if (m.t !== "join" && m.t !== "back") return send(ws, { t: "err", text: "Trop de parties en cours, réessaie plus tard." });
      if (!r) return send(ws, { t: "err", text: "Aucune partie avec ce code." });
      if (m.t === "back") { // retour après une coupure
        const i = r.seats.findIndex((s) => s.token === m.token);
        if (i < 0 || r.st?.players[i].gone) return send(ws, { t: "err", text: "Cette partie a continué sans toi." });
        const old = r.seats[i].ws; code = c; me = i; r.seats[i].ws = ws; old?.close();
        if (r.st) { r.st.players[i].off = false; r.st.players[i].offT = 0; r.st.players[i].inv = 2; }
      } else {
        if (r.seats.length > 1) return send(ws, { t: "err", text: "Cette partie est déjà complète." });
        code = c; me = 1; r.seats.push(seat(ws, m)); begin(r);
      }
      return tell(r, c);
    }
    const r = rooms.get(code), s = r?.seats[me];
    if (!s || s.ws !== ws) return;
    if (m.t === "i") { s.inp = { x: num(m.x), y: num(m.y), d: !!m.d }; s.seq = Number.isSafeInteger(m.n) ? m.n : s.seq; }
    else if (m.t === "pick" && r.st && typeof m.k === "string") pick(r.st, me, m.k);
    else if (m.t === "ordre" && r.st) ranger(r.st, me, m.l);
    else if (m.t === "stick" && branch(m.stick)) { s.stick = m.stick; s.rune = m.rune; s.arbre = Math.trunc(Number(m.arbre)) || s.arbre; for (const k of ["voies", "graines", "mait", "duel", "deck", "cartes", "or"]) if (k in m) s[k] = m[k]; } // nouvelle branche en main : comptera à la prochaine partie
    else if (m.t === "again" && r.st && (r.st.phase === "won" || r.st.phase === "lost") && r.seats.every((x) => x.ws)) {
      if (m.next && r.st.phase === "won") { if (r.level < LEVELS) r.level++; else { const w = STORY.indexOf(r.world) + 1; r.world = STORY[w % STORY.length]; if (w === STORY.length) r.tour++; r.level = 1; } }
      begin(r); tell(r, code);
    }
  }));
  ws.on("close", () => {
    const r = rooms.get(code), s = r?.seats[me];
    if (!s || s.ws !== ws) return;
    s.ws = null; s.inp = null;
    if (r.st) r.st.players[me].off = true;
  });
});

let last = performance.now(), acc = 0, tick = 0;
setInterval(() => {
  const now = performance.now(); acc = Math.min(acc + (now - last) / 1000, 0.25); last = now;
  let k = 0; while (acc >= DT) { acc -= DT; k++; }
  tick++;
  for (const [code, r] of rooms) {
    if (r.seats.every((s) => !s.ws)) { if ((r.empty += k * DT) > 60) rooms.delete(code); continue; } // plus personne : la partie attend 1 min
    r.empty = 0;
    if (!r.st) continue;
    for (let i = 0; i < k; i++) step(r.st, r.seats.map((s) => s.inp));
    r.ev.push(...r.st.ev); r.st.ev = [];
    if (tick % 3 === 0) { const st = pack(r.st); r.seats.forEach((s) => send(s.ws, `{"t":"s","n":${s.seq},"ev":${JSON.stringify(r.ev)},"st":${st}}`)); r.ev = []; }
  }
}, 1000 / 60);
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 5000);

const port = Number(process.env.PORT ?? 3100);
http.listen(port, "0.0.0.0", () => console.log(`Donjon : http://localhost:${port}/donjon/`));
