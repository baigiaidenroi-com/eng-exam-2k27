/**
 * 04_api_sync.js - GAS API Client (Zero-CORS text/plain POST), Delta Sync & PWA Auto-Update
 */

const ApiSync = (function () {
  async function callGas(action, payload, timeoutMs) {
    const cfg = loadLocalCfg();
    if (!cfg.gasUrl) throw new Error('Chua cau hinh GAS Web App URL trong He Thong.');
    if (!cfg.appKey) throw new Error('Chua nhap APP_KEY trong He Thong.');

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 30000);
    try {
      const res = await fetch(cfg.gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: action, app_key: cfg.appKey, payload: payload || {} }),
        signal: ctrl.signal
      });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch (parseErr) {
        const err = new Error('GAS tra ve khong phai JSON (HTTP ' + res.status + '): ' + text.slice(0, 140));
        ObsLogger.logError('GAS_PARSE:' + action, err);
        throw err;
      }
      if (json.logs_delta) ObsLogger.ingestServerPiggyback(json.logs_delta);
      if (json.status === 'error') {
        const apiErr = new Error(json.message || 'Loi tu GAS Backend');
        ObsLogger.logError('GAS_API:' + action, apiErr);
        throw apiErr;
      }
      return json;
    } catch (err) {
      if (err.name === 'AbortError') {
        const tErr = new Error('Het thoi gian cho GAS (' + action + ')');
        ObsLogger.logError('GAS_TIMEOUT:' + action, tErr);
        throw tErr;
      }
      if (!String(err.message || '').includes('GAS')) ObsLogger.logError('GAS_NET:' + action, err);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async function syncDelta(forceFull) {
    const cfg = loadLocalCfg();
    if (!cfg.gasUrl || !cfg.appKey) return { skipped: true, reason: 'Chua cau hinh GAS' };
    const sinceTs = forceFull ? '' : (cfg.lastSyncTs || '');
    const resp = await callGas('sync_delta', { since_ts: sinceTs });
    const data = resp.data || {};
    const tables = data.tables || {};
    const names = Object.keys(tables);
    for (let i = 0; i < names.length; i++) {
      const rows = tables[names[i]];
      if (Array.isArray(rows) && rows.length) await IDBStore.putMany(names[i], rows);
    }
    if (data.sync_ts) saveLocalCfg({ lastSyncTs: data.sync_ts });
    ObsLogger.logActivity('SYNC_DELTA', `Dong bo ${forceFull ? 'toan bo' : 'delta'} xong: ${data.total_changed || 0} dong thay doi.`);
    return data;
  }

  async function upsertAndCache(tableName, items) {
    await IDBStore.putMany(tableName, items);
    const cfg = loadLocalCfg();
    if (!cfg.gasUrl || !cfg.appKey) {
      ObsLogger.logActivity('LOCAL_SAVE', `Luu cuc bo ${items.length} dong vao ${tableName} (chua ket noi GAS)`);
      return { localOnly: true };
    }
    const resp = await callGas('batch_upsert', { table: tableName, items: items });
    ObsLogger.logActivity('SYNC_WRITE', `Da dong bo ${items.length} dong len ${tableName}`);
    return resp.data;
  }

  async function softDeleteAndCache(tableName, idField, idVal) {
    const existing = await IDBStore.getByKey(tableName, idVal);
    if (existing) {
      existing.Is_Deleted = '1';
      existing.Updated_At = nowGmt7();
      await IDBStore.putMany(tableName, [existing]);
    }
    const cfg = loadLocalCfg();
    if (cfg.gasUrl && cfg.appKey) await callGas('soft_delete', { table: tableName, id: idVal });
    ObsLogger.logActivity('DELETE', `Da xoa mem ${tableName}:${idVal}`);
  }

  async function uploadSignImage(dataUrl, fileName) {
    const cfg = loadLocalCfg();
    if (!cfg.gasUrl || !cfg.appKey) {
      const localId = 'LOCAL_IMG_' + Date.now();
      await IDBStore.putMany('IMAGE_BLOBS', [{ image_id: localId, data_url: dataUrl, updated_at: nowGmt7() }]);
      return localId;
    }
    const resp = await callGas('upload_image', {
      data_url: dataUrl, file_name: fileName || ('sign_' + Date.now() + '.png'), bucket: 'sign'
    }, 45000);
    const id = resp.data.drive_image_id;
    await IDBStore.putMany('IMAGE_BLOBS', [{ image_id: id, data_url: dataUrl, updated_at: nowGmt7() }]);
    return id;
  }

  async function resolveImageDataUrl(driveImageId) {
    if (!driveImageId) return '';
    const cached = await IDBStore.getByKey('IMAGE_BLOBS', driveImageId);
    if (cached && cached.data_url) return cached.data_url;
    if (String(driveImageId).startsWith('LOCAL_IMG_')) return '';
    const cfg = loadLocalCfg();
    if (!cfg.gasUrl || !cfg.appKey) return '';
    try {
      const resp = await callGas('get_image', { drive_image_id: driveImageId }, 30000);
      const url = resp.data && resp.data.data_url ? resp.data.data_url : '';
      if (url) await IDBStore.putMany('IMAGE_BLOBS', [{ image_id: driveImageId, data_url: url, updated_at: nowGmt7() }]);
      return url;
    } catch (err) {
      ObsLogger.logError('IMG_FETCH', err, { driveImageId });
      return '';
    }
  }

  async function checkAppVersion() {
    try {
      const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return { updateAvailable: false };
      const remote = await res.json();
      const isNew = remote && remote.version && remote.version !== APP_CONFIG.VERSION;
      return { updateAvailable: Boolean(isNew), remoteVersion: remote.version || APP_CONFIG.VERSION, buildTime: remote.build_time || '' };
    } catch (err) {
      ObsLogger.logError('VERSION_CHECK', err);
      return { updateAvailable: false };
    }
  }

  async function forceClearCacheAndReload() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (let i = 0; i < regs.length; i++) await regs[i].unregister();
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (let i = 0; i < keys.length; i++) await caches.delete(keys[i]);
      }
    } catch (err) {
      ObsLogger.logError('CACHE_CLEAR', err);
    }
    window.location.replace(window.location.pathname + '?v=' + Date.now());
  }

  return { callGas, syncDelta, upsertAndCache, softDeleteAndCache, uploadSignImage, resolveImageDataUrl, checkAppVersion, forceClearCacheAndReload };
})();

window.ApiSync = ApiSync;
