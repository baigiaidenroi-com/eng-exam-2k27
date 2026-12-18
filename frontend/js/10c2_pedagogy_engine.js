/**
 * 10c2_pedagogy_engine.js - Động Cơ Phân Tích Từ Điển Chuẩn Word-Form & Ngắt Cụm Dịch Tự Nhiên (v5.4)
 * - ① Nhìn thấy & Dự đoán: Nêu rõ CÔNG THỨC Word-Form / Ngữ pháp cụ thể (từ loại, số ít/nhiều, chia thì hay KHÔNG chia thì) + manh mối ngữ cảnh.
 * - ② Loại bỏ: Phân biệt chính xác KHÁC TỪ LOẠI vs CÙNG TỪ LOẠI NHƯNG SAI NGỮ CẢNH + DỊCH TỪNG CỤM BỊ LOẠI để chứng minh!
 * - ③ Chốt đáp án: Ngắn gọn, sắc bén, nêu rõ lý do khớp ngữ cảnh & công thức.
 * - ④ Dịch: Ngắt cụm tự nhiên (không tách rời Sở hữu / Trợ động từ) & dịch chuẩn xác 100%.
 */

const PedagogyEngine = (function () {
  let glossData = null;

  const VERB_HEADS = new Set([
    'wear', 'do', 'does', 'did', 'done', 'make', 'made', 'give', 'gives', 'gave', 'take', 'takes', 'took',
    'use', 'carry', 'share', 'shared', 'join', 'sweep', 'paint', 'painted', 'rent', 'ask', 'turn', 'cross',
    'climb', 'climbed', 'celebrate', 'celebrated', 'decorate', 'decorated', 'visit', 'break', 'broke',
    'change', 'keep', 'stay', 'compete', 'competed', 'score', 'scored', 'win', 'won', 'start', 'send',
    'protect', 'pick', 'recycle', 'save', 'repair', 'guard', 'lift', 'lose', 'play', 'iron', 'collect',
    'go', 'went', 'avoid', 'affect', 'affects', 'prevent', 'volunteer', 'donate', 'tutor', 'provide', 'provides',
    'perform', 'performed', 'compose', 'composed', 'originate', 'originated', 'prefer', 'prefers', 'follow',
    'wash', 'roast', 'pass', 'passed', 'obey', 'star', 'starred', 'attend', 'watch', 'carve', 'highlight',
    'produce', 'burn', 'switch', 'pedal', 'appear', 'appears', 'build', 'fold', 'message', 'knit', 'knitted',
    'herd', 'plough', 'surround', 'surrounded', 'upload', 'uploaded', 'browse', 'concentrate', 'weave',
    'raise', 'raising', 'worship', 'chase', 'admire', 'maintain', 'greet', 'bow', 'interact', 'serve', 'served',
    'endanger', 'release', 'released', 'absorb', 'bargain', 'display', 'refund', 'guarantee', 'rescue',
    'translate', 'discover', 'discovered', 'develop', 'launch', 'trace', 'preserve', 'function', 'commute',
    'delay', 'accomplish', 'promote', 'observe', 'recognize', 'recognized', 'explore', 'pursue', 'memorise',
    'replace', 'replaced', 'promise', 'promised', 'hesitate', 'estimate', 'borrow', 'propose', 'proposed',
    'establish', 'established', 'recommend', 'recommended', 'reserve', 'demand', 'demands', 'get', 'got',
    'have', 'has', 'had', 'be', 'feel', 'flood', 'flooded', 'cause', 'caused', 'conduct', 'set', 'put',
    'litter', 'overlook', 'feature', 'features', 'fasten', 'pack', 'live', 'drive', 'ride', 'walk', 'run'
  ]);

  const PREP_HEADS = new Set([
    'in', 'on', 'at', 'with', 'without', 'by', 'for', 'from', 'to', 'under', 'across', 'into', 'during', 'of', 'through', 'over', 'about'
  ]);

  const ADJ_HEADS = new Set([
    'confident', 'patient', 'kind', 'crowded', 'popular', 'unusual', 'proud', 'available', 'crazy', 'keen',
    'hospitable', 'bustling', 'optimistic', 'dependent', 'financially', 'fluent', 'vital', 'shy', 'cross',
    'friendly', 'careful', 'messy', 'smart', 'light', 'square', 'very', 'more', 'most', 'widely', 'highly', 'deeply'
  ]);

  async function ensureGlossLoaded() {
    if (glossData) return glossData;
    try {
      const r = await fetch('./data/gloss_vi.json?v=' + APP_CONFIG.VERSION);
      if (r.ok) glossData = await r.json();
    } catch (err) {
      ObsLogger.logError('GLOSS_LOAD', err);
    }
    if (!glossData) glossData = { p: {}, w: {} };
    return glossData;
  }

  function normW(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\s'-]/g, '').trim();
  }

  function classifyPhrasePos(phrase) {
    const words = normW(phrase).split(/\s+/).filter(Boolean);
    if (!words.length) return 'NP';
    const w0 = words[0];
    const wLast = words[words.length - 1];
    if (PREP_HEADS.has(w0)) return 'PP';
    if (w0 === 'not' && words.length === 2 && /(ed|en)$/.test(wLast)) return 'AP';
    if (ADJ_HEADS.has(w0) && (words.length <= 2 || PREP_HEADS.has(wLast))) return 'AP';
    if (VERB_HEADS.has(w0)) return 'VP';
    if (words.length === 2 && PREP_HEADS.has(wLast) && !/(tion|ment|ty|ity|ness|ce|er|or|ism|ship)$/.test(w0)) {
      return /(ed|en)$/.test(w0) ? 'AP' : 'VP';
    }
    return 'NP';
  }

  function posLabelVi(code) {
    if (code === 'VP') return 'Cụm Động từ';
    if (code === 'PP') return 'Cụm Giới từ';
    if (code === 'AP') return 'Cụm Tính từ / Bị động';
    return 'Cụm Danh từ';
  }

  function lookupWord(tok) {
    if (!glossData || !glossData.w) return '';
    const W = glossData.w;
    const lw = String(tok || '').toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
    if (!lw) return '';
    if (W[lw]) return W[lw];
    if (lw.endsWith("'s") && W[lw.slice(0, -2)]) return 'của ' + W[lw.slice(0, -2)];
    const sufs = ['ies', 'es', 's', 'ied', 'ed', 'ing', 'ly', 'er', 'est'];
    for (let i = 0; i < sufs.length; i++) {
      const sf = sufs[i];
      if (lw.endsWith(sf) && lw.length > sf.length + 1) {
        const st = lw.slice(0, -sf.length);
        const cands = [st, st + 'e'];
        if (sf === 'ies' || sf === 'ied') cands.push(st + 'y');
        if (st.length >= 2 && st[st.length - 1] === st[st.length - 2]) cands.push(st.slice(0, -1));
        for (let j = 0; j < cands.length; j++) {
          if (W[cands[j]]) return W[cands[j]];
        }
      }
    }
    if (/^\d/.test(lw)) return lw;
    return '';
  }

  function glossShortChunk(chunkText) {
    const raw = String(chunkText || '').trim();
    if (!raw) return '';
    const P = (glossData && glossData.p) || {};
    const low = raw.toLowerCase().replace(/[.,;:!?]+$/g, '').trim();
    if (P[low]) return P[low];

    const out = [];
    const tokens = raw.replace(/[.,;:!?]+/g, '').split(/\s+/).filter(Boolean);
    let i = 0;
    while (i < tokens.length) {
      let matched = false;
      for (let span = Math.min(4, tokens.length - i); span >= 2; span--) {
        const cand = tokens.slice(i, i + span).join(' ').toLowerCase();
        if (P[cand]) {
          out.push(P[cand]);
          i += span;
          matched = true;
          break;
        }
      }
      if (!matched) {
        const w = tokens[i];
        const lw = w.toLowerCase();
        const nextW = (tokens[i + 1] || '').toLowerCase();
        if (lw === 'a' || lw === 'an') {
          if (i === 0 && tokens.length <= 2) out.push('một');
        } else if (lw === 'the') {
          // omit literal article for natural Vietnamese flow
        } else if ((lw === 'has' || lw === 'have') && nextW && (/(ed|en|ly)$/.test(nextW) || nextW === 'become' || nextW === 'been' || nextW === 'always' || nextW === 'had' || nextW === 'made' || nextW === 'done' || nextW === 'built' || nextW === 'found')) {
          out.push('đã');
        } else {
          const vi = lookupWord(w);
          if (vi) out.push(vi);
          else if (/^[A-Z]/.test(w)) out.push(w);
        }
        i++;
      }
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }

  function glossChunkSentence(sentence, targetPhrase, targetVi) {
    const src = String(sentence || '').trim();
    if (!src) return '';

    const BREAK_BEFORE = new Set([
      'because', 'when', 'while', 'before', 'after', 'until', 'unless', 'although', 'though',
      'if', 'so', 'but', 'and', 'or', 'where', 'which', 'who', 'that', 'to', 'in', 'on', 'at',
      'for', 'from', 'with', 'without', 'by', 'during', 'across', 'along', 'into', 'through', 'instead'
    ]);

    const splitIntoChunks = (seg) => {
      const clean = String(seg || '').trim();
      if (!clean) return [];
      const clauses = clean.split(/(?<=[,;:])\s+/);
      const result = [];
      clauses.forEach((cl) => {
        const words = cl.split(/\s+/).filter(Boolean);
        let cur = [];
        words.forEach((w, idx) => {
          const lw = w.toLowerCase().replace(/[^a-z]/g, '');
          const isAuxNext = cur.length > 0 && /^(has|have|had|is|are|was|were|will|must|can|should)$/.test(cur[cur.length - 1].toLowerCase());
          if (cur.length >= 2 && BREAK_BEFORE.has(lw) && !isAuxNext && idx < words.length - 1) {
            result.push(cur.join(' '));
            cur = [w];
          } else {
            cur.push(w);
            if (cur.length >= 5 && !/^(a|an|the|my|our|his|her|their|your|has|have|very|quickly|finally)$/i.test(lw) && idx < words.length - 1) {
              result.push(cur.join(' '));
              cur = [];
            }
          }
        });
        if (cur.length) result.push(cur.join(' '));
      });
      return result;
    };

    const pieces = [];
    if (targetPhrase && src.toLowerCase().includes(targetPhrase.toLowerCase())) {
      const pos = src.toLowerCase().indexOf(targetPhrase.toLowerCase());
      let left = src.slice(0, pos).trim();
      let mid = src.slice(pos, pos + targetPhrase.length);
      const right = src.slice(pos + targetPhrase.length).trim();

      // Keep trailing possessive/article glued cleanly with targetPhrase instead of orphan "at our" -> "(tại của chúng tôi)"!
      let prefixDet = '';
      const detM = left.match(/(?:^|\s)(my|our|his|her|their|your)$/i);
      if (detM) {
        prefixDet = detM[1];
        left = left.slice(0, left.length - prefixDet.length).trim();
      }
      splitIntoChunks(left).forEach((ch) => pieces.push({ en: ch, isAns: false }));
      const baseVi = targetVi || glossShortChunk(mid);
      const detVi = prefixDet ? lookupWord(prefixDet) : '';
      const fullMidVi = detVi && baseVi && !baseVi.includes(detVi) ? `${baseVi} ${detVi}` : baseVi;
      pieces.push({ en: (prefixDet ? prefixDet + ' ' : '') + `【${mid}】`, isAns: true, viOverride: fullMidVi });
      splitIntoChunks(right).forEach((ch) => { if (/[a-zA-Z0-9]/.test(ch)) pieces.push({ en: ch, isAns: false }); });
    } else {
      splitIntoChunks(src).forEach((ch) => { if (/[a-zA-Z0-9]/.test(ch)) pieces.push({ en: ch, isAns: false }); });
    }

    return pieces.map((pc) => {
      const vi = pc.viOverride || glossShortChunk(pc.en);
      return vi ? `${pc.en} (${vi})` : pc.en;
    }).join('  /  ');
  }

  function extractViFromNote(noteStr) {
    const ms = String(noteStr || '').match(/\(([^()]{3,48})\)/g) || [];
    for (let i = ms.length - 1; i >= 0; i--) {
      const cl = ms[i].slice(1, -1).trim();
      if (!/^(last|yesterday|in \d|after|before|1|2|3|nghĩa|đổi|chia|cụm|tính|động|danh|bị|số|mốc|thì)/i.test(cl)) {
        return cl;
      }
    }
    return '';
  }

  function extractContextAnchor(before, after) {
    // Pick the most informative surrounding phrase (3-6 words) that proves WHY this meaning fits!
    const aClean = after.replace(/^[.,;:!?\s]+|[.,;:!?\s]+$/g, '');
    const bClean = before.replace(/^[.,;:!?\s]+|[.,;:!?\s]+$/g, '');
    const aWords = aClean.split(/\s+/).filter(Boolean);
    const bWords = bClean.split(/\s+/).filter(Boolean);
    if (aWords.length >= 2 && aWords.length <= 7) return aClean;
    if (bWords.length >= 3) {
      const lead = bWords.slice(0, Math.min(6, bWords.length)).join(' ');
      return lead;
    }
    return aClean || bClean;
  }

  // === DICTIONARY 4-STEP MASTER PEDAGOGY ===
  function analyzeDictPedagogy(entry, qObj, hideKey) {
    const sent = String(qObj.s || '');
    const ans = String(qObj.a || '').trim();
    const wc = ans.split(/\s+/).filter(Boolean).length;
    const ansPos = classifyPhrasePos(ans);
    const parts = sent.split('___');
    const before = (parts[0] || '').trim();
    const after = (parts[1] || '').trim();
    const bToks = before ? before.split(/\s+/) : [];
    const aToks = after ? after.split(/\s+/) : [];
    const last1 = bToks.length ? bToks[bToks.length - 1].replace(/[^a-zA-Z0-9'-]/g, '') : '';
    const last2 = bToks.length >= 2 ? bToks[bToks.length - 2].replace(/[^a-zA-Z0-9'-]/g, '') : '';
    const prev2 = bToks.slice(-2).join(' ').replace(/^[^a-zA-Z0-9']+/, '');
    const next1 = aToks.length ? aToks[0].replace(/[^a-zA-Z0-9'-]/g, '') : '';

    // Collect all bold collocations & classify their real POS
    const ansLow = normW(ans);
    const ansWords = ansLow.split(/\s+/).filter(Boolean);
    let bestSenseIdx = 0;
    let bestBold = '';
    let exactMatch = false;
    let bestScore = -1;
    const allBolds = [];

    (entry.senses || []).forEach((sn, si) => {
      (sn.ex || []).forEach((exObj) => {
        const ms = String(exObj.t || '').match(/\*\*([^*]+)\*\*/g) || [];
        ms.forEach((raw) => {
          const cleanB = raw.slice(2, -2).trim();
          const bl = normW(cleanB);
          const bPos = classifyPhrasePos(cleanB);
          allBolds.push({ text: cleanB, low: bl, senseIdx: si, pos: bPos, vi: glossShortChunk(cleanB) });
          if (bl === ansLow || (ansLow && bl.includes(ansLow))) {
            exactMatch = true;
            bestSenseIdx = si;
            bestBold = cleanB;
            bestScore = 999;
          } else {
            const bStems = new Set(bl.split(/\s+/).filter((w) => w.length >= 3).map((w) => w.slice(0, 4)));
            let sc = 0;
            ansWords.forEach((w) => { if (w.length >= 3 && bStems.has(w.slice(0, 4))) sc++; });
            if (sc > bestScore) { bestScore = sc; bestSenseIdx = si; bestBold = cleanB; }
          }
        });
      });
    });

    // === STEP 1: PRECISE WORD-FORM / GRAMMAR FORMULA ===
    const l1 = last1.toLowerCase();
    const l2 = last2.toLowerCase();
    const sLow = sent.toLowerCase();
    const isPastSent = /(yesterday|last |ago|in 19|in 20|arrived|praised|procrastinated|forgot|decided|closed)/.test(sLow);
    const isPluralAns = ansWords.length > 0 && /s$/.test(ansWords[ansWords.length - 1]) && !/(ss|us|is|news|maths|physics|species)$/.test(ansWords[ansWords.length - 1]);
    const anchorEn = extractContextAnchor(before, after);
    const anchorVi = anchorEn ? glossShortChunk(anchorEn) : '';
    const anchorTxt = anchorEn ? ` Manh mối ngữ cảnh: "${anchorEn}"` + (anchorVi ? ` (${anchorVi})` : '') + '.' : '';

    let formulaDesc = '';
    if (!before) {
      formulaDesc = `Đứng ĐẦU CÂU trước dấu phẩy → Công thức: [Cụm Trạng ngữ / Giới từ mở câu] (${wc} từ, nhớ VIẾT HOA chữ cái đầu, không chia thì).`;
    } else if (ansPos === 'NP') {
      if (/^(a|an)$/.test(l2)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Word Form: [a/an + Tính từ (${last1}) + Cụm Danh từ số ít] (${wc} từ, KHÔNG chia thì).`;
      } else if (/^(a|an)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Word Form: [a/an + Cụm Danh từ số ít] (${wc} từ, KHÔNG chia thì).`;
      } else if (/^(my|our|his|her|their|your)$/.test(l1) || /'s$/.test(last1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Word Form: [Tính từ sở hữu (${last1}) + Cụm Danh từ] (${wc} từ, ${isPluralAns ? 'số nhiều' : 'số ít'}, KHÔNG chia thì).`;
      } else if (/^(my|our|his|her|their|your|the)$/.test(l2)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Word Form: [${last2} + Tính từ/Bổ ngữ (${last1}) + Cụm Danh từ] (${wc} từ, KHÔNG chia thì).`;
      } else if (/^(many|two|three|five|twelve|several|different|all|these|those|other)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [Từ chỉ số nhiều (${last1}) + Cụm Danh từ SỐ NHIỀU (N-s/es)] (${wc} từ, KHÔNG chia thì).`;
      } else if (/^(the)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [the + Cụm Danh từ xác định] (${wc} từ, KHÔNG chia thì).`;
      } else {
        formulaDesc = `Nhìn sau "${prev2}"` + (next1 ? ` & trước "${next1}"` : '') + ` → Cần [Cụm Danh từ${isPluralAns ? ' số nhiều' : ''}] làm tân ngữ/bổ ngữ (${wc} từ, KHÔNG chia thì).`;
      }
    } else if (ansPos === 'VP') {
      if (/^(to|must|should|can|will|would|could|may|might|help|let|don't|never|not)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [${last1} + Động từ nguyên mẫu (V0) + Tân ngữ] (${wc} từ, giữ nguyên mẫu V0).`;
      } else if (/^(avoid|enjoy|prefer|delay|keep|by|for|of|without|about|and)$/.test(l1) && /ing$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [Sau ${last1} + V-ing + Tân ngữ] (${wc} từ, nhớ chia V-ing).`;
      } else if (isPastSent && !exactMatch) {
        formulaDesc = `Thấy chủ ngữ "${prev2}" + mốc QUÁ KHỨ → Công thức: [S + V2/ed (Quá khứ đơn)] (${wc} từ, nhớ đổi động từ sang V2/ed!).`;
      } else if (!exactMatch && /(s|es)$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" (Hiện tại đơn, ngôi 3 số ít) → Công thức: [S (số ít) + V(s/es) + Tân ngữ/Sở hữu] (${wc} từ, nhớ chia s/es & đổi sở hữu!).`;
      } else {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [Chủ ngữ + Cụm Động từ chia thì phù hợp] (${wc} từ).`;
      }
    } else if (ansPos === 'AP') {
      if (/\b(is|are|was|were|be|been)\s+___/.test(sLow) && /(ed|en)$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Bị động / Tính từ: [be + V3/ed (+ Giới từ)] (${wc} từ).`;
      } else {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Word Form: [V-nối / Trạng từ + Cụm Tính từ (+ Giới từ)] (${wc} từ, KHÔNG chia thì).`;
      }
    } else {
      formulaDesc = `Thấy "${prev2} ___"` + (next1 ? ` trước "${next1}"` : '') + ` → Công thức: [Cụm Giới từ (Prep + N)] chỉ vị trí / cách thức / trạng thái (${wc} từ, KHÔNG chia thì).`;
    }

    const step1 = formulaDesc + anchorTxt;

    // === STEP 2: HONEST, PROVEN DISTRACTOR ELIMINATION (TRANSLATES EVERY ELIMINATED PHRASE!) ===
    const otherSenseBolds = allBolds.filter((b) => b.senseIdx !== bestSenseIdx);
    const sameSenseDistractors = allBolds.filter((b) => b.senseIdx === bestSenseIdx && b.low !== normW(bestBold) && b.low !== ansLow);
    const diffPosList = sameSenseDistractors.filter((b) => b.pos !== ansPos);
    const samePosList = sameSenseDistractors.filter((b) => b.pos === ansPos);

    const fmtDist = (b) => `"${b.text}"` + (b.vi ? ` (${b.vi})` : '');
    const elimParts = [];

    if ((entry.senses || []).length > 1 && otherSenseBolds.length) {
      const elimSense = bestSenseIdx === 0 ? 2 : 1;
      elimParts.push(`Loại Nghĩa ${elimSense}: ${otherSenseBolds.slice(0, 2).map(fmtDist).join(', ')} — lệch hoàn toàn chủ đề câu → chỉ dò Nghĩa ${bestSenseIdx + 1}`);
    }
    if (diffPosList.length) {
      const dTxt = diffPosList.slice(0, 2).map((b) => `${fmtDist(b)} [${posLabelVi(b.pos)}]`).join(' & ');
      elimParts.push(`Loại ${dTxt} vì sai từ loại (chỗ trống cần ${posLabelVi(ansPos)})`);
    }
    if (samePosList.length) {
      const sTxt = samePosList.slice(0, 2).map(fmtDist).join(' & ');
      elimParts.push(`Cùng là ${posLabelVi(ansPos)} nhưng sai ngữ cảnh: loại ${sTxt} — không khớp ý "${anchorEn || 'của câu'}"`);
    }
    const step2 = elimParts.length
      ? elimParts.join('. ') + '.'
      : `Chỉ có 1 nét nghĩa phù hợp → Dò thẳng cụm IN ĐẬM thuộc loại ${posLabelVi(ansPos)} khớp ý câu.`;

    // Transform check (for NO-KEY 180° Guide)
    let transformTip = exactMatch
      ? 'Giữ nguyên cụm in đậm trong khung (không cần đổi dạng).'
      : (ansPos === 'VP'
        ? (isPastSent ? 'Nhớ đổi động từ sang QUÁ KHỨ (V2/ed)!' : 'Nhớ chia động từ (s/es / V-ing) hoặc đổi sở hữu (his/her/their) cho khớp chủ ngữ!')
        : 'Kiểm tra số ít/nhiều hoặc dạng bị động (V3/ed) cho khớp câu.');

    if (hideKey) {
      let safeHint = `① ${formulaDesc} ② ${step2} ③ ${transformTip}`;
      if (ansLow && safeHint.toLowerCase().includes(ansLow)) {
        safeHint = `① ${formulaDesc} ② Dò Nghĩa ${bestSenseIdx + 1}, loại các cụm lệch từ loại hoặc lệch ngữ cảnh. ③ ${transformTip}`;
      }
      return { step1: formulaDesc, step2, transformTip, compactHint: safeHint };
    }

    // === STEP 3: CONCISE, EVIDENCE-BACKED VERDICT ===
    const ansVi = extractViFromNote(qObj.n) || glossShortChunk(ans);
    const ansTag = `★ ${ans}` + (ansVi ? ` (${ansVi})` : '');
    const whyFit = anchorEn ? `khớp sát "${anchorEn}"` : 'khớp sát ngữ cảnh câu';
    const step3 = exactMatch
      ? `${ansTag} — ${whyFit}, đúng ${posLabelVi(ansPos)} (${wc} từ, giữ nguyên cụm in đậm).`
      : `${ansTag} — từ cụm gốc "${bestBold}" đổi dạng (${qObj.n || transformTip}), ${whyFit} (${wc} từ).`;

    // === STEP 4: NATURAL CHUNKED TRANSLATION (④ DỊCH) ===
    const fullSent = sent.replace('___', ans);
    const step4 = glossChunkSentence(fullSent, ans, ansVi);

    return { step1, step2, step3, step4, transformTip };
  }

  return { ensureGlossLoaded, glossShortChunk, glossChunkSentence, lookupWord, analyzeDictPedagogy };
})();

window.PedagogyEngine = PedagogyEngine;
