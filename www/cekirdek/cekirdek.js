// cekirdek/cekirdek.js — ÇEKİRDEK: küçük ve değişmez gövde.
// Görevleri: zihni dosyalarından başlatmak, işçiyle konuşmak, kendini geliştirmesini sürdürmek,
// her değişikliği kaydetmek (gelişim günlüğü), sürüm tutmak, bozulursa geri dönmek (güvenli açılış) ve yedek almak.
(function (kok) {
  const TOHUM_SURUM = 8;
  const Z_ON = "zihin/", GUNLUK = "cekirdek/gunluk.json", IST = "cekirdek/istatistik.json", SURUMLER = "cekirdek/surumler.json", ACILIS = "cekirdek/acilis.json", AYAR = "cekirdek/ayarlar.json";
  const json = (y, varsayilan) => { try { const s = Depo.oku(y); return s ? JSON.parse(s) : varsayilan; } catch (e) { return varsayilan; } };
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const olaylar = {};
  const yay = (ad, v) => (olaylar[ad] || []).forEach(f => { try { f(v); } catch (e) { console.error(e); } });

  const C = {
    on(ad, f) { (olaylar[ad] = olaylar[ad] || []).push(f); },
    durum: { hazir: false, sinav: null, noronSayisi: 0, aracSayisi: 0, evrimAdim: 0, kabul: 0, son: "", calisiyor: false },
    ayar: { evrim: true, hiz: "normal", guc: "orta", sesli: false, sonYedek: null }
  };

  // ---------- İşçi ----------
  let isci = null, no = 0; const bekleyen = new Map();
  function isciAc() {
    if (isci) isci.terminate();
    isci = new Worker("zihin-isci.js");
    isci.onmessage = e => { const b = bekleyen.get(e.data.no); if (b) { bekleyen.delete(e.data.no); clearTimeout(b.t); b.coz(e.data); } };
    isci.onerror = e => { console.warn("işçi hatası", e.message); };
  }
  let isciKuyruk = Promise.resolve();
  function iste(tur, veri, ms) {
    const is = () => new Promise(coz => {
      const n = ++no;
      const t = setTimeout(() => { bekleyen.delete(n); coz({ ok: false, zamanAsimi: true, hata: "zaman aşımı" }); }, ms || 6000);
      bekleyen.set(n, { coz, t });
      isci.postMessage(Object.assign({ tur, no: n }, veri));
    });
    const p = isciKuyruk.then(is, is);
    isciKuyruk = p.catch(() => {});
    return p;
  }
  const zihinDosyalari = () => { const o = Depo.hepsi(Z_ON, true); for (const y in o) if (y.startsWith("sohbet/")) delete o[y]; return o; };
  // Sahipsiz evrim dosyalarını uzmanlığına göre karakterlerin klasörüne taşı (bir kez; sonra yeni doğanlar zaten yerinde doğar)
  async function yerlestir() {
    const r = await iste("yerlestir", {}, 60000);
    if (r.ok && r.cevap.sonuc.tasinan) { await yazilariUygula(r.cevap.yazilar); anlikBellek = null; gunlukEkle({ tur: "dogum", duzey: "sistem", baslik: "Nöronlar karakterlere dağıtıldı", ayrinti: r.cevap.sonuc.tasinan + " nöron ve araç, uzmanlığına göre bir karakterin klasörüne yerleşti." }); }
  }
  async function zihinYukle() {
    isciAc();
    const r = await iste("yukle", { dosyalar: zihinDosyalari(), istatistik: json(IST, {}).glia || {}, karantina: (json(KARANTINA_Y, { araclar: [] }).araclar || []) }, 60000);
    if (!r.ok) throw new Error(r.hata);
    durumGuncelle(r.cevap);
    return r.cevap;
  }
  // KURTARMA: zihin yeniden kurulamazsa sırayla son sağlam sürümlere, en son başlangıç koduna döner (hafıza korunur)
  let kurtariliyor = null;
  function zihinKurtar(neden) {
    if (kurtariliyor) return kurtariliyor;
    kurtariliyor = (async () => {
      try { await zihinYukle(); await saglikDenetle(); return true; }
      catch (e) { gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: "Zihin yeniden kurulamadı", ayrinti: neden + " → " + e.message }); }
      const l = json(SURUMLER, []);
      for (let i = l.length - 1; i >= 0; i--) { try { await surumeDon(l[i].no, "Kurtarma: " + neden); await saglikDenetle(); return true; } catch (x) {} }
      for (const yol of Depo.yollar(Z_ON)) if (/\.js$/.test(yol)) await Depo.sil(yol);
      for (const yol in kok.TOHUM) if (/\.js$/.test(yol)) await Depo.yaz(Z_ON + yol, kok.TOHUM[yol]);
      gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: "Başlangıç koduna dönüldü (hafıza korundu)", ayrinti: neden });
      try { await zihinYukle(); return true; } catch (e) { return false; }
    })().finally(() => { kurtariliyor = null; });
    return kurtariliyor;
  }
  const zihinYok = r => !r.ok && /yüklenmedi|of null|of undefined|is not a function/.test(r.hata || "");
  function durumGuncelle(c) {
    if (!c) return;
    if (c.sinav) C.durum.sinav = { gecen: c.sinav.gecen, toplam: c.sinav.toplam };
    if (c.noronSayisi !== undefined) C.durum.noronSayisi = c.noronSayisi;
    if (c.aracSayisi !== undefined) C.durum.aracSayisi = c.aracSayisi;
    yay("durum", C.durum);
  }
  async function yazilariUygula(yazilar) {
    const l = [];
    for (const y in yazilar || {}) l.push(yazilar[y] === null ? Depo.sil(Z_ON + y) : Depo.yaz(Z_ON + y, yazilar[y]));
    await Promise.all(l);
  }

  // ---------- Günlük, istatistik, sürümler ----------
  function gunlukEkle(k) {
    const g = json(GUNLUK, []);
    g.unshift(Object.assign({ t: new Date().toISOString() }, k));
    if (g.length > 500) g.length = 500;
    Depo.yaz(GUNLUK, JSON.stringify(g));
    yay("gunluk", g[0]);
  }
  function kodDosyalari() { const o = {}; for (const y of Depo.yollar(Z_ON)) if (/\.js$/.test(y)) o[y] = Depo.oku(y); return o; }
  function surumAl(neden) {
    const l = json(SURUMLER, []);
    const no = (l.length ? l[l.length - 1].no : 0) + 1;
    l.push({ no, t: new Date().toISOString(), neden, sinav: C.durum.sinav, dosyalar: kodDosyalari() });
    // ilk sürüm (doğum) hep kalır; diğerlerinden son 12'si
    while (l.length > 13) l.splice(1, 1);
    Depo.yaz(SURUMLER, JSON.stringify(l));
    return no;
  }
  async function surumeDon(no, neden) {
    const l = json(SURUMLER, []), s = l.find(x => x.no === no);
    if (!s) throw new Error("sürüm bulunamadı");
    for (const y of Depo.yollar(Z_ON)) if (/\.js$/.test(y) && !(y in s.dosyalar)) await Depo.sil(y);
    for (const y in s.dosyalar) await Depo.yaz(y, s.dosyalar[y]);
    gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: "Sürüm " + no + "'e dönüldü", ayrinti: neden || "" });
    await zihinYukle();
  }

  // ---------- Başlangıç: güvenli açılış ----------
  async function tohumla(sadeceEksikler) {
    let eklenen = 0;
    for (const y in kok.TOHUM) {
      if (sadeceEksikler && Depo.var(Z_ON + y)) continue;
      await Depo.yaz(Z_ON + y, kok.TOHUM[y]); eklenen++;
    }
    return eklenen;
  }
  // Uygulama güncellemesinde sistem dosyalarını yenile; zihnin kendi bulduğu /*ayar*/ değerlerini yeni dosyaya taşı
  async function sistemYukselt() {
    let n = 0;
    for (const y in kok.TOHUM) {
      if (!/\.js$/.test(y)) continue;                    // başlangıç kod dosyaları (sistem, nöronlar, araçlar)
      if (y === "sistem/kurul-agirlik.js") continue;      // Hakem'in öğrendikleri: güncellemede korunur
      const eski = Depo.oku(Z_ON + y); let yeni = kok.TOHUM[y];
      if (!eski || eski === yeni) continue;
      const re = /const\s+([A-Z_0-9]+)\s*=\s*\/\*ayar\*\/(true|false|-?\d+(?:\.\d+)?)/g, deg = {}; let m;
      while ((m = re.exec(eski))) deg[m[1]] = m[2];
      yeni = yeni.replace(/(const\s+([A-Z_0-9]+)\s*=\s*)\/\*ayar\*\/(true|false|-?\d+(?:\.\d+)?)/g, (t, on, ad, v) => on + "/*ayar*/" + (ad in deg ? deg[ad] : v));
      await Depo.yaz(Z_ON + y, yeni); n++;
    }
    return n;
  }
  // LONCA'ya geçiş: başlangıç nöronları karakter klasörlerine taşındı (eski yerleri silinir); kimlik sorusu yeni adla
  async function loncayaGec() {
    for (const y in kok.TOHUM) {
      const m = /^karakterler\/[a-z0-9-]+\/beceriler\/([\w-]+\.js)$/.exec(y); if (!m) continue;
      const eski = Z_ON + "noronlar/cevap/" + m[1];
      if (Depo.var(eski) && !(("noronlar/cevap/" + m[1]) in kok.TOHUM)) await Depo.sil(eski);
    }
    const S = Z_ON + "sinav/sorular.json", l = json(S, null);
    if (Array.isArray(l)) { let d = false; for (const q of l) for (const a of q.adimlar || []) if (a[1] === "Ben Zihin") { a[1] = "Biz Lonca'yız"; d = true; } if (d) Depo.yaz(S, JSON.stringify(l, null, 1)); }
  }
  async function baslat() {
    await Depo.ac();
    karantina = json(KARANTINA_Y, { araclar: [], yontemler: [] }); karantina.araclar = karantina.araclar || []; karantina.yontemler = karantina.yontemler || [];
    C.ayar = Object.assign(C.ayar, json(AYAR, {}));
    { const g = json(GUNLUK, []), t = g.filter(x => !/^Bir deneme takıldı/.test(x.baslik)); if (t.length !== g.length) Depo.yaz(GUNLUK, JSON.stringify(t)); }
    let ilk = false;
    if (!Depo.var(Z_ON + "sistem/beyin.js")) {
      // Yeni kurulum: Belgeler'de önceki zihnin yedeği varsa onunla başla
      const yedek = await Depo.yedek.belgelerdenOku();
      let yuklendi = false;
      if (yedek) { try { await yedektenYukle(yedek, true); yuklendi = true; gunlukEkle({ tur: "yedek", duzey: "koruma", baslik: "Önceki zihin Belgeler'deki yedekten geri geldi" }); } catch (e) {} }
      if (!yuklendi) { await tohumla(false); ilk = true; }
      Depo.yaz("cekirdek/tohum-surum.json", String(TOHUM_SURUM));
    } else if (Depo.oku("cekirdek/tohum-surum.json") !== String(TOHUM_SURUM)) {
      surumAl("Uygulama güncellemesinden önce");
      const n = await tohumla(true), y = await sistemYukselt(); await loncayaGec(); Depo.yaz("cekirdek/tohum-surum.json", String(TOHUM_SURUM));
      if (n || y) gunlukEkle({ tur: "dogum", duzey: "sistem", baslik: "Uygulama güncellendi", ayrinti: (n ? n + " yeni başlangıç dosyası eklendi. " : "") + (y ? y + " başlangıç kod dosyası yenilendi (zihnin kendi ayarları ve kendi yazdıkları korundu)." : "") });
    }
    const acilis = json(ACILIS, {});
    if (acilis.deniyor && acilis.sonSaglam) {
      try { await surumeDon(acilis.sonSaglam, "Önceki açılış yarıda kaldı (güvenli açılış)."); } catch (e) {}
    }
    await Depo.yaz(ACILIS, JSON.stringify(Object.assign(acilis, { deniyor: true })));
    let y;
    try { y = await zihinYukle(); await saglikDenetle(); await yerlestir(); }
    catch (e) {
      // Zihin açılamadı: son sağlam sürüme, o da olmazsa başlangıç koduna dön (hafıza korunur)
      gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: "Zihin açılamadı", ayrinti: e.message });
      const l = json(SURUMLER, []);
      let kurtuldu = false;
      for (let i = l.length - 1; i >= 0 && !kurtuldu; i--) { try { await surumeDon(l[i].no, "Güvenli açılış: zihin açılamadı (" + e.message + ")"); await saglikDenetle(); kurtuldu = true; } catch (x) {} }
      if (!kurtuldu) {
        for (const yol of Depo.yollar(Z_ON)) if (/\.js$/.test(yol)) await Depo.sil(yol);
        for (const yol in kok.TOHUM) if (/\.js$/.test(yol)) await Depo.yaz(Z_ON + yol, kok.TOHUM[yol]);
        gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: "Başlangıç koduna dönüldü (hafıza korundu)" });
        y = await zihinYukle();
      }
    }
    const l = json(SURUMLER, []);
    // Sağlam açılış: kod son sürümden farklıysa bu sağlam hali de sakla (bozulursa buraya dönülür)
    const farkli = !l.length || JSON.stringify(l[l.length - 1].dosyalar) !== JSON.stringify(kodDosyalari());
    const sonSaglam = farkli ? surumAl(ilk ? "Doğum" : l.length ? "Sağlam açılış" : "İlk sağlam hal") : l[l.length - 1].no;
    await Depo.yaz(ACILIS, JSON.stringify({ deniyor: false, sonSaglam: l.length ? sonSaglam : sonSaglam, tarih: new Date().toISOString() }));
    if (ilk) gunlukEkle({ tur: "dogum", duzey: "sistem", baslik: "Lonca kuruldu", ayrinti: C.durum.noronSayisi + " nöron, " + C.durum.aracSayisi + " araç, sınav " + C.durum.sinav.gecen + "/" + C.durum.sinav.toplam });
    const ist = json(IST, {}); C.durum.evrimAdim = ist.adim || 0; C.durum.kabul = ist.kabul || 0;
    C.durum.hazir = true; yay("durum", C.durum); durumTazele();
    if (!Depo.yerli) for (const h of json(HAT, [])) webKur(h);
    sonIst = json(IST, {}).glia || null;
    evrimBaslat();
    setInterval(() => otomatikYedek(false), 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { Depo.bekle(); otomatikYedek(true); } });
    return C.durum;
  }
  async function saglikDenetle() {
    const r = await iste("saglik", {}, 8000);
    if (!r.ok) throw new Error("sağlık sınaması: " + r.hata);
    durumGuncelle(r.cevap);
    return r.cevap;
  }

  // ---------- Konuşma ----------
  const gun = () => new Date().toISOString().slice(0, 10);
  function sohbetEkle(k) {
    const y = Z_ON + "sohbet/" + gun() + ".json", l = json(y, []);
    l.push(k); Depo.yaz(y, JSON.stringify(l));
  }
  // Konuşmalar kanallara ayrılır: "masa" = Lonca masası (herkes), karakter id'si = o karakterle birebir
  const kanalOf = k => k.kanal || "masa";
  function sohbetGecmisi(kac, kanal) {
    const gunler = Depo.yollar(Z_ON + "sohbet/").sort().reverse(); let l = [];
    for (const g of gunler) { l = json(g, []).filter(x => !kanal || kanalOf(x) === kanal).concat(l); if (l.length >= kac) break; }
    return l.slice(-kac);
  }
  // Son mesajlar (kanal listesinde önizleme ve okunmamış sayısı için)
  function kanalOzeti() {
    const gunler = Depo.yollar(Z_ON + "sohbet/").sort().reverse().slice(0, 7), o = {};
    for (const g of gunler) for (const x of json(g, [])) { const k = kanalOf(x); if (!o[k] || o[k].t < x.t) o[k] = x; }
    return o;
  }
  // Lonca masasına karakterlerin kendi aralarındaki konuşmaları (yardım ilanları, sonuçlar) düşer
  function masaYaz(karakter, metin, ek) {
    const k = Object.assign({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kanal: "masa", kim: "karakter", karakter, metin, t: new Date().toISOString(), tur: "pano" }, ek || {});
    sohbetEkle(k); yay("sohbet", k); return k;
  }
  let mesgul = 0;
  // Mesajına cevap: önce (birebirde) yönlendirme, sonra konuşan karakterin cevabı, ardından öteki karakterlerin eklemeleri
  async function cevapla(mesaj, kanal) {
    mesgul++;
    kanal = kanal || "masa";
    try {
      const zaman = new Date().toISOString(), karakter = kanal === "masa" ? null : kanal;
      let r = await iste("cevapla", { mesaj, zaman, karakter }, 8000);
      if (!r.ok) {
        if (r.zamanAsimi || zihinYok(r)) {
          gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: r.zamanAsimi ? "Cevap verirken takıldı" : "Zihin çalışmıyordu", ayrinti: r.hata + " — yeniden kuruluyor." });
          if (await zihinKurtar(r.hata)) { const r2 = await iste("cevapla", { mesaj, zaman, karakter }, 8000); if (r2.ok) r = r2; }
        }
        if (!r.ok) return { mesajlar: [{ kim: "sistem", metin: "Bir sorun oldu, düşünemedim (" + r.hata + "). Tekrar dener misin?" }], hata: true };
      }
      await yazilariUygula(r.cevap.yazilar);
      const s = r.cevap.sonuc;
      const id = "m" + Date.now().toString(36), t = () => new Date().toISOString();
      sohbetEkle({ id: id + "s", kanal, kim: "sen", metin: mesaj, t: zaman });
      const mesajlar = [];
      if (s.yonlendiren) { const y = { id: id + "y", kanal, kim: "karakter", karakter: s.yonlendiren.karakter, metin: s.yonlendiren.metin, t: t(), tur: "yonlendirme" }; sohbetEkle(y); mesajlar.push(y); }
      const ana = { id, kanal, kim: "karakter", karakter: s.karakter || null, metin: s.cevap, t: t(), noron: s.noron, guven: s.guven, anlamadi: !!s.anlamadi, kalip: s.kalip, soru: mesaj, adaylar: s.adaylar, algi: s.algi };
      sohbetEkle(Object.assign({}, ana, { adaylar: undefined, algi: undefined })); mesajlar.push(ana);
      (s.ekler || []).forEach((e, i) => {
        const yan = { id: id + "e" + i, kanal, kim: "karakter", karakter: e.karakter, metin: e.cevap, t: t(), noron: e.noron || null, guven: e.guven, soru: e.tur === "katilim" ? undefined : mesaj, yanit: e.yanit, tur: e.tur };
        sohbetEkle(yan); mesajlar.push(yan);
      });
      let eylemSonuc = null;
      if (s.eylem && s.eylem.tur === "hatirlat") eylemSonuc = await hatirlatKur(s.eylem);
      return { mesajlar, eylemSonuc, cevap: s.cevap, karakter: s.karakter };
    } finally { mesgul--; }
  }
  async function geriBildir(g) {
    mesgul++;
    try {
      let r = await iste("geri", { g }, 8000);
      if (!r.ok && (r.zamanAsimi || zihinYok(r)) && await zihinKurtar(r.hata)) r = await iste("geri", { g }, 8000);
      if (!r.ok) return { cevap: "Geri bildirimi kaydedemedim: " + r.hata };
      await yazilariUygula(r.cevap.yazilar);
      // sohbet kaydında işaretle
      const y = Z_ON + "sohbet/" + gun() + ".json", l = json(y, []), m = l.find(x => x.id === g.id);
      if (m) { m.geri = g.tur; if (g.dogru) m.dogru = g.dogru; Depo.yaz(y, JSON.stringify(l)); }
      const tur = { iyi: "👍 beğendin", kotu: "👎 beğenmedin", duzelt: "✎ doğrusunu öğrettin" }[g.tur];
      gunlukEkle({ tur: "ogrenme", duzey: "öğrenme", baslik: tur + ": \"" + kisalt(g.mesaj, 40) + "\"", ayrinti: g.dogru ? "Doğrusu: " + kisalt(g.dogru, 80) + " — sınav sorusu oldu; kural bulmaya çalışacağım." : g.tur === "kotu" ? "Bu cevabı bir daha vermemek sınavıma eklendi." : "Bu cevap sınavıma eklendi." });
      const s = await iste("bilgi", {}, 8000); if (s.ok) { durumGuncelle({ sinav: s.cevap.sinav }); C.durum.sorunlar = s.cevap.sorunlar; yay("durum", C.durum); }
      return r.cevap.sonuc;
    } finally { mesgul--; }
  }
  const kisalt = (s, n) => (s = String(s)).length > n ? s.slice(0, n - 1) + "…" : s;

  // ---------- Kendi kendine gelişme: AYNI ANDA ÇALIŞAN İŞÇİLER ve BEKÇİ ----------
  // Konuşma işçisi gerçek zihindir; seninle konuşur ve önerileri kabul eder. Çalışma işçileri zihnin kopyasıyla
  // aynı anda, süre sınırı olmadan öneri üretip sınar. Her işçi çalışırken nabız gönderir.
  // BEKÇİ: nabzı kesilen işçi için önce YARDIM ister (yerine yardımcı işçi açılır, iş sürer; takılana ek süre verilir),
  // ek sürede kendine gelmezse işçi SONLANDIRILIR; takılmaya sebep olan araç ya da yöntem KARANTİNAYA alınır.
  const TAKILMALAR = "cekirdek/takilmalar.json", KARANTINA_Y = "cekirdek/karantina.json";
  const HIZ = { yavas: { butce: 400, ara: 2500 }, normal: { butce: 600, ara: 600 }, hizli: { butce: 1000, ara: 100 } };
  let TAKILMA_MS = 20000, EK_SURE_MS = 30000;
  const cekirdekSayisi = () => (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4;
  const GUC = () => ({ dusuk: 1, orta: 2, yuksek: Math.max(2, Math.min(4, cekirdekSayisi() - 1)) });
  const isciler = []; let isciNo = 0, isNo = 0;
  let karantina = json(KARANTINA_Y, { araclar: [], yontemler: [] });
  let anlikBellek = null, anlikAliniyor = null, sonIst = null;
  function karantinaKaydet() { Depo.yaz(KARANTINA_Y, JSON.stringify(karantina)); }
  function takilmaEkle(k) { const l = json(TAKILMALAR, []); l.unshift(Object.assign({ t: new Date().toISOString() }, k)); if (l.length > 50) l.length = 50; Depo.yaz(TAKILMALAR, JSON.stringify(l)); yay("isciler", isciOzet()); }
  function isciOzet() {
    return isciler.map(I => {
      const A = I.atama;
      return { id: I.id, ad: I.ad, durum: I.durum, yardimci: !!I.yardimciIcin, nabiz: Date.now() - I.sonNabiz, yer: I.yer,
        atama: A ? { karakter: A.karakter, yardimci: A.yardimci || null, sorun: A.sorun ? { id: A.sorun.id, mesaj: A.sorun.mesaj } : null, bosta: !!A.bosta, sure: Date.now() - new Date(A.bas).getTime(), son: A.son || "" } : null };
    });
  }
  // ---------- KARAKTERLERİN İŞLERİ: her çalışma işçisi bir karakteri bir sorun üzerinde çalıştırır ----------
  // Karakter sorunu çözene ya da sen "bırak" diyene kadar o sorunda kalır (süre sınırı yok). Takılırsa Lonca masasında
  // yardım ister; uzmanlığı ve bağlantısı en uygun karakter yardıma gelir. İşe yarayan yardım ikisinin bağını güçlendirir.
  const ISLER = "cekirdek/isler.json", YARDIM_ESIGI = 25;
  const kAd = id => ((C.durum.karakterler || []).find(k => k.id === id) || {}).ad || id;
  function islerKaydet() { Depo.yaz(ISLER, JSON.stringify(isciler.filter(I => I.atama && !I.yardimciIcin).map(I => I.atama))); }
  let bekleyenAtamalar = null, bostaSira = 0;
  async function isAta(I) {
    if (bekleyenAtamalar === null) bekleyenAtamalar = json(ISLER, []).filter(a => a && a.karakter);
    const mesgulS = isciler.filter(x => x !== I && x.atama && x.atama.sorun).map(x => x.atama.sorun.id);
    const mesgulK = isciler.filter(x => x !== I && x.atama).map(x => x.atama.karakter);
    while (bekleyenAtamalar.length) { const a = bekleyenAtamalar.shift(); if (!a.sorun || !mesgulS.includes(a.sorun.id)) return a; }
    const r = await iste("isOner", { mesgulSorunlar: mesgulS, mesgulKarakterler: mesgulK, sira: bostaSira++ }, 15000);
    if (!r.ok || !r.cevap || !r.cevap.karakter) return null;
    const o = r.cevap, a = { karakter: o.karakter, sorun: o.sorun || null, bosta: !!o.bosta, bas: new Date().toISOString(), deneme: 0, basarisiz: 0, yardimci: null, yardimciBasarisiz: 0, yardimEden: [] };
    // (masayı kalabalık etmemek için "alıyorum" yazılmaz; işler Gelişim sayfasında görünür)
    return a;
  }
  async function isSonucu(I, A, T, u) {
    const s = u.sonuc || {};
    if (A.bosta) { A.deneme++; A.son = s.baslik || ""; if (A.deneme >= 5) I.atama = null; return; }
    const cozuldu = s.odakCozuldu || T.odakCozuldu;
    if (cozuldu || T.odakYok || s.odakYok) {
      if (cozuldu) {
        const yardimla = A.yardimci && T.karakter === A.yardimci && s.kabul;
        if (yardimla) {
          await iste("baglantiGuncelle", { a: A.karakter, b: A.yardimci, delta: 1 }, 8000).then(r => r.ok && yazilariUygula(r.cevap.yazilar));
          masaYaz(A.yardimci, "Çözdüm! “" + kisalt(A.sorun.mesaj, 50) + "” artık doğru cevaplanıyor.", { tur: "is", yanitlanan: A.karakter });
          masaYaz(A.karakter, "Sağ ol " + kAd(A.yardimci) + ", birlikte çözdük.", { tur: "is" });
        } else if (!A.sorun.kendi) masaYaz(A.karakter, "“" + kisalt(A.sorun.mesaj, 60) + "” sorununu çözdüm. ✓", { tur: "is" });   // kendi verdiği ödevler masaya yazılmaz
      }
      I.atama = null; islerKaydet(); return;
    }
    A.deneme++; A.son = s.baslik || "";
    const deneyen = T.karakter || A.karakter;
    if (!s.kabul) { if (deneyen === A.yardimci) A.yardimciBasarisiz++; else A.basarisiz++; }
    // Takıldı: yardım iste
    if (!A.yardimci && A.basarisiz >= YARDIM_ESIGI) {
      const r = await iste("yardimciOner", { sorunId: A.sorun.id, sahip: A.karakter, haric: A.yardimEden || [] }, 8000);
      const y = r.ok ? r.cevap : null;
      masaYaz(A.karakter, "“" + kisalt(A.sorun.mesaj, 60) + "” sorununda takıldım. Yardım edebilecek var mı?", { tur: "yardim" });
      if (y) { A.yardimci = y; A.yardimciBasarisiz = 0; masaYaz(y, "Ben bakayım " + kAd(A.karakter) + ".", { tur: "yardim", yanitlanan: A.karakter }); }
      A.basarisiz = 0;
    }
    // Yardımcı da çözemedi: teşekkür edip ayrılır; sorun sahibinde kalır, sonra başka biri yardıma gelebilir
    if (A.yardimci && A.yardimciBasarisiz >= YARDIM_ESIGI) {
      masaYaz(A.yardimci, "Ben de çözemedim, kusura bakma " + kAd(A.karakter) + ". Sende kalsın.", { tur: "yardim", yanitlanan: A.karakter });
      A.yardimEden = (A.yardimEden || []).concat([A.yardimci]).slice(-8); A.yardimci = null; A.yardimciBasarisiz = 0;
    }
    islerKaydet();
  }
  // Sen "bırak" dersen karakter o sorunu bırakır; sorun "bırakılanlar"a geçer, istersen yeniden açabilirsin
  async function isBirak(isciId) {
    const I = isciler.find(x => x.id === isciId); if (!I || !I.atama) return false;
    const A = I.atama; I.atama = null;
    for (const x of isciler) if (x.atama === A) x.atama = null;
    if (A.sorun) {
      const r = await iste("sorunBirak", { id: A.sorun.id, birak: true }, 8000); if (r.ok) await yazilariUygula(r.cevap.yazilar);
      masaYaz(A.karakter, "Doktor Bey'in isteğiyle “" + kisalt(A.sorun.mesaj, 60) + "” sorununu bıraktım.", { tur: "is" });
      anlikBellek = null;
    }
    islerKaydet(); durumTazele(); yay("isciler", isciOzet());
    return true;
  }
  async function sorunDevam(id) { const r = await iste("sorunBirak", { id, birak: false }, 8000); if (r.ok) { await yazilariUygula(r.cevap.yazilar); anlikBellek = null; durumTazele(); } return r.ok; }
  function calismaIsciAc(ad) {
    const I = { id: ++isciNo, ad: ad || ("İşçi " + isciNo), w: new Worker("zihin-isci.js"), bekleyen: new Map(), no: 0, durum: "açılıyor", base: null, yukT: 0, sonNabiz: Date.now(), yer: "", is: null, tamam: 0, kabul: 0 };
    I.w.onmessage = e => {
      const d = e.data;
      if (d.nabiz) { I.sonNabiz = Date.now(); I.yer = d.yer; if (/^karantina: /.test(d.yer)) karantinayaAl("arac", d.yer.slice(11), "çok yavaş çalıştı"); if (I.durum === "yardım" && !I.yardimciIcin) { /* kendine geliyor */ } return; }
      const b = I.bekleyen.get(d.no); if (b) { I.bekleyen.delete(d.no); b(d); }
    };
    I.w.onerror = e => { console.warn("çalışma işçisi hatası", e.message); };
    I.istek = (tur, veri) => new Promise(coz => { const n = ++I.no; I.bekleyen.set(n, coz); I.sonNabiz = Date.now(); I.w.postMessage(Object.assign({ tur, no: n, is: I.is && I.is.id }, veri)); });
    I.istek("rol", { rol: "calisma" });
    isciler.push(I);
    return I;
  }
  function isciKapat(I, neden) {
    I.kapandi = true; try { I.w.terminate(); } catch (e) {}
    for (const [, coz] of I.bekleyen) coz({ ok: false, sonlandi: true, hata: neden || "sonlandırıldı" });
    I.bekleyen.clear();
    const i = isciler.indexOf(I); if (i >= 0) isciler.splice(i, 1);
    yay("isciler", isciOzet());
  }
  function karantinayaAl(tur, ad, neden) {
    const l = tur === "arac" ? karantina.araclar : karantina.yontemler;
    if (!ad || l.includes(ad)) return;
    l.push(ad); karantinaKaydet();
    gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: (tur === "arac" ? "Araç" : "Yöntem") + " karantinaya alındı: " + ad, ayrinti: neden + ". Bundan sonra kullanılmayacak; evrim isterse onu silip yerine daha iyisini yazabilir." });
    if (tur === "arac") iste("karantina", { liste: [ad] }, 8000);
  }
  // Konuşma işçisinin anlık kopyası (çalışma işçileri bununla kurulur); zihin değişmediyse yeniden alınmaz
  async function guncelAnlik() {
    if (anlikAliniyor) return anlikAliniyor;
    anlikAliniyor = (async () => {
      const s = await iste("surumler", {}, 8000);
      if (anlikBellek && s.ok && s.cevap.kod === anlikBellek.base.kod && Date.now() - anlikBellek.t < 60000) return anlikBellek;
      const r = await iste("anlik", {}, 20000);
      if (!r.ok) throw new Error(r.hata);
      anlikBellek = Object.assign({ t: Date.now() }, r.cevap);
      return anlikBellek;
    })().finally(() => { anlikAliniyor = null; });
    return anlikAliniyor;
  }
  async function isciYukle(I, a) {
    I.durum = "zihni kopyalıyor"; I.is = { id: ++isNo, baslik: "zihnin kopyasını kuruyor", bas: Date.now() }; yay("isciler", isciOzet());
    const r = await I.istek("yukle", { dosyalar: a.dosyalar, istatistik: sonIst || a.istatistik, base: a.base, karantina: karantina.araclar });
    if (!r.ok) throw new Error(r.hata);
    I.base = a.base; I.yukT = a.t;
  }
  const yontemYasak = () => karantina.yontemler;
  async function isciDongusu(I) {
    let bos = false;
    while (!I.kapandi) {
      const h = HIZ[C.ayar.hiz] || HIZ.normal;
      await bekle(bos ? 5000 : h.ara);
      if (I.kapandi) return;
      if (!C.ayar.evrim || (typeof document !== "undefined" && document.hidden) || !C.durum.hazir) { I.durum = "dinleniyor"; I.is = null; yay("isciler", isciOzet()); continue; }
      try {
        const a = await guncelAnlik();
        if (!I.base || I.base.kod !== a.base.kod || I.yukT < a.t) await isciYukle(I, a);
        if (I.kapandi) return;
        if (!I.atama) { I.atama = await isAta(I); islerKaydet(); }
        const A = I.atama;
        if (!A) { bos = true; continue; }
        // yardımcı varsa sırayla bir sahibi, bir yardımcısı dener
        const deneyen = A.yardimci && A.deneme % 2 === 1 ? A.yardimci : A.karakter;
        const odak = A.bosta ? { karakter: deneyen, bosta: true } : { karakter: deneyen, sahip: A.karakter, sorun: A.sorun.id };
        I.durum = "çalışıyor"; I.is = { id: ++isNo, baslik: A.bosta ? kAd(deneyen) + " boşta: kendine iş arıyor" : kAd(deneyen) + ": “" + kisalt(A.sorun.mesaj, 40) + "”", bas: Date.now() }; yay("isciler", isciOzet());
        const r = await I.istek("teklif", { butce: h.butce, sinirsiz: true, istatistik: sonIst, karantina: karantina.araclar, yasakYontem: yontemYasak(), odak });
        if (I.kapandi && !r.ok) return;
        if (!r.ok) { if (r.sonlandi) return; I.durum = "hata"; await bekle(2000); continue; }
        let T = r.cevap;
        I.is.baslik = T.p && T.p.baslik ? T.p.baslik : T.baslik || "öneri";
        // Kabul kapısı (konuşma işçisinde); zihin bu arada değiştiyse öneri yeni haliyle yeniden sınanır
        let u = await iste("teklifUygula", { teklif: T }, 20000);
        for (let k = 0; k < 2 && u.ok && u.cevap.yenidenSina; k++) {
          const a2 = await guncelAnlik(); await isciYukle(I, a2);
          I.durum = "yeniden sınıyor"; yay("isciler", isciOzet());
          const s2 = await I.istek("sina", { p: u.cevap.p, sinirsiz: true, karantina: karantina.araclar });
          if (!s2.ok) break;
          T = Object.assign({}, T, { p: u.cevap.p, hafizaFark: null }, s2.cevap);
          u = await iste("teklifUygula", { teklif: T }, 20000);
        }
        if (!u.ok) { if (u.zamanAsimi || zihinYok(u)) await zihinKurtar(u.hata); continue; }
        if (u.cevap.istatistik) sonIst = u.cevap.istatistik;
        if (u.cevap.sonuc && u.cevap.sonuc.kabul) { I.kabul++; anlikBellek = null; }
        I.tamam++;
        bos = !!(u.cevap.sonuc && u.cevap.sonuc.bekle);
        await evrimSonucu(u.cevap);
        if (I.atama === A) await isSonucu(I, A, T, u.cevap);
        if (bos && A.bosta) I.atama = null;
      } catch (e) { console.warn(e); await bekle(3000); }
      finally { if (!I.kapandi) { I.durum = "boşta"; I.is = null; yay("isciler", isciOzet()); } }
    }
  }
  // BEKÇİ: nabız denetimi
  function bekci() {
    const simdi = Date.now();
    for (const I of isciler.slice()) {
      if (!I.is || I.kapandi) continue;
      const sessiz = simdi - I.sonNabiz;
      if (I.durum !== "yardım" && sessiz > TAKILMA_MS) {
        // 1) Yardım iste: yerine yardımcı işçi açılır, iş sürer; takılana ek süre
        I.durum = "yardım"; I.yardimT = simdi; I.takildigiYer = I.yer;
        const hedef = GUC()[C.ayar.guc] || GUC().orta;
        if (isciler.length < hedef * 2) { const Y = calismaIsciAc(I.ad.replace(/ \(yardımcı\)$/, "") + " (yardımcı)"); Y.yardimciIcin = I.id; Y.atama = I.atama; isciDongusu(Y); I.yardimci = Y; }
        gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: I.ad + " takıldı, yardım istedi", ayrinti: "Son yeri: " + (I.yer || "bilinmiyor") + ". " + (I.yardimci ? "Yerine yardımcı işçi çalışmaya başladı; " : "") + "takılan işçiye " + Math.round(EK_SURE_MS / 1000) + " sn ek süre verildi." });
        yay("isciler", isciOzet());
      } else if (I.durum === "yardım") {
        if (sessiz < 3000) {
          // kendine geldi: yardımcıya gerek kalmadı
          I.durum = "çalışıyor"; if (I.yardimci && !I.yardimci.kapandi) isciKapat(I.yardimci, "yardıma gerek kalmadı");
          takilmaEkle({ isci: I.ad, yer: I.takildigiYer, sonuc: "kendine geldi" });
        } else if (simdi - I.yardimT > EK_SURE_MS) {
          // 2) Düzelmedi: sonlandır, sebebi karantinaya al, yardımcı yerini alır
          const yer = I.takildigiYer || "";
          isciKapat(I, "takıldı ve düzelmedi");
          let sonuc = "sonlandırıldı";
          let m;
          // Suçlu yalnızca iki ayrı takılmada aynı yer görülürse karantinaya alınır (tek seferde masum bir aracı cezalandırmamak için)
          if ((m = /^araç: (.+)$/.exec(yer)) && takilmaSayisi(yer) >= 1) { karantinayaAl("arac", m[1], "işçiyi iki kez takılttı"); sonuc += "; araç karantinada: " + m[1]; }
          else if ((m = /^glia: (.+)$/.exec(yer)) && takilmaSayisi(yer) >= 1) { karantinayaAl("yontem", m[1].split(/[ :]/)[0], "iki kez takıldı"); sonuc += "; yöntem karantinada"; }
          takilmaEkle({ isci: I.ad, yer, sonuc });
          if (I.yardimci && !I.yardimci.kapandi) { I.yardimci.yardimciIcin = null; I.yardimci.ad = I.ad; }
          gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: I.ad + " sonlandırıldı", ayrinti: "Yardıma rağmen " + Math.round((simdi - I.yardimT + TAKILMA_MS) / 1000) + " sn yanıt vermedi. Son yeri: " + (yer || "bilinmiyor") + ". İşini yardımcısı sürdürüyor." });
        }
      }
    }
    isciSayisiniAyarla();
    yay("isciler", isciOzet());
  }
  const takilmaSayisi = yer => json(TAKILMALAR, []).filter(x => x.yer === yer).length;
  function isciSayisiniAyarla() {
    const hedef = GUC()[C.ayar.guc] || GUC().orta;
    const calisan = isciler.filter(I => !I.kapandi && I.durum !== "yardım");
    for (let i = calisan.length; i < hedef; i++) isciDongusu(calismaIsciAc());
    const fazla = calisan.filter(I => !I.yardimciIcin).slice(hedef);
    for (const I of fazla) if (!I.is || I.durum === "dinleniyor" || I.durum === "boşta") isciKapat(I, "çalışma gücü azaltıldı");
  }
  function evrimBaslat() { isciSayisiniAyarla(); setInterval(bekci, 2000); }
  async function evrimSonucu(c) {
    const s = c.sonuc, ist = json(IST, {});
    if (s.bekle) { C.durum.son = s.baslik; await yazilariUygula(c.yazilar); yay("durum", C.durum); return; }
    ist.adim = (ist.adim || 0) + 1; ist.glia = c.istatistik;
    C.durum.evrimAdim = ist.adim; C.durum.son = s.baslik ? (s.kabul ? "✓ " : "✗ ") + s.baslik + (s.kabul ? "" : s.sebep ? " — " + s.sebep : "") : C.durum.son;
    // hafıza yazıları (sayaçlar) her durumda
    const kodYazisi = {}, hafizaYazisi = {};
    for (const y in c.yazilar || {}) (/\.js$/.test(y) ? kodYazisi : hafizaYazisi)[y] = c.yazilar[y];
    await yazilariUygula(hafizaYazisi);
    if (s.kabul) {
      ist.kabul = (ist.kabul || 0) + 1; C.durum.kabul = ist.kabul;
      const yapisal = Object.keys(kodYazisi).some(y => y.startsWith("sistem/"));
      // Sürüm: yapı/sistem değişikliğinden önce ve her 10 kabulde bir
      let oncekiSurum = null;
      if (yapisal || ist.kabul % 10 === 1) oncekiSurum = surumAl("Değişiklikten önce: " + s.baslik);
      karakterSurumuKaydet(kodYazisi, s.baslik);
      await yazilariUygula(kodYazisi);
      durumTazele();
      C.durum.sinav = { gecen: s.puanSonra, toplam: s.toplam };
      if (s.noronSayisi) { C.durum.noronSayisi = s.noronSayisi; C.durum.aracSayisi = s.aracSayisi; }
      ist.kesif = (ist.kesif || 0) + (s.tur === "kesif" ? 1 : 0);
      const onemli = s.tur !== "kesif" && !(s.tur === "budama" && /kesif/.test(s.baslik));
      if (onemli) gunlukEkle({ tur: "evrim", duzey: s.duzey || "nöron", karakter: s.karakter || null, baslik: s.baslik, ayrinti: s.ayrinti + (s.cozulen && s.cozulen.length ? " · Artık çözebildiği: " + s.cozulen.map(x => "\"" + kisalt(x, 40) + "\"").join(", ") : ""), puan: s.puanOnce + "→" + s.puanSonra + "/" + s.toplam, dosyalar: s.dosyalar });
      ist.sinavGecmisi = (ist.sinavGecmisi || []).concat([{ t: new Date().toISOString(), g: s.puanSonra, n: s.toplam }]).slice(-200);
      if (yapisal) {
        try { await saglikDenetle(); }
        catch (e) { if (oncekiSurum) await surumeDon(oncekiSurum, "Yapı değişikliği sağlık sınamasını geçemedi: " + e.message); }
      }
      if (oncekiSurum) { const a = json(ACILIS, {}); a.sonSaglam = oncekiSurum; Depo.yaz(ACILIS, JSON.stringify(a)); }
    }
    Depo.yaz(IST, JSON.stringify(ist));
    yay("evrim", s); yay("durum", C.durum);
  }

  // ---------- Yedek ----------
  function yedekMetni() {
    return JSON.stringify({ tur: "zihin-yedek", surum: 1, tarih: new Date().toISOString(), dosyalar: Object.assign(Depo.hepsi(Z_ON), { [GUNLUK]: Depo.oku(GUNLUK), [IST]: Depo.oku(IST) }) });
  }
  async function otomatikYedek(zorla) {
    if (!Depo.yerli || !C.durum.hazir) return;
    const son = C.ayar.sonYedek ? Date.parse(C.ayar.sonYedek) : 0;
    if (Date.now() - son < (zorla ? 10 : 30) * 60 * 1000) return;
    try {
      const tarihli = !C.ayar.sonTarihliYedek || Date.now() - Date.parse(C.ayar.sonTarihliYedek) > 7 * 864e5;
      if (await Depo.yedek.belgelereYaz(yedekMetni(), tarihli)) {
        C.ayar.sonYedek = new Date().toISOString(); if (tarihli) C.ayar.sonTarihliYedek = C.ayar.sonYedek; ayarKaydet();
        C.ayar.yedekHatasi = null;
      }
    } catch (e) { C.ayar.yedekHatasi = e.message || String(e); ayarKaydet(); }
  }
  async function yedekAl() {
    await Depo.bekle();
    const m = yedekMetni();
    let belgeler = false;
    try { belgeler = await Depo.yedek.belgelereYaz(m, true); } catch (e) { C.ayar.yedekHatasi = e.message; }
    const p = await Depo.yedek.paylas(m).catch(e => "paylaşılamadı: " + e.message);
    C.ayar.sonYedek = new Date().toISOString(); ayarKaydet();
    gunlukEkle({ tur: "yedek", duzey: "koruma", baslik: "Yedek alındı", ayrinti: (belgeler ? "Belgeler/Zihin klasörüne yazıldı; " : "") + p });
    return { belgeler, paylasim: p, boyut: m.length };
  }
  async function yedektenYukle(metin, sessiz) {
    const v = JSON.parse(metin);
    if (v.tur !== "zihin-yedek" || !v.dosyalar || !v.dosyalar[Z_ON + "sistem/beyin.js"]) throw new Error("Bu bir Zihin yedeği değil.");
    if (!sessiz) surumAl("Yedek yüklenmeden önceki hal");
    for (const y of Depo.yollar(Z_ON)) if (!(y in v.dosyalar)) await Depo.sil(y);
    for (const y in v.dosyalar) if (v.dosyalar[y] !== null && v.dosyalar[y] !== undefined) await Depo.yaz(y, v.dosyalar[y]);
    await Depo.yaz(ACILIS, JSON.stringify({ deniyor: false }));
    await Depo.bekle();
  }
  async function sifirla() {
    await yedekAl().catch(() => {});
    for (const y of Depo.yollar("")) await Depo.sil(y);
    await Depo.bekle();
  }
  // ---------- HATIRLATICI: telefona gerçek bildirim ----------
  const HAT = "cekirdek/hatirlatmalar.json", webZaman = {};
  async function hatirlatKur(e) {
    const l = json(HAT, []).filter(h => Date.parse(h.zaman) > Date.now() - 86400000);
    l.push({ id: e.id, zaman: e.zaman, metin: e.metin }); Depo.yaz(HAT, JSON.stringify(l));
    try {
      if (Depo.yerli) {
        const LN = Depo.eklenti("LocalNotifications"); if (!LN) throw new Error("bildirim eklentisi yok");
        const izin = await LN.requestPermissions(); if (izin && izin.display && izin.display !== "granted") throw new Error("bildirim izni verilmedi");
        await LN.schedule({ notifications: [{ id: e.id, title: "Zihin hatırlatıyor", body: e.metin, schedule: { at: new Date(e.zaman), allowWhileIdle: true } }] });
        return { ok: true };
      }
      webKur(e);
      return { ok: true, not: "Tarayıcıda: bildirim yalnızca uygulama açıkken çıkar." };
    } catch (x) { return { ok: false, hata: x.message || String(x) }; }
  }
  function webKur(e) {
    const ms = Date.parse(e.zaman) - Date.now(); if (ms <= 0 || ms > 2147483000 || webZaman[e.id]) return;
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
    webZaman[e.id] = setTimeout(() => {
      try { if ("Notification" in window && Notification.permission === "granted") new Notification("Zihin hatırlatıyor", { body: e.metin }); } catch (x) {}
      yay("hatirlatma", e);
    }, ms);
  }
  async function hatirlatIptal(id) {
    Depo.yaz(HAT, JSON.stringify(json(HAT, []).filter(h => h.id !== id)));
    clearTimeout(webZaman[id]); delete webZaman[id];
    if (Depo.yerli) { try { await Depo.eklenti("LocalNotifications").cancel({ notifications: [{ id }] }); } catch (x) {} }
  }
  const hatirlatmalar = () => json(HAT, []).filter(h => Date.parse(h.zaman) > Date.now()).sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman));

  // ---------- SES: dinleme (konuşmayı yazıya) ve sesli okuma ----------
  async function dinle() {
    if (Depo.yerli) {
      const SR = Depo.eklenti("SpeechRecognition"); if (!SR) throw new Error("ses tanıma eklentisi yok");
      try { await SR.requestPermissions(); } catch (x) {}
      const r = await SR.start({ language: "tr-TR", maxResults: 1, prompt: "Zihin dinliyor…", partialResults: false, popup: true });
      return (r && r.matches && r.matches[0]) || "";
    }
    const T = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!T) throw new Error("Bu tarayıcı ses tanımayı desteklemiyor.");
    return new Promise((coz, red) => {
      const r = new T(); r.lang = "tr-TR"; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = e => coz(e.results[0][0].transcript); r.onerror = e => red(new Error(e.error || "dinlenemedi")); r.onend = () => coz("");
      r.start();
    });
  }
  async function seslendir(metin) {
    metin = String(metin || "").replace(/[•✦★]/g, "").slice(0, 1500);
    if (Depo.yerli) { const T = Depo.eklenti("TextToSpeech"); if (T) { try { await T.stop(); } catch (x) {} return T.speak({ text: metin, lang: "tr-TR", rate: 1.0 }).catch(() => {}); } }
    if ("speechSynthesis" in window) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(metin); u.lang = "tr-TR"; speechSynthesis.speak(u); } catch (x) {} }
  }
  const sesVar = () => Depo.yerli || "speechSynthesis" in window;
  const dinlemeVar = () => Depo.yerli || !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  // ---------- METİN OKUMA ----------
  // KÜTÜPHANE: kitabı konusuna en uygun karakter (ya da senin seçtiğin) okur; ne öğrendiğini Lonca masasına yazar
  async function oku(baslik, metin, okuyan) {
    mesgul++;
    try {
      const r = await iste("oku", { baslik, metin, okuyan }, 120000);
      if (!r.ok) return { hata: r.zamanAsimi ? "Kitap çok uzun sürdü." : r.hata };
      await yazilariUygula(r.cevap.yazilar); anlikBellek = null;
      const s = r.cevap.sonuc;
      if (!s.hata) {
        gunlukEkle({ tur: "ogrenme", duzey: "öğrenme", karakter: s.okuyan, baslik: "Kitap okudu: " + s.baslik, ayrinti: s.cumleSayisi + " cümle · " + s.tanimlar.length + " yeni tanım" + (s.tanimlar.length ? " (" + s.tanimlar.slice(0, 6).join(", ") + ")" : "") });
        masaYaz(s.okuyan || "orion", "📚 \"" + s.baslik + "\" kitabını okudum: " + s.cumleSayisi + " cümle" + (s.tanimlar.length ? ", " + s.tanimlar.length + " yeni tanım öğrendim (" + s.tanimlar.slice(0, 5).join(", ") + (s.tanimlar.length > 5 ? "…" : "") + ")" : "") + ". Sık geçenler: " + (s.terimler || []).slice(0, 6).join(", ") + ".");
      }
      return s;
    } finally { mesgul--; }
  }
  // ---------- KARAKTERLER ----------
  const KS = id => "cekirdek/karakter-surumleri/" + id + ".json";
  // Karakterin dosyaları değişmeden önce eski hallerini sakla (karakter sayfasındaki "önceki sürümler")
  function karakterSurumuKaydet(yazilar, baslik) {
    const gr = {};
    for (const y in yazilar || {}) {
      const m = /^karakterler\/([a-z0-9-]+)\/(.+)$/.exec(y); if (!m) continue;
      if (/^(hafiza|uyeler|baglantilar)\.json$/.test(m[2])) continue;
      const eski = Depo.oku(Z_ON + y); if (eski === yazilar[y]) continue;
      (gr[m[1]] = gr[m[1]] || {})[y] = eski === null || eski === undefined ? null : eski;
    }
    for (const id in gr) { const l = json(KS(id), []); l.push({ t: new Date().toISOString(), baslik: baslik || "değişiklik", dosyalar: gr[id] }); while (l.length > 20) l.shift(); Depo.yaz(KS(id), JSON.stringify(l)); }
  }
  async function karakterIstek(tur, veri, baslik) {
    const r = await iste(tur, veri, 20000);
    if (!r.ok) return { hata: r.hata };
    karakterSurumuKaydet(r.cevap.yazilar, baslik);
    await yazilariUygula(r.cevap.yazilar); anlikBellek = null; durumTazele();
    return r.cevap.sonuc;
  }
  const karakterDogur = kimlik => karakterIstek("karakterYaz", { id: (kimlik.id || kimlik.ad || "").toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/[^a-z0-9-]/g, ""), kimlik }, "Doğdu").then(r => { if (r && r.yeni) { masaYaz(r.id, "Merhaba Lonca! Ben " + kimlik.ad + (kimlik.uzmanlik ? "; " + kimlik.uzmanlik + " benim işim." : ".")); gunlukEkle({ tur: "senin", duzey: "senin", karakter: r.id, baslik: "Yeni karakter doğdu: " + kimlik.ad, ayrinti: kimlik.uzmanlik || "" }); } return r; });
  const kimlikYaz = (id, kimlik) => karakterIstek("karakterYaz", { id, kimlik }, "Kimlik düzenlendi");
  const noronVer = (ad, kid) => karakterIstek("noronVer", { ad, kid }, ad + " bu karaktere verildi");
  async function karakterSurumeDon(id, i) {
    const l = json(KS(id), []), s = l[i]; if (!s) return { hata: "sürüm yok" };
    const r = await karakterIstek("geriYukle", { degisiklik: s.dosyalar }, "Önceki sürüme dönüldü (" + new Date(s.t).toLocaleString("tr-TR") + ")");
    if (!r.hata) gunlukEkle({ tur: "senin", duzey: "senin", karakter: id, baslik: "Karakter önceki sürümüne döndü", ayrinti: s.baslik });
    return r;
  }
  const kisiGuncelle = alanlar => karakterIstek("kisiGuncelle", { alanlar });
  // Gelişim sayfası için özet bilgiler (sorunlar, karakterler, yeni araçlar) — sık değil, gerektiğinde
  let tazeleZamanlayici = null;
  function durumTazele() {
    clearTimeout(tazeleZamanlayici);
    tazeleZamanlayici = setTimeout(async () => {
      const r = await iste("bilgi", {}, 15000); if (!r.ok) return;
      const b = r.cevap; C.durum.sorunlar = b.sorunlar; C.durum.karakterSayisi = b.karakterler.length; C.durum.yeniArac = b.yeniAracSayisi;
      C.durum.karakterler = b.karakterler.map(k => ({ id: k.id, ad: k.kimlik.ad || k.id, renk: k.kimlik.renk || "#c98c5a", simge: k.kimlik.simge || (k.kimlik.ad || k.id).charAt(0).toUpperCase(), uzmanlik: k.kimlik.uzmanlik || "" }));
      yay("durum", C.durum);
    }, 400);
  }
  // Senin ödevlerin: "mesaj → cevap" satırları sınava eklenir
  async function odevEkle(liste) {
    mesgul++;
    try {
      const r = await iste("odevEkle", { liste }, 20000); if (!r.ok) return { hata: r.hata || "eklenemedi" };
      await yazilariUygula(r.cevap.yazilar); const s = r.cevap.sonuc;
      durumTazele(); anlikBellek = null;
      if (s.eklenen.length || s.cozuyor.length) gunlukEkle({ tur: "ogrenme", duzey: "öğrenme", baslik: "Sana " + (s.eklenen.length + s.cozuyor.length) + " ödev verdin", ayrinti: s.eklenen.length + " tanesini henüz çözemiyor, " + s.cozuyor.length + " tanesini zaten çözüyor" });
      return s;
    } finally { mesgul--; }
  }
  async function soruSil(id) { const r = await iste("soruSil", { id }, 8000); if (r.ok) { await yazilariUygula(r.cevap.yazilar); anlikBellek = null; durumTazele(); } return r.ok && r.cevap.sonuc.ok; }
  async function metinSil(id) { const r = await iste("metinSil", { id }, 8000); if (r.ok) await yazilariUygula(r.cevap.yazilar); }
  async function harita() { const r = await iste("harita", {}, 10000); return r.ok ? r.cevap : { dugumler: [], baglar: [] }; }
  const metinler = () => json(Z_ON + "hafiza/metinler.json", []);

  // ---------- Senin eklediğin özellikler ----------
  async function ozellikDene(degisiklik, ornekler) {
    mesgul++;
    try { const r = await iste("dene", { degisiklik, ornekler }, 15000); if (!r.ok) { if (r.zamanAsimi) await zihinKurtar("eklenen kod takıldı"); return { ok: false, hatalar: [r.zamanAsimi ? "Kod çok uzun sürdü ya da sonsuz döngüye girdi." : r.hata], bozulan: [], ornekler: [] }; } return r.cevap; }
    finally { mesgul--; }
  }
  async function ozellikEkle(degisiklik, ornekler, zorla, aciklama) {
    mesgul++;
    try {
      const once = surumAl("Sen değiştirmeden önce: " + (aciklama || Object.keys(degisiklik).join(", ")));
      const r = await iste("ekle", { degisiklik, ornekler, zorla }, 15000);
      if (!r.ok) { if (r.zamanAsimi) await zihinKurtar("eklenen kod takıldı"); return { ok: false, hatalar: [r.zamanAsimi ? "Kod çok uzun sürdü ya da sonsuz döngüye girdi." : r.hata], bozulan: [], ornekler: [] }; }
      const s = r.cevap.sonuc;
      if (!s.eklendi) return s;
      await yazilariUygula(r.cevap.yazilar);
      try { await saglikDenetle(); } catch (e) { await surumeDon(once, "Eklediğin değişiklik zihni bozdu: " + e.message); return { ok: false, hatalar: ["Zihin bozuldu, geri alındı: " + e.message], bozulan: [], ornekler: [] }; }
      const silme = Object.values(degisiklik).every(v => v === null);
      gunlukEkle({ tur: "senin", duzey: "senin", baslik: (silme ? "Sildin: " : "Ekledin: ") + (aciklama || Object.keys(degisiklik).join(", ")), ayrinti: s.ornekler && s.ornekler.length ? s.ornekler.map(x => "\"" + x.mesaj + "\" → \"" + x.cevap + "\"").join(" · ") : "", dosyalar: Object.keys(degisiklik) });
      durumGuncelle({ sinav: s.sinav, noronSayisi: s.noronSayisi, aracSayisi: s.aracSayisi });
      return s;
    } finally { mesgul--; }
  }
  const eklediklerin = () => Depo.yollar(Z_ON).filter(y => /\/k-[a-z0-9\-]+\.js$/.test(y)).map(y => ({ yol: y.slice(Z_ON.length), kod: Depo.oku(y) }));
  function ayarKaydet() { Depo.yaz(AYAR, JSON.stringify(C.ayar)); }

  Object.assign(C, {
    _isciYenile: () => isciAc(),
    kanalOzeti, karakterDogur, kimlikYaz, noronVer, karakterSurumleri: id => json(KS(id), []), karakterSurumeDon, kisiGuncelle, isBirak, sorunDevam, durumTazele, isciler: isciOzet, takilmalar: () => json(TAKILMALAR, []), karantina: () => karantina,
    karantinadanCikar: ad => { karantina.araclar = karantina.araclar.filter(x => x !== ad); karantina.yontemler = karantina.yontemler.filter(x => x !== ad); karantinaKaydet(); for (const I of isciler) isciKapat(I, "karantina değişti"); anlikBellek = null; zihinYukle().then(() => isciSayisiniAyarla()); },
    _bekciSure: (t, e) => { TAKILMA_MS = t; EK_SURE_MS = e; },
    gucAyarla: g => { C.ayar.guc = g; ayarKaydet(); isciSayisiniAyarla(); }, cekirdekSayisi, GUC, ozellikDene, ozellikEkle, eklediklerin,
    hatirlatmalar, hatirlatIptal, dinle, seslendir, sesVar, dinlemeVar, oku, metinSil, harita, metinler, odevEkle, soruSil,
    baslat, cevapla, geriBildir, sohbetGecmisi, yedekAl, yedektenYukle, sifirla, surumeDon, ayarKaydet,
    bilgi: async () => { const r = await iste("bilgi", {}, 8000); return r.ok ? r.cevap : null; },
    gunluk: () => json(GUNLUK, []), istatistik: () => json(IST, {}), surumler: () => json(SURUMLER, []).map(s => ({ no: s.no, t: s.t, neden: s.neden, sinav: s.sinav, dosyaSayisi: Object.keys(s.dosyalar).length })),
    dosyalar: () => Depo.yollar(Z_ON).map(y => ({ yol: y.slice(Z_ON.length), boyut: (Depo.oku(y) || "").length })),
    dosyaOku: y => Depo.oku(Z_ON + y),
    kisi: () => json(Z_ON + "kisi/kullanici.json", {})
  });
  kok.Cekirdek = C;
})(this);
