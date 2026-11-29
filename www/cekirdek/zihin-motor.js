// cekirdek/zihin-motor.js — ÇEKİRDEK (gövde): zihni dosyalarından kurar, çalıştırır, sınar ve gelişimini denetler.
// Bu dosya zihnin dışında durur; zihin bunu değiştiremez. Sınav kapısı burada: zihin kendini ancak
// konuşma sınavında hiçbir şeyi bozmadan, en az bir soruyu daha doğru cevaplayarak değiştirebilir.
// Hem uygulamanın işçisinde (zihin-isci.js) hem de bilgisayardaki testlerde (Node) çalışır.
(function (kok) {
  const HAFIZA = { kaliplar: "hafiza/kaliplar.json", bilgiler: "hafiza/bilgiler.json", notlar: "hafiza/notlar.json", itibar: "hafiza/itibar.json",
    sozluk: "hafiza/sozluk.json", durum: "hafiza/durum.json", kisi: "kisi/kullanici.json", metinler: "hafiza/metinler.json" };
  const SINAV = "sinav/sorular.json";
  const DEGISKEN_NORONLAR = ["zaman", "kendim", "seniTaniyorum", "notlar", "halin"];
  const YAZILABILIR = /^(noronlar|araclar|sistem)\/[\w\-.]+(\/[\w\-.]+)?\.js$/;
  const SILINEMEZ = /^(sistem\/|noronlar\/algi\/)/;

  // Kod dosyalarının yüklenme sırası: dil → şablon → araçlar → algı → cevap → beyin → glia
  function sira(yol) {
    if (yol === "sistem/dil.js") return 0; if (yol === "sistem/sablon.js") return 1;
    if (yol.startsWith("araclar/")) return 2; if (yol.startsWith("noronlar/algi/")) return 3;
    if (yol.startsWith("noronlar/")) return 4; if (yol === "sistem/beyin.js") return 5; if (yol === "sistem/glia.js") return 6;
    return 7;
  }
  const kodYollari = dosyalar => Object.keys(dosyalar).filter(y => /\.js$/.test(y)).sort((a, b) => sira(a) - sira(b) || a.localeCompare(b));
  const derlenmis = new Map();
  function derle(kod) {
    let f = derlenmis.get(kod);
    if (!f) { f = new Function("Z", kod); derlenmis.set(kod, f); if (derlenmis.size > 3000) derlenmis.delete(derlenmis.keys().next().value); }
    return f;
  }
  const kopya = v => JSON.parse(JSON.stringify(v));
  function hafizaOku(dosyalar) {
    const H = {};
    for (const k in HAFIZA) { try { H[k] = JSON.parse(dosyalar[HAFIZA[k]] || "null"); } catch (e) { H[k] = null; } }
    H.kaliplar = H.kaliplar || []; H.bilgiler = H.bilgiler || {}; H.notlar = H.notlar || []; H.itibar = H.itibar || {};
    H.sozluk = H.sozluk || {}; H.durum = H.durum || {}; H.kisi = H.kisi || {}; H.metinler = H.metinler || [];
    return H;
  }
  // Araç koruması: çok büyük sayı, çok uzun metin ya da liste bir araca girmez (zincirlenen araçların takılmasını önler)
  const SINIR = { sayi: 100000, metin: 500, liste: 200 };
  function uygun(v) {
    if (typeof v === "number") return Math.abs(v) <= SINIR.sayi;
    if (typeof v === "string") return v.length <= SINIR.metin;
    if (Array.isArray(v)) return v.length <= SINIR.liste && v.every(uygun);
    return true;
  }
  function korumali(f) {
    const g = f.length === 2 ? function (a, b) { return uygun(a) && uygun(b) ? f(a, b) : undefined; }
      : f.length >= 3 ? f : function (a) { return uygun(a) ? f(a) : undefined; };
    return g;
  }
  // Zihni kur: kod dosyalarını sırayla çalıştır
  function zihinKur(dosyalar, H) {
    const Z = { H, araclar: {}, aracBilgi: {}, noronlar: [], hatalar: [], durum: {} };
    Z.arac = function (ad, f, aciklama) { if (typeof f === "function") { Z.araclar[ad] = korumali(f); Z.aracBilgi[ad] = aciklama || ad; } };
    for (const y of kodYollari(dosyalar)) {
      try { derle(dosyalar[y])(Z); }
      catch (e) { if (y.startsWith("sistem/")) throw new Error(y + ": " + e.message); Z.hatalar.push(y + ": " + e.message); }
    }
    if (!Z.beyin || typeof Z.beyin.cevapla !== "function") throw new Error("beyin yok");
    if (!Z.sablon || !Z.dil) throw new Error("şablon ya da dil yok");
    return Z;
  }
  // ---------- Sınav ----------
  // Karşılaştırma: noktalama önemsiz; kelimelerin ilk harfinin büyük/küçük olması önemsiz; geri kalan harfler aynen (MASA ≠ masa)
  function norm(s) { return String(s || "").replace(/[.,!?;:"'’()—\-–]/g, " ").replace(/\s+/g, " ").trim().split(" ").map(w => w.charAt(0).toLocaleLowerCase("tr") + w.slice(1)).join(" "); }
  function uyuyor(cevap, beklenen) {
    const c = norm(cevap), b = norm(beklenen);
    if (!b) return true;
    return c === b || (" " + c + " ").includes(" " + b + " ");
  }
  function soruSina(Z, H0, q, durum) {
    Z.H = kopya(H0); Z.durum = durum || {};
    Z.H.durum.beklenti = null; Z.H.durum.sonKonu = null;   // her soru temiz bir konuşma başlangıcıyla sınanır
    let son = null;
    for (const [mesaj, beklenen] of q.adimlar) {
      son = Z.beyin.cevapla(mesaj, { sinav: true, gizli: q.gizle || null, zaman: "2026-01-01T12:00:00" });
      if (beklenen && !uyuyor(son.cevap, beklenen)) return false;
    }
    if (q.yasak && son && norm(son.cevap) === norm(q.yasak)) return false;
    return true;
  }
  function sinavYap(dosyalar, H0, sorular, durum, bitis) {
    const Z = zihinKur(dosyalar, kopya(H0));
    const gecen = new Set();
    for (const q of sorular) {
      let ok = false; try { ok = soruSina(Z, H0, q, durum); } catch (e) { ok = false; }
      if (ok) gecen.add(q.id);
      if (bitis && Date.now() > bitis + 4000) throw new Error("sınav çok uzun sürdü");
    }
    return { gecen, toplam: sorular.length, Z };
  }
  function rastgele(tohum) {
    let a = tohum >>> 0 || 1;
    const r = () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    r.sec = l => l && l.length ? l[Math.floor(r() * l.length)] : undefined;
    r.karistir = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    return r;
  }

  // ---------- MOTOR: yaşayan zihin ----------
  function Motor() {
    let D = {}, Z = null, H = null, sorular = [], son = {}, taban = null, tabanSurum = -1, surum = 0;
    let ist = {}, adim = 0, rnd = rastgele(Date.now() % 100000);
    const kodlar = () => { const o = {}; for (const y in D) if (/\.js$/.test(y)) o[y] = D[y]; return o; };
    function durumNesnesi() { return { sinav: taban ? { gecen: taban.gecen.size, toplam: taban.toplam } : null }; }
    function hafizaYazilari() {
      const w = {};
      for (const k in HAFIZA) { const s = JSON.stringify(H[k]); if (s !== son[k]) { son[k] = s; D[HAFIZA[k]] = s; w[HAFIZA[k]] = s; } }
      return w;
    }
    function tabanSinav() {
      if (taban && tabanSurum === surum) return taban;
      taban = sinavYap(kodlar(), H, sorular); tabanSurum = surum;
      if (Z) Z.durum = durumNesnesi();
      return taban;
    }
    function yukle(dosyalar, istatistik) {
      // Önce yeni zihni ayrı kur; kurulamazsa eski zihin olduğu gibi kalır
      const D2 = Object.assign({}, dosyalar), H2 = hafizaOku(D2);
      const kodlar2 = {}; for (const y in D2) if (/\.js$/.test(y)) kodlar2[y] = D2[y];
      const Z2 = zihinKur(kodlar2, H2);
      D = D2; H = H2; Z = Z2; ist = istatistik || {};
      son = {}; for (const k in HAFIZA) son[k] = JSON.stringify(H[k]);
      try { sorular = JSON.parse(D[SINAV] || "[]"); } catch (e) { sorular = []; }
      surum++;
      const t = tabanSinav();
      return { hatalar: Z.hatalar, noronSayisi: Z.noronlar.length, aracSayisi: Object.keys(Z.araclar).length, sinav: { gecen: t.gecen.size, toplam: t.toplam, gecemeyen: sorular.filter(q => !t.gecen.has(q.id)).map(q => q.id) } };
    }
    function hazir() { if (!Z || !H) throw new Error("zihin yüklenmedi"); }
    function cevapla(mesaj, zaman) {
      hazir();
      Z.H = H; Z.durum = durumNesnesi();
      const r = Z.beyin.cevapla(mesaj, { zaman: zaman || new Date().toISOString() });
      surum++;
      return { sonuc: r, yazilar: hafizaYazilari() };
    }
    let idSayac = 0;
    const yeniId = on => { let id; do { id = on + Date.now().toString(36) + (idSayac++).toString(36); } while (sorular.some(q => q.id === id)); return id; };
    function sinavKaydet() { const s = JSON.stringify(sorular, null, 1); D[SINAV] = s; surum++; return s; }
    function geri(g) {
      hazir(); Z.H = H;
      const r = Z.beyin.geri(g) || {};
      const yazilar = hafizaYazilari();
      const ayni = q => q.adimlar.length === 1 && norm(q.adimlar[0][0]) === norm(g.mesaj);
      if (g.tur === "iyi" && !DEGISKEN_NORONLAR.includes(g.noron)) {
        sorular = sorular.filter(q => !(ayni(q) && q.kaynak !== "temel" && q.kaynak !== "hedef"));
        sorular.push({ id: yeniId("b"), kaynak: "beğeni", adimlar: [[g.mesaj, g.cevap]] });
      }
      if (g.tur === "kotu") sorular.push({ id: yeniId("y"), kaynak: "beğenmeme", adimlar: [[g.mesaj, null]], yasak: g.cevap });
      if (g.tur === "duzelt") {
        sorular = sorular.filter(q => !(ayni(q) && (q.kaynak === "beğeni" || q.kaynak === "düzeltme" || (q.yasak && norm(q.yasak) === norm(g.dogru)))));
        sorular.push({ id: yeniId("d"), kaynak: "düzeltme", adimlar: [[g.mesaj, g.dogru]], gizle: r.kalip || null });
      }
      // sınav büyüdükçe en eski beğeni soruları çıkar
      while (sorular.length > 400) { const i = sorular.findIndex(q => q.kaynak === "beğeni"); if (i < 0) break; sorular.splice(i, 1); }
      yazilar[SINAV] = sinavKaydet();
      return { sonuc: r, yazilar };
    }
    // ---------- EVRİM: glia bir değişiklik önerir, kapı sınar ----------
    function evrimAdim(butceMs) {
      hazir(); adim++;
      const bitis = Date.now() + (butceMs || 300);
      const t = tabanSinav();
      const kalan = sorular.filter(q => !t.gecen.has(q.id));
      const o = {
        kalanSorular: kalan, cozulenSorular: sorular.filter(q => t.gecen.has(q.id)), dosyalar: kodlar(), rnd, bitis, adim, istatistik: ist,
        sayac() { let n; do { n = (H.durum.evrimSayac = (H.durum.evrimSayac || 0) + 1); } while (D["noronlar/cevap/e" + n + ".js"] || D["araclar/kesif" + n + ".js"]); return n; }
      };
      Z.H = H;
      let p;
      try { p = Z.glia.oner(o); } catch (e) { return { sonuc: { kabul: false, baslik: "Glia hata verdi: " + e.message }, yazilar: hafizaYazilari(), istatistik: ist }; }
      const yontem = (p && p.yontem) || "?";
      const s = (p && p.bekle) ? { deneme: 0, kabul: 0 } : (ist[yontem] = ist[yontem] || { deneme: 0, kabul: 0 });
      s.deneme++;
      const yazHafiza = hafizaYazilari();
      // ÖDEV: zihin kendine alıştırma sorusu ekleyebilir. Yalnızca ŞU AN ÇÖZEMEDİĞİ sorular kabul edilir
      // (kolay soru ekleyip sınavı şişiremez); en çok 30 açık ödev; ödevler senin sorularını asla silmez.
      if (p && Array.isArray(p.odevler) && p.odevler.length) {
        const acik = sorular.filter(q => q.kaynak === "ödev" && !t.gecen.has(q.id)).length;
        const eklenen = [];
        for (const od of p.odevler.slice(0, 5)) {
          if (acik + eklenen.length >= 30) break;
          if (!od || !Array.isArray(od.adimlar) || od.adimlar.length !== 1 || typeof od.adimlar[0][0] !== "string" || typeof od.adimlar[0][1] !== "string" || !od.adimlar[0][1].trim()) continue;
          if (sorular.some(q => norm(q.adimlar[0][0]) === norm(od.adimlar[0][0]))) continue;
          let gecer = false; try { gecer = soruSina(Z, H, { id: "x", adimlar: od.adimlar }, durumNesnesi()); } catch (e) {}
          if (gecer) continue;
          eklenen.push({ id: yeniId("o"), kaynak: "ödev", kaynakAciklama: String(od.kaynak || "").slice(0, 80), adimlar: [[od.adimlar[0][0].slice(0, 200), od.adimlar[0][1].slice(0, 300)]] });
        }
        Z.H = H;
        if (!eklenen.length) return { sonuc: { kabul: false, yontem, baslik: "Kendine ödev arıyor" }, yazilar: yazHafiza, istatistik: ist };
        sorular.push(...eklenen);
        // çözülmüş eski ödevler çok birikirse en eskileri çıkar
        let odev = sorular.filter(q => q.kaynak === "ödev");
        while (odev.length > 80) { const q = odev.find(x => t.gecen.has(x.id)) || odev[0]; sorular.splice(sorular.indexOf(q), 1); odev = sorular.filter(x => x.kaynak === "ödev"); }
        const y = Object.assign({}, yazHafiza); y[SINAV] = sinavKaydet();
        s.kabul++;
        return { sonuc: { kabul: true, yontem, tur: "odev", duzey: "öğrenme", baslik: "Kendine " + eklenen.length + " ödev verdi", ayrinti: eklenen.map(q => "\"" + q.adimlar[0][0] + "\" → \"" + q.adimlar[0][1] + "\"").join(" · "), puanOnce: t.gecen.size, puanSonra: t.gecen.size, toplam: sorular.length, dosyalar: [] }, yazilar: y, istatistik: ist };
      }
      if (!p || p.bos || !p.dosyalar) return { sonuc: { kabul: false, yontem, bekle: !!(p && p.bekle), baslik: (p && p.baslik) || "" }, yazilar: yazHafiza, istatistik: ist };
      // Koruma: yalnızca zihnin kod dosyaları değişebilir; sınav, hafıza ve çekirdek değişemez
      for (const y in p.dosyalar) {
        if (!YAZILABILIR.test(y)) return { sonuc: { kabul: false, yontem, baslik: "Reddedildi: " + y + " değiştirilemez" }, yazilar: yazHafiza, istatistik: ist };
        if (p.dosyalar[y] === null && SILINEMEZ.test(y)) return { sonuc: { kabul: false, yontem, baslik: "Reddedildi: " + y + " silinemez" }, yazilar: yazHafiza, istatistik: ist };
      }
      const yeni = kodlar();
      for (const y in p.dosyalar) { if (p.dosyalar[y] === null) delete yeni[y]; else yeni[y] = p.dosyalar[y]; }
      let c;
      try { c = sinavYap(yeni, H, sorular, durumNesnesi(), bitis); } catch (e) { return { sonuc: { kabul: false, yontem, baslik: p.baslik, sebep: "çalışmadı: " + e.message }, yazilar: yazHafiza, istatistik: ist }; }
      let bozulan = 0; for (const id of t.gecen) if (!c.gecen.has(id)) bozulan++;
      const kazanc = c.gecen.size - t.gecen.size;
      const kabul = bozulan === 0 && (p.bagimsiz || p.sadelesme ? kazanc >= 0 : kazanc > 0) && c.Z.hatalar.length <= Z.hatalar.length;
      const sonuc = { kabul, yontem, tur: p.tur, duzey: p.duzey || (p.tur === "genelle" || p.tur === "tetikBudama" || p.tur === "argumanDegistir" || p.tur === "budama" ? "nöron" : p.tur === "kesif" ? "araç" : p.tur === "gliaOgren" ? "sistem" : ""),
        baslik: p.baslik, ayrinti: p.ayrinti, puanOnce: t.gecen.size, puanSonra: c.gecen.size, toplam: t.toplam, bozulan, cozulen: sorular.filter(q => c.gecen.has(q.id) && !t.gecen.has(q.id)).map(q => q.adimlar[q.adimlar.length - 1][0]) };
      if (!kabul) { sonuc.sebep = bozulan ? bozulan + " sınav sorusunu bozdu" : "sınavda bir şey kazandırmadı"; return { sonuc, yazilar: yazHafiza, istatistik: ist }; }
      // Kabul: zihin değişir
      s.kabul++;
      if (p.istatistikSifirla) ist = {};
      const yazilar = Object.assign({}, yazHafiza);
      for (const y in p.dosyalar) { if (p.dosyalar[y] === null) delete D[y]; else D[y] = p.dosyalar[y]; yazilar[y] = p.dosyalar[y]; }
      Z = zihinKur(kodlar(), H); surum++;
      taban = c; taban.Z = null; tabanSurum = surum; Z.durum = durumNesnesi();
      sonuc.dosyalar = Object.keys(p.dosyalar);
      sonuc.noronSayisi = Z.noronlar.length; sonuc.aracSayisi = Object.keys(Z.araclar).length;
      return { sonuc, yazilar, istatistik: ist };
    }
    // ---------- METİN OKUMA ----------
    function oku(baslik, metin) {
      hazir(); Z.H = H;
      if (!Z.okuma) throw new Error("zihnin okuma yeteneği yok (sistem/okuma.js)");
      const r = Z.okuma.oku(baslik, metin);
      surum++;
      return { sonuc: r, yazilar: hafizaYazilari() };
    }
    // ---------- SENİN ÖDEVLERİN: Sınav'a doğrudan soru ekleme / silme ----------
    // Senin ödevlerin asla otomatik silinmez; zihin onları çözmek için yeni nöron ve araç yazar.
    function odevEkle(liste) {
      hazir(); Z.H = H;
      const eklenen = [], zaten = [], cozuyor = [], hatali = [];
      for (const x of (liste || []).slice(0, 100)) {
        const m = String(x && x.mesaj || "").trim().slice(0, 200), c = String(x && x.cevap || "").trim().slice(0, 300);
        if (!m || !c) { hatali.push(m || c || "?"); continue; }
        if (sorular.some(q => q.adimlar.length === 1 && norm(q.adimlar[0][0]) === norm(m) && q.adimlar[0][1] !== null && norm(q.adimlar[0][1]) === norm(c))) { zaten.push(m); continue; }
        sorular = sorular.filter(q => !(q.adimlar.length === 1 && norm(q.adimlar[0][0]) === norm(m) && (q.kaynak === "beğeni" || q.kaynak === "düzeltme" || q.kaynak === "ödev" || q.kaynak === "senin ödevin")));
        const q = { id: yeniId("k"), kaynak: "senin ödevin", adimlar: [[m, c]] };
        let gecer = false; try { gecer = soruSina(Z, H, q, durumNesnesi()); } catch (e) {}
        Z.H = H;
        sorular.push(q); (gecer ? cozuyor : eklenen).push(m);
      }
      const yazilar = {}; yazilar[SINAV] = sinavKaydet();
      return { sonuc: { eklenen, zaten, cozuyor, hatali }, yazilar };
    }
    function soruSil(id) {
      hazir();
      const q = sorular.find(x => x.id === id);
      if (!q || q.kaynak === "temel") return { sonuc: { ok: false }, yazilar: {} };
      sorular = sorular.filter(x => x.id !== id);
      const yazilar = {}; yazilar[SINAV] = sinavKaydet();
      return { sonuc: { ok: true }, yazilar };
    }
    function metinSil(id) {
      hazir(); H.metinler = (H.metinler || []).filter(m => m.id !== id); surum++;
      return { yazilar: hafizaYazilari() };
    }
    function harita() { hazir(); Z.H = H; return Z.okuma ? Z.okuma.harita() : { dugumler: [], baglar: [] }; }
    // ---------- SENİN EKLEDİKLERİN: önce dene (sınav kapısı), sonra ekle ----------
    const KULLANICI = /^(noronlar\/cevap|noronlar\/algi|araclar|sistem)\/k-[a-z0-9\-]+\.js$/;
    function dene(degisiklik, ornekler) {
      hazir();
      for (const y in degisiklik) if (!KULLANICI.test(y)) throw new Error(y + ": yalnızca senin dosyaların (k-…) eklenip silinebilir");
      const t = tabanSinav(), yeni = kodlar();
      for (const y in degisiklik) { if (degisiklik[y] === null) delete yeni[y]; else yeni[y] = degisiklik[y]; }
      let c;
      try { c = sinavYap(yeni, H, sorular.filter(q => !(q.dosya && degisiklik[q.dosya] === null)), durumNesnesi()); }
      catch (e) { return { ok: false, hatalar: [e.message], bozulan: [], ornekler: [] }; }
      const hatalar = c.Z.hatalar.filter(h => Object.keys(degisiklik).some(y => h.startsWith(y)));
      const bozulan = sorular.filter(q => t.gecen.has(q.id) && !c.gecen.has(q.id) && !(q.dosya && degisiklik[q.dosya] === null)).map(q => q.adimlar[q.adimlar.length - 1][0]);
      const sonuc = (ornekler || []).filter(x => x && x.mesaj).map(x => {
        c.Z.H = kopya(H); c.Z.H.durum.beklenti = null; c.Z.durum = durumNesnesi();
        let r; try { r = c.Z.beyin.cevapla(x.mesaj, { sinav: true }); } catch (e) { r = { cevap: "hata: " + e.message }; }
        return { mesaj: x.mesaj, beklenen: x.beklenen || "", cevap: r.cevap, noron: r.noron, gecti: x.beklenen ? uyuyor(r.cevap, x.beklenen) : !r.anlamadi };
      });
      return { ok: !hatalar.length && !bozulan.length && sonuc.every(x => x.gecti), hatalar, bozulan, ornekler: sonuc, gecen: c.gecen.size, toplam: c.toplam };
    }
    function ekle(degisiklik, ornekler, zorla) {
      const r = dene(degisiklik, ornekler);
      if (!r.ok && !zorla) return { sonuc: r, yazilar: {} };
      if (r.hatalar.length) return { sonuc: r, yazilar: {} };
      const yazilar = {};
      for (const y in degisiklik) { if (degisiklik[y] === null) delete D[y]; else D[y] = degisiklik[y]; yazilar[y] = degisiklik[y]; }
      sorular = sorular.filter(q => !(q.dosya && degisiklik[q.dosya] === null));
      const dosya = Object.keys(degisiklik).find(y => degisiklik[y] !== null);
      for (const x of ornekler || []) if (x && x.mesaj && x.beklenen && dosya) sorular.push({ id: yeniId("s"), kaynak: "senin", dosya, adimlar: [[x.mesaj, x.beklenen]] });
      yazilar[SINAV] = sinavKaydet();
      Z = zihinKur(kodlar(), H); surum++; tabanSinav();
      r.noronSayisi = Z.noronlar.length; r.aracSayisi = Object.keys(Z.araclar).length; r.sinav = durumNesnesi().sinav; r.eklendi = true;
      return { sonuc: r, yazilar };
    }
    function saglik() {
      hazir(); const H0 = kopya(H), Zs = zihinKur(kodlar(), H0);
      const r = Zs.beyin.cevapla("merhaba", { sinav: true });
      if (!r || typeof r.cevap !== "string" || !r.cevap) throw new Error("zihin cevap vermiyor");
      return { ok: true, cevap: r.cevap, sinav: durumNesnesi().sinav };
    }
    function bilgi() {
      hazir(); const t = tabanSinav();
      return {
        noronlar: Z.noronlar.map(n => ({ ad: n.ad, tur: n.tur, aciklama: n.aciklama || "", evrim: !!n.evrim, itibar: Math.round(Z.sablon.itibar(n.ad) * 100) / 100, tetik: n.tetik, arac: n.arac, arguman: n.arguman, ornek: n.ornek })),
        araclar: Object.keys(Z.araclar).map(a => ({ ad: a, aciklama: Z.aracBilgi[a] })),
        sinav: { gecen: t.gecen.size, toplam: t.toplam, sorular: sorular.map(q => ({ id: q.id, kaynak: q.kaynak, mesaj: q.adimlar[q.adimlar.length - 1][0], beklenen: q.adimlar[q.adimlar.length - 1][1], yasak: q.yasak || null, gecti: t.gecen.has(q.id) })) },
        hatalar: Z.hatalar, istatistik: ist
      };
    }
    return { yukle, cevapla, geri, evrimAdim, saglik, bilgi, dene, ekle, oku, metinSil, harita, odevEkle, soruSil, get Z() { return Z; }, get H() { return H; }, get sorular() { return sorular; } };
  }
  const ZihinMotor = { Motor, zihinKur, hafizaOku, sinavYap, uyuyor, norm, HAFIZA, SINAV };
  if (typeof module !== "undefined" && module.exports) module.exports = ZihinMotor; else kok.ZihinMotor = ZihinMotor;
})(typeof self !== "undefined" ? self : this);
