package com.drtyl.kabuk;

import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.format.DateUtils;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.webkit.WebViewRenderProcess;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Kabuk. Kendini göstermez: açılış projesi varsa doğrudan onu açar, yoksa boş sayfa durur.
 * Sol üst köşeye uzun basınca Atölye açılır; içerideki uygulama donmuş olsa bile çalışır.
 */
public final class AnaEkran extends KopruEkrani {
    static final String CALISTIR = "com.drtyl.kabuk.CALISTIR", BILDIRIM = "com.drtyl.kabuk.BILDIRIM";
    static volatile String calisan;
    private static volatile AnaEkran acik;

    private static final int ZEMIN = 0xFF12100E, YAZI = 0xFFEFE6DA, SOLUK = 0xFFA89A88, VURGU = 0xFFF0A848;
    private boolean saglandi, gorunur, acilisHatali, soruluyor, varTamEkran;
    private long sonCevap, sabir = 12000;
    private float kx, ky;
    private final Runnable kose = this::koseyeBasildi;
    private final Runnable nabiz = this::nabizAt;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        acik = this;
        govde = new FrameLayout(this);
        govde.setBackgroundColor(ZEMIN);
        setContentView(govde);
        ModEkran.renk(this, "#12100E", "#12100E");
        if (b != null && b.containsKey("proje") && getIntent().getAction() == null) ac(b.getString("proje"));
        else yonlendir(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); yonlendir(i); }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); if (calisan != null) b.putString("proje", calisan); }

    private void yonlendir(Intent i) {
        String e = i == null || i.getAction() == null ? "" : i.getAction();
        if (i != null && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) e = "";      // son uygulamalardan dönüş: eski istek tekrarlanmaz
        if (e.equals(CALISTIR)) {
            sayacYaz(i.getStringExtra("proje"), 0);
            ac(i.getStringExtra("proje"));
            return;
        }
        if (e.startsWith(BILDIRIM)) {
            String p = i.getStringExtra("proje");
            if (web == null || (p != null && !p.equals(calisan) && Projeler.var(this, p))) ac(p != null && Projeler.var(this, p) ? p : Projeler.etkin(this));
            try { Kopru.yayYaDaSakla(this, "bildirim", ModBildirim.tik(i.getStringExtra("bildirim"), i.getStringExtra("dugme"), i.getStringExtra("veri"), "")); } catch (JSONException ignored) {}
            return;
        }
        if (web == null) ac(Projeler.etkin(this));
        if (e.equals(Intent.ACTION_SEND) || e.equals(Intent.ACTION_SEND_MULTIPLE)) paylasilaniAl(i);
    }

    // ------------------------------------------------------------ açma

    private void ac(String p) {
        kapatSayfa();
        if (p == null || !Projeler.var(this, p) || Projeler.giris(this, p) == null) { calisan = null; bos(p); return; }
        try {
            if (WebView.getCurrentWebViewPackage() == null || !Kopru.destekleniyor()) { uyari("Android System WebView eski ya da kapalı", "Play Store'dan \"Android System WebView\" ve \"Chrome\" uygulamalarını güncelle.", false); return; }
        } catch (Throwable t) { uyari("Sayfa motoru açılamadı", Ortak.hata(t), false); return; }
        int n = sayac(p);
        if (n >= 2) { kurtarma(p, "Son açılışlar tamamlanmadı", "Uygulaman üst üste açılamadı. Son değişiklik bozmuş olabilir."); return; }
        sayacYaz(p, n + 1);
        calisan = p;
        saglandi = false;
        acilisHatali = false;
        JSONObject a = Projeler.ayar(this, p);
        varTamEkran = a.optBoolean("tamEkran");
        ModEkran.tamEkran(this, varTamEkran);
        ModEkran.yon(this, a.optString("yon", ""));
        ModEkran.acik(this, a.optBoolean("ekranAcik"));
        try { String r = a.optString("renk", "#12100E"); ModEkran.renk(this, r, r); } catch (RuntimeException ignored) {}
        web = new WebView(this);
        webAyarla(web, p);
        web.setWebViewClient(new Istemci(a.optBoolean("disSiteler")) {
            @Override public void onPageStarted(WebView v, String u, Bitmap s) { sonCevap = SystemClock.uptimeMillis(); }
            @Override public void onPageFinished(WebView v, String u) { if (v == web && !saglandi) v.postDelayed(() -> dogrula(p, v), 4000); }
        });
        web.setDownloadListener((u, ua, cd, tur, boy) -> { if (u.startsWith("http")) disariAc(Uri.parse(u)); });
        kopru = new Kopru(this, this, web, p, false);
        try { kopru.bagla(); } catch (Throwable t) { uyari("Köprü kurulamadı", Ortak.hata(t), false); return; }
        govde.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(Projeler.adres(p));
        web.requestFocus();
        nabizBasla();
    }

    void yenile() { String p = calisan; sayacYaz(p, 0); ac(p); }

    private void kapatSayfa() {
        govde.removeCallbacks(nabiz);
        tamEkrandanCik();
        webKapat();
        govde.removeAllViews();
    }

    @Override boolean varsayilanTamEkran() { return varTamEkran; }
    @Override void sayfaHatasi(String m) { if (!saglandi) acilisHatali = true; }

    /** Sayfa açıldı ve cevap veriyor: sayaç sıfırlanır; hatasızsa bu hâl "sağlam" diye saklanır. */
    private void dogrula(String p, WebView v) {
        if (v != web || saglandi) return;
        v.evaluateJavascript("1", s -> {
            if (v != web || saglandi) return;
            saglandi = true;
            sayacYaz(p, 0);
            if (acilisHatali) return;
            Kopru.HAVUZ.execute(() -> {
                try { Gecmis.kopyaAl(getApplicationContext(), p, "Sorunsuz açıldı", true); } catch (Throwable t) { Kayit.yaz(getApplicationContext(), p, "uyari", "Sağlam kopya alınamadı: " + Ortak.hata(t), "kabuk"); }
                ModDosya.otomatikYedek(getApplicationContext(), p);
            });
        });
    }

    private File sayacDosyasi() { return new File(Ortak.kabuk(this), "acilis.json"); }
    private int sayac(String p) { return Ortak.json(sayacDosyasi()).optInt(p, 0); }
    private void sayacYaz(String p, int n) {
        if (p == null) return;
        try { JSONObject o = Ortak.json(sayacDosyasi()); if (o.optInt(p, 0) == n) return; if (n == 0) o.remove(p); else o.put(p, n); Ortak.yaz(sayacDosyasi(), o.toString()); } catch (IOException | JSONException ignored) {}
    }

    // ------------------------------------------------------------ nabız: donmayı fark eder

    private void nabizBasla() {
        govde.removeCallbacks(nabiz);
        sonCevap = SystemClock.uptimeMillis();
        sabir = 12000;
        if (gorunur) govde.postDelayed(nabiz, 3000);
    }

    private void nabizAt() {
        if (web == null || !gorunur) return;
        WebView v = web;
        v.evaluateJavascript("1", s -> { if (v == web) sonCevap = SystemClock.uptimeMillis(); });
        if (SystemClock.uptimeMillis() - sonCevap > sabir && !soruluyor && !isFinishing()) {
            soruluyor = true;
            new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Uygulama yanıt vermiyor").setMessage("Uzun bir iş yapıyor ya da takılmış olabilir.")
                    .setPositiveButton("Bekle", (d, n) -> { sabir *= 3; sonCevap = SystemClock.uptimeMillis(); })
                    .setNegativeButton("Durdur", (d, n) -> durdur()).setNeutralButton("Atölye", (d, n) -> atolye()).setOnDismissListener(d -> soruluyor = false).show();
        }
        govde.postDelayed(nabiz, 3000);
    }

    private void durdur() {
        if (web == null) return;
        WebViewRenderProcess r = web.getWebViewRenderProcess();
        if (r == null || !r.terminate()) sayfaCoktu(false);
    }

    @Override protected void sayfaCoktu(boolean cokme) {
        String p = calisan;
        Kayit.yaz(this, p, "hata", cokme ? "Sayfa motoru çöktü" : "Uygulama durduruldu (takılma ya da bellek yetmedi)", "kabuk");
        kapatSayfa();
        if (isFinishing()) return;
        kurtarma(p, cokme ? "Uygulama çöktü" : "Uygulama durdu", "Yeniden açabilir ya da Atölye'de konsola bakabilirsin.");
    }

    // ------------------------------------------------------------ kabuğun kendi sayfaları

    private LinearLayout sayfa() {
        kapatSayfa();
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER);
        int b = px(28);
        l.setPadding(b, b, b, b);
        govde.addView(l, new FrameLayout.LayoutParams(-1, -1));
        ModEkran.tamEkran(this, false);
        ModEkran.renk(this, "#12100E", "#12100E");
        return l;
    }

    private int px(int d) { return Math.round(d * getResources().getDisplayMetrics().density); }

    private void yazi(LinearLayout l, String s, int renk, int boy) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(renk);
        t.setTextSize(boy);
        t.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.bottomMargin = px(12);
        l.addView(t, p);
    }

    private void dugme(LinearLayout l, String s, boolean ana, Runnable r) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(ana ? 0xFF231604 : YAZI);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(px(10));
        g.setColor(ana ? VURGU : 0xFF241D17);
        b.setBackground(g);
        b.setStateListAnimator(null);
        b.setOnClickListener(v -> r.run());
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(52));
        p.topMargin = px(10);
        l.addView(b, p);
    }

    /** Boş kabuk. */
    private void bos(String p) {
        LinearLayout l = sayfa();
        yazi(l, p == null || !Projeler.var(this, p) ? "Kabuk boş" : "Bu projede açılacak sayfa yok", YAZI, 20);
        yazi(l, "Dosyalarını Atölye'de yazarsın ya da oraya yüklersin.\nUygulaman açıkken Atölye için ekranın sol üst köşesine uzun bas.", SOLUK, 15);
        dugme(l, "Atölyeyi aç", true, this::atolye);
    }

    private void uyari(String b, String m, boolean tekrar) {
        LinearLayout l = sayfa();
        yazi(l, b, YAZI, 20);
        yazi(l, m, SOLUK, 15);
        dugme(l, "Yeniden dene", true, () -> { sayacYaz(calisan, 0); ac(Projeler.etkin(this)); });
        dugme(l, "Atölyeyi aç", false, this::atolye);
    }

    private void kurtarma(String p, String b, String m) {
        calisan = p;
        LinearLayout l = sayfa();
        yazi(l, b, YAZI, 20);
        yazi(l, m, SOLUK, 15);
        dugme(l, "Yeniden aç", true, () -> { sayacYaz(p, 0); ac(p); });
        dugme(l, "Atölyeyi aç", false, this::atolye);
        Kopru.HAVUZ.execute(() -> {
            long s = p == null ? 0 : Gecmis.sonSaglam(this, p);
            if (s > 0) runOnUiThread(() -> { if (l.getParent() != null) dugme(l, "Son sağlam hâle dön (" + DateUtils.getRelativeTimeSpanString(s) + ")", false, () -> don(p, s)); });
        });
    }

    private void don(String p, long an) {
        LinearLayout l = sayfa();
        yazi(l, "Geri dönülüyor…", YAZI, 18);
        Kopru.HAVUZ.execute(() -> {
            try { Gecmis.kopyayaDon(this, p, an); runOnUiThread(() -> { sayacYaz(p, 0); ac(p); }); }
            catch (Throwable t) { runOnUiThread(() -> uyari("Geri dönülemedi", Ortak.hata(t), true)); }
        });
    }

    // ------------------------------------------------------------ Atölye'ye geçiş

    void atolye() { startActivity(new Intent(this, AtolyeEkrani.class).putExtra("proje", calisan).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }

    private void koseyeBasildi() {
        govde.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
        if (web != null) { MotionEvent m = MotionEvent.obtain(SystemClock.uptimeMillis(), SystemClock.uptimeMillis(), MotionEvent.ACTION_CANCEL, kx, ky, 0); super.dispatchTouchEvent(m); m.recycle(); }
        atolye();
    }

    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: {
                int[] y = new int[2];
                govde.getLocationInWindow(y);
                kx = e.getX();
                ky = e.getY();
                if (kx - y[0] < px(64) && ky - y[1] < px(varTamEkran ? 90 : 64)) govde.postDelayed(kose, 1000);
                break;
            }
            case MotionEvent.ACTION_MOVE:
                if (Math.hypot(e.getX() - kx, e.getY() - ky) > px(12)) govde.removeCallbacks(kose);
                break;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: case MotionEvent.ACTION_POINTER_DOWN:
                govde.removeCallbacks(kose);
        }
        return super.dispatchTouchEvent(e);
    }

    // ------------------------------------------------------------ yaşam döngüsü

    @Override protected void onDestroy() { if (acik == this) acik = null; super.onDestroy(); }

    /** Atölye konsolundan yazılan satırı çalışan uygulamada yürütür; sonucu konsola yazar. */
    static void kos(android.content.Context c, String p, String kod) {
        AnaEkran e = acik;
        if (e == null || e.web == null || p == null || !p.equals(calisan)) { Kayit.yaz(c, p, "uyari", "Uygulama açık değil. Önce Çalıştır'a bas.", "konsol"); return; }
        e.runOnUiThread(() -> { if (e.web != null) e.web.evaluateJavascript("window.__kabukKos&&window.__kabukKos(" + JSONObject.quote(kod) + ")", null); });
    }

    @Override protected void onResume() {
        super.onResume();
        gorunur = true;
        if (web != null) { web.onResume(); nabizBasla(); }
        else if (calisan == null) { String p = Projeler.etkin(this); if (p != null && Projeler.giris(this, p) != null) ac(p); }        // Atölye'den dönünce proje oluştuysa
    }

    @Override protected void onPause() {
        gorunur = false;
        govde.removeCallbacks(nabiz);
        govde.removeCallbacks(kose);
        if (web != null) {
            if (!saglandi && SystemClock.uptimeMillis() - sonCevap < 4000) sayacYaz(calisan, 0);                                      // erken çıktın, bozuk değil
            if (!ArkaServis.calisiyor()) web.onPause();
        }
        super.onPause();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (tamEkrandanCik()) return;
        if (web == null) { moveTaskToBack(true); return; }
        WebView v = web;
        boolean[] oldu = {false};
        Runnable gec = () -> { if (!oldu[0]) { oldu[0] = true; moveTaskToBack(true); } };
        govde.postDelayed(gec, 700);                                                                                                  // sayfa donmuşsa da geri tuşu çalışsın
        v.evaluateJavascript("(function(){try{return !!(window.__kabukGeri&&window.__kabukGeri())}catch(e){return false}})()", s -> {
            if (oldu[0]) return;
            oldu[0] = true;
            govde.removeCallbacks(gec);
            if ("true".equals(s) || v != web) return;
            if (v.canGoBack()) v.goBack(); else moveTaskToBack(true);
        });
    }

    // ------------------------------------------------------------ başka uygulamadan paylaşılan

    @SuppressWarnings("deprecation")
    private void paylasilaniAl(Intent i) {
        List<Uri> u = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(i.getAction())) { Uri t = i.getParcelableExtra(Intent.EXTRA_STREAM); if (t != null) u.add(t); }
        else { ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) for (Uri t : l) if (t != null) u.add(t); }
        String m = i.getStringExtra(Intent.EXTRA_TEXT), b = i.getStringExtra(Intent.EXTRA_SUBJECT);
        Kopru.HAVUZ.execute(() -> {
            try {
                JSONArray y = new JSONArray();
                for (Uri t : u) {
                    if (!"content".equals(t.getScheme()) || (getPackageName() + ".dosya").equals(t.getAuthority())) continue;           // kendi özel dosyalarımız dışarıdan verdirilemez
                    String ad = System.currentTimeMillis() + "-" + ModDosya.adi(this, t);
                    File f = Depo.coz(this, null, "ortak:/gelen/" + ad).dosya;
                    Ortak.klasor(f.getParentFile());
                    try (InputStream g = getContentResolver().openInputStream(t); OutputStream o = new FileOutputStream(f)) { if (g == null) continue; Ortak.aktar(g, o); }
                    y.put("ortak:/gelen/" + ad);
                }
                Kopru.yayYaDaSakla(this, "paylasilan", new JSONObject().put("dosyalar", y).put("metin", m == null ? "" : m).put("baslik", b == null ? "" : b));
            } catch (Throwable t) { Kayit.yaz(this, calisan, "hata", "Paylaşılan alınamadı: " + Ortak.hata(t), "kabuk"); }
        });
    }
}
