package app.giantleap;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.InputStream;

/** Full-screen window that runs the game from files inside the app. It works with no internet connection. */
public class MainActivity extends Activity {
  private static final String HOST = "giantleap.localhost";
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xFF2F9BF0);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Object(), "AndroidApp");
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) { android.util.Log.i("GiantLeap", m.message() + " @" + m.sourceId() + ":" + m.lineNumber()); return true; }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath();
        p = p == null || p.equals("/") ? "index.html" : p.substring(1);
        try {
          InputStream in = getAssets().open("www/" + p);
          String t = p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : p.endsWith(".json") ? "application/json" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".mp3") ? "audio/mpeg" : p.endsWith(".wav") ? "audio/wav" : "application/octet-stream";
          return new WebResourceResponse(t, t.startsWith("font") || t.startsWith("audio") ? null : "utf-8", in);
        } catch (Exception e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* no browser installed */ }
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    // Steering starts near the left edge, so keep the system back swipe out of the bottom of the screen.
    if (android.os.Build.VERSION.SDK_INT >= 29) web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
      int h = (int) (200 * getResources().getDisplayMetrics().density);
      v.setSystemGestureExclusionRects(java.util.Collections.singletonList(new android.graphics.Rect(0, Math.max(0, v.getHeight() - h), v.getWidth(), v.getHeight())));
    });
    setContentView(web);
    web.loadUrl("https://" + HOST + "/");
  }

  @Override public void onWindowFocusChanged(boolean on) {
    super.onWindowFocusChanged(on);
    if (on) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.GAME&&GAME.sleep&&GAME.sleep(true)", null); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.GAME&&GAME.sleep&&GAME.sleep(false)", null); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Back closes cards, pauses a run or leaves the results. From the garage it leaves the app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.GAME&&GAME.back())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }
}
