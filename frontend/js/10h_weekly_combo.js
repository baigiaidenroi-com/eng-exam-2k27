/**
 * 10h_weekly_combo.js - Động cơ Lộ Trình Tuần 1 Tờ A4 (2 Mặt Màu) (v4.2)
 * - 1 Unit (10 từ chuẩn Global Success) chia khoa học thành 2 Tuần:
 *     * Phần A (Tuần 1 của Unit): 5 từ đầu (3 Mức 1 + 2 Mức 2 = 10 câu điền từ)
 *     * Phần B (Tuần 2 của Unit): 5 từ sau (2 Mức 2 + 3 Mức 3 = 10 câu điền từ)
 * - Mặt 1 (3 Cột A4 Màu): 15 Biển báo FULL 6 nhóm (3 Cấm + 3 Nguy hiểm + 2 Hiệu lệnh + 2 Chỉ dẫn + 1 Biển phụ + 4 Công cộng),
 *   tự động xoay vòng KHÔNG LẶP giữa 12 tuần HK2 (180 biển) và 24 tuần cả năm (360 biển).
 * - Mặt 2 (2 Cột A4): 5 Mục Từ điển Oxford đúng nửa Unit tuần đó + Góc tự chấm Zalo.
 */

const WeeklyCombo = (function () {
  const SIGN_QUOTAS = [
    { g: 'P', n: 3 },
    { g: 'W', n: 3 },
    { g: 'R', n: 2 },
    { g: 'I', n: 2 },
    { g: 'S', n: 1 },
    { g: 'PUB', n: 4 }
  ];

  // Deterministic non-overlapping slice of 15 FULL-6-group signs for week index (0..23)
  function pickWeeklySigns(signCacheByGroup, globalWeekIdx) {
    const out = [];
    SIGN_QUOTAS.forEach((q) => {
      const pool = (signCacheByGroup[q.g] || []).slice().sort((a, b) => (b.freq - a.freq) || a.code.localeCompare(b.code));
      if (!pool.length) return;
      const start = (globalWeekIdx * q.n) % pool.length;
      for (let i = 0; i < q.n; i++) {
        out.push(pool[(start + i) % pool.length]);
      }
    });
    return out;
  }

  // Split 10 unit entries (sorted L1->L2->L3) into Part A (first 5: 3 L1 + 2 L2) & Part B (last 5: 2 L2 + 3 L3)
  function pickWeeklyDictEntries(gradeEntries, unit, part) {
    const unitArr = (gradeEntries || [])
      .filter((e) => Number(e.unit) === Number(unit))
      .sort((a, b) => (a.level - b.level) || a.id.localeCompare(b.id));
    return part === 'B' ? unitArr.slice(5, 10) : unitArr.slice(0, 5);
  }

  function buildSemesterPlan(sem) {
    const startUnit = sem === 2 ? 7 : 1;
    const plan = [];
    for (let u = 0; u < 6; u++) {
      const unitNum = startUnit + u;
      plan.push({
        weekInSem: u * 2 + 1,
        globalWeekIdx: (sem === 2 ? 12 : 0) + u * 2,
        sem, unit: unitNum, part: 'A',
        partLabel: 'Phần A · Làm quen & Vận dụng (3 Mức 1 + 2 Mức 2)'
      });
      plan.push({
        weekInSem: u * 2 + 2,
        globalWeekIdx: (sem === 2 ? 12 : 0) + u * 2 + 1,
        sem, unit: unitNum, part: 'B',
        partLabel: 'Phần B · Vận dụng & Nâng cao (2 Mức 2 + 3 Mức 3)'
      });
    }
    return plan;
  }

  async function exportWeeklySheetDocx(weekInfo, signs, dictEntries, opts, isTeacher, onStep) {
    if (!signs.length || !dictEntries.length) {
      throw new Error('Chưa tải đủ dữ liệu Biển báo và Từ điển cho tuần này.');
    }
    const P = DocxXmlParts;
    const sp3 = QcvnDocx.getLayoutSpec('3P');
    const sp2 = QcvnDocx.getLayoutSpec('2P');
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const grade = (dictEntries[0] && dictEntries[0].grade) || 7;
    const stamps = (!isTeacher && Array.isArray(opts.seatStamps)) ? opts.seatStamps : [];
    const copies = stamps.length ? stamps : [''];

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(signs, 240, onStep);
    const oxIcons = await OxIcons.getDocxIconPngs();
    mediaList.push(
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: oxIcons.key.bytes, w: oxIcons.key.w, h: oxIcons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: oxIcons.spk.bytes, w: oxIcons.spk.w, h: oxIcons.spk.h }
    );

    const docPrRef = { next: 1 };
    const body = [];
    const clsTxt = opts.classTag ? `LỚP ${String(opts.classTag).toUpperCase()}` : `KHỐI ${grade}`;
    const weekTitle = `PHIẾU TUẦN ${weekInfo.weekInSem} (HK${weekInfo.sem}) · UNIT ${weekInfo.unit} (${weekInfo.part}) — ${clsTxt}`;

    for (let ci = 0; ci < copies.length; ci++) {
      const seat = copies[ci];
      if (ci > 0) {
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrNextPageXml(1, hasHeader, sp3) }));
      }

      // === MẶT 1: 15 BIỂN BÁO FULL 6 NHÓM (3 CỘT A4 DỌC) ===
      const h1Title = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 1/2) · ${weekTitle} — 15 BIỂN BÁO FULL 6 NHÓM`
        : `${weekTitle} · MẶT 1: 15 BIỂN BÁO GIAO THÔNG & CÔNG CỘNG (FULL 6 NHÓM)`;
      const info1 = isTeacher
        ? 'Đáp án đúng IN ĐẬM MÀU ĐỎ · Chú thích FULL ngay kế bên hình · Lưu hành nội bộ GV'
        : (seat
          ? `Bản riêng: ${seat}   |   Lớp: ${opts.classTag || '.......'}   |   Tự chấm Mặt 1: ___/${signs.length}`
          : `Họ và tên: .............................................   Lớp: ${opts.classTag || '.......'}   Tự chấm Mặt 1: ___/${signs.length}`);

      body.push(
        QcvnDocx.blackBarXml(h1Title, brandText, sp3.fullW),
        P.pXml(P.runXml(info1, { bold: true, sz: 16, color: isTeacher ? 'DC2626' : '0F172A' }), { before: 18, after: 28, line: 205, bottomRule: true }),
        P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(1, false, hasHeader, sp3) })
      );

      for (let i = 0; i < signs.length; i++) {
        const s = signs[i];
        const m = mediaMap[s.code];
        body.push(isTeacher
          ? QcvnDocx.buildTeacherMirrorBlock(s, i, m, docPrRef, sp3)
          : QcvnDocx.buildStudentBlock(s, i, m, docPrRef, sp3));
      }

      // Close 3-col Section on Page 1 -> start Page 2 on NEXT PAGE (1-col title)
      body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(3, true, hasHeader, sp3) }));

      // === MẶT 2: 5 MỤC TỪ ĐIỂN OXFORD (10 CÂU — 2 CỘT A4 DỌC) ===
      const h2Title = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 2/2) · UNIT ${weekInfo.unit} (${weekInfo.part}) — 5 MỤC TỪ ĐIỂN OXFORD (${dictEntries.length * 2} CÂU)`
        : `MẶT 2: TỪ ĐIỂN OXFORD LỚP ${grade} · UNIT ${weekInfo.unit} (${weekInfo.partLabel})`;
      body.push(
        QcvnDocx.blackBarXml(h2Title, brandText, sp2.fullW),
        P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrNextPageXml(1, hasHeader, sp2) })
      );

      let qNum = 1;
      for (let d = 0; d < dictEntries.length; d++) {
        body.push(OxDictDocx.buildOxfordEntryBlock(dictEntries[d], qNum, { wordCountBlanks: opts.wordCountBlanks !== false }, isTeacher, docPrRef, sp2.colW, 2));
        qNum += (dictEntries[d].q || []).length;
      }

      // Close 2-col Dictionary Section -> Bottom self-check bar (1-col continuous)
      body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(2, true, hasHeader, sp2) }));

      if (!isTeacher) {
        body.push(P.pXml(
          P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI (MẶT 1 + MẶT 2): ', { bold: true, sz: 15, color: '1E3A8A' }) +
          P.runXml(`Mặt 2: ___/${dictEntries.length * 2} · Ghi lại các câu sai (Nghĩa Việt + 2 từ đồng nghĩa / Cụm từ điển): .............................................................`, { italic: true, sz: 15, color: '475569' }),
          { before: 16, after: 16, line: 200, boxBorder: true, boxSz: '4' }
        ));
      }
    }

    body.push(QcvnDocx.sectPrXml(1, true, hasHeader, sp2));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_DapAnDo' : 'PhieuHS_1ToA4';
    const fname = `Combo_Lop${grade}_HK${weekInfo.sem}_Tuan${weekInfo.weekInSem}_U${weekInfo.unit}${weekInfo.part}_${role}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_COMBO_DOCX', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  async function exportWeeklyZaloPack(weekInfo, signs, dictEntries, opts, onStep) {
    const grade = (dictEntries[0] && dictEntries[0].grade) || 7;
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const baseTag = `L${grade}_HK${weekInfo.sem}_T${weekInfo.weekInSem}_U${weekInfo.unit}${weekInfo.part}`;
    const files = [];

    // 3 Zalo PNGs for 15 Signs (5 per image)
    const signPages = Math.ceil(signs.length / 5);
    for (let p = 0; p < signPages; p++) {
      if (onStep) onStep(p + 1, signPages + 1, `Ảnh Zalo Biển báo ${p + 1}/${signPages}`);
      const chunk = signs.slice(p * 5, (p + 1) * 5);
      const rendered = await ZaloExporter.renderSinglePagePng(chunk, p * 5 + 1, p + 1, signPages, opts);
      files.push({ path: `1_Zalo_BienBao_${baseTag}_${p + 1}of${signPages}_${stamp}.png`, bytes: rendered.bytes });
    }

    // 1 Zalo PNG for 5 Oxford Dictionary Entries
    if (onStep) onStep(signPages + 1, signPages + 1, 'Ảnh Zalo Từ điển Oxford (5 từ)');
    const dRend = OxDictZalo.renderPage(dictEntries, 1, 1, 1, opts);
    files.push({ path: `2_Zalo_TuDien_${baseTag}_1of1_${stamp}.png`, bytes: dRend.bytes });

    const zipBlob = ZipEngine.buildStoreZip(files, 'application/zip');
    const zipName = `Zalo_Combo_${baseTag}_${files.length}AnhHD_${stamp}.zip`;
    QcvnDocx.downloadBlob(zipBlob, zipName);
    ObsLogger.logActivity('WEEKLY_COMBO_ZALO', `Đã xuất ${zipName} (${files.length} ảnh HD)`);
    return { fileName: zipName, count: files.length };
  }

  return { pickWeeklySigns, pickWeeklyDictEntries, buildSemesterPlan, exportWeeklySheetDocx, exportWeeklyZaloPack };
})();

window.WeeklyCombo = WeeklyCombo;
