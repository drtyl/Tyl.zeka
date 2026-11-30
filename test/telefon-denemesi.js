// Telefon boyutunda tarayıcı denemesi. Önce: cd www && python3 -m http.server 8790
const { chromium, devices } = require("playwright");
const OUT = process.argv[2] || __dirname + "/";
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices["Pixel 7"] }); const p = await ctx.newPage();
  const hatalar = []; p.on("pageerror", e => hatalar.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error") hatalar.push(m.text()); });
  await p.goto("http://localhost:8790/");
  await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  console.log("durum:", await p.textContent("#altDurum"));
  const yaz = async s => { await p.fill("#girdi", s); await p.click("#gonder"); await p.waitForTimeout(700); const l = await p.locator(".balon.zihin").last().innerText(); console.log("  sen:", s, "\n  zihin:", l.split("\n")[0]); };
  for (const s of ["Merhaba", "adım Ahmet", "12 kere 7", "propofol nedir", "kısa etkili damar yolu anestezik ilacı", "propofol nedir", "kalem kelimesini hecele"]) await yaz(s);
  // öğret: anlamadığı mesaj
  await yaz("Ali nasılsın"); 
  await yaz("kitap kelimesinin son harfi");
  const inp = p.locator(".balon.zihin").last().locator(".ogret input");
  if (await inp.count()) { await inp.fill("p"); await p.locator(".balon.zihin").last().locator(".ogret button").click(); await p.waitForTimeout(600); console.log("öğretildi:", await p.locator(".sistem").last().innerText()); }
  else { await p.locator(".balon.zihin").last().locator('[data-g="duzelt"]').click(); await p.locator(".balon.zihin").last().locator(".ogret input").fill("p"); await p.locator(".balon.zihin").last().locator(".ogret button").click(); await p.waitForTimeout(600); console.log("öğretildi (✎):", await p.locator(".sistem").last().innerText()); }
  await p.locator(".balon.zihin").nth(0).locator('[data-g="iyi"]').click(); await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + "1-sohbet.png" });
  // hızlı evrim
  await p.click('nav [data-b="ayarlar"]'); await p.click('#aHiz [data-h="hizli"]');
  await p.click('nav [data-b="gelisim"]');
  await p.waitForTimeout(20000);
  console.log("20 sn sonra:", await p.textContent("#altDurum"), "| kendi yazdığı:", await p.textContent("#gKendi"));
  await p.screenshot({ path: OUT + "2-gelisim.png" });
  console.log("günlük:", (await p.locator("#gunluk .olay .bas").allInnerTexts()).slice(0, 10));
  await p.click('nav [data-b="sohbet"]');
  for (const s of ["araba kelimesinin son harfi", "defter kelimesini hecele", "kelebek kelimesini tersten yaz", "Mehmet nasılsın"]) await yaz(s);
  await p.locator(".balon.zihin .cip").last().click(); await p.waitForTimeout(300); await p.screenshot({ path: OUT + "3-aday.png" }); await p.click(".sayfa .kapat");
  await p.click('nav [data-b="zihin"]'); await p.waitForTimeout(500); await p.screenshot({ path: OUT + "4-zihin.png", fullPage: false });
  const evrimDosya = p.locator(".dosya", { hasText: "✦" }).first();
  if (await evrimDosya.count()) { await evrimDosya.click(); await p.waitForTimeout(300); await p.screenshot({ path: OUT + "5-dosya.png" }); console.log("kendi yazdığı dosya:", (await p.locator(".sayfa pre").innerText()).slice(0, 300)); await p.click(".sayfa .kapat"); }
  await p.click('nav [data-b="sen"]'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + "6-sen.png" });
  // yeniden aç: kalıcı mı
  const once = await p.textContent("#altDurum");
  await p.reload(); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  console.log("yeniden açılış:", once, "→", await p.textContent("#altDurum"), "| sohbet balonu:", await p.locator(".balon").count());
  await yaz("benim adım ne");
  // güvenli açılış: beyin.js bozulsun
  await p.evaluate(async () => { await Depo.yaz("zihin/sistem/beyin.js", "bozuk kod ((("); await Depo.bekle(); });
  await p.reload(); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  console.log("bozuk beyinden sonra:", await p.textContent("#altDurum"));
  await yaz("merhaba");
  console.log("koruma günlüğü:", (await p.evaluate(() => Cekirdek.gunluk().filter(g => g.duzey === "koruma").map(g => g.baslik))).slice(0, 4));
  // yedek
  await p.click('nav [data-b="ayarlar"]');
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#yedekAl")]);
  console.log("yedek indirildi:", dl.suggestedFilename());
  await p.screenshot({ path: OUT + "7-ayarlar.png" });
  console.log("hatalar:", hatalar);
  await b.close();
})();
