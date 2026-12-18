/**
 * 10f_dict_zalo.js - 1-Click HD 1080px Zalo Answer Key PNG Exporter for Oxford Dictionary Entries (v4.1)
 * Split-Asset Anti-Leak:
 * - Prints ONLY: Word + IPA + Vietnamese meaning + BOLD RED Answers (Câu 1, 2...) + Grammar Explanation
 *   (Does NOT reprint full blank sentences or dictionary entries to prevent easy redistribution).
 * - Bakes Brand-Lock & diagonal watermark directly into PNG pixels.
 */

const OxDictZalo = (function () {
  const PER_IMAGE = 5;
  const IMG_W = 1080;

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

  function measureHeight(ctx, entry) {
    const maxW = IMG_W - 96;
    let h = 84;
    (entry.q || []).forEach((qObj) => {
      ctx.font = 'bold 23px Arial, sans-serif';
      h += wrapLines(ctx, `Câu 99: ${qObj.a}`, maxW).length * 30;
      ctx.font = '20px Arial, sans-serif';
      h += wrapLines(ctx, `↳ ${qObj.n || ''}`, maxW - 20).length * 26 + 12;
    });
    return h + 20;
  }

  function renderPage(chunk, startQNum, pageIdx, totalPages, opts) {
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const gNum = (chunk[0] && chunk[0].grade) || 6;
    const title = `ĐÁP ÁN TỪ ĐIỂN OXFORD LỚP ${gNum}${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (Ảnh ${pageIdx}/${totalPages})`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const heights = chunk.map((e) => measureHeight(pCtx, e));
    probe.width = 0;

    const topH = 112;
    const botH = 56;
    const gap = 16;
    const totalH = topH + heights.reduce((a, b) => a + b + gap, 0) + botH + 16;

    const cv = document.createElement('canvas');
    cv.width = IMG_W;
    cv.height = totalH;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, IMG_W, totalH);

    // Diagonal watermark baked into pixels
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
    ctx.font = 'bold 42px Arial, sans-serif';
    ctx.textAlign = 'center';
    for (let wy = 230; wy < totalH; wy += 340) {
      ctx.save();
      ctx.translate(IMG_W / 2, wy);
      ctx.rotate(-0.36);
      ctx.fillText(brand.toUpperCase(), 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // Header
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, IMG_W, topH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(title, 32, 48);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`Biên soạn độc quyền: ${brand}  ·  Tự chấm bút đỏ & chép lại cụm 2–3 từ bị sai`, 32, 86);

    let y = topH + 18;
    let qCur = startQNum;
    const maxW = IMG_W - 96;

    for (let i = 0; i < chunk.length; i++) {
      const e = chunk[i];
      const ch = heights[i];

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, y, IMG_W - 48, ch);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, IMG_W - 48, ch);

      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(24, y, 8, ch);

      // Word header line
      let ty = y + 36;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px Arial, sans-serif';
      const head = `${e.word.toUpperCase()} (${e.pos})  ·  BrE ${e.bre}`;
      ctx.fillText(head, 48, ty);

      ty += 30;
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 21px Arial, sans-serif';
      ctx.fillText(`Nghĩa: ${e.vi}   |   Unit ${e.unit} · Mức ${e.level}${e.xref ? (' · ' + e.xref) : ''}`, 48, ty);
      ty += 12;

      ctx.strokeStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(48, ty);
      ctx.lineTo(IMG_W - 48, ty);
      ctx.stroke();
      ty += 28;

      (e.q || []).forEach((qObj) => {
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 23px Arial, sans-serif';
        wrapLines(ctx, `★ Câu ${qCur}:  ${qObj.a}`, maxW).forEach((ln) => {
          ctx.fillText(ln, 48, ty);
          ty += 30;
        });
        if (qObj.n) {
          ctx.fillStyle = '#334155';
          ctx.font = '20px Arial, sans-serif';
          wrapLines(ctx, `↳ ${qObj.n}`, maxW - 18).forEach((ln) => {
            ctx.fillText(ln, 66, ty);
            ty += 26;
          });
        }
        ty += 8;
        qCur++;
      });

      y += ch + gap;
    }

    // Footer
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, totalH - botH, IMG_W, botH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(`${brand}  |  Đáp án Từ điển Zalo (không kèm đề trống)  |  ${nowGmt7()}`, 32, totalH - 21);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes, nextQ: qCur };
  }

  async function exportZaloImages(entries, opts, onStep) {
    if (!entries || !entries.length) throw new Error('Không có mục từ điển nào để xuất ảnh Zalo.');
    const totalPages = Math.ceil(entries.length / PER_IMAGE);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const cls = String(opts.classTag || ('Lop' + (entries[0].grade || 6))).replace(/[^a-zA-Z0-9_-]/g, '');
    const outFiles = [];
    let qCounter = 1;

    for (let p = 0; p < totalPages; p++) {
      if (onStep) onStep(p + 1, totalPages, `Ảnh Zalo Từ điển ${p + 1}/${totalPages}`);
      const chunk = entries.slice(p * PER_IMAGE, (p + 1) * PER_IMAGE);
      const rendered = renderPage(chunk, qCounter, p + 1, totalPages, opts);
      qCounter = rendered.nextQ;
      outFiles.push({ path: `Zalo_TuDien_${cls}_${p + 1}of${totalPages}_${stamp}.png`, bytes: rendered.bytes });
    }

    if (outFiles.length <= 3) {
      for (let i = 0; i < outFiles.length; i++) {
        QcvnDocx.downloadBlob(new Blob([outFiles[i].bytes], { type: 'image/png' }), outFiles[i].path);
        if (i < outFiles.length - 1) await new Promise((r) => setTimeout(r, 350));
      }
      return { count: outFiles.length, mode: 'PNG' };
    }
    const zipBlob = ZipEngine.buildStoreZip(outFiles, 'application/zip');
    const zipName = `Zalo_TuDien_${cls}_${entries.length}Tu_${outFiles.length}Anh_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    return { count: outFiles.length, mode: 'ZIP' };
  }

  return { exportZaloImages, renderPage };
})();

window.OxDictZalo = OxDictZalo;
