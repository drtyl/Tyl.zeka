package com.drtyl.kabuk;

import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsManager;
import android.telephony.SmsMessage;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/** icerik.* (rehber, takvim, SMS, arama kaydı, galeri...), sms.*, kullanim.*, bildirimler.*, erisim.* */
final class ModVeri {
    private ModVeri() {}

    private static final Map<String, String> KISA = new HashMap<>();
    static {
        KISA.put("kisiler", "content://com.android.contacts/contacts");
        KISA.put("telefonlar", "content://com.android.contacts/data/phones");
        KISA.put("epostalar", "content://com.android.contacts/data/emails");
        KISA.put("takvimler", "content://com.android.calendar/calendars");
        KISA.put("etkinlikler", "content://com.android.calendar/events");
        KISA.put("sms", "content://sms");
        KISA.put("aramalar", "content://call_log/calls");
        KISA.put("resimler", "content://media/external/images/media");
        KISA.put("videolar", "content://media/external/video/media");
        KISA.put("sesler", "content://media/external/audio/media");
        KISA.put("dosyalar", "content://media/external/file");
    }

    private static Uri uri(JSONObject a) throws IOException {
        String s = Kopru.gerek(a, "nereden");
        String t = KISA.get(s);
        if (t == null && !s.startsWith("content://")) throw new IOException("Kaynak: " + KISA.keySet() + " ya da content:// adresi");
        return Uri.parse(t == null ? s : t);
    }

    private static String[] dizi(JSONArray a) throws JSONException {
        if (a == null) return null;
        String[] s = new String[a.length()];
        for (int i = 0; i < s.length; i++) s[i] = a.getString(i);
        return s;
    }

    private static ContentValues degerler(JSONObject o) throws JSONException {
        ContentValues v = new ContentValues();
        for (Iterator<String> i = o.keys(); i.hasNext(); ) {
            String n = i.next();
            Object d = o.get(n);
            if (d == JSONObject.NULL) v.putNull(n);
            else if (d instanceof Integer) v.put(n, (Integer) d);
            else if (d instanceof Long) v.put(n, (Long) d);
            else if (d instanceof Double) v.put(n, (Double) d);
            else if (d instanceof Boolean) v.put(n, (Boolean) d ? 1 : 0);
            else v.put(n, String.valueOf(d));
        }
        return v;
    }

    static JSONArray smsCoz(Bundle b) throws JSONException {
        JSONArray r = new JSONArray();
        SmsMessage[] m = Telephony.Sms.Intents.getMessagesFromIntent(new android.content.Intent().putExtras(b));
        if (m == null) return r;
        Map<String, StringBuilder> p = new java.util.LinkedHashMap<>();
        for (SmsMessage s : m) if (s != null) p.computeIfAbsent(String.valueOf(s.getOriginatingAddress()), z -> new StringBuilder()).append(s.getMessageBody());
        for (Map.Entry<String, StringBuilder> e : p.entrySet()) r.put(new JSONObject().put("kimden", e.getKey()).put("metin", e.getValue().toString()));
        return r;
    }

