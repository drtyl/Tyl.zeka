// Groq öğretmen denemesi: sahte bir Groq sunucusuyla (gerçek anahtar gerekmez) öğretme, takılan sorun ve yapı iyileştirme.
// Önce: cd www && python3 -m http.server 8790 · Çalıştır: node test/groq-denemesi.js <ekran-görüntüsü-klasörü>
const { chromium, devices } = require("playwright");
const J = o => ({ choices: [{ message: { content: "```json\n" + JSON.stringify(o) + "\n```" } }] });
const SESLI = `Z.noron({ ad: "g-sesli-harf", tur: "cevap", aciklama: "bir kelimede kaç sesli harf olduğunu sayar",
  calis(a) { const m = /^(\\S+) kaç sesli harf/.exec(a.metin); if (!m) return null; const n = (m[1].match(/[aeıioöuü]/g) || []).length; return { cevap: String(n), guven: 0.9 }; } });`;
const RAKAM_KOTU = `Z.noron({ ad: "g-rakam", tur: "cevap", aciklama: "her şeye 6 der", calis(a) { return { cevap: "6", guven: 0.99 }; } });`;
const RAKAM = `Z.arac("g-rakamToplami", function (x) { return typeof x === "number" ? String(Math.abs(Math.trunc(x))).split("").reduce((t, d) => t + +d, 0) : undefined; }, "sayının rakamlarını toplar");
Z.noron({ ad: "g-rakam-toplami", tur: "cevap", aciklama: "sayının rakamları toplamı",
  calis(a) { if (!/rakamlar[ıi]n[ıi]n toplam/.test(a.metin) || !a.sayilar.length) return null; return { cevap: String(Z.araclar["g-rakamToplami"](a.sayilar[0])), guven: 0.92 }; } });`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices["Pixel 7"] }); const p = await ctx.newPage();
  const h = []; p.on("pageerror", e => h.push(e.message)); p.on("console", m => { if (m.type() === "error") h.push(m.text().slice(0, 150)); });
  const istekler = []; let sablon = null;
  await p.route("https://api.groq.com/openai/v1/**", async route => {
    const req = route.request(), url = req.url();
    if (url.endsWith("/models")) return route.fulfill({ json: { data: [{ id: "openai/gpt-oss-120b" }, { id: "llama-3.3-70b-versatile" }, { id: "whisper-large-v3" }] } });
    const body = JSON.parse(req.postData()), u = body.messages.filter(m => m.role === "user");
    istekler.push({ auth: req.headers()["authorization"], model: body.model, tur: u[0].content.slice(0, 60), tekrar: u.length });
    let cevap;
    if (/nöron yapısının/.test(u[0].content)) cevap = J({ aciklama: "açıklama satırlarını kaldırıp şablonu sadeleştirdim", dosyalar: { "sistem/sablon.js": sablon }, ornekler: [] });
    else if (/şu soruyu çözemiyor/.test(u[0].content)) cevap = u.length === 1 ? J({ aciklama: "rakam toplamı", dosyalar: { "karakterler/atlas/beceriler/g-rakam.js": RAKAM_KOTU }, ornekler: [{ mesaj: "123 rakamlarının toplamı", beklenen: "6" }] })
      : J({ aciklama: "Bir sayının rakamlarını toplamayı öğrendim", dosyalar: { "araclar/g-rakam.js": RAKAM.split("\nZ.noron")[0], "karakterler/atlas/beceriler/g-rakam-toplami.js": "Z.noron" + RAKAM.split("\nZ.noron")[1] }, ornekler: [{ mesaj: "123 rakamlarının toplamı", beklenen: "6" }, { mesaj: "4567 rakamlarının toplamı", beklenen: "22" }] });
    else if (!/^Karakter: Luna/.test(u[0].content)) cevap = { choices: [{ message: { content: "Üzgünüm, bir öneri bulamadım." } }] };
    else cevap = u.length === 1 ? J({ aciklama: "kötü", dosyalar: { "karakterler/luna/beceriler/g-sesli.js": "fetch('x');" + SESLI }, ornekler: [{ mesaj: "kalem kaç sesli harf", beklenen: "2" }, { mesaj: "araba kaç sesli harf", beklenen: "3" }] })
      : J({ aciklama: "Bir kelimede kaç sesli harf olduğunu saymayı öğrendim", dosyalar: { "karakterler/luna/beceriler/g-sesli-harf.js": SESLI }, ornekler: [{ mesaj: "kalem kaç sesli harf", beklenen: "2" }, { mesaj: "araba kaç sesli harf", beklenen: "3" }, { mesaj: "gözlük kaç sesli harf", beklenen: "2" }] });
    await new Promise(r => setTimeout(r, 300));
    route.fulfill({ json: cevap });
  });
  const bekle = (f, ad) => p.waitForFunction(f, null, { timeout: 60000 }).catch(async () => { console.log("TAKILDI " + ad, JSON.stringify(await p.evaluate(() => Cekirdek.groqDurum())), JSON.stringify(istekler), h, JSON.stringify(await p.evaluate(() => Cekirdek.gunluk().slice(0, 4).map(g => g.baslik + " | " + g.ayrinti)))); process.exit(1); });
  await p.goto("http://localhost:" + (process.env.PORT || 8790) + "/"); await p.waitForFunction(() => window.Cekirdek && Cekirdek.durum.hazir && Cekirdek.durum.karakterler, null, { timeout: 90000 });
  sablon = (await p.evaluate(() => Cekirdek.dosyaOku("sistem/sablon.js"))).split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n");
  // Ayarlar ekranından anahtar + model
  await p.click('#nav button[data-b="ayarlar"]'); await p.waitForTimeout(400);
  await p.fill("#gAnahtar", "gsk_deneme1234"); await p.click("#gAnahtarKaydet"); await p.click("#gModelGetir"); await p.waitForTimeout(800);
  console.log("model listesi:", await p.textContent("#gDurum"));
  await p.fill("#gDakika", "30"); await p.click("#gKaydet"); await p.check("#gAcik"); await p.waitForTimeout(300);
  console.log("anahtar alanı:", await p.getAttribute("#gAnahtar", "placeholder"), "| yedekte anahtar var mı:", await p.evaluate(() => JSON.stringify(Object.keys(JSON.parse(JSON.stringify({}))))));
  await p.screenshot({ path: process.argv[2] + "/G1-ayarlar.png" });
  await p.evaluate(() => { Cekirdek.ayar.evrim = false; Cekirdek.ayarKaydet(); });   // işçiler karışmasın
  await p.evaluate(() => { Cekirdek.ayar.evrim = true; });
  // 1) öğret
  await p.evaluate(() => Cekirdek._groqSiraBosalt());
  await p.evaluate(() => Cekirdek.groqSimdi("luna"));
  await bekle(() => Cekirdek.dosyalar().some(d => /g-sesli-harf/.test(d.yol)), "öğret");
  // 2) sorun
  await p.evaluate(() => Cekirdek.odevEkle([{ mesaj: "123 rakamlarının toplamı", cevap: "6" }]));
  await p.waitForTimeout(1500);
  await p.evaluate(async () => { const b = await Cekirdek.bilgi(); const q = b.sinav.sorular.find(x => x.mesaj === "123 rakamlarının toplamı"); Cekirdek._groqKuyruk({ tur: "sorun", karakter: "atlas", sorun: { id: q.id, mesaj: q.mesaj, beklenen: q.beklenen } }); });
  await bekle(() => Cekirdek.dosyalar().some(d => /g-rakam-toplami/.test(d.yol)), "sorun");
  // 3) yapı
  await p.evaluate(() => Cekirdek._groqKuyruk({ tur: "yapi", karakter: "nexsus", yol: "sistem/sablon.js" }));
  await bekle(() => Cekirdek.dosyaOku("sistem/sablon.js").length < 4000 || Cekirdek.gunluk().some(g => /yapısını/.test(g.baslik)), "yapı");
  await p.waitForTimeout(1000);
  console.log("durum:", JSON.stringify(await p.evaluate(() => Cekirdek.groqDurum())));
  console.log("istek sayısı:", istekler.length, "anahtar başlığı:", istekler[0].auth, "model:", istekler[0].model);
  const c = await p.evaluate(async () => { const s = async m => (await Cekirdek.cevapla(m, "masa")).mesajlar.map(x => x.karakter + ":" + x.metin).join(" / ");
    return { sesli: await s("çiçek kaç sesli harf"), rakam: await s("9876 rakamlarının toplamı"), merhaba: await s("merhaba"), hesap: await s("12 kere 7"),
      dosyalar: Cekirdek.dosyalar().filter(d => /\/g-/.test(d.yol)).map(d => d.yol), sablonBoy: Cekirdek.dosyaOku("sistem/sablon.js").length,
      groqSorular: (await Cekirdek.bilgi()).sinav.sorular.filter(q => q.kaynak === "groq").map(q => q.mesaj + "→" + q.beklenen + (q.gecti ? "✓" : "✗")),
      gunluk: Cekirdek.gunluk().filter(g => g.duzey === "groq").map(g => g.baslik + " | " + (g.ayrinti || "").slice(0, 90)),
      masa: Cekirdek.sohbetGecmisi(30, "masa").filter(x => /Groq/.test(x.metin || "")).map(x => x.karakter + ": " + x.metin),
      ls: JSON.stringify(localStorage).includes("gsk_deneme1234") };
  });
  console.log(JSON.stringify(c, null, 1));
  // 👎 alan Groq becerisi geri çekilir
  const geri = await p.evaluate(async () => { await Cekirdek.geriBildir({ id: "x", tur: "kotu", mesaj: "çiçek kaç sesli harf", cevap: "2", noron: "g-sesli-harf", karakter: "luna" });
    return { var: Cekirdek.dosyalar().some(d => /g-sesli-harf/.test(d.yol)), sorular: (await Cekirdek.bilgi()).sinav.sorular.filter(q => /sesli harf/.test(q.mesaj) && q.kaynak === "groq").length, durum: Cekirdek.groqDurum().geriCekilen }; });
  console.log("👎 sonrası geri çekme:", JSON.stringify(geri));
  console.log("yedekte anahtar:", await p.evaluate(() => { try { return JSON.stringify(Cekirdek.dosyalar()).includes("groq"); } catch (e) { return e.message; } }));
  await p.click('#nav button[data-b="sohbet"]'); await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2] + "/G2-masa.png" });
  await p.click('#nav button[data-b="ayarlar"]'); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById("groqKart").scrollIntoView()); await p.screenshot({ path: process.argv[2] + "/G3-ayar-sonra.png" });
  console.log("hatalar", h); await b.close();
})();
