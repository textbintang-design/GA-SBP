/* Server uji lokal TANPA install apa pun. Data hilang saat server dimatikan. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, normalize, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { setStoreFactory } from "../netlify/lib/store.mjs";
import { memoryFactory } from "./memory-store.mjs";
import login from "../netlify/functions/login.mjs";
import data from "../netlify/functions/data.mjs";
import photo from "../netlify/functions/photo.mjs";
import presence from "../netlify/functions/presence.mjs";

setStoreFactory(memoryFactory());
process.env.ADMIN_PIN ||= "123456";
process.env.TOKEN_SECRET ||= "hanya-untuk-uji-lokal-bukan-untuk-produksi";
const ROOT = fileURLToPath(new URL("../public", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const API = { login, data, photo, presence };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const fn = url.pathname.startsWith("/api/") && API[url.pathname.split("/")[2]];
  if (fn) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), { ip: "local" });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  const file = normalize(join(ROOT, url.pathname === "/" ? "index.html" : url.pathname));
  try {
    if (!file.startsWith(ROOT + sep)) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("404"); }
}).listen(process.env.PORT || 8888, () => console.log(`http://localhost:${process.env.PORT || 8888}  (PIN uji: ${process.env.ADMIN_PIN})`));
