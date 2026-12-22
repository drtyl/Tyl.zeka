package com.drtyl.kabuk;

import android.app.ActivityManager;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.StatFs;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/** izin.*, cihaz.*, pano.*, uygulama.*, niyet.*, yayin.*, kabuk.* */
final class ModSistem {
    private ModSistem() {}

    static void kur(Kopru k) {
        final Context c = k.uyg;

        // ---------------------------------------------------- izin
        k.is("izin.liste", (a, x) -> Izinler.liste(c));
        k.is("izin.var", (a, x) -> Izinler.var(c, Izinler.bul(Kopru.gerek(a, "id"))));
        k.ana("izin.iste", (a, x) -> {
            List<String> l = new ArrayList<>();
            JSONArray i = a.getJSONArray("idler");
            for (int n = 0; n < i.length(); n++) l.add(i.getString(n));
            Izinler.iste(k.ekranGerek(), l, x);
            return Kopru.SONRA;
        });
        k.ana("izin.ayarlar", (a, x) -> { k.ekranGerek().startActivity(Izinler.uygulamaBilgisi(c)); return null; });

        // ---------------------------------------------------- cihaz
        k.is("cihaz.bilgi", (a, x) -> {
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            c.getSystemService(ActivityManager.class).getMemoryInfo(m);
            StatFs d = new StatFs(c.getFilesDir().getPath());
            PackageInfo w = WebView.getCurrentWebViewPackage(), p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return new JSONObject().put("uretici", Build.MANUFACTURER).put("model", Build.MODEL).put("android", Build.VERSION.RELEASE).put("sdk", Build.VERSION.SDK_INT)
                    .put("islemciler", new JSONArray(Build.SUPPORTED_ABIS)).put("cekirdek", Runtime.getRuntime().availableProcessors())
                    .put("bellek", m.totalMem).put("bosBellek", m.availMem).put("alan", d.getTotalBytes()).put("bosAlan", d.getAvailableBytes())
                    .put("webview", w == null ? "" : w.versionName).put("kabuk", p.versionName);
        });
        k.is("cihaz.pil", (a, x) -> {
            Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (i == null) return null;
            int s = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
            return new JSONObject().put("yuzde", Math.round(100f * i.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) / Math.max(1, i.getIntExtra(BatteryManager.EXTRA_SCALE, 100))))
                    .put("sarjda", s == BatteryManager.BATTERY_STATUS_CHARGING || s == BatteryManager.BATTERY_STATUS_FULL).put("sicaklik", i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0)
                    .put("tasarruf", c.getSystemService(PowerManager.class).isPowerSaveMode());
        });
        k.is("cihaz.ag", (a, x) -> {
            ConnectivityManager m = c.getSystemService(ConnectivityManager.class);
            NetworkCapabilities n = m.getNetworkCapabilities(m.getActiveNetwork());
            return new JSONObject().put("var", n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET))
                    .put("tur", n == null ? "yok" : n.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "wifi" : n.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "mobil" : "diger").put("sinirli", m.isActiveNetworkMetered());
        });
        k.is("cihaz.titre", (a, x) -> {
            Vibrator v = c.getSystemService(Vibrator.class);
            JSONArray d = a.optJSONArray("desen");
            if (d == null) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(a.optLong("ms", 60), 10000)), VibrationEffect.DEFAULT_AMPLITUDE));
            else {
                long[] t = new long[d.length() + 1];
                for (int i = 0; i < d.length(); i++) t[i + 1] = d.getLong(i);
                v.vibrate(VibrationEffect.createWaveform(t, -1));
            }
            return null;
        });
        k.is("cihaz.fener", (a, x) -> {
            CameraManager m = c.getSystemService(CameraManager.class);
            for (String id : m.getCameraIdList()) if (Boolean.TRUE.equals(m.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) { m.setTorchMode(id, a.optBoolean("ac", true)); return true; }
            return false;
        });
        k.is("cihaz.ses", (a, x) -> {
            AudioManager m = c.getSystemService(AudioManager.class);
            Map<String, Integer> t = new HashMap<>();
            t.put("medya", AudioManager.STREAM_MUSIC); t.put("zil", AudioManager.STREAM_RING); t.put("alarm", AudioManager.STREAM_ALARM); t.put("bildirim", AudioManager.STREAM_NOTIFICATION); t.put("arama", AudioManager.STREAM_VOICE_CALL);
            Integer s = t.get(a.optString("tur", "medya"));
            if (s == null) throw new IOException("Ses türü: medya, zil, alarm, bildirim, arama");
            int e = m.getStreamMaxVolume(s);
            if (a.has("yuzde")) m.setStreamVolume(s, (int) Math.round(Math.max(0, Math.min(100, a.getDouble("yuzde"))) * e / 100.0), 0);
            return Math.round(100f * m.getStreamVolume(s) / e);
        });

        // ---------------------------------------------------- pano
        k.ana("pano.yaz", (a, x) -> { c.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Lonca", Kopru.gerek(a, "metin"))); return null; });
        k.ana("pano.oku", (a, x) -> {
            ClipData d = c.getSystemService(ClipboardManager.class).getPrimaryClip();
            return d == null || d.getItemCount() == 0 ? "" : String.valueOf(d.getItemAt(0).coerceToText(c));
        });

        // ---------------------------------------------------- uygulamalar
        k.is("uygulama.liste", (a, x) -> {
            PackageManager p = c.getPackageManager();
            JSONArray r = new JSONArray();
            for (ResolveInfo i : p.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) r.put(new JSONObject().put("paket", i.activityInfo.packageName).put("ad", String.valueOf(i.loadLabel(p))));
            return r;
        });
        k.ana("uygulama.ac", (a, x) -> {
            Intent i = c.getPackageManager().getLaunchIntentForPackage(Kopru.gerek(a, "paket"));
            if (i == null) throw new IOException("Bu uygulama telefonda yok");
            k.c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return null;
        });

        // ---------------------------------------------------- niyet (Intent)
        k.ana("niyet.ac", (a, x) -> {
            Intent i = niyet(a);
            if (a.optBoolean("sonucBekle")) {
                k.ekranGerek().sonucIste(i, (kod, veri) -> {
                    try { x.tamam(new JSONObject().put("tamam", kod == KopruEkrani.RESULT_OK).put("veri", veri == null || veri.getDataString() == null ? JSONObject.NULL : veri.getDataString()).put("ek", veri == null ? new JSONObject() : paket(veri.getExtras()))); } catch (JSONException e) { x.hata(e); }
                });
                return Kopru.SONRA;
            }
            k.c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return null;
        });
        k.is("niyet.yayinla", (a, x) -> { c.sendBroadcast(niyet(a)); return null; });

        // ---------------------------------------------------- yayın dinleme
        final Map<String, BroadcastReceiver> dinleyen = new HashMap<>();
        k.ana("yayin.dinle", (a, x) -> {
            String e = Kopru.gerek(a, "eylem");
            if (dinleyen.containsKey(e)) return null;
            BroadcastReceiver r = new BroadcastReceiver() {
                @Override public void onReceive(Context cc, Intent i) {
                    try { k.olay("yayin", new JSONObject().put("eylem", i.getAction()).put("veri", i.getDataString()).put("ek", paket(i.getExtras()))); } catch (JSONException ignored) {}
                }
            };
            IntentFilter f = new IntentFilter(e);
            if (a.has("sema")) f.addDataScheme(a.getString("sema"));
            if (Build.VERSION.SDK_INT >= 33) c.registerReceiver(r, f, Context.RECEIVER_EXPORTED); else c.registerReceiver(r, f);
            dinleyen.put(e, r);
            k.kapaninca(() -> { if (dinleyen.remove(e, r)) c.unregisterReceiver(r); });
            return null;
        });
        k.ana("yayin.birak", (a, x) -> { BroadcastReceiver r = dinleyen.remove(Kopru.gerek(a, "eylem")); if (r != null) c.unregisterReceiver(r); return null; });

        // ---------------------------------------------------- kabuk
        k.ana("kabuk.atolye", (a, x) -> { k.c.startActivity(new Intent(k.c, AtolyeEkrani.class).putExtra("dosya", a.optString("yol", "")).putExtra("proje", k.proje).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return null; });
        k.ana("kabuk.yenile", (a, x) -> { if (k.ekran instanceof AnaEkran) Kopru.ANA.postDelayed(((AnaEkran) k.ekran)::yenile, 50); return null; });
        k.ana("kabuk.yenidenBaslat", (a, x) -> { Kopru.ANA.postDelayed(() -> yenidenBaslat(k.ekran == null ? c : k.ekran), 150); return null; });
        k.ana("kabuk.arkayaAl", (a, x) -> { k.ekranGerek().moveTaskToBack(true); return null; });
        k.is("kabuk.sakla", (a, x) -> {                    // projeler arası küçük ayar kutusu
            File f = new File(Ortak.kabuk(c), "kutu.json");
            synchronized (ModSistem.class) { JSONObject o = Ortak.json(f); if (a.isNull("deger")) o.remove(Kopru.gerek(a, "ad")); else o.put(Kopru.gerek(a, "ad"), a.get("deger")); Ortak.yaz(f, o.toString()); }
            return null;
        });
        k.is("kabuk.getir", (a, x) -> Ortak.json(new File(Ortak.kabuk(c), "kutu.json")).opt(Kopru.gerek(a, "ad")));
        k.ana("kabuk.kisayol", (a, x) -> {                 // ana ekrana projenin kendi simgesi
            ShortcutManager m = c.getSystemService(ShortcutManager.class);
            String p = k.projesi(a), ad = a.optString("ad", Projeler.ayar(c, p).optString("ad", p));
            Icon s = Icon.createWithResource(c, R.mipmap.ic_launcher);
            if (a.has("simge")) { android.graphics.Bitmap b = BitmapFactory.decodeFile(Depo.coz(c, p, a.getString("simge")).dosya.getPath()); if (b != null) s = Icon.createWithBitmap(b); }
            return m.isRequestPinShortcutSupported() && m.requestPinShortcut(new ShortcutInfo.Builder(c, "p-" + p).setShortLabel(ad).setIcon(s)
                    .setIntent(new Intent(c, AnaEkran.class).setAction(AnaEkran.CALISTIR).putExtra("proje", p)).build(), null);
        });
    }

    static void yenidenBaslat(Context c) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i == null) return;
        c.startActivity(Intent.makeRestartActivityTask(i.getComponent()));
        android.os.Process.killProcess(android.os.Process.myPid());
    }

    /** { eylem, veri, tur, paket, sinif, kategori:[], bayrak, ek:{} } */
    static Intent niyet(JSONObject a) throws JSONException {
        Intent i = new Intent();
        if (a.has("eylem")) { String e = a.getString("eylem"); i.setAction(e.contains(".") ? e : "android.intent.action." + e); }
        Uri u = a.has("veri") ? Uri.parse(a.getString("veri")) : null;
        String t = a.has("tur") ? a.getString("tur") : null;
        if (u != null && t != null) i.setDataAndType(u, t); else if (u != null) i.setData(u); else if (t != null) i.setType(t);
        if (a.has("paket")) { if (a.has("sinif")) i.setClassName(a.getString("paket"), a.getString("sinif")); else i.setPackage(a.getString("paket")); }
        JSONArray kt = a.optJSONArray("kategori");
        if (kt != null) for (int n = 0; n < kt.length(); n++) i.addCategory(kt.getString(n));
        i.addFlags(a.optInt("bayrak", 0));
        JSONObject e = a.optJSONObject("ek");
        if (e != null) for (Iterator<String> it = e.keys(); it.hasNext(); ) {
            String n = it.next();
            Object v = e.get(n);
            if (v instanceof Boolean) i.putExtra(n, (Boolean) v);
            else if (v instanceof Integer) i.putExtra(n, (Integer) v);
            else if (v instanceof Long) i.putExtra(n, (Long) v);
            else if (v instanceof Double) i.putExtra(n, (Double) v);
            else if (v instanceof JSONArray) {
                JSONArray d = (JSONArray) v;
                String[] s = new String[d.length()];
                for (int m = 0; m < s.length; m++) s[m] = d.getString(m);
                i.putExtra(n, s);
            } else if (v != JSONObject.NULL) i.putExtra(n, String.valueOf(v));
        }
        return i;
    }

    /** Bundle → JSON. Tanımadığı türleri yazıya çevirir. */
    @SuppressWarnings("deprecation")
    static JSONObject paket(Bundle b) throws JSONException {
        JSONObject o = new JSONObject();
        if (b == null) return o;
        try {
            for (String n : b.keySet()) {
                Object v = b.get(n);
                if (v == null) continue;
                if (v instanceof Bundle) o.put(n, paket((Bundle) v));
                else if (v instanceof Boolean || v instanceof Integer || v instanceof Long || v instanceof String) o.put(n, v);
                else if (v instanceof Number) { double d = ((Number) v).doubleValue(); o.put(n, Double.isNaN(d) || Double.isInfinite(d) ? String.valueOf(d) : (Object) d); }
                else if (v.getClass().isArray() || v instanceof Iterable) {
                    if (n.equals("pdus")) { o.put("sms", ModVeri.smsCoz(b)); continue; }
                    JSONArray r = new JSONArray();
                    if (v instanceof Iterable) for (Object e : (Iterable<?>) v) r.put(String.valueOf(e));
                    else for (int i = 0; i < Math.min(2000, java.lang.reflect.Array.getLength(v)); i++) r.put(String.valueOf(java.lang.reflect.Array.get(v, i)));
                    o.put(n, r);
                } else o.put(n, String.valueOf(v));
            }
        } catch (RuntimeException e) { o.put("__hata", Ortak.hata(e)); }
        return o;
    }
}
