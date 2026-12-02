// Öğretmeyi kabul etme denemesi: kullanıcı bir soruyu ve cevabını AYNI mesajda, doğal biçimde yazınca
// (soru sözü "kaçtır/nedir" içerse bile) kabul edilmeli, aynen hatırlanmalı, çözülmüş sorun olmalı; uygunsa genellenmeli.
// Çalıştır: node test/ogretme-denemesi.js
const vm = require("vm"), fs = require("fs"), path = require("path");
const c = { self: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, "../www/tohum.js"), "utf8"), c);
const m = require(path.join(__dirname, "../www/cekirdek/zihin-motor.js")).Motor(); const y = m.yukle(c.self.TOHUM, {});
let hata = 0; const bak = (ad, k, ek) => { console.log((k ? "✓ " : "✗ ") + ad + (ek ? "  — " + ek : "")); if (!k) hata++; };
bak("yüklendi", !y.hatalar.length, y.hatalar.join("; "));
const cev = t => m.cevapla(t).sonuc.cevap;
const noron = t => m.cevapla(t).sonuc.noron;
const cozuldu = t => { const q = m.bilgi().sinav.sorular.find(x => x.mesaj === t); return q && q.gecti; };

// 1) Kullanıcının tam yazdığı biçim: "soru kaçtır cevap 4"
cev("40'ın 10'da biri kaçtır cevap 4");
bak("“… kaçtır cevap 4” kabul edildi ve hatırlanıyor", cev("40'ın 10'da biri kaçtır") === "4", cev("40'ın 10'da biri kaçtır"));
bak("öğretilen soru çözülmüş sayılıyor", cozuldu("40'ın 10'da biri kaçtır"));
bak("tek örnekten kesir genelleşti (60→6)", cev("60'ın 10'da biri") === "6", cev("60'ın 10'da biri"));
bak("90'ın 10'da biri → 9", cev("90'ın 10'da biri kaçtır") === "9");

// 2) Tanım: tek mesajda
cev("kedi nedir cevap hayvan");
bak("“kedi nedir cevap hayvan” → hatırlanıyor", cev("kedi nedir") === "hayvan", cev("kedi nedir"));
bak("“kedi ne” de aynı cevabı verir", cev("kedi ne") === "hayvan");

// 3) Farklı ayraçlar
cev("başkent nedir -> Ankara");
bak("ok işareti (->)", cev("başkent nedir") === "Ankara");
cev("köpek nedir hayvan");
bak("ayraçsız tanım (X nedir Y)", cev("köpek nedir") === "hayvan");
cev("yarım elma neydi = 0,5");

// 4) Normal mesaj öğretme sanılmamalı
bak("selam öğretme değil", noron("merhaba nasılsın") !== "ezber-ogret", noron("merhaba nasılsın"));
bak("boş yere ezber kurmadı (şiir)", noron("bana kısa bir şiir yaz") !== "ezber-ogret");

// 5) Yüzde (sayı iki kez okunmuyor)
bak("“200'ün yüzde 15'i” → 30 içeriyor", /\b30\b/.test(cev("200'ün yüzde 15'i")), cev("200'ün yüzde 15'i"));

// 6) Eski bare biçim hâlâ çalışıyor
cev("günaydın çoğulu günaydınlar");
bak("bare biçim: “çiçek çoğulu” → çiçekler", cev("çiçek çoğulu") === "çiçekler");

const d = m.bilgi();
bak("temel sınav bozulmadı", d.sinav.sorular.filter(q => q.kaynak === "temel").every(q => q.gecti), d.sinav.gecen + "/" + d.sinav.toplam);
console.log(hata ? "\n" + hata + " DENEME BAŞARISIZ" : "\nHepsi geçti."); process.exit(hata ? 1 : 0);
