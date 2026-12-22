package com.drtyl.kabuk;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.Calendar;

/**
 * Alarmlar uygulama kapalıyken de çalar, telefon yeniden açılınca yeniden kurulur.
 * { id, an: ms }  ya da  { id, saat: "07:30", gunler: [1..7] }  (1 = Pazartesi). gunler yoksa bir kez.
 * Ek: baslik, metin, tur: "alarm" | "onemli" | "genel" | "sessiz" | "yok" (yalnızca olay), veri, aralik: dakika
 */
final class Alarmlar {
    private Alarmlar() {}

    private static File dosya(Context c) { return new File(Ortak.kabuk(c), "alarmlar.json"); }

    static synchronized JSONArray liste(Context c) throws JSONException {
        JSONObject o = Ortak.json(dosya(c));
        JSONArray r = new JSONArray(), n = o.names();
        if (n != null) for (int i = 0; i < n.length(); i++) r.put(o.getJSONObject(n.getString(i)));
        return r;
    }

    static synchronized JSONObject kur(Context c, JSONObject a, String proje) throws JSONException, IOException {
        JSONObject y = new JSONObject(a.toString()).put("id", Kopru.gerek(a, "id")).put("proje", proje);
        long an = sonraki(y, System.currentTimeMillis());
        if (an <= 0) throw new IOException("Alarm zamanı geçmiş ya da yazılmamış");
        y.put("siradaki", an);
        JSONObject o = Ortak.json(dosya(c));
        o.put(y.getString("id"), y);
        Ortak.yaz(dosya(c), o.toString());
        zamanla(c, y);
        return y;
    }

    static synchronized void sil(Context c, String id) throws IOException {
        JSONObject o = Ortak.json(dosya(c));
        o.remove(id);
        Ortak.yaz(dosya(c), o.toString());
        c.getSystemService(AlarmManager.class).cancel(niyet(c, id));
    }

    static long sonraki(JSONObject a, long simdi) throws JSONException, IOException {
        if (a.has("saat")) {
            String s = a.getString("saat");
            if (!s.matches("([01]?\\d|2[0-3]):[0-5]\\d")) throw new IOException("Saat 07:30 gibi yazılmalı");
            String[] p = s.split(":");
            JSONArray g = a.optJSONArray("gunler");
            for (int i = 0; i <= 7; i++) {
                Calendar t = Calendar.getInstance();
                t.setTimeInMillis(simdi);
                t.add(Calendar.DAY_OF_MONTH, i);
                t.set(Calendar.HOUR_OF_DAY, Integer.parseInt(p[0]));
                t.set(Calendar.MINUTE, Integer.parseInt(p[1]));
                t.set(Calendar.SECOND, 0);
                t.set(Calendar.MILLISECOND, 0);
                if (t.getTimeInMillis() <= simdi) continue;
                if (g == null || g.length() == 0) return t.getTimeInMillis();
                int gun = (t.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1;            // Pazartesi = 1
                for (int n = 0; n < g.length(); n++) if (g.getInt(n) == gun) return t.getTimeInMillis();
            }
            return 0;
        }
        long an = a.optLong("an", 0), ar = a.optLong("aralik", 0) * 60000;
        if (an <= simdi && ar > 0) an = an <= 0 ? simdi + ar : an + ((simdi - an) / ar + 1) * ar;
        return an > simdi ? an : 0;
    }

    private static PendingIntent niyet(Context c, String id) {
        return PendingIntent.getBroadcast(c, ("alarm:" + id).hashCode(), new Intent(c, OlayAlici.class).setAction(OlayAlici.ALARM + "." + id.hashCode()).putExtra("id", id), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void zamanla(Context c, JSONObject a) throws JSONException {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        long an = a.getLong("siradaki");
        PendingIntent p = niyet(c, a.getString("id"));
        if (Build.VERSION.SDK_INT >= 31 && !m.canScheduleExactAlarms()) { m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, an, p); return; }
        if (a.optString("tur", "alarm").equals("alarm"))
            m.setAlarmClock(new AlarmManager.AlarmClockInfo(an, PendingIntent.getActivity(c, 0, new Intent(c, AnaEkran.class).setAction(Intent.ACTION_MAIN), PendingIntent.FLAG_IMMUTABLE)), p);
        else m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, an, p);
    }

    static synchronized void caldi(Context c, String id) throws JSONException, IOException {
        JSONObject o = Ortak.json(dosya(c)), a = o.optJSONObject(id);
        if (a == null) return;
        if (!a.optString("tur", "alarm").equals("yok") && c.getSystemService(NotificationManager.class).areNotificationsEnabled()) {
            JSONObject b = new JSONObject().put("id", "alarm:" + id).put("baslik", a.optString("baslik", "Alarm")).put("metin", a.optString("metin", a.optString("saat"))).put("tur", a.optString("tur", "alarm")).put("veri", a.opt("veri"))
                    .put("dugmeler", new JSONArray().put(new JSONObject().put("id", "kapat").put("ad", "Kapat")));
            c.getSystemService(NotificationManager.class).notify(ModBildirim.no("alarm:" + id), ModBildirim.yap(c, b, a.optString("proje")));
        }
        Kopru.yayYaDaSakla(c, "alarm", new JSONObject(a.toString()));
        boolean tekrar = a.optLong("aralik", 0) > 0 || (a.optJSONArray("gunler") != null && a.getJSONArray("gunler").length() > 0);
        long s = tekrar ? sonraki(a, System.currentTimeMillis() + 1000) : 0;
        if (s > 0) { a.put("siradaki", s); zamanla(c, a); } else o.remove(id);
        Ortak.yaz(dosya(c), o.toString());
    }

    /** Telefon açılınca ya da saat değişince hepsini yeniden kurar. Kaçırılanları hemen bildirir. */
    static synchronized void yenidenKur(Context c) {
        try {
            JSONArray l = liste(c);
            for (int i = 0; i < l.length(); i++) {
                JSONObject a = l.getJSONObject(i);
                if (a.optLong("siradaki") <= System.currentTimeMillis()) { caldi(c, a.getString("id")); continue; }
                if (a.has("saat")) {
                    a.put("siradaki", sonraki(a, System.currentTimeMillis()));
                    JSONObject o = Ortak.json(dosya(c));
                    Ortak.yaz(dosya(c), o.put(a.getString("id"), a).toString());
                }
                zamanla(c, a);
            }
        } catch (JSONException | IOException e) { android.util.Log.w("Kabuk", "alarm", e); }
    }
}
