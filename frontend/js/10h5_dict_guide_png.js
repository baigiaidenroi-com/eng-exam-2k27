/**
 * 10h5_dict_guide_png.js - Hướng Dẫn Tư Duy Suy Luận Từ Điển (KHÔNG ĐÁP ÁN) In Chữ Ngược 180° (v5.2)
 * - Tự động phân tích ngữ pháp từng câu (số từ, Nghĩa 1/2, từ khóa đứng trước/sau chỗ trống, dấu hiệu chia thì/sở hữu).
 * - Khóa chống lộ đáp án 100%: không bao giờ in cụm đáp án vào dòng gợi ý.
 * - Kết xuất PNG 300 DPI xoay ngược 180° ở ĐÚNG CỠ CHỮ LỚN 10–10.5pt như đề bài (tự chia 1 cột cho 6 câu, 2 cột cho 8 câu).
 */

const DictGuidePng = (function () {
  function normW(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\s'-]/g, '').trim();
  }

  function buildQuestionHint(entry, qObj) {
    const sent = String(qObj.s || '');
    const ans = String(qObj.a || '').trim();
    const wc = ans.split(/\s+/).filter(Boolean).length;
    const parts = sent.split('___');
    const before = (parts[0] || '').trim();
    const after = (parts[1] || '').trim();
    const bTokens = before ? before.split(/\s+/) : [];
    const aTokens = after ? after.split(/\s+/) : [];
    const lastTok = bTokens.length ? bTokens[bTokens.length - 1].replace(/[^a-zA-Z0-9'-]/g, '') : '';
    const nextTok = aTokens.length ? aTokens[0].replace(/[^a-zA-Z0-9'-]/g, '') : '';

    // Detect matching sense & exact-vs-transformed form
    const ansLow = normW(ans);
    const ansWords = ansLow.split(/\s+/).filter(Boolean);
    let bestSenseIdx = 0;
    let exactMatch = false;
    let bestScore = -1;

    (entry.senses || []).forEach((sn, si) => {
      (sn.ex || []).forEach((exObj) => {
        const matches = String(exObj.t || '').match(/\*\*([^*]+)\*\*/g) || [];
        matches.forEach((raw) => {
          const bl = normW(raw.slice(2, -2));
          if (bl === ansLow || (ansLow && bl.includes(ansLow))) {
            exactMatch = true;
            bestSenseIdx = si;
            bestScore = 999;
          } else {
            const bStems = new Set(bl.split(/\s+/).filter((w) => w.length >= 3).map((w) => w.slice(0, 4)));
            let sc = 0;
            ansWords.forEach((w) => { if (w.length >= 3 && bStems.has(w.slice(0, 4))) sc++; });
            if (sc > bestScore) { bestScore = sc; bestSenseIdx = si; }
          }
        });
      });
    });

    const lt = lastTok.toLowerCase();
    let clue = '';
    if (!before) {
      clue = 'Đứng đầu câu (nhớ viết hoa chữ đầu) → tìm cụm mở đầu câu.';
    } else if (/^(a|an|the|my|your|his|her|our|their|this|that|these|those|some|many|every|each|several)$/.test(lt) || /'s$/.test(lastTok)) {
      clue = `Sau "${lastTok}" → cần một cụm Danh từ khớp nghĩa câu.`;
    } else if (/^(to|must|should|can|will|would|could|may|might|help|let|don't|never|not)$/.test(lt)) {
      clue = `Sau "${lastTok}" → cần Động từ nguyên mẫu + từ đi kèm.`;
    } else if (/^(is|are|was|were|be|been|feel|feels|felt|become|became|very|extremely|quite|more|most|truly|so)$/.test(lt)) {
      clue = `Sau "${lastTok}" → cần Tính từ / Bị động hoặc Cụm danh từ.`;
    } else if (/^(in|on|at|for|of|with|from|by|about|into|through)$/.test(lt)) {
      clue = `Sau giới từ "${lastTok}" → dò cụm đi cố định với giới từ này.`;
    } else {
      clue = `Đọc kỹ chữ ngay sau "${lastTok}"` + (nextTok ? ` và trước "${nextTok}"` : '') + ' để chọn từ loại đúng.';
    }

    const sLow = sent.toLowerCase();
    let formTip = '';
    if (exactMatch) {
      formTip = 'Giữ nguyên cụm IN ĐẬM trong khung (không cần đổi dạng).';
    } else if (/(yesterday|last |ago|in 19|in 20|arrived|praised|procrastinated|forgot|decided|closed)/.test(sLow)) {
      formTip = 'Có dấu hiệu Quá khứ → nhớ chia động từ sang V2/ed!';
    } else if (/\b(is|are|was|were|been)\s+___/.test(sLow)) {
      formTip = 'Có "to be" phía trước → kiểm tra dạng bị động (V3/ed) hoặc tính từ.';
    } else if (/(always|every |often|usually|regularly)/.test(sLow)) {
      formTip = 'Thì hiện tại đơn → kiểm tra thêm s/es và đổi sở hữu (his/her/their).';
    } else {
      formTip = 'Cần đổi nhẹ dạng từ (thì / số nhiều / đại từ sở hữu) cho khớp chủ ngữ.';
    }

    const senseTxt = (entry.senses || []).length > 1
      ? `Dò kỹ Nghĩa ${bestSenseIdx + 1}`
      : 'Dò ví dụ in đậm';

    let finalHint = `(${wc} từ · ${senseTxt}) ${clue} ${formTip}`;
    // Anti-leak safety guard: ensure answer verbatim never appears
    if (ansLow && finalHint.toLowerCase().includes(ansLow)) {
      finalHint = `(${wc} từ · ${senseTxt}) ${formTip}`;
    }
    return finalHint;
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + ' ' + words[i];
      if (ctx.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);
    return lines;
  }

  // Renders crisp 300-DPI PNG rotated 180° at TRUE 10–10.5pt visual size when embedded at 19.6 cm width!
  function renderUpsideDownGuidePng(dictEntries, opts) {
    const W = 2315; // 19.6 cm @ 300 DPI -> 1 pt = 4.167 px; 10.2pt = 42.5 px!
    const items = [];
    let qn = 1;
    (dictEntries || []).forEach((e) => {
      (e.q || []).forEach((qObj) => {
        items.push({
          qNum: qn,
          word: e.word.toUpperCase(),
          hint: buildQuestionHint(e, qObj)
        });
        qn++;
      });
    });

    const twoCol = items.length >= 7; // 6 questions -> 1 wide col; 8 questions -> 2 crisp cols
    const bodyFontPx = twoCol ? 41 : 43; // ~10pt (2-col) and ~10.3pt (1-col) at print!
    const lineH = twoCol ? 52 : 55;
    const padX = 48;
    const colGap = 46;
    const colW = twoCol ? Math.floor((W - padX * 2 - colGap) / 2) : (W - padX * 2);

    const probe = document.createElement('canvas');
    probe.width = W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    pCtx.font = `${bodyFontPx}px "Times New Roman", Arial, sans-serif`;

    const wrappedItems = items.map((it) => {
      const prefix = `Câu ${it.qNum} [${it.word}]: `;
      const lines = wrapLines(pCtx, prefix + it.hint, colW);
      return { prefix, lines };
    });
    probe.width = 0;

    const topBarH = 74;
    const ruleBarH = 60;
    const footH = 44;
    let bodyH = 0;

    if (!twoCol) {
      wrappedItems.forEach((wi) => { bodyH += wi.lines.length * lineH + 14; });
    } else {
      const half = Math.ceil(wrappedItems.length / 2);
      const hL = wrappedItems.slice(0, half).reduce((a, wi) => a + wi.lines.length * lineH + 12, 0);
      const hR = wrappedItems.slice(half).reduce((a, wi) => a + wi.lines.length * lineH + 12, 0);
      bodyH = Math.max(hL, hR);
    }

    const H = topBarH + ruleBarH + bodyH + footH + 34;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Rotate 180° around center so entire box prints cleanly upside-down!
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-W / 2, -H / 2);

    // Top dark title bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 6, W - 12, topBarH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px "Times New Roman", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('HƯỚNG DẪN TƯ DUY & CÁCH SUY LUẬN TỪ ĐIỂN (KHÔNG CÓ ĐÁP ÁN — TỰ LÀM TRƯỚC KHI LẬT XEM)', padX, 6 + topBarH / 2);

    // 3-Step Golden Method ribbon
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(6, 6 + topBarH, W - 12, ruleBarH);
    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 38px "Times New Roman", Arial, sans-serif';
    ctx.fillText('3 BƯỚC VÀNG:  ① Đếm số từ cần điền (2–3 từ)   →   ② Nhìn từ sát chỗ trống đoán Từ loại & Thì   →   ③ Dò cụm IN ĐẬM NGHIÊNG đúng Nghĩa!', padX, 6 + topBarH + ruleBarH / 2);

    const startY = 6 + topBarH + ruleBarH + 36;
    const drawItem = (wi, x, yStart) => {
      let y = yStart;
      wi.lines.forEach((ln, li) => {
        if (li === 0 && ln.startsWith(wi.prefix)) {
          ctx.font = `bold ${bodyFontPx}px "Times New Roman", Arial, sans-serif`;
          ctx.fillStyle = '#1e3a8a';
          ctx.fillText(wi.prefix, x, y);
          const pw = ctx.measureText(wi.prefix).width;
          ctx.font = `${bodyFontPx}px "Times New Roman", Arial, sans-serif`;
          ctx.fillStyle = '#111827';
          ctx.fillText(ln.slice(wi.prefix.length), x + pw, y);
        } else {
          ctx.font = `${bodyFontPx}px "Times New Roman", Arial, sans-serif`;
          ctx.fillStyle = '#111827';
          ctx.fillText(ln, x, y);
        }
        y += lineH;
      });
      return y + (twoCol ? 12 : 14);
    };

    if (!twoCol) {
      let cy = startY;
      wrappedItems.forEach((wi) => { cy = drawItem(wi, padX, cy); });
    } else {
      const half = Math.ceil(wrappedItems.length / 2);
      let cyL = startY;
      wrappedItems.slice(0, half).forEach((wi) => { cyL = drawItem(wi, padX, cyL); });
      let cyR = startY;
      const xR = padX + colW + colGap;
      wrappedItems.slice(half).forEach((wi) => { cyR = drawItem(wi, xR, cyR); });
      // Subtle vertical separator between columns
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX + colW + colGap / 2, startY - 22);
      ctx.lineTo(padX + colW + colGap / 2, H - footH - 14);
      ctx.stroke();
    }

    // Subtle footer inside rotated box
    const brand = String((opts && opts.brandText) || '').trim();
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 34px "Times New Roman", Arial, sans-serif';
    ctx.fillText(
      (brand ? (brand + '  ·  ') : '') + 'Mẹo: Nếu làm xong vẫn phân vân, chờ 4 ảnh giải Zalo cuối tuần để đối chiếu bút đỏ!',
      padX, H - 24
    );

    ctx.restore();

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    const printWcm = 19.6;
    const printHcm = Number(((H / W) * printWcm).toFixed(2));
    return { bytes, w: W, h: H, printWcm, printHcm, items };
  }

  function exactBannerImageParagraphXml(rId, docPrId, wCm, hCm) {
    const cx = Math.round(wCm * 360000);
    const cy = Math.round(hCm * 360000);
    const drawing = '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>` +
      `<wp:docPr id="${docPrId}" name="Guide_${docPrId}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      `<pic:nvPicPr><pic:cNvPr id="${docPrId + 9000}" name="Guide_${docPrId}.png"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    return DocxXmlParts.pXml(drawing, { align: 'center', before: 20, after: 0, line: 220 });
  }

  return { buildQuestionHint, renderUpsideDownGuidePng, exactBannerImageParagraphXml };
})();

window.DictGuidePng = DictGuidePng;
