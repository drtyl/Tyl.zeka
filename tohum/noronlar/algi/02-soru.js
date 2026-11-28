// Algı: mesaj bir soru mu? Hangi tür soru?
Z.noron({
  ad: "soru", tur: "algi", aciklama: "mesajın soru olup olmadığını ve soru kelimesini bulur",
  calis(a) {
    const soruEki = a.kelimeler.some(k => /^(mı|mi|mu|mü|mısın|misin|musun|müsün|mıyım|miyim|muyum|müyüm|mıdır|midir|mudur|müdür)$/.test(k));
    const soruKelime = a.kelimeler.find(k => /^(ne|neden|niçin|niye|nasıl|kim|kime|kimi|nerede|nereye|nereden|kaç|hangi|nedir|ne?redesin)$/.test(k) || /^(neyi|neyin|neler|nelerdir|kimdir|kaçtır|nasılsın|nasılsınız)$/.test(k));
    a.soru = /\?\s*$/.test(a.ham) || soruEki || !!soruKelime;
    a.soruKelimesi = soruKelime || (soruEki ? "mi" : null);
    return true;
  }
});
