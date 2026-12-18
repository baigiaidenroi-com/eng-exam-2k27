/**
 * 10h5_dict_guide_png.js - Section Hướng Dẫn Tư Duy Từ Điển (KHÔNG ĐÁP ÁN) In Ngược 180° (v5.3)
 * - Dùng chung trên CẢ Phiếu Học Sinh lẫn Bản Giáo Viên để đồng bộ hướng dẫn trên lớp.
 * - Dùng PedagogyEngine (hideKey=true): ① NHÌN THẤY & DỰ ĐOÁN -> ② LOẠI BỎ -> ③ BẪY BIẾN ĐỔI.
 */

const DictGuidePng = (function () {
  function buildQuestionHint(entry, qObj) {
    if (window.PedagogyEngine && PedagogyEngine.analyzeDictPedagogy) {
      return PedagogyEngine.analyzeDictPedagogy(entry, qObj, true).compactHint;
    }
    const wc = String(qObj.a || '').trim().split(/\s+/).filter(Boolean).length;
    return `① Cần điền ${wc} từ. ② Dò cụm in đậm đúng nghĩa. ③ Kiểm tra chia thì/sở hữu.`;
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

  function renderUpsideDownGuidePng(dictEntries, opts) {
    const W = 2315; // 19.6 cm @ 300 DPI
    const items = [];
    let qn = 1;
    (dictEntries || []).forEach((e) => {
      (e.q || []).forEach((qObj) => {
        items.push({ qNum: qn, word: e.word.toUpperCase(), hint: buildQuestionHint(e, qObj) });
        qn++;
      });
    });

    const twoCol = items.length >= 7;
    const bodyFontPx = twoCol ? 38 : 40;
    const lineH = twoCol ? 48 : 51;
    const padX = 44;
    const colGap = 42;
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

    const topBarH = 68;
    const ruleBarH = 56;
    const footH = 42;
    let bodyH = 0;

    if (!twoCol) {
      wrappedItems.forEach((wi) => { bodyH += wi.lines.length * lineH + 12; });
    } else {
      const half = Math.ceil(wrappedItems.length / 2);
      const hL = wrappedItems.slice(0, half).reduce((a, wi) => a + wi.lines.length * lineH + 10, 0);
      const hR = wrappedItems.slice(half).reduce((a, wi) => a + wi.lines.length * lineH + 10, 0);
      bodyH = Math.max(hL, hR);
    }

    const H = topBarH + ruleBarH + bodyH + footH + 30;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-W / 2, -H / 2);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 6, W - 12, topBarH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Times New Roman", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('HƯỚNG DẪN TƯ DUY & SUY LUẬN TỪ ĐIỂN (KHÔNG ĐÁP ÁN — TỰ LÀM TRƯỚC KHI LẬT XEM)', padX, 6 + topBarH / 2);

    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(6, 6 + topBarH, W - 12, ruleBarH);
    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 36px "Times New Roman", Arial, sans-serif';
    ctx.fillText('QUY TRÌNH 3 BƯỚC:  ① NHÌN THẤY & DỰ ĐOÁN từ loại   →   ② LOẠI BỎ cụm sai   →   ③ KIỂM TRA BẪY BIẾN ĐỔI!', padX, 6 + topBarH + ruleBarH / 2);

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
      return y + (twoCol ? 10 : 12);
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
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX + colW + colGap / 2, startY - 20);
      ctx.lineTo(padX + colW + colGap / 2, H - footH - 12);
      ctx.stroke();
    }

    const brand = String((opts && opts.brandText) || '').trim();
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 32px "Times New Roman", Arial, sans-serif';
    ctx.fillText(
      (brand ? (brand + '  ·  ') : '') + 'Mẹo: Tự suy luận xong mới xem Ảnh Giải Zalo cuối tuần để nhớ sâu hơn!',
      padX, H - 22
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
    return DocxXmlParts.pXml(drawing, { align: 'center', before: 20, after: 0, line: 240 });
  }

  return { buildQuestionHint, renderUpsideDownGuidePng, exactBannerImageParagraphXml };
})();

window.DictGuidePng = DictGuidePng;
