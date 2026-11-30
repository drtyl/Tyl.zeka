// sistem/beyin.js — BEYİN: mesajı algı nöronlarından geçirir, cevap nöronlarını yarıştırır, en emin olanı konuşturur.
// Geri bildirimden (👍 👎 ✎) öğrenir. Zihin bu dosyayı da kendisi değiştirebilir (/*ayar*/ değerleri).
const ESIK = /*ayar*/0.45;            // bundan az eminse "anlamadım" der
const YAKIN_FARK = /*ayar*/0.03;      // iki aday bu kadar yakınsa itibarı yüksek olan kazanır
const ANLAMADIM = ["Bunu anlamadım. Ne demeliydim?", "Bunu henüz bilmiyorum. Bana ne demem gerektiğini öğretir misin?", "Anlayamadım. Doğru cevabı yazarsan öğrenirim."];

function algila(mesaj, secenek) {
  const a = { ham: String(mesaj), zaman: secenek.zaman, sinav: !!secenek.sinav, gizli: secenek.gizli || null, beklenti: Z.H.durum.beklenti || null, hedef: secenek.karakter || null };
  for (const n of Z.noronlar) if (n.tur === "algi") n.calis(a);
  return a;
}
// Mesajdaki konu: bildiği bir kavram ya da okuduğu metinlerde sık geçen bir söz
function konuBul(a) {
  const B = Z.H.bilgiler || {}, kel = a.ham.replace(/[?.!,]/g, " ").split(/\s+/).filter(Boolean);
  for (let n = 3; n >= 1; n--) for (let i = 0; i + n <= kel.length; i++) {
    const parca = kel.slice(i, i + n).join(" "), k = Z.dil.kelimeler(parca).map(Z.dil.kok).join(" ");
    if (B[k]) return parca;
  }
  const terim = new Set([].concat(...(Z.H.metinler || []).map(m => m.terimler || [])));
  const w = kel.find(x => terim.has(Z.dil.kok(Z.dil.kelimeler(x)[0] || x)));
  return w || null;
}
function cevapla(mesaj, secenek) {
  secenek = secenek || {};
  const a = algila(mesaj, secenek);
  const adaylar = [];
  for (const n of Z.noronlar) {
    if (n.tur !== "cevap" || n.sessiz) continue;
    const r = n.calis(a);
    if (r) adaylar.push(Object.assign(r, { noron: n.ad, n }));
  }
  adaylar.sort((x, y) => y.guven - x.guven || Z.sablon.itibar(y.noron) - Z.sablon.itibar(x.noron));
  const eski = Z.H.durum.beklenti;
  Z.H.durum.beklenti = null;
  let s = adaylar[0];
  // HAKEM (sistem/kurul.js): yetki kazandıysa adaylar arasından öğrendiğine göre seçer; yoksa eski kural
  const hakemSecimi = Z.hakem && typeof Z.hakem.sec === "function" ? (() => { try { return Z.hakem.sec(adaylar, a); } catch (e) { return null; } })() : null;
  if (hakemSecimi) s = hakemSecimi;
  else if (s && adaylar[1] && s.guven - adaylar[1].guven < YAKIN_FARK && Z.sablon.itibar(adaylar[1].noron) > Z.sablon.itibar(s.noron)) s = adaylar[1];
  // LONCA (sistem/lonca.js): bir karakterle birebir konuşuyorsan önce o karakter cevap verir
  if (Z.lonca && secenek.karakter && !secenek.sinav) { try { s = Z.lonca.hedefSec(adaylar, s, secenek.karakter); } catch (e) {} }
  let sonuc;
  if (!s || s.guven < ESIK) {
    const sira = (Z.H.durum.anlamadim = ((Z.H.durum.anlamadim || 0) + 1)) % ANLAMADIM.length;
    sonuc = { cevap: ANLAMADIM[sira], guven: s ? s.guven : 0, noron: null, anlamadi: true };
  } else {
    if (typeof s.sonra === "function") s.sonra();
    if (typeof s.n.sonra === "function") s.n.sonra(s);
    sonuc = { cevap: s.cevap, guven: s.guven, noron: s.noron, kalip: s.kalip || null, eylem: s.eylem || null };
    // Bağlam: konuşulan konuyu hatırla ("o nedir" gibi sonraki sorular için)
    const konu = s.konu || konuBul(a);
    if (konu) Z.H.durum.sonKonu = konu;
  }
  // beklenti bir tur sürer; kullanılmadıysa ve süresi bitmediyse kalır
  if (!Z.H.durum.beklenti && eski && eski.kalan > 1 && sonuc.anlamadi) Z.H.durum.beklenti = Object.assign({}, eski, { kalan: eski.kalan - 1 });
  sonuc.adaylar = adaylar.slice(0, 5).map(x => ({ noron: x.noron, cevap: x.cevap, guven: Math.round(x.guven * 100) / 100 }));
  sonuc.algi = { kelimeler: a.kelimeler, kokler: a.kokler, sayilar: a.sayilar, soru: a.soru, duygu: a.duygu, baglam: a.baglam || null };
  // LONCA: konuşan karakter ve öteki karakterlerin eklemeleri (sınavda yalnızca ilk cevap önemlidir)
  if (Z.lonca && !secenek.sinav) { try { Z.lonca.dagit(sonuc, adaylar, a, secenek); } catch (e) {} }
  return sonuc;
}
// Geri bildirim: tur = "iyi" | "kotu" | "duzelt"
function geri(g) {
  const I = Z.H.itibar, K = Z.H.kisi;
  if (g.noron) { I[g.noron] = I[g.noron] || { iyi: 0, kotu: 0 }; }
  if (g.tur === "iyi") {
    if (g.noron) I[g.noron].iyi++;
    K.begenilen = K.begenilen || {}; if (g.noron) K.begenilen[g.noron] = (K.begenilen[g.noron] || 0) + 1;
    if (g.noron === "benzetme" && !Z.H.kaliplar.some(k => Z.dil.normal(k.mesaj) === Z.dil.normal(g.mesaj))) kalipEkle(g.mesaj, g.cevap);
    return { cevap: "Teşekkürler, bunu aklımda tutacağım." };
  }
  if (g.tur === "kotu") {
    if (g.noron) I[g.noron].kotu++;
    if (g.kalip) Z.H.kaliplar = Z.H.kaliplar.filter(k => k.id !== g.kalip);
    return { cevap: "Anladım, öyle demeyeceğim. İstersen ✎ ile doğrusunu yaz." };
  }
  if (g.tur === "duzelt") {
    if (g.noron && !g.anlamadi) I[g.noron].kotu++;
    const k = kalipEkle(g.mesaj, g.dogru);
    return { cevap: "Öğrendim. Bundan sonra böyle cevap vereceğim.", kalip: k.id };
  }
  return { cevap: "" };
}
function kalipEkle(mesaj, cevap) {
  const L = Z.H.kaliplar, var_ = L.find(k => Z.dil.normal(k.mesaj) === Z.dil.normal(mesaj));
  if (var_) { var_.cevap = cevap; return var_; }
  const k = { id: "k" + (Z.H.durum.kalipSayac = (Z.H.durum.kalipSayac || 0) + 1), mesaj, cevap, tarih: new Date().toISOString() };
  L.push(k); return k;
}
Z.beyin = { ESIK, cevapla, geri, algila };
