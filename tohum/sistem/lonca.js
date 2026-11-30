// sistem/lonca.js — LONCA: karakterler birlikte konuşur.
// Her nöron bir karakterin becerisidir (karakterler/<id>/beceriler/ klasöründe ya da karakterin üyeler listesinde).
// Bir mesaja: o konuda güvenilirliği en yüksek karakter ilk cevabı verir; farklı bir cevabı ya da ekleyecek bir şeyi
// olan karakterler ardından ekleme yapar, birbirlerinin cevaplarına katılır. Konuyla ilgisi çok düşük olan konuşmaz.
// Birebir konuşmada (bir karakteri seçip ona yazınca) önce o karakter cevap verir; bilmiyorsa bilenini çağırır.
const EKLEME_ESIGI = /*ayar*/0.5;     // bir karakter bundan az güvenilirse araya girmez
const EKLEME_FARKI = /*ayar*/0.3;     // ilk cevaptan bu kadar daha az güvenilir olan susar

// Selamlaşma gibi ortak sözleri her karakter kendi ağzından söyleyebilir (birebir konuşmada yönlendirme gerekmez)
const ORTAK_SOZ = ["selam", "veda", "hal", "halin", "tesekkur", "ogret", "sevdiklerin", "ad"];
const kokler = s => Z.dil.kelimeler(String(s || "")).map(Z.dil.kok).filter(k => k.length >= 2);
const k4 = k => k.slice(0, 4);
const anahtarOnbellek = {};
function anahtarlar(id) {
  const K = (Z.H.karakterler || {})[id]; if (!K) return [];
  const imza = JSON.stringify(K.kimlik.anahtarlar || []);
  if (!anahtarOnbellek[id] || anahtarOnbellek[id].imza !== imza) anahtarOnbellek[id] = { imza, l: Array.from(new Set((K.kimlik.anahtarlar || []).map(x => kokler(x)[0]).filter(Boolean).map(k4))) };
  return anahtarOnbellek[id].l;
}
// Uzmanlık uyumu: metindeki sözlerin kaçı karakterin uzmanlık sözlerinden (0–1)
function uzmanlik(id, metin) {
  const a = anahtarlar(id); if (!a.length) return 0;
  const m = new Set(kokler(metin).map(k4)); let n = 0;
  for (const x of a) if (m.has(x)) n++;
  return Math.min(1, n / 2);
}
function karakterler() { return Object.keys(Z.H.karakterler || {}); }
function ad(id) { const K = (Z.H.karakterler || {})[id]; return K ? (K.kimlik.ad || id) : id; }
// Nöronun sahibi: karakter klasöründen geliyorsa o, değilse üyelik listesi
function sahibi(c) {
  if (!c) return null;
  if (c.karakter) return c.karakter;
  const n = c.n || Z.noronlar.find(x => x.ad === c.noron);
  if (n && n.karakter) return n.karakter;
  for (const id of karakterler()) if ((Z.H.karakterler[id].uyeler.noronlar || []).includes(c.noron || (n && n.ad))) return id;
  return null;
}
function enUygun(metin, haric) {
  let en = null, ep = 0;
  for (const id of karakterler()) { if ((haric || []).includes(id)) continue; const p = uzmanlik(id, metin); if (p > ep) { ep = p; en = id; } }
  return en;
}
function basari(id) { const b = ((Z.H.karakterler[id] || {}).hafiza || {}).basari || {}; return ((b.iyi || 0) + 1) / ((b.iyi || 0) + (b.kotu || 0) + 2); }
// Güvenilirlik puanı: nöronun güveni × karakterin geçmişte haklı çıkma oranı + konuya uzmanlık
function puan(c, a) { const k = sahibi(c); return c.guven * (0.85 + 0.15 * (k ? basari(k) : 0.5)) + (k ? 0.05 * uzmanlik(k, a.ham) : 0); }
const yan = c => typeof c.sonra === "function" || (c.n && typeof c.n.sonra === "function") || c.eylem;   // yan etkisi olan cevap ekleme olamaz
const norm = s => Z.dil.normal(String(s || "")).replace(/[.,!?;:]/g, "").trim();

