// araclar/turkce.js — Türkçeye özgü araçlar (nöronların kullanabileceği küçük işler)
const UNLU = "aeıioöuü", KALIN = "aıou", INCE = "eiöü";
function sonUnlu(k) { k = Z.dil.kucuk(k); for (let i = k.length - 1; i >= 0; i--) if (UNLU.includes(k[i])) return k[i]; return "e"; }
Z.arac("cogulYap", function (k) { if (typeof k !== "string" || !k) return undefined; return k + (KALIN.includes(sonUnlu(k)) ? "lar" : "ler"); }, "kelimeyi çoğul yapar (kitap → kitaplar)");
Z.arac("hecele", function (k) {
  if (typeof k !== "string" || !k.trim()) return undefined;
  const w = Z.dil.kucuk(k.trim()), h = []; let bas = 0;
  const u = i => UNLU.includes(w[i]);
  for (let i = 0; i < w.length; i++) if (u(i)) {
    let j = i + 1; while (j < w.length && !u(j)) j++;
    if (j >= w.length) { h.push(w.slice(bas)); bas = w.length; break; }
    const ara = j - i - 1, kes = ara <= 1 ? i + 1 : j - 1;
    h.push(w.slice(bas, kes)); bas = kes; i = kes - 1;
  }
  if (bas < w.length) h.push(w.slice(bas));
  return h.filter(Boolean).join("-");
}, "kelimeyi hecelerine ayırır (kalem → ka-lem)");
Z.arac("heceSay", function (k) { if (typeof k !== "string") return undefined; let n = 0; for (const h of Z.dil.kucuk(k)) if (UNLU.includes(h)) n++; return n || undefined; }, "kelimenin kaç heceli olduğunu sayar");
Z.arac("ilkHarf", function (k) { return typeof k === "string" && k ? k.charAt(0).toLocaleUpperCase("tr") : undefined; }, "ilk harfi verir");
Z.arac("sonHarf", function (k) { return typeof k === "string" && k ? k.charAt(k.length - 1) : undefined; }, "son harfi verir");
Z.arac("harfSayisi", function (k) { return typeof k === "string" ? k.replace(/\s/g, "").length : undefined; }, "harf sayısını verir");
Z.arac("kelimeSayisi", function (k) { return typeof k === "string" && k.trim() ? k.trim().split(/\s+/).length : undefined; }, "kelime sayısını verir");
Z.arac("buyukYaz", function (k) { return typeof k === "string" ? k.toLocaleUpperCase("tr") : undefined; }, "büyük harfle yazar");
Z.arac("kucukYaz", function (k) { return typeof k === "string" ? k.toLocaleLowerCase("tr") : undefined; }, "küçük harfle yazar");
Z.arac("tersYaz", function (k) { return typeof k === "string" ? Array.from(k).reverse().join("") : undefined; }, "tersten yazar");
Z.arac("harfleriAyir", function (k) { return typeof k === "string" ? Array.from(k.replace(/\s/g, "")).join(" ") : undefined; }, "harflerini ayırır");
Z.arac("sesliHarfler", function (k) { return typeof k === "string" ? Array.from(Z.dil.kucuk(k)).filter(h => UNLU.includes(h)).join("") : undefined; }, "sesli harflerini verir");
Z.arac("sessizHarfler", function (k) { return typeof k === "string" ? Array.from(Z.dil.kucuk(k)).filter(h => /[a-zçğşıöü]/.test(h) && !UNLU.includes(h)).join("") : undefined; }, "sessiz harflerini verir");
Z.arac("ikiKatiSayi", function (x) { return typeof x === "number" ? x * 2 : undefined; }, "iki katını alır");
Z.arac("yarisi", function (x) { return typeof x === "number" ? x / 2 : undefined; }, "yarısını alır");
Z.arac("birFazlasi", function (x) { return typeof x === "number" ? x + 1 : undefined; }, "bir fazlasını verir");
Z.arac("birEksigi", function (x) { return typeof x === "number" ? x - 1 : undefined; }, "bir eksiğini verir");
Z.arac("sayiOku", function (x) {
  if (typeof x !== "number" || !Number.isInteger(x) || Math.abs(x) > 999999) return undefined;
  const B = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"], O = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
  const uc = n => { const y = Math.floor(n / 100), o = Math.floor(n / 10) % 10, b = n % 10; return [y ? (y > 1 ? B[y] + " " : "") + "yüz" : "", O[o], B[b]].filter(Boolean).join(" "); };
  if (x === 0) return "sıfır";
  const e = x < 0 ? "eksi " : "", n = Math.abs(x), bin = Math.floor(n / 1000), kal = n % 1000;
  return e + [bin ? (bin > 1 ? uc(bin) + " " : "") + "bin" : "", uc(kal)].filter(Boolean).join(" ");
}, "sayıyı yazıyla yazar (23 → yirmi üç)");
Z.arac("tekMiCiftMi", function (x) { return typeof x === "number" && Number.isInteger(x) ? (x % 2 === 0 ? "çift" : "tek") : undefined; }, "sayının tek mi çift mi olduğunu söyler");
Z.arac("asalMi", function (x) { if (typeof x !== "number" || !Number.isInteger(x)) return undefined; if (x < 2) return "asal değil"; for (let i = 2; i * i <= x; i++) if (x % i === 0) return "asal değil"; return "asal"; }, "sayının asal olup olmadığını söyler");
Z.arac("bolenler", function (x) { if (typeof x !== "number" || !Number.isInteger(x) || x < 1 || x > 100000) return undefined; const l = []; for (let i = 1; i <= x; i++) if (x % i === 0) l.push(i); return l; }, "sayının bölenlerini listeler");
Z.arac("alfabetikSirala", function (l) { return Array.isArray(l) ? l.slice().sort((a, b) => String(a).localeCompare(String(b), "tr")) : undefined; }, "kelimeleri alfabetik sıralar");
