package com.drtyl.kabuk;

/**
 * Sonradan yüklenen C/C++ kütüphanesinin (.so) kapısı; örneğin telefonda çalışan yapay zekâ motoru.
 * Kütüphane şu iki işlevi tanımlar (adlar aynen böyle olmalı):
 *   JNIEXPORT jstring JNICALL Java_com_drtyl_kabuk_YerliKopru_cagir(JNIEnv*, jclass, jstring ad, jstring veri)
 *   JNIEXPORT jstring JNICALL Java_com_drtyl_kabuk_YerliKopru_surum(JNIEnv*, jclass)      (isteğe bağlı)
 * Uzun süren işlerde ara sonuç göndermek için YerliKopru.olay(String ad, String veri) çağrılır.
 */
public final class YerliKopru {
    private YerliKopru() {}
    public static native String cagir(String ad, String veri);
    public static native String surum();

    /** C/C++ tarafı çağırır; açık sayfalara "yerli" olayı gider. Hangi iş parçacığından olursa olsun güvenlidir. */
    public static void olay(String ad, String veri) {
        try { Kopru.yay("yerli", new org.json.JSONObject().put("ad", ad).put("veri", veri)); } catch (org.json.JSONException ignored) {}
    }
}
