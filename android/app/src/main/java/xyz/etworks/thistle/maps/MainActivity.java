package xyz.etworks.thistle.maps;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;
import java.util.Locale;
import org.json.JSONObject;

/** Thistle Maps on Android: the same pages as on the web, kept inside the app, with the phone's own location, voice, sharing and files. */
public final class MainActivity extends Activity {
    private static final String HOME = "https://maps.thistle.example/"; // never leaves the phone: everything under it comes from this app
    private static long gone;
    private WebView web;
    private FrameLayout box;
    private ValueCallback<Uri[]> files;
    private GeolocationPermissions.Callback where;
    private TextToSpeech voice;
    private String waiting;
    private byte[] keep;
    private boolean ready;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        box = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        box.setBackgroundColor(getColor(R.color.deep));
        box.addView(web);
        setContentView(box);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            box.setOnApplyWindowInsetsListener((v, i) -> { // keep clear of the bars, the camera and the keyboard
                android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(s.left, s.top, s.right, s.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " ThistleMaps/" + version() + " (android) +https://github.com/Edx-X11/Thistle-Maps");
        web.addJavascriptInterface(new Bridge(), "ThistleAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return leave(r.getUrl().toString()); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return r.getUrl().toString().startsWith(HOME) ? ours(r.getUrl().getPath()) : null; }
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { // the phone wanted its memory back. Unhandled, that would close the whole app
                long now = android.os.SystemClock.elapsedRealtime(), before = gone;
                gone = now;
                if (before != 0 && now - before < 5000) return false;
                box.removeView(v);
                v.destroy();
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean tapped, Message m) { // a link that wants a new window
                WebView t = new WebView(MainActivity.this);
                t.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { leave(r.getUrl().toString()); w.destroy(); return true; }
                });
                ((WebView.WebViewTransport) m.obj).setWebView(t);
                m.sendToTarget();
                return true;
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback c) {
                if (!(origin + "/").startsWith(HOME)) { c.invoke(origin, false, false); return; }
                if (allowed()) { c.invoke(origin, true, false); return; }
                where = c;
                requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 2);
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> f, FileChooserParams p) {
                if (files != null) files.onReceiveValue(null);
                files = f;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 1); } catch (ActivityNotFoundException e) { files = null; return false; }
                return true;
            }
        });
        link(getIntent());
        web.loadUrl(HOME);
    }

    private String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "0"; } }
    private boolean allowed() { return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED; }

    /** One of the app's own files. */
    private WebResourceResponse ours(String path) {
        String p = path == null || path.equals("/") ? "index.html" : path.substring(1), end = p.substring(p.lastIndexOf('.') + 1), type;
        switch (end) {
            case "html": type = "text/html"; break;
            case "js": case "mjs": type = "text/javascript"; break;
            case "css": type = "text/css"; break;
            case "svg": type = "image/svg+xml"; break;
            case "png": type = "image/png"; break;
            case "webmanifest": type = "application/manifest+json"; break;
            default: type = "application/octet-stream";
        }
        try { return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open("web/" + p)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
    }

    /** Links go to the phone's browser; only our own pages stay here. */
    private boolean leave(String u) {
        if (u.startsWith(HOME) || u.startsWith("about:")) return false;
        if (u.startsWith("https:") || u.startsWith("http:") || u.startsWith("tel:")) {
            Intent i = new Intent(u.startsWith("tel:") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, Uri.parse(u)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { startActivity(i); } catch (ActivityNotFoundException e) { say("Nothing on this phone opens that link."); }
        }
        return true;
    }

    /** A place another app asked for: a geo: link, or words or a link shared with us. */
    private void link(Intent i) {
        String s = i == null ? null : Intent.ACTION_SEND.equals(i.getAction()) ? i.getStringExtra(Intent.EXTRA_TEXT) : i.getDataString();
        if (s == null || s.isEmpty()) return;
        if (Intent.ACTION_SEND.equals(i.getAction())) { java.util.regex.Matcher m = java.util.regex.Pattern.compile("https?://\\S+").matcher(s); if (m.find()) s = m.group(); else s = "geo:0,0?q=" + Uri.encode(s); }
        waiting = s;
        if (ready) tell();
    }
    private void tell() { if (waiting == null) return; String s = waiting; waiting = null; hear("{op:'open',link:" + JSONObject.quote(s) + "}", null); }
    private void hear(String o, ValueCallback<String> f) { web.evaluateJavascript("globalThis.ThistleShell ? ThistleShell.hear(" + o + ") : false", f); }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); link(i); }

    @Override protected void onActivityResult(int code, int result, Intent d) {
        Uri u = result == RESULT_OK && d != null ? d.getData() : null;
        if (code == 1 && files != null) { files.onReceiveValue(u == null ? null : new Uri[] { u }); files = null; }
        if (code == 3 && keep != null) {
            byte[] k = keep;
            keep = null;
            if (u != null) try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(k); say("Saved"); } catch (Exception e) { say("It couldn't be saved there."); }
        }
    }
    @Override public void onRequestPermissionsResult(int code, String[] what, int[] how) { if (code == 2 && where != null) { where.invoke(HOME.substring(0, HOME.length() - 1), allowed(), false); where = null; } }

    private void back() { hear("{op:'back'}", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    @Override protected void onDestroy() { if (voice != null) voice.shutdown(); super.onDestroy(); }

    private void say(String s) { runOnUiThread(() -> Toast.makeText(this, s, Toast.LENGTH_LONG).show()); }
    private void speak(String text, String lang) {
        if (voice == null) { voice = new TextToSpeech(this, ok -> { if (ok == TextToSpeech.SUCCESS) speak(text, lang); else voice = null; }); return; }
        voice.setLanguage(Locale.forLanguageTag(lang));
        voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "maps");
    }

    private final class Bridge {
        @JavascriptInterface public void post(String text) { runOnUiThread(() -> { try { hear1(new JSONObject(text)); } catch (Exception e) { Log.w("ThistleMaps", "From the page: " + e.getMessage()); } }); }
        private void hear1(JSONObject m) throws Exception {
            switch (m.getString("op")) {
                case "ready": ready = true; tell(); if (getIntent().getBooleanExtra("check", false)) hear("{op:'check'}", null); break;
                case "check": Log.i("ThistleMaps", "CHECK " + m.optString("text")); break;
                case "copy": ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Thistle Maps", m.optString("text"))); break;
                case "share": startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, m.optString("title")).putExtra(Intent.EXTRA_TEXT, m.optString("url")), null)); break;
                case "save":
                    keep = Base64.decode(m.getString("data"), Base64.DEFAULT);
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, m.optString("name", "map")), 3);
                    break;
                case "say": speak(m.optString("text"), m.optString("lang", "en-GB")); break;
                case "hush": if (voice != null) voice.stop(); break;
                case "awake": if (m.optBoolean("on")) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); break;
                case "theme":
                    box.setBackgroundColor(Color.parseColor(m.getString("bg")));
                    View d = getWindow().getDecorView();
                    int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    d.setSystemUiVisibility(m.getBoolean("dark") ? d.getSystemUiVisibility() & ~f : d.getSystemUiVisibility() | f);
                    break;
                default: break;
            }
        }
    }
}
