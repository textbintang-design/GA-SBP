import { handler, json, readJson, methodNotAllowed } from "../lib/http.mjs";
import { requireAuth } from "../lib/auth.mjs";
import { snapshot, insert, patch, remove } from "../lib/data-service.mjs";

export default handler(async (req) => {
  requireAuth(req);
  const q = new URL(req.url).searchParams;
  switch (req.method) {
    case "GET": return json(await snapshot(q.get("v")));
    case "POST": { const { c, rows } = await readJson(req); return json({ ids: await insert(c, rows) }); }
    case "PUT": { const { row } = await readJson(req); await patch(q.get("c"), q.get("id"), row); return json({ ok: true }); }
    case "DELETE": await remove(q.get("c"), q.get("id")); return json({ ok: true });
    default: return methodNotAllowed();
  }
});
export const config = { path: "/api/data" };
