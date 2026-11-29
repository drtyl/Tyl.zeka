// Cevap: BENZETME — öğrettiğin cevaplardan en benzerini bulur, gerekirse kelime değiştirerek uyarlar.
// Ör. "Ali nasılsın" → "İyiyim Ali" öğrendiyse, "Ece nasılsın" → "İyiyim Ece".
const BENZER_ESIK = /*ayar*/0.5;
const UYARLAMA_GUVEN = /*ayar*/0.85;
Z.noron({
  ad: "benzetme", tur: "cevap", aciklama: "öğrettiğin cevapları benzer mesajlara uyarlar",
  calis(a) {
    let en = null, ep = 0;
    for (const k of Z.H.kaliplar) {
      if (a.gizli && a.gizli === k.id) continue;
      const p = Z.dil.benzerlik(k.mesaj, a.ham);
      if (p > ep) { ep = p; en = k; }
    }
    if (!en || ep < BENZER_ESIK) return null;
    if (Z.dil.normal(en.mesaj) === a.metin) return { cevap: en.cevap, guven: 0.96, kalip: en.id };
    // tek kelime farkı → yer değiştir
    const e = en.mesaj.trim().split(/\s+/), y = a.ham.trim().split(/\s+/);
    if (e.length === y.length) {
      const fark = e.map((w, i) => [w, y[i]]).filter(([x, z]) => Z.dil.normal(x) !== Z.dil.normal(z));
      if (fark.length === 1) {
        const [eski, yeni] = fark[0].map(w => w.replace(/[.,!?]+$/, ""));
        if (en.cevap.includes(eski)) return { cevap: en.cevap.split(eski).join(yeni), guven: ep * UYARLAMA_GUVEN, kalip: en.id };
      }
    }
    return { cevap: en.cevap, guven: ep * 0.9, kalip: en.id };
  }
});
