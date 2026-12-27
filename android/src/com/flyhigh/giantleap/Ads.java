package com.flyhigh.giantleap;

import android.app.Activity;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.interstitial.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;

/**
 * Google ads for the game, reached from the page as window.AdsApp. The page decides when an ad may show, this class
 * asks for consent where the law wants it, keeps one ad of each kind loaded, and reports back with GAME.adDone(kind, earned).
 */
final class Ads {
  private static final String TAG = "GiantLeapAds";
  private final Activity act; private final WebView web; private final ConsentInformation consent;
  private volatile InterstitialAd full; private volatile RewardedAd reward;
  private boolean started, loadingFull, loadingReward; private int failFull, failReward; private volatile boolean busy, gone, choices;

  Ads(Activity a, WebView w) {
    act = a; web = w; consent = UserMessagingPlatform.getConsentInformation(a);
    consent.requestConsentInfoUpdate(a, new ConsentRequestParameters.Builder().build(),
      () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(a, e -> { if (e != null) Log.i(TAG, "consent form: " + e.getMessage()); begin(); }),
      e -> { Log.i(TAG, "consent: " + e.getMessage()); begin(); });
    begin(); // a choice made on an earlier day still counts
  }

  private void begin() {
    choices = consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    if (started || gone || !consent.canRequestAds()) return; started = true;
    MobileAds.setRequestConfiguration(new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build());
    new Thread(() -> MobileAds.initialize(act.getApplicationContext(), s -> act.runOnUiThread(() -> { Log.i(TAG, "ready"); loadFull(); loadReward(); }))).start();
  }

  private void later(Runnable r, int fails) { web.postDelayed(() -> { if (!gone) r.run(); }, Math.min(300, 15 << Math.min(5, fails)) * 1000L); }

  private void loadFull() {
    if (full != null || loadingFull || gone) return; loadingFull = true;
    InterstitialAd.load(act, BuildConfig.INTERSTITIAL, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
      @Override public void onAdLoaded(@NonNull InterstitialAd ad) { loadingFull = false; failFull = 0; full = ad; Log.i(TAG, "full loaded"); }
      @Override public void onAdFailedToLoad(@NonNull LoadAdError e) { loadingFull = false; Log.i(TAG, "full: " + e.getMessage()); later(Ads.this::loadFull, failFull++); }
    });
  }
  private void loadReward() {
    if (reward != null || loadingReward || gone) return; loadingReward = true;
    RewardedAd.load(act, BuildConfig.REWARDED, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
      @Override public void onAdLoaded(@NonNull RewardedAd ad) { loadingReward = false; failReward = 0; reward = ad; Log.i(TAG, "reward loaded"); }
      @Override public void onAdFailedToLoad(@NonNull LoadAdError e) { loadingReward = false; Log.i(TAG, "reward: " + e.getMessage()); later(Ads.this::loadReward, failReward++); }
    });
  }

  private void done(String kind, boolean earned) {
    busy = false; if (gone) return; Log.i(TAG, kind + " done, earned " + earned);
    web.evaluateJavascript("window.GAME&&GAME.adDone('" + kind + "'," + earned + ")", null); loadFull(); loadReward();
  }
  private FullScreenContentCallback watch(String kind, boolean[] earned) {
    return new FullScreenContentCallback() {
      @Override public void onAdDismissedFullScreenContent() { done(kind, earned[0]); }
      @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError e) { Log.i(TAG, "show: " + e.getMessage()); done(kind, false); }
    };
  }

  void close() { gone = true; full = null; reward = null; }

  /** The only part the game page can call. */
  final class Bridge {
    @JavascriptInterface public boolean ready(String kind) { return !busy && !gone && ("reward".equals(kind) ? reward != null : full != null); }
    @JavascriptInterface public boolean choices() { return choices; }
    @JavascriptInterface public void show(String kind) {
      act.runOnUiThread(() -> {
        boolean r = "reward".equals(kind); String k = r ? "reward" : "full"; boolean[] earned = {false};
        if (busy || gone || act.isFinishing() || (r ? reward == null : full == null)) { if (!busy) done(k, false); return; }
        busy = true;
        if (r) { RewardedAd ad = reward; reward = null; ad.setFullScreenContentCallback(watch(k, earned)); ad.show(act, item -> earned[0] = true); }
        else { InterstitialAd ad = full; full = null; ad.setFullScreenContentCallback(watch(k, earned)); ad.show(act); }
      });
    }
    @JavascriptInterface public void privacy() { act.runOnUiThread(() -> UserMessagingPlatform.showPrivacyOptionsForm(act, e -> begin())); }
  }
}
