# TYL Fırça — tyl karar sistemiyle öğrenen resim uygulaması

İsteğinizi yazarsınız; yapay zekâ resmi **piksel fırçasıyla, darbe darbe** çizer. Her darbeyi **tyl** seçer,
**Groq** hem planlar hem kontrol eder, tyl de Groq'un puanından öğrenir. Aynı tuvalde siz de elle çizebilirsiniz.

## Bir adım nasıl işler

1. Tuvalin küçük bir görüntüsü alınır.
2. **Groq (planlayıcı)** isteğe ve görüntüye bakar. Durumu ayrık özelliklerle tarif eder (aşama, doluluk, eksik olan)
   ve 3–6 farklı aday darbe önerir. Her darbenin türü (amaç, bölge, renk ailesi, kalınlık) ve tam yolu vardır.
3. Bunlar tyl'ye **zarf** olarak gider: hedef (`resim:<konu>`), seçenekler (adaylar), gözlem (durum).
4. **tyl** kararı verir: G → Y → S'ler (her aday için hafızaya göre analiz) → N (son karar). Uygulamaya yalnızca N'nin
   seçtiği darbe gelir.
5. Darbe tuvalin **YZ** katmanına çizilir.
6. **Groq (kontrolcü)** darbeden önceki ve sonraki görüntüyü karşılaştırır: katkı (−1…+1), istenmeyen etki, genel puan (0–10).
7. Bu puan tyl'ye **gerçek sonuç** olarak, doğru karar kimliğiyle bildirilir. tyl hangi **tür** darbenin, hangi aşamada ve
   hangi konuda işe yaradığını öğrenir.

Hedef puana ulaşınca, adım sınırı dolunca ya da siz durdurunca biter.

**Öğrenme anahtarı darbenin türüdür, koordinatları değil.** "Manzarada, arka plan aşamasında, üstte, mavi, kalın darbe"
gibi bilgiler birikir; böylece tyl başka manzara isteklerinde de bu deneyimi kullanır. Başlangıçta Groq'un kendi tahmini
(`tahmini_etki`) ön bilgi olarak kullanılır; deneyim biriktikçe tyl kendi öğrendiğine güvenir.

## Dosyalar

| Dosya | Görev |
|---|---|
| `index.html` | Arayüz: tuval, araçlar, katmanlar, YZ paneli, ayarlar, tyl özeti |
| `resim.js` | Çizim motoru: katmanlar, yumuşak fırça, silgi, kova, damlalık, geri/ileri, PNG, YZ darbesi |
| `groq.js` | Groq istemcisi: planlayıcı ve kontrolcü, yanıt temizleme |
| `resim-baglanti.js` | tyl bağlantı bölümü: yukarıdaki 7 adımlık döngü |
| `tyl.js`, `g/h/y/s/n-0001.tyl`, `ortak.hfz` | tyl 2.0 karar sistemi (değiştirmeden) |
| `manifest.webmanifest`, `sw.js`, `ikon-*.png` | Telefona kurulabilir uygulama |
| `test/test-resim.js` | Geliştirme testi (uygulamanın çalışması için gerekmez) |

## Kurulum (GitHub Pages → telefon)

1. Bu klasörün içeriğini bir GitHub deposuna yükleyin (`index.html` deponun kökünde olsun).
2. Depo **Settings → Pages**: kaynak olarak ana dalı (`main`, kök klasör) seçin. Birkaç dakika sonra adres verilir
   (`https://<kullanıcı>.github.io/<depo>/`).
3. Telefonda Chrome ile adresi açın → menü → **Ana ekrana ekle / Uygulamayı yükle**.
4. Uygulamada **⚙︎ Ayarlar** → Groq API anahtarınızı girin → **Bağlantıyı dene** → **Kaydet**.

**Anahtar güvenliği:** Anahtar koda ve GitHub'a yazılmaz; yalnızca telefonunuzun tarayıcı deposunda durur. Depo herkese
açık olsa bile anahtarınız görünmez. Başkası uygulamayı açarsa kendi anahtarını girmesi gerekir.

**Güncelleme:** Yeni dosya yüklediğinizde `sw.js` içindeki `SURUM` değerini değiştirin (ör. `tyl-firca-2`); telefon
eski dosyaları bırakıp yenilerini alır.

## Model

Varsayılan: `qwen/qwen3.8-27b` (Groq'ta görüntü anlayan ve JSON yanıt modunu destekleyen model; Kasım 2026 itibarıyla
Groq belgelerine göre). Groq modelleri değişebilir; Ayarlar'dan planlayıcı ve kontrolcü için başka bir görüntü
modeli adı yazabilirsiniz. Model JSON modunu desteklemezse uygulama bir kez onsuz dener.

Her adımda 2 Groq isteği yapılır (planla + kontrol, her biri 1–2 görüntüyle). Ücretsiz hesapta hız sınırına (429)
takılırsanız uygulama 8 saniye bekleyip bir kez yeniden dener; Ayarlar'dan adımlar arası beklemeyi artırabilirsiniz.

## Durum ve sınırlar (dürüstçe)

- **Gerçek Groq ile test edilmedi.** Bu ortamdan ağa çıkış yok ve anahtarınız bende değil. Döngü, Groq ve tuval
  taklit edilerek uçtan uca test edildi (`node test/test-resim.js`, 3/3 geçti): 25 adımda 25 darbe çizildi, 25 sonuç
  öğrenildi, kötü sonuç veren darbe türü yalnızca ilk adımda (Groq'un iyimser ön tahminiyle) seçildi, sonra hiç seçilmedi.
  Kontrol başarısız olunca sonuç "bilinmiyor" bildirildi ve öğrenilmedi.
- **İlk gerçek denemede** Groq'un istem metinlerinin (prompt) ayarlanması gerekebilir: aday darbelerin çeşitliliği,
  koordinatların tutarlılığı ve kontrol puanlarının cömertliği modele göre değişir. Sorun görürseniz günlükteki
  "Groq:" satırlarını ve tuvalin ekran görüntüsünü gönderin.
- Fırça darbesi tabanlı çizim yavaş ilerler; 30 darbe basit bir sahnenin taslağını çıkarır, fotoğraf kalitesi beklenmemeli.
- Bu sürümde yakınlaştırma/kaydırma ve katman birleştirme yok.

## Bu sürümde tyl motorunda yapılan değişiklik

Testte bir zayıflık bulundu: Groq bir darbeye iyimser ön tahmin verdiğinde, tyl yeni bir aşamaya geçince önceki kötü
deneyimini yeterince taşımıyor ve aynı hatayı tekrarlıyordu. Düzeltme: S'nin `risk_olc` işlemi artık öğrenilmiş riski
benzer durumlara da (özellik bazında, sınırlı ağırlıkla) aktarıyor; `s-0001.tyl`'ye `risk_aktarim_agirligi` eklendi.
tyl'nin 24 testi bu değişiklikle de geçiyor; yılan simülasyonunda sonuçlar önceki düzeyde.
