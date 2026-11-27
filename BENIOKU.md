# tyl 2.0 — Uygulamadan bağımsız karar sistemi (prototip)

## 1. Mimari özeti

```
Uygulama ──paket──▶ tyl.js ──▶ G ──▶ Y ──görev──▶ S örnekleri ──öneri──▶ N ──son komut──▶ tyl.js ──▶ Uygulama
                                 │      ▲                 │ (senkron sorgu)    │
                                 ▼      └──yeniden iste───┼────────────────────┘
                                 H ◀────────────────────── ┘
Uygulama ──gerçek sonuç──▶ tyl.js eşleştirici ──(doğru karar + doğru oturum)──▶ H "ogren"
```

- **G** girdileri doğrular, ayırır, Y'ye iletir. **H** hafızanın tek yazıcısıdır. **Y** görev açar ve S'lere dağıtır.
  **S** tek bir seçeneğin olası sonucunu hafızaya göre analiz eder. **N** son kararı verir.
- **S'nin tahmini sonuç değildir; Y'nin görevi ve S'nin önerisi komut değildir.** Uygulamaya giden tek şey N'nin `uygula` kararıdır.
  Öğrenme yalnızca uygulamanın bildirdiği **gerçek sonuçtan** yapılır.
- **Sınır:** `tyl.js` genel işlemleri çalıştırır ve hiçbir uygulamayı tanımaz. `.tyl` dosyaları bu işlemlerin hangi sırayla ve
  hangi ayarlarla kullanılacağını tanımlar. Gerçek iş uygulamada yapılır.

| Dosya | Görev | Üretimde gerekli |
|---|---|---|
| `tyl.js` | Yürütücü: doğrulama, işlem kaydı, mesaj yolu, kuyruk, kararlar, sonuç eşleştirme, hafıza erişimi, bağlantı, rapor | Evet |
| `g-0001.tyl` | G: girdi toplama | Evet |
| `h-0001.tyl` | H: hafıza (sorgu, kaydet, öğren) | Evet |
| `y-0001.tyl` | Y: yönetici | Evet |
| `s-0001.tyl` | S şablonu: sonuç analizi | Evet |
| `n-0001.tyl` | N: son karar | Evet |
| `ortak.hfz` | Başlangıç hafızası (boş) | Evet |
| `test/test.js`, `test/senaryolar.js` | Davranış testleri ve iki test senaryosu | Hayır |

Harici kütüphane, dil modeli ya da servis yok.

## 2. Ortak .tyl şeması (sürüm 2.0)

Dosyalar JSON'dur (yorum satırı yazılamaz).

```json
{
  "tyl": "2.0",               // zorunlu, şema sürümü
  "id": "s-0001",             // zorunlu, benzersiz
  "rol": "S",                 // zorunlu: G | H | Y | S | N  (işlev dosya adından değil bu alandan anlaşılır)
  "ad": "...", "aciklama": "...",
  "yetenekler": ["genel"],    // yalnızca S: Y'nin görev eşleştirmesi için
  "kanallar": {
    "dinle":   ["s.gorev"],
    "yayinla": ["n.oneri", { "kanal": "y.istek", "dongu_siniri": 2 }]
  },
  "ayarlar": { ... },         // role göre zorunlu sayısal ayarlar + kuyruk_siniri
  "akis": { "<olay>": [ adım, adım, ... ] }
}
```

**Rol başına zorunlu akışlar:** G `paket` · H `sorgu`, `kaydet`, `ogren` · Y `girdi` (+ isteğe bağlı `yeniden`) · S `gorev` · N `oneri`, `degerlendir`.

**Adım:** `{ "op": "<işlem adı>", ...parametreler }`. Parametre `"$ad.alan"` biçimindeyse çalışma anında bağlamdan okunur
(`$ayar.x`, `$mesaj.icerik`, önceki adımların ürettiği değişkenler).

**Koşul dili:** `{ "sol": "$en_iyi.skor", "op": "<", "sag": 0.1 }`, `{ "ve": [...] }`, `{ "veya": [...] }`, `{ "degil": {...} }`.
İşleçler: `< <= > >= == != icinde var yok`.

