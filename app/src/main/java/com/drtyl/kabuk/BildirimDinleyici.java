package com.drtyl.kabuk;

import android.app.Notification;
import android.app.RemoteInput;
import android.content.Intent;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/** Diğer uygulamaların bildirimleri. "Bildirimleri okuma" izniyle çalışır. */
public final class BildirimDinleyici extends NotificationListenerService {
    private static volatile BildirimDinleyici ornek;

    static BildirimDinleyici gerek() throws IOException {
        BildirimDinleyici b = ornek;
        if (b == null) throw new IOException("Önce 'bildirimDinle' izni gerekiyor");
        return b;
    }

    @Override public void onListenerConnected() { ornek = this; }
    @Override public void onListenerDisconnected() { ornek = null; }

    private static JSONObject yaz(StatusBarNotification s) throws JSONException {
        Bundle e = s.getNotification().extras;
        boolean y = false;
        if (s.getNotification().actions != null) for (Notification.Action a : s.getNotification().actions) if (a.getRemoteInputs() != null && a.getRemoteInputs().length > 0) y = true;
        CharSequence b = e.getCharSequence(Notification.EXTRA_TITLE), m = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (m == null) m = e.getCharSequence(Notification.EXTRA_TEXT);
        return new JSONObject().put("anahtar", s.getKey()).put("paket", s.getPackageName()).put("baslik", b == null ? "" : b.toString()).put("metin", m == null ? "" : m.toString()).put("an", s.getPostTime()).put("kalici", s.isOngoing()).put("yanitlanir", y);
    }

    @Override public void onNotificationPosted(StatusBarNotification s) {
        if (s.getPackageName().equals(getPackageName())) return;
        try { Kopru.yay("telefonBildirimi", yaz(s)); } catch (JSONException ignored) {}
    }

    JSONArray liste() throws JSONException {
        JSONArray r = new JSONArray();
        StatusBarNotification[] l = getActiveNotifications();
        if (l != null) for (StatusBarNotification s : l) r.put(yaz(s));
        return r;
    }

    void yanitla(String anahtar, String metin) throws Exception {
        for (StatusBarNotification s : getActiveNotifications(new String[]{anahtar})) {
            if (s.getNotification().actions == null) continue;
            for (Notification.Action a : s.getNotification().actions) {
                RemoteInput[] g = a.getRemoteInputs();
                if (g == null || g.length == 0) continue;
                Bundle b = new Bundle();
                for (RemoteInput i : g) b.putCharSequence(i.getResultKey(), metin);
                Intent n = new Intent();
                RemoteInput.addResultsToIntent(g, n, b);
                a.actionIntent.send(this, 0, n);
                return;
            }
        }
        throw new IOException("Bu bildirim yanıtlanamıyor");
    }
}
