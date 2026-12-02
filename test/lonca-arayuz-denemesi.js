// Lonca arayüz denemesi (telefon boyutu): sohbet kanalları, birebir konuşma, gelişim, bırak, karakter sayfası,
// yeni karakter, kütüphane (PDF + Word), Sen, Ayarlar. Önce: cd www && python3 -m http.server 8790
// Çalıştır: node test/lonca-arayuz-denemesi.js <ekran-görüntüsü-klasörü>
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const OUT = process.argv[2] || ".";
(async () => {
  const b = await chromium.launch();
  // Türkçe PDF üret
  { const pg = await b.newPage(); await pg.setContent(`<html><body style="font:16px serif"><h1>Anestezi notları</h1><p>Propofol bir intravenöz anestezik ilaçtır. Sevofluran bir inhalasyon anestezik ajanıdır.</p><p>Minimum alveoler konsantrasyon, hastaların yarısında cerrahi uyarana hareketi önleyen konsantrasyondur.</p><p>Ketamin dissosiyatif anestezi yapan bir ilaçtır.</p></body></html>`); await pg.pdf({ path: path.join(OUT, "deneme.pdf") }); await pg.close(); }
  // .docx üret (jszip ile)
  { const JSZip = require(path.join(__dirname, "../www/kutuphane/jszip.min.js")); const z = new JSZip();
    z.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file("word/document.xml", '<?xml version="1.0"?><w:document xmlns:w="x"><w:body><w:p><w:r><w:t>Sabah toplantısı saat dokuzda başlar.</w:t></w:r></w:p><w:p><w:r><w:t>Nöbet listesi, ayın nöbetçi hekimlerini gösteren çizelgedir.</w:t></w:r></w:p><w:p><w:r><w:t>Vizit &amp; konsültasyon öğleden sonra yapılır.</w:t></w:r></w:p></w:body></w:document>');
    fs.writeFileSync(path.join(OUT, "deneme.docx"), await z.generateAsync({ type: "nodebuffer" })); }

  const ctx = await b.newContext({ ...devices["Pixel 7"] }); const p = await ctx.newPage();
  const hatalar = []; p.on("pageerror", e => hatalar.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error") hatalar.push(m.text().slice(0, 200)); });
  await p.goto("http://localhost:" + (process.env.PORT || 8790) + "/");
  await p.waitForFunction(() => window.Cekirdek && Cekirdek.durum.hazir && Cekirdek.durum.karakterler, null, { timeout: 90000 });
  await p.waitForTimeout(800);
  const genislik = async ad => { const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (w[0] > w[1]) hatalar.push("TAŞMA " + ad + " " + w); };
  const ss = async ad => { await genislik(ad); await p.screenshot({ path: path.join(OUT, ad + ".png") }); };
  console.log("kanallar:", await p.$$eval("#kanallar .kanal", l => l.map(x => x.textContent.trim()).join(",")));
  console.log("başlık:", await p.textContent("#altDurum"));
  const yaz = async m => { await p.fill("#girdi", m); await p.click("#gonder"); await p.waitForTimeout(900); };
  for (const m of ["Merhaba", "kimsiniz", "12 kere 7", "Atlas kimdir"]) await yaz(m);
  const son = async n => p.$$eval("#akis .satir:not(.sen), #akis .sistem", (l, n) => l.slice(-n).map(x => (x.querySelector(".kimden") ? x.querySelector(".kimden").textContent + ": " : "· ") + (x.querySelector(".balon > div") || x).textContent.slice(0, 90).replace(/\n/g, " / ")), n);
  console.log("MASA:\n  " + (await son(8)).join("\n  "));
  await ss("L1-masa");
  // Mira ile birebir; hesap sorusu Atlas'a yönlenmeli
  await p.click('#kanallar .kanal[data-k="mira"]'); await p.waitForTimeout(500);
  await yaz("sen kimsin"); await yaz("12 kere 7");
  console.log("MİRA:\n  " + (await son(5)).join("\n  "));
  await ss("L2-mira");
  // 👍 geri bildirim
  await p.locator("#akis .meta button[data-g=iyi]").last().click(); await p.waitForTimeout(800);
  await p.click('#kanallar .kanal[data-k="masa"]'); await p.waitForTimeout(500);
  console.log("masaya dönünce mesaj sayısı:", await p.$$eval("#akis .satir", l => l.length));
  // Ödev ver + Gelişim
  await p.click('#nav button[data-b="gelisim"]'); await p.waitForTimeout(800);
  await p.fill("#odevMetin", "kalem kelimesini ters yaz → melak\nkitap kelimesini ters yaz → patik\nsilgi kelimesini ters yaz → igls");
  await p.click("#odevVer"); await p.waitForTimeout(2500);
  console.log("ödev sonucu:", await p.textContent("#odevSonuc"));
  await p.waitForTimeout(12000);
  console.log("özet:", await p.textContent("#gOzet"));
  console.log("sayılar:", await p.textContent("#gSorun"), await p.textContent("#gKarakter"), await p.textContent("#gArac"));
  console.log("işler:", await p.$$eval("#isler .is", l => l.map(x => x.innerText.replace(/\n/g, " | ")).join("  //  ")));
  // titreme ölçümü: 10 sn boyunca #isler satırlarının DOM düğümü değişiyor mu, sayfa yüksekliği değişiyor mu
  await p.evaluate(() => { window._d = 0; window._h = new Set(); new MutationObserver(m => { for (const x of m) window._d += x.removedNodes.length; }).observe(document.getElementById("isler"), { childList: true }); setInterval(() => window._h.add(document.getElementById("b-gelisim").scrollHeight), 200); });
  await p.waitForTimeout(10000);
  console.log("10 sn'de #isler'den silinen düğüm:", await p.evaluate(() => window._d), "farklı sayfa yükseklikleri:", await p.evaluate(() => [...window._h].join(",")));
  await ss("L3-gelisim");
  await p.evaluate(() => document.getElementById("b-gelisim").scrollTop = 9999); await ss("L3b-gelisim-alt");
  // Bırak
  const birak = p.locator("#isler .birak:visible").first();
  if (await birak.count()) { await birak.click(); await birak.click(); await p.waitForTimeout(1500); console.log("bırak sonrası sorunlar:", JSON.stringify(await p.evaluate(() => Cekirdek.durum.sorunlar))); } else console.log("bırakılacak iş yok");
  await p.click("#tumGunluk"); await p.waitForTimeout(500); await ss("L4-tumgunluk"); await p.click("#sayfa .kapat");
  await p.click("#sorunlarKutu summary"); await p.waitForTimeout(800);
  console.log("bırakılan satır:", await p.locator("#sorular .ac").count());
  // Lonca sekmesi: karakterler
  await p.click('#nav button[data-b="zihin"]'); await p.waitForTimeout(1200); await ss("L5-karakterler");
  await p.click('.kkart >> nth=0'); await p.waitForTimeout(1000); await ss("L6-karakter-sayfasi");
  console.log("karakter sayfası:", (await p.textContent("#sayfa")).slice(0, 200).replace(/\s+/g, " "));
  await p.click("#kBeceriEkle"); await p.waitForTimeout(400); await p.fill("#eAd", "kahve"); await p.fill("#eOrnek", "kahve içelim mi"); await p.fill("#eBeklenen", "Ben de bir kahve isterdim ☕");
  await p.click("#eDene"); await p.waitForTimeout(3000); console.log("dene:", await p.textContent("#eSonuc"));
  await p.click("#eEkle"); await p.waitForTimeout(3500); console.log("ekle:", await p.textContent("#eSonuc").catch(() => "(sayfa yenilendi)"));
  await p.waitForTimeout(1500);
  console.log("medica dosyaları:", await p.evaluate(() => Cekirdek.dosyalar().filter(f => f.yol.startsWith("karakterler/medica/")).map(f => f.yol).join(", ")));
  await p.click("#sayfa .kapat").catch(() => {});
  // Yeni karakter
  await p.click("#yeniKarakter"); await p.waitForTimeout(300);
  await p.fill("#fAd", "Zeynep"); await p.fill("#fUz", "Müzik ve notalar"); await p.fill("#fKi", "Neşeli"); await p.fill("#fAn", "müzik, şarkı, nota");
  await p.click("#fKaydet"); await p.waitForTimeout(3000);
  console.log("yeni karakter:", await p.evaluate(() => (Cekirdek.durum.karakterler || []).map(k => k.ad).join(",")));
  await ss("L7-zeynep"); await p.click("#sayfa .kapat").catch(() => {});
  // Dosyalar
  await p.click('#b-zihin .secimler button[data-z="dosyalar"]'); await p.waitForTimeout(800); await ss("L8-dosyalar");
  // Kütüphane: PDF ve docx
  await p.click('#b-zihin .secimler button[data-z="kutuphane"]'); await p.waitForTimeout(500);
  for (const f of ["deneme.pdf", "deneme.docx"]) {
    await p.click("#kitapEkle"); await p.waitForTimeout(300);
    await p.setInputFiles("#kDosya", path.join(OUT, f)); await p.waitForTimeout(4000);
    console.log(f, "→", await p.textContent("#kSonuc"), "|", (await p.inputValue("#kMetin")).slice(0, 120).replace(/\n/g, " / "));
    await p.click("#kOku"); await p.waitForTimeout(4000);
  }
  await ss("L9-kutuphane");
  console.log("kitaplar:", await p.evaluate(() => Cekirdek.metinler().map(m => m.baslik + " (" + m.okuyan + ") tanımlar:" + (m.tanimlar || []).join("/")).join(" ;; ")));
  await p.click('#b-zihin .secimler button[data-z="harita"]'); await p.waitForTimeout(1500); await ss("L10-harita");
  // Sen
  await p.click('#nav button[data-b="sen"]'); await p.waitForTimeout(500);
  await p.fill("#pAd", "Doktor Bey"); await p.fill("#pIlgi", "anestezi, kodlama"); await p.fill("#pSev", "renk → mavi");
  await p.click("#pKaydet"); await p.waitForTimeout(1500); console.log("sen:", await p.textContent("#pSonuc"), JSON.stringify(await p.evaluate(() => [Cekirdek.kisi().ad, Cekirdek.kisi().profil, Cekirdek.kisi().sevdikleri])));
  await ss("L11-sen");
  await p.click('#nav button[data-b="ayarlar"]'); await p.waitForTimeout(500); await ss("L12-ayarlar");
  // Masa: karakterlerin kendi konuşmaları ve "propofol nedir"
  await p.click('#nav button[data-b="sohbet"]'); await p.waitForTimeout(400);
  await yaz("propofol nedir"); await yaz("en sevdiğim renk ne");
  console.log("MASA SON:\n  " + (await son(10)).join("\n  "));
  await ss("L13-masa-son");
  // yeniden yükle: geçmiş kanal bazında geliyor mu
  await p.reload(); await p.waitForFunction(() => window.Cekirdek && Cekirdek.durum.hazir && Cekirdek.durum.karakterler, null, { timeout: 90000 }); await p.waitForTimeout(800);
  console.log("yeniden yükleme sonrası masa satırları:", await p.$$eval("#akis .satir", l => l.length));
  console.log("hatalar:", hatalar.slice(0, 10));
  await b.close();
})();
