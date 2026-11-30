// sistem/anlam.js — ANLAM KATMANI — Zihin sözlerin anlamını KALIPTAN değil, KULLANIMDAN öğrenir.
// Bir sözün anlamı, hangi sözlerle birlikte kullanıldığıdır: "naber" de "nasılsın" da hep "iyiyim" cevabıyla geçiyorsa,
// zihin bu ikisinin YAKIN olduğunu kendisi fark eder; kimse ona "eş anlamlı" demez.
// Nereden öğrenir: öğrettiğin cevaplar (mesaj ↔ cevap), sınav soruları, okuduğun metinlerin cümleleri, sohbetteki mesajların.
// Ne yapar:
//   1) Hiçbir nöron bilmediğinde, anlamca en yakın öğrendiği mesajın cevabını verir (ortak kelime olmasa da).
//   2) Evrimde: çözemediği bir soruda, bir nöronun tetik sözüne anlamca yakın söz görürse o nöronun bu söze uyan kopyasını yazar
//      (sınav kapısından geçerse kalır). Böylece öğrendiği beceriyi yeni söyleyişlere kendisi genişletir.
//   3) "kalem kelimesine yakın sözler", "naber ile nasılsın benzer mi", "anlam haritan" komutları.

const BAGLAM_SINIRI = 24;   // her söz için en çok kaç bağlam sözü saklanır
const SOZ_SINIRI = /*ayar*/300;
const YAKIN_ESIK = /*ayar*/0.7;     // iki söz bundan yakınsa "anlamca yakın"
const CEVAP_ESIK = /*ayar*/0.8;     // mesaj bundan yakınsa öğrendiği cevabı verir
const DURAK = new Set(["ve", "ile", "bir", "bu", "şu", "o", "de", "da", "mi", "mı", "mu", "mü", "ki", "ne", "için", "gibi", "çok", "daha", "en", "ama", "veya", "ya", "her"]);

const A = () => (Z.H.durum.anlam = Z.H.durum.anlam || { v: {}, n: {}, ogr: { k: 0, m: [], q: [] } });
const sozler = s => Z.dil.kelimeler(String(s || "")).map(Z.dil.kok).filter(k => k.length >= 2 && !DURAK.has(k) && !/^\d+$/.test(k));
// Birlikte geçen sözler birbirinin bağlamına eklenir; sık sözler daha az sayılır.
// Her söz için bağlamı: { bağlam sözü: ağırlık } (en güçlü BAGLAM_SINIRI tanesi tutulur)
function ogren(gruplar) {
  const S = A();
  for (const [sol, sag, agirlik] of gruplar) {
    for (const w of sol) for (const c of sag) {
      if (w === c) continue;
      const v = S.v[w] || (S.v[w] = {});
      v[c] = Math.round(((v[c] || 0) + agirlik / Math.log(2 + (S.n[c] || 0))) * 100) / 100;
      const k = Object.keys(v); if (k.length > BAGLAM_SINIRI + 8) { k.sort((x, y) => v[y] - v[x]); for (const x of k.slice(BAGLAM_SINIRI)) delete v[x]; }
    }
    for (const w of new Set(sol.concat(sag))) S.n[w] = (S.n[w] || 0) + 1;
  }
  const l = Object.keys(S.v);
  if (l.length > SOZ_SINIRI * 1.2) { l.sort((a, b) => (S.n[b] || 0) - (S.n[a] || 0)); for (const w of l.slice(SOZ_SINIRI)) { delete S.v[w]; delete S.n[w]; } }
}
const cumleOgren = s => { const w = sozler(s); if (w.length >= 2) ogren([[w, w, 1]]); };
const ciftOgren = (m, c) => { const a = sozler(m), b = sozler(c); if (!a.length || !b.length) return; ogren([[a, b, 2], [b, a, 2], [a, a, 1]]); };
function kosinus(x, y) { let p = 0, a = 0, b = 0; for (const k in x) { a += x[k] * x[k]; if (y[k]) p += x[k] * y[k]; } for (const k in y) b += y[k] * y[k]; return a && b ? p / Math.sqrt(a * b) : 0; }
function yakinlik(w1, w2) { const S = A(); if (w1 === w2) return 1; const x = S.v[w1], y = S.v[w2]; return x && y && (S.n[w1] || 0) >= 2 && (S.n[w2] || 0) >= 2 ? kosinus(x, y) : 0; }
function yakinlar(w, n) { const S = A(); if (!S.v[w]) return []; return Object.keys(S.v).filter(x => x !== w && (S.n[x] || 0) >= 2).map(x => [x, yakinlik(w, x)]).filter(x => x[1] > 0.3).sort((a, b) => b[1] - a[1]).slice(0, n || 5); }
// İki mesajın anlamca yakınlığı: her sözün öbür mesajdaki en yakın sözüyle eşleşmesi
function mesajYakinlik(m1, m2) {
  const a = Array.from(new Set(sozler(m1))), b = Array.from(new Set(sozler(m2))); if (!a.length || !b.length) return 0;
  // bilinmeyen sözler (bağlamı olmayan) sayılmaz; ama sözlerin en az yarısı bilinmeli
  const S = A(), bilinen = x => x.filter(w => S.v[w] && (S.n[w] || 0) >= 2 || (a.includes(w) && b.includes(w)));
  const yon = (x, y) => { const k = bilinen(x); if (!k.length || k.length < x.length / 2) return 0; return k.reduce((t, w) => t + Math.max(...y.map(z => w === z ? 1 : yakinlik(w, z))), 0) / k.length; };
  return Math.min(yon(a, b), yon(b, a));
}
// Henüz öğrenmediği kalıpları, metinleri öğren (her biri bir kez)
function tazele() {
  const S = A(), K = Z.H.kaliplar || [];
  if (S.ogr.k < K.length) { for (const k of K.slice(S.ogr.k)) ciftOgren(k.mesaj, k.cevap); S.ogr.k = K.length; }
  for (const m of Z.H.metinler || []) if (!S.ogr.m.includes(m.id)) { for (const c of m.cumleler.slice(0, 400)) cumleOgren(c); S.ogr.m.push(m.id); }
  if (S.ogr.m.length > 50) S.ogr.m = S.ogr.m.slice(-50);
}
Z.anlam = { yakinlik, yakinlar, mesajYakinlik, sozler };

