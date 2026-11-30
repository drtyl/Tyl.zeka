// sistem/ruya.js — ÖĞRENME ÇEKİRDEĞİ: DreamCoder'ın yöntemi (Ellis ve ark., MIT, 2020; github.com/ellisk42/ec, MIT lisansı),
// telefonda çalışacak şekilde JavaScript'e çevrildi. Üç aşama:
//   1) UYANIKLIK — bir sorunu çözen programı ARAR: programlar olasılığı en yüksekten düşüğe doğru denenir (rastgele değil).
//      Olasılıkları "yönlendirici" verir: sorunun örneklerine bakıp hangi araçların işe yarayacağını tahmin eden küçük bir ağ.
//      Bütün örneklere uyan en kısa (en olası) program bulunur ve karakterin becerisi olur.
//   2) UYKU / SOYUTLAMA — çözülmüş programlarda tekrar eden ortak parçayı bulur, onu yeni bir KAVRAM (araç) yapar ve
//      programları onunla kısaltır. Kütüphane büyüdükçe zor sorunlar kısa, yani kolay programlarla çözülür.
//   3) UYKU / RÜYA — kütüphaneden rastgele programlar kurup rastgele girdilerde çalıştırır: cevabı bilinen hayali sorunlar.
//      Yönlendirici bu rüyalarla ve gerçekten çözülmüş sorunlarla eğitilir; bir dahaki aramada doğru araca daha çabuk gider.
// Her karakterin kendi yönlendiricisi vardır (karakterler/<id>/gelisim/yonlendirici.js); kavramlar herkesindir (araclar/kavram-*.js).
const ARAMA_SURESI = /*ayar*/2500;   // bir uyanıklık adımında aramaya ayrılan en uzun süre (ms)
const BANKA_SINIRI = /*ayar*/350;    // her türden en çok kaç ara sonuç tutulur
const RUYA_SAYISI = /*ayar*/60;      // bir uykuda görülen rüya sayısı
const OGRENME_HIZI = /*ayar*/0.15;   // yönlendiricinin öğrenme hızı

const { aracTurleri, uydur, gecerli } = Z.glia.yardim;
const kisalt = s => (s = String(s)).length > 40 ? s.slice(0, 39) + "…" : s;
const turu = v => typeof v === "number" ? "s" : typeof v === "string" ? "m" : null;
const SABITLER = [{ k: 1, t: "s" }, { k: 2, t: "s" }, { k: 3, t: "s" }, { k: 10, t: "s" }, { k: 100, t: "s" }];

// ---------- İlkeller: araçların imzaları (girdi türleri → çıktı türü), örnek girdilerle denenerek bulunur ----------
function ilkeller() {
  const anahtar = Object.keys(Z.araclar).length + ":" + Object.keys(Z.sablon.KAVRAMLAR).length;
  if (Z._ruyaIlkel && Z._ruyaIlkel.anahtar === anahtar) return Z._ruyaIlkel.l;
  const T = aracTurleri(), l = [];
  const dene = (f, x) => { try { const v = f.apply(null, x); return gecerli(v) ? turu(v) : null; } catch (e) { return null; } };
  for (const ad in Z.araclar) {
    if (Z.karantina && Z.karantina.has && Z.karantina.has(ad)) continue;
    const f = Z.araclar[ad], t = T[ad] || {};
    if (t.sayi) { const c = dene(f, [12]) || dene(f, [7]); if (c) l.push({ ad, g: ["s"], c }); }
    if (t.metin) { const c = dene(f, ["kalem"]) || dene(f, ["Ankara"]); if (c) l.push({ ad, g: ["m"], c }); }
    if (t.ikiSayi) { const c = dene(f, [12, 3]) || dene(f, [10, 2]); if (c) l.push({ ad, g: ["s", "s"], c }); }
  }
  for (const ad in Z.sablon.KAVRAMLAR) {
    const k = Z.sablon.KAVRAMLAR[ad]; if (!Z.araclar[ad] || l.some(x => x.ad === ad)) continue;
    if (k.param.every(p => p === "s" || p === "m") && (k.cikti === "s" || k.cikti === "m")) l.push({ ad, g: k.param.slice(), c: k.cikti, kavram: true });
  }
  Z._ruyaIlkel = { anahtar, l };
  return l;
}

