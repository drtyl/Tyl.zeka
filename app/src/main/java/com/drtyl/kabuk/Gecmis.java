package com.drtyl.kabuk;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Hiçbir şey geri dönülmez şekilde kaybolmasın diye üç katman:
 *  1) Dosya geçmişi: her kayıttan önce eski hâl saklanır.
 *  2) Çöp kutusu: silinen dosyalar 30 gün durur.
 *  3) Anlık kopya: bütün projenin o anki hâli. Sorunsuz açılan her yeni hâl "sağlam" diye işaretlenir.
 * Projedeki "veri" klasörü (hafıza, deneyim gibi büyüyen bilgiler) anlık kopyaya girmez: kod eski hâline dönse de öğrenilenler kalır.
 */
final class Gecmis {
    private Gecmis() {}

    static final String VERI = "veri";
    private static final long DOSYA_SINIRI = 3L * 1024 * 1024;
    static final long KOPYA_SINIRI = 25L * 1024 * 1024;
    static final String UYGULAMA = "uygulama";
    private static final int DOSYA_BASINA = 40, KOPYA_ADEDI = 14;
    private static final long COP_OMRU = 30L * 24 * 3600 * 1000;

    private static File kok(Context c, String proje, String tur) {
        return Ortak.klasor(new File(new File(new File(c.getFilesDir(), "gecmis"), proje), tur));
    }

    // ------------------------------------------------------------ 1) dosya geçmişi

    static synchronized void sakla(Context c, String proje, String yol, File mevcut, String kim) {
        try {
            if (!mevcut.isFile() || mevcut.length() > DOSYA_SINIRI) return;
            File k = Ortak.klasor(new File(kok(c, proje, "dosya"), Ortak.ozet(yol)));
            File[] eski = surumler(k);
            if (UYGULAMA.equals(kim) && eski.length > 0 && System.currentTimeMillis() - an(eski[eski.length - 1]) < 60000) {
                String son = "";
                try { son = Ortak.metin(new File(k, an(eski[eski.length - 1]) + ".k")); } catch (IOException ignored) {}
                if (UYGULAMA.equals(son)) return;            // sık sık kendini kaydeden dosya, elle yazılmış eski hâlleri listeden atmasın
            }
            byte[] veri = Ortak.oku(mevcut);
            if (eski.length > 0 && Arrays.equals(Ortak.oku(eski[eski.length - 1]), veri)) return;
            long t = System.currentTimeMillis();
            while (new File(k, t + ".s").exists()) t++;
            Ortak.yaz(new File(k, t + ".s"), veri);
            Ortak.yaz(new File(k, t + ".k"), kim == null ? "" : kim);
            Ortak.yaz(new File(k, "yol"), yol);
            for (int i = 0; i <= eski.length - DOSYA_BASINA; i++) surumSil(eski[i]);
        } catch (IOException e) { Kayit.yaz(c, proje, "uyari", "Eski hâl saklanamadı: " + Ortak.hata(e), "kabuk"); }
    }

    private static void surumSil(File s) {
        s.delete();
        new File(s.getParentFile(), s.getName().replace(".s", ".k")).delete();
    }

    private static File[] surumler(File k) {
        File[] l = k.listFiles((d, n) -> n.endsWith(".s"));
        if (l == null) return new File[0];
        Arrays.sort(l, Comparator.comparingLong(Gecmis::an));
        return l;
    }

    private static long an(File f) {
        try { return Long.parseLong(f.getName().replaceAll("[^0-9].*$", "")); } catch (NumberFormatException e) { return 0; }
    }

    static JSONArray dosyaGecmisi(Context c, String proje, String yol) throws JSONException {
        File k = new File(kok(c, proje, "dosya"), Ortak.ozet(yol));
        File[] l = surumler(k);
        JSONArray a = new JSONArray();
        for (int i = l.length - 1; i >= 0; i--) {
            String kim = "";
            try { kim = Ortak.metin(new File(k, an(l[i]) + ".k")); } catch (IOException ignored) {}
            a.put(new JSONObject().put("an", an(l[i])).put("boyut", l[i].length()).put("kim", kim));
        }
        return a;
    }

    static byte[] eskiHal(Context c, String proje, String yol, long an) throws IOException {
        File f = new File(new File(kok(c, proje, "dosya"), Ortak.ozet(yol)), an + ".s");
        if (!f.isFile()) throw new IOException("Bu sürüm artık yok");
        return Ortak.oku(f);
    }

