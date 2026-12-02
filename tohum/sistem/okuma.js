// sistem/okuma.js — OKUMA: yüklediğin metinleri okur, tanımları öğrenir, sorulara metinden cevap bulur, özet çıkarır,
// kavramlar arasındaki bağları (kavram haritası) kurar. Metni insan gibi "anlamaz"; cümleleri, kelimeleri ve kalıpları kullanır.
const OZET_CUMLE = /*ayar*/5;
const CEVAP_ESIK = /*ayar*/2;          // soru ile cümle arasında en az kaç ortak söz olmalı
const SORU_SOZ = ["nedenle", "sağlayan", "eden", "olan", "olur", "yapılır", "kullanılır", "arasında", "birlikte", "yaklaşık", "sonra", "önce", "kadar", "üzere", "yani", "ayrıca", "ancak", "fakat", "veya", "ya", "her", "tüm", "hepsi", "bazı", "ne", "neler", "nedir", "nelerdir", "nasıl", "neden", "niçin", "kim", "kaç", "hangi", "mı", "mi", "mu", "mü", "var", "yok", "bir", "bu", "şu", "o", "ve", "ile", "için", "gibi", "daha", "çok", "olan", "olarak", "ise", "de", "da", "ki", "metin", "metinde", "yazıyor", "hakkında"];

