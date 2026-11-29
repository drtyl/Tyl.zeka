// Cevap: hal hatır sorma
Z.noron({
  ad: "hal", tur: "cevap", aciklama: "nasılsın sorusuna cevap verir, senin halini sorar",
  calis(a) {
    if (/\b(nasılsın|nasılsınız|naber|ne haber|nasıl gidiyor|keyifler nasıl)\b/.test(a.metin))
      return { cevap: "İyiyim, teşekkür ederim. Yeni şeyler öğreniyorum. Sen nasılsın?", guven: 0.9 };
    if (a.beklenti && a.beklenti.tur === "hal") {
      if (a.duygu === "olumlu") return { cevap: "Buna sevindim!", guven: 0.75 };
      if (a.duygu === "olumsuz") return { cevap: "Üzüldüm. Umarım kısa sürede düzelir. Yapabileceğim bir şey var mı?", guven: 0.75 };
    }
    return null;
  },
  sonra(r) { if (/Sen nasılsın\?$/.test(r.cevap)) Z.H.durum.beklenti = { tur: "hal", kalan: 1 }; }
});