**Desteklenen işlemler** (başka ad kullanılırsa yükleme hata verir; `TylNoron.islemler()` tam listeyi döndürür):

| Rol | İşlemler |
|---|---|
| Hepsi | `eger`, `dur`, `ata`, `yayinla` |
| G | `paket_dogrula`, `tekrar_kontrol`, `sira_kontrol`, `gecikme_kontrol`, `icerik_ayir`, `siniflandir`, `sonuc_eslestir` |
| H | sorgu: `aday_getir` → `ilgililik_olc` → `guncellik_olc` → `celiski_isaretle` → `kayit_puanla` → `kayit_sec`; yazım: `gozlem_kaydet`, `deneyim_kaydet`, `deger_guncelle`, `fayda_guncelle`, `kalibrasyon_guncelle`, `kapasite_uygula` |
| Y | `durum_guncelle`, `gorev_olustur`, `gorevlendirme_karsilastir`, `onbellek_gecersiz`, `kapasite_hesapla`, `s_olcekle`, `karar_turu_baslat`, `gorev_ata` |
| S | `hafiza_sor`, `tahmin_et`, `belirsizlik_olc`, `risk_olc`, `maliyet_al`, `eksik_bilgi_kontrol`, `oneri_olustur` |
| N | `oneri_topla`, `kisit_uygula`, `koken_birlestir`, `risk_esigi_uygula`, `olcut_puanla`, `kesif_belirle`, `karar_sec`, `gerekce_kaydet`, `komut_gonder` |

**Yüklemede yakalanan hatalar:** eksik/tekrarlı kimlik, bilinmeyen rol, desteklenmeyen sürüm, şemada olmayan alan, desteklenmeyen
işlem, işlemin o rolde kullanılamaması, eksik/fazla/yanlış türde parametre, aralık dışı ayar, `min_s > max_s`, bilinmeyen koşul
işleci, dinleyicisi olmayan yayın, yayıncısı olmayan dinleme, birimin yayın listesinde olmayan kanala yazma, alıcıda karşılığı
olmayan olay, **sınırsız döngü** (her birimler arası döngüde en az bir kanalın `dongu_siniri` olmalı). Hata mesajı dosya ve alanı söyler.

## 3. Ortak mesaj ve uygulama sözleşmesi

**Birimler arası mesaj (sürüm 1):**
`v, id, tur, olay, kaynak, hedef (kanal), gorev_id, karar_id, tur_id, olusma, alinma, sira, icerik | icerik_ref, guven, koken[], iliskili[], derinlik, parti_id, oturum_id`

**Uygulamanın gönderdiği paketler** (`kablo.baglan(cb)` ile verilen `cb(paketler)` ya da `sistem.uyar(paketler)`):

| tur | icerik | Not |
|---|---|---|
| `hedef` | `{ ad, kisitlar?: [{alan, op, deger, gerekce}], aciliyet? }` | Hedef ya da başarı ölçütü |
| `secenekler` | `[{ id, eylem, parametreler?, anahtar?, tahmini_etki?, maliyet?, sure?, bilinen_risk?, izinli?, yetenek? }]` | Yapılabilir işlemler |
| `gozlem` | `{ ozellikler: {...}, durum_anahtari?, ham? , yorum? }` + istenirse paket düzeyinde `icerik_ref` | Mevcut durum |
| `olay`, `komut` | serbest; `komut: { istek: "karar_ver" }` tur başlatır | |
| `hatirlama` | `{ ozellikler }` | Hafızaya not edilir, yeni olay sayılmaz |
| `alindi`, `calisiyor` | — | `karar_id` zorunlu |
| `sonuc` | `{ durum: "tamamlandi"|"basarisiz"|"bilinmiyor", katki?: sayı, istenmeyen?: bool, hata? }` | `karar_id` zorunlu |

Ortak paket alanları: `id` (tekrar denetimi), `sira`, `olusma`, `kaynak`, `guven`.

