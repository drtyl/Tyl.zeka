// Cevap: saat ve tarih
const GUNLER = ["pazar", "pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi"];
const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
Z.noron({
  ad: "zaman", tur: "cevap", aciklama: "saati ve tarihi söyler",
  calis(a) {
    const t = a.zaman ? new Date(a.zaman) : new Date(), iki = x => String(x).padStart(2, "0");
    if (/saat kaç/.test(a.metin)) return { cevap: "Saat " + iki(t.getHours()) + ":" + iki(t.getMinutes()) + ".", guven: 0.95 };
    if (/(bugün günlerden ne|hangi gün|bugün ne günü|bugünün tarihi|tarih ne|bugün ayın kaçı)/.test(a.metin))
      return { cevap: "Bugün " + t.getDate() + " " + AYLAR[t.getMonth()] + " " + t.getFullYear() + ", " + GUNLER[t.getDay()] + ".", guven: 0.95 };
    return null;
  }
});
