import { HttpError } from "./http.mjs";
const RESERVED = ["__proto__", "constructor", "prototype"];

export function collectionName(c) {
  if (typeof c !== "string" || !/^[a-z][a-z0-9]{0,39}$/i.test(c) || RESERVED.includes(c))
    throw new HttpError(400, "Nama koleksi tidak valid");
  return c;
}
/* Semua kolom disimpan apa adanya (termasuk "area" dan menu kustom); _id diatur server. */
export function cleanRow(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) throw new HttpError(400, "Baris data tidak valid");
  return Object.fromEntries(Object.entries(row).filter(([k]) => k !== "_id" && !RESERVED.includes(k)));
}
