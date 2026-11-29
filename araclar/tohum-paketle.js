// Başlangıç zihnini (tohum/ klasörü) tek dosyaya paketler: www/tohum.js
// Kullanım: node araclar/tohum-paketle.js
const fs = require("fs"), path = require("path");
const kok = path.join(__dirname, "..", "tohum"), D = {};
(function gez(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) gez(p); else D[path.relative(kok, p).split(path.sep).join("/")] = fs.readFileSync(p, "utf8"); } })(kok);
fs.writeFileSync(path.join(__dirname, "..", "www", "tohum.js"), "// Otomatik üretildi (araclar/tohum-paketle.js): zihnin ilk hali. Elle düzenlemeyin; tohum/ klasörünü düzenleyip yeniden paketleyin.\nself.TOHUM = " + JSON.stringify(D) + ";\n");
console.log(Object.keys(D).length + " dosya paketlendi.");
