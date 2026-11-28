// Algı: mesajı kelimelere ve köklere ayırır, sayıları okur.
Z.noron({
  ad: "kelimeler", tur: "algi", aciklama: "mesajı kelimelere, köklere ve sayılara ayırır",
  calis(a) {
    a.metin = Z.dil.normal(a.ham);
    a.kelimeler = Z.dil.kelimeler(a.ham);
    a.kokler = a.kelimeler.map(Z.dil.kok);
    a.sayilar = Z.dil.sayilar(a.ham);
    return true;
  }
});
