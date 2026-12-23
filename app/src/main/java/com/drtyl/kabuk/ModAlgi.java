package com.drtyl.kabuk;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** konum.*, sensor.* */
final class ModAlgi {
    private ModAlgi() {}

    private static final String[] AD = {"ivme", "jiroskop", "manyetik", "isik", "yakinlik", "basinc", "sicaklik", "nem", "yercekimi", "dogrusalIvme", "donus", "adimSayaci", "adim", "nabiz"};
    private static final int[] TIP = {Sensor.TYPE_ACCELEROMETER, Sensor.TYPE_GYROSCOPE, Sensor.TYPE_MAGNETIC_FIELD, Sensor.TYPE_LIGHT, Sensor.TYPE_PROXIMITY, Sensor.TYPE_PRESSURE, Sensor.TYPE_AMBIENT_TEMPERATURE, Sensor.TYPE_RELATIVE_HUMIDITY, Sensor.TYPE_GRAVITY, Sensor.TYPE_LINEAR_ACCELERATION, Sensor.TYPE_ROTATION_VECTOR, Sensor.TYPE_STEP_COUNTER, Sensor.TYPE_STEP_DETECTOR, Sensor.TYPE_HEART_RATE};

    private static JSONObject konum(Location l) throws JSONException {
        return new JSONObject().put("enlem", l.getLatitude()).put("boylam", l.getLongitude()).put("dogruluk", l.getAccuracy()).put("yukseklik", l.getAltitude()).put("hiz", l.getSpeed()).put("yon", l.getBearing()).put("an", l.getTime());
    }

    private static class Dinleyen implements LocationListener {
        @Override public void onLocationChanged(Location l) {}
        @Override public void onStatusChanged(String s, int d, Bundle b) {}
        @Override public void onProviderEnabled(String s) {}
        @Override public void onProviderDisabled(String s) {}
    }

    @SuppressLint("MissingPermission")
    static void kur(Kopru k) {
        final Context c = k.uyg;
        final LocationManager lm = c.getSystemService(LocationManager.class);
        final SensorManager sm = c.getSystemService(SensorManager.class);
        final LocationListener[] izleyen = {null};
        final Map<String, SensorEventListener> acik = new HashMap<>();

        k.ana("konum.son", (a, x) -> {
            Location en = null;
            for (String s : lm.getProviders(true)) { Location l = lm.getLastKnownLocation(s); if (l != null && (en == null || l.getTime() > en.getTime())) en = l; }
            return en == null ? null : konum(en);
        });
        k.ana("konum.al", (a, x) -> {
            String s = saglayici(lm);
            Dinleyen d = new Dinleyen() { @Override public void onLocationChanged(Location l) { lm.removeUpdates(this); try { x.tamam(konum(l)); } catch (JSONException e) { x.hata(e); } } };
            lm.requestLocationUpdates(s, 0, 0, d, android.os.Looper.getMainLooper());
            if (!s.equals(LocationManager.NETWORK_PROVIDER) && lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0, 0, d, android.os.Looper.getMainLooper());
            Kopru.ANA.postDelayed(() -> { lm.removeUpdates(d); x.hata("Konum bulunamadı"); }, a.optLong("bekle", 20) * 1000);
            return Kopru.SONRA;
        });
        k.ana("konum.izle", (a, x) -> {
            if (izleyen[0] != null) lm.removeUpdates(izleyen[0]);
            Dinleyen d = new Dinleyen() { @Override public void onLocationChanged(Location l) { try { k.olay("konum", konum(l)); } catch (JSONException ignored) {} } };
            lm.requestLocationUpdates(saglayici(lm), a.optLong("saniye", 5) * 1000, (float) a.optDouble("metre", 0), d, android.os.Looper.getMainLooper());
            izleyen[0] = d;
            k.kapaninca(() -> lm.removeUpdates(d));
            return null;
        });
        k.ana("konum.birak", (a, x) -> { if (izleyen[0] != null) lm.removeUpdates(izleyen[0]); izleyen[0] = null; return null; });

        k.is("sensor.liste", (a, x) -> { JSONArray r = new JSONArray(); for (int i = 0; i < AD.length; i++) if (sm.getDefaultSensor(TIP[i]) != null) r.put(AD[i]); return r; });
        k.ana("sensor.basla", (a, x) -> {
            String ad = Kopru.gerek(a, "ad");
            Sensor s = null;
            for (int i = 0; i < AD.length; i++) if (AD[i].equals(ad)) s = sm.getDefaultSensor(TIP[i]);
            if (s == null) throw new IOException("Telefonda bu sensör yok: " + ad);
            SensorEventListener eski = acik.remove(ad);
            if (eski != null) sm.unregisterListener(eski);
            final long ara = Math.max(16, a.optLong("ms", 200));
            SensorEventListener d = new SensorEventListener() {
                private long son;
                @Override public void onSensorChanged(SensorEvent e) {
                    long t = System.currentTimeMillis();
                    if (t - son < ara && !ad.equals("adim")) return;
                    son = t;
                    try { JSONArray v = new JSONArray(); for (float f : e.values) v.put(Float.isNaN(f) || Float.isInfinite(f) ? 0 : (double) f); k.olay("sensor", new JSONObject().put("ad", ad).put("d", v)); } catch (JSONException ignored) {}
                }
                @Override public void onAccuracyChanged(Sensor q, int n) {}
            };
            if (!sm.registerListener(d, s, (int) Math.min(ara, 1000) * 1000)) throw new IOException("Sensör açılamadı; izin gerekebilir");
            acik.put(ad, d);
            k.kapaninca(() -> sm.unregisterListener(d));
            return null;
        });
        k.ana("sensor.dur", (a, x) -> { SensorEventListener d = acik.remove(Kopru.gerek(a, "ad")); if (d != null) sm.unregisterListener(d); return null; });
    }

    private static String saglayici(LocationManager m) throws IOException {
        for (String s : new String[]{"fused", LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) if (m.getAllProviders().contains(s) && m.isProviderEnabled(s)) return s;
        throw new IOException("Telefonda konum kapalı");
    }
}
