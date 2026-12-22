package com.drtyl.kabuk;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.TextView;

/** Atölye: dosya yazma, düzenleme, yükleme, çalıştırma. Kabuğun içinde sabittir ve ayrı süreçte yaşar. */
public final class AtolyeEkrani extends KopruEkrani {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        govde = new FrameLayout(this);
        govde.setBackgroundColor(0xFF12100E);
        setContentView(govde);
        ModEkran.renk(this, "#1B1612", "#1B1612");
        ac(getIntent());
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (web == null) { ac(i); return; }
        String p = i.getStringExtra("proje"), d = i.getStringExtra("dosya");
        web.evaluateJavascript("window.atolyeGit&&window.atolyeGit(" + org.json.JSONObject.quote(p == null ? "" : p) + "," + org.json.JSONObject.quote(d == null ? "" : d) + ")", null);
    }

    private void ac(Intent i) {
        webKapat();
        govde.removeAllViews();
        try {
            if (!Kopru.destekleniyor()) throw new IllegalStateException("Play Store'dan \"Android System WebView\" ve \"Chrome\" uygulamalarını güncelle.");
            web = new WebView(this);
            webAyarla(web, null);
            web.setWebViewClient(new Istemci(false));
            kopru = new Kopru(this, this, web, null, true);
            kopru.bagla();
            govde.addView(web, new FrameLayout.LayoutParams(-1, -1));
            String p = i.getStringExtra("proje"), d = i.getStringExtra("dosya");
            web.loadUrl("https://atolye" + Projeler.ALAN + "/?proje=" + Uri.encode(p == null ? "" : p) + "&dosya=" + Uri.encode(d == null ? "" : d));
        } catch (Throwable t) {
            TextView y = new TextView(this);
            y.setText("Atölye açılamadı.\n\n" + Ortak.hata(t));
            y.setTextColor(0xFFEFE6DA);
            y.setTextSize(16);
            y.setPadding(60, 120, 60, 60);
            govde.addView(y);
        }
    }

    @Override protected void sayfaCoktu(boolean cokme) { if (!isFinishing()) ac(getIntent()); }

    @Override protected void onPause() {
        if (web != null) web.evaluateJavascript("window.atolyeAyril&&window.atolyeAyril()", null);       // kaydedilmemiş yazı taslak olarak saklanır
        super.onPause();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(function(){try{return !!(window.__kabukGeri&&window.__kabukGeri())}catch(e){return false}})()", s -> { if (!"true".equals(s)) moveTaskToBack(true); });
    }
}