// Birebir konuşmada önce hedef karakter konuşur (yan etkiler seçimden sonra çalıştığı için seçim beyinde, ESİK'ten önce yapılır)
function hedefSec(adaylar, s, hedef) {
  if (!hedef || !Z.H.karakterler[hedef]) return s;
  const kendi = adaylar.filter(c => sahibi(c) === hedef).sort((x, y) => y.guven - x.guven)[0];
  return kendi && kendi.guven >= Z.beyin.ESIK ? kendi : s;
}
// Cevabı karakterlere dağıt: konuşan karakter, öncesindeki yönlendirme ve ardından gelen eklemeler
function dagit(sonuc, adaylar, a, secenek) {
  if (!karakterler().length) return;
  const hedef = secenek.karakter && Z.H.karakterler[secenek.karakter] ? secenek.karakter : null;
  const birincil = sonuc.anlamadi ? null : adaylar.find(c => c.noron === sonuc.noron && c.cevap === sonuc.cevap);
  let konusan = birincil ? (sahibi(birincil) || enUygun(a.ham) || "mira") : (hedef || enUygun(a.ham) || "mira");
  if (hedef && birincil && ORTAK_SOZ.includes(birincil.noron)) konusan = hedef;
  if (!Z.H.karakterler[konusan]) konusan = karakterler()[0];
  sonuc.karakter = konusan;
  if (hedef && konusan !== hedef && !sonuc.anlamadi) sonuc.yonlendiren = { karakter: hedef, metin: "Bunu ben bilmiyorum; " + ad(konusan) + " cevaplasın." };
  const bp = birincil ? puan(birincil, a) : 0, verilen = [norm(sonuc.cevap)], konustu = new Set([konusan]);
  const ekler = [];
  // her karakterin en güvenilir adayı
  const enIyi = {};
  for (const c of adaylar) { const k = sahibi(c); if (!k || yan(c)) continue; const p = puan(c, a); if (!enIyi[k] || p > enIyi[k].p) enIyi[k] = { c, p }; }
  const sirali = Object.entries(enIyi).sort((x, y) => y[1].p - x[1].p);
  for (const [k, { c, p }] of sirali) {
    if (konustu.has(k)) continue;
    if (p < EKLEME_ESIGI || (birincil && p < bp - EKLEME_FARKI)) continue;
    if (hedef && p <= bp + 0.05 && !sonuc.anlamadi) continue;          // birebir konuşmada ancak önemliyse araya girer
    const n = norm(c.cevap);
    if (verilen.includes(n)) {
      // aynı cevabı daha önce başka biri verdiyse: ona katılır (yalnızca tartışma varsa)
      const kime = n === verilen[0] ? konusan : (ekler.find(e => norm(e.cevap) === n) || {}).karakter;
      if (ekler.length && kime) { ekler.push({ karakter: k, cevap: "Ben de " + ad(kime) + " gibi düşünüyorum.", yanit: kime, tur: "katilim", guven: Math.round(p * 100) / 100 }); konustu.add(k); }
      continue;
    }
    ekler.push({ karakter: k, cevap: c.cevap, noron: c.noron, guven: Math.round(p * 100) / 100, yanit: sonuc.anlamadi ? null : konusan, tur: sonuc.anlamadi ? "cevap" : "ekleme" });
    verilen.push(n); konustu.add(k);
  }
  if (ekler.length) sonuc.ekler = ekler;
}

// Geri bildirim, konuşan karakterin güvenilirliğine de işler
const asilGeri = Z.beyin.geri;
Z.beyin.geri = function (g) {
  try {
    const k = g.karakter && Z.H.karakterler[g.karakter] ? g.karakter : sahibi({ noron: g.noron });
    if (k) { const b = (Z.H.karakterler[k].hafiza.basari = Z.H.karakterler[k].hafiza.basari || { iyi: 0, kotu: 0 }); if (g.tur === "iyi") b.iyi++; else if (g.tur === "kotu" || (g.tur === "duzelt" && !g.anlamadi)) b.kotu++; }
  } catch (e) {}
  return asilGeri(g);
};

Z.lonca = { uzmanlik, sahibi, enUygun, puan, hedefSec, dagit, ad, karakterler };

// Lonca'yı tanıtan nöron: "kimsiniz", "lonca kimlerden oluşuyor", "Atlas kimdir", birebirde "sen kimsin"
Z.noron({
  ad: "lonca", tur: "cevap", aciklama: "Lonca'yı ve karakterleri tanıtır",
  calis(a) {
    const m = a.metin.trim(), l = karakterler(); if (!l.length) return null;
    const tanit = id => { const K = Z.H.karakterler[id].kimlik; return K.ad + " — " + (K.uzmanlik || "") + (K.kisilik ? ". " + K.kisilik : ""); };
    if (/^(kimsiniz|lonca kim|lonca kimlerden oluşuyor|karakterler kim|karakterler kimler|kimler var|ekipte kimler var)$/.test(m))
      return { cevap: "Biz Lonca'yız; " + l.length + " karakteriz:\n" + l.map(id => "• " + tanit(id)).join("\n"), guven: 0.97, karakter: a.hedef || "mira" };
    if (a.hedef && /^(sen kimsin|kendini tanıt|kimsin sen|sen nesin)$/.test(m) && Z.H.karakterler[a.hedef])
      return { cevap: "Ben " + tanit(a.hedef), guven: 0.97, karakter: a.hedef };
    const r = /^(.+?) (kimdir|kim|ne iş yapar|neyle uğraşır)$/.exec(m);
    if (r) { const id = l.find(x => Z.dil.normal(ad(x)) === Z.dil.normal(r[1])); if (id) return { cevap: tanit(id), guven: 0.96, karakter: id }; }
    return null;
  }
});
