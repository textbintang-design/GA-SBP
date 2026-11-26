/* Satu-satunya file yang mengenal Netlify Blobs. Ganti database cukup di sini. */
let factory = null;
export const setStoreFactory = (f) => { factory = f; }; /* dipakai test & server lokal */

export async function openStore(name) {
  if (factory) return factory(name);
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name, consistency: "strong" });
}

/* Baca-ubah-tulis yang aman: bila ada yang menulis duluan, ulangi dengan data terbaru. */
export async function update(store, key, fallback, mutate, tries = 8) {
  for (let i = 0; i < tries; i++) {
    const cur = await store.getWithMetadata(key, { type: "json" });
    const { value, result } = mutate(cur ? cur.data : structuredClone(fallback));
    const res = await store.setJSON(key, value, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return result;
    await new Promise((ok) => setTimeout(ok, 40 * (i + 1) + Math.random() * 60));
  }
  const err = new Error("conflict");
  err.conflict = true;
  throw err;
}
