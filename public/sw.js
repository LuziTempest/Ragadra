/*
 * Mode luring. Yang disimpan hanya tampilan aplikasi (halaman, skrip, huruf, ikon).
 * Data latihan dan /api tidak pernah masuk ke sini.
 */
const CACHE = "ragadra-v2", GAMBAR = "ragadra-gambar-v1";
const HALAMAN = ["/", "/jadwal", "/progres", "/kitab", "/hadiah", "/pengaturan"];
const ASET = ["/icon.svg", "/ikon-192.png", "/ikon-512.png"];
const ASET_BUILD = /\/_next\/static\/[^"'\\\s)<>]+/g;

/** Mengambil versi terbaru semua halaman beserta berkas yang dipakainya, lalu membuang yang lama. */
async function segarkan() {
  const c = await caches.open(CACHE), perlu = new Set(ASET), halaman = [];
  for (const h of HALAMAN) {
    const r = await fetch(h, { cache: "no-store" });
    if (!r.ok || r.redirected) throw new Error(h);
    const teks = await r.clone().text();
    for (const u of teks.match(ASET_BUILD) ?? []) perlu.add(u);
    halaman.push([h, r]);
  }
  const simpan = async (u) => {
    if (ASET.includes(u) || !(await c.match(u))) {
      const r = await fetch(u);
      if (r.ok) await c.put(u, r);
    }
  };
  await Promise.all([...perlu].map(simpan));
  // Huruf dirujuk dari dalam CSS.
  for (const css of [...perlu].filter((u) => u.split("?")[0].endsWith(".css"))) {
    const r = await c.match(css);
    if (!r) continue;
    const dasar = new URL(css, location.origin);
    for (const m of (await r.text()).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const u = new URL(m[1], dasar);
      if (u.origin === location.origin && /latin[^/]*\.woff2$/.test(u.pathname)) perlu.add(u.pathname);
    }
  }
  await Promise.all([...perlu].filter((u) => u.endsWith(".woff2")).map(simpan));
  for (const [h, r] of halaman) await c.put(h, r);
  for (const k of await c.keys()) {
    const u = new URL(k.url);
    if (!HALAMAN.includes(u.pathname) && !perlu.has(u.pathname + u.search) && !perlu.has(u.pathname)) await c.delete(k);
  }
}

self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(segarkan()); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== GAMBAR) await caches.delete(k);
  await self.clients.claim();
})()));
/** Mengunduh gambar satu per satu, tanpa mengulang yang sudah ada. */
async function simpanGambar(daftar) {
  const c = await caches.open(GAMBAR);
  for (const u of daftar) if (typeof u === "string" && u.startsWith("/aset/") && !(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); }
}
self.addEventListener("message", (e) => {
  if (e.data === "segarkan") e.waitUntil(segarkan().catch(() => {}));
  if (Array.isArray(e.data?.gambar)) e.waitUntil(simpanGambar(e.data.gambar).catch(() => {}));
});

self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;

  if (r.mode === "navigate") {
    // Utamakan versi terbaru; kalau tidak ada internet atau terlalu lama, pakai yang tersimpan.
    e.respondWith((async () => {
      const c = await caches.open(CACHE), ada = (await c.match(u.pathname)) ?? null;
      try {
        return await fetch(r, ada ? { signal: AbortSignal.timeout(4000) } : undefined);
      } catch {
        return ada ?? (await c.match("/")) ?? Response.error();
      }
    })());
    return;
  }
  if (u.pathname.startsWith("/aset/")) {
    // Gambar yang pernah dilihat tetap tampil tanpa internet.
    e.respondWith((async () => {
      const c = await caches.open(GAMBAR), ada = await c.match(u.pathname);
      if (ada) return ada;
      const j = await fetch(r);
      if (j.ok && j.status === 200) e.waitUntil(c.put(u.pathname, j.clone()));
      return j;
    })());
    return;
  }
  if (u.pathname.startsWith("/_next/static/") || ASET.includes(u.pathname)) {
    e.respondWith((async () => {
      const ada = await caches.match(r, { ignoreVary: true });
      return ada ?? fetch(r);
    })());
  }
});
