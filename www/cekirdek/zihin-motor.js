// cekirdek/zihin-motor.js — ÇEKİRDEK (gövde): zihni dosyalarından kurar, çalıştırır, sınar ve gelişimini denetler.
// Bu dosya zihnin dışında durur; zihin bunu değiştiremez. Sınav kapısı burada: zihin kendini ancak
// konuşma sınavında hiçbir şeyi bozmadan, en az bir soruyu daha doğru cevaplayarak değiştirebilir.
// Hem uygulamanın işçisinde (zihin-isci.js) hem de bilgisayardaki testlerde (Node) çalışır.
(function (kok) {
  const HAFIZA = { kaliplar: "hafiza/kaliplar.json", bilgiler: "hafiza/bilgiler.json", notlar: "hafiza/notlar.json", itibar: "hafiza/itibar.json",
    sozluk: "hafiza/sozluk.json", durum: "hafiza/durum.json", kisi: "kisi/kullanici.json" };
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
    H.sozluk = H.sozluk || {}; H.durum = H.durum || {}; H.kisi = H.kisi || {};
    return H;
  }
  // Zihni kur: kod dosyalarını sırayla çalıştır
  function zihinKur(dosyalar, H) {
    const Z = { H, araclar: {}, aracBilgi: {}, noronlar: [], hatalar: [], durum: {} };
    Z.arac = function (ad, f, aciklama) { if (typeof f === "function") { Z.araclar[ad] = f; Z.aracBilgi[ad] = aciklama || ad; } };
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
    Z.H.durum.beklenti = null;                   // her soru temiz bir konuşma başlangıcıyla sınanır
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
      D = Object.assign({}, dosyalar); ist = istatistik || {};
      H = hafizaOku(D); son = {}; for (const k in HAFIZA) son[k] = JSON.stringify(H[k]);
      try { sorular = JSON.parse(D[SINAV] || "[]"); } catch (e) { sorular = []; }
      Z = zihinKur(kodlar(), H); surum++;
      const t = tabanSinav();
      return { hatalar: Z.hatalar, noronSayisi: Z.noronlar.length, aracSayisi: Object.keys(Z.araclar).length, sinav: { gecen: t.gecen.size, toplam: t.toplam, gecemeyen: sorular.filter(q => !t.gecen.has(q.id)).map(q => q.id) } };
    }
    function cevapla(mesaj, zaman) {
      Z.H = H; Z.durum = durumNesnesi();
      const r = Z.beyin.cevapla(mesaj, { zaman: zaman || new Date().toISOString() });
      surum++;
      return { sonuc: r, yazilar: hafizaYazilari() };
    }
    let idSayac = 0;
    const yeniId = on => { let id; do { id = on + Date.now().toString(36) + (idSayac++).toString(36); } while (sorular.some(q => q.id === id)); return id; };
    function sinavKaydet() { const s = JSON.stringify(sorular, null, 1); D[SINAV] = s; surum++; return s; }
    function geri(g) {
      Z.H = H;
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
      adim++;
      const bitis = Date.now() + (butceMs || 300);
      const t = tabanSinav();
      const kalan = sorular.filter(q => !t.gecen.has(q.id));
      const o = {
        kalanSorular: kalan, dosyalar: kodlar(), rnd, bitis, adim, istatistik: ist,
        sayac() { let n; do { n = (H.durum.evrimSayac = (H.durum.evrimSayac || 0) + 1); } while (D["noronlar/cevap/e" + n + ".js"] || D["araclar/kesif" + n + ".js"]); return n; }
      };
      Z.H = H;
      let p;
      try { p = Z.glia.oner(o); } catch (e) { return { sonuc: { kabul: false, baslik: "Glia hata verdi: " + e.message }, yazilar: hafizaYazilari(), istatistik: ist }; }
      const yontem = (p && p.yontem) || "?";
      const s = ist[yontem] = ist[yontem] || { deneme: 0, kabul: 0 };
      s.deneme++;
      const yazHafiza = hafizaYazilari();
      if (!p || p.bos || !p.dosyalar) return { sonuc: { kabul: false, yontem, baslik: (p && p.baslik) || "" }, yazilar: yazHafiza, istatistik: ist };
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
    function saglik() {
      const H0 = kopya(H), Zs = zihinKur(kodlar(), H0);
      const r = Zs.beyin.cevapla("merhaba", { sinav: true });
      if (!r || typeof r.cevap !== "string" || !r.cevap) throw new Error("zihin cevap vermiyor");
      return { ok: true, cevap: r.cevap, sinav: durumNesnesi().sinav };
    }
    function bilgi() {
      const t = tabanSinav();
      return {
        noronlar: Z.noronlar.map(n => ({ ad: n.ad, tur: n.tur, aciklama: n.aciklama || "", evrim: !!n.evrim, itibar: Math.round(Z.sablon.itibar(n.ad) * 100) / 100, tetik: n.tetik, arac: n.arac, arguman: n.arguman, ornek: n.ornek })),
        araclar: Object.keys(Z.araclar).map(a => ({ ad: a, aciklama: Z.aracBilgi[a] })),
        sinav: { gecen: t.gecen.size, toplam: t.toplam, sorular: sorular.map(q => ({ id: q.id, kaynak: q.kaynak, mesaj: q.adimlar[q.adimlar.length - 1][0], beklenen: q.adimlar[q.adimlar.length - 1][1], yasak: q.yasak || null, gecti: t.gecen.has(q.id) })) },
        hatalar: Z.hatalar, istatistik: ist
      };
    }
    return { yukle, cevapla, geri, evrimAdim, saglik, bilgi, get Z() { return Z; }, get H() { return H; }, get sorular() { return sorular; } };
  }
  const ZihinMotor = { Motor, zihinKur, hafizaOku, sinavYap, uyuyor, norm, HAFIZA, SINAV };
  if (typeof module !== "undefined" && module.exports) module.exports = ZihinMotor; else kok.ZihinMotor = ZihinMotor;
})(typeof self !== "undefined" ? self : this);