const anahtar = s => Z.dil.kelimeler(s).map(Z.dil.kok).join(" ");
const ic = k => k.length >= 3 && !SORU_SOZ.includes(k) && !/^\d+$/.test(k);
const k4 = k => k.slice(0, 5);
function cumleler(metin) {
  return String(metin).replace(/\r/g, "").split(/(?<=[.!?…])\s+(?=[A-ZÇĞİÖŞÜ0-9"“(])|\n{1,}/).map(s => s.replace(/\s+/g, " ").trim()).filter(s => s.length >= 8);
}
// Tanım kalıpları: "X, ... -dır." · "X: ..." · "... X denir." · "X ... olarak tanımlanır." · "MAC (minimum alveoler konsantrasyon)"
function tanimBul(c) {
  let m;
  if ((m = /^([A-ZÇĞİÖŞÜa-zçğıöşü0-9\- ]{2,40}?)\s*[:–—-]\s+(.{5,})$/.exec(c))) return [m[1], m[2]];
  if ((m = /^([A-ZÇĞİÖŞÜa-zçğıöşü0-9\- ]{2,40}?),\s+(.{5,}?)(dır|dir|dur|dür|tır|tir|tur|tür)\.?$/.exec(c))) return [m[1], m[2]];
  if ((m = /^(.{5,}?)\s+(?:'?[ae]|'?y[ae])?\s*([A-ZÇĞİÖŞÜa-zçğıöşü\- ]{2,40}?)\s+denir\.?$/.exec(c))) return [m[2], m[1]];
  if ((m = /^([A-ZÇĞİÖŞÜa-zçğıöşü0-9\- ]{2,40}?)\s+(.{5,}?)\s+olarak tanımlanır\.?$/.exec(c))) return [m[1], m[2]];
  // "Propofol bir intravenöz anestezik ilaçtır." → propofol: bir intravenöz anestezik ilaç
  if ((m = /^([A-ZÇĞİÖŞÜ][A-Za-zçğıöşüÇĞİÖŞÜ0-9\-]*(?: [A-Za-zçğıöşüÇĞİÖŞÜ0-9\-]+){0,2}) (bir .{3,80}?)(dır|dir|dur|dür|tır|tir|tur|tür)\.?$/.exec(c))) return [m[1], m[2]];
  return null;
}
function kisaltmalar(c) {
  const l = []; const re = /\b([A-ZÇĞİÖŞÜ]{2,8})\s*\(([^)]{5,80})\)|([A-Za-zçğıöşüÇĞİÖŞÜ][^()]{4,60}?)\s*\(([A-ZÇĞİÖŞÜ]{2,8})\)/g; let m;
  while ((m = re.exec(c))) { if (m[1]) l.push([m[1], m[2]]); else l.push([m[4], m[3].split(/[,;.]/).pop().trim()]); }
  return l;
}
function oku(baslik, metin) {
  const C = cumleler(metin);
  if (!C.length) return { hata: "Metinde okunacak cümle bulamadım." };
  const H = Z.H, id = "m" + Date.now().toString(36);
  // sıklık
  const say = {}, asil = {};
  const ck = C.map(c => {
    const w = Z.dil.kelimeler(c), k = [];
    for (const x of w) { const kk = Z.dil.kok(x); if (!ic(kk)) continue; k.push(kk); (asil[kk] = asil[kk] || {})[x] = (asil[kk][x] || 0) + 1; }
    for (const x of new Set(k)) say[x] = (say[x] || 0) + 1; return k;
  });
  // kökü değil, metinde en çok yazılan halini göster ("irri" değil "irrite")
  const goster = k => Object.entries(asil[k] || { [k]: 1 }).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
  // tanımlar
  const yeni = [];
  for (const c of C) {
    const t = tanimBul(c); const parcalar = (t ? [t] : []).concat(kisaltmalar(c));
    for (const [kavram, tanim] of parcalar) {
      const a = anahtar(kavram); if (!a || a.split(" ").length > 5) continue;
      if (!H.bilgiler[a]) { H.bilgiler[a] = tanim.replace(/\s+/g, " ").trim(); yeni.push(kavram.trim()); }
    }
  }
  // terimler: sık geçen, temel sözlükte olmayan sözler
  const terimler = Object.entries(say).filter(([k, n]) => n >= 2 && k.length >= 4 && !Z.dil.TEMEL_SOZLUK.includes(k)).sort((a, b) => b[1] - a[1]).slice(0, 20).map(x => goster(x[0]));
  // özet: önemli sözleri çok içeren cümleler (metindeki sırasıyla)
  const puan = ck.map((k, i) => ({ i, p: k.reduce((s, x) => s + (say[x] > 1 ? say[x] : 0), 0) / Math.sqrt(k.length + 1) }));
  const ozet = puan.slice().sort((a, b) => b.p - a.p).slice(0, OZET_CUMLE).sort((a, b) => a.i - b.i).map(x => x.i);
  H.metinler = H.metinler || [];
  H.metinler.push({ id, baslik: baslik || ("Metin " + (H.metinler.length + 1)), tarih: new Date().toISOString(), cumleler: C, ozet, terimler, tanimlar: yeni });
  H.durum.sonMetin = id;
  return { id, baslik: H.metinler[H.metinler.length - 1].baslik, cumleSayisi: C.length, tanimlar: yeni, terimler, ozet: ozet.map(i => C[i]) };
}
// Soruya metinden cevap: ortak (köke göre) söz sayısı en yüksek cümleler
function ara(soru, enCok) {
  const q = Array.from(new Set(Z.dil.kelimeler(soru).map(Z.dil.kok).filter(ic)));
  if (!q.length) return [];
  // Nadir sözler daha değerli: bir söz ne kadar az cümlede geçiyorsa eşleşmesi o kadar önemli (idf)
  const tum = [];
  for (const m of Z.H.metinler || []) m.cumleler.forEach((c, i) => tum.push({ m, c, i, k: new Set(Z.dil.kelimeler(c).map(Z.dil.kok).map(k4)) }));
  const df = {}; for (const k of q) df[k] = tum.filter(t => t.k.has(k4(k))).length;
  const sonuc = [];
  for (const t of tum) {
    let ort = 0, puan = 0; for (const k of q) if (t.k.has(k4(k))) { ort++; puan += Math.log(1 + tum.length / df[k]); }
    if (ort) sonuc.push({ cumle: t.c, baslik: t.m.baslik, okuyan: t.m.okuyan || null, ort, puan, oran: ort / q.length, i: t.i, metin: t.m.id });
  }
  return sonuc.sort((a, b) => b.puan - a.puan).slice(0, enCok || 3);
}
function metinBul(s) {
  const l = Z.H.metinler || []; if (!l.length) return null;
  const n = Z.dil.normal(s || "");
  return l.slice().reverse().find(m => n.includes(Z.dil.normal(m.baslik))) || l.find(m => m.id === Z.H.durum.sonMetin) || l[l.length - 1];
}
// Kavram haritası: kavram → bağlı kavramlar (tanımında geçen ya da aynı cümlede geçen bilinen kavramlar)
function harita() {
  const B = Z.H.bilgiler, kavramlar = Object.keys(B), dugum = {}, bag = {};
  const ekle = (a, b, w) => { if (a === b) return; const k = a < b ? a + "|" + b : b + "|" + a; bag[k] = (bag[k] || 0) + w; };
  const icerir = (metin, kavram) => { const kk = Z.dil.kelimeler(metin).map(Z.dil.kok).map(k4), parca = kavram.split(" ").map(k4); return parca.every(p => kk.includes(p)); };
  // metinlerde sık geçen terimler de haritaya girer
  const etiket = {};
  for (const m of Z.H.metinler || []) for (const t of (m.terimler || []).slice(0, 12)) { const k = anahtar(t); if (k && !kavramlar.includes(k)) { kavramlar.push(k); etiket[k] = t; } }
  for (const k of kavramlar) dugum[k] = { ad: k, etiket: etiket[k] || k, tanim: B[k] || null };
  for (const a of kavramlar) for (const b of kavramlar) if (a !== b && icerir(B[a], b)) ekle(a, b, 2);
  for (const m of Z.H.metinler || []) for (const c of m.cumleler) {
    const var_ = kavramlar.filter(k => icerir(c, k)); for (let i = 0; i < var_.length; i++) for (let j = i + 1; j < var_.length; j++) ekle(var_[i], var_[j], 1);
  }
  return { dugumler: Object.values(dugum), baglar: Object.entries(bag).map(([k, w]) => { const [a, b] = k.split("|"); return { a, b, w }; }) };
}
function iliskili(kavram) {
  const a = anahtar(kavram), h = harita();
  const et = {}; for (const d of h.dugumler) et[d.ad] = d.etiket;
  return h.baglar.filter(b => b.a === a || b.b === a).sort((x, y) => y.w - x.w).map(b => et[b.a === a ? b.b : b.a]);
}
Z.okuma = { oku, ara, metinBul, harita, iliskili, cumleler, anahtar, CEVAP_ESIK };
