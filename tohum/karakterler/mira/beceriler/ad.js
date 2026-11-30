// Cevap: adını öğrenir ve hatırlar — "adım Ali", "benim adım ne?"
Z.noron({
  ad: "ad", tur: "cevap", aciklama: "adını öğrenir ve hatırlar",
  calis(a) {
    const m = a.metin, K = Z.H.kisi;
    if (/\b(adım|ismim)\s+(ne|nedir)\b|\b(adımı|ismimi)\s+(biliyor|hatırlıyor)|\bben kimim\b/.test(m))
      return K.ad ? { cevap: "Senin adın " + K.ad + ".", guven: 0.95 } : { cevap: "Adını henüz bilmiyorum. Adın ne?", guven: 0.9, sonra() { Z.H.durum.beklenti = { tur: "ad", kalan: 1 }; } };
    const h = a.ham.replace(/[.!]/g, "").trim();
    const r = /^(?:benim\s+)?(?:adım|ismim)\s+([a-zA-ZçğıöşüâîÇĞİÖŞÜ]+)/i.exec(h) || /^bana\s+([a-zA-ZçğıöşüâîÇĞİÖŞÜ]+)\s+(?:de|diyebilirsin)$/i.exec(h);
    if (r && !/^(ne|nedir|neydi)$/i.test(r[1])) {
      const ad = Z.dil.buyukBas(Z.dil.kucuk(r[1]));
      return { cevap: "Memnun oldum " + ad + "! Adını aklımda tutacağım.", guven: 0.94, sonra() { Z.H.kisi.ad = ad; } };
    }
    if (a.beklenti && a.beklenti.tur === "ad" && a.kelimeler.length <= 3 && !a.soru) {
      const ad = Z.dil.buyukBas(Z.dil.kucuk(a.ham.replace(/[.!]/g, "").trim().split(/\s+/).pop()));
      return { cevap: "Memnun oldum " + ad + "!", guven: 0.9, sonra() { Z.H.kisi.ad = ad; } };
    }
    return null;
  }
});
