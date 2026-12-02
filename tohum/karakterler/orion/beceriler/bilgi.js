// Cevap: "X nedir?" — biliyorsa söyler, bilmiyorsa sorup öğrenir. "X, Ydir." cümlesinden de öğrenir.
function anahtar(s) { return Z.dil.kelimeler(s).map(Z.dil.kok).join(" "); }
function bul(kavram) {
  const B = Z.H.bilgiler, k = anahtar(kavram);
  if (B[k]) return B[k];
  for (const x in B) if (x === k || Z.dil.benzerlik(x, k) > 0.75) return B[x];
  return null;
}
Z.noron({
  ad: "bilgi", tur: "cevap", aciklama: "kavramları sorar, öğrenir ve anlatır",
  calis(a) {
    const ham = a.ham.replace(/\?+\s*$/, "").trim();
    // Soru: X nedir / X ne demek / X kimdir / X ne
    let s = /^(.+?)\s+(nedir|ne demek|ne demektir|ne anlama gelir|kimdir|ne)$/i.exec(ham);
    if (s && !/^(sen|ben|o|bu|şu|adım|ismim|saat|bugün|tarih)$/i.test(s[1].trim()) && !/^(en sevdiğim|en sevdiğin)/i.test(s[1])) {
      const kavram = s[1].trim(), t = bul(kavram);
      if (t) {
        // tanımı bir kitaptan öğrenildiyse onu okuyan karakter anlatır
        const kitap = (Z.H.metinler || []).find(m => m.okuyan && (m.tanimlar || []).some(x => anahtar(x) === anahtar(kavram)));
        return { cevap: Z.dil.buyukBas(kavram) + ": " + t, guven: 0.93, konu: kavram, karakter: kitap ? kitap.okuyan : undefined };
      }
      // okuduğu metinlerde geçiyorsa oradan göster
      const m = Z.okuma ? Z.okuma.ara(kavram, 1) : [];
      if (m.length && m[0].oran >= 0.99) return { cevap: "Tanımını bilmiyorum ama \"" + m[0].baslik + "\" metninde şöyle geçiyor:\n" + m[0].cumle, guven: 0.75, konu: kavram, karakter: m[0].okuyan || undefined };   // kitabı okuyan karakter söyler
      return { cevap: "\"" + kavram + "\" nedir bilmiyorum. Bana anlatır mısın?", guven: 0.7, konu: kavram, sonra() { Z.H.durum.beklenti = { tur: "tanim", kavram, kalan: 1 }; } };
    }
    // Beklenen tanım geldi
    if (a.beklenti && a.beklenti.tur === "tanim") {
      if (/^(bilmiyorum|boş ?ver|geç|vazgeç|sonra|önemli değil)/.test(a.metin)) return { cevap: "Peki, sonra öğrenirim.", guven: 0.9 };
      if (!a.soru && a.kelimeler.length >= 1) {
        const kavram = a.beklenti.kavram, tanim = ham.replace(/^(o|şu|bu)\s+/i, "");
        return { cevap: "Teşekkürler, öğrendim: " + kavram + " — " + tanim, guven: 0.86, sonra() { Z.H.bilgiler[anahtar(kavram)] = tanim; } };
      }
    }
    // Cümle: "X bir Ydir", "X demek Y demektir"
    const c = /^(.{2,40}?)\s+demek\s+(.+?)\s+demek(tir)?$/i.exec(ham) || /^([a-zçğıöşüâî ]{2,30}?)\s+(bir\s+.+?)(dır|dir|dur|dür|tır|tir|tur|tür)$/i.exec(ham);
    if (c && !a.soru) {
      const kavram = c[1].trim(), tanim = c[2].trim();
      return { cevap: "Öğrendim: " + kavram + " — " + tanim + ".", guven: 0.8, sonra() { Z.H.bilgiler[anahtar(kavram)] = tanim; } };
    }
    if (/^(neler biliyorsun|ne biliyorsun|bildiklerin)/.test(a.metin)) {
      const l = Object.keys(Z.H.bilgiler);
      return { cevap: l.length ? "Öğrettiğin kavramlar: " + l.slice(-15).join(", ") + (l.length > 15 ? " (ve " + (l.length - 15) + " tane daha)" : "") + "." : "Henüz bana bir kavram öğretmedin. \"X nedir?\" diye sorabilirsin.", guven: 0.9 };
    }
    return null;
  }
});

// Ezber tarafından çağrılır: "X nedir cevap Y" / "X nedir Y" biçiminde bir tanım öğretilince kavramı kaydet.
Z.bilgiOgret = function (soru, tanim) {
  const s = /^(.+?)\s+(nedir|nedır|ne demek(?:tir)?|ne anlama gelir|kimdir|ne)$/i.exec(String(soru).trim().replace(/\?+\s*$/, ""));
  if (!s) return null;
  const kavram = s[1].trim();
  if (/^(sen|ben|o|bu|şu|adım|ismim|saat|bugün|tarih)$/i.test(kavram)) return null;
  Z.H.bilgiler[anahtar(kavram)] = String(tanim).trim();
  return { kavram };
};
