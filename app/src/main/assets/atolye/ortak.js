"use strict";
/* Atölye'nin ortak araçları */
const $ = id => document.getElementById(id);
const D = { proje: "", projeler: [], bolum: "dosyalar" };
function ek(ana, etiket, yazi, sinif) { const e = document.createElement(etiket); if (yazi !== undefined && yazi !== null) e.textContent = yazi; if (sinif) e.className = sinif; if (ana) ana.appendChild(e); return e; }
function dugme(ana, yazi, f, sinif) { const b = ek(ana, "button", yazi, sinif); b.type = "button"; b.onclick = f; return b; }
const P = s => Object.assign({ proje: D.proje }, s);
function boy(n) { return n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0).replace(".", ",") + " KB" : n < 1073741824 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : (n / 1073741824).toFixed(2).replace(".", ",") + " GB"; }
function zaman(t) { const d = new Date(t), f = (Date.now() - t) / 1000, s = d.toLocaleTimeString("tr", { hour: "2-digit", minute: "2-digit" }); if (f < 60) return "az önce"; if (f < 3600) return Math.floor(f / 60) + " dk önce"; if (d.toDateString() === new Date().toDateString()) return "bugün " + s; return d.toLocaleDateString("tr", { day: "numeric", month: "long" }) + " " + s; }
let bilgiZ; function bilgi(m, uzun) { $("bilgi").textContent = m; $("bilgi").hidden = false; clearTimeout(bilgiZ); bilgiZ = setTimeout(() => $("bilgi").hidden = true, uzun ? 6000 : 2600); }
/** İşi yapar; hata olursa söyler. */
async function dene(f, m) { try { const r = await f(); if (m) bilgi(m); return r === undefined ? true : r; } catch (e) { console.error(e); bilgi(e.message, true); return undefined; } }

/* Pencereler: hepsi söz döndürür, geri tuşu kapatır (null) */
let pencereKapat = null;
function pencere(kur) {
  if (pencereKapat) pencereKapat(null);
  return new Promise(t => {
    const p = $("pencere"); p.textContent = ""; $("perde").hidden = false; p.scrollTop = 0;
    const kapat = v => { if (pencereKapat !== kapat) return; pencereKapat = null; $("perde").hidden = true; p.textContent = ""; t(v); };
    pencereKapat = kapat; kur(p, kapat);
  });
}
$("perde").addEventListener("click", e => { if (e.target === $("perde") && pencereKapat) pencereKapat(null); });
function sor(baslik, ilk, s = {}) {
  return pencere((p, k) => {
    ek(p, "h3", baslik); if (s.not) ek(p, "p", s.not, "s");
    const f = ek(p, "form"), i = ek(f, "input"); i.value = ilk || ""; i.placeholder = s.ornek || ""; i.autocapitalize = s.ad ? "words" : "off"; i.autocomplete = "off"; i.spellcheck = false; i.setAttribute("aria-label", baslik);
    const r = ek(f, "div", null, "sira"); dugme(r, "Vazgeç", () => k(null)); const o = ek(r, "button", s.dugme || "Tamam", "ana");
    o.type = "submit"; f.onsubmit = e => { e.preventDefault(); if (i.value.trim()) k(i.value.trim()); };
    setTimeout(() => { i.focus(); const n = i.value.lastIndexOf("."), b = i.value.lastIndexOf("/") + 1; if (ilk) i.setSelectionRange(b, n > b ? n : i.value.length); }, 60);
  });
}
function onay(baslik, not, evet, kirmizi) { return pencere((p, k) => { ek(p, "h3", baslik); if (not) ek(p, "p", not, "s"); const r = ek(p, "div", null, "sira"); dugme(r, "Vazgeç", () => k(false)); dugme(r, evet || "Evet", () => k(true), kirmizi ? "kirmizi" : "ana"); }).then(v => v === true); }
/** secenekler: [[değer, ad, açıklama, sınıf]] */
function sec(baslik, secenekler, secili) { return pencere((p, k) => { ek(p, "h3", baslik); const l = ek(p, "div", null, "liste"); secenekler.forEach(s => { const b = dugme(l, s[1], () => k(s[0]), (s[3] || "") + (secili !== undefined && s[0] === secili ? " secili" : "")); if (s[2]) ek(b, "small", s[2]); }); }); }

function bolumAc(ad) {
  D.bolum = ad;
  document.querySelectorAll("main>section").forEach(s => s.classList.toggle("acik", s.id === "s-" + ad));
  document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-current", b.dataset.s === ad));
  if (ad === "kod") Editor.goster(); else if (document.activeElement) document.activeElement.blur();
  if (ad === "konsol") Konsol.ac(); if (ad === "kabuk") KabukSayfa.ciz(); if (ad === "dosyalar") Dosyalar.yukle();
}
