// groq.js — Groq istemcisi (UYGULAMA TARAFI)
// İki görev:
//   planla  : İsteği ve tuvali görür; durumu ayrık özelliklerle tarif eder ve 3–6 aday fırça darbesi önerir
//             (tyl için "gözlem" ve "seçenekler" zarflarının ham maddesi)
//   kontrol : Son darbeden önceki ve sonraki tuvali görür; darbenin isteğe katkısını puanlar
//             (tyl için "gerçek sonuç")
// API anahtarı koda yazılmaz; yalnızca bu cihazın tarayıcı deposunda tutulur.

const GroqIstemci = (function () {
  const ADRES = "https://api.groq.com/openai/v1/chat/completions";
  const VARSAYILAN_MODEL = "qwen/qwen3.8-27b";

  // Sabit sözlükler: tyl'nin öğrenmesi, serbest metin yerine az sayıda ayrık değerle daha iyi genellenir
  const KONULAR = ["manzara", "portre", "hayvan", "bitki", "nesne", "mimari", "soyut", "diger"];
  const ASAMALAR = ["bos", "taslak", "arka_plan", "ana_sekil", "ayrinti", "bitis"];
  const AMACLAR = ["arka_plan", "gokyuzu", "zemin", "su", "ana_sekil", "ikincil_sekil", "golge", "isik", "ayrinti", "kontur", "doku", "duzeltme"];
  const BOLGELER = ["ust-sol", "ust-orta", "ust-sag", "orta-sol", "orta", "orta-sag", "alt-sol", "alt-orta", "alt-sag", "genis"];
  const RENKLER = ["kirmizi", "turuncu", "sari", "yesil", "mavi", "lacivert", "mor", "pembe", "kahve", "beyaz", "gri", "siyah", "ten"];
  const BOYUTLAR = ["ince", "orta", "kalin", "cok_kalin"];
  const DOLULUK = ["bos", "az", "orta", "dolu"];

  function ayarlar() {
    let a = {};
    try {
      a = {
        anahtar: localStorage.getItem("groq_anahtar") || "",
        planModel: localStorage.getItem("groq_plan_model") || VARSAYILAN_MODEL,
        kontrolModel: localStorage.getItem("groq_kontrol_model") || VARSAYILAN_MODEL
      };
    } catch (e) { a = { anahtar: "", planModel: VARSAYILAN_MODEL, kontrolModel: VARSAYILAN_MODEL }; }
    return a;
  }
  function ayarKaydet(a) {
    if (a.anahtar !== undefined) localStorage.setItem("groq_anahtar", a.anahtar.trim());
    if (a.planModel) localStorage.setItem("groq_plan_model", a.planModel.trim());
    if (a.kontrolModel) localStorage.setItem("groq_kontrol_model", a.kontrolModel.trim());
  }

  // ---------------- İstek ----------------
  let jsonModuDestekYok = {};
  async function cagir(model, mesajlar, sicaklik) {
    const a = ayarlar();
    if (!a.anahtar) throw new Error("Groq API anahtarı girilmemiş (Ayarlar).");
    const govde = { model: model, messages: mesajlar, temperature: sicaklik, max_completion_tokens: 2000 };
    if (!jsonModuDestekYok[model]) govde.response_format = { type: "json_object" };
    let yanit = await fetch(ADRES, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + a.anahtar },
      body: JSON.stringify(govde)
    });
    if (yanit.status === 400 && govde.response_format) {          // model JSON modunu desteklemiyorsa bir kez onsuz dene
      const metin = await yanit.text();
      if (/response_format|json/i.test(metin)) {
        jsonModuDestekYok[model] = true;
        delete govde.response_format;
        yanit = await fetch(ADRES, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + a.anahtar }, body: JSON.stringify(govde) });
      } else throw new Error("Groq 400: " + metin.slice(0, 300));
    }
    if (!yanit.ok) {
      const metin = await yanit.text();
      const e = new Error("Groq " + yanit.status + ": " + metin.slice(0, 300));
      e.durum = yanit.status;
      throw e;
    }
    const veri = await yanit.json();
    const icerik = veri.choices && veri.choices[0] && veri.choices[0].message && veri.choices[0].message.content;
    return jsonCoz(icerik || "");
  }
  // Modelin yanıtından JSON'u güvenle çıkarır (düşünme etiketleri, kod blokları ayıklanır)
  function jsonCoz(metin) {
    let m = String(metin).replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(json)?/g, "").trim();
    const bas = m.indexOf("{"), son = m.lastIndexOf("}");
    if (bas < 0 || son < bas) throw new Error("Groq yanıtında JSON yok: " + m.slice(0, 200));
    return JSON.parse(m.slice(bas, son + 1));
  }

  // ---------------- Temizleme (gelen veriye güvenilmez) ----------------
  function sec(v, liste, varsayilan) { v = String(v || "").toLowerCase().trim().replace(/\s+/g, "_"); return liste.indexOf(v) >= 0 ? v : varsayilan; }
  function sayi(v, a, b, vars) { v = Number(v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : vars; }
  function renk(v) { v = String(v || "").trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : (/^#[0-9a-f]{3}$/i.test(v) ? "#" + v.slice(1).split("").map(function (c) { return c + c; }).join("").toLowerCase() : "#808080"); }
  function boyutKademe(k) { return k < 8 ? "ince" : (k < 24 ? "orta" : (k < 60 ? "kalin" : "cok_kalin")); }

  function planTemizle(p) {
    const durum = p.durum || {};
    const adaylar = (Array.isArray(p.adaylar) ? p.adaylar : []).slice(0, 6).map(function (a) {
      let n = (Array.isArray(a.noktalar) ? a.noktalar : []).filter(function (x) { return Array.isArray(x) && x.length >= 2; })
        .slice(0, 24).map(function (x) { return [sayi(x[0], 0, 100, 50), sayi(x[1], 0, 100, 50)]; });
      if (!n.length) n = [[50, 50]];
      const kal = sayi(a.kalinlik, 1, 160, 12);
      return {
        amac: sec(a.amac, AMACLAR, "ayrinti"), bolge: sec(a.bolge, BOLGELER, "orta"), renk_ailesi: sec(a.renk_ailesi, RENKLER, "gri"),
        boyut: boyutKademe(kal), renk: renk(a.renk), kalinlik: kal, opaklik: sayi(a.opaklik, 0.05, 1, 0.8),
        yumusaklik: sayi(a.yumusaklik, 0, 1, 0.4), noktalar: n, tahmini_etki: sayi(a.tahmini_etki, -1, 1, 0),
        aciklama: String(a.aciklama || "").slice(0, 80)
      };
    });
    if (!adaylar.length) throw new Error("Groq aday darbe önermedi.");
    return {
      konu: sec(p.konu, KONULAR, "diger"),
      durum: { asama: sec(durum.asama, ASAMALAR, "taslak"), doluluk: sec(durum.doluluk, DOLULUK, "az"), eksik: sec(durum.eksik, AMACLAR, "ayrinti") },
      adaylar: adaylar
    };
  }
  function kontrolTemizle(k) {
    return {
      katki: sayi(k.katki, -1, 1, 0),
      istenmeyen: k.istenmeyen === true,
      genel_puan: sayi(k.genel_puan, 0, 10, 0),
      gerekce: String(k.gerekce || "").slice(0, 200)
    };
  }

  // ---------------- Görevler ----------------
  async function planla(istek, goruntu, adim, gecmis) {
    const sistem =
      "Sen bir resim planlayıcısısın. Bir yapay zekâ, kullanıcının isteğini dijital tuvale PİKSEL FIRÇASIYLA, darbe darbe çiziyor. " +
      "Görevin: tuvalin şu anki halini isteğe göre değerlendirmek ve SIRADAKİ tek fırça darbesi için birbirinden farklı 5 aday önermek. " +
      "Adaylar gerçekten farklı olsun (farklı amaç, bölge ya da renk). Önce büyük alanlar (arka plan, gökyüzü, zemin), sonra ana şekiller, en son ayrıntılar. " +
      "Koordinatlar 0–100 (sol üst 0,0; sağ alt 100,100). Kalınlık piksel cinsinden, 512 piksellik tuvale göre (1–160). " +
      "Büyük alanları doldurmak için kalın ve yumuşak, zikzaklı uzun yollar kullan (10–24 nokta). " +
      "Sadece şu JSON'u döndür:\n" +
      '{"konu": "' + KONULAR.join("|") + '",\n' +
      ' "durum": {"asama": "' + ASAMALAR.join("|") + '", "doluluk": "' + DOLULUK.join("|") + '", "eksik": "' + AMACLAR.join("|") + '"},\n' +
      ' "adaylar": [{"amac": "' + AMACLAR.join("|") + '", "bolge": "' + BOLGELER.join("|") + '", "renk_ailesi": "' + RENKLER.join("|") + '",\n' +
      '   "renk": "#rrggbb", "kalinlik": 40, "opaklik": 0.8, "yumusaklik": 0.5, "noktalar": [[10,20],[50,22],[90,18]],\n' +
      '   "tahmini_etki": 0.3, "aciklama": "kısa açıklama"}]}\n' +
      "tahmini_etki: bu darbenin resmi isteğe ne kadar yaklaştıracağına dair tahminin (-1 bozar … +1 çok iyileştirir).";
    const kullanici = [
      { type: "text", text: "İstek: " + istek + "\nAdım: " + adim + (gecmis ? "\nSon darbeler: " + gecmis : "") + "\nTuvalin şu anki hali:" },
      { type: "image_url", image_url: { url: goruntu } }
    ];
    const ham = await cagir(ayarlar().planModel, [{ role: "system", content: sistem }, { role: "user", content: kullanici }], 0.7);
    return planTemizle(ham);
  }

  async function kontrol(istek, once, sonra, darbe) {
    const sistem =
      "Sen tarafsız bir resim denetçisisin. Kullanıcının isteğine göre çizilen bir resme TEK bir fırça darbesi eklendi. " +
      "İki görüntü veriliyor: birincisi darbeden ÖNCE, ikincisi SONRA. Yalnızca bu darbenin etkisini değerlendir. " +
      "katki: -1 (resmi isteğe göre belirgin biçimde bozdu) … 0 (fark yok) … +1 (belirgin biçimde iyileştirdi). " +
      "istenmeyen: darbe başka bir öğeyi bozduysa, isteğe aykırıysa ya da tuvali kirlettiyse true. " +
      "genel_puan: SONRAKİ resmin isteği ne kadar karşıladığı (0–10). Cömert olma; gerçekçi puan ver. " +
      'Sadece şu JSON\'u döndür: {"katki": 0.2, "istenmeyen": false, "genel_puan": 3, "gerekce": "kısa gerekçe"}';
    const kullanici = [
      { type: "text", text: "İstek: " + istek + "\nDarbe: " + darbe.amac + ", " + darbe.bolge + ", " + darbe.renk_ailesi + ", " + darbe.boyut + "\nÖNCE:" },
      { type: "image_url", image_url: { url: once } },
      { type: "text", text: "SONRA:" },
      { type: "image_url", image_url: { url: sonra } }
    ];
    const ham = await cagir(ayarlar().kontrolModel, [{ role: "system", content: sistem }, { role: "user", content: kullanici }], 0.2);
    return kontrolTemizle(ham);
  }

  // Anahtar ve modeli küçük bir istekle sınar
  async function dene() {
    const a = ayarlar();
    const r = await cagir(a.planModel, [{ role: "user", content: 'Sadece {"tamam": true} döndür.' }], 0);
    return r && r.tamam === true;
  }

  return {
    ayarlar: ayarlar, ayarKaydet: ayarKaydet, planla: planla, kontrol: kontrol, dene: dene,
    planTemizle: planTemizle, kontrolTemizle: kontrolTemizle, jsonCoz: jsonCoz, VARSAYILAN_MODEL: VARSAYILAN_MODEL
  };
})();
if (typeof module !== "undefined") module.exports = GroqIstemci;
