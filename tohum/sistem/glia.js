// sistem/glia.js — GLİA: zihnin kendini geliştiren destek hücreleri.
// Her adımda bir değişiklik ÖNERİR; değişikliği çekirdeğin sınav kapısı dener: konuşma sınavında hiçbir şey bozulmuyor ve
// en az bir soru daha doğru cevaplanıyorsa zihne eklenir. Glia kendi oranlarını da (ORANLAR) deneyimle ayarlar.
const ORANLAR = /*oranlar*/{"genelle":0.6,"tetikBudama":0.1,"argumanDegistir":0.06,"budama":0.06,"ayar":0.12,"kesif":0,"gliaOgren":0.06}/*son*/;
const KESIF_SINIRI = /*ayar*/80;
const DERINLIK2 = /*ayar*/true;

// ---------- Araç türleri: hangi araç neyle çalışır (örnek girdilerle denenir) ----------
const ORNEK = { metin: ["kedi", "Merhaba Dünya", "ali", "Ankara"], sayi: [3, 10, 0, 7], ikiSayi: [[3, 4], [10, 2], [7, 7]], kelimeListesi: [["ev", "kalem"], ["su", "ateş", "toprak"]], sayiListesi: [[3, 1, 2], [5, 5, 8]] };
function gecerli(v) { if (v === undefined || v === null || typeof v === "function") return false; if (typeof v === "number" && !isFinite(v)) return false; const s = Z.dil.yaz(v); return s !== "" && s.length < 300 && !/NaN|undefined|\[object/.test(s); }
function aracTurleri() {
  if (Z._aracTur) return Z._aracTur;
  const T = {};
  for (const ad in Z.araclar) {
    const f = Z.araclar[ad]; T[ad] = {};
    for (const tur in ORNEK) {
      if ((tur === "ikiSayi") !== (f.length === 2)) continue;
      let ok = 0, farkli = new Set();
      for (const g of ORNEK[tur]) { try { const v = tur === "ikiSayi" ? f(g[0], g[1]) : f(Array.isArray(g) ? g.slice() : g); if (gecerli(v)) { ok++; farkli.add(Z.dil.yaz(v)); } } catch (e) {} }
      let ayni = 0; for (const g of ORNEK[tur]) { try { const v = tur === "ikiSayi" ? f(g[0], g[1]) : f(Array.isArray(g) ? g.slice() : g); if (Z.dil.yaz(v) === Z.dil.yaz(g)) ayni++; } catch (e) {} }
      if (ok >= ORNEK[tur].length - 1 && farkli.size > 1 && ayni * 2 < ok) T[ad][tur] = true;   // bir örnekte (ör. 0) çalışmaması sorun değil
    }
  }
  return (Z._aracTur = T);
}
const girdiTuru = v => Array.isArray(v) ? (typeof v[0] === "number" ? (v.length === 2 ? "ikiSayi" : "sayiListesi") : "kelimeListesi") : typeof v === "number" ? "sayi" : "metin";
const ciktiTuru = v => Array.isArray(v) ? (typeof v[0] === "number" ? "sayiListesi" : "kelimeListesi") : typeof v === "number" ? "sayi" : typeof v === "string" ? "metin" : null;

// Bir değeri beklenen cevaba uydur: tam eşit ya da başına/sonuna sabit söz eklenmiş
// Karşılaştırma: noktalama önemsiz, kelimelerin ilk harfinin büyük/küçük olması önemsiz; geri kalan harfler aynen tutmalı (MASA ≠ masa)
const ilkKucuk = x => String(x).replace(/[.,!?;:"'’()]/g, " ").replace(/\s+/g, " ").trim().split(" ").map(w => w.charAt(0).toLocaleLowerCase("tr") + w.slice(1)).join(" ");
function uydur(v, beklenen) {
  if (!gecerli(v)) return null;
  const s = Z.dil.yaz(v), n = ilkKucuk;
  const ns = n(s), nb = n(beklenen);
  if (!ns) return null;
  if (ns === nb) return { onEk: "", sonEk: "" };
  const i = beklenen.indexOf(s);
  if (i >= 0 && s.length >= 2) {
    const on = beklenen.slice(0, i), son = beklenen.slice(i + s.length), harf = /[A-Za-zÇĞİÖŞÜçğıöşü0-9]/;
    // eklenen söz kelimeye yapışık olmamalı ("kitap"+"lar" ezberdir, kural değil)
    if (on && harf.test(on.slice(-1))) return null; if (son && harf.test(son[0])) return null;
    if (on.length + son.length <= 60 && (on + son).trim().length >= 2) return { onEk: on, sonEk: son };
  }
  return null;
}
// ---------- BİLGİ: araçların açıklamaları. Mesajdaki sözler bir aracın açıklamasında geçiyorsa önce o denenir ----------
function aracKokleri() {
  if (Z._aracKok) return Z._aracKok;
  const K = {};
  for (const ad in Z.araclar) {
    const metin = (Z.aracBilgi[ad] || "") + " " + ad.replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])/g, "$1 $2");
    K[ad] = new Set(Z.dil.kelimeler(metin).map(Z.dil.kok).filter(k => k.length >= 3).map(k => k.slice(0, 4)));
  }
  return (Z._aracKok = K);
}
// Araç zinciri ile mesajdaki ipucu sözlerin uyumu: kaç ipucu sözü araçların açıklamasında geçiyor
function uyum(zincir, ipuclari) {
  const K = aracKokleri(); let u = 0; const bulunan = [];
  for (const i of ipuclari) { const k = i.slice(0, 4); if (k.length >= 3 && zincir.some(ad => K[ad] && K[ad].has(k))) { u++; bulunan.push(i); } }
  return { u, bulunan };
}

