package com.drtyl.kabuk;

import android.content.Context;
import android.os.Environment;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.util.Arrays;

/**
 * Dosya deposu. Yollar:
 *   "js/ana.js"            projenin kendi dosyası
 *   "ortak:/model.gguf"    bütün projelerin gördüğü ortak klasör
 *   "telefon:/Download/a"  telefonun dosyaları (izin ister)
 *   "gecici:/a"            geçici, telefon yer açmak için silebilir
 */
final class Depo {
    private Depo() {}

    static final class Yer {
        final File kok, dosya;
        final String proje, yol;      // proje null ise geçmiş tutulmaz
        Yer(File kok, File dosya, String proje, String yol) { this.kok = kok; this.dosya = dosya; this.proje = proje; this.yol = yol; }
    }

    static File ortak(Context c) { return Ortak.klasor(new File(c.getFilesDir(), "ortak")); }

    static Yer coz(Context c, String proje, String yol) throws IOException {
        if (yol == null) yol = "";
        File kok;
        String kimin = null, y = yol;
        if (yol.startsWith("ortak:")) { kok = ortak(c); y = yol.substring(6); }
        else if (yol.startsWith("telefon:")) { kok = Environment.getExternalStorageDirectory(); y = yol.substring(8); }
        else if (yol.startsWith("gecici:")) { kok = Ortak.klasor(new File(c.getCacheDir(), "gecici")); y = yol.substring(7); }
        else { kok = Projeler.klasor(c, proje); kimin = proje; }
        y = y.replace('\\', '/').replaceAll("^/+", "");
        File f = new File(kok, y).getCanonicalFile(), k = kok.getCanonicalFile();
        if (!f.equals(k) && !f.getPath().startsWith(k.getPath() + File.separator)) throw new IOException("Klasörün dışına çıkılamaz: " + yol);
        String goreli = f.equals(k) ? "" : f.getPath().substring(k.getPath().length() + 1);
        return new Yer(k, f, kimin, goreli);
    }

    static JSONObject bilgi(File f) throws JSONException {
        return new JSONObject().put("ad", f.getName()).put("klasor", f.isDirectory())
                .put("boyut", f.isFile() ? f.length() : 0).put("degisim", f.lastModified());
    }

    static JSONArray liste(Yer y) throws IOException, JSONException {
        File[] l = y.dosya.listFiles();
        if (l == null) throw new IOException(y.dosya.exists() ? "Klasör açılamadı: " + y.yol : "Klasör yok: " + y.yol);
        Arrays.sort(l, (a, b) -> a.isDirectory() != b.isDirectory() ? (a.isDirectory() ? -1 : 1) : a.getName().compareToIgnoreCase(b.getName()));
        JSONArray a = new JSONArray();
        for (File f : l) if (!gizli(f)) a.put(bilgi(f));
        return a;
    }

    static boolean gizli(File f) { return f.getName().startsWith(".yaz") && f.getName().endsWith(".tmp"); }

    /** Bütün alt dosyalar, düz liste. */
    static JSONArray agac(Yer y) throws JSONException {
        JSONArray a = new JSONArray();
        gez(y.dosya, y.dosya.getPath().length() + 1, a, 0);
        return a;
    }

    private static void gez(File k, int kes, JSONArray a, int derin) throws JSONException {
        File[] l = k.listFiles();
        if (l == null || derin > 30) return;
        Arrays.sort(l);
        for (File f : l) {
            if (gizli(f)) continue;
            if (a.length() >= 20000) return;
            a.put(bilgi(f).put("yol", f.getPath().substring(kes)));
            if (f.isDirectory()) gez(f, kes, a, derin + 1);
        }
    }

    static void yaz(Context c, Yer y, byte[] veri, String kim) throws IOException {
        if (y.yol.isEmpty()) throw new IOException("Dosya adı yok");
        if (y.dosya.isDirectory()) throw new IOException("Bu adda bir klasör var: " + y.yol);
        if (y.proje != null) Gecmis.sakla(c, y.proje, y.yol, y.dosya, kim);
        Ortak.yaz(y.dosya, veri);
    }

    static void ekle(Yer y, byte[] veri) throws IOException {
        if (y.yol.isEmpty()) throw new IOException("Dosya adı yok");
        Ortak.klasor(y.dosya.getParentFile());
        try (FileOutputStream o = new FileOutputStream(y.dosya, true)) { o.write(veri); }
    }

    static byte[] parca(Yer y, long bas, int uzun) throws IOException {
        if (uzun < 0 || uzun > 32 * 1024 * 1024) throw new IOException("Bir seferde en çok 32 MB okunur");
        try (RandomAccessFile r = new RandomAccessFile(y.dosya, "r")) {
            long kalan = Math.max(0, r.length() - bas);
            byte[] b = new byte[(int) Math.min(uzun, kalan)];
            r.seek(bas);
            r.readFully(b);
            return b;
        }
    }

    static void sil(Context c, Yer y) throws IOException, JSONException {
        if (y.yol.isEmpty()) throw new IOException("Kök klasör silinemez");
        if (!y.dosya.exists()) throw new IOException("Böyle bir dosya yok: " + y.yol);
        if (y.proje != null) Gecmis.copeAt(c, y.proje, y.yol, y.dosya); else Ortak.sil(y.dosya);
    }

    static void tasi(Context c, Yer a, Yer b, boolean ustune) throws IOException, JSONException {
        hedefKontrol(a, b, ustune);
        if (b.dosya.exists()) sil(c, b);
        Ortak.tasi(a.dosya, b.dosya);
    }

    static void kopyala(Context c, Yer a, Yer b, boolean ustune) throws IOException, JSONException {
        hedefKontrol(a, b, ustune);
        if (b.dosya.exists()) sil(c, b);
        Ortak.kopyala(a.dosya, b.dosya);
    }

    private static void hedefKontrol(Yer a, Yer b, boolean ustune) throws IOException {
        if (a.yol.isEmpty() || b.yol.isEmpty()) throw new IOException("Kök klasör taşınamaz");
        if (!a.dosya.exists()) throw new IOException("Böyle bir dosya yok: " + a.yol);
        if (a.dosya.equals(b.dosya)) throw new IOException("Kaynak ve hedef aynı");
        if (b.dosya.getPath().startsWith(a.dosya.getPath() + File.separator)) throw new IOException("Klasör kendi içine taşınamaz");
        if (b.dosya.exists() && !ustune) throw new IOException("Bu ad zaten var: " + b.yol);
    }
}
