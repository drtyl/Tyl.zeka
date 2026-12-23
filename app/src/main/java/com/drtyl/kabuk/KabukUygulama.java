package com.drtyl.kabuk;

import android.app.Application;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import java.io.File;

/** Her süreç açılışında çalışır. Atölye ayrı süreçtedir: içerideki uygulama donsa da çökse de Atölye açılır. */
public final class KabukUygulama extends Application {
    @Override public void onCreate() {
        super.onCreate();
        String s = getProcessName();
        boolean ana = getPackageName().equals(s);
        if (!ana) WebView.setDataDirectorySuffix(s.substring(s.indexOf(':') + 1));
        Thread.UncaughtExceptionHandler eski = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, h) -> {
            StackTraceElement[] y = h.getStackTrace();
            Kayit.yaz(this, ana ? AnaEkran.calisan : null, "hata", "Kabuk çöktü: " + h + (y.length > 0 ? " @ " + y[0] : ""), "kabuk");
            if (eski != null) eski.uncaughtException(t, h);
        });
        ModBildirim.kanallar(this);
        if (!ana) return;
        try {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest i) { return SayfaSunucu.sun(getApplicationContext(), i); }
            });
        } catch (Throwable ignored) {}                            // WebView yoksa AnaEkran anlatır
        Kopru.HAVUZ.execute(() -> {                               // eski geçici dosyalar
            File[] l = new File(getCacheDir(), "gecici").listFiles();
            if (l != null) for (File f : l) if (f.lastModified() < System.currentTimeMillis() - 3L * 24 * 3600 * 1000) try { Ortak.sil(f); } catch (java.io.IOException ignored) {}
        });
    }
}
