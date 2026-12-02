// Cevap: senin hakkındaki bilgiler — "en sevdiğim renk mavi", "en sevdiğim renk ne?"
Z.noron({
  ad: "sevdiklerin", tur: "cevap", aciklama: "sevdiğin şeyleri öğrenir ve hatırlar",
  calis(a) {
    const K = Z.H.kisi; K.sevdikleri = K.sevdikleri || {};
    const h = a.ham.replace(/[.!?]+$/, "").trim();
    let r = /^en sevdiğim\s+(.+?)\s+(ne|nedir|neydi|hangisi)$/i.exec(h);
    if (r) { const k = Z.dil.kok(r[1]); const v = K.sevdikleri[k]; return v ? { cevap: "En sevdiğin " + r[1] + ": " + v + ".", guven: 0.95 } : { cevap: "En sevdiğin " + r[1] + " ne, bilmiyorum. Söyler misin?", guven: 0.85 }; }
    r = /^en sevdiğim\s+([a-zA-ZçğıöşüÇĞİÖŞÜ]+)\s+(.+)$/i.exec(h);
    if (r) { const k = Z.dil.kok(r[1]), v = r[2].replace(/(dır|dir|dur|dür|tır|tir|tur|tür)$/i, ""); return { cevap: "Öğrendim: en sevdiğin " + r[1] + " " + v + ".", guven: 0.92, sonra() { K.sevdikleri[k] = v; } }; }
    if (/^en sevdiğin\s+/i.test(h)) return { cevap: "Henüz bir şeyi sevmeyi öğrenemedim; ama senin beğendiğin cevapları seviyorum.", guven: 0.7 };
    return null;
  }
});
