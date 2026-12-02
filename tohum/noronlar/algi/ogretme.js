// Algı: AÇIK ÖĞRETME ayırıcı. Kullanıcı bir soruyu ve cevabını AYNI mesajda verince ayırır.
// Kabul edilen biçimler (hepsi aynı anlama gelir):
//   "40'ın 10'da biri kaçtır cevap 4"   "40'ın 10'da biri kaçtır = 4"   "40'ın 10'da biri → 4"
//   "kedi nedir cevap hayvan"           "kedi nedir hayvan"             "kedi nedir? hayvan"
// Böylece soru sözü (kaçtır, nedir...) soruda kalsa bile mesaj öğretme olarak alınır.
(function () {
  const kel = s => Z.dil.kelimeler(String(s || ""));
  const SORU = /(^|\s)(ne|nedir|nedır|neyi|neyin|kaç|kaçtır|kactir|kaçta|kaç eder|ne eder|ne kadar|kim|kimdir|hangi|hangisi|nasıl|nasil|ne demek|ne demektir|ne anlama gelir)(\s|$)/i;
  const kisaCevap = c => { c = String(c).trim(); return c.length <= 24 && kel(c).length <= 3; };
  function mk(s, c) { s = String(s).trim().replace(/[?]+$/, "").trim(); c = String(c).trim(); return s.length >= 2 && c ? { soru: s, cevap: c } : null; }

  // Mesajı (soru, cevap) olarak ayır; öğretme değilse null
  Z.ogretmeAyir = function (ham) {
    const t = String(ham || "").trim().replace(/\s+/g, " ");
    if (!t || t.length > 200) return null;
    let m;
    // 1) ok / eşittir işareti: kesin öğretme işareti, soru sözü aranmaz
    if ((m = /^(.+?)\s*(?:=>|->|→|⇒|=)\s*(.+)$/.exec(t))) { const r = mk(m[1], m[2]); if (r) return r; }
    // 2) "... cevap X" / "... cevabı X" / "... yanıt X": cevap kısa olmalı
    if ((m = /^(.+?)\s+(?:cevab[ıi]|cevap|yanıt[ıi]?|yanit[ıi]?)\s*[:=]?\s+(.+)$/i.exec(t)) && kisaCevap(m[2])) { const r = mk(m[1], m[2]); if (r) return r; }
    // 3) "X nedir Y" / "X ne demek Y" / "X kimdir Y": tanım öğretme (ayraçsız), cevap kısa
    if ((m = /^(.+?)\s+(nedir|nedır|ne demek(?:tir)?|kimdir|ne anlama gelir)\s+(.+)$/i.exec(t)) && kisaCevap(m[3])) return mk(m[1] + " " + m[2], m[3]);
    // 4) "soru? Y": soru işaretinden sonra kısa bir cevap
    if ((m = /^(.+?)\?\s+(.+)$/.exec(t)) && kisaCevap(m[2]) && SORU.test(m[1])) return mk(m[1], m[2]);
    return null;
  };

  // Soruyu ezber anahtarına çevir: küçük harf, noktalama ve SONdaki soru sözleri atılır.
  // Böylece "40'ın 10'da biri kaçtır", "40'ın 10'da biri nedir", "40'ın 10'da biri" hepsi aynı anahtar olur.
  const SON_SORU = /\s+(kaç|kaçtır|kactir|kaçta|nedir|nedır|ne demek(?:tir)?|ne anlama gelir|kimdir|hangisi|ne|mı|mi|mu|mü|kaç eder|ne eder|ne kadar)$/i;
  Z.soruAnahtar = function (s) {
    let x = String(s || "").toLocaleLowerCase("tr").replace(/[?!.]+/g, " ").replace(/['’]/g, "").replace(/\s+/g, " ").trim();
    for (let i = 0; i < 4; i++) { const y = x.replace(SON_SORU, "").trim(); if (y === x) break; x = y; }
    return x;
  };
})();
