/* Works offline. New versions are fetched past the browser's own cache so all files match. */
const VERSION = "20261231-0239", CACHE = "hifz-" + VERSION, V = "?v=" + VERSION;
const SHELL = ["./", "index.html", "style.css" + V, "core.js" + V, "align.js" + V, "app.js" + V, "data/ph.json" + V, "data/juz30.json" + V, "data/t-muallim.json" + V, "data/t-husary.json" + V, "data/t-minshawi.json" + V, "data/t-alafasy.json" + V, "fonts/amiri-quran.woff2", "fonts/readex-pro-arabic-wght-normal.woff2", "fonts/readex-pro-latin-wght-normal.woff2", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("hifz-2") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    const saved = () => caches.match("index.html"), net = fetch(r.url, { cache: "no-cache" }).then(x => x.ok ? x : saved().then(s => s || x));
    e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 4000))]).then(x => x || saved().then(s => s || net)).catch(saved)); return;
  }
  e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return x; })));
});
