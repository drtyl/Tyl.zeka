// =====================================================================
// tyl.js  —  Uygulamadan bağımsız karar sistemi: ORTAK ALTYAPI (yürütücü)
// =====================================================================
//
// SINIR (kodda görünür tutulur):
//   tyl.js      : Genel işlemleri çalıştıran altyapıdır. Hiçbir uygulamanın kuralını,
//                 komut adını ya da senaryosunu bilmez.
//   .tyl        : Bu genel işlemlerin hangi sırayla, hangi ayarlarla, hangi koşulda
//                 kullanılacağını tanımlar (G, H, Y, S, N birimleri).
//   Uygulama    : Gerçek işi yapar; bağlantı (kablo) üzerinden durum, hedef,
//                 seçenek ve gerçek sonuç bildirir.
//
// .tyl dosyaları kendiliğinden çalışmaz; bu dosyadaki yorumlayıcı onları çalıştırır.
// Dosyadan JavaScript çalıştırılmaz (eval yok). Yalnızca aşağıdaki ISLEMLER
// listesindeki işlemler kullanılabilir; listede olmayan bir işlem adı yükleme
// sırasında hata verir.
//
// Çalışma modeli: Tüm birimler ve S örnekleri AYNI JavaScript iş parçacığında,
// tek bir mesaj kuyruğu üzerinden sırayla çalışır. S örneği sayısını artırmak
// işlemci gücünü artırmaz; yalnızca iş dağıtımını ve izlenebilirliği düzenler.
// =====================================================================

