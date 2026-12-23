package com.drtyl.kabuk;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/** icerik.*: takvim ve galeri kayıtları */
final class ModVeri {
    private ModVeri() {}

    private static final Map<String, String> KISA = new HashMap<>();
    static {
        KISA.put("takvimler", "content://com.android.calendar/calendars");
        KISA.put("etkinlikler", "content://com.android.calendar/events");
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
    }
}
