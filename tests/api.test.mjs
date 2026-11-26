import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { setStoreFactory } from "../netlify/lib/store.mjs";
import { memoryFactory } from "../scripts/memory-store.mjs";
import login from "../netlify/functions/login.mjs";
import data from "../netlify/functions/data.mjs";
import photo from "../netlify/functions/photo.mjs";

process.env.ADMIN_PIN = "654321";
process.env.TOKEN_SECRET = "x".repeat(40);
beforeEach(() => setStoreFactory(memoryFactory()));

const req = (path, method = "GET", body, token) => new Request("http://t" + path, {
  method, headers: token ? { authorization: "Bearer " + token } : {}, body: body && JSON.stringify(body) });
const signIn = async () => (await (await login(req("/api/login", "POST", { pin: "654321" }), { ip: "a" })).json()).token;
const all = async (t) => (await data(req("/api/data?v=0", "GET", null, t))).json();

test("PIN salah ditolak lalu dibatasi", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login(req("/api/login", "POST", { pin: "0" }), { ip: "b" })).status, 401);
  assert.equal((await login(req("/api/login", "POST", { pin: "654321" }), { ip: "b" })).status, 429);
});
test("data butuh token yang sah", async () => {
  assert.equal((await data(req("/api/data"))).status, 401);
  assert.equal((await data(req("/api/data", "GET", null, "9999999999999.palsu"))).status, 401);
});
test("tambah, ubah (digabung), hapus; kolom area tersimpan", async () => {
  const t = await signIn();
  const { ids: [id] } = await (await data(req("/api/data", "POST", { c: "service", rows: [{ plat: "B 1", area: "Bandung" }] }, t))).json();
  await data(req(`/api/data?c=service&id=${id}`, "PUT", { row: { biaya: "5" } }, t));
  const s = await all(t);
  assert.deepEqual(s.data.service, [{ plat: "B 1", area: "Bandung", biaya: "5", _id: id }]);
  assert.equal((await (await data(req("/api/data?v=" + s.version, "GET", null, t))).json()).same, true);
  await data(req(`/api/data?c=service&id=${id}`, "DELETE", null, t));
  assert.deepEqual((await all(t)).data.service, []);
});
test("simpan bersamaan tidak saling menimpa", async () => {
  const t = await signIn();
  await Promise.all([1, 2, 3, 4, 5].map((n) => data(req("/api/data", "POST", { c: "apar", rows: [{ n }] }, t))));
  assert.equal((await all(t)).data.apar.length, 5);
});
test("hapus menu kustom ikut menghapus datanya", async () => {
  const t = await signIn();
  const { ids: [id] } = await (await data(req("/api/data", "POST", { c: "menus", rows: [{ cid: "xabc" }] }, t))).json();
  await data(req("/api/data", "POST", { c: "xabc", rows: [{ a: 1 }] }, t));
  await data(req(`/api/data?c=menus&id=${id}`, "DELETE", null, t));
  assert.equal((await all(t)).data.xabc, undefined);
});
test("nama koleksi berbahaya ditolak", async () => {
  const t = await signIn();
  for (const c of ["../x", "__proto__", "constructor", ""])
    assert.equal((await data(req("/api/data", "POST", { c, rows: [{}] }, t))).status, 400);
});
test("foto: unggah butuh token, bisa dibaca kembali", async () => {
  const body = { data: "data:image/png;base64,iVBORw0KGgo=" };
  assert.equal((await photo(req("/api/photo", "POST", body))).status, 401);
  const { url } = await (await photo(req("/api/photo", "POST", body, await signIn()))).json();
  const r = await photo(req(url));
  assert.equal(r.headers.get("content-type"), "image/png");
  assert.equal((await r.arrayBuffer()).byteLength, 8);
});
