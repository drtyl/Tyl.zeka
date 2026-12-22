package com.drtyl.kabuk;

import android.content.Context;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;

/** Konsol: çalışan projenin yazdıkları ve hataları. Atölye ayrı süreçte olduğu için dosya üzerinden okur. */
final class Kayit {
    private Kayit() {}

    private static final long SINIR = 1024 * 1024;

    static File dosya(Context c, String proje) {
        return new File(Ortak.klasor(new File(c.getFilesDir(), "kayit")), (Projeler.gecerli(proje) ? proje : "kabuk") + ".log");
    }

    static synchronized void yaz(Context c, String proje, String duzey, String metin, String yer) {
        try {
            File f = dosya(c, proje);
            if (f.length() > SINIR) {                      // son yarısını tut
                byte[] b = Ortak.oku(f);
                int i = b.length / 2;
                while (i < b.length && b[i] != '\n') i++;
                Ortak.yaz(f, java.util.Arrays.copyOfRange(b, Math.min(i + 1, b.length), b.length));
            }
            if (metin != null && metin.length() > 8000) metin = metin.substring(0, 8000) + " …";
            String s = new JSONObject().put("an", System.currentTimeMillis()).put("d", duzey).put("m", metin).put("y", yer).toString() + "\n";
            try (FileOutputStream o = new FileOutputStream(f, true)) { o.write(s.getBytes(StandardCharsets.UTF_8)); }
        } catch (IOException | JSONException ignored) {}
    }

    /** bas'tan sonrasını verir; dosya kısaldıysa baştan başlar. */
    static JSONObject oku(Context c, String proje, long bas) throws IOException, JSONException {
        File f = dosya(c, proje);
        long n = f.length();
        if (bas > n || bas < 0) bas = 0;
        if (n - bas > 300000) bas = n - 300000;
        byte[] b = new byte[(int) (n - bas)];
        if (b.length > 0) try (RandomAccessFile r = new RandomAccessFile(f, "r")) { r.seek(bas); r.readFully(b); }
        return new JSONObject().put("son", n).put("metin", new String(b, StandardCharsets.UTF_8));
    }

    static void temizle(Context c, String proje) { dosya(c, proje).delete(); }
}
