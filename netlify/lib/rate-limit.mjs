import { createHash } from "node:crypto";
import { openStore, update } from "./store.mjs";
import { HttpError } from "./http.mjs";

const WINDOW = 15 * 60e3, MAX = 10;

/* Setiap percobaan dihitung sebelum PIN dicek; login berhasil menghapus hitungan. */
export async function countAttempt(ip) {
  const store = await openStore("ga-maju-security");
  const key = "login/" + createHash("sha256").update(ip || "unknown").digest("hex").slice(0, 24);
  let count;
  try {
    count = await update(store, key, { n: 0, since: 0 }, (v) => {
      const next = Date.now() - v.since > WINDOW ? { n: 1, since: Date.now() } : { n: v.n + 1, since: v.since };
      return { value: next, result: next.n };
    });
  } catch (e) {
    if (e.conflict) throw new HttpError(429, "Terlalu banyak percobaan, tunggu sebentar");
    throw e;
  }
  if (count > MAX) throw new HttpError(429, "Terlalu banyak percobaan, coba lagi dalam 15 menit");
  return () => store.delete(key);
}
