import { handler, json, readJson, methodNotAllowed } from "../lib/http.mjs";
import { checkPin, createToken } from "../lib/auth.mjs";
import { countAttempt } from "../lib/rate-limit.mjs";

export default handler(async (req, context) => {
  if (req.method !== "POST") methodNotAllowed();
  const { pin } = await readJson(req, 2000);
  const reset = await countAttempt(context?.ip);
  if (!checkPin(pin)) return json({ error: "PIN salah" }, 401);
  await reset();
  return json({ token: createToken() });
});
export const config = { path: "/api/login" };
