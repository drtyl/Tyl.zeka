// resim-baglanti.js — Resim uygulamasının tyl BAĞLANTI BÖLÜMÜ (uygulama tarafı; çekirdeğin parçası değil)
//
// Bir adım:
//   1. Tuvalin görüntüsü alınır.
//   2. Groq (planlayıcı) görüntüye ve isteğe bakar: durumu ayrık özelliklerle tarif eder, 3–6 aday darbe önerir.
//   3. Bunlar tyl'ye zarf olarak verilir: hedef (konu), secenekler (adaylar), gozlem (durum).
//   4. tyl kararını verir (G → Y → S → N). Uygulamaya yalnızca N'nin "uygula" komutu gelir.
//   5. Seçilen darbe tuvale çizilir.
//   6. Groq (kontrolcü) önce/sonra görüntülerini karşılaştırıp darbenin katkısını puanlar.
//   7. Bu puan tyl'ye GERÇEK SONUÇ olarak, doğru karar kimliğiyle bildirilir; tyl öğrenir.
//
// tyl hangi tür darbenin (amaç, bölge, renk ailesi, boyut) hangi aşamada ve hangi konuda işe yaradığını öğrenir.
// Darbenin tam koordinatları öğrenme anahtarına girmez; sadece uygulanacak parametrelerdir.

const ResimBaglanti = (function () {
  function bekle(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function olustur(sistem, arayuz) {
    let gonder = null, son = null, no = 0, calisiyor = false, durdurIstegi = false, sonHedef = null;
    const durum = { adim: 0, darbe: 0, hata: null };

    const kablo = {
      kimlik: function () { return { sistem: "resim", surum: "1", temsil_surumu: "1" }; },
      baglan: function (cb) { gonder = cb; },
      emirVer: function (komut, meta) { son = { komut: komut, meta: meta }; },
      bilgiIste: function (istek, meta) { son = { bilgi: istek, meta: meta }; }
    };
    function paket(tur, icerik, ek) {
      return Object.assign({ id: "r-" + Date.now().toString(36) + "-" + (++no), tur: tur, icerik: icerik, sira: no }, ek || {});
    }
    function haber(m) { if (arayuz && arayuz.durum) arayuz.durum(m); }

    // Ağ hatası ve hız sınırı (429) için bir kez bekleyip yeniden dener
    async function tekrarla(fn) {
      try { return await fn(); }
      catch (e) {
        if (durdurIstegi) throw e;
        const sure = e.durum === 429 ? 8000 : 1500;
        haber("Groq yanıt vermedi (" + (e.durum || "ağ") + "), " + (sure / 1000) + " sn sonra yeniden deneniyor…");
        await bekle(sure);
        return await fn();
      }
    }

    function ilerlemeKademesi(adim) { return adim <= 5 ? "erken" : (adim <= 15 ? "orta" : "gec"); }

    async function baslat(istek, ayar) {
      if (calisiyor) return;
      ayar = Object.assign({ adim: 30, hedefPuan: 8, bekleme: 600 }, ayar || {});
      calisiyor = true; durdurIstegi = false; durum.hata = null;
      if (!sistem.oturum) sistem.bagla(kablo);
      const gecmis = [];
      try {
        for (let adim = 1; adim <= ayar.adim && !durdurIstegi; adim++) {
          durum.adim = adim;
          // 1–2. Planlama
          const once = Resim.goruntuAl(384, 0.8);
          haber("Adım " + adim + "/" + ayar.adim + ": Groq tuvali inceliyor…");
          const plan = await tekrarla(function () { return GroqIstemci.planla(istek, once, adim, gecmis.slice(-5).join("; ")); });
          if (durdurIstegi) break;

          // 3. Zarflar
          const paketler = [];
          const hedefAd = "resim:" + plan.konu;
          if (hedefAd !== sonHedef) { sonHedef = hedefAd; paketler.push(paket("hedef", { ad: hedefAd, bekleyebilir: false })); }
          const secenekler = plan.adaylar.map(function (a, i) {
            return {
              id: "a" + adim + "_" + i, eylem: "firca",
              anahtar: ["firca", a.amac, a.bolge, a.renk_ailesi, a.boyut].join("|"),
              parametreler: a, tahmini_etki: a.tahmini_etki
            };
          });
          paketler.push(paket("secenekler", secenekler));
          paketler.push(paket("gozlem", { ozellikler: {
            asama: plan.durum.asama, doluluk: plan.durum.doluluk, eksik: plan.durum.eksik, ilerleme: ilerlemeKademesi(adim)
          } }));

          // 4. tyl kararı
          son = null;
          gonder(paketler);
          if (!son || !son.komut) {
            haber("tyl bu adımda darbe seçmedi" + (son && son.bilgi ? " (ek bilgi istedi)" : "") + "; yeni plan isteniyor.");
            if (arayuz && arayuz.gunluk) arayuz.gunluk({ adim: adim, plan: plan, secilen: null, karar: sonKarar() });
            continue;
          }
          const darbe = son.komut.parametreler, meta = son.meta;

          // 5. Çizim
          Resim.darbeCiz(darbe, "YZ");
          durum.darbe++;
          gonder([paket("alindi", null, { karar_id: meta.karar_id })]);
          const sonra = Resim.goruntuAl(384, 0.8);

          // 6. Kontrol
          haber("Adım " + adim + ": Groq darbeyi kontrol ediyor…");
          let k;
          try {
            k = await tekrarla(function () { return GroqIstemci.kontrol(istek, once, sonra, darbe); });
          } catch (e) {
            // Kontrol yapılamadıysa sonuç bilinmiyor: başarı sayılmaz, öğrenilmez
            gonder([paket("sonuc", { durum: "bilinmiyor" }, { karar_id: meta.karar_id })]);
            throw e;
          }

          // 7. Gerçek sonuç
          gonder([paket("sonuc", { durum: "tamamlandi", katki: k.katki, istenmeyen: k.istenmeyen }, { karar_id: meta.karar_id })]);
          gecmis.push(darbe.amac + "/" + darbe.bolge + "/" + darbe.renk_ailesi + " (" + (k.katki >= 0 ? "+" : "") + k.katki.toFixed(1) + ")");
          if (arayuz && arayuz.gunluk) arayuz.gunluk({ adim: adim, plan: plan, secilen: darbe, karar: sonKarar(), kontrol: k });

          if (k.genel_puan >= ayar.hedefPuan) { haber("Hedef puana ulaşıldı (" + k.genel_puan + "/10). Bitti."); break; }
          if (!durdurIstegi) await bekle(ayar.bekleme);
        }
        if (durdurIstegi) haber("Durduruldu.");
        else if (durum.adim >= ayar.adim) haber("Adım sınırına ulaşıldı.");
      } catch (e) {
        durum.hata = e.message;
        haber("Hata: " + e.message);
      } finally {
        calisiyor = false;
        if (arayuz && arayuz.bitti) arayuz.bitti();
      }
    }
    function sonKarar() {
      const r = sistem.rapor().n_kararlari;
      return r[r.length - 1] || null;
    }

    return {
      durum: durum, kablo: kablo,
      baslat: baslat,
      durdur: function () { durdurIstegi = true; },
      calisiyor: function () { return calisiyor; }
    };
  }

  return { olustur: olustur };
})();
if (typeof module !== "undefined") module.exports = ResimBaglanti;
