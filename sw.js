// Opens the app from the saved copy right away, then refreshes that copy
// in the background, so it works with weak or no signal.
const CACHE = "get-outdoors-v1";
const FILES = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
const FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("get-outdoors-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || (url.origin !== location.origin && !FONTS.includes(url.origin))) return;
  const key = e.request.mode === "navigate" ? "./" : e.request;
  const fresh = fetch(e.request).then(async r => {
    if (r.ok || r.type === "opaque") {
      const copy = r.clone();
      await (await caches.open(CACHE)).put(key, copy);
    }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
