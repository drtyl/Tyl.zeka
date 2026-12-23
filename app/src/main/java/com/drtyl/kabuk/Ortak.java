package com.drtyl.kabuk;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;

/** Her yerde kullanılan küçük araçlar. Yazmalar bölünmezdir: ya tamamı yazılır ya hiçbiri. */
final class Ortak {
    private Ortak() {}

    /** Kabuğun kendi ayarları (projelerden ayrı). */
    static File kabuk(Context c) { return klasor(new File(c.getFilesDir(), "kabuk")); }

    static File klasor(File f) {
        if (!f.isDirectory()) f.mkdirs();
        return f;
    }

    static byte[] oku(File f) throws IOException {
        try (InputStream g = new FileInputStream(f)) { return hepsi(g); }
    }

    static byte[] hepsi(InputStream g) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        aktar(g, b);
        return b.toByteArray();
    }

    static long aktar(InputStream g, OutputStream c) throws IOException {
        byte[] t = new byte[65536];
        long n = 0;
        int k;
        while ((k = g.read(t)) > 0) { c.write(t, 0, k); n += k; }
        return n;
    }

    /** Önce yanına yazar, diske işler, sonra yerine geçirir. Yazarken telefon kapansa da eski dosya sağlam kalır. */
    static void yaz(File f, byte[] veri) throws IOException {
        klasor(f.getAbsoluteFile().getParentFile());
        File gecici = File.createTempFile(".yaz", ".tmp", f.getAbsoluteFile().getParentFile());
        try {
            try (FileOutputStream c = new FileOutputStream(gecici)) {
                c.write(veri);
                c.getFD().sync();
            }
            Files.move(gecici.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            if (gecici.exists()) gecici.delete();
        }
    }

    static void yaz(File f, String metin) throws IOException { yaz(f, metin.getBytes(StandardCharsets.UTF_8)); }

    static String metin(File f) throws IOException { return new String(oku(f), StandardCharsets.UTF_8); }

    static JSONObject json(File f) {
        try { return new JSONObject(metin(f)); } catch (IOException | JSONException e) { return new JSONObject(); }
    }

    static JSONArray jsonDizi(File f) {
        try { return new JSONArray(metin(f)); } catch (IOException | JSONException e) { return new JSONArray(); }
    }

    static void sil(File f) throws IOException {
        if (Files.isSymbolicLink(f.toPath())) { Files.delete(f.toPath()); return; }
        File[] ic = f.listFiles();
        if (ic != null) for (File i : ic) sil(i);
        if (f.exists() && !f.delete()) throw new IOException("Silinemedi: " + f.getName());
    }

    static void kopyala(File a, File b) throws IOException {
        if (a.isDirectory()) {
            klasor(b);
            File[] ic = a.listFiles();
            if (ic != null) for (File i : ic) kopyala(i, new File(b, i.getName()));
            return;
        }
        klasor(b.getAbsoluteFile().getParentFile());
        try (InputStream g = new FileInputStream(a); OutputStream c = new FileOutputStream(b)) { aktar(g, c); }
    }

    static void tasi(File a, File b) throws IOException {
        klasor(b.getAbsoluteFile().getParentFile());
        try {
            Files.move(a.toPath(), b.toPath(), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {          // farklı disk alanı ya da dolu klasör
            kopyala(a, b);
            sil(a);
        }
    }

    static long boyut(File f) {
        if (f.isFile()) return f.length();
        long n = 0;
        File[] ic = f.listFiles();
        if (ic != null) for (File i : ic) n += boyut(i);
        return n;
    }

    static String ozet(String s) {
        try {
            byte[] b = MessageDigest.getInstance("SHA-1").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder y = new StringBuilder();
            for (byte x : b) y.append(String.format("%02x", x));
            return y.toString();
        } catch (Exception e) { return Integer.toHexString(s.hashCode()); }
    }

    static String hata(Throwable t) {
        while (t.getCause() != null && (t instanceof java.lang.reflect.InvocationTargetException || t instanceof java.util.concurrent.ExecutionException)) t = t.getCause();
        String m = t.getMessage();
        if (t instanceof java.io.FileNotFoundException) return "Dosya bulunamadı ya da açılamadı" + (m == null ? "" : ": " + m);
        if (t instanceof SecurityException) return "İzin yok" + (m == null ? "" : ": " + m);
        return m == null || m.isEmpty() ? t.getClass().getSimpleName() : m;
    }
}
