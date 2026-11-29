// cekirdek/depo.js — DEPO: zihnin dosyaları uygulamanın içinde gerçek dosyalar olarak durur.
// Android uygulamasında (APK): uygulamanın kendi veri klasöründe dosyalar (Capacitor Filesystem). Chrome'u temizlemek etkilemez.
// Tarayıcıda (deneme için): tarayıcının deposunda (IndexedDB).
// Ayrıca yedek: Android'de telefonun Belgeler/Zihin klasörüne; tarayıcıda indirilen dosya.
(function (kok) {
  // ---------- Capacitor eklentilerine erişim (paketleyici olmadan) ----------
  const eklentiler = {};
  function yerliMi() {
    const C = kok.Capacitor;
    if (!C) return false;
    if (typeof C.isNativePlatform === "function") return C.isNativePlatform();
    if (typeof C.getPlatform === "function") return C.getPlatform() !== "web";
    return !!kok.androidBridge;
  }
  function eklenti(ad) {
    if (eklentiler[ad]) return eklentiler[ad];
    const C = kok.Capacitor; if (!C) return null;
    let e = null;
    if (C.Plugins && C.Plugins[ad]) e = C.Plugins[ad];
    else if (typeof C.registerPlugin === "function") e = C.registerPlugin(ad);
    else if (typeof C.nativePromise === "function") e = new Proxy({}, { get: (t, yontem) => secenek => C.nativePromise(ad, yontem, secenek || {}) });
    return (eklentiler[ad] = e);
  }

  // ---------- Arka uçlar ----------
  function idbArkaUc() {
    let dbS = null;
    const db = () => dbS || (dbS = new Promise((coz, red) => {
      const r = indexedDB.open("zihin-depo", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("dosya");
      r.onsuccess = () => coz(r.result); r.onerror = () => red(r.error);
    }));
    const islem = async (kip, f) => { const d = await db(); return new Promise((coz, red) => { const t = d.transaction("dosya", kip), s = t.objectStore("dosya"); const r = f(s); t.oncomplete = () => coz(r && r.result); t.onerror = () => red(t.error); }); };
    return {
      ad: "tarayıcı deposu",
      async hepsiniOku() {
        const d = await db();
        return new Promise((coz, red) => {
          const t = d.transaction("dosya", "readonly"), s = t.objectStore("dosya"), o = {};
          const r = s.openCursor();
          r.onsuccess = () => { const c = r.result; if (c) { o[c.key] = c.value; c.continue(); } else coz(o); };
          r.onerror = () => red(r.error);
        });
      },
      yaz: (yol, metin) => islem("readwrite", s => s.put(metin, yol)),
      sil: yol => islem("readwrite", s => s.delete(yol))
    };
  }
  function yerliArkaUc() {
    const FS = eklenti("Filesystem"), KOK = "zihin-depo/", DIZIN = KOK + "_dizin.json";
    let dizin = new Set(), dizinZaman = null;
    const dizinYaz = () => { clearTimeout(dizinZaman); dizinZaman = setTimeout(() => FS.writeFile({ path: DIZIN, data: JSON.stringify(Array.from(dizin)), directory: "DATA", encoding: "utf8", recursive: true }).catch(() => {}), 400); };
    return {
      ad: "uygulama dosyaları",
      async hepsiniOku() {
        const o = {};
        try { dizin = new Set(JSON.parse((await FS.readFile({ path: DIZIN, directory: "DATA", encoding: "utf8" })).data)); } catch (e) { dizin = new Set(); }
        for (const y of dizin) { try { o[y] = (await FS.readFile({ path: KOK + y, directory: "DATA", encoding: "utf8" })).data; } catch (e) { dizin.delete(y); } }
        return o;
      },
      async yaz(yol, metin) { await FS.writeFile({ path: KOK + yol, data: metin, directory: "DATA", encoding: "utf8", recursive: true }); if (!dizin.has(yol)) { dizin.add(yol); dizinYaz(); } },
      async sil(yol) { try { await FS.deleteFile({ path: KOK + yol, directory: "DATA" }); } catch (e) {} dizin.delete(yol); dizinYaz(); }
    };
  }

  // ---------- Depo ----------
  let arka = null; const onbellek = new Map(); let kuyruk = Promise.resolve();
  const sirala = f => (kuyruk = kuyruk.then(f, f).catch(e => console.warn("depo", e)));
  const Depo = {
    yerli: false,
    async ac() {
      Depo.yerli = yerliMi() && !!eklenti("Filesystem");
      arka = Depo.yerli ? yerliArkaUc() : idbArkaUc();
      Depo.arkaUc = arka.ad;
      const o = await arka.hepsiniOku();
      onbellek.clear(); for (const y in o) onbellek.set(y, o[y]);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    },
    oku: yol => onbellek.has(yol) ? onbellek.get(yol) : null,
    var: yol => onbellek.has(yol),
    yaz(yol, metin) { onbellek.set(yol, metin); return sirala(() => arka.yaz(yol, metin)); },
    sil(yol) { onbellek.delete(yol); return sirala(() => arka.sil(yol)); },
    yollar: onek => Array.from(onbellek.keys()).filter(y => !onek || y.startsWith(onek)).sort(),
    hepsi(onek, onekiAt) { const o = {}; for (const y of Depo.yollar(onek)) o[onekiAt ? y.slice(onek.length) : y] = onbellek.get(y); return o; },
    boyut: onek => Depo.yollar(onek).reduce((s, y) => s + (onbellek.get(y) || "").length, 0),
    bekle: () => kuyruk,
    eklenti
  };

  // ---------- Yedek (telefonun Belgeler klasörü) ----------
  const YEDEK_YOL = "Zihin/zihin-yedek.json";
  Depo.yedek = {
    async belgelereYaz(metin, tarihli) {
      if (!Depo.yerli) return false;
      const FS = eklenti("Filesystem");
      try { if (FS.requestPermissions) await FS.requestPermissions().catch(() => {}); } catch (e) {}
      await FS.writeFile({ path: YEDEK_YOL, data: metin, directory: "DOCUMENTS", encoding: "utf8", recursive: true });
      if (tarihli) await FS.writeFile({ path: "Zihin/zihin-yedek-" + new Date().toISOString().slice(0, 10) + ".json", data: metin, directory: "DOCUMENTS", encoding: "utf8", recursive: true }).catch(() => {});
      return true;
    },
    async belgelerdenOku() {
      if (!Depo.yerli) return null;
      try { return (await eklenti("Filesystem").readFile({ path: YEDEK_YOL, directory: "DOCUMENTS", encoding: "utf8" })).data; } catch (e) { return null; }
    },
    async paylas(metin) {
      if (Depo.yerli) {
        const FS = eklenti("Filesystem"), Paylas = eklenti("Share");
        const ad = "zihin-yedek-" + new Date().toISOString().slice(0, 10) + ".json";
        await FS.writeFile({ path: ad, data: metin, directory: "CACHE", encoding: "utf8" });
        const u = await FS.getUri({ path: ad, directory: "CACHE" });
        if (Paylas) { await Paylas.share({ title: "Zihin yedeği", files: [u.uri], url: u.uri }).catch(async () => Paylas.share({ title: "Zihin yedeği", url: u.uri })); return "paylaşıldı"; }
        return "kaydedildi";
      }
      const b = new Blob([metin], { type: "application/json" }), a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = "zihin-yedek-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
      return "indirildi";
    }
  };
  kok.Depo = Depo;
})(this);
