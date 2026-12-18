/**
 * 11a_exam_shuffler.js - 1-Click Export Presets, Granular Filter Selector & Multi-Code Shuffler (101-104)
 * Auto-locks A/B/C/D shuffle if options contain "All are correct", "Both A and B", "None of the above".
 */

const ExamShuffler = (function () {
  const LOCK_OPT_RE = /\b(all\s+(of\s+the\s+above|are\s+correct|above)|both\s+[a-d]\s+and\s+[a-d]|none\s+of\s+the\s+above|tat\s+ca)\b/i;

  const BUILTIN_PRESETS = [
    {
      id: 'preset_ts10',
      name: 'On Thi Vao 10 TP.HCM (12 Bien bao M2-3 + 6 Tu dien L9 · 2 Ma de)',
      builtin: true,
      cfg: {
        title: 'CHUYEN DE ON THI TUYEN SINH 10 - BIEN BAO & TU DIEN',
        subtitle: 'Tieng Anh 9 Global Success · Chuan So GD&DT TP.HCM',
        includeSigns: true, signLevel: '2_3', signLimit: 12,
        includeDict: true, dictGrade: '9', dictUnit: 'ALL', dictLimit: 6,
        onlyVerified: true, excludePrinted: false, excludeTag: '',
        codeCount: 2, columns: 2, includeKey: true, includeTeacher: true, autoMarkPrinted: false
      }
    },
    {
      id: 'preset_g67',
      name: 'Luyen Tap Lop 6-7 (10 Bien bao M1-2 + 4 Tu dien L6-7 · 2 Cot)',
      builtin: true,
      cfg: {
        title: 'PHIEU LUYEN TAP BIEN BAO & TU DIEN (LOP 6 - 7)',
        subtitle: 'Tieng Anh THCS Global Success',
        includeSigns: true, signLevel: '1_2', signLimit: 10,
        includeDict: true, dictGrade: '6_7', dictUnit: 'ALL', dictLimit: 4,
        onlyVerified: true, excludePrinted: false, excludeTag: '',
        codeCount: 1, columns: 2, includeKey: true, includeTeacher: false, autoMarkPrinted: false
      }
    },
    {
      id: 'preset_15m',
      name: 'Kiem Tra Nhanh 15 Phut (Chua tung in · 6 Bien bao + 3 Tu dien)',
      builtin: true,
      cfg: {
        title: 'KIEM TRA 15 PHUT - BIEN BAO & TRA TU DIEN',
        subtitle: 'Bo de khong trung cau da in truoc do',
        includeSigns: true, signLevel: 'ALL', signLimit: 6,
        includeDict: true, dictGrade: 'ALL', dictUnit: 'ALL', dictLimit: 3,
        onlyVerified: true, excludePrinted: true, excludeTag: '',
        codeCount: 2, columns: 2, includeKey: true, includeTeacher: false, autoMarkPrinted: true
      }
    }
  ];

  function getAllPresets() {
    const cfg = loadLocalCfg();
    const custom = Array.isArray(cfg.exportPresets) ? cfg.exportPresets : [];
    return BUILTIN_PRESETS.concat(custom);
  }

  function saveCustomPreset(name, expState) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Hay nhap ten cho Preset 1-Click.');
    const cfg = loadLocalCfg();
    const custom = Array.isArray(cfg.exportPresets) ? cfg.exportPresets.slice() : [];
    custom.push({
      id: uid('PR'),
      name: cleanName,
      builtin: false,
      cfg: Object.assign({}, expState)
    });
    saveLocalCfg({ exportPresets: custom });
    ObsLogger.logActivity('PRESET_SAVE', 'Da luu Preset xuat de: ' + cleanName);
  }

  function deleteCustomPreset(id) {
    const cfg = loadLocalCfg();
    const custom = (Array.isArray(cfg.exportPresets) ? cfg.exportPresets : []).filter((p) => p.id !== id);
    saveLocalCfg({ exportPresets: custom });
  }

  function hasTag(printedTagsStr, targetTag) {
    const t = String(targetTag || '').trim().toLowerCase();
    if (!t) return false;
    return String(printedTagsStr || '').split(',').map((s) => s.trim().toLowerCase()).includes(t);
  }

  function selectItems(data, st) {
    const aMap = {};
    (data.signAssets || []).forEach((a) => { aMap[a.Asset_ID] = a; });
    const eMap = {};
    (data.dictEntries || []).forEach((e) => { eMap[e.Entry_ID] = e; });

    let signs = st.includeSigns ? (data.signQuestions || []).filter((q) => {
      if (st.onlyVerified && q.Verify_State !== 'VERIFIED') return false;
      if (st.excludePrinted && String(q.Printed_Tags || '').trim()) return false;
      if (st.excludeTag && hasTag(q.Printed_Tags, st.excludeTag)) return false;
      if (st.signLevel === '1_2' && !['1', '2'].includes(String(q.Level_Tier))) return false;
      else if (st.signLevel === '2_3' && !['2', '3'].includes(String(q.Level_Tier))) return false;
      else if (['1', '2', '3'].includes(st.signLevel) && String(q.Level_Tier) !== st.signLevel) return false;
      return true;
    }).map((q) => ({ q, asset: aMap[q.Asset_ID] || null })) : [];

    let dicts = st.includeDict ? (data.dictQuestions || []).filter((q) => {
      if (st.onlyVerified && q.Verify_State !== 'VERIFIED') return false;
      if (st.excludePrinted && String(q.Printed_Tags || '').trim()) return false;
      if (st.excludeTag && hasTag(q.Printed_Tags, st.excludeTag)) return false;
      if (st.dictGrade === '6_7' && !['6', '7'].includes(String(q.Grade))) return false;
      else if (st.dictGrade === '8_9' && !['8', '9'].includes(String(q.Grade))) return false;
      else if (['6', '7', '8', '9'].includes(st.dictGrade) && String(q.Grade) !== st.dictGrade) return false;
      if (st.dictUnit && st.dictUnit !== 'ALL' && String(q.Unit) !== String(st.dictUnit)) return false;
      return true;
    }).map((q) => ({ q, entry: eMap[q.Entry_ID] || null })) : [];

    const sLim = Number(st.signLimit || 0);
    const dLim = Number(st.dictLimit || 0);
    if (sLim > 0 && signs.length > sLim) signs = signs.slice(0, sLim);
    if (dLim > 0 && dicts.length > dLim) dicts = dicts.slice(0, dLim);

    return { signs, dicts };
  }

  function shuffleArr(arr) {
    const cp = arr.slice();
    for (let i = cp.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = cp[i]; cp[i] = cp[j]; cp[j] = tmp;
    }
    return cp;
  }

  function isOptionShuffleLocked(q) {
    try {
      const m = JSON.parse(q.Meta_Json || '{}');
      if (m.lock_shuffle) return true;
    } catch (err) { ObsLogger.logError('SHUFFLE_META', err); }
    const joined = [q.Opt_A, q.Opt_B, q.Opt_C, q.Opt_D].join(' ');
    return LOCK_OPT_RE.test(joined);
  }

  function shuffleSignOptions(item) {
    const q = item.q;
    if (isOptionShuffleLocked(q)) {
      return { q: Object.assign({}, q), asset: item.asset, locked: true };
    }
    const keys = ['A', 'B', 'C', 'D'];
    const pairs = keys.map((k) => ({ origKey: k, text: q['Opt_' + k] || '', isCorrect: q.Answer === k }));
    const mixed = shuffleArr(pairs);
    const newQ = Object.assign({}, q);
    let newAns = 'A';
    keys.forEach((k, idx) => {
      newQ['Opt_' + k] = mixed[idx].text;
      if (mixed[idx].isCorrect) newAns = k;
    });
    newQ.Answer = newAns;
    return { q: newQ, asset: item.asset, locked: false };
  }

  function buildExamVariants(selected, codeCount) {
    const totalCodes = Math.max(1, Math.min(4, Number(codeCount || 1)));
    const variants = [];
    for (let c = 0; c < totalCodes; c++) {
      const code = String(101 + c);
      if (c === 0) {
        variants.push({
          code,
          signs: selected.signs.map((it) => ({ q: Object.assign({}, it.q), asset: it.asset })),
          dicts: selected.dicts.map((it) => ({ q: Object.assign({}, it.q), entry: it.entry }))
        });
      } else {
        variants.push({
          code,
          signs: shuffleArr(selected.signs).map(shuffleSignOptions),
          dicts: shuffleArr(selected.dicts).map((it) => ({ q: Object.assign({}, it.q), entry: it.entry }))
        });
      }
    }
    return variants;
  }

  return {
    BUILTIN_PRESETS,
    getAllPresets,
    saveCustomPreset,
    deleteCustomPreset,
    selectItems,
    buildExamVariants
  };
})();

window.ExamShuffler = ExamShuffler;
