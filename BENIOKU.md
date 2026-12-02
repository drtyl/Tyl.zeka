# Lonca — telefonda yaşayan, birlikte gelişen karakterler

Lonca, bu telefonda yaşayan dokuz karakterlik bir ekip. Lonca masasına yazınca konuyu en iyi bilen cevap verir, başkasının ekleyeceği varsa o da söyler. İstersen bir karakteri seçip onunla baş başa konuşursun. Uygulama açıkken karakterler sorunlar üzerinde kendi kodlarını yazarak gelişir.

(Uygulamanın eski adı Zihin'di. Telefondaki kimliği `com.doktorbey.zihin` aynı kaldı; yeni APK eskinin üstüne kurulur, hafıza ve senin eklediklerin korunur.)

## Lonca (sürüm 8)

### Karakterler
| Karakter | Uzmanlığı |
|---|---|
| Medica | tıp ve anestezi |
| Atlas | hesap ve sayılar |
| Luna | dil ve kelimeler |
| Orion | bilgi ve kütüphane |
| Carbon | kod ve araçlar |
| Nexsus | sistemin bakımı ve sağlığı |
| Nova | merak ve keşif |
| Mira | seni tanıma ve sohbet |
| Leon | günlük işler ve hatırlatmalar |

Her karakter bir klasördür: `karakterler/<ad>/`
- `kimlik.json`: adı, uzmanlığı, kişiliği, rengi, uzmanlık sözleri. **Yalnızca sen değiştirirsin.**
- `beceriler/`: karakterin nöronları. Karakter sorun çözdükçe buraya kendi dosyasını yazar (✦). Sen de ekleyebilirsin (★, `k-` ile başlar).
- `gelisim/`: yalnızca o karakterin kullandığı düşünme yöntemleri.
- `hafiza.json`: kaç sorun çözdü, 👍/👎 geçmişi, son yaptıkları, okudukları.
- `baglantilar.json`: kiminle birlikte çalıştı. İşe yarayan yardım bağı güçlendirir, kullanılmayan bağ zamanla zayıflar.
- Önceki sürümleri çekirdekte saklanır; karakter sayfasından eski haline dönebilirsin.

Bütün karakterler ortak araçları ve sistemin düşünme yöntemlerini kullanabilir. Eski nöronlar uzmanlıklarına göre karakterlere dağıtıldı.

### Sohbet
- Üstte **Masa** ve karakterlerin yuvarlakları var. Masa herkesin olduğu grup sohbeti; bir karaktere dokununca onunla baş başa konuşursun.
- Her mesajda yazan karakterin adı ve rengi görünür.
- **Birden çok cevap:** Sayı sınırı yok. O konuda güvenilirliği en yüksek karakter önce cevap verir. Farklı bir cevabı olan, onun cevabına ekleme yapar (↳ Atlas'a). Aynı şeyi düşünen katılır. Güveni çok düşük ya da konuyla ilgisi olmayan susar. Güvenilirlik = becerinin güveni × karakterin geçmişte haklı çıkma oranı (+ uzmanlık).
- **Birebir konuşmada** önce seçtiğin karakter cevap verir. Bilmiyorsa "Bunu ben bilmiyorum; Atlas cevaplasın" der ve bilen cevaplar.
- Karakterlerin kendi aralarındaki konuşmaları (yardım isteme, birlikte çözme, kitap okuma, bıraktığı sorun) masaya düşer. Kendine verdiği küçük ödevler masayı kalabalık etmesin diye yazılmaz.
- 👍 / 👎 / ✎ hâlâ aynı; geri bildirim konuşan karakterin güvenilirliğine de işler.

### Gelişim
- En üstte tek cümlelik özet; altında üç kutu: **bekleyen sorun**, **karakter**, **yeni araç**. Deneme sayısı gösterilmez.
- **Karakterler ne üzerinde çalışıyor:** sabit yükseklikte, kendi içinde kayan alan; satırlar yerinde güncellenir, sayfa titremez. Süre sınırı yok: karakter sorunu çözene ya da sen **Bırak** diyene kadar uğraşır. 25 başarısız denemeden sonra masada yardım ister; uzmanlığı ve bağı en uygun karakter yardıma gelir.
- **Gelişim günlüğü:** küçük kayan kutu; **Tüm günlük** bütün kayıtları, çözülen sorun grafiğini, takılmaları ve karantinayı açar.
- **Ödev ver** ve **Bütün sorunlar** (bırakılanları "Yeniden" ile açabilirsin).

### Lonca sekmesi
- **Karakterler:** kartlar. Bir karaktere dokununca kimliği, becerileri (dokunup başka karaktere verebilirsin), ＋ Beceri ekle (kod), ＋ Düşünme ekle (kod), hafızası, bağlantıları, önceki sürümleri ve dosyaları aynı sayfada. **＋ Yeni karakter** ile yeni bir karakter doğurursun.
- **Dosyalar:** bütün dosyalar (karakter klasörleri, araçlar, sistem). **＋ Ortak araç ekle (kod)**: bütün karakterlerin kullanacağı araç.
- **Kütüphane:** PDF, Word (.docx), .txt, .md, .html, .csv yükle ya da metin yapıştır. Konusuna en uygun karakter okur (istersen sen seçersin), tanımları öğrenir ve masaya ne öğrendiğini yazar. "Propofol nedir" diye sorunca kitabı okuyan karakter (Medica) anlatır. Okuma ortak bir beceridir. Taranmış (resim) PDF'lerde yazı tanıma yok.
- **Harita:** kavram haritası.
- Kalıpla (kodsuz) ekleme kaldırıldı: bir şey öğretmek için sohbette ✎ kullan ya da ödev ver.

### Mesajla öğretme (sürüm 9)
Sohbette düz yazarak öğretirsin: **"günaydın çoğulu günaydınlar"**, "kalem tersi melak", "18in 2de 1i 9", "12nin 3 katı 36", "kalemin hecesi ka-lem" (ya da "X çoğulu = Y").
- Karakter örnekten **kuralı** çıkarır: hangi araç (ya da art arda iki araç, ya da kesir hesabı) bu sonucu veriyor? Bulursa hepsine uygular: "çiçek çoğulu" → çiçekler, "40ın 4te 1i" → 10. Ezber değil.
- Kurala uymayan örnek istisna olarak hatırlanır. Kural bulunamazsa ("annemin adı Ayşe") örneği hatırlar, 1–2 örnek daha ister.
- Öğrettiğin her örnek sorun listesine eklenir; sonradan bozulmaz.
- Sayı işi Atlas'a, kelime işi Luna'ya düşer.
- Selam becerisi artık yalnızca mesaj gerçekten bir selamsa cevap verir ("günaydın çoğulu" selam sayılmaz).

### Öğrenme çekirdeği: DreamCoder yöntemi (sürüm 11)
`sistem/ruya.js`. Yöntem DreamCoder'dan alındı: Ellis ve ark., MIT, 2020; github.com/ellisk42/ec, MIT lisansı. Orijinal kod Python, OCaml ve Rust ile yazıldığı için telefonda çalışmaz. Yöntem JavaScript'e birebir çevrildi, boyutu telefona göre küçültüldü.
1. **Uyanıklık:** Çözülemeyen bir sorun ve aynı kalıptaki kardeşleri girdi/çıktı örneği olur. Programlar (araçlardan kurulmuş ifade ağaçları; girdiler, sabitler ve araçlar) olasılık sırasıyla denenir. Ucuzdan pahalıya maliyet bantlarıyla aşağıdan yukarı arama yapılır; aynı sonucu veren programlardan yalnız en kısası tutulur. Bütün örneklere uyan en olası program `d<N>` becerisi olur ve karakterin klasörüne yazılır. Örneğin "4 ve 6 tuhaf → 101" için `birFazlasi(kare(topla(g1, g2)))` bulunur.
2. **Uyku, soyutlama:** Bulunan programlarda tekrar eden ortak parça (en az iki araçlık) yeni bir kavram olur: `araclar/kavram-N.js`. Programlar onunla kısalır. Ancak toplam uzunluğu kısaltıyorsa (MDL) kabul edilir.
3. **Uyku, rüya:** Kütüphaneden rastgele programlar kurulur ve rastgele girdilerde çalıştırılır. Bu rüyalar ve çözülmüş gerçek sorunlar (anılar), karakterin yönlendiricisini eğitir. Yönlendirici, sorunun özelliklerinden araç olasılıklarına giden küçük bir softmax ağıdır: `karakterler/<id>/gelisim/yonlendirici.js`. Yeni anı yoksa en çok 6 saatte bir eğitilir.
- Karakter sayfasındaki **Öğrenme çekirdeği** kutusu, arayarak bulduğu becerileri, rüya ve anı sayısını, ortak kavramları gösterir.
- Eski "genelle" yöntemi duruyor: araç açıklamasından ipucu alarak bir iki araçlık kuralları hızlı bulur. Uyanıklık daha derin, ipucu olmayan, sabit gerektiren kuralları bulur.
- Sayı okuma hatası düzeltildi: "yüzde" artık 100 sayılmıyor. "100ün yüzde 20si" → [100, 20].

### Öğretmeyi kabul etme (sürüm 12) — en önemli düzeltme
Artık bir soruyu ve cevabını AYNI mesajda, doğal biçimde yazabilirsin; soru sözü (kaçtır, nedir) içerse bile kabul edilir:
- "40'ın 10'da biri kaçtır cevap 4"  ·  "kedi nedir cevap hayvan"  ·  "başkent nedir -> Ankara"  ·  "köpek nedir hayvan"  ·  "3 kere 4 = 12"
Ne oluyor:
1. **Ezber:** Cevabı AYNEN hatırlar (`hafiza/ezber.json`). "40'ın 10'da biri kaçtır" dersen "4" der. Öğrettiğin hiçbir şey kaybolmaz.
2. **Çözülmüş sorun:** Öğrettiğin her şey sorun listesine çözülmüş olarak eklenir; "bekleyen sorun" olarak takılıp kalmaz. Aynı metinli hazır bir soru varsa senin cevabın esas alınır.
3. **Genelleştirme:** Uyarsa kuralı da çıkarır. "40'ın 10'da biri → 4" tek örnekten "60'ın 10'da biri → 6", "90'ın 10'da biri → 9" olur (kesirler: yarısı, çeyreği, N'de biri, üçte ikisi…).
Önceki sorun buydu: "kaçtır/nedir" içeren mesajlar "bu bir soru" sanılıp cevabın görmezden geliniyordu. Artık açık cevap verince (cevap / = / -> / ?) soru sözü olsa da öğretme sayılıyor.
Ayrıca: "üç artı dört" gibi matematik işlemleri yanlışlıkla öğretme sanılmıyor; "200'ün yüzde 15'i" doğru okunuyor.

### Groq öğretmen (sürüm 10)
Ayarlar → **Groq öğretmen**: anahtarını (console.groq.com'dan, `gsk_…`) gir, "Listele" ile modelleri gör (varsayılan `openai/gpt-oss-120b`), kutuyu aç.
- **Boştayken:** Karakter Groq'a "nasıl gelişebilirim?" diye sorar. Groq onun uzmanlığına göre yeni bir beceri ve 3–6 örnek yazar.
- **Takılınca:** 25 başarısız denemede, yardım istenirken sorun Groq'a da gider. Aynı sorun yarım saatte bir kez sorulur.
- **Nöron yapısı:** Altı istekte bir, sistem dosyalarından biri (şablon, beyin, lonca, okuma, anlam, yenilik, dil) iyileştirilmek üzere gönderilir. Ayarlardan kapatılabilir.
- **Sürüm 11:** Groq'un örneklerini **Groq'un kendi becerisi** cevaplamalı. Başka bir beceri cevaplarsa öneri sayılmaz; neden sayılmadığı Groq'a yazılır. 👎 ya da ✎ alan Groq becerisi o dersin bütün dosyaları ve örnekleriyle **hemen geri çekilir**. **Medica Groq'tan öğrenmez:** tıp bilgisi ve ilaç dozu Groq'tan alınmaz.
- **Sınav kapısı:** Groq'un yazdığı her şey sınavdan geçer. Hiçbir çözülmüş sorunu bozmamalı ve bütün örneklerini doğru cevaplamalı. Yapı değişikliği ayrıca ya yeni bir sorun çözmeli ya da dosyayı belirgin şekilde kısaltmalı.
- **Reddedilen öneri:** Neden reddedildiği Groq'a bir kez geri yazılır, düzeltmesi istenir. Sonraki istekte de hatırlatılır.
- **Kabul edilen öneri:** `g-` ile başlayan dosya olur (◆). Karakter becerisiyse `karakterler/<ad>/beceriler/`, ortak araçsa `araclar/` içine yazılır. Örnekleri sorun listesine "Groq'un örneği" olarak girer. Masada duyurulur ("Groq'tan yeni bir şey öğrendim…"). İnternet olmadan da çalışır.
- **Groq'un dokunamadığı yerler:** Çekirdek, sınav soruları, karakter kimlikleri, senin `k-` dosyaların, Hakem'in ağırlıkları. Ağ, zamanlayıcı ve `eval` kullanan kod reddedilir.
- **Anahtar:** Yalnızca bu telefonda (`cekirdek/groq.json`) durur. Yedeğe, koda ve depoya girmez. Groq'a sohbet geçmişin ve Sen sayfan gitmez; yalnızca karakterin dosyaları, araç listesi ve sorunlar gider. Ödev ve geri bildirimlerine hasta bilgisi yazma, çünkü sorunlar Groq'a gidebilir.
- **Sınırlar:** Dakikada ve günde en çok kaç istek atılacağını ayarlarsın (varsayılan dakikada 2, günde 300). Groq'un ücretsiz sınırı dolarsa bekler.
- Karakter sayfasındaki **◆ Groq'tan öğren** düğmesi o karaktere hemen bir şey öğretir.

### Takılan sorunlar ve doğru karakter (sürüm 10)
- Sahibi ve yardımcısı 25'er denemede ilerleyemezse sorun **kenara** alınır (bırakılmaz). Karakter başka sorunlara geçer. Yeni bir şey öğrenilince ve en az 10 dakika geçince kenardaki sorun yeniden denenir. Başka iş yoksa yarım saat sonra yine verilir.
- Uzmanlık sözü bulunmayan sorun içeriğine göre dağıtılır: sayı → Atlas, kelime işi → Luna, kod → Carbon, tıp → Medica, hatırlatma → Leon, gerisi → Mira.
- Bir sorun üzerinde çalışırken merak kullanılmaz; "carp 35 61" gibi kendine ödevler yalnızca boştayken üretilir.

### Sen
Adın, ilgi alanların, sevdiklerin, beğendiklerin ve kendin hakkında yazdıkların düzenlenebilir. Sık kullandığın kelimeler kendiliğinden öğrenilir; istemediğini gizleyebilirsin.

### Renkler ve logo
Koyu kahverengi ve siyah tonları, bakır vurgu. Logo: dokuz renkli karakter noktasıyla çevrili bakır bir "L" (`tasarim/lonca-logo.svg`; Android ikonları ondan üretildi).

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

### Uygulamanın içinden kodla ekleme
- **Beceri / düşünme:** Lonca → bir karakter → ＋ Beceri ekle ya da ＋ Düşünme ekle. Dosya `karakterler/<ad>/beceriler/k-….js` ya da `gelisim/k-….js` olur.
- **Ortak araç:** Lonca → Dosyalar → ＋ Ortak araç ekle → `araclar/k-….js`.
- **Dene:** Kod yapay çalıştırma alanında ve sınavda denenir: örneğine ne cevap verdi, bozduğu sorunlar, sözdizimi hatası ya da sonsuz döngü.
- **Ekle:** `k-` dosyalarını karakterler silmez. Örneğin sorun olur, davranış korunur. Dosyaya dokunup silebilirsin.

### Metin okuma (Kütüphane ya da sohbette 📚)
- Metni yapıştır ya da .txt dosyası seç. Zihin okurken şunları yapar:
  - Tanım cümlelerinden kavram öğrenir: "X, ...dır.", "X: ...", "... X denir.", "MAC (minimum alveoler konsantrasyon)".
  - Sık geçen terimleri ve özeti çıkarır.
- Sonra şunları sorabilirsin:
  - "MAC nedir"
  - "malign hipertermide erken bulgular neler?" → metindeki en uygun cümleyi kaynağıyla gösterir. Nadir geçen sözlere daha çok önem verir.
  - "metni özetle", "bilmediğin terimler neler", "sevofluran neyle ilgili"
- **Lonca → Kütüphane:** okunan kitaplar, kimin okuduğu, özetleri, silme.
- **Lonca → Harita:** öğrendiği kavramlar ve aralarındaki bağlar. Kendi yerleşim hesabıyla çizilir, kütüphane kullanılmaz.
- **Sınırı:** Metni insan gibi anlamaz. Cümleleri ve kalıpları kullanır, cevap cümlesini kendisi üretmez. PDF ve Word'ü okur (pdf.js ve JSZip uygulamanın içinde, internet gerekmez); taranmış PDF'leri okuyamaz.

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

### Senin ödevlerin (Gelişim → Ödev ver)
- Her satıra bir soru yazarsın: `mesaj → cevap` (ya da `mesaj => cevap`). Hepsi tek seferde sınava girer.
- Çözemediği ödevler için evrim yeni nöron ve araç yazmaya çalışır. Aynı türden 2–3 örnek verirsen ezber yerine kuralı bulur.
- Zaten çözdüğü ödev de sınavda kalır; ileride yaptığı bir değişiklik o cevabı bozamaz.
- Senin ödevlerin otomatik silinmez. Sınav listesindeki ✕ ile (iki kez basarak) bir soruyu çıkarabilirsin; başlangıç (temel) soruları çıkarılamaz.

### Kendine ödev
- Zihin kendine alıştırma sorusu ekleyebilir. Ödevleri araçların açıklamalarındaki örneklerden ve metinlerden üretir; bu yetenek Öncü eklentisiyle gelir.
- Çekirdek yalnızca zihnin **şu an çözemediği** soruları kabul eder. Böylece kolay soru ekleyip sınavı şişiremez.
- Aynı anda en çok 30 açık ödev olabilir. Ödevler senin sorularını asla silmez.

### Aynı anda çalışan işçiler ve bekçi (Gelişim → Karakterler ne üzerinde çalışıyor)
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

Zip'in içindekileri deponun **köküne** yükle:
`www/`, `tohum/`, `araclar/`, `android-ikon/`, `tasarim/`, `test/`, `.github/`, `package.json`, `capacitor.config.json`, `.gitignore`, `BENIOKU.md`

> **Lonca'ya geçerken önemli:** Depodaki eski `tohum/` ve `www/` klasörlerini önce **sil**, sonra yenilerini yükle. Eski `tohum/noronlar/cevap/` içindeki dosyalar karakter klasörlerine taşındı; eskiler depoda kalırsa derleme onları da pakete koyar ve beceriler iki kez görünür. Telefondaki hafızan bundan etkilenmez; uygulamanın içindeki dosyalar ayrı yerde durur.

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
- Bitince depo ana sayfasında **Releases → Lonca N → Lonca-N.apk** dosyasına dokun ve indir.
- İndirilen dosyayı aç → "bilinmeyen kaynaklardan yükleme" iznini ver → **Yükle**. Xiaomi bir güvenlik taraması gösterebilir; devam et.
- **Güncelleme:** yeni dosyaları gönder → yeni Release çıkar → yeni APK'yı kur. Eskisinin üzerine kurulur, zihin korunur.
- Elle başlatmak için: Actions → APK derle → **Run workflow**.

### 4) Tarayıcıda deneme (isteğe bağlı)

Settings → Pages → klasör olarak `/www` seçilemediği için, `www/` içindekileri ayrı bir depoya koyup Pages'i açabilirsin.
Tarayıcı sürümünde zihin Chrome'un deposunda durur, otomatik yedek yoktur. Asıl kullanım APK içindir.

---

## Denemeler (bilgisayarda yapıldı)

**Öğrenme çekirdeği (`node test/ogrenme-cekirdegi-denemesi.js`):** Araç açıklamalarında ipucu olmayan 8 ödevin hepsi çözüldü (10 tanesi aramayla). "5 ve 5 tuhaf" → 101 genellendi. Uykuda `kavram-1 = kare(topla(x1, x2))` çıkarıldı, üç beceri onunla kısaldı. Üç karakterin yönlendiricisi rüyayla eğitildi. Sınav bozulmadı.

**Groq (`node test/groq-denemesi.js`, sahte sunucu):** Öğretme, sorun çözme ve yapı sadeleştirme kabul edildi. Yasak kod, bozan kod ve JSON olmayan cevap reddedildi. 👎 sonrası beceri ve örnekleri geri çekildi.

**Lonca çekirdeği (`node test/lonca-cekirdek-denemesi.js`), 4 kez üst üste geçti:**
- "12 kere 7" → Atlas; "kimsiniz" → Lonca tanıtımı; Mira'ya hesap sorunca Atlas'a yönlendirdi; birebir selamı seçilen karakter verdi.
- Çoklu cevap: ilk cevap Atlas'tan; Medica farklı cevabıyla ekledi; Luna aynı cevaba katıldı; güveni düşük Nova sustu.
- Luna "ters yaz" ödevini çözdü, dosyası `karakterler/luna/beceriler/` içine yazıldı, "defter" → "retfed" genelledi.
- Yeni karakter 4 dosyayla doğdu; karakter kendi kimliğini değiştiremedi; bırakılan sorun sayıldı.

**Lonca arayüzü (`node test/lonca-arayuz-denemesi.js <klasör>`, telefon boyutu):** kanallar, birebir konuşma ve yönlendirme, 👍, ödev, Gelişim (10 saniyede iş kutusunda hiç satır silinip yeniden çizilmedi, sayfa yüksekliği sabit kaldı), Bırak, Tüm günlük, karakter sayfası, beceri ekleme, yeni karakter, Dosyalar, Türkçe PDF ve Word okuma (Medica PDF'den "Propofol", "Sevofluran", "Minimum alveoler konsantrasyon" tanımlarını öğrendi), Harita, Sen, Ayarlar, yeniden açılış. Yatay taşma ve sayfa hatası yok.

**Eski sürümden yükseltme:** Zihin (tohum 6) üzerine Lonca açıldı: e1–e6 ve tohum nöronları karakter klasörlerine taşındı, senin `k-` nöronun yerinde kaldı ve çalıştı, adın ve sevdiğin renk hatırlandı, sınavdaki "Ben Zihin" → "Biz Lonca'yız" oldu, sohbet geçmişi masada göründü.

(`test/telefon-denemesi.js`, `metin-denemesi.js`, `ozellik-denemesi.js` eski Zihin ekranları içindi; artık geçerli değiller, silebilirsin.)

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

**Telefon boyutunda tarayıcı (eski Zihin ekranlarıyla):**

- Sohbet, öğretme ve 👍 çalıştı.
- 20 saniyede 7 kendi nöronu yazdı; sınav 26/26 oldu.
- Kapatıp açınca konuşma ve zihin korundu.
- `beyin.js` bozuldu → güvenli açılış önceki sürüme döndü → zihin konuşmaya devam etti.
- Yedek indirildi. Sayfa hatası yok.

## Dürüst sınırlar

- **APK derlemesini burada deneyemedim:** bu ortamın internet erişimi kapalı. İş akışı Capacitor 6'nın standart adımlarını kullanıyor. İlk derleme hata verirse Actions'taki kırmızı adımın ekran görüntüsünü gönder, düzeltirim. Android'e özgü kısımlar (Belgeler'e yedek, paylaşma) da telefonda ilk kez denenecek.
- **Karakterler gerçek bir dil modeli değil.** Kişilikleri kimliklerinde yazılı; cevapları becerilerinden gelir, kişiliğe göre üslup değiştirmezler (henüz).
- **Profil resmi yok** (ileride).
- **Lonca sınırlı bir dil anlayışına sahip.** Şunlarla çalışıyor:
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
