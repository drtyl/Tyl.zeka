// sistem/sablon.js — NÖRON ŞABLONU: bir nöronun yapısı.
// Her nöron bu kalıptan geçer: ne alır (algı), nasıl karar verir (tetik), ne kadar emin olur (güven × itibar).
// Zihin bu dosyayı değiştirirse bütün nöronlarının yapısı değişir. /*ayar*/ işaretli değerler evrimle ayarlanır.
const TETIK_ORANI = /*ayar*/1;        // tetik köklerinin ne kadarı mesajda olmalı (1 = hepsi)
const KOK_ILE_ESLE = /*ayar*/true;    // tetikleri kökle mi (kediler = kedi) yoksa tam kelimeyle mi eşleştir
const ITIBAR_ETKISI = /*ayar*/1;      // beğeni/beğenmeme nöronun güvenini ne kadar etkiler
const DONUSUM_GUVEN = /*ayar*/0.85;   // evrimle doğan dönüşüm nöronlarının güveni

function itibar(ad) {
  const t = (Z.H.itibar || {})[ad]; if (!t) return 1;
  const ham = (t.iyi + 2) / (t.iyi + t.kotu + 2);
  return Math.max(0.3, Math.min(1.2, 1 + (ham - 1) * ITIBAR_ETKISI + (t.iyi > t.kotu ? 0.1 : 0)));
}
function tetikOrani(a, tetik) {
  if (!tetik || !tetik.length) return 0;
  const set = new Set(KOK_ILE_ESLE ? a.kokler : a.kelimeler);
  // tetik kök halinde saklanır; kök bulma her zaman aynı sonucu vermeyebilir ("ünitesi"→"ünite" ama "ünite"→"üni"), ikisine de bakılır
  // ilk 4 harfi aynı olan uzun sözler de aynı sayılır (çoğulu / çoğul, kitabı / kitap)
  const benzer = t => t.length >= 4 && Array.from(set).some(k => k.length >= 4 && k.slice(0, 4) === t.slice(0, 4));
  let var_ = 0; for (const t of tetik) if (set.has(t) || (KOK_ILE_ESLE && (set.has(Z.dil.kok(t)) || benzer(t)))) var_++;
  return var_ / tetik.length;
}
// Argüman çıkarıcılar: mesajın hangi parçası işlenecek
const ARGUMANLAR = {
  tumu: (a, kalan) => kalan.join(" "),
  ilkKelime: (a, kalan) => kalan[0],
  sonKelime: (a, kalan) => kalan[kalan.length - 1],
  enUzunKelime: (a, kalan) => kalan.slice().sort((x, y) => y.length - x.length)[0],
  tirnakIci: a => { const m = /["“'‘]([^"”'’]+)["”'’]/.exec(a.ham); return m ? m[1] : undefined; },
  ilkSayi: a => a.sayilar[0],
  sonSayi: a => a.sayilar[a.sayilar.length - 1],
  ikiSayi: a => a.sayilar.length >= 2 ? [a.sayilar[0], a.sayilar[1]] : undefined,
  sayiListesi: a => a.sayilar.length >= 2 ? a.sayilar.slice() : undefined,
  kelimeListesi: (a, kalan) => kalan.length >= 2 ? kalan.slice() : undefined
};
function kalanKelimeler(a, tetik) {
  const t = new Set((tetik || []).flatMap(x => [x, Z.dil.kok(x)]));
  return a.ham.split(/\s+/).map(k => k.replace(/[.,!?;:]+$/g, "")).filter(k => k && !t.has(Z.dil.kok(Z.dil.kelimeler(k)[0] || k)) && !/^-?\d+([.,]\d+)?$/.test(k));
}
function aracCalistir(zincir, girdi) {
  let v = girdi;
  if (!zincir.length) return Array.isArray(v) ? undefined : v;
  for (const ad of zincir) {
    const f = Z.araclar[ad]; if (!f) return undefined;
    if (f.length === 2) { if (!(Array.isArray(v) && v.length === 2 && typeof v[0] === "number" && typeof v[1] === "number")) return undefined; v = f(v[0], v[1]); }
    else if (f.length > 2) return undefined;
    else v = f(Array.isArray(v) ? v.slice() : v);
    if (v === undefined || (typeof v === "number" && !isFinite(v))) return undefined;
  }
  return v;
}
// ---------- PROGRAM (DreamCoder yöntemi): araçlardan kurulmuş bir ifade ağacı ----------
// İfade: {v:i} i. girdi · {k:değer} sabit · {f:"araç", x:[ifade, …]} aracı uygula · {p:i} kavramın i. parametresi
function programCalistir(e, girdi, par) {
  if (!e || typeof e !== "object") return undefined;
  if ("v" in e) return girdi[e.v];
  if ("p" in e) return par ? par[e.p] : undefined;
  if ("k" in e) return e.k;
  const f = Z.araclar[e.f]; if (!f || !Array.isArray(e.x) || e.x.length !== f.length) return undefined;
  const x = [];
  for (const c of e.x) { const v = programCalistir(c, girdi, par); if (v === undefined || v === null || (typeof v === "number" && !isFinite(v))) return undefined; x.push(v); }
  const r = f.apply(null, x);
  return r === null || (typeof r === "number" && !isFinite(r)) ? undefined : r;
}
// Girdi çıkarıcılar: {s:i} mesajdaki i. sayı · {w:j} tetik dışındaki j. kelime (j<0: sondan) · {t:1} tırnak içi
function girdiAl(g, a, kalan) {
  if ("s" in g) return a.sayilar[g.s];
  if ("w" in g) { const j = g.w < 0 ? kalan.length + g.w : g.w; return kalan[j]; }
  if ("t" in g) return ARGUMANLAR.tirnakIci(a);
  return undefined;
}
// Kavram: uykuda çözümlerden çıkarılmış yeni araç (birkaç aracın ortak birleşimi)
const KAVRAMLAR = {};
function kavram(k) {
  if (!k || !k.ad || !k.govde || !Array.isArray(k.param)) return;
  KAVRAMLAR[k.ad] = k;
  const n = k.param.length;
  const f = n === 1 ? function (a) { return programCalistir(k.govde, [], [a]); } : n === 2 ? function (a, b) { return programCalistir(k.govde, [], [a, b]); } : function () { return programCalistir(k.govde, [], Array.from(arguments)); };
  Z.arac(k.ad, f, k.aciklama || k.ad);
}
// Yapı türleri: "kod" (kendi calis fonksiyonu olan), "donusum" (tetik + argüman + araç zinciri), "program" (DreamCoder yöntemiyle bulunan ifade)
const YAPILAR = {
  program(n) {
    return function (a) {
      if (tetikOrani(a, n.tetik) < TETIK_ORANI) return null;
      if (typeof n.sayiSayisi === "number" && a.sayilar.length !== n.sayiSayisi) return null;
      const kalan = kalanKelimeler(a, n.tetik), girdi = [];
      for (const g of n.girdiler || []) { const v = girdiAl(g, a, kalan); if (v === undefined || v === "") return null; girdi.push(v); }
      const v = programCalistir(n.program, girdi);
      if (v === undefined) return null;
      const s = Z.dil.yaz(v);
      if (s === "" || s.length > 300) return null;
      return { cevap: (n.onEk || "") + s + (n.sonEk || ""), guven: n.guven || DONUSUM_GUVEN };
    };
  },
  donusum(n) {
    return function (a) {
      if (tetikOrani(a, n.tetik) < TETIK_ORANI) return null;
      const g = ARGUMANLAR[n.arguman] ? ARGUMANLAR[n.arguman](a, kalanKelimeler(a, n.tetik)) : undefined;
      if (g === undefined || g === "") return null;
      const v = aracCalistir(n.arac, g);
      const s = Z.dil.yaz(v);
      if (s === "") return null;
      return { cevap: (n.onEk || "") + s + (n.sonEk || ""), guven: n.guven || DONUSUM_GUVEN };
    };
  }
};
Z.sablon = {
  TETIK_ORANI, KOK_ILE_ESLE, DONUSUM_GUVEN, ARGUMANLAR, YAPILAR, tetikOrani, kalanKelimeler, aracCalistir, itibar,
  programCalistir, girdiAl, kavram, KAVRAMLAR,
  sar(n) {
    // yapısı sonradan yüklenen bir dosyada tanımlıysa ilk çağrıda kurulur
    let kurulu = null;
    const calis = n.calis || (YAPILAR[n.yapi] ? YAPILAR[n.yapi](n) : n.yapi ? function (a, Z) { if (!kurulu && YAPILAR[n.yapi]) kurulu = YAPILAR[n.yapi](n); return kurulu ? kurulu.call(this, a, Z) : null; } : null);
    if (!calis) throw new Error(n.ad + ": çalışma biçimi yok");
    // hangi dosyadan geldi, hangi karakterin klasöründe (karakterler/<id>/...)
    const dosya = Z._dosya || null, km = /^karakterler\/([a-z0-9-]+)\//.exec(dosya || "");
    const sarili = Object.assign({}, n, { dosya, karakter: km ? km[1] : (n.karakter || null),
      calis(a) {
        let r; try { r = calis.call(sarili, a, Z); } catch (e) { return null; }
        if (!r || n.tur !== "cevap") return r;
        if (typeof r.cevap !== "string" || !r.cevap.trim()) return null;
        r.guven = Math.max(0, Math.min(1, (r.guven || 0.5) * itibar(n.ad)));
        return r;
      }
    });
    Z.noronlar.push(sarili);
    return sarili;
  }
};
Z.noron = n => Z.sablon.sar(n);
