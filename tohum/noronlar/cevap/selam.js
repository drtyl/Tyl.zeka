// Cevap: selamlaşma
Z.noron({
  ad: "selam", tur: "cevap", aciklama: "selama karşılık verir",
  calis(a) {
    const m = a.metin, ad = Z.H.kisi && Z.H.kisi.ad ? " " + Z.H.kisi.ad : "";
    if (a.kelimeler.length > 3) return null;                  // uzun cümle selam değildir
    if (/^(selamün aleyküm|selamun aleykum|sa|slm|selam|merhaba|merhabalar|mrb|hey|selamlar)\b/.test(m)) {
      if (/^(selamün|selamun|sa\b)/.test(m)) return { cevap: "Aleyküm selam" + ad + "!", guven: 0.95 };
      return { cevap: "Merhaba" + ad + "!", guven: 0.92 };
    }
    if (/^günaydın/.test(m)) return { cevap: "Günaydın" + ad + "!", guven: 0.95 };
    if (/^iyi akşamlar/.test(m)) return { cevap: "İyi akşamlar" + ad + "!", guven: 0.95 };
    if (/^(iyi geceler|tatlı rüyalar)/.test(m)) return { cevap: "İyi geceler" + ad + ", dinlen.", guven: 0.95 };
    return null;
  }
});
