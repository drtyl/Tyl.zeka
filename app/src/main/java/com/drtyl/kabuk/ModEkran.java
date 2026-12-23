package com.drtyl.kabuk;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

/** ekran.* */
final class ModEkran {
    private ModEkran() {}

    @SuppressWarnings("deprecation")
    static void tamEkran(Activity e, boolean ac) {
        Window w = e.getWindow();
        if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = w.getAttributes(); p.layoutInDisplayCutoutMode = ac ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT; w.setAttributes(p); }
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(!ac);
            WindowInsetsController k = w.getInsetsController();
            if (k == null) return;
            k.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (ac) k.hide(WindowInsets.Type.systemBars()); else k.show(WindowInsets.Type.systemBars());
        } else {
            w.getDecorView().setSystemUiVisibility(ac ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION : 0);
        }
    }

    static void yon(Activity e, String y) {
        e.setRequestedOrientation(y.equals("dikey") ? ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT : y.equals("yatay") ? ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
    }

    static void acik(Activity e, boolean a) {
        if (a) e.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else e.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @SuppressWarnings("deprecation")
    static void renk(Activity e, String ust, String alt) {
        Window w = e.getWindow();
        int u = Color.parseColor(ust), a = Color.parseColor(alt);
        w.setStatusBarColor(u);
        w.setNavigationBarColor(a);
        int f = w.getDecorView().getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (Color.luminance(u) > 0.5) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Color.luminance(a) > 0.5) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        w.getDecorView().setSystemUiVisibility(f);
    }

    static void kur(Kopru k) {
        k.ana("ekran.tamEkran", (a, x) -> { tamEkran(k.ekranGerek(), a.optBoolean("ac", true)); return null; });
        k.ana("ekran.yon", (a, x) -> { yon(k.ekranGerek(), a.optString("yon", "")); return null; });
        k.ana("ekran.acikTut", (a, x) -> { acik(k.ekranGerek(), a.optBoolean("ac", true)); return null; });
        k.ana("ekran.renk", (a, x) -> { String u = Kopru.gerek(a, "ust"); renk(k.ekranGerek(), u, a.optString("alt", u)); return null; });
        k.ana("ekran.parlaklik", (a, x) -> {
            Window w = k.ekranGerek().getWindow();
            WindowManager.LayoutParams p = w.getAttributes();
            double y = a.optDouble("yuzde", -1);
            p.screenBrightness = y < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : (float) Math.max(0.01, Math.min(1, y / 100));
            w.setAttributes(p);
            return null;
        });
        k.ana("ekran.kilitUstunde", (a, x) -> { KopruEkrani e = k.ekranGerek(); e.setShowWhenLocked(a.optBoolean("ac", true)); e.setTurnScreenOn(a.optBoolean("ac", true)); return null; });
        k.ana("ekran.gizle", (a, x) -> {                    // ekran görüntüsü alınmasını engeller
            Window w = k.ekranGerek().getWindow();
            if (a.optBoolean("ac", true)) w.addFlags(WindowManager.LayoutParams.FLAG_SECURE); else w.clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            return null;
        });
        k.ana("ekran.mesaj", (a, x) -> { Toast.makeText(k.uyg, Kopru.gerek(a, "metin"), a.optBoolean("uzun") ? Toast.LENGTH_LONG : Toast.LENGTH_SHORT).show(); return null; });
        k.ana("ekran.klavye", (a, x) -> {
            InputMethodManager m = k.uyg.getSystemService(InputMethodManager.class);
            if (a.optBoolean("ac", true)) { k.web.requestFocus(); m.showSoftInput(k.web, 0); } else m.hideSoftInputFromWindow(k.web.getWindowToken(), 0);
            return null;
        });
        k.ana("ekran.goruntu", (a, x) -> {                  // sayfanın kendi görüntüsü, dosyaya
            if (k.web.getWidth() == 0) throw new IOException("Ekran görünmüyor");
            Bitmap b = Bitmap.createBitmap(k.web.getWidth(), k.web.getHeight(), Bitmap.Config.ARGB_8888);
            k.web.draw(new Canvas(b));
            String y = a.optString("yol", "gecici:/ekran.png");
            Depo.Yer h = Depo.coz(k.uyg, y.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a), y);
            Kopru.HAVUZ.execute(() -> { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.PNG, 100, o); Depo.yaz(k.uyg, h, o.toByteArray(), "ekran"); x.tamam(y); } catch (Throwable t) { x.hata(t); } });
            return Kopru.SONRA;
        });
        k.ana("ekran.olcu", (a, x) -> {
            float d = k.uyg.getResources().getDisplayMetrics().density;
            JSONObject o = new JSONObject().put("en", k.web.getWidth() / d).put("boy", k.web.getHeight() / d).put("yogunluk", d).put("ust", 0).put("alt", 0);
            if (Build.VERSION.SDK_INT >= 30 && k.web.getRootWindowInsets() != null) {
                android.graphics.Insets i = k.web.getRootWindowInsets().getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                o.put("ust", i.top / d).put("alt", i.bottom / d);
            }
            return o;
        });
    }
}
