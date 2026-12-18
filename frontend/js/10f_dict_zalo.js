/**
 * 10f_dict_zalo.js - Xuất Ảnh Giải Từ Điển Oxford Zalo HD 1080px Theo Tư Duy 4 Bước (v5.3)
 * - 2 mục từ (= 4 câu) / ảnh dọc siêu nét:
 *     ① NHÌN THẤY & DỰ ĐOÁN  ->  ② LOẠI BỎ  ->  ③ CHỐT ĐÁP ÁN (ĐẬM ĐỎ)  ->  ④ DỊCH.
 */

const OxDictZalo = (function () {
  const PER_IMAGE = 2;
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

  function measureEntryCard(ctx, entry) {
    const maxW = IMG_W - 104;
    let h = 88;
    (entry.q || []).forEach((qObj) => {
      const ped = window.PedagogyEngine ? PedagogyEngine.analyzeDictPedagogy(entry, qObj, false) : { step1: '', step2: '', step3: qObj.a, step4: '' };
      h += 34;
      ctx.font = 'bold 19px Arial, sans-serif';
      h += wrapLines(ctx, '① NHÌN THẤY & DỰ ĐOÁN: ' + ped.step1, maxW).length * 26 + 6;
      ctx.font = '19px Arial, sans-serif';
      h += wrapLines(ctx, '② LOẠI BỎ: ' + ped.step2, maxW).length * 25 + 6;
      ctx.font = 'bold 21px Arial, sans-serif';
      h += wrapLines(ctx, '③ CHỐT ĐÁP ÁN: ' + ped.step3, maxW).length * 28 + 8;
      if (ped.step4) {
        ctx.font = '20px Arial, sans-serif';
        h += wrapLines(ctx, '④ DỊCH: ' + ped.step4, maxW).length * 27 + 16;
      }
      h += 12;
    });
    return h + 14;
  }

  function renderPage(chunk, startQNum, pageIdx, totalPages, opts) {
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const gNum = (chunk[0] && chunk[0].grade) || 9;
    const title = `PHÂN TÍCH TƯ DUY TỪ ĐIỂN LỚP ${gNum}${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (Ảnh ${pageIdx}/${totalPages})`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const heights = chunk.map((e) => measureEntryCard(pCtx, e));
    probe.width = 0;

    const topH = 114;
    const bannerH = 54;
    const botH = 54;
    const gap = 18;
    const totalH = topH + bannerH + heights.reduce((a, b) => a + b + gap, 0) + botH + 22;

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
    ctx.font = 'bold 29px Arial, sans-serif';
    ctx.fillText(title, 30, 46);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`Phương pháp 4 bước tự suy luận (Học cách làm, không học vẹt) · ${brand}`, 30, 86);

    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(0, topH, IMG_W, bannerH);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText('QUY TRÌNH:  ① Nhìn dấu hiệu & Dự đoán  →  ② Loại cụm sai  →  ③ Chốt & Đổi dạng  →  ④ Dịch', 46, topH + 34);

    let y = topH + bannerH + 18;
    let qCur = startQNum;
    const maxW = IMG_W - 104;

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

      let ty = y + 36;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.fillText(`${e.word.toUpperCase()} (${e.pos})  ·  BrE ${e.bre}`, 48, ty);

      ty += 30;
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText(`Nghĩa gốc: ${e.vi}   |   Unit ${e.unit} · Mức ${e.level}${e.xref ? (' · ' + e.xref) : ''}`, 48, ty);
      ty += 16;

      (e.q || []).forEach((qObj) => {
        const ped = window.PedagogyEngine ? PedagogyEngine.analyzeDictPedagogy(e, qObj, false) : { step1: '', step2: '', step3: qObj.a, step4: '' };

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(46, ty - 6, IMG_W - 92, 32);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px Arial, sans-serif';
        ctx.fillText(`▸ CÂU ${qCur} — PHÂN TÍCH TƯ DUY TỪNG BƯỚC:`, 56, ty + 16);
        ty += 36;

        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 19px Arial, sans-serif';
        wrapLines(ctx, '① NHÌN THẤY & DỰ ĐOÁN: ' + ped.step1, maxW).forEach((ln) => { ctx.fillText(ln, 54, ty + 14); ty += 26; });
        ty += 6;

        ctx.fillStyle = '#b45309';
        ctx.font = '19px Arial, sans-serif';
        wrapLines(ctx, '② LOẠI BỎ: ' + ped.step2, maxW).forEach((ln) => { ctx.fillText(ln, 54, ty + 14); ty += 25; });
        ty += 6;

        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 21px Arial, sans-serif';
        wrapLines(ctx, '③ CHỐT ĐÁP ÁN: ' + ped.step3, maxW).forEach((ln) => { ctx.fillText(ln, 54, ty + 15); ty += 28; });
        ty += 8;

        if (ped.step4) {
          const gLines = wrapLines(ctx, '④ DỊCH: ' + ped.step4, maxW);
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(46, ty - 4, IMG_W - 92, gLines.length * 27 + 10);
          ctx.fillStyle = '#065f46';
          ctx.font = '20px Arial, sans-serif';
          gLines.forEach((ln) => { ctx.fillText(ln, 54, ty + 18); ty += 27; });
          ty += 16;
        }
        ty += 12;
        qCur++;
      });

      y += ch + gap;
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, totalH - botH, IMG_W, botH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`${brand}  |  Giải Tư Duy Từ Điển Zalo (chống lộ đề trống)  |  ${nowGmt7()}`, 30, totalH - 20);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes, nextQ: qCur };
  }

  async function exportZaloImages(entries, opts, onStep) {
    if (!entries || !entries.length) throw new Error('Không có mục từ điển nào để xuất ảnh Zalo.');
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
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