(function (kok) {
  "use strict";

  const TANIM_SURUM = "2.0";      // .tyl şema sürümü
  const MESAJ_SURUM = 1;          // ortak mesaj sözleşmesi sürümü
  const HFZ_SURUM = 3;            // .hfz hafıza biçimi sürümü
  const ROLLER = { G: "girdi", H: "hafiza", Y: "yonetici", S: "sonuc_analizi", N: "son_karar" };
  const PAKET_TURLERI = ["gozlem", "komut", "olay", "hatirlama", "hedef", "secenekler",
                         "alindi", "calisiyor", "sonuc"];
  const SONUC_DURUMLARI = ["tamamlandi", "basarisiz", "bilinmiyor"];

  // Altyapının kendisinin yayınladığı / tükettiği kanallar
  const SISTEM_KAYNAK_KANALLARI = {
    "uygulama.giris": "uygulamadan gelen paketler (tyl.js -> G)",
    "h.ogren": "eşleşmiş gerçek sonuçlar (tyl.js sonuç eşleştirici -> H)",
    "n.degerlendir": "tamamlanan değerlendirme turu (tyl.js -> N)"
  };
  const SISTEM_HEDEF_KANALLARI = {
    "uygulama.cikis": "son komut (N -> tyl.js -> uygulama)"
  };

  // ------------------------------------------------------------------
  // HATA
  // tur: tanim | kayit | baglanti | uygulama | paket | kuyruk | calisma
  // ------------------------------------------------------------------
  class TylHata extends Error {
    constructor(tur, mesaj, ayrinti) {
      super(mesaj);
      this.name = "TylHata";
      this.tur = tur;
      this.ayrinti = ayrinti || {};
    }
  }

  // ------------------------------------------------------------------
  // YARDIMCILAR
  // ------------------------------------------------------------------
  function kopya(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function tipi(x) {
    if (Array.isArray(x)) return "dizi";
    if (x === null) return "bos";
    return typeof x;
  }
  function yolOku(nesne, yol) {
    const parcalar = yol.split(".");
    let v = nesne;
    for (let i = 0; i < parcalar.length; i++) {
      if (v === null || v === undefined) return undefined;
      v = v[parcalar[i]];
    }
    return v;
  }
  // "$a.b" biçimindeki başvuruları bağlamdan çözer
  function cozumle(deger, baglam) {
    if (typeof deger === "string" && deger.charAt(0) === "$") return yolOku(baglam, deger.slice(1));
    if (Array.isArray(deger)) return deger.map(function (d) { return cozumle(d, baglam); });
    if (deger && typeof deger === "object") {
      const o = {};
      Object.keys(deger).forEach(function (k) { o[k] = cozumle(deger[k], baglam); });
      return o;
    }
    return deger;
  }
  function sinirla(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function sayiMi(x) { return typeof x === "number" && isFinite(x); }
  function secenekAnahtari(s) {
    if (s.anahtar) return String(s.anahtar);
    const p = s.parametreler || {};
    const k = Object.keys(p).sort().map(function (a) { return a + "=" + JSON.stringify(p[a]); }).join("&");
    return s.eylem + (k ? "?" + k : "");
  }
  function durumAnahtari(ozellikler) {
    const o = ozellikler || {};
    return Object.keys(o).sort().filter(function (k) { return o[k] !== null && o[k] !== undefined; })
      .map(function (k) { return k + "=" + JSON.stringify(o[k]); }).join("&");
  }

  // ------------------------------------------------------------------
  // KOŞUL DİLİ (sınırlı ve doğrulanabilir)
  //   { "sol": "$en_iyi.skor", "op": "<", "sag": 0.1 }
  //   { "ve": [ ... ] }  { "veya": [ ... ] }  { "degil": { ... } }
  // ------------------------------------------------------------------
  const KARSILASTIRMA = {
    "<": function (a, b) { return a < b; },
    "<=": function (a, b) { return a <= b; },
    ">": function (a, b) { return a > b; },
    ">=": function (a, b) { return a >= b; },
    "==": function (a, b) { return a === b; },
    "!=": function (a, b) { return a !== b; },
    "icinde": function (a, b) { return Array.isArray(b) && b.indexOf(a) >= 0; },
    "var": function (a) { return a !== undefined && a !== null; },
    "yok": function (a) { return a === undefined || a === null; }
  };
  function kosulDegerlendir(k, baglam) {
    if (k.ve) return k.ve.every(function (x) { return kosulDegerlendir(x, baglam); });
    if (k.veya) return k.veya.some(function (x) { return kosulDegerlendir(x, baglam); });
    if (k.degil) return !kosulDegerlendir(k.degil, baglam);
    return !!KARSILASTIRMA[k.op](cozumle(k.sol, baglam), cozumle(k.sag, baglam));
  }
  function kosulDogrula(k, yer, hatalar) {
    if (!k || typeof k !== "object") { hatalar.push(yer + ": koşul nesne olmalı"); return; }
    if (k.ve || k.veya) {
      const l = k.ve || k.veya;
      if (!Array.isArray(l) || !l.length) { hatalar.push(yer + ": 've'/'veya' boş olmayan dizi olmalı"); return; }
      l.forEach(function (x, i) { kosulDogrula(x, yer + "[" + i + "]", hatalar); });
      return;
    }
    if (k.degil) { kosulDogrula(k.degil, yer + ".degil", hatalar); return; }
    if (!KARSILASTIRMA[k.op]) hatalar.push(yer + ": bilinmeyen karşılaştırma '" + k.op + "'");
    if (!("sol" in k)) hatalar.push(yer + ": 'sol' eksik");
  }

  // ------------------------------------------------------------------
  // İŞLEMLER: .tyl dosyalarının kullanabileceği genel işlemler
  // Her işlem: hangi rollerde kullanılabileceği, parametre şeması ve gerçek kodu.
  // Parametre türleri: sayi, metin, mantik, dizi, nesne, kosul, adimlar, herhangi
  // ------------------------------------------------------------------
  const ISLEMLER = {};
  function islem(ad, roller, param, calistirFn) { ISLEMLER[ad] = { roller: roller, param: param, calistir: calistirFn }; }
  const HEPSI = ["G", "H", "Y", "S", "N"];

  // ---- Ortak akış işlemleri ----
  islem("eger", HEPSI, { kosul: { tur: "kosul", zorunlu: true }, ise: { tur: "adimlar" }, degilse: { tur: "adimlar" } },
    function (c, p, d) {
      const dal = kosulDegerlendir(p.kosul, c.baglam) ? p.ise : p.degilse;
      if (dal) yurut(dal, c, d + 1);
    });
  islem("dur", HEPSI, { sebep: { tur: "metin" } }, function (c, p) {
    c.dur = true; c.durSebebi = p.sebep || "";
  });
  islem("ata", HEPSI, { ad: { tur: "metin", zorunlu: true }, deger: { tur: "herhangi", zorunlu: true } },
    function (c, p) { c.baglam[p.ad] = p.deger; });
  islem("yayinla", HEPSI, { kanal: { tur: "metin", zorunlu: true }, olay: { tur: "metin", zorunlu: true }, icerik: { tur: "herhangi" } },
    function (c, p) { c.sistem._yayinla(c.birim, p.kanal, p.olay, p.icerik, c.mesaj); });

  // ---- G: girdi toplama ----
  islem("paket_dogrula", ["G"], { boyut_siniri: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const pk = c.mesaj.icerik;
    if (!pk || typeof pk !== "object" || Array.isArray(pk)) throw new TylHata("paket", "paket nesne olmalı");
    if (PAKET_TURLERI.indexOf(pk.tur) < 0) throw new TylHata("paket", "bilinmeyen paket türü: " + pk.tur);
    const boyut = JSON.stringify(pk).length;
    if (boyut > p.boyut_siniri) throw new TylHata("paket", "paket çok büyük (" + boyut + " > " + p.boyut_siniri + "); büyük veriyi icerik_ref ile gönderin");
    if (["sonuc", "alindi", "calisiyor"].indexOf(pk.tur) >= 0 && !pk.karar_id) throw new TylHata("paket", pk.tur + " paketinde karar_id yok");
    if (pk.tur === "secenekler") {
      if (!Array.isArray(pk.icerik)) throw new TylHata("paket", "secenekler.icerik dizi olmalı");
      pk.icerik.forEach(function (s, i) {
        if (!s || !s.id || !s.eylem) throw new TylHata("paket", "secenekler[" + i + "]: id ve eylem zorunlu");
      });
    }
    if (pk.tur === "hedef" && !(pk.icerik && pk.icerik.ad)) throw new TylHata("paket", "hedef.icerik.ad zorunlu");
    if (pk.tur === "sonuc") {
      const s = pk.icerik || {};
      if (SONUC_DURUMLARI.indexOf(s.durum) < 0) throw new TylHata("paket", "sonuc.icerik.durum şunlardan biri olmalı: " + SONUC_DURUMLARI.join(", "));
      if (s.katki !== undefined && !sayiMi(s.katki)) throw new TylHata("paket", "sonuc.icerik.katki sayı olmalı");
    }
    c.baglam.paket = pk;
  });
  islem("tekrar_kontrol", ["G"], { pencere: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const pk = c.baglam.paket;
    const y = c.birim.yerel;
    if (!y.gorulen) { y.gorulen = []; y.gorulenSet = {}; }
    c.baglam.tekrar = false;
    if (!pk.id) return;                                   // kimliksiz paket tekrar açısından denetlenemez
    const anahtar = (pk.kaynak || "uygulama") + ":" + pk.id;
    if (y.gorulenSet[anahtar]) { c.baglam.tekrar = true; c.sistem.istat.tekrar_paket++; return; }
    y.gorulen.push(anahtar); y.gorulenSet[anahtar] = true;
    while (y.gorulen.length > p.pencere) delete y.gorulenSet[y.gorulen.shift()];
  });
  islem("sira_kontrol", ["G"], {}, function (c) {
    const pk = c.baglam.paket;
    const y = c.birim.yerel;
    if (!y.sonSira) y.sonSira = {};
    c.baglam.isaretler = c.baglam.isaretler || [];
    if (!sayiMi(pk.sira)) return;
    const kaynak = pk.kaynak || "uygulama";
    if (y.sonSira[kaynak] !== undefined && pk.sira <= y.sonSira[kaynak]) c.baglam.isaretler.push("sira_bozuk");
    else y.sonSira[kaynak] = pk.sira;
  });
  islem("gecikme_kontrol", ["G"], { esik_ms: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const pk = c.baglam.paket;
    c.baglam.isaretler = c.baglam.isaretler || [];
    if (sayiMi(pk.olusma) && c.mesaj.alinma - pk.olusma > p.esik_ms) c.baglam.isaretler.push("gecikmis");
  });
  // Ham içerik / yapılandırılmış özellik / yorum ayrı tutulur. Eksik (null/undefined) ile olumsuz (false) karışmaz.
  islem("icerik_ayir", ["G"], { ham_siniri: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const pk = c.baglam.paket;
    const ic = pk.icerik;
    const b = {
      paket_id: pk.id || null, sinif: pk.tur, kaynak: pk.kaynak || "uygulama",
      olusma: sayiMi(pk.olusma) ? pk.olusma : null, alinma: c.mesaj.alinma,
      sira: sayiMi(pk.sira) ? pk.sira : null, isaretler: c.baglam.isaretler || [],
      karar_id: pk.karar_id || null, oturum_id: c.mesaj.oturum_id || null,
      ham_ref: null, ozellikler: null, yorum: null, eksik: [], durum_anahtari: null, veri: null, guven: sayiMi(pk.guven) ? pk.guven : null
    };
    if (pk.tur === "gozlem" || pk.tur === "olay" || pk.tur === "hatirlama") {
      const o = (ic && ic.ozellikler) || {};
      b.ozellikler = {};
      Object.keys(o).forEach(function (k) {
        if (o[k] === null || o[k] === undefined) b.eksik.push(k);        // eksik bilgi
        else b.ozellikler[k] = o[k];                                     // false dahil: olumsuz bilgi
      });
      b.durum_anahtari = (ic && ic.durum_anahtari) ? String(ic.durum_anahtari) : durumAnahtari(b.ozellikler);
      b.yorum = (ic && ic.yorum !== undefined) ? ic.yorum : null;        // uygulamanın yorumu, olduğu gibi
      if (pk.icerik_ref) b.ham_ref = String(pk.icerik_ref);
      else if (ic && ic.ham !== undefined) b.ham_ref = c.sistem._icerikSakla(ic.ham, p.ham_siniri);
    } else {
      b.veri = kopya(ic === undefined ? null : ic);
    }
    c.baglam.bicimli = b;
  });
  islem("siniflandir", ["G"], {}, function (c) {
    c.baglam.sinif = c.baglam.bicimli.sinif;
    c.sistem._kayit("g", { paket_id: c.baglam.bicimli.paket_id, sinif: c.baglam.sinif, isaretler: c.baglam.bicimli.isaretler, eksik: c.baglam.bicimli.eksik });
  });
  islem("sonuc_eslestir", ["G"], {}, function (c) { c.sistem._sonucEslestir(c.baglam.bicimli); });

  // ---- H: hafıza (sorgu: okuma; kaydet/ogren: denetimli yazma) ----
  islem("aday_getir", ["H"], { tarama: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const s = c.baglam.sorgu, v = c.baglam.veri, ad = [];
    const bk = s.hedef + "|" + s.temsil + "|" + s.durum_anahtari;
    const tam = v.degerler[bk] && v.degerler[bk][s.secenek_anahtari];
    if (tam) ad.push({ id: tam.id, tip: "deger_tam", kayit: tam, zaman: tam.son });
    Object.keys(s.ozellikler || {}).forEach(function (f) {
      const ok = s.hedef + "|" + s.temsil + "|" + f + "=" + JSON.stringify(s.ozellikler[f]);
      const r = v.ozellik_degerleri[ok] && v.ozellik_degerleri[ok][s.secenek_anahtari];
      if (r) ad.push({ id: r.id, tip: "deger_ozellik", kayit: r, zaman: r.son, ozellik: f });
    });
    const d = v.deneyimler;
    for (let i = d.length - 1, n = 0; i >= 0 && n < p.tarama; i--, n++) {
      const e = d[i];
      if (e.hedef !== s.hedef || e.temsil !== s.temsil || e.secenek_anahtari !== s.secenek_anahtari) continue;
      if (!e.sonuc || e.sonuc.durum === "bilinmiyor") continue;      // bilinmeyen sonuç kanıt değildir
      ad.push({ id: e.id, tip: "deneyim", kayit: e, zaman: e.zaman });
    }
    c.baglam.adaylar = ad;
  });
  islem("ilgililik_olc", ["H"], { ozellik_agirligi: { tur: "sayi", zorunlu: true }, deneyim_esigi: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const s = c.baglam.sorgu;
    const ozSay = Math.max(1, Object.keys(s.ozellikler || {}).length);
    c.baglam.adaylar = c.baglam.adaylar.filter(function (a) {
      if (a.tip === "deger_tam") a.ilgililik = 1;
      else if (a.tip === "deger_ozellik") a.ilgililik = p.ozellik_agirligi / ozSay;
      else {
        const e = a.kayit.ozellikler || {}, q = s.ozellikler || {};
        const ks = {}; Object.keys(e).concat(Object.keys(q)).forEach(function (k) { ks[k] = true; });
        const hepsi = Object.keys(ks); let ortak = 0;
        hepsi.forEach(function (k) { if (k in e && k in q && JSON.stringify(e[k]) === JSON.stringify(q[k])) ortak++; });
        a.ilgililik = hepsi.length ? ortak / hepsi.length : 0;
        if (a.ilgililik < p.deneyim_esigi) return false;
      }
      return true;
    });
  });
  islem("guncellik_olc", ["H"], { yari_omur_ms: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const simdi = c.sistem._saat();
    c.baglam.adaylar.forEach(function (a) { a.guncellik = Math.pow(0.5, Math.max(0, simdi - (a.zaman || simdi)) / p.yari_omur_ms); });
  });
  islem("celiski_isaretle", ["H"], { varyans_esigi: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const celiski = [];
    let istenmeyenVar = false, istenmeyenYok = false;
    c.baglam.adaylar.forEach(function (a) {
      a.celiski = 0;
      if ((a.tip === "deger_tam" || a.tip === "deger_ozellik") && a.kayit.n > 1 && a.kayit.m2 / a.kayit.n > p.varyans_esigi) {
        a.celiski = 1; celiski.push({ id: a.id, sebep: "sonuçlar çok dağınık" });
      }
      if (a.tip === "deneyim" && a.ilgililik === 1) { if (a.kayit.sonuc.istenmeyen) istenmeyenVar = true; else istenmeyenYok = true; }
    });
    if (istenmeyenVar && istenmeyenYok) celiski.push({ id: null, sebep: "aynı durumda hem istenmeyen hem sorunsuz sonuç var" });
    c.baglam.celiskiler = celiski;
  });
  islem("kayit_puanla", ["H"], { agirliklar: { tur: "nesne", zorunlu: true } }, function (c, p) {
    const w = p.agirliklar, fayda = c.baglam.veri.fayda;
    const top = (w.ilgililik || 0) + (w.guncellik || 0) + (w.fayda || 0) || 1;
    c.baglam.adaylar.forEach(function (a) {
      const f = 0.5 + 0.5 * Math.tanh((fayda[a.id] || 0) / 3);
      a.puan = a.ilgililik * ((w.ilgililik || 0) + (w.guncellik || 0) * a.guncellik + (w.fayda || 0) * f) / top * (1 - (w.celiski || 0) * a.celiski);
    });
  });
  islem("kayit_sec", ["H"], { en_fazla: { tur: "sayi", zorunlu: true }, alt_puan: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const s = c.baglam.adaylar.filter(function (a) { return a.puan >= p.alt_puan; })
      .sort(function (a, b) { return b.puan - a.puan; }).slice(0, p.en_fazla);
    c.baglam.secilen = s;
    c.baglam.bilgi_eksik = s.length === 0;
  });
  islem("gozlem_kaydet", ["H"], {}, function (c) {
    const b = c.mesaj.icerik, v = c.baglam.veri;
    const kayit = { id: "o" + (++v.sayac), zaman: c.sistem._saat(), sinif: b.sinif, kaynak: b.kaynak,
                    durum_anahtari: b.durum_anahtari, ozellikler: b.ozellikler, eksik: b.eksik, isaretler: b.isaretler };
    if (b.sinif === "hatirlama") v.hatirlamalar.push(kayit);    // hatırlama: yeniden gerçekleşmiş olay sayılmaz
    else v.gozlemler.push(kayit);
  });
  islem("deneyim_kaydet", ["H"], {}, function (c) {
    const ic = c.mesaj.icerik, v = c.baglam.veri, k = ic.karar;
    const d = {
      id: "d" + (++v.sayac), zaman: c.sistem._saat(), hedef: k.hedef, temsil: k.temsil,
      durum_anahtari: k.durum_anahtari, ozellikler: k.ozellikler, secenek_id: k.secenek.id,
      secenek_anahtari: k.secenek_anahtari, karar_id: k.id, gorev_id: k.gorev_id, s_ornek: k.s_ornek,
      oneri_id: k.oneri_id, tahmin: k.tahmin, sonuc: kopya(ic.sonuc)
    };
    v.deneyimler.push(d);
    c.baglam.deneyim = d;
    c.baglam.sonuc = ic.sonuc;
    c.baglam.karar = k;
  });
  // Yalnızca SEÇİLEN seçeneğin değeri güncellenir (seçilmeyenler ödül almaz)
  islem("deger_guncelle", ["H"], { ozellik_aktarimi: { tur: "mantik", zorunlu: true } }, function (c, p) {
    const k = c.baglam.karar, s = c.baglam.sonuc, v = c.baglam.veri;
    const degisim = [];
    const katkiVar = sayiMi(s.katki);
    function guncelle(tablo, ust, alt) {
      tablo[ust] = tablo[ust] || {};
      let r = tablo[ust][alt];
      const once = r ? { n: r.n, ort: r.ort, risk: (r.risk_a + r.risk_b) ? r.risk_a / (r.risk_a + r.risk_b) : null } : null;
      if (!r) r = tablo[ust][alt] = { id: "v" + (++v.sayac), n: 0, ort: 0, m2: 0, nr: 0, risk_a: 0, risk_b: 0, son: 0 };
      if (katkiVar) {
        r.n++;
        const fark = s.katki - r.ort;
        r.ort += fark / r.n;
        r.m2 += fark * (s.katki - r.ort);
      }
      if (s.istenmeyen === true) r.risk_a++;
      else if (s.istenmeyen === false) r.risk_b++;
      r.son = c.sistem._saat();
      degisim.push({ id: r.id, anahtar: ust + " / " + alt, once: once, sonra: { n: r.n, ort: r.ort, risk: (r.risk_a + r.risk_b) ? r.risk_a / (r.risk_a + r.risk_b) : null } });
    }
    guncelle(v.degerler, k.hedef + "|" + k.temsil + "|" + k.durum_anahtari, k.secenek_anahtari);
    if (p.ozellik_aktarimi) {
      Object.keys(k.ozellikler || {}).forEach(function (f) {
        guncelle(v.ozellik_degerleri, k.hedef + "|" + k.temsil + "|" + f + "=" + JSON.stringify(k.ozellikler[f]), k.secenek_anahtari);
      });
    }
    c.baglam.degisiklikler = degisim;
    c.sistem._kayit("ogrenme", { karar_id: k.id, degisiklikler: degisim });
  });
  // Deneyim önceliği: tahmini doğru çıkan dayanakların faydası artar, yanılanınki azalır
  islem("fayda_guncelle", ["H"], { tolerans: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const k = c.baglam.karar, s = c.baglam.sonuc, v = c.baglam.veri;
    if (!sayiMi(s.katki) || !k.tahmin) return;
    const isabet = Math.abs(s.katki - k.tahmin.beklenen) <= p.tolerans;
    (k.dayanak_ids || []).forEach(function (id) {
      v.fayda[id] = sinirla((v.fayda[id] || 0) + (isabet ? 1 : -0.5), -10, 10);
    });
  });
  // S şablonunun yanılma payı: S'nin belirsizlik hesabını etkileyen öğrenilmiş durum
  islem("kalibrasyon_guncelle", ["H"], {}, function (c) {
    const k = c.baglam.karar, s = c.baglam.sonuc, v = c.baglam.veri;
    if (!sayiMi(s.katki) || !k.tahmin || !k.s_sablon) return;
    const b = v.birimler[k.s_sablon] = v.birimler[k.s_sablon] || { ayar_farki: {}, kalibrasyon: { n: 0, hata_ort: 0 } };
    const kal = b.kalibrasyon;
    kal.n++;
    kal.hata_ort += (Math.abs(s.katki - k.tahmin.beklenen) - kal.hata_ort) / kal.n;
  });
  islem("kapasite_uygula", ["H"], { deneyim: { tur: "sayi", zorunlu: true }, gozlem: { tur: "sayi", zorunlu: true }, deger: { tur: "sayi", zorunlu: true } },
    function (c, p) {
      const v = c.baglam.veri;
      let silinen = 0;
      while (v.deneyimler.length > p.deneyim) { v.deneyimler.shift(); silinen++; }
      while (v.gozlemler.length > p.gozlem) { v.gozlemler.shift(); silinen++; }
      while (v.hatirlamalar.length > p.gozlem) { v.hatirlamalar.shift(); silinen++; }
      [v.degerler, v.ozellik_degerleri].forEach(function (tablo) {
        const hepsi = [];
        Object.keys(tablo).forEach(function (u) { Object.keys(tablo[u]).forEach(function (a) { hepsi.push([u, a, tablo[u][a]]); }); });
        if (hepsi.length <= p.deger) return;
        hepsi.sort(function (x, y) { return (x[2].n - y[2].n) || (x[2].son - y[2].son); });
        hepsi.slice(0, hepsi.length - p.deger).forEach(function (t) {
          delete tablo[t[0]][t[1]];
          if (!Object.keys(tablo[t[0]]).length) delete tablo[t[0]];
          silinen++;
        });
      });
      if (silinen) c.sistem._kayit("hafiza", { kapasite_silinen: silinen });
    });

  // ---- Y: yönetici ----
  islem("durum_guncelle", ["Y"], {}, function (c) {
    const b = c.mesaj.icerik, y = c.birim.yerel;
    const degisen = [];
    if (b.sinif === "hedef") { y.hedef = b.veri; degisen.push("hedef"); }
    else if (b.sinif === "secenekler") { y.secenekler = b.veri; degisen.push("secenekler"); }
    else if (b.sinif === "gozlem") {
      y.durum = { durum_anahtari: b.durum_anahtari, ozellikler: b.ozellikler, eksik: b.eksik, ham_ref: b.ham_ref, yorum: b.yorum, isaretler: b.isaretler };
      degisen.push("durum");
    }
    else if (b.sinif === "komut") { y.komut = b.veri; degisen.push("komut"); }
    else if (b.sinif === "olay") { y.son_olay = b; degisen.push("olay"); }
    const kararIstendi = b.sinif === "komut" && b.veri && b.veri.istek === "karar_ver";
    const tetik = degisen.indexOf("durum") >= 0 || degisen.indexOf("secenekler") >= 0 || kararIstendi;
    const hazir = !!(y.hedef && y.secenekler && y.secenekler.length && y.durum);
    // Aynı partide Y'ye gelecek başka girdi varsa, turu partinin son girdisine bırak
    const partideKalan = c.sistem._partideKalan(c.birim.id, c.mesaj.parti_id);
    c.baglam.guncelleme = { degisen: degisen, tur_gerekli: tetik && hazir && partideKalan === 0, hazir: hazir, partide_kalan: partideKalan };
  });
  islem("gorev_olustur", ["Y"], { butce: { tur: "sayi", zorunlu: true }, ertelenenler_once: { tur: "mantik" } }, function (c, p) {
    const y = c.birim.yerel, temsil = c.sistem._temsil();
    let liste = y.secenekler.slice();
    if (p.ertelenenler_once && y.ertelenen && y.ertelenen.length) {
      const ert = {}; y.ertelenen.forEach(function (e) { ert[e.id] = true; });
      liste.sort(function (a, b) { return (ert[b.id] ? 1 : 0) - (ert[a.id] ? 1 : 0); });
    }
    const gorevler = [];
    liste.forEach(function (s) {
      gorevler.push({
        imza: y.hedef.ad + "|" + temsil + "|" + y.durum.durum_anahtari + "|" + secenekAnahtari(s),
        secenek: kopya(s), secenek_anahtari: secenekAnahtari(s), yetenek: s.yetenek || "genel",
        hedef: kopya(y.hedef), temsil: temsil, durum_anahtari: y.durum.durum_anahtari,
        ozellikler: kopya(y.durum.ozellikler), eksik: (y.durum.eksik || []).slice()
      });
    });
    c.baglam.gorevler = gorevler.slice(0, p.butce);
    y.ertelenen = gorevler.slice(p.butce).map(function (g) { return { id: g.secenek.id, zaman: c.sistem._saat() }; });
    c.baglam.ertelenen_sayisi = y.ertelenen.length;
  });
  // Geçerli görevlendirme varsa yeniden kurulmaz: aynı imza + hafıza değişmemişse önceki öneri kullanılır
  islem("gorevlendirme_karsilastir", ["Y"], {}, function (c) {
    const y = c.birim.yerel, surum = c.sistem.hafiza.veri.surum;
    y.onbellek = y.onbellek || {};
    const yeni = [], devam = [];
    c.baglam.gorevler.forEach(function (g) {
      const o = y.onbellek[g.imza];
      if (o && o.hafiza_surum === surum) { g.onbellek_oneri = o.oneri; devam.push(g); }
      else yeni.push(g);
    });
    c.baglam.yeni_gorevler = yeni;
    c.baglam.devam_gorevler = devam;
    c.sistem.istat.onbellekten_kullanilan += devam.length;
  });
  islem("onbellek_gecersiz", ["Y"], {}, function (c) { c.birim.yerel.onbellek = {}; });
  // S örneği sayısı kararı: alt/üst sınır + art arda tur bekleme (salınım önleme)
  islem("kapasite_hesapla", ["Y"], {
    min: { tur: "sayi", zorunlu: true }, max: { tur: "sayi", zorunlu: true }, gorev_basina: { tur: "sayi", zorunlu: true },
    yukari_bekleme: { tur: "sayi", zorunlu: true }, asagi_bekleme: { tur: "sayi", zorunlu: true }
  }, function (c, p) {
    const y = c.birim.yerel, sis = c.sistem;
    const orn = sis._sOrnekleri();
    const bekleyenIs = orn.reduce(function (t, o) { return t + o.bekleyen; }, 0);
    const is = c.baglam.yeni_gorevler.length + bekleyenIs;
    const gereken = sinirla(Math.ceil(is / p.gorev_basina), p.min, p.max);
    const aktif = orn.length;
    y.yukari = gereken > aktif ? (y.yukari || 0) + 1 : 0;
    y.asagi = gereken < aktif ? (y.asagi || 0) + 1 : 0;
    let eylem = "sabit", miktar = 0, gerekce = "gereken=" + gereken + ", aktif=" + aktif;
    if (aktif < p.min) { eylem = "artir"; miktar = p.min - aktif; gerekce += ", alt sınırın altında"; }
    else if (y.yukari >= p.yukari_bekleme) { eylem = "artir"; miktar = gereken - aktif; y.yukari = 0; gerekce += ", " + p.yukari_bekleme + " tur boyunca yetersiz"; }
    else if (y.asagi >= p.asagi_bekleme) { eylem = "azalt"; miktar = aktif - Math.max(gereken, p.min); y.asagi = 0; gerekce += ", " + p.asagi_bekleme + " tur boyunca fazla"; }
    c.baglam.kapasite = { aktif: aktif, gereken: gereken, is: is, eylem: eylem, miktar: miktar, gerekce: gerekce, max: p.max, min: p.min };
  });
  islem("s_olcekle", ["Y"], {}, function (c) {
    const k = c.baglam.kapasite, sis = c.sistem;
    if (k.eylem === "artir") for (let i = 0; i < k.miktar && sis._sOrnekleri().length < k.max; i++) sis._sOrnekOlustur(null, true);
    if (k.eylem === "azalt") {
      let kalan = k.miktar;
      sis._sOrnekleri().slice().reverse().forEach(function (o) {
        if (kalan > 0 && o.gecici && o.bekleyen === 0 && o.durum !== "calisiyor" && sis._sOrnekleri().length > k.min) { sis._sOrnekKapat(o.id); kalan--; }
      });
    }
    if (k.eylem !== "sabit") sis._kayit("kapasite", k);
  });
  islem("karar_turu_baslat", ["Y"], {}, function (c) {
    const y = c.birim.yerel, sis = c.sistem;
    const ic = c.mesaj.icerik || {};
    const yeniden = c.mesaj.olay === "yeniden" ? (ic.yeniden_sayisi || 1) : 0;
    const tur = sis._turBaslat({
      hedef: kopya(y.hedef), durum: kopya(y.durum), yeniden_sayisi: yeniden,
      ertelenen_var: (y.ertelenen || []).length > 0, yeni: c.baglam.yeni_gorevler, devam: c.baglam.devam_gorevler
    });
    c.baglam.tur = tur;
  });
  islem("gorev_ata", ["Y"], { kanal: { tur: "metin", zorunlu: true } }, function (c, p) {
    const sis = c.sistem, tur = c.baglam.tur;
    tur.gorev_ids.forEach(function (gid) {
      const g = sis.gorevler[gid];
      if (g.durum !== "atanacak") return;
      const ornek = sis._sOrnekSec(g.yetenek);
      if (!ornek) { g.durum = "hata"; g.hata = "uygun yetenekte S örneği yok: " + g.yetenek; sis._gorevBitti(g); return; }
      g.durum = "atandi"; g.s_ornek = ornek.id;
      ornek.gorev = gid;
      sis._kayit("y", { tur_id: tur.id, gorev_id: gid, secenek_id: g.secenek.id, s_ornek: ornek.id });
      const teslim = sis._yayinla(c.birim, p.kanal, "gorev", g, c.mesaj, { hedef_birim: ornek.id, gorev_id: gid, karar_id: tur.karar_id, tur_id: tur.id });
      if (!teslim) { g.durum = "hata"; g.hata = "görev S kuyruğuna eklenemedi"; sis._gorevBitti(g); }
    });
  });

  // ---- S: sonuç analizi ----
  islem("hafiza_sor", ["S"], { cikti: { tur: "metin" } }, function (c, p) {
    const g = c.mesaj.icerik;
    const r = c.sistem._hafizaSor({
      hedef: g.hedef.ad, temsil: g.temsil, durum_anahtari: g.durum_anahtari,
      ozellikler: g.ozellikler, secenek_anahtari: g.secenek_anahtari
    });
    c.baglam[p.cikti || "kayitlar"] = r.kayitlar;
    c.baglam.celiskiler = r.celiskiler;
    c.baglam.hafiza_bilgi_eksik = r.bilgi_eksik;
  });
  // Tahmin: tam eşleşen deneyim istatistiği + benzer durumlardan sınırlı aktarım + uygulamanın ön tahmini (varsa)
  // Aynı deneyimler hem tam hem özellik tablosunda geçtiği için aktarım ağırlığı tam kanıt arttıkça küçülür.
  islem("tahmin_et", ["S"], { onsel_agirlik: { tur: "sayi", zorunlu: true }, aktarim_agirligi: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const g = c.mesaj.icerik, kayitlar = c.baglam.kayitlar || [];
    let nt = 0, toplamT = 0, no = 0, toplamO = 0, ozSay = 0;
    const deger_ids = [], deneyim_ids = [];
    kayitlar.forEach(function (k) {
      if (k.tip === "deger_tam") { const w = k.kayit.n * (k.puan || 1); nt += w; toplamT += w * k.kayit.ort; deger_ids.push(k.id); }
      else if (k.tip === "deger_ozellik") { const w = k.kayit.n * (k.puan || 1); no += w; toplamO += w * k.kayit.ort; ozSay++; deger_ids.push(k.id); }
      else if (k.tip === "deneyim") deneyim_ids.push(k.id);
    });
    const ortO = no ? toplamO / no : 0;
    const aktarim = p.aktarim_agirligi * (ozSay ? no / ozSay : 0) / (1 + nt);
    const onselVar = sayiMi(g.secenek.tahmini_etki);
    const w0 = p.onsel_agirlik;
    const onsel = onselVar ? g.secenek.tahmini_etki : 0;
    const beklenen = (toplamT + aktarim * ortO + w0 * onsel) / (nt + aktarim + w0);
    c.baglam.tahmin = {
      beklenen: beklenen, etkin_kanit: nt + aktarim,
      dayanaklar: { deger_ids: deger_ids, deneyim_ids: deneyim_ids, onsel: onselVar ? "uygulamanın tahmini_etki değeri" : "nötr başlangıç (0)", tam_kanit: nt, aktarim_kaniti: aktarim }
    };
  });
  islem("belirsizlik_olc", ["S"], { celiski_ek: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const t = c.baglam.tahmin;
    const b = c.sistem.hafiza.veri.birimler[c.birim.sablon];
    const kal = b && b.kalibrasyon && b.kalibrasyon.n ? 1 + b.kalibrasyon.hata_ort : 1;   // öğrenilmiş yanılma payı
    c.baglam.belirsizlik = sinirla(kal / Math.sqrt(1 + t.etkin_kanit) + ((c.baglam.celiskiler || []).length ? p.celiski_ek : 0), 0, 1);
  });
  islem("risk_olc", ["S"], { onsel_risk: { tur: "sayi", zorunlu: true }, onsel_guc: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const g = c.mesaj.icerik;
    let a = p.onsel_risk * p.onsel_guc, b = (1 - p.onsel_risk) * p.onsel_guc;
    (c.baglam.kayitlar || []).forEach(function (k) {
      if (k.tip === "deger_tam") { a += k.kayit.risk_a; b += k.kayit.risk_b; }
    });
    const ogrenilmis = a / (a + b);
    const bildirilen = sayiMi(g.secenek.bilinen_risk) ? g.secenek.bilinen_risk : 0;
    c.baglam.risk = { deger: Math.max(ogrenilmis, bildirilen), ogrenilmis: ogrenilmis, uygulama_bildirdi: bildirilen };
  });
  islem("maliyet_al", ["S"], { varsayilan: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const s = c.mesaj.icerik.secenek;
    c.baglam.maliyet = sayiMi(s.maliyet) ? s.maliyet : p.varsayilan;
    c.baglam.sure = sayiMi(s.sure) ? s.sure : 0;
  });
  islem("eksik_bilgi_kontrol", ["S"], { min_kanit: { tur: "sayi", zorunlu: true }, gerekli_ozellikler: { tur: "dizi" } }, function (c, p) {
    const g = c.mesaj.icerik, eksik = [];
    (g.eksik || []).forEach(function (k) { if (!p.gerekli_ozellikler || p.gerekli_ozellikler.indexOf(k) >= 0) eksik.push("ozellik:" + k); });
    if (c.baglam.tahmin.etkin_kanit < p.min_kanit) eksik.push("deneyim");
    c.baglam.eksik = eksik;
  });
  islem("oneri_olustur", ["S"], {}, function (c) {
    const g = c.mesaj.icerik, t = c.baglam.tahmin, sis = c.sistem;
    c.baglam.oneri = {
      id: sis._kimlik("o"), gorev_id: c.mesaj.gorev_id, karar_id: c.mesaj.karar_id, secenek_id: g.secenek.id,
      s_ornek: c.birim.id, s_sablon: c.birim.sablon, islem: { eylem: g.secenek.eylem, parametreler: kopya(g.secenek.parametreler || {}) },
      secenek: kopya(g.secenek), beklenen: t.beklenen, dayanaklar: t.dayanaklar, etkin_kanit: t.etkin_kanit,
      belirsizlik: c.baglam.belirsizlik, risk: c.baglam.risk.deger, risk_ayrinti: c.baglam.risk,
      maliyet: c.baglam.maliyet, sure: c.baglam.sure,
      hafiza_ids: t.dayanaklar.deger_ids.concat(t.dayanaklar.deneyim_ids), celiskiler: c.baglam.celiskiler || [],
      eksik: c.baglam.eksik, hafiza_surum: sis.hafiza.veri.surum
    };
    sis._kayit("s", { oneri_id: c.baglam.oneri.id, secenek_id: g.secenek.id, s_ornek: c.birim.id, beklenen: t.beklenen, belirsizlik: c.baglam.belirsizlik, risk: c.baglam.risk.deger, dayanaklar: c.baglam.oneri.hafiza_ids });
  });

  // ---- N: son karar ----
  islem("oneri_topla", ["N"], {}, function (c) { c.sistem._oneriAl(c.mesaj.icerik); });
  // Açık kısıtlar: uygulamanın bildirdiği (izinli:false, hedef.kisitlar) ve .tyl'de yazılanlar. Öğrenme bunları silemez.
  islem("kisit_uygula", ["N"], { kisitlar: { tur: "dizi", zorunlu: true } }, function (c, p) {
    const tur = c.baglam.tur = c.sistem.turlar[c.mesaj.icerik.tur_id];
    const kisitlar = p.kisitlar.concat((tur.hedef && tur.hedef.kisitlar) || []);
    const adaylar = [], elenen = [];
    tur.oneriler.forEach(function (o) {
      if (o.secenek.izinli === false) { elenen.push({ secenek_id: o.secenek_id, sebep: "acik_kisit", ayrinti: "uygulama izin vermiyor" }); return; }
      for (let i = 0; i < kisitlar.length; i++) {
        const k = kisitlar[i];
        if (KARSILASTIRMA[k.op](yolOku(o.secenek, k.alan), k.deger)) {
          elenen.push({ secenek_id: o.secenek_id, sebep: "acik_kisit", ayrinti: k.gerekce || (k.alan + " " + k.op + " " + JSON.stringify(k.deger)) });
          return;
        }
      }
      adaylar.push(o);
    });
    c.baglam.oneriler = adaylar;
    c.baglam.elenenler = elenen;
  });
  // Aynı seçeneği değerlendiren birden çok S, aynı kaydı kullanıyorsa kanıt sayısı artmaz
  islem("koken_birlestir", ["N"], {}, function (c) {
    const gruplar = {};
    c.baglam.oneriler.forEach(function (o) { (gruplar[o.secenek_id] = gruplar[o.secenek_id] || []).push(o); });
    c.baglam.adaylar = Object.keys(gruplar).map(function (sid) {
      const l = gruplar[sid], ids = {};
      l.forEach(function (o) { o.hafiza_ids.forEach(function (i) { ids[i] = true; }); });
      const ort = function (f) { return l.reduce(function (t, o) { return t + o[f]; }, 0) / l.length; };
      return {
        secenek_id: sid, secenek: l[0].secenek, gorev_id: l[0].gorev_id, oneri_ids: l.map(function (o) { return o.id; }),
        s_ornekleri: l.map(function (o) { return o.s_ornek; }), s_sablon: l[0].s_sablon,
        beklenen: ort("beklenen"), belirsizlik: ort("belirsizlik"), risk: Math.max.apply(null, l.map(function (o) { return o.risk; })),
        maliyet: ort("maliyet"), sure: ort("sure"), bagimsiz_kanit: Object.keys(ids).length, kaynak_ids: Object.keys(ids),
        eksik: [].concat.apply([], l.map(function (o) { return o.eksik; })), etkin_kanit: Math.max.apply(null, l.map(function (o) { return o.etkin_kanit; })),
        tahmin: { beklenen: ort("beklenen"), dayanaklar: l[0].dayanaklar }
      };
    });
    c.baglam.adaylar.forEach(function (a) { a.eksik_var = a.eksik.length > 0; });
  });
  // Öğrenilmiş risk eşiği: açık kısıttan ayrı etiketlenir
  islem("risk_esigi_uygula", ["N"], { ust_sinir: { tur: "sayi", zorunlu: true } }, function (c, p) {
    c.baglam.adaylar = c.baglam.adaylar.filter(function (a) {
      if (a.risk > p.ust_sinir) { c.baglam.elenenler.push({ secenek_id: a.secenek_id, sebep: "ogrenilmis_risk", ayrinti: "risk " + a.risk.toFixed(2) + " > " + p.ust_sinir }); return false; }
      return true;
    });
  });
  islem("olcut_puanla", ["N"], { agirliklar: { tur: "nesne", zorunlu: true } }, function (c, p) {
    const w = p.agirliklar, aciliyet = (c.baglam.tur.hedef && sayiMi(c.baglam.tur.hedef.aciliyet)) ? c.baglam.tur.hedef.aciliyet : 0;
    c.baglam.adaylar.forEach(function (a) {
      a.dokum = {
        katki: (w.katki || 0) * a.beklenen,
        risk: -(w.risk || 0) * a.risk,
        maliyet: -(w.maliyet || 0) * a.maliyet,
        belirsizlik: -(w.belirsizlik || 0) * a.belirsizlik,
        destek: (w.destek || 0) * Math.log(1 + a.bagimsiz_kanit) / Math.log(11),
        zaman: -(w.zaman || 0) * a.sure * aciliyet
      };
      a.skor = Object.keys(a.dokum).reduce(function (t, k) { return t + a.dokum[k]; }, 0);
    });
    c.baglam.adaylar.sort(function (a, b) { return b.skor - a.skor; });
    c.baglam.en_iyi = c.baglam.adaylar[0] || { skor: -Infinity, eksik_var: false };
    c.baglam.aday_sayisi = c.baglam.adaylar.length;
  });
  // Keşif adayı: riski sınırın altında olan en az denenmiş seçenek (öğrenmenin başlayabilmesi için)
  islem("kesif_belirle", ["N"], { risk_siniri: { tur: "sayi", zorunlu: true }, kanit_siniri: { tur: "sayi", zorunlu: true } }, function (c, p) {
    const l = c.baglam.adaylar.filter(function (a) { return a.risk <= p.risk_siniri && a.etkin_kanit < p.kanit_siniri; })
      .sort(function (a, b) { return (a.etkin_kanit - b.etkin_kanit) || (b.skor - a.skor); });
    c.baglam.kesif = l[0] || null;
    c.baglam.kesif_var = !!l[0];
  });
  islem("karar_sec", ["N"], { kurallar: { tur: "dizi", zorunlu: true }, varsayilan: { tur: "metin", zorunlu: true } }, function (c, p) {
    const b = c.baglam;
    b.ertelenen_var = !!b.tur.ertelenen_var;
    let secilen = { karar: p.varsayilan, secim: "en_iyi", gerekce: "varsayılan", kural: null };
    for (let i = 0; i < p.kurallar.length; i++) {
      if (kosulDegerlendir(p.kurallar[i].eger, b)) {
        const r = p.kurallar[i];
        secilen = { karar: r.karar, secim: r.secim || "en_iyi", gerekce: r.gerekce || ("kural " + i), kural: i };
        break;
      }
    }
    if (secilen.karar === "uygula") {
      secilen.aday = secilen.secim === "kesif" ? b.kesif : (b.adaylar[0] || null);
      if (!secilen.aday) secilen = { karar: "bilgi_iste", gerekce: "uygulanacak aday yok", kural: secilen.kural };
    }
    b.karar = secilen;
  });
  islem("gerekce_kaydet", ["N"], {}, function (c) {
    const b = c.baglam;
    c.sistem._kayit("n", {
      tur_id: b.tur.id, karar_id: b.tur.karar_id, karar: b.karar.karar, gerekce: b.karar.gerekce, kural: b.karar.kural,
      secilen: b.karar.aday ? b.karar.aday.secenek_id : null,
      siralama: (b.adaylar || []).map(function (a) { return { secenek_id: a.secenek_id, skor: a.skor, dokum: a.dokum, bagimsiz_kanit: a.bagimsiz_kanit }; }),
      elenenler: b.elenenler
    });
  });
  islem("komut_gonder", ["N"], { kanal: { tur: "metin", zorunlu: true }, istek_kanali: { tur: "metin", zorunlu: true } }, function (c, p) {
    const b = c.baglam, sis = c.sistem, k = b.karar;
    if (k.karar === "uygula") sis._kararUygula(b.tur, k.aday, k.gerekce);
    else if (k.karar === "yeniden") {
      b.tur.durum = "yeniden_istendi";
      sis._yayinla(c.birim, p.istek_kanali, "yeniden", { tur_id: b.tur.id, yeniden_sayisi: b.tur.yeniden_sayisi + 1 }, c.mesaj, { tur_id: b.tur.id });
    }
    else if (k.karar === "bilgi_iste") sis._bilgiIste(b.tur, (b.adaylar || []).reduce(function (t, a) { return t.concat(a.eksik); }, []), k.gerekce);
    else sis._bekle(b.tur, k.gerekce);
  });

  // ------------------------------------------------------------------
  // YÜRÜTÜCÜ: .tyl akışlarını adım adım çalıştırır
  // ------------------------------------------------------------------
  const DERIN_PARAM = { kosul: true, adimlar: true };
  function yurut(adimlar, c, derinlik) {
    if (derinlik > 8) throw new TylHata("calisma", "akış iç içe çok derin");
    for (let i = 0; i < adimlar.length; i++) {
      if (c.dur) return;
      const adim = adimlar[i];
      const tanim = ISLEMLER[adim.op];
      const p = {};
      Object.keys(adim).forEach(function (k) {
        if (k === "op") return;
        const ps = tanim.param[k];
        p[k] = (ps && DERIN_PARAM[ps.tur]) ? adim[k] : cozumle(adim[k], c.baglam);
      });
      c.sistem.istat.islem++;
      tanim.calistir(c, p, derinlik);
    }
  }

  // ------------------------------------------------------------------
  // DOĞRULAYICI
  // ------------------------------------------------------------------
  const ORTAK_ALANLAR = ["tyl", "id", "rol", "ad", "aciklama", "kanallar", "ayarlar", "akis", "yetenekler"];
  const ROL_AKISLARI = { G: ["paket"], H: ["sorgu", "kaydet", "ogren"], Y: ["girdi"], S: ["gorev"], N: ["oneri", "degerlendir"] };
  const ROL_AYARLARI = {
    G: { paket_boyut_siniri: [1, 1e8], gecikme_esigi_ms: [0, 1e10], tekrar_hafizasi: [1, 1e6] },
    H: { kapasite_deneyim: [1, 1e7], kapasite_gozlem: [1, 1e7], kapasite_deger: [1, 1e7], yari_omur_ms: [1, 1e13] },
    Y: { min_s: [0, 1000], max_s: [1, 1000], gorev_basina_s: [1, 1000], yukari_bekleme_tur: [1, 1000], asagi_bekleme_tur: [1, 1000], gorev_butcesi: [1, 10000] },
    S: {},
    N: { esik_uygula: [-1e6, 1e6], risk_ust_sinir: [0, 1], yeniden_siniri: [0, 100] }
  };
  const ORTAK_AYARLAR = { kuyruk_siniri: [1, 1e6] };

  function paramTurUygun(deger, tur) {
    if (typeof deger === "string" && deger.charAt(0) === "$") return true;      // çalışma anında çözülür
    switch (tur) {
      case "sayi": return sayiMi(deger);
      case "metin": return typeof deger === "string";
      case "mantik": return typeof deger === "boolean";
      case "dizi": return Array.isArray(deger);
      case "nesne": return deger && typeof deger === "object" && !Array.isArray(deger);
      default: return true;
    }
  }
  function adimlariDogrula(adimlar, birim, yer, hatalar, ctx) {
    if (!Array.isArray(adimlar)) { hatalar.push(yer + ": adımlar dizi olmalı"); return; }
    adimlar.forEach(function (adim, i) {
      const ay = yer + "[" + i + "]";
      if (!adim || typeof adim.op !== "string") { hatalar.push(ay + ": 'op' eksik"); return; }
      const t = ISLEMLER[adim.op];
      if (!t) { hatalar.push(ay + ": desteklenmeyen işlem '" + adim.op + "'"); return; }
      if (t.roller.indexOf(birim.rol) < 0) { hatalar.push(ay + ": '" + adim.op + "' işlemi " + birim.rol + " rolünde kullanılamaz"); return; }
      Object.keys(t.param).forEach(function (pa) {
        if (t.param[pa].zorunlu && !(pa in adim)) hatalar.push(ay + "." + pa + ": zorunlu parametre eksik ('" + adim.op + "')");
      });
      Object.keys(adim).forEach(function (pa) {
        if (pa === "op") return;
        const ps = t.param[pa];
        if (!ps) { hatalar.push(ay + "." + pa + ": '" + adim.op + "' işleminde böyle bir parametre yok"); return; }
        if (ps.tur === "kosul") kosulDogrula(adim[pa], ay + "." + pa, hatalar);
        else if (ps.tur === "adimlar") adimlariDogrula(adim[pa], birim, ay + "." + pa, hatalar, ctx);
        else if (!paramTurUygun(adim[pa], ps.tur)) hatalar.push(ay + "." + pa + ": tür '" + ps.tur + "' olmalı");
      });
      // Kanal kullanan işlemler: kanal birimin yayın listesinde olmalı, alıcıda olay akışı bulunmalı
      ["kanal", "istek_kanali"].forEach(function (kp) {
        if (!(kp in adim) || typeof adim[kp] !== "string") return;
        if (ctx.yayin[birim.id].indexOf(adim[kp]) < 0) hatalar.push(ay + "." + kp + ": '" + adim[kp] + "' kanalı bu birimin 'yayinla' listesinde yok");
      });
      // Mesajı alacak birimde ilgili akış tanımlı olmalı
      const olayKontrol = [];
      if (adim.op === "yayinla" && typeof adim.olay === "string" && typeof adim.kanal === "string") olayKontrol.push([adim.kanal, adim.olay]);
      if (adim.op === "gorev_ata" && typeof adim.kanal === "string") olayKontrol.push([adim.kanal, "gorev"]);
      if (adim.op === "komut_gonder" && typeof adim.istek_kanali === "string") olayKontrol.push([adim.istek_kanali, "yeniden"]);
      olayKontrol.forEach(function (ko) {
        (ctx.abone[ko[0]] || []).forEach(function (aid) {
          if (!ctx.tanimlar[aid].akis || !ctx.tanimlar[aid].akis[ko[1]]) hatalar.push(ay + ": '" + aid + "' biriminde '" + ko[1] + "' akışı yok");
        });
      });
    });
  }
  function dogrula(tanimlar) {
    const hatalar = [];
    const harita = {};
    const ctx = { tanimlar: harita, yayin: {}, abone: {}, donguSinir: {} };
    tanimlar.forEach(function (t, i) {
      const dosya = (t && t.__dosya) || ("tanim[" + i + "]");
      const h = function (alan, m) { hatalar.push(dosya + " › " + alan + ": " + m); };
      if (!t || typeof t !== "object") { hatalar.push(dosya + ": nesne değil"); return; }
      if (t.tyl !== TANIM_SURUM) h("tyl", "desteklenmeyen sürüm '" + t.tyl + "' (beklenen " + TANIM_SURUM + ")");
      if (typeof t.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(t.id)) { h("id", "eksik ya da geçersiz kimlik"); return; }
      if (harita[t.id]) { h("id", "tekrarlı kimlik '" + t.id + "'"); return; }
      if (!ROLLER[t.rol]) { h("rol", "bilinmeyen rol '" + t.rol + "'"); return; }
      if (typeof t.ad !== "string") h("ad", "metin olmalı");
      Object.keys(t).forEach(function (k) { if (k !== "__dosya" && ORTAK_ALANLAR.indexOf(k) < 0) h(k, "şemada olmayan alan"); });
      const kn = t.kanallar || {};
      if (!Array.isArray(kn.dinle) || !Array.isArray(kn.yayinla)) h("kanallar", "'dinle' ve 'yayinla' dizileri zorunlu");
      const ay = t.ayarlar;
      if (!ay || typeof ay !== "object") h("ayarlar", "nesne olmalı");
      else {
        const gerek = Object.assign({}, ROL_AYARLARI[t.rol], ORTAK_AYARLAR);
        Object.keys(ROL_AYARLARI[t.rol]).forEach(function (a) { if (!(a in ay)) h("ayarlar." + a, "zorunlu ayar eksik"); });
        Object.keys(ay).forEach(function (a) {
          const v = ay[a];
          if (typeof v === "number" && !isFinite(v)) h("ayarlar." + a, "geçersiz sayı");
          if (gerek[a]) {
            if (!sayiMi(v)) h("ayarlar." + a, "sayı olmalı");
            else if (v < gerek[a][0] || v > gerek[a][1]) h("ayarlar." + a, "aralık dışı (" + gerek[a][0] + "–" + gerek[a][1] + ")");
          }
        });
        if (t.rol === "Y" && sayiMi(ay.min_s) && sayiMi(ay.max_s) && ay.min_s > ay.max_s) h("ayarlar", "min_s, max_s'den büyük olamaz");
      }
      if (!t.akis || typeof t.akis !== "object") h("akis", "nesne olmalı");
      else ROL_AKISLARI[t.rol].forEach(function (a) { if (!t.akis[a]) h("akis." + a, t.rol + " rolü için zorunlu akış eksik"); });
      harita[t.id] = t;
    });
    if (hatalar.length) return hatalar;

    // Kanallar
    Object.keys(harita).forEach(function (id) {
      const t = harita[id];
      ctx.yayin[id] = t.kanallar.yayinla.map(function (y) {
        if (typeof y === "string") return y;
        if (y && typeof y.kanal === "string") {
          if (y.dongu_siniri !== undefined && !(Number.isInteger(y.dongu_siniri) && y.dongu_siniri >= 0)) hatalar.push(t.__dosya + " › kanallar.yayinla: dongu_siniri 0 ya da pozitif tam sayı olmalı");
          ctx.donguSinir[id + ">" + y.kanal] = y.dongu_siniri;
          return y.kanal;
        }
        hatalar.push(t.__dosya + " › kanallar.yayinla: geçersiz kayıt");
        return "";
      });
      t.kanallar.dinle.forEach(function (k) { (ctx.abone[k] = ctx.abone[k] || []).push(id); });
    });
    Object.keys(ctx.abone).forEach(function (k) {
      const yayinci = Object.keys(ctx.yayin).some(function (id) { return ctx.yayin[id].indexOf(k) >= 0; });
      if (!yayinci && !SISTEM_KAYNAK_KANALLARI[k]) hatalar.push("kanal '" + k + "': dinleyen var ama yayınlayan yok");
    });
    Object.keys(ctx.yayin).forEach(function (id) {
      ctx.yayin[id].forEach(function (k) {
        if (!(ctx.abone[k] || []).length && !SISTEM_HEDEF_KANALLARI[k]) hatalar.push(harita[id].__dosya + " › kanal '" + k + "': yayınlanıyor ama dinleyen yok");
      });
    });
    // Rol sayıları (prototip sınırı)
    const say = {};
    Object.keys(harita).forEach(function (id) { say[harita[id].rol] = (say[harita[id].rol] || 0) + 1; });
    ["G", "H", "Y", "S", "N"].forEach(function (r) { if (!say[r]) hatalar.push("en az bir " + r + " birimi gerekli"); });
    ["H", "Y", "N"].forEach(function (r) { if (say[r] > 1) hatalar.push("birden çok " + r + " birimi bu prototipte desteklenmiyor"); });
    // Akış adımları
    Object.keys(harita).forEach(function (id) {
      const t = harita[id];
      Object.keys(t.akis).forEach(function (a) { adimlariDogrula(t.akis[a], t, t.__dosya + " › akis." + a, hatalar, ctx); });
    });
    // Döngü denetimi: birimler arası her döngüde en az bir kenarın dongu_siniri olmalı
    const kenar = {};
    Object.keys(ctx.yayin).forEach(function (id) {
      kenar[id] = [];
      ctx.yayin[id].forEach(function (k) { (ctx.abone[k] || []).forEach(function (a) { kenar[id].push({ hedef: a, sinirli: ctx.donguSinir[id + ">" + k] !== undefined, kanal: k }); }); });
    });
    const renk = {}, yigin = [];
    function gez(u) {
      renk[u] = 1; yigin.push(u);
      kenar[u].forEach(function (e) {
        if (e.sinirli) return;                                             // sınırlı kenar döngüyü kırar
        if (renk[e.hedef] === 1) hatalar.push("sınırsız döngü: " + yigin.slice(yigin.indexOf(e.hedef)).concat(e.hedef).join(" → ") + " (bir kanala dongu_siniri ekleyin)");
        else if (!renk[e.hedef]) gez(e.hedef);
      });
      yigin.pop(); renk[u] = 2;
    }
    Object.keys(kenar).forEach(function (u) { if (!renk[u]) gez(u); });
    return hatalar;
  }

  // ------------------------------------------------------------------
  // DEPO SÜRÜCÜLERİ (hafızanın NEREDE durduğu)
  // ------------------------------------------------------------------
  function bellekSurucu() {
    let kutu = null;
    return { ad: "bellek", oku: function () { return kutu; }, yaz: function (y) { kutu = y; } };
  }
  // DİKKAT: Tarayıcı deposu (localStorage) diske gerçek bir .hfz dosyası YAZMAZ.
  // Gerçek dosya için sistem.hafizaDisaAktar() / hafizaIceAktar() kullanılır.
  function tarayiciSurucu(anahtar) {
    return {
      ad: "tarayici",
      oku: function () { return localStorage.getItem(anahtar); },
      yaz: function (y) { localStorage.setItem(anahtar, y); }
    };
  }
  // Node.js: gerçek .hfz dosyasına yazar (önce geçici dosya, sonra yer değiştirme)
  function dosyaSurucu(yol) {
    const fs = require("fs");
    return {
      ad: "dosya",
      oku: function () { return fs.existsSync(yol) ? fs.readFileSync(yol, "utf8") : null; },
      yaz: function (y) { fs.writeFileSync(yol + ".gecici", y); fs.renameSync(yol + ".gecici", yol); }
    };
  }

  // ------------------------------------------------------------------
  // HAFIZA ERİŞİMİ: tek denetimli yazma mekanizması
  // ------------------------------------------------------------------
  function bosHafiza(saat) {
    return {
      hfz: HFZ_SURUM, olusma: saat, surum: 0, sayac: 0,
      degerler: {}, ozellik_degerleri: {}, deneyimler: [], gozlemler: [], hatirlamalar: [],
      fayda: {}, birimler: {}, islenen_kararlar: {}
    };
  }
  function hafizaDogrula(v) {
    if (!v || typeof v !== "object") throw new TylHata("kayit", "hafıza nesne değil");
    if (v.hfz !== HFZ_SURUM) throw new TylHata("kayit", "desteklenmeyen hafıza sürümü: " + v.hfz + " (beklenen " + HFZ_SURUM + ")");
    ["degerler", "ozellik_degerleri", "fayda", "birimler", "islenen_kararlar"].forEach(function (a) {
      if (!v[a] || typeof v[a] !== "object" || Array.isArray(v[a])) throw new TylHata("kayit", "hafıza alanı bozuk: " + a);
    });
    ["deneyimler", "gozlemler", "hatirlamalar"].forEach(function (a) {
      if (!Array.isArray(v[a])) throw new TylHata("kayit", "hafıza alanı bozuk: " + a);
    });
    if (!sayiMi(v.surum) || !sayiMi(v.sayac)) throw new TylHata("kayit", "hafıza sayaçları bozuk");
  }
  class Hafiza {
    constructor(surucu, baslangic, saat) {
      this.surucu = surucu;
      this.baslangic = baslangic;
      this.saat = saat;
      this.uyarilar = [];
      this.veri = null;
    }
    yukle() {
      let ham = null;
      try { ham = this.surucu.oku(); } catch (e) { this.uyarilar.push("depo okunamadı: " + e.message); }
      if (ham) {
        try { const v = JSON.parse(ham); hafizaDogrula(v); this.veri = v; return; }
        catch (e) {
          this.bozukKayit = ham;
          this.uyarilar.push("kayıtlı hafıza kullanılamadı (" + e.message + "); başlangıç hafızasıyla devam ediliyor. Bozuk kayıt 'bozukKayit' alanında saklandı.");
        }
      }
      const b = this.baslangic ? kopya(this.baslangic) : bosHafiza(this.saat());
      hafizaDogrula(b);
      this.veri = b;
    }
    // Tüm yazımlar buradan geçer. Hata olursa bellekteki hafıza önceki haline döner.
    islem(fn) {
      const yedek = JSON.stringify(this.veri);
      try {
        fn(this.veri);
        this.veri.surum++;
        this.surucu.yaz(JSON.stringify(this.veri));
      } catch (e) {
        this.veri = JSON.parse(yedek);
        if (e instanceof TylHata && e.tur !== "kayit") throw e;
        throw new TylHata("kayit", "hafıza yazılamadı: " + e.message);
      }
    }
    boyut() { return JSON.stringify(this.veri).length; }
  }

  // ------------------------------------------------------------------
  // SİSTEM
  // ------------------------------------------------------------------
  class Sistem {
    constructor(tanimlar, secenekler) {
      const s = secenekler || {};
      this._saat = s.saat || function () { return Date.now(); };
      this.ayar = Object.assign({ max_derinlik: 30, tur_butcesi: 5000, varsayilan_kuyruk: 200,
                                  sonuc_zaman_asimi_ms: 60000, kayit_uzunlugu: 50, ham_siniri: 4096 }, s.ayar || {});
      this.tanimlar = {};
      tanimlar.forEach(function (t) { this.tanimlar[t.id] = t; }.bind(this));
      this.hafiza = new Hafiza(s.depo || bellekSurucu(), s.hafiza || null, this._saat);
      this.izle = null;
      this._kur();
      this.hafiza.yukle();
      this.hafiza.uyarilar.forEach(function (u) { this._hata("kayit", u); }.bind(this));
      this._baslangicOrnekleri();
    }
    _kur() {
      this._sayac = 0;
      this._kuyruk = [];
      this._isliyor = false;
      this.birimler = {};
      this.kanallar = {};
      this.donguSinir = {};
      this.gorevler = {};
      this.turlar = {};
      this.kararlar = {};
      this.oturum = null;
      this._komutKuyrugu = [];
      this._bekleyenOgrenme = [];
      this._donguSayac = {};
      this._icerikler = {};
      this.istat = { islem: 0, alinan_paket: 0, tekrar_paket: 0, reddedilen_paket: 0, reddedilen_sonuc: 0, tekrar_sonuc: 0,
                     bilinmeyen_sonuc: 0, zaman_asimi: 0, gonderilen_komut: 0, iptal_komut: 0, ogrenilen_sonuc: 0,
                     tekrar_ogrenme_engellendi: 0, onbellekten_kullanilan: 0, kuyruk_reddi: 0, eski_oturum_paketi: 0,
                     s_olusturulan: 0, s_kapatilan: 0 };
      this._gunluk = { g: [], y: [], s: [], n: [], gonderilen: [], sonuc: [], ogrenme: [], kapasite: [], hata: [], hafiza: [] };
      const self = this;
      Object.keys(this.tanimlar).forEach(function (id) {
        const t = self.tanimlar[id];
        if (t.rol !== "S") self.birimler[id] = { id: id, rol: t.rol, tanim: t, sablon: null, yerel: {}, bekleyen: 0, durum: "bos" };
        t.kanallar.dinle.forEach(function (k) { (self.kanallar[k] = self.kanallar[k] || []).push(id); });
        t.kanallar.yayinla.forEach(function (y) { if (typeof y === "object" && y.dongu_siniri !== undefined) self.donguSinir[id + ">" + y.kanal] = y.dongu_siniri; });
      });
      this._h = Object.keys(this.birimler).map(function (k) { return self.birimler[k]; }).filter(function (b) { return b.rol === "H"; })[0];
      this._y = Object.keys(this.birimler).map(function (k) { return self.birimler[k]; }).filter(function (b) { return b.rol === "Y"; })[0];
    }
    _baslangicOrnekleri() {
      const min = this._ayar(this._y).min_s;
      for (let i = 0; i < min; i++) this._sOrnekOlustur(null, false);
    }
    _kimlik(on) { return on + "-" + (++this._sayac).toString(36); }
    // Etkin davranış = başlangıç tanımı + hafızada birime ait öğrenilmiş ayar farkı
    _ayar(b) {
      const id = b.sablon || b.id;
      const ogr = this.hafiza.veri && this.hafiza.veri.birimler[id];
      return Object.assign({}, this.tanimlar[id].ayarlar, (ogr && ogr.ayar_farki) || {});
    }
    _temsil() { return (this.oturum && this.oturum.kimlik && this.oturum.kimlik.temsil_surumu) || "1"; }
    _kayit(tur, veri) {
      const g = this._gunluk[tur];
      g.push(Object.assign({ zaman: this._saat() }, veri));
      if (g.length > this.ayar.kayit_uzunlugu) g.shift();
      if (typeof this.izle === "function") { try { this.izle({ tur: tur, veri: veri }); } catch (e) { /* izleyici hatası sistemi durdurmaz */ } }
    }
    _hata(tur, mesaj, ayrinti) { this._kayit("hata", { tur: tur, mesaj: mesaj, ayrinti: ayrinti || {} }); }
    // Ham içerik mesajlara kopyalanmaz; bir kez saklanır, mesajlarda başvurusu taşınır.
    _icerikSakla(ham, sinir) {
      const id = this._kimlik("ref");
      if (JSON.stringify(ham).length > sinir) this._hata("paket", "ham içerik büyük; yalnızca başvurusu taşınıyor", { ref: id });
      this._icerikler[id] = ham;
      const anahtarlar = Object.keys(this._icerikler);
      if (anahtarlar.length > 200) delete this._icerikler[anahtarlar[0]];
      return "yerel:" + id;
    }
    icerikGetir(ref) { return this._icerikler[String(ref).replace(/^yerel:/, "")]; }

    // ---- Mesaj yolu ----
    _mesaj(alanlar) {
      return Object.assign({ v: MESAJ_SURUM, id: this._kimlik("m"), tur: "ic", olay: null, kaynak: "sistem", hedef: null,
        gorev_id: null, karar_id: null, tur_id: null, olusma: this._saat(), alinma: this._saat(), sira: this._sayac,
        icerik: null, icerik_ref: null, guven: null, koken: [], iliskili: [], derinlik: 0, parti_id: null, oturum_id: null }, alanlar);
    }
    _yayinla(kaynakBirim, kanal, olay, icerik, ustMesaj, ek) {
      ek = ek || {};
      const kaynakId = kaynakBirim ? (kaynakBirim.sablon || kaynakBirim.id) : "sistem";
      const derinlik = (ustMesaj ? ustMesaj.derinlik : 0) + 1;
      if (derinlik > this.ayar.max_derinlik) { this._hata("calisma", "mesaj zinciri derinlik sınırını aştı", { kanal: kanal }); return 0; }
      const sinir = this.donguSinir[kaynakId + ">" + kanal];
      if (sinir !== undefined) {
        const anahtar = kanal + "|" + (ek.tur_id || (ustMesaj && ustMesaj.tur_id) || "");
        this._donguSayac[anahtar] = (this._donguSayac[anahtar] || 0) + 1;
        if (this._donguSayac[anahtar] > sinir) { this._hata("calisma", "kanal döngü sınırı aşıldı", { kanal: kanal, sinir: sinir }); return 0; }
      }
      const aboneler = this.kanallar[kanal] || [];
      const self = this;
      let teslim = 0;
      aboneler.forEach(function (aid) {
        let hedef = aid;
        if (self.tanimlar[aid].rol === "S") {
          if (!ek.hedef_birim || !self.birimler[ek.hedef_birim] || self.birimler[ek.hedef_birim].sablon !== aid) return;
          hedef = ek.hedef_birim;
        }
        if (self._kuyrugaEkle(hedef, self._mesaj({
          olay: olay, kaynak: kaynakId, hedef: kanal, icerik: icerik, derinlik: derinlik,
          gorev_id: ek.gorev_id || (ustMesaj && ustMesaj.gorev_id) || null,
          karar_id: ek.karar_id || (ustMesaj && ustMesaj.karar_id) || null,
          tur_id: ek.tur_id || (ustMesaj && ustMesaj.tur_id) || null,
          parti_id: ustMesaj ? ustMesaj.parti_id : null, oturum_id: ustMesaj ? ustMesaj.oturum_id : null,
          koken: ustMesaj ? [ustMesaj.id] : []
        }))) teslim++;
      });
      return teslim;
    }
    _kuyrugaEkle(birimId, mesaj) {
      const b = this.birimler[birimId];
      if (!b) return false;
      const sinir = this._ayar(b).kuyruk_siniri || this.ayar.varsayilan_kuyruk;
      if (b.bekleyen >= sinir) { this.istat.kuyruk_reddi++; this._hata("kuyruk", "kuyruk dolu", { birim: birimId, sinir: sinir }); return false; }
      b.bekleyen++;
      this._kuyruk.push({ birimId: birimId, mesaj: mesaj });
      return true;
    }
    _partideKalan(birimId, partiId) {
      if (!partiId) return 0;
      return this._kuyruk.filter(function (q) { return q.birimId === birimId && q.mesaj.parti_id === partiId; }).length;
    }
    isle() {
      if (this._isliyor) return;
      this._isliyor = true;
      let adim = 0;
      try {
        while (this._kuyruk.length) {
          if (++adim > this.ayar.tur_butcesi) { this._hata("calisma", "işlem bütçesi doldu; kalan mesajlar sonraki isle() çağrısında işlenecek", { kalan: this._kuyruk.length }); break; }
          const q = this._kuyruk.shift();
          const b = this.birimler[q.birimId];
          if (!b) continue;
          b.bekleyen--;
          this._birimCalistir(b, q.mesaj);
        }
      } finally { this._isliyor = false; }
      this._ogrenmeyiTekrarDene();
      this.zamanAsimiKontrol();
    }
    _birimCalistir(b, mesaj) {
      const akis = b.tanim.akis[mesaj.olay];
      if (!akis) { this._hata("calisma", "birimde akış yok", { birim: b.id, olay: mesaj.olay }); return; }
      const c = { sistem: this, birim: b, mesaj: mesaj, baglam: { mesaj: mesaj, ayar: this._ayar(b) }, dur: false };
      b.durum = "calisiyor";
      try {
        if (b.rol === "H") this._hafizaAkisi(c, akis);
        else yurut(akis, c, 0);
      } catch (e) {
        const tur = e instanceof TylHata ? e.tur : "calisma";
        if (tur === "paket") this.istat.reddedilen_paket++;
        this._hata(tur, e.message, { birim: b.id, olay: mesaj.olay });
        if (b.rol === "S" && mesaj.gorev_id && this.gorevler[mesaj.gorev_id]) {
          const g = this.gorevler[mesaj.gorev_id]; g.durum = "hata"; g.hata = e.message; this._gorevBitti(g);
        }
      } finally {
        b.durum = "bos";
        if (b.rol === "S") b.gorev = null;
      }
    }

    // ---- Hafıza: H'nin akışları denetimli işlem içinde çalışır ----
    _hafizaAkisi(c, akis) {
      const self = this;
      if (c.mesaj.olay === "sorgu") throw new TylHata("calisma", "sorgu akışı kuyruktan çağrılmaz; _hafizaSor kullanılır");
      if (c.mesaj.olay === "ogren") {
        const kid = c.mesaj.karar_id;
        if (this.hafiza.veri.islenen_kararlar[kid]) { this.istat.tekrar_ogrenme_engellendi++; return; }
        try {
          this.hafiza.islem(function (veri) {
            c.baglam.veri = veri;
            yurut(akis, c, 0);
            veri.islenen_kararlar[kid] = self._saat();
          });
          const k = this.kararlar[kid];
          if (k) k.ogrenildi = true;
          this.istat.ogrenilen_sonuc++;
        } catch (e) {
          if (e instanceof TylHata && e.tur === "kayit") {
            this._hata("kayit", e.message + " — öğrenme daha sonra yeniden denenecek", { karar_id: kid });
            this._bekleyenOgrenme.push(c.mesaj);
            return;
          }
          throw e;
        }
        return;
      }
      try {
        this.hafiza.islem(function (veri) { c.baglam.veri = veri; yurut(akis, c, 0); });
      } catch (e) {
        if (e instanceof TylHata && e.tur === "kayit") { this._hata("kayit", e.message, { olay: c.mesaj.olay }); return; }
        throw e;
      }
    }
    _ogrenmeyiTekrarDene() {
      if (!this._bekleyenOgrenme.length || this._tekrarDeniyor) return;
      this._tekrarDeniyor = true;
      const l = this._bekleyenOgrenme; this._bekleyenOgrenme = [];
      const self = this;
      try { l.forEach(function (m) { self._birimCalistir(self._h, m); }); }
      finally { this._tekrarDeniyor = false; }
    }
    // S'nin hafıza sorusu: H'nin "sorgu" akışı (okuma) senkron çalışır
    _hafizaSor(sorgu) {
      const h = this._h;
      const c = { sistem: this, birim: h, mesaj: this._mesaj({ olay: "sorgu" }), dur: false,
                  baglam: { sorgu: sorgu, ayar: this._ayar(h), veri: this.hafiza.veri } };
      yurut(h.tanim.akis.sorgu, c, 0);
      return {
        kayitlar: (c.baglam.secilen || []).map(function (a) { return { id: a.id, tip: a.tip, puan: a.puan, kayit: a.kayit }; }),
        celiskiler: c.baglam.celiskiler || [], bilgi_eksik: !!c.baglam.bilgi_eksik
      };
    }

    // ---- S örnekleri (şablon: .tyl tanımı; örnek: o şablondan çalışan görev nesnesi) ----
    _sOrnekleri() {
      const b = this.birimler;
      return Object.keys(b).map(function (k) { return b[k]; }).filter(function (x) { return x.rol === "S" && x.durum !== "kapali"; });
    }
    _sOrnekOlustur(sablonId, gecici) {
      const self = this;
      const sablon = sablonId || Object.keys(this.tanimlar).filter(function (id) { return self.tanimlar[id].rol === "S"; })[0];
      const id = sablon + "#" + (++this._sayac).toString(36);
      this.birimler[id] = { id: id, rol: "S", tanim: this.tanimlar[sablon], sablon: sablon, yerel: {}, bekleyen: 0,
                            durum: "bos", gecici: !!gecici, gorev: null, islenen: 0, olusma: this._saat() };
      this.istat.s_olusturulan++;
      return this.birimler[id];
    }
    _sOrnekKapat(id) {
      // Örnek kapansa da deneyimler kaybolmaz: hepsi H'de tutulur, örnek yalnızca çalışma nesnesidir.
      delete this.birimler[id];
      this.istat.s_kapatilan++;
    }
    _sOrnekSec(yetenek) {
      const self = this;
      const l = this._sOrnekleri().filter(function (o) {
        const y = self.tanimlar[o.sablon].yetenekler || ["genel"];
        return y.indexOf(yetenek) >= 0;
      });
      l.sort(function (a, b) { return (a.bekleyen - b.bekleyen) || (a.islenen - b.islenen); });
      if (l[0]) l[0].islenen++;
      return l[0] || null;
    }

    // ---- Değerlendirme turları ----
    _turBaslat(t) {
      const self = this;
      const eski = this._y.yerel.aktif_tur && this.turlar[this._y.yerel.aktif_tur];
      if (eski && eski.durum === "acik") eski.durum = "eskidi";                // yeni durum eski turu geçersiz kılar
      const tur = { id: this._kimlik("t"), karar_id: this._kimlik("k"), hedef: t.hedef, durum_bilgisi: t.durum,
                    yeniden_sayisi: t.yeniden_sayisi, ertelenen_var: t.ertelenen_var, gorev_ids: [], oneriler: [],
                    bekleyen: 0, durum: "acik", baslama: this._saat() };
      t.yeni.concat(t.devam).forEach(function (g) {
        const gid = self._kimlik("g");
        const gorev = Object.assign({}, g, { id: gid, tur_id: tur.id, durum: g.onbellek_oneri ? "onbellek" : "atanacak" });
        delete gorev.onbellek_oneri;
        self.gorevler[gid] = gorev;
        tur.gorev_ids.push(gid);
        if (g.onbellek_oneri) tur.oneriler.push(Object.assign(kopya(g.onbellek_oneri), { gorev_id: gid, onbellekten: true }));
        else tur.bekleyen++;
      });
      this.turlar[tur.id] = tur;
      this._y.yerel.aktif_tur = tur.id;
      if (tur.bekleyen === 0) this._turTamamla(tur);
      return tur;
    }
    _oneriAl(oneri) {
      const g = this.gorevler[oneri.gorev_id];
      if (!g) return;
      const tur = this.turlar[g.tur_id];
      g.durum = "tamam";
      g.oneri_id = oneri.id;
      this._y.yerel.onbellek = this._y.yerel.onbellek || {};
      this._y.yerel.onbellek[g.imza] = { oneri: kopya(oneri), hafiza_surum: oneri.hafiza_surum };
      if (!tur || tur.durum !== "acik") return;                               // eskimiş turun önerisi karara girmez
      tur.oneriler.push(oneri);
      tur.bekleyen--;
      if (tur.bekleyen === 0) this._turTamamla(tur);
    }
    _gorevBitti(g) {
      const tur = this.turlar[g.tur_id];
      if (!tur || tur.durum !== "acik") return;
      tur.bekleyen--;
      if (tur.bekleyen === 0) this._turTamamla(tur);
    }
    _turTamamla(tur) {
      tur.durum = "degerlendiriliyor";
      this._yayinla(null, "n.degerlendir", "degerlendir", { tur_id: tur.id }, null, { tur_id: tur.id, karar_id: tur.karar_id });
    }

    // ---- Son karar ve uygulama bağlantısı ----
    _kararKaydi(tur, aday, tip, gerekce) {
      const g = aday ? this.gorevler[aday.gorev_id] : null;
      const k = {
        id: tur.karar_id, tur_id: tur.id, tip: tip, gerekce: gerekce, zaman: this._saat(), durum: "olusturuldu",
        hedef: tur.hedef ? tur.hedef.ad : null, temsil: this._temsil(),
        durum_anahtari: tur.durum_bilgisi ? tur.durum_bilgisi.durum_anahtari : null,
        ozellikler: tur.durum_bilgisi ? kopya(tur.durum_bilgisi.ozellikler) : null,
        secenek: aday ? kopya(aday.secenek) : null, secenek_anahtari: aday ? secenekAnahtari(aday.secenek) : null,
        gorev_id: aday ? aday.gorev_id : null, s_ornek: aday ? aday.s_ornekleri[0] : null, s_sablon: aday ? aday.s_sablon : null,
        oneri_id: aday ? aday.oneri_ids[0] : null, tahmin: aday ? { beklenen: aday.beklenen, belirsizlik: aday.belirsizlik, risk: aday.risk } : null,
        dayanak_ids: aday ? aday.kaynak_ids : [], oturum_id: null, sonuc: null, ogrenildi: false
      };
      if (g) g.secildi = true;
      this.kararlar[k.id] = k;
      return k;
    }
    _kararUygula(tur, aday, gerekce) {
      if (tur.durum === "eskidi") return;
      tur.durum = "karar_verildi";
      const k = this._kararKaydi(tur, aday, "uygula", gerekce);
      const komut = { eylem: aday.secenek.eylem, parametreler: kopya(aday.secenek.parametreler || {}), secenek_id: aday.secenek.id };
      if (!this.oturum) {
        k.durum = "baglanti_bekliyor";
        this._komutKuyrugu.push({ karar_id: k.id, oturum_id: null });                 // yeni bağlantıya gönderilmeyecek
        return;
      }
      this._komutIlet(k, komut);
    }
    _komutIlet(k, komut) {
      const meta = { karar_id: k.id, gorev_id: k.gorev_id, oturum_id: this.oturum.id, mesaj_surum: MESAJ_SURUM, zaman: this._saat() };
      k.oturum_id = this.oturum.id;
      try {
        this.oturum.kablo.emirVer(komut, meta);
        k.durum = "gonderildi";
        k.gonderim = this._saat();
        this.istat.gonderilen_komut++;
        this._kayit("gonderilen", { karar_id: k.id, komut: komut, meta: meta });
      } catch (e) {
        k.durum = "gonderilemedi";
        this._hata("baglanti", "komut uygulamaya iletilemedi: " + e.message, { karar_id: k.id });
      }
    }
    _bilgiIste(tur, eksik, gerekce) {
      tur.durum = "bilgi_istendi";
      const k = this._kararKaydi(tur, null, "bilgi_iste", gerekce);
      k.durum = "bilgi_istendi";
      const istek = { eksik: Array.from(new Set(eksik)), gerekce: gerekce };
      if (this.oturum && typeof this.oturum.kablo.bilgiIste === "function") {
        try { this.oturum.kablo.bilgiIste(istek, { karar_id: k.id, oturum_id: this.oturum.id }); }
        catch (e) { this._hata("baglanti", "bilgi isteği iletilemedi: " + e.message); }
      }
      this._kayit("gonderilen", { karar_id: k.id, bilgi_istegi: istek });
    }
    _bekle(tur, gerekce) {
      tur.durum = "bekleniyor";
      const k = this._kararKaydi(tur, null, "bekle", gerekce);
      k.durum = "bekleniyor";
    }

    // ---- Sonuç eşleştirme: yalnızca doğru karar + doğru oturum kabul edilir ----
    _sonucEslestir(b) {
      const k = this.kararlar[b.karar_id];
      const red = function (self, sebep) { self.istat.reddedilen_sonuc++; self._hata("uygulama", "sonuç reddedildi: " + sebep, { karar_id: b.karar_id, sinif: b.sinif }); };
      if (!k || k.tip !== "uygula") return red(this, "bilinmeyen karar kimliği");
      if (!this.oturum || k.oturum_id !== this.oturum.id || (b.oturum_id && b.oturum_id !== k.oturum_id)) return red(this, "oturum uyuşmuyor");
      if (k.sonuc) { this.istat.tekrar_sonuc++; return; }                             // tekrarlı sonuç ikinci kez işlenmez
      if (b.sinif === "alindi" || b.sinif === "calisiyor") {
        if (k.durum !== "zaman_asimi" || b.sinif === "calisiyor") k.durum = b.sinif;
        return;
      }
      const s = b.veri;
      k.sonuc = { durum: s.durum, katki: sayiMi(s.katki) ? s.katki : null, istenmeyen: typeof s.istenmeyen === "boolean" ? s.istenmeyen : null,
                  hata: s.hata || null, zaman: this._saat(), isaretler: b.isaretler };
      k.durum = s.durum;
      if (s.durum === "bilinmiyor") this.istat.bilinmeyen_sonuc++;
      if (s.durum === "basarisiz" && s.hata) this._hata("uygulama", "uygulama işlemi başaramadı: " + s.hata, { karar_id: k.id });
      this._kayit("sonuc", { karar_id: k.id, sonuc: k.sonuc });
      this._yayinla(null, "h.ogren", "ogren", { karar: kopya(k), sonuc: kopya(k.sonuc) }, null, { karar_id: k.id });
    }
    // Zaman aşımı işlemin gerçekleşmediği anlamına gelmez: sonuç sonradan gelirse yine kabul edilir
    zamanAsimiKontrol() {
      const simdi = this._saat(), self = this;
      Object.keys(this.kararlar).forEach(function (id) {
        const k = self.kararlar[id];
        if (["gonderildi", "alindi", "calisiyor"].indexOf(k.durum) >= 0 && simdi - k.gonderim > self.ayar.sonuc_zaman_asimi_ms) {
          k.durum = "zaman_asimi"; self.istat.zaman_asimi++;
        }
      });
    }

    // ---- Uygulama bağlantısı (ortak arayüz) ----
    bagla(kablo) {
      if (!kablo || typeof kablo.kimlik !== "function" || typeof kablo.baglan !== "function" || typeof kablo.emirVer !== "function")
        throw new TylHata("baglanti", "kablo şu yöntemleri sağlamalı: kimlik(), baglan(cb), emirVer(eylem, meta)");
      if (this.oturum) this.ayir();
      const self = this;
      // Bağlantı yokken oluşan komutlar yeni bağlantıya GÖNDERİLMEZ
      this._komutKuyrugu.forEach(function (q) { const k = self.kararlar[q.karar_id]; if (k) k.durum = "iptal_baglanti_yoktu"; self.istat.iptal_komut++; });
      this._komutKuyrugu = [];
      const oturum = { id: this._kimlik("oturum"), kablo: kablo, kimlik: kablo.kimlik() || {} };
      this.oturum = oturum;
      kablo.baglan(function (paketler) {
        if (!self.oturum || self.oturum.id !== oturum.id) { self.istat.eski_oturum_paketi++; return; }
        self.uyar(paketler, oturum.id);
      });
      this._kayit("hafiza", { baglandi: oturum.id, uygulama: oturum.kimlik });
      return oturum.id;
    }
    ayir() {
      if (!this.oturum) return;
      const self = this;
      Object.keys(this.kararlar).forEach(function (id) {
        const k = self.kararlar[id];
        if (k.oturum_id === self.oturum.id && ["gonderildi", "alindi", "calisiyor", "zaman_asimi"].indexOf(k.durum) >= 0) k.durum = "baglanti_kesildi";
      });
      Object.keys(this.turlar).forEach(function (id) { if (self.turlar[id].durum === "acik") self.turlar[id].durum = "eskidi"; });
      this._komutKuyrugu = [];
      this.oturum = null;
    }
    uyar(paketler, oturumId) {
      const liste = Array.isArray(paketler) ? paketler : [paketler];
      const parti = this._kimlik("p");
      const self = this;
      liste.forEach(function (pk) {
        self.istat.alinan_paket++;
        self._kuyrugaEkle(self.kanallar["uygulama.giris"][0], self._mesaj({
          olay: "paket", kaynak: "uygulama", hedef: "uygulama.giris", icerik: pk, parti_id: parti,
          oturum_id: oturumId || (self.oturum && self.oturum.id) || null
        }));
      });
      this.isle();
    }
    sifirla() {
      const izle = this.izle, oturum = this.oturum;
      this.hafiza.veri = this.hafiza.baslangic ? kopya(this.hafiza.baslangic) : bosHafiza(this._saat());
      try { this.hafiza.surucu.yaz(JSON.stringify(this.hafiza.veri)); } catch (e) { this._hata("kayit", "sıfırlama kaydedilemedi: " + e.message); }
      this._kur();
      this.izle = izle;
      this._baslangicOrnekleri();
      if (oturum) this.bagla(oturum.kablo);
    }

    // ---- Dışa / içe aktarma ----
    hafizaDisaAktar() { return JSON.stringify(this.hafiza.veri, null, 1); }
    hafizaIceAktar(metin) {
      const v = JSON.parse(metin);
      hafizaDogrula(v);
      this.hafiza.veri = v;
      this.hafiza.surucu.yaz(JSON.stringify(v));
    }
    // Başlangıç tanımı + öğrenilmiş durum = etkin davranış
    davranisDisaAktar(id) {
      const t = this.tanimlar[id];
      if (!t) throw new TylHata("tanim", "böyle bir birim yok: " + id);
      return { tanim: kopya(t), ogrenilmis: kopya(this.hafiza.veri.birimler[id] || null), etkin_ayarlar: this._ayar({ id: id }) };
    }

    // ---- İzleme ----
    rapor() {
      const self = this;
      const orn = this._sOrnekleri();
      const acik = Object.keys(this.kararlar).map(function (k) { return self.kararlar[k]; });
      return {
        not: "Puanlar ve 'beklenen' değerleri kalibre edilmiş doğruluk olasılığı değildir; geçmiş sonuçların ağırlıklı özetidir.",
        g_alinan: this._gunluk.g.slice(-10),
        y_atamalar: this._gunluk.y.slice(-10),
        s_ornek_sayisi: orn.length,
        s_ornekleri: orn.map(function (o) { return { id: o.id, sablon: o.sablon, durum: o.durum, gorev: o.gorev, bekleyen: o.bekleyen, gecici: o.gecici, islenen: o.islenen }; }),
        s_tahminleri: this._gunluk.s.slice(-10),
        n_kararlari: this._gunluk.n.slice(-10),
        gonderilen: this._gunluk.gonderilen.slice(-10),
        gercek_sonuclar: this._gunluk.sonuc.slice(-10),
        degisen_ogrenilmis_degerler: this._gunluk.ogrenme.slice(-10),
        kapasite_degisimleri: this._gunluk.kapasite.slice(-10),
        reddedilen_sonuc: this.istat.reddedilen_sonuc,
        bilinmeyen_sonuc: this.istat.bilinmeyen_sonuc,
        bekleyen_sonuc: acik.filter(function (k) { return ["gonderildi", "alindi", "calisiyor", "zaman_asimi"].indexOf(k.durum) >= 0; }).length,
        hafiza: { bayt: this.hafiza.boyut(), deneyim: this.hafiza.veri.deneyimler.length, gozlem: this.hafiza.veri.gozlemler.length,
                  hatirlama: this.hafiza.veri.hatirlamalar.length, surum: this.hafiza.veri.surum, surucu: this.hafiza.surucu.ad,
                  bekleyen_ogrenme: this._bekleyenOgrenme.length },
        kuyruk: { bekleyen: this._kuyruk.length, birimler: Object.keys(this.birimler).map(function (id) { return { id: id, bekleyen: self.birimler[id].bekleyen, sinir: self._ayar(self.birimler[id]).kuyruk_siniri || self.ayar.varsayilan_kuyruk }; }) },
        hatalar: this._gunluk.hata.slice(-20),
        istatistik: kopya(this.istat)
      };
    }
  }

  // ------------------------------------------------------------------
  // DIŞ ARAYÜZ
  // ------------------------------------------------------------------
  function olustur(sec) {
    const tanimlar = (sec.tanimlar || []).map(function (t, i) {
      const k = kopya(t);
      Object.defineProperty(k, "__dosya", { value: t.__dosya || (t.id ? t.id + ".tyl" : "tanim[" + i + "]"), enumerable: false });
      return k;
    });
    const hatalar = dogrula(tanimlar);
    if (hatalar.length) throw new TylHata("tanim", "Tanım doğrulaması başarısız:\n- " + hatalar.join("\n- "), { hatalar: hatalar });
    let depo = sec.depo;
    if (depo === "tarayici") depo = tarayiciSurucu(sec.depo_anahtari || "ortak.hfz");
    if (typeof depo === "string" && depo.indexOf("dosya:") === 0) depo = dosyaSurucu(depo.slice(6));
    return new Sistem(tanimlar, { saat: sec.saat, ayar: sec.ayar, depo: depo, hafiza: sec.hafiza || null });
  }
  // Tanım ve hafıza dosyalarını okur, doğrular ve sistemi kurar.
  // Tarayıcı: fetch ile; Node.js: dosya yoluyla.
  function yukle(sec) {
    function oku(yol) {
      if (typeof fetch === "function" && typeof window !== "undefined") {
        return fetch(yol).then(function (r) {
          if (!r.ok) throw new TylHata("tanim", yol + " okunamadı (" + r.status + ")");
          return r.text();
        });
      }
      return Promise.resolve(require("fs").readFileSync(yol, "utf8"));
    }
    function coz(yol, metin) {
      try { const o = JSON.parse(metin); Object.defineProperty(o, "__dosya", { value: yol, enumerable: false }); return o; }
      catch (e) { throw new TylHata("tanim", yol + ": JSON hatası (" + e.message + ")"); }
    }
    const yollar = sec.tanimlar || [];
    return Promise.all(yollar.map(function (y) { return oku(y).then(function (m) { return coz(y, m); }); }))
      .then(function (tanimlar) {
        const hfz = sec.hafiza ? oku(sec.hafiza).then(function (m) { return coz(sec.hafiza, m); }) : Promise.resolve(null);
        return hfz.then(function (h) { return olustur(Object.assign({}, sec, { tanimlar: tanimlar, hafiza: h })); });
      });
  }

  const TylNoron = {
    TANIM_SURUM: TANIM_SURUM, MESAJ_SURUM: MESAJ_SURUM, HFZ_SURUM: HFZ_SURUM, SURUM: "2.0.0",
    yukle: yukle, olustur: olustur, dogrula: function (t) { return dogrula(t.map(kopya)); },
    islemler: function () { return Object.keys(ISLEMLER).map(function (k) { return { ad: k, roller: ISLEMLER[k].roller, param: ISLEMLER[k].param }; }); },
    surucu: { bellek: bellekSurucu, tarayici: tarayiciSurucu, dosya: dosyaSurucu },
    bosHafiza: bosHafiza, TylHata: TylHata
  };
  if (typeof module !== "undefined" && module.exports) module.exports = TylNoron;
  else kok.TylNoron = TylNoron;
})(typeof globalThis !== "undefined" ? globalThis : this);
