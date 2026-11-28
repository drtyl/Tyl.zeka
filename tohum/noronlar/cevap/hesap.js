// Cevap: hesap — "12 artı 7", "3 kere 4", "10'dan 3 çıkar", "16'nın karekökü", "200'ün yüzde 15'i", "(2+3)*4"
function ifadeHesapla(s) {
  let i = 0;
  const bosluk = () => { while (s[i] === " ") i++; };
  function sayi() { bosluk(); const m = /^-?\d+(?:[.,]\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0].replace(",", ".")); }
  function birim() { bosluk(); if (s[i] === "(") { i++; const v = toplam(); bosluk(); if (s[i] !== ")") throw 0; i++; return v; } if (s[i] === "-") { i++; return -birim(); } return sayi(); }
  function us() { let v = birim(); bosluk(); while (s[i] === "^") { i++; v = Math.pow(v, birim()); bosluk(); } return v; }
  function carpim() { let v = us(); bosluk(); while (s[i] === "*" || s[i] === "/") { const o = s[i++]; const r = us(); v = o === "*" ? v * r : v / r; bosluk(); } return v; }
  function toplam() { let v = carpim(); bosluk(); while (s[i] === "+" || s[i] === "-") { const o = s[i++]; const r = carpim(); v = o === "+" ? v + r : v - r; bosluk(); } return v; }
  const v = toplam(); bosluk(); if (i !== s.length) throw 0; return v;
}
Z.noron({
  ad: "hesap", tur: "cevap", aciklama: "dört işlem, kare, karekök, yüzde hesaplar",
  calis(a) {
    const m = a.metin, n = a.sayilar, y = Z.dil.sayiYaz;
    // 1) yazılı ifade: 12+7*3, (2+3)*4
    const K = w => new RegExp("(?<![a-zçğıöşüâî])(" + w + ")(?![a-zçğıöşüâî])", "g");
    const ifade = Z.dil.kucuk(a.ham).replace(K("artı"), "+").replace(K("eksi"), "-").replace(K("çarpı|kere|x"), "*").replace(/[×]/g, "*").replace(K("bölü"), "/").replace(/[÷]/g, "/").replace(K("üssü|üzeri"), "^")
      .replace(/(kaç eder|kaçtır|kaç|nedir|eder|hesapla|=|\?)/g, " ").trim();
    if (/^[\d\s+\-*/^().,]+$/.test(ifade) && /\d\s*[+\-*/^]\s*[(\-]?\d/.test(ifade)) {
      try { const v = ifadeHesapla(ifade.replace(/\s+/g, " ")); if (isFinite(v)) return { cevap: ifade.replace(/\s+/g, " ") + " = " + y(v), guven: 0.97 }; } catch (e) {}
    }
    if (!n.length) return null;
    const a1 = n[0], b1 = n[1];
    if (/karekök|kare kök|kökü/.test(m)) return { cevap: y(a1) + " sayısının karekökü " + y(Math.sqrt(a1)), guven: 0.93 };
    if (/karesi/.test(m)) return { cevap: y(a1) + " sayısının karesi " + y(a1 * a1), guven: 0.93 };
    if (/küpü/.test(m)) return { cevap: y(a1) + " sayısının küpü " + y(a1 * a1 * a1), guven: 0.93 };
    if (/faktöriyel/.test(m) && a1 >= 0 && a1 <= 20 && Number.isInteger(a1)) { let f = 1; for (let k = 2; k <= a1; k++) f *= k; return { cevap: y(a1) + "! = " + y(f), guven: 0.93 }; }
    if (n.length < 2) return null;
    if (/yüzde/.test(m)) {
      // "200'ün yüzde 15'i" ya da "yüzde 15'i 200"
      const yuzdeSonra = /yüzde\s*(-?\d+(?:[.,]\d+)?)/.exec(m);
      const p = yuzdeSonra ? parseFloat(yuzdeSonra[1].replace(",", ".")) : b1, t = p === a1 ? b1 : a1;
      return { cevap: y(t) + " sayısının yüzde " + y(p) + "'i " + y(t * p / 100), guven: 0.92 };
    }
    if (/(topla|toplamı|toplarsak|toplayınca|ekle|artı)/.test(m)) { const t = n.reduce((s, x) => s + x, 0); return { cevap: n.map(y).join(" + ") + " = " + y(t), guven: 0.94 }; }
    if (/(çıkar|farkı|eksi)/.test(m)) return { cevap: y(a1) + " - " + y(b1) + " = " + y(a1 - b1), guven: 0.93 };
    if (/(çarp|kere|çarpı|çarpımı)/.test(m)) { const t = n.reduce((s, x) => s * x, 1); return { cevap: n.map(y).join(" × ") + " = " + y(t), guven: 0.94 }; }
    if (/(böl|bölü|bölümü)/.test(m)) { if (b1 === 0) return { cevap: "Sıfıra bölünemez.", guven: 0.9 }; return { cevap: y(a1) + " / " + y(b1) + " = " + y(a1 / b1), guven: 0.93 }; }
    if (/(ortalama)/.test(m)) return { cevap: "Ortalama " + y(n.reduce((s, x) => s + x, 0) / n.length), guven: 0.92 };
    if (/(büyük olan|hangisi büyük|en büyük)/.test(m)) return { cevap: y(Math.max(...n)), guven: 0.85 };
    if (/(küçük olan|hangisi küçük|en küçük)/.test(m)) return { cevap: y(Math.min(...n)), guven: 0.85 };
    return null;
  }
});
