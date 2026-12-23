package com.drtyl.kabuk;

import org.json.JSONObject;

/** Sayfadan gelen tek bir istek. Sonuç bir kez verilir. */
final class Cagri {
    final Kopru k;
    final String ad;
    private final long no;
    private boolean bitti;

    Cagri(Kopru k, String ad, long no) { this.k = k; this.ad = ad; this.no = no; }

    void tamam(Object sonuc) { bitir(true, sonuc, null); }
    void hata(Throwable t) { bitir(false, null, Ortak.hata(t)); }
    void hata(String m) { bitir(false, null, m); }

    private synchronized void bitir(boolean ok, Object sonuc, String hata) {
        if (bitti) return;
        bitti = true;
        try {
            JSONObject c = new JSONObject().put("no", no).put("ok", ok);
            if (ok) c.put("s", sonuc == null ? JSONObject.NULL : sonuc); else c.put("h", hata);
            k.gonder(c.toString());
        } catch (Exception e) { android.util.Log.e("Kabuk", "cevap", e); }
    }
}
