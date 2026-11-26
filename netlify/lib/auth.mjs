import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.mjs";

const DAYS_30 = 30 * 864e5;
function config() {
  const pin = process.env.ADMIN_PIN;
  if (!pin) throw new HttpError(500, "ADMIN_PIN belum diisi");
  const secret = process.env.TOKEN_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(500, "TOKEN_SECRET belum diisi (minimal 32 karakter)");
  /* PIN ikut masuk kunci: ganti PIN = semua sesi lama otomatis keluar */
  return { pin, key: `${secret}:${pin}` };
}
const digest = (v) => createHash("sha256").update(String(v)).digest();
const sign = (v, key) => createHmac("sha256", key).update(v).digest("base64url");

export const checkPin = (input) => timingSafeEqual(digest(input), digest(config().pin));

export function createToken(now = Date.now()) {
  const exp = String(now + DAYS_30);
  return `${exp}.${sign(exp, config().key)}`;
}
export function requireAuth(req) {
  const { key } = config();
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  const [exp, mac] = token.split(".");
  if (!exp || !mac || !timingSafeEqual(digest(mac), digest(sign(exp, key))) || Number(exp) < Date.now())
    throw new HttpError(401, "Sesi berakhir, silakan login lagi");
}
