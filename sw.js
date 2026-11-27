// sw.js — çevrimdışı açılış için uygulama dosyalarını önbelleğe alır.
// Groq istekleri asla önbelleğe alınmaz. Yeni sürüm yayınlayınca SURUM'u değiştirin.
const SURUM = "tyl-firca-1";
const DOSYALAR = ["./", "index.html", "resim.js", "groq.js", "resim-baglanti.js", "tyl.js",
  "g-0001.tyl", "h-0001.tyl", "y-0001.tyl", "s-0001.tyl", "n-0001.tyl", "ortak.hfz",
  "manifest.webmanifest", "ikon-192.png", "ikon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (l) {
    return Promise.all(l.filter(function (k) { return k !== SURUM; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Önce ağ, olmazsa önbellek: güncellemeler hemen görünür, internet yoksa uygulama yine açılır
self.addEventListener("fetch", function (e) {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    const k = r.clone();
    caches.open(SURUM).then(function (c) { c.put(e.request, k); });
    return r;
  }).catch(function () { return caches.match(e.request); }));
});
