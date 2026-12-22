"use strict";
/* Çalışan uygulamanın yazdıkları */
const Konsol = {
  son: 0, satirlar: [], suz: false, gorulen: 0,
  async cek() {
    if (!D.proje || document.hidden) return; const p = D.proje; let r; try { r = await Kabuk.kayit.oku(this.son, P()); } catch (e) { return; }
    if (p !== D.proje || r.son === this.son) return; if (r.son < this.son) this.satirlar = [];
    this.son = r.son; const y = r.metin.split("\n").filter(Boolean).map(s => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
    this.satirlar = this.satirlar.concat(y).slice(-800); if (D.bolum === "konsol") { this.ciz(); this.goruldu(); } this.say();
  },
  say() { const n = this.satirlar.filter(s => s.d === "hata" && s.an > this.gorulen).length; $("hataSay").hidden = !n; $("hataSay").textContent = n > 99 ? "99+" : n; },
  goruldu() { this.gorulen = Date.now(); localStorage.setItem("konsolGor:" + D.proje, this.gorulen); this.say(); },
  ac() { this.ciz(true); this.goruldu(); this.cek(); },
  ciz(alta) {
    const k = $("konsol"), dip = alta || k.scrollHeight - k.scrollTop - k.clientHeight < 60, l = this.suz ? this.satirlar.filter(s => s.d === "hata" || s.d === "uyari") : this.satirlar; k.textContent = "";
    if (!l.length) { ek(ek(k, "div", null, "bos"), "p", this.suz ? "Hata yok." : "Henüz bir şey yazılmadı. Kodunda console.log kullan, çıktısı burada görünür.", "s"); return; }
    l.forEach(s => { const d = ek(k, "div", null, s.d); ek(d, "small", new Date(s.an).toLocaleTimeString("tr")); d.append(s.m || ""); const m = /^(?:arka · )?([^:]+\.(?:js|mjs|html?|css)):(\d+)$/.exec(s.y || "") || /\(([^()\s:]+\.(?:js|mjs|html?)):(\d+)\)\s*$/.exec(s.m || "") || (/^:(\d+)$/.test(s.y || "") ? [0, "", RegExp.$1] : null); if (m && m[1]) dugme(d, m[1] + ":" + m[2], () => Editor.ac(decodeURIComponent(m[1]), +m[2])); else if (s.y && s.y !== "kabuk" && s.y !== "konsol" && !/^:?\d*$/.test(s.y)) ek(d, "small", " " + s.y); });
    if (dip) k.scrollTop = k.scrollHeight;
  },
  projeDegisti() { this.son = 0; this.satirlar = []; this.gorulen = +localStorage.getItem("konsolGor:" + D.proje) || 0; if (D.bolum === "konsol") this.ciz(true); this.say(); this.cek(); }
};
$("kosForm").onsubmit = async e => { e.preventDefault(); const m = $("kosMetin").value.trim(); if (!m || !D.proje) return; $("kosMetin").value = ""; await dene(async () => { await Kabuk.cagir("kayit.yaz", P({ metin: "‹ " + m, duzey: "ayrinti", yer: "konsol" })); await cagirKos(m); }); setTimeout(() => Konsol.cek(), 300); };
const cagirKos = kod => Kabuk.cagir("kayit.kos", P({ kod }));
