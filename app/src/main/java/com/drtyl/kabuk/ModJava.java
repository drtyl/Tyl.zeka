package com.drtyl.kabuk;

import android.content.Context;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.lang.reflect.Array;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import dalvik.system.DexClassLoader;

/**
 * java.*, eklenti.*, yerli.*: kabukta hazır komutu olmayan her şey için kapı.
 * Android'in bütün açık sınıfları buradan kullanılabilir. Nesneler sayfaya {"$": numara} olarak gider.
 * Sayfadan gelen özel değerler:
 *   {"$": n}              daha önce dönen nesne        {"$ad": "ekran" | "uygulama" | "web"}  hazır nesneler
 *   {"$sinif": "a.b.C"}   sınıfın kendisi               {"$b64": "..."}                        byte[]
 *   {"$dinle": "ad"}      arayüz: çağrıldıkça "java" olayı gelir   {"$t": "long", "v": 5}      türü elle belirtmek
 */
final class ModJava {
    private final Kopru k;
    private final Map<Integer, Object> nesneler = new ConcurrentHashMap<>();
    private final AtomicInteger sayac = new AtomicInteger();
    private volatile ClassLoader yukleyici = ModJava.class.getClassLoader();
    private final Map<String, Eklenti> eklentiler = new ConcurrentHashMap<>();
    private static final Set<String> YERLI = new HashSet<>();

    private ModJava(Kopru k) { this.k = k; }

    private interface Fis { Object yap() throws Throwable; }

    static void kur(Kopru k) {
        ModJava m = new ModJava(k);
        k.is("java.yeni", (a, x) -> m.kos(a, () -> m.tut(m.yeni(m.sinif(Kopru.gerek(a, "sinif")), m.dizi(a)))));
        k.is("java.cagir", (a, x) -> m.kos(a, () -> {
            Object h = a.has("nesne") ? m.iceri(a.get("nesne")) : null;
            Class<?> s = h == null ? m.sinif(Kopru.gerek(a, "sinif")) : h.getClass();
            return m.disari(m.cagir(s, h, Kopru.gerek(a, "ad"), m.dizi(a)));
        }));
        k.is("java.al", (a, x) -> m.kos(a, () -> { Object h = a.has("nesne") ? m.iceri(a.get("nesne")) : null; return m.disari(alan(h == null ? m.sinif(Kopru.gerek(a, "sinif")) : h.getClass(), Kopru.gerek(a, "ad")).get(h)); }));
        k.is("java.koy", (a, x) -> m.kos(a, () -> {
            Object h = a.has("nesne") ? m.iceri(a.get("nesne")) : null;
            Field f = alan(h == null ? m.sinif(Kopru.gerek(a, "sinif")) : h.getClass(), Kopru.gerek(a, "ad"));
            f.set(h, m.cevir(a.get("deger"), f.getType()));
            return null;
        }));
        k.is("java.birak", (a, x) -> { JSONArray l = a.getJSONArray("nolar"); for (int i = 0; i < l.length(); i++) m.nesneler.remove(l.getInt(i)); return null; });
        k.is("java.tanit", (a, x) -> {
            Class<?> s = a.has("nesne") ? m.iceri(a.get("nesne")).getClass() : m.sinif(Kopru.gerek(a, "sinif"));
            Set<String> y = new java.util.TreeSet<>(), f = new java.util.TreeSet<>();
            for (Method n : s.getMethods()) if (n.getDeclaringClass() != Object.class) y.add((Modifier.isStatic(n.getModifiers()) ? "static " : "") + n.getReturnType().getSimpleName() + " " + n.getName() + turler(n.getParameterTypes()));
            for (Constructor<?> n : s.getConstructors()) y.add("yeni " + s.getSimpleName() + turler(n.getParameterTypes()));
            for (Field n : s.getFields()) f.add((Modifier.isStatic(n.getModifiers()) ? "static " : "") + n.getType().getSimpleName() + " " + n.getName());
            return new JSONObject().put("sinif", s.getName()).put("yontemler", new JSONArray(y)).put("alanlar", new JSONArray(f));
        });

        k.is("eklenti.yukle", (a, x) -> m.eklenti(a));
        k.is("eklenti.cagir", (a, x) -> {
            Eklenti e = m.eklentiler.get(Kopru.gerek(a, "ad"));
            if (e == null) throw new IOException("Eklenti yüklü değil: " + a.optString("ad"));
            return e.cagir(Kopru.gerek(a, "komut"), a.optString("veri", ""));
        });
        k.is("yerli.yukle", (a, x) -> m.yerli(a));
        k.is("yerli.cagir", (a, x) -> { if (YERLI.isEmpty()) throw new IOException("Önce bir .so yükle"); return YerliKopru.cagir(Kopru.gerek(a, "ad"), a.optString("veri", "")); });
        k.is("yerli.surum", (a, x) -> { if (YERLI.isEmpty()) return null; return YerliKopru.surum(); });
    }

