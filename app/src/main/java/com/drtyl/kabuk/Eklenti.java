package com.drtyl.kabuk;

import android.content.Context;

/**
 * Sonradan yüklenen Android kodunun uyacağı kalıp. .dex/.jar/.apk dosyasını projeye koyup
 * Kabuk.eklenti.yukle ile açarsın; kabuğu yeniden kurmak gerekmez.
 */
public interface Eklenti {
    /** @param olay sayfaya olay gönderir: olay.gonder("ad", "metin ya da JSON") */
    void basla(Context c, Olay olay) throws Throwable;
    String cagir(String ad, String veri) throws Throwable;
    void dur();
    interface Olay { void gonder(String ad, String veri); }
}
