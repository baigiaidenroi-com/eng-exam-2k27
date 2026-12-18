/**
 * 03_idb_store.js - IndexedDB SWR Store, Blob Cache, Durable Batch Checkpoint & Raw Page Cache
 */

const IDBStore = (function () {
  const DB_NAME = 'eng_exam_studio_db';
  const DB_VER = 2;
  const STORES = {
    SIGN_ASSETS: { key: 'Asset_ID' },
    SIGN_QUESTIONS: { key: 'Q_ID' },
    DICT_ENTRIES: { key: 'Entry_ID' },
    DICT_QUESTIONS: { key: 'DQ_ID' },
    VOCAB_SYLLABUS: { key: 'Vocab_ID' },
    SOURCE_HUB: { key: 'Source_ID' },
    IMAGE_BLOBS: { key: 'image_id' },
    BATCH_JOBS: { key: 'job_id' },
    BATCH_ITEMS: { key: 'item_id' },
    QUARANTINE: { key: 'q_id' },
    RAW_PAGES: { key: 'page_id' },
    KV_META: { key: 'k' }
  };

  let dbPromise = null;
  const memCache = {};

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        Object.keys(STORES).forEach((name) => {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: STORES[name].key });
          }
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Khong mo duoc IndexedDB'));
    });
    return dbPromise;
  }

  async function getAll(storeName) {
    if (memCache[storeName]) return memCache[storeName];
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        memCache[storeName] = req.result || [];
        resolve(memCache[storeName]);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function getByKey(storeName, key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function putMany(storeName, items) {
    if (!Array.isArray(items) || !items.length) return 0;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (let i = 0; i < items.length; i++) store.put(items[i]);
      tx.oncomplete = () => { delete memCache[storeName]; resolve(items.length); };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteByKey(storeName, key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => { delete memCache[storeName]; resolve(true); };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearStore(storeName) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => { delete memCache[storeName]; resolve(true); };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearAllData() {
    const names = Object.keys(STORES);
    for (let i = 0; i < names.length; i++) await clearStore(names[i]);
  }

  async function pruneRawPages(maxKeep) {
    const cap = maxKeep || 40;
    const all = await getAll('RAW_PAGES');
    if (all.length <= cap) return 0;
    const sorted = all.slice().sort((a, b) => (a.created_ms || 0) - (b.created_ms || 0));
    const toRemove = sorted.slice(0, all.length - cap);
    for (let i = 0; i < toRemove.length; i++) {
      await deleteByKey('RAW_PAGES', toRemove[i].page_id);
    }
    return toRemove.length;
  }

  async function loadSnapshot() {
    const [signAssets, signQuestions, dictEntries, dictQuestions, vocabSyllabus, sourceHub] =
      await Promise.all([
        getAll('SIGN_ASSETS'), getAll('SIGN_QUESTIONS'), getAll('DICT_ENTRIES'),
        getAll('DICT_QUESTIONS'), getAll('VOCAB_SYLLABUS'), getAll('SOURCE_HUB')
      ]);
    const active = (arr) => arr.filter((x) => String(x.Is_Deleted || '0') !== '1');
    return {
      signAssets: active(signAssets),
      signQuestions: active(signQuestions),
      dictEntries: active(dictEntries),
      dictQuestions: active(dictQuestions),
      vocabSyllabus: active(vocabSyllabus),
      sourceHub: sourceHub
    };
  }

  async function seedDemoData() {
    const ts = nowGmt7();
    const sampleSignAsset = {
      Asset_ID: 'SA_DEMO_001', Asset_Type: 'TEXT_NOTICE', Category: 'School', Drive_Image_ID: '',
      Notice_Title: 'SCHOOL LIBRARY NOTICE',
      Notice_Body: 'Please return all borrowed books before 5:00 PM on Friday. Late returns will incur a small fine.',
      Core_Meaning: 'Return library books before 5 PM Friday to avoid a fine',
      Image_PHash: '', Is_Vault_Std: '1', Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ demo: true })
    };
    const sampleSignQ = {
      Q_ID: 'SQ_DEMO_001', Asset_ID: 'SA_DEMO_001', Level_Tier: '2', Stem: 'What does the notice say?',
      Opt_A: 'Students can keep library books until Saturday morning.',
      Opt_B: 'You must pay a fine if you return books after 5 PM on Friday.',
      Opt_C: 'The school library closes at 5 PM every day.',
      Opt_D: 'Students are not allowed to borrow books on Fridays.',
      Answer: 'B', Key_Trap: 'late returns = after 5:00 PM; incur a fine = pay a fine',
      Verify_State: 'VERIFIED', Printed_Tags: '', Source_Ref: 'DEMO_GLOBAL_SUCCESS',
      Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
    };
    const sampleEntry = {
      Entry_ID: 'DE_DEMO_001', Headword: 'decision', Pos: 'noun', Ipa: '/dɪˈsɪʒn/', Grade: '9', Unit: '2',
      Entry_Body_Json: JSON.stringify({
        label: '[C]',
        senses: [
          '1. a choice or judgement that you make after thinking: **make a decision** / **reach a decision** *She has to make a difficult decision about her future career.*',
          '2. the ability to decide quickly and clearly: **a woman of decision** *We need a leader who can take **final decision** on the plan.*'
        ]
      }),
      Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ demo: true })
    };
    const sampleDictQ = {
      DQ_ID: 'DQ_DEMO_001', Entry_ID: 'DE_DEMO_001', Grade: '9', Unit: '2',
      Sent_A: 'After discussing for two hours, the committee finally managed to ________ on the new timetable.',
      Ans_A: 'reach a decision|make a decision',
      Sent_B: 'Choosing which high school to attend was a ________ for Minh last summer.',
      Ans_B: 'difficult decision',
      Colloc_Key: 'reach a decision|difficult decision',
      Validator_Flags: 'OK', Verify_State: 'VERIFIED', Printed_Tags: '',
      Source_Ref: 'DEMO_HCMC_FORMAT', Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
    };
    await putMany('SIGN_ASSETS', [sampleSignAsset]);
    await putMany('SIGN_QUESTIONS', [sampleSignQ]);
    await putMany('DICT_ENTRIES', [sampleEntry]);
    await putMany('DICT_QUESTIONS', [sampleDictQ]);
    ObsLogger.logActivity('DEMO_SEED', 'Da nap du lieu mau (1 Bien bao + 1 Tu dien TP.HCM)');
  }

  return { openDb, getAll, getByKey, putMany, deleteByKey, clearStore, clearAllData, pruneRawPages, loadSnapshot, seedDemoData };
})();

window.IDBStore = IDBStore;