    private void kapanisaYaz() { k.kapaninca(() -> { nesneler.clear(); for (Eklenti e : eklentiler.values()) try { e.dur(); } catch (Throwable ignored) {} eklentiler.clear(); }); }

    /** "ana": true ise ekran iş parçacığında çalışır (görünümler için gerekli). */
    private Object kos(JSONObject a, Fis f) throws Throwable {
        try {
            if (!a.optBoolean("ana")) return f.yap();
            Throwable[] h = {null};
            Object s = Kopru.anada(() -> { try { return f.yap(); } catch (Throwable t) { h[0] = t; return null; } });
            if (h[0] != null) throw h[0];
            return s;
        } catch (InvocationTargetException e) { throw e.getCause() == null ? e : e.getCause(); }
    }

    private Class<?> sinif(String ad) throws ClassNotFoundException {
        switch (ad) {
            case "int": return int.class; case "long": return long.class; case "boolean": return boolean.class; case "float": return float.class;
            case "double": return double.class; case "byte": return byte.class; case "short": return short.class; case "char": return char.class;
        }
        try { return Class.forName(ad, true, yukleyici); }
        catch (ClassNotFoundException e) {
            int n = ad.lastIndexOf('.');                         // iç sınıf: android.os.Build.VERSION
            if (n > 0 && Character.isUpperCase(ad.charAt(ad.lastIndexOf('.', n - 1) + 1))) try { return sinif(ad.substring(0, n) + "$" + ad.substring(n + 1)); } catch (ClassNotFoundException ignored) {}
            throw new ClassNotFoundException("Sınıf bulunamadı: " + ad);
        }
    }

    private static String turler(Class<?>[] t) { StringBuilder b = new StringBuilder("("); for (int i = 0; i < t.length; i++) b.append(i > 0 ? ", " : "").append(t[i].getSimpleName()); return b.append(")").toString(); }

    private Object[] dizi(JSONObject a) throws JSONException {
        JSONArray l = a.optJSONArray("arg");
        Object[] o = new Object[l == null ? 0 : l.length()];
        for (int i = 0; i < o.length; i++) o[i] = l.get(i);
        return o;
    }

    private static Field alan(Class<?> s, String ad) throws NoSuchFieldException {
        try { return s.getField(ad); } catch (NoSuchFieldException e) { throw new NoSuchFieldException(s.getSimpleName() + " içinde alan yok: " + ad); }
    }

    // ------------------------------------------------------------ sayfadan gelen → Java

    private Object iceri(Object v) throws Exception {
        if (v instanceof JSONObject) {
            JSONObject o = (JSONObject) v;
            if (o.has("$")) { Object n = nesneler.get(o.getInt("$")); if (n == null) throw new IOException("Bu nesne artık yok (sayfa yenilenmiş olabilir)"); return n; }
            if (o.has("$ad")) switch (o.getString("$ad")) { case "ekran": return k.ekranGerek(); case "web": return k.web; default: return k.uyg; }
            if (o.has("$sinif")) return sinif(o.getString("$sinif"));
            if (o.has("$b64")) return Base64.decode(o.getString("$b64"), Base64.DEFAULT);
        }
        return v;
    }

    private static final Object OLMAZ = new Object();

