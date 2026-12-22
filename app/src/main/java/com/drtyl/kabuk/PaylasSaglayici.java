package com.drtyl.kabuk;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/** Bir dosyayı başka uygulamaya salt okunur verir. Yalnızca paylaşılan adrese izin çıkar. */
public final class PaylasSaglayici extends ContentProvider {
    static Uri adres(Context c, File f) throws IOException {
        if (!f.isFile()) throw new IOException("Dosya yok");
        return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".dosya").path(f.getCanonicalPath()).build();
    }

    private File dosya(Uri u) throws FileNotFoundException {
        try {
            File f = new File(u.getPath()).getCanonicalFile();
            String v = getContext().getDataDir().getCanonicalPath(), d = android.os.Environment.getExternalStorageDirectory().getCanonicalPath();
            if (f.isFile() && (f.getPath().startsWith(v + "/") || f.getPath().startsWith(d + "/"))) return f;
        } catch (IOException ignored) {}
        throw new FileNotFoundException(String.valueOf(u));
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return SayfaSunucu.tur(String.valueOf(u.getLastPathSegment())); }
    @Override public ParcelFileDescriptor openFile(Uri u, String kip) throws FileNotFoundException {
        if (!"r".equals(kip)) throw new FileNotFoundException("Salt okunur");
        return ParcelFileDescriptor.open(dosya(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] k, String s, String[] sa, String o) {
        if (k == null) k = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor m = new MatrixCursor(k);
        try {
            File f = dosya(u);
            Object[] d = new Object[k.length];
            for (int i = 0; i < k.length; i++) d[i] = k[i].equals(OpenableColumns.DISPLAY_NAME) ? f.getName() : k[i].equals(OpenableColumns.SIZE) ? (Object) f.length() : null;
            m.addRow(d);
        } catch (FileNotFoundException ignored) {}
        return m;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