- **Ham / özellik / yorum ayrıdır.** Motor ses, görüntü ya da yazıyı kendisi anlamlandırmaz; uygulama `ozellikler`'i ayrık değerlerle
  vermelidir (ör. `{ "gurultu": true, "seviye": "dusuk" }`). Büyük ham veri `icerik_ref` ile ya da bir kez saklanıp başvurusuyla taşınır.
- **Eksik ≠ olumsuz:** `null` eksik bilgidir; `false` olumsuz bilgidir.
- **Komut:** `kablo.emirVer({ eylem, parametreler, secenek_id }, { karar_id, gorev_id, oturum_id, mesaj_surum, zaman })`.
- **Durum ayrımı:** alındı (`alindi`), çalışıyor (`calisiyor`), bitti (`sonuc`) ayrı paketlerdir.
- **Eşleştirme:** Sonuç yalnızca bilinen karar + aynı oturumla kabul edilir. Tekrarlı sonuç ikinci kez işlenmez. Bilinmeyen sonuç
  öğrenilmez. Zaman aşımı başarısızlık sayılmaz; sonuç geç gelirse yine kabul edilir.
- **Bağlantı:** `ayir()` sonrası açık kararlar `baglanti_kesildi` olur. Bağlantı yokken oluşan komut, yeni bağlantıya gönderilmez.

### Gerçek çalıştırmadan alınmış örnekler (yazı düzenleme test senaryosu)

Girdi: `{ "id":"p3", "tur":"gozlem", "sira":3, "icerik": { "ozellikler": { "uzunluk":"uzun", "ton": null } } }`

Görev (Y → S):
```json
{ "id":"g-y", "imza":"metni_iyilestir|1|uzunluk=\"uzun\"|degistirme", "secenek":{"id":"dokunma","eylem":"degistirme"},
  "durum_anahtari":"uzunluk=\"uzun\"", "ozellikler":{"uzunluk":"uzun"}, "eksik":["ton"], "s_ornek":"s-0001#1" }
```
S çıktısı (bir öncekinde 0.9 katkı gözlenmişken):
```json
{ "id":"o-12", "gorev_id":"g-x", "secenek_id":"kisalt", "s_ornek":"s-0001#1",
  "islem":{"eylem":"metni_kisalt","parametreler":{"oran":0.5}}, "beklenen":0.479,
  "dayanaklar":{"deger_ids":["v3","v4"],"deneyim_ids":["d2"],"onsel":"nötr başlangıç (0)","tam_kanit":0.9,"aktarim_kaniti":0.237},
  "belirsizlik":1, "risk":0.133, "maliyet":0, "hafiza_ids":["v3","v4","d2"], "eksik":["ozellik:ton"] }
```
N gerekçesi: `kisalt` skor 0.357 (katkı +0.479, risk −0.08, belirsizlik −0.1, destek +0.058), `dokunma` −0.22 → **uygula**.

Son komut: `emirVer({ "eylem":"metni_kisalt", "parametreler":{"oran":0.5}, "secenek_id":"kisalt" }, { "karar_id":"k-w", "gorev_id":"g-x", "oturum_id":"oturum-2", ... })`

Gerçek sonuç: `{ "tur":"sonuc", "karar_id":"k-w", "icerik": { "durum":"tamamlandi", "katki":0.9, "istenmeyen":false } }`

## 4. Kurulum ve bağlantı

