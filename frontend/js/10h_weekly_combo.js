/**
 * 10h_weekly_combo.js - Động cơ Xuất Phiếu Tuần 1 Tờ A4 Hai Mặt CHUẨN KHÍT 2 TRANG (v4.6)
 * Kiến trúc 1-Section Tuyệt Đối (0 lỗi section break trên LibreOffice Writer & Microsoft Word):
 *   - MẶT 1 (Trang 1 — CHÍNH XÁC 1 TRANG): Bảng phẳng 3 cột x 4 hàng = 12 Biển báo FULL 6 nhóm
 *     (2 Cấm + 2 Nguy hiểm + 2 Hiệu lệnh + 2 Chỉ dẫn + 1 Biển phụ + 3 Công cộng).
 *     Bản GV dùng bảng phẳng 6 cột (gridSpan=2) không lồng bảng -> khít 100% trong Trang 1!
 *   - Ngắt trang tường minh duy nhất (<w:br w:type="page"/>) -> Sang thẳng Trang 2.
 *   - MẶT 2 (Trang 2 — CHÍNH XÁC 1 TRANG): Bảng phẳng 2 cột x 3 hàng gồm 5 Mục Từ điển Oxford nửa Unit (10 câu)
 *     + Ô số 6 đối xứng: Góc tự chấm Zalo & sửa lỗi sai (HS) / Bảng Chấm Nhanh Siêu Tốc (GV).
 */

