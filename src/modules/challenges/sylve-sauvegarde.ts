// Les parties de Sylve : un fichier SQLite à part, sur le serveur (SYLVE_DB). Une ligne par joueur, et quelques versions passées en cas de pépin.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Save = { rev: number; par: string; data: Record<string, string> };
export const MOST = 300_000; // octets ; une grosse partie en fait bien moins
const HOUR = 3_600_000, KEPT = 20;

export function openSaves(file: string) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`pragma busy_timeout = 3000; pragma journal_mode = wal;
    create table if not exists saves (user_id text primary key, rev integer not null, par text not null, data text not null, at integer not null) strict;
    create table if not exists passees (user_id text not null, at integer not null, rev integer not null, data text not null, primary key (user_id, rev)) strict;`);
  return db;
}

/** Ce que le téléphone envoie, relu : null si ce n'est pas une partie. */
export function readSave(body: unknown): Save | null {
  const b = body as Partial<Save> | null;
  if (!b || typeof b !== "object" || !Number.isInteger(b.rev) || b.rev! < 0 || b.rev! > 1e9 || typeof b.par !== "string" || !/^[a-z0-9]{1,20}$/.test(b.par)) return null;
  if (!b.data || typeof b.data !== "object" || Array.isArray(b.data) || !Object.entries(b.data).every(([k, v]) => /^[a-z]{1,20}$/.test(k) && typeof v === "string")) return null;
  return { rev: b.rev!, par: b.par, data: b.data };
}

export function loadSave(db: DatabaseSync, user: string): Save | null {
  const r = db.prepare("select rev, par, data from saves where user_id = ?").get(user) as { rev: number; par: string; data: string } | undefined;
  return r ? { rev: r.rev, par: r.par, data: JSON.parse(r.data) } : null;
}

/** Range la partie et rend son numéro ; 0 si elle a été jouée sur un autre appareil depuis la version que celui-ci connaît. */
export function storeSave(db: DatabaseSync, user: string, s: Save, now = Date.now()): number {
  db.exec("begin immediate");
  try {
    const old = loadSave(db, user);
    if (old && old.rev !== s.rev && old.par !== s.par) { db.exec("rollback"); return 0; }
    if (old) {
      const last = db.prepare("select max(at) at from passees where user_id = ?").get(user) as { at: number | null };
      if (old.par !== s.par || now - (last.at ?? 0) > HOUR) {
        db.prepare("insert or replace into passees (user_id, at, rev, data) values (?, ?, ?, ?)").run(user, now, old.rev, JSON.stringify(old.data));
        db.prepare("delete from passees where user_id = ? and rev not in (select rev from passees where user_id = ? order by rev desc limit ?)").run(user, user, KEPT);
      }
    }
    const rev = Math.max(old?.rev ?? 0, s.rev) + 1;
    db.prepare("insert or replace into saves (user_id, rev, par, data, at) values (?, ?, ?, ?, ?)").run(user, rev, s.par, JSON.stringify(s.data), now);
    db.exec("commit"); return rev;
  } catch (e) { db.exec("rollback"); throw e; }
}
