// Lonca çekirdek denemesi (Node, tarayıcısız): karakterlere dağılım, birebir konuşma ve yönlendirme,
// çoklu cevap (en güvenilir önce, farklı olan ekler, aynı olan katılır, düşük güvenli susar), karaktere odaklı gelişim,
// yeni karakter, kimlik koruması, sorunu bırakma. Çalıştır: node test/lonca-cekirdek-denemesi.js
const vm = require("vm"), fs = require("fs"), path = require("path");
const c = { self: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, "../www/tohum.js"), "utf8"), c);
const ZM = require(path.join(__dirname, "../www/cekirdek/zihin-motor.js"));
const m = ZM.Motor(); const y = m.yukle(c.self.TOHUM, {});
let hata = 0; const bak = (ad, kosul, ek) => { console.log((kosul ? "✓ " : "✗ ") + ad + (ek ? "  — " + ek : "")); if (!kosul) hata++; };
bak("yüklendi (hatasız)", !y.hatalar.length, y.sinav.gecen + "/" + y.sinav.toplam);
const Z = m.Z, sor = (x, k) => Z.beyin.cevapla(x, { karakter: k, zaman: new Date().toISOString() });
let r = sor("12 kere 7"); bak("hesabı Atlas cevaplar", r.karakter === "atlas", r.cevap);
r = sor("kimsiniz"); bak("kimsiniz → Lonca tanıtımı", /Lonca/.test(r.cevap));
r = sor("12 kere 7", "mira"); bak("Mira'ya hesap sorunca Atlas'a yönlendirir", r.karakter === "atlas" && r.yonlendiren && r.yonlendiren.karakter === "mira");
r = sor("merhaba", "atlas"); bak("birebir selamı seçilen karakter söyler", r.karakter === "atlas", r.cevap);
// Çoklu cevap: aynı soruya Medica farklı, Luna aynı cevabı versin; Nova'nın güveni düşük
const ekle = (ad, kar, cevap, guven) => { Z.noron({ ad, tur: "cevap", aciklama: "deneme", calis(a) { return a.metin === "12 kere 7" ? { cevap, guven } : null; } }); const n = Z.noronlar.find(x => x.ad === ad); n.karakter = kar; };
ekle("d-medica", "medica", "84 eder; ilaç dozu hesaplıyorsan birimi de kontrol et.", 0.9);
ekle("d-luna", "luna", "12 * 7 = 84", 0.9);
ekle("d-nova", "nova", "Belki 85?", 0.3);
r = sor("12 kere 7");
const ek = r.ekler || [];
bak("ilk cevap yine en güvenilirden (Atlas)", r.karakter === "atlas");
bak("Medica farklı cevabıyla ekler", ek.some(e => e.karakter === "medica" && e.tur === "ekleme" && e.yanit === "atlas"));
bak("Luna aynı cevaba katılır", ek.some(e => e.karakter === "luna" && e.tur === "katilim"));
bak("Nova (düşük güven) susar", !ek.some(e => e.karakter === "nova"), JSON.stringify(ek.map(e => e.karakter + ":" + e.tur)));
Z.noronlar = Z.noronlar.filter(n => !/^d-/.test(n.ad));
// Karaktere odaklı gelişim
m.odevEkle([{ mesaj: "kalem kelimesini ters yaz", cevap: "melak" }, { mesaj: "kitap kelimesini ters yaz", cevap: "patik" }]);
const is = m.isOner([], []); bak("iş önerisi dil karakterine", is.karakter === "luna", JSON.stringify(is.sorun && is.sorun.mesaj));
let cozdu = null;
for (let i = 0; i < 40 && !cozdu; i++) { const e = m.evrimAdim(400, { karakter: is.karakter, sahip: is.karakter, sorun: is.sorun.id }); if (e.sonuc.kabul) cozdu = e.sonuc; }
// karakter, kardeş sorun da çözülene kadar çalışmayı sürdürür (gerçekte de süre sınırı yok)
const ikisi = () => m.bilgi().sinav.sorular.filter(q => /kelimesini ters yaz/.test(q.mesaj)).every(q => q.gecti);
for (let i = 0; i < 80 && cozdu && !ikisi(); i++) { const s2 = m.isOner([], []); if (!s2.sorun) break; m.evrimAdim(400, { karakter: s2.karakter, sahip: s2.karakter, sorun: s2.sorun.id }); }
bak("Luna sorunu çözdü ve dosyası kendi klasörüne yazıldı", cozdu && (cozdu.dosyalar || []).some(d => d.startsWith("karakterler/luna/")), cozdu && cozdu.dosyalar.join(","));
{ const d = m.cevapla("defter kelimesini ters yaz").sonuc.cevap; bak("öğrendiği kural genelleşir (defter → retfed)", d === "retfed", d); }
const kz = m.karakterYaz("zeynep", { ad: "Zeynep", uzmanlik: "Müzik", anahtarlar: ["müzik", "şarkı"] });
bak("yeni karakter 4 dosyayla doğar", kz.sonuc.yeni && Object.keys(kz.yazilar).filter(x => x.startsWith("karakterler/zeynep/")).length === 4);
Z.H.karakterler.atlas.kimlik.ad = "BOZUK"; m.cevapla("selam");
bak("kimliği karakter kendisi değiştiremez", Z.H.karakterler.atlas.kimlik.ad === "Atlas");
const b = m.bilgi(), acik = b.sinav.sorular.find(q => !q.gecti);
if (acik) { m.sorunBirak(acik.id, true); bak("bırakılan sorun sayılır", m.bilgi().sorunlar.birakilan === 1); }
console.log(hata ? "\n" + hata + " DENEME BAŞARISIZ" : "\nHepsi geçti."); process.exit(hata ? 1 : 0);
