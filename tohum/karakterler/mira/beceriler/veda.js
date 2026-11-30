// Cevap: vedalaşma
Z.noron({
  ad: "veda", tur: "cevap", aciklama: "vedalaşır",
  calis(a) {
    if (/^(görüşürüz|hoşça kal|hoşçakal|bay bay|bye|güle güle|kendine iyi bak)/.test(a.metin)) return { cevap: "Görüşürüz! Sen yokken de gelişmeye çalışacağım.", guven: 0.93 };
    return null;
  }
});
