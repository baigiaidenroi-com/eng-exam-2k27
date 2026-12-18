/**
 * 10c2_pedagogy_engine.js - Phân Tích Tư Duy Từ Điển Chuẩn Word-Form & Dịch Chi Tiết (v5.5)
 * - ① Nhìn thấy & Dự đoán: Nêu rõ công thức Word-Form, giải thích NHANH vì sao số ít/nhiều/không đếm được & vì sao KHÔNG chia thì.
 * - ② Loại bỏ: Phân loại đúng từ loại & dịch từng cụm bị loại để chứng minh.
 * - ③ Chốt đáp án: Phân tích rõ câu nhắc manh mối gì nên khớp nghĩa nào, kết thúc bằng ⇒ CHỌN! (ngắn gọn, rõ lý do).
 * - ④ Dịch: Ngắt cụm tự nhiên, chuẩn nghĩa tiếng Việt.
 */

const PedagogyEngine = (function () {
  let glossData = null;

  const VERB_HEADS = new Set('wear,do,does,did,done,make,made,give,gives,gave,take,takes,took,use,carry,share,shared,join,sweep,paint,painted,rent,ask,turn,cross,climb,climbed,celebrate,celebrated,decorate,decorated,visit,break,broke,change,keep,stay,compete,competed,score,scored,win,won,start,send,protect,pick,recycle,save,repair,guard,lift,lose,play,iron,collect,go,went,avoid,affect,affects,prevent,volunteer,donate,tutor,provide,provides,perform,performed,compose,composed,originate,originated,prefer,prefers,follow,wash,roast,pass,passed,obey,star,starred,attend,watch,carve,highlight,produce,burn,switch,pedal,appear,appears,build,fold,message,knit,knitted,herd,plough,surround,surrounded,upload,uploaded,browse,concentrate,weave,raise,raising,worship,chase,admire,maintain,greet,bow,interact,serve,served,endanger,release,released,absorb,bargain,display,refund,guarantee,rescue,translate,discover,discovered,develop,launch,trace,preserve,function,commute,delay,accomplish,promote,observe,recognize,recognized,explore,pursue,memorise,replace,replaced,promise,promised,hesitate,estimate,borrow,propose,proposed,establish,established,recommend,recommended,reserve,demand,demands,get,got,have,has,had,be,feel,flood,flooded,cause,caused,conduct,set,put,litter,overlook,feature,features,fasten,pack,live,drive,ride,walk,run'.split(','));
  const PREP_HEADS = new Set('in,on,at,with,without,by,for,from,to,under,across,into,during,of,through,over,about'.split(','));
  const ADJ_HEADS = new Set('confident,patient,kind,crowded,popular,unusual,proud,available,crazy,keen,hospitable,bustling,optimistic,dependent,financially,fluent,vital,shy,cross,friendly,careful,messy,smart,light,square,very,more,most,widely,highly,deeply'.split(','));
  const UNCOUNTABLE_HEADS = new Set('furniture,equipment,homework,pollution,traffic,rubbish,litter,energy,advice,water,food,music,information,weather,health,air,electricity,safety,privacy,freedom,tourism,noise,luggage,accommodation,livestock,cattle,pottery,oil,coal,fuel,steel,rubber,cardboard,copper,transport,congestion,anxiety,heritage,confidence,flora,fauna,scenery,money,time,space,power,stress,pressure,training,success,damage,relief'.split(','));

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
        } else if (lw !== 'the') {
          if ((lw === 'has' || lw === 'have') && nextW && (/(ed|en|ly)$/.test(nextW) || nextW === 'become' || nextW === 'been' || nextW === 'always' || nextW === 'had' || nextW === 'made' || nextW === 'done')) {
            out.push('đã');
          } else {
            const vi = lookupWord(w);
            if (vi) out.push(vi);
            else if (/^[A-Z]/.test(w)) out.push(w);
          }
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
      const mid = src.slice(pos, pos + targetPhrase.length);
      const right = src.slice(pos + targetPhrase.length).trim();
      let prefixDet = '';
      const detM = left.match(/(?:^|\s)(my|our|his|her|their|your)$/i);
      if (detM) {
        prefixDet = detM[1];
        left = left.slice(0, left.length - prefixDet.length).trim();
      }
      splitIntoChunks(left).forEach((ch) => { if (/[a-zA-Z0-9]/.test(ch)) pieces.push({ en: ch }); });
      const baseVi = targetVi || glossShortChunk(mid);
      const detVi = prefixDet ? lookupWord(prefixDet) : '';
      const fullMidVi = detVi && baseVi && !baseVi.includes(detVi) ? `${baseVi} ${detVi}` : baseVi;
      pieces.push({ en: (prefixDet ? prefixDet + ' ' : '') + `【${mid}】`, viOverride: fullMidVi });
      splitIntoChunks(right).forEach((ch) => { if (/[a-zA-Z0-9]/.test(ch)) pieces.push({ en: ch }); });
    } else {
      splitIntoChunks(src).forEach((ch) => { if (/[a-zA-Z0-9]/.test(ch)) pieces.push({ en: ch }); });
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

  // Pick the TRUE semantic clue (prefers numbers/superlatives/action clauses over bare location phrases like "in Indochina" or "in Da Lat"!)
  function extractSmartAnchor(before, after) {
    const clean = (s) => String(s || '').replace(/^[.,;:!?\s]+|[.,;:!?\s]+$/g, '').trim();
    const bStr = clean(before);
    const aStr = clean(after);
    const isBarePlace = (s) => /^(in|at|on|near|from)\s+[A-Z][a-zA-Z]+(\s+[A-Z][a-zA-Z]+)?$/.test(s);

    const scoreSide = (s) => {
      if (!s) return -10;
      const ws = s.split(/\s+/).filter(Boolean);
      if (ws.length < 2) return 0;
      if (isBarePlace(s)) return 1;
      let sc = 0;
      if (/\d/.test(s)) sc += 6;
      if (/\b(highest|largest|longest|tallest|biggest|summer|winter|spring|holiday|coach|arrived|double|july|beach|morning|evening|exam|school|hospital|forest|ocean|river|museum|airport|rain|storm|fire|plastic|solar|robot)\b/i.test(s)) sc += 5;
      if (ws.length >= 3 && ws.length <= 8) sc += 4;
      else if (ws.length > 8) sc += 2;
      return sc;
    };

    const trimPhrase = (s, fromEnd) => {
      const ws = s.split(/\s+/).filter(Boolean);
      if (ws.length <= 7) return s;
      // Prefer keeping before/after clause intact
      const parts = s.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      if (parts.length > 1) {
        const bestPart = parts.reduce((best, cur) => scoreSide(cur) > scoreSide(best) ? cur : best, parts[0]);
        if (bestPart.split(/\s+/).length <= 8) return bestPart;
      }
      return fromEnd ? ws.slice(-7).join(' ') : ws.slice(0, 7).join(' ');
    };

    const sb = scoreSide(bStr);
    const sa = scoreSide(aStr);
    if (sa > sb) return trimPhrase(aStr, false);
    if (bStr) return trimPhrase(bStr, false);
    return trimPhrase(aStr, false);
  }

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

    const ansLow = normW(ans);
    const ansWords = ansLow.split(/\s+/).filter(Boolean);
    const lastAnsW = ansWords[ansWords.length - 1] || '';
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
          allBolds.push({ text: cleanB, low: bl, senseIdx: si, pos: classifyPhrasePos(cleanB), vi: glossShortChunk(cleanB) });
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

    const l1 = last1.toLowerCase();
    const l2 = last2.toLowerCase();
    const sLow = sent.toLowerCase();
    const isPastSent = /(yesterday|last |ago|in 19|in 20|arrived|praised|procrastinated|forgot|decided|closed)/.test(sLow);
    const isUncountable = UNCOUNTABLE_HEADS.has(lastAnsW);
    const isPluralAns = !isUncountable && /s$/.test(lastAnsW) && !/(ss|us|is|news|maths|physics|species)$/.test(lastAnsW);
    const anchorEn = extractSmartAnchor(before, after);
    const anchorVi = anchorEn ? glossShortChunk(anchorEn) : '';
    const anchorTxt = anchorEn ? ` Manh mối: "${anchorEn}"` + (anchorVi ? ` (${anchorVi})` : '') + '.' : '';

    // Explain WHY singular/plural/uncountable AND WHY no tense!
    const explainNumber = () => {
      if (isUncountable) return 'Danh từ không đếm được (không thêm -s)';
      if (isPluralAns) {
        if (/^(many|two|three|five|twelve|several|different|all|these|those|other|both)$/.test(l1)) {
          return `số nhiều (N-s/es vì có "${last1}")`;
        }
        return 'số nhiều (N-s/es vì chỉ nhiều đối tượng/tập hợp)';
      }
      if (/^(a|an|one|every|each)$/.test(l1)) return `số ít (vì có "${last1}" = một/mỗi)`;
      if (/^(a|an|one|every|each)$/.test(l2)) return `số ít (vì có "${last2}" = một/mỗi)`;
      if (/(est|most|main|top|only)$/.test(l1)) return `số ít (vì "${prev2}" chỉ 1 đối tượng duy nhất)`;
      return 'số ít (vì ngữ cảnh chỉ 1 địa điểm/đối tượng cụ thể)';
    };

    const NO_TENSE_NP = 'không chia thì (vì là Danh từ — chỉ Động từ mới chia thì)';
    let formulaDesc = '';

    if (!before) {
      formulaDesc = `Đứng ĐẦU CÂU trước dấu phẩy → Công thức: [Cụm Trạng ngữ / Giới từ mở câu] (${wc} từ · viết hoa chữ đầu · không chia thì vì không phải Động từ).`;
    } else if (ansPos === 'NP') {
      const numWhy = explainNumber();
      if (/^(a|an)$/.test(l2)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [a/an + Tính từ (${last1}) + Cụm Danh từ] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      } else if (/^(a|an)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [a/an + Cụm Danh từ] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      } else if (/^(my|our|his|her|their|your)$/.test(l1) || /'s$/.test(last1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [Sở hữu (${last1}) + Cụm Danh từ] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      } else if (/^(my|our|his|her|their|your|the)$/.test(l2)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [${last2} + Tính từ/Bổ ngữ (${last1}) + Cụm Danh từ] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      } else if (/^(the)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [the + Cụm Danh từ xác định] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      } else {
        formulaDesc = `Sau "${prev2}"` + (next1 ? ` & trước "${next1}"` : '') + ` → Cần [Cụm Danh từ] (${wc} từ · ${numWhy} · ${NO_TENSE_NP}).`;
      }
    } else if (ansPos === 'VP') {
      if (/^(to|must|should|can|will|would|could|may|might|help|let|don't|never|not)$/.test(l1)) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [${last1} + V0 (Động từ nguyên mẫu) + Tân ngữ] (${wc} từ · giữ V0 không chia vì sau "${last1}").`;
      } else if (/^(avoid|enjoy|prefer|delay|keep|by|for|of|without|about|and)$/.test(l1) && /ing$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [Sau "${last1}" + V-ing + Tân ngữ] (${wc} từ · phải chia V-ing).`;
      } else if (isPastSent && !exactMatch) {
        formulaDesc = `Thấy chủ ngữ "${prev2}" + mốc QUÁ KHỨ → Công thức: [S + V2/ed (Quá khứ đơn)] (${wc} từ · phải chia động từ về quá khứ V2/ed).`;
      } else if (!exactMatch && /(s|es)$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" (Hiện tại đơn, chủ ngữ số ít) → Công thức: [S số ít + V(s/es) + Tân ngữ/Sở hữu] (${wc} từ · phải chia s/es).`;
      } else {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [S + Cụm Động từ chia thì khớp câu] (${wc} từ).`;
      }
    } else if (ansPos === 'AP') {
      if (/\b(is|are|was|were|be|been)\s+___/.test(sLow) && /(ed|en)$/.test(ansWords[0])) {
        formulaDesc = `Thấy "${prev2} ___" → Công thức Bị động / Tính từ: [be + V3/ed (+ Giới từ)] (${wc} từ).`;
      } else {
        formulaDesc = `Thấy "${prev2} ___" → Công thức: [V-nối / Trạng từ + Cụm Tính từ (+ Giới từ)] (${wc} từ · không chia thì vì là Tính từ).`;
      }
    } else {
      formulaDesc = `Thấy "${prev2} ___"` + (next1 ? ` trước "${next1}"` : '') + ` → Công thức: [Cụm Giới từ (Prep + N)] (${wc} từ · không chia thì vì là Cụm giới từ).`;
    }

    const step1 = formulaDesc + anchorTxt;

    // === STEP 2: POS-ACCURATE & TRANSLATED DISTRACTOR ELIMINATION ===
    const otherSenseBolds = allBolds.filter((b) => b.senseIdx !== bestSenseIdx);
    const sameSenseDistractors = allBolds.filter((b) => b.senseIdx === bestSenseIdx && b.low !== normW(bestBold) && b.low !== ansLow);
    const diffPosList = sameSenseDistractors.filter((b) => b.pos !== ansPos);
    const samePosList = sameSenseDistractors.filter((b) => b.pos === ansPos);

    const fmtDist = (b) => `"${b.text}"` + (b.vi ? ` (${b.vi})` : '');
    const elimParts = [];

    if ((entry.senses || []).length > 1 && otherSenseBolds.length) {
      const elimSense = bestSenseIdx === 0 ? 2 : 1;
      elimParts.push(`Loại Nghĩa ${elimSense}: ${otherSenseBolds.slice(0, 2).map(fmtDist).join(', ')} — lệch chủ đề câu → chỉ dò Nghĩa ${bestSenseIdx + 1}`);
    }
    if (diffPosList.length) {
      const dTxt = diffPosList.slice(0, 2).map((b) => `${fmtDist(b)} [${posLabelVi(b.pos)}]`).join(' & ');
      elimParts.push(`Loại ${dTxt} vì sai từ loại (cần ${posLabelVi(ansPos)})`);
    }
    if (samePosList.length) {
      const sTxt = samePosList.slice(0, 2).map(fmtDist).join(' & ');
      elimParts.push(`Cùng là ${posLabelVi(ansPos)} nhưng sai ngữ cảnh: loại ${sTxt} — không hợp với "${anchorEn || 'ý câu'}"`);
    }
    const step2 = elimParts.length
      ? elimParts.join('. ') + '.'
      : `Chỉ có 1 nét nghĩa phù hợp → dò thẳng cụm IN ĐẬM thuộc loại ${posLabelVi(ansPos)} khớp ý câu.`;

    const transformTip = exactMatch
      ? 'Không cần đổi dạng — viết đúng cụm in đậm trong khung.'
      : (ansPos === 'VP'
        ? (isPastSent ? 'Phải chia động từ sang QUÁ KHỨ (V2/ed)!' : 'Phải chia động từ (s/es / V-ing) hoặc đổi sở hữu (his/her/their)!')
        : 'Kiểm tra số ít/nhiều hoặc dạng V3/ed cho khớp câu.');

    if (hideKey) {
      let safeHint = `① ${formulaDesc} ② ${step2} ③ ${transformTip}`;
      if (ansLow && safeHint.toLowerCase().includes(ansLow)) {
        safeHint = `① ${formulaDesc} ② Dò Nghĩa ${bestSenseIdx + 1}, loại cụm sai từ loại hoặc lệch ngữ cảnh. ③ ${transformTip}`;
      }
      return { step1: formulaDesc, step2, transformTip, compactHint: safeHint };
    }

    // === STEP 3: EXPLICIT SEMANTIC PROOF + '⇒ CHỌN!' (concise semantic proof) ===
    const ansVi = extractViFromNote(qObj.n) || glossShortChunk(ans);
    const ansTag = `★ ${ans}` + (ansVi ? ` (${ansVi})` : '');
    const proofPart = anchorEn
      ? `câu nhắc "${anchorEn}"` + (anchorVi ? ` (${anchorVi})` : '') + (ansVi ? ` → khớp nghĩa "${ansVi}"` : '')
      : 'khớp sát ngữ cảnh câu';
    const step3 = exactMatch
      ? `${ansTag} — ${proofPart}, đúng ${posLabelVi(ansPos)} (${wc} từ) ⇒ CHỌN!`
      : `${ansTag} — từ "${bestBold}" đổi dạng (${qObj.n || transformTip}), ${proofPart} (${wc} từ) ⇒ CHỌN!`;

    const fullSent = sent.replace('___', ans);
    const step4 = glossChunkSentence(fullSent, ans, ansVi);
    return { step1, step2, step3, step4, transformTip };
  }

  return { ensureGlossLoaded, glossShortChunk, glossChunkSentence, lookupWord, analyzeDictPedagogy };
})();

window.PedagogyEngine = PedagogyEngine;
