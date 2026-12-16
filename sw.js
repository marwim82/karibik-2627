// Offline-Cache: erst Netz. Liegt eine gespeicherte Kopie vor, wird nach 4 s diese gezeigt und im Hintergrund aktualisiert.
// Ohne gespeicherte Kopie wird so lange gewartet, bis das Netz antwortet.
const CACHE = "karibik-1797454168381";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "data.enc"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const key = url.pathname.endsWith("/") ? "./" : url.pathname.split("/").pop();
  const net = (async () => {
    const r = await fetch(e.request, { cache: "no-store" });
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  })();
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(key);
    if (!hit) return net.catch(() => Response.error());
    const late = new Promise(res => setTimeout(() => res(hit), 4000));
    return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), late]);
  })());
});
