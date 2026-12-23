"use strict";
/* Kod düzenleyici: sekmeler, taslak, kaydetme, bul-değiştir, sözdizimi denetimi, eski hâller */
const YAZI = /^(html?|css|m?js|cjs|ts|jsx|tsx|json|webmanifest|map|txt|md|svg|xml|csv|tyl|hfz|kt|java|c|cc|cpp|h|hpp|py|sh|ya?ml|ini|toml|log|glsl|vert|frag|wgsl|gradle|properties|gitignore|)$/i;
const Editor = {
  cm: null, acik: [], simdi: null, bulIz: [],
  kip(y) { const u = adi(y).includes(".") ? y.split(".").pop().toLowerCase() : ""; return { html: "htmlmixed", htm: "htmlmixed", css: "css", js: "javascript", mjs: "javascript", cjs: "javascript", ts: "text/typescript", json: "application/json", webmanifest: "application/json", svg: "xml", xml: "xml", md: "markdown", java: "text/x-java", kt: "text/x-kotlin", c: "text/x-c++src", cc: "text/x-c++src", cpp: "text/x-c++src", h: "text/x-c++src", hpp: "text/x-c++src", glsl: "text/x-c++src", py: "python", sh: "shell", yml: "yaml", yaml: "yaml", tyl: "javascript" }[u] || null; },
  acikYol() { return this.simdi && this.simdi.yol; },
  taslakAd: y => "taslak:" + D.proje + ":" + y,
  kur() {
    const cm = this.cm = CodeMirror($("editor"), { theme: "lonca", lineNumbers: true, lineWrapping: localStorage.getItem("sar") !== "0", inputStyle: "contenteditable", indentUnit: 2, tabSize: 2, matchBrackets: true, autoCloseBrackets: true, autoCloseTags: true, matchTags: true, styleActiveLine: true, foldGutter: true, gutters: ["CodeMirror-linenumbers", "CodeMirror-foldgutter"], spellcheck: false, autocorrect: false, autocapitalize: false, viewportMargin: 20, extraKeys: { "Ctrl-S": () => this.kaydet(), "Cmd-S": () => this.kaydet(), "Ctrl-F": () => this.bulAc(), "Ctrl-Space": () => this.oner(), Tab: c => c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection("  ", "end"), "Shift-Tab": c => c.indentSelection("subtract") } });
    this.boyut(+localStorage.getItem("yaziBoyu") || 14);
    cm.on("changes", () => this.degisti());
    cm.on("focus", () => document.body.classList.add("yaziyor")); cm.on("blur", () => setTimeout(() => { if (!cm.hasFocus()) document.body.classList.remove("yaziyor"); }, 150));
    const t = $("tuslar"), tus = (y, f, s, ad) => { const b = dugme(t, y, null, s); b.onmousedown = e => e.preventDefault(); b.ontouchstart = () => { b._d = true; }; b.onclick = () => { f(); cm.focus(); }; if (ad) b.setAttribute("aria-label", ad); };
    const git = k => () => cm.execCommand(k), yaz = s => () => cm.replaceSelection(s);
    tus("⇥", () => cm.execCommand("indentMore"), "", "İçeri al"); tus("↶", git("undo"), "", "Geri al"); tus("↷", git("redo"), "", "Yinele"); tus("←", git("goCharLeft"), "", "Sola"); tus("→", git("goCharRight"), "", "Sağa"); tus("↑", git("goLineUp"), "", "Yukarı"); tus("↓", git("goLineDown"), "", "Aşağı");
    tus("Öner", () => this.oner(), "yaz");
    for (const c of ["{", "}", "(", ")", "[", "]", "<", ">", "/", "=", '"', "'", "`", ";", ":", ".", ",", "$", "!", "&", "|", "+", "-", "*", "_", "#", "\\"]) tus(c, () => this.ciftli(c));
    tus("Seç", git("selectAll"), "yaz"); tus("Yorum", () => cm.toggleComment({ indent: true }), "yaz"); tus("Düzelt", () => { const s = cm.listSelections()[0], a = cm.somethingSelected() ? Math.min(s.anchor.line, s.head.line) : 0, b = cm.somethingSelected() ? Math.max(s.anchor.line, s.head.line) : cm.lastLine(); cm.operation(() => { for (let i = a; i <= b; i++) cm.indentLine(i); }); }, "yaz");
    tus("Bul", () => setTimeout(() => this.bulAc(), 0), "yaz"); tus("Satır", () => setTimeout(() => this.satiraGit(), 0), "yaz");
    $("bulMetin").oninput = () => this.bul(); $("bulMetin").onkeydown = e => { if (e.key === "Enter") this.bulGit(1); }; $("bulSonra").onclick = () => this.bulGit(1); $("bulOnce").onclick = () => this.bulGit(-1); $("bulKapat").onclick = () => this.bulKapat(); $("degisBir").onclick = () => this.degis(false); $("degisHepsi").onclick = () => this.degis(true);
  },
  /* Tuş satırından gelen parantez ve tırnak da kendiliğinden kapansın */
  ciftli(c) { const e = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'", "`": "`" }[c], cm = this.cm; if (!e) return cm.replaceSelection(c); const s = cm.getSelection(); if (s) return cm.replaceSelection(c + s + e); const k = cm.getCursor(), sonra = cm.getLine(k.line)[k.ch] || " "; if (/[\s)\]};,]/.test(sonra)) { cm.replaceSelection(c + e); cm.setCursor(k.line, k.ch + 1); } else cm.replaceSelection(c); },
  boyut(n) { n = Math.max(10, Math.min(24, n)); localStorage.setItem("yaziBoyu", n); this.cm.getWrapperElement().style.fontSize = n + "px"; this.cm.refresh(); return n; },

  async ac(yol, satir, sutun) {
    let s = this.acik.find(x => x.yol === yol);
    if (!s) {
      s = await dene(async () => {
        const b = await Kabuk.dosya.bilgi(yol, P()); if (!b) throw new Error("Dosya yok: " + yol); if (b.klasor) throw new Error("Bu bir klasör");
        const u = adi(yol).includes(".") ? yol.split(".").pop() : "";
        if (!YAZI.test(u)) return { yol, ikili: true, bilgi: b };
        if (b.boyut > 2 * 1048576) return { yol, ikili: true, buyuk: true, bilgi: b };
        const m = await Kabuk.dosya.oku(yol, P()), belge = CodeMirror.Doc(m, b.boyut > 400000 ? null : this.kip(yol)), y = { yol, belge, disk: b.degisim, crlf: m.includes("\r\n") };
        if (y.crlf) belge.lineSep = null;
        y.temiz = belge.changeGeneration(true); return y;
      });
      if (!s) return;
      const t = !s.ikili && localStorage.getItem(this.taslakAd(yol));
      if (t !== null && t !== false) {
        const o = JSON.parse(t);
        if (o.m === s.belge.getValue()) localStorage.removeItem(this.taslakAd(yol));
        else if (await onay("Kaydedilmemiş yazın var", adi(yol) + " için " + zaman(o.t) + " yazdıkların kaydedilmemişti.", "Yazdıklarımı getir")) s.belge.setValue(o.m); else localStorage.removeItem(this.taslakAd(yol));
      }
      this.acik.push(s);
    }
    this.sec(s); bolumAc("kod");
    if (satir && s.belge) { const k = { line: satir - 1, ch: sutun || 0 }; this.cm.setCursor(k); this.cm.scrollIntoView(k, this.cm.getScrollInfo().clientHeight / 3); this.isaret(satir - 1, "CodeMirror-activeline-background", 1500); }
  },
  sec(s) { this.simdi = s; if (s && s.belge) { if (this.cm.getDoc() !== s.belge) this.cm.swapDoc(s.belge); } this.hataGizle(); this.ciz(); this.oturumYaz(); },
  ciz() {
    const k = $("sekmeler"), s = this.simdi; k.textContent = "";
    this.acik.forEach(x => { const d = ek(k, "div", null, (x === s ? "acik" : "") + (this.kirli(x) ? " degisti" : "")); dugme(d, adi(x.yol), () => { if (x === s) this.sekmeMenu(x); else { this.sec(x); this.goster(); } }).title = x.yol; dugme(d, "✕", () => this.kapat(x)).setAttribute("aria-label", adi(x.yol) + " kapat"); if (x === s) setTimeout(() => d.scrollIntoView({ block: "nearest", inline: "nearest" }), 0); });
    $("editor").classList.toggle("acik", !!(s && s.belge)); $("tuslar").hidden = !(s && s.belge); $("bosKod").hidden = !!s; $("onizleme").hidden = !(s && s.ikili); $("kaydetBtn").hidden = !(s && this.kirli(s));
    if (s && s.ikili) this.onizle(s);
  },
  goster() { if (this.simdi && this.simdi.belge) requestAnimationFrame(() => this.cm.refresh()); },
  kirli: s => !!(s.belge && !s.belge.isClean(s.temiz)),
  degisti() {
    const s = this.simdi; if (!s || !s.belge) return;
    clearTimeout(this._t); this._t = setTimeout(() => this.taslakYaz(), 700);
    const k = this.kirli(s); if (k !== s._k) { s._k = k; this.ciz(); } if ($("bulCubuk").hidden === false) { clearTimeout(this._b); this._b = setTimeout(() => this.bul(true), 300); }
  },
  taslakYaz() { for (const s of this.acik) if (s.belge) { if (this.kirli(s)) try { localStorage.setItem(this.taslakAd(s.yol), JSON.stringify({ t: Date.now(), m: s.belge.getValue() })); } catch (e) {} else localStorage.removeItem(this.taslakAd(s.yol)); } },
  async kaydet(s = this.simdi, sessiz) {
    if (!s || !s.belge) return true;
    const g = s.belge.changeGeneration(true), m = s.belge.getValue(s.crlf ? "\r\n" : "\n");
    const r = await dene(async () => {
      const b = await Kabuk.dosya.bilgi(s.yol, P());
      if (b && b.degisim !== s.disk) {                                          // uygulama kendisi değiştirmiş olabilir
        const disk = await Kabuk.dosya.oku(s.yol, P());
        if (disk !== m) {
          const c = await sec("Bu dosya sen düzenlerken değişmiş", [["benim", "Benimkini kaydet", "Diğer hâl eski hâller arasında durur"], ["disk", "Diskteki hâli aç", "Yazdıkların gider"], ["fark", "Farkı göster"]]);
          if (c === "fark") { await farkPencere(adi(s.yol), disk, m); return this.kaydet(s, sessiz); }
          if (c === "disk") { s.belge.setValue(disk); s.disk = b.degisim; s.temiz = s.belge.changeGeneration(true); this.bitti(s); return true; }
          if (c !== "benim") return false;
        }
      }
      await Kabuk.dosya.yaz(s.yol, m, P());
      s.disk = (await Kabuk.dosya.bilgi(s.yol, P())).degisim; s.temiz = g; this.bitti(s); return true;
    });
    if (!r) return false;
    const h = await this.denetle(s);
    if (!sessiz && !h) bilgi("Kaydedildi");
    return true;
  },
  bitti(s) { s._k = this.kirli(s); if (!s._k) localStorage.removeItem(this.taslakAd(s.yol)); this.ciz(); },
  async hepsiniKaydet() { for (const s of this.acik) if (this.kirli(s) && !(await this.kaydet(s, true))) return false; return true; },
  async kapat(s) {
    if (this.kirli(s)) { const c = await sec(adi(s.yol) + " kaydedilmedi", [["kaydet", "Kaydet ve kapat"], ["at", "Kaydetmeden kapat", "Yazdıkların gider", "kirmizi"]]); if (!c || (c === "kaydet" && !(await this.kaydet(s, true)))) return; }
    localStorage.removeItem(this.taslakAd(s.yol)); const i = this.acik.indexOf(s); this.acik.splice(i, 1);
    if (this.simdi === s) this.sec(this.acik[Math.min(i, this.acik.length - 1)] || null); else this.ciz(); this.oturumYaz();
  },
  async sekmeMenu(s) {
    if (!s.belge) return;
    const c = await sec(s.yol, [["gecmis", "Eski hâlleri"], ["bul", "Bul ve değiştir"], ["satir", "Satıra git"], ["sar", this.cm.getOption("lineWrapping") ? "Uzun satırları kaydırarak göster" : "Uzun satırları alta sar"], ["buyuk", "Yazıyı büyüt"], ["kucuk", "Yazıyı küçült"], ["yenile", "Diskten yeniden oku", "Kaydedilmemiş yazdıkların gider"]]);
    if (c === "gecmis") this.gecmis(s.yol); if (c === "bul") this.bulAc(); if (c === "satir") this.satiraGit();
    if (c === "sar") { const y = !this.cm.getOption("lineWrapping"); this.cm.setOption("lineWrapping", y); localStorage.setItem("sar", y ? "1" : "0"); }
    if (c === "buyuk" || c === "kucuk") { this.boyut(+localStorage.getItem("yaziBoyu") + (c === "buyuk" ? 1 : -1)); this.sekmeMenu(s); }
    if (c === "yenile") this.disktenOku(s);
  },
  async disktenOku(s) { await dene(async () => { const m = await Kabuk.dosya.oku(s.yol, P()), b = await Kabuk.dosya.bilgi(s.yol, P()), k = s.belge.getCursor(); s.belge.setValue(m); s.belge.setCursor(k); s.disk = b.degisim; s.temiz = s.belge.changeGeneration(true); this.bitti(s); }); },
  /* Atölye'ye dönünce: uygulama dosyayı değiştirdiyse ve sen dokunmadıysan yenisini göster */
  async diskeBak() { for (const s of this.acik.slice()) { if (!s.belge) continue; try { const b = await Kabuk.dosya.bilgi(s.yol, P()); if (b && b.degisim !== s.disk && !this.kirli(s)) await this.disktenOku(s); } catch (e) {} } },
  silindi(y) { this.acik = this.acik.filter(s => { const g = s.yol === y || s.yol.startsWith(y + "/"); if (g) localStorage.removeItem(this.taslakAd(s.yol)); return !g; }); if (!this.acik.includes(this.simdi)) this.sec(this.acik[0] || null); else this.ciz(); },
  tasindi(a, b) { this.taslakYaz(); for (const s of this.acik) if (s.yol === a || s.yol.startsWith(a + "/")) { localStorage.removeItem(this.taslakAd(s.yol)); s.yol = b + s.yol.slice(a.length); if (s === this.simdi && s.belge) this.cm.setOption("mode", this.kip(s.yol)); } this.taslakYaz(); this.ciz(); this.oturumYaz(); },
  oturumYaz() { if (D.proje) localStorage.setItem("oturum:" + D.proje, JSON.stringify({ y: this.acik.map(s => s.yol), s: this.acikYol() })); },
  async projeDegisti() {
    this.acik = []; this.simdi = null; this.ciz(); if (!D.proje) return;
    let o; try { o = JSON.parse(localStorage.getItem("oturum:" + D.proje)); } catch (e) {} if (!o) return;
    const b = D.bolum; for (const y of o.y) { try { if (await Kabuk.dosya.var(y, P())) await this.ac(y); } catch (e) {} } const s = this.acik.find(x => x.yol === o.s); if (s) this.sec(s); bolumAc(b);
  },

  /* ---- sözdizimi denetimi: kodu çalıştırmadan okutur, hatanın satırını bulur */
  async denetle(s) {
    this.hataGizle(); const m = s.belge.getValue(), u = s.yol.split(".").pop().toLowerCase(); let h = null;
    if (u === "json" || u === "webmanifest") { try { if (m.trim()) JSON.parse(m); } catch (e) { const p = /position (\d+)/.exec(e.message), l = /line (\d+)/.exec(e.message); h = { satir: l ? +l[1] : p ? m.slice(0, +p[1]).split("\n").length : 0, metin: "JSON hatalı: " + e.message.replace(/ in JSON.*| \(line.*/, "") }; } }
    if (u === "js" || u === "cjs" || u === "mjs") h = jsDenetle(m);
    if (!h || s !== this.simdi) return h;
    const c = $("hataCubuk"); c.hidden = false; c.textContent = "Kaydedildi ama kodda hata var" + (h.satir ? ", satır " + h.satir : "") + ": " + h.metin; c.onclick = () => { if (h.satir) { this.cm.setCursor(h.satir - 1, 0); this.cm.scrollIntoView(null, 120); } };
    if (h.satir) this.isaret(h.satir - 1, "hataSatir"); return h;
  },
  isaret(n, sinif, ms) { const t = this.cm.addLineClass(n, "background", sinif); if (ms) setTimeout(() => this.cm.removeLineClass(t, "background", sinif), ms); else this._hs = [t, sinif]; },
  hataGizle() { $("hataCubuk").hidden = true; if (this._hs) { try { this.cm.removeLineClass(this._hs[0], "background", this._hs[1]); } catch (e) {} this._hs = null; } },

  /* ---- bul ve değiştir */
  bulAc() { const s = this.cm.getSelection(); $("bulCubuk").hidden = false; if (s && !s.includes("\n")) $("bulMetin").value = s; $("bulMetin").focus(); $("bulMetin").select(); this.bul(); },
  bulKapat() { $("bulCubuk").hidden = true; this.bulIz.forEach(i => i.clear()); this.bulIz = []; this.cm.focus(); },
  bul(sabit) {
    this.bulIz.forEach(i => i.clear()); this.bulIz = []; const m = $("bulMetin").value; if (!m) { $("bulBilgi").textContent = ""; return; }
    const c = this.cm.getSearchCursor(m, { line: 0, ch: 0 }, { caseFold: m === m.toLocaleLowerCase("tr") }); this.cm.operation(() => { while (c.findNext() && this.bulIz.length < 2000) this.bulIz.push(this.cm.markText(c.from(), c.to(), { className: "bulunan" })); });
    $("bulBilgi").textContent = this.bulIz.length ? this.bulIz.length + " yerde geçiyor" : "Bulunamadı"; if (this.bulIz.length && !sabit) this.bulGit(1, true);
  },
  bulGit(yon, buradan) {
    const l = this.bulIz.map(i => i.find()).filter(Boolean); if (!l.length) return; const k = this.cm.getCursor(buradan || yon < 0 ? "from" : "to"), f = CodeMirror.cmpPos;
    let i = yon > 0 ? l.findIndex(x => f(x.from, k) >= 0) : l.length - 1 - l.slice().reverse().findIndex(x => f(x.to, k) <= 0); if (i < 0 || i >= l.length) i = yon > 0 ? 0 : l.length - 1;
    this.cm.setSelection(l[i].from, l[i].to); this.cm.scrollIntoView({ from: l[i].from, to: l[i].to }, 120); $("bulBilgi").textContent = i + 1 + " / " + l.length;
  },
  degis(hepsi) {
    const m = $("bulMetin").value, y = $("degisMetin").value; if (!m || !this.bulIz.length) return;
    if (hepsi) { const l = this.bulIz.map(i => i.find()).filter(Boolean).reverse(); this.cm.operation(() => l.forEach(x => this.cm.replaceRange(y, x.from, x.to))); this.bul(true); return bilgi(l.length + " yer değişti"); }
    const s = this.cm.getSelection(), kf = m === m.toLocaleLowerCase("tr"); if (kf ? s.toLocaleLowerCase("tr") === m : s === m) this.cm.replaceSelection(y); this.bul(true); this.bulGit(1);
  },
  async satiraGit() { const n = parseInt(await sor("Hangi satır?", "", { ornek: "1 - " + this.cm.lineCount() }), 10); if (n > 0) { this.cm.setCursor(Math.min(n, this.cm.lineCount()) - 1, 0); this.cm.scrollIntoView(null, 150); this.cm.focus(); } },

  /* ---- kod tamamlama: Kabuk komutları + dilin kendisi + dosyadaki kelimeler */
  oner() {
    this.cm.showHint({ completeSingle: false, hint: cm => {
      const k = cm.getCursor(), on = cm.getLine(k.line).slice(0, k.ch), m = /Kabuk\.([a-zA-Z]*)(?:\.([a-zA-Z0-9]*))?$/.exec(on);
      if (m) {
        const l = [], g = new Set();
        for (const c of Kabuk.komutlar) { if (c[0] === "#") continue; const [a, b] = c[0].split("."); if (m[2] === undefined) { if (a.startsWith(m[1])) g.add(a); } else if (a === m[1] && b.startsWith(m[2])) l.push({ text: b + "(" + c[1].filter(x => !/\?|\.\.\./.test(x)).join(", ") + ")", ac: c[2] }); }
        g.forEach(x => l.push({ text: x + "." })); l.forEach(o => o.render = (e, _, x) => { e.textContent = x.text; if (x.ac) ek(e, "small", x.ac); });
        return { list: l, from: CodeMirror.Pos(k.line, k.ch - (m[2] === undefined ? m[1] : m[2]).length), to: k };
      }
      const y = cm.getHelper(k, "hint"), a = y && y !== CodeMirror.hint.anyword ? y(cm, {}) : null, w = CodeMirror.hint.anyword(cm, { word: /[\p{L}\d_$]+/u, range: 800 });
      if (!a || !a.list.length) return w; const v = new Set(a.list.map(x => x.text || x)); return { from: a.from, to: a.to, list: a.list.concat(CodeMirror.cmpPos(a.from, w.from) === 0 ? w.list.filter(x => !v.has(x)) : []) };
    } });
  },

  /* ---- yazı olmayan dosyalar */
  onizle(s) {
    const k = $("onizleme"), u = s.yol.split(".").pop().toLowerCase(); if (k.dataset.y === s.yol + s.bilgi.degisim) return; k.dataset.y = s.yol + s.bilgi.degisim; k.textContent = "";
    const tur = /^(png|jpe?g|gif|webp|avif|ico|bmp)$/.test(u) ? "img" : /^(mp3|wav|ogg|m4a|opus|flac)$/.test(u) ? "audio" : /^(mp4|webm)$/.test(u) ? "video" : null;
    ek(k, "p", s.yol); ek(k, "p", boy(s.bilgi.boyut) + (s.buyuk ? ". Düzenlemek için fazla büyük." : ""), "s");
    if (tur && s.bilgi.boyut < 30 * 1048576) Kabuk.dosya.okuIkili(s.yol, P()).then(b => { const e = ek(null, tur); if (tur !== "img") e.controls = true; e.src = URL.createObjectURL(new Blob([b], { type: tur === "img" ? "image/" + u.replace("jpg", "jpeg") : tur + "/" + u })); k.appendChild(e); }).catch(e => ek(k, "p", e.message));
    else if (!tur) dugme(k, "Başka uygulamayla aç", () => dene(() => Kabuk.dosya.baskaylaAc(s.yol, P())));
  },

  /* ---- eski hâller */
  async gecmis(yol) {
    const l = await dene(() => Kabuk.gecmis.dosya(yol, P())); if (!Array.isArray(l)) return; if (!l.length) return bilgi("Bu dosyanın eski hâli yok. Her kayıttan önce bir tane saklanır.", true);
    const an = await sec(adi(yol) + ": eski hâller", l.map(x => [x.an, zaman(x.an), boy(x.boyut) + (x.kim ? ", değiştiren: " + x.kim : "")])); if (!an) return;
    await dene(async () => {
      const eski = await Kabuk.gecmis.oku(yol, an, P()), s = this.acik.find(x => x.yol === yol), simdi = s && s.belge ? s.belge.getValue() : await Kabuk.dosya.var(yol, P()) ? await Kabuk.dosya.oku(yol, P()) : "";
      if (!(await farkPencere(adi(yol) + ", " + zaman(an), simdi, eski, "Bu hâle dön"))) return;
      await Kabuk.gecmis.don(yol, an, P()); if (s && s.belge) await this.disktenOku(s); Dosyalar.yukle(); bilgi("Geri döndü. Önceki hâl de saklandı.");
    });
  }
};

/* Kod bir işlevin içine konur ve hiç çağrılmaz; yalnızca okunur. */
function jsDenetle(m) {
  if (/^\s*(import\s*[\w{*"'(]|export\s)/m.test(m)) m = m.replace(/^(\s*)import\s*(?:[\w$*{][^;'"]*from\s*)?(['"])[^'"\n]*\2\s*;?/gm, a => a.replace(/[^\n]/g, " ")).replace(/^(\s*)export\s+default\s+/gm, "$1void ").replace(/^(\s*)export\s*\{[^}]*\}(\s*from\s*['"][^'"]*['"])?\s*;?/gm, a => a.replace(/[^\n]/g, " ")).replace(/^(\s*)export\s*\*[^\n]*/gm, "$1").replace(/^(\s*)export\s+/gm, "$1").replace(/import\.meta/g, "({}).a_");
  let h = null; window.__denetim = true; const f = e => { const n = m.replace(/\s+$/, "").split("\n").length, t = String(e.message).replace(/^(Uncaught )?(SyntaxError: )?(Failed to execute '\w+' on '\w+': )?/, ""); h = e.lineno > n ? { satir: n, metin: "kod yarım kalmış, kapanmamış bir ( [ { ya da ` var" } : { satir: Math.max(1, e.lineno), metin: hataTr(t) }; e.preventDefault(); e.stopImmediatePropagation(); };
  const s = document.createElement("script"); s.textContent = "(async function(){" + m.replace(/^#!.*/, "") + "\n});"; window.addEventListener("error", f, true); document.head.appendChild(s); s.remove(); window.removeEventListener("error", f, true); window.__denetim = false; return h;
}

const hataTr = t => [[/^Unexpected token '(.*)'$/, "beklenmeyen $1"], [/^Unexpected identifier '(.*)'$/, "beklenmeyen kelime $1 (öncesinde virgül, işlem ya da ; eksik olabilir)"], [/^Unexpected (string|number|template string)$/, "beklenmeyen değer (öncesinde virgül ya da + eksik olabilir)"], [/^Invalid or unexpected token$/, "kapanmamış tırnak ya da tanınmayan işaret"], [/^missing \) after argument list$/, ") eksik ya da virgül unutulmuş"], [/^Identifier '(.*)' has already been declared$/, "$1 iki kez tanımlanmış"], [/^Unexpected end of input$/, "kod yarım kalmış"], [/^Assignment to constant variable\.?$/, "const değiştirilemez"]].reduce((m, [a, b]) => m === t && a.test(t) ? t.replace(a, b) : m, t);

/* Satır farkı: baştaki ve sondaki aynı satırları atar, kalanı karşılaştırır */
function fark(a, b) {
  a = a.split("\n"); b = b.split("\n"); let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j), r = [];
  if (x.length * y.length > 4e6) { x.forEach((s, n) => r.push(["e", i + n + 1, s])); y.forEach((s, n) => r.push(["a", i + n + 1, s])); return r; }
  const w = y.length + 1, t = new Uint32Array((x.length + 1) * w); for (let p = x.length - 1; p >= 0; p--) for (let q = y.length - 1; q >= 0; q--) t[p * w + q] = x[p] === y[q] ? t[(p + 1) * w + q + 1] + 1 : Math.max(t[(p + 1) * w + q], t[p * w + q + 1]);
  let p = 0, q = 0; while (p < x.length || q < y.length) { if (p < x.length && q < y.length && x[p] === y[q]) { r.push(["", i + q + 1, y[q]]); p++; q++; } else if (q >= y.length || (p < x.length && t[(p + 1) * w + q] >= t[p * w + q + 1])) { r.push(["e", i + p + 1, x[p]]); p++; } else { r.push(["a", i + q + 1, y[q]]); q++; } }
  return r;
}
function farkPencere(baslik, a, b, evet) {
  return pencere((p, k) => {
    ek(p, "h3", baslik); const f = fark(a, b), d = f.filter(x => x[0]); if (!d.length) ek(p, "p", "Şimdiki hâliyle aynı.", "s");
    else { ek(p, "p", f.filter(x => x[0] === "a").length + " satır eklenir, " + f.filter(x => x[0] === "e").length + " satır çıkar.", "s"); const e = ek(p, "pre"); e.style.maxHeight = "50vh"; e.style.overflow = "auto"; let ara = 0; f.slice(0, 3000).forEach((x, i) => { const yakin = x[0] || f.slice(Math.max(0, i - 2), i + 3).some(z => z[0]); if (!yakin) { if (!ara++) ek(e, "div", "···", "n"); return; } ara = 0; ek(e, "div", (x[0] === "a" ? "+ " : x[0] === "e" ? "- " : "  ") + x[2], x[0]); }); }
    const r = ek(p, "div", null, "sira"); dugme(r, "Kapat", () => k(false)); if (evet && d.length) dugme(r, evet, () => k(true), "ana");
  });
}
