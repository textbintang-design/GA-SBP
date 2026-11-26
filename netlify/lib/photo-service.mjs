import { randomUUID } from "node:crypto";
import { openStore } from "./store.mjs";
import { HttpError } from "./http.mjs";

const db = () => openStore("ga-maju-photos");
const DATA_URL = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]+=*)$/;
const MAX_BYTES = 4_000_000;

export async function savePhoto(dataUrl) {
  const m = DATA_URL.exec(String(dataUrl || ""));
  if (!m) throw new HttpError(400, "Format foto harus JPEG, PNG, GIF, atau WebP");
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > MAX_BYTES) throw new HttpError(413, "Ukuran foto maksimal 4 MB");
  const id = randomUUID();
  await (await db()).set(id, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), { metadata: { type: m[1] } });
  return `/api/photo/${id}`;
}

export async function loadPhoto(id) {
  if (!/^[0-9a-f-]{36}$/.test(id || "")) return null;
  const found = await (await db()).getWithMetadata(id, { type: "arrayBuffer" });
  return found && { body: found.data, type: found.metadata.type };
}
