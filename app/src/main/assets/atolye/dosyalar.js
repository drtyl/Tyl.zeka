"use strict";
/* Dosya ağacı */
const SIMGE = { klasor: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M2 5h6l2 2h8v9H2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>', acik: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M2 16V5h6l2 2h7v2M2 16l3-7h14l-3 7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>', dosya: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M5 2h7l4 4v12H5zM12 2v4h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>' };
const ustu = y => y.includes("/") ? y.slice(0, y.lastIndexOf("/")) : "", adi = y => y.slice(y.lastIndexOf("/") + 1), birles = (a, b) => (a ? a + "/" : "") + b;
const Dosyalar = {
  liste: [], acik: new Set(), yer: "",
  async yukle() {
    if (!D.proje) return this.ciz();
    const l = await dene(() => Kabuk.dosya.liste("", P({ hepsi: true })));
    if (Array.isArray(l)) this.liste = l; this.ciz();
  },
  ciz() {
    const k = $("agac"), kay = k.scrollTop; k.textContent = "";
    document.querySelector("#s-dosyalar .arac").hidden = !D.proje;
    if (!D.proje) {
      const b = ek(k, "div", null, "bos"); ek(b, "h2", "Kabuk boş"); ek(b, "p", "İçine koyacağın her şey bir proje klasöründe durur. Sıfırdan yazabilir ya da hazır dosyalarını yükleyebilirsin.", "s");
      dugme(b, "Yeni proje aç", () => KabukSayfa.yeniProje(), "ana"); dugme(b, "Zip yükle", () => KabukSayfa.zipYukle("")); return;
    }
    const cocuk = {}; this.liste.forEach(d => (cocuk[ustu(d.yol)] = cocuk[ustu(d.yol)] || []).push(d));
    const sirala = l => l.sort((a, b) => b.klasor - a.klasor || a.ad.localeCompare(b.ad, "tr", { numeric: true }));
    const gez = (y, derin) => sirala(cocuk[y] || []).forEach(d => {
      const o = ek(k, "div", null, "oge" + (d.klasor ? " klasor" : "") + ((d.klasor ? this.yer : Editor.acikYol()) === d.yol ? " secili" : "")), ac = this.acik.has(d.yol);
      const b = dugme(o, null, () => { if (d.klasor) { if (ac) this.acik.delete(d.yol); else this.acik.add(d.yol); this.yer = ac ? ustu(d.yol) : d.yol; this.ciz(); } else { this.yer = ustu(d.yol); Editor.ac(d.yol); } }, "adi");
      b.style.paddingLeft = 14 + derin * 18 + "px"; b.innerHTML = d.klasor ? (ac ? SIMGE.acik : SIMGE.klasor) : SIMGE.dosya; ek(b, "span", d.ad); if (!d.klasor) ek(b, "span", boy(d.boyut), "boy");
      const m = dugme(o, "⋯", () => this.menu(d), "menu"); m.setAttribute("aria-label", d.ad + " seçenekleri");
      if (d.klasor && ac) gez(d.yol, derin + 1);
    });
    gez("", 0);
    if (!this.liste.length) ek(ek(k, "div", null, "bos"), "p", "Bu proje boş. Yeni dosya aç ya da yükle.", "s");
    if (this.yer) ek(k, "p", "Yeni dosyalar şuraya eklenir: " + this.yer, "s").style.padding = "12px 14px";
    k.scrollTop = kay;
  },
  async yeniDosya() {
    const y = await sor("Yeni dosya", birles(this.yer, ""), { ornek: "ana.js", not: "Klasörüyle yazabilirsin: js/ana.js" }); if (!y) return;
    if (/\/$/.test(y)) return bilgi("Dosya adı yaz");
    if (await dene(async () => { if (await Kabuk.dosya.var(y, P())) throw new Error("Bu dosya zaten var"); await Kabuk.dosya.yaz(y, BASLANGIC[adi(y).split(".").pop()] || "", P()); }) === undefined) return;
    this.ustAc(y); await this.yukle(); Editor.ac(y);
  },
  async yeniKlasor() { const y = await sor("Yeni klasör", birles(this.yer, ""), { ornek: "resimler" }); if (!y) return; await dene(() => Kabuk.dosya.klasor(y, P())); this.ustAc(y + "/x"); this.yer = y; this.yukle(); },
  ustAc(y) { for (let u = ustu(y); u; u = ustu(u)) this.acik.add(u); },
  async yukleSec() {
    const s = await sec("Yükle", [["dosya", "Dosya seç", "Telefondan bir ya da daha çok dosya"], ["zip", "Zip aç", "İçindekileri bu projeye ekler; aynı adlı dosyaların eski hâli saklanır"]]);
    if (s === "dosya") { const r = await dene(() => Kabuk.dosya.sec(P({ klasor: this.yer, cok: true }))); if (Array.isArray(r) && r.length) { bilgi(r.length + " dosya eklendi"); this.yukle(); } }
    if (s === "zip") KabukSayfa.zipYukle(D.proje);
  },
  async menu(d) {
    const s = await sec(d.yol, [["ad", "Yeniden adlandır"], ["tasi", "Taşı"], ["kopya", "Kopyasını çıkar"]].concat(d.klasor ? [["icine", "İçine yeni dosya"]] : [["gecmis", "Eski hâlleri"], ["paylas", "Paylaş"], ["kaydet", "İndirilenler'e koy"], ["giris", "Açılış dosyası yap", "Uygulama açılınca bu sayfa gelir"]]).concat([["yol", "Yolunu kopyala"], ["sil", "Sil", "Çöp kutusunda 30 gün durur", "kirmizi"]]));
    const y = d.yol;
    if (s === "icine") { this.yer = y; this.acik.add(y); return this.yeniDosya(); }
    if (s === "ad") { const n = await sor("Yeni ad", d.ad); if (n && n !== d.ad) { if (n.includes("/")) return bilgi("Adda / olamaz; taşımak için Taşı'yı kullan"); await this.tasi(y, birles(ustu(y), n)); } }
    if (s === "tasi") { const n = await sor("Nereye taşınsın?", y, { not: "Tam yolunu yaz: klasor/" + d.ad }); if (n && n !== y) await this.tasi(y, n); }
    if (s === "kopya") { const i = y.lastIndexOf("."), t = !d.klasor && i > y.lastIndexOf("/") + 1 ? y.slice(0, i) + "-kopya" + y.slice(i) : y + "-kopya", n = await sor("Kopyanın adı", t); if (n) { await dene(() => Kabuk.dosya.kopyala(y, n, P())); this.yukle(); } }
    if (s === "gecmis") Editor.gecmis(y);
    if (s === "paylas") dene(() => Kabuk.dosya.paylas(y, P()));
    if (s === "kaydet") { const r = await dene(() => Kabuk.dosya.indirilenlere(y, P())); if (r) bilgi(r + " konumuna kondu", true); }
    if (s === "giris") { if (!/\.html?$/i.test(y)) return bilgi("Açılış dosyası .html olmalı"); await dene(() => Kabuk.proje.ayarla({ giris: y }, P()), "Açılış dosyası: " + y); KabukSayfa.projeler(); }
    if (s === "yol") dene(() => Kabuk.pano.yaz(y), "Kopyalandı");
    if (s === "sil" && await onay(d.ad + " silinsin mi?", d.klasor ? "İçindekilerle birlikte çöp kutusuna gider." : "Çöp kutusundan geri alabilirsin.", "Sil", true)) { if (await dene(() => Kabuk.dosya.sil(y, P())) !== undefined) { Editor.silindi(y); if (this.yer === y || this.yer.startsWith(y + "/")) this.yer = ustu(y); this.yukle(); } }
  },
  async tasi(a, b) { if (await dene(() => Kabuk.dosya.tasi(a, b, P())) !== undefined) { Editor.tasindi(a, b); this.ustAc(b); this.yukle(); } },
  async ara() {
    const m = await sor("Dosyaların içinde ara", D.sonArama || "", { dugme: "Ara" }); if (!m) return; D.sonArama = m;
    const r = await dene(() => Kabuk.dosya.ara("", m, P())); if (!Array.isArray(r)) return;
    if (!r.length) return bilgi("Bulunamadı: " + m);
    const s = await sec(r.length + (r.length >= 500 ? "+" : "") + " sonuç: " + m, r.map((x, i) => [i, x.metin.trim().slice(0, 160) || " ", x.yol + ":" + x.satir])); if (s !== null) Editor.ac(r[s].yol, r[s].satir, r[s].sutun);
  }
};
const BASLANGIC = {
  html: '<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title></title>\n</head>\n<body>\n\n</body>\n</html>\n',
  json: "{\n\n}\n", js: '"use strict";\n', css: "body {\n\n}\n"
};
