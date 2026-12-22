package com.drtyl.kabuk;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Bundle;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.Locale;

/** Diğer uygulamaların ekranını okur ve kullanır. Yalnızca sen ayarlardan açarsan çalışır. Parola alanlarını okumaz. */
public final class ErisimServisi extends AccessibilityService {
    private static volatile ErisimServisi ornek;
    private static volatile boolean olaylar;

    static ErisimServisi gerek() throws IOException {
        ErisimServisi e = ornek;
        if (e == null) throw new IOException("Önce 'erisim' izni gerekiyor");
        return e;
    }
    static void olaylariAc(boolean a) { olaylar = a; }

    @Override protected void onServiceConnected() { ornek = this; }
    @Override public void onInterrupt() {}
    @Override public void onDestroy() { ornek = null; super.onDestroy(); }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (!olaylar || e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        try { Kopru.yay("ekranDegisti", new JSONObject().put("paket", String.valueOf(e.getPackageName())).put("sinif", String.valueOf(e.getClassName()))); } catch (JSONException ignored) {}
    }

    JSONObject ekran(int enCok) throws JSONException {
        AccessibilityNodeInfo k = getRootInActiveWindow();
        JSONArray r = new JSONArray();
        if (k != null) gez(k, r, enCok, 0);
        return new JSONObject().put("paket", k == null ? "" : String.valueOf(k.getPackageName())).put("ogeler", r);
    }

    private void gez(AccessibilityNodeInfo n, JSONArray r, int en, int d) throws JSONException {
        if (n == null || r.length() >= en || d > 60) return;
        String m = n.isPassword() ? "" : yazi(n.getText()), a = yazi(n.getContentDescription());
        if (n.isVisibleToUser() && (!m.isEmpty() || !a.isEmpty() || n.isClickable() || n.isEditable() || n.isScrollable())) {
            Rect b = new Rect();
            n.getBoundsInScreen(b);
            JSONObject o = new JSONObject().put("tur", yazi(n.getClassName()).replaceAll(".*\\.", "")).put("x", b.centerX()).put("y", b.centerY()).put("en", b.width()).put("boy", b.height());
            if (!m.isEmpty()) o.put("metin", m);
            if (!a.isEmpty()) o.put("aciklama", a);
            if (n.getViewIdResourceName() != null) o.put("id", n.getViewIdResourceName());
            if (n.isClickable()) o.put("basilir", true);
            if (n.isEditable()) o.put("yazilir", true);
            if (n.isScrollable()) o.put("kayar", true);
            if (n.isPassword()) o.put("parola", true);
            if (n.isCheckable()) o.put("secili", n.isChecked());
            r.put(o);
        }
        for (int i = 0; i < n.getChildCount(); i++) gez(n.getChild(i), r, en, d + 1);
    }

    private static String yazi(CharSequence s) { return s == null ? "" : s.toString(); }

    private AccessibilityNodeInfo bul(AccessibilityNodeInfo n, String metin, String id, String ozellik, int d) {
        if (n == null || d > 60) return null;
        boolean uygun = n.isVisibleToUser() && (id.isEmpty() || id.equals(n.getViewIdResourceName()) || yazi(n.getViewIdResourceName()).endsWith("/" + id))
                && (metin.isEmpty() || esit(n.getText(), metin) || esit(n.getContentDescription(), metin))
                && (ozellik.isEmpty() || (ozellik.equals("yazilir") ? n.isEditable() : n.isScrollable()));
        if (uygun && !(metin.isEmpty() && id.isEmpty() && ozellik.isEmpty())) return n;
        for (int i = 0; i < n.getChildCount(); i++) { AccessibilityNodeInfo r = bul(n.getChild(i), metin, id, ozellik, d + 1); if (r != null) return r; }
        return null;
    }

    private static boolean esit(CharSequence a, String b) { Locale t = new Locale("tr"); return a != null && a.toString().trim().toLowerCase(t).equals(b.trim().toLowerCase(t)); }

    boolean bas(JSONObject a) {
        AccessibilityNodeInfo n = bul(getRootInActiveWindow(), a.optString("metin"), a.optString("id"), "", 0);
        while (n != null && !n.isClickable()) n = n.getParent();
        return n != null && n.performAction(a.optBoolean("uzun") ? AccessibilityNodeInfo.ACTION_LONG_CLICK : AccessibilityNodeInfo.ACTION_CLICK);
    }

    boolean yaz(JSONObject a, String metin) {
        AccessibilityNodeInfo k = getRootInActiveWindow(), n = k == null ? null : a.has("id") ? bul(k, "", a.optString("id"), "yazilir", 0) : k.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (n == null) n = bul(k, "", "", "yazilir", 0);
        if (n == null || n.isPassword()) return false;
        Bundle b = new Bundle();
        b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, metin);
        return n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
    }

    boolean kaydir(JSONObject a) {
        AccessibilityNodeInfo n = bul(getRootInActiveWindow(), "", a.optString("id"), "kayar", 0);
        return n != null && n.performAction(a.optString("yon", "asagi").equals("yukari") ? AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD : AccessibilityNodeInfo.ACTION_SCROLL_FORWARD);
    }

    void hareket(float x1, float y1, float x2, float y2, long ms, Cagri c) {
        Path p = new Path();
        p.moveTo(Math.max(0, x1), Math.max(0, y1));
        if (x1 != x2 || y1 != y2) p.lineTo(Math.max(0, x2), Math.max(0, y2));
        boolean ok = dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p, 0, Math.max(1, Math.min(ms, 50000)))).build(), new GestureResultCallback() {
            @Override public void onCompleted(GestureDescription g) { c.tamam(true); }
            @Override public void onCancelled(GestureDescription g) { c.tamam(false); }
        }, null);
        if (!ok) c.hata("Dokunulamadı");
    }

    boolean tus(String ad) throws IOException {
        switch (ad) {
            case "geri": return performGlobalAction(GLOBAL_ACTION_BACK);
            case "anaEkran": return performGlobalAction(GLOBAL_ACTION_HOME);
            case "sonlar": return performGlobalAction(GLOBAL_ACTION_RECENTS);
            case "bildirimler": return performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
            case "hizliAyarlar": return performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
            case "kilitle": return performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
            case "ekranGoruntusu": return performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT);
            default: throw new IOException("Tuş: geri, anaEkran, sonlar, bildirimler, hizliAyarlar, kilitle, ekranGoruntusu");
        }
    }
}