    static void kur(Kopru k) {
        final Context c = k.uyg;
        k.is("icerik.sorgu", (a, x) -> {
            JSONArray r = new JSONArray();
            int en = a.optInt("enCok", 200), n = 0;
            try (Cursor q = c.getContentResolver().query(uri(a), dizi(a.optJSONArray("alanlar")), a.has("kosul") ? a.getString("kosul") : null, dizi(a.optJSONArray("degerler")), a.has("sira") ? a.getString("sira") : null)) {
                while (q != null && q.moveToNext() && n++ < en) {
                    JSONObject o = new JSONObject();
                    for (int i = 0; i < q.getColumnCount(); i++) {
                        Object v;
                        switch (q.getType(i)) {
                            case Cursor.FIELD_TYPE_NULL: v = JSONObject.NULL; break;
                            case Cursor.FIELD_TYPE_INTEGER: v = q.getLong(i); break;
                            case Cursor.FIELD_TYPE_FLOAT: v = q.getDouble(i); break;
                            case Cursor.FIELD_TYPE_BLOB: v = new JSONObject().put("b64", Base64.encodeToString(q.getBlob(i), Base64.NO_WRAP)); break;
                            default: v = q.getString(i);
                        }
                        o.put(q.getColumnName(i), v);
                    }
                    r.put(o);
                }
            }
            return r;
        });
        k.is("icerik.ekle", (a, x) -> String.valueOf(c.getContentResolver().insert(uri(a), degerler(a.getJSONObject("deger")))));
        k.is("icerik.degistir", (a, x) -> c.getContentResolver().update(uri(a), degerler(a.getJSONObject("deger")), Kopru.gerek(a, "kosul"), dizi(a.optJSONArray("degerler"))));
        k.is("icerik.sil", (a, x) -> c.getContentResolver().delete(uri(a), Kopru.gerek(a, "kosul"), dizi(a.optJSONArray("degerler"))));
        k.is("icerik.dosyaya", (a, x) -> {
            String y = Kopru.gerek(a, "yol");
            Depo.Yer h = Depo.coz(c, y.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a), y);
            try (java.io.InputStream g = c.getContentResolver().openInputStream(uri(a))) { if (g == null) throw new IOException("Açılamadı"); Depo.yaz(c, h, Ortak.hepsi(g), "içerik"); }
            return y;
        });

        k.is("sms.gonder", (a, x) -> {
            SmsManager m = Build.VERSION.SDK_INT >= 31 ? c.getSystemService(SmsManager.class) : eskiSms();
            String t = Kopru.gerek(a, "metin"), n = Kopru.gerek(a, "kime");
            m.sendMultipartTextMessage(n, null, m.divideMessage(t), null, null);
            return null;
        });
        k.is("kullanim.ozet", (a, x) -> {
            long s = System.currentTimeMillis();
            JSONArray r = new JSONArray();
            for (UsageStats u : c.getSystemService(UsageStatsManager.class).queryAndAggregateUsageStats(a.optLong("bas", s - 24L * 3600 * 1000), a.optLong("son", s)).values())
                if (u.getTotalTimeInForeground() > 0) r.put(new JSONObject().put("paket", u.getPackageName()).put("sure", u.getTotalTimeInForeground()).put("sonKullanim", u.getLastTimeUsed()));
            return r;
        });

        k.is("bildirimler.liste", (a, x) -> BildirimDinleyici.gerek().liste());
        k.is("bildirimler.kapat", (a, x) -> { BildirimDinleyici.gerek().cancelNotification(Kopru.gerek(a, "anahtar")); return null; });
        k.is("bildirimler.yanitla", (a, x) -> { BildirimDinleyici.gerek().yanitla(Kopru.gerek(a, "anahtar"), Kopru.gerek(a, "metin")); return null; });

        k.ana("erisim.ekran", (a, x) -> ErisimServisi.gerek().ekran(a.optInt("enCok", 600)));
        k.ana("erisim.bas", (a, x) -> ErisimServisi.gerek().bas(a));
        k.ana("erisim.yaz", (a, x) -> ErisimServisi.gerek().yaz(a, Kopru.gerek(a, "metin")));
        k.ana("erisim.kaydir", (a, x) -> ErisimServisi.gerek().kaydir(a));
        k.ana("erisim.dokun", (a, x) -> { ErisimServisi.gerek().hareket((float) a.getDouble("x"), (float) a.getDouble("y"), (float) a.optDouble("x2", a.getDouble("x")), (float) a.optDouble("y2", a.getDouble("y")), a.optLong("ms", 60), x); return Kopru.SONRA; });
        k.ana("erisim.tus", (a, x) -> ErisimServisi.gerek().tus(Kopru.gerek(a, "ad")));
        k.is("erisim.olaylar", (a, x) -> { ErisimServisi.olaylariAc(a.optBoolean("ac", true)); return null; });
    }

    @SuppressWarnings("deprecation")
    private static SmsManager eskiSms() { return SmsManager.getDefault(); }
}
