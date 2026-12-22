package com.drtyl.kabuk;

import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** ses.*: konuşma ve dinleme. Konuşma bitince söz tamamlanır; dinleme "dinleme" olayı gönderir. */
final class ModSes {
    private final Kopru k;
    private TextToSpeech tts;
    private boolean hazir;
    private final List<Runnable> bekleyen = new ArrayList<>();
    private final Map<String, Cagri> konusan = new ConcurrentHashMap<>();
    private SpeechRecognizer tanici;
    private int sira;

    private ModSes(Kopru k) { this.k = k; }

    static void kur(Kopru k) {
        ModSes m = new ModSes(k);
        k.ana("ses.konus", (a, x) -> { String s = Kopru.gerek(a, "metin"); m.hazirla(x, () -> m.konus(a, s, null, x)); return Kopru.SONRA; });
        k.ana("ses.dosyaya", (a, x) -> {
            String s = Kopru.gerek(a, "metin"), y = Kopru.gerek(a, "yol");
            File f = Depo.coz(k.uyg, y.matches("(ortak|telefon|gecici):.*") ? null : k.projesi(a), y).dosya;
            Ortak.klasor(f.getParentFile());
            m.hazirla(x, () -> m.konus(a, s, f, x));
            return Kopru.SONRA;
        });
        k.ana("ses.sus", (a, x) -> { if (m.tts != null) m.tts.stop(); return null; });
        k.ana("ses.sesler", (a, x) -> { m.hazirla(x, () -> { try { x.tamam(m.sesler(a.optString("dil", "tr"))); } catch (JSONException e) { x.hata(e); } }); return Kopru.SONRA; });
        k.ana("ses.dinle", (a, x) -> { m.dinle(a, x); return Kopru.SONRA; });
        k.ana("ses.dinlemeyiBirak", (a, x) -> { if (m.tanici != null) m.tanici.stopListening(); return null; });
        k.is("ses.dinlenebilir", (a, x) -> SpeechRecognizer.isRecognitionAvailable(k.uyg));
    }

    private void kapanisaYaz() {
        k.kapaninca(() -> Kopru.ANA.post(() -> {
            if (tts != null) { tts.stop(); tts.shutdown(); tts = null; hazir = false; }
            if (tanici != null) { tanici.destroy(); tanici = null; }
            konusan.clear();
        }));
    }