// Sohbetteki mesajlarından da öğren (sınavda değil)
const asilCevapla = Z.beyin.cevapla;
Z.beyin.cevapla = function (mesaj, secenek) {
  const r = asilCevapla(mesaj, secenek);
  if (!(secenek && secenek.sinav) && !(r.noron && /^(k-|anlam$|yenilik$|kurul$|muhendis$)/.test(r.noron))) { try { cumleOgren(mesaj); } catch (e) {} }
  return r;
};

// 1) Anlamca en yakın öğrenilmiş mesajın cevabı (son çare: güveni düşük)
Z.noron({
  ad: "anlam", tur: "cevap", aciklama: "anlamca en yakın öğrendiği mesajın cevabını verir (ortak kelime olmasa da)",
  calis(a) {
    const h = a.ham.trim().replace(/[.!?]+$/, ""), k = h.toLocaleLowerCase("tr");
    if (!a.sinav) { try { tazele(); } catch (e) {} }
    let m;
    if ((m = /^(.+?)\s+(?:kelimesine|sözüne|sözcüğüne)\s+(?:yakın|benzer)\s+(?:sözler|kelimeler)$|^(.+?)\s+neye benziyor$/.exec(k))) {
      const w = Z.dil.kok((Z.dil.kelimeler(m[1] || m[2])[0]) || ""), l = yakinlar(w, 6);
      return { cevap: l.length ? "\"" + (m[1] || m[2]) + "\" sözüne anlamca yakın bulduklarım: " + l.map(([x, p]) => x + " (%" + Math.round(p * 100) + ")").join(", ") : "\"" + (m[1] || m[2]) + "\" sözünü henüz yeterince kullanmadık, anlamını çıkaramadım.", guven: 0.99 };
    }
    if ((m = /^(.+?)\s+ile\s+(.+?)\s+benzer mi$/.exec(k))) {
      const p = mesajYakinlik(m[1], m[2]);
      return { cevap: "\"" + m[1] + "\" ile \"" + m[2] + "\" anlamca %" + Math.round(p * 100) + " yakın" + (p >= YAKIN_ESIK ? "; bence benzer." : p > 0.4 ? "; biraz benziyor." : "; bence farklı (ya da henüz yeterince görmedim)."), guven: 0.99 };
    }
    if (/^anlam haritan$|^anlam haritanı göster$/.test(k)) {
      const S = A(), l = Object.keys(S.v).filter(x => (S.n[x] || 0) >= 3).sort((x, y) => S.n[y] - S.n[x]).slice(0, 12);
      if (!l.length) return { cevap: "Anlam haritam henüz boş. Benimle konuştukça ve bana öğrettikçe dolacak.", guven: 0.99 };
      return { cevap: "Öğrendiğim " + Object.keys(S.v).length + " söz var. En çok kullandıklarımız ve onlara yakın sözler:\n" + l.map(w => "• " + w + " ≈ " + (yakinlar(w, 3).map(x => x[0]).join(", ") || "—")).join("\n"), guven: 0.99 };
    }
    // son çare: anlamca en yakın kalıp
    const K = Z.H.kaliplar || []; if (!K.length || !sozler(h).length) return null;
    let en = null, ep = 0;
    for (const x of K) { if (a.gizli && a.gizli === x.id) continue; if (Z.dil.normal(x.mesaj) === a.metin) continue; const p = mesajYakinlik(h, x.mesaj); if (p > ep) { ep = p; en = x; } }
    if (!en || ep < CEVAP_ESIK) return null;
    return { cevap: en.cevap, guven: 0.5 + (ep - CEVAP_ESIK) * 0.3, kalip: en.id, aciklama: "\"" + en.mesaj + "\" ile anlamca %" + Math.round(ep * 100) + " yakın" };
  }
});

