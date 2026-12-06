'use strict';
/* Bridge to native features (Capacitor on Android); safe fallbacks on the web. */
const Native = (() => {
  const Cap = window.Capacitor;
  const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const plugin = name => (Cap && Cap.Plugins && Cap.Plugins[name]) || null;

  /* ---- AdMob config: replace TEST ids with real ids before release ---- */
  const platform = (Cap && Cap.getPlatform && Cap.getPlatform()) || 'web';
  const ADS = {
    // Google TEST rewarded ids (Android / iOS) — replace with real ids before release
    rewardedId: platform === 'ios' ? 'ca-app-pub-3940256099942544/1712485313' : 'ca-app-pub-3940256099942544/5224354917',
    testing: true,
  };
  let adsReady = false;

  async function init() {
    if (!isNative) return;
    try {
      const AdMob = plugin('AdMob');
      if (AdMob) {
        await AdMob.initialize({ initializeForTesting: ADS.testing });
        // iOS: App Tracking Transparency prompt (once), before ads load
        if (platform === 'ios') { try { const st = await AdMob.trackingAuthorizationStatus(); if (st && st.status === 'notDetermined') await AdMob.requestTrackingAuthorization(); } catch (e) { } }
        // GDPR / UMP consent (shown only where required, e.g. EU)
        try {
          const ci = await AdMob.requestConsentInfo();
          if (ci && ci.isConsentFormAvailable && ci.status === 'REQUIRED') await AdMob.showConsentForm();
        } catch (e) { }
        adsReady = true;
      }
    } catch (e) { console.warn('admob init', e); }
    try {
      const App = plugin('App');
      if (App) App.addListener('backButton', () => window.dispatchEvent(new CustomEvent('hwback')));
      if (App) App.addListener('pause', () => window.dispatchEvent(new CustomEvent('apppause')));
      if (App) App.addListener('resume', () => window.dispatchEvent(new CustomEvent('appresume')));
    } catch (e) { }
    try { const SB = plugin('StatusBar'); if (SB) { await SB.setStyle({ style: 'DARK' }); } } catch (e) { }
  }

  /* resolves true if the reward was earned */
  async function rewarded() {
    if (isNative && adsReady) {
      const AdMob = plugin('AdMob');
      try {
        let earned = false;
        const h = await AdMob.addListener('onRewardedVideoAdReward', () => { earned = true; });
        await AdMob.prepareRewardVideoAd({ adId: ADS.rewardedId, isTesting: ADS.testing });
        const r = await AdMob.showRewardVideoAd();
        try { h.remove(); } catch (e) { }
        return earned || !!(r && (r.amount !== undefined || r.type));
      } catch (e) { console.warn('ad', e); return false; }
    }
    // Web fallback: short simulated ad for testing
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'ad-sim';
      d.innerHTML = `<div>${t('adTest')}</div><div class="bar"><div class="bar-fill"></div></div>`;
      document.getElementById('app').appendChild(d);
      const f = d.querySelector('.bar-fill'); let p = 0;
      const iv = setInterval(() => { p += 5; f.style.width = p + '%'; if (p >= 100) { clearInterval(iv); d.remove(); res(true); } }, 90);
    });
  }

  function vibrate(ms = 12) {
    if (!State.s.settings.vib) return;
    const H = plugin('Haptics');
    if (H) { try { H.impact({ style: ms > 20 ? 'MEDIUM' : 'LIGHT' }); return; } catch (e) { } }
    if (navigator.vibrate) navigator.vibrate(ms);
  }
  function exitApp() { if (platform === 'ios') return; const App = plugin('App'); if (App) App.exitApp(); }
  return { init, rewarded: () => Music.duringAd(rewarded), vibrate, exitApp, isNative, platform };
})();
