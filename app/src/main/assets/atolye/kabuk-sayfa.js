"use strict";
/* Projeler, yedekler, izinler, yardım */
const KabukSayfa = {
  async projeler() { const l = await dene(() => Kabuk.proje.liste()); if (Array.isArray(l)) D.projeler = l; const p = D.projeler.find(x => x.id === D.proje); $("projeAd").textContent = p ? p.ad : "Atölye"; $("calistirBtn").disabled = !p; return D.projeler; },
  async projeSec(id, sessiz) {
    if (id === D.proje) return true; if (!(await Editor.hepsiniKaydet())) return false;
    D.proje = id || ""; localStorage.setItem("proje", D.proje); Dosyalar.yer = ""; Dosyalar.acik.clear(); await this.projeler(); await Dosyalar.yukle(); await Editor.projeDegisti(); Konsol.projeDegisti(); if (D.bolum === "kabuk") this.ciz(); return true;
  },
  async projeMenu() {
    await this.projeler(); const s = await sec("Projeler", D.projeler.map(p => [p.id, p.ad, (p.etkin ? "Simgeye dokununca bu açılır. " : "") + boy(p.boyut)]).concat([["+yeni", "＋ Yeni proje"], ["+zip", "＋ Zip'ten yükle"]]), D.proje);
    if (s === "+yeni") return this.yeniProje(); if (s === "+zip") return this.zipYukle(""); if (s) { await this.projeSec(s); bolumAc("dosyalar"); }
  },
  async yeniProje() {
    const ad = await sor("Projenin adı", "", { ornek: "Lonca", ad: true }); if (!ad) return;
    const s = await sec("Neyle başlasın?", [["", "Bomboş", "Yalnızca lonca.json"], ["sayfa", "Tek sayfa", "index.html, stil.css ve ana.js"], ["sinama", "Kabuk sınaması", "Telefonunda kabuğun hangi özelliklerinin çalıştığını tek tek dener"]]); if (s === null) return;
    const id = await dene(() => Kabuk.proje.olustur(ad, { sablon: s })); if (id) { await this.projeSec(id); bolumAc("dosyalar"); }
  },
  async zipYukle(proje) { const r = await dene(() => Kabuk.yedek.yukle({ proje })); if (!Array.isArray(r) || !r.length) return; await this.projeler(); if (proje) { await Editor.diskeBak(); bilgi("Zip projeye eklendi"); bolumAc("dosyalar"); } else { await this.projeSec(r[0]); bolumAc("dosyalar"); bilgi(r.length > 1 ? r.length + " proje yüklendi" : "Proje yüklendi"); } },

  async ciz() {
    const k = $("kabukIc"), kay = k.scrollTop, p = (await this.projeler()).find(x => x.id === D.proje); k.textContent = "";
    if (p) {
      ek(k, "h2", p.ad);
      const r = ek(k, "div");
      this.satir(r, "Simgeye dokununca açılsın", p.etkin ? "Açılış projesi bu" : "Şu an başka proje açılıyor", p.etkin ? null : "Seç", () => dene(() => Kabuk.proje.etkinYap(D.proje), "Artık bu açılacak").then(() => this.ciz()));
      this.satir(r, "Proje ayarları", "Ad, açılış dosyası, tam ekran, yön", "Aç", () => this.ayarlar());
      this.satir(r, "Saklanan hâller", "Projenin bütün hâlleri; bozulursa geri dön", "Aç", () => this.kopyalar());
      this.satir(r, "Çöp kutusu", "Silinen dosyalar", "Aç", () => this.cop());
      this.satir(r, "Paylaş", "Projeyi zip olarak gönder", "Paylaş", () => dene(async () => { bilgi("Zip hazırlanıyor…"); await Kabuk.dosya.paylas(await Kabuk.yedek.paylasimaHazirla(P())); }));
      this.satir(r, "Yedekle", "İndirilenler/Lonca/yedek klasörüne zip koyar. Kabuk bunu günde bir kez kendisi de yapar", "Yedekle", () => dene(async () => { bilgi("Yedekleniyor…", true); bilgi(await Kabuk.yedek.al(P()) + " hazır", true); }));
      this.satir(r, "Kopyasını çıkar", "Denemek için aynısından bir tane daha", "Kopyala", async () => { const ad = await sor("Kopyanın adı", p.ad + " 2", { ad: true }); if (ad) { const id = await dene(() => Kabuk.proje.kopyala(ad, P())); if (id) this.projeSec(id); } });
      this.satir(r, "Ana ekrana simge", "Yalnızca bu projeyi açan simge", "Ekle", () => dene(() => Kabuk.kabuk.kisayol(P({ ad: p.ad }))));
      this.satir(r, "Projeyi sil", "Zip'i İndirilenler'de kalır", "Sil", () => this.sil(p), "kirmizi");
    }
    ek(k, "h2", "Kabuk"); const g = ek(k, "div");
    this.satir(g, "İzinler", "Telefonun verdiği izinler", "Aç", () => this.izinler());
    this.satir(g, "Yardım ve komutlar", "Kodunda kullanabileceğin her şey, örnekleriyle", "Aç", () => this.yardim());
    this.satir(g, "Bütün projeleri yedekle", "Hepsi tek zip olur", "Yedekle", () => dene(async () => { bilgi("Yedekleniyor…", true); bilgi(await Kabuk.yedek.al() + " hazır", true); }));
    this.satir(g, "Telefon bilgisi", "Model, bellek, boş alan, sürümler", "Aç", () => this.telefon());
    k.scrollTop = kay;
  },
  satir(k, ad, not, dug, f, s) { const r = ek(k, "div", null, "satir"), d = ek(r, "div"); ek(d, "span", ad); ek(d, "small", not); if (dug) dugme(r, dug, f, s); return r; },

  async ayarlar() {
    const b = await dene(() => Kabuk.proje.bilgi(P())); if (!b) return; const a = b.ayar;
    const y = await pencere((p, k) => {
      ek(p, "h3", "Proje ayarları"); const al = {};
      const kutu = (ad, etiket, d, orn) => { const l = ek(p, "label", etiket); l.htmlFor = "a-" + ad; const i = ek(p, "input"); i.id = "a-" + ad; i.value = d || ""; i.placeholder = orn || ""; i.autocapitalize = "off"; al[ad] = () => i.value.trim(); };
      const tik = (ad, etiket, not) => { const l = ek(p, "label", null, "kutu"), i = ek(l, "input"); i.type = "checkbox"; i.checked = !!a[ad]; const s = ek(l, "span", etiket); ek(s, "small", not); al[ad] = () => i.checked || null; };
      kutu("ad", "Ad", a.ad); kutu("giris", "Açılış dosyası", a.giris, "index.html"); kutu("renk", "Üst ve alt çubuk rengi", a.renk, "#12100E");
      ek(p, "label", "Ekran yönü"); const yon = ek(p, "select"); [["", "Telefon nasıl tutulursa"], ["dikey", "Hep dikey"], ["yatay", "Hep yatay"]].forEach(o => { const e = ek(yon, "option", o[1]); e.value = o[0]; }); yon.value = a.yon || ""; al.yon = () => yon.value || null;
      tik("tamEkran", "Tam ekran", "Üstteki saat ve alttaki çubuk gizlenir"); tik("ekranAcik", "Ekran kapanmasın", "Uygulama açıkken telefon uyumaz"); tik("disSiteler", "İnternet siteleri içeride açılsın", "Kapalıyken bağlantılar tarayıcıda açılır. Siteler telefon komutlarını kullanamaz"); tik("yalitilmis", "Çok çekirdekli WebAssembly", "Ağır hesap yapan motorlar için. Başka siteden resim ya da kod çeken sayfalar bozulabilir");
      const r = ek(p, "div", null, "sira"); dugme(r, "Vazgeç", () => k(null)); dugme(r, "Kaydet", () => { const o = {}; for (const n in al) { const d = al[n](); o[n] = d === "" ? null : d; } k(o); }, "ana");
    });
    if (!y) return; if (y.renk && !/^#[0-9a-f]{6}$/i.test(y.renk)) return bilgi("Renk #12100E gibi yazılmalı");
    if (y.giris && !(await Kabuk.dosya.var(y.giris, P()))) bilgi("Uyarı: " + y.giris + " henüz yok"); await dene(() => Kabuk.proje.ayarla(y, P())); await Editor.diskeBak(); this.ciz();
  },
  async kopyalar() {
    const l = await dene(() => Kabuk.gecmis.kopyalar(P())); if (!Array.isArray(l)) return;
    const s = await sec("Saklanan hâller", [["+", "＋ Şimdiki hâli sakla"]].concat(l.map(x => [x.an, zaman(x.an) + (x.saglam ? "  ✓ sağlam" : ""), [x.neden, boy(x.boyut || 0), x.atlanan && x.atlanan.length ? x.atlanan.length + " büyük dosya kopyaya girmedi" : ""].filter(Boolean).join(", "), x.saglam ? "" : ""]))); if (!s) return;
    if (!(await Editor.hepsiniKaydet())) return;
    if (s === "+") { const n = await sor("Kısa bir not", "", { ornek: "Çalışan hâl", ad: true }); if (n) await dene(() => Kabuk.gecmis.kopyaAl(n, P()), "Saklandı"); return this.kopyalar(); }
    if (await onay("Bu hâle dönülsün mü?", zaman(s) + ". Şimdiki hâlin de saklanır, vazgeçersen geri gelebilirsin. veri/ klasörüne dokunulmaz.", "Dön")) if (await dene(() => Kabuk.gecmis.kopyayaDon(s, P()), "Döndü") !== undefined) { await Dosyalar.yukle(); await Editor.projeDegisti(); this.ciz(); }
  },
  async cop() {
    const l = await dene(() => Kabuk.gecmis.cop(P())); if (!Array.isArray(l)) return; if (!l.length) return bilgi("Çöp kutusu boş");
    const s = await sec("Çöp kutusu", l.map(x => [x.an, x.yol + (x.klasor ? "/" : ""), zaman(x.an) + " silindi, " + boy(x.boyut)]).concat([["bosalt", "Çöpü boşalt", "Geri gelmez", "kirmizi"]])); if (!s) return;
    if (s === "bosalt") { if (await onay("Çöp boşaltılsın mı?", "İçindekiler kalıcı olarak silinir.", "Boşalt", true)) dene(() => Kabuk.gecmis.copuBosalt(P()), "Boşaltıldı"); return; }
    const y = await dene(() => Kabuk.gecmis.copten(s, P())); if (y) { bilgi("Geri geldi: " + y); Dosyalar.ustAc(y); Dosyalar.yukle(); }
  },
  async sil(p) { const y = await sor("Silmek için projenin adını yaz: " + p.ad, "", { not: "Dosyalar, eski hâller ve saklanan kopyalar silinir. Projenin zip'i İndirilenler/Lonca/yedek klasöründe kalır.", dugme: "Sil" }); if (y === null) return; if (y !== p.ad) return bilgi("Ad uyuşmadı, silinmedi"); if (await dene(() => Kabuk.proje.sil(p.id), "Silindi") === undefined) return; Editor.acik = []; Editor.simdi = null; D.proje = ""; const l = await this.projeler(); await this.projeSec(l.length ? l[0].id : ""); Editor.ciz(); bolumAc("dosyalar"); },
  async izinler() {
    const l = await dene(() => Kabuk.izin.liste()); if (!Array.isArray(l)) return;
    const s = await pencere((p, k) => {
      ek(p, "h3", "İzinler"); ek(p, "p", "Bir izni kodun ilk kez istediğinde telefon da sorar; hepsini şimdiden açman gerekmez.", "s");
      const n = l.filter(i => !i.ozel && !i.var); if (n.length) dugme(p, "Telefonun sorduğu izinlerin hepsini iste", () => k(n.map(i => i.id)), "ana");
      for (const oz of [false, true]) { ek(p, "h2", oz ? "Özel izinler (ayar ekranından açılır)" : "Telefonun sorduğu izinler"); l.filter(i => i.ozel === oz).forEach(i => { const r = this.satir(p, i.ad, i.ne, i.var ? null : "İste", () => k([i.id])); if (i.var) ek(r, "b", "Açık", "yesil"); }); }
      ek(p, "p", "Erişilebilirlik ya da bildirim okuma gri görünürse: telefonun Ayarlar, Uygulamalar, Lonca sayfasında sağ üstteki üç noktadan \"Kısıtlı ayarlara izin ver\"i seç.", "s").style.marginTop = "14px"; dugme(p, "Lonca'nın telefon ayarlarını aç", () => { dene(() => Kabuk.izin.ayarlar()); });
    });
    if (s) { const r = await dene(() => Kabuk.izin.iste(s)); if (r && Object.values(r).some(v => !v)) bilgi("Bazı izinler verilmedi. Telefon artık sormuyorsa ayarlardan açabilirsin.", true); this.izinler(); }
  },
  yardim() {
    return pencere((p, k) => {
      ek(p, "h3", "Yardım ve komutlar"); const i = ek(p, "input"); i.placeholder = "Komut ara: bildirim, ses, dosya"; i.setAttribute("aria-label", "Komut ara"); const g = ek(p, "div");
      const ciz = () => {
        const m = i.value.trim().toLocaleLowerCase("tr"); g.textContent = "";
        if (!m) { const d = ek(g, "details"); ek(d, "summary", "Nasıl başlarım?"); [["1", "Yeni proje aç, index.html yaz, Çalıştır'a bas."], ["2", "Uygulaman açıkken Atölye'ye dönmek için ekranın sol üst köşesine bir saniye basılı tut. Simgeye uzun basınca çıkan Atölye kısayolu da açar."], ["3", "Kodunda her yerde Kabuk komutlarını kullanabilirsin. Hepsinin önüne await yaz: await Kabuk.ekran.mesaj(\"merhaba\")"], ["4", "Olayları şöyle dinlersin: Kabuk.dinle(\"alarm\", a => …). Geri tuşu için: Kabuk.geri(() => true)"], ["5", "Uygulaman kendi dosyalarını Kabuk.dosya.yaz ile değiştirip Kabuk.yenile() ile kendini yenileyebilir."], ["6", "Bir değişiklik uygulamayı açılmaz yaparsa kabuk iki denemeden sonra kurtarma sayfasını gösterir; son sağlam hâle tek dokunuşla dönersin."]].forEach(x => ek(d, "p", x[0] + ". " + x[1])); }
        let d = null, bas = null; for (const c of Kabuk.komutlar) { if (c[0] === "#") { bas = c; d = null; continue; } if (m && !(c[0] + " " + c[2] + " " + bas[1]).toLocaleLowerCase("tr").includes(m)) continue; if (!d) { d = ek(g, "details"); d.open = !!m; ek(d, "summary", bas[1]); ek(d, "p", bas[2], "s"); } const b = ek(d, "div"); b.style.padding = "8px 0"; ek(b, "code", "Kabuk." + c[0] + "(" + c[1].map(x => x === "..." ? "{…}" : x).join(", ") + ")"); ek(b, "div", c[2]); const e = ek(b, "pre", c[3]); e.onclick = () => dene(() => Kabuk.pano.yaz(c[3]), "Örnek kopyalandı"); }
        if (!g.children.length) ek(g, "p", "Bulunamadı. Listede olmayan Android özellikleri için Kabuk.java komutlarına bak.", "s");
      }; i.oninput = ciz; ciz();
      const r = ek(p, "div", null, "sira"); dugme(r, "Kapat", () => k(null));
    });
  },
  async telefon() { const b = await dene(() => Kabuk.cihaz.bilgi()); if (!b) return; pencere((p, k) => { ek(p, "h3", b.uretici + " " + b.model); [["Android", b.android + " (API " + b.sdk + ")"], ["Bellek", boy(b.bellek) + ", boş " + boy(b.bosBellek)], ["Depolama", boy(b.alan) + ", boş " + boy(b.bosAlan)], ["İşlemci", b.cekirdek + " çekirdek, " + b.islemciler.join(", ")], ["Sayfa motoru", b.webview], ["Kabuk", b.kabuk]].forEach(x => this.satir(p, x[0], x[1])); dugme(ek(p, "div", null, "sira"), "Kapat", () => k(null)); }); }
};
