package com.drtyl.kabuk;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Message;
import android.util.SparseArray;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/** Sayfa gösteren ekranların ortak kısmı: izin isteme, sonuç bekleme, dosya seçme, kamera ve mikrofon. */
abstract class KopruEkrani extends Activity {
    interface IzinSonucu { void al(List<String> verilmeyen); }
    interface EkranSonucu { void al(int kod, Intent veri); }

    private final SparseArray<IzinSonucu> izinler = new SparseArray<>();
    private final SparseArray<EkranSonucu> sonuclar = new SparseArray<>();
    private int sira = 100;

    protected FrameLayout govde;
    protected WebView web;
    protected Kopru kopru;
    private View tamEkranGorunum;
    private WebChromeClient.CustomViewCallback tamEkranKapat;

    // ------------------------------------------------------------ izin ve sonuç

    void izinIste(String[] adlar, IzinSonucu s) {
        List<String> gerek = new ArrayList<>();
        for (String a : adlar) if (checkSelfPermission(a) != PackageManager.PERMISSION_GRANTED) gerek.add(a);
        if (gerek.isEmpty()) { s.al(gerek); return; }
        int k = ++sira;
        izinler.put(k, s);
        requestPermissions(gerek.toArray(new String[0]), k);
    }

    @Override public void onRequestPermissionsResult(int k, String[] adlar, int[] r) {
        super.onRequestPermissionsResult(k, adlar, r);
        IzinSonucu s = izinler.get(k);
        izinler.remove(k);
        if (s == null) return;
        List<String> yok = new ArrayList<>();
        for (int i = 0; i < adlar.length; i++) if (i >= r.length || r[i] != PackageManager.PERMISSION_GRANTED) yok.add(adlar[i]);
        if (adlar.length == 0) yok.add("iptal");
        s.al(yok);
    }

    void sonucIste(Intent i, EkranSonucu s) {
        int k = ++sira;
        sonuclar.put(k, s);
        try { startActivityForResult(i, k); } catch (RuntimeException e) { sonuclar.remove(k); throw e; }
    }

    @Override protected void onActivityResult(int k, int kod, Intent veri) {
        super.onActivityResult(k, kod, veri);
        EkranSonucu s = sonuclar.get(k);
        sonuclar.remove(k);
        if (s != null) s.al(kod, veri);
    }

    // ------------------------------------------------------------ sayfa

    protected void webAyarla(WebView w, String proje) {
        ortakAyar(w);
        w.setWebChromeClient(new Pencere(proje));
    }

    static void ortakAyar(WebView w) {
        WebSettings a = w.getSettings();
        a.setJavaScriptEnabled(true);
        a.setDomStorageEnabled(true);
        a.setDatabaseEnabled(true);
        a.setMediaPlaybackRequiresUserGesture(false);
        a.setAllowFileAccess(false);
        a.setAllowContentAccess(true);
        a.setGeolocationEnabled(true);
        a.setJavaScriptCanOpenWindowsAutomatically(true);
        a.setSupportMultipleWindows(true);
        a.setUseWideViewPort(true);
        a.setLoadWithOverviewMode(true);
        a.setSupportZoom(false);
        a.setTextZoom(100);
        a.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setBackgroundColor(0xFF12100E);
    }

    protected void webKapat() {
        if (kopru != null) { kopru.kapat(); kopru = null; }
        if (web != null) {
            WebView w = web;
            web = null;
            if (w.getParent() instanceof ViewGroup) ((ViewGroup) w.getParent()).removeView(w);
            try { w.stopLoading(); w.destroy(); } catch (Throwable ignored) {}
        }
    }

    void disariAc(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { Toast.makeText(this, "Bunu açacak uygulama yok", Toast.LENGTH_SHORT).show(); }
    }

