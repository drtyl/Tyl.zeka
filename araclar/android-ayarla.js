// GitHub Actions'ta "npx cap add android"dan sonra çalışır: izinler, sürüm numarası, simge.
const fs = require("fs"), path = require("path");
const app = path.join(__dirname, "..", "android", "app");
// 1) İzinler: eski Android'lerde (10 ve altı) Belgeler klasörüne yedek yazabilmek için
const mf = path.join(app, "src", "main", "AndroidManifest.xml");
let m = fs.readFileSync(mf, "utf8");
if (!m.includes("WRITE_EXTERNAL_STORAGE")) m = m.replace(/<application/, '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />\n    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />\n\n    <application');
// Bildirim, tam zamanlı hatırlatma ve mikrofon izinleri; ses tanıma servisine erişim (Android 11+)
for (const izin of ["POST_NOTIFICATIONS", "SCHEDULE_EXACT_ALARM", "RECORD_AUDIO"])
  if (!m.includes("android.permission." + izin)) m = m.replace(/<application/, '<uses-permission android:name="android.permission.' + izin + '" />\n    <application');
if (!m.includes("android.speech.RecognitionService")) m = m.replace(/<application/, '<queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n        <intent>\n            <action android:name="android.intent.action.TTS_SERVICE" />\n        </intent>\n    </queries>\n\n    <application');
if (!m.includes("requestLegacyExternalStorage")) m = m.replace(/<application/, '<application android:requestLegacyExternalStorage="true"');
fs.writeFileSync(mf, m);
// 2) Sürüm numarası: her derlemede bir artar (yeni APK eskisinin üzerine kurulabilsin)
const bg = path.join(app, "build.gradle");
const no = parseInt(process.env.GITHUB_RUN_NUMBER || "1", 10);
let g = fs.readFileSync(bg, "utf8");
g = g.replace(/versionCode\s+\d+/, "versionCode " + no).replace(/versionName\s+"[^"]*"/, 'versionName "1.' + no + '"');
fs.writeFileSync(bg, g);
// 3) Simge
const res = path.join(app, "src", "main", "res"), kaynak = path.join(__dirname, "..", "android-ikon");
fs.rmSync(path.join(res, "mipmap-anydpi-v26"), { recursive: true, force: true });
for (const d of fs.readdirSync(kaynak)) for (const f of fs.readdirSync(path.join(kaynak, d))) {
  fs.mkdirSync(path.join(res, d), { recursive: true });
  fs.copyFileSync(path.join(kaynak, d, f), path.join(res, d, f));
}
console.log("Android ayarlandı: sürüm " + no);