// ---------- Yönlendirici (tanıma ağı): sorunun özellikleri → her aracın olasılığı ----------
const OZ = 40;   // özellik sayısı
function ozellikler(g) {
  const f = new Array(OZ).fill(0); f[0] = 1;
  const e = g.ornekler[0], cevap = e.cevap, sayi = typeof cevap === "number";
  const ns = g.girdiTur.filter(t => t === "s").length, nm = g.girdiTur.length - ns;
  f[1] = sayi ? 1 : 0; f[2] = sayi ? 0 : 1;
  f[3] = ns === 0 ? 1 : 0; f[4] = ns === 1 ? 1 : 0; f[5] = ns >= 2 ? 1 : 0; f[6] = nm >= 1 ? 1 : 0;
  const s0 = e.girdi.find(v => typeof v === "number"), s1 = e.girdi.filter(v => typeof v === "number")[1];
  if (sayi && typeof s0 === "number" && s0 !== 0) {
    const r = cevap / s0;
    f[7] = r < 0 ? 1 : 0; f[8] = r >= 0 && r < 0.5 ? 1 : 0; f[9] = r >= 0.5 && r < 1 ? 1 : 0; f[10] = r === 1 ? 1 : 0; f[11] = r > 1 && r <= 2 ? 1 : 0; f[12] = r > 2 ? 1 : 0;
    f[13] = Number.isInteger(cevap) ? 1 : 0; f[14] = Number.isInteger(r) ? 1 : 0; f[15] = cevap !== 0 && Number.isInteger(s0 / cevap) ? 1 : 0;
    if (typeof s1 === "number") { f[16] = cevap > s0 + s1 ? 1 : 0; f[17] = cevap < Math.min(s0, s1) ? 1 : 0; f[18] = s1 !== 0 && Number.isInteger(s0 / s1) ? 1 : 0; }
  }
  const m0 = e.girdi.find(v => typeof v === "string");
  if (typeof m0 === "string") {
    const c = String(cevap), lm = m0.length || 1;
    f[19] = c.length < lm ? 1 : 0; f[20] = c.length === lm ? 1 : 0; f[21] = c.length > lm ? 1 : 0;
    f[22] = c.startsWith(m0) ? 1 : 0; f[23] = c.endsWith(m0) ? 1 : 0; f[24] = c.includes(m0) ? 1 : 0;
    f[25] = c === m0.split("").reverse().join("") ? 1 : 0; f[26] = /-/.test(c) ? 1 : 0; f[27] = / /.test(c) ? 1 : 0;
    f[28] = c === c.toLocaleUpperCase("tr") && c !== c.toLocaleLowerCase("tr") ? 1 : 0; f[29] = sayi ? 1 : 0;
    f[30] = new Set(c.toLocaleLowerCase("tr")).size < new Set(m0.toLocaleLowerCase("tr")).size ? 1 : 0;
  }
  // tetik sözleri (karma)
  for (const w of g.tetik || []) { let h = 7; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0; f[31 + (h % (OZ - 31))] = 1; }
  return f;
}
const MODELLER = {};
function model(kid, m) { if (kid && m && m.w) MODELLER[kid] = m; }
// Bir sorun için her aracın maliyeti (−log olasılık). Eğitilmemişse eşit; araç açıklaması tetik sözlerine uyuyorsa ucuz.
function maliyetler(g, kid, L) {
  const M = MODELLER[kid] || MODELLER._ortak || { w: {} }, f = ozellikler(g), skor = {};
  let mx = -Infinity;
  for (const p of L) {
    const w = M.w[p.ad]; let z = 0; if (w) for (let i = 0; i < OZ; i++) z += w[i] * f[i];
    if (g.tetik && g.tetik.length && Z.glia.yardim.uyum([p.ad], g.tetik).u) z += 1.2;   // bilgi: araç açıklaması mesajla uyuşuyor
    if (p.kavram) z += 0.5;                                                               // öğrenilmiş kavramlar biraz daha olası
    skor[p.ad + "/" + p.g.join("")] = z; if (z > mx) mx = z;
  }
  let top = 0; for (const k in skor) top += Math.exp(skor[k] - mx);
  const c = {}; for (const k in skor) c[k] = Math.max(0.3, -(skor[k] - mx - Math.log(top)));
  return c;
}
// Yönlendiriciyi eğit: her örnek = (özellikler, programda kullanılan araçlar). Çok sınıflı lojistik (softmax) iniş.
function egit(M, veri, L, tur) {
  M = M || { w: {} }; const adlar = Array.from(new Set(L.map(p => p.ad)));
  for (let t = 0; t < (tur || 4); t++) for (const d of veri) {
    if (!d.kullanilan.length) continue;
    const z = {}; let mx = -Infinity;
    for (const a of adlar) { const w = M.w[a]; let s = 0; if (w) for (let i = 0; i < OZ; i++) s += w[i] * d.f[i]; z[a] = s; if (s > mx) mx = s; }
    let top = 0; for (const a of adlar) top += Math.exp(z[a] - mx);
    for (const a of adlar) {
      const p = Math.exp(z[a] - mx) / top, hedef = d.kullanilan.filter(x => x === a).length / d.kullanilan.length, gr = hedef - p;
      if (Math.abs(gr) < 1e-4) continue;
      const w = M.w[a] || (M.w[a] = new Array(OZ).fill(0));
      for (let i = 0; i < OZ; i++) if (d.f[i]) w[i] += OGRENME_HIZI * gr * d.f[i];
    }
  }
  // küçük ağırlıkları at, yuvarla (dosya küçük kalsın)
  for (const a in M.w) { const w = M.w[a].map(x => Math.round(x * 1000) / 1000); if (w.every(x => Math.abs(x) < 0.01)) delete M.w[a]; else M.w[a] = w; }
  return M;
}

