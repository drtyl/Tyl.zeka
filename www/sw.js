// sw.js — tarayıcıda (GitHub Pages) internetsiz açılış için. Android uygulamasında kullanılmaz.
const SURUM = "lonca-5";
const DOSYALAR = ["./", "index.html", "tohum.js", "zihin-isci.js", "cekirdek/zihin-motor.js", "cekirdek/depo.js", "cekirdek/cekirdek.js", "manifest.webmanifest", "ikon-192.png", "ikon-512.png", "kutuphane/pdf.min.mjs", "kutuphane/pdf.worker.min.mjs", "kutuphane/jszip.min.js"];
self.addEventListener("install", e => e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== SURUM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request)));
});
