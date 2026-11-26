import { handler, json, readJson, methodNotAllowed } from "../lib/http.mjs";
import { requireAuth } from "../lib/auth.mjs";
import { savePhoto, loadPhoto } from "../lib/photo-service.mjs";

export default handler(async (req) => {
  if (req.method === "POST") {
    requireAuth(req);
    const { data } = await readJson(req, 5_600_000);
    return json({ url: await savePhoto(data) });
  }
  if (req.method !== "GET") methodNotAllowed();
  /* Tanpa token karena dipakai langsung oleh <img>. Alamatnya ID acak yang sulit ditebak. */
  const photo = await loadPhoto(new URL(req.url).pathname.split("/").pop());
  if (!photo) return json({ error: "Foto tidak ditemukan" }, 404);
  return new Response(photo.body, { headers: {
    "content-type": photo.type, "x-content-type-options": "nosniff", "cache-control": "private, max-age=31536000, immutable" } });
});
export const config = { path: ["/api/photo", "/api/photo/:id"] };
