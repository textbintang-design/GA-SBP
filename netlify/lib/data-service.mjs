import { createHash, randomUUID } from "node:crypto";
import { openStore, update } from "./store.mjs";
import { HttpError } from "./http.mjs";
import { collectionName, cleanRow } from "./validate.mjs";

/* Satu blob per koleksi (kendaraan, service, menus, dokumen, ...) */
const PREFIX = "col/";
const db = () => openStore("ga-maju-data");

async function change(c, mutate) {
  try {
    return await update(await db(), PREFIX + collectionName(c), [], mutate);
  } catch (e) {
    if (e.conflict) throw new HttpError(409, "Data sedang dipakai bersamaan, coba simpan lagi");
    throw e;
  }
}

export async function snapshot(since) {
  const store = await db();
  const { blobs } = await store.list({ prefix: PREFIX });
  const version = createHash("sha256")
    .update(blobs.map((b) => `${b.key}:${b.etag}`).sort().join("|")).digest("hex").slice(0, 20);
  if (since === version) return { same: true, version };
  const entries = await Promise.all(blobs.map(async (b) =>
    [b.key.slice(PREFIX.length), (await store.get(b.key, { type: "json" })) || []]));
  return { version, data: Object.fromEntries(entries) };
}

export async function insert(c, rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw new HttpError(400, "Jumlah baris harus 1-500");
  const added = rows.map((r) => ({ ...cleanRow(r), _id: randomUUID() }));
  return change(c, (list) => ({ value: [...list, ...added], result: added.map((r) => r._id) }));
}

export async function patch(c, id, row) {
  const next = cleanRow(row);
  return change(c, (list) => {
    const i = list.findIndex((r) => r._id === id);
    if (i < 0) throw new HttpError(404, "Data tidak ditemukan (mungkin sudah dihapus)");
    return { value: list.with(i, { ...list[i], ...next, _id: id }), result: true };
  });
}

export async function remove(c, id) {
  const removed = await change(c, (list) => ({
    value: list.filter((r) => r._id !== id),
    result: list.find((r) => r._id === id),
  }));
  /* menghapus menu kustom sekaligus menghapus seluruh datanya */
  if (c === "menus" && removed?.cid) await (await db()).delete(PREFIX + collectionName(removed.cid));
  return true;
}
