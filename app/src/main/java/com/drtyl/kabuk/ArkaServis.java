package com.drtyl.kabuk;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;

/** Uygulama kapalıyken çalışmaya devam eder. İstenirse projenin bir sayfasını görünmeden çalıştırır. */
public final class ArkaServis extends Service {
    private static volatile ArkaServis ornek;
    private WebView web;
    private Kopru kopru;
    private PowerManager.WakeLock kilit;
    private JSONObject ayar = new JSONObject();

    static boolean calisiyor() { return ornek != null; }
    private static File dosya(Context c) { return new File(Ortak.kabuk(c), "arka.json"); }

    static void baslat(Context c, JSONObject o) throws java.io.IOException {
        Ortak.yaz(dosya(c), o.toString());
        c.startForegroundService(new Intent(c, ArkaServis.class));
    }

    static void durdur(Context c) {
        dosya(c).delete();
        c.stopService(new Intent(c, ArkaServis.class));
    }

    static void acilista(Context c) {
        if (Ortak.json(dosya(c)).optBoolean("acilista")) c.startForegroundService(new Intent(c, ArkaServis.class));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int no) {
        ayar = Ortak.json(dosya(this));
        String p = ayar.optString("proje");
        try {
            Notification n = ModBildirim.yap(this, new JSONObject().put("id", "arka").put("tur", "arka").put("kalici", true).put("baslik", ayar.optString("baslik", "Lonca çalışıyor")).put("metin", ayar.optString("metin", "")), p);
            int t = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
            JSONArray l = ayar.optJSONArray("turler");
            if (l != null) for (int k = 0; k < l.length(); k++) {
                String s = l.getString(k);
                if (s.equals("konum") && izin("ACCESS_COARSE_LOCATION")) t |= ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
                if (Build.VERSION.SDK_INT >= 30 && s.equals("mikrofon") && izin("RECORD_AUDIO")) t |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
                if (Build.VERSION.SDK_INT >= 30 && s.equals("kamera") && izin("CAMERA")) t |= ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA;
                if (s.equals("medya")) t |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
            }
            if (t == 0) startForeground(1, n); else startForeground(1, n, t);
        } catch (Throwable h) {
            Kayit.yaz(this, p, "hata", "Arka plan başlatılamadı: " + Ortak.hata(h), "kabuk");
            stopSelf();
            return START_NOT_STICKY;
        }
        ornek = this;
        if (ayar.optBoolean("uyanik") && kilit == null) {
            kilit = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "lonca:arka");
            kilit.setReferenceCounted(false);
            kilit.acquire();
        } else if (!ayar.optBoolean("uyanik")) birak();
        sayfaKapat();
        if (ayar.has("sayfa") && Projeler.var(this, p)) sayfaAc(p, ayar.optString("sayfa"));
        return START_STICKY;
    }

    private boolean izin(String ad) { return checkSelfPermission("android.permission." + ad) == PackageManager.PERMISSION_GRANTED; }

    private void sayfaAc(String p, String sayfa) {
        try {
            web = new WebView(this);
            KopruEkrani.ortakAyar(web);
            web.setWebViewClient(new WebViewClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest i) { return SayfaSunucu.sun(getApplicationContext(), i); }
                @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest i) { return i.isForMainFrame() && !Kopru.bizimMi(i.getUrl()); }
                @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                    Kayit.yaz(getApplicationContext(), p, "hata", "Arka plan sayfası çöktü, 10 saniye sonra yeniden açılacak", "kabuk");
                    sayfaKapat();
                    Kopru.ANA.postDelayed(() -> { if (ornek == ArkaServis.this && web == null) sayfaAc(p, sayfa); }, 10000);
                    return true;
                }
            });
            web.setWebChromeClient(new WebChromeClient() {
                @Override public boolean onConsoleMessage(ConsoleMessage m) {
                    String d = m.messageLevel() == ConsoleMessage.MessageLevel.ERROR ? "hata" : m.messageLevel() == ConsoleMessage.MessageLevel.WARNING ? "uyari" : "bilgi";
                    Kopru.HAVUZ.execute(() -> Kayit.yaz(getApplicationContext(), p, d, m.message(), "arka · " + String.valueOf(m.sourceId()).replace(Projeler.adres(p), "") + ":" + m.lineNumber()));
                    return true;
                }
            });
            kopru = new Kopru(this, null, web, p, false);
            kopru.bagla();
            web.measure(View.MeasureSpec.makeMeasureSpec(360, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(640, View.MeasureSpec.EXACTLY));
            web.layout(0, 0, 360, 640);
            web.loadUrl(Projeler.adres(p) + sayfa.replaceAll("^/+", ""));
        } catch (Throwable t) { Kayit.yaz(this, p, "hata", "Arka plan sayfası açılamadı: " + Ortak.hata(t), "kabuk"); sayfaKapat(); }
    }

    private void sayfaKapat() {
        if (kopru != null) { kopru.kapat(); kopru = null; }
        if (web != null) { try { web.destroy(); } catch (Throwable ignored) {} web = null; }
    }

    private void birak() { if (kilit != null) { if (kilit.isHeld()) kilit.release(); kilit = null; } }

    @Override public void onDestroy() {
        ornek = null;
        sayfaKapat();
        birak();
        getSystemService(NotificationManager.class).cancel(1);
        super.onDestroy();
    }
}
