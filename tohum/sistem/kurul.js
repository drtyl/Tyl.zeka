// sistem/kurul.js — YÖNETİM KURULU: ötekilerin üstünde çalışan, ÖĞRENEN dört nöron.
// Yılandaki nöron gibi: karar verir, sonucuna göre ödül/ceza alır, ağırlıklarını değiştirir.
//   HAKEM     — bir mesaja birden çok nöron cevap verirse kimin konuşacağını seçer. Sınavdaki doğru/yanlışlardan ve
//               senin 👍 👎 ✎ geri bildirimlerinden öğrenir. YETKİYİ HAKLI ÇIKTIKÇA KAZANIR: başta hiç yetkisi yoktur,
//               kendi seçimi eski kuraldan daha çok doğru cevap bulursa yetkisi artar. Ağırlıkları sistem/kurul-agirlik.js'de;
//               o dosya da ancak sınav kapısından geçerek değişir.
//   BEKÇİ     — kötü nöronları arar: sık 👎 alan, çok geniş tetikli, hiç işe yaramayan. Tetiğini daraltmayı ya da silmeyi
//               önerir (sınav kapısı karar verir). Önerisi kabul edildikçe neye "kötü" diyeceğini öğrenir. Sınav sorusu silemez.
//   MÜHENDİS  — hangi gelişim yönteminin hangi durumda işe yaradığını öğrenir ve sıradaki işi seçer.
//               Daha önce reddedilmiş bir önerinin aynısını tekrar sınamaz. "mühendis raporu", "neden ilerleyemiyorsun".
//   MİMAR     — ötekilerin öğrenme hızını ve ne kadar yeni şey deneyeceğini (keşif) ayarlar; ilerleme durunca yön değiştirir.
//               Hakem uzun süre gelişmezse ona yeni bir duyu (girdi) ekleyerek yapısını büyütür.
// Komutlar: "yönetim kurulun", "hakem raporu", "bekçi raporu", "mühendis raporu", "mimar raporu", "neden ilerleyemiyorsun".

