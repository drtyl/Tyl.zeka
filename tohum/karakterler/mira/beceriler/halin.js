// Cevap: senin duygunu fark eder — "çok yorgunum", "bugün harika geçti"
Z.noron({
  ad: "halin", tur: "cevap", aciklama: "nasıl hissettiğini fark eder",
  calis(a) {
    if (a.soru) return null;
    const ben = a.kelimeler.some(k => /(ım|im|um|üm|yım|yim|yum|yüm)$/.test(k)) || /\b(bugün|çok|biraz)\b/.test(a.metin);
    if (!ben) return null;
    if (a.duygu === "olumsuz") return { cevap: "Bunu duyduğuma üzüldüm. Biraz dinlenmek iyi gelebilir. Anlatmak ister misin?", guven: 0.6 };
    if (a.duygu === "olumlu") return { cevap: "Ne güzel! Sevindim.", guven: 0.55 };
    return null;
  }
});