// ---------- 1) UYANIKLIK: yönlendirilmiş arama (aşağıdan yukarı, maliyet sırasıyla, gözlemsel eşdeğerlik) ----------
function yazOut(v) { return Z.dil.yaz(v); }
function ara(g, kid, bitis) {
  const L = ilkeller(), C = maliyetler(g, kid, L), n = g.ornekler.length;
  const banka = { s: [], m: [] }, gorulen = new Set();
  const anahtarOf = (vals, t) => t + "|" + vals.map(yazOut).join("\u0001");
  const koy = (e, c, vals, t) => { const k = anahtarOf(vals, t); if (gorulen.has(k)) return; gorulen.add(k); banka[t].push({ e, c, vals, t }); };
  // yapraklar: girdiler ve sabitler
  g.girdiTur.forEach((t, i) => koy({ v: i }, 1, g.ornekler.map(o => o.girdi[i]), t));
  for (const s of SABITLER) koy({ k: s.k }, 2.5, g.ornekler.map(() => s.k), s.t);
  const uyar = vals => {
    // bütün örneklere aynı ön/son ekle uymalı
    let on = null, son = null;
    for (let i = 0; i < n; i++) { const u = uydur(vals[i], String(g.ornekler[i].beklenen)); if (!u) return null; if (on === null) { on = u.onEk; son = u.sonEk; } else if (u.onEk !== on || u.sonEk !== son) return null; }
    return { onEk: on, sonEk: son };
  };
  // DreamCoder gibi: maliyet bantları halinde (−log olasılık) ucuzdan pahalıya; her bantta yalnız o banda düşen programlar kurulur
  const BANT = 1.5;
  let ust = 0, bulunan = null, denenen = 0;
  while (!bulunan && Date.now() < bitis && ust < 40) {
    const alt = ust; ust += BANT;
    for (const t in banka) banka[t].sort((a, b) => a.c - b.c);
    const yeni = [];
    const dene = (p, f, args, c) => {
      const vals = [];
      for (let i = 0; i < n; i++) { let v; try { v = args.length === 1 ? f(args[0].vals[i]) : f(args[0].vals[i], args[1].vals[i]); } catch (e) { v = undefined; } denenen++; if (!gecerli(v) || !turu(v)) return; vals.push(v); }
      const t = turu(vals[0]); if (vals.some(v => turu(v) !== t)) return;
      const k = anahtarOf(vals, t); if (gorulen.has(k)) return;
      gorulen.add(k);
      const x = { e: { f: p.ad, x: args.map(a => a.e) }, c, vals, t };
      yeni.push(x);
      const u = uyar(vals); if (u && (!bulunan || c < bulunan.y.c)) bulunan = { y: x, u };
    };
    for (const p of L) {
      if (Date.now() > bitis) break;
      const cp = C[p.ad + "/" + p.g.join("")], f = Z.araclar[p.ad]; if (cp === undefined || !f) continue;
      const A = banka[p.g[0]];
      if (p.g.length === 1) {
        for (const x of A) { const c = cp + x.c; if (c >= ust) break; if (c < alt) continue; dene(p, f, [x], c); }
      } else {
        const B = banka[p.g[1]]; if (!B.length) continue;
        dis: for (const x of A) {
          if (cp + x.c + B[0].c >= ust) break;
          if (Date.now() > bitis) break;
          for (const z of B) { const c = cp + x.c + z.c; if (c >= ust) break; if (c < alt) continue; dene(p, f, [x, z], c); if (Date.now() > bitis) break dis; }
        }
      }
    }
    // bandın yenileri bankaya (her türden en ucuz BANKA_SINIRI tanesi)
    yeni.sort((a, b) => a.c - b.c);
    const say = { s: 0, m: 0 };
    for (const x of yeni) if (say[x.t] < BANKA_SINIRI) { banka[x.t].push(x); say[x.t]++; }
  }
  return bulunan ? { program: bulunan.y.e, maliyet: bulunan.y.c, onEk: bulunan.u.onEk, sonEk: bulunan.u.sonEk, denenen } : { denenen };
}
// Programı okunur yaz: carp(g1, 2)
function okunur(e, adlar) {
  if ("v" in e) return (adlar && adlar[e.v]) || "g" + (e.v + 1);
  if ("p" in e) return "x" + (e.p + 1);
  if ("k" in e) return Z.dil.yaz(e.k);
  return e.f + "(" + e.x.map(x => okunur(x, adlar)).join(", ") + ")";
}
function kullanilanlar(e, l) { l = l || []; if (e && e.f) { l.push(e.f); for (const x of e.x) kullanilanlar(x, l); } return l; }

