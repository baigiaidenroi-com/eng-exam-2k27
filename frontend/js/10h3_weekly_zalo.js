/**
 * 10h3_weekly_zalo.js - Xuất Gói 4 Ảnh Giải Zalo HD 1080px Theo Đúng Tầng Xoắn Ốc (v5.0)
 * - Ảnh 1 & 2: Giải Phần A (9 câu Trắc nghiệm — 5 câu + 4 câu, tách đôi không kèm 3 phương án nhiễu).
 * - Ảnh 3: Giải Phần B (4–5 câu Đặc thù đúng Tầng Lớp 6/7/8/9: Nối Nghĩa / Nối Đồng nghĩa / Tình huống->Hình / Tự điền Từ khóa).
 * - Ảnh 4: Giải Mặt 2 (3–4 Mục Từ điển Oxford nửa Unit — Đáp án Đậm Đỏ + Giải thích ngữ pháp).
 * - Nướng sẵn Thương hiệu & Watermark chéo vào điểm ảnh PNG để bảo vệ chất xám tuyệt đối!
 */

const WeeklyZalo = (function () {
  const IMG_W = 1080;

  function loadImg(dataUrl) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Lỗi đọc ảnh khi vẽ thẻ Zalo Phần B.'));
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

  function buildPartBHeadline(partB, ansObj) {
    if (partB.mode === 'MATCH_EN') return `★ CÂU ${ansObj.qNum} → NỐI [${ansObj.answerLetter}]: ${ansObj.answerText}`;
    if (partB.mode === 'MATCH_SYN') return `★ CÂU ${ansObj.qNum} → NỐI [${ansObj.answerLetter}] (ĐỒNG NGHĨA): ${ansObj.answerText}`;
    if (partB.mode === 'REVERSE_IMG') return `★ CÂU ${ansObj.qNum} → CHỌN HÌNH [${ansObj.answerLetter}] (${ansObj.sign.code})`;
    return `★ CÂU ${ansObj.qNum} → TỪ KHÓA ĐÚNG: ${ansObj.phrase}`;
  }

  function measureCardH(ctx, partB, ansObj) {
    const maxW = IMG_W - 252;
    let h = 34;
    ctx.font = 'bold 23px Arial, sans-serif';
    h += wrapLines(ctx, buildPartBHeadline(partB, ansObj), maxW).length * 30 + 6;
    ctx.font = 'bold 21px Arial, sans-serif';
    h += wrapLines(ctx, `${ansObj.sign.en} — ${ansObj.sign.vi}`, maxW).length * 28;
    if (partB.mode === 'REVERSE_IMG' && ansObj.situation) {
      ctx.font = 'italic 20px Arial, sans-serif';
      h += wrapLines(ctx, 'Tình huống: ' + ansObj.situation, maxW).length * 26 + 4;
    }
    if (Array.isArray(ansObj.sign.syn) && ansObj.sign.syn.length) {
      ctx.font = 'italic 20px Arial, sans-serif';
      h += wrapLines(ctx, 'Đồng nghĩa: ' + ansObj.sign.syn.join(' · '), maxW).length * 26 + 4;
    }
    if (ansObj.sign.trap) {
      ctx.font = '20px Arial, sans-serif';
      h += wrapLines(ctx, 'Mẹo nhớ: ' + ansObj.sign.trap, maxW).length * 26 + 8;
    }
    return Math.max(202, h + 26);
  }

  async function renderPartBZaloPng(packet, answersSlice, partPageIdx, partTotalPages, opts) {
    const partB = packet.partB;
    const wk = packet.weekInfo;
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const hdrTitle = `ĐÁP ÁN PHẦN B (${packet.tierInfo.shortName.toUpperCase()})${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (${partPageIdx}/${partTotalPages})`;
    const hdrSub = `Khối ${packet.grade} · HK${wk.sem} · Tuần ${wk.weekInSem} (Unit ${wk.unit}${wk.part}) · ${brand}`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const heights = answersSlice.map((a) => measureCardH(pCtx, partB, a));
    probe.width = 0;

    const topH = 112;
    const botH = 56;
    const gap = 16;
    const totalH = topH + heights.reduce((acc, v) => acc + v + gap, 0) + botH + 18;

    const cv = document.createElement('canvas');
    cv.width = IMG_W;
    cv.height = totalH;
    const ctx = cv.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, IMG_W, totalH);

    // Subtle baked watermark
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
    ctx.font = 'bold 27px Arial, sans-serif';
    ctx.fillText(hdrTitle, 30, 48);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(hdrSub, 30, 86);

    let y = topH + 18;
    const maxW = IMG_W - 252;
    for (let i = 0; i < answersSlice.length; i++) {
      const a = answersSlice[i];
      const ch = heights[i];

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, y, IMG_W - 48, ch);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, IMG_W - 48, ch);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(24, y, 8, ch);

      const png = await QcvnSvg.renderSignToPng(a.sign, 220);
      const im = await loadImg(png.dataUrl);
      ctx.drawImage(im, 48, y + 24, 150, 150);

      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(48, y + ch - 34, 150, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CÂU ${a.qNum} · ${a.sign.code}`, 123, y + ch - 15);
      ctx.textAlign = 'left';

      const tx = 222;
      let ty = y + 36;

      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 23px Arial, sans-serif';
      wrapLines(ctx, buildPartBHeadline(partB, a), maxW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 30; });

      ty += 4;
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 21px Arial, sans-serif';
      wrapLines(ctx, `${a.sign.en} — ${a.sign.vi}`, maxW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 28; });

      if (partB.mode === 'REVERSE_IMG' && a.situation) {
        ty += 3;
        ctx.fillStyle = '#0f172a';
        ctx.font = 'italic 20px Arial, sans-serif';
        wrapLines(ctx, 'Tình huống: ' + a.situation, maxW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 26; });
      }

      if (Array.isArray(a.sign.syn) && a.sign.syn.length) {
        ty += 3;
        ctx.fillStyle = '#334155';
        ctx.font = 'italic 20px Arial, sans-serif';
        wrapLines(ctx, 'Đồng nghĩa: ' + a.sign.syn.join(' · '), maxW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 26; });
      }

      if (a.sign.trap) {
        ty += 3;
        ctx.fillStyle = '#92400e';
        ctx.font = '20px Arial, sans-serif';
        wrapLines(ctx, 'Mẹo nhớ: ' + a.sign.trap, maxW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 26; });
      }

      y += ch + gap;
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, totalH - botH, IMG_W, botH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(`${brand}  |  Đáp án Phần B (Xoắn Ốc Tầng ${packet.tierInfo.tier})  |  ${nowGmt7()}`, 30, totalH - 21);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes };
  }

  async function exportWeeklyZaloPack(packet, opts, onStep) {
    const wk = packet.weekInfo;
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const tag = `L${packet.grade}_HK${wk.sem}_T${wk.weekInSem}_U${wk.unit}${wk.part}`;
    const files = [];

    if (packet.partB.mode === 'PLAIN_MCQ') {
      const allS = packet.allSigns;
      const pages = Math.ceil(allS.length / 5);
      for (let p = 0; p < pages; p++) {
        if (onStep) onStep(p + 1, pages + 1, `Ảnh Zalo Biển báo ${p + 1}/${pages}`);
        const chunk = allS.slice(p * 5, (p + 1) * 5);
        const r = await ZaloExporter.renderSinglePagePng(chunk, p * 5 + 1, p + 1, pages, opts);
        files.push({ path: `1_Zalo_BienBao_${tag}_${p + 1}of${pages}_${stamp}.png`, bytes: r.bytes });
      }
    } else {
      // Image 1: Part A (6 MCQ: Câu 1–6)
      if (onStep) onStep(1, 4, 'Ảnh 1/4: Biển báo Phần A (Câu 1–6)');
      const r1 = await ZaloExporter.renderSinglePagePng(packet.partA, 1, 1, 1, opts);
      files.push({ path: `1_Zalo_BienBao_PhanA_${tag}_${stamp}.png`, bytes: r1.bytes });

      // Image 2 & 3: Part B (7–8 Tier-specific items split cleanly 4 + 3/4)
      const ansB = packet.partB.answers || [];
      const midB = Math.ceil(ansB.length / 2);
      if (onStep) onStep(2, 4, `Ảnh 2/4: Phần B (${packet.tierInfo.shortName} · 1/2)`);
      const r2 = await renderPartBZaloPng(packet, ansB.slice(0, midB), 1, 2, opts);
      files.push({ path: `2_Zalo_BienBao_PhanB_1of2_Tang${packet.tierInfo.tier}_${tag}_${stamp}.png`, bytes: r2.bytes });

      if (onStep) onStep(3, 4, `Ảnh 3/4: Phần B (${packet.tierInfo.shortName} · 2/2)`);
      const r3 = await renderPartBZaloPng(packet, ansB.slice(midB), 2, 2, opts);
      files.push({ path: `3_Zalo_BienBao_PhanB_2of2_Tang${packet.tierInfo.tier}_${tag}_${stamp}.png`, bytes: r3.bytes });
    }

    // Image 4: Oxford Dictionary (3 or 4 entries)
    if (onStep) onStep(files.length + 1, files.length + 1, `Ảnh cuối: Từ điển Oxford (${packet.dicts.length} từ)`);
    const rD = OxDictZalo.renderPage(packet.dicts, 1, 1, 1, opts);
    files.push({ path: `4_Zalo_TuDien_Oxford_${tag}_${stamp}.png`, bytes: rD.bytes });

    const zipBlob = ZipEngine.buildStoreZip(files, 'application/zip');
    const zipName = `Zalo_Combo_${tag}_${files.length}AnhHD_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    ObsLogger.logActivity('WEEKLY_COMBO_ZALO', `Đã xuất ${zipName} (${files.length} ảnh HD)`);
    return { fileName: zipName, count: files.length };
  }

  return { exportWeeklyZaloPack };
})();

window.WeeklyZalo = WeeklyZalo;
