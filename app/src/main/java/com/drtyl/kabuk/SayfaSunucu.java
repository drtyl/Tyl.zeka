package com.drtyl.kabuk;

import android.content.Context;
import android.net.Uri;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Projelerin dosyalarını https://KIMLIK.lonca.yerel/ adresinden sunar. İnternete çıkmaz.
 * Gerçek bir site gibi davrandığı için modüller, fetch, worker, WebAssembly, kamera ve video ileri sarma çalışır.
 * /__ortak/... ortak klasörü verir.
 */
final class SayfaSunucu {
    private SayfaSunucu() {}

    private static final Map<String, String> TUR = new HashMap<>();
    static {
        String[] t = {"html", "text/html", "htm", "text/html", "js", "text/javascript", "mjs", "text/javascript", "cjs", "text/javascript", "css", "text/css",
                "json", "application/json", "map", "application/json", "webmanifest", "application/manifest+json", "wasm", "application/wasm", "svg", "image/svg+xml",
                "txt", "text/plain", "md", "text/markdown", "csv", "text/csv", "xml", "text/xml", "tyl", "text/plain", "hfz", "text/plain",
                "png", "image/png", "jpg", "image/jpeg", "jpeg", "image/jpeg", "gif", "image/gif", "webp", "image/webp", "avif", "image/avif", "ico", "image/x-icon",
                "mp3", "audio/mpeg", "wav", "audio/wav", "ogg", "audio/ogg", "m4a", "audio/mp4", "opus", "audio/ogg", "flac", "audio/flac",
                "mp4", "video/mp4", "webm", "video/webm", "woff", "font/woff", "woff2", "font/woff2", "ttf", "font/ttf", "otf", "font/otf",
                "pdf", "application/pdf", "glb", "model/gltf-binary", "gltf", "model/gltf+json", "vrm", "model/gltf-binary"};
        for (int i = 0; i < t.length; i += 2) TUR.put(t[i], t[i + 1]);
    }

    static String tur(String ad) {
        int n = ad.lastIndexOf('.');
        String u = n < 0 ? "" : ad.substring(n + 1).toLowerCase(Locale.ROOT);
        String t = TUR.get(u);
        if (t == null) t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(u);
        return t == null ? "application/octet-stream" : t;
    }

    private static boolean yaziMi(String t) { return t.startsWith("text/") || t.contains("json") || t.contains("javascript") || t.contains("xml"); }

    /** Bizim adresimiz değilse null döner, istek normal yoluna gider. */
    static WebResourceResponse sun(Context c, WebResourceRequest istek) {
        Uri u = istek.getUrl();
        String id = Projeler.kimlikten(u.getHost());
        if (id == null) return null;
        String yol = u.getPath() == null ? "/" : u.getPath();
        try {
            if (id.equals("atolye")) return atolye(c, yol);
            if (!Projeler.var(c, id)) return hata(404, "Proje bulunamadı", id);
            File f;
            if (yol.startsWith("/__ortak/")) f = Depo.coz(c, id, "ortak:/" + yol.substring(9)).dosya;
            else f = Depo.coz(c, id, yol).dosya;
            if (yol.equals("/")) {
                String g = Projeler.giris(c, id);
                if (g == null) return hata(404, "Açılacak sayfa yok", "index.html");
                f = Depo.coz(c, id, g).dosya;
            } else if (f.isDirectory()) f = new File(f, "index.html");
            if (!f.isFile()) {
                if (!yol.equals("/favicon.ico")) Kayit.yaz(c, id, "hata", "Dosya bulunamadı: " + yol, "kabuk");
                return hata(404, "Dosya bulunamadı", yol);
            }
            boolean yalitilmis = Projeler.ayar(c, id).optBoolean("yalitilmis", false);
            return dosya(f, istek.getRequestHeaders(), yalitilmis);
        } catch (Throwable t) {
            return hata(500, "Sayfa açılamadı", Ortak.hata(t));
        }
    }

