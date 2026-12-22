package com.drtyl.kabuk;

import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.WebView;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;

/**
 * Sayfa ile telefon arasındaki köprü. Yalnızca *.lonca.yerel adresindeki sayfalar kullanabilir;
 * projenin içine gömülen yabancı bir site köprüyü göremez.
 */
final class Kopru {
    interface Is { Object yap(JSONObject a, Cagri c) throws Throwable; }
    interface Kapatilir { void kapat(); }

    /** İş hemen bitmiyorsa bu döner; sonucu Cagri üzerinden sonra verir. */
    static final Object SONRA = new Object();

    private static final CopyOnWriteArrayList<Kopru> ACIK = new CopyOnWriteArrayList<>();
    static final ExecutorService HAVUZ = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "kopru"); t.setDaemon(true); return t; });
    /** Dosya işleri geldiği sırayla yapılır: beklenmeden art arda yazılanlar karışmaz. */
    private static final ExecutorService SIRA = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "dosya"); t.setDaemon(true); return t; });
    private static final Set<String> SIRALI = new java.util.HashSet<>(java.util.Arrays.asList("dosya.oku", "dosya.okuB64", "dosya.yaz", "dosya.yazB64", "dosya.ekle", "dosya.var", "dosya.bilgi", "dosya.klasor", "dosya.sil", "dosya.tasi", "dosya.kopyala", "dosya.liste", "kabuk.sakla", "kabuk.getir"));
    static final Handler ANA = new Handler(Looper.getMainLooper());

    final Context c;
    final Context uyg;
    final KopruEkrani ekran;      // arka plan sayfasında null
    final WebView web;
    final String proje;           // Atölye'de null
    final boolean atolye;

    private final Map<String, Is> isler = new HashMap<>();
    private final Set<String> anaIsler = new java.util.HashSet<>();
    private final List<Kapatilir> kapanacak = new CopyOnWriteArrayList<>();
    private volatile JavaScriptReplyProxy hat;
    private volatile boolean kapali;

    Kopru(Context c, KopruEkrani ekran, WebView web, String proje, boolean atolye) {
        this.c = c;
        this.uyg = c.getApplicationContext();
        this.ekran = ekran;
        this.web = web;
        this.proje = proje;
        this.atolye = atolye;
        ModDosya.kur(this);
        ModSistem.kur(this);
        ModEkran.kur(this);
        ModBildirim.kur(this);
        ModSes.kur(this);
        ModAg.kur(this);
        ModAlgi.kur(this);
        ModVeri.kur(this);
        ModJava.kur(this);
    }

    static boolean destekleniyor() {
        return WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
    }

    void bagla() throws IOException {
        Set<String> kural = Collections.singleton("https://" + (atolye ? "atolye" : proje) + Projeler.ALAN);
        WebViewCompat.addWebMessageListener(web, "__kabuk", kural, (w, m, kaynak, anaCerceve, cevap) -> {
            if (!anaCerceve || m.getData() == null) return;
            hat = cevap;
            geldi(m.getData());
        });
        try (InputStream g = c.getAssets().open("kabuk.js")) {
            WebViewCompat.addDocumentStartJavaScript(web, new String(Ortak.hepsi(g), StandardCharsets.UTF_8), kural);
        }
        ACIK.add(this);
    }

    // ------------------------------------------------------------ kayıt

    void is(String ad, Is f) { isler.put(ad, f); }

    /** Ekran işleri: ana iş parçacığında çalışır. */
    void ana(String ad, Is f) { isler.put(ad, f); anaIsler.add(ad); }

    void kapaninca(Kapatilir k) { kapanacak.add(k); }

    void kapat() {
        kapali = true;
        ACIK.remove(this);
        for (Kapatilir k : kapanacak) try { k.kapat(); } catch (Throwable t) { Log.w("Kabuk", "kapat", t); }
        kapanacak.clear();
        hat = null;
    }

    /** Sayfa yenilenince önceki sayfanın açtığı sensör, dinleyici vb. kapanır. */
    private void sayfaDegisti() {
        List<Kapatilir> l = new ArrayList<>(kapanacak);
        kapanacak.clear();
        for (Kapatilir k : l) try { k.kapat(); } catch (Throwable t) { Log.w("Kabuk", "kapat", t); }
    }

    // ------------------------------------------------------------ gelen istek

    private void geldi(String metin) {
        final JSONObject o;
        try { o = new JSONObject(metin); } catch (JSONException e) { return; }
        String ad = o.optString("ad");
        long no = o.optLong("no", -1);
        if (ad.equals("hazir")) { sayfaDegisti(); bekleyenleriVer(); return; }      // her sayfanın ilk sözü budur
        Cagri cagri = new Cagri(this, ad, no);
        Is f = isler.get(ad);
        if (f == null) { cagri.hata("Kabukta böyle bir komut yok: " + ad); return; }
        JSONObject a = o.optJSONObject("a");
        final JSONObject arg = a == null ? new JSONObject() : a;
        Runnable r = () -> {
            try {
                Object s = f.yap(arg, cagri);
                if (s != SONRA) cagri.tamam(s);
            } catch (Throwable t) {
                Log.w("Kabuk", ad, t);
                cagri.hata(t);
            }
        };
        if (anaIsler.contains(ad)) ANA.post(r); else (SIRALI.contains(ad) ? SIRA : HAVUZ).execute(r);
    }

    void gonder(String metin) {
        ANA.post(() -> {
            JavaScriptReplyProxy h = hat;
            if (h == null || kapali) return;
            try { h.postMessage(metin); } catch (Throwable t) { Log.w("Kabuk", "gonder", t); }
        });
    }

    void olay(String ad, Object veri) {
        try { gonder(new JSONObject().put("olay", ad).put("v", veri == null ? JSONObject.NULL : veri).toString()); } catch (JSONException ignored) {}
    }

    // ------------------------------------------------------------ bütün açık sayfalara olay

    static boolean yay(String ad, Object veri) {
        boolean oldu = false;
        for (Kopru k : ACIK) if (k.hat != null && !k.atolye) { k.olay(ad, veri); oldu = true; }
        return oldu;
    }

    /** Açık sayfa yoksa saklar, uygulama açılınca verir (alarm, bildirim tıklaması, paylaşılan dosya). */
    static synchronized void yayYaDaSakla(Context c, String ad, Object veri) {
        if (yay(ad, veri)) return;
        try {
            File f = new File(Ortak.kabuk(c), "bekleyen.json");
            JSONArray a = Ortak.jsonDizi(f), y = new JSONArray();
            for (int i = Math.max(0, a.length() - 99); i < a.length(); i++) y.put(a.get(i));
            y.put(new JSONObject().put("ad", ad).put("v", veri == null ? JSONObject.NULL : veri));
            Ortak.yaz(f, y.toString());
        } catch (IOException | JSONException e) { Log.w("Kabuk", "sakla", e); }
    }

    private void bekleyenleriVer() {
        if (atolye || ekran == null) return;
        synchronized (Kopru.class) {
            File f = new File(Ortak.kabuk(c), "bekleyen.json");
            JSONArray a = Ortak.jsonDizi(f);
            f.delete();
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null) olay(o.optString("ad"), o.opt("v")); }
        }
    }

    // ------------------------------------------------------------ yardımcılar

    KopruEkrani ekranGerek() throws IOException {
        if (ekran == null) throw new IOException("Bu komut yalnızca ekran açıkken çalışır");
        return ekran;
    }

    /** İstekte "proje" yazıyorsa o, yoksa çalışan proje. */
    String projesi(JSONObject a) throws IOException {
        String p = a.optString("proje", "");
        if (p.isEmpty()) p = proje;
        if (p == null) throw new IOException("Hangi proje olduğu belirtilmedi");
        return p;
    }

    static <T> T anada(Callable<T> f) throws Exception {
        if (Looper.myLooper() == Looper.getMainLooper()) return f.call();
        FutureTask<T> t = new FutureTask<>(f);
        ANA.post(t);
        return t.get(15, TimeUnit.SECONDS);
    }

    static String gerek(JSONObject a, String ad) throws IOException {
        if (!a.has(ad) || a.isNull(ad)) throw new IOException("Eksik bilgi: " + ad);
        return a.optString(ad);
    }

    static boolean bizimMi(Uri u) { return u != null && Projeler.kimlikten(u.getHost()) != null; }
}
