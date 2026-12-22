package com.drtyl.kabuk;

import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** ag.*: tarayıcı kısıtlaması olmadan internet isteği ve kaldığı yerden devam eden büyük indirme. */
final class ModAg {
    private ModAg() {}
    private static final Set<String> IPTAL = ConcurrentHashMap.newKeySet();

    static void kur(Kopru k) {
        k.is("ag.istek", (a, x) -> {
            HttpURLConnection b = ac(a, Kopru.gerek(a, "url"));
            try {
                byte[] g = a.has("govdeB64") ? Base64.decode(a.getString("govdeB64"), Base64.DEFAULT) : a.has("govde") ? a.getString("govde").getBytes(StandardCharsets.UTF_8) : null;
                b.setRequestMethod(a.optString("yontem", g == null ? "GET" : "POST").toUpperCase(java.util.Locale.ROOT));
                if (g != null) { b.setDoOutput(true); b.setFixedLengthStreamingMode(g.length); try (OutputStream o = b.getOutputStream()) { o.write(g); } }
                int kod = b.getResponseCode();
                InputStream s = kod >= 400 ? b.getErrorStream() : b.getInputStream();
                byte[] v = new byte[0];
                if (s != null) {
                    if (a.optBoolean("akis")) {                       // parça parça gelen cevap (yapay zekâ akışı gibi)
                        java.io.ByteArrayOutputStream t = new java.io.ByteArrayOutputStream();
                        try (java.io.Reader r = new java.io.InputStreamReader(s, StandardCharsets.UTF_8)) {
                            char[] c = new char[4096];
                            int n;
                            String id = a.optString("id");
                            while ((n = r.read(c)) > 0) {
                                if (IPTAL.remove(id)) throw new IOException("İptal edildi");
                                String p = new String(c, 0, n);
                                t.write(p.getBytes(StandardCharsets.UTF_8));
                                k.olay("agParca", new JSONObject().put("id", id).put("metin", p));
                            }
                        }
                        v = t.toByteArray();
                    } else try (InputStream q = s) { v = Ortak.hepsi(q); }
                }
                JSONObject r = new JSONObject().put("durum", kod).put("basliklar", basliklar(b));
                return a.optBoolean("ikili") ? r.put("govdeB64", Base64.encodeToString(v, Base64.NO_WRAP)) : r.put("govde", new String(v, StandardCharsets.UTF_8));
            } finally { b.disconnect(); }
        });
        k.is("ag.iptal", (a, x) -> { IPTAL.add(Kopru.gerek(a, "id")); return null; });
        k.is("ag.indir", (a, x) -> {
            String yol = Kopru.gerek(a, "yol"), id = a.optString("id", yol);
            Depo.Yer y = Depo.coz(k.uyg, yol.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a), yol);
            indir(k, a, y, id);
            return y.dosya.length();
        });
    }

    private static HttpURLConnection ac(JSONObject a, String url) throws IOException, JSONException {
        if (!url.startsWith("http://") && !url.startsWith("https://")) throw new IOException("Adres http ile başlamalı");
        HttpURLConnection b = (HttpURLConnection) new URL(url).openConnection();
        int z = a.optInt("zamanAsimi", 60) * 1000;
        b.setConnectTimeout(Math.min(z, 30000));
        b.setReadTimeout(z);
        JSONObject h = a.optJSONObject("basliklar");
        if (h != null) for (Iterator<String> i = h.keys(); i.hasNext(); ) { String n = i.next(); b.setRequestProperty(n, h.getString(n)); }
        return b;
    }

    private static JSONObject basliklar(HttpURLConnection b) throws JSONException {
        JSONObject o = new JSONObject();
        for (Map.Entry<String, List<String>> e : b.getHeaderFields().entrySet()) if (e.getKey() != null) o.put(e.getKey().toLowerCase(java.util.Locale.ROOT), String.join(", ", e.getValue()));
        return o;
    }

    private static void indir(Kopru k, JSONObject a, Depo.Yer y, String id) throws IOException, JSONException {
        if (y.yol.isEmpty()) throw new IOException("Dosya adı yok");
        IPTAL.remove(id);
        File t = new File(y.dosya.getPath() + ".inen");
        Ortak.klasor(t.getParentFile());
        long var = t.length();
        HttpURLConnection b = ac(a, Kopru.gerek(a, "url"));
        try {
            if (var > 0) b.setRequestProperty("Range", "bytes=" + var + "-");
            b.setRequestProperty("Accept-Encoding", "identity");
            int kod = b.getResponseCode();
            if (kod == 416) { t.delete(); throw new IOException("Yarım dosya uyuşmadı, yeniden dene"); }
            if (kod != 200 && kod != 206) throw new IOException("Sunucu cevabı: " + kod);
            boolean devam = kod == 206;
            if (!devam) var = 0;
            long boy = b.getContentLengthLong(), toplam = boy < 0 ? -1 : var + boy, son = 0;
            if (boy > 0 && y.kok.getUsableSpace() < boy + 50L * 1024 * 1024) throw new IOException("Telefonda yeterli yer yok");
            try (InputStream g = b.getInputStream(); FileOutputStream o = new FileOutputStream(t, devam)) {
                byte[] c = new byte[262144];
                int n;
                while ((n = g.read(c)) > 0) {
                    if (IPTAL.remove(id)) throw new IOException("İptal edildi; yeniden başlatınca kaldığı yerden devam eder");
                    o.write(c, 0, n);
                    var += n;
                    long s = System.currentTimeMillis();
                    if (s - son > 300) { son = s; k.olay("indirme", new JSONObject().put("id", id).put("alinan", var).put("toplam", toplam)); }
                }
            }
            if (toplam > 0 && var != toplam) throw new IOException("Bağlantı koptu; yeniden başlatınca kaldığı yerden devam eder");
            Ortak.tasi(t, y.dosya);
            k.olay("indirme", new JSONObject().put("id", id).put("alinan", var).put("toplam", var).put("bitti", true));
        } finally { b.disconnect(); }
    }
}
