// cekirdek/cekirdek.js — ÇEKİRDEK: küçük ve değişmez gövde.
// Görevleri: zihni dosyalarından başlatmak, işçiyle konuşmak, kendini geliştirmesini sürdürmek,
// her değişikliği kaydetmek (gelişim günlüğü), sürüm tutmak, bozulursa geri dönmek (güvenli açılış) ve yedek almak.
(function (kok) {
  const TOHUM_SURUM = 6;
  const Z_ON = "zihin/", GUNLUK = "cekirdek/gunluk.json", IST = "cekirdek/istatistik.json", SURUMLER = "cekirdek/surumler.json", ACILIS = "cekirdek/acilis.json", AYAR = "cekirdek/ayarlar.json";
  const json = (y, varsayilan) => { try { const s = Depo.oku(y); return s ? JSON.parse(s) : varsayilan; } catch (e) { return varsayilan; } };
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const olaylar = {};
  const yay = (ad, v) => (olaylar[ad] || []).forEach(f => { try { f(v); } catch (e) { console.error(e); } });

  const C = {
    on(ad, f) { (olaylar[ad] = olaylar[ad] || []).push(f); },
    durum: { hazir: false, sinav: null, noronSayisi: 0, aracSayisi: 0, evrimAdim: 0, kabul: 0, son: "", calisiyor: false },
    ayar: { evrim: true, hiz: "normal", sesli: false, sonYedek: null }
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
  async function zihinYukle() {
    isciAc();
    const r = await iste("yukle", { dosyalar: zihinDosyalari(), istatistik: json(IST, {}).glia || {} }, 60000);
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
      const eski = Depo.oku(Z_ON + y); let yeni = kok.TOHUM[y];
      if (!eski || eski === yeni) continue;
      const re = /const\s+([A-Z_0-9]+)\s*=\s*\/\*ayar\*\/(true|false|-?\d+(?:\.\d+)?)/g, deg = {}; let m;
      while ((m = re.exec(eski))) deg[m[1]] = m[2];
      yeni = yeni.replace(/(const\s+([A-Z_0-9]+)\s*=\s*)\/\*ayar\*\/(true|false|-?\d+(?:\.\d+)?)/g, (t, on, ad, v) => on + "/*ayar*/" + (ad in deg ? deg[ad] : v));
      await Depo.yaz(Z_ON + y, yeni); n++;
    }
    return n;
  }
  async function baslat() {
    await Depo.ac();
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
      const n = await tohumla(true), y = await sistemYukselt(); Depo.yaz("cekirdek/tohum-surum.json", String(TOHUM_SURUM));
      if (n || y) gunlukEkle({ tur: "dogum", duzey: "sistem", baslik: "Uygulama güncellendi", ayrinti: (n ? n + " yeni başlangıç dosyası eklendi. " : "") + (y ? y + " başlangıç kod dosyası yenilendi (zihnin kendi ayarları ve kendi yazdıkları korundu)." : "") });
    }
    const acilis = json(ACILIS, {});
    if (acilis.deniyor && acilis.sonSaglam) {
      try { await surumeDon(acilis.sonSaglam, "Önceki açılış yarıda kaldı (güvenli açılış)."); } catch (e) {}
    }
    await Depo.yaz(ACILIS, JSON.stringify(Object.assign(acilis, { deniyor: true })));
    let y;
    try { y = await zihinYukle(); await saglikDenetle(); }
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
    if (ilk) gunlukEkle({ tur: "dogum", duzey: "sistem", baslik: "Zihin doğdu", ayrinti: C.durum.noronSayisi + " nöron, " + C.durum.aracSayisi + " araç, sınav " + C.durum.sinav.gecen + "/" + C.durum.sinav.toplam });
    const ist = json(IST, {}); C.durum.evrimAdim = ist.adim || 0; C.durum.kabul = ist.kabul || 0;
    C.durum.hazir = true; yay("durum", C.durum);
    if (!Depo.yerli) for (const h of json(HAT, [])) webKur(h);
    evrimDongusu();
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
  function sohbetGecmisi(kac) {
    const gunler = Depo.yollar(Z_ON + "sohbet/").sort().reverse(); let l = [];
    for (const g of gunler) { l = json(g, []).concat(l); if (l.length >= kac) break; }
    return l.slice(-kac);
  }
  let mesgul = 0;
  async function cevapla(mesaj) {
    mesgul++;
    try {
      const zaman = new Date().toISOString();
      let r = await iste("cevapla", { mesaj, zaman }, 8000);
      if (!r.ok) {
        if (r.zamanAsimi || zihinYok(r)) {
          gunlukEkle({ tur: "koruma", duzey: "koruma", baslik: r.zamanAsimi ? "Cevap verirken takıldı" : "Zihin çalışmıyordu", ayrinti: r.hata + " — zihin yeniden kuruluyor." });
          if (await zihinKurtar(r.hata)) { const r2 = await iste("cevapla", { mesaj, zaman }, 8000); if (r2.ok) r = r2; }
        }
        if (!r.ok) return { cevap: "Bir sorun oldu, düşünemedim (" + r.hata + "). Tekrar dener misin?", hata: true };
      }
      await yazilariUygula(r.cevap.yazilar);
      const s = r.cevap.sonuc;
      const id = "m" + Date.now().toString(36);
      sohbetEkle({ id: id + "s", kim: "sen", metin: mesaj, t: zaman });
      sohbetEkle({ id, kim: "zihin", metin: s.cevap, t: new Date().toISOString(), noron: s.noron, guven: s.guven, anlamadi: !!s.anlamadi, kalip: s.kalip, soru: mesaj });
      let eylemSonuc = null;
      if (s.eylem && s.eylem.tur === "hatirlat") eylemSonuc = await hatirlatKur(s.eylem);
      return Object.assign({ id, soru: mesaj, eylemSonuc }, s);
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
      const s = await iste("bilgi", {}, 8000); if (s.ok) durumGuncelle({ sinav: s.cevap.sinav });
      return r.cevap.sonuc;
    } finally { mesgul--; }
  }
  const kisalt = (s, n) => (s = String(s)).length > n ? s.slice(0, n - 1) + "…" : s;

  // ---------- Kendi kendine gelişme ----------
  const HIZ = { yavas: { butce: 250, ara: 2500 }, normal: { butce: 350, ara: 700 }, hizli: { butce: 600, ara: 120 } };
  let beklemede = false;
  async function evrimDongusu() {
    for (;;) {
      const h = HIZ[C.ayar.hiz] || HIZ.normal;
      await bekle(beklemede ? 5000 : h.ara);
      if (!C.ayar.evrim || mesgul || (typeof document !== "undefined" && document.hidden)) { C.durum.calisiyor = false; continue; }
      C.durum.calisiyor = true;
      let r;
      try { r = await iste("evrim", { butce: h.butce }, 25000); } catch (e) { continue; }
      if (!r.ok) {
        if (r.zamanAsimi) {
          // Takılan deneme zihne eklenmez, günlüğe de yazılmaz; yalnızca sayılır
          const ist = json(IST, {}); ist.takilan = (ist.takilan || 0) + 1; Depo.yaz(IST, JSON.stringify(ist));
          C.durum.son = "Bir deneme takıldı ve atıldı"; yay("durum", C.durum);
          await zihinKurtar("deneme takıldı");
        }
        else if (zihinYok(r)) await zihinKurtar(r.hata);
        await bekle(1000);
        continue;
      }
      await evrimSonucu(r.cevap);
    }
  }
  async function evrimSonucu(c) {
    const s = c.sonuc, ist = json(IST, {});
    beklemede = !!s.bekle;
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
      await yazilariUygula(kodYazisi);
      C.durum.sinav = { gecen: s.puanSonra, toplam: s.toplam };
      if (s.noronSayisi) { C.durum.noronSayisi = s.noronSayisi; C.durum.aracSayisi = s.aracSayisi; }
      ist.kesif = (ist.kesif || 0) + (s.tur === "kesif" ? 1 : 0);
      const onemli = s.tur !== "kesif" && !(s.tur === "budama" && /kesif/.test(s.baslik));
      if (onemli) gunlukEkle({ tur: "evrim", duzey: s.duzey || "nöron", baslik: s.baslik, ayrinti: s.ayrinti + (s.cozulen && s.cozulen.length ? " · Artık çözebildiği: " + s.cozulen.map(x => "\"" + kisalt(x, 40) + "\"").join(", ") : ""), puan: s.puanOnce + "→" + s.puanSonra + "/" + s.toplam, dosyalar: s.dosyalar });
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
  async function oku(baslik, metin) {
    mesgul++;
    try {
      const r = await iste("oku", { baslik, metin }, 30000);
      if (!r.ok) return { hata: r.zamanAsimi ? "Metin çok uzun sürdü." : r.hata };
      await yazilariUygula(r.cevap.yazilar);
      const s = r.cevap.sonuc;
      if (!s.hata) {
        gunlukEkle({ tur: "ogrenme", duzey: "öğrenme", baslik: "Metin okudu: " + s.baslik, ayrinti: s.cumleSayisi + " cümle · " + s.tanimlar.length + " yeni tanım" + (s.tanimlar.length ? " (" + s.tanimlar.slice(0, 6).join(", ") + ")" : "") });
        sohbetEkle({ id: "o" + Date.now().toString(36), kim: "sistem", metin: "📄 \"" + s.baslik + "\" okundu: " + s.cumleSayisi + " cümle, " + s.tanimlar.length + " yeni tanım.", t: new Date().toISOString() });
      }
      return s;
    } finally { mesgul--; }
  }
  // Senin ödevlerin: "mesaj → cevap" satırları sınava eklenir
  async function odevEkle(liste) {
    mesgul++;
    try {
      const r = await iste("odevEkle", { liste }, 20000); if (!r.ok) return { hata: r.hata || "eklenemedi" };
      await yazilariUygula(r.cevap.yazilar); const s = r.cevap.sonuc;
      if (s.eklenen.length || s.cozuyor.length) gunlukEkle({ tur: "ogrenme", duzey: "öğrenme", baslik: "Sana " + (s.eklenen.length + s.cozuyor.length) + " ödev verdin", ayrinti: s.eklenen.length + " tanesini henüz çözemiyor, " + s.cozuyor.length + " tanesini zaten çözüyor" });
      return s;
    } finally { mesgul--; }
  }
  async function soruSil(id) { const r = await iste("soruSil", { id }, 8000); if (r.ok) await yazilariUygula(r.cevap.yazilar); return r.ok && r.cevap.sonuc.ok; }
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
    _isciYenile: () => isciAc(), ozellikDene, ozellikEkle, eklediklerin,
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