    /** @return uymuyorsa OLMAZ */
    private Object dene(Object v, Class<?> t) throws Exception {
        if (v == null || v == JSONObject.NULL) return t.isPrimitive() ? OLMAZ : null;
        if (v instanceof JSONObject) {
            JSONObject o = (JSONObject) v;
            if (o.has("$t")) { Class<?> i = sinif(o.getString("$t")); return kutu(i) == kutu(t) || t.isAssignableFrom(kutu(i)) ? dene(o.get("v"), i) : OLMAZ; }
            if (o.has("$dinle")) return t.isInterface() ? dinleyen(t, o.getString("$dinle"), o.opt("don")) : OLMAZ;
            if (o.has("$") || o.has("$ad") || o.has("$sinif") || o.has("$b64")) { Object n = iceri(v); return kutu(t).isInstance(n) ? n : OLMAZ; }
            return t == String.class ? OLMAZ : t.isAssignableFrom(JSONObject.class) ? v : OLMAZ;
        }
        if (v instanceof JSONArray) {
            JSONArray l = (JSONArray) v;
            if (t.isArray()) {
                Object d = Array.newInstance(t.getComponentType(), l.length());
                for (int i = 0; i < l.length(); i++) { Object e = dene(l.get(i), t.getComponentType()); if (e == OLMAZ) return OLMAZ; Array.set(d, i, e); }
                return d;
            }
            if (t.isAssignableFrom(ArrayList.class)) { List<Object> d = new ArrayList<>(); for (int i = 0; i < l.length(); i++) d.add(iceri(l.get(i))); return d; }
            if (t.isAssignableFrom(HashSet.class)) { Set<Object> d = new HashSet<>(); for (int i = 0; i < l.length(); i++) d.add(iceri(l.get(i))); return d; }
            return OLMAZ;
        }
        Class<?> b = kutu(t);
        if (v instanceof Number) {
            Number n = (Number) v;
            boolean tam = n.doubleValue() == Math.rint(n.doubleValue());
            if (b == Double.class) return n.doubleValue();
            if (b == Float.class) return n.floatValue();
            if (tam) {
                if (b == Integer.class) return n.longValue() == n.intValue() ? (Object) n.intValue() : OLMAZ;
                if (b == Long.class) return n.longValue();
                if (b == Short.class) return n.shortValue();
                if (b == Byte.class) return n.byteValue();
            }
            return b.isInstance(v) ? v : OLMAZ;
        }
        if (v instanceof String) {
            if (b == Character.class) return ((String) v).length() == 1 ? (Object) ((String) v).charAt(0) : OLMAZ;
            if (t.isEnum()) { for (Object e : t.getEnumConstants()) if (((Enum<?>) e).name().equals(v)) return e; return OLMAZ; }
        }
        return b.isInstance(v) ? v : OLMAZ;
    }

    private Object cevir(Object v, Class<?> t) throws Exception {
        Object o = dene(v, t);
        if (o == OLMAZ) throw new IOException("Değer " + t.getSimpleName() + " türüne uymuyor");
        return o;
    }

    private static Class<?> kutu(Class<?> t) {
        if (!t.isPrimitive()) return t;
        return t == int.class ? Integer.class : t == long.class ? Long.class : t == boolean.class ? Boolean.class : t == float.class ? Float.class : t == double.class ? Double.class
                : t == byte.class ? Byte.class : t == short.class ? Short.class : t == char.class ? Character.class : Void.class;
    }

    /** Uygun girdileri hazırlar; uymuyorsa null. puan[0] ne kadar iyi uyduğunu söyler. */
    private Object[] uydur(Class<?>[] t, boolean degisken, Object[] a, int[] puan) throws Exception {
        if (degisken && a.length >= t.length - 1 && !(a.length == t.length && (a[a.length - 1] instanceof JSONArray))) {
            Object[] s = new Object[t.length];
            int n = t.length - 1;
            for (int i = 0; i < n; i++) if ((s[i] = dene(a[i], t[i])) == OLMAZ) return null;
            Object d = Array.newInstance(t[n].getComponentType(), a.length - n);
            for (int i = n; i < a.length; i++) { Object e = dene(a[i], t[n].getComponentType()); if (e == OLMAZ) return null; Array.set(d, i - n, e); }
            s[n] = d;
            puan[0] = -5;
            return s;
        }
        if (t.length != a.length) return null;
        Object[] s = new Object[a.length];
        for (int i = 0; i < a.length; i++) {
            s[i] = dene(a[i], t[i]);
            if (s[i] == OLMAZ) return null;
            Class<?> b = kutu(t[i]);
            if (b == Object.class) puan[0] -= 2;
            else if (a[i] instanceof Integer && b == Integer.class || a[i] instanceof Long && b == Long.class || a[i] instanceof Double && b == Double.class) puan[0] += 2;
            else if (s[i] != null && b == s[i].getClass()) puan[0] += 1;
        }
        return s;
    }

