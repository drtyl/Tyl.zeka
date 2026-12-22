package com.drtyl.kabuk;

import android.app.AlarmManager;
import android.app.AppOpsManager;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.os.Process;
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
        n("arkaKonum", "Arka planda konum", "Ekran kapalıyken de konum. Önce Konum izni gerekir", 0, 999, "ACCESS_BACKGROUND_LOCATION");
        n("rehber", "Rehber", "Kişileri okumak ve eklemek", 0, 999, "READ_CONTACTS", "WRITE_CONTACTS");
        n("takvim", "Takvim", "Etkinlikleri okumak ve eklemek", 0, 999, "READ_CALENDAR", "WRITE_CALENDAR");
        n("sms", "SMS", "Mesaj okumak, almak ve göndermek", 0, 999, "READ_SMS", "RECEIVE_SMS", "SEND_SMS", "RECEIVE_MMS");
        n("telefon", "Telefon", "Arama yapmak, yanıtlamak, hat durumunu bilmek", 0, 999, "CALL_PHONE", "READ_PHONE_STATE", "ANSWER_PHONE_CALLS", "READ_PHONE_NUMBERS");
        n("aramaKaydi", "Arama geçmişi", "Kimin aradığını okumak", 0, 999, "READ_CALL_LOG", "WRITE_CALL_LOG");
        n("fotograf", "Fotoğraf ve video", "Galeriye ulaşmak", 33, 999, "READ_MEDIA_IMAGES", "READ_MEDIA_VIDEO");
        n("muzik", "Müzik ve ses dosyaları", "Ses dosyalarına ulaşmak", 33, 999, "READ_MEDIA_AUDIO");
        n("depolama", "Depolama", "Telefondaki dosyalara ulaşmak", 0, 32, "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE");
        n("medyaKonum", "Fotoğraf konumu", "Fotoğrafın çekildiği yeri okumak", 0, 999, "ACCESS_MEDIA_LOCATION");
        n("bluetooth", "Bluetooth", "Yakındaki cihazlara bağlanmak", 31, 999, "BLUETOOTH_CONNECT", "BLUETOOTH_SCAN", "BLUETOOTH_ADVERTISE");
        n("yakinWifi", "Yakındaki Wi-Fi", "Wi-Fi cihazlarını bulmak", 33, 999, "NEARBY_WIFI_DEVICES");
        n("uwb", "Yakın mesafe ölçümü", "Ultra geniş bant cihazlar", 31, 999, "UWB_RANGING");
        n("hareket", "Hareket ve adım", "Adım saymak, hareketi tanımak", 0, 999, "ACTIVITY_RECOGNITION");
        n("vucut", "Vücut sensörleri", "Nabız gibi sensörler", 0, 999, "BODY_SENSORS");
        n("hesaplar", "Hesaplar", "Telefondaki hesap adlarını görmek", 0, 999, "GET_ACCOUNTS");

        o("ustte", "Diğer uygulamaların üstünde görünme", "Küçük pencere, balon; arka plandan ekran açma", 0);
        o("tumDosyalar", "Bütün dosyalar", "Telefondaki her dosyayı okuyup yazmak", 30);
        o("erisim", "Erişilebilirlik (diğer uygulamaları kullanma)", "Ekranı okumak, dokunmak, yazmak", 0);
        o("bildirimDinle", "Bildirimleri okuma", "Diğer uygulamaların bildirimlerini görmek ve yanıtlamak", 0);
        o("kullanim", "Kullanım bilgisi", "Hangi uygulama ne kadar kullanılmış", 0);
        o("kesinAlarm", "Kesin alarm", "Tam saatinde çalmak", 31);
        o("tamEkranBildirim", "Tam ekran bildirim", "Kilit ekranında alarm göstermek", 34);
        o("pil", "Pil kısıtlamasından muaf olma", "Arka planda durdurulmamak", 0);
        o("ayarYaz", "Sistem ayarları", "Parlaklık, zil sesi gibi ayarları değiştirmek", 0);
        o("rahatsizEtme", "Rahatsız etme", "Sessiz modu yönetmek", 0);
        o("uygulamaKur", "Uygulama kurma", "APK kurma ekranını açmak", 0);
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
                if (Build.VERSION.SDK_INT >= 33 && p.endsWith("RECEIVE_MMS")) continue;
                if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
            }
            return true;
        }
        switch (i.id) {
            case "ustte": return Settings.canDrawOverlays(c);
            case "tumDosyalar": return Build.VERSION.SDK_INT < 30 || Environment.isExternalStorageManager();
            case "erisim": return ayardaVar(c, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, new ComponentName(c, ErisimServisi.class));
            case "bildirimDinle": return ayardaVar(c, "enabled_notification_listeners", new ComponentName(c, BildirimDinleyici.class));
            case "kullanim": return c.getSystemService(AppOpsManager.class).unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED;
            case "kesinAlarm": return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
            case "tamEkranBildirim": return Build.VERSION.SDK_INT < 34 || c.getSystemService(NotificationManager.class).canUseFullScreenIntent();
            case "pil": return c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName());
            case "ayarYaz": return Settings.System.canWrite(c);
            case "rahatsizEtme": return c.getSystemService(NotificationManager.class).isNotificationPolicyAccessGranted();
            case "uygulamaKur": return c.getPackageManager().canRequestPackageInstalls();
            default: return false;
        }
    }

    private static boolean ayardaVar(Context c, String ayar, ComponentName b) {
        String s = Settings.Secure.getString(c.getContentResolver(), ayar);
        if (s != null) for (String p : s.split(":")) if (b.equals(ComponentName.unflattenFromString(p))) return true;
        return false;
    }

    private static Intent ayar(Context c, String id) {
        Uri p = Uri.parse("package:" + c.getPackageName());
        switch (id) {
            case "ustte": return new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, p);
            case "tumDosyalar": return new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, p);
            case "erisim": return new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            case "bildirimDinle": return new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            case "kullanim": return new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            case "kesinAlarm": return new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, p);
            case "tamEkranBildirim": return new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, p);
            case "pil": return new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, p);
            case "ayarYaz": return new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, p);
            case "rahatsizEtme": return new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS);
            case "uygulamaKur": return new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, p);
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
            boolean arka = false;
            for (String id : idler) {
                Izin i = bul(id);
                if (var(e, i)) continue;
                if (id.equals("arkaKonum")) arka = true; else if (i.ozel) ozel.add(i); else normal.add(i);
            }
            if (arka) normal.add(bul("konum"));
            List<String> p = new ArrayList<>();
            for (Izin i : normal) for (String s : i.android) if (!p.contains(s)) p.add(s);
            final boolean ark = arka;
            e.izinIste(p.toArray(new String[0]), yok -> {
                if (ark && Build.VERSION.SDK_INT >= 29) e.izinIste(new String[]{android.Manifest.permission.ACCESS_BACKGROUND_LOCATION}, y2 -> ozelIste(e, idler, ozel, 0, x));
                else ozelIste(e, idler, ozel, 0, x);
            });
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
