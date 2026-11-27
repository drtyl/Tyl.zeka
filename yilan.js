// yilan.js
// Islev: yilan oyunu. Yapay zeka icermez, noronu tanimaz.
// Sadece Kablo uzerinden durumunu bildirir ve emir bekler.

const Yilan = (function () {
  const N = 12;                                   // izgara boyutu
  const YONLER = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // yukari, sag, asagi, sol
  const DONUS = { sol: -1, duz: 0, sag: 1 };
  const YON_ADI = ["yukari", "sag", "asagi", "sol"];

  let govde, yon, yem, canli, bekliyor;
  const sayac = { skor: 0, enIyi: 0, olum: 0, adim: 0 };
  let cizici = null;

  const kimlik = {
    sistem: "yilan",
    kanallar: ["onde", "solda", "sagda", "yem_yonu", "bas_konum", "yem_konum", "yon", "mesafe", "sonuc"],
    eylemler: ["sol", "duz", "sag"],
    degerler: {
      onde: ["bos", "duvar", "govde", "yem"],
      solda: ["bos", "duvar", "govde", "yem"],
      sagda: ["bos", "duvar", "govde", "yem"],
      yem_yonu: ["onde", "solda", "sagda", "arkada"],
      bas_konum: "{x, y} 0-11",
      yem_konum: "{x, y} 0-11",
      yon: ["yukari", "sag", "asagi", "sol"],
      mesafe: "0-22 (kac adim uzakta)",
      sonuc: ["yem_yendi", "carpma", "yaklasti", "uzaklasti"]
    }
  };

  function rastgele(n) { return Math.floor(Math.random() * n); }

  function ayni(a, b) { return a.x === b.x && a.y === b.y; }

  function govdede(p, liste) {
    for (let i = 0; i < liste.length; i++) if (ayni(p, liste[i])) return true;
    return false;
  }

  function yemKoy() {
    do { yem = { x: rastgele(N), y: rastgele(N) }; } while (govdede(yem, govde));
  }

  function baslat() {
    govde = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
    yon = 1;
    canli = true;
    sayac.skor = 0;
    yemKoy();
  }

  // Basin goreli komsusu: d = -1 sol, 0 on, +1 sag
  function komsu(d) {
    const y = (yon + d + 4) % 4;
    return { x: govde[0].x + YONLER[y][0], y: govde[0].y + YONLER[y][1] };
  }

  function hucre(p) {
    if (p.x < 0 || p.y < 0 || p.x >= N || p.y >= N) return "duvar";
    if (govdede(p, govde)) return "govde";
    if (ayni(p, yem)) return "yem";
    return "bos";
  }

  function yemYonu() {
    const dx = yem.x - govde[0].x;
    const dy = yem.y - govde[0].y;
    const ileri = YONLER[yon];
    const sag = YONLER[(yon + 1) % 4];
    const i = dx * ileri[0] + dy * ileri[1];
    const s = dx * sag[0] + dy * sag[1];
    if (Math.abs(i) >= Math.abs(s)) return i > 0 ? "onde" : "arkada";
    return s > 0 ? "sagda" : "solda";
  }

  function mesafe() {
    return Math.abs(yem.x - govde[0].x) + Math.abs(yem.y - govde[0].y);
  }

  // b4: o anki durumu (ve varsa son sonucu) tek "an" olarak gonder
  function anGonder(sonuc) {
    const an = [];
    if (sonuc) an.push(Kablo.zarf("sonuc", "olay", sonuc));
    an.push(Kablo.zarf("onde", "olay", hucre(komsu(0))));
    an.push(Kablo.zarf("solda", "olay", hucre(komsu(-1))));
    an.push(Kablo.zarf("sagda", "olay", hucre(komsu(1))));
    an.push(Kablo.zarf("yem_yonu", "olay", yemYonu()));
    an.push(Kablo.zarf("bas_konum", "sayi", { x: govde[0].x, y: govde[0].y }));
    an.push(Kablo.zarf("yem_konum", "sayi", { x: yem.x, y: yem.y }));
    an.push(Kablo.zarf("yon", "olay", YON_ADI[yon]));
    an.push(Kablo.zarf("mesafe", "sayi", mesafe()));
    bekliyor = true;
    if (cizici) cizici();
    Kablo.anGonder(an);
  }

  // b5: emir geldiginde bir adim at
  function emir(eylem) {
    if (!bekliyor || !canli) return false;   // sirasiz emir reddedilir
    bekliyor = false;
    sayac.adim++;

    const once = mesafe();
    yon = (yon + DONUS[eylem] + 4) % 4;
    const bas = komsu(0);
    const yiyor = ayni(bas, yem);
    const engel = yiyor ? govde : govde.slice(0, -1); // kuyruk cekilecekse carpma sayilmaz
    const disarida = bas.x < 0 || bas.y < 0 || bas.x >= N || bas.y >= N;

    let sonuc;
    if (disarida || govdede(bas, engel)) {
      sonuc = "carpma";
      sayac.olum++;
      canli = false;
      baslat();
    } else {
      govde.unshift(bas);
      if (yiyor) {
        sonuc = "yem_yendi";
        sayac.skor++;
        if (sayac.skor > sayac.enIyi) sayac.enIyi = sayac.skor;
        yemKoy();
      } else {
        govde.pop();
        sonuc = mesafe() < once ? "yaklasti" : "uzaklasti";
      }
    }

    // Bir sonraki ani hemen gonder (zincir noronun cevabiyla ilerler)
    setTimeout(function () { anGonder(sonuc); }, 0);
    return true;
  }

  return {
    N: N,
    kimlik: kimlik,
    sayac: sayac,
    durum: function () {
      return { govde: govde, yem: yem, yon: yon, bekliyor: bekliyor };
    },
    bekliyor: function () { return bekliyor; },
    ciziciAyarla: function (fn) { cizici = fn; },
    // Bekleyen ani yeniden gonderir (yeni bir noron baglandiginda)
    calistirTekrar: function () { if (bekliyor) anGonder(null); },
    calistir: function () {
      baslat();
      Kablo.islevBagla({ kimlik: kimlik, emir: emir });
      anGonder(null);
    }
  };
})();
