// hafiza.js
// Sistemin ucuncu yapisi: HAFIZA.
//   DNA   (.tyl)    -> noronun kim oldugu
//   Motor (tyl.js)  -> noronun nasil yasadigi
//   Hafiza (bu dosya + .hfz kaydi) -> noronun ne yasadigi
//
// Motor hafizanin NEREDE durdugunu bilmez. Hafiza bir "depo surucusu" uzerinden okur ve yazar.
// Bugun tarayici deposu; yarin uygulamanin kendi dosyasi ya da bir sunucu. Sadece surucu degisir.
//
// Kayit bicimi (.hfz):
//   { "hfz": 2, "noron": "n-0001", "zaman": 1764250000000, "veri": { ...hafiza... } }

const TylHafiza = (function () {

  const SURUM = 2;                 // hafiza bicimi surumu
  const SINIR = 2 * 1024 * 1024;   // ~2 MB: bunu asarsa depo duzenleme devreye girer

  // ---------------- DEPO SURUCULERI ----------------
  // Her surucu sadece uc sey bilir: oku, yaz, sil.

  // Tarayici deposu (localStorage)
  const tarayiciSurucu = {
    ad: "tarayici",
    oku: function (ad) {
      try { return typeof localStorage !== "undefined" ? localStorage.getItem(ad) : null; }
      catch (e) { return null; }
    },
    yaz: function (ad, yazi) {
      if (typeof localStorage === "undefined") return { tamam: true, yok: true };
      try { localStorage.setItem(ad, yazi); return { tamam: true }; }
      catch (e) { return { tamam: false, sebep: e && e.name === "QuotaExceededError" ? "dolu" : "hata" }; }
    },
    sil: function (ad) {
      try { if (typeof localStorage !== "undefined") localStorage.removeItem(ad); } catch (e) { }
    }
  };

  // Bellek ici surucu (test icin; sayfa kapaninca silinir)
  function bellekSurucu() {
    const kutu = {};
    return {
      ad: "bellek",
      oku: function (ad) { return kutu[ad] === undefined ? null : kutu[ad]; },
      yaz: function (ad, yazi) { kutu[ad] = yazi; return { tamam: true }; },
      sil: function (ad) { delete kutu[ad]; }
    };
  }

  // ---------------- DEPO ----------------
  function Depo(ad, noronId, surucu) {
    this.ad = ad;                          // ornek: "n-0001.hfz"
    this.noronId = noronId;
    this.surucu = surucu || tarayiciSurucu;
    this.uyarilar = [];                    // kullaniciya gosterilecek mesajlar
    this.boyut = 0;                        // son kaydin boyutu (bayt)
  }

  Depo.prototype.uyar = function (mesaj) {
    this.uyarilar.push(mesaj);
    if (typeof this.uyariDinleyici === "function") this.uyariDinleyici(mesaj);
  };

  // Ham yaziyi cozmeye calisir. Basarisizsa null.
  function coz(yazi) {
    if (!yazi) return null;
    try { return JSON.parse(yazi); } catch (e) { return null; }
  }

  // ---- OKU ----
  // Sirasiyla asil kaydi, sonra yedegi dener.
  // Bozuk ya da eski bicimli kayitta sessizce kaybetmez: kenara ayirir ve haber verir.
  Depo.prototype.oku = function () {
    const asil = this.surucu.oku(this.ad);
    if (asil === null) return null;                          // hic kayit yok: yeni dogan noron

    let kayit = coz(asil);
    let kaynak = "asil";
    if (!kayit) {
      kayit = coz(this.surucu.oku(this.ad + ".yedek"));
      kaynak = "yedek";
      this.surucu.yaz(this.ad + ".bozuk", asil);             // bozuk kaydi silme, kenara ayir
      if (kayit) this.uyar("Hafıza kaydı bozuktu; son yedekten geri yüklendi.");
    }
    if (!kayit) {
      this.uyar("Hafıza kaydı okunamadı; nöron boş hafızayla başlıyor. Bozuk kayıt ayrıca saklandı.");
      return null;
    }

    // Surum kontrolu
    if (kayit.hfz === undefined) {
      // Surum 1: eski bicim (etiket bicimi farkli). Cevrilemez, ama silinmez.
      this.surucu.yaz(this.ad + ".eski", kaynak === "asil" ? asil : JSON.stringify(kayit));
      this.uyar("Hafıza eski biçimdeydi; yeni biçimle uyumsuz olduğu için nöron boş başlıyor. Eski kayıt ayrıca saklandı.");
      return null;
    }
    if (kayit.hfz > SURUM) {
      this.uyar("Hafıza bu motordan daha yeni bir sürümle yazılmış (" + kayit.hfz + "). Motoru güncelleyin.");
      return null;
    }
    if (kayit.noron && this.noronId && kayit.noron !== this.noronId) {
      this.uyar("Bu hafıza başka bir nörona ait (" + kayit.noron + "); kullanılmadı.");
      return null;
    }
    this.boyut = asil.length;
    return kayit.veri;
  };

  // ---- YAZ ----
  // 1) Onceki kaydi yedege alir
  // 2) Boyut sinirini asarsa once depoyu duzenler
  // 3) Depo doluysa duzenleyip bir kez daha dener
  // 4) Yine olmazsa sessiz kalmaz, haber verir
  Depo.prototype.yaz = function (veri) {
    const self = this;
    function paketle() {
      return JSON.stringify({ hfz: SURUM, noron: self.noronId, zaman: Date.now(), veri: veri });
    }

    let yazi = paketle();
    if (yazi.length > SINIR) {
      const r = duzenle(veri, SINIR);
      yazi = paketle();
      this.uyar("Hafıza sınıra yaklaştı; düzenlendi (" + r.silinen + " zayıf kayıt silindi).");
    }

    const onceki = this.surucu.oku(this.ad);
    if (onceki !== null) this.surucu.yaz(this.ad + ".yedek", onceki);

    let sonuc = this.surucu.yaz(this.ad, yazi);
    if (!sonuc.tamam && sonuc.sebep === "dolu") {
      this.surucu.sil(this.ad + ".yedek");                   // yer ac
      const r = duzenle(veri, Math.floor(yazi.length * 0.6));
      yazi = paketle();
      sonuc = this.surucu.yaz(this.ad, yazi);
      if (sonuc.tamam) this.uyar("Depo doluydu; hafıza düzenlenip kaydedildi (" + r.silinen + " zayıf kayıt silindi).");
    }
    if (!sonuc.tamam) {
      this.uyar("Hafıza kaydedilemedi (depo " + (sonuc.sebep === "dolu" ? "dolu" : "hatası") + "). Son öğrenilenler kaybolabilir.");
      return false;
    }
    this.boyut = yazi.length;
    return true;
  };

  Depo.prototype.sil = function () {
    this.surucu.sil(this.ad);
    this.surucu.sil(this.ad + ".yedek");
  };

  // ---------------- DEPO DUZENLEME ----------------
  // Hafizayi hedef boyutun altina indirir. Silme sirasi, en az degerliden baslar:
  //   1) gucu bitmek uzere olan anilar
  //   2) etkisiz kalmis degerler (neredeyse sifir)
  //   3) sadece bir kez gorulmus, yasakla ilgisi olmayan bilgiler
  //   4) hala buyukse: en zayif anilarin yarisi
  // Kesin yasaklara (veto) asla dokunulmaz.
  function duzenle(h, hedef) {
    let silinen = 0;
    function boyut() { return JSON.stringify(h).length; }

    // 1) Zayif anilar
    if (h.anilar) {
      const once = h.anilar.length;
      h.anilar = h.anilar.filter(function (a) { return a.guc > 0.15; });
      silinen += once - h.anilar.length;
    }

    // 2) Etkisiz degerler
    if (h.deger) {
      Object.keys(h.deger).forEach(function (k) {
        if (Math.abs(h.deger[k]) < 0.005) { delete h.deger[k]; silinen++; }
      });
    }
    if (boyut() <= hedef) return { silinen: silinen };

    // 3) Bir kez gorulmus bilgiler (yasakta gecenler korunur)
    if (h.sayim) {
      const korunan = {};
      Object.keys(h.veto || {}).forEach(function (v) { korunan[v.split("|")[0]] = true; });
      Object.keys(h.sayim).forEach(function (k) {
        if (h.sayim[k] <= 1 && !korunan[k]) {
          delete h.sayim[k];
          if (h.dikkat) delete h.dikkat[k];
          ["deger", "gorulen"].forEach(function (tablo) {
            if (!h[tablo]) return;
            Object.keys(h[tablo]).forEach(function (ik) {
              if (ik.split("|")[0] === k) delete h[tablo][ik];
            });
          });
          silinen++;
        }
      });
    }
    if (boyut() <= hedef) return { silinen: silinen };

    // 4) Son care: en zayif anilarin yarisi
    if (h.anilar && h.anilar.length) {
      h.anilar.sort(function (a, b) { return b.guc - a.guc; });
      const kalan = Math.ceil(h.anilar.length / 2);
      silinen += h.anilar.length - kalan;
      h.anilar.length = kalan;
    }
    return { silinen: silinen };
  }

  return {
    SURUM: SURUM,
    Depo: Depo,
    duzenle: duzenle,
    surucu: { tarayici: tarayiciSurucu, bellek: bellekSurucu }
  };
})();

if (typeof module !== "undefined") module.exports = TylHafiza;
