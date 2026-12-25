// Défi du jour de Sylve (public/donjon) : règles pures du score, testées dans tests/unit/donjon.test.ts.
// Rangé dans daily_challenges, kind « sylve » : log = [{ start }], score = palier et monstres vaincus, solved_at = essai terminé.
// ponytail: le jeu tourne dans le navigateur, le serveur vérifie seulement que le score est possible dans le temps écoulé.
// Pour une vraie vérification, il faudrait rejouer la partie ici à partir des commandes envoyées.

const PACK = 10_000;
export type SylveScore = { room: number; kills: number };
export const packScore = ({ room, kills }: SylveScore) => room * PACK + kills;
export const unpackScore = (score: number): SylveScore => ({ room: Math.floor(score / PACK), kills: score % PACK });

/** Un score reçu du navigateur : null s'il est mal formé ou impossible en `seconds` secondes de jeu. */
export function readScore(body: { room?: unknown; kills?: unknown }, seconds: number): SylveScore | null {
  const { room, kills } = body;
  if (!Number.isInteger(room) || !Number.isInteger(kills)) return null;
  const r = room as number, k = kills as number;
  if (r < 1 || r > 500 || k < 0 || k >= PACK) return null;
  if (!(r <= 2 + seconds / 3) || k > r * 60) return null; // aucun robot ne passe une salle en moins de 5 s
  return { room: r, kills: k };
}
