/* Kabuk komutları. Her projeye kendiliğinden gelir; eklemen gerekmez.
   Hepsi söz (Promise) döndürür: await Kabuk.dosya.oku("not.txt") */
(function () {
  "use strict";
  if (window.Kabuk) return;
  if (window !== window.top) { try { if (window.top.Kabuk) window.Kabuk = window.top.Kabuk; } catch (e) {} return; }
  const hat = window.__kabuk;
  if (!hat) return;

  /* [ad, [girdiler], açıklama, örnek]   "?" isteğe bağlı, "..." ek seçenekler nesnesi */
  const KOMUTLAR = [
    ["#", "Dosyalar", "Yollar projenin klasöründen başlar. ortak:/ bütün projelerin gördüğü klasör, telefon:/ telefonun dosyaları, gecici:/ geçici alan. Değişen her dosyanın eski hâli saklanır. Hafıza gibi durmadan büyüyen bilgileri veri/ klasöründe tut: kod eski hâline dönse de veri/ yerinde kalır."],
    ["dosya.oku", ["yol", "..."], "Yazı dosyasını okur", 'const m = await Kabuk.dosya.oku("notlar.txt")'],
    ["dosya.yaz", ["yol", "metin", "..."], "Dosyaya yazar. Yazı, Blob ya da ArrayBuffer verebilirsin", 'await Kabuk.dosya.yaz("notlar.txt", "merhaba")'],
    ["dosya.ekle", ["yol", "metin", "..."], "Dosyanın sonuna ekler", 'await Kabuk.dosya.ekle("gunluk.txt", "satır\\n")'],
    ["dosya.okuB64", ["yol", "..."], "İkili dosyayı base64 okur. Büyük dosyada { bas, uzun } ile parça alınır", 'await Kabuk.dosya.okuB64("ortak:/model.bin", { bas: 0, uzun: 1024 })'],
    ["dosya.yazB64", ["yol", "b64", "..."], "Base64 veriyi dosyaya yazar", 'await Kabuk.dosya.yazB64("resim.png", veri)'],
    ["dosya.liste", ["yol", "..."], "Klasördekileri verir. { hepsi: true } alt klasörleri de sayar", 'await Kabuk.dosya.liste("", { hepsi: true })'],
    ["dosya.var", ["yol", "..."], "Dosya var mı?", 'await Kabuk.dosya.var("a.txt")'],
    ["dosya.bilgi", ["yol", "..."], "Boyut, değişim zamanı, telefondaki gerçek yol", 'await Kabuk.dosya.bilgi("a.txt")'],
    ["dosya.klasor", ["yol", "..."], "Klasör açar", 'await Kabuk.dosya.klasor("resimler")'],
    ["dosya.sil", ["yol", "..."], "Çöp kutusuna atar (30 gün durur)", 'await Kabuk.dosya.sil("eski.js")'],
    ["dosya.tasi", ["yol", "hedef", "..."], "Taşır ya da adını değiştirir. { ustune: true } varsa üstüne yazar", 'await Kabuk.dosya.tasi("a.js", "b.js")'],
    ["dosya.kopyala", ["yol", "hedef", "..."], "Kopyalar", 'await Kabuk.dosya.kopyala("a.js", "yedek/a.js")'],
    ["dosya.ara", ["yol", "metin", "..."], "Dosyaların içinde arar", 'await Kabuk.dosya.ara("", "function")'],
    ["dosya.sec", ["..."], "Telefondan dosya seçtirir, klasöre kopyalar. Yeni yolları verir", 'await Kabuk.dosya.sec({ klasor: "resimler", tur: "image/*", cok: true })'],
    ["dosya.farkliKaydet", ["yol", "..."], "Kaydedilecek yeri sana sorar", 'await Kabuk.dosya.farkliKaydet("rapor.pdf")'],
    ["dosya.indirilenlere", ["yol", "..."], "İndirilenler/Lonca klasörüne koyar", 'await Kabuk.dosya.indirilenlere("rapor.pdf")'],
    ["dosya.paylas", ["yol", "..."], "Paylaşma ekranını açar", 'await Kabuk.dosya.paylas("resim.png")'],
    ["dosya.baskaylaAc", ["yol", "..."], "Dosyayı başka uygulamayla açar", 'await Kabuk.dosya.baskaylaAc("rapor.pdf")'],
    ["dosya.zipAc", ["yol", "hedef", "..."], "Zip'i klasöre açar", 'await Kabuk.dosya.zipAc("gecici:/a.zip", "")'],
    ["dosya.zipYap", ["yol", "hedef", "..."], "Klasörü zip yapar", 'await Kabuk.dosya.zipYap("resimler", "gecici:/r.zip")'],

    ["#", "Kendini düzenleme", "Uygulaman kendi dosyalarını dosya.* ile değiştirip kendini yenileyebilir. Bozulursa kabuk son sağlam hâle döndürür."],
    ["proje.liste", [], "Kabuktaki projeler", "await Kabuk.proje.liste()"],
    ["proje.bilgi", ["..."], "Çalışan projenin bilgisi", "await Kabuk.proje.bilgi()"],
    ["proje.olustur", ["ad", "..."], "Yeni proje açar, kimliğini verir", 'const id = await Kabuk.proje.olustur("Deneme")'],
    ["proje.kopyala", ["ad", "..."], "Projenin kopyasını çıkarır", 'await Kabuk.proje.kopyala("Deneme 2")'],
    ["proje.calistir", ["proje?"], "Projeyi açar", 'await Kabuk.proje.calistir("deneme")'],
    ["proje.etkinYap", ["proje?"], "Simgeye dokununca açılacak projeyi seçer", 'await Kabuk.proje.etkinYap("deneme")'],
    ["proje.ayarla", ["ayar", "..."], "lonca.json ayarlarını değiştirir", "await Kabuk.proje.ayarla({ tamEkran: true })"],
    ["proje.sil", ["proje"], "Projeyi siler, zip'ini İndirilenler'e bırakır", 'await Kabuk.proje.sil("deneme")'],
    ["gecmis.kopyaAl", ["neden?", "..."], "Projenin o anki hâlini saklar", 'const an = await Kabuk.gecmis.kopyaAl("deneyden önce")'],
    ["gecmis.kopyalar", ["..."], "Saklanan hâller", "await Kabuk.gecmis.kopyalar()"],
    ["gecmis.kopyayaDon", ["an", "..."], "O hâle döner (şimdiki hâl de saklanır)", "await Kabuk.gecmis.kopyayaDon(an)"],
    ["gecmis.dosya", ["yol", "..."], "Bir dosyanın eski hâlleri", 'await Kabuk.gecmis.dosya("ana.js")'],
    ["gecmis.oku", ["yol", "an", "..."], "Eski hâli okur", 'await Kabuk.gecmis.oku("ana.js", an)'],
    ["gecmis.don", ["yol", "an", "..."], "Dosyayı eski hâline döndürür", 'await Kabuk.gecmis.don("ana.js", an)'],
    ["gecmis.cop", ["..."], "Çöp kutusu", "await Kabuk.gecmis.cop()"],
    ["gecmis.copten", ["an", "..."], "Çöpten geri alır", "await Kabuk.gecmis.copten(an)"],
    ["yedek.al", ["..."], "İndirilenler/Lonca/yedek klasörüne zip yedek koyar", "await Kabuk.yedek.al()"],
    ["kabuk.yenile", [], "Uygulamayı yeniden yükler", "await Kabuk.kabuk.yenile()"],
    ["kabuk.yenidenBaslat", [], "Kabuğu tümüyle kapatıp açar", "await Kabuk.kabuk.yenidenBaslat()"],
    ["kabuk.atolye", ["yol?"], "Atölyeyi açar", 'await Kabuk.kabuk.atolye("ana.js")'],
    ["kabuk.arkayaAl", [], "Uygulamayı arkaya alır", "await Kabuk.kabuk.arkayaAl()"],
    ["kabuk.kisayol", ["..."], "Ana ekrana projenin simgesini koyar", 'await Kabuk.kabuk.kisayol({ ad: "Lonca", simge: "simge.png" })'],
    ["kabuk.sakla", ["ad", "deger"], "Bütün projelerin gördüğü küçük bilgi saklar", 'await Kabuk.kabuk.sakla("ad", "Lonca")'],
    ["kabuk.getir", ["ad"], "Saklanan bilgiyi verir", 'await Kabuk.kabuk.getir("ad")'],

    ["#", "İzinler", "Komutu kullanmadan önce iznini iste. Adlar: bildirim, mikrofon, kamera, konum, arkaKonum, rehber, takvim, sms, telefon, aramaKaydi, fotograf, muzik, bluetooth, hareket, vucut; özel olanlar: ustte, tumDosyalar, erisim, bildirimDinle, kullanim, pil, ayarYaz, rahatsizEtme, uygulamaKur."],
    ["izin.liste", [], "Bütün izinler ve durumları", "await Kabuk.izin.liste()"],
    ["izin.var", ["id"], "İzin verilmiş mi?", 'await Kabuk.izin.var("mikrofon")'],
    ["izin.iste", ["idler"], "İzin ister. Tek ad ya da dizi", 'await Kabuk.izin.iste(["bildirim", "mikrofon"])'],
    ["izin.ayarlar", [], "Telefonun Lonca ayar sayfasını açar", "await Kabuk.izin.ayarlar()"],

    ["#", "Ekran", "Görünüşle ilgili komutlar."],
    ["ekran.mesaj", ["metin", "..."], "Kısa bilgi yazısı", 'await Kabuk.ekran.mesaj("Kaydedildi")'],
    ["ekran.tamEkran", ["ac?"], "Tam ekran", "await Kabuk.ekran.tamEkran(true)"],
    ["ekran.renk", ["ust", "alt?"], "Üst ve alt çubuğun rengi", 'await Kabuk.ekran.renk("#12100E")'],
    ["ekran.yon", ["yon"], '"dikey", "yatay" ya da ""', 'await Kabuk.ekran.yon("yatay")'],
    ["ekran.acikTut", ["ac?"], "Ekran kapanmasın", "await Kabuk.ekran.acikTut(true)"],
    ["ekran.parlaklik", ["yuzde"], "Ekran parlaklığı; -1 telefona bırakır", "await Kabuk.ekran.parlaklik(80)"],
    ["ekran.kilitUstunde", ["ac?"], "Kilit ekranının üstünde görünür", "await Kabuk.ekran.kilitUstunde(true)"],
    ["ekran.gizle", ["ac?"], "Ekran görüntüsü alınmasını engeller", "await Kabuk.ekran.gizle(true)"],
    ["ekran.klavye", ["ac?"], "Klavyeyi açar ya da kapatır", "await Kabuk.ekran.klavye(false)"],
    ["ekran.goruntu", ["yol", "..."], "Sayfanın görüntüsünü dosyaya yazar", 'await Kabuk.ekran.goruntu("gecici:/e.png")'],
    ["ekran.olcu", [], "Ekran ölçüleri ve çentik payı", "await Kabuk.ekran.olcu()"],

    ["#", "Bildirim, alarm, arka plan", "Alarm uygulama kapalıyken de çalar. Olaylar: bildirim, alarm, ileti."],
    ["bildirim.goster", ["..."], "Bildirim gösterir. tur: genel, onemli, sessiz, alarm", 'await Kabuk.bildirim.goster({ id: "su", baslik: "Su iç", metin: "2 saat oldu", dugmeler: [{ id: "ictim", ad: "İçtim" }] })'],
    ["bildirim.kaldir", ["id"], "Bildirimi kaldırır", 'await Kabuk.bildirim.kaldir("su")'],
    ["alarm.kur", ["..."], "Alarm kurar. gunler: 1 Pazartesi … 7 Pazar", 'await Kabuk.alarm.kur({ id: "sabah", saat: "07:30", gunler: [1,2,3,4,5], baslik: "Günaydın" })'],
    ["alarm.liste", [], "Kurulu alarmlar", "await Kabuk.alarm.liste()"],
    ["alarm.sil", ["id"], "Alarmı siler", 'await Kabuk.alarm.sil("sabah")'],
    ["alarm.sustur", ["id"], "Çalan alarmı susturur", 'await Kabuk.alarm.sustur("sabah")'],
    ["arka.baslat", ["..."], "Uygulama kapalıyken çalışmayı sürdürür. sayfa verirsen o sayfa görünmeden çalışır", 'await Kabuk.arka.baslat({ baslik: "Lonca uyanık", sayfa: "arka.html", uyanik: true, turler: ["mikrofon"], acilista: true })'],
    ["arka.durdur", [], "Arka planı durdurur", "await Kabuk.arka.durdur()"],
    ["arka.calisiyor", [], "Arka plan açık mı?", "await Kabuk.arka.calisiyor()"],
    ["arka.gonder", ["ad", "veri"], "Ekran ile arka plan sayfası arasında ileti", 'await Kabuk.arka.gonder("soru", { metin: "merhaba" })'],

    ["#", "Ses", "Olaylar: dinleme { durum, v }, konusma, kelime."],
    ["ses.konus", ["metin", "..."], "Konuşur, bitince döner", 'await Kabuk.ses.konus("Merhaba", { hiz: 1, perde: 1 })'],
    ["ses.sus", [], "Konuşmayı keser", "await Kabuk.ses.sus()"],
    ["ses.sesler", ["dil?"], "Telefondaki sesler", 'await Kabuk.ses.sesler("tr")'],
    ["ses.dosyaya", ["metin", "yol", "..."], "Konuşmayı ses dosyasına yazar", 'await Kabuk.ses.dosyaya("Merhaba", "gecici:/m.wav")'],
    ["ses.dinle", ["..."], "Seni dinler, duyduğunu yazı olarak verir", "const s = await Kabuk.ses.dinle()"],
    ["ses.dinlemeyiBirak", [], "Dinlemeyi bitirir", "await Kabuk.ses.dinlemeyiBirak()"],
    ["ses.dinlenebilir", [], "Konuşma tanıma var mı?", "await Kabuk.ses.dinlenebilir()"],

    ["#", "İnternet", "Tarayıcı kısıtlaması olmadan istek. Olaylar: indirme, agParca."],
    ["ag.istek", ["url", "..."], "İstek gönderir: { durum, basliklar, govde }", 'const c = await Kabuk.ag.istek("https://ornek.com", { yontem: "POST", govde: "{}" })'],
    ["ag.indir", ["url", "yol", "..."], "Büyük dosyayı indirir, yarıda kalırsa devam eder", 'await Kabuk.ag.indir(adres, "ortak:/model.gguf")'],
    ["ag.iptal", ["id"], "İndirmeyi durdurur (id: yol)", 'await Kabuk.ag.iptal("ortak:/model.gguf")'],

    ["#", "Telefon", "Cihazla ilgili bilgiler ve küçük işler."],
    ["cihaz.bilgi", [], "Model, Android sürümü, bellek, boş alan", "await Kabuk.cihaz.bilgi()"],
    ["cihaz.pil", [], "Pil durumu", "await Kabuk.cihaz.pil()"],
    ["cihaz.ag", [], "Bağlantı durumu", "await Kabuk.cihaz.ag()"],
    ["cihaz.titre", ["ms", "..."], "Titretir. { desen: [100, 50, 100] }", "await Kabuk.cihaz.titre(80)"],
    ["cihaz.fener", ["ac?"], "Feneri açar ya da kapatır", "await Kabuk.cihaz.fener(true)"],
    ["cihaz.ses", ["tur?", "yuzde?"], "Ses seviyesini verir ya da ayarlar. tur: medya, zil, alarm, bildirim, arama", 'await Kabuk.cihaz.ses("medya", 50)'],
    ["pano.yaz", ["metin"], "Panoya kopyalar", 'await Kabuk.pano.yaz("metin")'],
    ["pano.oku", [], "Panodakini okur", "await Kabuk.pano.oku()"],
    ["konum.al", ["..."], "Şimdiki konum", "await Kabuk.konum.al()"],
    ["konum.son", [], "Bilinen son konum", "await Kabuk.konum.son()"],
    ["konum.izle", ["..."], "Konum değiştikçe konum olayı gönderir", "await Kabuk.konum.izle({ saniye: 5 })"],
    ["konum.birak", [], "İzlemeyi bırakır", "await Kabuk.konum.birak()"],
    ["sensor.liste", [], "Telefondaki sensörler", "await Kabuk.sensor.liste()"],
    ["sensor.basla", ["ad", "..."], "Sensörü açar; sensor olayı gelir", 'await Kabuk.sensor.basla("ivme", { ms: 200 })'],
    ["sensor.dur", ["ad"], "Sensörü kapatır", 'await Kabuk.sensor.dur("ivme")'],

    ["#", "Diğer uygulamalar", "Erişilebilirlik ve bildirim okuma özel izin ister. Olaylar: telefonBildirimi, ekranDegisti, yayin, paylasilan."],
    ["uygulama.liste", [], "Telefondaki uygulamalar", "await Kabuk.uygulama.liste()"],
    ["uygulama.ac", ["paket"], "Uygulamayı açar", 'await Kabuk.uygulama.ac("com.whatsapp")'],
    ["niyet.ac", ["..."], "Android'e iş yaptırır: arama, harita, ayar sayfası", 'await Kabuk.niyet.ac({ eylem: "VIEW", veri: "geo:41,29" })'],
    ["niyet.yayinla", ["..."], "Yayın gönderir", 'await Kabuk.niyet.yayinla({ eylem: "a.b.C" })'],
    ["yayin.dinle", ["eylem", "..."], "Telefonun yayınlarını dinler; yayin olayı gelir", 'await Kabuk.yayin.dinle("android.intent.action.POWER_CONNECTED")'],
    ["yayin.birak", ["eylem"], "Dinlemeyi bırakır", 'await Kabuk.yayin.birak("...")'],
    ["bildirimler.liste", [], "Diğer uygulamaların bildirimleri", "await Kabuk.bildirimler.liste()"],
    ["bildirimler.kapat", ["anahtar"], "Bildirimi kapatır", "await Kabuk.bildirimler.kapat(b.anahtar)"],
    ["bildirimler.yanitla", ["anahtar", "metin"], "Mesaj bildirimini yanıtlar", 'await Kabuk.bildirimler.yanitla(b.anahtar, "Geliyorum")'],
    ["erisim.ekran", ["enCok?"], "Açık ekrandaki yazı ve düğmeler", "await Kabuk.erisim.ekran()"],
    ["erisim.bas", ["..."], "Üstünde bu yazan düğmeye basar", 'await Kabuk.erisim.bas({ metin: "Gönder" })'],
    ["erisim.yaz", ["metin", "..."], "Yazı kutusuna yazar", 'await Kabuk.erisim.yaz("merhaba")'],
    ["erisim.dokun", ["x", "y", "..."], "Ekrana dokunur; { x2, y2, ms } ile kaydırır", "await Kabuk.erisim.dokun(500, 900)"],
    ["erisim.kaydir", ["..."], "Listeyi kaydırır", 'await Kabuk.erisim.kaydir({ yon: "asagi" })'],
    ["erisim.tus", ["ad"], "geri, anaEkran, sonlar, bildirimler, kilitle", 'await Kabuk.erisim.tus("geri")'],
    ["erisim.olaylar", ["ac?"], "Ekran değişince ekranDegisti olayı gönderir", "await Kabuk.erisim.olaylar(true)"],

    ["#", "Kişisel bilgiler", "nereden: kisiler, telefonlar, epostalar, takvimler, etkinlikler, sms, aramalar, resimler, videolar, sesler, dosyalar."],
    ["icerik.sorgu", ["nereden", "..."], "Kayıtları okur", 'await Kabuk.icerik.sorgu("telefonlar", { alanlar: ["display_name", "data1"], enCok: 50 })'],
    ["icerik.ekle", ["nereden", "deger"], "Kayıt ekler", 'await Kabuk.icerik.ekle("etkinlikler", { calendar_id: 1, title: "Toplantı", dtstart: t, dtend: t + 3600000, eventTimezone: "Europe/Istanbul" })'],
    ["icerik.degistir", ["nereden", "deger", "kosul", "degerler?"], "Kaydı değiştirir", 'await Kabuk.icerik.degistir("etkinlikler", { title: "Yeni" }, "_id=?", ["5"])'],
    ["icerik.sil", ["nereden", "kosul", "degerler?"], "Kaydı siler", 'await Kabuk.icerik.sil("etkinlikler", "_id=?", ["5"])'],
    ["icerik.dosyaya", ["nereden", "yol", "..."], "content:// adresini dosyaya kopyalar", 'await Kabuk.icerik.dosyaya("content://…", "gecici:/r.jpg")'],
    ["sms.gonder", ["kime", "metin"], "SMS gönderir", 'await Kabuk.sms.gonder("05…", "merhaba")'],
    ["kullanim.ozet", ["..."], "Uygulama kullanım süreleri", "await Kabuk.kullanim.ozet()"],

    ["#", "Android'in tamamı", "Yukarıda olmayan her şey için: Android sınıflarını doğrudan kullanırsın. Olay: java."],
    ["java.sinif", ["ad"], "Sınıfı verir; yöntemlerini doğrudan çağırırsın", 'const S = Kabuk.java.sinif("android.os.SystemClock"); await S.elapsedRealtime()'],
    ["java.yeni", ["sinif", "arg"], "Nesne oluşturur", 'const n = await Kabuk.java.yeni("java.util.Random", []); await n.nextInt(10)'],
    ["java.tanit", ["sinif"], "Sınıfta neler var?", 'await Kabuk.java.tanit("android.os.Vibrator")'],
    ["java.dinleyen", ["islev"], "Android'e geri çağrılacak işlev verir", "Kabuk.java.dinleyen((yontem, arg) => console.log(yontem, arg))"],
    ["java.birak", ["nolar"], "Nesneleri bellekten bırakır", "await Kabuk.java.birak([n.$])"],

    ["#", "Sonradan eklenen motorlar", "Kabuğu yeniden kurmadan yeni Android kodu ya da C++ motoru (yapay zekâ gibi) takılır. Olaylar: eklenti, yerli."],
    ["yerli.yukle", ["yol", "..."], ".so kütüphanesini yükler (arm64)", 'await Kabuk.yerli.yukle("ortak:/libmotor.so")'],
    ["yerli.cagir", ["ad", "veri?"], "Kütüphaneye iş verir", 'await Kabuk.yerli.cagir("uret", JSON.stringify({ soru: "merhaba" }))'],
    ["eklenti.yukle", ["yol", "..."], ".dex eklentisini yükler", 'await Kabuk.eklenti.yukle("eklenti.dex", { sinif: "a.b.Eklentim", ad: "e" })'],
    ["eklenti.cagir", ["ad", "komut", "veri?"], "Eklentiye iş verir", 'await Kabuk.eklenti.cagir("e", "basla")'],

    ["#", "Konsol", "console.log yazdıkların Atölye'deki konsola düşer."],
    ["kayit.yaz", ["metin", "duzey?"], "Konsola yazar. duzey: bilgi, uyari, hata", 'await Kabuk.kayit.yaz("başladı")']
  ];
  /* Atölye'nin iç komutları; listede görünmez */
  const IC = [["kayit.oku", ["bas", "..."]], ["kayit.temizle", ["..."]], ["kayit.kos", ["kod", "..."]], ["gecmis.copuBosalt", ["..."]], ["yedek.yukle", ["..."]], ["yedek.paylasimaHazirla", ["..."]]];

  // ------------------------------------------------------------ gönderme ve alma
  let sira = 0;
  const bekleyen = new Map(), dinleyen = new Map();
  function cagir(ad, a) {
    return new Promise((tamam, hata) => {
      const no = ++sira;
      bekleyen.set(no, { tamam, hata, ad });
      try { hat.postMessage(JSON.stringify({ no, ad, a: a || {} })); } catch (e) { bekleyen.delete(no); hata(e); }
    });
  }
  hat.onmessage = olay => {
    const c = JSON.parse(olay.data);
    if (c.olay) { yay(c.olay, c.v); return; }
    const b = bekleyen.get(c.no);
    if (!b) return;
    bekleyen.delete(c.no);
    if (c.ok) b.tamam(c.s); else { const e = new Error(c.h); e.komut = b.ad; b.hata(e); }
  };
  function yay(ad, v) {
    if (ad === "java") { const f = javaDinleyen.get(v.ad); if (f) { try { f(v.yontem, v.arg.map(sar)); } catch (e) { console.error(e); } } }
    for (const n of [ad, "*"]) for (const f of Array.from(dinleyen.get(n) || [])) try { n === "*" ? f(ad, v) : f(v); } catch (e) { console.error(e); }
  }

  const K = {
    cagir, komutlar: KOMUTLAR,
    /** Olay dinler. Dönen işlev dinlemeyi bırakır: const birak = Kabuk.dinle("alarm", a => …) */
    dinle(ad, f) { if (!dinleyen.has(ad)) dinleyen.set(ad, new Set()); dinleyen.get(ad).add(f); return () => dinleyen.get(ad).delete(f); },
    /** Geri tuşu: işlev true dönerse uygulama kapanmaz. */
    geri(f) { geriler.push(f); return () => { const i = geriler.indexOf(f); if (i >= 0) geriler.splice(i, 1); }; }
  };
  const geriler = [];
  window.__kabukGeri = () => { for (let i = geriler.length - 1; i >= 0; i--) if (geriler[i]() === true) return true; return false; };

  for (const [tam, girdi] of KOMUTLAR.concat(IC)) {
    if (tam === "#") continue;
    const [g, ad] = tam.split(".");
    K[g] = K[g] || {};
    K[g][ad] = function () {
      const a = {}, v = Array.from(arguments);
      girdi.forEach((n, i) => {
        if (v[i] === undefined) return;
        if (n === "...") Object.assign(a, v[i]); else a[n.replace("?", "")] = v[i];
      });
      return cagir(tam, a);
    };
  }
  K.yenile = K.kabuk.yenile; K.yenidenBaslat = K.kabuk.yenidenBaslat; K.atolye = K.kabuk.atolye;
  const temelListe = K.dosya.liste; K.dosya.liste = (yol, s) => temelListe(yol || "", s);
  const temelBildirim = K.bildirim.goster; K.bildirim.goster = (s, m) => temelBildirim(typeof s === "string" ? { baslik: s, metin: m || "" } : s);
  K.izin.iste = idler => cagir("izin.iste", { idler: [].concat(idler) });
  K.kabuk.sakla = (ad, deger) => cagir("kabuk.sakla", { ad, deger: deger === undefined ? null : deger });

  // ------------------------------------------------------------ ikili veri
  function b64(bayt) { let s = ""; for (let i = 0; i < bayt.length; i += 32768) s += String.fromCharCode.apply(null, bayt.subarray(i, i + 32768)); return btoa(s); }
  const PARCA = 3 * 1024 * 1024, metinYaz = K.dosya.yaz, metinEkle = K.dosya.ekle;
  async function bayta(v) { return v instanceof Blob ? new Uint8Array(await v.arrayBuffer()) : v instanceof ArrayBuffer ? new Uint8Array(v) : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : null; }
  K.dosya.yaz = async (yol, veri, s) => {
    if (typeof veri === "string") return metinYaz(yol, veri, s);
    const b = await bayta(veri);
    if (!b) return metinYaz(yol, typeof veri === "object" ? JSON.stringify(veri, null, 2) : String(veri), s);
    if (b.length <= PARCA) return cagir("dosya.yazB64", Object.assign({ yol, b64: b64(b) }, s));
    const t = "gecici:/yaz-" + Date.now() + "-" + Math.random().toString(36).slice(2);          // büyükse parça parça, bitince yerine koy
    for (let i = 0; i < b.length; i += PARCA) await cagir("dosya.ekle", { yol: t, b64: b64(b.subarray(i, i + PARCA)) });
    return cagir("dosya.tasi", Object.assign({ yol: t, hedef: yol, ustune: true }, s));
  };
  K.dosya.ekle = async (yol, veri, s) => { if (typeof veri === "string") return metinEkle(yol, veri, s); const b = await bayta(veri); for (let i = 0; i < b.length; i += PARCA) await cagir("dosya.ekle", Object.assign({ yol, b64: b64(b.subarray(i, i + PARCA)) }, s)); };
  /** Dosyayı ArrayBuffer olarak okur. */
  K.dosya.okuIkili = async (yol, s) => { const d = atob(await cagir("dosya.okuB64", Object.assign({ yol }, s))), b = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) b[i] = d.charCodeAt(i); return b.buffer; };
  /** Sayfada kullanılacak adres: <img src>, fetch… */
  K.dosya.adres = yol => { const m = /^ortak:\/*(.*)$/.exec(yol), y = (m ? "__ortak/" + m[1] : yol.replace(/^\/+/, "")); return location.origin + "/" + y.split("/").map(encodeURIComponent).join("/"); };

  // ------------------------------------------------------------ Android sınıfları
  const javaDinleyen = new Map(); let dno = 0;
  const ham = v => v;
  function vekil(kim, bilgi) {
    let ana = false;
    const p = new Proxy(function () {}, {
      get(_, ad) {
        if (ad === "then" || typeof ad === "symbol") return undefined;
        if (ad === "toJSON") return () => bilgi;
        if (ad === "$") return bilgi.$; if (ad === "$sinif") return bilgi.sinif || bilgi.$sinif; if (ad === "$yazi") return bilgi.yazi;
        if (ad === "$ana") { ana = true; return p; }                                          // bundan sonrası ekran iş parçacığında
        if (ad === "$al") return n => cagir("java.al", Object.assign({ ad: n, ana }, kim)).then(sar);
        if (ad === "$koy") return (n, d) => cagir("java.koy", Object.assign({ ad: n, deger: d, ana }, kim));
        if (ad === "$yeni") return (...a) => cagir("java.yeni", { sinif: bilgi.$sinif, arg: a, ana }).then(sar);
        if (ad === "$tanit") return () => cagir("java.tanit", kim);
        return (...a) => cagir("java.cagir", Object.assign({ ad, arg: a, ana }, kim)).then(sar);
      }
    });
    return p;
  }
  function sar(v) {
    if (Array.isArray(v)) return v.map(sar);
    if (v && typeof v === "object" && v.$ !== undefined) return vekil({ nesne: { $: v.$ } }, v);
    return ham(v);
  }
  K.java = Object.assign(K.java, {
    sinif: ad => vekil({ sinif: ad }, { $sinif: ad }),
    yeni: (sinif, arg, s) => cagir("java.yeni", Object.assign({ sinif, arg: arg || [] }, s)).then(sar),
    tanit: s => cagir("java.tanit", typeof s === "string" ? { sinif: s } : { nesne: s }),
    dinleyen: (f, don) => { const ad = "d" + (++dno); javaDinleyen.set(ad, f); return { $dinle: ad, don }; },
    birak: l => cagir("java.birak", { nolar: [].concat(l).map(x => typeof x === "number" ? x : x.$) }),
    ekran: vekil({ nesne: { $ad: "ekran" } }, { $ad: "ekran" }), uygulama: vekil({ nesne: { $ad: "uygulama" } }, { $ad: "uygulama" }), web: vekil({ nesne: { $ad: "web" } }, { $ad: "web" }),
    tur: (t, v) => ({ $t: t, v })
  });

  // ------------------------------------------------------------ küçük düzeltmeler
  /* console.log(nesne) konsolda [object Object] yerine içeriğiyle görünsün */
  function yaziya(v, gorulen) {
    if (typeof v === "string") return v;
    if (v instanceof Error) return v.stack && v.stack.includes(v.message) ? v.stack : v.name + ": " + v.message;
    if (v === null || typeof v !== "object") return String(v);
    if (v instanceof Element) return "<" + v.tagName.toLowerCase() + (v.id ? " id=" + v.id : "") + ">";
    gorulen = new WeakSet();
    try { return JSON.stringify(v, (k, d) => { if (d && typeof d === "object") { if (gorulen.has(d)) return "(tekrar)"; gorulen.add(d); if (d instanceof Map) return Object.fromEntries(d); if (d instanceof Set) return Array.from(d); if (d instanceof Error) return String(d); } return typeof d === "bigint" ? d + "n" : typeof d === "function" ? "işlev " + (d.name || "") : d; }, 1); } catch (e) { return String(v); }
  }
  K.yaziya = yaziya;
  for (const d of ["log", "info", "warn", "error", "debug"]) {
    const asil = console[d].bind(console);
    console[d] = (...a) => {
      if (!a.some(x => x && typeof x === "object")) return asil(...a);
      const y = (new Error().stack || "").split("\n").slice(2).map(s => /(https:\/\/[^)\s]+):(\d+):\d+/.exec(s)).find(Boolean);
      asil(a.map(x => yaziya(x)).join(" ") + (y ? "  (" + y[1].replace(location.origin + "/", "") + ":" + y[2] + ")" : ""));
    };
  }
  /* Atölye konsolundan yazılan satır */
  window.__kabukKos = async kod => {
    let s;
    try {
      try { s = (0, eval)("(async()=>(" + kod + "\n))()"); } catch (e) { if (!(e instanceof SyntaxError)) throw e; s = (0, eval)(/\bawait\b/.test(kod) ? "(async()=>{" + kod + "\n})()" : kod); }
      s = await s;
      K.kayit.yaz("› " + (s === undefined ? "tamam" : yaziya(s)), "sonuc");
    } catch (e) { K.kayit.yaz("› " + e, "hata"); }
  };
  /* <a download href="blob:…"> WebView'da çalışmaz; İndirilenler'e biz koyarız */
  document.addEventListener("click", async e => {
    const a = e.target instanceof Element && e.target.closest("a[download]");
    if (!a || !/^(blob:|data:)/.test(a.href)) return;
    e.preventDefault();
    await kaydetIndir(a.href, a.download || "dosya");
  }, true);
  const asilTik = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute("download") && /^(blob:|data:)/.test(this.href) && !this.isConnected) { kaydetIndir(this.href, this.download || "dosya"); return; } return asilTik.call(this); };
  async function kaydetIndir(adres, ad) {
    try {
      const b = await (await fetch(adres)).blob(), t = "gecici:/" + ad.replace(/[\/\\:]/g, "_");
      await K.dosya.yaz(t, b);
      const y = await K.dosya.indirilenlere(t);
      await K.dosya.sil(t);
      K.ekran.mesaj(y + " konumuna kaydedildi");
    } catch (e) { console.error("İndirme kaydedilemedi: " + e.message); K.ekran.mesaj("Kaydedilemedi"); }
  }

  window.Kabuk = K;
  hat.postMessage(JSON.stringify({ no: 0, ad: "hazir" }));
})();
