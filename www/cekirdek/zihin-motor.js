// cekirdek/zihin-motor.js — ÇEKİRDEK (gövde): zihni dosyalarından kurar, çalıştırır, sınar ve gelişimini denetler.
// Bu dosya zihnin dışında durur; zihin bunu değiştiremez. Sınav kapısı burada: zihin kendini ancak
// konuşma sınavında hiçbir şeyi bozmadan, en az bir soruyu daha doğru cevaplayarak değiştirebilir.
// Hem uygulamanın işçisinde (zihin-isci.js) hem de bilgisayardaki testlerde (Node) çalışır.
(function (kok) {
  const HAFIZA = { kaliplar: "hafiza/kaliplar.json", bilgiler: "hafiza/bilgiler.json", notlar: "hafiza/notlar.json", itibar: "hafiza/itibar.json",
    sozluk: "hafiza/sozluk.json", durum: "hafiza/durum.json", kisi: "kisi/kullanici.json", metinler: "hafiza/metinler.json", iliskiler: "hafiza/iliskiler.json", ezber: "hafiza/ezber.json" };
  const SINAV = "sinav/sorular.json";
  const DEGISKEN_NORONLAR = ["zaman", "kendim", "seniTaniyorum", "notlar", "halin"];
  const YAZILABILIR = /^((noronlar|araclar|sistem)\/[\w\-.]+(\/[\w\-.]+)?|karakterler\/[a-z0-9-]+\/(beceriler|gelisim)\/[\w\-.]+)\.js$/;
  // KARAKTERLER (Lonca): her karakter bir klasör — kimlik, üyeler, hafıza, bağlantılar (veri) + beceriler/ ve gelisim/ (kod)
  const KARAKTER_VERI = /^karakterler\/([a-z0-9-]+)\/(kimlik|uyeler|hafiza|baglantilar)\.json$/;
  const KARAKTER_KOD = /^karakterler\/([a-z0-9-]+)\/(beceriler|gelisim)\//;
  const SILINEMEZ = /^(sistem\/|noronlar\/algi\/)/;

  // Kod dosyalarının yüklenme sırası: dil → şablon → araçlar → algı → cevap → beyin → glia
  function sira(yol) {
    if (yol === "sistem/dil.js") return 0; if (yol === "sistem/sablon.js") return 1;
    if (yol.startsWith("araclar/")) return 2; if (yol.startsWith("noronlar/algi/")) return 3;
    if (/^karakterler\/[^/]+\/beceriler\//.test(yol)) return 4; if (/^karakterler\/[^/]+\/gelisim\//.test(yol)) return 8;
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
  // Sınavda hafıza her soru için kopyalanır; okunan kitaplar (metinler) büyük olabilir ve sınavda yalnızca okunur: paylaşılır
  function kopyaH(H0) { const m = H0.metinler; H0.metinler = []; let c; try { c = kopya(H0); } finally { H0.metinler = m; } c.metinler = m; return c; }
  function hafizaOku(dosyalar) {
    const H = {};
    for (const k in HAFIZA) { try { H[k] = JSON.parse(dosyalar[HAFIZA[k]] || "null"); } catch (e) { H[k] = null; } }
    H.kaliplar = H.kaliplar || []; H.bilgiler = H.bilgiler || {}; H.notlar = H.notlar || []; H.itibar = H.itibar || {};
    H.sozluk = H.sozluk || {}; H.iliskiler = H.iliskiler || {}; H.ezber = H.ezber || {}; H.durum = H.durum || {}; H.kisi = H.kisi || {}; H.metinler = H.metinler || [];
    H.karakterler = {};
    for (const y in dosyalar) { const m = KARAKTER_VERI.exec(y); if (!m) continue; let v = null; try { v = JSON.parse(dosyalar[y]); } catch (e) {} (H.karakterler[m[1]] = H.karakterler[m[1]] || {})[m[2]] = v || {}; }
    for (const id in H.karakterler) { const k = H.karakterler[id]; k.kimlik = k.kimlik || { id, ad: id }; k.uyeler = k.uyeler || { noronlar: [] }; k.uyeler.noronlar = k.uyeler.noronlar || []; k.hafiza = k.hafiza || {}; k.baglantilar = k.baglantilar || {}; }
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
  // NABIZ: uzun işlerde "hâlâ çalışıyorum, şuradayım" sinyali (çalışma işçisi bekçiye iletir). Seyrek gönderilir.
  const N = { fn: null, son: 0, yer: "", sik: false };
  function nabiz(yer, zorla) {
    N.yer = yer;
    if (!N.fn) return;
    const t = Date.now();
    if (zorla || N.sik || t - N.son > 400) { N.son = t; try { N.fn(yer); } catch (e) {} }
  }
  // KARANTİNA: takılmaya ya da aşırı yavaşlığa sebep olan araçlar çalıştırılmaz (bekçi ekler)
  const KARANTINA = new Set(), YAVAS = {}, ILK = {};
  function korumali(f, ad) {
    const calis = function (args) {
      if (KARANTINA.has(ad)) return undefined;
      // bir aracın ilk birkaç çağrısı hemen bildirilir: takılırsa bekçi suçluyu doğru bilsin
      if ((ILK[ad] = (ILK[ad] || 0) + 1) <= 3) nabiz("araç: " + ad, true); else nabiz("araç: " + ad);
      const t = Date.now();
      try { return f.apply(null, args); }
      finally {
        const d = Date.now() - t;
        if (d > 150) { YAVAS[ad] = (YAVAS[ad] || 0) + 1; if (YAVAS[ad] >= 4) { KARANTINA.add(ad); nabiz("karantina: " + ad, true); } }
      }
    };
    const g = f.length === 2 ? function (a, b) { return uygun(a) && uygun(b) ? calis([a, b]) : undefined; }
      : f.length >= 3 ? function () { return calis(Array.from(arguments)); } : function (a) { return uygun(a) ? calis([a]) : undefined; };
    Object.defineProperty(g, "length", { value: f.length });
    return g;
  }
  // Zihni kur: kod dosyalarını sırayla çalıştır
  function zihinKur(dosyalar, H) {
    const Z = { H, araclar: {}, aracBilgi: {}, aracKaynak: {}, noronlar: [], hatalar: [], durum: {}, _dosya: null };
    Z.arac = function (ad, f, aciklama) { if (typeof f === "function") { Z.araclar[ad] = korumali(f, ad); Z.aracBilgi[ad] = aciklama || ad; Z.aracKaynak[ad] = Z._dosya; } };
    Z.nabiz = nabiz; Z.karantina = KARANTINA;
    for (const y of kodYollari(dosyalar)) {
      Z._dosya = y;
      try { derle(dosyalar[y])(Z); }
      catch (e) { if (y.startsWith("sistem/")) throw new Error(y + ": " + e.message); Z.hatalar.push(y + ": " + e.message); }
    }
    Z._dosya = null;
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
    Z.H = kopyaH(H0); Z.durum = durum || {};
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
    const Z = zihinKur(dosyalar, kopyaH(H0));
    const gecen = new Set();
    for (const q of sorular) {
      nabiz("sınav: " + q.id);
      let ok = false; try { ok = soruSina(Z, H0, q, durum); } catch (e) { ok = false; }
      if (ok) gecen.add(q.id);
      if (bitis && bitis !== Infinity && Date.now() > bitis + 4000) throw new Error("sınav çok uzun sürdü");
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
    let kodSurum = 1, hafizaSurum = 1; const degisim = {};   // paralel çalışmada kimin neyi ne zaman değiştirdiği
    let ist = {}, adim = 0, rnd = rastgele(Date.now() % 100000);
    const kodlar = () => { const o = {}; for (const y in D) if (/\.js$/.test(y)) o[y] = D[y]; return o; };
    const dosyaVar = ad => Object.keys(D).some(y => y === ad || y.endsWith("/" + ad));
    function durumNesnesi() { return { sinav: taban ? { gecen: taban.gecen.size, toplam: taban.toplam } : null }; }
    function hafizaYazilari() {
      const w = {};
      let degisti = false;
      for (const k in HAFIZA) {
        const s = JSON.stringify(H[k]); if (s === son[k]) continue;
        if (!degisti) { hafizaSurum++; degisti = true; }
        if (k === "durum") { let eski = {}; try { eski = JSON.parse(son[k] || "{}") || {}; } catch (e) {} for (const x of new Set(Object.keys(eski).concat(Object.keys(H.durum || {})))) if (JSON.stringify(eski[x]) !== JSON.stringify((H.durum || {})[x])) degisim["durum." + x] = hafizaSurum; }
        else degisim[k] = hafizaSurum;
        son[k] = s; D[HAFIZA[k]] = s; w[HAFIZA[k]] = s;
      }
      // karakter verileri (karakterler/<id>/*.json) — kimliği yalnızca sen değiştirirsin: zihin değiştirdiyse geri alınır
      for (const id in H.karakterler || {}) for (const parca of ["kimlik", "uyeler", "hafiza", "baglantilar"]) {
        const y = "karakterler/" + id + "/" + parca + ".json", v = H.karakterler[id][parca];
        if (v === undefined) continue;
        const s = JSON.stringify(v, null, 1); if (s === son[y]) continue;
        if (parca === "kimlik" && son[y] !== undefined && !kimlikIzin) { try { H.karakterler[id].kimlik = JSON.parse(son[y]); } catch (e) {} continue; }
        if (!degisti) { hafizaSurum++; degisti = true; }
        degisim[y] = hafizaSurum; son[y] = s; D[y] = s; w[y] = s;
      }
      return w;
    }
    let kimlikIzin = false;
    function tabanSinav() {
      if (taban && tabanSurum === surum) return taban;
      taban = sinavYap(kodlar(), H, sorular); tabanSurum = surum;
      if (Z) Z.durum = durumNesnesi();
      return taban;
    }
    function yukle(dosyalar, istatistik, base, karantina) {
      // Önce yeni zihni ayrı kur; kurulamazsa eski zihin olduğu gibi kalır
      const D2 = Object.assign({}, dosyalar), H2 = hafizaOku(D2);
      const kodlar2 = {}; for (const y in D2) if (/\.js$/.test(y)) kodlar2[y] = D2[y];
      const Z2 = zihinKur(kodlar2, H2);
      D = D2; H = H2; Z = Z2; ist = istatistik || {};
      son = {}; for (const k in HAFIZA) son[k] = JSON.stringify(H[k]);
      for (const id in H.karakterler) for (const parca of ["kimlik", "uyeler", "hafiza", "baglantilar"]) son["karakterler/" + id + "/" + parca + ".json"] = JSON.stringify(H.karakterler[id][parca], null, 1);
      try { sorular = JSON.parse(D[SINAV] || "[]"); } catch (e) { sorular = []; }
      surum++;
      if (base) { kodSurum = base.kod; hafizaSurum = base.hafiza; } else { kodSurum = Date.now(); hafizaSurum = Math.max(hafizaSurum, 1); }
      if (karantina) karantinaEkle(karantina);
      const t = tabanSinav();
      return { hatalar: Z.hatalar, noronSayisi: Z.noronlar.length, aracSayisi: Object.keys(Z.araclar).length, sinav: { gecen: t.gecen.size, toplam: t.toplam, gecemeyen: sorular.filter(q => !t.gecen.has(q.id)).map(q => q.id) } };
    }
    function hazir() { if (!Z || !H) throw new Error("zihin yüklenmedi"); }
    function cevapla(mesaj, zaman, karakter) {
      hazir();
      Z.H = H; Z.durum = durumNesnesi(); Z.bekleyenOdevler = [];
      const r = Z.beyin.cevapla(mesaj, { zaman: zaman || new Date().toISOString(), karakter: karakter || null });
      surum++;
      // mesajla öğretilen örnekler (ör. "günaydın çoğulu günaydınlar") sorun olarak eklenir, böylece bozulmaz
      const od = Z.bekleyenOdevler.splice(0), ek = {};
      if (od.length) { try { const o = odevEkle(od); Object.assign(ek, o.yazilar); r.odev = o.sonuc; } catch (e) {} Z.H = H; }
      return { sonuc: r, yazilar: Object.assign(hafizaYazilari(), ek) };
    }
    let idSayac = 0;
    const yeniId = on => { let id; do { id = on + Date.now().toString(36) + (idSayac++).toString(36); } while (sorular.some(q => q.id === id)); return id; };
    function sinavKaydet() { const s = JSON.stringify(sorular, null, 1); D[SINAV] = s; surum++; kodSurum++; return s; }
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
    // Paralel çalışma: ÇALIŞMA İŞÇİLERİ evrimTeklif ile öneri üretip kendi kopyalarında sınar;
    // KONUŞMA İŞÇİSİ (gerçek zihin) teklifUygula ile kabul eder. Zihin bu arada değiştiyse öneri yeniden sınanır.
    function hafizaFarki() {
      // anlık kopyadan bu yana değişen hafıza (durum alt anahtar düzeyinde)
      const f = {};
      for (const k in HAFIZA) {
        const sj = JSON.stringify(H[k]); if (sj === son[k]) continue;
        if (k === "durum") {
          const eski = (() => { try { return JSON.parse(son[k] || "{}") || {}; } catch (e) { return {}; } })(), d = {};
          const anahtarlar = new Set(Object.keys(eski).concat(Object.keys(H.durum || {})));
          for (const x of anahtarlar) { const a = JSON.stringify(eski[x]), b = JSON.stringify((H.durum || {})[x]); if (a !== b) d[x] = (H.durum || {})[x] === undefined ? null : (H.durum || {})[x]; }
          f.durum = d;
        } else f[k] = H[k];
        son[k] = sj;
      }
      for (const id in H.karakterler || {}) for (const parca of ["uyeler", "hafiza", "baglantilar"]) {
        const y = "karakterler/" + id + "/" + parca + ".json", sj = JSON.stringify(H.karakterler[id][parca], null, 1);
        if (sj === son[y]) continue;
        (f.karakter = f.karakter || {})[y] = H.karakterler[id][parca]; son[y] = sj;
      }
      return f;
    }
    function karakterProfil(id) {
      const k = id && H.karakterler[id]; if (!k) return null;
      return { id, ad: k.kimlik.ad || id, anahtarlar: k.kimlik.anahtarlar || [], yontemler: k.kimlik.yontemler || {} };
    }
    // odak = { karakter: bu adımda çalışan karakter, sahip: sorunun sahibi, sorun: sorun id'si, bosta: soru yokken yapılan iş }
    function evrimTeklif(butceMs, sinirsiz, yasakYontem, odak) {
      hazir(); adim++;
      const bitis = sinirsiz ? Infinity : Date.now() + (butceMs || 300);
      const gliaBitis = Date.now() + (butceMs || 300);
      nabiz("sınav tabanı", true);
      const t = tabanSinav();
      const birakilan = new Set(H.durum.birakilan || []);
      let kalan = sorular.filter(q => !t.gecen.has(q.id) && !birakilan.has(q.id));
      odak = odak || {};
      if (odak.sorun) {
        const q = sorular.find(x => x.id === odak.sorun);
        const base0 = { kod: kodSurum, hafiza: hafizaSurum };
        if (!q || birakilan.has(odak.sorun)) return { tur: "bos", base: base0, yontem: "odak", baslik: "Sorun artık yok", odakYok: true, karakter: odak.karakter, sorun: odak.sorun, hafizaFark: hafizaFarki() };
        if (t.gecen.has(odak.sorun)) return { tur: "bos", base: base0, yontem: "odak", baslik: "Sorun çözülmüş", odakCozuldu: true, karakter: odak.karakter, sorun: odak.sorun, hafizaFark: hafizaFarki() };
        // sorunun kendisi + ona benzeyen (ortak sözü olan) birkaç sorun: kuralı birlikte bulsun
        const kk = new Set(Z.dil.kelimeler(q.adimlar[0][0]).map(Z.dil.kok).filter(k => k.length >= 3 && !/^\d+$/.test(k)));
        const kardes = kalan.filter(x => x !== q && x.adimlar.length === 1 && Z.dil.kelimeler(x.adimlar[0][0]).map(Z.dil.kok).some(k => kk.has(k))).slice(0, 5);
        kalan = [q].concat(kardes);
      } else if (odak.bosta) kalan = [];
      const o = {
        kalanSorular: kalan, cozulenSorular: sorular.filter(q => t.gecen.has(q.id)), dosyalar: kodlar(), rnd, bitis: gliaBitis, adim, istatistik: ist, yasakYontem: yasakYontem || [],
        karakter: karakterProfil(odak.karakter), sahip: odak.sahip || odak.karakter || null, odakSorun: odak.sorun || null,
        nabiz: yer => nabiz("glia: " + yer),
        sayac() { let n; do { n = (H.durum.evrimSayac = (H.durum.evrimSayac || 0) + 1); } while (dosyaVar("e" + n + ".js") || dosyaVar("kesif" + n + ".js")); return n; }
      };
      Z.H = H;
      const base = { kod: kodSurum, hafiza: hafizaSurum };
      const kim = { karakter: odak.karakter || null, sahip: odak.sahip || odak.karakter || null, sorun: odak.sorun || null };
      let p;
      nabiz("glia öneriyor", true);
      try { p = Z.glia.oner(o); } catch (e) { return Object.assign({ tur: "bos", base, yontem: "?", baslik: "Glia hata verdi: " + e.message, hafizaFark: hafizaFarki() }, kim); }
      const yontem = (p && p.yontem) || "?";
      if (p && Array.isArray(p.odevler) && p.odevler.length) return Object.assign({ tur: "odev", base, yontem, p: { odevler: p.odevler, baslik: p.baslik, baglam: p.baglam }, hafizaFark: hafizaFarki() }, kim);
      if (!p || p.bos || !p.dosyalar) return Object.assign({ tur: "bos", base, yontem, bekle: !!(p && p.bekle), baslik: (p && p.baslik) || "", baglam: p && p.baglam, hafizaFark: hafizaFarki() }, kim);
      const k = kodTeklifSina(p, bitis);
      const yeniler = Object.keys(p.dosyalar).filter(y => p.dosyalar[y] !== null && !(y in D));
      return Object.assign({ tur: "kod", base, yontem, p, yeniler, hafizaFark: hafizaFarki() }, kim, k);
    }
    // Bir kod önerisini bu zihnin şimdiki haliyle sına (paralel işçide yeniden sınama için de)
    function kodTeklifSina(p, bitis) {
      for (const y in p.dosyalar) {
        if (!YAZILABILIR.test(y)) return { kabul: false, red: "Reddedildi: " + y + " değiştirilemez" };
        if (p.dosyalar[y] === null && SILINEMEZ.test(y)) return { kabul: false, red: "Reddedildi: " + y + " silinemez" };
      }
      const t = tabanSinav();
      const yeni = kodlar();
      for (const y in p.dosyalar) { if (p.dosyalar[y] === null) delete yeni[y]; else yeni[y] = p.dosyalar[y]; }
      nabiz("öneri sınanıyor: " + (p.baslik || ""), true);
      let c;
      try { c = sinavYap(yeni, H, sorular, durumNesnesi(), bitis); } catch (e) { return { kabul: false, sebep: "çalışmadı: " + e.message }; }
      let bozulan = 0; for (const id of t.gecen) if (!c.gecen.has(id)) bozulan++;
      const kazanc = c.gecen.size - t.gecen.size;
      const kabul = bozulan === 0 && (p.bagimsiz || p.sadelesme ? kazanc >= 0 : kazanc > 0) && c.Z.hatalar.length <= Z.hatalar.length;
      return { kabul, bozulan, kazanc, gecen: Array.from(c.gecen), toplam: c.toplam, puanOnce: t.gecen.size,
        cozulen: sorular.filter(q => c.gecen.has(q.id) && !t.gecen.has(q.id)).map(q => q.adimlar[q.adimlar.length - 1][0]),
        sebep: kabul ? "" : bozulan ? bozulan + " sınav sorusunu bozdu" : "sınavda bir şey kazandırmadı" };
    }
    function teklifSina(p, sinirsiz) { hazir(); Z.H = H; return Object.assign({ base: { kod: kodSurum, hafiza: hafizaSurum } }, kodTeklifSina(p, sinirsiz ? Infinity : Date.now() + 3000)); }
    // Konuşma işçisinde: teklifi gerçek zihne uygula
    function teklifUygula(T, yerel) {
      hazir();
      if (!yerel && T.hafizaFark) {
        for (const k in T.hafizaFark) {
          if (!(k in HAFIZA) && k !== "karakter") continue;
          if (k === "durum") { for (const x in T.hafizaFark.durum) if ((degisim["durum." + x] || 0) <= T.base.hafiza) { if (T.hafizaFark.durum[x] === null) delete H.durum[x]; else H.durum[x] = T.hafizaFark.durum[x]; } }
          else if (k === "karakter") { for (const y in T.hafizaFark.karakter) { const m = KARAKTER_VERI.exec(y); if (!m || !H.karakterler[m[1]] || (degisim[y] || 0) > T.base.hafiza) continue; H.karakterler[m[1]][m[2]] = T.hafizaFark.karakter[y]; } }
          else if ((degisim[k] || 0) <= T.base.hafiza) H[k] = T.hafizaFark[k];
        }
      }
      const yontem = T.yontem || "?";
      const s = (T.bekle || yontem === "bekle") ? { deneme: 0, kabul: 0 } : (ist[yontem] = ist[yontem] || { deneme: 0, kabul: 0 });
      const kaydet = (kabul, kazanc) => {
        if (T.bekle || yontem === "bekle") return;
        s.deneme++; if (kabul) s.kabul++;
        ist.son = (ist.son || []).concat([{ y: yontem, k: kabul ? 1 : 0, g: kazanc || 0, b: (T.p && T.p.baglam) || T.baglam || null, h: (T.p && T.p.iz) || null }]).slice(-300);
      };
      Z.H = H;
      if (T.tur === "odev") {
        const t = tabanSinav(), p = T.p;
        const acik = sorular.filter(q => q.kaynak === "ödev" && !t.gecen.has(q.id)).length;
        const eklenen = [];
        for (const od of p.odevler.slice(0, 5)) {
          if (acik + eklenen.length >= 30) break;
          if (!od || !Array.isArray(od.adimlar) || od.adimlar.length !== 1 || typeof od.adimlar[0][0] !== "string" || typeof od.adimlar[0][1] !== "string" || !od.adimlar[0][1].trim() || od.adimlar[0][1].length > 60) continue;
          if (sorular.some(q => norm(q.adimlar[0][0]) === norm(od.adimlar[0][0]))) continue;
          let gecer = false; try { gecer = soruSina(Z, H, { id: "x", adimlar: od.adimlar }, durumNesnesi()); } catch (e) {}
          if (gecer) continue;
          eklenen.push({ id: yeniId("o"), kaynak: "ödev", kaynakAciklama: String(od.kaynak || "").slice(0, 80), adimlar: [[od.adimlar[0][0].slice(0, 200), od.adimlar[0][1].slice(0, 300)]] });
        }
        Z.H = H;
        const yazHafiza = hafizaYazilari();
        kaydet(eklenen.length > 0, 0);
        if (!eklenen.length) return { sonuc: { kabul: false, yontem, baslik: "Kendine ödev arıyor" }, yazilar: yazHafiza, istatistik: ist };
        sorular.push(...eklenen);
        let odev = sorular.filter(q => q.kaynak === "ödev");
        while (odev.length > 80) { const q = odev.find(x => t.gecen.has(x.id)) || odev[0]; sorular.splice(sorular.indexOf(q), 1); odev = sorular.filter(x => x.kaynak === "ödev"); }
        const y = Object.assign({}, yazHafiza); y[SINAV] = sinavKaydet();
        return { sonuc: { kabul: true, yontem, tur: "odev", duzey: "öğrenme", baslik: "Kendine " + eklenen.length + " ödev verdi", ayrinti: eklenen.map(q => "\"" + q.adimlar[0][0] + "\" → \"" + q.adimlar[0][1] + "\"").join(" · "), puanOnce: t.gecen.size, puanSonra: t.gecen.size, toplam: sorular.length, dosyalar: [] }, yazilar: y, istatistik: ist };
      }
      if (T.tur !== "kod") { kaydet(false, 0); return { sonuc: { kabul: false, yontem, bekle: !!T.bekle, baslik: T.baslik || "", karakter: T.karakter || null, sorun: T.sorun || null, odakCozuldu: !!T.odakCozuldu, odakYok: !!T.odakYok }, yazilar: hafizaYazilari(), istatistik: ist }; }
      const p = T.p;
      if (T.red) { kaydet(false, 0); return { sonuc: { kabul: false, yontem, baslik: T.red }, yazilar: hafizaYazilari(), istatistik: ist }; }
      const sonuc = { kabul: !!T.kabul, yontem, tur: p.tur, duzey: p.duzey || (p.tur === "genelle" || p.tur === "tetikBudama" || p.tur === "argumanDegistir" || p.tur === "budama" ? "nöron" : p.tur === "kesif" ? "araç" : p.tur === "gliaOgren" ? "sistem" : ""),
        baslik: p.baslik, ayrinti: p.ayrinti, puanOnce: T.puanOnce, puanSonra: T.kabul ? T.gecen.length : T.puanOnce, toplam: T.toplam, bozulan: T.bozulan, cozulen: T.cozulen || [] };
      if (!T.kabul) { sonuc.sebep = T.sebep; kaydet(false, 0); return { sonuc, yazilar: hafizaYazilari(), istatistik: ist }; }
      // Zihin bu öneri sınanırken değiştiyse (başka işçi, senin eklediğin bir şey…) öneri yeni haliyle yeniden sınanmalı
      if (!yerel && T.base.kod !== kodSurum) return { yenidenSina: true, p: adCakismasiniCoz(p, T.yeniler), sonuc: { kabul: false, yontem, baslik: p.baslik, sebep: "zihin bu arada değişti; yeniden sınanacak" }, yazilar: hafizaYazilari(), istatistik: ist };
      kaydet(true, T.kazanc);
      if (p.istatistikSifirla) ist = {};
      // Karakter kendine ekler: bu adımda çalışan karakterin yazdığı yeni nöron ve araçlar onun beceriler/ klasörüne girer
      const kk = T.karakter && H.karakterler[T.karakter] ? T.karakter : null;
      let dosyalar = p.dosyalar;
      if (kk) {
        dosyalar = {};
        for (const y in p.dosyalar) {
          const m = /^(?:noronlar\/cevap|araclar)\/((?:e|z|c|d)\d+|kesif\d+|kitap-[\w\-]+)\.js$/.exec(y);
          if (m && p.dosyalar[y] !== null && !(y in D)) dosyalar["karakterler/" + kk + "/beceriler/" + m[1] + ".js"] = p.dosyalar[y];
          else dosyalar[y] = p.dosyalar[y];
        }
        const KH = H.karakterler[kk].hafiza;
        KH.deneyim = (KH.deneyim || []).concat([{ t: new Date().toISOString(), baslik: String(p.baslik || "").slice(0, 120), yontem }]).slice(-30);
        if (T.sorun && T.gecen.includes(T.sorun)) KH.cozdugu = (KH.cozdugu || 0) + 1;
      }
      const yazilar = Object.assign({}, hafizaYazilari());
      for (const y in dosyalar) { if (dosyalar[y] === null) delete D[y]; else D[y] = dosyalar[y]; yazilar[y] = dosyalar[y]; }
      Z = zihinKur(kodlar(), H); surum++; kodSurum++;
      taban = { gecen: new Set(T.gecen), toplam: T.toplam, Z: null }; tabanSurum = surum; Z.durum = durumNesnesi();
      sonuc.dosyalar = Object.keys(dosyalar);
      sonuc.karakter = kk; sonuc.sorun = T.sorun || null; sonuc.odakCozuldu = !!(T.sorun && T.gecen.includes(T.sorun));
      sonuc.noronSayisi = Z.noronlar.length; sonuc.aracSayisi = Object.keys(Z.araclar).length;
      return { sonuc, yazilar, istatistik: ist };
    }
    // İki işçi aynı anda aynı adla (e12 gibi) yeni dosya önerdiyse sonraki yeni bir numara alır
    function adCakismasiniCoz(p, yeniler) {
      const d = Object.assign({}, p.dosyalar); let degisti = false, baslik = p.baslik, ayrinti = p.ayrinti;
      for (const y of yeniler || []) {
        if (!(y in D) || d[y] === undefined) continue;
        const m = /^(.*\/)([a-z]+)(\d+)\.js$/.exec(y); if (!m) continue;
        let n = Number(m[3]); let yeniYol; do { n++; yeniYol = m[1] + m[2] + n + ".js"; } while (yeniYol in D || yeniYol in d);
        const eski = m[2] + m[3], yeniAd = m[2] + n;
        d[yeniYol] = String(d[y]).replace(new RegExp("\\b" + eski + "\\b", "g"), yeniAd); delete d[y]; degisti = true;
        const re = new RegExp("\\b" + eski + "\\b", "g"); if (baslik) baslik = String(baslik).replace(re, yeniAd); if (ayrinti) ayrinti = String(ayrinti).replace(re, yeniAd);
        if (H.durum.evrimSayac !== undefined && n > H.durum.evrimSayac) H.durum.evrimSayac = n;
      }
      return degisti ? Object.assign({}, p, { dosyalar: d, baslik, ayrinti }) : p;
    }
    function evrimAdim(butceMs, odak) { return teklifUygula(evrimTeklif(butceMs, false, [], odak), true); }

    // ---------- LONCA: karakterler ----------
    const uzmanlik = (id, metin) => (Z.lonca && Z.lonca.uzmanlik) ? Z.lonca.uzmanlik(id, metin) : 0;
    const enUygun = (metin, haric, varsayilan) => {
      let en = null, ep = 0; for (const id in H.karakterler) { if ((haric || []).includes(id)) continue; const p = uzmanlik(id, metin); if (p > ep) { ep = p; en = id; } }
      if (en) return en;
      if (varsayilan === "icerik") return icerikKarakter(metin, haric);
      return H.karakterler[varsayilan] && !(haric || []).includes(varsayilan) ? varsayilan : icerikKarakter(metin, haric);
    };
    // Uzmanlık sözü bulunmayan sorunda içeriğe bakılır: sayı → Atlas, kelime işi → Luna, kod → Carbon, tıp → Medica, gerisi Mira
    const ICERIK = [
      [/^(propofol|doz|dozu|mg|mcg|ilaç|ilacı|hasta|hastanın|anestezi|entübasyon|tansiyon|nabız|kilo)$/, "medica"],
      [/^(kod|kodu|fonksiyon|javascript|dizi|döngü|değişken)$/, "carbon"],
      [/^(\d.*|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yüz|bin|kere|artı|eksi|çarpı|bölü|kaç|yarısı|çeyreği|katı|toplamı|sayı|sayısı|sayısının)$/, "atlas"],
      [/^(kelime|harf|hece|çoğul|tekil|ters|anlam|cümle|büyük|küçük).*$/, "luna"],
      [/^(hatırlat.*|saat|yarın|bugün|not)$/, "leon"]
    ];
    function icerikKarakter(metin, haric) {
      const w = String(metin || "").toLocaleLowerCase("tr").split(/[^a-zçğıöşü0-9]+/).filter(Boolean);
      const sira = ICERIK.filter(([r]) => w.some(x => r.test(x))).map(x => x[1]).concat(["mira", "orion", "luna", "atlas"]);
      return sira.find(k => H.karakterler[k] && !(haric || []).includes(k)) || Object.keys(H.karakterler).find(x => !(haric || []).includes(x)) || null;
    }
    function yenidenKur() { Z = zihinKur(kodlar(), H); surum++; kodSurum++; Z.durum = durumNesnesi(); }
    // Sahipsiz (ortak havuzdaki) evrim dosyalarını uzmanlığına en uygun karakterin klasörüne taşır; senin k- nöronlarını üyelikle bağlar
    function yerlestir() {
      hazir(); Z.H = H;
      const yazilar = {}; let tasinan = 0;
      if (!Object.keys(H.karakterler).length) return { sonuc: { tasinan }, yazilar };
      const sahipli = new Set(); for (const id in H.karakterler) for (const n of H.karakterler[id].uyeler.noronlar || []) sahipli.add(n);
      for (const y of Object.keys(D)) {
        const m = /^(?:noronlar\/cevap|araclar)\/((?:e|z|c|d)\d+|kesif\d+|kitap-[\w\-]+)\.js$/.exec(y); if (!m) continue;
        const n = Z.noronlar.find(x => x.dosya === y), araclar = Object.keys(Z.araclar).filter(a => Z.aracKaynak[a] === y);
        const metin = [n && n.aciklama, n && (n.tetik || []).join(" "), ...(n && Array.isArray(n.arac) ? n.arac.map(a => Z.aracBilgi[a] || a) : []), ...araclar.map(a => a + " " + (Z.aracBilgi[a] || ""))].filter(Boolean).join(" ");
        const k = enUygun(metin, [], /kesif|^d\d/.test(m[1]) ? "carbon" : "nova");
        const yeni = "karakterler/" + k + "/beceriler/" + m[1] + ".js";
        if (D[yeni]) continue;
        D[yeni] = D[y]; delete D[y]; yazilar[y] = null; yazilar[yeni] = D[yeni]; tasinan++;
      }
      for (const n of Z.noronlar) {
        if (n.tur !== "cevap" || n.karakter || sahipli.has(n.ad) || !n.dosya || !/^(noronlar\/cevap|sistem)\//.test(n.dosya)) continue;
        const k = enUygun((n.aciklama || "") + " " + (n.tetik || []).join(" ") + " " + n.ad, [], "mira");
        H.karakterler[k].uyeler.noronlar.push(n.ad); sahipli.add(n.ad); tasinan++;
      }
      if (tasinan) { yenidenKur(); tabanSinav(); }
      Object.assign(yazilar, hafizaYazilari());
      return { sonuc: { tasinan }, yazilar };
    }
    // Yeni karakter doğurma ya da kimlik düzenleme (yalnızca senin elinle)
    function karakterYaz(id, kimlik) {
      hazir();
      id = String(id || "").toLocaleLowerCase("tr").replace(/[^a-z0-9-]/g, "").slice(0, 24);
      if (!id) throw new Error("karakter adı geçersiz");
      const yeni = !H.karakterler[id];
      if (yeni) H.karakterler[id] = { kimlik: {}, uyeler: { noronlar: [] }, hafiza: { basari: { iyi: 0, kotu: 0 }, cozdugu: 0, deneyim: [], okuduklari: [] }, baglantilar: {} };
      H.karakterler[id].kimlik = Object.assign({}, H.karakterler[id].kimlik, kimlik, { id });
      kimlikIzin = true; let yazilar; try { yazilar = hafizaYazilari(); } finally { kimlikIzin = false; }
      surum++;
      return { sonuc: { id, yeni }, yazilar };
    }
    // Bir nöronu bir karaktere ver: dosyası karakterin klasörüne taşınır (dosyası sistem dosyasıysa yalnızca üyelik)
    function noronVer(ad, kid) {
      hazir();
      if (!H.karakterler[kid]) throw new Error("böyle bir karakter yok");
      const n = Z.noronlar.find(x => x.ad === ad); if (!n) throw new Error("böyle bir nöron yok");
      const yazilar = {};
      for (const id in H.karakterler) H.karakterler[id].uyeler.noronlar = H.karakterler[id].uyeler.noronlar.filter(x => x !== ad);
      if (n.dosya && (/^noronlar\/cevap\//.test(n.dosya) || /^karakterler\/[^/]+\/beceriler\//.test(n.dosya))) {
        const yeni = "karakterler/" + kid + "/beceriler/" + n.dosya.split("/").pop();
        if (yeni !== n.dosya) { D[yeni] = D[n.dosya]; delete D[n.dosya]; yazilar[n.dosya] = null; yazilar[yeni] = D[yeni]; yenidenKur(); }
      } else H.karakterler[kid].uyeler.noronlar.push(ad);
      Object.assign(yazilar, hafizaYazilari());
      return { sonuc: { ok: true }, yazilar };
    }
    // Karakter sürümüne dönme: karakterin klasöründeki dosyaları eski haline getirir (senin isteğinle; kapıdan geçmez)
    function geriYukle(degisiklik) {
      hazir();
      const yazilar = {}; let kod = false;
      for (const y in degisiklik) {
        if (!/^karakterler\/[a-z0-9-]+\//.test(y)) throw new Error(y + ": yalnızca karakter dosyaları geri yüklenebilir");
        const m = KARAKTER_VERI.exec(y);
        if (m) { if (degisiklik[y] !== null && H.karakterler[m[1]]) { try { H.karakterler[m[1]][m[2]] = JSON.parse(degisiklik[y]); } catch (e) {} } continue; }
        if (degisiklik[y] === null) delete D[y]; else D[y] = degisiklik[y];
        yazilar[y] = degisiklik[y]; kod = true;
      }
      if (kod) yenidenKur();
      kimlikIzin = true; try { Object.assign(yazilar, hafizaYazilari()); } finally { kimlikIzin = false; }
      return { sonuc: { ok: true, hatalar: Z.hatalar }, yazilar };
    }
    function sorunBirak(id, birak) {
      hazir();
      const l = new Set(H.durum.birakilan || []); if (birak) l.add(id); else l.delete(id);
      H.durum.birakilan = Array.from(l); surum++;
      return { sonuc: { ok: true }, yazilar: hafizaYazilari() };
    }
    // Sıradaki iş: çözülmeyi bekleyen bir sorun ve onu en iyi çözebilecek karakter (ya da soru yoksa boşta yapılacak iş)
    // kenar: karakterin ilerleyemeyip kenara aldığı sorunlar; başka iş varken verilmez, iş kalmayınca yine verilir
    function isOner(mesgulSorunlar, mesgulKarakterler, sira, kenar) {
      hazir(); Z.H = H;
      if (kenar && kenar.length) { const r = isOner((mesgulSorunlar || []).concat(kenar), mesgulKarakterler, sira); if (!r.bosta) return r; }
      const t = tabanSinav(), birakilan = new Set(H.durum.birakilan || []), mesgul = new Set(mesgulSorunlar || []);
      const once = q => ({ "senin ödevin": 0, "düzeltme": 1, "beğenmeme": 2, "hedef": 3, "temel": 3, "ödev": 4 }[q.kaynak] !== undefined ? { "senin ödevin": 0, "düzeltme": 1, "beğenmeme": 2, "hedef": 3, "temel": 3, "ödev": 4 }[q.kaynak] : 3);
      const bekleyen = sorular.filter(q => !t.gecen.has(q.id) && !birakilan.has(q.id) && !mesgul.has(q.id)).sort((a, b) => once(a) - once(b));
      const q = bekleyen[0];
      if (q) {
        const mesaj = q.adimlar[q.adimlar.length - 1][0], cevap = q.adimlar[q.adimlar.length - 1][1] || "";
        const k = enUygun(mesaj + " " + cevap, mesgulKarakterler || [], "icerik");
        return { sorun: { id: q.id, mesaj, beklenen: cevap, kendi: q.kaynak === "ödev" }, karakter: k };
      }
      const bosta = ["nova", "nexsus", "orion", "carbon"].filter(x => H.karakterler[x] && !(mesgulKarakterler || []).includes(x));
      const l = bosta.length ? bosta : Object.keys(H.karakterler).filter(x => !(mesgulKarakterler || []).includes(x));
      return { bosta: true, karakter: l.length ? l[(sira || 0) % l.length] : null };
    }
    function yardimciOner(sorunId, sahip, haric) {
      hazir();
      const q = sorular.find(x => x.id === sorunId); if (!q) return null;
      const metin = q.adimlar[0][0] + " " + (q.adimlar[0][1] || ""), B = (H.karakterler[sahip] || {}).baglantilar || {};
      let en = null, ep = -1;
      for (const id in H.karakterler) {
        if (id === sahip || (haric || []).includes(id)) continue;
        const p = uzmanlik(id, metin) + 0.3 * Math.min(1, ((B[id] || {}).guc || 0) / 3) + 0.01;
        if (p > ep) { ep = p; en = id; }
      }
      return en;
    }
    // Bağlantı: işe yarayan yardım bağı güçlendirir; kullanılmayan bağ zamanla zayıflar ve kopar
    function baglantiGuncelle(a, b, delta) {
      hazir();
      const simdi = Date.now();
      for (const [x, y] of [[a, b], [b, a]]) {
        const K = H.karakterler[x]; if (!K) continue;
        for (const z in K.baglantilar) { const g = K.baglantilar[z], gun = (simdi - new Date(g.son || simdi)) / 864e5; g.guc = Math.round(g.guc * Math.pow(0.97, Math.max(0, gun)) * 1000) / 1000; g.son = new Date(simdi).toISOString(); if (g.guc < 0.05) delete K.baglantilar[z]; }
        const g = K.baglantilar[y] = K.baglantilar[y] || { guc: 0, yardim: 0, son: null };
        g.guc = Math.max(0, Math.round((g.guc + delta) * 1000) / 1000); if (delta > 0) g.yardim = (g.yardim || 0) + 1; g.son = new Date(simdi).toISOString();
        if (g.guc < 0.05 && !g.yardim) delete K.baglantilar[y];
      }
      return { sonuc: { ok: true }, yazilar: hafizaYazilari() };
    }
    function kisiGuncelle(alanlar) {
      hazir();
      const K = H.kisi; alanlar = alanlar || {};
      if (typeof alanlar.ad === "string") K.ad = alanlar.ad.trim().slice(0, 40) || K.ad;
      K.profil = Object.assign({ ilgiler: [], sevdikleri: {}, begendiklerim: [], gizliKelimeler: [], hakkinda: "" }, K.profil || {});
      for (const a of ["ilgiler", "begendiklerim", "gizliKelimeler"]) if (Array.isArray(alanlar[a])) K.profil[a] = alanlar[a].map(x => String(x).trim()).filter(Boolean).slice(0, 60);
      if (alanlar.sevdikleri && typeof alanlar.sevdikleri === "object") K.sevdikleri = alanlar.sevdikleri;
      if (typeof alanlar.hakkinda === "string") K.profil.hakkinda = alanlar.hakkinda.slice(0, 1000);
      surum++;
      return { sonuc: { ok: true }, yazilar: hafizaYazilari() };
    }
    // Konuşma işçisinin anlık kopyası: çalışma işçileri bununla kurulur
    function anlik() { hazir(); hafizaYazilari(); return { dosyalar: Object.assign({}, D), base: { kod: kodSurum, hafiza: hafizaSurum }, istatistik: ist, karantina: Array.from(KARANTINA) }; }
    function istatistikAyarla(x) { if (x && typeof x === "object") ist = x; }
    function karantinaEkle(l) { for (const a of l || []) KARANTINA.add(a); return { karantina: Array.from(KARANTINA) }; }
    // ---------- METİN OKUMA ----------
    function oku(baslik, metin, okuyan) {
      hazir(); Z.H = H;
      if (!Z.okuma) throw new Error("zihnin okuma yeteneği yok (sistem/okuma.js)");
      const r = Z.okuma.oku(baslik, metin);
      // Okuma her karakterin ortak becerisi: kitabı konusuna en uygun karakter (ya da senin seçtiğin) okur
      if (r && !r.hata && Object.keys(H.karakterler).length) {
        const k = okuyan && H.karakterler[okuyan] ? okuyan : enUygun((baslik || "") + " " + (r.terimler || []).join(" ") + " " + (r.tanimlar || []).join(" "), [], "orion");
        const KH = H.karakterler[k].hafiza;
        KH.okuduklari = (KH.okuduklari || []).concat([{ id: r.id, baslik: r.baslik, tanim: (r.tanimlar || []).length, t: new Date().toISOString() }]).slice(-50);
        const m = (H.metinler || []).find(x => x.id === r.id); if (m) m.okuyan = k;
        r.okuyan = k;
      }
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
        // aynı metinli hazır (temel) soru varsa senin cevabını esas al — sen son sözü söylersin
        for (const q of sorular) if (q.kaynak === "temel" && q.adimlar.length === 1 && norm(q.adimlar[0][0]) === norm(m)) q.adimlar[0][1] = c;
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
    const KULLANICI = /^((noronlar\/cevap|noronlar\/algi|araclar|sistem)\/k-[a-z0-9\-]+|karakterler\/[a-z0-9-]+\/(beceriler|gelisim)\/k-[a-z0-9\-]+)\.js$/;
    // Groq öğretmenin yazabileceği yerler: karakter becerisi/düşünmesi (g-…), ortak araç (g-…) ve nöron yapısı (sistem/, var olan dosyalar).
    // Çekirdek, sınav, kimlik ve senin k- dosyaların dışarıda kalır.
    const GROQ = /^(araclar\/g-[a-z0-9\-]+|karakterler\/[a-z0-9-]+\/(beceriler|gelisim)\/g-[a-z0-9\-]+|sistem\/[a-z0-9\-]+)\.js$/;
    function izinli(y, izin) {
      if (izin !== "groq") return KULLANICI.test(y);
      if (!GROQ.test(y) || /\/k-/.test(y) || y === "sistem/kurul-agirlik.js") return false;
      if (y.startsWith("sistem/") && !(y in D)) return false;                 // yeni sistem dosyası değil, var olanı değiştirir
      const m = /^karakterler\/([a-z0-9-]+)\//.exec(y); if (m && !H.karakterler[m[1]]) return false;
      return true;
    }
    function dene(degisiklik, ornekler, izin) {
      hazir();
      for (const y in degisiklik) if (!izinli(y, izin)) throw new Error(y + (izin === "groq" ? ": Groq buraya yazamaz" : ": yalnızca senin dosyaların (k-…) eklenip silinebilir"));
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
      const boyutFarki = Object.keys(degisiklik).reduce((t, y) => t + (degisiklik[y] === null ? 0 : degisiklik[y].length) - (D[y] ? D[y].length : 0), 0);
      return { ok: !hatalar.length && !bozulan.length && sonuc.every(x => x.gecti), hatalar, bozulan, ornekler: sonuc, gecen: c.gecen.size, onceGecen: t.gecen.size, toplam: c.toplam, boyutFarki };
    }
    function ekle(degisiklik, ornekler, zorla, izin) {
      const r = dene(degisiklik, ornekler, izin);
      if (!r.ok && !zorla) return { sonuc: r, yazilar: {} };
      if (r.hatalar.length) return { sonuc: r, yazilar: {} };
      const yazilar = {};
      for (const y in degisiklik) { if (degisiklik[y] === null) delete D[y]; else D[y] = degisiklik[y]; yazilar[y] = degisiklik[y]; }
      sorular = sorular.filter(q => !(q.dosya && degisiklik[q.dosya] === null));
      const dosya = Object.keys(degisiklik).find(y => degisiklik[y] !== null);
      for (const x of ornekler || []) if (x && x.mesaj && x.beklenen && dosya) sorular.push({ id: yeniId("s"), kaynak: izin === "groq" ? "groq" : "senin", dosya, adimlar: [[x.mesaj, x.beklenen]] });
      yazilar[SINAV] = sinavKaydet();
      Z = zihinKur(kodlar(), H); surum++; kodSurum++; tabanSinav();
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
        noronlar: Z.noronlar.map(n => ({ ad: n.ad, tur: n.tur, aciklama: n.aciklama || "", evrim: !!n.evrim, dosya: n.dosya || null, karakter: n.karakter || null, itibar: Math.round(Z.sablon.itibar(n.ad) * 100) / 100, tetik: n.tetik, arac: n.arac, arguman: n.arguman, ornek: n.ornek })),
        araclar: Object.keys(Z.araclar).map(a => ({ ad: a, aciklama: Z.aracBilgi[a] })),
        sinav: { gecen: t.gecen.size, toplam: t.toplam, sorular: sorular.map(q => ({ id: q.id, kaynak: q.kaynak, mesaj: q.adimlar[q.adimlar.length - 1][0], beklenen: q.adimlar[q.adimlar.length - 1][1], yasak: q.yasak || null, gecti: t.gecen.has(q.id) })) },
        hatalar: Z.hatalar, istatistik: ist,
        birakilan: H.durum.birakilan || [],
        sorunlar: { bekleyen: sorular.filter(q => !t.gecen.has(q.id) && !(H.durum.birakilan || []).includes(q.id)).length, cozulen: t.gecen.size, birakilan: (H.durum.birakilan || []).length },
        yeniAracSayisi: Object.keys(Z.araclar).filter(a => { const k = Z.aracKaynak[a] || ""; return !/^(araclar\/(kutuphane|turkce)\.js|sistem\/)/.test(k); }).length,
        karakterler: Object.keys(H.karakterler).map(id => {
          const K = H.karakterler[id];
          const noronlar = Z.noronlar.filter(n => n.tur === "cevap" && (n.karakter === id || (!n.karakter && K.uyeler.noronlar.includes(n.ad)))).map(n => ({ ad: n.ad, aciklama: n.aciklama || "", dosya: n.dosya, evrim: !!n.evrim, ornek: n.ornek || null, itibar: Math.round(Z.sablon.itibar(n.ad) * 100) / 100 }));
          const dosyalar = Object.keys(D).filter(y => y.startsWith("karakterler/" + id + "/")).concat(noronlar.map(n => n.dosya).filter(y => y && !y.startsWith("karakterler/" + id + "/")));
          return { id, kimlik: K.kimlik, hafiza: K.hafiza, baglantilar: K.baglantilar, noronlar, araclar: Object.keys(Z.araclar).filter(a => (Z.aracKaynak[a] || "").startsWith("karakterler/" + id + "/")), dosyalar: Array.from(new Set(dosyalar)) };
        })
      };
    }
    return { yukle, cevapla, geri, evrimAdim, evrimTeklif, teklifSina, teklifUygula, anlik, karantinaEkle, istatistikAyarla, surumler: () => ({ kod: kodSurum, hafiza: hafizaSurum }), saglik, bilgi, dene, ekle, oku, metinSil, harita, odevEkle, soruSil, yerlestir, karakterYaz, noronVer, geriYukle, sorunBirak, isOner, yardimciOner, baglantiGuncelle, kisiGuncelle, get Z() { return Z; }, get H() { return H; }, get sorular() { return sorular; } };
  }
  const ZihinMotor = { Motor, nabizBagla: (fn, sik) => { N.fn = fn; N.sik = !!sik; }, KARANTINA, zihinKur, hafizaOku, sinavYap, uyuyor, norm, HAFIZA, SINAV };
  if (typeof module !== "undefined" && module.exports) module.exports = ZihinMotor; else kok.ZihinMotor = ZihinMotor;
})(typeof self !== "undefined" ? self : this);
