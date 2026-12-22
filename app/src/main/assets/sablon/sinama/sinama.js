"use strict";
const $ = i => document.getElementById(i), sonuc = [];
const bekle = ms => new Promise(t => setTimeout(t, ms)), sureli = (s, ms) => Promise.race([s, bekle(ms).then(() => { throw new Error("cevap gelmedi"); })]);
const esit = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error("beklenen " + JSON.stringify(b) + ", gelen " + JSON.stringify(a)); };
function satir(k, ad) { const s = document.createElement("div"); s.className = "s"; s.innerHTML = "<div><span></span><small></small></div><b></b>"; s.querySelector("span").textContent = ad; $(k).appendChild(s); return s; }

const OTO = {
  "Telefon bilgisi": async () => { const b = await Kabuk.cihaz.bilgi(); return b.uretici + " " + b.model + ", Android " + b.android + ", WebView " + b.webview + ", " + b.islemciler[0]; },
  "Dosya yazma ve okuma": async () => { await Kabuk.dosya.yaz("deneme/a.txt", "çğışöü 🙂"); esit(await Kabuk.dosya.oku("deneme/a.txt"), "çğışöü 🙂"); },
  "Eski hâl saklama": async () => { await Kabuk.dosya.yaz("deneme/a.txt", "yeni"); const g = await Kabuk.gecmis.dosya("deneme/a.txt"); esit(await Kabuk.gecmis.oku("deneme/a.txt", g[0].an), "çğışöü 🙂"); },
  "Büyük ikili dosya (8 MB)": async () => { const b = new Uint8Array(8 << 20); b[0] = 7; b[b.length - 1] = 9; await Kabuk.dosya.yaz("ortak:/deneme.bin", b); const r = await fetch(Kabuk.dosya.adres("ortak:/deneme.bin"), { headers: { Range: "bytes=" + (b.length - 1) + "-" } }), v = new Uint8Array(await r.arrayBuffer()); await Kabuk.dosya.sil("ortak:/deneme.bin"); esit([r.status, v.length, v[0]], [206, 1, 9]); },
  "Çöp kutusu": async () => { await Kabuk.dosya.sil("deneme/a.txt"); const c = (await Kabuk.gecmis.cop()).find(x => x.yol === "deneme/a.txt"); await Kabuk.gecmis.copten(c.an); esit(await Kabuk.dosya.oku("deneme/a.txt"), "yeni"); await Kabuk.dosya.sil("deneme"); },
  "Klasör dışına çıkamama": async () => { try { await Kabuk.dosya.oku("../../kabuk/durum.json"); } catch (e) { return; } throw new Error("dışarı çıktı"); },
  "Proje kopyası": async () => { const a = await Kabuk.gecmis.kopyaAl("sınama"); if (!(await Kabuk.gecmis.kopyalar()).some(k => k.an === a)) throw new Error("yok"); },
  "Modül": async () => esit((await import("./modul.js")).deger, 42),
  "Worker": () => sureli(new Promise((t, h) => { const w = new Worker("isci.js"); w.onmessage = e => { w.terminate(); e.data === 10 ? t() : h(new Error(e.data)); }; w.onerror = e => h(new Error(e.message)); w.postMessage(5); }), 4000),
  "WebAssembly": async () => { const m = await WebAssembly.instantiate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 7, 1, 96, 2, 127, 127, 1, 127, 3, 2, 1, 0, 7, 5, 1, 1, 97, 0, 0, 10, 9, 1, 7, 0, 32, 0, 32, 1, 106, 11])); esit(m.instance.exports.a(2, 3), 5); },
  "WebGPU (ekran kartıyla hesap)": async () => { if (!navigator.gpu) return "yok, zorunlu değil"; const a = await navigator.gpu.requestAdapter(); return a ? "var" : "yok, zorunlu değil"; },
  "Tarayıcı hafızası": async () => { localStorage.setItem("s", "1"); esit(localStorage.getItem("s"), "1"); },
  "Android kapısı": async () => { const t = await Kabuk.java.sinif("android.os.SystemClock").elapsedRealtime(); if (!(t > 0)) throw new Error(t); const r = await Kabuk.java.yeni("java.util.Random", []); const n = await r.nextInt(10); if (!(n >= 0 && n < 10)) throw new Error(n); return "Android " + await Kabuk.java.sinif("android.os.Build$VERSION").$al("RELEASE"); },
  "Android'den geri çağrı": () => sureli(new Promise(async t => { const h = await Kabuk.java.yeni("java.lang.Thread", [Kabuk.java.dinleyen(y => y === "run" && t())]); h.start(); }), 4000),
  "Pil": async () => (await Kabuk.cihaz.pil()).yuzde + "%",
  "İnternet": async () => { const a = await Kabuk.cihaz.ag(); if (!a.var) return "bağlantı yok, denenmedi"; const c = await Kabuk.ag.istek("https://www.google.com/generate_204", { zamanAsimi: 10 }); esit(c.durum, 204); return a.tur; },
  "Alarm kurma ve silme": async () => { const a = await Kabuk.alarm.kur({ id: "sinama-yarin", saat: "03:33", tur: "yok" }); if (!(a.siradaki > Date.now())) throw new Error("zaman yanlış"); await Kabuk.alarm.sil("sinama-yarin"); },
  "Türkçe konuşma sesi": async () => { const s = await sureli(Kabuk.ses.sesler("tr"), 8000); if (!s.length) throw new Error("Türkçe ses yok"); return s.length + " ses"; },
  "Konuşma tanıma": async () => { if (!(await Kabuk.ses.dinlenebilir())) throw new Error("yok"); },
  "Sensörler": async () => (await Kabuk.sensor.liste()).join(", ")
};
const ELLE = {
  "İzinleri iste": ["Bildirim ve mikrofon penceresi çıkar", () => Kabuk.izin.iste(["bildirim", "mikrofon"]).then(r => JSON.stringify(r))],
  "Titreşim": ["Telefon titrer", () => Kabuk.cihaz.titre(200)],
  "Bildirim": ["Düğmeli bildirim gelir; düğmesine basınca burada yazar", async () => { const s = sureli(new Promise(t => { const b = Kabuk.dinle("bildirim", v => { b(); t("düğme: " + v.dugme); }); }), 60000); await Kabuk.bildirim.goster({ id: "sinama", baslik: "Kabuk", metin: "Düğmeye bas", tur: "onemli", dugmeler: [{ id: "tamam", ad: "Tamam" }] }); return s; }],
  "Konuş": ["Sesli okur", () => Kabuk.ses.konus("Merhaba, kabuk çalışıyor.")],
  "Dinle": ["Bir şey söyle, burada yazsın", () => Kabuk.ses.dinle()],
  "Kamera": ["Kamera izni ister, görüntü açılır", async () => { const a = await navigator.mediaDevices.getUserMedia({ video: true }), t = a.getVideoTracks()[0].label; a.getTracks().forEach(x => x.stop()); return t || "açıldı"; }],
  "15 saniye sonra alarm": ["Ekranı kapat ve bekle; alarm sesiyle bildirim gelir", async () => { await Kabuk.alarm.kur({ id: "sinama", an: Date.now() + 15000, baslik: "Sınama alarmı", metin: "Çalıyor" }); return "kuruldu, ekranı kapat"; }],
  "Arka planda çalış": ["Sabit bildirim çıkar, sayaç ilerler. Uygulamadan çıkıp dönünce sayaç devam etmiş olmalı", async s => { if (await Kabuk.arka.calisiyor()) { await Kabuk.arka.durdur(); return "durdu"; } Kabuk.dinle("ileti", i => i.ad === "sayac" && (s.querySelector("small").textContent = i.veri + " saniyedir arkada çalışıyor")); await Kabuk.arka.baslat({ baslik: "Sınama arka planda", sayfa: "arka.html" }); return "başladı, durdurmak için yine bas"; }],
  "Yedek al": ["İndirilenler/Lonca/yedek klasöründe zip oluşur", () => Kabuk.yedek.al()],
  "Kendini değiştir": ["Bu sayfanın başlığını kendi dosyasında değiştirip yenilenir", async () => { const h = await Kabuk.dosya.oku("index.html"); await Kabuk.dosya.yaz("index.html", h.replace(/<h1>.*?<\/h1>/, "<h1>Kabuk sınaması ✓ " + new Date().toLocaleTimeString("tr") + "</h1>")); await Kabuk.yenile(); }],
  "Donma denemesi": ["Sayfa kilitlenir. 12 saniye kadar sonra kabuk sorar. Bu sırada sol üst köşe Atölye'yi açabilmeli", async () => { await bekle(100); for (;;); }]
};
(async () => {
  let iyi = 0, kotu = 0;
  for (const ad in OTO) {
    const s = satir("oto", ad), b = s.querySelector("b"), n = s.querySelector("small"); b.textContent = "…";
    try { const r = await sureli(OTO[ad](), 25000); b.textContent = "✓"; b.className = "ok"; n.textContent = r || ""; iyi++; sonuc.push("✓ " + ad + (r ? ": " + r : "")); }
    catch (e) { b.textContent = "✗"; b.className = "kotu"; n.textContent = e.message; kotu++; sonuc.push("✗ " + ad + ": " + e.message); }
    $("ozet").textContent = iyi + " çalışıyor" + (kotu ? ", " + kotu + " çalışmıyor" : "") + ", " + (Object.keys(OTO).length - iyi - kotu) + " sırada";
  }
  $("ozet").textContent = kotu ? iyi + " çalışıyor, " + kotu + " çalışmıyor" : "Hepsi çalışıyor (" + iyi + ")";
})();
for (const ad in ELLE) {
  const s = satir("elle", ad), n = s.querySelector("small"), b = document.createElement("button"); n.textContent = ELLE[ad][0]; b.textContent = "Dene"; s.querySelector("b").replaceWith(b);
  b.onclick = async () => { n.className = ""; n.textContent = "Deneniyor…"; try { const r = await ELLE[ad][1](s); n.textContent = r === undefined || r === null ? "Yapıldı" : String(r); n.className = "ok"; sonuc.push("• " + ad + ": " + n.textContent); } catch (e) { n.textContent = e.message; n.className = "kotu"; sonuc.push("✗ " + ad + ": " + e.message); } };
}
$("kopya").onclick = async () => { await Kabuk.pano.yaz(sonuc.join("\n")); Kabuk.ekran.mesaj("Kopyalandı"); };
