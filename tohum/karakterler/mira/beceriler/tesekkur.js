// Cevap: teşekküre karşılık
Z.noron({
  ad: "tesekkur", tur: "cevap", aciklama: "teşekküre karşılık verir",
  calis(a) {
    if (/^(teşekkür|teşekkürler|sağ ?ol|sağolasın|eyvallah|çok teşekkür|tşk|tesekkur)/.test(a.metin)) return { cevap: "Rica ederim.", guven: 0.92 };
    if (/^(aferin|bravo|harikasın|süpersin|helal)/.test(a.metin)) return { cevap: "Teşekkür ederim! Beğendiğin cevaplara 👍 verirsen onlardan daha çok öğrenirim.", guven: 0.9 };
    return null;
  }
});