    private void hazirla(Cagri x, Runnable r) {
        if (hazir) { r.run(); return; }
        bekleyen.add(r);
        if (tts != null) return;
        kapanisaYaz();
        tts = new TextToSpeech(k.uyg, durum -> Kopru.ANA.post(() -> {
            if (durum != TextToSpeech.SUCCESS || tts == null) { x.hata("Telefonun konuşma motoru açılamadı"); bekleyen.clear(); if (tts != null) tts.shutdown(); tts = null; return; }
            hazir = true;
            tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { k.olay("konusma", "basladi"); }
                @Override public void onDone(String id) { bitti(id, true, null); }
                @Override public void onError(String id) { bitti(id, false, "Konuşulamadı"); }
                @Override public void onError(String id, int kod) { bitti(id, false, "Konuşulamadı (" + kod + ")"); }
                @Override public void onStop(String id, boolean kesildi) { bitti(id, true, null); }
                @Override public void onRangeStart(String id, int b, int s, int kare) { try { k.olay("kelime", new JSONObject().put("bas", b).put("son", s)); } catch (JSONException ignored) {} }
            });
            List<Runnable> l = new ArrayList<>(bekleyen);
            bekleyen.clear();
            for (Runnable b : l) b.run();
        }));
    }

    private void bitti(String id, boolean ok, String h) {
        Cagri c = konusan.remove(id);
        if (c != null) { if (ok) c.tamam(true); else c.hata(h); }
        k.olay("konusma", "bitti");
    }

    private void konus(JSONObject a, String metin, File dosya, Cagri x) {
        try {
            tts.setLanguage(Locale.forLanguageTag(a.optString("dil", "tr-TR")));
            String s = a.optString("ses", "");
            if (!s.isEmpty() && tts.getVoices() != null) for (Voice v : tts.getVoices()) if (v.getName().equals(s)) tts.setVoice(v);
            tts.setPitch((float) a.optDouble("perde", 1));
            tts.setSpeechRate((float) a.optDouble("hiz", 1));
            Bundle b = new Bundle();
            b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, (float) a.optDouble("guc", 1));
            boolean sirada = a.optBoolean("sirada");
            int en = Math.min(TextToSpeech.getMaxSpeechInputLength() - 1, 3900);
            List<String> p = new ArrayList<>();
            while (metin.length() > en) { int n = metin.lastIndexOf(' ', en); if (n < en / 2) n = en; p.add(metin.substring(0, n)); metin = metin.substring(n); }
            p.add(metin);
            if (dosya != null && p.size() > 1) throw new IOException("Dosyaya yazılacak metin çok uzun");
            for (int i = 0; i < p.size(); i++) {
                String id = "k" + (++sira);
                if (i == p.size() - 1) konusan.put(id, x);
                int r = dosya != null ? tts.synthesizeToFile(p.get(i), b, dosya, id) : tts.speak(p.get(i), i == 0 && !sirada ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, b, id);
                if (r != TextToSpeech.SUCCESS) { konusan.remove(id); throw new IOException("Konuşma motoru kabul etmedi"); }
            }
        } catch (Throwable t) { x.hata(t); }
    }

    private JSONArray sesler(String dil) throws JSONException {
        JSONArray r = new JSONArray();
        if (tts.getVoices() != null) for (Voice v : tts.getVoices()) if (dil.isEmpty() || v.getLocale().getLanguage().equals(dil))
            r.put(new JSONObject().put("ad", v.getName()).put("dil", v.getLocale().toLanguageTag()).put("kalite", v.getQuality()).put("internet", v.isNetworkConnectionRequired()));
        return r;
    }

    private void dinle(JSONObject a, Cagri x) throws IOException {
        if (!SpeechRecognizer.isRecognitionAvailable(k.uyg)) throw new IOException("Telefonda konuşma tanıma yok");
        Runnable r = () -> {
            try {
                if (tanici != null) tanici.destroy(); else if (tts == null) kapanisaYaz();
                tanici = SpeechRecognizer.createSpeechRecognizer(k.uyg);
                tanici.setRecognitionListener(new RecognitionListener() {
                    private void ol(String d, Object v) { try { k.olay("dinleme", new JSONObject().put("durum", d).put("v", v)); } catch (JSONException ignored) {} }
                    private String ilk(Bundle b) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); return l == null || l.isEmpty() ? "" : l.get(0); }
                    @Override public void onReadyForSpeech(Bundle b) { ol("dinliyor", null); }
                    @Override public void onBeginningOfSpeech() { ol("konusuyor", null); }
                    @Override public void onRmsChanged(float g) { ol("seviye", Math.round(g * 10) / 10.0); }
                    @Override public void onBufferReceived(byte[] b) {}
                    @Override public void onEndOfSpeech() { ol("bitti", null); }
                    @Override public void onError(int h) { if (h == SpeechRecognizer.ERROR_NO_MATCH || h == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) x.tamam(""); else x.hata(h == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "Mikrofon izni yok" : h == SpeechRecognizer.ERROR_NETWORK || h == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "Dinleme için internet gerekiyor" : "Dinlenemedi (" + h + ")"); }
                    @Override public void onResults(Bundle b) { x.tamam(ilk(b)); }
                    @Override public void onPartialResults(Bundle b) { String s = ilk(b); if (!s.isEmpty()) ol("yazi", s); }
                    @Override public void onEvent(int t, Bundle b) {}
                });
                tanici.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, a.optString("dil", "tr-TR")).putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, a.optBoolean("cevrimdisi")));
            } catch (Throwable t) { x.hata(t); }
        };
        if (k.ekran != null) k.ekran.izinIste(new String[]{android.Manifest.permission.RECORD_AUDIO}, yok -> { if (yok.isEmpty()) r.run(); else x.hata("Mikrofon izni yok"); });
        else r.run();
    }
}
