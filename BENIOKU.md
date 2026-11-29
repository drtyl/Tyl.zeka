# Zihin — telefonda yaşayan, kendi kendine gelişen yapay zeka

Zihin'e mesaj yazarsın, o cevap verir. Bilmediğini sorar. Cevaplarını 👍 / 👎 / ✎ ile değerlendirirsin.
Uygulama açıkken arka planda kendi kodunu yazarak gelişir. Sen yalnızca izlersin.

## Yapı: değişmez çekirdek + kendini değiştiren zihin

| Parça | Nerede | Kim değiştirir |
|---|---|---|
| **Çekirdek (gövde)**: ekranlar, sınav kapısı, yedek, güvenli açılış, sürümler | `www/` (uygulamanın kendi dosyaları) | Biz (GitHub'dan yeni sürüm) |
| **Zihin**: dil, nöron şablonu, beyin, glia, nöronlar, araçlar, hafıza, seni tanıması, sınav | Telefonda, uygulamanın içinde gerçek dosyalar | Zihin kendisi |

Zihin dosyaları ilk açılışta `tohum/` klasöründeki başlangıç halinden doğar. Sonra uygulamanın içinde büyür; GitHub'a bağlanmak gerekmez.
**Zihin** sekmesinden bütün dosyalarını görebilirsin. ✦ işareti, dosyayı zihnin kendisinin yazdığını gösterir.

### Zihnin dosyaları

- `sistem/dil.js`: Türkçe bilgisi (kök bulma, sayıları okuma: "yirmi üç" → 23)
- `sistem/sablon.js`: **nöron şablonu**. Bir nöronun yapısını tanımlar: tetik, girdi, araç zinciri, güven, itibar.
- `sistem/beyin.js`: algı nöronlarını çalıştırır, cevap nöronlarını yarıştırır, en emin olanı konuşturur, geri bildirimden öğrenir.
- `sistem/glia.js`: **kendini geliştiren destek hücreleri**. Her adımda bir değişiklik önerir.
- `noronlar/algi/`: mesajı algılayan nöronlar. Kelimeleri, kökleri, sayıları, soru olup olmadığını, duyguyu bulur ve seni tanır.
- `noronlar/cevap/`: cevap nöronları. Başlangıçta 14 tane var: selam, veda, hal hatır, teşekkür, hesap, ad, "X nedir" sor-öğren, not al, sevdiklerin, saat/tarih, kendini anlatma, seni tanıma, halini fark etme, benzetme. Zihnin kendi yazdıkları da buraya `e1.js, e2.js…` diye eklenir.
- `araclar/`: nöronların kullandığı 132 küçük fonksiyon. 114'ü kodlama bilgisi, 18'i Türkçe aracı (hecele, çoğul yap, sayıyı yazıyla yaz…). Zihnin keşfettikleri `kesif*.js` olarak eklenir.
- `hafiza/`: öğrettiğin cevaplar, kavramlar, notlar, nöronların itibarı
- `kisi/kullanici.json`: seni nasıl tanıdığı (**Sen** sekmesi)
- `sinav/sorular.json`: neyi öğrenmeye çalıştığı (**Gelişim** sekmesi)
- `sohbet/`: konuşma kayıtları

### Kendini nasıl geliştiriyor

Glia her adımda bir değişiklik önerir:

1. **Nöron yazma (genelleme):** Çözemediği bir sınav sorusu için kural arar. Örneğin "kalem kelimesini hecele" → "ka-lem" sorusunda "kelime" ve "hecele" sözleri geçince ilk kelimeyi heceleyen bir nöron yazar. Önce en basit açıklamayı dener: sözcüğü aynen kullanmak, sonra tek araç, sonra iki araç arka arkaya. Basit kural genellenir, karmaşık olan ezberler.
2. **Nöron değiştirme:** kendi yazdığı bir nöronun tetiğini sadeleştirir ya da girdisini değiştirir.
3. **Budama:** gereksiz nöronu ya da aracı siler.
4. **Yapı ve sistem değiştirme:** `sablon.js`, `beyin.js`, `dil.js` ve `benzetme.js` içindeki `/*ayar*/` işaretli değerleri değiştirir. Örnekler: "anlamadım" deme eşiği, tetik oranı, kök eşleştirme.
5. **Araç keşfi:** iki aracı birleştirip yeni bir araç yapar.
6. **Glia kendini ayarlar:** hangi yöntem daha çok işe yaradıysa onu daha sık dener (`glia.js` içindeki ORANLAR).

**Sınav kapısı:** Bir değişiklik ancak hiçbir sınav sorusunu bozmuyor ve en az bir soruyu daha çözüyorsa zihne eklenir. Sadeleştirme ve keşif için "bozmuyor" koşulu yeterlidir.
Kapı çekirdektedir, zihin onu değiştiremez. Zihin sınav sorularını, hafızayı ve çekirdeği de değiştiremez; yalnızca kendi kod dosyalarını değiştirebilir.

**Sınav soruları nereden gelir:**

- **Başlangıç soruları:** 18 temel soru ve 6 hedef soru. Hedef sorular, ilk dakikada kendi yazacağı nöronlarla çözülür.
- **👍:** "Bu mesaja bu cevap verilmeli" sorusu olur.
- **👎:** "Bu cevabı bir daha verme" sorusu olur.
- **✎ (doğrusunu öğretmek):** Öğrettiğin cevap hemen hafızaya girer, yani bir dahaki sefere o cevabı verir. Ayrıca bir **genelleme sorusu** olur. Bu soruda ezber gizlenir, çözmek için kural bulması gerekir. Örneğin "kitap kelimesinin son harfi → p" öğretilince, zihin "son harfi verir" nöronunu yazar ve artık "araba kelimesinin son harfi → a" der.

### Bilinçli deneme

Glia rastgele denemez:

- **Önce bilgiye bakar.** Mesajdaki sözler bir aracın açıklamasında geçiyorsa önce o aracı dener. Örneğin "kaç heceli" sözü `heceSay` aracının açıklamasında geçer.
- **Bütün olası açıklamaları toplayıp puanlar:**
  - Açıklamayla uyum
  - Başka örneklere de uyması
  - Basitlik (zincir kısa mı)
  - Ezber olmaması
- **Neden o kuralı seçtiğini günlüğe yazar.** Örnek: *Neden: "kaç, heceli" sözü heceSay aracının açıklamasında geçiyor; 8 olası açıklama arasından seçti.*
- **Ayar değiştirirken yönü bilir.** Çözemediği sorularda çok "anlamadım" diyorsa eşiği düşürür, yanlış cevap veriyorsa yükseltir.
- **Çözecek soru yoksa bekler.** Boşuna deneme yapmaz; "yeni bir şey öğretmeni bekliyorum" der. Pili de korur.
- **Takılan denemeler atılır.** Sonsuz döngüye giren denemeler zihne eklenmez, günlüğe de yazılmaz; yalnızca sayılır. Araçlara çok büyük sayı ya da uzun metin girmez; bu da takılmaları önler.

### Uygulamanın içinden özellik ekleme (Zihin → ＋ Özellik ekle)

- **Kalıpla (kodsuz):** "Mesajda şu sözler geçince" → "şu cevabı versin" (`{ad}` adınla değişir) ya da "şu aracı şuna uygulasın".
- **Kodla:** Nöron ya da araç kodunu yazarsın; şablonu hazır gelir.
- **Dene:** Kod yapay çalıştırma alanında ve sınavda denenir. Sonuçta şunlar görünür:
  - Örneğine ne cevap verdi.
  - Bozduğu sınav soruları.
  - Sözdizimi hatası ya da sonsuz döngü.
- **Ekle:** Dosya zihnin içinde `k-…` adıyla durur (★). Zihin senin dosyalarını silmez. Örneğin sınav sorusu olur, böylece zihin bu davranışı korur.
- **Eklediklerin:** Gör, koda dök (düzenle) ya da sil.


### Metin okuma (sohbette 📄)
- Metni yapıştır ya da .txt dosyası seç. Zihin okurken şunları yapar:
  - Tanım cümlelerinden kavram öğrenir: "X, ...dır.", "X: ...", "... X denir.", "MAC (minimum alveoler konsantrasyon)".
  - Sık geçen terimleri ve özeti çıkarır.
- Sonra şunları sorabilirsin:
  - "MAC nedir"
  - "malign hipertermide erken bulgular neler?" → metindeki en uygun cümleyi kaynağıyla gösterir. Nadir geçen sözlere daha çok önem verir.
  - "metni özetle", "bilmediğin terimler neler", "sevofluran neyle ilgili"
- **Zihin → Metinler:** okuduğu metinler, özetleri, silme.
- **Zihin → Harita:** öğrendiği kavramlar ve aralarındaki bağlar. Kendi yerleşim hesabıyla çizilir, kütüphane kullanılmaz.
- **Sınırı:** Metni insan gibi anlamaz. Cümleleri ve kalıpları kullanır, cevap cümlesini kendisi üretmez. PDF okumaz; metni kopyalayıp yapıştırman gerekir.

### Bağlam
- "MAC nedir" dedikten sonra "o yaşla nasıl değişir?" diye sorabilirsin. "o / bu / onun / bunu" sözlerini son konuşulan konuyla değiştirir.

### Hatırlatıcı
- Şöyle yazabilirsin:
  - "yarın 8'de nöbeti hatırlat"
  - "20 dakika sonra ilacı hatırlat"
  - "saat 14:30'da toplantıyı hatırlat"
  - "cuma akşam annemi aramayı hatırlat"
- Android uygulamasında telefona gerçek bildirim kurulur; uygulama kapalıyken de gelir. İlk seferde bildirim izni istenir.
- "hatırlatmalarım" diye sorabilirsin. **Ayarlar → Hatırlatmalar** bölümünden iptal edebilirsin.
- Telefon pil tasarrufundayken bildirim birkaç dakika gecikebilir.

### Sesli konuşma
- **Sohbette 🎤:** Telefonun ses tanıması seni dinler ve yazıya çevirir.
- **Ayarlar → Ses:** cevapları sesli okur (telefonun Türkçe sesiyle).

### Senin ödevlerin (Gelişim → 📝 Ödev ver)
- Her satıra bir soru yazarsın: `mesaj → cevap` (ya da `mesaj => cevap`). Hepsi tek seferde sınava girer.
- Çözemediği ödevler için evrim yeni nöron ve araç yazmaya çalışır. Aynı türden 2–3 örnek verirsen ezber yerine kuralı bulur.
- Zaten çözdüğü ödev de sınavda kalır; ileride yaptığı bir değişiklik o cevabı bozamaz.
- Senin ödevlerin otomatik silinmez. Sınav listesindeki ✕ ile (iki kez basarak) bir soruyu çıkarabilirsin; başlangıç (temel) soruları çıkarılamaz.

### Kendine ödev
- Zihin kendine alıştırma sorusu ekleyebilir. Ödevleri araçların açıklamalarındaki örneklerden ve metinlerden üretir; bu yetenek Öncü eklentisiyle gelir.
- Çekirdek yalnızca zihnin **şu an çözemediği** soruları kabul eder. Böylece kolay soru ekleyip sınavı şişiremez.
- Aynı anda en çok 30 açık ödev olabilir. Ödevler senin sorularını asla silmez.

### Aynı anda çalışan işçiler ve bekçi (Gelişim → Süren işler)
- **Konuşma işçisi** gerçek zihindir: seninle konuşur, önerileri kabul eder, hiç uzun iş yapmaz. Bu yüzden zihin ne kadar çalışırsa çalışsın cevabı gecikmez.
- **Çalışma işçileri** (Ayarlar → Çalışma gücü: düşük 1, orta 2, yüksek çekirdek sayısı kadar, en çok 4) zihnin kopyasıyla aynı anda, süre sınırı olmadan öneri üretip sınar.
- Her öneri yine tek kapıdan geçer. Öneri sınanırken zihin değiştiyse (başka işçi, senin eklediğin bir şey) öneri zihnin yeni haliyle yeniden sınanır. İki işçi aynı adla (e12 gibi) dosya önerirse sonraki yeni numara alır.
- **Nabız ve bekçi:** Her işçi çalışırken "şuradayım" diye nabız gönderir. 20 sn nabız gelmezse bekçi **yardım ister**: yerine yardımcı işçi açılır, iş sürer, takılana 30 sn ek süre verilir. Kendine gelirse devam eder. Gelmezse **sonlandırılır**. Aynı araç ya da yöntem iki ayrı takılmaya sebep olursa **karantinaya** alınır, yani bir daha kullanılmaz. Karantinadan çıkarmak için Gelişim → Takılan ve kurtarılan işler → ✕.
- Çok yavaş çalışan araçlar (4 kez 150 ms'yi geçen) da kendiliğinden karantinaya alınır.

### Merak (yenilik)
- Zihin, hiç kullanmadığı becerilerine (araçlarına) merak eder. Bir soru icat eder, cevabını aracıyla hesaplar ve kendine ödev verir. Ödevi çözen nöronu evrim yazar.
- Hiç denenmemiş beceri en çok ödülü alır, aynı şeyi tekrar tekrar denemez. Sınav soruları bitince de çalışır, yani zihin boş durmaz.
- Arada bir sana sık yazdığın ama anlamını bilmediği bir sözü sorar.
- Sohbette: `neler keşfettin`.

### Anlam katmanı
- Sözlerin anlamını kullanımdan öğrenir: hep aynı cevapla ya da aynı cümlelerde geçen sözler yakındır. "günaydın" ≈ "sabah" bağını kendisi bulur.
- Hiçbir nöron bilmediğinde, anlamca en yakın öğrendiği mesajın cevabını verir (güveni düşüktür).
- Evrimde bir becerisini anlamca yakın söyleyişlere taşır (sınav kapısından geçerse).
- Sohbette: `kalem kelimesine yakın sözler`, `naber ile nasılsın benzer mi`, `anlam haritan`.

### Yönetim kurulu (öğrenen dört nöron)
- **Hakem:** Birden çok nöron cevap verirse kimin konuşacağını seçer. Sınavdaki doğru/yanlışlardan ve 👍 👎 ✎'den öğrenir. Yetkisi başta sıfırdır; seçimi eski kuraldan daha çok doğru bulursa yetkisi %10 artar. Ağırlıkları `sistem/kurul-agirlik.js` dosyasındadır ve o dosya da ancak sınav kapısından geçerek değişir.
- **Bekçi:** Sık 👎 alan, çok geniş tetikli nöronları bulur. Tetiğini daraltmayı ya da silmeyi önerir. Önerisi kabul edildikçe neye "kötü" diyeceğini öğrenir. Sınav sorusu silemez.
- **Mühendis:** Hangi gelişim yönteminin hangi durumda işe yaradığını öğrenir ve sıradaki işi seçer. Daha önce reddedilmiş önerinin aynısını yeniden sınamaz.
- **Mimar:** Keşif oranını ve öğrenme hızını ilerlemeye göre ayarlar. Hakem gelişmezse ona yeni bir duyu (girdi) ekletir.
- Sohbette: `yönetim kurulun`, `hakem raporu`, `bekçi raporu`, `mühendis raporu`, `neden ilerleyemiyorsun`, `mimar raporu`.


- **Sürümler:** Yapı ya da sistem değişikliğinden önce ve her 10 kabulde bir kodunun kopyası saklanır. Doğum sürümüyle birlikte son 12 sürüm durur. **Zihin → Sürümler** ekranından istediğine dönebilirsin.
- **Güvenli açılış:** Zihin açılamazsa ya da açılış yarıda kalırsa çekirdek kendiliğinden son sağlam sürüme döner. O da olmazsa hafızayı koruyarak başlangıç koduna döner. Bu durum denendi: `beyin.js` bilerek bozuldu, uygulama kendiliğinden önceki sürüme döndü ve konuşmaya devam etti.
- **Takılma:** Bir deneme sonsuz döngüye girerse işçi kapatılır, zihin dosyalarından yeniden kurulur ve deneme zihne eklenmez.
- **Yapı değişikliğinden sonra sağlık sınaması:** geçemezse değişiklik geri alınır.

### Yedek

- **Android uygulamasında:** Zihin, uygulama açıkken 30 dakikada bir ve uygulama arka plana geçince telefonun **Belgeler/Zihin** klasörüne kendiliğinden yedek yazar. Haftada bir de tarihli kopya bırakır.
- **Ayarlar → Yedek al / paylaş:** Yedeği Drive'a, WhatsApp'a ya da e-postaya gönderebilirsin.
- **Ayarlar → Yedekten yükle:** yedek dosyasını seçince zihin geri gelir.
- **Uygulama silinip yeniden kurulursa** zihin önce Belgeler'deki yedeği bulmaya çalışır. Android sürümüne göre buna izin verilmeyebilir. O durumda "Yedekten yükle" ile dosyayı seçersin.

---

## Telefondan kurulum

### 1) Dosyaları GitHub'a yükle

Yeni, boş bir depo aç, örneğin `zihin`. Zip'in içindekileri deponun **köküne** yükle:
`www/`, `tohum/`, `araclar/`, `android-ikon/`, `test/`, `.github/`, `package.json`, `capacitor.config.json`, `.gitignore`, `BENIOKU.md`

- **Spck Editor ile (önerilen):** Zip'i içe aktar (Import ZIP), sonra Git ile depoya gönder (commit + push).
- **GitHub sitesinden:**
  - Add file → Upload files ile dosyaları klasör klasör yükle.
  - `.github/workflows/apk.yml` dosyası gizli bir klasörde. Onu yüklemek yerine şöyle oluşturmak daha kolay: Add file → **Create new file** → ad kısmına `.github/workflows/apk.yml` yaz → zip'teki içeriği yapıştır → Commit.

### 2) İmza anahtarı (bir kez, çok önemli)

Bu anahtar, her yeni APK'nın eskisinin **üzerine** kurulmasını sağlar. Böylece güncellemede zihin silinmez.

1. Depo → **Settings → Secrets and variables → Actions → New repository secret**
2. Ad: `ANAHTAR_DOSYASI`, değer: `ANAHTAR_DOSYASI.txt` dosyasının içindeki uzun yazının tamamı.
3. Bir tane daha ekle. Ad: `ANAHTAR_SIFRESI`, değer: `ANAHTAR_SIFRESI.txt` dosyasının içindeki yazı.

Bu iki dosyayı **depoya yükleme**, kimseyle paylaşma ve kaybetme. Telefonda bir yere sakla. Anahtar kaybolursa yeni anahtarla derlenen uygulama eskisinin üzerine kurulamaz. O zaman önce yedek alıp uygulamayı silmen, sonra yedekten yüklemen gerekir.

### 3) APK'yı al

- Dosyaları gönderdiğinde (push) GitHub kendiliğinden derlemeye başlar. **Actions** sekmesinde "APK derle" işi 5–10 dakika sürer.
- Bitince depo ana sayfasında **Releases → Zihin N → Zihin-N.apk** dosyasına dokun ve indir.
- İndirilen dosyayı aç → "bilinmeyen kaynaklardan yükleme" iznini ver → **Yükle**. Xiaomi bir güvenlik taraması gösterebilir; devam et.
- **Güncelleme:** yeni dosyaları gönder → yeni Release çıkar → yeni APK'yı kur. Eskisinin üzerine kurulur, zihin korunur.
- Elle başlatmak için: Actions → APK derle → **Run workflow**.

### 4) Tarayıcıda deneme (isteğe bağlı)

Settings → Pages → klasör olarak `/www` seçilemediği için, `www/` içindekileri ayrı bir depoya koyup Pages'i açabilirsin.
Tarayıcı sürümünde zihin Chrome'un deposunda durur, otomatik yedek yoktur. Asıl kullanım APK içindir.

---

## Denemeler (bilgisayarda yapıldı)

**Paralel çalışma (tarayıcı, telefon boyutu, 2 işçi):** Yeni zihin 60 saniyede sınavı 27/27'den 106/106'ya çıkardı (merak ödevleri dahil). İşçiler çalışırken sohbet cevabı 5–16 ms'de geldi. Sonsuz döngülü bir araç eklendiğinde bekçi önce yardım istedi, sonra işçileri sonlandırdı, ikinci takılmada aracı karantinaya aldı. Sohbet bu sırada hiç takılmadı. Eski sürümden yükseltmede yeni dosyalar eklendi, senin k- dosyan ve hafıza korundu.

**Node (`node test/zihin-deneme.js 300`):**

- Doğuşta 18 nöron ve 132 araç vardı; sınav 18/24.
- Konuşma testi:
  - selam, ad hatırlama
  - "12 ile 7'yi topla", "yirmi üç artı on dokuz", "250'nin yüzde 20'si"
  - "entübasyon nedir" → bilmiyorum, anlatır mısın → öğrendi → sonra doğru anlattı
  - not alma, sevdiklerin, "beni tanıyor musun" (ad, mesaj sayısı, yazdığı saat, sık kelimeler)
- Öğretme: "Ali nasılsın" → "İyiyim Ali, sen nasılsın?", "masa kelimesini büyük harfle yaz" → "MASA", "kitap kelimesinin son harfi" → "p".
- Kendi kendine gelişme: 300 adımda (≈2 sn) 9 nöron yazdı ve sınav 28/28 oldu. Dört ayrı denemede de sonuç 28/28.
- Kendi yazdığı nöronlar yeni örnekleri doğru cevapladı:
  - "defter kelimesini hecele" → def-ter
  - "kalem kelimesinin çoğulu" → kalemler
  - "48 sayısını yazıyla yaz" → kırk sekiz
  - "İstanbul kaç harfli" → 8
  - "29 asal mı" → asal
  - "kalem kelimesini tersten yaz" → melak
  - "elma kelimesini büyük harfle yaz" → ELMA
  - "araba kelimesinin son harfi" → a
  - "Mehmet nasılsın" → İyiyim Mehmet, sen nasılsın?

**Telefon boyutunda tarayıcı (`test/telefon-denemesi.js`):**

- Sohbet, öğretme ve 👍 çalıştı.
- 20 saniyede 7 kendi nöronu yazdı; sınav 26/26 oldu.
- Kapatıp açınca konuşma ve zihin korundu.
- `beyin.js` bozuldu → güvenli açılış önceki sürüme döndü → zihin konuşmaya devam etti.
- Yedek indirildi. Sayfa hatası yok.

## Dürüst sınırlar

- **APK derlemesini burada deneyemedim:** bu ortamın internet erişimi kapalı. İş akışı Capacitor 6'nın standart adımlarını kullanıyor. İlk derleme hata verirse Actions'taki kırmızı adımın ekran görüntüsünü gönder, düzeltirim. Android'e özgü kısımlar (Belgeler'e yedek, paylaşma) da telefonda ilk kez denenecek.
- **Zihin sınırlı bir dil anlayışına sahip.** Şunlarla çalışıyor:
  - kalıplar
  - öğrettiklerin
  - mesajdaki sözleri araçlarla işleyen kurallar

  Serbest sohbet etmez. Her ✎ ile biraz daha büyür.
- **Kendi yazdığı kurallar bazen fazla genelleyebilir.** Örneğin "nasıl" geçen her mesaja aynı kalıpla cevap verebilir. 👎 verirsen bu bir sınav sorusu olur. Zihin o nöronu düzeltmeye ya da budamaya çalışır.
- **Yapı ve sistem değişiklikleri seyrek kabul edilir.** Kapı yalnızca ölçülebilir iyileşmeye izin veriyor. Bütün sorular çözülmüşse değiştirecek bir sebebi kalmaz; yeni şeyler öğrettikçe yeniden dener.
- **Telefon uygulama kapalıyken ya da ekran kilitliyken gelişme durur**, açınca devam eder.
- **Ses:** sesli okuma tarayıcıda çalışıyor. Android uygulamasının içinde cihaza göre çalışmayabilir. Yazarken klavyenin mikrofonuyla konuşabilirsin.

## Geliştirme notu

- Zihnin başlangıç hali `tohum/` klasöründe durur.
- Değiştirirsen `node araclar/tohum-paketle.js` ile `www/tohum.js`'yi yeniden üret. GitHub'daki derleme bunu kendisi de yapar.
- `TOHUM_SURUM` artınca:
  - Eksik başlangıç dosyaları eklenir.
  - `sistem/` dosyaları yenilenir; zihnin kendi bulduğu `/*ayar*/` değerleri yeni dosyaya taşınır.
  - Yenilemeden önce sürüm alınır.
- Telefondaki mevcut zihin silinmez. Yeni sürümde eklenen başlangıç dosyaları, `cekirdek.js` içindeki `TOHUM_SURUM` artırılınca eksik olanlar olarak eklenir.