// ---------- 1) GENELLE: çözülemeyen bir sınav sorusuna kural yazan nöron ----------
function genelle(o) {
  const q = o.rnd.sec(o.kalanSorular.filter(q => q.adimlar.length === 1 && q.adimlar[0][1]));
  if (!q) return null;
  const [mesaj, beklenen] = q.adimlar[0];
  const a = Z.beyin.algila(mesaj, { sinav: true });
  const T = aracTurleri(), araclar = Object.keys(Z.araclar);
  const kel = a.ham.split(/\s+/).map(k => k.replace(/[.,!?;:]+$/g, "")).filter(Boolean);
  // sayı sözleri ("yedi yüz otuz") de sayıdır: tetiğe girmez (yoksa her sayı için ayrı nöron yazılır)
  const sayiSoz = w => /^-?\d/.test(w) || (/^[a-zçğıöşü]+$/i.test(w) && Z.dil.sayilar(w).length > 0 && !/^(bir|on)$/i.test(w));
  const kokYap = w => Z.dil.kok(Z.dil.kelimeler(w)[0] || w);
  const denemeler = [];
  // a) kelime işlemleri: bir kelime (ya da tırnak içi) işlenir, geri kalan kelimeler tetik olur
  kel.forEach((w, i) => { if (!sayiSoz(w)) denemeler.push({ tetik: kel.filter((x, j) => j !== i && !sayiSoz(x)).map(kokYap), arguman: i === kel.length - 1 ? "sonKelime" : i === 0 ? "ilkKelime" : "tumu" }); });
  if (/["“'‘]/.test(a.ham)) denemeler.push({ tetik: a.ham.replace(/["“'‘][^"”'’]+["”'’]/, " ").split(/\s+/).filter(Boolean).map(kokYap), arguman: "tirnakIci" });
  // b) sayı işlemleri
  const sayisiz = kel.filter(x => !sayiSoz(x)).map(kokYap);
  if (a.sayilar.length >= 1) denemeler.push({ tetik: sayisiz, arguman: "ilkSayi" });
  if (a.sayilar.length >= 2) { denemeler.push({ tetik: sayisiz, arguman: "ikiSayi" }); denemeler.push({ tetik: sayisiz, arguman: "sayiListesi" }); }
  o.rnd.karistir(denemeler);
  // Önce en basit açıklama: aynen kullan (0 araç) → tek araç → iki araç. Basit olan genellenir, karmaşık olan ezberler.
  const hazir = [];
  for (const d of denemeler) {
    const tetik = Array.from(new Set(d.tetik)).filter(t => t.length >= 2).slice(0, 4); if (!tetik.length) continue;
    const g = Z.sablon.ARGUMANLAR[d.arguman](a, Z.sablon.kalanKelimeler(a, tetik));
    if (g === undefined || g === "") continue;
    // işlenecek söz büyük harfle başlıyorsa ya da bilinen bir söz değilse (Ankara, kalem…) daha olası; tetik ise bilinen sözlerdir
    const w = typeof g === "string" ? g : "", bilinen = w && Z.dil.TEMEL_SOZLUK.includes(Z.dil.kok(w)) ? 1 : 0, ozel = /^[A-ZÇĞİÖŞÜ]/.test(w) ? 1 : typeof g === "number" || (Array.isArray(g) && typeof g[0] === "number") ? 0.5 : 0;
    const tetikBilinen = tetik.filter(t => Z.dil.TEMEL_SOZLUK.some(b => t.startsWith(b))).length / tetik.length;
    hazir.push({ tetik, arguman: d.arguman, g, gt: girdiTuru(g), puan: bilinen - ozel - tetikBilinen });
  }
  hazir.sort((x, y) => x.puan - y.puan);
  // BİLİNÇLİ ARAMA: bütün uyan açıklamaları topla, en iyisini seç.
  // Puan = araç açıklamasının mesajla uyumu (bilgi) + başka örneklere de uyması (genelleme) − karmaşıklık − ezber
  const benzerSorular = o.kalanSorular.filter(x => x !== q && x.adimlar.length === 1 && x.adimlar[0][1]);
  const adaylar = [];
  const ekle = (d, zincir, u, derinlik) => {
    const uy = uyum(zincir, d.tetik);
    let digerleri = 0;
    for (const x of benzerSorular) {
      const ax = Z.beyin.algila(x.adimlar[0][0], { sinav: true });
      if (Z.sablon.tetikOrani(ax, d.tetik) < 1) continue;
      const gx = Z.sablon.ARGUMANLAR[d.arguman](ax, Z.sablon.kalanKelimeler(ax, d.tetik));
      if (gx === undefined || gx === "") continue;
      let vx; try { vx = Z.sablon.aracCalistir(zincir, gx); } catch (e) { continue; }
      const ux = uydur(vx, x.adimlar[0][1]); if (ux && ux.onEk === u.onEk && ux.sonEk === u.sonEk) digerleri++;
    }
    const ezber = (u.onEk + u.sonEk).replace(/\s/g, "").length > 0 ? 1 : 0;
    adaylar.push({ d, zincir, u, uy, digerleri, puan: 3 * uy.u + 2 * digerleri - 0.7 * derinlik - 1.5 * ezber - 0.3 * d.puan });
  };
  // aynen kullanma: ön/son söz ekleniyorsa ya da yazıyla söylenen sayı rakamla isteniyorsa ("yirmi üç" → 23)
  const yaziylaSayi = !/\d/.test(mesaj);
  for (const d of hazir) { const u = uydur(d.g, beklenen); if (u && ((u.onEk + u.sonEk).trim() || (typeof d.g === "number" && yaziylaSayi))) ekle(d, [], u, 0); }
  for (const d of hazir) {
    // önce açıklaması mesajla uyuşan araçlar
    const sirali = araclar.filter(ad => T[ad][d.gt]).sort((x, y) => uyum([y], d.tetik).u - uyum([x], d.tetik).u);
    for (const ad of sirali) {
      let v; try { v = Z.sablon.aracCalistir([ad], d.g); } catch (e) { continue; }
      const u = uydur(v, beklenen); if (u) ekle(d, [ad], u, 1);
    }
  }
  if (DERINLIK2 && !adaylar.some(x => x.uy.u > 0)) for (const d of hazir) {
    const birinci = araclar.filter(x => T[x][d.gt]).sort((x, y) => uyum([y], d.tetik).u - uyum([x], d.tetik).u);
    for (const ad of birinci) {
      if (Date.now() > o.bitis) break;
      let v; try { v = Z.sablon.aracCalistir([ad], d.g); } catch (e) { continue; }
      const ct = ciktiTuru(v); if (!ct) continue;
      for (const ad2 of araclar) {
        if (!T[ad2][ct]) continue;
        let v2; try { v2 = Z.sablon.aracCalistir([ad2], v); } catch (e) { continue; }
        const u = uydur(v2, beklenen); if (u) ekle(d, [ad, ad2], u, 2);
      }
    }
  }
  if (adaylar.length) {
    adaylar.sort((x, y) => y.puan - x.puan);
    // aynı puanlılar arasında rastlantı: başarısız olan seçim bir dahaki sefere başka adayla denensin
    const en = adaylar.filter(x => x.puan === adaylar[0].puan);
    const s = o.rnd.sec(en);
    const neden = [];
    if (s.uy.u) neden.push("\"" + s.uy.bulunan.join(", ") + "\" sözü " + s.zincir.join("+") + " aracının açıklamasında geçiyor");
    if (s.digerleri) neden.push(s.digerleri + " başka örneğe de uyuyor");
    if (!s.zincir.length) neden.push("sözü aynen kullanıyor");
    if (adaylar.length > 1) neden.push(adaylar.length + " olası açıklama arasından seçti");
    return noronOner(o, q, s.d.tetik, s.d.arguman, s.zincir, s.u, neden.join("; "));
  }
  return { bos: true, baslik: "\"" + kisalt(mesaj) + "\" için kural bulamadı" };
}
const kisalt = s => (s = String(s)).length > 40 ? s.slice(0, 39) + "…" : s;
const ARG_AD = { tumu: "kalan sözler", sonKelime: "son kelime", ilkKelime: "ilk kelime", tirnakIci: "tırnak içindeki söz", ilkSayi: "sayı", ikiSayi: "iki sayı", sayiListesi: "sayılar", kelimeListesi: "kelimeler", enUzunKelime: "en uzun kelime" };
function noronOner(o, q, tetik, arguman, arac, u, neden) {
  // Bu mesajda başka bir nöron daha emin cevap veriyorsa, yeni nöron biraz daha emin olmalı (sınav karar verir)
  const a = Z.beyin.algila(q.adimlar[0][0], { sinav: true, gizli: q.gizle || null });
  let rakip = 0; for (const n of Z.noronlar) if (n.tur === "cevap") { const r = n.calis(a); if (r && r.guven > rakip) rakip = r.guven; }
  const guven = Math.round(Math.min(0.98, Math.max(Z.sablon.DONUSUM_GUVEN || 0.85, rakip + 0.02)) * 100) / 100;
  const ad = "e" + o.sayac();
  const bilgi = arac.length ? arac.map(x => (Z.aracBilgi[x] || x)).join(", sonra ") : "aynen kullanır";
  const n = { ad, tur: "cevap", evrim: true, yapi: "donusum", tetik, arguman, arac, onEk: u.onEk, sonEk: u.sonEk, guven,
    aciklama: "\"" + tetik.join(" ") + "\" denince " + (ARG_AD[arguman] || arguman) + " için: " + bilgi, dogum: o.adim, ornek: q.adimlar[0] };
  const kod = "// Evrimle doğdu (adım " + o.adim + "): \"" + q.adimlar[0][0].replace(/\n/g, " ") + "\" → \"" + q.adimlar[0][1].replace(/\n/g, " ") + "\"\n" +
    "Z.noron(" + JSON.stringify(n, null, 1) + ");\n";
  return { tur: "genelle", baslik: "Yeni beceri yazdı: " + ad, ayrinti: n.aciklama + (neden ? ". Neden: " + neden + "." : ""), dosyalar: { ["noronlar/cevap/" + ad + ".js"]: kod } };
}
// ---------- 2) Evrimle doğmuş nöronları değiştirme ----------
function evrimNoronlari(o) { return Object.keys(o.dosyalar).filter(y => /^(noronlar\/cevap|karakterler\/[a-z0-9-]+\/beceriler)\/e\d+\.js$/.test(y)); }
function noronOku(kod) { const m = /Z\.noron\(([\s\S]*)\);\s*$/.exec(kod); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } }
function noronYaz(eskiKod, n) { return eskiKod.replace(/Z\.noron\([\s\S]*\);\s*$/, "Z.noron(" + JSON.stringify(n, null, 1) + ");\n"); }
function tetikBudama(o) {
  const y = o.rnd.sec(evrimNoronlari(o).filter(y => { const n = noronOku(o.dosyalar[y]); return n && n.tetik.length >= 2; }));
  if (!y) return null;
  const n = noronOku(o.dosyalar[y]), i = Math.floor(o.rnd() * n.tetik.length), atilan = n.tetik[i];
  n.tetik = n.tetik.filter((x, j) => j !== i);
  return { tur: "tetikBudama", baslik: n.ad + " daha genel oldu", ayrinti: "\"" + atilan + "\" artık gerekmiyor; tetik: " + n.tetik.join(" "), dosyalar: { [y]: noronYaz(o.dosyalar[y], n) } };
}
function argumanDegistir(o) {
  const y = o.rnd.sec(evrimNoronlari(o)); if (!y) return null;
  const n = noronOku(o.dosyalar[y]); if (!n) return null;
  const kelimeli = ["tumu", "sonKelime", "ilkKelime", "enUzunKelime"]; if (!kelimeli.includes(n.arguman)) return null;
  const yeni = o.rnd.sec(kelimeli.filter(x => x !== n.arguman)); const eski = n.arguman; n.arguman = yeni;
  return { tur: "argumanDegistir", baslik: n.ad + " girdisini değiştirdi", ayrinti: ARG_AD[eski] + " → " + ARG_AD[yeni], dosyalar: { [y]: noronYaz(o.dosyalar[y], n) } };
}
// ---------- 3) Budama (sadeleşme): gereksiz nöron ya da araç silinir, sınav bozulmuyorsa kabul ----------
function budama(o) {
  const evrim = evrimNoronlari(o);
  const kesif = Object.keys(o.dosyalar).filter(y => /^araclar\/kesif\d+\.js$/.test(y));
  const kullanilan = new Set(); for (const y of evrim) { const n = noronOku(o.dosyalar[y]); if (n) n.arac.forEach(a => kullanilan.add(a)); }
  for (const y of kesif) { const m = /Z\.araclar\["([^"]+)"\]/g; let r; while ((r = m.exec(o.dosyalar[y]))) kullanilan.add(r[1]); }
  const adaylar = evrim.concat(kesif.filter(y => !kullanilan.has(y.replace(/^araclar\/|\.js$/g, "")) && o.rnd() < 0.3));
  const y = o.rnd.sec(adaylar); if (!y) return null;
  return { tur: "budama", sadelesme: true, baslik: y.replace(/^.*\/|\.js$/g, "") + " silinmek istendi", ayrinti: "Sınav bozulmazsa gereksiz demektir.", dosyalar: { [y]: null } };
}
// ---------- 4) Yapı ve sistem ayarları: /*ayar*/ işaretli değerleri değiştirme ----------
function ayar(o) {
  const yollar = Object.keys(o.dosyalar).filter(y => /\.js$/.test(y) && /\/\*ayar\*\//.test(o.dosyalar[y]) && y !== "sistem/glia.js");
  const y = o.rnd.sec(yollar); if (!y) return null;
  const kod = o.dosyalar[y], re = /(const\s+([A-Z_0-9]+)\s*=\s*)\/\*ayar\*\/(true|false|-?\d+(?:\.\d+)?)/g, l = []; let m;
  while ((m = re.exec(kod))) l.push({ i: m.index, tam: m[0], on: m[1], ad: m[2], deger: m[3] });
  const s = o.rnd.sec(l); if (!s) return null;
  // Yön bilgisi: çözemediği sorularda çoğunlukla "anlamadım" diyorsa eşikleri düşür, yanlış cevap veriyorsa yükselt
  let yon = 0;
  if (/ESIK/.test(s.ad) && o.kalanSorular.length) {
    let anlamadi = 0, yanlis = 0;
    for (const q of o.kalanSorular.slice(0, 12)) { const H0 = Z.H; Z.H = JSON.parse(JSON.stringify(H0)); Z.H.durum.beklenti = null; try { const r = Z.beyin.cevapla(q.adimlar[0][0], { sinav: true, gizli: q.gizle || null }); r.anlamadi ? anlamadi++ : yanlis++; } catch (e) {} Z.H = H0; }
    yon = anlamadi > yanlis ? -1 : yanlis > anlamadi ? 1 : 0;
  }
  let yeni;
  if (s.deger === "true" || s.deger === "false") yeni = s.deger === "true" ? "false" : "true";
  else {
    const v = parseFloat(s.deger), carp = yon < 0 ? [0.8, 0.9] : yon > 0 ? [1.1, 1.25] : [0.8, 0.9, 1.1, 1.25];
    yeni = String(Math.round(Math.max(0, v * o.rnd.sec(carp) + (v === 0 ? 0.1 : 0)) * 1000) / 1000); if (yeni === s.deger) return null;
  }
  const yeniKod = kod.slice(0, s.i) + s.on + "/*ayar*/" + yeni + kod.slice(s.i + s.tam.length);
  const duzey = /^sistem\/sablon/.test(y) ? "nöron yapısı" : /^sistem\//.test(y) ? "sistem" : "nöron";
  return { tur: "ayar", duzey, baslik: "Kendi " + duzey + " ayarını değiştirdi (" + y + ")", ayrinti: s.ad + ": " + s.deger + " → " + yeni + (yon ? (yon < 0 ? " (çözemediği sorularda çok \"anlamadım\" diyordu)" : " (çözemediği sorularda yanlış cevap veriyordu)") : ""), dosyalar: { [y]: yeniKod } };
}
// ---------- 5) Araç keşfi: iki aracı art arda bağlayıp yeni araç yapar ----------
function kesif(o) {
  const say = Object.keys(o.dosyalar).filter(y => /^araclar\/kesif\d+\.js$/.test(y)).length; if (say >= KESIF_SINIRI) return null;
  const T = aracTurleri(), l = Object.keys(T).filter(a => T[a].metin || T[a].sayi);
  const A = o.rnd.sec(l); if (!A) return null;
  const tur = T[A].metin ? "metin" : "sayi";
  let ct; try { ct = ciktiTuru(Z.araclar[A](ORNEK[tur][0])); } catch (e) { return null; }
  const B = o.rnd.sec(l.filter(b => b !== A && T[b][ct])); if (!B) return null;
  const imza = x => { try { return ORNEK[tur].map(g => Z.dil.yaz(x(g))).join("|"); } catch (e) { return null; } };
  const yeni = imza(g => Z.araclar[B](Z.araclar[A](g)));
  if (!yeni || /NaN|undefined/.test(yeni) || new Set(yeni.split("|")).size < 2) return null;
  for (const ad of l) if (T[ad][tur] && imza(Z.araclar[ad]) === yeni) return null;   // zaten var olan bir davranış
  const ad = "kesif" + o.sayac();
  const kod = "// Araç keşfi (adım " + o.adim + ")\nZ.arac(" + JSON.stringify(ad) + ", function (x) { return Z.araclar[" + JSON.stringify(B) + "](Z.araclar[" + JSON.stringify(A) + "](x)); }, " +
    JSON.stringify((Z.aracBilgi[A] || A) + ", sonra " + (Z.aracBilgi[B] || B)) + ");\n";
  return { tur: "kesif", bagimsiz: true, baslik: "Yeni araç keşfetti: " + ad, ayrinti: (Z.aracBilgi[A] || A) + " → " + (Z.aracBilgi[B] || B), dosyalar: { ["araclar/" + ad + ".js"]: kod } };
}
// ---------- 6) Glia kendini ayarlar: hangi yöntem daha çok kabul aldıysa onu daha sık dener ----------
function gliaOgren(o) {
  // Yalnızca sınavı iyileştiren yöntemler arasında öğrenir (keşif ve budama sabit kalır)
  const OGRENEN = ["genelle", "tetikBudama", "argumanDegistir", "ayar"];
  const ist = o.istatistik || {}; let toplam = 0;
  for (const k of OGRENEN) toplam += (ist[k] || {}).deneme || 0;
  if (toplam < 150) return null;
  const yeni = Object.assign({}, ORANLAR); let fark = 0, top = 0, pay = 0;
  for (const k of OGRENEN) { const s = ist[k] || { deneme: 0, kabul: 0 }; yeni[k] = (s.kabul + 1) / (s.deneme + 6); top += yeni[k]; pay += ORANLAR[k]; }
  for (const k of OGRENEN) { yeni[k] = Math.round((0.6 * ORANLAR[k] + 0.4 * pay * yeni[k] / top) * 1000) / 1000; yeni[k] = Math.max(0.03, yeni[k]); fark = Math.max(fark, Math.abs(yeni[k] - ORANLAR[k])); }
  if (fark < 0.02) return null;
  const kod = o.dosyalar["sistem/glia.js"].replace(/\/\*oranlar\*\/[\s\S]*?\/\*son\*\//, "/*oranlar*/" + JSON.stringify(yeni) + "/*son*/");
  return { tur: "gliaOgren", bagimsiz: true, istatistikSifirla: true, baslik: "Glia kendi kurallarını ayarladı", ayrinti: Object.keys(yeni).map(k => k + " " + Math.round(ORANLAR[k] * 100) + "→" + Math.round(yeni[k] * 100) + "%").join(", "), dosyalar: { "sistem/glia.js": kod } };
}
const YONTEMLER = { genelle, tetikBudama, argumanDegistir, budama, ayar, kesif, gliaOgren };
// EKLENTİLER: senin (ya da zihnin) yazdığı düşünme yöntemleri buraya eklenir: Z.glia.yontemEkle("ad", function (o) {...}, oran)
const EK = {};
// Bir karakterin gelisim/ klasöründen gelen yöntem yalnızca o karakter (ya da yardım ettiği sırada) çalışırken kullanılır
function yontemEkle(ad, f, oran, secenek) { if (typeof f === "function") EK[ad] = { f, oran: typeof oran === "number" ? oran : 0.2, bosta: !!(secenek && secenek.bosta), karakter: ((/^karakterler\/([a-z0-9-]+)\/gelisim\//.exec(Z._dosya || "") || [])[1]) || null }; }
// Yöntem seçimi: Mühendis (sistem/kurul.js) varsa o seçer (deneyimden öğrenerek); yoksa oranlara göre rastgele
function sec(or, o) {
  for (const k of o.yasakYontem || []) if (k in or) or[k] = 0;      // karantinadaki yöntemler (bekçi)
  // çalışan karakterin tarzı: uzmanlığına uyan yöntemleri daha çok seçer; başka karakterin kişisel yöntemini kullanmaz
  for (const k in or) {
    if (EK[k] && EK[k].karakter && (!o.karakter || EK[k].karakter !== o.karakter.id)) or[k] = 0;
    else if (o.karakter && o.karakter.yontemler && o.karakter.yontemler[k]) or[k] *= o.karakter.yontemler[k];
  }
  let top = 0; for (const k in or) top += or[k];
  if (top <= 0) return null;
  if (Z.muhendis && typeof Z.muhendis.sec === "function") { try { const y = Z.muhendis.sec(or, o); if (y && or[y] > 0) return y; } catch (e) {} }
  let r = o.rnd() * top;
  for (const k in or) { r -= or[k]; if (r <= 0) return k; }
  return null;
}
function calistir(yontem, o) {
  let p; try { p = (YONTEMLER[yontem] || EK[yontem].f)(o); } catch (e) { p = { bos: true, baslik: yontem + " hata verdi: " + e.message }; }
  if (p) {
    p.yontem = p.yontem || yontem;
    if (Z.muhendis && Z.muhendis.baglam) { try { p.baglam = Z.muhendis.baglam(o); } catch (e) {} }
    if (p.dosyalar) { const s = JSON.stringify(p.dosyalar); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; p.iz = h.toString(36); }
  }
  return p || { bos: true, yontem, baslik: "", baglam: Z.muhendis && Z.muhendis.baglam ? Z.muhendis.baglam(o) : null };
}
function oner(o) {
  // Çözülecek soru yoksa: sadeleşme ya da "boşta çalışan" yöntemler (merak gibi); hiçbiri yoksa yeni şey öğretilmesini bekler
  if (!o.kalanSorular.length) {
    const or = { budama: 0.15 };
    for (const k in EK) if (EK[k].bosta) or[k] = EK[k].oran;
    const y = sec(or, o);
    if (y) { const p = calistir(y, o); if (p && !p.bos) return p; }
    return { bos: true, bekle: true, yontem: "bekle", baslik: "Bütün sınavları geçiyorum; yeni bir şey öğretmeni ya da merak edecek bir şey bulmayı bekliyorum." };
  }
  const or = Object.assign({}, ORANLAR);
  for (const k in EK) or[k] = EK[k].bosta ? 0 : EK[k].oran;   // merak gibi boşta yöntemleri, bir sorun üzerinde çalışırken kullanılmaz
  if (!o.kalanSorular.some(q => q.adimlar.length === 1 && q.adimlar[0][1])) or.genelle = 0; else or.genelle = Math.max(or.genelle, 0.35);
  const yontem = sec(or, o) || "kesif";
  return calistir(yontem, o);
}
// Eklentilerin kullanabileceği yardımcılar
Z.glia = { ORANLAR, oner, sec, aracTurleri, yontemEkle, eklentiler: EK, yontemler: YONTEMLER, yardim: { aracTurleri, uydur, uyum, girdiTuru, ciktiTuru, noronOner, gecerli, ARG_AD } };
