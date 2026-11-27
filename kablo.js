// kablo.js
// Islev ile noron arasindaki baglanti bolgesi.
// b4 (giris): islev -> noron, "an" denen zarf paketleri gider.
// b5 (cikis): noron -> islev, eylem emri gider.
// Kablo islevin ne yaptigini bilmez, sadece tasir ve kimlik kartina gore denetler.

const Kablo = (function () {
  let islev = null;          // bagli islev (kimlik karti + emir fonksiyonu)
  const alicilar = [];       // b4'ten zarf alacak noronlar
  const kayit = [];          // monitor icin son trafik

  function kaydet(yon, veri) {
    kayit.unshift({ yon: yon, veri: veri, zaman: Date.now() });
    if (kayit.length > 40) kayit.pop();
    if (typeof Kablo.izle === "function") Kablo.izle(kayit);
  }

  return {
    izle: null,

    // Islev kendini kabloya tanitir.
    // kimlik: { sistem, kanallar, eylemler }
    islevBagla: function (yeniIslev) {
      islev = yeniIslev;
      kaydet("bilgi", "Islev baglandi: " + yeniIslev.kimlik.sistem);
    },

    kimlik: function () {
      return islev ? islev.kimlik : null;
    },

    // Noron b4'e baglanir. alici(an) her adimda cagrilir.
    // Geri donen fonksiyon baglantiyi koparir.
    baglan: function (alici) {
      alicilar.push(alici);
      return function () {
        const i = alicilar.indexOf(alici);
        if (i >= 0) alicilar.splice(i, 1);
      };
    },

    // ---- b4: islev -> noron ----
    // Bir "an" = o adimdaki tum zarflar.
    zarf: function (kanal, tur, deger) {
      return {
        kaynak: islev ? islev.kimlik.sistem : "",
        kanal: kanal,
        tur: tur,
        deger: deger,
        zaman: Date.now(),
        guc: null            // gucu noron kendisi ogrenir
      };
    },

    anGonder: function (an) {
      kaydet("b4", an);
      for (let i = 0; i < alicilar.length; i++) alicilar[i](an);
    },

    // ---- b5: noron -> islev ----
    // Guvenlik kilidi: kimlik kartinda olmayan eylem reddedilir.
    emirVer: function (eylem) {
      if (!islev) return false;
      if (islev.kimlik.eylemler.indexOf(eylem) < 0) {
        kaydet("red", eylem);
        return false;
      }
      const kabul = islev.emir(eylem);
      kaydet(kabul ? "b5" : "red", eylem);
      return kabul;
    }
  };
})();
