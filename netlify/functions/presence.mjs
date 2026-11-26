import { handler, json, readJson, methodNotAllowed } from "../lib/http.mjs";
import { requireAuth } from "../lib/auth.mjs";
import { touch } from "../lib/presence-service.mjs";

export default handler(async (req) => {
  requireAuth(req);
  if (req.method !== "POST") methodNotAllowed();
  return json({ peers: await touch(await readJson(req, 2000)) });
});
export const config = { path: "/api/presence" };