    /** Alt sınıfların istemcileri bunun üstüne kurulur. */
    class Istemci extends WebViewClient {
        final boolean disSiteler;
        Istemci(boolean disSiteler) { this.disSiteler = disSiteler; }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest i) { return SayfaSunucu.sun(getApplicationContext(), i); }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest i) {
            Uri u = i.getUrl();
            String s = u.getScheme() == null ? "" : u.getScheme();
            if (Kopru.bizimMi(u) || s.equals("blob") || s.equals("data") || s.equals("about") || s.equals("javascript")) return false;
            if (!i.isForMainFrame() && s.startsWith("http")) return false;
            if (disSiteler && s.startsWith("http")) return false;
            disariAc(u);
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { sayfaCoktu(d.didCrash()); return true; }
    }

    protected abstract void sayfaCoktu(boolean cokme);

    class Pencere extends WebChromeClient {
        final String proje;
        Pencere(String proje) { this.proje = proje; }

        @Override public boolean onConsoleMessage(ConsoleMessage m) {
            if (proje == null) return false;
            String d;
            switch (m.messageLevel()) {
                case ERROR: d = "hata"; break;
                case WARNING: d = "uyari"; break;
                case DEBUG: d = "ayrinti"; break;
                default: d = "bilgi";
            }
            String yer = m.sourceId() == null ? "" : m.sourceId().replace(Projeler.adres(proje), "");
            String metin = m.message(), y = yer + ":" + m.lineNumber();
            Kopru.HAVUZ.execute(() -> Kayit.yaz(getApplicationContext(), proje, d, metin, y));
            if (d.equals("hata")) sayfaHatasi(metin);
            return true;
        }

        @Override public void onPermissionRequest(PermissionRequest r) {
            runOnUiThread(() -> {
                if (!Kopru.bizimMi(r.getOrigin())) { r.deny(); return; }
                List<String> iz = new ArrayList<>();
                for (String k : r.getResources()) {
                    if (k.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) iz.add(android.Manifest.permission.CAMERA);
                    if (k.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) iz.add(android.Manifest.permission.RECORD_AUDIO);
                }
                izinIste(iz.toArray(new String[0]), yok -> { if (yok.isEmpty()) r.grant(r.getResources()); else r.deny(); });
            });
        }

        @Override public void onGeolocationPermissionsShowPrompt(String kaynak, GeolocationPermissions.Callback cb) {
            if (!Kopru.bizimMi(Uri.parse(kaynak))) { cb.invoke(kaynak, false, false); return; }
            izinIste(new String[]{android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION}, yok ->
                    cb.invoke(kaynak, checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED, false));
        }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            try {
                Intent i = p.createIntent();
                i.setType(p.getAcceptTypes().length == 1 && p.getAcceptTypes()[0].contains("/") ? p.getAcceptTypes()[0] : "*/*");
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                sonucIste(i, (kod, veri) -> {
                    Uri[] u = null;
                    if (kod == RESULT_OK && veri != null) {
                        if (veri.getClipData() != null) {
                            u = new Uri[veri.getClipData().getItemCount()];
                            for (int n = 0; n < u.length; n++) u[n] = veri.getClipData().getItemAt(n).getUri();
                        } else if (veri.getData() != null) u = new Uri[]{veri.getData()};
                    }
                    cb.onReceiveValue(u);
                });
                return true;
            } catch (Exception e) { Toast.makeText(KopruEkrani.this, "Dosya seçici açılamadı", Toast.LENGTH_SHORT).show(); return false; }
        }

        /** target=_blank ve window.open: adresi yakalayıp aynı kurallarla açar. */
        @Override public boolean onCreateWindow(WebView v, boolean diyalog, boolean dokunus, Message m) {
            WebView g = new WebView(KopruEkrani.this);
            g.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest i) {
                    if (Kopru.bizimMi(i.getUrl())) { if (web != null) web.loadUrl(i.getUrl().toString()); } else disariAc(i.getUrl());
                    x.post(x::destroy);
                    return true;
                }
            });
            ((WebView.WebViewTransport) m.obj).setWebView(g);
            m.sendToTarget();
            return true;
        }

        @Override public void onShowCustomView(View v, CustomViewCallback cb) {
            if (tamEkranGorunum != null) { cb.onCustomViewHidden(); return; }
            tamEkranGorunum = v;
            tamEkranKapat = cb;
            v.setBackgroundColor(0xFF000000);
            govde.addView(v, new FrameLayout.LayoutParams(-1, -1));
            ModEkran.tamEkran(KopruEkrani.this, true);
        }

        @Override public void onHideCustomView() { tamEkrandanCik(); }
    }

    boolean tamEkrandanCik() {
        if (tamEkranGorunum == null) return false;
        govde.removeView(tamEkranGorunum);
        tamEkranGorunum = null;
        if (tamEkranKapat != null) tamEkranKapat.onCustomViewHidden();
        tamEkranKapat = null;
        ModEkran.tamEkran(this, varsayilanTamEkran());
        return true;
    }

    boolean varsayilanTamEkran() { return false; }
    void sayfaHatasi(String metin) {}

    @Override protected void onDestroy() {
        webKapat();
        super.onDestroy();
    }
}
