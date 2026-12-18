/**
 * 13_app_boot.js - 0ms SWR Boot, Checkpoint Resume Detector, Service Worker & Global Shortcuts
 */

(function () {
  ObsLogger.installGlobalHandlers();
  ObsLogger.state.onUpdate = () => AppShell.updateLogBadges();

  async function boot() {
    if (window.ImgProcessor && ImgProcessor.registerHandlers) ImgProcessor.registerHandlers();
    AppShell.applyLayoutPref();
    AppShell.bindGlobalDelegation();

    try {
      await IDBStore.openDb();
      await AppShell.refreshFromStore();
      await IDBStore.pruneRawPages(40);
      window.__EES_BOOTED = true;
      ObsLogger.logActivity('BOOT', `Khoi dong ${APP_CONFIG.VERSION} thanh cong (0ms SWR).`);

      const pending = await BatchEngine.checkPendingResume();
      if (pending) {
        AppShell.toast(`Co lo dang do (${pending.remaining}/${pending.total} muc). Vao "Nhap & Radar" de Tiep tuc.`, 'warn');
      }
    } catch (err) {
      ObsLogger.logError('BOOT_IDB', err);
      AppShell.toast('Loi khoi dong IndexedDB: ' + err.message, 'err');
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => ObsLogger.logError('SW_REGISTER', err));
    }

    const cfg = loadLocalCfg();
    if (cfg.gasUrl && cfg.appKey && navigator.onLine) {
      ApiSync.syncDelta(false)
        .then((res) => { if (res && res.total_changed > 0) AppShell.refreshFromStore(); })
        .catch((err) => ObsLogger.logError('BG_SYNC', err));
    }

    const runVerCheck = () => {
      ApiSync.checkAppVersion().then((v) => {
        const banner = document.getElementById('update-banner');
        const txt = document.getElementById('update-banner-text');
        if (v.updateAvailable && banner && txt) {
          txt.textContent = `Da co phien ban moi ${v.remoteVersion} (hien tai ${APP_CONFIG.VERSION}).`;
          banner.classList.remove('hidden');
        }
      }).catch((err) => ObsLogger.logError('BG_VER_CHECK', err));
    };
    setTimeout(runVerCheck, 4000);
    setInterval(runVerCheck, 15 * 60 * 1000);

    document.addEventListener('keydown', (ev) => {
      if (AppShell.state.qaMode === 'signs') UiSigns.handleKey(ev);
      else if (AppShell.state.qaMode === 'dict') UiDict.handleKey(ev);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
