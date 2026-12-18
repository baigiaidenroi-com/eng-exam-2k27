/**
 * 10c2_pedagogy_engine.js - Động Cơ Phân Tích Tư Duy & Dịch Chi Tiết Theo Cụm (v5.3)
 * - Biển báo: Công thức hình dáng/màu sắc -> Loại bẫy -> Dịch theo cụm -> Mẹo nhớ.
 * - Từ điển Oxford: Chuỗi 4 bước bắt chước được ngay:
 *     ① NHÌN THẤY & DỰ ĐOÁN -> ② LOẠI BỎ -> ③ CHỐT ĐÁP ÁN -> ④ DỊCH.
 */

const PedagogyEngine = (function () {
  let glossData = null;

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
        if (lw === 'a' || lw === 'an') {
          if (i === 0 || tokens.length <= 2) out.push('một');
        } else if (lw !== 'the') {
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
          if (cur.length >= 2 && BREAK_BEFORE.has(lw) && idx < words.length - 1) {
            result.push(cur.join(' '));
            cur = [w];
          } else {
            cur.push(w);
            if (cur.length >= 5 && idx < words.length - 1) {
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
      splitIntoChunks(src.slice(0, pos).trim()).forEach((ch) => pieces.push({ en: ch, isAns: false }));
      pieces.push({ en: src.slice(pos, pos + targetPhrase.length), isAns: true, viOverride: targetVi || '' });
      splitIntoChunks(src.slice(pos + targetPhrase.length).trim()).forEach((ch) => pieces.push({ en: ch, isAns: false }));
    } else {
      splitIntoChunks(src).forEach((ch) => pieces.push({ en: ch, isAns: false }));
    }

    return pieces.map((pc) => {
      const vi = pc.viOverride || glossShortChunk(pc.en);
      const tag = pc.isAns ? `【${pc.en}】` : pc.en;
      return vi ? `${tag} (${vi})` : tag;
    }).join('  /  ');
  }

  function extractViFromNote(noteStr) {
    const m = String(noteStr || '').match(/\(([^()]{3,42})\)/);
    if (m && !/^(last|yesterday|in \d|after|before|1|2|3|nghĩa)/i.test(m[1].trim())) {
      return m[1].trim();
    }
    return '';
  }

  function analyzeSignPedagogy(sign) {
    const tpl = sign.tpl || 'P_CIRCLE';
    const g = sign.group || 'P';
    let visualFormula = '';
    let eliminationTip = '';

    if (tpl === 'P_END' || tpl === 'R_CIRCLE_END' || tpl === 'R_RECT_END' || tpl === 'I_GREEN_END' || tpl === 'I_DIAMOND_END') {
      visualFormula = 'Biển có GẠCH CHÉO HẾT HIỆU LỰC → Công thức: End of ... / restriction lifted / permitted again (Hết cấm / Hết hiệu lực).';
      eliminationTip = '❌ LOẠI câu nói lệnh cấm mới bắt đầu; CHỌN câu có "end / ends / lifted / no longer applies".';
    } else if (tpl === 'R_STOP') {
      visualFormula = 'Hình BÁT GIÁC ĐỎ chữ STOP → Công thức: must come to a complete stop (bắt buộc DỪNG HẲN quan sát).';
      eliminationTip = '❌ LOẠI câu chỉ nói "slow down" (giảm tốc); CHỌN câu có "complete stop / halt".';
    } else if (tpl === 'W_YIELD') {
      visualFormula = 'TAM GIÁC LỘN NGƯỢC viền đỏ → Công thức: Give way / Yield to priority road (NHƯỜNG ĐƯỜNG).';
      eliminationTip = '❌ LOẠI đáp án "you have priority" hoặc "speed up"; CHỌN "give way / yield".';
    } else if (g === 'P' || tpl === 'P_CIRCLE' || tpl === 'P_CIRCLE_NO_SLASH' || tpl === 'P_NO_ENTRY' || tpl === 'P_STOP_PARK' || tpl === 'ISO_PROHIBIT_TXT') {
      visualFormula = 'TRÒN VIỀN ĐỎ (Nhóm CẤM) → Công thức: No + V-ing/N · mustn\'t / cannot · not allowed / permitted · prohibited / banned.';
      eliminationTip = '❌ LOẠI đáp án khẳng định "allowed / permitted"; CHỌN đáp án mang nghĩa CẤM / KHÔNG ĐƯỢC PHÉP.';
    } else if (g === 'W' || tpl === 'W_TRI' || tpl === 'ISO_CAUTION') {
      visualFormula = 'TAM GIÁC VÀNG / DẢI VÀNG (CẢNH BÁO) → Công thức: Caution / Beware of / Watch out for / Slow down / ... ahead.';
      eliminationTip = '❌ LOẠI đáp án chứa "prohibited / banned / forbidden" (biển vàng CHỈ CẢNH BÁO, KHÔNG CẤM).';
    } else if (g === 'R' || tpl === 'R_CIRCLE' || tpl === 'R_RECT') {
      visualFormula = 'NỀN XANH DƯƠNG (HIỆU LỆNH BẮT BUỘC) → Công thức: must / have to · ONLY · reserved / dedicated exclusively for.';
      eliminationTip = '❌ LOẠI đáp án cấm đoán (prohibited/banned); CHỌN đáp án chỉ hướng BẮT BUỘC hoặc DÀNH RIÊNG.';
    } else if (g === 'I' || tpl === 'I_RECT' || tpl === 'I_GREEN' || tpl === 'I_DIAMOND') {
      visualFormula = 'VUÔNG/CHỮ NHẬT XANH (CHỈ DẪN / CAO TỐC) → Công thức: available / located nearby · permitted here · priority / one-way.';
      eliminationTip = '❌ LOẠI đáp án mang nghĩa cấm (tròn đỏ); biển vuông xanh dùng để CHỈ DẪN tiện ích hoặc hướng đi được phép.';
    } else if (g === 'S' || tpl === 'S_PANEL') {
      visualFormula = 'BẢNG TRẮNG đặt dưới biển chính (BIỂN PHỤ) → applies ONLY to... · 2 mũi tên (↑↓) = FOR, không mũi tên = AHEAD.';
      eliminationTip = '❌ LOẠI câu hiểu nhầm biển phụ thay thế biển chính; biển phụ CHỈ bổ sung phạm vi / loại xe / khung giờ.';
    } else if (tpl === 'ISO_DANGER' || tpl === 'PUB_RED') {
      visualFormula = 'KHUNG DẢI ĐỎ (NGUY HIỂM / CẤM VÀO) → Công thức: Danger / Keep out / Authorized staff only / Do not...';
      eliminationTip = '❌ LOẠI câu cho phép khách tự do đi vào; đọc kỹ từ khóa IN HOA trên dải đỏ.';
    } else if (tpl === 'ISO_SAFETY' || tpl === 'PUB_GREEN') {
      visualFormula = 'KHUNG XANH LÁ (AN TOÀN / THOÁT HIỂM / MÔI TRƯỜNG) → Emergency exit / Recycle / Save energy / Safe area.';
      eliminationTip = '❌ LOẠI câu cấm đoán; xanh lá luôn chỉ LỐI AN TOÀN, TIẾT KIỆM hoặc HÀNH ĐỘNG TÍCH CỰC.';
    } else {
      visualFormula = 'BẢNG THÔNG BÁO / NHÃN MÁC (ISO NOTICE / LABEL) → Đọc thẳng cụm từ khóa IN HOA + biểu tượng nhỏ bên trên.';
      eliminationTip = '❌ LOẠI câu suy diễn ngược chữ trên bảng; đối chiếu sát nghĩa từ đồng nghĩa tiếng Anh.';
    }

    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(sign.ans);
    const ansOpt = ansIdx >= 0 ? (sign.opts[ansIdx] || '') : '';
    const chunkGloss = ansOpt ? glossChunkSentence(ansOpt, '', '') : '';
    const confNote = (Array.isArray(sign.confuse) && sign.confuse.length)
      ? ` · Coi chừng nhầm với ${sign.confuse.join(', ')}.`
      : '';

    return { visualFormula, eliminationTip: eliminationTip + confNote, chunkGloss, memoryTip: sign.trap || '' };
  }

  function analyzeDictPedagogy(entry, qObj, hideKey) {
    const sent = String(qObj.s || '');
    const ans = String(qObj.a || '').trim();
    const wc = ans.split(/\s+/).filter(Boolean).length;
    const parts = sent.split('___');
    const before = (parts[0] || '').trim();
    const after = (parts[1] || '').trim();
    const bTokens = before ? before.split(/\s+/) : [];
    const aTokens = after ? after.split(/\s+/) : [];
    const lastTok = bTokens.length ? bTokens[bTokens.length - 1].replace(/[^a-zA-Z0-9'-]/g, '') : '';
    const prev2 = bTokens.slice(-2).join(' ').replace(/^[^a-zA-Z0-9']+/, '');
    const nextTok = aTokens.length ? aTokens[0].replace(/[^a-zA-Z0-9'-]/g, '') : '';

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
          allBolds.push({ text: cleanB, low: bl, senseIdx: si });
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

    const lt = lastTok.toLowerCase();
    const sLow = sent.toLowerCase();
    let posPredict = '';
    if (!before) {
      posPredict = 'Đứng ĐẦU CÂU (nhớ viết hoa chữ đầu) → cần cụm Trạng ngữ / Giới từ mở câu';
    } else if (/^(a|an|the|my|your|his|her|our|their|this|that|these|those|some|many|every|each|several|three|five|twelve)$/.test(lt) || /'s$/.test(lastTok)) {
      posPredict = `Trước chỗ trống có "${prev2 || lastTok}" → Dự đoán: cần CỤM DANH TỪ (${wc} từ)`;
    } else if (/^(to|must|should|can|will|would|could|may|might|help|let|don't|never|not)$/.test(lt)) {
      posPredict = `Trước chỗ trống có "${lastTok}" → Dự đoán: cần CỤM ĐỘNG TỪ nguyên mẫu (${wc} từ)`;
    } else if (/^(is|are|was|were|be|been|feel|feels|felt|become|became|very|extremely|quite|more|most|truly|so)$/.test(lt)) {
      posPredict = `Sau "${prev2 || lastTok}" → Dự đoán: cần TÍNH TỪ / BỊ ĐỘNG hoặc CỤM DANH TỪ (${wc} từ)`;
    } else if (/^(in|on|at|for|of|with|from|by|about|into|through)$/.test(lt)) {
      posPredict = `Sau giới từ "${lastTok}" → Dự đoán: dò cụm đi kèm giới từ "${lastTok}" (${wc} từ)`;
    } else {
      posPredict = `Nhìn sát sau "${prev2 || lastTok}"` + (nextTok ? ` & trước "${nextTok}"` : '') + ` → cần đúng ${wc} từ khớp ngữ pháp`;
    }

    let tenseCue = '';
    if (/(yesterday|last |ago|in 19|in 20|arrived|praised|procrastinated|forgot|decided|closed)/.test(sLow)) {
      tenseCue = ' · Có dấu hiệu QUÁ KHỨ → chuẩn bị đổi V2/ed!';
    } else if (/(always|every |often|usually|regularly)/.test(sLow) && !exactMatch) {
      tenseCue = ' · Hiện tại đơn → kiểm tra chia s/es & đổi sở hữu!';
    }
    const step1 = `${posPredict}${tenseCue}.`;

    const otherSenseBolds = allBolds.filter((b) => b.senseIdx !== bestSenseIdx);
    const sameSenseOthers = allBolds.filter((b) => b.senseIdx === bestSenseIdx && b.low !== normW(bestBold) && b.low !== ansLow);
    let step2 = '';
    if ((entry.senses || []).length > 1) {
      const elimSense = bestSenseIdx === 0 ? 2 : 1;
      const exNames = otherSenseBolds.slice(0, 2).map((b) => `"${b.text}"`).join(', ');
      step2 = `Loại Nghĩa ${elimSense}` + (exNames ? ` (${exNames})` : '') + ` vì lệch bối cảnh → Khoanh vùng Nghĩa ${bestSenseIdx + 1}!`;
    } else if (sameSenseOthers.length) {
      const elimNames = sameSenseOthers.slice(0, 2).map((b) => `"${b.text}"`).join(', ');
      step2 = `Loại ${elimNames} (khác từ loại / ngữ cảnh) → Dò cụm khớp ý nhất trong khung.`;
    } else {
      step2 = 'Chỉ có 1 nét nghĩa → Dò thẳng các cụm IN ĐẬM NGHIÊNG đúng từ loại.';
    }

    let transformCue = '';
    if (exactMatch) {
      transformCue = 'Không đổi dạng — chép nguyên cụm in đậm trong khung.';
    } else if (/(yesterday|last |ago|in 19|in 20|arrived|praised|procrastinated|forgot|decided|closed)/.test(sLow)) {
      transformCue = 'Bẫy biến đổi: phải chia động từ về QUÁ KHỨ (V2/ed)!';
    } else if (/\b(is|are|was|were|been)\s+___/.test(sLow)) {
      transformCue = 'Bẫy biến đổi: kiểm tra dạng BỊ ĐỘNG (V3/ed) hoặc tính từ sau to be!';
    } else {
      transformCue = 'Bẫy biến đổi: kiểm tra chia s/es, số nhiều hoặc đổi sở hữu (his/her/their)!';
    }

    if (hideKey) {
      let safeHint = `① ${step1} ② ${step2} ③ ${transformCue}`;
      if (ansLow && safeHint.toLowerCase().includes(ansLow)) {
        safeHint = `① (${wc} từ) ${posPredict}. ② Dò Nghĩa ${bestSenseIdx + 1}. ③ ${transformCue}`;
      }
      return { step1, step2, transformCue, compactHint: safeHint };
    }

    const step3 = exactMatch
      ? `Trong khung thấy cụm in đậm "${bestBold || ans}" khớp ngữ cảnh & đủ ${wc} từ (giữ nguyên) ⇒ CHỐT: ★ ${ans}`
      : `${bestBold ? `Từ cụm gốc "${bestBold}", ` : ''}${qObj.n || transformCue} ⇒ CHỐT: ★ ${ans}`;
    const fullSent = sent.replace('___', ans);
    const step4 = glossChunkSentence(fullSent, ans, extractViFromNote(qObj.n));
    return { step1, step2, step3, step4, transformCue };
  }

  return { ensureGlossLoaded, glossChunkSentence, analyzeSignPedagogy, analyzeDictPedagogy };
})();

window.PedagogyEngine = PedagogyEngine;
