// araclar/kutuphane.js — Başlangıç kodlama bilgisi: 114 küçük fonksiyon. Nöronlar bunları araç olarak kullanır;
// glia yeni nöron yazarken ve yeni araç keşfederken bunları birleştirir.
Z.arac("topla", function topla(a, b) {
  return a + b;
}, "iki sayıyı toplar");
Z.arac("cikar", function cikar(a, b) {
  return a - b;
}, "birinci sayıdan ikinciyi çıkarır");
Z.arac("carp", function carp(a, b) {
  return a * b;
}, "iki sayıyı çarpar");
Z.arac("bol", function bol(a, b) {
  return a / b;
}, "birinci sayıyı ikinciye böler");
Z.arac("kare", function kare(x) {
  return x * x;
}, "sayının karesini hesaplar");
Z.arac("kup", function kup(x) {
  return x * x * x;
}, "sayının küpünü hesaplar");
Z.arac("mutlak", function mutlak(x) {
  return x < 0 ? -x : x;
}, "sayının mutlak değerini verir");
Z.arac("ciftMi", function ciftMi(x) {
  return x % 2 === 0;
}, "sayı çift mi diye bakar");
Z.arac("tekMi", function tekMi(x) {
  return x % 2 !== 0;
}, "sayı tek mi diye bakar");
Z.arac("pozitifMi", function pozitifMi(x) {
  return x > 0;
}, "sayı sıfırdan büyük mü diye bakar");
Z.arac("buyuk", function buyuk(a, b) {
  return a > b ? a : b;
}, "iki sayıdan büyük olanı verir");
Z.arac("kucuk", function kucuk(a, b) {
  return a < b ? a : b;
}, "iki sayıdan küçük olanı verir");
Z.arac("ortalamaIki", function ortalamaIki(a, b) {
  return (a + b) / 2;
}, "iki sayının ortalamasını hesaplar");
Z.arac("yuvarla", function yuvarla(x) {
  return Math.round(x);
}, "sayıyı en yakın tam sayıya yuvarlar");
Z.arac("faktoriyel", function faktoriyel(n) {
  let sonuc = 1;
  for (let i = 2; i <= n; i++) sonuc = sonuc * i;
  return sonuc;
}, "sayının faktöriyelini hesaplar");
Z.arac("birdenNyeToplam", function birdenNyeToplam(n) {
  let toplam = 0;
  for (let i = 1; i <= n; i++) toplam = toplam + i;
  return toplam;
}, "1'den n'e kadar sayıları toplar");
Z.arac("usAl", function usAl(taban, us) {
  let sonuc = 1;
  for (let i = 0; i < us; i++) sonuc = sonuc * taban;
  return sonuc;
}, "tabanın üssünü hesaplar");
Z.arac("asalMi", function asalMi(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}, "sayı asal mı diye bakar");
Z.arac("basamakToplami", function basamakToplami(n) {
  let toplam = 0;
  for (const r of String(n)) toplam = toplam + Number(r);
  return toplam;
}, "sayının basamaklarını toplar");
Z.arac("yuzde", function yuzde(sayi, oran) {
  return sayi * oran / 100;
}, "bir sayının yüzde kaçını hesaplar");
Z.arac("aralikta", function aralikta(x, alt, ust) {
  return x >= alt && x <= ust;
}, "sayı iki sınır arasında mı diye bakar");
Z.arac("sinirla", function sinirla(x, alt, ust) {
  if (x < alt) return alt;
  if (x > ust) return ust;
  return x;
}, "sayıyı iki sınır arasında tutar");
Z.arac("ebob", function ebob(a, b) {
  while (b !== 0) {
    const k = a % b;
    a = b;
    b = k;
  }
  return a;
}, "iki sayının en büyük ortak bölenini bulur");
Z.arac("fibonacci", function fibonacci(n) {
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    const c = a + b;
    a = b;
    b = c;
  }
  return a;
}, "n'inci fibonacci sayısını bulur");
Z.arac("dereceyiFahrenheit", function dereceyiFahrenheit(c) {
  return c * 9 / 5 + 32;
}, "santigrat dereceyi fahrenhayta çevirir");
Z.arac("uzunluk", function uzunluk(metin) {
  return metin.length;
}, "metnin harf sayısını verir");
Z.arac("buyukHarf", function buyukHarf(metin) {
  return metin.toLocaleUpperCase('tr');
}, "metni büyük harfe çevirir");
Z.arac("kucukHarf", function kucukHarf(metin) {
  return metin.toLocaleLowerCase('tr');
}, "metni küçük harfe çevirir");
Z.arac("tersCevir", function tersCevir(metin) {
  return metin.split('').reverse().join('');
}, "metni tersten yazar");
Z.arac("kelimeSay", function kelimeSay(cumle) {
  return cumle.split(' ').filter(k => k !== '').length;
}, "cümledeki kelimeleri sayar");
Z.arac("kelimeler", function kelimeler(cumle) {
  return cumle.split(' ').filter(k => k !== '');
}, "cümleyi kelimelere ayırır");
Z.arac("ilkHarf", function ilkHarf(metin) {
  return metin[0];
}, "metnin ilk harfini verir");
Z.arac("sonHarf", function sonHarf(metin) {
  return metin[metin.length - 1];
}, "metnin son harfini verir");
Z.arac("basHarfBuyuk", function basHarfBuyuk(metin) {
  return metin[0].toLocaleUpperCase('tr') + metin.slice(1);
}, "metnin ilk harfini büyük yapar");
Z.arac("iceriyorMu", function iceriyorMu(metin, parca) {
  return metin.includes(parca);
}, "metin bir parçayı içeriyor mu diye bakar");
Z.arac("ileBasliyorMu", function ileBasliyorMu(metin, parca) {
  return metin.startsWith(parca);
}, "metin bir parçayla başlıyor mu diye bakar");
Z.arac("harfSay", function harfSay(metin, harf) {
  let sayi = 0;
  for (const h of metin) if (h === harf) sayi++;
  return sayi;
}, "metinde bir harfin kaç kez geçtiğini sayar");
Z.arac("unluSay", function unluSay(metin) {
  let sayi = 0;
  for (const h of metin.toLocaleLowerCase('tr')) if ('aeıioöuü'.includes(h)) sayi++;
  return sayi;
}, "metindeki ünlü harfleri sayar");
Z.arac("bosluklariSil", function bosluklariSil(metin) {
  return metin.split(' ').join('');
}, "metindeki boşlukları siler");
Z.arac("kenarBoslukSil", function kenarBoslukSil(metin) {
  return metin.trim();
}, "metnin başındaki ve sonundaki boşlukları siler");
Z.arac("degistir", function degistir(metin, eski, yeni) {
  return metin.split(eski).join(yeni);
}, "metindeki bir parçayı başka parçayla değiştirir");
Z.arac("tekrarla", function tekrarla(metin, n) {
  let sonuc = '';
  for (let i = 0; i < n; i++) sonuc = sonuc + metin;
  return sonuc;
}, "metni verilen sayı kadar tekrarlar");
Z.arac("palindromMu", function palindromMu(metin) {
  const t = metin.toLocaleLowerCase('tr');
  return t === t.split('').reverse().join('');
}, "metin tersten de aynı mı diye bakar");
Z.arac("enUzunKelime", function enUzunKelime(cumle) {
  let en = '';
  for (const k of cumle.split(' ')) if (k.length > en.length) en = k;
  return en;
}, "cümledeki en uzun kelimeyi bulur");
Z.arac("kelimeleriTersCevir", function kelimeleriTersCevir(cumle) {
  return cumle.split(' ').reverse().join(' ');
}, "cümledeki kelimelerin sırasını tersine çevirir");
Z.arac("basHarfler", function basHarfler(cumle) {
  return cumle.split(' ').filter(k => k !== '').map(k => k[0]).join('');
}, "her kelimenin baş harfini birleştirir");
Z.arac("selamla", function selamla(isim) {
  return 'Merhaba ' + isim + '!';
}, "isme selam veren cümle kurar");
Z.arac("sayiyaCevir", function sayiyaCevir(metin) {
  return Number(metin);
}, "metni sayıya çevirir");
Z.arac("metneCevir", function metneCevir(sayi) {
  return String(sayi);
}, "sayıyı metne çevirir");
Z.arac("bosMu", function bosMu(metin) {
  return metin.trim() === '';
}, "metin boş mu diye bakar");
Z.arac("kisalt", function kisalt(metin, n) {
  if (metin.length <= n) return metin;
  return metin.slice(0, n) + '...';
}, "metni verilen uzunlukta keser ve sonuna üç nokta koyar");
Z.arac("sesliHarfleriSil", function sesliHarfleriSil(metin) {
  let sonuc = '';
  for (const h of metin) if (!'aeıioöuüAEIİOÖUÜ'.includes(h)) sonuc = sonuc + h;
  return sonuc;
}, "metindeki ünlü harfleri siler");
Z.arac("harfleriSirala", function harfleriSirala(metin) {
  return metin.split('').sort().join('');
}, "metnin harflerini alfabe sırasına dizer");
Z.arac("listeToplami", function listeToplami(liste) {
  let toplam = 0;
  for (const x of liste) toplam = toplam + x;
  return toplam;
}, "listedeki sayıları toplar");
Z.arac("listeCarpimi", function listeCarpimi(liste) {
  let sonuc = 1;
  for (const x of liste) sonuc = sonuc * x;
  return sonuc;
}, "listedeki sayıları çarpar");
Z.arac("ortalama", function ortalama(liste) {
  let toplam = 0;
  for (const x of liste) toplam = toplam + x;
  return toplam / liste.length;
}, "listedeki sayıların ortalamasını hesaplar");
Z.arac("enBuyuk", function enBuyuk(liste) {
  let en = liste[0];
  for (const x of liste) if (x > en) en = x;
  return en;
}, "listedeki en büyük sayıyı bulur");
Z.arac("enKucuk", function enKucuk(liste) {
  let en = liste[0];
  for (const x of liste) if (x < en) en = x;
  return en;
}, "listedeki en küçük sayıyı bulur");
Z.arac("elemanSay", function elemanSay(liste) {
  return liste.length;
}, "listedeki eleman sayısını verir");
Z.arac("ilkEleman", function ilkEleman(liste) {
  return liste[0];
}, "listenin ilk elemanını verir");
Z.arac("sonEleman", function sonEleman(liste) {
  return liste[liste.length - 1];
}, "listenin son elemanını verir");
Z.arac("listeyiTersCevir", function listeyiTersCevir(liste) {
  return liste.slice().reverse();
}, "listeyi tersine çevirir");
Z.arac("siralaKucuktenBuyuge", function siralaKucuktenBuyuge(liste) {
  return liste.slice().sort((a, b) => a - b);
}, "sayıları küçükten büyüğe sıralar");
Z.arac("siralaBuyuktenKucuge", function siralaBuyuktenKucuge(liste) {
  return liste.slice().sort((a, b) => b - a);
}, "sayıları büyükten küçüğe sıralar");
Z.arac("ciftleriSec", function ciftleriSec(liste) {
  return liste.filter(x => x % 2 === 0);
}, "listedeki çift sayıları seçer");
Z.arac("tekleriSec", function tekleriSec(liste) {
  return liste.filter(x => x % 2 !== 0);
}, "listedeki tek sayıları seçer");
Z.arac("pozitifleriSec", function pozitifleriSec(liste) {
  return liste.filter(x => x > 0);
}, "listedeki pozitif sayıları seçer");
Z.arac("buyukleriSec", function buyukleriSec(liste, sinir) {
  return liste.filter(x => x > sinir);
}, "listeden bir sınırdan büyük sayıları seçer");
Z.arac("herbiriniIkiKati", function herbiriniIkiKati(liste) {
  return liste.map(x => x * 2);
}, "listedeki her sayının iki katını alır");
Z.arac("herbirininKaresi", function herbirininKaresi(liste) {
  return liste.map(x => x * x);
}, "listedeki her sayının karesini alır");
Z.arac("herbirineEkle", function herbirineEkle(liste, n) {
  return liste.map(x => x + n);
}, "listedeki her sayıya bir değer ekler");
Z.arac("uzunluklar", function uzunluklar(liste) {
  return liste.map(k => k.length);
}, "listedeki her kelimenin uzunluğunu verir");
Z.arac("iceriyorMuListe", function iceriyorMuListe(liste, eleman) {
  return liste.includes(eleman);
}, "liste bir elemanı içeriyor mu diye bakar");
Z.arac("sirasiniBul", function sirasiniBul(liste, eleman) {
  return liste.indexOf(eleman);
}, "elemanın listedeki sırasını bulur");
Z.arac("tekrarlariSil", function tekrarlariSil(liste) {
  const sonuc = [];
  for (const x of liste) if (!sonuc.includes(x)) sonuc.push(x);
  return sonuc;
}, "listedeki tekrar eden elemanları siler");
Z.arac("kacKezGeciyor", function kacKezGeciyor(liste, eleman) {
  let sayi = 0;
  for (const x of liste) if (x === eleman) sayi++;
  return sayi;
}, "bir elemanın listede kaç kez geçtiğini sayar");
Z.arac("birlestir", function birlestir(a, b) {
  return a.concat(b);
}, "iki listeyi birleştirir");
Z.arac("ilkN", function ilkN(liste, n) {
  return liste.slice(0, n);
}, "listenin ilk n elemanını alır");
Z.arac("sonN", function sonN(liste, n) {
  return liste.slice(liste.length - n);
}, "listenin son n elemanını alır");
Z.arac("aralikUret", function aralikUret(n) {
  const liste = [];
  for (let i = 1; i <= n; i++) liste.push(i);
  return liste;
}, "1'den n'e kadar sayılardan liste üretir");
Z.arac("boslariSil", function boslariSil(liste) {
  return liste.filter(x => x !== '');
}, "listedeki boş metinleri siler");
Z.arac("virgulleBirlestir", function virgulleBirlestir(liste) {
  return liste.join(', ');
}, "listedeki elemanları virgülle birleştirir");
Z.arac("hepsiPozitifMi", function hepsiPozitifMi(liste) {
  return liste.every(x => x > 0);
}, "listedeki bütün sayılar pozitif mi diye bakar");
Z.arac("birTaneCiftVarMi", function birTaneCiftVarMi(liste) {
  return liste.some(x => x % 2 === 0);
}, "listede en az bir çift sayı var mı diye bakar");
Z.arac("enUzunMetin", function enUzunMetin(liste) {
  let en = '';
  for (const k of liste) if (k.length > en.length) en = k;
  return en;
}, "listedeki en uzun metni bulur");
Z.arac("alfabetikSirala", function alfabetikSirala(liste) {
  return liste.slice().sort((a, b) => a.localeCompare(b, 'tr'));
}, "metinleri alfabe sırasına dizer");
Z.arac("farkliElemanSay", function farkliElemanSay(liste) {
  return new Set(liste).size;
}, "listede kaç farklı eleman olduğunu sayar");
Z.arac("ciftlerinToplami", function ciftlerinToplami(liste) {
  let toplam = 0;
  for (const x of liste) if (x % 2 === 0) toplam = toplam + x;
  return toplam;
}, "listedeki çift sayıları toplar");
Z.arac("ikiyeBol", function ikiyeBol(liste) {
  const parcalar = [];
  for (let i = 0; i < liste.length; i += 2) parcalar.push(liste.slice(i, i + 2));
  return parcalar;
}, "listeyi ikişerli parçalara böler");
Z.arac("duzlestir", function duzlestir(liste) {
  const sonuc = [];
  for (const parca of liste) for (const x of parca) sonuc.push(x);
  return sonuc;
}, "iç içe listeyi tek listeye çevirir");
Z.arac("notHarfi", function notHarfi(puan) {
  if (puan >= 85) return 'A';
  if (puan >= 70) return 'B';
  if (puan >= 50) return 'C';
  return 'F';
}, "puana göre harf notu verir");
Z.arac("gecti", function gecti(puan) {
  return puan >= 50 ? 'geçti' : 'kaldı';
}, "puan elliden büyük ya da eşitse geçti der");
Z.arac("isaret", function isaret(x) {
  if (x > 0) return 'pozitif';
  if (x < 0) return 'negatif';
  return 'sıfır';
}, "sayının işaretini yazıyla verir");
Z.arac("yasGrubu", function yasGrubu(yas) {
  if (yas < 13) return 'çocuk';
  if (yas < 18) return 'genç';
  return 'yetişkin';
}, "yaşa göre grup adı verir");
Z.arac("artikYilMi", function artikYilMi(yil) {
  return (yil % 4 === 0 && yil % 100 !== 0) || yil % 400 === 0;
}, "yıl artık yıl mı diye bakar");
Z.arac("haftaninGunu", function haftaninGunu(n) {
  const gunler = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  return gunler[n - 1];
}, "sayıya göre haftanın gününü verir");
Z.arac("fizzBuzz", function fizzBuzz(n) {
  if (n % 15 === 0) return 'FizzBuzz';
  if (n % 3 === 0) return 'Fizz';
  if (n % 5 === 0) return 'Buzz';
  return String(n);
}, "üçe bölünürse Fizz, beşe bölünürse Buzz, ikisine de bölünürse FizzBuzz yazar");
Z.arac("ate\u015fVarMi", function ateşVarMi(derece) {
  return derece >= 38;
}, "vücut sıcaklığı 38 ya da üstüyse ateş var der");
Z.arac("vki", function vki(kilo, boyMetre) {
  return Math.round(kilo / (boyMetre * boyMetre) * 10) / 10;
}, "kilo ve boydan vücut kitle indeksini hesaplar");
Z.arac("kisiOlustur", function kisiOlustur(ad, yas) {
  return { ad: ad, yas: yas };
}, "ad ve yaştan kişi nesnesi oluşturur");
Z.arac("adiniAl", function adiniAl(nesne) {
  return nesne.ad;
}, "nesnenin ad alanını verir");
Z.arac("anahtarlar", function anahtarlar(nesne) {
  return Object.keys(nesne);
}, "nesnenin anahtarlarını liste olarak verir");
Z.arac("degerler", function degerler(nesne) {
  return Object.values(nesne);
}, "nesnenin değerlerini liste olarak verir");
Z.arac("alanVarMi", function alanVarMi(nesne, alan) {
  return alan in nesne;
}, "nesnede bir alan var mı diye bakar");
Z.arac("isimleriAl", function isimleriAl(kisiler) {
  return kisiler.map(k => k.ad);
}, "kişi listesinden isimleri alır");
Z.arac("yasliKisiler", function yasliKisiler(kisiler, sinir) {
  return kisiler.filter(k => k.yas > sinir);
}, "kişi listesinden yaşı sınırdan büyük olanları seçer");
Z.arac("harfSikligi", function harfSikligi(metin) {
  const sayilar = {};
  for (const h of metin) sayilar[h] = (sayilar[h] || 0) + 1;
  return sayilar;
}, "metindeki her harfin kaç kez geçtiğini sayar");
Z.arac("kelimeSikligi", function kelimeSikligi(cumle) {
  const sayilar = {};
  for (const k of cumle.split(' ')) sayilar[k] = (sayilar[k] || 0) + 1;
  return sayilar;
}, "cümledeki her kelimenin kaç kez geçtiğini sayar");
Z.arac("yasOrtalamasi", function yasOrtalamasi(kisiler) {
  let toplam = 0;
  for (const k of kisiler) toplam = toplam + k.yas;
  return toplam / kisiler.length;
}, "kişi listesinin yaş ortalamasını hesaplar");
Z.arac("birlestirNesne", function birlestirNesne(a, b) {
  return Object.assign({}, a, b);
}, "iki nesneyi birleştirir");
Z.arac("sayac", function sayac() {
  let n = 0;
  return function () {
    n = n + 1;
    return n;
  };
}, "her çağrıldığında bir artan sayaç üretir");
Z.arac("ikiKezUygula", function ikiKezUygula(f, x) {
  return f(f(x));
}, "bir fonksiyonu bir değere iki kez uygular");
Z.arac("bilesim", function bilesim(f, g) {
  return function (x) {
    return g(f(x));
  };
}, "iki fonksiyonu art arda uygulayan yeni fonksiyon üretir");
Z.arac("nKezTekrarla", function nKezTekrarla(n, is) {
  const sonuc = [];
  for (let i = 0; i < n; i++) sonuc.push(is(i));
  return sonuc;
}, "bir işi n kez yapıp sonuçları listeler");
