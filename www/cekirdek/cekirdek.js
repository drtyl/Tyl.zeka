// cekirdek/cekirdek.js — ÇEKİRDEK: küçük ve değişmez gövde.
// Görevleri: zihni dosyalarından başlatmak, işçiyle konuşmak, kendini geliştirmesini sürdürmek,
// her değişikliği kaydetmek (gelişim günlüğü), sürüm tutmak, bozulursa geri dönmek (güvenli açılış) ve yedek almak.
(function (kok) {
  const TOHUM_SURUM = 12;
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
      if (s.odev && (s.odev.eklenen.length || s.odev.cozuyor.length)) { anlikBellek = null; durumTazele(); }   // mesajla öğretilen örnek sorun oldu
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
      if (/^g-/.test(g.noron || "") && (g.tur === "kotu" || g.tur === "duzelt")) { try { await groqGeriCek(g); } catch (e) {} }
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
  const KENAR = "cekirdek/kenar.json"; let kenar = null;
  function kenarKaydet() { Depo.yaz(KENAR, JSON.stringify(kenar)); }
  function kenaraAl(A) {
    kenar[A.sorun.id] = { t: Date.now(), kod: anlikBellek ? anlikBellek.base.kod : null, karakter: A.karakter, mesaj: A.sorun.mesaj, beklenen: A.sorun.beklenen };
    kenarKaydet();
    masaYaz(A.karakter, "“" + kisalt(A.sorun.mesaj, 60) + "” sorununu şimdilik kenara aldım; yeni bir şey öğrenince döneceğim.", { tur: "is" });
    if (groqHazir()) groqKuyruk({ tur: "sorun", karakter: A.karakter, sorun: A.sorun });   // yarım saat içinde sorulduysa yeniden sorulmaz
  }
  async function isAta(I) {
    if (bekleyenAtamalar === null) bekleyenAtamalar = json(ISLER, []).filter(a => a && a.karakter);
    if (kenar === null) kenar = json(KENAR, {});
    const mesgulS = isciler.filter(x => x !== I && x.atama && x.atama.sorun).map(x => x.atama.sorun.id);
    const mesgulK = isciler.filter(x => x !== I && x.atama).map(x => x.atama.karakter);
    while (bekleyenAtamalar.length) { const a = bekleyenAtamalar.shift(); if (!a.sorun || !mesgulS.includes(a.sorun.id)) return a; }
    // kenara alınan sorunlar: yeni bir şey öğrenildiyse (kod değiştiyse) ve 10 dk geçtiyse yeniden denenir;
    // 30 dk dolmadan hiç verilmez; sonra ancak başka iş yoksa verilir
    const kod = anlikBellek ? anlikBellek.base.kod : null, simdi = Date.now(), sert = [], yumusak = [];
    for (const id in kenar) {
      const k = kenar[id], yas = simdi - k.t;
      if (k.kod !== kod && kod !== null && yas > 600000) { delete kenar[id]; kenarKaydet(); continue; }
      (yas < 1800000 ? sert : yumusak).push(id);
    }
    const r = await iste("isOner", { mesgulSorunlar: mesgulS.concat(sert), mesgulKarakterler: mesgulK, sira: bostaSira++, kenar: yumusak }, 15000);
    if (!r.ok || !r.cevap || !r.cevap.karakter) return null;
    const o = r.cevap, a = { karakter: o.karakter, sorun: o.sorun || null, bosta: !!o.bosta, bas: new Date().toISOString(), deneme: 0, basarisiz: 0, yardimci: null, yardimciBasarisiz: 0, yardimEden: [] };
    // (masayı kalabalık etmemek için "alıyorum" yazılmaz; işler Gelişim sayfasında görünür)
    return a;
  }
  async function isSonucu(I, A, T, u) {
    const s = u.sonuc || {};
    if (A.bosta) { A.deneme++; A.son = s.baslik || ""; if (A.deneme === 1) groqBosta(A.karakter); if (A.deneme >= 5) I.atama = null; return; }
    const cozuldu = s.odakCozuldu || T.odakCozuldu;
    if (cozuldu || T.odakYok || s.odakYok) {
      if (kenar && kenar[A.sorun.id]) { delete kenar[A.sorun.id]; kenarKaydet(); }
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
      masaYaz(A.karakter, "“" + kisalt(A.sorun.mesaj, 60) + "” sorununda takıldım. Yardım edebilecek var mı?" + (groqHazir() ? " Groq'a da soruyorum." : ""), { tur: "yardim" });
      if (groqHazir()) groqKuyruk({ tur: "sorun", karakter: A.karakter, sorun: A.sorun });
      if (y) { A.yardimci = y; A.yardimciBasarisiz = 0; masaYaz(y, "Ben bakayım " + kAd(A.karakter) + ".", { tur: "yardim", yanitlanan: A.karakter }); }
      A.basarisiz = 0;
    }
    // Yardımcı da çözemedi: teşekkür edip ayrılır; sorun sahibinde kalır, sonra başka biri yardıma gelebilir
    if (A.yardimci && A.yardimciBasarisiz >= YARDIM_ESIGI) {
      masaYaz(A.yardimci, "Ben de çözemedim, kusura bakma " + kAd(A.karakter) + ".", { tur: "yardim", yanitlanan: A.karakter });
      A.yardimEden = (A.yardimEden || []).concat([A.yardimci]).slice(-8); A.yardimci = null; A.yardimciBasarisiz = 0;
      // sahibi ve yardımcısı ilerleyemedi: sorun bırakılmaz, kenara alınır; karakter başka işlere geçer
      kenaraAl(A); for (const x of isciler) if (x.atama === A) x.atama = null; I.atama = null; islerKaydet(); return;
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

  // ---------- GROQ ÖĞRETMEN ----------
  // Karakterler takılınca ya da boştayken Groq'a "nasıl gelişebilirim?" diye sorar; Groq yeni beceri, araç ya da daha iyi bir
  // nöron yapısı yazar. Yazdığı her şey sınav kapısından geçer: hiçbir çözülmüş sorunu bozmamalı ve yeni bir şey çözmeli
  // (yapı değişikliğinde: yeni bir şey çözmeli ya da daha sade olmalı). Kabul edilen kod karakterin klasörüne g- ile yazılır;
  // internet olmadan da çalışır. Anahtar yalnızca bu telefonda (cekirdek/groq.json) durur; yedeğe girmez.
  // Groq'a yalnızca karakterin dosyaları, araç listesi ve sorunlar gider; sohbet geçmişin ve Sen sayfan gitmez.
  const GROQ_Y = "cekirdek/groq.json", GROQ_URL = "https://api.groq.com/openai/v1";
  const GROQ_YAPI = ["sistem/sablon.js", "sistem/beyin.js", "sistem/lonca.js", "sistem/okuma.js", "sistem/anlam.js", "sistem/yenilik.js", "sistem/dil.js"];
  const GROQ_YASAK = /\b(fetch|XMLHttpRequest|importScripts|WebSocket|eval|postMessage|globalThis|setTimeout|setInterval|indexedDB|caches|localStorage|navigator|location|Worker)\b|\bnew\s+Function\b|\bimport\s*\(/;
  let groq = null, groqCalisiyor = false, groqSonT = 0, groqSayac = 0;
  const groqSira = [];
  function groqAyar() {
    if (!groq) {
      groq = Object.assign({ acik: false, anahtar: "", model: "openai/gpt-oss-120b", dakikada: 2, gunluk: 300, yapi: true, sayac: { gun: "", n: 0 }, sonHata: null, son: null, ret: {}, soruldu: {}, kabul: 0, red: 0 }, json(GROQ_Y, {}));
      groq.ret = groq.ret || {}; groq.soruldu = groq.soruldu || {};
    }
    return groq;
  }
  function groqKaydet() { Depo.yaz(GROQ_Y, JSON.stringify(groq)); yay("groq", groqDurum()); }
  function groqHazir() { const g = groqAyar(); return !!(g.acik && g.anahtar && C.ayar.evrim); }
  // Ekranda gösterilecek durum (anahtarın kendisi gösterilmez)
  function groqDurum() {
    const g = groqAyar(), bugun = new Date().toISOString().slice(0, 10);
    return { geriCekilen: g.geriCekilen || 0, acik: g.acik, anahtarVar: !!g.anahtar, anahtarSon: g.anahtar ? "…" + g.anahtar.slice(-4) : "", model: g.model, dakikada: g.dakikada, gunluk: g.gunluk, yapi: g.yapi, bugun: g.sayac.gun === bugun ? g.sayac.n : 0, sonHata: g.sonHata, son: g.son, kabul: g.kabul, red: g.red, sira: groqSira.length, calisiyor: groqCalisiyor };
  }
  function groqAyarla(a) {
    const g = groqAyar();
    if (typeof a.anahtar === "string") g.anahtar = a.anahtar.trim();
    if (typeof a.model === "string" && a.model.trim()) g.model = a.model.trim();
    if (typeof a.acik === "boolean") g.acik = a.acik;
    if (typeof a.yapi === "boolean") g.yapi = a.yapi;
    if (a.dakikada > 0) g.dakikada = Math.min(30, Math.max(0.2, +a.dakikada));
    if (a.gunluk > 0) g.gunluk = Math.min(5000, Math.round(+a.gunluk));
    g.sonHata = null; groqKaydet(); if (groqHazir()) groqIsle();
    return groqDurum();
  }
  // HTTP: uygulamada telefonun kendi bağlantısıyla (CORS yok), tarayıcıda fetch ile
  async function groqHttp(yol, govde) {
    const g = groqAyar(), url = GROQ_URL + yol, bas = { "Content-Type": "application/json", Authorization: "Bearer " + g.anahtar };
    const ch = typeof window !== "undefined" && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    let durum, veri;
    if (ch && Depo.yerli) {
      const r = await ch.request({ url, method: govde ? "POST" : "GET", headers: bas, data: govde || undefined, connectTimeout: 30000, readTimeout: 180000 });
      durum = r.status; veri = typeof r.data === "string" ? (() => { try { return JSON.parse(r.data); } catch (e) { return { hata: r.data }; } })() : r.data;
    } else {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 180000);
      try { const r = await fetch(url, { method: govde ? "POST" : "GET", headers: bas, body: govde ? JSON.stringify(govde) : undefined, signal: ac.signal }); durum = r.status; veri = await r.json().catch(() => ({})); }
      catch (e) { throw new Error(e.name === "AbortError" ? "Groq çok geç cevap verdi." : "Groq'a ulaşılamadı (internet?): " + e.message); }
      finally { clearTimeout(t); }
    }
    const m = veri && veri.error && veri.error.message;
    if (durum === 401) throw new Error("Groq anahtarı geçersiz.");
    if (durum === 429) { const e = new Error("Groq'un kullanım sınırı doldu; biraz sonra yeniden denenecek."); e.sinir = true; throw e; }
    if (!durum || durum >= 400) throw new Error("Groq hatası (" + durum + ")" + (m ? ": " + m : ""));
    return veri;
  }
  async function groqModeller() {
    const v = await groqHttp("/models");
    return (v.data || []).filter(m => m.active !== false && !/whisper|tts|guard|orpheus/i.test(m.id)).map(m => m.id).sort();
  }
  async function groqSohbet(mesajlar) {
    const g = groqAyar();
    const v = await groqHttp("/chat/completions", { model: g.model, messages: mesajlar, temperature: 0.4, max_completion_tokens: 6000 });
    const c = v.choices && v.choices[0] && v.choices[0].message && v.choices[0].message.content;
    if (!c) throw new Error("Groq boş cevap verdi.");
    return c;
  }
  // Groq'un cevabındaki JSON'u ayıkla (```json … ``` içinde ya da düz)
  function jsonAyikla(m) {
    const d = /```(?:json)?\s*([\s\S]*?)```/.exec(m); const aday = [d && d[1], m, m.slice(m.indexOf("{"), m.lastIndexOf("}") + 1)];
    for (const x of aday) { if (!x) continue; try { const j = JSON.parse(x.trim()); if (j && typeof j === "object") return j; } catch (e) {} }
    return null;
  }
  const GROQ_HARIC = ["medica"];   // tıp bilgisi Groq'tan alınmaz; Medica yalnızca senin öğrettiklerini kullanır
  function groqKuyruk(is) {
    if (!groqHazir() || groqSira.length >= 12) return false;
    if (GROQ_HARIC.includes(is.karakter)) return false;
    const anahtar = is.tur + ":" + (is.karakter || "") + ":" + (is.sorun ? is.sorun.id : "");
    const g = groqAyar();
    if (is.tur === "sorun" && g.soruldu[is.sorun.id] && Date.now() - g.soruldu[is.sorun.id] < 30 * 60000) return false;   // aynı sorun yarım saatte bir
    if (groqSira.some(x => x.anahtar === anahtar)) return false;
    is.anahtar = anahtar; groqSira.push(is); yay("groq", groqDurum()); groqIsle(); return true;
  }
  async function groqIsle() {
    if (groqCalisiyor) return; groqCalisiyor = true;
    try {
      while (groqSira.length && groqHazir()) {
        const g = groqAyar(), bugun = new Date().toISOString().slice(0, 10);
        if (g.sayac.gun !== bugun) g.sayac = { gun: bugun, n: 0 };
        if (g.sayac.n >= g.gunluk) { g.sonHata = "Bugünkü sınır doldu (" + g.gunluk + " istek); yarın devam edilecek."; groqSira.length = 0; groqKaydet(); break; }
        const ara = 60000 / Math.max(0.2, g.dakikada) - (Date.now() - groqSonT);
        if (ara > 0) { await bekle(Math.min(ara, 300000)); continue; }
        const is = groqSira.shift(); groqSonT = Date.now();
        try { await groqCalis(is); g.sonHata = null; }
        catch (e) { g.sonHata = e.message; if (e.sinir) groqSonT = Date.now() + 120000; }
        groqKaydet();
      }
    } finally { groqCalisiyor = false; yay("groq", groqDurum()); }
  }
  const GROQ_SISTEM = `Sen "Lonca" adlı, telefonda çalışan küçük bir JavaScript zihninin öğretmenisin. Lonca'da karakterler var; her karakterin becerileri (nöronları) ayrı .js dosyalarıdır. Senden bir karaktere yeni bir şey öğretmen, bir sorunu çözmen ya da nöron yapısını iyileştirmen istenecek.
Yazdığın her dosya bir sınavdan geçer: daha önce doğru cevaplanan hiçbir mesajı bozmamalı ve verdiğin örnekleri doğru cevaplamalı. Ezber değil, genel kural yaz.

API (dosyalar Z nesnesini kullanır):
- Nöron: Z.noron({ ad: "g-ornek", tur: "cevap", aciklama: "kısa açıklama", calis(a) { ...; return { cevap: "metin", guven: 0.9 }; } })
  a.metin: küçük harfli mesaj; a.ham: özgün mesaj; a.kelimeler: kelime dizisi; a.kokler: kelime kökleri; a.sayilar: mesajdaki sayılar (Number dizisi); a.soru: soru mu.
  Örnek: "Kalem kelimesinin tersi ne?" için a = {"ham":"Kalem kelimesinin tersi ne?","metin":"kalem kelimesinin tersi ne","kelimeler":["kalem","kelimesinin","tersi","ne"],"kokler":["kalem","kelime","ter","ne"],"sayilar":[],"soru":true}
  "12 ile 3ün çarpımı kaç" için a.metin = "12 ile 3ün çarpımı kaç", a.sayilar = [12, 3] (sayılara yapışık ekler metinde kalır: "3ün").
  YALNIZCA kendi konusu olan mesajlarda cevap ver; başka her mesajda null döndür (yoksa başka soruları bozarsın). Kendi konundaysan guven 0.95 ver.
  Örneklerini MUTLAKA senin yazdığın nöron cevaplamalı; aynı mesaja başka bir beceri cevap veriyorsa ya senin tetikleyicin çalışmıyordur ya da o şey zaten biliniyordur.
- Araç: Z.arac("g-ornek", function (x, y) { return ...; }, "kısa açıklama"); diğerleri Z.araclar["g-ornek"](x) ile kullanır.
- Var olan araçlar Z.araclar içinde (liste aşağıda), Z.dil.yaz(sayı) sayıyı Türkçe biçimde yazar (12.5 → "12,5").
- YASAK: fetch, ağ, zamanlayıcı, eval, Function, import, document, window, localStorage, postMessage. Döngüler küçük ve sınırlı olsun; kod saf ve hızlı olsun.
- Cevaplar Türkçe, kısa ve net olsun.
- Yalnızca kodla hesaplanabilen kurallar öğret (hesap, dil kuralları, dönüşümler). Ezber bilgi (nüfus, tarih, başkent) ve ASLA ilaç dozu, tıbbi bilgi ya da tedavi önerisi yazma.
Cevabını YALNIZCA şu JSON olarak ver, başka hiçbir şey yazma:
{"aciklama":"becerinin kısa adı, küçük harfle, ör. kelimedeki sesli harfleri sayma","dosyalar":{"<yol>":"<dosyanın tam içeriği>"},"ornekler":[{"mesaj":"kullanıcının yazacağı mesaj","beklenen":"nöronun vereceği cevabın tamamı ya da içindeki kesin söz"}]}`;
  async function groqBaglam(kid) {
    const r = await iste("bilgi", {}, 15000); if (!r.ok) throw new Error("zihin bilgisi alınamadı");
    const b = r.cevap, K = b.karakterler.find(k => k.id === kid);
    const araclar = b.araclar.filter(a => !karantina.araclar.includes(a.ad)).slice(0, 120).map(a => a.ad + ": " + (a.aciklama || "")).join("\n");
    return { b, K, araclar };
  }
  function karakterTanit(K) {
    const k = K.kimlik;
    return "Karakter: " + (k.ad || K.id) + " (klasörü karakterler/" + K.id + "/) — uzmanlığı: " + (k.uzmanlik || "") + (k.kisilik ? "; kişiliği: " + k.kisilik : "") +
      "\nŞu becerileri zaten var:\n" + (K.noronlar.slice(0, 40).map(n => "- " + n.ad + ": " + n.aciklama + (n.ornek ? " (“" + n.ornek[0] + "” → “" + n.ornek[1] + "”)" : "")).join("\n") || "- (henüz yok)");
  }
  async function groqCalis(is) {
    const g = groqAyar();
    const { b, K, araclar } = await groqBaglam(is.karakter);
    if (!K && is.tur !== "yapi") return;
    let istek, hedef = null, yapiYol = null;
    const ret = K && g.ret[K.id] ? "\nÖnceki önerin kabul edilmedi, nedeni: " + g.ret[K.id] + "\nBu sefer bundan kaçın." : "";
    if (is.tur === "sorun") {
      hedef = is.sorun; g.soruldu[hedef.id] = Date.now();
      istek = karakterTanit(K) + "\n\nOrtak araçlar:\n" + araclar + "\n\n" + K.kimlik.ad + " şu soruyu çözemiyor:\nmesaj: “" + hedef.mesaj + "”\nbeklenen cevap: “" + hedef.beklenen + "”\n\nBu soruyu ve aynı türden soruları genel bir kuralla çözen bir beceri yaz (gerekirse yeni bir araçla). Dosya yolu: karakterler/" + K.id + "/beceriler/g-<ad>.js ya da araclar/g-<ad>.js. Örneklere bu soruyu ve aynı türden 2-4 soru daha ekle." + ret;
    } else if (is.tur === "yapi") {
      yapiYol = is.yol;
      const kod = Depo.oku(Z_ON + yapiYol) || "";
      const cozulmeyen = b.sinav.sorular.filter(q => !q.gecti && !(b.birakilan || []).includes(q.id)).slice(0, 12).map(q => "- “" + q.mesaj + "” → “" + (q.beklenen || "") + "”").join("\n");
      istek = "Lonca'nın nöron yapısının bir parçası olan " + yapiYol + " dosyası aşağıda. Bu dosyayı iyileştir: davranışını bozmadan daha sade/kısa yap ya da aşağıdaki çözülemeyen soruları çözebilecek hale getir. Dışarıya verdiği adları (Z.… atamaları) aynen koru. Yalnızca bu dosyanın tam yeni içeriğini ver; ornekler boş olabilir.\n\nÇözülemeyen sorular:\n" + (cozulmeyen || "(yok)") + "\n\n--- " + yapiYol + " ---\n" + kod + (g.ret["yapi:" + yapiYol] ? "\nÖnceki önerin kabul edilmedi: " + g.ret["yapi:" + yapiYol] : "");
    } else {
      istek = karakterTanit(K) + "\n\nOrtak araçlar:\n" + araclar + "\n\n" + K.kimlik.ad + "'a uzmanlığıyla ilgili, henüz bilmediği, Türkçe konuşan bir kullanıcının gerçekten soracağı YENİ ve işe yarar bir beceri öğret. Var olan becerilerin aynısını yazma. Dosya yolu: karakterler/" + K.id + "/beceriler/g-<ad>.js (gerekirse araclar/g-<ad>.js). 3-6 örnek ver." + ret;
    }
    const mesajlar = [{ role: "system", content: GROQ_SISTEM }, { role: "user", content: istek }];
    for (let deneme = 0; deneme < 2; deneme++) {
      const g2 = groqAyar(); g2.sayac.n++; g2.son = new Date().toISOString(); groqKaydet();
      const cevap = await groqSohbet(mesajlar);
      const sonuc = await groqDegerlendir(is, cevap, hedef, yapiYol);
      if (sonuc.kabul) return;
      if (deneme === 0 && sonuc.neden && groqHazir()) {
        mesajlar.push({ role: "assistant", content: cevap }, { role: "user", content: "Önerin sınavdan geçmedi: " + sonuc.neden + "\nDüzelt ve yine yalnızca JSON ver." });
        await bekle(Math.max(2000, 60000 / Math.max(0.2, g2.dakikada)));
      }
    }
  }
  async function groqDegerlendir(is, metin, hedef, yapiYol) {
    const g = groqAyar(), kim = is.karakter, retAnahtar = yapiYol ? "yapi:" + yapiYol : kim;
    const red = neden => { g.ret[retAnahtar] = kisalt(neden, 400); g.red++; groqKaydet(); gunlukEkle({ tur: "groq", duzey: "groq", karakter: kim || null, baslik: "Groq'un önerisi kabul edilmedi", ayrinti: neden }); return { kabul: false, neden }; };
    const j = jsonAyikla(metin);
    if (!j || !j.dosyalar || typeof j.dosyalar !== "object") return red("cevap istenen JSON biçiminde değildi");
    const dosyalar = {};
    for (const y in j.dosyalar) {
      const kod = j.dosyalar[y]; if (typeof kod !== "string" || !kod.trim()) continue;
      if (yapiYol ? y !== yapiYol : !/^(karakterler\/[a-z0-9-]+\/(beceriler|gelisim)\/g-[a-z0-9\-]+|araclar\/g-[a-z0-9\-]+)\.js$/.test(y)) return red(y + " yoluna yazamazsın" + (yapiYol ? "; yalnızca " + yapiYol : "; yollar karakterler/<id>/beceriler/g-<ad>.js ya da araclar/g-<ad>.js olmalı"));
      if (GROQ_YASAK.test(kod)) return red(y + " yasak bir şey kullanıyor (" + GROQ_YASAK.exec(kod)[0] + ")");
      if (kod.length > 40000) return red(y + " çok uzun");
      if (!yapiYol && Depo.var(Z_ON + y)) return red(y + " zaten var; yeni bir ad seç");
      dosyalar[y] = kod;
    }
    if (!Object.keys(dosyalar).length) return red("hiç dosya yoktu");
    let ornekler = (Array.isArray(j.ornekler) ? j.ornekler : []).filter(x => x && x.mesaj && x.beklenen).slice(0, 8).map(x => ({ mesaj: String(x.mesaj).slice(0, 200), beklenen: String(x.beklenen).slice(0, 200) }));
    if (hedef && !ornekler.some(x => x.mesaj === hedef.mesaj)) ornekler.unshift({ mesaj: hedef.mesaj, beklenen: hedef.beklenen });
    if (!yapiYol && ornekler.length < (hedef ? 1 : 2)) return red("yeterli örnek yoktu");
    const r = await iste("dene", { degisiklik: dosyalar, ornekler, izin: "groq" }, 25000);
    if (!r.ok) { if (r.zamanAsimi) await zihinKurtar("Groq'un kodu takıldı"); return red(r.zamanAsimi ? "kod çok uzun sürdü ya da sonsuz döngüye girdi" : r.hata); }
    const d = r.cevap;
    if (d.hatalar && d.hatalar.length) return red("kod çalışmadı: " + d.hatalar.join("; "));
    if (d.bozulan && d.bozulan.length) return red("çözülmüş şu soruları bozdu: " + d.bozulan.slice(0, 5).map(x => "“" + x + "”").join(", "));
    // örneği Groq'un yazdığı beceri mi cevapladı? (başka bir beceri cevapladıysa ya tetiklenmedi ya da şey zaten biliniyor)
    const yeniAdlar = []; for (const y in dosyalar) { const re = /Z\.noron\(\s*\{[\s\S]*?\bad\s*:\s*["'`]([^"'`]+)/g; let mm; while ((mm = re.exec(dosyalar[y]))) yeniAdlar.push(mm[1]); }
    if (yeniAdlar.length && !yapiYol) {
      const baskasi = (d.ornekler || []).filter(x => x.gecti && x.noron && !yeniAdlar.includes(x.noron) && !(hedef && x.mesaj === hedef.mesaj));
      if (baskasi.length) return red("“" + baskasi[0].mesaj + "” örneğini senin becerin değil, Lonca'da zaten olan “" + baskasi[0].noron + "” becerisi cevapladı. Ya senin tetikleyicin bu mesajda çalışmıyor ya da bu şey zaten biliniyor; bilinmeyen yeni bir şey öğret");
    }
    const kalan = (d.ornekler || []).filter(x => !x.gecti);
    if (kalan.length) return red("şu örneklere yanlış cevap verdi: " + kalan.slice(0, 4).map(x => "“" + x.mesaj + "” → “" + x.cevap + "” (" + (x.noron ? "cevabı “" + x.noron + "” becerisi verdi" : "kimse cevaplamadı") + "; beklenen “" + x.beklenen + "”)").join("; ") + (yeniAdlar.length ? ". Senin becerinin güveni başka bir becerinin gerisinde kalıyorsa guven'i 0.95 yap." : ""));
    if (yapiYol && !(d.gecen > d.onceGecen || d.boyutFarki < -200)) return red("ne yeni bir soru çözdü ne de dosyayı belirgin şekilde sadeleştirdi");
    // kabul: yeni örnekler sorun olur (zaten var olan hedef sorun hariç)
    const eklenecek = ornekler.filter(x => !(hedef && x.mesaj === hedef.mesaj));
    const once = surumAl("Groq'un önerisinden önce: " + (j.aciklama || Object.keys(dosyalar).join(", ")));
    const e = await iste("ekle", { degisiklik: dosyalar, ornekler: eklenecek, zorla: false, izin: "groq" }, 25000);
    if (!e.ok || !e.cevap.sonuc.eklendi) return red(e.ok ? "eklenemedi" : e.hata);
    karakterSurumuKaydet(e.cevap.yazilar, "Groq öğretti: " + kisalt(j.aciklama || "", 80));
    await yazilariUygula(e.cevap.yazilar);
    try { await saglikDenetle(); } catch (x) { await surumeDon(once, "Groq'un önerisi zihni bozdu: " + x.message); return red("zihni bozdu: " + x.message); }
    delete g.ret[retAnahtar]; g.kabul++;
    if (!yapiYol) { g.dersler = g.dersler || {}; for (const y in dosyalar) g.dersler[y] = { dosyalar: Object.keys(dosyalar), karakter: kim, aciklama: j.aciklama || "", t: Date.now() }; }
    groqKaydet();
    anlikBellek = null; durumTazele();
    const ornek = eklenecek[0] || (hedef ? { mesaj: hedef.mesaj, beklenen: hedef.beklenen } : null);
    const ac = kisalt(String(j.aciklama || "yeni bir beceri"), 160).replace(/\.$/, "");
    gunlukEkle({ tur: "ogrenme", duzey: "groq", karakter: kim || null, baslik: yapiYol ? "Groq nöron yapısını iyileştirdi: " + yapiYol : "Groq öğretti: " + ac, ayrinti: (yapiYol ? (d.gecen > d.onceGecen ? (d.gecen - d.onceGecen) + " yeni soru çözüldü. " : "Dosya " + (-d.boyutFarki) + " harf kısaldı. ") : "") + ornekler.slice(0, 4).map(x => "“" + x.mesaj + "” → “" + x.beklenen + "”").join(" · "), dosyalar: Object.keys(dosyalar) });
    if (yapiYol) masaYaz("nexsus", "Groq'la birlikte nöron yapımızı iyileştirdik (" + yapiYol + "): " + ac + ".", { tur: "is" });
    else if (hedef) masaYaz(kim, "Groq'a sordum, “" + kisalt(hedef.mesaj, 50) + "” sorununu çözdüm: " + ac + ".", { tur: "is" });
    else masaYaz(kim, "Groq'tan yeni bir şey öğrendim: " + ac + "." + (ornek ? " Örneğin “" + ornek.mesaj + "” dersen “" + ornek.beklenen + "” derim." : ""), { tur: "is" });
    if (kenar && hedef && kenar[hedef.id]) { delete kenar[hedef.id]; kenarKaydet(); }
    return { kabul: true };
  }
  // Boştaki karakter için: sırayla yeni beceri; arada bir nöron yapısı
  function groqBosta(kid) {
    if (!groqHazir() || groqSira.length) return;
    const g = groqAyar();
    groqSayac++;
    if (g.yapi && groqSayac % 6 === 0) { const yol = GROQ_YAPI[(groqSayac / 6) % GROQ_YAPI.length | 0]; if (Depo.var(Z_ON + yol)) { groqKuyruk({ tur: "yapi", karakter: "nexsus", yol }); return; } }
    groqKuyruk({ tur: "ogret", karakter: kid });
  }
  // 👎 ya da ✎ alan Groq becerisi hemen geri çekilir (o dersin bütün dosyaları ve örnekleri); nedeni Groq'a bir sonraki istekte söylenir
  async function groqGeriCek(g) {
    const ga = groqAyar(), b = await iste("bilgi", {}, 15000); if (!b.ok) return;
    const n = b.cevap.noronlar.find(x => x.ad === g.noron); if (!n || !n.dosya) return;
    const ders = (ga.dersler || {})[n.dosya], dosyalar = ders ? ders.dosyalar : [n.dosya], degisiklik = {};
    for (const y of dosyalar) if (Depo.var(Z_ON + y)) degisiklik[y] = null;
    if (!Object.keys(degisiklik).length) return;
    const once = surumAl("Groq becerisi geri çekilmeden önce: " + g.noron);
    const r = await iste("ekle", { degisiklik, ornekler: [], zorla: true, izin: "groq" }, 25000);
    if (!r.ok || !r.cevap.sonuc.eklendi) return;
    await yazilariUygula(r.cevap.yazilar);
    try { await saglikDenetle(); } catch (x) { await surumeDon(once, "geri çekme zihni bozdu"); return; }
    const kim = n.karakter || (ders && ders.karakter);
    if (kim) ga.ret[kim] = kisalt("Öğrettiğin “" + g.noron + "” becerisi yanlış cevap verdi: “" + g.mesaj + "” → “" + g.cevap + "”" + (g.dogru ? " (doğrusu “" + g.dogru + "”)" : "") + "; geri çekildi.", 400);
    for (const y of dosyalar) if (ga.dersler) delete ga.dersler[y];
    ga.geriCekilen = (ga.geriCekilen || 0) + 1; groqKaydet();
    anlikBellek = null; durumTazele();
    gunlukEkle({ tur: "groq", duzey: "groq", karakter: kim || null, baslik: "Groq'un öğrettiği “" + g.noron + "” geri çekildi", ayrinti: "Yanlış cevap verdi: “" + kisalt(g.mesaj, 60) + "” → “" + kisalt(g.cevap, 60) + "”" });
    if (kim) masaYaz(kim, "Groq'tan öğrendiğim “" + g.noron + "” yanlış çıktı; onu bıraktım.", { tur: "is" });
  }
  async function groqSimdi(kid) {
    if (!groqAyar().anahtar) return { hata: "Önce Groq anahtarını gir." };
    const g = groqAyar();
    if (!g.acik || !C.ayar.evrim) return { hata: "Groq öğretmen ve gelişme açık olmalı." };
    if (kid && GROQ_HARIC.includes(kid)) return { hata: "Medica tıp bilgisini Groq'tan almaz; ona yalnızca sen öğretirsin." };
    const l = (C.durum.karakterler || []).map(k => k.id).filter(k => !GROQ_HARIC.includes(k));
    const k = kid || l[Math.floor(Math.random() * l.length)];
    groqSonT = 0;
    return { tamam: groqKuyruk({ tur: "ogret", karakter: k }), karakter: k };
  }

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
    kisi: () => json(Z_ON + "kisi/kullanici.json", {}),
    groqDurum, groqAyarla, groqModeller, groqSimdi, _groqKuyruk: groqKuyruk, _groqSiraBosalt: () => { groqSira.length = 0; },
    kenardakiler: () => { if (kenar === null) kenar = json(KENAR, {}); return Object.keys(kenar).map(id => Object.assign({ id }, kenar[id])); }
  });
  kok.Cekirdek = C;
})(this);
