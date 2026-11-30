// Cevap: SOHBETTEN ÖĞRENME — "merhaba dersem selam de", "nasılsın diye sorarsam iyiyim diye cevap ver"
// ✎ düğmesine gerek kalmadan yazarak öğretirsin; öğrendiğini benzetme nöronu benzer mesajlara da uyarlar.
Z.noron({
  ad: "ogret", tur: "cevap", aciklama: "\"X dersem Y de\" diye yazınca cevabı öğrenir",
  calis(a) {
    const h = a.ham.trim().replace(/[.!]+$/, "");
    const r = /^["“]?(.+?)["”]?\s+(?:dersem|yazarsam|diye sorarsam|sorarsam|diye yazarsam|deyince|dediğimde)\s+["“]?(.+?)["”]?\s+(?:de|diye cevap ver|diye cevapla|cevabını ver|yaz|söyle)$/i.exec(h);
    if (!r) return null;
    const mesaj = r[1].trim(), cevap = r[2].trim();
    if (mesaj.length < 1 || cevap.length < 1) return null;
    return {
      cevap: "Tamam! \"" + mesaj + "\" dersen \"" + cevap + "\" diyeceğim.", guven: 0.97,
      sonra() {
        const L = Z.H.kaliplar, n = Z.dil.normal(mesaj), v = L.find(k => Z.dil.normal(k.mesaj) === n);
        if (v) v.cevap = cevap;
        else L.push({ id: "k" + (Z.H.durum.kalipSayac = (Z.H.durum.kalipSayac || 0) + 1), mesaj, cevap, tarih: new Date().toISOString() });
      }
    };
  }
});