    private static WebResourceResponse dosya(File f, Map<String, String> istekBasligi, boolean yalitilmis) throws IOException {
        String tur = tur(f.getName());
        long n = f.length(), bas = 0, son = n - 1;
        int kod = 200;
        String aralik = null;
        if (istekBasligi != null) for (Map.Entry<String, String> e : istekBasligi.entrySet()) if ("range".equalsIgnoreCase(e.getKey())) aralik = e.getValue();
        Map<String, String> b = basliklar(yalitilmis);
        if (aralik != null && aralik.matches("bytes=\\d*-\\d*") && n > 0) {
            String[] p = aralik.substring(6).split("-", -1);
            if (p[0].isEmpty() && !p[1].isEmpty()) bas = Math.max(0, n - Long.parseLong(p[1]));
            else if (!p[0].isEmpty()) {
                bas = Long.parseLong(p[0]);
                if (!p[1].isEmpty()) son = Math.min(son, Long.parseLong(p[1]));
            }
            if (bas > son) {
                b.put("Content-Range", "bytes */" + n);
                return new WebResourceResponse(tur, null, 416, "Range Not Satisfiable", b, new ByteArrayInputStream(new byte[0]));
            }
            kod = 206;
            b.put("Content-Range", "bytes " + bas + "-" + son + "/" + n);
        }
        b.put("Accept-Ranges", "bytes");
        b.put("Content-Length", String.valueOf(son - bas + 1));
        InputStream g = new FileInputStream(f);
        // Aralık istenince baştaki baytları WebView kendisi atlar; akış dosyanın başından verilir, sonu sınırlanır.
        return new WebResourceResponse(tur, yaziMi(tur) ? "utf-8" : null, kod, kod == 206 ? "Partial Content" : "OK", b, new Sinirli(g, son + 1));
    }

    private static Map<String, String> basliklar(boolean yalitilmis) {
        Map<String, String> b = new HashMap<>();
        b.put("Cache-Control", "no-store");                 // değişiklik hemen görünsün
        if (yalitilmis) {                                   // çok çekirdekli WebAssembly için
            b.put("Cross-Origin-Opener-Policy", "same-origin");
            b.put("Cross-Origin-Embedder-Policy", "require-corp");
            b.put("Cross-Origin-Resource-Policy", "same-origin");
        }
        return b;
    }

    private static WebResourceResponse atolye(Context c, String yol) throws IOException {
        String y = yol.equals("/") ? "atolye.html" : yol.substring(1);
        if (y.contains("..")) return hata(403, "Olmaz", yol);
        try {
            InputStream g = c.getAssets().open("atolye/" + y);
            String t = tur(y);
            return new WebResourceResponse(t, yaziMi(t) ? "utf-8" : null, 200, "OK", basliklar(false), g);
        } catch (IOException e) { return hata(404, "Yok", y); }
    }

    static WebResourceResponse hata(int kod, String baslik, String ayrinti) {
        String h = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='background:#12100e;color:#efe6da;font:16px system-ui;padding:32px'><h1 style='font-size:20px'>"
                + kacis(baslik) + "</h1><p style='color:#a89a88;overflow-wrap:anywhere'>" + kacis(ayrinti) + "</p>";
        return new WebResourceResponse("text/html", "utf-8", kod, "Error", basliklar(false), new ByteArrayInputStream(h.getBytes(StandardCharsets.UTF_8)));
    }

    private static String kacis(String s) { return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;"); }

    /** Yalnızca istenen aralığı okutur. */
    private static final class Sinirli extends FilterInputStream {
        private long kalan;
        Sinirli(InputStream g, long n) { super(g); kalan = n; }
        @Override public int read() throws IOException { if (kalan <= 0) return -1; int r = super.read(); if (r >= 0) kalan--; return r; }
        @Override public int read(byte[] b, int o, int l) throws IOException {
            if (l == 0) return 0;
            if (kalan <= 0) return -1;
            int r = super.read(b, o, (int) Math.min(l, kalan));
            if (r > 0) kalan -= r;
            return r;
        }
        @Override public long skip(long n) throws IOException { long r = super.skip(Math.min(n, kalan)); kalan -= r; return r; }
        @Override public int available() throws IOException { return (int) Math.min(super.available(), kalan); }
    }
}
