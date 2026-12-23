package com.drtyl.kabuk;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.RingtoneManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/** bildirim.*, alarm.*, arka.* */
final class ModBildirim {
    private ModBildirim() {}

    static void kanallar(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel n = new NotificationChannel("genel", "Bildirimler", NotificationManager.IMPORTANCE_DEFAULT);
        NotificationChannel o = new NotificationChannel("onemli", "Önemli bildirimler", NotificationManager.IMPORTANCE_HIGH);
        o.enableVibration(true);
        NotificationChannel s = new NotificationChannel("sessiz", "Sessiz bildirimler", NotificationManager.IMPORTANCE_LOW);
        NotificationChannel a = new NotificationChannel("alarm", "Alarmlar", NotificationManager.IMPORTANCE_HIGH);
        a.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        a.enableVibration(true);
        a.setBypassDnd(true);
        a.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel k = new NotificationChannel("arka", "Arka planda çalışma", NotificationManager.IMPORTANCE_LOW);
        k.setShowBadge(false);
        for (NotificationChannel x : new NotificationChannel[]{n, o, s, a, k}) m.createNotificationChannel(x);
    }

    static int no(String anahtar) { return anahtar.hashCode() == 1 ? 2 : anahtar.hashCode(); }

    /** { id, baslik, metin, tur: genel|onemli|sessiz|alarm, dugmeler:[{id,ad,yaz}], kalici, resim, ilerleme, veri } */
    static Notification yap(Context c, JSONObject a, String proje) throws JSONException, IOException {
        String id = a.optString("id", "lonca"), tur = a.optString("tur", "genel");
        if (c.getSystemService(NotificationManager.class).getNotificationChannel(tur) == null) throw new IOException("Bildirim türü: genel, onemli, sessiz, alarm");
        Notification.Builder b = new Notification.Builder(c, tur).setSmallIcon(R.drawable.ic_bildirim).setContentTitle(a.optString("baslik", "Lonca"))
                .setContentText(a.optString("metin")).setAutoCancel(!a.optBoolean("kalici")).setOngoing(a.optBoolean("kalici")).setShowWhen(true).setOnlyAlertOnce(a.optBoolean("sessizGuncelle"))
                .setContentIntent(ac(c, id, "", a.opt("veri"), proje));
        if (a.has("grup")) b.setGroup(a.getString("grup"));
        if (a.has("renk")) b.setColor(android.graphics.Color.parseColor(a.getString("renk")));
        if (a.has("ilerleme")) { double i = a.getDouble("ilerleme"); b.setProgress(100, (int) i, i < 0); }
        Bitmap r = a.has("resim") ? BitmapFactory.decodeFile(Depo.coz(c, proje, a.getString("resim")).dosya.getPath()) : null;
        if (r != null) b.setLargeIcon(r).setStyle(new Notification.BigPictureStyle().bigPicture(r)); else b.setStyle(new Notification.BigTextStyle().bigText(a.optString("metin")));
        JSONArray d = a.optJSONArray("dugmeler");
        if (d != null) for (int i = 0; i < Math.min(3, d.length()); i++) {
            JSONObject o = d.getJSONObject(i);
            Intent n = new Intent(c, OlayAlici.class).setAction(OlayAlici.DUGME).putExtra("id", id).putExtra("dugme", o.optString("id", o.getString("ad"))).putExtra("veri", String.valueOf(a.opt("veri"))).putExtra("ac", o.optBoolean("ac")).putExtra("proje", proje);
            boolean yaz = o.optBoolean("yaz");
            int k = (id + "/" + i).hashCode();
            PendingIntent p = o.optBoolean("ac") ? ac(c, id, o.optString("id", o.getString("ad")), a.opt("veri"), proje)
                    : PendingIntent.getBroadcast(c, k, n, PendingIntent.FLAG_UPDATE_CURRENT | (yaz ? (android.os.Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0) : PendingIntent.FLAG_IMMUTABLE));
            Notification.Action.Builder e = new Notification.Action.Builder(null, o.getString("ad"), p);
            if (yaz) e.addRemoteInput(new android.app.RemoteInput.Builder("yazi").setLabel(o.getString("ad")).build());
            b.addAction(e.build());
        }
        if (tur.equals("alarm")) { b.setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC).setFullScreenIntent(ac(c, id, "", a.opt("veri"), proje), true).setDeleteIntent(null); }
        Notification n = b.build();
        if (tur.equals("alarm")) n.flags |= Notification.FLAG_INSISTENT;      // kapatılana kadar çalar
        return n;
    }

    private static PendingIntent ac(Context c, String id, String dugme, Object veri, String proje) {
        Intent i = new Intent(c, AnaEkran.class).setAction(AnaEkran.BILDIRIM + "." + (id + "/" + dugme).hashCode()).putExtra("bildirim", id).putExtra("dugme", dugme).putExtra("veri", String.valueOf(veri)).putExtra("proje", proje)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, (id + "/" + dugme).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static JSONObject tik(String id, String dugme, String veri, String yazi) throws JSONException {
        Object v = JSONObject.NULL;
        if (veri != null && !veri.equals("null")) try { v = new org.json.JSONTokener(veri).nextValue(); } catch (JSONException e) { v = veri; }
        return new JSONObject().put("id", id).put("dugme", dugme == null ? "" : dugme).put("veri", v).put("yazi", yazi == null ? "" : yazi);
    }

    static void kur(Kopru k) {
        final Context c = k.uyg;
        final NotificationManager m = c.getSystemService(NotificationManager.class);
        k.is("bildirim.goster", (a, x) -> {
            if (!m.areNotificationsEnabled()) throw new SecurityException("Önce bildirim izni iste");
            m.notify(no(a.optString("id", "lonca")), yap(c, a, k.projesi(a)));
            return null;
        });
        k.is("bildirim.kaldir", (a, x) -> { if (a.has("id")) m.cancel(no(a.getString("id"))); else m.cancelAll(); return null; });

        k.is("alarm.kur", (a, x) -> Alarmlar.kur(c, a, k.projesi(a)));
        k.is("alarm.liste", (a, x) -> Alarmlar.liste(c));
        k.is("alarm.sil", (a, x) -> { Alarmlar.sil(c, Kopru.gerek(a, "id")); return null; });
        k.is("alarm.sustur", (a, x) -> { m.cancel(no("alarm:" + Kopru.gerek(a, "id"))); return null; });

        /* { baslik, metin, sayfa: "arka.html", uyanik: true, turler: ["mikrofon","konum","kamera"], acilista: true } */
        k.ana("arka.baslat", (a, x) -> {
            JSONObject o = new JSONObject(a.toString()).put("proje", k.projesi(a));
            if (o.has("sayfa") && !Depo.coz(c, o.getString("proje"), o.getString("sayfa")).dosya.isFile()) throw new IOException("Arka plan sayfası yok: " + o.getString("sayfa"));
            ArkaServis.baslat(c, o);
            return null;
        });
        k.ana("arka.durdur", (a, x) -> { ArkaServis.durdur(c); return null; });
        k.ana("arka.calisiyor", (a, x) -> ArkaServis.calisiyor());
        k.is("arka.gonder", (a, x) -> { Kopru.yay("ileti", new JSONObject().put("ad", a.optString("ad")).put("veri", a.opt("veri")).put("kimden", k.ekran == null ? "arka" : "ekran")); return null; });
    }
}
