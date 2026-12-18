/**
 * 10h_weekly_engine.js - Lộ Trình 36 Tuần Liên Tục (0 Review) & Xoắn Ốc 4 Tầng (v5.2)
 * - Phân bổ Mặt 1: Phần A (6 Trắc nghiệm 2x3) + Phần B (7–8 Biển 2x4 theo Tầng Lớp 6/7/8/9)
 *   -> Giúp CHỮ ĐỀ HỌC SINH ĐẠT TỐI THIỂU 10pt MỌI TUẦN, hình to tới 2.2cm, ô điền chữ rộng rãi 2 dòng!
 * - Vẫn phủ 100% 485/485 Biển báo (285 QCVN + 200 Nhóm 6) + 120/120 Từ Oxford/khối trong 36 tuần liên tục.
 */

const WeeklyEngine = (function () {
  const TIERS = {
    6: {
      tier: 1, mode: 'MATCH_EN',
      shortName: 'Tầng 1 · Nhận diện Nghĩa gốc',
      desc: '6 câu Trắc nghiệm A/B/C/D + Nối 7–8 Hình với Nghĩa Tiếng Anh gốc (A–H).'
    },
    7: {
      tier: 2, mode: 'MATCH_SYN',
      shortName: 'Tầng 2 · Phản xạ Từ Đồng Nghĩa',
      desc: '6 câu Trắc nghiệm đảo vị trí + Nối 7–8 Hình với Cụm Từ Đồng Nghĩa — Synonyms (A–H).'
    },
    8: {
      tier: 3, mode: 'REVERSE_IMG',
      shortName: 'Tầng 3 · Tư Duy Ngược (Tình huống → Hình)',
      desc: '6 câu Trắc nghiệm đảo vị trí + Đọc 7–8 Tình Huống thực tế chọn đúng Hình biển báo [A–H].'
    },
    9: {
      tier: 4, mode: 'RECALL_FILL',
      shortName: 'Tầng 4 · Tự Điền Từ Khóa (Thực chiến Thi 10)',
      desc: '6 câu Trắc nghiệm đảo vị trí + Nhìn 7–8 Hình tự viết Cụm Từ Khóa Tiếng Anh (gợi ý chữ cái đầu, 2 dòng rộng).'
    }
  };

  const GRADE_WEEK_PERM = {
    6: (w) => w,
    7: (w) => (w * 5 + 7) % 36,
    8: (w) => (w * 11 + 13) % 36,
    9: (w) => (w * 17 + 23) % 36
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, seed) {
    const rng = mulberry32(seed);
    const cp = arr.slice();
    for (let i = cp.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = cp[i]; cp[i] = cp[j]; cp[j] = tmp;
    }
    return cp;
  }

  function shuffleSignOptions(sign, seed) {
    const keys = ['A', 'B', 'C', 'D'];
    const pairs = keys.map((k, idx) => ({ text: (sign.opts && sign.opts[idx]) || '', ok: sign.ans === k }));
    const mixed = seededShuffle(pairs, seed);
    let newAns = 'A';
    const newOpts = mixed.map((p, idx) => {
      if (p.ok) newAns = keys[idx];
      return p.text;
    });
    return Object.assign({}, sign, { opts: newOpts, ans: newAns });
  }

  function extractPrimaryPhrase(sign) {
    let s = String(sign.en || '').toUpperCase();
    s = s.split(/\s*[/—(]\s*/)[0].trim();
    s = s.replace(/^(DANGER|CAUTION|WARNING|NOTICE|PLEASE|FOR)\s*:\s*/i, '').trim();
    const words = s.split(/\s+/).filter(Boolean);
    if ((s.length < 4 || words.length > 4) && Array.isArray(sign.syn) && sign.syn.length) {
      const cleanSyn = sign.syn.find((x) => {
        const w = String(x || '').trim().split(/\s+/).filter(Boolean);
        return w.length >= 2 && w.length <= 4 && String(x).length <= 28;
      });
      if (cleanSyn) return String(cleanSyn).toUpperCase().trim();
    }
    return words.slice(0, 4).join(' ');
  }

  // Split first-letter cues into 1 or 2 crisp balanced lines so handwriting NEVER collides!
  function buildCueLines(phrase) {
    const tokens = String(phrase || '').split(/\s+/).filter(Boolean).map((w) => {
      const clean = w.replace(/[^A-Z0-9-]/gi, '');
      if (clean.length <= 1) return clean;
      const blanks = '_'.repeat(Math.min(8, Math.max(3, clean.length - 1)));
      return clean[0] + blanks;
    });
    if (tokens.length <= 2) return [tokens.join('   ')];
    const mid = Math.ceil(tokens.length / 2);
    return [tokens.slice(0, mid).join('   '), tokens.slice(mid).join('   ')];
  }

  function buildBalanced36Buckets(signCacheByGroup) {
    const pubBySub = {};
    (signCacheByGroup.PUB || []).forEach((s) => {
      const sk = s.sub || 'other';
      if (!pubBySub[sk]) pubBySub[sk] = [];
      pubBySub[sk].push(s);
    });
    const subKeys = Object.keys(pubBySub).sort();
    const pubStream = [];
    for (let i = 0; i < 25; i++) {
      subKeys.forEach((sk) => {
        if (i < pubBySub[sk].length) pubStream.push(pubBySub[sk][i]);
      });
    }

    const buckets = Array.from({ length: 36 }, () => []);
    ['W', 'P', 'I', 'R', 'S'].forEach((gid) => {
      const ordered = (signCacheByGroup[gid] || []).slice().sort((a, b) => (b.freq - a.freq) || a.code.localeCompare(b.code));
      ordered.forEach((s) => {
        let best = 0;
        for (let w = 1; w < 36; w++) {
          if (buckets[w].length < buckets[best].length) { best = w; continue; }
          if (buckets[w].length === buckets[best].length) {
            const cG = buckets[w].filter((x) => x.group === gid).length;
            const bG = buckets[best].filter((x) => x.group === gid).length;
            if (cG < bG) best = w;
          }
        }
        buckets[best].push(s);
      });
    });

    pubStream.forEach((s) => {
      let best = 0;
      for (let w = 1; w < 36; w++) {
        if (buckets[w].length < buckets[best].length) { best = w; continue; }
        if (buckets[w].length === buckets[best].length) {
          const cP = buckets[w].filter((x) => x.group === 'PUB').length;
          const bP = buckets[best].filter((x) => x.group === 'PUB').length;
          if (cP < bP) best = w;
        }
      }
      buckets[best].push(s);
    });

    const gOrd = { P: 0, W: 1, R: 2, I: 3, S: 4, PUB: 5 };
    buckets.forEach((b) => b.sort((a, x) => (gOrd[a.group] - gOrd[x.group]) || a.code.localeCompare(x.code)));
    return buckets;
  }

  function buildSemesterPlan(sem) {
    const startUnit = sem === 2 ? 7 : 1;
    const plan = [];
    for (let u = 0; u < 6; u++) {
      const unitNum = startUnit + u;
      const baseW = u * 3;
      const globalBase = (sem === 2 ? 18 : 0) + baseW;
      plan.push({
        weekInSem: baseW + 1, globalWeekIdx: globalBase,
        sem, unit: unitNum, part: 'A', levelFocus: 1, dictCount: 3,
        partLabel: 'Phần A · Mức 1 Làm quen (3 từ = 6 câu)'
      });
      plan.push({
        weekInSem: baseW + 2, globalWeekIdx: globalBase + 1,
        sem, unit: unitNum, part: 'B', levelFocus: 2, dictCount: 4,
        partLabel: 'Phần B · Mức 2 Vận dụng (4 từ = 8 câu)'
      });
      plan.push({
        weekInSem: baseW + 3, globalWeekIdx: globalBase + 2,
        sem, unit: unitNum, part: 'C', levelFocus: 3, dictCount: 3,
        partLabel: 'Phần C · Mức 3 Nâng cao (3 từ = 6 câu)'
      });
    }
    return plan;
  }

  function pickWeeklyDictEntries(gradeEntries, unit, part) {
    const unitArr = (gradeEntries || [])
      .filter((e) => Number(e.unit) === Number(unit))
      .sort((a, b) => (a.level - b.level) || a.id.localeCompare(b.id));
    if (part === 'A') return unitArr.slice(0, 3);
    if (part === 'B') return unitArr.slice(3, 7);
    return unitArr.slice(7, 10);
  }

  function buildPartBChallenge(rawPartB, tierInfo, seed, startNum) {
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const n = rawPartB.length;
    const endNum = startNum + n - 1;
    const mode = tierInfo.mode;

    if (mode === 'MATCH_EN' || mode === 'MATCH_SYN') {
      const usedCue = new Set();
      const items = rawPartB.map((s) => {
        let cue = extractPrimaryPhrase(s);
        if (mode === 'MATCH_SYN' && Array.isArray(s.syn) && s.syn.length) {
          const pick = s.syn.find((x) => !usedCue.has(String(x).toLowerCase())) || s.syn[0];
          cue = String(pick);
        }
        usedCue.add(cue.toLowerCase());
        return { sign: s, cue };
      });
      const shuffledIdx = seededShuffle(items.map((_, i) => i), seed + 77);
      const bank = shuffledIdx.map((origIdx, pos) => ({ letter: letters[pos], text: items[origIdx].cue, origIdx }));
      const keyBySignIdx = {};
      bank.forEach((b) => { keyBySignIdx[b.origIdx] = b.letter; });
      return {
        mode,
        title: mode === 'MATCH_EN'
          ? `PHẦN B (Câu ${startNum}–${endNum}): NỐI HÌNH BIỂN BÁO VỚI NGHĨA TIẾNG ANH GỐC (A–${letters[n - 1]})`
          : `PHẦN B (Câu ${startNum}–${endNum}): NỐI HÌNH BIỂN BÁO VỚI CỤM TỪ ĐỒNG NGHĨA — SYNONYMS (A–${letters[n - 1]})`,
        signs: rawPartB,
        bank,
        answers: rawPartB.map((s, idx) => ({
          qNum: startNum + idx, sign: s, answerLetter: keyBySignIdx[idx], answerText: items[idx].cue
        }))
      };
    }

    if (mode === 'REVERSE_IMG') {
      const bank = rawPartB.map((s, idx) => ({ letter: letters[idx], sign: s }));
      const sitOrder = seededShuffle(rawPartB.map((_, i) => i), seed + 99);
      const answers = sitOrder.map((origIdx, pos) => {
        const s = rawPartB[origIdx];
        const okIdx = ['A', 'B', 'C', 'D'].indexOf(s.ans);
        const sitText = okIdx >= 0 ? (s.opts[okIdx] || s.en) : s.en;
        return {
          qNum: startNum + pos, sign: s, answerLetter: letters[origIdx],
          situation: sitText, answerText: `Hình [${letters[origIdx]}] (${s.code})`
        };
      });
      return {
        mode,
        title: `PHẦN B (Câu ${startNum}–${endNum}): TƯ DUY NGƯỢC — ĐỌC TÌNH HUỐNG & CHỌN HÌNH [A–${letters[n - 1]}]`,
        signs: rawPartB,
        bank,
        answers
      };
    }

    // RECALL_FILL (Grade 9)
    const answers = rawPartB.map((s, idx) => {
      const phrase = extractPrimaryPhrase(s);
      const wc = phrase.split(/\s+/).filter(Boolean).length;
      const cueLines = buildCueLines(phrase);
      return {
        qNum: startNum + idx, sign: s, phrase, wordCount: wc,
        cueLines, cue: cueLines.join('  '), answerText: phrase
      };
    });
    return {
      mode: 'RECALL_FILL',
      title: `PHẦN B (Câu ${startNum}–${endNum}): TỰ NHỚ CHỦ ĐỘNG THI 10 — ĐIỀN CỤM TỪ KHÓA VÀO CHỖ TRỐNG`,
      signs: rawPartB,
      bank: [],
      answers
    };
  }

  function getWeeklyPacket(grade, sem, weekInSem, signCacheByGroup, dictEntries, forcePlainMcq) {
    const g = Number(grade) || 9;
    const s = Number(sem) === 1 ? 1 : 2;
    const plan = buildSemesterPlan(s);
    const weekInfo = plan.find((p) => p.weekInSem === Number(weekInSem)) || plan[0];
    const buckets = buildBalanced36Buckets(signCacheByGroup);
    const mappedIdx = (GRADE_WEEK_PERM[g] || GRADE_WEEK_PERM[6])(weekInfo.globalWeekIdx);
    const rawWeekSigns = (buckets[mappedIdx] || []).slice();

    // Split into Part A (6 MCQ: 4 QCVN + 2 PUB) & Part B (7-8 Tier Challenge: 3-4 QCVN + 3-4 PUB)
    const qcvnPool = rawWeekSigns.filter((x) => x.group !== 'PUB');
    const pubPool = rawWeekSigns.filter((x) => x.group === 'PUB');
    const rawPartA = qcvnPool.slice(0, 4).concat(pubPool.slice(0, 2));
    const aSet = new Set(rawPartA.map((x) => x.code));
    const rawPartB = rawWeekSigns.filter((x) => !aSet.has(x.code));

    const baseSeed = g * 10007 + weekInfo.globalWeekIdx * 97 + 31;
    const partA = rawPartA.map((sg, idx) => (g === 6 ? sg : shuffleSignOptions(sg, baseSeed + idx * 17)));
    const tierInfo = forcePlainMcq
      ? { tier: 0, mode: 'PLAIN_MCQ', shortName: 'Chế độ Trắc nghiệm thường', desc: 'Tất cả biển báo dạng Trắc nghiệm A/B/C/D.' }
      : (TIERS[g] || TIERS[6]);

    const startB = partA.length + 1; // 7
    const partB = forcePlainMcq
      ? {
        mode: 'PLAIN_MCQ',
        title: `PHẦN B (Câu ${startB}–${partA.length + rawPartB.length}): TRẮC NGHIỆM MỞ RỘNG`,
        signs: rawPartB.map((sg, idx) => shuffleSignOptions(sg, baseSeed + 500 + idx * 19)),
        bank: [], answers: []
      }
      : buildPartBChallenge(rawPartB, tierInfo, baseSeed + 333, startB);

    const dicts = pickWeeklyDictEntries(dictEntries, weekInfo.unit, weekInfo.part);
    return {
      grade: g,
      weekInfo,
      tierInfo,
      partA,
      partB,
      allSigns: partA.concat(partB.signs || rawPartB),
      dicts
    };
  }

  return { TIERS, buildBalanced36Buckets, buildSemesterPlan, pickWeeklyDictEntries, getWeeklyPacket, extractPrimaryPhrase, buildCueLines };
})();

window.WeeklyEngine = WeeklyEngine;