    private Object yeni(Class<?> s, Object[] a) throws Exception {
        Constructor<?> en = null; Object[] g = null; int p = Integer.MIN_VALUE;
        for (Constructor<?> c : s.getConstructors()) { int[] q = {0}; Object[] d = uydur(c.getParameterTypes(), c.isVarArgs(), a, q); if (d != null && q[0] > p) { en = c; g = d; p = q[0]; } }
        if (en == null) throw new NoSuchMethodException(s.getSimpleName() + " bu girdilerle oluşturulamıyor. Kabuk.java.tanit ile bak");
        return en.newInstance(g);
    }

    private Object cagir(Class<?> s, Object h, String ad, Object[] a) throws Exception {
        if (h instanceof Class && h != null) { try { return cagirIc((Class<?>) h, null, ad, a); } catch (NoSuchMethodException e) { return cagirIc(Class.class, h, ad, a); } }
        return cagirIc(s, h, ad, a);
    }

    private Object cagirIc(Class<?> s, Object h, String ad, Object[] a) throws Exception {
        Method en = null; Object[] g = null; int p = Integer.MIN_VALUE;
        for (Method m : s.getMethods()) {
            if (!m.getName().equals(ad) || (h == null && !Modifier.isStatic(m.getModifiers()))) continue;
            int[] q = {0};
            Object[] d = uydur(m.getParameterTypes(), m.isVarArgs(), a, q);
            if (d != null && q[0] > p) { en = m; g = d; p = q[0]; }
        }
        if (en == null) throw new NoSuchMethodException(s.getSimpleName() + "." + ad + " bu girdilerle bulunamadı. Kabuk.java.tanit ile bak");
        Method u = acik(en, s);
        return u.invoke(h, g);
    }

    /** Gizli bir sınıfın yöntemi doğrudan çağrılamaz; onu tanımlayan açık sınıfı ya da arayüzü bulur. */
    private static Method acik(Method m, Class<?> s) {
        if (Modifier.isPublic(m.getDeclaringClass().getModifiers())) return m;
        for (Class<?> c = s; c != null; c = c.getSuperclass()) {
            if (Modifier.isPublic(c.getModifiers())) try { return c.getMethod(m.getName(), m.getParameterTypes()); } catch (NoSuchMethodException ignored) {}
            for (Class<?> i : c.getInterfaces()) if (Modifier.isPublic(i.getModifiers())) try { return i.getMethod(m.getName(), m.getParameterTypes()); } catch (NoSuchMethodException ignored) {}
        }
        try { m.setAccessible(true); } catch (RuntimeException ignored) {}
        return m;
    }

    private Object dinleyen(Class<?> t, String ad, Object don) {
        return Proxy.newProxyInstance(t.getClassLoader() == null ? yukleyici : t.getClassLoader(), new Class<?>[]{t}, (p, m, g) -> {
            if (m.getDeclaringClass() == Object.class) {
                if (m.getName().equals("equals")) return p == g[0];
                if (m.getName().equals("hashCode")) return System.identityHashCode(p);
                return "Dinleyen(" + ad + ")";
            }
            JSONArray l = new JSONArray();
            if (g != null) for (Object o : g) l.put(disari(o));
            k.olay("java", new JSONObject().put("ad", ad).put("yontem", m.getName()).put("arg", l));
            Class<?> r = m.getReturnType();
            if (r == void.class) return null;
            if (don != null) { Object d = dene(don, r); if (d != OLMAZ) return d; }
            if (r == boolean.class) return false;
            if (r == char.class) return (char) 0;
            return r.isPrimitive() ? dene(0, r) : null;
        });
    }

    // ------------------------------------------------------------ Java → sayfa

