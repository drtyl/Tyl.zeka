package com.drtyl.kabuk;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** dosya.*, proje.*, gecmis.*, yedek.* */
final class ModDosya {
    private ModDosya() {}

    private static Depo.Yer yer(Kopru k, JSONObject a, String alan) throws IOException {
        String y = Kopru.gerek(a, alan);
        String p = y.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a);
        return Depo.coz(k.c, p, y);
    }

    static void kur(Kopru k) {
        final Context c = k.uyg;
        final String kim = k.atolye ? "Atölye" : Gecmis.UYGULAMA;

        k.is("dosya.oku", (a, x) -> Ortak.metin(yer(k, a, "yol").dosya));
        k.is("dosya.okuB64", (a, x) -> {
            Depo.Yer y = yer(k, a, "yol");
            byte[] b = a.has("bas") || a.has("uzun") ? Depo.parca(y, a.optLong("bas", 0), a.optInt("uzun", 1 << 20)) : Ortak.oku(y.dosya);
            return Base64.encodeToString(b, Base64.NO_WRAP);
        });
        k.is("dosya.yaz", (a, x) -> { Depo.yaz(c, yer(k, a, "yol"), Kopru.gerek(a, "metin").getBytes(StandardCharsets.UTF_8), kim); return null; });
        k.is("dosya.yazB64", (a, x) -> { Depo.yaz(c, yer(k, a, "yol"), Base64.decode(Kopru.gerek(a, "b64"), Base64.DEFAULT), kim); return null; });
        k.is("dosya.ekle", (a, x) -> {
            Depo.ekle(yer(k, a, "yol"), a.has("b64") ? Base64.decode(a.getString("b64"), Base64.DEFAULT) : Kopru.gerek(a, "metin").getBytes(StandardCharsets.UTF_8));
            return null;
        });
        k.is("dosya.liste", (a, x) -> a.optBoolean("hepsi") ? Depo.agac(yer(k, a, "yol")) : Depo.liste(yer(k, a, "yol")));
        k.is("dosya.var", (a, x) -> yer(k, a, "yol").dosya.exists());
        k.is("dosya.bilgi", (a, x) -> { File f = yer(k, a, "yol").dosya; return f.exists() ? Depo.bilgi(f).put("gercekYol", f.getPath()) : null; });
        k.is("dosya.klasor", (a, x) -> { File f = yer(k, a, "yol").dosya; if (f.isFile()) throw new IOException("Bu adda bir dosya var"); Ortak.klasor(f); return null; });
        k.is("dosya.sil", (a, x) -> { Depo.sil(c, yer(k, a, "yol")); return null; });
        k.is("dosya.tasi", (a, x) -> { Depo.tasi(c, yer(k, a, "yol"), yer(k, a, "hedef"), a.optBoolean("ustune")); return null; });
        k.is("dosya.kopyala", (a, x) -> { Depo.kopyala(c, yer(k, a, "yol"), yer(k, a, "hedef"), a.optBoolean("ustune")); return null; });
        k.is("dosya.ara", (a, x) -> ara(yer(k, a, "yol").dosya, Kopru.gerek(a, "metin"), a.optBoolean("buyukKucuk")));
        k.is("dosya.zipAc", (a, x) -> {
            Depo.Yer h = yer(k, a, "hedef");
            if (h.proje != null) Gecmis.kopyaAl(c, h.proje, "Zip açılmadan önce", false);
            try (InputStream g = new FileInputStream(yer(k, a, "yol").dosya)) { return Zipci.ac(g, h.dosya, new File(c.getCacheDir(), "zip-" + System.nanoTime()), a.optBoolean("tekKlasoruSoy", true)); }
        });
        k.is("dosya.zipYap", (a, x) -> {
            Depo.Yer h = yer(k, a, "hedef");
            File t = new File(c.getCacheDir(), "zip-" + System.nanoTime());
            try {
                try (OutputStream o = new FileOutputStream(t)) { Zipci.paketle(yer(k, a, "yol").dosya, o, Long.MAX_VALUE); }
                Ortak.tasi(t, h.dosya);
            } finally { t.delete(); }
            return null;
        });

        /* Telefondan dosya seçtirir ve klasöre kopyalar. */
        k.ana("dosya.sec", (a, x) -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(a.optString("tur", "*/*")).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, a.optBoolean("cok", false));
            k.ekranGerek().sonucIste(i, (kod, veri) -> {
                List<Uri> u = adresler(kod, veri);
                Kopru.HAVUZ.execute(() -> {
                    try {
                        JSONArray r = new JSONArray();
                        for (Uri n : u) r.put(iceAl(k, a, n));
                        x.tamam(r);
                    } catch (Throwable t) { x.hata(t); }
                });
            });
            return Kopru.SONRA;
        });

        /* Kullanıcının seçtiği yere kaydeder. */
        k.ana("dosya.farkliKaydet", (a, x) -> {
            File f = yer(k, a, "yol").dosya;
            if (!f.isFile()) throw new IOException("Dosya yok");
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(SayfaSunucu.tur(f.getName())).putExtra(Intent.EXTRA_TITLE, a.optString("ad", f.getName()));
            k.ekranGerek().sonucIste(i, (kod, veri) -> {
                if (kod != KopruEkrani.RESULT_OK || veri == null || veri.getData() == null) { x.tamam(false); return; }
                Kopru.HAVUZ.execute(() -> {
                    try (InputStream g = new FileInputStream(f); OutputStream o = c.getContentResolver().openOutputStream(veri.getData())) { Ortak.aktar(g, o); x.tamam(true); } catch (Throwable t) { x.hata(t); }
                });
            });
            return Kopru.SONRA;
        });
        k.is("dosya.indirilenlere", (a, x) -> { File f = yer(k, a, "yol").dosya; return indirilenlere(c, f, a.optString("ad", f.getName()), "Lonca"); });
        k.ana("dosya.paylas", (a, x) -> {
            JSONArray yl = a.optJSONArray("yollar");
            if (yl == null) yl = new JSONArray().put(Kopru.gerek(a, "yol"));
            ArrayList<Uri> u = new ArrayList<>();
            for (int i = 0; i < yl.length(); i++) u.add(PaylasSaglayici.adres(c, yer(k, new JSONObject().put("proje", a.optString("proje", "")).put("yol", yl.getString(i)), "yol").dosya));
            Intent i = new Intent(u.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE).setType(u.size() == 1 ? c.getContentResolver().getType(u.get(0)) : "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (u.size() == 1) i.putExtra(Intent.EXTRA_STREAM, u.get(0)); else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, u);
            ClipData cd = ClipData.newRawUri("", u.get(0));
            for (int n = 1; n < u.size(); n++) cd.addItem(new ClipData.Item(u.get(n)));
            i.setClipData(cd);
            k.ekranGerek().startActivity(Intent.createChooser(i, a.optString("baslik", "Paylaş")).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            return null;
        });
        k.ana("dosya.baskaylaAc", (a, x) -> {
            File f = yer(k, a, "yol").dosya;
            Uri u = PaylasSaglayici.adres(c, f);
            k.ekranGerek().startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, SayfaSunucu.tur(f.getName())).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            return null;
        });

        // ---------------------------------------------------- projeler
        k.is("proje.liste", (a, x) -> Projeler.liste(c));
        k.is("proje.bilgi", (a, x) -> { String p = k.projesi(a); return new JSONObject().put("id", p).put("ayar", Projeler.ayar(c, p)).put("adres", Projeler.adres(p)).put("etkin", p.equals(Projeler.etkin(c))).put("giris", Projeler.giris(c, p)); });
        k.is("proje.olustur", (a, x) -> {
            String id = Projeler.olustur(c, Kopru.gerek(a, "ad"));
            String s = a.optString("sablon", "");
            if (!s.isEmpty()) varliktan(c, "sablon/" + s.replaceAll("[^a-z0-9-]", ""), new File(Projeler.kok(c), id));
            return id;
        });
        k.is("proje.etkinYap", (a, x) -> { Projeler.etkinYap(c, k.projesi(a)); return null; });
        k.is("proje.ayarla", (a, x) -> {
            String p = k.projesi(a);
            JSONObject o = Projeler.ayar(c, p), y = a.getJSONObject("ayar");
            for (java.util.Iterator<String> i = y.keys(); i.hasNext(); ) { String n = i.next(); if (y.isNull(n)) o.remove(n); else o.put(n, y.get(n)); }
            Depo.yaz(c, Depo.coz(c, p, Projeler.AYAR), o.toString(2).getBytes(StandardCharsets.UTF_8), kim);
            return o;
        });
        k.is("proje.kopyala", (a, x) -> {
            String id = Projeler.olustur(c, Kopru.gerek(a, "ad"));
            File h = Projeler.klasor(c, id);
            Ortak.kopyala(Projeler.klasor(c, k.projesi(a)), h);
            JSONObject o = Projeler.ayar(c, id).put("ad", a.getString("ad"));
            Ortak.yaz(new File(h, Projeler.AYAR), o.toString(2));
            return id;
        });
        k.is("proje.sil", (a, x) -> {
            String p = Kopru.gerek(a, "proje");
            File f = Projeler.klasor(c, p);
            if (p.equals(k.proje)) throw new IOException("Çalışan proje kendini silemez; Atölye'den sil");
            File y = new File(c.getCacheDir(), "silinen-" + p + ".zip");
            try (OutputStream o = new FileOutputStream(y)) { Zipci.paketle(f, o, Long.MAX_VALUE); }
            try { indirilenlere(c, y, "silinen-" + p + "-" + tarih() + ".zip", "Lonca/yedek"); } finally { y.delete(); }
            Ortak.sil(f);
            Gecmis.projeSil(c, p);
            Kayit.temizle(c, p);
            return null;
        });
        k.ana("proje.calistir", (a, x) -> {
            String p = k.projesi(a);
            Projeler.klasor(c, p);
            Intent i = new Intent(c, AnaEkran.class).setAction(AnaEkran.CALISTIR).putExtra("proje", p).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            c.startActivity(i);
            return null;
        });

        // ---------------------------------------------------- geçmiş
        k.is("gecmis.dosya", (a, x) -> Gecmis.dosyaGecmisi(c, k.projesi(a), yer(k, a, "yol").yol));
        k.is("gecmis.oku", (a, x) -> new String(Gecmis.eskiHal(c, k.projesi(a), yer(k, a, "yol").yol, a.getLong("an")), StandardCharsets.UTF_8));
        k.is("gecmis.don", (a, x) -> { Depo.Yer y = yer(k, a, "yol"); Depo.yaz(c, y, Gecmis.eskiHal(c, y.proje, y.yol, a.getLong("an")), "geri dönüş"); return null; });
        k.is("gecmis.cop", (a, x) -> Gecmis.cop(c, k.projesi(a)));
        k.is("gecmis.copten", (a, x) -> Gecmis.copten(c, k.projesi(a), a.getLong("an")));
        k.is("gecmis.copuBosalt", (a, x) -> { Gecmis.copuBosalt(c, k.projesi(a)); return null; });
        k.is("gecmis.kopyaAl", (a, x) -> Gecmis.kopyaAl(c, k.projesi(a), a.optString("neden", kim), false));
        k.is("gecmis.kopyalar", (a, x) -> Gecmis.kopyalar(c, k.projesi(a)));
        k.is("gecmis.kopyayaDon", (a, x) -> { Gecmis.kopyayaDon(c, k.projesi(a), a.getLong("an")); return null; });

        // ---------------------------------------------------- yedek
        k.is("yedek.al", (a, x) -> yedekle(c, a.optString("proje", "").isEmpty() && k.atolye ? null : k.projesi(a), "yedek"));
        k.is("yedek.paylasimaHazirla", (a, x) -> {
            String p = k.projesi(a);
            String ad = p + "-" + tarih() + ".zip";
            File f = Depo.coz(c, null, "gecici:/" + ad).dosya;
            try (OutputStream o = new FileOutputStream(f)) { Zipci.paketle(Projeler.klasor(c, p), o, Long.MAX_VALUE); }
            return "gecici:/" + ad;
        });
        k.ana("yedek.yukle", (a, x) -> {
            k.ekranGerek().sonucIste(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), (kod, veri) -> {
                List<Uri> u = adresler(kod, veri);
                if (u.isEmpty()) { x.tamam(null); return; }
                Kopru.HAVUZ.execute(() -> { try { x.tamam(yedektenAc(c, u.get(0), a.optString("proje", ""))); } catch (Throwable t) { x.hata(t); } });
            });
            return Kopru.SONRA;
        });

        // ---------------------------------------------------- konsol
        k.is("kayit.kos", (a, x) -> { c.sendBroadcast(new Intent(c, OlayAlici.class).setAction(OlayAlici.KOS).putExtra("proje", k.projesi(a)).putExtra("kod", Kopru.gerek(a, "kod"))); return null; });
        k.is("kayit.oku", (a, x) -> Kayit.oku(c, k.projesi(a), a.optLong("bas", 0)));
        k.is("kayit.temizle", (a, x) -> { Kayit.temizle(c, k.projesi(a)); return null; });
        k.is("kayit.yaz", (a, x) -> { Kayit.yaz(c, k.projesi(a), a.optString("duzey", "bilgi"), a.optString("metin"), a.optString("yer")); return null; });
    }

    // ------------------------------------------------------------

    static List<Uri> adresler(int kod, Intent veri) {
        List<Uri> u = new ArrayList<>();
        if (kod != KopruEkrani.RESULT_OK || veri == null) return u;
        if (veri.getClipData() != null) for (int n = 0; n < veri.getClipData().getItemCount(); n++) { Uri i = veri.getClipData().getItemAt(n).getUri(); if (i != null) u.add(i); }
        else if (veri.getData() != null) u.add(veri.getData());
        return u;
    }

    static String adi(Context c, Uri u) {
        String ad = null;
        if (ContentResolver.SCHEME_CONTENT.equals(u.getScheme())) {
            try (Cursor s = c.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (s != null && s.moveToFirst()) ad = s.getString(0); } catch (RuntimeException ignored) {}
        }
        if (ad == null) ad = u.getLastPathSegment();
        ad = ad == null ? "dosya" : ad.replaceAll("[/\\\\\\x00-\\x1f]", "_");
        return ad.isEmpty() || ad.equals(".") || ad.equals("..") ? "dosya" : ad;
    }

    private static String iceAl(Kopru k, JSONObject a, Uri u) throws IOException, JSONException {
        String klasor = a.optString("klasor", "gecici:/secilen").replaceAll("/+$", ""), ad = adi(k.uyg, u);
        String on = klasor.isEmpty() ? "" : klasor + "/", yol = on + ad;
        JSONObject b = new JSONObject().put("proje", a.optString("proje", ""));
        for (int i = 2; !a.optBoolean("ustune") && yer(k, b.put("yol", yol), "yol").dosya.exists(); i++) {
            int n = ad.lastIndexOf('.');
            yol = on + (n > 0 ? ad.substring(0, n) + "-" + i + ad.substring(n) : ad + "-" + i);
        }
        Depo.Yer y = yer(k, b.put("yol", yol), "yol");
        if (y.proje != null && y.dosya.isFile()) Gecmis.sakla(k.uyg, y.proje, y.yol, y.dosya, "içe alma");
        File t = new File(y.dosya.getParentFile(), ".yaz" + System.nanoTime() + ".tmp");
        Ortak.klasor(y.dosya.getParentFile());
        try (InputStream g = k.uyg.getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(t)) {
            if (g == null) throw new IOException("Dosya açılamadı");
            Ortak.aktar(g, o);
        } catch (IOException | RuntimeException e) { t.delete(); throw e; }
        Ortak.tasi(t, y.dosya);
        return yol;
    }

    private static JSONArray ara(File kok, String metin, boolean duyarli) throws JSONException {
        JSONArray r = new JSONArray();
        if (metin.isEmpty()) return r;
        araGez(kok, kok.getPath().length() + 1, duyarli ? metin : metin.toLowerCase(new Locale("tr")), duyarli, r);
        return r;
    }

    private static void araGez(File k, int kes, String m, boolean duyarli, JSONArray r) throws JSONException {
        File[] l = k.listFiles();
        if (l == null) return;
        java.util.Arrays.sort(l);
        for (File f : l) {
            if (r.length() >= 500) return;
            if (f.isDirectory()) { araGez(f, kes, m, duyarli, r); continue; }
            if (f.length() > 2 * 1024 * 1024 || Depo.gizli(f)) continue;
            try {
                byte[] b = Ortak.oku(f);
                boolean ikili = false;
                for (int i = 0; i < Math.min(b.length, 2000) && !ikili; i++) ikili = b[i] == 0;
                if (ikili) continue;
                String[] s = new String(b, StandardCharsets.UTF_8).split("\n", -1);
                for (int i = 0; i < s.length && r.length() < 500; i++) {
                    int n = (duyarli ? s[i] : s[i].toLowerCase(new Locale("tr"))).indexOf(m);
                    if (n >= 0) r.put(new JSONObject().put("yol", f.getPath().substring(kes)).put("satir", i + 1).put("sutun", n).put("metin", s[i].length() > 240 ? s[i].substring(Math.max(0, Math.min(n, s[i].length()) - 80), Math.min(s[i].length(), n + 160)) : s[i]));
                }
            } catch (IOException ignored) {}
        }
    }

    static void varliktan(Context c, String yol, File hedef) throws IOException {
        String[] ic = c.getAssets().list(yol);
        if (ic == null || ic.length == 0) {
            try (InputStream g = c.getAssets().open(yol)) { Ortak.yaz(hedef, Ortak.hepsi(g)); }
            return;
        }
        for (String a : ic) varliktan(c, yol + "/" + a, new File(hedef, a));
    }

    static String tarih() { return new SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.US).format(new Date()); }

    /** İndirilenler klasörüne koyar; izin gerekmez ve uygulama silinse de durur. */
    static String indirilenlere(Context c, File f, String ad, String klasor) throws IOException {
        if (!f.isFile()) throw new IOException("Dosya yok");
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, ad);
        v.put(MediaStore.MediaColumns.MIME_TYPE, SayfaSunucu.tur(ad));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/" + klasor);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        ContentResolver r = c.getContentResolver();
        Uri u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) throw new IOException("İndirilenler'e yazılamadı");
        try (InputStream g = new FileInputStream(f); OutputStream o = r.openOutputStream(u)) {
            if (o == null) throw new IOException("İndirilenler'e yazılamadı");
            Ortak.aktar(g, o);
        } catch (IOException | RuntimeException e) { r.delete(u, null, null); throw e; }
        ContentValues s = new ContentValues();
        s.put(MediaStore.MediaColumns.IS_PENDING, 0);
        r.update(u, s, null, null);
        return "İndirilenler/" + klasor + "/" + ad;
    }

    /** proje null ise hepsini tek zip yapar. */
    static String yedekle(Context c, String proje, String on) throws IOException {
        File t = new File(c.getCacheDir(), "yedek-" + System.nanoTime() + ".zip");
        try {
            try (OutputStream o = new FileOutputStream(t)) { Zipci.paketle(proje == null ? Projeler.kok(c) : Projeler.klasor(c, proje), o, Long.MAX_VALUE); }
            return indirilenlere(c, t, on + "-" + (proje == null ? "hepsi" : proje) + "-" + tarih() + ".zip", "Lonca/yedek");
        } finally { t.delete(); }
    }

    /** Günde bir kez, bir şey değiştiyse kendiliğinden yedek alır. Son 5 tanesini tutar. */
    static void otomatikYedek(Context c, String proje) {
        try {
            File d = new File(Ortak.kabuk(c), "yedek.json");
            JSONObject o = Ortak.json(d), p = o.optJSONObject(proje);
            String iz = Gecmis.iz(c, proje);
            if (p != null && (iz.equals(p.optString("iz")) || System.currentTimeMillis() - p.optLong("an") < 20L * 3600 * 1000)) return;
            if (Ortak.boyut(Projeler.klasor(c, proje)) > 300L * 1024 * 1024) return;
            yedekle(c, proje, "oto");
            o.put(proje, new JSONObject().put("iz", iz).put("an", System.currentTimeMillis()));
            Ortak.yaz(d, o.toString());
            String[] s = {MediaStore.MediaColumns._ID};
            try (Cursor q = c.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, s, MediaStore.MediaColumns.DISPLAY_NAME + " GLOB ?", new String[]{"oto-" + proje + "-20[0-9][0-9]-*.zip"}, MediaStore.MediaColumns.DATE_ADDED + " DESC")) {
                for (int i = 0; q != null && q.moveToNext(); i++) if (i >= 5) c.getContentResolver().delete(ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, q.getLong(0)), null, null);
            }
        } catch (Throwable t) { Kayit.yaz(c, proje, "uyari", "Otomatik yedek alınamadı: " + Ortak.hata(t), "kabuk"); }
    }

    /** Zip'i açar: tek proje ise yeni proje, "hepsi" yedeği ise bütün projeler. proje verilirse onun içine açar. */
    static JSONArray yedektenAc(Context c, Uri u, String proje) throws IOException, JSONException {
        String ad = adi(c, u).replaceAll("(?i)\\.zip$", "");
        File t = new File(c.getCacheDir(), "yukle-" + System.nanoTime());
        JSONArray r = new JSONArray();
        try {
            Ortak.klasor(t);
            try (InputStream g = c.getContentResolver().openInputStream(u)) {
                if (g == null) throw new IOException("Dosya açılamadı");
                byte[] b = Ortak.hepsi(new Bas(g));
                if (b.length < 4 || b[0] != 'P' || b[1] != 'K') throw new IOException("Bu bir zip dosyası değil");
            }
            boolean hepsi = ad.contains("-hepsi-");
            try (InputStream g = c.getContentResolver().openInputStream(u)) { Zipci.ac(g, t, new File(c.getCacheDir(), "yukle-ac"), !hepsi); }
            if (!proje.isEmpty()) {
                Gecmis.kopyaAl(c, proje, "Zip yüklenmeden önce", false);
                Ortak.kopyala(t, Projeler.klasor(c, proje));
                return r.put(proje);
            }
            File[] ic = t.listFiles(File::isDirectory);
            if (hepsi && ic != null) {
                for (File f : ic) r.put(projeYap(c, f, Ortak.json(new File(f, Projeler.AYAR)).optString("ad", f.getName())));
            } else r.put(projeYap(c, t, Ortak.json(new File(t, Projeler.AYAR)).optString("ad", ad.replaceAll("^(yedek|oto|silinen)-", "").replaceAll("-20\\d\\d-\\d\\d-\\d\\d-\\d{4}$", ""))));
            return r;
        } finally { if (t.exists()) Ortak.sil(t); }
    }

    private static String projeYap(Context c, File kaynak, String ad) throws IOException, JSONException {
        String id = Projeler.olustur(c, ad);
        File h = Projeler.klasor(c, id);
        boolean ayarli = new File(kaynak, Projeler.AYAR).isFile();
        Ortak.kopyala(kaynak, h);
        if (!ayarli) Ortak.yaz(new File(h, Projeler.AYAR), new JSONObject().put("ad", ad).toString(2));
        return id;
    }

    /** Yalnızca ilk baytlara bakmak için. */
    private static final class Bas extends java.io.FilterInputStream {
        private int kalan = 4;
        Bas(InputStream g) { super(g); }
        @Override public int read(byte[] b, int o, int l) throws IOException { if (kalan <= 0) return -1; int r = super.read(b, o, Math.min(l, kalan)); if (r > 0) kalan -= r; return r; }
    }

}
