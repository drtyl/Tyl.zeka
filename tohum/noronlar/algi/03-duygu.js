// Algı: mesajın duygusu (olumlu / olumsuz) — basit kelime bilgisiyle
const OLUMLU = ["iyi", "güzel", "harika", "süper", "mükemmel", "teşekkür", "sağol", "sağ", "sev", "mutlu", "keyif", "bravo", "aferin", "evet", "tamam", "harikasın"];
const OLUMSUZ = ["kötü", "berbat", "üzgün", "yorgun", "sıkıl", "sinir", "kız", "hasta", "ağrı", "korku", "kork", "yanlış", "hayır", "maalesef", "zor", "bıkt"];
Z.noron({
  ad: "duygu", tur: "algi", aciklama: "mesajın olumlu mu olumsuz mu olduğunu sezer",
  calis(a) {
    let p = 0; for (const k of a.kokler) { if (OLUMLU.some(o => k.startsWith(o))) p++; if (OLUMSUZ.some(o => k.startsWith(o))) p--; }
    if (a.kelimeler.some(k => /^(değil|değilim|yok)$/.test(k))) p = -p;
    a.duygu = p > 0 ? "olumlu" : p < 0 ? "olumsuz" : "nötr";
    return true;
  }
});
