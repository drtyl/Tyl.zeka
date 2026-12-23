package com.drtyl.kabuk;

import android.app.NotificationManager;
import android.app.RemoteInput;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/** Alarm zamanı, telefonun açılması ve bildirim düğmeleri. */
public final class OlayAlici extends BroadcastReceiver {
    static final String ALARM = "com.drtyl.kabuk.ALARM", DUGME = "com.drtyl.kabuk.DUGME", KOS = "com.drtyl.kabuk.KOS";

    @Override public void onReceive(Context c, Intent i) {
        String e = String.valueOf(i.getAction());
        PendingResult s = goAsync();
        Kopru.HAVUZ.execute(() -> {
            try {
                if (e.equals(KOS)) AnaEkran.kos(c, i.getStringExtra("proje"), i.getStringExtra("kod"));
                else if (e.startsWith(ALARM)) Alarmlar.caldi(c, i.getStringExtra("id"));
                else if (e.equals(DUGME)) {
                    Bundle y = RemoteInput.getResultsFromIntent(i);
                    String id = String.valueOf(i.getStringExtra("id"));
                    c.getSystemService(NotificationManager.class).cancel(ModBildirim.no(id));
                    Kopru.yayYaDaSakla(c, "bildirim", ModBildirim.tik(id, i.getStringExtra("dugme"), i.getStringExtra("veri"), y == null ? "" : String.valueOf(y.getCharSequence("yazi"))));
                } else {
                    Alarmlar.yenidenKur(c);
                    if (e.equals(Intent.ACTION_BOOT_COMPLETED)) ArkaServis.acilista(c);
                }
            } catch (Throwable t) { android.util.Log.w("Kabuk", "olay", t); }
            finally { s.finish(); }
        });
    }
}
