// Öğrenme çekirdeği denemesi (DreamCoder yöntemi): uyanıklıkta arayarak çözme, uykuda kavram çıkarma, rüyada yönlendirici eğitme.
// Çalıştır: node test/ogrenme-cekirdegi-denemesi.js
const vm = require("vm"), fs = require("fs"), path = require("path");
const c = { self: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, "../www/tohum.js"), "utf8"), c);
const m = require(path.join(__dirname, "../www/cekirdek/zihin-motor.js")).Motor(); const y = m.yukle(c.self.TOHUM, {});
let hata = 0; const bak = (ad, k, ek) => { console.log((k ? "✓ " : "✗ ") + ad + (ek ? "  — " + ek : "")); if (!k) hata++; };
bak("yüklendi", !y.hatalar.length, y.hatalar.join("; "));
// araç açıklamalarında ipucu olmayan, iki-üç araç ve sabit gerektiren sorunlar
const OD = [["2 ve 3 garip", "25"], ["4 ve 6 garip", "100"], ["2 ve 3 tuhaf", "26"], ["4 ve 6 tuhaf", "101"], ["2 ve 3 acayip", "50"], ["1 ve 2 acayip", "18"], ["2 ve 3 bambaşka", "24"], ["4 ve 6 bambaşka", "99"]];
m.odevEkle(OD.map(([mesaj, cevap]) => ({ mesaj, cevap })));
const say = {}; const t0 = Date.now();
while (Date.now() - t0 < 120000) { const is = m.isOner([], []); if (!is.sorun) break; const e = m.evrimAdim(400, { karakter: is.karakter, sahip: is.karakter, sorun: is.sorun.id }); if (e.sonuc.kabul) say[e.sonuc.yontem] = (say[e.sonuc.yontem] || 0) + 1; }
const b = m.bilgi(), od = b.sinav.sorular.filter(q => OD.some(o => o[0] === q.mesaj));
bak("bütün ödevler çözüldü", od.every(q => q.gecti), od.filter(q => !q.gecti).map(q => q.mesaj).join(", "));
bak("uyanıklık (arama) beceri buldu", (say.uyanik || 0) >= 1, JSON.stringify(say));
const cev = t => m.cevapla(t).sonuc;
bak("arayarak bulunan kural genelleşir: 5 ve 5 tuhaf → 101", cev("5 ve 5 tuhaf").cevap === "101", cev("5 ve 5 tuhaf").cevap + " / " + cev("5 ve 5 tuhaf").noron);
bak("5 ve 5 bambaşka → 99", cev("5 ve 5 bambaşka").cevap === "99", cev("5 ve 5 bambaşka").cevap);
for (let i = 0; i < 10; i++) m.evrimAdim(400, { karakter: ["atlas", "luna", "nova"][i % 3], bosta: true });
const Z = m.Z, d = m.bilgi();
bak("uykuda kavram çıkardı", Object.keys(Z.sablon.KAVRAMLAR).length >= 1, Object.values(Z.sablon.KAVRAMLAR).map(k => k.ad + "=" + Z.ruya.okunur(k.govde)).join(", "));
bak("rüyayla yönlendirici eğitildi", Object.keys(Z.ruya.MODELLER).length >= 1, Object.keys(Z.ruya.MODELLER).join(","));
bak("kavramdan sonra da cevaplar doğru", cev("5 ve 5 tuhaf").cevap === "101" && cev("5 ve 5 acayip").cevap === "200", cev("5 ve 5 acayip").cevap);
bak("sınav bozulmadı", d.sinav.gecen === d.sinav.toplam, d.sinav.gecen + "/" + d.sinav.toplam);
console.log(hata ? "\n" + hata + " DENEME BAŞARISIZ" : "\nHepsi geçti."); process.exit(hata ? 1 : 0);
