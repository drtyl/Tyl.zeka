package com.drtyl.kabuk;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.Arrays;
import java.util.Locale;

/**
 * Kabuğun içindeki uygulamalar. Her proje kendi klasöründe durur ve kendi adresinde çalışır:
 * https://KIMLIK.lonca.yerel/  Biri "açılış projesi"dir, simgeye dokununca o açılır.
 * Klasördeki isteğe bağlı lonca.json: { ad, giris, tamEkran, yon, ekranAcik, disSiteler, yalitilmis }
 */
final class Projeler {
    private Projeler() {}

    static final String ALAN = ".lonca.yerel";
    static final String AYAR = "lonca.json";

    static File kok(Context c) { return Ortak.klasor(new File(c.getFilesDir(), "projeler")); }

    static boolean gecerli(String id) {
        return id != null && id.matches("[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?") && !id.equals("atolye");
    }

    static File klasor(Context c, String id) throws IOException {
        if (!gecerli(id)) throw new IOException("Geçersiz proje: " + id);
        File f = new File(kok(c), id);
        if (!f.isDirectory()) throw new IOException("Böyle bir proje yok: " + id);
        return f;
    }

    static boolean var(Context c, String id) { return gecerli(id) && new File(kok(c), id).isDirectory(); }

    static String kimlikYap(String ad) {
        String s = ad.trim().toLowerCase(new Locale("tr"))
                .replace('ç', 'c').replace('ğ', 'g').replace('ı', 'i').replace('ö', 'o').replace('ş', 's').replace('ü', 'u')
                .replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (s.length() > 36) s = s.substring(0, 36).replaceAll("-+$", "");
        return s.isEmpty() || s.equals("atolye") ? "proje" : s;
    }

    static JSONObject ayar(Context c, String id) {
        return Ortak.json(new File(new File(kok(c), id), AYAR));
    }

    /** Açılacak sayfa; yoksa null. */
    static String giris(Context c, String id) {
        if (!var(c, id)) return null;
        File k = new File(kok(c), id);
        String g = ayar(c, id).optString("giris", "").replaceAll("^/+", "");
        if (!g.isEmpty() && new File(k, g).isFile()) return g;
        for (String a : new String[]{"index.html", "index.htm"}) if (new File(k, a).isFile()) return a;
        File[] l = k.listFiles((d, n) -> n.toLowerCase(Locale.ROOT).endsWith(".html"));
        if (l == null || l.length == 0) return null;
        Arrays.sort(l);
        return l[0].getName();
    }

    static String adres(String id) { return "https://" + id + ALAN + "/"; }

    static String kimlikten(String host) {
        if (host == null || !host.endsWith(ALAN)) return null;
        return host.substring(0, host.length() - ALAN.length());
    }

    private static File durum(Context c) { return new File(Ortak.kabuk(c), "durum.json"); }

    static String etkin(Context c) {
        String e = Ortak.json(durum(c)).optString("etkin", "");
        if (var(c, e)) return e;
        File[] l = kok(c).listFiles(File::isDirectory);
        if (l == null || l.length == 0) return null;
        Arrays.sort(l);
        return l[0].getName();
    }

    static void etkinYap(Context c, String id) throws IOException, JSONException {
        klasor(c, id);
        JSONObject d = Ortak.json(durum(c));
        d.put("etkin", id);
        Ortak.yaz(durum(c), d.toString());
    }

    static String olustur(Context c, String ad) throws IOException, JSONException {
        String t = kimlikYap(ad), id = t;
        for (int i = 2; new File(kok(c), id).exists(); i++) id = t + "-" + i;
        File k = new File(kok(c), id);
        if (!k.mkdirs()) throw new IOException("Klasör açılamadı");
        Ortak.yaz(new File(k, AYAR), new JSONObject().put("ad", ad.trim()).put("giris", "index.html").toString(2));
        if (kok(c).listFiles(File::isDirectory).length == 1) etkinYap(c, id);
        return id;
    }

    static JSONArray liste(Context c) throws JSONException {
        JSONArray a = new JSONArray();
        File[] l = kok(c).listFiles(File::isDirectory);
        String e = etkin(c);
        if (l != null) {
            Arrays.sort(l);
            for (File f : l) {
                String id = f.getName();
                a.put(new JSONObject().put("id", id).put("ad", ayar(c, id).optString("ad", id)).put("etkin", id.equals(e))
                        .put("giris", giris(c, id) == null ? JSONObject.NULL : giris(c, id)).put("boyut", Ortak.boyut(f)));
            }
        }
        return a;
    }
}
