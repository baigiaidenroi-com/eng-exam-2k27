/**
 * 10h_weekly_engine.js - Động cơ Lộ Trình 36 Tuần Liên Tục (0 Tuần Review) & Xoắn Ốc 4 Tầng (v5.0)
 * - Phủ 100.0% toàn bộ 485 Biển báo (285 QCVN + 200 Nhóm 6 PUB) trong 36 tuần liên tục (13–14 biển/tuần),
 *   KHÔNG trùng lặp giữa các tuần trong cùng 1 năm học.
 * - Phủ 100.0% toàn bộ 120 Từ điển Oxford của mỗi khối (12 Unit x 3 tuần: A=3 M1, B=4 M2, C=3 M3).
 * - Xoắn Ốc 4 Tầng: Mỗi khối học trọn 485 biển với thứ tự hoán vị riêng (song ánh trên 36 tuần)
 *   và dạng bài Phần B nâng cấp theo từng khối lớp để KHÔNG nhàm, KHÔNG khoanh vẹt!
 */

const WeeklyEngine = (function () {
  const TIERS = {
    6: {
      tier: 1, mode: 'MATCH_EN',
      shortName: 'Tầng 1 · Nhận diện Nghĩa gốc',
      desc: '9 câu Trắc nghiệm A/B/C/D + Nối Hình với Nghĩa Tiếng Anh gốc (làm quen trực quan).'
    },
    7: {
      tier: 2, mode: 'MATCH_SYN',
      shortName: 'Tầng 2 · Phản xạ Từ Đồng Nghĩa',
      desc: '9 câu Trắc nghiệm đảo vị trí + Nối Hình với Cụm Từ Đồng Nghĩa (Synonyms).'
    },
    8: {
      tier: 3, mode: 'REVERSE_IMG',
      shortName: 'Tầng 3 · Tư Duy Ngược (Tình huống → Hình)',
      desc: '9 câu Trắc nghiệm đảo vị trí + Đọc Tình Huống thực tế chọn đúng Hình biển báo [A–E].'
    },
    9: {
      tier: 4, mode: 'RECALL_FILL',
      shortName: 'Tầng 4 · Tự Điền Từ Khóa (Thực chiến Thi 10)',
      desc: '9 câu Trắc nghiệm đảo vị trí + Nhìn Hình tự viết Cụm Từ Khóa Tiếng Anh (gợi ý chữ cái đầu).'
    }
  };

  // Bijective weekly mappings on {0..35}: gcd(k, 36) = 1 -> guarantees 100% 485/485 signs per grade!
  const GRADE_WEEK_PERM = {
    6: (w) => w,
    7: (w) => (w * 5 + 7) % 36,
    8: (w) => (w * 11 + 13) % 36,
    9: (w) => (w * 17 + 23) % 36
  };

  // Deterministic PRNG (Mulberry32) so every grade+week always produces identical Student/Teacher/Zalo keys!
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
    if (s.length < 4 && Array.isArray(sign.syn) && sign.syn.length) {
      s = String(sign.syn[0]).toUpperCase().trim();
    }
    const words = s.split(/\s+/).filter(Boolean);
    const trimmed = words.length > 4 && s.length > 28 ? words.slice(0, 4) : words.slice(0, 5);
    return trimmed.join(' ');
  }

  function makeFirstLetterCue(phrase) {
    return String(phrase || '').split(/\s+/).filter(Boolean).map((w) => {
      const clean = w.replace(/[^A-Z0-9-]/gi, '');
      if (clean.length <= 1) return clean;
      return clean[0] + '_'.repeat(clean.length - 1);
    }).join('  ');
  }

  // Exact 36-bucket partition of all 485 signs: 17 weeks x 14 + 19 weeks x 13 = 485/485 (5-6 PUB/week, 7-8 QCVN/week)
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
          const curLen = buckets[w].length;
          const bestLen = buckets[best].length;
          if (curLen < bestLen) { best = w; continue; }
          if (curLen === bestLen) {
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
        const curLen = buckets[w].length;
        const bestLen = buckets[best].length;
        if (curLen < bestLen) { best = w; continue; }
        if (curLen === bestLen) {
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

  // 18 continuous weeks per semester (6 Units x 3 weeks: A=3 L1, B=4 L2, C=3 L3) — ZERO Review weeks!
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
    if (part === 'A') return unitArr.slice(0, 3);  // 3 Level-1 entries
    if (part === 'B') return unitArr.slice(3, 7);  // 4 Level-2 entries
    return unitArr.slice(7, 10);                   // 3 Level-3 entries
  }

  function buildPartBChallenge(rawPartB, tierInfo, seed) {
    const letters = ['A', 'B', 'C', 'D', 'E'];
    const n = rawPartB.length;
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
          ? `PHẦN B (Câu 10–${9 + n}): NỐI HÌNH BIỂN BÁO VỚI NGHĨA TIẾNG ANH GỐC (A–${letters[n - 1]})`
          : `PHẦN B (Câu 10–${9 + n}): NỐI HÌNH BIỂN BÁO VỚI CỤM TỪ ĐỒNG NGHĨA — SYNONYMS (A–${letters[n - 1]})`,
        signs: rawPartB,
        bank,
        answers: rawPartB.map((s, idx) => ({
          qNum: 10 + idx, sign: s, answerLetter: keyBySignIdx[idx], answerText: items[idx].cue
        }))
      };
    }

    if (mode === 'REVERSE_IMG') {
      // Images are labelled [A]..[E]; Situations are shuffled so students read Situation -> pick Image Letter!
      const bank = rawPartB.map((s, idx) => ({ letter: letters[idx], sign: s }));
      const sitOrder = seededShuffle(rawPartB.map((_, i) => i), seed + 99);
      const answers = sitOrder.map((origIdx, pos) => {
        const s = rawPartB[origIdx];
        const okIdx = ['A', 'B', 'C', 'D'].indexOf(s.ans);
        const sitText = okIdx >= 0 ? (s.opts[okIdx] || s.en) : s.en;
        return {
          qNum: 10 + pos, sign: s, answerLetter: letters[origIdx],
          situation: sitText, answerText: `Hình [${letters[origIdx]}] (${s.code})`
        };
      });
      return {
        mode,
        title: `PHẦN B (Câu 10–${9 + n}): TƯ DUY NGƯỢC — ĐỌC TÌNH HUỐNG & CHỌN ĐÚNG HÌNH BIỂN BÁO [A–${letters[n - 1]}]`,
        signs: rawPartB,
        bank,
        answers
      };
    }

    // RECALL_FILL (Grade 9 — Active Recall Keyword Completion)
    const answers = rawPartB.map((s, idx) => {
      const phrase = extractPrimaryPhrase(s);
      const wc = phrase.split(/\s+/).filter(Boolean).length;
      return {
        qNum: 10 + idx, sign: s, phrase, wordCount: wc,
        cue: makeFirstLetterCue(phrase), answerText: phrase
      };
    });
    return {
      mode: 'RECALL_FILL',
      title: `PHẦN B (Câu 10–${9 + n}): TỰ NHỚ CHỦ ĐỘNG THI 10 — NHÌN HÌNH VIẾT CỤM TỪ KHÓA TIẾNG ANH`,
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

    // Split rawWeekSigns (13 or 14) into Part A (9 MCQ) & Part B (4 or 5 Tier Challenge) with balanced QCVN + PUB!
    const needB = rawWeekSigns.length - 9; // 4 or 5
    const qcvnPool = rawWeekSigns.filter((x) => x.group !== 'PUB');
    const pubPool = rawWeekSigns.filter((x) => x.group === 'PUB');
    const takePubB = Math.min(pubPool.length, needB >= 5 ? 3 : 2);
    const takeQcvnB = Math.min(qcvnPool.length, needB - takePubB);

    const rawPartB = qcvnPool.slice(qcvnPool.length - takeQcvnB).concat(pubPool.slice(pubPool.length - takePubB));
    const bSet = new Set(rawPartB.map((x) => x.code));
    const rawPartA = rawWeekSigns.filter((x) => !bSet.has(x.code));

    const baseSeed = g * 10007 + weekInfo.globalWeekIdx * 97 + 31;
    const partA = rawPartA.map((sg, idx) => (g === 6 ? sg : shuffleSignOptions(sg, baseSeed + idx * 17)));
    const tierInfo = forcePlainMcq
      ? { tier: 0, mode: 'PLAIN_MCQ', shortName: 'Chế độ Trắc nghiệm thường', desc: 'Tất cả biển báo dạng Trắc nghiệm A/B/C/D.' }
      : (TIERS[g] || TIERS[6]);

    const partB = forcePlainMcq
      ? {
        mode: 'PLAIN_MCQ',
        title: `PHẦN B (Câu 10–${9 + rawPartB.length}): TRẮC NGHIỆM MỞ RỘNG`,
        signs: rawPartB.map((sg, idx) => shuffleSignOptions(sg, baseSeed + 500 + idx * 19)),
        bank: [], answers: []
      }
      : buildPartBChallenge(rawPartB, tierInfo, baseSeed + 333);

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

  return { TIERS, buildBalanced36Buckets, buildSemesterPlan, pickWeeklyDictEntries, getWeeklyPacket, extractPrimaryPhrase, makeFirstLetterCue };
})();

window.WeeklyEngine = WeeklyEngine;