const WeeklyCombo = (function () {
  // 12 signs = 4 rows x 3 cols -> FULL 6 groups, guaranteed 100% fit on Page 1 for BOTH Student & Teacher!
  const SIGN_QUOTAS = [
    { g: 'P', n: 2 },
    { g: 'W', n: 2 },
    { g: 'R', n: 2 },
    { g: 'I', n: 2 },
    { g: 'S', n: 1 },
    { g: 'PUB', n: 3 }
  ];

  // Tight uniform A4 spec: 6.5mm top/bottom, 7mm left/right -> 11112 twips usable width
  const SHEET_SPEC = {
    pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
    pgMar: '<w:pgMar w:top="340" w:right="397" w:bottom="340" w:left="397" w:header="140" w:footer="170" w:gutter="0"/>',
    fullW: 11112,
    col3W: 3704,
    col2W: 5556
  };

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

  function buildStudentSignsGridXml(signs, mediaMap, docPrRef) {
    const P = DocxXmlParts;
    const cw = SHEET_SPEC.col3W;
    const rows = [];
    for (let r = 0; r < signs.length; r += 3) {
      const cells = [0, 1, 2].map((c) => {
        const idx = r + c;
        const s = signs[idx];
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const inner = [
          P.pXml(P.runXml(`Câu ${idx + 1}. `, { bold: true, sz: 16, color: '0F172A' }) + P.runXml(s.stem || 'What does this sign mean?', { sz: 16 }), { before: 6, after: 10, line: 192 }),
          m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.6) : '',
          ...['A', 'B', 'C', 'D'].map((k, oi) =>
            P.pXml(P.runXml(`${k}. `, { bold: true, sz: 15 }) + P.runXml(s.opts[oi] || '', { sz: 15 }), { before: 3, after: 6, line: 186, indentLeft: 25 })
          )
        ].join('');
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${inner}</w:tc>`;
      });
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cells.join('') + '</w:tr>');
    }
    return `<w:tbl><w:tblPr><w:tblW w:w="${SHEET_SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="22" w:type="dxa"/><w:left w:w="45" w:type="dxa"/><w:bottom w:w="26" w:type="dxa"/><w:right w:w="45" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  // Flat 6-column table (ZERO nested tables): 3 signs per horizontal group, guaranteed to fit strictly on Page 1!
  function buildTeacherSignsGridXml(signs, mediaMap, docPrRef) {
    const P = DocxXmlParts;
    const cw = SHEET_SPEC.col3W;
    const imgW = 900;
    const txtW = cw - imgW;
    const rows = [];

    for (let r = 0; r < signs.length; r += 3) {
      const grp = [0, 1, 2].map((c) => ({ idx: r + c, s: signs[r + c] || null }));

      // Row A: Stem across 2 sub-columns
      const rStem = grp.map(({ idx, s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
          P.pXml(P.runXml(`Câu ${idx + 1}. `, { bold: true, sz: 14, color: '0F172A' }) + P.runXml(s.stem || '', { sz: 14 }), { before: 4, after: 4, line: 170 }) +
          '</w:tc>';
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rStem + '</w:tr>');

      // Row B: Color Sign (left) + [Code · ĐÁP ÁN ĐỎ · EN · VI] (right)
      const rMid = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc><w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const cImg = `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.25) : P.pXml('', { after: 0 })) + '</w:tc>';
        const cTxt = `<w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          P.pXml(P.runXml(`[${s.code}] ĐÁP ÁN: ${s.ans}`, { bold: true, sz: 13, color: 'DC2626' }), { before: 2, after: 3, line: 162 }) +
          P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: 12, color: '0F172A' }), { before: 0, after: 3, line: 158 }) +
          P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: 12, color: '1D4ED8' }), { before: 0, after: 2, line: 158 }) +
          '</w:tc>';
        return cImg + cTxt;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rMid + '</w:tr>');

      // Row C: 4 Options (Bold Red Correct) + Compact Synonyms & Explanation
      const rBot = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const optPs = ['A', 'B', 'C', 'D'].map((k, oi) => {
          const ok = s.ans === k;
          return P.pXml(
            P.runXml(`${k}. `, { bold: true, sz: 13, color: ok ? 'DC2626' : '0F172A' }) +
            P.runXml(s.opts[oi] || '', { bold: ok, sz: 13, color: ok ? 'DC2626' : '0F172A' }),
            { before: 1, after: 2, line: 162, indentLeft: 15 }
          );
        }).join('');
        const synTxt = Array.isArray(s.syn) && s.syn.length ? s.syn.slice(0, 3).join(' · ') : '';
        const noteP = P.pXml(
          (synTxt ? P.runXml('ĐN: ', { bold: true, sz: 12, color: '1E3A8A' }) + P.runXml(synTxt + ' | ', { italic: true, sz: 12, color: '334155' }) : '') +
          (s.trap ? P.runXml('Mẹo: ', { bold: true, sz: 12, color: '92400E' }) + P.runXml(s.trap, { sz: 12, color: '1F2937' }) : ''),
          { before: 4, after: 4, line: 158 }
        );
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${optPs}${noteP}</w:tc>`;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rBot + '</w:tr>');
    }

    return `<w:tbl><w:tblPr><w:tblW w:w="${SHEET_SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:insideH w:val="single" w:sz="2" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="12" w:type="dxa"/><w:left w:w="30" w:type="dxa"/><w:bottom w:w="14" w:type="dxa"/><w:right w:w="30" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildSlot6BoxXml(signs, dictEntries, isTeacher, brandText) {
    const P = DocxXmlParts;
    if (isTeacher) {
      const signKey = signs.map((s, i) => `${i + 1}-${s.ans}`).join(' · ');
      const dictLines = [];
      let qn = 1;
      dictEntries.forEach((e) => {
        (e.q || []).forEach((qObj) => {
          dictLines.push(`${qn}. ${qObj.a}`);
          qn++;
        });
      });
      return [
        P.pXml(P.runXml('BẢNG CHẤM NHANH SIÊU TỐC (DÀNH CHO GIÁO VIÊN)', { bold: true, sz: 16, color: 'DC2626' }), { before: 12, after: 20, line: 200, bottomRule: true }),
        P.pXml(P.runXml('Mặt 1 — 12 Biển báo: ', { bold: true, sz: 15, color: '0F172A' }) + P.runXml(signKey, { bold: true, sz: 15, color: 'DC2626' }), { before: 10, after: 22, line: 205 }),
        P.pXml(P.runXml('Mặt 2 — 10 Câu Từ điển Oxford:', { bold: true, sz: 15, color: '0F172A' }), { before: 8, after: 10, line: 200 }),
        ...dictLines.map((ln) => P.pXml(P.runXml(ln, { bold: true, sz: 15, color: 'DC2626' }), { before: 4, after: 6, line: 185, indentLeft: 80 })),
        P.pXml(P.runXml(brandText ? ('Tài liệu nội bộ: ' + brandText) : 'Giữ riêng trên bàn GV — Gửi 4 Ảnh Giải Zalo cho lớp cuối tuần.', { italic: true, sz: 13, color: '64748B' }), { before: 20, after: 6, line: 180 })
      ].join('');
    }
    return [
      P.pXml(P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI', { bold: true, sz: 16, color: '1E3A8A' }), { before: 12, after: 18, line: 200, bottomRule: true }),
      P.pXml(P.runXml('• Điểm Mặt 1 (Biển báo):  ____ / 12     |     Điểm Mặt 2 (Từ điển):  ____ / 10', { bold: true, sz: 15, color: '0F172A' }), { before: 8, after: 18, line: 200 }),
      P.pXml(P.runXml('• Hướng dẫn: Dùng bút đỏ đối chiếu 4 ảnh giải trên nhóm Zalo lớp, sau đó chép lại Nghĩa Tiếng Việt + 2 từ đồng nghĩa (hoặc cụm 2–3 từ điển) của ĐÚNG những câu làm sai:', { italic: true, sz: 14, color: '334155' }), { before: 4, after: 22, line: 190 }),
      P.pXml(P.runXml('1. ..........................................................................................................', { sz: 15, color: '64748B' }), { before: 12, after: 18, line: 210 }),
      P.pXml(P.runXml('2. ..........................................................................................................', { sz: 15, color: '64748B' }), { before: 12, after: 18, line: 210 }),
      P.pXml(P.runXml('3. ..........................................................................................................', { sz: 15, color: '64748B' }), { before: 12, after: 18, line: 210 }),
      P.pXml(P.runXml('4. ..........................................................................................................', { sz: 15, color: '64748B' }), { before: 12, after: 18, line: 210 }),
      P.pXml(P.runXml('5. ..........................................................................................................', { sz: 15, color: '64748B' }), { before: 12, after: 10, line: 210 })
    ].join('');
  }

  function buildDictPage2GridXml(signs, dictEntries, opts, isTeacher, docPrRef, brandText) {
    const halfW = SHEET_SPEC.col2W;
    const rows = [];
    let qNum = 1;
    // 3 rows x 2 cols: Slots 0..4 = 5 Oxford Entries, Slot 5 = Self-Check / Quick Grading Box
    for (let r = 0; r < 3; r++) {
      const iL = r * 2;
      const iR = r * 2 + 1;
      const xmlL = dictEntries[iL]
        ? OxDictDocx.buildOxfordCellInnerXml(dictEntries[iL], qNum, opts, isTeacher, docPrRef, true)
        : '';
      if (dictEntries[iL]) qNum += (dictEntries[iL].q || []).length;

      let xmlR = '';
      if (iR < dictEntries.length) {
        xmlR = OxDictDocx.buildOxfordCellInnerXml(dictEntries[iR], qNum, opts, isTeacher, docPrRef, true);
        qNum += (dictEntries[iR].q || []).length;
      } else {
        xmlR = buildSlot6BoxXml(signs, dictEntries, isTeacher, brandText);
      }

      const bgR = (iR >= dictEntries.length) ? '<w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>' : '';
      rows.push(
        '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlL}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/>${bgR}</w:tcPr>${xmlR}</w:tc>` +
        '</w:tr>'
      );
    }

    return `<w:tbl><w:tblPr><w:tblW w:w="${SHEET_SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="28" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="28" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${halfW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  async function exportWeeklySheetDocx(weekInfo, signs, dictEntries, opts, isTeacher, onStep) {
    if (!signs.length || !dictEntries.length) {
      throw new Error('Chưa tải đủ dữ liệu Biển báo và Từ điển cho tuần này.');
    }
    const P = DocxXmlParts;
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const grade = (dictEntries[0] && dictEntries[0].grade) || 9;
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
    const weekTitle = `TUẦN ${weekInfo.weekInSem} (HK${weekInfo.sem}) · UNIT ${weekInfo.unit}${weekInfo.part} — ${clsTxt}`;

    for (let ci = 0; ci < copies.length; ci++) {
      const seat = copies[ci];
      if (ci > 0) body.push(P.pageBreakXml());

      // === TRANG 1 (MẶT 1): 12 BIỂN BÁO FULL 6 NHÓM (3 CỘT × 4 HÀNG) ===
      const h1Title = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 1/2) · ${weekTitle} — 12 BIỂN BÁO FULL 6 NHÓM`
        : `PHIẾU ${weekTitle} · MẶT 1: 12 BIỂN BÁO FULL 6 NHÓM`;
      const info1 = isTeacher
        ? 'Đáp án IN ĐẬM MÀU ĐỎ · Chú thích FULL ngay kế bên · Vừa khít 2 mặt = 1 tờ A4'
        : (seat
          ? `Bản riêng: ${seat}   |   Lớp: ${opts.classTag || '.......'}   |   Tự chấm Mặt 1: ___/12`
          : `Họ và tên: .............................................   Lớp: ${opts.classTag || '.......'}   Tự chấm Mặt 1: ___/12`);

      body.push(
        QcvnDocx.blackBarXml(h1Title, brandText, SHEET_SPEC.fullW),
        P.pXml(P.runXml(info1, { bold: true, sz: 15, color: isTeacher ? 'DC2626' : '0F172A' }), { before: 12, after: 18, line: 190 }),
        isTeacher
          ? buildTeacherSignsGridXml(signs, mediaMap, docPrRef)
          : buildStudentSignsGridXml(signs, mediaMap, docPrRef)
      );

      // === NGẮT TRANG DUY NHẤT -> SANG THẲNG TRANG 2 (MẶT 2) ===
      body.push(P.pageBreakXml());

      // === TRANG 2 (MẶT 2): 5 MỤC TỪ ĐIỂN OXFORD + Ô 6 TỰ CHẤM / CHẤM NHANH ===
      const h2Title = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 2/2) · ${weekTitle} — 5 TỪ ĐIỂN OXFORD (10 CÂU)`
        : `PHIẾU ${weekTitle} · MẶT 2: 5 MỤC TỪ ĐIỂN OXFORD (10 CÂU)`;

      body.push(
        QcvnDocx.blackBarXml(h2Title, brandText, SHEET_SPEC.fullW),
        P.pXml('', { before: 0, after: 16, line: 50 }),
        buildDictPage2GridXml(signs, dictEntries, { wordCountBlanks: opts.wordCountBlanks !== false }, isTeacher, docPrRef, brandText)
      );
    }

    // SINGLE <w:sectPr> FOR THE ENTIRE DOCUMENT -> 0 blank pages, EXACT 2 PAGES!
    const hRef = hasHeader ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';
    body.push(`<w:sectPr>${hRef}<w:footerReference w:type="default" r:id="rIdFooter1"/>${SHEET_SPEC.pgSz}${SHEET_SPEC.pgMar}<w:cols w:num="1"/></w:sectPr>`);

    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_2MatA4' : 'PhieuHS_2MatA4';
    const fname = `Combo_Lop${grade}_HK${weekInfo.sem}_Tuan${weekInfo.weekInSem}_U${weekInfo.unit}${weekInfo.part}_${role}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_COMBO_DOCX', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  async function exportWeeklyZaloPack(weekInfo, signs, dictEntries, opts, onStep) {
    const grade = (dictEntries[0] && dictEntries[0].grade) || 9;
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const baseTag = `L${grade}_HK${weekInfo.sem}_T${weekInfo.weekInSem}_U${weekInfo.unit}${weekInfo.part}`;
    const files = [];

    // 3 crisp Zalo PNGs for 12 Signs (4 signs per image -> extra readable on mobile!)
    const perImg = 4;
    const signPages = Math.ceil(signs.length / perImg);
    for (let p = 0; p < signPages; p++) {
      if (onStep) onStep(p + 1, signPages + 1, `Ảnh Zalo Biển báo ${p + 1}/${signPages}`);
      const chunk = signs.slice(p * perImg, (p + 1) * perImg);
      const rendered = await ZaloExporter.renderSinglePagePng(chunk, p * perImg + 1, p + 1, signPages, opts);
      files.push({ path: `1_Zalo_BienBao_${baseTag}_${p + 1}of${signPages}_${stamp}.png`, bytes: rendered.bytes });
    }

    // 1 crisp Zalo PNG for 5 Oxford Dictionary Entries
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
