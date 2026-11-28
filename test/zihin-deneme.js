// Bilgisayarda zihni dener: başlangıç sınavı, konuşma, geri bildirim, evrim.
// Kullanım: node test/zihin-deneme.js [evrim adımı]
const vm = require("vm"), fs = require("fs"), path = require("path");
const kok = path.join(__dirname, "..");
const ctx = { self: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(kok + "/www/tohum.js", "utf8"), ctx);
const TOHUM = ctx.self.TOHUM;
const ZM = require(kok + "/www/cekirdek/zihin-motor.js");
const m = ZM.Motor();
const t0 = Date.now();
const y = m.yukle(TOHUM, {});
console.log(`Doğdu: ${y.noronSayisi} nöron, ${y.aracSayisi} araç, sınav ${y.sinav.gecen}/${y.sinav.toplam} (${Date.now() - t0} ms)`, y.hatalar.length ? y.hatalar : "");
console.log("Geçemedikleri:", m.bilgi().sinav.sorular.filter(q => !q.gecti).map(q => q.mesaj + " → " + q.beklenen).join(" | "));
const konus = (s) => { const r = m.cevapla(s, "2026-11-28T22:50:00"); console.log(`  sen: ${s}\n  zihin: ${r.sonuc.cevap.replace(/\n/g, " / ")}   [${r.sonuc.noron || "-"} ${Math.round(r.sonuc.guven * 100)}%]`); return r.sonuc; };
console.log("\n--- Konuşma ---");
["Merhaba", "adım Ahmet", "nasılsın", "iyiyim sağol", "12 ile 7'yi topla", "yirmi üç artı on dokuz", "3,5 kere 4", "250'nin yüzde 20'si", "entübasyon nedir", "hava yolunu güvenceye almak için trakeaya tüp yerleştirmek",
 "entübasyon ne demek", "unutma: perşembe nöbetim var", "nöbet ne zaman?", "en sevdiğim renk yeşil", "en sevdiğim renk ne?", "benim adım ne", "kediler nedir", "sen kimsin", "ne yapabilirsin", "çok yorgunum bugün", "beni tanıyor musun",
 "kalem kelimesini hecele", "bilgisayar kelimesini hecele", "kelebek kaç heceli"].forEach(konus);
console.log("\n--- Öğretme ---");
let r = konus("Ali nasılsın");
m.geri({ tur: "duzelt", mesaj: "Ali nasılsın", cevap: r.cevap, noron: r.noron, anlamadi: r.anlamadi, dogru: "İyiyim Ali, sen nasılsın?" });
konus("Ali nasılsın"); konus("Ayşe nasılsın");
r = konus("masa kelimesini büyük harfle yaz");
m.geri({ tur: "duzelt", mesaj: "masa kelimesini büyük harfle yaz", cevap: r.cevap, noron: r.noron, anlamadi: r.anlamadi, dogru: "MASA" });
r = konus("kitap kelimesinin son harfi");
m.geri({ tur: "duzelt", mesaj: "kitap kelimesinin son harfi", cevap: r.cevap, noron: r.noron, anlamadi: r.anlamadi, dogru: "p" });
r = konus("Merhaba"); m.geri({ tur: "iyi", mesaj: "Merhaba", cevap: r.cevap, noron: r.noron });
console.log("Sınav:", m.bilgi().sinav.gecen + "/" + m.bilgi().sinav.toplam);
const N = +process.argv[2] || 400;
console.log(`\n--- Evrim (${N} adım) ---`);
const t1 = Date.now(); let kabul = 0; const turler = {};
for (let i = 0; i < N; i++) {
  const e = m.evrimAdim(300);
  if (e.sonuc.kabul) { kabul++; turler[e.sonuc.tur] = (turler[e.sonuc.tur] || 0) + 1; if (e.sonuc.tur !== "kesif") console.log(`  #${i + 1} ✓ ${e.sonuc.baslik} — ${e.sonuc.ayrinti || ""} (sınav ${e.sonuc.puanOnce}→${e.sonuc.puanSonra}${e.sonuc.cozulen && e.sonuc.cozulen.length ? "; çözdü: " + e.sonuc.cozulen.join(", ") : ""})`); }
}
console.log(`${N} adım ${((Date.now() - t1) / 1000).toFixed(1)} sn, ${kabul} kabul`, turler, "istatistik:", JSON.stringify(m.bilgi().istatistik));
console.log("Sınav:", m.bilgi().sinav.gecen + "/" + m.bilgi().sinav.toplam, "geçemedikleri:", m.bilgi().sinav.sorular.filter(q => !q.gecti).map(q => q.mesaj).join(" | "));
console.log("\n--- Evrimden sonra ---");
["defter kelimesini hecele", "kalem kelimesinin çoğulu", "48 sayısını yazıyla yaz", "İstanbul kaç harfli", "29 asal mı", "kalem kelimesini tersten yaz", "elma kelimesini büyük harfle yaz", "araba kelimesinin son harfi", "Mehmet nasılsın"].forEach(konus);
console.log("Sağlık:", JSON.stringify(m.saglik()));
for (const q of m.bilgi().sinav.sorular.filter(q => !q.gecti)) { const Z = m.Z; Z.H = JSON.parse(JSON.stringify(m.H)); const s = Z.beyin.cevapla(q.mesaj, { sinav: true }); console.log("ÇÖZEMEDİĞİ:", q.mesaj, "→", s.cevap, JSON.stringify(s.adaylar)); }