    private Object disari(Object v) throws JSONException {
        if (v == null) return JSONObject.NULL;
        if (v instanceof Boolean || v instanceof Integer || v instanceof Long || v instanceof String) return v;
        if (v instanceof Float || v instanceof Double) { double d = ((Number) v).doubleValue(); return Double.isNaN(d) || Double.isInfinite(d) ? String.valueOf(d) : (Object) d; }
        if (v instanceof Number) return ((Number) v).longValue();
        if (v instanceof Character || v instanceof Enum) return v.toString();
        if (v instanceof CharSequence) return v.toString();
        if (v instanceof JSONObject || v instanceof JSONArray) return v;
        if (v instanceof byte[]) return new JSONObject().put("$b64", Base64.encodeToString((byte[]) v, Base64.NO_WRAP));
        if (v.getClass().isArray()) { JSONArray a = new JSONArray(); for (int i = 0; i < Math.min(Array.getLength(v), 20000); i++) a.put(disari(Array.get(v, i))); return a; }
        if (v instanceof Collection && ((Collection<?>) v).size() <= 5000 && (v instanceof List || v instanceof Set)) { JSONArray a = new JSONArray(); for (Object o : (Collection<?>) v) a.put(disari(o)); return a; }
        return tut(v);
    }

    /** Nesneyi bellekte tutar, sayfaya numarasını verir. */
    private JSONObject tut(Object v) throws JSONException {
        if (nesneler.isEmpty()) kapanisaYaz();
        if (nesneler.size() > 20000) throw new IllegalStateException("Çok fazla nesne tutuluyor; Kabuk.java.birak ile bırak");
        int n = sayac.incrementAndGet();
        nesneler.put(n, v);
        String y; try { y = String.valueOf(v); } catch (RuntimeException e) { y = ""; }
        return new JSONObject().put("$", n).put("sinif", v.getClass().getName()).put("yazi", y.length() > 200 ? y.substring(0, 200) : y);
    }

    // ------------------------------------------------------------ sonradan yüklenen kod

    private File kopya(JSONObject a, String klasor) throws IOException {
        String y = Kopru.gerek(a, "yol");
        File f = Depo.coz(k.uyg, y.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a), y).dosya;
        if (!f.isFile()) throw new IOException("Dosya yok: " + y);
        File d = Ortak.klasor(new File(k.uyg.getCodeCacheDir(), klasor));
        File h = new File(d, Ortak.ozet(f.getPath() + f.length() + f.lastModified()).substring(0, 12) + "-" + f.getName());
        if (!h.isFile() || h.length() != f.length()) { if (h.exists()) h.delete(); Ortak.kopyala(f, h); }
        h.setReadOnly();                                          // Android 14+: yazılabilir kod yüklenmez
        return h;
    }

    private Object eklenti(JSONObject a) throws Throwable {
        File h = kopya(a, "dex");
        DexClassLoader l = new DexClassLoader(h.getPath(), null, k.uyg.getApplicationInfo().nativeLibraryDir, yukleyici);
        yukleyici = l;
        String s = a.optString("sinif", "");
        if (s.isEmpty()) return null;                             // yalnızca sınıfları java.* için ekle
        Object o = l.loadClass(s).getDeclaredConstructor().newInstance();
        if (!(o instanceof Eklenti)) throw new IOException(s + " Eklenti kalıbına uymuyor");
        String ad = a.optString("ad", s);
        if (eklentiler.isEmpty() && nesneler.isEmpty()) kapanisaYaz();
        Eklenti e = (Eklenti) o;
        e.basla(k.ekran != null ? k.ekran : k.c, (n, v) -> { try { k.olay("eklenti", new JSONObject().put("eklenti", ad).put("ad", n).put("veri", v)); } catch (JSONException ignored) {} });
        Eklenti eski = eklentiler.put(ad, e);
        if (eski != null) eski.dur();
        return ad;
    }

    private Object yerli(JSONObject a) throws IOException {
        File h = kopya(a, "so");
        synchronized (YERLI) {
            if (YERLI.contains(h.getPath())) return true;
            String kisa = h.getName().substring(13);
            for (String y : YERLI) if (new File(y).getName().substring(13).equals(kisa)) throw new IOException("Bu kütüphanenin eski hâli yüklü. Yenisi için Kabuk.yenidenBaslat() çağır");
            System.load(h.getPath());
            YERLI.add(h.getPath());
        }
        return true;
    }
}
