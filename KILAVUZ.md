# Lonca Kabuğu

İçi boş bir Android uygulaması. Kendisi hiçbir şey bilmez: içine koyduğun dosyaları çalıştırır, içeriden düzenletir, bozulursa geri getirir. Bir kez kurulur; sonrasında yazdığın her şey içeriden değişir.

## Kurulum (bir kez)

1. GitHub'da yeni bir depo aç (örneğin `Kabuk`) ve bu klasörün **içindekileri** köküne yükle. Gizli `.github` klasörü de gitmeli.
2. Depoda **Settings > Secrets and variables > Actions > New repository secret**:
   - Ad `ANAHTAR_DOSYASI`, değer: `ANAHTAR_DOSYASI.txt` içindeki yazının tamamı
   - Ad `ANAHTAR_SIFRESI`, değer: `ANAHTAR_SIFRESI.txt` içindeki yazı

   Bu iki dosyayı depoya **yükleme**. Telefonda ve başka bir yerde sakla: kaybolursa yeni kabuk eskisinin üstüne kurulamaz.
3. **Actions > Kabuk derle > Run workflow**. Bitince **Releases** sayfasından APK'yı indirip kur.
4. Play Protect uyarabilir: uygulama mağazadan gelmiyor.
5. İlk iş: Atölye > Yeni proje > **Kabuk sınaması** > Çalıştır. Neyin çalıştığını telefonunda tek tek gösterir.

## Kullanım

- **Simgeye dokun:** açılış projesi doğrudan açılır. Proje yoksa boş sayfa gelir.
- **Atölye'ye geç:** ekranın sol üst köşesine 1 saniye bas. Simgeye uzun basınca çıkan "Atölye" de açar. Atölye ayrı süreçtedir, uygulaman donsa da açılır.
- **Projeler:** her fikir ayrı klasör. Birini açılış projesi yaparsın.
- **`veri/` klasörü:** hafıza, deneyim gibi büyüyen bilgileri buraya yaz. Kod eski hâline dönünce `veri/` yerinde kalır.
- **`ortak:/`:** bütün projelerin gördüğü klasör; büyük yapay zekâ modeli burada durur. Yedeğe girmez.

## Bozulursa

| Ne oldu | Kabuk ne yapar |
|---|---|
| Uygulama iki kez üst üste açılamadı | Kurtarma sayfası: son sağlam hâle dön, Atölye, yeniden aç |
| Sayfa 12 saniye cevap vermiyor | Bekle / Durdur / Atölye diye sorar |
| Yanlış dosyayı kaydettin | Dosyanın eski hâlleri (40 tane) |
| Dosya sildin | Çöp kutusu (30 gün) |
| Uygulamayı kaldırdın | Yedekler İndirilenler/Lonca/yedek içinde. Bir şey değiştiyse günde bir kez kendiliğinden alınır |

## Kod yazarken

Bütün komutlar Atölye > Kabuk > **Yardım ve komutlar** içinde, örnekleriyle. Kısaca:

```js
await Kabuk.dosya.yaz("veri/hafiza.json", { gun: 1 });
await Kabuk.izin.iste(["bildirim", "mikrofon"]);
const soz = await Kabuk.ses.dinle();
Kabuk.dinle("alarm", a => console.log(a));

// Kendini değiştirmek
await Kabuk.dosya.yaz("ana.js", yeniKod);
await Kabuk.yenile();

// Listede olmayan Android özellikleri
const S = Kabuk.java.sinif("android.os.SystemClock");
await S.elapsedRealtime();
```

### Yapay zekâ motoru takmak

Kabuğu yeniden kurmak gerekmez. `arm64-v8a` için derlenmiş `.so` dosyasını projeye ya da `ortak:/` klasörüne koy:

```js
await Kabuk.yerli.yukle("ortak:/libmotor.so");
Kabuk.dinle("yerli", o => ekranaYaz(o.veri));                 // üretirken gelen parçalar
await Kabuk.yerli.cagir("uret", JSON.stringify({ soru: "merhaba" }));
```

C++ tarafının tanımlaması gereken işlevler `YerliKopru.java` içinde yazılı.

## Ne zaman yeniden kurmak gerekir?

Yalnızca kabuğun kendisi değişirse: simge, ad, yeni bir Android izni ya da kabuktaki bir hata. Yeni kabuk eskisinin üstüne kurulur, projelerin durur.

## Bilerek olmayan izinler

SMS, arama kaydı, rehber, erişilebilirlik, bildirim okuma, üstte görünme, uygulama kurma, bütün dosyalar. Casus yazılımlar bunları kullandığı için banka uygulamaları bu izinleri taşıyan bir uygulamayı tehlikeli sayar. Lonca bu yüzden başka uygulamaların ekranını okuyup kullanamaz.

## Kullanılan kaynak

Kod düzenleyici: CodeMirror 5.65.21 (MIT, `app/src/main/assets/atolye/cm/LISANS.txt`).
