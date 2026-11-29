// Cevap: OKUDUĞU METİNLER — özet, metinden cevap, bilmediği terimler, ilişkili kavramlar
Z.noron({
  ad: "metin", tur: "cevap", aciklama: "yüklediğin metinleri özetler, sorularına metinden cevap bulur",
  calis(a) {
    const L = Z.H.metinler || [], m = a.metin;
    if (/(hangi metinleri|neler okudun|okuduğun metinler|metinlerin neler)/.test(m))
      return { cevap: L.length ? "Okuduğum metinler:\n" + L.map(x => "• " + x.baslik + " (" + x.cumleler.length + " cümle)").join("\n") : "Henüz bir metin okumadım. Sohbetteki 📄 düğmesiyle metin yükleyebilirsin.", guven: 0.93 };
    if (!L.length) return null;
    if (/(özetle|özetini|özet çıkar|özeti ne|ne anlatıyor)/.test(m)) {
      const t = Z.okuma.metinBul(a.ham);
      return { cevap: "\"" + t.baslik + "\" özeti:\n" + t.ozet.map(i => "• " + t.cumleler[i]).join("\n"), guven: 0.94, konu: t.baslik };
    }
    if (/(bilmediğin|anlamadığın|terimler|önemli kelimeler|anahtar kelimeler)/.test(m)) {
      const t = Z.okuma.metinBul(a.ham), bilinmeyen = t.terimler.filter(k => !Z.H.bilgiler[Z.okuma.anahtar(k)]);
      return { cevap: "\"" + t.baslik + "\" içinde sık geçen sözler: " + t.terimler.slice(0, 12).join(", ") + "." + (bilinmeyen.length ? "\nAnlamını bilmediklerim: " + bilinmeyen.slice(0, 8).join(", ") + ". \"" + bilinmeyen[0] + " nedir\" diye sorarsan sana sorarım." : ""), guven: 0.92 };
    }
    let r = /^(.+?)\s+(?:neyle|nelerle|ne ile)\s+ilgili/.exec(a.ham.replace(/\?+$/, ""));
    if (r) {
      const l = Z.okuma.iliskili(r[1]);
      return { cevap: l.length ? Z.dil.buyukBas(r[1]) + " şunlarla bağlantılı: " + l.slice(0, 8).join(", ") + "." : r[1] + " için bir bağlantı bulamadım.", guven: 0.88, konu: r[1] };
    }
    // Soruya metinden cevap
    if (!a.soru && !/(anlat|bahset|açıkla|söyle)/.test(m)) return null;
    const s = Z.okuma.ara(a.ham, 2);
    if (!s.length || s[0].ort < Z.okuma.CEVAP_ESIK) return null;
    const cevap = s.filter(x => x.puan >= s[0].puan * 0.75).map(x => x.cumle).join("\n") + "\n(Kaynak: " + s[0].baslik + ")";
    return { cevap, guven: Math.min(0.9, 0.6 + 0.08 * s[0].ort), konu: null };
  }
});
