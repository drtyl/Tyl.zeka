// Cevap: selamlaşma
Z.noron({
  ad: "selam", tur: "cevap", aciklama: "selama karşılık verir",
  calis(a) {
    const m = a.metin, ad = Z.H.kisi && Z.H.kisi.ad ? " " + Z.H.kisi.ad : "";
    if (a.kelimeler.length > 3) return null;                  // uzun cümle selam değildir
    // selamdan sonra başka bir şey soruluyorsa ("günaydın çoğulu") bu bir selam değildir
    const HITAP = /^(herkese|herkes|arkadaşlar|dostum|dostlar|canım|hocam|abi|abla|millet|ekip|lonca|loncam|size|sana|ve|de|da|efendim|beyler|hanımlar|ya|yine|tekrar|bugün|güzel|kolay|gelsin|hayırlı|sabahlar|akşamlar|geceler)$/;
    const adlar = Object.values(Z.H.karakterler || {}).map(k => Z.dil.kucuk((k.kimlik || {}).ad || "")).concat([Z.dil.kucuk((Z.H.kisi || {}).ad || "")]);
    const ilk = /^(selamün aleyküm|selamun aleykum|iyi akşamlar|iyi geceler|tatlı rüyalar|\S+)/.exec(m)[0];
    const kalan = Z.dil.kelimeler(m.slice(ilk.length)).filter(w => !HITAP.test(w) && !adlar.includes(w));
    if (kalan.length) return null;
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
