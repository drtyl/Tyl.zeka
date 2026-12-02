// sistem/dil.js — Zihnin Türkçe bilgisi: küçük harf, kelimelere ayırma, kök bulma, sayı okuma, sayı yazma.
// Zihin bu dosyayı da kendisi değiştirebilir (/*ayar*/ işaretli değerler).
const KOK_EN_KISA = /*ayar*/3;
const EKLER = ["lerinden", "larından", "lerinde", "larında", "lerini", "larını", "lerine", "larına", "lerin", "ların", "leri", "ları",
  "ler", "lar", "ndan", "nden", "nın", "nin", "nun", "nün", "dan", "den", "tan", "ten", "yla", "yle", "da", "de", "ta", "te",
  "ya", "ye", "yı", "yi", "yu", "yü", "ın", "in", "un", "ün", "ım", "im", "um", "üm", "sın", "sin", "sun", "sün", "mız", "miz",
  "dır", "dir", "dur", "dür", "tır", "tir", "tur", "tür", "yor", "mak", "mek", "sı", "si", "su", "sü", "nı", "ni", "nu", "nü",
  "na", "ne", "a", "e", "ı", "i", "u", "ü", "m", "n"];
const TEMEL_SOZLUK = ("ben sen o biz siz onlar ad isim merhaba selam günaydın akşam gece sabah gün hafta ay yıl saat zaman bugün yarın dün " +
  "kedi köpek kuş balık at inek ev okul hastane doktor hasta ilaç kalp akciğer kan su ateş toprak hava renk mavi kırmızı yeşil sarı siyah beyaz " +
  "anne baba kardeş çocuk arkadaş insan kadın erkek iş para kitap kalem bilgisayar telefon uygulama program kod nöron zihin yapay zeka " +
  "sayı harf kelime cümle soru cevap bilgi not liste toplam fark çarpım bölüm kare kök yüzde artı eksi kere çarpı bölü " +
  "iyi kötü güzel çirkin büyük küçük uzun kısa yeni eski sıcak soğuk hızlı yavaş doğru yanlış evet hayır tamam teşekkür " +
  "ne nasıl neden niçin kim nerede kaç hangi var yok bil öğren yap yaz oku söyle anlat sor sev git gel gör dur çalış " +
  "anestezi ameliyat yoğun bakım narkoz entübasyon sevdiğim sevdiğin en").split(" ");

const kucuk = s => String(s).toLocaleLowerCase("tr");
function kelimeler(s) {
  return kucuk(s).replace(/[’`´]/g, "'").split(/[^a-zçğıöşüâîû0-9']+/i).map(k => k.split("'")[0]).filter(Boolean);
}
function kok(k) {
  k = kucuk(k);
  // Kök bulma kararlı olmalı: aynı kelime her zaman aynı köke gitsin (nöronların tetikleri buna güvenir)
  const biliniyor = x => TEMEL_SOZLUK.includes(x);
  if (TEMEL_SOZLUK.includes(k) || /^\d/.test(k)) return k;
  let w = k;
  for (let tur = 0; tur < 3; tur++) {
    let bulundu = false;
    for (const e of EKLER) if (w.endsWith(e) && w.length - e.length >= 2 && biliniyor(w.slice(0, -e.length))) return w.slice(0, -e.length);
    for (const e of EKLER) {
      if (!w.endsWith(e) || w.length - e.length < 2) continue;
      const kalan = w.slice(0, -e.length);
      if (biliniyor(kalan)) return kalan;
      if (e.length >= (tur === 0 ? 2 : 3) && kalan.length >= KOK_EN_KISA) { w = kalan; bulundu = true; break; }
    }
    if (!bulundu) break;
  }
  return w;
}
// Sayılar: rakamla (12, 3,5) ya da yazıyla (yirmi üç)
const BIRLER = { sıfır: 0, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9 };
const ONLAR = { on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90 };
function sayilar(s) {
  const l = [];
  const metin = kucuk(s);
  const re = /-?\d+(?:[.,]\d+)?/g; let m;
  const rakamli = [];
  while ((m = re.exec(metin))) rakamli.push({ i: m.index, d: parseFloat(m[0].replace(",", ".")) });
  // yazıyla sayılar
  const kel = metin.split(/\s+/); let i = 0, konum = 0;
  const yazili = [];
  const ilkKok = w => { w = w.split("'")[0]; if (/^(yüzde|yüzdesi|yüzdelik|yüzdeki|binde)$/.test(w)) return null; for (const t of [BIRLER, ONLAR, { yüz: 100, bin: 1000 }]) for (const k in t) if (w === k || (w.startsWith(k) && w.length - k.length <= 3 && k.length >= 3)) return [k, t[k]]; return null; };
  while (i < kel.length) {
    let top = 0, ara = 0, var_ = false; const bas = konum;
    while (i < kel.length) {
      const r = ilkKok(kel[i]); if (!r) break;
      const [k, v] = r; var_ = true;
      if (k === "yüz") ara = (ara || 1) * 100; else if (k === "bin") { top += (ara || 1) * 1000; ara = 0; } else ara += v;
      konum += kel[i].length + 1; i++;
    }
    if (var_) yazili.push({ i: bas, d: top + ara }); else { konum += kel[i].length + 1; i++; }
  }
  return rakamli.concat(yazili).sort((a, b) => a.i - b.i).map(x => x.d);
}
function sayiYaz(x) {
  if (typeof x !== "number" || !isFinite(x)) return String(x);
  const y = Math.round(x * 10000) / 10000;
  return String(y).replace(".", ",");
}
function yaz(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return sayiYaz(v);
  if (typeof v === "boolean") return v ? "evet" : "hayır";
  if (Array.isArray(v)) return v.map(yaz).join(", ");
  if (typeof v === "object") return Object.entries(v).map(([k, x]) => k + ": " + yaz(x)).join(", ");
  return String(v);
}
function normal(s) { return kucuk(s).replace(/[.,!?;:"'’()]/g, " ").replace(/\s+/g, " ").trim(); }
function buyukBas(s) { s = String(s); return s ? s.charAt(0).toLocaleUpperCase("tr") + s.slice(1) : s; }
// İki metnin benzerliği: kök örtüşmesi + harf üçlüleri
function uclu(s) { const t = new Map(); s = " " + normal(s) + " "; for (let i = 0; i < s.length - 2; i++) { const u = s.slice(i, i + 3); t.set(u, (t.get(u) || 0) + 1); } return t; }
function benzerlik(a, b) {
  const ka = new Set(kelimeler(a).map(kok)), kb = new Set(kelimeler(b).map(kok));
  let ort = 0; for (const k of ka) if (kb.has(k)) ort++;
  const jac = ka.size + kb.size ? ort / (ka.size + kb.size - ort) : 0;
  const ta = uclu(a), tb = uclu(b); let ic = 0, na = 0, nb = 0;
  for (const [u, v] of ta) { na += v * v; if (tb.has(u)) ic += v * tb.get(u); }
  for (const v of tb.values()) nb += v * v;
  const cos = na && nb ? ic / Math.sqrt(na * nb) : 0;
  return 0.6 * jac + 0.4 * cos;
}
Z.dil = { kucuk, kelimeler, kok, sayilar, sayiYaz, yaz, normal, buyukBas, benzerlik, TEMEL_SOZLUK };
