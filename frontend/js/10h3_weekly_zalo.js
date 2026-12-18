/**
 * 10h3_weekly_zalo.js - Gói Ảnh Giải Zalo Tuần Súc Tích & Đích Danh Từng Câu Sai (v5.4)
 * - Phần A (6 câu MCQ): ★ ĐÁP ÁN ĐÚNG: CÂU A/B/C/D + Loại đích danh 3 câu sai + ✂️ Dịch + Đồng nghĩa (=).
 * - Phần B (7–8 câu theo Tầng Lớp 6/7/8/9): Khớp đúng định dạng phiếu HS + phân tích cụ thể 3 bẫy sai + Đồng nghĩa (=).
 * - Từ điển Oxford (2 mục/ảnh): ① Công thức Word-Form -> ② Loại bỏ (dịch rõ cụm sai!) -> ③ Chốt -> ④ Dịch.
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
    if (partB.mode === 'MATCH_EN') return `★ CÂU ${ansObj.qNum} → ĐÁP ÁN ĐÚNG: CÂU ${ansObj.answerLetter} (${ansObj.answerText})`;
    if (partB.mode === 'MATCH_SYN') return `★ CÂU ${ansObj.qNum} → ĐÁP ÁN ĐÚNG: CÂU ${ansObj.answerLetter} (${ansObj.answerText})`;
    if (partB.mode === 'REVERSE_IMG') return `★ CÂU ${ansObj.qNum} → ĐÁP ÁN ĐÚNG: HÌNH [${ansObj.answerLetter}] (${ansObj.sign.code})`;
    return `★ CÂU ${ansObj.qNum} → ĐÁP ÁN ĐIỀN: ${ansObj.phrase} (Câu hỏi A/B/C/D: CÂU ${ansObj.sign.ans})`;
  }

  function buildPartBData(partB, a) {
    const info = window.SignPedagogy
      ? SignPedagogy.analyzeSignFull(a.sign)
      : { visualFormula: '', chunkGloss: '', wrongReasons: [], memoryTip: a.sign.trap || '', synEq: (a.sign.syn || []).join(' = ') };
    let glossLine = info.chunkGloss;
    if (partB.mode === 'REVERSE_IMG' && a.situation && window.PedagogyEngine) {
      glossLine = PedagogyEngine.glossChunkSentence(a.situation, '', '');
    } else if (partB.mode === 'RECALL_FILL' && window.PedagogyEngine) {
      glossLine = PedagogyEngine.glossChunkSentence(a.phrase, a.phrase, String(a.sign.vi || '').toLowerCase());
    }
    const synLine = info.synEq ? ('Đồng nghĩa: ' + info.synEq) : '';
    // For RECALL_FILL, show the 3 specific traps cleanly as bullet reasons without confusing paper letters
    const trapLines = (info.wrongReasons || []).map((w) =>
      partB.mode === 'RECALL_FILL'
        ? `❌ Bẫy sai hay gặp: nói "${w.snippet}"` + (w.vi ? ` (${w.vi})` : '') + ` → ${w.why}.`
        : w.line
    );
    return { info, glossLine, synLine, trapLines };
  }

  function measureCardH(ctx, partB, a) {
    const topW = IMG_W - 256;
    const fullW = IMG_W - 104;
    const { info, glossLine, synLine, trapLines } = buildPartBData(partB, a);

    let rH = 26;
    ctx.font = 'bold 22px Arial, sans-serif';
    rH += wrapLines(ctx, buildPartBHeadline(partB, a), topW).length * 29 + 6;
    ctx.font = 'bold 20px Arial, sans-serif';
    rH += wrapLines(ctx, `${a.sign.en} — ${a.sign.vi}`, topW).length * 26 + 6;
    const topBlockH = Math.max(198, rH + 10);

    let bH = 14;
    if (info.visualFormula) {
      ctx.font = 'bold 19px Arial, sans-serif';
      bH += wrapLines(ctx, '📐 ' + info.visualFormula, fullW).length * 26 + 10;
    }
    if (glossLine) {
      ctx.font = '20px Arial, sans-serif';
      bH += wrapLines(ctx, '✂️ DỊCH: ' + glossLine, fullW).length * 27 + 12;
    }
    if (trapLines.length) {
      ctx.font = '19px Arial, sans-serif';
      trapLines.forEach((tl) => { bH += wrapLines(ctx, tl, fullW).length * 25 + 5; });
      bH += 8;
    }
    if (info.memoryTip) {
      ctx.font = '19px Arial, sans-serif';
      bH += wrapLines(ctx, '💡 Mẹo nhớ: ' + info.memoryTip, fullW).length * 25 + 8;
    }
    if (synLine) {
      ctx.font = 'italic 19px Arial, sans-serif';
      bH += wrapLines(ctx, '🔄 ' + synLine, fullW).length * 25 + 10;
    }
    return { total: topBlockH + bH + 18, topBlockH };
  }

  async function renderPartBZaloPng(packet, answersSlice, partPageIdx, partTotalPages, opts) {
    const partB = packet.partB;
    const wk = packet.weekInfo;
    const brand = String(opts.brandText || '').trim() || 'ENG-EXAM STUDIO · TÀI LIỆU LƯU HÀNH NỘI BỘ';
    const cls = String(opts.classTag || '').trim();
    const hdrTitle = `GIẢI PHẦN B (${packet.tierInfo.shortName.toUpperCase()})${cls ? (' · LỚP ' + cls.toUpperCase()) : ''} (${partPageIdx}/${partTotalPages})`;
    const hdrSub = `Khối ${packet.grade} · HK${wk.sem} · Tuần ${wk.weekInSem} (Unit ${wk.unit}${wk.part}) · ${brand}`;

    const probe = document.createElement('canvas');
    probe.width = IMG_W;
    probe.height = 100;
    const pCtx = probe.getContext('2d');
    const metrics = answersSlice.map((a) => measureCardH(pCtx, partB, a));
    probe.width = 0;

    const topH = 114;
    const botH = 56;
    const gap = 18;
    const totalH = topH + metrics.reduce((acc, m) => acc + m.total + gap, 0) + botH + 18;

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
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(hdrTitle, 30, 46);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(hdrSub, 30, 86);

    let y = topH + 18;
    const topW = IMG_W - 256;
    const fullW = IMG_W - 104;

    for (let i = 0; i < answersSlice.length; i++) {
      const a = answersSlice[i];
      const ch = metrics[i].total;
      const topBlockH = metrics[i].topBlockH;
      const { info, glossLine, synLine, trapLines } = buildPartBData(partB, a);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, y, IMG_W - 48, ch);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, y, IMG_W - 48, ch);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(24, y, 8, ch);

      const png = await QcvnSvg.renderSignToPng(a.sign, 220);
      const im = await loadImg(png.dataUrl);
      ctx.drawImage(im, 48, y + 16, 148, 148);

      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(48, y + 168, 148, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CÂU ${a.qNum} · ${a.sign.code}`, 122, y + 186);
      ctx.textAlign = 'left';

      let ty = y + 36;
      const tx = 220;
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 22px Arial, sans-serif';
      wrapLines(ctx, buildPartBHeadline(partB, a), topW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 29; });

      ty += 6;
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 20px Arial, sans-serif';
      wrapLines(ctx, `${a.sign.en} — ${a.sign.vi}`, topW).forEach((ln) => { ctx.fillText(ln, tx, ty); ty += 26; });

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
      if (glossLine) {
        const gLines = wrapLines(ctx, '✂️ DỊCH: ' + glossLine, fullW);
        ctx.fillStyle = '#ecfdf5';
        ctx.fillRect(44, by - 4, IMG_W - 88, gLines.length * 27 + 10);
        ctx.fillStyle = '#065f46';
        ctx.font = '20px Arial, sans-serif';
        gLines.forEach((ln) => { ctx.fillText(ln, bx, by + 19); by += 27; });
        by += 12;
      }
      if (trapLines.length) {
        ctx.fillStyle = '#b45309';
        ctx.font = '19px Arial, sans-serif';
        trapLines.forEach((tl) => {
          wrapLines(ctx, tl, fullW).forEach((ln) => { ctx.fillText(ln, bx, by + 18); by += 25; });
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
    ctx.fillText(`${brand}  |  Giải Phần B (Tầng ${packet.tierInfo.tier})  |  ${nowGmt7()}`, 30, totalH - 21);

    const dataUrl = cv.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    cv.width = 0;
    cv.height = 0;
    return { bytes };
  }

  async function exportWeeklyZaloPack(packet, opts, onStep) {
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
    const wk = packet.weekInfo;
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const tag = `L${packet.grade}_HK${wk.sem}_T${wk.weekInSem}_U${wk.unit}${wk.part}`;
    const files = [];
    const dictPages = Math.ceil(packet.dicts.length / 2);

    if (packet.partB.mode === 'PLAIN_MCQ') {
      const allS = packet.allSigns;
      const pages = Math.ceil(allS.length / 3);
      for (let p = 0; p < pages; p++) {
        if (onStep) onStep(p + 1, pages + dictPages, `Ảnh Biển báo ${p + 1}/${pages}`);
        const chunk = allS.slice(p * 3, (p + 1) * 3);
        const r = await ZaloExporter.renderSinglePagePng(chunk, p * 3 + 1, p + 1, pages, opts);
        files.push({ path: `1_Zalo_BienBao_${tag}_${p + 1}of${pages}_${stamp}.png`, bytes: r.bytes });
      }
    } else {
      const totalSteps = 4 + dictPages;
      if (onStep) onStep(1, totalSteps, 'Ảnh 1: Biển báo Phần A (Câu 1–3)');
      const r1 = await ZaloExporter.renderSinglePagePng(packet.partA.slice(0, 3), 1, 1, 2, opts);
      files.push({ path: `1_Zalo_BienBao_PhanA_1of2_${tag}_${stamp}.png`, bytes: r1.bytes });

      if (onStep) onStep(2, totalSteps, 'Ảnh 2: Biển báo Phần A (Câu 4–6)');
      const r2 = await ZaloExporter.renderSinglePagePng(packet.partA.slice(3, 6), 4, 2, 2, opts);
      files.push({ path: `2_Zalo_BienBao_PhanA_2of2_${tag}_${stamp}.png`, bytes: r2.bytes });

      const ansB = packet.partB.answers || [];
      const midB = Math.ceil(ansB.length / 2);
      if (onStep) onStep(3, totalSteps, `Ảnh 3: Phần B (${packet.tierInfo.shortName} · 1/2)`);
      const r3 = await renderPartBZaloPng(packet, ansB.slice(0, midB), 1, 2, opts);
      files.push({ path: `3_Zalo_BienBao_PhanB_1of2_Tang${packet.tierInfo.tier}_${tag}_${stamp}.png`, bytes: r3.bytes });

      if (onStep) onStep(4, totalSteps, `Ảnh 4: Phần B (${packet.tierInfo.shortName} · 2/2)`);
      const r4 = await renderPartBZaloPng(packet, ansB.slice(midB), 2, 2, opts);
      files.push({ path: `4_Zalo_BienBao_PhanB_2of2_Tang${packet.tierInfo.tier}_${tag}_${stamp}.png`, bytes: r4.bytes });
    }

    let qCur = 1;
    for (let dp = 0; dp < dictPages; dp++) {
      const dChunk = packet.dicts.slice(dp * 2, (dp + 1) * 2);
      if (onStep) onStep(files.length + 1, files.length + (dictPages - dp), `Ảnh Từ điển Oxford ${dp + 1}/${dictPages}`);
      const rD = OxDictZalo.renderPage(dChunk, qCur, dp + 1, dictPages, opts);
      qCur = rD.nextQ;
      files.push({ path: `${files.length + 1}_Zalo_TuDien_Oxford_${dp + 1}of${dictPages}_${tag}_${stamp}.png`, bytes: rD.bytes });
    }

    const zipBlob = ZipEngine.buildStoreZip(files, 'application/zip');
    const zipName = `Zalo_GiaiChiTiet_${tag}_${files.length}AnhHD_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    ObsLogger.logActivity('WEEKLY_COMBO_ZALO', `Đã xuất ${zipName} (${files.length} ảnh HD chuẩn tư duy)`);
    return { fileName: zipName, count: files.length };
  }

  return { exportWeeklyZaloPack };
})();

window.WeeklyZalo = WeeklyZalo;