// ---------- ortak ----------
const sigmoid = x => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));
const nokta = (w, x, m) => { let s = 0; for (let i = 0; i < x.length; i++) if (!m || m[i]) s += (w[i] || 0) * x[i]; return s; };
const yuvarla = v => Math.round(v * 1000) / 1000;
const D = ad => (Z.H.durum[ad] = Z.H.durum[ad] || {});
const iz = s => { s = JSON.stringify(s); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
function norm(s) { return String(s || "").replace(/[.,!?;:"'’()—\-–]/g, " ").replace(/\s+/g, " ").trim().split(" ").map(w => w.charAt(0).toLocaleLowerCase("tr") + w.slice(1)).join(" "); }
function uyuyor(c, b) { c = norm(c); b = norm(b); if (!b) return true; return c === b || (" " + c + " ").includes(" " + b + " "); }
const mimar = () => Object.assign({ kesif: 0.15, hiz: 0.3, yon: 1, gecmis: [], hakemMaskeIstek: null }, D("kurulMimar"));
const dosyaYolu = (o, ad) => Object.keys(o.dosyalar).find(y => /^(noronlar\/cevap|karakterler\/[a-z0-9-]+\/beceriler)\//.test(y) && y.endsWith("/" + ad + ".js"));
const noronOku = kod => { const m = /Z\.noron\(([\s\S]*)\);\s*$/.exec(kod || ""); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } };
const noronYaz = (kod, n) => kod.replace(/Z\.noron\([\s\S]*\);\s*$/, "Z.noron(" + JSON.stringify(n, null, 1) + ");\n");

// ========== 1) HAKEM ==========
const OZELLIK_ADLARI = ["sabit", "güven", "güven farkı", "itibar", "evrimle doğmuş", "senin eklediğin", "öğretilmiş kalıp", "tetik kapsaması", "cevap uzunluğu", "soru mu", "cevap sayı mı", "mesajda sayı var", "komut"];
function hakemAgirlik() { const A = (Z.kurulAgirlik && Z.kurulAgirlik.hakem) || {}; return { w: A.w || new Array(13).fill(0), maske: A.maske || [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0], yetki: A.yetki || 0, egitim: A.egitim || 0, dogruluk: A.dogruluk, taban: A.taban, ornek: A.ornek || 0 }; }
function ozellik(c, a, enIyi) {
  const n = c.n || {}, kok = a.kokler || [];
  const tetik = Array.isArray(n.tetik) ? n.tetik : null;
  return [1, c.guven, c.guven - enIyi, Z.sablon.itibar(c.noron), n.evrim || /^[ezcd]\d+$/.test(c.noron) ? 1 : 0, /^k-/.test(c.noron) ? 1 : 0, c.kalip ? 1 : 0,
    tetik ? Math.min(1, tetik.length / Math.max(1, kok.length)) : 0, Math.min(1, String(c.cevap || "").length / 80), a.soru ? 1 : 0,
    /^-?\d+([.,]\d+)?$/.test(String(c.cevap || "").trim()) ? 1 : 0, (a.sayilar || []).length ? 1 : 0, c.guven >= 0.99 ? 1 : 0];
}
let yakala = null;   // eğitim sırasında adayları yakalamak için
Z.hakem = {
  ozellik,
  puan(c, a, enIyi, A) { return sigmoid(nokta(A.w, ozellik(c, a, enIyi), A.maske)); },
  sec(adaylar, a) {
    if (yakala) yakala.push({ adaylar: adaylar.slice(), a });
    const A = hakemAgirlik();
    if (A.yetki <= 0 || adaylar.length < 2) return null;
    if (adaylar[0].guven >= 0.99) return null;                      // açık komutlara karışmaz
    const enIyi = adaylar[0].guven;
    let s = null, sp = -1;
    for (const c of adaylar) { const p = (1 - A.yetki) * c.guven + A.yetki * this.puan(c, a, enIyi, A); if (p > sp) { sp = p; s = c; } }
    return s;
  }
};
// Sınav sorularından ve geri bildirimlerden eğitim verisi: her durum için adaylar ve hangisinin doğru olduğu
function hakemVerisi(o) {
  const H0 = Z.H, veri = [];
  const sorgu = (mesaj, etiket) => {
    Z.H = JSON.parse(JSON.stringify(H0)); Z.H.durum.beklenti = null; Z.H.durum.sonKonu = null;
    yakala = [];
    try { Z.beyin.cevapla(mesaj, { sinav: true, zaman: "2026-01-01T12:00:00" }); } catch (e) {}
    const y = yakala[0]; yakala = null; Z.H = H0;
    if (!y || y.adaylar.length < 2) return;
    const enIyi = y.adaylar[0].guven, d = [];
    for (const c of y.adaylar) { const e = etiket(c); if (e === null) continue; d.push({ x: ozellik(c, y.a, enIyi), e, g: c.guven }); }
    if (d.some(x => x.e === 1) && d.length >= 2) veri.push(d);
  };
  for (const q of o.kalanSorular.concat(o.cozulenSorular || [])) {
    if (Date.now() > o.bitis + 2000) break;
    if (q.adimlar.length !== 1) continue;
    const [m, b] = q.adimlar[0];
    if (b) sorgu(m, c => uyuyor(c.cevap, b) ? 1 : 0);
    else if (q.yasak) sorgu(m, c => norm(c.cevap) === norm(q.yasak) ? 0 : null);
    if (o.nabiz) o.nabiz("hakem veri topluyor");
  }
  for (const g of (Z.H.durum.kurulGeri || []).slice(-60)) {
    if (g.tur === "iyi") sorgu(g.mesaj, c => c.noron === g.noron && norm(c.cevap) === norm(g.cevap) ? 1 : null);
    if (g.tur === "kotu") sorgu(g.mesaj, c => c.noron === g.noron ? 0 : null);
    if (g.tur === "duzelt" && g.dogru) sorgu(g.mesaj, c => uyuyor(c.cevap, g.dogru) ? 1 : 0);
  }
  return veri;
}
function dogruluk(veri, A, yetki) {
  let n = 0, d = 0;
  for (const durum of veri) {
    if (!durum.some(x => x.e === 1) || !durum.some(x => x.e === 0)) continue;
    n++;
    let s = null, sp = -1;
    for (const x of durum) { const p = (1 - yetki) * x.g + yetki * sigmoid(nokta(A.w, x.x, A.maske)); if (p > sp) { sp = p; s = x; } }
    if (s && s.e === 1) d++;
  }
  return n ? d / n : null;
}
function hakemEgit(o) {
  const veri = hakemVerisi(o);
  if (veri.filter(d => d.some(x => x.e === 0)).length < 2) return { bos: true, baslik: "Hakem: öğrenecek kadar çekişmeli durum yok" };
  const A = hakemAgirlik(), M = mimar();
  const maske = A.maske.slice(); if (M.hakemMaskeIstek !== null && M.hakemMaskeIstek !== undefined) maske[M.hakemMaskeIstek] = 1;
  const w = A.w.slice(); const lr = M.hiz;
  // lojistik regresyon (birkaç tur): doğru adayın puanı yukarı, yanlışınki aşağı
  for (let tur = 0; tur < 40; tur++) for (const durum of veri) for (const x of durum) {
    const p = sigmoid(nokta(w, x.x, maske)), hata = x.e - p;
    for (let i = 0; i < w.length; i++) if (maske[i]) w[i] = w[i] + lr * (hata * x.x[i] - 0.01 * w[i]);
  }
  const yeni = { w: w.map(yuvarla), maske };
  const taban = dogruluk(veri, yeni, 0), simdi = dogruluk(veri, yeni, A.yetki), artmis = dogruluk(veri, yeni, Math.min(1, A.yetki + 0.1));
  let yetki = A.yetki;
  if (artmis !== null && taban !== null && artmis > taban) yetki = Math.min(1, yuvarla(A.yetki + 0.1));
  else if (simdi !== null && taban !== null && simdi < taban) yetki = Math.max(0, yuvarla(A.yetki - 0.1));
  const kayit = Object.assign({}, yeni, { yetki, egitim: A.egitim + 1, dogruluk: dogruluk(veri, yeni, yetki), taban, ornek: veri.length });
  const degisim = kayit.w.reduce((t, v, i) => t + Math.abs(v - (A.w[i] || 0)), 0);
  if (degisim < 0.05 && yetki === A.yetki && maske.join() === A.maske.join()) return { bos: true, baslik: "Hakem: yeni bir şey öğrenmedi" };
  const icerik = Object.assign({}, Z.kurulAgirlik || {}, { hakem: kayit });
  const kod = "// sistem/kurul-agirlik.js — HAKEM'in öğrendiği ağırlıklar (Hakem yazdı, " + kayit.egitim + ". eğitim, " + veri.length + " durumdan).\n" +
    "// Elle değiştirmen gerekmez; \"hakem raporu\" yazarak ne öğrendiğini görebilirsin.\nZ.kurulAgirlik = " + JSON.stringify(icerik) + ";\n";
  return { tur: "kurul", duzey: "sistem", bagimsiz: true, baslik: "Hakem öğrendi (yetki %" + Math.round(A.yetki * 100) + " → %" + Math.round(yetki * 100) + ")",
    ayrinti: veri.length + " çekişmeli durumdan öğrendi. Eski kuralla doğruluk %" + Math.round((taban || 0) * 100) + ", Hakem'le %" + Math.round((kayit.dogruluk || 0) * 100) + ".", dosyalar: { "sistem/kurul-agirlik.js": kod } };
}
Z.glia.yontemEkle("hakem", hakemEgit, 0.05, { bosta: true });
// geri bildirimleri Hakem için sakla
const asilGeri = Z.beyin.geri;
Z.beyin.geri = function (g) {
  try { const l = (Z.H.durum.kurulGeri = Z.H.durum.kurulGeri || []); l.push({ tur: g.tur, mesaj: g.mesaj, cevap: g.cevap, noron: g.noron, dogru: g.dogru || null }); while (l.length > 100) l.shift(); } catch (e) {}
  return asilGeri(g);
};

// ========== 2) BEKÇİ ==========
const BEKCI_OZ = ["sabit", "👎 oranı", "👎 sayısı", "tek sözlük tetik", "kısa tetik sözü", "yaş", "sözü aynen kullanan", "hiç geri bildirim yok"];
function bekci() { return Object.assign({ w: [-0.5, 1.2, 1, 0.4, 0.3, 0.1, 0.6, 0.1], bekleyen: null, kabul: 0, red: 0, son: [] }, D("kurulBekci")); }
function bekciOzellik(n, o) {
  const I = (Z.H.itibar || {})[n.ad] || { iyi: 0, kotu: 0 }, tetik = Array.isArray(n.tetik) ? n.tetik : [];
  return [1, I.kotu / (1 + I.iyi + I.kotu), Math.min(1, I.kotu / 3), tetik.length === 1 ? 1 : 0, tetik.some(t => t.length <= 4) ? 1 : 0,
    Math.min(1, Math.max(0, (o.adim - (n.dogum || 0)) / 500)), /aynen kullanır/.test(n.aciklama || "") ? 1 : 0, I.iyi + I.kotu === 0 ? 1 : 0];
}
function bekciCalis(o) {
  const B = bekci(), M = mimar();
  // önceki önerinin sonucu: kabul edildiyse ödül, edilmediyse küçük ceza
  if (B.bekleyen) {
    const k = B.bekleyen, oldu = Object.keys(k.beklenen).every(y => (o.dosyalar[y] === undefined ? "yok" : iz(o.dosyalar[y])) === k.beklenen[y]);
    const odul = oldu ? 1 : -0.3;
    B.w = B.w.map((v, i) => yuvarla(v + M.hiz * 0.3 * odul * k.f[i]));
    if (oldu) B.kabul++; else B.red++;
    B.son = (B.son || []).concat([(oldu ? "✓ " : "✗ ") + k.metin]).slice(-8);
    B.bekleyen = null;
  }
  const adaylar = [];
  for (const n of Z.noronlar) {
    if (n.tur !== "cevap" || !(n.evrim || /^[ez]\d+$/.test(n.ad))) continue;
    const y = dosyaYolu(o, n.ad); if (!y) continue;
    const f = bekciOzellik(n, o); adaylar.push({ n, y, f, p: sigmoid(nokta(B.w, f)) });
  }
  Z.H.durum.kurulBekci = B;
  if (!adaylar.length) return { bos: true, baslik: "Bekçi: izlenecek nöron yok" };
  adaylar.sort((a, b) => b.p - a.p);
  const s = o.rnd() < M.kesif ? o.rnd.sec(adaylar) : adaylar[0];
  if (s.p < 0.5 && s !== adaylar[0]) return { bos: true, baslik: "Bekçi: şüpheli nöron görmedi" };
  if (s.p < 0.5) return { bos: true, baslik: "Bekçi: şüpheli nöron görmedi" };
  const J = noronOku(o.dosyalar[s.y]);
  let dosyalar, metin, sadelesme = false;
  if (J && Array.isArray(J.tetik) && J.tetik.length <= 1 && Array.isArray(J.ornek) && J.ornek[0]) {
    const ek = Z.dil.kelimeler(J.ornek[0]).map(Z.dil.kok).find(k => k.length >= 3 && !/^\d/.test(k) && !J.tetik.includes(k) && !String(J.ornek[0]).toLocaleLowerCase("tr").split(/\s+/).slice(-1).includes(k));
    if (ek) { J.tetik = J.tetik.concat([ek]); dosyalar = { [s.y]: noronYaz(o.dosyalar[s.y], J) }; metin = s.n.ad + " tetiği daraltıldı (+" + ek + ")"; }
  }
  if (!dosyalar) { dosyalar = { [s.y]: null }; metin = s.n.ad + " silinsin"; sadelesme = true; }
  const beklenen = {}; for (const y in dosyalar) beklenen[y] = dosyalar[y] === null ? "yok" : iz(dosyalar[y]);
  B.bekleyen = { beklenen, f: s.f, metin }; Z.H.durum.kurulBekci = B;
  return { tur: "kurul", duzey: "nöron", bagimsiz: !sadelesme, sadelesme, baslik: "Bekçi: " + metin, ayrinti: "Şüphe puanı %" + Math.round(s.p * 100) + " (" + BEKCI_OZ.filter((x, i) => i && s.f[i] > 0.3).join(", ") + ")", dosyalar };
}
Z.glia.yontemEkle("bekci", bekciCalis, 0.05, { bosta: true });

// ========== 3) MÜHENDİS ==========
function muh() { return Object.assign({ incelenen: 0, tekrar: 0, son: null, teshis: "henüz yok" }, D("kurulMuh")); }
Z.muhendis = {
  baglam(o) {
    const k = o.kalanSorular.length, c = (o.cozulenSorular || []).length;
    return [1, k + c ? yuvarla(k / (k + c)) : 0, o.kalanSorular.some(q => q.adimlar.length === 1 && q.adimlar[0][1]) ? 1 : 0, yuvarla(Math.min(1, o.kalanSorular.filter(q => q.kaynak === "ödev").length / 30)), k ? 0 : 1];
  },
  // her yöntem için: bu duruma benzer durumlarda ne kadar işe yaradı (benzerlik ağırlıklı ortalama) + az denenene merak payı
  tahmin(or, o) {
    const b = this.baglam(o), kayit = ((o.istatistik || {}).son || []).filter(r => r.y in or), M = mimar(), t = {};
    const N = kayit.length + 1;
    for (const y in or) {
      if (!(or[y] > 0)) continue;
      let top = 0, agir = 0, n = 0;
      for (const r of kayit) { if (r.y !== y) continue; n++; const bz = r.b ? Math.exp(-b.reduce((s, v, i) => s + Math.abs(v - (r.b[i] || 0)), 0) * 2) : 0.3; top += bz * (r.k + (r.g > 0 ? 0.5 : 0)); agir += bz; }
      const ort = (top + or[y] * 0.5) / (agir + 1);                     // oranlar başlangıç inancı
      t[y] = { ort: yuvarla(ort), n, puan: ort + M.kesif * Math.sqrt(Math.log(N + 1) / (n + 1)) };
    }
    return t;
  },
  sec(or, o) {
    const M = mimar(), m = muh(); m.incelenen++;
    let y;
    if (o.rnd() < M.kesif * 0.5) { y = null; }                       // ara sıra tamamen rastgele (glia'nın eski yolu)
    else { const t = this.tahmin(or, o); y = Object.keys(t).sort((a, b) => t[b].puan - t[a].puan)[0] || null; }
    m.son = y; Z.H.durum.kurulMuh = m;
    return y;
  }
};
// Reddedilmiş bir önerinin aynısını tekrar sınamaz (sınav zamanı boşa gitmesin)
const asilOner = Z.glia.oner;
Z.glia.oner = function (o) {
  // Mimar seyrek çalışır (her 40 adımda bir), Mühendis'in seçimlerini ve öğrenme hızlarını ayarlar
  if (o.adim % 40 === 0) { try { mimarCalis(o); } catch (e) {} }
  const p = asilOner(o);
  if (p && p.iz && !p.bekle) {
    const red = new Set(((o.istatistik || {}).son || []).filter(r => !r.k && r.h).map(r => r.h));
    if (red.has(p.iz)) { const m = muh(); m.tekrar++; Z.H.durum.kurulMuh = m; return { bos: true, yontem: p.yontem, baglam: p.baglam, baslik: "Mühendis: aynı öneri daha önce reddedilmişti, tekrar sınanmadı" }; }
  }
  return p;
};
function teshis(o) {
  const son = ((o && o.istatistik) || {}).son || [], s50 = son.slice(-50), kabul = s50.filter(r => r.k).length;
  const kalan = o ? o.kalanSorular.length : 0;
  if (!s50.length) return "Henüz yeterince deneme yok.";
  if (!kalan) return "Bütün sınav sorularını geçiyorum; ilerlemek için yeni ödev ya da merak edecek şey lazım.";
  if (kabul === 0) {
    const y = {}; for (const r of s50) y[r.y] = (y[r.y] || 0) + 1;
    return "Son " + s50.length + " denemenin hiçbiri kabul edilmedi. " + kalan + " soruyu çözemiyorum. En çok denenen: " + Object.entries(y).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] + " (" + x[1] + ")").join(", ") + ". Muhtemel sebep: bu sorular için uygun aracım ya da örneğim yok; aynı türden 2–3 örnek ya da bir kod kitabı yardımcı olur.";
  }
  return "Son " + s50.length + " denemeden " + kabul + " tanesi kabul edildi; ilerliyorum. " + kalan + " soru hâlâ çözülmeyi bekliyor.";
}

// ========== 4) MİMAR ==========
function mimarCalis(o) {
  const M = mimar(), son = ((o.istatistik || {}).son || []).slice(-60);
  if (son.length < 20) { Z.H.durum.kurulMimar = M; return; }
  const hiz = yuvarla(son.reduce((t, r) => t + r.k + (r.g > 0 ? 0.5 : 0), 0) / son.length);
  const once = M.gecmis.length ? M.gecmis[M.gecmis.length - 1] : null;
  let not = "";
  if (once) {
    if (hiz < once.hiz) { M.yon = -M.yon; not = "ilerleme yavaşladı, yön değiştirdi"; } else not = "ilerleme iyi, aynı yönde devam";
  } else not = "ilk ölçüm";
  M.kesif = yuvarla(Math.max(0.02, Math.min(0.5, M.kesif * (M.yon > 0 ? 1.25 : 0.8))));
  if (M.gecmis.length % 2 === 1) M.hiz = yuvarla(Math.max(0.05, Math.min(1, M.hiz * (M.yon > 0 ? 1.2 : 0.85))));
  // yapı büyütme: Hakem'in doğruluğu 3 ölçümdür artmıyorsa ona kapalı bir duyuyu aç
  const A = hakemAgirlik();
  M.hakemGecmis = (M.hakemGecmis || []).concat([A.dogruluk || 0]).slice(-4);
  if (M.hakemGecmis.length >= 4 && M.hakemGecmis[3] <= M.hakemGecmis[0] && A.egitim > 0) {
    const kapali = A.maske.findIndex(v => !v);
    if (kapali >= 0 && M.hakemMaskeIstek !== kapali) { M.hakemMaskeIstek = kapali; not += "; Hakem'e yeni duyu eklenmesini istedi: " + OZELLIK_ADLARI[kapali]; M.hakemGecmis = []; }
  }
  M.gecmis = M.gecmis.concat([{ adim: o.adim, hiz, kesif: M.kesif, ogrenme: M.hiz, not }]).slice(-12);
  Z.H.durum.kurulMimar = M;
}

// ========== RAPORLAR ==========
function hakemRapor() {
  const A = hakemAgirlik(), l = OZELLIK_ADLARI.map((ad, i) => [ad, A.w[i] || 0, A.maske[i]]).filter(x => x[2] && x[0] !== "sabit").sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
  return "⚖️ Hakem — yetki %" + Math.round(A.yetki * 100) + " · " + A.egitim + " eğitim · " + A.ornek + " çekişmeli durum" +
    (A.dogruluk !== null && A.dogruluk !== undefined ? "\n  Doğru adayı seçme: eski kural %" + Math.round((A.taban || 0) * 100) + ", Hakem %" + Math.round(A.dogruluk * 100) : "\n  Henüz eğitilmedi; yetkisi yok, karar eski kuralla veriliyor.") +
    (A.egitim ? "\n  En çok önem verdiği: " + l.map(x => x[0] + (x[1] >= 0 ? " (+" : " (") + x[1].toFixed(2) + ")").join(", ") : "") +
    "\n  Kullandığı duyular: " + A.maske.filter(Boolean).length + "/" + A.maske.length;
}
function bekciRapor() {
  const B = bekci();
  return "🛡️ Bekçi — " + B.kabul + " önerisi kabul, " + B.red + " reddedildi" + (B.son && B.son.length ? "\n  Son: " + B.son.slice(-3).join(" · ") : "") +
    "\n  Neye kötü diyor: " + BEKCI_OZ.map((ad, i) => [ad, B.w[i]]).filter(x => x[0] !== "sabit").sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] + " (" + x[1].toFixed(2) + ")").join(", ");
}
function muhRapor(o) {
  const m = muh(), y = m.ozet || {};
  return "🔧 Mühendis raporu\n  • İnceleme: " + m.incelenen + "\n  • Engellenen yakın tekrar: " + m.tekrar + "\n  • Son seçtiği yöntem: " + (m.son || "henüz yok") +
    "\n  • Son 100 denemede yöntemler: " + (Object.entries(y).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([k, v]) => k + " " + v[1] + "/" + v[0]).join(", ") || "veri yok") +
    "\n  • Teşhis: " + (m.teshis || "henüz yok") + "\n  (Deneme sayısı başarı değildir; kabul/deneme oranına bak.)";
}
function mimarRapor() {
  const M = mimar(), g = M.gecmis.slice(-3);
  return "🏛️ Mimar — keşif oranı %" + Math.round(M.kesif * 100) + " · öğrenme hızı " + M.hiz +
    (g.length ? "\n  Son ölçümler: " + g.map(x => "adım " + x.adim + ": ilerleme " + x.hiz + " (" + x.not + ")").join(" · ") : "\n  Henüz ölçüm yapmadı (en az 20 deneme gerekiyor).");
}
// Mühendis teşhisini ve son istatistiği evrimde güncel tutar (rapor sohbette okunur)
const asilOner2 = Z.glia.oner;
Z.glia.oner = function (o) {
  try {
    const m = muh(); m.teshis = teshis(o);
    if (o.adim % 10 === 0) { const y = {}; for (const r of ((o.istatistik || {}).son || []).slice(-100)) { y[r.y] = y[r.y] || [0, 0]; y[r.y][0]++; y[r.y][1] += r.k; } m.ozet = y; }
    Z.H.durum.kurulMuh = m;
  } catch (e) {}
  return asilOner2(o);
};

Z.noron({
  ad: "kurul", tur: "cevap", aciklama: "yönetim kurulu nöronlarının (Hakem, Bekçi, Mühendis, Mimar) raporlarını verir",
  calis(a) {
    if (a.sinav) return null;
    const m = a.metin.trim();
    if (/^(yönetim kurulun|yönetim kurulu|kurul raporu|yönetim kurulunu göster)$/.test(m)) return { cevap: "Yönetim kurulum:\n" + [hakemRapor(), bekciRapor(), muhRapor(), mimarRapor()].join("\n\n"), guven: 0.99 };
    if (/^hakem( raporu| durum)?$/.test(m)) return { cevap: hakemRapor(), guven: 0.99 };
    if (/^bekçi( raporu| durum)?$/.test(m)) return { cevap: bekciRapor(), guven: 0.99 };
    if (/^(mühendis|mühendis durum|mühendis raporu|neden ilerleyemiyorsun|neden ilerlemiyorsun)$/.test(m)) return { cevap: muhRapor(), guven: 0.99 };
    if (/^mimar( raporu| durum)?$/.test(m)) return { cevap: mimarRapor(), guven: 0.99 };
    return null;
  }
});