// 2) Evrim: sınav sorularından da öğren; tetik sözüne anlamca yakın söz görürsen nöronun o söze uyan kopyasını yaz
const noronOku = kod => { const m = /Z\.noron\(([\s\S]*)\);\s*$/.exec(kod || ""); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } };
function anlamGenelle(o) {
  tazele();
  const S = A();
  for (const q of o.kalanSorular.concat(o.cozulenSorular || [])) if (!S.ogr.q.includes(q.id) && q.adimlar.length === 1 && q.adimlar[0][1]) { ciftOgren(q.adimlar[0][0], q.adimlar[0][1]); S.ogr.q.push(q.id); }
  if (S.ogr.q.length > 400) S.ogr.q = S.ogr.q.slice(-400);
  const q = o.rnd.sec(o.kalanSorular.filter(q => q.adimlar.length === 1 && q.adimlar[0][1])); if (!q) return null;
  const mw = sozler(q.adimlar[0][0]);
  const yollar = Object.keys(o.dosyalar).filter(y => /^(noronlar\/cevap|karakterler\/[a-z0-9-]+\/beceriler)\/[ezc]\d+\.js$/.test(y));
  const adaylar = [];
  for (const y of yollar) {
    const n = noronOku(o.dosyalar[y]); if (!n || !Array.isArray(n.tetik)) continue;
    // tetiğin her sözü mesajda ya aynen ya da anlamca yakın bir sözle karşılanmalı; en az biri "yakın" olmalı
    const es = []; let tamam = true;
    for (const t of n.tetik) { if (mw.includes(t)) { es.push([t, t, 1]); continue; } const b = mw.map(w => [w, yakinlik(t, w)]).sort((x, z) => z[1] - x[1])[0]; if (!b || b[1] < YAKIN_ESIK) { tamam = false; break; } es.push([t, b[0], b[1]]); }
    if (tamam && es.some(x => x[0] !== x[1])) adaylar.push({ y, n, es, p: es.reduce((t, x) => t + x[2], 0) });
  }
  if (!adaylar.length) return { bos: true, baslik: "Anlamca yakın beceri bulamadı" };
  adaylar.sort((x, z) => z.p - x.p);
  const s = adaylar[0], ad = "e" + o.sayac();
  const n = Object.assign({}, s.n, { ad, tetik: s.es.map(x => x[1]), dogum: o.adim, ornek: q.adimlar[0], aciklama: s.n.aciklama + " (anlamca: " + s.es.filter(x => x[0] !== x[1]).map(x => x[0] + "≈" + x[1]).join(", ") + ")" });
  const kod = "// Anlam katmanı yazdı (adım " + o.adim + "): " + s.n.ad + " nöronunun becerisi, anlamca yakın sözlere: " + s.es.filter(x => x[0] !== x[1]).map(x => x[0] + " ≈ " + x[1] + " (%" + Math.round(x[2] * 100) + ")").join(", ") + "\nZ.noron(" + JSON.stringify(n, null, 1) + ");\n";
  return { tur: "anlam", duzey: "nöron", baslik: "Anlamdan genelledi: " + ad, ayrinti: s.n.ad + " becerisini \"" + q.adimlar[0][0] + "\" söyleyişine taşıdı (" + s.es.filter(x => x[0] !== x[1]).map(x => x[0] + "≈" + x[1]).join(", ") + ")", dosyalar: { ["noronlar/cevap/" + ad + ".js"]: kod } };
}
Z.glia.yontemEkle("anlam", anlamGenelle, 0.2);
