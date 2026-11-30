// Uygulama içinden özellik ekleme + güncelleme denemesi. Önce: cd www && python3 -m http.server 8790
const { chromium, devices } = require("playwright");
const OUT = process.argv[2] || __dirname + "/";
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ ...devices["Pixel 7"] })).newPage();
  const h = []; p.on("pageerror", e => h.push(e.message)); p.on("console", m => { if (m.type() === "error") h.push(m.text()); });
  await p.goto("http://localhost:8790/"); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  const yaz = async s => { await p.click('nav [data-b="sohbet"]'); await p.fill("#girdi", s); await p.click("#gonder"); await p.waitForTimeout(1500); const t = (await p.locator(".balon.zihin").last().innerText()).split("\n")[0]; console.log("  ", s, "→", t); return t; };
  const ekleAc = async kip => { await p.click('nav [data-b="zihin"]'); await p.click('[data-z="ekle"]'); await p.waitForTimeout(400); await p.click(`#ekKip [data-k="${kip}"]`); await p.waitForTimeout(300); };
  // 1) kalıp: cevap
  await ekleAc("kalip");
  await p.fill("#ekAd", "kahve"); await p.fill("#ekTetik", "kahve"); await p.fill("#ekCevap", "Ben de bir kahve isterdim {ad} ☕");
  await p.fill("#ekOrnek", "kahve içelim mi"); await p.fill("#ekBeklenen", "Ben de bir kahve isterdim");
  await p.click("#ekDene"); await p.waitForTimeout(1200); console.log("dene:", await p.innerText("#ekSonuc"));
  await p.screenshot({ path: OUT + "ek1-kalip.png" });
  await p.click("#ekEkle"); await p.waitForTimeout(1500); console.log("ekle:", await p.innerText("#ekSonuc"));
  await yaz("adım Ahmet"); await yaz("kahveler hazır mı");
  // 2) kalıp: araç
  await ekleAc("kalip");
  await p.fill("#ekAd", "say"); await p.fill("#ekTetik", "harflerini, say"); await p.selectOption("#ekNe", "arac");
  await p.fill("#ekAracAra", "harf sayısı"); await p.selectOption("#ekArg", "ilkKelime"); await p.fill("#ekSon", " harf");
  await p.fill("#ekOrnek", "kalem harflerini say"); await p.fill("#ekBeklenen", "5 harf");
  await p.click("#ekDene"); await p.waitForTimeout(1200); console.log("dene2:", await p.innerText("#ekSonuc"));
  await p.click("#ekEkle"); await p.waitForTimeout(1500);
  await yaz("Ankara harflerini say");
  // 3) kod: araç + bozuk kod + sonsuz döngü
  await ekleAc("kod");
  await p.selectOption("#ekTur", "noron"); await p.fill("#ekAd", "dongu");
  await p.fill("#ekKod", 'Z.noron({ ad: "k-dongu", tur: "cevap", calis(a) { while (true) {} } });');
  await p.fill("#ekOrnek", "merhaba");
  await p.click("#ekDene"); await p.waitForTimeout(18000); console.log("sonsuz döngü:", await p.innerText("#ekSonuc"));
  await p.fill("#ekKod", 'Z.noron({ ad: "k-bozuk", tur: "cevap", calis(a) { return { cevap: "hep bu", guven: 0.99 }; } });');
  await p.click("#ekDene"); await p.waitForTimeout(1500); console.log("hepsini bozan:", (await p.innerText("#ekSonuc")).slice(0, 160));
  await p.fill("#ekKod", "Z.noron({ ad: (");
  await p.click("#ekDene"); await p.waitForTimeout(1200); console.log("sözdizimi:", await p.innerText("#ekSonuc"));
  await p.screenshot({ path: OUT + "ek2-kod.png" });
  await yaz("merhaba");
  console.log("eklediklerin:", await p.locator("#ekListe .kart b").allInnerTexts().catch(() => []));
  await p.click('nav [data-b="zihin"]'); await p.click('[data-z="ekle"]'); await p.waitForTimeout(400);
  console.log("eklediklerin:", await p.locator("#ekListe .kart b").allInnerTexts());
  await p.screenshot({ path: OUT + "ek3-liste.png", fullPage: true });
  // sil
  const sil = p.locator("#ekListe .kart").first().locator(".sil"); await sil.click(); await sil.click(); await p.waitForTimeout(1500);
  console.log("silindikten sonra:", await p.locator("#ekListe .kart b").allInnerTexts());
  await yaz("kahve içelim mi");
  // 4) güncelleme: eski sürüm gibi davran
  await p.evaluate(async () => { await Depo.yaz("cekirdek/tohum-surum.json", "2"); await Depo.yaz("zihin/sistem/beyin.js", Depo.oku("zihin/sistem/beyin.js").replace("/*ayar*/0.45", "/*ayar*/0.4") + "\n// eski"); await Depo.bekle(); });
  await p.reload(); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  console.log("güncelleme:", await p.evaluate(() => Cekirdek.gunluk().filter(g => /güncellendi/.test(g.baslik)).map(g => g.ayrinti)[0]), "| ESIK korundu:", await p.evaluate(() => /ESIK = \/\*ayar\*\/0\.4;/.test(Depo.oku("zihin/sistem/beyin.js"))));
  await p.waitForTimeout(8000);
  await p.click('nav [data-b="gelisim"]'); await p.waitForTimeout(500);
  console.log("şu an:", await p.innerText("#gSimdi"));
  await p.screenshot({ path: OUT + "ek4-gelisim.png" });
  console.log("hatalar:", h); await b.close();
})();
