// La partie de Sylve d'un joueur, la même dans toutes ses salles. GET : ce que garde le serveur. POST { qui, rev, par, data } : la nouvelle version.
// Le côté téléphone : public/donjon/sauvegarde.js. Si le fichier n'est pas accessible (Vercel), 503 : le jeu continue sur le téléphone.
import { loadSave, MOST, openSaves, readSave, storeSave } from "@/src/modules/challenges/sylve-sauvegarde";
import { getAuthUser } from "@/src/modules/rooms/context";

export const dynamic = "force-dynamic";
let opened: ReturnType<typeof openSaves> | undefined;
const saves = () => (opened ??= openSaves(process.env.SYLVE_DB || ".data/sylve.db"));
const no = (error: string, status: number) => Response.json({ error }, { status });
const broken = (e: unknown) => { console.error("Sauvegarde de Sylve :", e); return no("Sauvegarde indisponible.", 503); };

export async function GET() {
  const user = await getAuthUser();
  if (!user) return no("Non autorisé", 401);
  try { return Response.json({ qui: user.id, save: loadSave(saves(), user.id) }, { headers: { "cache-control": "no-store" } }); } catch (e) { return broken(e); }
}

export async function POST(req: Request) {
  const user = await getAuthUser();
  if (!user) return no("Non autorisé", 401);
  if (Number(req.headers.get("content-length")) > MOST) return no("Partie trop lourde.", 413);
  const text = await req.text();
  if (text.length > MOST) return no("Partie trop lourde.", 413);
  let body; try { body = JSON.parse(text); } catch { return no("Partie illisible.", 400); }
  const save = readSave(body);
  if (!save) return no("Partie illisible.", 400);
  if (body.qui && body.qui !== user.id) return no("Un autre compte joue sur ce téléphone.", 409);
  try { const rev = storeSave(saves(), user.id, save); return rev ? Response.json({ qui: user.id, rev }) : no("Partie jouée sur un autre appareil.", 409); } catch (e) { return broken(e); }
}
