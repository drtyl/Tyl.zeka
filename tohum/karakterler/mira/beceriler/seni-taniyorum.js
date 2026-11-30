// Cevap: seni nasıl algıladığını anlatır — "beni tanıyor musun", "hakkımda ne biliyorsun"
Z.noron({
  ad: "seniTaniyorum", tur: "cevap", aciklama: "seni nasıl tanıdığını anlatır",
  calis(a) {
    if (!/(beni tanıyor musun|hakkımda ne biliyorsun|beni ne kadar tanıyorsun|beni anlat|ben nasıl biriyim)/.test(a.metin)) return null;
    const K = Z.H.kisi, p = [];
    p.push(K.ad ? "Adın " + K.ad + "." : "Adını henüz bilmiyorum.");
    if (K.mesajSayisi) p.push("Bana " + K.mesajSayisi + " mesaj yazdın; ortalama " + Math.round((K.toplamKelime || 0) / K.mesajSayisi) + " kelimeyle.");
    const s = Object.entries(K.saatler || {}).sort((x, y) => y[1] - x[1])[0];
    if (s) p.push("En çok " + s[0] + ":00 civarında yazıyorsun.");
    const k = Object.entries(K.kelimeler || {}).filter(([w]) => !/^(ne|bir|bu|ben|sen|ve|de|da|mi|için|çok)$/.test(w)).sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => x[0]);
    if (k.length) p.push("Sık kullandığın kelimeler: " + k.join(", ") + ".");
    const sev = Object.entries(K.sevdikleri || {}); if (sev.length) p.push("Sevdiklerin: " + sev.map(([a, b]) => a + " → " + b).join(", ") + ".");
    const beg = Object.entries(K.begenilen || {}).sort((x, y) => y[1] - x[1])[0]; if (beg) p.push("En çok \"" + beg[0] + "\" nöronumun cevaplarını beğeniyorsun.");
    if (K.duygular && K.mesajSayisi > 5) p.push(K.duygular.olumlu >= K.duygular.olumsuz ? "Genelde olumlu yazıyorsun." : "Son zamanlarda biraz yorgun ya da üzgün yazıyorsun gibi.");
    return { cevap: p.join(" "), guven: 0.94 };
  }
});
