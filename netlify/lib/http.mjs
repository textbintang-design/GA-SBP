export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function readJson(req, maxBytes = 5_000_000) {
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, "Data terlalu besar");
  try {
    const body = JSON.parse(text);
    if (body && typeof body === "object") return body;
  } catch {}
  throw new HttpError(400, "Format data tidak valid");
}

/* Pembungkus semua endpoint: error seragam dalam bentuk { error } */
export const handler = (fn) => async (req, context) => {
  try {
    return await fn(req, context);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Kesalahan server, lihat Functions log di Netlify" }, 500);
  }
};
export const methodNotAllowed = () => { throw new HttpError(405, "Metode tidak didukung"); };
