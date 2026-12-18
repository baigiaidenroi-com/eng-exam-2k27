/**
 * 11e3_zalo_exporter.js - 1-Click HD Zalo Answer Key PNG Exporter (1080px Mobile-First)
 * Split-Asset Anti-Leak Architecture:
 * - Prints ONLY: Question # + Code + Full-Color Sign + BOLD RED Answer + Correct Option Text
 *   + UPPERCASE EN/VI + Full Synonyms + Giải thích/Mẹo nhớ (NO wrong distractors!).
 * - Bakes Brand-Lock header/footer & subtle diagonal watermark directly into PNG pixels.
 */

const ZaloExporter = (function () {
  const PER_IMAGE = 5;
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
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);
    return lines;
  }

  function measureCardHeight(ctx, sign) {
    const textW = IMG_W - 250;
    let h = 34;
    ctx.font = 'bold 24px Arial, sans-serif';
    h += wrapLines(ctx, `${sign.en}`, textW).length * 30;
    ctx.font = 'bold 21px Arial, sans-serif';
    h += wrapLines(ctx, `${sign.vi}`, textW).length * 27;
    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(sign.ans);
    const ansTxt = ansIdx >= 0 ? (sign.opts[ansIdx] || '') : '';
    ctx.font = 'bold 22px Arial, sans-serif';
    h += wrapLines(ctx, `ĐÁP ÁN ${sign.ans}: ${ansTxt}`, textW).length * 29 + 8;
    const synLine = Array.isArray(sign.syn) && sign.syn.length ? ('Đồng nghĩa: ' + sign.syn.join(' · ')) : '';
    if (synLine) {
      ctx.font = 'italic 20px Arial, sans-serif';
      h += wrapLines(ctx, synLine, textW).length * 26 + 4;
    }
    if (sign.trap) {
      ctx.font = '20px Arial, sans-serif';
      h += wrapLines(ctx, 'Mẹo nhớ: ' + sign.trap, textW).length * 26 + 8;
    }
    return Math.max(198, h + 26);
  }

  async function renderSinglePagePng(chunk, startNum, pageIdx, totalPages, opts) {
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const headerTitle = `ĐÁP ÁN & GIẢI THÍCH BIỂN BÁO${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (Ảnh ${pageIdx}/${totalPages})`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const heights = chunk.map((s) => measureCardHeight(pCtx, s));
    probe.width = 0;

    const topH = 112;
    const botH = 58;
    const gap = 18;
    const totalH = topH + heights.reduce((a, b) => a + b + gap, 0) + botH + 16;

    const cv = document.createElement('canvas');
    cv.width = IMG_W;
    cv.height = totalH;
    const ctx = cv.getContext('2d');

    // Background
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, IMG_W, totalH);

    // Subtle diagonal watermark baked into pixels
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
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

    // Top Header Bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, IMG_W, topH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px Arial, sans-serif';
    ctx.fillText(headerTitle, 32, 48);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillText(`Biên soạn độc quyền: ${brand}  ·  Học sinh tự chấm bút đỏ & ghi lại các câu sai`, 32, 86);

    let y = topH + 18;
    for (let i = 0; i < chunk.length; i++) {
      const s = chunk[i];
      const ch = heights[i];
      const qNum = startNum + i;

      // White card box
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, y, IMG_W - 48, ch);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, IMG_W - 48, ch);

      // Left red accent bar
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(24, y, 8, ch);

      // Sign PNG
      const png = await QcvnSvg.renderSignToPng(s, 220);
      const im = await loadImg(png.dataUrl);
      ctx.drawImage(im, 48, y + 26, 152, 152);

      // Question number badge under sign
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(48, y + ch - 34, 152, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CÂU ${qNum} · ${s.code}`, 124, y + ch - 15);
      ctx.textAlign = 'left';

      // Right text column
      const tx = 222;
      const maxW = IMG_W - 252;
      let ty = y + 36;

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px Arial, sans-serif';
      wrapLines(ctx, String(s.en || '').toUpperCase(), maxW).forEach((ln) => {
        ctx.fillText(ln, tx, ty);
        ty += 30;
      });

      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 21px Arial, sans-serif';
      wrapLines(ctx, String(s.vi || '').toUpperCase(), maxW).forEach((ln) => {
        ctx.fillText(ln, tx, ty);
        ty += 27;
      });

      ty += 4;
      const ansIdx = ['A', 'B', 'C', 'D'].indexOf(s.ans);
      const ansTxt = ansIdx >= 0 ? (s.opts[ansIdx] || '') : '';
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 22px Arial, sans-serif';
      wrapLines(ctx, `★ ĐÁP ÁN ${s.ans}: ${ansTxt}`, maxW).forEach((ln) => {
        ctx.fillText(ln, tx, ty);
        ty += 29;
      });

      if (Array.isArray(s.syn) && s.syn.length) {
        ty += 3;
        ctx.fillStyle = '#334155';
        ctx.font = 'italic 20px Arial, sans-serif';
        wrapLines(ctx, 'Đồng nghĩa: ' + s.syn.join(' · '), maxW).forEach((ln) => {
          ctx.fillText(ln, tx, ty);
          ty += 26;
        });
      }

      if (s.trap) {
        ty += 3;
        ctx.fillStyle = '#92400e';
        ctx.font = '20px Arial, sans-serif';
        wrapLines(ctx, 'Mẹo nhớ: ' + s.trap, maxW).forEach((ln) => {
          ctx.fillText(ln, tx, ty);
          ty += 26;
        });
      }

      y += ch + gap;
    }

    // Footer bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, totalH - botH, IMG_W, botH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(`${brand}  |  Bản giải đáp án Zalo (không kèm phương án nhiễu)  |  ${nowGmt7()}`, 32, totalH - 22);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes, dataUrl };
  }

  async function exportZaloKeyImages(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Không có biển báo nào để xuất ảnh Zalo.');
    const totalPages = Math.ceil(signs.length / PER_IMAGE);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const cls = String(opts.classTag || 'Lop').replace(/[^a-zA-Z0-9_-]/g, '');
    const outFiles = [];

    for (let p = 0; p < totalPages; p++) {
      if (onStep) onStep(p + 1, totalPages, `Ảnh Zalo ${p + 1}/${totalPages}`);
      const chunk = signs.slice(p * PER_IMAGE, (p + 1) * PER_IMAGE);
      const rendered = await renderSinglePagePng(chunk, p * PER_IMAGE + 1, p + 1, totalPages, opts);
      outFiles.push({
        path: `Zalo_Giai_${cls}_${p + 1}of${totalPages}_${stamp}.png`,
        bytes: rendered.bytes,
        dataUrl: rendered.dataUrl
      });
    }

    // If <= 3 images, download PNGs directly for instant drag-and-drop into Zalo! If > 3, package into 1 ZIP.
    if (outFiles.length <= 3) {
      for (let i = 0; i < outFiles.length; i++) {
        const blob = new Blob([outFiles[i].bytes], { type: 'image/png' });
        QcvnDocx.downloadBlob(blob, outFiles[i].path);
        if (i < outFiles.length - 1) await new Promise((r) => setTimeout(r, 350));
      }
      ObsLogger.logActivity('ZALO_PNG', `Đã xuất ${outFiles.length} ảnh giải Zalo HD (${signs.length} câu).`);
      return { count: outFiles.length, mode: 'PNG', fileName: outFiles[0].path };
    }

    const zipBlob = ZipEngine.buildStoreZip(outFiles.map((f) => ({ path: f.path, bytes: f.bytes })), 'application/zip');
    const zipName = `Zalo_Giai_${cls}_${signs.length}Cau_${outFiles.length}Anh_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    ObsLogger.logActivity('ZALO_ZIP', `Đã xuất gói ${zipName} (${outFiles.length} ảnh HD).`);
    return { count: outFiles.length, mode: 'ZIP', fileName: zipName };
  }

  return { exportZaloKeyImages, renderSinglePagePng };
})();

window.ZaloExporter = ZaloExporter;
