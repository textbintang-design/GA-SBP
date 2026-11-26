import { openStore, update } from "./store.mjs";
import { HttpError } from "./http.mjs";

const TTL = 150e3; /* frontend mengirim sinyal tiap 60 detik */

export async function touch({ id, pg, name }) {
  if (!/^[a-z0-9]{1,24}$/i.test(id || "")) throw new HttpError(400, "ID tidak valid");
  const me = { id, pg: String(pg || "").slice(0, 60), name: String(name || "Anonim").slice(0, 60), at: Date.now() };
  const store = await openStore("ga-maju-presence");
  try {
    return await update(store, "online", [], (list) => {
      const peers = [...list.filter((p) => p.id !== id && Date.now() - p.at < TTL), me];
      return { value: peers, result: peers };
    });
  } catch (e) {
    if (e.conflict) return [me];
    throw e;
  }
}
