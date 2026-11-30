// zihin-isci.js — Zihin işçilerin (worker) içinde yaşar: ekrandan ayrı çalışır, ekranı dondurmaz.
// İki rol vardır:
//   KONUŞMA İŞÇİSİ: gerçek zihin. Seninle konuşur, öğrendiklerini yazar, önerileri kabul eder. Hiç uzun iş yapmaz.
//   ÇALIŞMA İŞÇİLERİ: zihnin kopyasıyla aynı anda, süre sınırı olmadan gelişim önerileri üretip sınar.
//   Çalışırken düzenli NABIZ gönderirler; nabız kesilirse bekçi önce yardım ister, düzelmezse işi sonlandırır.
importScripts("cekirdek/zihin-motor.js");
const motor = ZihinMotor.Motor();
let rol = "konusma", is = null;
function nabizAc(sik) {
  if (rol !== "calisma") { ZihinMotor.nabizBagla(null); return; }
  ZihinMotor.nabizBagla(yer => postMessage({ nabiz: true, is, yer, t: Date.now() }), sik);
}
onmessage = function (e) {
  const d = e.data; let cevap;
  try {
    is = d.is || null; nabizAc(d.izle);
    if (d.tur === "rol") { rol = d.rol; cevap = { rol }; }
    else if (d.tur === "yukle") cevap = motor.yukle(d.dosyalar, d.istatistik, d.base, d.karantina);
    else if (d.tur === "cevapla") cevap = motor.cevapla(d.mesaj, d.zaman, d.karakter);
    else if (d.tur === "geri") cevap = motor.geri(d.g);
    else if (d.tur === "evrim") cevap = motor.evrimAdim(d.butce);
    else if (d.tur === "teklif") { if (d.istatistik) motor.istatistikAyarla(d.istatistik); if (d.karantina) motor.karantinaEkle(d.karantina); cevap = motor.evrimTeklif(d.butce, d.sinirsiz, d.yasakYontem, d.odak); }
    else if (d.tur === "sina") { if (d.karantina) motor.karantinaEkle(d.karantina); cevap = motor.teklifSina(d.p, d.sinirsiz); }
    else if (d.tur === "teklifUygula") cevap = motor.teklifUygula(d.teklif);
    else if (d.tur === "anlik") cevap = motor.anlik();
    else if (d.tur === "surumler") cevap = motor.surumler();
    else if (d.tur === "karantina") cevap = motor.karantinaEkle(d.liste);
    else if (d.tur === "saglik") cevap = motor.saglik();
    else if (d.tur === "bilgi") cevap = motor.bilgi();
    else if (d.tur === "oku") cevap = motor.oku(d.baslik, d.metin, d.okuyan);
    else if (d.tur === "yerlestir") cevap = motor.yerlestir();
    else if (d.tur === "karakterYaz") cevap = motor.karakterYaz(d.id, d.kimlik);
    else if (d.tur === "noronVer") cevap = motor.noronVer(d.ad, d.kid);
    else if (d.tur === "geriYukle") cevap = motor.geriYukle(d.degisiklik);
    else if (d.tur === "sorunBirak") cevap = motor.sorunBirak(d.id, d.birak);
    else if (d.tur === "isOner") cevap = motor.isOner(d.mesgulSorunlar, d.mesgulKarakterler, d.sira, d.kenar);
    else if (d.tur === "yardimciOner") cevap = motor.yardimciOner(d.sorunId, d.sahip, d.haric);
    else if (d.tur === "baglantiGuncelle") cevap = motor.baglantiGuncelle(d.a, d.b, d.delta);
    else if (d.tur === "kisiGuncelle") cevap = motor.kisiGuncelle(d.alanlar);
    else if (d.tur === "metinSil") cevap = motor.metinSil(d.id);
    else if (d.tur === "odevEkle") cevap = motor.odevEkle(d.liste);
    else if (d.tur === "soruSil") cevap = motor.soruSil(d.id);
    else if (d.tur === "harita") cevap = motor.harita();
    else if (d.tur === "dene") cevap = motor.dene(d.degisiklik, d.ornekler, d.izin);
    else if (d.tur === "ekle") cevap = motor.ekle(d.degisiklik, d.ornekler, d.zorla, d.izin);
    else throw new Error("bilinmeyen istek: " + d.tur);
    if (rol === "calisma") cevap = Object.assign({}, cevap, { _karantina: Array.from(ZihinMotor.KARANTINA) });
    postMessage({ no: d.no, ok: true, cevap });
  } catch (x) { postMessage({ no: d.no, ok: false, hata: String((x && x.message) || x) }); }
};