    // ------------------------------------------------------------ 2) çöp kutusu

    static synchronized void copeAt(Context c, String proje, String yol, File f) throws IOException, JSONException {
        File k = kok(c, proje, "cop");
        long t = System.currentTimeMillis();
        while (new File(k, t + ".v").exists()) t++;
        Ortak.yaz(new File(k, t + ".b"), new JSONObject().put("yol", yol).put("klasor", f.isDirectory()).toString());
        Ortak.tasi(f, new File(k, t + ".v"));
        File[] l = k.listFiles();
        if (l != null) for (File x : l) if (an(x) < t - COP_OMRU) Ortak.sil(x);
    }

    static JSONArray cop(Context c, String proje) throws JSONException {
        File[] l = kok(c, proje, "cop").listFiles((d, n) -> n.endsWith(".b"));
        JSONArray a = new JSONArray();
        if (l == null) return a;
        Arrays.sort(l, (x, y) -> Long.compare(an(y), an(x)));
        for (File b : l) {
            File v = new File(b.getParentFile(), an(b) + ".v");
            if (v.exists()) a.put(Ortak.json(b).put("an", an(b)).put("boyut", Ortak.boyut(v)));
        }
        return a;
    }

    static synchronized String copten(Context c, String proje, long an) throws IOException {
        File k = kok(c, proje, "cop"), v = new File(k, an + ".v"), b = new File(k, an + ".b");
        if (!v.exists()) throw new IOException("Çöp kutusunda yok");
        String yol = Ortak.json(b).optString("yol", v.getName()), y = yol;
        for (int i = 2; Depo.coz(c, proje, y).dosya.exists(); i++) {
            int n = yol.lastIndexOf('.');
            y = n > yol.lastIndexOf('/') + 1 ? yol.substring(0, n) + "-" + i + yol.substring(n) : yol + "-" + i;
        }
        Ortak.tasi(v, Depo.coz(c, proje, y).dosya);
        b.delete();
        return y;
    }

    static synchronized void copuBosalt(Context c, String proje) throws IOException { Ortak.sil(kok(c, proje, "cop")); }

    // ------------------------------------------------------------ 3) anlık kopyalar

    /** Projenin parmak izi: bir dosya değişince değişir. */
    static String iz(Context c, String proje) {
        StringBuilder b = new StringBuilder();
        izle(new File(Projeler.kok(c), proje), "", b);
        return Ortak.ozet(b.toString());
    }

    private static void izle(File k, String on, StringBuilder b) {
        File[] l = k.listFiles();
        if (l == null) return;
        Arrays.sort(l);
        for (File f : l) {
            if (Depo.gizli(f) || (on.isEmpty() && f.getName().equals(VERI))) continue;
            b.append(on).append(f.getName()).append('|');
            if (f.isDirectory()) izle(f, on + f.getName() + "/", b);
            else b.append(f.length()).append('|').append(f.lastModified()).append('\n');
        }
    }

    static synchronized long kopyaAl(Context c, String proje, String neden, boolean saglam) throws IOException, JSONException {
        File k = kok(c, proje, "kopya");
        String iz = iz(c, proje);
        JSONArray var = kopyalar(c, proje);
        if (var.length() > 0) {                          // hiçbir şey değişmediyse yenisini açma
            JSONObject s = var.getJSONObject(0);
            if (iz.equals(s.optString("iz"))) {
                if (saglam && !s.optBoolean("saglam")) {
                    s.put("saglam", true);
                    Ortak.yaz(new File(k, s.getLong("an") + ".json"), s.toString());
                }
                return s.getLong("an");
            }
        }
        long t = System.currentTimeMillis();
        File gecici = new File(k, t + ".tmp");
        List<String> atlanan;
        try (FileOutputStream o = new FileOutputStream(gecici)) {
            atlanan = Zipci.paketle(Projeler.klasor(c, proje), o, KOPYA_SINIRI, VERI);
        } catch (IOException e) { gecici.delete(); throw e; }
        if (!gecici.renameTo(new File(k, t + ".zip"))) throw new IOException("Kopya yazılamadı");
        Ortak.yaz(new File(k, t + ".json"), new JSONObject().put("an", t).put("neden", neden).put("saglam", saglam).put("iz", iz)
                .put("boyut", new File(k, t + ".zip").length()).put("atlanan", new JSONArray(atlanan)).toString());
        temizle(c, proje);
        return t;
    }

