// resim.js — Piksel fırçalı çizim motoru (UYGULAMA İŞLEVİ; tyl'den bağımsız)
// Katmanlar, yumuşak fırça, silgi, boya kovası, damlalık, geri/ileri, dokunmatik çizim, PNG dışa aktarma.
// YZ darbeleri de aynı fırçayla, 0–100 arası normalleştirilmiş koordinatlarla çizilir.

const Resim = (function () {
  let W = 512, H = 512;
  let gorunum = null, gctx = null;          // ekrandaki tuval
  const katmanlar = [];                     // { id, ad, tuval, ctx, gorunur, opaklik }
  let aktif = 0, sayac = 0;
  const geriYigin = [], ileriYigin = [], YIGIN_SINIRI = 25;
  const arac = { tur: "firca", renk: "#1e293b", boyut: 18, opaklik: 1, yumusaklik: 0.4, tolerans: 32 };
  let degisti = null;                       // değişiklik dinleyicisi

  // ---------------- Kurulum ----------------
  function kur(tuval, genislik, yukseklik) {
    W = genislik || 512; H = yukseklik || 512;
    gorunum = tuval; gorunum.width = W; gorunum.height = H;
    gctx = gorunum.getContext("2d");
    katmanlar.length = 0; geriYigin.length = 0; ileriYigin.length = 0;
    katmanEkle("Arka plan", "#ffffff");
    aktif = 0;
    dokunmatikBagla();
    birlestir();
  }
  function yeniTuval() {
    const t = document.createElement("canvas");
    t.width = W; t.height = H;
    return t;
  }
  function katmanEkle(ad, dolgu) {
    const t = yeniTuval(), ctx = t.getContext("2d");
    if (dolgu) { ctx.fillStyle = dolgu; ctx.fillRect(0, 0, W, H); }
    const k = { id: "k" + (++sayac), ad: ad || ("Katman " + sayac), tuval: t, ctx: ctx, gorunur: true, opaklik: 1 };
    katmanlar.push(k);
    aktif = katmanlar.length - 1;
    bildir();
    return k;
  }
  function katmanBul(ad) {
    for (let i = 0; i < katmanlar.length; i++) if (katmanlar[i].ad === ad) return katmanlar[i];
    return null;
  }
  function katmanSil(i) {
    if (katmanlar.length <= 1) return false;
    katmanlar.splice(i, 1);
    aktif = Math.min(aktif, katmanlar.length - 1);
    geriYigin.length = 0; ileriYigin.length = 0;
    birlestir(); bildir();
    return true;
  }
  function katmanTasi(i, yon) {
    const j = i + yon;
    if (j < 0 || j >= katmanlar.length) return;
    const k = katmanlar[i]; katmanlar[i] = katmanlar[j]; katmanlar[j] = k;
    if (aktif === i) aktif = j; else if (aktif === j) aktif = i;
    birlestir(); bildir();
  }

  // ---------------- Görünüm ----------------
  function birlestir() {
    if (!gctx) return;
    gctx.globalAlpha = 1;
    gctx.globalCompositeOperation = "source-over";
    gctx.fillStyle = "#ffffff";
    gctx.fillRect(0, 0, W, H);
    katmanlar.forEach(function (k) {
      if (!k.gorunur) return;
      gctx.globalAlpha = k.opaklik;
      gctx.drawImage(k.tuval, 0, 0);
    });
    gctx.globalAlpha = 1;
  }
  function bildir() { if (typeof degisti === "function") degisti(); }

  // ---------------- Geri / ileri ----------------
  function kaydet(k) {
    geriYigin.push({ id: k.id, veri: k.ctx.getImageData(0, 0, W, H) });
    if (geriYigin.length > YIGIN_SINIRI) geriYigin.shift();
    ileriYigin.length = 0;
  }
  function geriAl() {
    const s = geriYigin.pop();
    if (!s) return false;
    const k = katmanlar.filter(function (x) { return x.id === s.id; })[0];
    if (!k) return false;
    ileriYigin.push({ id: k.id, veri: k.ctx.getImageData(0, 0, W, H) });
    k.ctx.putImageData(s.veri, 0, 0);
    birlestir(); bildir();
    return true;
  }
  function ileriAl() {
    const s = ileriYigin.pop();
    if (!s) return false;
    const k = katmanlar.filter(function (x) { return x.id === s.id; })[0];
    if (!k) return false;
    geriYigin.push({ id: k.id, veri: k.ctx.getImageData(0, 0, W, H) });
    k.ctx.putImageData(s.veri, 0, 0);
    birlestir(); bildir();
    return true;
  }

  // ---------------- Fırça ----------------
  function hexRgb(hex) {
    const h = String(hex).replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map(function (c) { return c + c; }).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // Yumuşak damga: merkezden kenara doğru saydamlaşan daire
  function damga(ctx, x, y, a) {
    const r = Math.max(0.5, a.boyut / 2);
    const rgb = hexRgb(a.renk);
    const sert = 1 - Math.max(0, Math.min(1, a.yumusaklik));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const renk = "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",";
    g.addColorStop(0, renk + "1)");
    g.addColorStop(Math.max(0.01, Math.min(0.99, sert)), renk + "1)");
    g.addColorStop(1, renk + "0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Noktalardan geçen yumuşak bir yol boyunca damgalar (Catmull-Rom eğrisi)
  function yolDamgala(ctx, noktalar, a) {
    if (!noktalar.length) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0.02, Math.min(1, a.opaklik)) * 0.35;   // üst üste binen damgalar için
    ctx.globalCompositeOperation = a.silgi ? "destination-out" : "source-over";
    const aralik = Math.max(1, a.boyut * 0.12);
    if (noktalar.length === 1) { damga(ctx, noktalar[0][0], noktalar[0][1], a); ctx.restore(); return; }
    for (let i = 0; i < noktalar.length - 1; i++) {
      const p0 = noktalar[Math.max(0, i - 1)], p1 = noktalar[i], p2 = noktalar[i + 1], p3 = noktalar[Math.min(noktalar.length - 1, i + 2)];
      const uz = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const adim = Math.max(1, Math.ceil(uz / aralik));
      for (let s = 0; s < adim; s++) {
        const t = s / adim, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        damga(ctx, x, y, a);
      }
    }
    const son = noktalar[noktalar.length - 1];
    damga(ctx, son[0], son[1], a);
    ctx.restore();
  }

  // ---------------- Kova ve damlalık ----------------
  function kova(k, x, y, renk, tolerans) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const img = k.ctx.getImageData(0, 0, W, H), d = img.data;
    const i0 = (y * W + x) * 4, hedef = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const yeni = hexRgb(renk);
    const benzer = function (i) {
      return Math.abs(d[i] - hedef[0]) + Math.abs(d[i + 1] - hedef[1]) + Math.abs(d[i + 2] - hedef[2]) + Math.abs(d[i + 3] - hedef[3]) <= tolerans * 4;
    };
    if (benzer(i0) && hedef[0] === yeni[0] && hedef[1] === yeni[1] && hedef[2] === yeni[2] && hedef[3] === 255) return;
    const gor = new Uint8Array(W * H), yigin = [x, y];
    while (yigin.length) {
      const py = yigin.pop(), px = yigin.pop();
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const p = py * W + px;
      if (gor[p]) continue;
      gor[p] = 1;
      const i = p * 4;
      if (!benzer(i)) continue;
      d[i] = yeni[0]; d[i + 1] = yeni[1]; d[i + 2] = yeni[2]; d[i + 3] = 255;
      yigin.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
    }
    k.ctx.putImageData(img, 0, 0);
  }
  function damlalik(x, y) {
    const p = gctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    return "#" + [p[0], p[1], p[2]].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("");
  }

  // ---------------- Dokunmatik çizim ----------------
  let ciziliyor = false, yol = [];
  function konum(e) {
    const r = gorunum.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  function dokunmatikBagla() {
    gorunum.style.touchAction = "none";
    gorunum.onpointerdown = function (e) {
      const k = katmanlar[aktif];
      if (!k || !k.gorunur) return;
      const p = konum(e);
      if (arac.tur === "damlalik") { arac.renk = damlalik(p[0], p[1]); bildir(); return; }
      kaydet(k);
      if (arac.tur === "kova") { kova(k, p[0], p[1], arac.renk, arac.tolerans); birlestir(); bildir(); return; }
      ciziliyor = true; yol = [p];
      gorunum.setPointerCapture(e.pointerId);
      yolDamgala(k.ctx, yol, Object.assign({}, arac, { silgi: arac.tur === "silgi" }));
      birlestir();
    };
    gorunum.onpointermove = function (e) {
      if (!ciziliyor) return;
      const p = konum(e), son = yol[yol.length - 1];
      if (Math.hypot(p[0] - son[0], p[1] - son[1]) < Math.max(1, arac.boyut * 0.1)) return;
      yol.push(p);
      const k = katmanlar[aktif];
      yolDamgala(k.ctx, yol.slice(-3), Object.assign({}, arac, { silgi: arac.tur === "silgi" }));
      birlestir();
    };
    gorunum.onpointerup = gorunum.onpointercancel = function () {
      if (!ciziliyor) return;
      ciziliyor = false; yol = [];
      bildir();
    };
  }

  // ---------------- YZ darbesi ----------------
  // darbe: { renk, kalinlik (px, 512 tuvale göre), opaklik, yumusaklik, noktalar: [[x,y] 0–100] }
  function darbeCiz(darbe, katmanAdi) {
    let k = katmanBul(katmanAdi || "YZ");
    if (!k) { const onceki = aktif; k = katmanEkle(katmanAdi || "YZ"); aktif = onceki; }
    kaydet(k);
    const olcek = W / 512;
    const noktalar = darbe.noktalar.map(function (n) { return [n[0] / 100 * W, n[1] / 100 * H]; });
    yolDamgala(k.ctx, noktalar, { renk: darbe.renk, boyut: darbe.kalinlik * olcek, opaklik: darbe.opaklik, yumusaklik: darbe.yumusaklik });
    birlestir(); bildir();
  }

  // ---------------- Dışa aktarma ----------------
  // YZ'ye göndermek için küçültülmüş JPEG (veri adresi)
  function goruntuAl(boyut, kalite) {
    const t = document.createElement("canvas");
    const s = boyut || 384;
    t.width = s; t.height = Math.round(s * H / W);
    const c = t.getContext("2d");
    c.drawImage(gorunum, 0, 0, t.width, t.height);
    return t.toDataURL("image/jpeg", kalite || 0.8);
  }
  function pngIndir(ad) {
    birlestir();
    const a = document.createElement("a");
    a.href = gorunum.toDataURL("image/png");
    a.download = ad || "resim.png";
    a.click();
  }
  function temizle(hepsi) {
    katmanlar.forEach(function (k, i) {
      if (!hepsi && i !== aktif) return;
      kaydet(k);
      k.ctx.clearRect(0, 0, W, H);
      if (i === 0) { k.ctx.fillStyle = "#ffffff"; k.ctx.fillRect(0, 0, W, H); }
    });
    birlestir(); bildir();
  }

  return {
    kur: kur, arac: arac, katmanlar: katmanlar,
    aktif: function (i) { if (i !== undefined && katmanlar[i]) { aktif = i; bildir(); } return aktif; },
    katmanEkle: katmanEkle, katmanSil: katmanSil, katmanTasi: katmanTasi,
    gorunurluk: function (i, g) { katmanlar[i].gorunur = g; birlestir(); bildir(); },
    katmanOpaklik: function (i, o) { katmanlar[i].opaklik = o; birlestir(); },
    geriAl: geriAl, ileriAl: ileriAl, temizle: temizle,
    darbeCiz: darbeCiz, goruntuAl: goruntuAl, pngIndir: pngIndir,
    boyut: function () { return { W: W, H: H }; },
    dinle: function (fn) { degisti = fn; },
    geriVar: function () { return geriYigin.length > 0; }, ileriVar: function () { return ileriYigin.length > 0; }
  };
})();
