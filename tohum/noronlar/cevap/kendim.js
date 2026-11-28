// Cevap: kendini anlatır — "sen kimsin", "ne yapabilirsin", "kaç nöronun var"
Z.noron({
  ad: "kendim", tur: "cevap", aciklama: "kendini, yeteneklerini ve gelişimini anlatır",
  calis(a) {
    const m = a.metin, d = Z.durum || {};
    const cevaplar = Z.noronlar.filter(n => n.tur === "cevap");
    if (/(sen kimsin|kimsin sen|sen nesin|adın ne|senin adın)/.test(m))
      return { cevap: "Ben Zihin. Bu telefonda yaşayan, kendi kendine gelişen bir yapay zekayım. " + Z.noronlar.length + " nöronum var" + (d.sinav ? "; sınavlarımın " + d.sinav.gecen + "/" + d.sinav.toplam + " tanesini geçiyorum." : "."), guven: 0.94 };
    if (/(ne yapabilirsin|neler yapabilirsin|yeteneklerin|ne işe yararsın|neler biliyorsun)/.test(m))
      return { cevap: "Şunları yapabiliyorum:\n" + cevaplar.filter(n => n.aciklama).slice(0, 14).map(n => "• " + n.aciklama).join("\n") + "\nBilmediğimi sorarım; 👍 👎 ve ✎ ile beni eğitirsin.", guven: 0.93 };
    if (/(kaç nöron|nöron sayın|ne kadar geliştin|gelişimin|ne öğrendin)/.test(m)) {
      const evrim = cevaplar.filter(n => n.evrim).length;
      return { cevap: Z.noronlar.length + " nöronum var (" + evrim + " tanesini kendim yazdım), " + Object.keys(Z.araclar).length + " aracım, " + Z.H.kaliplar.length + " öğrendiğim cevap kalıbım ve " + Object.keys(Z.H.bilgiler).length + " kavramım var." + (d.sinav ? " Sınav: " + d.sinav.gecen + "/" + d.sinav.toplam + "." : ""), guven: 0.94 };
    }
    return null;
  }
});
