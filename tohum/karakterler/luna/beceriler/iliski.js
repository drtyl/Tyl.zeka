// Cevap: MESAJLA ÖĞRETME ve öğrendiğini kullanma.
// Öğretirken:  "günaydın çoğulu günaydınlar", "kalem kelimesinin tersi melak", "18in 2de 1i 9", "kitabın çoğulu = kitaplar"
// Sorarken:    "çiçek çoğulu", "çiçek kelimesinin çoğulu ne", "40ın 2de 1i kaç"
// Öğretilen örnekten KURAL çıkarır: hangi araç (ya da art arda iki araç) bu sonucu veriyor? Kural bulursa o ilişkiyi
// bütün kelimelere/sayılara uygular (ezber değil). Bulamazsa örneği hatırlar, kuralı bulmak için örnek ister.
// Öğretilen her örnek ayrıca sorun olarak eklenir; böylece sonradan bozulmaz.
const SORU_SOZU = /^(ne|nedir|neydi|nedır|nasıl|kaç|kaçtır|kaç eder|ne eder|ne olur|mı|mi|mu|mü|hangisi|söyle|yaz|söyler misin)$/;
const KOPULA = /^(.{2,}?)['’]?(dır|dir|dur|dür|tır|tir|tur|tür)$/;
const kucuk = s => String(s).toLocaleLowerCase("tr").trim();
const esit = (v, y) => { try { return v !== undefined && v !== null && kucuk(Z.dil.yaz(v)) === kucuk(y); } catch (e) { return false; } };
const sayiMi = s => /^-?\d+([.,]\d+)?$/.test(s);
const deger = s => sayiMi(s) ? Number(String(s).replace(",", ".")) : s;
const H = () => (Z.H.iliskiler = Z.H.iliskiler || {});
// İlişki sözü ("çoğulu", "2'de 1'i", "eş anlamlısı") anahtara dönüşür; sayılar # olur, kesme işaretleri atılır
// ünlü uyumu farkları aynı ilişkidir: "2'de 1'i" = "3'te 2'si" = "4'te 1'i"
const anahtar = r => kucuk(r).replace(/['’]/g, "").replace(/\d+([.,]\d+)?/g, "#").replace(/\s+/g, " ")
  .replace(/#(?:t|d)[ae]\b/g, "#de").replace(/#s?[ıiuü]\b/g, "#i");
const sayilar = r => (String(r).match(/\d+([.,]\d+)?/g) || []).map(x => Number(x.replace(",", ".")));
const IYELIK = /([ıiuü]|[ıiuü]n[ıiuü])$/;          // ilişki sözü iyelik ekiyle biter: çoğulu, tersi, anlamı, 1'i
// Bilinen kelime mi? (temel sözlük, öğretilen örnekler, senin sık kullandığın kelimeler)
function bilinen(w) {
  if ((Z.dil.TEMEL_SOZLUK || []).includes(w)) return true;
  if (((Z.H.kisi || {}).kelimeler || {})[w] >= 2) return true;
  for (const k in (Z.H.iliskiler || {})) if ((Z.H.iliskiler[k].ornekler || []).some(o => kucuk(o[0]) === w)) return true;
  return false;
}
// "günaydının", "kalemin", "18'in", "kitabın" → olası kök biçimleri (en olası önce)
function kokler(x) {
  const k = kucuk(x);
  const ap = /^(.+?)['’]/.exec(k); if (ap) return [ap[1]];
  const sy = /^(\d+(?:[.,]\d+)?)(n?[ıiuü]n|[ıiuü]|y[ıiuü]n)?$/.exec(k); if (sy) return [sy[1]];
  if (!/(n?[ıiuü]n)$/.test(k)) return [k];                        // tamlayan eki yoksa kelimenin kendisi
  if (bilinen(k)) return [k];                                     // "günaydın" bir kelimenin kendisi, "günayd+ın" değil
  const yum = { b: "p", c: "ç", d: "t", ğ: "k" }, l = [];
  const ekle = s => { if (s && s.length >= 2 && !l.includes(s)) l.push(s); };
  let kk = Z.dil.kok(k);
  if (kk === k) { const g = /^(.+?)(n[ıiuü]n|[ıiuü]n)$/.exec(k); kk = g ? g[1] : k; }   // sözlükte yoksa eki at
  if (kk !== k && yum[kk.slice(-1)]) ekle(kk.slice(0, -1) + yum[kk.slice(-1)]);          // kitab → kitap, çiçeğ → çiçek
  ekle(kk); ekle(k);
  return l;
}
// İlişkinin kuralını ara: tek araç, ikili sayı aracı, kesir ya da art arda iki araç
function kuralBul(ornekler, rel) {
  const T = Z.glia.aracTurleri(), adlar = Object.keys(T), bas = Date.now();
  const uyar = f => ornekler.every(([x, y, rs]) => { try { return esit(f(deger(x), rs || sayilar(rel)), y); } catch (e) { return false; } });
  const tur = x => typeof deger(x) === "number" ? "sayi" : "metin";
  const t0 = tur(ornekler[0][0]);
  if (!ornekler.every(o => tur(o[0]) === t0)) return null;
  if (t0 === "sayi" && /^# ?(d|t)[ae] #/.test(anahtar(rel))) {
    const f = (x, rs) => rs.length >= 2 && rs[0] ? x * rs[1] / rs[0] : undefined;
    if (uyar(f)) return { tur: "kesir", aciklama: "sayıyı paydaya bölüp payla çarpmak" };
  }
  // sözle yazılmış kesir: "yarısı", "çeyreği", "10'da biri", "üçte ikisi" → tek örnekten öğrenilir
  if (t0 === "sayi") { const kes = kesirOrani(rel); if (kes && uyar(x => x * kes.pay / kes.payda)) return { tur: "kesirSabit", kes, aciklama: "sayıyı " + kes.payda + "'ye bölüp " + kes.pay + " ile çarpmak" }; }
  // ilişkide sayı varsa ("3 katı", "5 fazlası") önce o sayıyı kullanan kurallar denenir; böylece "4 katı"na da uyar
  if (t0 === "sayi" && sayilar(rel).length) for (const a of adlar) if (T[a].ikiSayi) for (let i = 0; i < 3; i++) if (uyar((x, rs) => rs.length > i ? Z.araclar[a](x, rs[i]) : undefined)) return { tur: "iki", a: [a], i, aciklama: (Z.aracBilgi[a] || a) + " (ilişkideki sayıyla)" };
  for (const a of adlar) if (T[a][t0] && uyar(x => Z.araclar[a](x))) return { tur: "arac", a: [a], aciklama: Z.aracBilgi[a] || a };
  for (const a of adlar) {
    if (!T[a][t0]) continue;
    let ara; try { ara = Z.araclar[a](deger(ornekler[0][0])); } catch (e) { continue; }
    const t1 = typeof ara === "number" ? "sayi" : typeof ara === "string" ? "metin" : null; if (!t1) continue;
    for (const b of adlar) {
      if (Date.now() - bas > 400) return null;
      if (T[b][t1] && uyar(x => Z.araclar[b](Z.araclar[a](x)))) return { tur: "arac", a: [a, b], aciklama: (Z.aracBilgi[a] || a) + ", sonra " + (Z.aracBilgi[b] || b) };
    }
  }
  return null;
}
// Sözle yazılmış kesir oranını çıkar: "yarısı"→1/2, "çeyreği"→1/4, "10'da biri"→1/10, "üçte ikisi"→2/3
const KESIR_SOZ = { biri: 1, ikisi: 2, "üçü": 3, "uçu": 3, "dördü": 4, dordu: 4, "beşi": 5, besi: 5, "altısı": 6, altisi: 6, yedisi: 7, sekizi: 8, dokuzu: 9, onu: 10 };
const PAYDA_SOZ = { ikide: 2, "üçte": 3, uçte: 3, dörtte: 4, dortte: 4, "beşte": 5, beste: 5, altıda: 6, altida: 6, yedide: 7, sekizde: 8, dokuzda: 9, onda: 10 };
function kesirOrani(rel) {
  const r = kucuk(rel);
  if (/\b(yarısı|yarisi|yarım|yarim)\b/.test(r)) return { pay: 1, payda: 2 };
  if (/\b(çeyreği|çeyregi|çeyrek)\b/.test(r)) return { pay: 1, payda: 4 };
  let m = /(\d+)\s*['’]?\s*(?:d[ae]|t[ae])\s+(\d+|biri|ikisi|üçü|uçu|dördü|dordu|beşi|besi|altısı|altisi|yedisi|sekizi|dokuzu|onu)\b/i.exec(r);
  if (m) { const payda = +m[1], pay = /^\d/.test(m[2]) ? +m[2] : KESIR_SOZ[kucuk(m[2])]; if (payda && pay) return { pay, payda }; }
  m = /\b(ikide|üçte|uçte|dörtte|dortte|beşte|beste|altıda|altida|yedide|sekizde|dokuzda|onda)\s+(\d+|biri|ikisi|üçü|uçu|dördü|dordu|beşi|besi|altısı|altisi|yedisi|sekizi|dokuzu|onu)\b/i.exec(r);
  if (m) { const payda = PAYDA_SOZ[kucuk(m[1])], pay = /^\d/.test(m[2]) ? +m[2] : KESIR_SOZ[kucuk(m[2])]; if (payda && pay) return { pay, payda }; }
  return null;
}
function uygula(K, x, rs) {
  try {
    const v = deger(x);
    if (K.tur === "kesirSabit") return typeof v === "number" ? Z.dil.yaz(v * K.kes.pay / K.kes.payda) : undefined;
    if (K.tur === "kesir") return rs.length >= 2 && rs[0] ? Z.dil.yaz(v * rs[1] / rs[0]) : undefined;
    if (K.tur === "iki") return rs.length > K.i ? Z.dil.yaz(Z.araclar[K.a[0]](v, rs[K.i])) : undefined;
    let r = v; for (const a of K.a) r = Z.araclar[a](r);
    return r === undefined || r === null || (typeof r === "number" && !isFinite(r)) ? undefined : Z.dil.yaz(r);
  } catch (e) { return undefined; }
}
const kimin = x => typeof deger(x) === "number" ? "atlas" : "luna";
// Mesajı (X, ilişki, Y) olarak çöz. Y verilmemişse soru demektir.
function coz(ham) {
  let h = String(ham || "").trim().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
  h = h.replace(/(\d+) (['’]?(?:n?[ıiuü]n|y?[ıiuü]n|[dt][ae]|s?[ıiuü]))(?=\s|$)/g, "$1$2");   // "18 in 2 de 1 i" → "18in 2de 1i"
  let y = null;
  const ayr = /^(.+?)\s*(?:=|→|->|:)\s*(.+)$/.exec(h);
  if (ayr) { h = ayr[1].trim(); y = ayr[2].trim(); }
  let w = h.split(" ");
  let x, rel;
  const ki = w.findIndex(s => /^(kelimesinin|sözcüğünün|sayısının|sayisinin|harfinin)$/.test(kucuk(s)));
  if (ki > 0) { x = w.slice(0, ki).join(" "); w = w.slice(ki + 1); }
  else { x = w[0]; w = w.slice(1); }
  if (!w.length) return null;
  // soru sözleri sonda: "ne", "nedir", "kaç"
  let soru = false;
  while (w.length && SORU_SOZU.test(kucuk(w[w.length - 1]))) { w.pop(); soru = true; }
  // "üç artı dört" bir matematik işlemidir, öğretme değil: aritmetik işlem sözleri ilişki sayılmaz
  const ISLEM = /^(artı|arti|eksi|çarpı|carpi|çarpi|bölü|bolu|bölme|kere|kez|çarpım|carpim|artwhen|modu|üssü|ussu)$/;
  // "40ın 2de 1i": sonundaki söz bildiğim bir ilişkinin parçasıysa bu bir sorudur, cevap değil
  if (y === null && !soru && w.length >= 2 && !ISLEM.test(kucuk(w[w.length - 2])) && !(Z.H.iliskiler || {})[anahtar(w.join(" "))]) { y = w.pop(); const k = KOPULA.exec(y); if (k && /['’]/.test(y)) y = k[1]; }
  rel = w.join(" ");
  if (!rel || w.length > 3) return null;
  const son = kucuk(w[w.length - 1]).replace(/['’]/g, "");
  if (!IYELIK.test(son) || sayiMi(son)) return null;
  return { x, rel, y, soru, rs: sayilar(rel), kokler: ki > 0 ? [kucuk(x)] : kokler(x) };
}
function copulasiz(y) { const k = KOPULA.exec(y); return k ? k[1] : null; }

// Bir öğretmeyi (ham metin) incele: kuralı bul ama HENÜZ kaydetme (sınav sırasında da çağrılır).
// plan.uygula() çağrılınca gerçekten kaydeder. Öğretme değilse null.
function planla(ham) {
  const c = coz(ham); if (!c || c.y === null) return null;   // açık cevap (= / cevap) verildiyse "kaçtır" soru sözü olsa da öğretmedir
  const anah = anahtar(c.rel), E = H()[anah] || { ad: c.rel, kural: null, ornekler: [], ozel: {} };
  const yAday = [c.y].concat(copulasiz(c.y) ? [copulasiz(c.y)] : []);
  let x = c.kokler[0], y = c.y, kural = E.kural, yeniKural = false, istisna = false;
  const once = E.ornekler.filter(o => !E.ozel[o[0]]);
  if (kural) {
    let uydu = false;
    for (const k of c.kokler) for (const yy of yAday) if (!uydu && esit(uygula(kural, k, c.rs), yy)) { x = k; y = yy; uydu = true; }
    if (!uydu) istisna = true;
  } else {
    outer: for (const k of c.kokler) for (const yy of yAday) { const K = kuralBul(once.concat([[k, yy, c.rs]]), c.rel); if (K) { kural = K; yeniKural = true; x = k; y = yy; break outer; } }
  }
  if (!kural) x = kucuk(c.x);                                      // kural yoksa senin yazdığın biçimiyle hatırlar
  const Ad = E.ad || c.rel;
  return {
    x, y, kural, yeniKural, istisna, karakter: kimin(x), ad: Ad, soru: c.x + " " + c.rel,
    uygula(odevEkle) {
      const L = H(); const e = L[anah] = L[anah] || { ad: c.rel, kural: null, ornekler: [], ozel: {} };
      e.ornekler = e.ornekler.filter(o => kucuk(o[0]) !== kucuk(x)); e.ornekler.push([x, y, c.rs]); if (e.ornekler.length > 30) e.ornekler.shift();
      if (yeniKural) e.kural = kural;
      if (istisna || !kural) e.ozel[x] = y; else delete e.ozel[x];
      if (odevEkle) (Z.bekleyenOdevler = Z.bekleyenOdevler || []).push({ mesaj: c.x + " " + c.rel, cevap: y });
    }
  };
}
function planMetni(p) {
  if (p.yeniKural) {
    const dene = typeof deger(p.x) === "number" ? [40, 12].map(String) : ["kitap", "çiçek", "masa"].filter(k => k !== p.x).slice(0, 2);
    const goster = dene.map(d => { const v = uygula(p.kural, d, []); return v === undefined ? null : d + " → " + v; }).filter(Boolean);
    return "Anladım! " + p.x + " → " + p.y + ". \"" + p.ad + "\" kuralını buldum: " + p.kural.aciklama + "." + (goster.length ? " Artık hepsine uygulayabilirim: " + goster.join(", ") + "." : "");
  }
  if (p.kural && !p.istisna) return "Evet, " + p.x + " → " + p.y + ". Bu, bildiğim \"" + p.ad + "\" kuralına uyuyor.";
  if (p.istisna) return "Not aldım: " + p.x + " → " + p.y + ". Bu, \"" + p.ad + "\" kuralımın bir istisnası; bunu ayrıca hatırlayacağım.";
  return "Not aldım: " + p.x + " → " + p.y + ". Ama \"" + p.ad + "\" için bir kural bulamadım. Aynı türden 1–2 örnek daha verirsen kuralı çıkarmaya çalışırım.";
}
// Ezber tarafından çağrılır: açık "soru + cevap" bir ilişkiye uyuyorsa onu da öğren (genelleştirme). Gerçek kayıt yapar.
Z.iliskiOgret = function (soru, cevap) {
  const p = planla(soru + " = " + cevap); if (!p) return null;
  p.uygula(false);                                   // sorun ekleme ezber tarafında yapılıyor
  return { kural: !!p.kural, yeni: p.yeniKural };
};

// 1) ÖĞRETME (ayraçsız bare biçim: "günaydın çoğulu günaydınlar"). Açık "soru cevap" biçimini Ezber + Z.iliskiOgret alır.
Z.noron({
  ad: "ogren-iliski", tur: "cevap", aciklama: "\"günaydın çoğulu günaydınlar\" gibi öğretince kuralını çıkarır",
  calis(a) {
    if (Z.ogretmeAyir && Z.ogretmeAyir(a.ham)) return null;   // açık öğretme; Ezber alır (o da beni çağırır)
    // içinde soru sözü olan mesaj öğretme değildir ("araba kaç sesli harf" bir sorudur)
    if (Z.dil.kelimeler(a.ham).some(w => /^(kaç|kaçtır|ne|neyi|neden|nasıl|hangi|hangisi|kim|nerede|mı|mi|mu|mü|mısın|misin)$/.test(w))) return null;
    const p = planla(a.ham); if (!p) return null;
    return { cevap: planMetni(p), guven: 0.96, karakter: p.karakter, sonra() { p.uygula(true); } };
  }
});

// 2) ÖĞRENDİĞİNİ KULLANMA: "çiçek çoğulu", "çiçek kelimesinin çoğulu ne", "40ın 2de 1i kaç"
Z.noron({
  ad: "iliski", tur: "cevap", aciklama: "öğretilen ilişkileri (çoğulu, tersi, 2'de 1'i…) kuralıyla uygular",
  calis(a) {
    const L = Z.H.iliskiler; if (!L || !Object.keys(L).length) return null;
    const c = coz(a.ham); if (!c) return null;
    if (c.y !== null && !c.soru) return null;                     // bu bir öğretme; öteki nöron alır
    const E = L[anahtar(c.rel)]; if (!E) return null;
    for (const k of c.kokler) if (E.ozel && E.ozel[k] !== undefined) return { cevap: E.ozel[k], guven: 0.93, karakter: kimin(k) };
    if (!E.kural) return null;
    for (const k of c.kokler) { const v = uygula(E.kural, k, c.rs); if (v !== undefined && v !== "") return { cevap: v, guven: 0.9, karakter: kimin(k) }; }
    return null;
  }
});
