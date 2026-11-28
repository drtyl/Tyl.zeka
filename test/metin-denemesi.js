// Metin okuma, bağlam, hatırlatıcı ve harita denemesi. Önce: cd www && python3 -m http.server 8790
const { chromium, devices } = require("playwright"); const fs = require("fs");
const OUT = process.argv[2] || __dirname + "/";
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices["Pixel 7"], permissions: ["notifications"] }); const p = await ctx.newPage();
  const h = []; p.on("pageerror", e => h.push(e.message)); p.on("console", m => { if (m.type() === "error") h.push(m.text()); });
  await p.goto("http://localhost:8790/"); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  const yaz = async s => { await p.click('nav [data-b="sohbet"]'); await p.fill("#girdi", s); await p.click("#gonder"); await p.waitForTimeout(1200); const t = (await p.locator(".balon.zihin").last().innerText()).split("\n").filter(x => x.trim()).slice(0, 3).join(" / "); console.log("   ", s, "→", t); };
  await p.click("#metinBtn"); await p.waitForTimeout(300);
  await p.fill("#mBaslik", "İnhalasyon anestezikleri"); await p.fill("#mMetin", fs.readFileSync(__dirname + "/ornek-metin.txt", "utf8"));
  await p.click("#mOku"); await p.waitForTimeout(1500);
  console.log("okuma:", (await p.locator(".balon.zihin").last().innerText()).slice(0, 220).replace(/\n/g, " / "));
  await p.screenshot({ path: OUT + "m1-okuma.png" });
  for (const s of ["MAC nedir", "o yaşla nasıl değişir?", "malign hipertermide erken bulgular neler?", "onun tedavisi nedir?", "pnömotoraksta hangi gaz kullanılmamalı?", "sevofluran neyle ilgili", "yarın 8'de nöbeti hatırlat", "saat 14:30da toplantıyı hatırlat", "hatırlatmalarım"]) await yaz(s);
  await p.screenshot({ path: OUT + "m2-sohbet.png" });
  await p.click('nav [data-b="zihin"]'); await p.click('[data-z="harita"]'); await p.waitForTimeout(800);
  console.log("harita düğüm:", await p.locator("svg.harita g").count());
  await p.screenshot({ path: OUT + "m3-harita.png" });
  await p.evaluate(() => document.querySelector("svg.harita g circle").dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForTimeout(300); console.log("düğüm:", (await p.innerText("#sayfa")).slice(0, 150).replace(/\n/g, " / ")); await p.click(".sayfa .kapat");
  await p.click('[data-z="metinler"]'); await p.waitForTimeout(300); console.log("metinler:", (await p.locator("#zihinIcerik .kart b").allInnerTexts()));
  await p.click('nav [data-b="ayarlar"]'); await p.waitForTimeout(300); console.log("hatırlatmalar:", (await p.innerText("#hatListe")).replace(/\n/g, " | "));
  await p.screenshot({ path: OUT + "m4-ayarlar.png", fullPage: true });
  // web hatırlatma çalışıyor mu (1 dakika sonrası yerine doğrudan kısa süre)
  await p.evaluate(() => Cekirdek.on("hatirlatma", e => (window.__hat = e.metin)));
  await yaz("1 dakika sonra su içmeyi hatırlat");
  console.log("mikrofon düğmesi:", await p.isVisible("#mikBtn"));
  await p.reload(); await p.waitForSelector("#yukleniyor", { state: "detached", timeout: 30000 });
  await yaz("hangi metinleri okudun");
  console.log("hatalar:", h); await b.close();
})();
