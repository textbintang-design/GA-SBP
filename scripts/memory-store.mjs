/* Tiruan Netlify Blobs di memori, hanya untuk test dan uji lokal */
export function memoryFactory() {
  const stores = new Map();
  let seq = 0;
  return (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    const write = (key, value, o = {}) => {
      const cur = m.get(key);
      if ((o.onlyIfNew && cur) || (o.onlyIfMatch && cur?.etag !== o.onlyIfMatch)) return { modified: false };
      const etag = `"${++seq}"`;
      m.set(key, { value, etag, metadata: o.metadata || {} });
      return { modified: true, etag };
    };
    const read = (e, type) => (type === "json" ? JSON.parse(e.value) : e.value);
    return {
      async get(k, o = {}) { const e = m.get(k); return e ? read(e, o.type) : null; },
      async getWithMetadata(k, o = {}) { const e = m.get(k); return e ? { data: read(e, o.type), etag: e.etag, metadata: e.metadata } : null; },
      async set(k, v, o) { return write(k, v, o); },
      async setJSON(k, v, o) { return write(k, JSON.stringify(v), o); },
      async delete(k) { m.delete(k); },
      async list({ prefix = "" } = {}) { return { blobs: [...m].filter(([k]) => k.startsWith(prefix)).map(([key, e]) => ({ key, etag: e.etag })) }; },
    };
  };
}
