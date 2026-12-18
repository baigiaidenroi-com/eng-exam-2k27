/**
 * 11e3_zalo_exporter.js - Xuất Ảnh Giải Biển Báo Zalo HD 1080px Súc Tích & Đích Danh Từng Câu Sai (v5.4)
 * - 3 câu/ảnh dọc siêu nét:
 *   ★ CÂU X → ĐÁP ÁN ĐÚNG: A/B/C/D + nội dung câu đúng
 *   📐 Công thức nhận diện · ✂️ Dịch (theo cụm)
 *   ❌ Loại 3 câu sai đích danh (Loại A vì..., Loại B vì..., Loại D vì...) — súc tích, không chung chung!
 *   💡 Mẹo nhớ · 🔄 Đồng nghĩa (cách nhau bằng dấu =)
 */

const ZaloExporter = (function () {
  const PER_IMAGE = 3;
  const IMG_W = 1080;

  function loadImg(dataUrl) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Lỗi đọc ảnh khi vẽ thẻ Zalo.'));
      im.src = dataUrl;
    });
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

  function buildSignData(sign) {
    const info = window.SignPedagogy
      ? SignPedagogy.analyzeSignFull(sign)
      : { visualFormula: '', chunkGloss: '', wrongReasons: [], memoryTip: sign.trap || '', synEq: (sign.syn || []).join(' = ') };
    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(sign.ans);
    const ansTxt = ansIdx >= 0 ? (sign.opts[ansIdx] || '') : '';
    const synLine = info.synEq ? ('Đồng nghĩa: ' + info.synEq) : '';
    return { info, ansTxt, synLine };
  }

  function measureCardHeight(ctx, sign) {
    const topW = IMG_W - 256;
    const fullW = IMG_W - 104;
    const { info, ansTxt, synLine } = buildSignData(sign);

    let rightH = 26;
    ctx.font = 'bold 23px Arial, sans-serif';
    rightH += wrapLines(ctx, `★ ĐÁP ÁN ĐÚNG: CÂU ${sign.ans}`, topW).length * 29;
    ctx.font = 'bold 21px Arial, sans-serif';
    rightH += wrapLines(ctx, `${sign.ans}. ${ansTxt}`, topW).length * 27 + 6;
    ctx.font = 'bold 19px Arial, sans-serif';
    rightH += wrapLines(ctx, `${String(sign.en || '').toUpperCase()} — ${String(sign.vi || '').toUpperCase()}`, topW).length * 25 + 6;
    const topBlockH = Math.max(198, rightH + 10);

    let botH = 14;
    if (info.visualFormula) {
      ctx.font = 'bold 19px Arial, sans-serif';
      botH += wrapLines(ctx, '📐 ' + info.visualFormula, fullW).length * 26 + 10;
    }
    if (info.chunkGloss) {
      ctx.font = '20px Arial, sans-serif';
      botH += wrapLines(ctx, '✂️ DỊCH: ' + info.chunkGloss, fullW).length * 27 + 12;
    }
    if (info.wrongReasons && info.wrongReasons.length) {
      ctx.font = '19px Arial, sans-serif';
      info.wrongReasons.forEach((w) => {
        botH += wrapLines(ctx, w.line, fullW).length * 25 + 5;
      });
      botH += 8;
    }
    if (info.memoryTip) {
      ctx.font = '19px Arial, sans-serif';
      botH += wrapLines(ctx, '💡 Mẹo nhớ: ' + info.memoryTip, fullW).length * 25 + 8;
    }
    if (synLine) {
      ctx.font = 'italic 19px Arial, sans-serif';
      botH += wrapLines(ctx, '🔄 ' + synLine, fullW).length * 25 + 10;
    }
    return { total: topBlockH + botH + 18, topBlockH };
  }

  async function renderSinglePagePng(chunk, startNum, pageIdx, totalPages, opts) {
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const headerTitle = `GIẢI CHI TIẾT BIỂN BÁO${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (Ảnh ${pageIdx}/${totalPages})`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const metrics = chunk.map((s) => measureCardHeight(pCtx, s));
    probe.width = 0;

    const topH = 114;
    const botH = 56;
    const gap = 18;
    const totalH = topH + metrics.reduce((a, m) => a + m.total + gap, 0) + botH + 18;

    const cv = document.createElement('canvas');
    cv.width = IMG_W;
    cv.height = totalH;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, IMG_W, totalH);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.05)';
    ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center';
    for (let wy = 240; wy < totalH; wy += 360) {
      ctx.save();
      ctx.translate(IMG_W / 2, wy);
      ctx.rotate(-0.36);
      ctx.fillText(brand.toUpperCase(), 0, 0);
      ctx.restore();
    }
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, IMG_W, topH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(headerTitle, 30, 46);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`Chốt A/B/C/D · Dịch chi tiết · Loại đích danh từng câu sai · ${brand}`, 30, 86);

    let y = topH + 18;
    const topW = IMG_W - 256;
    const fullW = IMG_W - 104;

    for (let i = 0; i < chunk.length; i++) {
      const s = chunk[i];
      const ch = metrics[i].total;
      const topBlockH = metrics[i].topBlockH;
      const qNum = startNum + i;
      const { info, ansTxt, synLine } = buildSignData(s);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, y, IMG_W - 48, ch);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, IMG_W - 48, ch);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(24, y, 8, ch);

      const png = await QcvnSvg.renderSignToPng(s, 220);
      const im = await loadImg(png.dataUrl);
      ctx.drawImage(im, 48, y + 16, 148, 148);

      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(48, y + 168, 148, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CÂU ${qNum} · ${s.code}`, 122, y + 186);
      ctx.textAlign = 'left';

      let ty = y + 36;
      const tx = 220;
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 23px Arial, sans-serif';
      wrapLines(ctx, `★ CÂU ${qNum} → ĐÁP ÁN ĐÚNG: CÂU ${s.ans}`, topW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 29; });

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 21px Arial, sans-serif';
      wrapLines(ctx, `${s.ans}. ${ansTxt}`, topW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 27; });

      ty += 6;
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 19px Arial, sans-serif';
      wrapLines(ctx, `${String(s.en || '').toUpperCase()} — ${String(s.vi || '').toUpperCase()}`, topW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 25; });

      let by = y + topBlockH + 8;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, by - 8);
      ctx.lineTo(IMG_W - 44, by - 8);
      ctx.stroke();

      const bx = 50;
      if (info.visualFormula) {
        const fLines = wrapLines(ctx, '📐 ' + info.visualFormula, fullW);
        ctx.fillStyle = '#eff6ff';
        ctx.fillRect(44, by - 4, IMG_W - 88, fLines.length * 26 + 10);
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 19px Arial, sans-serif';
        fLines.forEach((ln) => { ctx.fillText(ln, bx, by + 18); by += 26; });
        by += 10;
      }
      if (info.chunkGloss) {
        const gLines = wrapLines(ctx, '✂️ DỊCH: ' + info.chunkGloss, fullW);
        ctx.fillStyle = '#ecfdf5';
        ctx.fillRect(44, by - 4, IMG_W - 88, gLines.length * 27 + 10);
        ctx.fillStyle = '#065f46';
        ctx.font = '20px Arial, sans-serif';
        gLines.forEach((ln) => { ctx.fillText(ln, bx, by + 19); by += 27; });
        by += 12;
      }
      if (info.wrongReasons && info.wrongReasons.length) {
        ctx.fillStyle = '#b45309';
        ctx.font = '19px Arial, sans-serif';
        info.wrongReasons.forEach((w) => {
          wrapLines(ctx, w.line, fullW).forEach((ln) => { ctx.fillText(ln, bx, by + 18); by += 25; });
          by += 5;
        });
        by += 8;
      }
      if (info.memoryTip) {
        ctx.fillStyle = '#334155';
        ctx.font = '19px Arial, sans-serif';
        wrapLines(ctx, '💡 Mẹo nhớ: ' + info.memoryTip, fullW).forEach((ln) => { ctx.fillText(ln, bx, by + 18); by += 25; });
        by += 8;
      }
      if (synLine) {
        ctx.fillStyle = '#1e40af';
        ctx.font = 'italic 19px Arial, sans-serif';
        wrapLines(ctx, '🔄 ' + synLine, fullW).forEach((ln) => { ctx.fillText(ln, bx, by + 18); by += 25; });
      }
      y += ch + gap;
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, totalH - botH, IMG_W, botH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`${brand}  |  Giải chi tiết Zalo (chống lộ đề)  |  ${nowGmt7()}`, 30, totalH - 21);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes, dataUrl };
  }

  async function exportZaloKeyImages(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Không có biển báo nào để xuất ảnh Zalo.');
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
    const totalPages = Math.ceil(signs.length / PER_IMAGE);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const cls = String(opts.classTag || 'Lop').replace(/[^a-zA-Z0-9_-]/g, '');
    const outFiles = [];

    for (let p = 0; p < totalPages; p++) {
      if (onStep) onStep(p + 1, totalPages, `Ảnh Zalo ${p + 1}/${totalPages}`);
      const chunk = signs.slice(p * PER_IMAGE, (p + 1) * PER_IMAGE);
      const rendered = await renderSinglePagePng(chunk, p * PER_IMAGE + 1, p + 1, totalPages, opts);
      outFiles.push({ path: `Zalo_Giai_${cls}_${p + 1}of${totalPages}_${stamp}.png`, bytes: rendered.bytes });
    }

    if (outFiles.length <= 3) {
      for (let i = 0; i < outFiles.length; i++) {
        QcvnDocx.downloadBlob(new Blob([outFiles[i].bytes], { type: 'image/png' }), outFiles[i].path);
        if (i < outFiles.length - 1) await new Promise((r) => setTimeout(r, 350));
      }
      return { count: outFiles.length, mode: 'PNG', fileName: outFiles[0].path };
    }
    const zipBlob = ZipEngine.buildStoreZip(outFiles, 'application/zip');
    const zipName = `Zalo_Giai_${cls}_${signs.length}Cau_${outFiles.length}Anh_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    return { count: outFiles.length, mode: 'ZIP', fileName: zipName };
  }

  return { exportZaloKeyImages, renderSinglePagePng };
})();

window.ZaloExporter = ZaloExporter;
