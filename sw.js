const C = "oz-plan-v16";
const FILES = ["./", "index.html", "styles.css?v=16", "data.js?v=16", "fx.js?v=16", "app.js?v=16", "mc.css?v=16", "mc.js?v=16", "land.js?v=16", "ph-ca.jpg", "ph-au.jpg", "ph-nz.jpg", "rubik-cyr.woff2", "rubik-lat.woff2", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
