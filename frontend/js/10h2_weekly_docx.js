/**
 * 10h2_weekly_docx.js - Xuất Phiếu Tuần 1 Tờ A4 Hai Mặt CHUẨN KHÍT 2 TRANG cho Xoắn Ốc 4 Tầng (v5.0)
 * - Đúng 1 <w:sectPr> toàn văn bản + 1 dấu ngắt trang tường minh -> 100% đúng 2 trang (Pages 1 and 2 of 2)
 *   trên cả LibreOffice Writer & Microsoft Word cho cả Phiếu HS lẫn Bản GV!
 * - Mặt 1: Phần A (9 Biển 3x3) + Phần B (4–5 Biển theo Tầng Lớp 6/7/8/9) = 13–14 Biển FULL 6 nhóm.
 * - Mặt 2: 3–4 Mục Từ điển Oxford (2x2) + Khung Tự Chấm Zalo (HS) / Bảng Chấm Nhanh Đáp Án Đỏ (GV).
 */

const WeeklyDocx = (function () {
  const SPEC = {
    pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
    pgMar: '<w:pgMar w:top="340" w:right="397" w:bottom="340" w:left="397" w:header="140" w:footer="170" w:gutter="0"/>',
    fullW: 11112,
    col3W: 3704,
    col2W: 5556
  };

  function buildStudentMcqGrid(signs, mediaMap, docPrRef, startNum) {
    const P = DocxXmlParts;
    const cw = SPEC.col3W;
    const rows = [];
    for (let r = 0; r < signs.length; r += 3) {
      const cells = [0, 1, 2].map((c) => {
        const idx = r + c;
        const s = signs[idx];
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const inner = [
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: 16, color: '0F172A' }) + P.runXml(s.stem || 'What does this sign mean?', { sz: 16 }), { before: 4, after: 8, line: 188 }),
          m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.55) : '',
          ...['A', 'B', 'C', 'D'].map((k, oi) =>
            P.pXml(P.runXml(`${k}. `, { bold: true, sz: 15 }) + P.runXml(s.opts[oi] || '', { sz: 15 }), { before: 2, after: 5, line: 182, indentLeft: 20 })
          )
        ].join('');
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${inner}</w:tc>`;
      });
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cells.join('') + '</w:tr>');
    }
    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="18" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:bottom w:w="22" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildTeacherMcqGrid(signs, mediaMap, docPrRef, startNum) {
    const P = DocxXmlParts;
    const cw = SPEC.col3W;
    const imgW = 880;
    const txtW = cw - imgW;
    const rows = [];

    for (let r = 0; r < signs.length; r += 3) {
      const grp = [0, 1, 2].map((c) => ({ idx: r + c, s: signs[r + c] || null }));

      const rStem = grp.map(({ idx, s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: 14, color: '0F172A' }) + P.runXml(s.stem || '', { sz: 14 }), { before: 3, after: 3, line: 168 }) + '</w:tc>';
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rStem + '</w:tr>');

      const rMid = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc><w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const cImg = `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.2) : P.pXml('', { after: 0 })) + '</w:tc>';
        const cTxt = `<w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          P.pXml(P.runXml(`[${s.code}] ĐÁP ÁN: ${s.ans}`, { bold: true, sz: 13, color: 'DC2626' }), { before: 1, after: 2, line: 158 }) +
          P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: 12, color: '0F172A' }), { before: 0, after: 2, line: 155 }) +
          P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: 12, color: '1D4ED8' }), { before: 0, after: 1, line: 155 }) + '</w:tc>';
        return cImg + cTxt;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rMid + '</w:tr>');

      const rBot = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const optPs = ['A', 'B', 'C', 'D'].map((k, oi) => {
          const ok = s.ans === k;
          return P.pXml(
            P.runXml(`${k}. `, { bold: true, sz: 13, color: ok ? 'DC2626' : '0F172A' }) +
            P.runXml(s.opts[oi] || '', { bold: ok, sz: 13, color: ok ? 'DC2626' : '0F172A' }),
            { before: 1, after: 2, line: 160, indentLeft: 12 }
          );
        }).join('');
        const synTxt = Array.isArray(s.syn) && s.syn.length ? s.syn.slice(0, 3).join(' · ') : '';
        const noteP = P.pXml(
          (synTxt ? P.runXml('ĐN: ', { bold: true, sz: 12, color: '1E3A8A' }) + P.runXml(synTxt + ' | ', { italic: true, sz: 12, color: '334155' }) : '') +
          (s.trap ? P.runXml('Mẹo: ', { bold: true, sz: 12, color: '92400E' }) + P.runXml(s.trap, { sz: 12, color: '1F2937' }) : ''),
          { before: 3, after: 3, line: 154 }
        );
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${optPs}${noteP}</w:tc>`;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rBot + '</w:tr>');
    }

    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:insideH w:val="single" w:sz="2" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="10" w:type="dxa"/><w:left w:w="26" w:type="dxa"/><w:bottom w:w="12" w:type="dxa"/><w:right w:w="26" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  // Renders Part B (4 or 5 signs) cleanly in 1 compact flat table for ALL 4 Spiral Tiers!
  function buildPartBBlock(partB, mediaMap, docPrRef, isTeacher) {
    const P = DocxXmlParts;
    const n = (partB.signs || []).length;
    if (!n) return '';
    const colW = Math.floor(SPEC.fullW / n);
    const gridCols = Array.from({ length: n }, (_, i) => `<w:gridCol w:w="${i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW}"/>`).join('');
    const bar = P.pXml('', { before: 0, after: 12, line: 40 }) +
      QcvnDocx.blackBarXml(partB.title, isTeacher ? 'ĐÁP ÁN ĐỎ & CHÚ THÍCH FULL' : 'PHẦN NÂNG CẤP THEO KHỐI LỚP', SPEC.fullW);

    if (partB.mode === 'MATCH_EN' || partB.mode === 'MATCH_SYN') {
      const imgCells = partB.answers.map((ansObj, i) => {
        const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
        const m = mediaMap[ansObj.sign.code];
        const lbl = isTeacher
          ? P.pXml(P.runXml(`Câu ${ansObj.qNum} → ${ansObj.answerLetter}`, { bold: true, sz: 14, color: 'DC2626' }), { align: 'center', before: 2, after: 4, line: 165 })
          : P.pXml(P.runXml(`Câu ${ansObj.qNum}: _____`, { bold: true, sz: 14, color: '0F172A' }), { align: 'center', before: 2, after: 4, line: 165 });
        const viNote = isTeacher
          ? P.pXml(P.runXml(`[${ansObj.sign.code}] ${ansObj.sign.vi}`, { bold: true, sz: 12, color: '1D4ED8' }), { align: 'center', before: 2, after: 2, line: 155 })
          : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${lbl}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.32) : ''}${viNote}</w:tc>`;
      }).join('');

      const bankText = partB.bank.map((b) => `${b.letter}. ${b.text}`).join('     |     ');
      const bankRow = `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="${n}"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
        P.pXml(P.runXml('NGÂN HÀNG NỐI:  ', { bold: true, sz: 14, color: '1E3A8A' }) + P.runXml(bankText, { bold: true, sz: 14, color: '0F172A' }), { before: 8, after: 8, line: 185 }) +
        (isTeacher ? P.pXml(P.runXml('Giải thích nhanh: ', { bold: true, sz: 12, color: '92400E' }) + P.runXml(partB.answers.map((a) => `C${a.qNum}(${a.answerLetter}): ${a.sign.vi}`).join(' · '), { sz: 12, color: '334155' }), { before: 2, after: 4, line: 160 }) : '') +
        '</w:tc></w:tr>';

      return bar +
        `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
        '<w:tblCellMar><w:top w:w="14" w:type="dxa"/><w:left w:w="30" w:type="dxa"/><w:bottom w:w="14" w:type="dxa"/><w:right w:w="30" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        `<w:tblGrid>${gridCols}</w:tblGrid>` +
        `<w:tr><w:trPr><w:cantSplit/></w:trPr>${imgCells}</w:tr>${bankRow}</w:tbl>`;
    }

    if (partB.mode === 'REVERSE_IMG') {
      const imgCells = partB.bank.map((b, i) => {
        const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
        const m = mediaMap[b.sign.code];
        const hdr = P.pXml(P.runXml(`HÌNH [${b.letter}]` + (isTeacher ? ` · ${b.sign.code}` : ''), { bold: true, sz: 14, color: '1E3A8A' }), { align: 'center', before: 2, after: 4, line: 165 });
        const vi = isTeacher ? P.pXml(P.runXml(b.sign.vi, { bold: true, sz: 11, color: '1D4ED8' }), { align: 'center', before: 2, after: 2, line: 150 }) : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${hdr}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.25) : ''}${vi}</w:tc>`;
      }).join('');

      const sitPs = partB.answers.map((a) => {
        const ansPart = isTeacher
          ? P.runXml(` → HÌNH [${a.answerLetter}] (${a.sign.code}: ${a.sign.vi})`, { bold: true, sz: 13, color: 'DC2626' })
          : P.runXml('  → Chọn Hình: [ ___ ]', { bold: true, sz: 13, color: '1E3A8A' });
        return P.pXml(
          P.runXml(`Câu ${a.qNum}. `, { bold: true, sz: 14, color: '0F172A' }) +
          P.runXml(a.situation, { sz: 14, color: '1F2937' }) + ansPart,
          { before: 4, after: 5, line: 172 }
        );
      }).join('');

      return bar +
        `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
        '<w:tblCellMar><w:top w:w="14" w:type="dxa"/><w:left w:w="30" w:type="dxa"/><w:bottom w:w="14" w:type="dxa"/><w:right w:w="30" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        `<w:tblGrid>${gridCols}</w:tblGrid>` +
        `<w:tr><w:trPr><w:cantSplit/></w:trPr>${imgCells}</w:tr>` +
        `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="${n}"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${sitPs}</w:tc></w:tr></w:tbl>`;
    }

    // RECALL_FILL (Grade 9 — Active Recall Keyword Completion)
    const cells = partB.answers.map((a, i) => {
      const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
      const m = mediaMap[a.sign.code];
      const top = P.pXml(P.runXml(`Câu ${a.qNum} (${a.wordCount} từ)` + (isTeacher ? ` · ${a.sign.code}` : ''), { bold: true, sz: 13, color: '0F172A' }), { align: 'center', before: 2, after: 4, line: 162 });
      const mid = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.32) : '';
      const bot = isTeacher
        ? P.pXml(P.runXml(a.phrase, { bold: true, sz: 13, color: 'DC2626' }), { align: 'center', before: 4, after: 3, line: 160 }) +
          P.pXml(P.runXml(a.sign.vi, { bold: true, sz: 11, color: '1D4ED8' }), { align: 'center', before: 1, after: 2, line: 152 }) +
          P.pXml(P.runXml('ĐN: ' + (a.sign.syn || []).slice(0, 2).join(' · '), { italic: true, sz: 11, color: '334155' }), { align: 'center', before: 1, after: 2, line: 150 })
        : P.pXml(P.runXml(a.cue, { bold: true, sz: 13, color: '1E3A8A' }), { align: 'center', before: 6, after: 6, line: 165 }) +
          P.pXml(P.runXml('..............................', { sz: 13, color: '64748B' }), { align: 'center', before: 4, after: 4, line: 160 });
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${top}${mid}${bot}</w:tc>`;
    }).join('');

    return bar +
      `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="14" w:type="dxa"/><w:left w:w="26" w:type="dxa"/><w:bottom w:w="16" w:type="dxa"/><w:right w:w="26" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid>${gridCols}</w:tblGrid>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr></w:tbl>`;
  }

  function buildSummaryBoxXml(packet, isTeacher, brandText) {
    const P = DocxXmlParts;
    const totalS = packet.allSigns.length;
    const totalD = packet.dicts.length * 2;
    if (isTeacher) {
      const kA = packet.partA.map((s, i) => `${i + 1}-${s.ans}`).join(' · ');
      let kB = '';
      if (packet.partB.mode === 'PLAIN_MCQ') {
        kB = packet.partB.signs.map((s, i) => `${10 + i}-${s.ans}`).join(' · ');
      } else if (packet.partB.mode === 'RECALL_FILL') {
        kB = packet.partB.answers.map((a) => `${a.qNum}: ${a.phrase}`).join(' · ');
      } else {
        kB = packet.partB.answers.map((a) => `${a.qNum}-${a.answerLetter}`).join(' · ');
      }
      const dLines = [];
      let qn = 1;
      packet.dicts.forEach((e) => (e.q || []).forEach((q) => { dLines.push(`${qn}. ${q.a}`); qn++; }));

      return [
        P.pXml(P.runXml(`BẢNG CHẤM NHANH SIÊU TỐC — LỚP ${packet.grade} (${packet.tierInfo.shortName})`, { bold: true, sz: 15, color: 'DC2626' }), { before: 8, after: 14, line: 190, bottomRule: true }),
        P.pXml(P.runXml('Mặt 1 · Phần A (1–9): ', { bold: true, sz: 14 }) + P.runXml(kA, { bold: true, sz: 14, color: 'DC2626' }), { before: 6, after: 8, line: 185 }),
        P.pXml(P.runXml(`Mặt 1 · Phần B (10–${totalS}): `, { bold: true, sz: 14 }) + P.runXml(kB, { bold: true, sz: 14, color: 'DC2626' }), { before: 4, after: 12, line: 185 }),
        P.pXml(P.runXml(`Mặt 2 · Từ điển (${totalD} câu): `, { bold: true, sz: 14 }) + P.runXml(dLines.join('   |   '), { bold: true, sz: 14, color: 'DC2626' }), { before: 4, after: 12, line: 185 }),
        P.pXml(P.runXml(brandText ? ('Nội bộ GV: ' + brandText) : 'Gửi 4 Ảnh Giải Zalo HD cho lớp tự chấm cuối tuần.', { italic: true, sz: 13, color: '64748B' }), { before: 6, after: 4, line: 175 })
      ].join('');
    }

    return [
      P.pXml(P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI', { bold: true, sz: 16, color: '1E3A8A' }), { before: 8, after: 14, line: 195, bottomRule: true }),
      P.pXml(P.runXml(`• Điểm Mặt 1 (Biển báo): ____ / ${totalS}     |     Điểm Mặt 2 (Từ điển): ____ / ${totalD}`, { bold: true, sz: 15, color: '0F172A' }), { before: 6, after: 14, line: 195 }),
      P.pXml(P.runXml('• Dùng bút đỏ đối chiếu 4 ảnh giải trên nhóm Zalo lớp, sau đó ghi lại Nghĩa Việt + 2 từ đồng nghĩa (hoặc cụm 2–3 từ điển) của ĐÚNG các câu làm sai:', { italic: true, sz: 14, color: '334155' }), { before: 4, after: 16, line: 185 }),
      ...[1, 2, 3, 4].map((n) => P.pXml(P.runXml(`${n}. ..........................................................................................................`, { sz: 14, color: '64748B' }), { before: 10, after: 14, line: 200 }))
    ].join('');
  }

  function buildPage2DictXml(packet, opts, isTeacher, docPrRef, mediaMap, brandText, overflowSigns) {
    const P = DocxXmlParts;
    const halfW = SPEC.col2W;
    const dicts = packet.dicts;
    const rows = [];
    let qNum = 1;

    if (dicts.length <= 3) {
      // 2x2 grid: 3 Oxford entries + Slot 4 Summary Box
      for (let r = 0; r < 2; r++) {
        const iL = r * 2;
        const iR = r * 2 + 1;
        const xmlL = dicts[iL] ? OxDictDocx.buildOxfordCellInnerXml(dicts[iL], qNum, opts, isTeacher, docPrRef, true) : '';
        if (dicts[iL]) qNum += (dicts[iL].q || []).length;
        let xmlR = '';
        let bgR = '';
        if (iR < dicts.length) {
          xmlR = OxDictDocx.buildOxfordCellInnerXml(dicts[iR], qNum, opts, isTeacher, docPrRef, true);
          qNum += (dicts[iR].q || []).length;
        } else {
          xmlR = buildSummaryBoxXml(packet, isTeacher, brandText);
          bgR = '<w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>';
        }
        rows.push(
          '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
          `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlL}</w:tc>` +
          `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/>${bgR}</w:tcPr>${xmlR}</w:tc></w:tr>`
        );
      }
    } else {
      // 4 Oxford entries in 2x2 grid + full-width bottom Summary Row
      for (let r = 0; r < 2; r++) {
        const iL = r * 2;
        const iR = r * 2 + 1;
        const xmlL = OxDictDocx.buildOxfordCellInnerXml(dicts[iL], qNum, opts, isTeacher, docPrRef, true);
        qNum += (dicts[iL].q || []).length;
        const xmlR = OxDictDocx.buildOxfordCellInnerXml(dicts[iR], qNum, opts, isTeacher, docPrRef, true);
        qNum += (dicts[iR].q || []).length;
        rows.push(
          '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
          `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlL}</w:tc>` +
          `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlR}</w:tc></w:tr>`
        );
      }
      rows.push(
        `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${buildSummaryBoxXml(packet, isTeacher, brandText)}</w:tc></w:tr>`
      );
    }

    let out = `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="26" w:type="dxa"/><w:left w:w="56" w:type="dxa"/><w:bottom w:w="26" w:type="dxa"/><w:right w:w="56" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${halfW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';

    // Only used when forcePlainMcq puts 12 MCQ on Page 1 and 1–2 extra MCQ signs neatly on Page 2
    if (overflowSigns && overflowSigns.length) {
      out += P.pXml('', { before: 0, after: 14, line: 40 }) +
        (isTeacher ? buildTeacherMcqGrid(overflowSigns, mediaMap, docPrRef, 13) : buildStudentMcqGrid(overflowSigns, mediaMap, docPrRef, 13));
    }
    return out;
  }

  async function exportWeeklySheetDocx(packet, opts, isTeacher, onStep) {
    const P = DocxXmlParts;
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const stamps = (!isTeacher && Array.isArray(opts.seatStamps)) ? opts.seatStamps : [];
    const copies = stamps.length ? stamps : [''];
    const wk = packet.weekInfo;

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(packet.allSigns, 240, onStep);
    const oxIcons = await OxIcons.getDocxIconPngs();
    mediaList.push(
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: oxIcons.key.bytes, w: oxIcons.key.w, h: oxIcons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: oxIcons.spk.bytes, w: oxIcons.spk.w, h: oxIcons.spk.h }
    );

    const docPrRef = { next: 1 };
    const body = [];
    const clsTxt = opts.classTag ? `LỚP ${String(opts.classTag).toUpperCase()}` : `KHỐI ${packet.grade}`;
    const tag = `TUẦN ${wk.weekInSem} (HK${wk.sem}) · UNIT ${wk.unit}${wk.part} — ${clsTxt}`;

    const isPlain = packet.partB.mode === 'PLAIN_MCQ';
    const page1PlainSigns = isPlain ? packet.allSigns.slice(0, 12) : [];
    const page2Overflow = isPlain ? packet.allSigns.slice(12) : [];

    for (let ci = 0; ci < copies.length; ci++) {
      const seat = copies[ci];
      if (ci > 0) body.push(P.pageBreakXml());

      const h1 = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 1/2) · ${tag} — ${packet.tierInfo.shortName.toUpperCase()}`
        : `PHIẾU ${tag} · MẶT 1: ${packet.allSigns.length} BIỂN BÁO (${packet.tierInfo.shortName.toUpperCase()})`;
      const info1 = isTeacher
        ? `Đáp án IN ĐẬM MÀU ĐỎ · Chú thích FULL ngay kế bên · Khít đúng 2 mặt A4 (${packet.allSigns.length} biển + ${packet.dicts.length} từ)`
        : (seat
          ? `Bản riêng: ${seat}   |   Lớp: ${opts.classTag || '.......'}   |   Tự chấm Mặt 1: ___/${packet.allSigns.length}`
          : `Họ và tên: .............................................   Lớp: ${opts.classTag || '.......'}   Tự chấm Mặt 1: ___/${packet.allSigns.length}`);

      body.push(
        QcvnDocx.blackBarXml(h1, brandText, SPEC.fullW),
        P.pXml(P.runXml(info1, { bold: true, sz: 15, color: isTeacher ? 'DC2626' : '0F172A' }), { before: 8, after: 12, line: 185 })
      );

      if (isPlain) {
        body.push(isTeacher
          ? buildTeacherMcqGrid(page1PlainSigns, mediaMap, docPrRef, 1)
          : buildStudentMcqGrid(page1PlainSigns, mediaMap, docPrRef, 1));
      } else {
        body.push(
          isTeacher ? buildTeacherMcqGrid(packet.partA, mediaMap, docPrRef, 1) : buildStudentMcqGrid(packet.partA, mediaMap, docPrRef, 1),
          buildPartBBlock(packet.partB, mediaMap, docPrRef, isTeacher)
        );
      }

      body.push(P.pageBreakXml());

      const h2 = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 2/2) · ${tag} — ${packet.dicts.length} TỪ ĐIỂN OXFORD (${packet.dicts.length * 2} CÂU)`
        : `PHIẾU ${tag} · MẶT 2: ${packet.dicts.length} MỤC TỪ ĐIỂN OXFORD (${wk.partLabel.toUpperCase()})`;

      body.push(
        QcvnDocx.blackBarXml(h2, brandText, SPEC.fullW),
        P.pXml('', { before: 0, after: 14, line: 45 }),
        buildPage2DictXml(packet, { wordCountBlanks: opts.wordCountBlanks !== false }, isTeacher, docPrRef, mediaMap, brandText, page2Overflow)
      );
    }

    const hRef = hasHeader ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';
    body.push(`<w:sectPr>${hRef}<w:footerReference w:type="default" r:id="rIdFooter1"/>${SPEC.pgSz}${SPEC.pgMar}<w:cols w:num="1"/></w:sectPr>`);

    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_2MatA4' : 'PhieuHS_2MatA4';
    const fname = `Combo_Lop${packet.grade}_HK${wk.sem}_Tuan${wk.weekInSem}_U${wk.unit}${wk.part}_${role}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_COMBO_DOCX', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportWeeklySheetDocx };
})();

window.WeeklyDocx = WeeklyDocx;
