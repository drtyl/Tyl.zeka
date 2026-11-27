// yilan-baglanti.js
// UYGULAMA TARAFI bağlantı bölümü. Çekirdeğin (tyl.js, .tyl) parçası DEĞİLDİR.
// Yılan oyununu tyl 2.0'ın ortak bağlantı sözleşmesine çevirir:
//   - Oyunun durumunu "gozlem" paketine (özellikler) çevirir
//   - Yapılabilir hamleleri "secenekler" olarak bildirir
//   - Gelen komutu oyuna uygular
//   - Oyunun gerçek sonucunu "sonuc" paketiyle doğru karar kimliğine bildirir
// Oyuna özgü her bilgi (hangi özellikler, sonucun katkısı) YALNIZCA burada.

const YilanBaglanti = (function () {
  // Oyunun ölçtüğü gerçek sonucun katkı karşılığı (uygulamanın tanımı)
  const SONUC = {
    yem_yendi: { katki: 1, istenmeyen: false },
    yaklasti:  { katki: 0.1, istenmeyen: false },
    uzaklasti: { katki: -0.1, istenmeyen: false },
    carpma:    { katki: -1, istenmeyen: true }
  };
  const SECENEKLER = [
    { id: "sol", eylem: "sol" },
    { id: "duz", eylem: "duz" },
    { id: "sag", eylem: "sag" }
  ];
  // Sistem karar vermezse (bekle / bilgi iste) oyunun kendi varsayılan hamlesi
  const VARSAYILAN_HAMLE = "duz";

  function olustur(sistem, gecikme) {
    let gonder = null, bekleyenKarar = null, no = 0, kopar = null;
    const durum = { komut: 0, varsayilan: 0, son_bilgi_istegi: null };

    const kablo = {
      kimlik: function () { return { sistem: "yilan", surum: "1", temsil_surumu: "1" }; },
      baglan: function (cb) { gonder = cb; },
      emirVer: function (eylem, meta) {
        bekleyenKarar = meta.karar_id;
        durum.komut++;
        setTimeout(function () { Kablo.emirVer(eylem.eylem); }, gecikme());
      },
      bilgiIste: function (istek) { durum.son_bilgi_istegi = istek; }
    };

    function paket(tur, icerik, ek) {
      return Object.assign({ id: "yilan-" + (++no), tur: tur, icerik: icerik, sira: no }, ek || {});
    }

    // Oyunun her anı: önce önceki kararın gerçek sonucu, sonra yeni durum
    function anAl(an) {
      const z = {};
      an.forEach(function (x) { z[x.kanal] = x.deger; });
      const paketler = [];
      if (z.sonuc && bekleyenKarar) {
        paketler.push(paket("sonuc", Object.assign({ durum: "tamamlandi" }, SONUC[z.sonuc] || {}), { karar_id: bekleyenKarar }));
        bekleyenKarar = null;
      }
      paketler.push(paket("gozlem", { ozellikler: { onde: z.onde, solda: z.solda, sagda: z.sagda, yem_yonu: z.yem_yonu } }));
      const once = durum.komut;
      gonder(paketler);
      if (durum.komut === once) {
        // Sistem komut göndermedi: oyun durmasın diye uygulama kendi varsayılanını uygular (öğrenmeye girmez)
        durum.varsayilan++;
        setTimeout(function () { Kablo.emirVer(VARSAYILAN_HAMLE); }, gecikme());
      }
    }

    return {
      durum: durum,
      baslat: function () {
        sistem.bagla(kablo);
        gonder([paket("hedef", { ad: "yilan_yem", bekleyebilir: false }), paket("secenekler", SECENEKLER)]);
        kopar = Kablo.baglan(anAl);
        if (Yilan.bekliyor()) Yilan.calistirTekrar();
      },
      ayir: function () {
        if (kopar) kopar();
        kopar = null;
        bekleyenKarar = null;
        sistem.ayir();
      }
    };
  }

  return { olustur: olustur };
})();