    private static void temizle(Context c, String proje) throws JSONException {
        File k = kok(c, proje, "kopya");
        JSONArray l = kopyalar(c, proje);
        int kalan = 0, saglam = 0;
        for (int i = 0; i < l.length(); i++) {
            JSONObject o = l.getJSONObject(i);
            boolean tut = kalan < KOPYA_ADEDI || (o.optBoolean("saglam") && saglam < 3);
            if (o.optBoolean("saglam") && tut) saglam++;
            if (tut) { kalan++; continue; }
            new File(k, o.getLong("an") + ".zip").delete();
            new File(k, o.getLong("an") + ".json").delete();
        }
    }

    static JSONArray kopyalar(Context c, String proje) throws JSONException {
        File k = kok(c, proje, "kopya");
        File[] l = k.listFiles((d, n) -> n.endsWith(".zip"));
        JSONArray a = new JSONArray();
        if (l == null) return a;
        Arrays.sort(l, (x, y) -> Long.compare(an(y), an(x)));
        for (File f : l) {
            JSONObject o = Ortak.json(new File(k, an(f) + ".json"));
            if (!o.has("an")) o.put("an", an(f)).put("boyut", f.length()).put("neden", "");
            a.put(o);
        }
        return a;
    }

    /** Kopyaya döner. Önce şimdiki hâlin kopyasını alır. Kopyaya girmemiş büyük dosyalara (ör. model) dokunmaz. */
    static synchronized void kopyayaDon(Context c, String proje, long an) throws IOException, JSONException {
        File k = kok(c, proje, "kopya"), z = new File(k, an + ".zip");
        if (!z.isFile()) throw new IOException("Bu kopya artık yok");
        File guvenli = new File(c.getCacheDir(), "don-" + an + ".zip");
        Ortak.kopyala(z, guvenli);                        // yeni kopya alınırken eskisi temizlenebilir
        File yeni = new File(c.getCacheDir(), "don-" + an);
        try {
            Set<String> buyuk = new HashSet<>();
            JSONArray at = Ortak.json(new File(k, an + ".json")).optJSONArray("atlanan");
            if (at != null) for (int i = 0; i < at.length(); i++) buyuk.add(at.getString(i));
            Ortak.klasor(yeni);
            try (InputStream g = new FileInputStream(guvenli)) { Zipci.ac(g, yeni, new File(c.getCacheDir(), "don-ac"), false); }
            kopyaAl(c, proje, "Geri dönmeden önce", false);
            File p = Projeler.klasor(c, proje);
            bosalt(p, "", buyuk);
            Ortak.kopyala(yeni, p);
            File j = new File(k, an + ".json");           // artık bu kopyanın aynısıyız
            if (j.isFile()) Ortak.yaz(j, Ortak.json(j).put("iz", iz(c, proje)).toString());
        } finally {
            guvenli.delete();
            if (yeni.exists()) Ortak.sil(yeni);
        }
    }

    private static void bosalt(File k, String on, Set<String> buyuk) throws IOException {
        File[] l = k.listFiles();
        if (l == null) return;
        for (File f : l) {
            String y = on + f.getName();
            if (y.equals(VERI)) continue;
            if (f.isDirectory()) { bosalt(f, y + "/", buyuk); File[] ic = f.listFiles(); if (ic != null && ic.length == 0) f.delete(); }
            else if (!buyuk.contains(y) && f.length() <= KOPYA_SINIRI) Ortak.sil(f);
        }
    }

    static long sonSaglam(Context c, String proje) {
        try {
            JSONArray l = kopyalar(c, proje);
            String simdi = iz(c, proje);
            for (int i = 0; i < l.length(); i++) {
                JSONObject o = l.getJSONObject(i);
                if (o.optBoolean("saglam") && !simdi.equals(o.optString("iz"))) return o.getLong("an");
            }
        } catch (JSONException ignored) {}
        return 0;
    }

    static void projeSil(Context c, String proje) throws IOException {
        File g = new File(new File(c.getFilesDir(), "gecmis"), proje);
        if (g.exists()) Ortak.sil(g);
    }
}
