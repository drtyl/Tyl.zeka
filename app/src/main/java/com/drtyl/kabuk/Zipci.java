package com.drtyl.kabuk;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/** Zip açma ve paketleme. Kötü hazırlanmış zip klasörün dışına yazamaz. */
final class Zipci {
    private Zipci() {}

    /** @return sınırdan büyük olduğu için atlanan dosyalar */
    static List<String> paketle(File kok, OutputStream cikis, long enBuyuk) throws IOException { return paketle(kok, cikis, enBuyuk, null); }

    /** haric: en üstteki bu klasör pakete girmez */
    static List<String> paketle(File kok, OutputStream cikis, long enBuyuk, String haric) throws IOException {
        List<String> atlanan = new ArrayList<>();
        try (ZipOutputStream z = new ZipOutputStream(cikis)) { ekle(kok, "", z, enBuyuk, atlanan, haric); }
        return atlanan;
    }

    private static void ekle(File k, String on, ZipOutputStream z, long enBuyuk, List<String> atlanan, String haric) throws IOException {
        File[] l = k.listFiles();
        if (l == null) return;
        Arrays.sort(l);
        for (File f : l) {
            if (Depo.gizli(f) || (on.isEmpty() && f.getName().equals(haric))) continue;
            String ad = on + f.getName();
            if (f.isDirectory()) {
                z.putNextEntry(new ZipEntry(ad + "/"));
                z.closeEntry();
                ekle(f, ad + "/", z, enBuyuk, atlanan, null);
            } else if (f.length() > enBuyuk) {
                atlanan.add(ad);
            } else {
                ZipEntry e = new ZipEntry(ad);
                e.setTime(f.lastModified());
                z.putNextEntry(e);
                try (InputStream g = new FileInputStream(f)) { Ortak.aktar(g, z); }
                z.closeEntry();
            }
        }
    }

    /** Önce geçici klasöre açar; zip bozuksa hedefe hiç dokunmaz. @return dosya sayısı */
    static int ac(InputStream giris, File hedef, File gecici, boolean tekKlasoruSoy) throws IOException {
        if (gecici.exists()) Ortak.sil(gecici);
        Ortak.klasor(gecici);
        int n = 0;
        try {
            String kok = gecici.getCanonicalPath() + File.separator;
            try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(giris))) {
                ZipEntry e;
                while ((e = z.getNextEntry()) != null) {
                    String ad = e.getName().replace('\\', '/').replaceAll("^/+", "");
                    if (ad.isEmpty() || ad.startsWith("__MACOSX/") || ad.endsWith(".DS_Store")) continue;
                    File f = new File(gecici, ad).getCanonicalFile();
                    if (!(f.getPath() + File.separator).startsWith(kok)) throw new IOException("Zip içinde güvensiz yol var: " + ad);
                    if (e.isDirectory() || ad.endsWith("/")) { Ortak.klasor(f); continue; }
                    Ortak.klasor(f.getParentFile());
                    try (OutputStream o = new FileOutputStream(f)) { Ortak.aktar(z, o); }
                    if (++n > 50000) throw new IOException("Zip çok fazla dosya içeriyor");
                }
            }
            if (n == 0) throw new IOException("Zip boş ya da bozuk");
            File kaynak = gecici;
            while (tekKlasoruSoy) {
                File[] l = kaynak.listFiles();
                if (l == null || l.length != 1 || !l[0].isDirectory()) break;
                kaynak = l[0];
            }
            Ortak.kopyala(kaynak, hedef);
            return n;
        } finally {
            if (gecici.exists()) Ortak.sil(gecici);
        }
    }
}
