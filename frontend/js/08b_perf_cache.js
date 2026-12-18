/**
 * 08b_perf_cache.js - Scale-Up 10K+ Record Memoization Cache, Instant Search Index & Debouncer
 * Invalidates automatically whenever AppShell.state.dataRev increments.
 */

const PerfCache = (function () {
  let rev = -1;
  let store = {};
  const timers = {};

  function invalidate(nextRev) {
    rev = nextRev;
    store = {};
  }

  function ensureRev() {
    const cur = window.AppShell ? AppShell.state.dataRev : 0;
    if (cur !== rev) invalidate(cur);
  }

  function memo(key, builder) {
    ensureRev();
    if (store[key] === undefined) store[key] = builder();
    return store[key];
  }

  function getAssetMap(data) {
    return memo('assetMap', () => {
      const m = {};
      const arr = data.signAssets || [];
      for (let i = 0; i < arr.length; i++) m[arr[i].Asset_ID] = arr[i];
      return m;
    });
  }

  function getEntryMap(data) {
    return memo('entryMap', () => {
      const m = {};
      const arr = data.dictEntries || [];
      for (let i = 0; i < arr.length; i++) m[arr[i].Entry_ID] = arr[i];
      return m;
    });
  }

  function getSignVariantsCount(data) {
    return memo('signVariants', () => {
      const m = {};
      const arr = data.signQuestions || [];
      for (let i = 0; i < arr.length; i++) {
        const aid = arr[i].Asset_ID;
        m[aid] = (m[aid] || 0) + 1;
      }
      return m;
    });
  }

  function getSignSearchIndex(data) {
    return memo('signIdx', () => {
      const aMap = getAssetMap(data);
      const m = {};
      const arr = data.signQuestions || [];
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        const a = aMap[q.Asset_ID] || {};
        m[q.Q_ID] = [q.Stem, q.Opt_A, q.Opt_B, q.Opt_C, q.Opt_D, a.Notice_Title, a.Notice_Body, a.Core_Meaning, q.Source_Ref]
          .join(' ').toLowerCase();
      }
      return m;
    });
  }

  function getDictSearchIndex(data) {
    return memo('dictIdx', () => {
      const eMap = getEntryMap(data);
      const m = {};
      const arr = data.dictQuestions || [];
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        const e = eMap[q.Entry_ID] || {};
        m[q.DQ_ID] = [e.Headword, q.Sent_A, q.Ans_A, q.Sent_B, q.Ans_B, q.Source_Ref]
          .join(' ').toLowerCase();
      }
      return m;
    });
  }

  function getDictValidationMap(data) {
    return memo('dictValMap', () => {
      const eMap = getEntryMap(data);
      const m = {};
      const arr = data.dictQuestions || [];
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        m[q.DQ_ID] = DictValidator.validate(eMap[q.Entry_ID], q);
      }
      return m;
    });
  }

  function getNearDupPairsCached(data) {
    return memo('nearDupPairs', () => {
      return window.UiSignMerge ? UiSignMerge.findNearDuplicatePairs(data) : [];
    });
  }

  function debounce(key, fn, delayMs) {
    if (timers[key]) clearTimeout(timers[key]);
    timers[key] = setTimeout(() => {
      delete timers[key];
      fn();
    }, delayMs || 180);
  }

  return {
    invalidate,
    getAssetMap,
    getEntryMap,
    getSignVariantsCount,
    getSignSearchIndex,
    getDictSearchIndex,
    getDictValidationMap,
    getNearDupPairsCached,
    debounce
  };
})();

window.PerfCache = PerfCache;
