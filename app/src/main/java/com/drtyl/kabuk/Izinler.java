package com.drtyl.kabuk;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Kabuğun taşıdığı izinler. "normal" olanlar telefonun sorduğu, "ozel" olanlar ayarlardan açılan izinlerdir. */
final class Izinler {
    private Izinler() {}

    static final class Izin {
        final String id, ad, ne;
        final boolean ozel;
        final int enAz, enCok;
        final String[] android;
        Izin(String id, String ad, String ne, boolean ozel, int enAz, int enCok, String... android) { this.id = id; this.ad = ad; this.ne = ne; this.ozel = ozel; this.enAz = enAz; this.enCok = enCok; this.android = android; }
        boolean gecerli() { return Build.VERSION.SDK_INT >= enAz && Build.VERSION.SDK_INT <= enCok; }
    }

    private static final Map<String, Izin> HEPSI = new LinkedHashMap<>();
    private static void n(String id, String ad, String ne, int a, int c, String... p) {
        String[] t = new String[p.length];
        for (int i = 0; i < p.length; i++) t[i] = p[i].contains(".") ? p[i] : "android.permission." + p[i];
        HEPSI.put(id, new Izin(id, ad, ne, false, a, c, t));
    }
    private static void o(String id, String ad, String ne, int a) { HEPSI.put(id, new Izin(id, ad, ne, true, a, 999)); }

    static {
        n("bildirim", "Bildirim", "Bildirim göstermek", 33, 999, "POST_NOTIFICATIONS");
        n("mikrofon", "Mikrofon", "Seni dinlemek, ses kaydetmek", 0, 999, "RECORD_AUDIO");
        n("kamera", "Kamera", "Görmek, fotoğraf ve video çekmek", 0, 999, "CAMERA");
        n("konum", "Konum", "Nerede olduğunu bilmek", 0, 999, "ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION");
        n("takvim", "Takvim", "Etkinlikleri okumak ve eklemek", 0, 999, "READ_CALENDAR", "WRITE_CALENDAR");
        n("fotograf", "Fotoğraf ve video", "Galeriye ulaşmak", 33, 999, "READ_MEDIA_IMAGES", "READ_MEDIA_VIDEO");
        n("muzik", "Müzik ve ses dosyaları", "Ses dosyalarına ulaşmak", 33, 999, "READ_MEDIA_AUDIO");
        n("depolama", "Depolama", "Telefondaki dosyalara ulaşmak", 0, 32, "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE");
        n("bluetooth", "Bluetooth", "Yakındaki cihazlara bağlanmak", 31, 999, "BLUETOOTH_CONNECT", "BLUETOOTH_SCAN");
        n("hareket", "Hareket ve adım", "Adım saymak, hareketi tanımak", 0, 999, "ACTIVITY_RECOGNITION");

        o("kesinAlarm", "Kesin alarm", "Tam saatinde çalmak", 31);
        o("pil", "Pil kısıtlamasından muaf olma", "Arka planda durdurulmamak", 0);
    }

    static Izin bul(String id) throws java.io.IOException {
        Izin i = HEPSI.get(id);
        if (i == null) throw new java.io.IOException("Böyle bir izin yok: " + id);
        return i;
    }

    static boolean var(Context c, Izin i) {
        if (!i.gecerli()) return true;
        if (!i.ozel) {
            for (String p : i.android) {
                if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
            }
            return true;
        }
        switch (i.id) {
            case "kesinAlarm": return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
            case "pil": return c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName());
            default: return false;
        }
    }

    private static Intent ayar(Context c, String id) {
        Uri p = Uri.parse("package:" + c.getPackageName());
        switch (id) {
            case "kesinAlarm": return new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, p);
            case "pil": return new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            default: return uygulamaBilgisi(c);
        }
    }

    static Intent uygulamaBilgisi(Context c) { return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName())); }

    static JSONArray liste(Context c) throws JSONException {
        JSONArray a = new JSONArray();
        for (Izin i : HEPSI.values()) if (i.gecerli()) a.put(new JSONObject().put("id", i.id).put("ad", i.ad).put("ne", i.ne).put("ozel", i.ozel).put("var", var(c, i)));
        return a;
    }

    /** İzinleri ister. Sonuç: { id: true/false }. Özel izinlerde ayar ekranını açar, dönünce bakar. */
    static void iste(KopruEkrani e, List<String> idler, Cagri x) {
        try {
            List<Izin> normal = new ArrayList<>(), ozel = new ArrayList<>();
            for (String id : idler) {
                Izin i = bul(id);
                if (var(e, i)) continue;
                if (i.ozel) ozel.add(i); else normal.add(i);
            }
            List<String> p = new ArrayList<>();
            for (Izin i : normal) for (String s : i.android) if (!p.contains(s)) p.add(s);
            e.izinIste(p.toArray(new String[0]), yok -> ozelIste(e, idler, ozel, 0, x));
        } catch (Throwable t) { x.hata(t); }
    }

    private static void ozelIste(KopruEkrani e, List<String> idler, List<Izin> l, int n, Cagri x) {
        if (n >= l.size()) {
            try {
                JSONObject s = new JSONObject();
                for (String id : idler) s.put(id, var(e, bul(id)));
                x.tamam(s);
            } catch (Throwable t) { x.hata(t); }
            return;
        }
        KopruEkrani.EkranSonucu sonra = (kod, veri) -> ozelIste(e, idler, l, n + 1, x);
        try { e.sonucIste(ayar(e, l.get(n).id), sonra); }
        catch (RuntimeException h) { try { e.sonucIste(uygulamaBilgisi(e), sonra); } catch (RuntimeException h2) { x.hata(h2); } }
    }
}
