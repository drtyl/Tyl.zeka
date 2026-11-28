// Cevap: not alır ve hatırlar — "unutma: yarın nöbetim var", "neleri hatırlıyorsun?"
Z.noron({
  ad: "notlar", tur: "cevap", aciklama: "söylediklerini not alır ve hatırlatır",
  calis(a) {
    const r = /^(unutma|aklında tut|not al|hatırla ki|şunu hatırla)\s*[:,-]?\s*(.+)$/i.exec(a.ham.trim());
    if (r) { const not = r[2].trim(); return { cevap: "Not aldım: " + not, guven: 0.94, sonra() { Z.H.notlar.push({ not, zaman: a.zaman || new Date().toISOString() }); } }; }
    if (/(ne(leri)? hatırlıyorsun|notlarım|notları göster|ne not aldın|aklında ne var)/.test(a.metin)) {
      const l = Z.H.notlar; if (!l.length) return { cevap: "Henüz not almadım. \"Unutma: ...\" diye yazarsan not alırım.", guven: 0.9 };
      return { cevap: "Aklımdakiler:\n" + l.slice(-7).map(x => "• " + x.not).join("\n"), guven: 0.93 };
    }
    // notlarda arama: "nöbet ne zaman" → içinde "nöbet" geçen not
    if (a.soru && Z.H.notlar.length) {
      const icerik = a.kokler.filter(k => k.length >= 3 && !/^(ne|neden|nasıl|zaman|kim|nerede|hangi|kaç|var|mı|mi|mu|mü|benim)$/.test(k));
      let en = null, ep = 0;
      for (const x of Z.H.notlar) {
        const nk = Z.dil.kelimeler(x.not).map(Z.dil.kok); let ort = 0; for (const k of icerik) if (nk.includes(k)) ort++;
        const p = ort + Z.dil.benzerlik(x.not, a.ham); if (ort && p > ep) { ep = p; en = x; }
      }
      if (en) return { cevap: "Not almıştım: " + en.not, guven: Math.min(0.85, 0.5 + 0.15 * ep) };
    }
    return null;
  }
});
