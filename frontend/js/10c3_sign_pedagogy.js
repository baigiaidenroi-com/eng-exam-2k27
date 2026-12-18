/**
 * 10c3_sign_pedagogy.js - Phân Tích Biển Báo Súc Tích & Loại Đích Danh A/B/C/D Đúng Thứ Tự Đề (v5.5)
 * - Phân tích trực tiếp từng câu sai A/B/C/D theo đúng thứ tự đề.
 * - Đi thẳng: ❌ A: "<cụm sai>" (<dịch>) → <lý do sai cụ thể>.
 * - Các cụm Đồng nghĩa ngăn cách bằng dấu bằng (=).
 */

const SignPedagogy = (function () {
  const STOP_W = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by',
    'this', 'that', 'here', 'there', 'it', 'they', 'you', 'your', 'their', 'all', 'drivers', 'vehicles', 'cars',
    'people', 'visitors', 'students', 'passengers', 'road', 'street', 'ahead', 'sign', 'must', 'can', 'may',
    'should', 'from', 'into', 'or', 'and', 'only', 'when', 'where', 'while', 'which', 'who'
  ]);

  const WEAK_EDGE = new Set([
    'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'and', 'or', 'is', 'are', 'was', 'were',
    'this', 'that', 'their', 'your', 'its', 'strictly', 'completely', 'very', 'inside', 'outside',
    'around', 'next', 'one', 'where', 'with', 'from', 'into', 'only', 'any', 'first-aid', 'more', 'most'
  ]);

  const TRAP_BOOST = new Set([
    'prohibited', 'banned', 'forbidden', 'allowed', 'permitted', 'free', 'discount', 'half', 'double',
    'stop', 'park', 'parking', 'speed', 'faster', 'slower', 'lowered', 'increase', 'left', 'right',
    'straight', 'u-turn', 'u-turns', 'reverse', 'overtake', 'overtaking', 'merge', 'closed', 'open', 'broken',
    'repair', 'workshop', 'hospital', 'school', 'shop', 'market', 'museum', 'airport', 'railway', 'train',
    'bus', 'buses', 'taxi', 'taxis', 'truck', 'trucks', 'bicycle', 'bicycles', 'motorbike', 'motorbikes',
    'pedestrians', 'children', 'dogs', 'pets', 'swim', 'swimming', 'fish', 'fishing', 'camp', 'camping',
    'fire', 'smoke', 'smoking', 'phone', 'photo', 'photos', 'flash', 'flashlight', 'flashlights', 'food',
    'drink', 'water', 'pay', 'fee', 'cash', 'card', 'credit', 'night', 'morning', 'sunday', 'winter',
    'summer', 'bridge', 'tunnel', 'narrow', 'wide', 'steep', 'flat', 'zigzag', 'racing', 'priority',
    'yield', 'give', 'horn', 'honk', 'loud', 'quiet', 'silent', 'never', 'always', 'throw', 'leave',
    'buy', 'sell', 'sold', 'departures', 'arrivals', 'security', 'runway', 'stand', 'sweep', 'wrappers',
    'decorate', 'markers', 'compulsory', 'triangle', 'island', 'emergency', 'dead', 'ends'
  ]);

  function getVisualFormula(sign) {
    const tpl = sign.tpl || 'P_CIRCLE';
    const g = sign.group || 'P';
    if (tpl === 'P_END' || tpl === 'R_CIRCLE_END' || tpl === 'R_RECT_END' || tpl === 'I_GREEN_END' || tpl === 'I_DIAMOND_END') {
      return 'Gạch chéo HẾT HIỆU LỰC → Công thức: End of ... / lifted / permitted again (Hết cấm / Hết hạn chế).';
    }
    if (tpl === 'R_STOP') return 'Bát giác ĐỎ chữ STOP → Công thức: must come to a complete stop (Bắt buộc DỪNG HẲN).';
    if (tpl === 'W_YIELD') return 'Tam giác LỘN NGƯỢC → Công thức: Give way / Yield (NHƯỜNG ĐƯỜNG).';
    if (g === 'P' || tpl === 'P_CIRCLE' || tpl === 'P_CIRCLE_NO_SLASH' || tpl === 'P_NO_ENTRY' || tpl === 'P_STOP_PARK' || tpl === 'ISO_PROHIBIT_TXT') {
      return 'Tròn viền ĐỎ (Biển CẤM) → Công thức: No + V-ing/N · mustn\'t / cannot · not allowed · prohibited / banned.';
    }
    if (g === 'W' || tpl === 'W_TRI' || tpl === 'ISO_CAUTION') {
      return 'Tam giác / Dải VÀNG (CẢNH BÁO) → Caution / Beware / Watch out / Slow down / ... ahead (CHỈ cảnh báo, KHÔNG cấm).';
    }
    if (g === 'R' || tpl === 'R_CIRCLE' || tpl === 'R_RECT') {
      return 'Nền XANH DƯƠNG (HIỆU LỆNH) → must / have to · ONLY · reserved / dedicated exclusively for.';
    }
    if (g === 'I' || tpl === 'I_RECT' || tpl === 'I_GREEN' || tpl === 'I_DIAMOND') {
      return 'Vuông / Chữ nhật XANH (CHỈ DẪN / CAO TỐC) → available nearby · permitted here · priority / one-way / dead end.';
    }
    if (g === 'S' || tpl === 'S_PANEL') {
      return 'Bảng TRẮNG (BIỂN PHỤ) → applies ONLY to... · 2 mũi tên (↑↓) = kéo dài FOR, không mũi tên = cách AHEAD.';
    }
    if (tpl === 'ISO_DANGER' || tpl === 'PUB_RED') {
      return 'Khung dải ĐỎ (NGUY HIỂM / CẤM VÀO) → Danger / Keep out / Staff only / Do not...';
    }
    if (tpl === 'ISO_SAFETY' || tpl === 'PUB_GREEN') {
      return 'Khung XANH LÁ (AN TOÀN / MÔI TRƯỜNG) → Emergency exit / Recycle / Save energy / Safe area.';
    }
    return 'Khung THÔNG BÁO / NHÃN MÁC (ISO) → Đọc thẳng từ khóa IN HOA + biểu tượng nhỏ để suy nghĩa chuẩn.';
  }

  function extractCleanSnippet(opt, correctOpt) {
    const clean = String(opt || '').replace(/[.!?]+$/g, '').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length <= 5) return clean;
    const corrSet = new Set((String(correctOpt || '').toLowerCase().match(/[a-z-]+/g) || []));

    let bestStart = 0;
    let bestLen = 4;
    let bestScore = -1;

    for (let ln = 4; ln >= 2; ln--) {
      for (let i = 0; i <= words.length - ln; i++) {
        const seg = words.slice(i, i + ln);
        const lows = seg.map((w) => w.toLowerCase().replace(/[^a-z0-9-]/g, ''));
        if (WEAK_EDGE.has(lows[0]) || WEAK_EDGE.has(lows[lows.length - 1])) continue;
        let sc = 0;
        lows.forEach((lw) => {
          if (TRAP_BOOST.has(lw)) sc += 3;
          if (!STOP_W.has(lw) && !corrSet.has(lw)) sc += 4;
          else if (!STOP_W.has(lw)) sc += 1;
        });
        if (sc > bestScore) { bestScore = sc; bestStart = i; bestLen = ln; }
      }
    }

    let end = bestStart + bestLen;
    // Don't split "dead ends" or end on a weak word!
    if (end < words.length && words[end - 1].toLowerCase() === 'dead' && /^ends?$/i.test(words[end])) end++;
    while (end < words.length && end - bestStart < 5) {
      const tail = words[end - 1].toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (WEAK_EDGE.has(tail)) end++;
      else break;
    }
    return words.slice(bestStart, end).join(' ').replace(/^[,;:]+|[,;:]+$/g, '');
  }

  function classifyWhyWrong(opt, sign) {
    const low = String(opt || '').toLowerCase();
    const enLow = String(sign.en || '').toLowerCase();
    const viShort = String(sign.vi || '').toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
    const g = sign.group || 'P';
    const tpl = sign.tpl || '';
    const isBanSign = (g === 'P' && tpl !== 'P_END') || tpl === 'ISO_PROHIBIT_TXT';
    const isWarnSign = g === 'W' || tpl === 'ISO_CAUTION';
    const isEndSign = tpl === 'P_END' || tpl === 'R_CIRCLE_END' || tpl === 'R_RECT_END' || tpl === 'I_GREEN_END' || tpl === 'I_DIAMOND_END';

    if (isWarnSign && /\b(prohibited|banned|forbidden|not allowed|cannot enter)\b/.test(low)) {
      return 'biển vàng chỉ cảnh báo, KHÔNG cấm';
    }
    if (isBanSign && /\b(free|allowed|permitted|welcome|must turn|must go|must drive|must speed)\b/.test(low) && !/\bnot (allowed|permitted)\b/.test(low)) {
      return 'ngược nghĩa biển cấm';
    }
    if (isEndSign && /\b(lowered|prohibited|banned|stop|merge)\b/.test(low)) {
      return 'sai vì biển gạch chéo là HẾT hạn chế';
    }
    if ((g === 'I' || g === 'R' || tpl === 'ISO_NOTICE' || tpl === 'ISO_SAFETY') && /\b(forbidden|banned|prohibited)\b/.test(low)) {
      return 'ngược nghĩa biển xanh chỉ dẫn/hiệu lệnh';
    }
    if (/\bdead ends?\b|\bno outlet\b/.test(low) && !enLow.includes('dead end')) {
      return `không phải biển đường cụt (biển này là "${viShort}")`;
    }
    if (/\bu-turns?\b/.test(low) && !enLow.includes('u-turn')) {
      return `biển không nói về quay đầu xe (biển này là "${viShort}")`;
    }
    if (/\bonly (buses|trucks|taxis|cars|pedestrians|teachers|children|adults|cyclists)\b/.test(low) && !enLow.includes('only')) {
      return 'giới hạn sai đối tượng (biển không chỉ dành riêng nhóm này)';
    }
    if (/\b(speed up|increase speed|faster)\b/.test(low)) {
      return 'ngược nguyên tắc an toàn giao thông';
    }
    if (/\b(free|half price|discount|sold|buy|rent|pay)\b/.test(low) && !/\b(free|sale|price|cash|card|refund|ticket|toll)\b/.test(enLow)) {
      return 'sai vì biển không nói về giá cả / mua bán';
    }
    if (/\b(left|right|straight|reverse)\b/.test(low) && /\b(left|right|straight|turn)\b/.test(enLow)) {
      return 'sai hướng mũi tên trên biển';
    }
    if (/\d/.test(low) && sign.param && !low.includes(String(sign.param).toLowerCase().split('|')[0])) {
      return 'sai con số / mức quy định trên biển';
    }
    if (/\b(repair|workshop|shop|store|museum|hospital|school|playground|market|hotel|cinema|zoo|restaurant)\b/.test(low) && !enLow.includes('hospital') && !enLow.includes('market')) {
      return 'lạc sang địa điểm/dịch vụ khác';
    }
    return `sai vì biển này báo "${viShort}"`;
  }

  // Strictly returns wrong options in exact A -> B -> C -> D order matching the exam!
  function analyzeWrongOptions(sign) {
    const keys = ['A', 'B', 'C', 'D'];
    const ansIdx = keys.indexOf(sign.ans);
    const correctOpt = ansIdx >= 0 ? (sign.opts[ansIdx] || '') : '';
    const out = [];

    keys.forEach((k, idx) => {
      if (k === sign.ans) return;
      const opt = (sign.opts && sign.opts[idx]) || '';
      if (!opt) return;
      const snip = extractCleanSnippet(opt, correctOpt);
      const vi = window.PedagogyEngine ? PedagogyEngine.glossShortChunk(snip) : '';
      const why = classifyWhyWrong(opt, sign);
      out.push({
        letter: k,
        snippet: snip,
        vi,
        why,
        line: `❌ ${k}: "${snip}"` + (vi ? ` (${vi})` : '') + ` → ${why}.`
      });
    });
    return out;
  }

  function formatSynonymsEq(sign) {
    const arr = Array.isArray(sign.syn) ? sign.syn.filter(Boolean) : [];
    return arr.length ? arr.join(' = ') : '';
  }

  function analyzeSignFull(sign) {
    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(sign.ans);
    const ansOpt = ansIdx >= 0 ? (sign.opts[ansIdx] || '') : '';
    const chunkGloss = (ansOpt && window.PedagogyEngine) ? PedagogyEngine.glossChunkSentence(ansOpt, '', '') : '';
    const confNote = (Array.isArray(sign.confuse) && sign.confuse.length)
      ? ` (Coi chừng nhầm: ${sign.confuse.join(', ')})`
      : '';
    return {
      visualFormula: getVisualFormula(sign),
      chunkGloss,
      wrongReasons: analyzeWrongOptions(sign),
      memoryTip: (sign.trap || '') + confNote,
      synEq: formatSynonymsEq(sign)
    };
  }

  return { getVisualFormula, analyzeWrongOptions, formatSynonymsEq, analyzeSignFull };
})();

window.SignPedagogy = SignPedagogy;
