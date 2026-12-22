"use strict";
/* Açılış */
const ISLER = { yeniDosya: () => Dosyalar.yeniDosya(), yeniKlasor: () => Dosyalar.yeniKlasor(), yukle: () => Dosyalar.yukleSec(), ara: () => Dosyalar.ara(), konsolSuz: () => { Konsol.suz = !Konsol.suz; $("suzBtn").textContent = Konsol.suz ? "Hepsini göster" : "Yalnız hatalar"; Konsol.ciz(true); }, konsolTemizle: async () => { await dene(() => Kabuk.kayit.temizle(P())); Konsol.son = 0; Konsol.satirlar = []; Konsol.ciz(); Konsol.say(); }, konsolKopyala: () => dene(() => Kabuk.pano.yaz(Konsol.satirlar.slice(-200).map(s => new Date(s.an).toLocaleTimeString("tr") + " " + s.d + ": " + s.m + (s.y ? "  [" + s.y + "]" : "")).join("\n")), "Kopyalandı") };
document.querySelectorAll("[data-is]").forEach(b => b.onclick = () => ISLER[b.dataset.is]());
document.querySelectorAll("nav button").forEach(b => b.onclick = () => bolumAc(b.dataset.s));
$("projeBtn").onclick = () => KabukSayfa.projeMenu();
$("kaydetBtn").onclick = () => Editor.kaydet();
$("calistirBtn").onclick = async () => {
  if (!D.proje || !(await Editor.hepsiniKaydet())) return; const p = (await KabukSayfa.projeler()).find(x => x.id === D.proje);
  if (!p || !p.giris) { if (await onay("Açılacak sayfa yok", "Projede bir index.html olmalı.", "index.html oluştur")) { await dene(() => Kabuk.dosya.yaz("index.html", BASLANGIC.html, P())); await Dosyalar.yukle(); Editor.ac("index.html"); } return; }
  dene(() => Kabuk.proje.calistir(D.proje));
};
window.__kabukGeriKur = Kabuk.geri(() => {
  if (pencereKapat) { pencereKapat(null); return true; } if (!$("bulCubuk").hidden && D.bolum === "kod") { Editor.bulKapat(); return true; }
  if (D.bolum !== "dosyalar") { bolumAc("dosyalar"); return true; } return false;
});
window.atolyeAyril = () => Editor.taslakYaz();
window.atolyeGit = async (p, d) => { if (p && D.projeler.some(x => x.id === p) || p && (await KabukSayfa.projeler()).some(x => x.id === p)) await KabukSayfa.projeSec(p); if (d) Editor.ac(d); };
document.addEventListener("visibilitychange", async () => { if (document.hidden) return Editor.taslakYaz(); if (!D.proje) return; await Editor.diskeBak(); if (D.bolum === "dosyalar") Dosyalar.yukle(); Konsol.cek(); });
window.addEventListener("error", e => window.__denetim || bilgi("Atölye hatası: " + e.message, true)); window.addEventListener("unhandledrejection", e => bilgi(String(e.reason && e.reason.message || e.reason), true));
(async () => {
  Editor.kur(); const q = new URLSearchParams(location.search), l = await KabukSayfa.projeler(), id = [q.get("proje"), localStorage.getItem("proje"), (l.find(p => p.etkin) || {}).id].find(x => x && l.some(p => p.id === x));
  if (id) await KabukSayfa.projeSec(id); else { await KabukSayfa.projeler(); Dosyalar.ciz(); Editor.ciz(); }
  if (q.get("dosya")) Editor.ac(q.get("dosya")); setInterval(() => Konsol.cek(), 800);
})();
