// Algı: seni tanır — her mesajda yazış tarzını, saatleri, kelimelerini kaydeder (kisi/kullanici.json)
Z.noron({
  ad: "kisiAlgisi", tur: "algi", aciklama: "yazış tarzını, saatlerini ve sık kelimelerini öğrenir",
  calis(a) {
    const K = Z.H.kisi; if (!K || a.sinav) return true;
    K.mesajSayisi = (K.mesajSayisi || 0) + 1;
    K.toplamKelime = (K.toplamKelime || 0) + a.kelimeler.length;
    const saat = (a.zaman ? new Date(a.zaman) : new Date()).getHours();
    K.saatler = K.saatler || {}; K.saatler[saat] = (K.saatler[saat] || 0) + 1;
    K.kelimeler = K.kelimeler || {};
    for (const k of a.kokler) if (k.length >= 3 && !/^\d/.test(k)) K.kelimeler[k] = (K.kelimeler[k] || 0) + 1;
    const ks = Object.entries(K.kelimeler); if (ks.length > 400) { ks.sort((x, y) => y[1] - x[1]); K.kelimeler = Object.fromEntries(ks.slice(0, 300)); }
    if (a.soru) K.soruSayisi = (K.soruSayisi || 0) + 1;
    K.duygular = K.duygular || { olumlu: 0, olumsuz: 0, nötr: 0 }; K.duygular[a.duygu] = (K.duygular[a.duygu] || 0) + 1;
    K.sonMesaj = a.zaman || new Date().toISOString();
    // sözlük: kullandığın kelimeler kök bulmayı iyileştirir
    const S = Z.H.sozluk; for (const k of a.kelimeler) if (k.length >= 3) S[k] = (S[k] || 0) + 1;
    return true;
  }
});
