// Cevap: EZBER — kullanıcının öğrettiğini AYNEN hatırlamak.
// Bir soruyu ve cevabını birlikte yazınca ("40'ın 10'da biri kaçtır cevap 4", "kedi nedir hayvan") burası:
//  1) cevabı aynen hatırlar (ezber),  2) bunu çözülmüş bir sorun yapar (kaybolmasın),
//  3) uygun olursa ilişki kuralını da öğrenir (Luna) ve tanımı da kaydeder (Orion) — yani genelleştirme de dener.
// Böylece öğrettiğin HİÇBİR şey kaybolmaz; en kötü ihtimalle o soruyu aynen cevaplar.
(function () {
  const ezber = () => (Z.H.ezber = Z.H.ezber || {});

  // ÖĞRETME: açık "soru + cevap"
  Z.noron({
    ad: "ezber-ogret", tur: "cevap", aciklama: "bir soruyu ve cevabını birlikte yazınca ezberler",
    calis(a) {
      const p = Z.ogretmeAyir(a.ham); if (!p) return null;
      const k = Z.soruAnahtar(p.soru); if (!k || k.length < 2) return null;
      // genelleştirme denemelerini de yap, ama bunları yalnız sonra() (gerçek kayıt) sırasında
      return {
        cevap: "Tamam, öğrendim 👍 Artık “" + p.soru + "” dersen “" + p.cevap + "” diyeceğim.",
        guven: 0.99,
        sonra() {
          const E = ezber();
          E[k] = { soru: p.soru, cevap: p.cevap, t: Date.now() };
          const anahtarlar = Object.keys(E); if (anahtarlar.length > 500) delete E[anahtarlar[0]];
          // çözülmüş sorun olarak eklensin (sınavda korunur, bir daha bozulmaz)
          (Z.bekleyenOdevler = Z.bekleyenOdevler || []).push({ mesaj: p.soru, cevap: p.cevap });
          // genelleştir: ilişki kuralı (çoğulu, 10'da biri, 3 katı…) ve tanım
          if (Z.iliskiOgret) { try { Z.iliskiOgret(p.soru, p.cevap); } catch (e) {} }
          if (Z.bilgiOgret) { try { Z.bilgiOgret(p.soru, p.cevap); } catch (e) {} }
        }
      };
    }
  });

  // HATIRLAMA: açık cevap verilmemiş bir soru ezberde varsa
  Z.noron({
    ad: "ezber", tur: "cevap", aciklama: "ezberlediği soruları aynen cevaplar",
    calis(a) {
      if (Z.ogretmeAyir(a.ham)) return null;        // bu bir öğretme; onu ezber-ogret alır
      const E = Z.H.ezber; if (!E) return null;
      const k = Z.soruAnahtar(a.ham);
      if (k && E[k]) return { cevap: E[k].cevap, guven: 0.95 };
      return null;
    }
  });
})();
