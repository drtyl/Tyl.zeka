// sistem/yenilik.js — YENİLİK MERAKI — Zihin yalnızca çözemediği soruya bakınca tekdüze kalır: soru yoksa kendini tekrar eder.
// Bu eklenti zihne YENİLİĞİ ödüllendiren bir merak verir:
//   1) Hiç kullanmadığı becerilere (araçlarına) merak eder. En az denediği aracı seçer, kendisi bir soru icat eder,
//      cevabını aracıyla hesaplar ve kendine ödev verir. Ödevi çözen nöronu evrim yazar → yeni beceri kazanır.
//      Ödüllendirme: hiç denenmemiş araç en çok, az denenmiş az puan alır; aynı şeyi tekrar tekrar denemez.
//   2) Senden yeni şey ister: sohbette arada bir merak ettiği şeyi sorar
//      (sık yazdığın ama anlamını bilmediği bir söz ya da uzun süredir çözemediği bir ödev). Cevabını yazınca öğrenir.
//   3) "neler keşfettin" yazınca: kaç becerisini kullandığını, son keşiflerini ve merak ettiklerini söyler.

const MERAK_SIKLIGI = /*ayar*/5;    // her kaç mesajda bir sana soru sorar (0 = hiç)
const ODEV_SINIRI = /*ayar*/12;     // açık ödev bundan fazlaysa yeni soru icat etmez
const Y = () => (Z.H.durum.yenilik = Z.H.durum.yenilik || { denenen: {}, kesif: [], sorulan: [], mesaj: 0 });
const kelimeAyir = ad => ad.replace(/^k-/, "").replace(/([a-zçğıöşü0-9])([A-ZÇĞİÖŞÜ])/g, "$1 $2").replace(/[_\-]+/g, " ").toLocaleLowerCase("tr").trim();
const kullanilan = () => { const s = {}; for (const n of Z.noronlar) for (const a of (Array.isArray(n.arac) ? n.arac : [])) s[a] = (s[a] || 0) + 1; return s; };

// Denemelik girdiler: okuduğu metinlerin terimleri, senin sık sözlerin, öğrendiği sözler ve sayılar
function girdiler(rnd) {
  const ks = [];
  for (const m of Z.H.metinler || []) ks.push(...(m.terimler || []).slice(0, 8));
  ks.push(...Object.keys(Z.H.bilgiler || {}).filter(k => !k.includes(" ")).slice(-15));
  ks.push("kalem", "kitap", "anestezi", "hasta", "ameliyat", "merhaba");
  const tetik = new Set(); for (const n of Z.noronlar) for (const t of (Array.isArray(n.tetik) ? n.tetik : [])) tetik.add(t);
  const temel = new Set(Z.dil.TEMEL_SOZLUK || []);
  const kel = ks.filter(w => /^[a-zçğıöşü]{4,14}$/.test(w) && !tetik.has(Z.dil.kok(w)) && !temel.has(Z.dil.kok(w)));
  if (!kel.length) kel.push("kalem", "kitap", "anestezi");
  const sayi = () => 2 + Math.floor(rnd() * 60);
  return [
    () => rnd.sec(kel),
    () => sayi(),
    () => [sayi(), sayi()]
  ];   // tek kelime, tek sayı ya da iki sayı: anlamlı, sorulabilir sorular (karışık listeler anlamsız ödev üretiyordu)
}
// 1) Yeni beceri merakı: en az denenmiş aracı seç, soru icat et, cevabı hesapla, ödev ver
function yeniBeceri(o) {
  const S = Y(), U = kullanilan(), Yd = Z.glia.yardim;
  const acik = o.kalanSorular.filter(q => q.kaynak === "ödev").length; if (acik >= ODEV_SINIRI) return null;
  const adaylar = Object.keys(Z.araclar).filter(a => !U[a] && kelimeAyir(a).split(" ").some(w => w.length >= 3));
  if (!adaylar.length) return null;
  // yenilik puanı: hiç denenmemiş → 1, her deneme puanı düşürür
  adaylar.sort((x, y) => 1 / (1 + (S.denenen[y] || 0)) - 1 / (1 + (S.denenen[x] || 0)) || o.rnd() - 0.5);
  const G = girdiler(o.rnd), T = Yd.aracTurleri();
  for (const ad of adaylar.slice(0, 6)) {
    S.denenen[ad] = (S.denenen[ad] || 0) + 1;
    const od = [], gorulen = new Set();
    for (const g of G) for (let t = 0; t < 3 && od.length < 2; t++) {
      const x = g(); if (x === undefined) continue;
      if (T[ad] && !T[ad][Yd.girdiTuru(x)]) continue;   // aracın almadığı türde girdi verme
      let v; try { v = Z.sablon.aracCalistir([ad], x); } catch (e) { continue; }
      if (!Yd.gecerli(v) || typeof v === "boolean") continue;
      const c = Z.dil.yaz(v), gx = Array.isArray(x) ? x.join(" ") : String(x);
      if (!c || c.length > 120 || c === gx || gorulen.has(c)) continue;
      if (typeof x === "string" && (v === 0 || c === "0")) continue;   // kelimeye anlamsız sıfır
      if (/e[+-]\d/.test(c) || (typeof v === "number" && Math.abs(v) > 1e9)) continue;   // akıl almaz büyük sayılar

      gorulen.add(c);
      od.push({ adimlar: [[kelimeAyir(ad) + " " + gx, c]], kaynak: "merak: " + ad });
    }
    if (od.length) {
      S.kesif.push({ t: new Date().toISOString(), ad, metin: "\"" + kelimeAyir(ad) + "\" becerisini merak etti: " + od.map(x => x.adimlar[0][0] + " → " + x.adimlar[0][1]).join(" · ") });
      while (S.kesif.length > 30) S.kesif.shift();
      return { yontem: "merak", odevler: od, baslik: "Merak: " + kelimeAyir(ad) };
    }
  }
  return null;
}
// Merak bir glia yöntemidir: soru kalmadığında da (boşta) çalışır; ne sıklıkla çalışacağına Mühendis karar verir
Z.glia.yontemEkle("merak", o => yeniBeceri(o) || { bos: true, baslik: "Merak edecek yeni beceri bulamadı" }, 0.12, { bosta: true });