// ---------- Görev kurma: çözülemeyen bir sorundan (ve kardeşlerinden) girdi/çıktı örnekleri ----------
const kokYap = w => Z.dil.kok(Z.dil.kelimeler(w)[0] || w);
function cevapDegeri(b) { const s = String(b).trim(); return /^-?\d+([.,]\d+)?$/.test(s) ? Number(s.replace(",", ".")) : s; }
function gorevler(o) {
  const q = o.kalanSorular.find(x => x.adimlar.length === 1 && x.adimlar[0][1]); if (!q) return [];
  const [mesaj, beklenen] = q.adimlar[0];
  const a = Z.beyin.algila(mesaj, { sinav: true });
  const kel = a.ham.split(/\s+/).map(k => k.replace(/[.,!?;:]+$/g, "")).filter(Boolean);
  const sayiSoz = w => /^-?\d/.test(w) || (/^[a-zçğıöşü]+$/i.test(w) && Z.dil.sayilar(w).length > 0 && !/^(bir|on)$/i.test(w));
  const sayisiz = kel.filter(w => !sayiSoz(w));
  const yorumlar = [];
  // a) yalnız sayılar girdi; b) bir kelime de girdi (ilk ya da son kalan kelime)
  if (a.sayilar.length) yorumlar.push({ kelime: null });
  sayisiz.forEach((w, i) => yorumlar.push({ kelime: w, i }));
  const l = [];
  for (const y of yorumlar) {
    const tetik = Array.from(new Set(sayisiz.filter((w, j) => !(y.kelime && j === y.i)).map(kokYap))).filter(t => t.length >= 2).slice(0, 5);
    if (!tetik.length) continue;
    const girdiler = a.sayilar.slice(0, 3).map((_, i) => ({ s: i })), girdiTur = girdiler.map(() => "s");
    if (y.kelime) {
      const kalan = Z.sablon.kalanKelimeler(a, tetik); const j = kalan.indexOf(y.kelime);
      if (j < 0) continue;
      girdiler.push({ w: j === kalan.length - 1 ? -1 : j }); girdiTur.push("m");
    }
    if (!girdiler.length) continue;
    const oku = (ax) => { const kalan = Z.sablon.kalanKelimeler(ax, tetik), g = []; for (const s of girdiler) { const v = Z.sablon.girdiAl(s, ax, kalan); if (v === undefined || v === "") return null; g.push(v); } return g; };
    const ilk = oku(a); if (!ilk) continue;
    const ornekler = [{ girdi: ilk, beklenen, cevap: cevapDegeri(beklenen), soru: q }];
    // kardeşler: aynı tetik ve aynı sayıda sayı → aynı görevin başka örneği
    for (const x of o.kalanSorular.concat(o.cozulenSorular || [])) {
      if (x === q || x.adimlar.length !== 1 || !x.adimlar[0][1] || ornekler.length >= 6) continue;
      const ax = Z.beyin.algila(x.adimlar[0][0], { sinav: true });
      if (ax.sayilar.length !== a.sayilar.length || Z.sablon.tetikOrani(ax, tetik) < 1) continue;
      const gx = oku(ax); if (!gx) continue;
      ornekler.push({ girdi: gx, beklenen: x.adimlar[0][1], cevap: cevapDegeri(x.adimlar[0][1]), soru: x });
    }
    l.push({ q, tetik, girdiler, girdiTur, ornekler, sayiSayisi: a.sayilar.length, kelime: y.kelime });
  }
  // önce çok örnekli (genellenebilir) yorumlar
  return l.sort((x, y) => y.ornekler.length - x.ornekler.length);
}
function uyanik(o) {
  const G = gorevler(o); if (!G.length) return null;
  const kid = o.karakter ? o.karakter.id : null;
  const bitis = Date.now() + ARAMA_SURESI;   // aramanın kendi süresi (işçilerin süre sınırı yok; bekçi nabzı araçlardan alır)
  let denenen = 0;
  for (const g of G) {
    if (Date.now() > bitis) break;
    const pay = Date.now() + Math.max(200, (bitis - Date.now()) / Math.max(1, G.length - G.indexOf(g)));
    const r = ara(g, kid, Math.min(bitis, pay)); denenen += r.denenen;
    if (!r.program) continue;
    // girdiyi hiç kullanmayan program kural değil ezberdir
    if (!JSON.stringify(r.program).includes('"v":')) continue;
    return programOner(o, g, r);
  }
  return { bos: true, baslik: "\"" + kisalt(G[0].q.adimlar[0][0]) + "\" için " + denenen + " program denedi, uyan bulamadı" };
}
function programOner(o, g, r) {
  const q = g.q, a = Z.beyin.algila(q.adimlar[0][0], { sinav: true, gizli: q.gizle || null });
  let rakip = 0; for (const n of Z.noronlar) if (n.tur === "cevap") { try { const x = n.calis(a); if (x && x.guven > rakip) rakip = x.guven; } catch (e) {} }
  const guven = Math.round(Math.min(0.98, Math.max(Z.sablon.DONUSUM_GUVEN || 0.85, rakip + 0.02)) * 100) / 100;
  const adlar = g.girdiler.map(x => "s" in x ? ["ilk sayı", "ikinci sayı", "üçüncü sayı"][x.s] : "kelime");
  const ad = "d" + o.sayac();
  const n = { ad, tur: "cevap", evrim: true, yapi: "program", tetik: g.tetik, girdiler: g.girdiler, sayiSayisi: g.sayiSayisi, program: r.program, onEk: r.onEk, sonEk: r.sonEk, guven,
    aciklama: "\"" + g.tetik.join(" ") + "\" denince: " + okunur(r.program, adlar), dogum: o.adim, ornek: q.adimlar[0], ornekSayisi: g.ornekler.length };
  const kod = "// Arama ile bulundu (DreamCoder uyanıklık, adım " + o.adim + "): " + g.ornekler.map(x => "\"" + x.soru.adimlar[0][0].replace(/\n/g, " ") + "\" → \"" + String(x.beklenen).replace(/\n/g, " ") + "\"").join(" · ") + "\n" +
    "Z.noron(" + JSON.stringify(n, null, 1) + ");\n";
  return { tur: "uyanik", baslik: "Arayarak yeni beceri buldu: " + ad, ayrinti: n.aciklama + " (" + r.denenen + " program denedi, " + g.ornekler.length + " örneğe uyuyor)", dosyalar: { ["noronlar/cevap/" + ad + ".js"]: kod } };
}