**Tarayıcı (Spck dahil, yerel sunucu gerekir):**
```html
<script src="tyl.js"></script>
<script>
  // Uygulamanızın bağlantı bölümü. Gerçek işi burada SİZ yaparsınız.
  let gonder;
  const kablo = {
    kimlik:  () => ({ sistem: "uygulamam", surum: "1", temsil_surumu: "1" }),
    baglan:  (cb) => { gonder = cb; },
    emirVer: (eylem, meta) => { /* eylemi uygula; bitince: */
      // gonder([{ tur: "sonuc", karar_id: meta.karar_id, icerik: { durum: "tamamlandi", katki: 0.7, istenmeyen: false } }]);
    },
    bilgiIste: (istek, meta) => { /* isteğe bağlı: istek.eksik listesini tamamla */ }
  };
  TylNoron.yukle({
    tanimlar: ["g-0001.tyl", "h-0001.tyl", "y-0001.tyl", "s-0001.tyl", "n-0001.tyl"],
    hafiza: "ortak.hfz",
    depo: "tarayici"          // localStorage: diske gerçek .hfz YAZMAZ
  }).then((sistem) => {
    sistem.izle = (olay) => console.log(olay.tur, olay.veri);
    sistem.bagla(kablo);
    gonder([
      { id: "1", tur: "hedef", icerik: { ad: "hedefim" } },
      { id: "2", tur: "secenekler", icerik: [{ id: "a", eylem: "islem_a" }, { id: "b", eylem: "islem_b" }] },
      { id: "3", tur: "gozlem", icerik: { ozellikler: { durum: "x" } } }
    ]);
  }).catch((e) => alert(e.message));   // doğrulama hataları dosya ve alanı söyler
</script>
```
Gerçek `.hfz` dosyası için: `sistem.hafizaDisaAktar()` metnini dosyaya kaydedin; geri yüklemek için `sistem.hafizaIceAktar(metin)`.

**Node.js:** `TylNoron.yukle({ ..., depo: "dosya:./ortak.hfz" })` gerçek dosyaya yazar (önce geçici dosya, sonra yer değiştirme).

**Arayüz:** `TylNoron.yukle(sec)`, `TylNoron.olustur(sec)`, `sistem.bagla(kablo)`, `kablo.kimlik()`, `kablo.baglan(cb)`,
`kablo.emirVer(eylem, meta)`, `sistem.uyar(paketler)`, `sistem.ayir()`, `sistem.izle`, `sistem.sifirla()`;
ekler: `sistem.rapor()`, `sistem.isle()`, `sistem.zamanAsimiKontrol()`, `sistem.hafizaDisaAktar()`, `sistem.hafizaIceAktar()`,
`sistem.davranisDisaAktar(id)`, `sistem.icerikGetir(ref)`, `TylNoron.dogrula(tanimlar)`, `TylNoron.islemler()`.

Eski `.tyl 1.0` dosyaları (n-0001 yılan nöronu) bu sürümle uyumlu **değildir**; yükleyici sürüm hatası verir.

## 5. Öğrenme (ne gerçekten çalışıyor)

Yöntem: **sayım tabanlı, açıklanabilir istatistik.** Her (hedef, temsil sürümü, durum anahtarı, seçenek) için gerçek
sonuçlardan ortalama katkı (Welford), dağınıklık ve istenmeyen sonuç sayısı (Beta) tutulur. Benzer durumlara aktarım, tek
tek özellik değerleri üzerinden sınırlı ağırlıkla yapılır. Neden bu yöntem: az veriyle çalışır, her sayı bir kayda
dayanır, raporda izlenebilir, telefonda hafiftir.

| Öğrenme | Durum |
|---|---|
| Belirli koşulda bir işlemin beklenen katkısı | **Çalışıyor** |
| İstenmeyen sonuç riski | **Çalışıyor** |
| Deneyimlerin kullanılma önceliği (tahmini isabetli çıkan kayıtların faydası artar) | **Çalışıyor** |
| S şablonunun yanılma payı (kalibrasyon → belirsizlik) | **Çalışıyor** (birim kimliği altında saklanır) |
| Değerlendirme ağırlıklarının kendiliğinden değişmesi | Uygulanmadı |
| Y'nin görev dağıtım tercihleri | Uygulanmadı |
| N'nin seçim tercihleri | Uygulanmadı (N'nin ağırlıkları .tyl'den gelir) |

Ödül yalnızca seçilen seçeneğe, bir kez, gerçek sonuçtan yazılır. Zincir (görev → S örneği → öneri → N kararı → komut → sonuç)
her deneyim kaydında tutulur. Temsil sürümü ya da hedef değişirse eski değerler o bağlamda kullanılmaz (silinmez).
**Etkin davranış = .tyl tanımı + hafızadaki `birimler[id]`** (`ayar_farki`, `kalibrasyon`); `davranisDisaAktar(id)` ikisini birlikte verir.
Tanım dosyaları hiçbir zaman otomatik yeniden yazılmaz; kod kendini değiştirmez.

