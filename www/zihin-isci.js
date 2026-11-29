// zihin-isci.js — Zihin bu işçinin (worker) içinde yaşar: ekrandan ayrı çalışır, ekranı dondurmaz.
// Sonsuz döngüye giren bir değişiklik olursa çekirdek bu işçiyi kapatıp zihni dosyalarından yeniden kurar.
importScripts("cekirdek/zihin-motor.js");
const motor = ZihinMotor.Motor();
onmessage = function (e) {
  const d = e.data; let cevap;
  try {
    if (d.tur === "yukle") cevap = motor.yukle(d.dosyalar, d.istatistik);
    else if (d.tur === "cevapla") cevap = motor.cevapla(d.mesaj, d.zaman);
    else if (d.tur === "geri") cevap = motor.geri(d.g);
    else if (d.tur === "evrim") cevap = motor.evrimAdim(d.butce);
    else if (d.tur === "saglik") cevap = motor.saglik();
    else if (d.tur === "bilgi") cevap = motor.bilgi();
    else if (d.tur === "oku") cevap = motor.oku(d.baslik, d.metin);
    else if (d.tur === "metinSil") cevap = motor.metinSil(d.id);
    else if (d.tur === "odevEkle") cevap = motor.odevEkle(d.liste);
    else if (d.tur === "soruSil") cevap = motor.soruSil(d.id);
    else if (d.tur === "harita") cevap = motor.harita();
    else if (d.tur === "dene") cevap = motor.dene(d.degisiklik, d.ornekler);
    else if (d.tur === "ekle") cevap = motor.ekle(d.degisiklik, d.ornekler, d.zorla);
    else throw new Error("bilinmeyen istek: " + d.tur);
    postMessage({ no: d.no, ok: true, cevap });
  } catch (x) { postMessage({ no: d.no, ok: false, hata: String((x && x.message) || x) }); }
};