// ---------- Çözülmüş programlar (kütüphane) ----------
function programNoronlari(o) {
  const l = [];
  for (const y in o.dosyalar) {
    if (!/^(noronlar\/cevap|karakterler\/[a-z0-9-]+\/beceriler)\/d\d+\.js$/.test(y)) continue;
    const m = /Z\.noron\(([\s\S]*)\);\s*$/.exec(o.dosyalar[y]); if (!m) continue;
    try { const n = JSON.parse(m[1]); if (n.yapi === "program" && n.program) l.push({ y, n, karakter: (/^karakterler\/([a-z0-9-]+)\//.exec(y) || [])[1] || null }); } catch (e) {}
  }
  return l;
}

// ---------- 2) UYKU / SOYUTLAMA: ortak parçalardan kavram çıkar ----------
function boyut(e) { return e && e.f ? 1 + e.x.reduce((t, x) => t + boyut(x), 0) : 0; }   // araç sayısı
// alt ağacın kalıbı: yapraklar (girdi ve parametre) x1, x2… olur; sabitler kalır
function kalip(e, par) {
  if ("v" in e || "p" in e) { par.push(e); return { p: par.length - 1 }; }
  if ("k" in e) return { k: e.k };
  return { f: e.f, x: e.x.map(x => kalip(x, par)) };
}
function altAgaclar(e, l) { l = l || []; if (e && e.f) { l.push(e); for (const x of e.x) altAgaclar(x, l); } return l; }
function degistir(e, anahtar, kavramAd) {
  if (!e || !e.f) return e;
  const par = []; const k = kalip(e, par);
  if (JSON.stringify(k) === anahtar) return { f: kavramAd, x: par.map(x => Object.assign({}, x)) };
  return { f: e.f, x: e.x.map(x => degistir(x, anahtar, kavramAd)) };
}
function soyutla(o) {
  const P = programNoronlari(o); if (P.length < 2) return null;
  const sayim = {};
  P.forEach((pn, i) => {
    const goruldu = new Set();
    for (const s of altAgaclar(pn.n.program)) {
      if (boyut(s) < 2) continue;                  // en az iki araç
      const par = [], k = JSON.stringify(kalip(s, par)); if (goruldu.has(k)) continue; goruldu.add(k);
      (sayim[k] = sayim[k] || { k, par: par.length, ornek: s, programlar: [], boyut: boyut(s) }).programlar.push(i);
    }
  });
  // kazanç: her kullanımda (boyut − 1) kısalır; kavramın kendisi bir kez yazılır (MDL)
  const adaylar = Object.values(sayim).filter(x => x.programlar.length >= 2 && x.par >= 1 && x.par <= 2).map(x => Object.assign(x, { kazanc: x.programlar.length * (x.boyut - 1) - x.boyut }));
  adaylar.sort((a, b) => b.kazanc - a.kazanc);
  const en = adaylar[0]; if (!en || en.kazanc <= 0) return { bos: true, baslik: "Uyudu; programlarda yeterince tekrar eden ortak parça yok" };
  // parametre türleri: örnekteki yaprakların türü
  const ilk = P[en.programlar[0]], parTur = [];
  const par = []; kalip(en.ornek, par);
  for (const x of par) { const g = ilk.n.girdiler[x.v]; parTur.push(g && "w" in g ? "m" : "s"); }
  let say = 1; while (o.dosyalar["araclar/kavram-" + say + ".js"]) say++;
  const kad = "kavram-" + say, govde = JSON.parse(en.k);
  // kavramın çıktı türü: bir örnek girdiyle çalıştırıp bak
  let cikti = "s"; try { const v = Z.sablon.programCalistir(govde, [], parTur.map(t => t === "s" ? 12 : "kalem")); cikti = typeof v === "string" ? "m" : "s"; } catch (e) {}
  const aciklama = okunur(govde) + " (" + en.programlar.length + " beceride ortak bulunan kavram)";
  const k = { ad: kad, param: parTur, cikti, govde, aciklama };
  const dosyalar = { ["araclar/" + kad + ".js"]: "// Uykuda bulundu (DreamCoder soyutlama): " + en.programlar.length + " becerinin ortak parçası\nZ.sablon.kavram(" + JSON.stringify(k) + ");\n" };
  for (const i of en.programlar) {
    const pn = P[i], n = Object.assign({}, pn.n, { program: degistir(pn.n.program, en.k, kad) });
    n.aciklama = n.aciklama.replace(/: .*$/, ": " + okunur(n.program));
    dosyalar[pn.y] = o.dosyalar[pn.y].replace(/Z\.noron\([\s\S]*\);\s*$/, "Z.noron(" + JSON.stringify(n, null, 1) + ");\n");
  }
  return { tur: "soyutlama", sadelesme: true, baslik: "Uykuda yeni bir kavram çıkardı: " + kad, ayrinti: okunur(govde) + " — " + en.programlar.length + " beceri bununla kısaldı", dosyalar };
}

// ---------- 3) UYKU / RÜYA: hayali sorunlarla yönlendiriciyi eğit ----------
const KELIMELER = ["kalem", "kitap", "masa", "araba", "çiçek", "defter", "ankara", "güneş", "deniz", "pencere", "elma", "okul"];
function rastgeleProgram(L, tur, derinlik, rnd, girdiTur) {
  const yaprak = () => {
    const l = girdiTur.map((t, i) => ({ v: i, t })).filter(x => x.t === tur);
    if (tur === "s" && rnd() < 0.25) return { k: SABITLER[Math.floor(rnd() * SABITLER.length)].k };
    return l.length ? { v: l[Math.floor(rnd() * l.length)].v } : null;
  };
  if (derinlik <= 0 || rnd() < 0.25) { const y = yaprak(); if (y) return y; }
  const aday = L.filter(p => p.c === tur); if (!aday.length) return yaprak();
  const p = aday[Math.floor(rnd() * aday.length)];
  const x = p.g.map(t => rastgeleProgram(L, t, derinlik - 1, rnd, girdiTur));
  if (x.some(v => !v)) return yaprak();
  return { f: p.ad, x };
}
function ruya(o) {
  const kid = o.karakter ? o.karakter.id : null; if (!kid) return null;
  const L = ilkeller(), rnd = o.rnd, veri = [];
  // yeni bir anı yoksa ve yakında eğitildiyse yeniden eğitmeye gerek yok (her uykuda zihin değişmesin)
  const aniSayisi = programNoronlari(o).length, M0 = MODELLER[kid];
  if (M0 && M0.aniSayisi === aniSayisi && M0.zaman && Date.now() - M0.zaman < 6 * 3600000) return { bos: true, baslik: "Dinleniyor (yönlendiricisi güncel)" };
  // anılar: gerçekten çözülmüş programlar (önce bu karakterinkiler)
  for (const pn of programNoronlari(o)) {
    const n = pn.n, a = Z.beyin.algila(n.ornek[0], { sinav: true }), kalan = Z.sablon.kalanKelimeler(a, n.tetik);
    const girdi = (n.girdiler || []).map(g => Z.sablon.girdiAl(g, a, kalan)); if (girdi.some(v => v === undefined)) continue;
    const g = { tetik: n.tetik, girdiTur: n.girdiler.map(x => "w" in x ? "m" : "s"), ornekler: [{ girdi, cevap: cevapDegeri(n.ornek[1]), beklenen: n.ornek[1] }] };
    const kat = pn.karakter === kid ? 3 : 1;
    for (let i = 0; i < kat; i++) veri.push({ f: ozellikler(g), kullanilan: kullanilanlar(n.program) });
  }
  // rüyalar
  let goruldu = 0;
  for (let i = 0; i < RUYA_SAYISI * 3 && goruldu < RUYA_SAYISI; i++) {
    if (Date.now() > o.bitis + 1500) break;
    const girdiTur = rnd() < 0.6 ? (rnd() < 0.5 ? ["s"] : ["s", "s"]) : ["m"];
    const tur = rnd() < 0.5 ? "s" : "m";
    const e = rastgeleProgram(L, tur, 1 + Math.floor(rnd() * 2), rnd, girdiTur); if (!e || !e.f) continue;
    const ornekler = [];
    for (let j = 0; j < 3; j++) {
      const girdi = girdiTur.map(t => t === "s" ? 1 + Math.floor(rnd() * 60) : KELIMELER[Math.floor(rnd() * KELIMELER.length)]);
      const v = Z.sablon.programCalistir(e, girdi); if (!gecerli(v) || !turu(v)) break;
      ornekler.push({ girdi, cevap: v, beklenen: Z.dil.yaz(v) });
    }
    if (ornekler.length < 3 || new Set(ornekler.map(x => Z.dil.yaz(x.cevap))).size < 2) continue;
    if (ornekler.every(x => x.girdi.some(g => Z.dil.yaz(g) === Z.dil.yaz(x.cevap)))) continue;   // girdiyi aynen veren rüya öğretmez
    veri.push({ f: ozellikler({ tetik: [], girdiTur, ornekler }), kullanilan: kullanilanlar(e) }); goruldu++;
  }
  if (!veri.length) return { bos: true, baslik: "Uyudu ama rüya göremedi" };
  const eski = MODELLER[kid] ? JSON.parse(JSON.stringify(MODELLER[kid])) : { w: {} };
  const M = egit(eski, veri, L, 4); M.ruya = (M.ruya || 0) + goruldu; M.ani = veri.length - goruldu; M.aniSayisi = aniSayisi; M.zaman = Date.now();
  const kod = "// " + (o.karakter.ad || kid) + "'ın yönlendiricisi (DreamCoder tanıma ağı). Rüyalarla ve çözdüğü sorunlarla eğitilir; elle değiştirmen gerekmez.\n" +
    "Z.ruya.model(" + JSON.stringify(kid) + ", " + JSON.stringify(M) + ");\n";
  return { tur: "ruya", bagimsiz: true, baslik: "Rüya gördü: " + goruldu + " rüya ve " + (veri.length - goruldu) + " anıyla yönlendiricisini eğitti", dosyalar: { ["karakterler/" + kid + "/gelisim/yonlendirici.js"]: kod } };
}

Z.ruya = { model, MODELLER, ilkeller, ozellikler, maliyetler, egit, ara, gorevler, soyutla, ruya: ruya, uyanik, okunur, programNoronlari };
// glia'ya üç yöntem: uyanıklık (sorun varken), soyutlama ve rüya (boştayken)
Z.glia.yontemEkle("uyanik", uyanik, 0.45);
// uyku: önce soyutlama (ortak parçadan kavram), çıkacak kavram yoksa rüya
function uyku(o) { const s = soyutla(o); if (s && !s.bos) return s; return ruya(o); }
Z.ruya.uyku = uyku;
Z.glia.yontemEkle("uyku", uyku, 0.35, { bosta: true });
