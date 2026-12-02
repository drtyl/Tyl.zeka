// Algı: BAĞLAM — "o nedir", "onun yan etkileri neler", "bunu hecele" gibi önceki konuya gönderen sözleri anlar.
// Son konuşulan konuyu (H.durum.sonKonu) mesajdaki "o / bu / onu / bunun…" yerine koyar.
const ZAMIR = /(^|\s)(o|bu|şu|onu|bunu|şunu|onun|bunun|şunun|ona|buna|onda|bunda|ondan|bundan)(?=\s|$|[?.!,])/i;
Z.noron({
  ad: "baglam", tur: "algi", aciklama: "önceki konuya gönderen sözleri anlar",
  calis(a) {
    const konu = Z.H.durum.sonKonu;
    if (!konu || a.kelimeler.length > 8 || !ZAMIR.test(a.ham)) return true;
    if (/^(o|bu|şu)\s+(ne|nedir)\b/i.test(a.ham) || a.soru || /(hecele|yaz|anlat|açıkla|söyle)/.test(a.metin)) {
      a.hamOnce = a.ham;
      a.ham = a.ham.replace(ZAMIR, (t, bas) => bas + konu);
      a.baglam = konu;
      a.metin = Z.dil.normal(a.ham); a.kelimeler = Z.dil.kelimeler(a.ham); a.kokler = a.kelimeler.map(Z.dil.kok); a.sayilar = Z.dil.sayilar(a.ham);
    }
    return true;
  }
});
