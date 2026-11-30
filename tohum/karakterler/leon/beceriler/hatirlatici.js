// Cevap: HATIRLATICI — "yarın 8'de nöbeti hatırlat", "10 dakika sonra ilacı hatırlat", "saat 14:30'da toplantıyı hatırlat"
// Zamanı anlar ve telefona bildirim kurulmasını ister (bildirimi çekirdek kurar).
const GUN = ["pazar", "pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi"];
function zamanBul(m, simdi) {
  const t = new Date(simdi.getTime()); let bulundu = false, saatVar = false; const parca = [];
  let r;
  if ((r = /(\d+|bir|iki|üç|beş|on|yarım)\s*(dakika|dk|saat|gün)\s*sonra/.exec(m))) {
    const sayi = { bir: 1, iki: 2, üç: 3, beş: 5, on: 10, yarım: 0.5 }[r[1]] || parseFloat(r[1]);
    t.setTime(t.getTime() + sayi * { dakika: 60000, dk: 60000, saat: 3600000, gün: 86400000 }[r[2]]); return { zaman: t, parca: r[0] };
  }
  if (/yarın/.test(m)) { t.setDate(t.getDate() + 1); bulundu = true; parca.push("yarın"); }
  const g = GUN.findIndex(x => new RegExp("(^|\\s)" + x + "(ya|ye|a|e|)?(\\s|$)").test(m) || m.includes(x + " günü"));
  if (g >= 0 && !/yarın/.test(m)) { let fark = (g - t.getDay() + 7) % 7 || 7; t.setDate(t.getDate() + fark); bulundu = true; parca.push(GUN[g]); }
  if ((r = /(?:saat\s*)?(\d{1,2})[:.](\d{2})/.exec(m)) || (r = /saat\s*(\d{1,2})(?!\d)/.exec(m)) || (r = /(?:^|\s)(\d{1,2})['’]?(?:de|da|te|ta|'de|'da|'te|'ta)(?:\s|$)/.exec(m))) {
    let h = parseInt(r[1], 10), dk = r[2] ? parseInt(r[2], 10) : 0;
    if (/akşam|gece/.test(m) && h < 12) h += 12;
    if (h <= 23 && dk <= 59) { t.setHours(h, dk, 0, 0); saatVar = true; bulundu = true; parca.push(r[0].trim()); }
  }
  if (!saatVar && /sabah/.test(m)) { t.setHours(9, 0, 0, 0); bulundu = true; saatVar = true; }
  if (!saatVar && /öğle/.test(m)) { t.setHours(12, 30, 0, 0); bulundu = true; saatVar = true; }
  if (!saatVar && /akşam/.test(m)) { t.setHours(20, 0, 0, 0); bulundu = true; saatVar = true; }
  if (!bulundu) return null;
  if (!saatVar) t.setHours(9, 0, 0, 0);
  if (t <= simdi) t.setDate(t.getDate() + 1);
  return { zaman: t, parca: parca.join(" ") };
}
const iki = x => String(x).padStart(2, "0");
Z.noron({
  ad: "hatirlatici", tur: "cevap", aciklama: "istediğin saatte telefona hatırlatma kurar",
  calis(a) {
    const m = a.metin;
    if (/(hatırlatmalarım|hatırlatmaları göster|ne hatırlatacaksın|kurduğun hatırlatmalar)/.test(m)) {
      const l = (Z.H.durum.hatirlatmalar || []).filter(h => Date.parse(h.zaman) > Date.now() - 60000);
      return { cevap: l.length ? "Kurduğum hatırlatmalar:\n" + l.map(h => "• " + new Date(h.zaman).toLocaleString("tr-TR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + " — " + h.metin).join("\n") : "Kurulu hatırlatma yok.", guven: 0.93 };
    }
    if (!/(hatırlat|uyar|alarm kur|haber ver)/.test(m)) return null;
    const simdi = a.zaman ? new Date(a.zaman) : new Date();
    const z = zamanBul(Z.dil.kucuk(a.ham).replace(/[’`]/g, "'"), simdi);     // saat yazımı (14:30) için noktalamalı hal
    if (!z) return { cevap: "Ne zaman hatırlatayım? Örneğin: \"yarın 8'de nöbeti hatırlat\" ya da \"20 dakika sonra ilacı hatırlat\".", guven: 0.85 };
    let metin = a.ham.replace(/\b(bana|lütfen)\b/gi, " ");
    for (const p of (z.parca || "").split(" ").filter(Boolean)) metin = metin.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(ya|ye|a|e|'?de|'?da|'?te|'?ta)?", "i"), " ");
    metin = metin.replace(/(saat|sabah|öğle(?:n|yin)?|akşam|gece|günü|\d+\s*(dakika|dk|saat|gün)\s*sonra)/gi, " ").replace(/\s*(hatırlat\w*|uyar\w*|alarm kur\w*|haber ver\w*)\s*/gi, " ").replace(/\s+/g, " ").trim() || "Hatırlatma";
    const zaman = z.zaman.toISOString(), id = Math.floor(Math.random() * 2e9);
    const gun = z.zaman.toDateString() === simdi.toDateString() ? "bugün" : (z.zaman - simdi < 2 * 86400000 && z.zaman.getDate() === new Date(simdi.getTime() + 86400000).getDate()) ? "yarın" : z.zaman.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
    return {
      cevap: "Tamam, " + gun + " " + iki(z.zaman.getHours()) + ":" + iki(z.zaman.getMinutes()) + "'da hatırlatacağım: " + metin, guven: 0.95,
      eylem: { tur: "hatirlat", id, zaman, metin },
      sonra() { const l = Z.H.durum.hatirlatmalar = (Z.H.durum.hatirlatmalar || []).filter(h => Date.parse(h.zaman) > Date.now() - 86400000); l.push({ id, zaman, metin }); }
    };
  }
});