// 2) Senden yeni şey isteme: arada bir merak ettiğini sorar
function merakSorusu() {
  const S = Y(), B = Z.H.bilgiler || {};
  const tetik = new Set(); for (const n of Z.noronlar) for (const t of (Array.isArray(n.tetik) ? n.tetik : [])) tetik.add(t);
  const iliski = new Set(); for (const k in (Z.H.iliskiler || {})) { for (const p of k.split(" ")) iliski.add(p); for (const o of Z.H.iliskiler[k].ornekler || []) iliski.add(String(o[0])); }   // öğretilen ilişki sözleri (çoğulu, tersi) zaten biliniyor
  const bilinen = w => { const k = Z.dil.kok(w); return iliski.has(w) || B[k] || tetik.has(k) || (Z.dil.TEMEL_SOZLUK || []).includes(k) || Object.keys(Z.araclar).some(a => a.toLocaleLowerCase("tr").includes(k)); };
  const kel = Object.entries((Z.H.kisi && Z.H.kisi.kelimeler) || {}).filter(([w, n]) => n >= 2 && w.length >= 4 && /^[a-zçğıöşü]+$/.test(w) && !S.sorulan.includes(w) && !bilinen(w)).sort((a, b) => b[1] - a[1]);
  if (kel.length) { const w = kel[0][0]; S.sorulan.push(w); return { soru: "🤔 Merak ettim: sık yazdığın \"" + w + "\" ne demek? Bir cümleyle anlatır mısın?", beklenti: { tur: "tanim", kavram: w, kalan: 1 } }; }
  return null;
}
const asilCevapla = Z.beyin.cevapla;
Z.beyin.cevapla = function (mesaj, secenek) {
  const r = asilCevapla(mesaj, secenek);
  if (secenek && secenek.sinav) return r;
  try {
    const S = Y(); S.mesaj = (S.mesaj || 0) + 1;
    if (MERAK_SIKLIGI > 0 && S.mesaj % MERAK_SIKLIGI === 0 && !r.anlamadi && !Z.H.durum.beklenti && !r.eylem && !(r.noron && /^(k-|anlam$|yenilik$|kurul$|muhendis$)/.test(r.noron))) {
      const m = merakSorusu();
      if (m) { r.cevap = r.cevap + "\n\n" + m.soru; Z.H.durum.beklenti = m.beklenti; while (S.sorulan.length > 100) S.sorulan.shift(); }
    }
  } catch (e) {}
  return r;
};

// 3) Rapor
Z.noron({
  ad: "yenilik", tur: "cevap", aciklama: "neler keşfettiğini ve neyi merak ettiğini anlatır",
  calis(a) {
    if (!/^(neler keşfettin|ne keşfettin|keşiflerin|yeniliklerin|neyi merak ediyorsun)\??$/.test(a.metin.trim().replace(/[.!?]+$/, ""))) return null;
    const S = Y(), U = kullanilan(), top = Object.keys(Z.araclar).length, kul = Object.keys(Z.araclar).filter(x => U[x]).length;
    const hic = Object.keys(Z.araclar).filter(x => !U[x] && !S.denenen[x]).length;
    const l = ["Becerilerim: " + top + " aracımın " + kul + " tanesini bir nöronumla kullanıyorum. " + hic + " tanesini henüz hiç merak etmedim."];
    if (S.kesif.length) l.push("Son merak ettiklerim:\n" + S.kesif.slice(-6).map(x => "• " + x.metin).join("\n"));
    else l.push("Henüz bir şey merak etmedim; gelişme çalıştıkça başlayacağım.");
    return { cevap: l.join("\n"), guven: 0.99 };
  }
});