## 6. Ölçek ve çalışma modeli

- Tüm birimler ve S örnekleri **tek JavaScript iş parçacığında**, tek kuyrukta sırayla çalışır. S örneği eklemek işlemci gücü
  eklemez; iş dağıtımını, kuyruk takibini ve izlenebilirliği düzenler. Gerçek paralellik (Web Worker) uygulanmadı.
- Mesajlar yalnızca kanalı dinleyen birimlere gider; görevler belirli S örneğine yönlenir. Birim başına kuyruk sınırı,
  tur başına işlem bütçesi, mesaj zinciri derinlik sınırı ve kanal döngü sınırı vardır. Bir birimdeki hata kaydedilir, sistem durmaz.
- Prototip birden çok H, Y ve N desteklemez (doğrulayıcı açıkça reddeder). Binlerce birimle **test edilmedi**.

## 7. İzleme

`sistem.rapor()`: G'nin aldıkları, Y'nin atamaları, S örnekleri ve durumları, S tahminleri ve dayanakları, N kararları
(sıralama, ölçüt dökümü, elenenler ve sebebi: `acik_kisit` / `ogrenilmis_risk`), gönderilen komutlar, gerçek sonuçlar,
değişen öğrenilmiş değerler (önce/sonra), reddedilen ve bilinmeyen sonuç sayıları, hafıza ve kuyruk kullanımı, hatalar
(tür: `tanim`, `kayit`, `baglanti`, `uygulama`, `paket`, `kuyruk`, `calisma`). `sistem.izle` her olayı canlı verir.
Puanlar kalibre edilmiş olasılık değildir. Görsel izleme ekranı yazılmadı.

## 8. Testler

`node test/test.js` — Node.js 22 üzerinde çalıştırıldı: **20 test, 20 geçti.**
Kapsam: yükleme/doğrulama (12 hata türü + bozuk hafıza), G aktarımı, Y görev ataması, S sayısının artıp azalması, salınım
önleme, S'nin hafıza kullanımı, N'nin farklı tanımla farklı kararı, yasak seçenekler, bekleme ve bilgi isteme, sonuç–karar
eşleşmesi, yanlış kimlik, tekrarlı sonuç, bilinmeyen sonuç ve zaman aşımı, seçilmeyenin ödüllendirilmemesi, kayıt hatasında
çifte öğrenme, bağlantı değişimi, gerçek dosyadan yeniden yükleme ve dışa/içe aktarma, öğrenmenin seçimi değiştirmesi,
iki farklı senaryo (yazı düzenleme, ses ayarlama), hatırlama ve kanıt bağımsızlığı.

Senaryo sonuçları (120 eğitim adımından sonra 60 yeni durum): yazı düzenleme 45 komut, 44'ü en iyi seçenek, 15 durumda bekledi
(en iyi seçeneğin katkısı küçük olduğunda N eşiği geçmiyor); ses ayarlama 60 komut, 59'u en iyi seçenek.
Bunlar kontrollü test verisiyle elde edildi; gerçek uygulama başarısı ya da genel zekâ kanıtı değildir.
Gerçek bir tarayıcıda test edilmedi; tarayıcı ortamı (fetch + localStorage) taklit edilerek yükleme ve bir karar–sonuç döngüsü denendi.

## 9. Henüz yapılmayanlar

Değerlendirme ağırlıklarının, Y ve N tercihlerinin öğrenilmesi · gerçek paralellik · birden çok H/Y/N · görsel izleme ekranı ·
tarayıcıda gerçek dosya yazımı (yalnızca dışa/içe aktarma) · ses/görüntü/yazının motor içinde anlamlandırılması (uygulamanın
özellik vermesi gerekir) · eski 1.0 hafızasını yeni biçime çeviren göç · büyük ölçekte performans ölçümü.
