/**
 * 10h2_weekly_docx.js - Xuất Phiếu Tuần 1 Tờ A4 Hai Mặt TỰ CO GIÃN KÍN TRANG (v5.1)
 * - Dùng WeeklyAutoFit chọn cỡ chữ + cỡ hình LỚN NHẤT kín 88–95% trang A4 mà 100% đúng 2 trang.
 * - Mặt 1: Phần A (9 Biển 3x3) + Phần B (4–5 Biển Tầng 6/7/8/9) tự động phóng to hình (tới 2.3cm) & chữ (tới 9.5pt).
 * - Mặt 2: 3 từ -> 1 cột Oxford chuẩn đề thi (10–11.5pt); 4 từ -> 2 cột 2x2 (9–10.5pt) + khung Tự chấm / Chấm nhanh giãn đều cuối trang.
 */

const WeeklyDocx = (function () {
  const SPEC = {
    pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
    pgMar: '<w:pgMar w:top="340" w:right="397" w:bottom="340" w:left="397" w:header="140" w:footer="170" w:gutter="0"/>',
    fullW: 11112,
    col3W: 3704,
    col2W: 5556
  };

  function buildStudentMcqGrid(signs, mediaMap, docPrRef, startNum, prof) {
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
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: prof.szStem, color: '0F172A' }) + P.runXml(s.stem || 'What does this sign mean?', { sz: prof.szStem }), { before: 6, after: 10, line: prof.ln }),
          m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, prof.imgA) : '',
          ...['A', 'B', 'C', 'D'].map((k, oi) =>
            P.pXml(P.runXml(`${k}. `, { bold: true, sz: prof.szOpt }) + P.runXml(s.opts[oi] || '', { sz: prof.szOpt }), { before: 3, after: 6, line: prof.ln - 4, indentLeft: 24 })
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
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="44" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="44" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildTeacherMcqGrid(signs, mediaMap, docPrRef, startNum, prof) {
    const P = DocxXmlParts;
    const cw = SPEC.col3W;
    const imgW = Math.round(prof.imgA * 567 + 160);
    const txtW = cw - imgW;
    const rows = [];

    for (let r = 0; r < signs.length; r += 3) {
      const grp = [0, 1, 2].map((c) => ({ idx: r + c, s: signs[r + c] || null }));

      const rStem = grp.map(({ idx, s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: prof.szStem, color: '0F172A' }) + P.runXml(s.stem || '', { sz: prof.szStem }), { before: 4, after: 4, line: prof.ln - 8 }) + '</w:tc>';
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rStem + '</w:tr>');

      const rMid = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc><w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const cImg = `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, prof.imgA) : P.pXml('', { after: 0 })) + '</w:tc>';
        const cTxt = `<w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          P.pXml(P.runXml(`[${s.code}] ĐÁP ÁN: ${s.ans}`, { bold: true, sz: prof.szNote, color: 'DC2626' }), { before: 2, after: 3, line: prof.ln - 14 }) +
          P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: Math.max(11, prof.szNote - 1), color: '0F172A' }), { before: 0, after: 2, line: prof.ln - 18 }) +
          P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: Math.max(11, prof.szNote - 1), color: '1D4ED8' }), { before: 0, after: 2, line: prof.ln - 18 }) + '</w:tc>';
        return cImg + cTxt;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rMid + '</w:tr>');

      const rBot = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const optPs = ['A', 'B', 'C', 'D'].map((k, oi) => {
          const ok = s.ans === k;
          return P.pXml(
            P.runXml(`${k}. `, { bold: true, sz: prof.szOpt, color: ok ? 'DC2626' : '0F172A' }) +
            P.runXml(s.opts[oi] || '', { bold: ok, sz: prof.szOpt, color: ok ? 'DC2626' : '0F172A' }),
            { before: 2, after: 3, line: prof.ln - 10, indentLeft: 14 }
          );
        }).join('');
        const synTxt = Array.isArray(s.syn) && s.syn.length ? s.syn.slice(0, 3).join(' · ') : '';
        const noteP = P.pXml(
          (synTxt ? P.runXml('ĐN: ', { bold: true, sz: prof.szNote, color: '1E3A8A' }) + P.runXml(synTxt + ' | ', { italic: true, sz: prof.szNote, color: '334155' }) : '') +
          (s.trap ? P.runXml('Mẹo: ', { bold: true, sz: prof.szNote, color: '92400E' }) + P.runXml(s.trap, { sz: prof.szNote, color: '1F2937' }) : ''),
          { before: 3, after: 4, line: prof.ln - 16 }
        );
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${optPs}${noteP}</w:tc>`;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rBot + '</w:tr>');
    }

    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:insideH w:val="single" w:sz="2" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="28" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="28" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildPartBBlock(partB, mediaMap, docPrRef, isTeacher, prof) {
    const P = DocxXmlParts;
    const n = (partB.signs || []).length;
    if (!n) return '';
    const colW = Math.floor(SPEC.fullW / n);
    const gridCols = Array.from({ length: n }, (_, i) => `<w:gridCol w:w="${i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW}"/>`).join('');
    const bar = P.pXml('', { before: 0, after: 16, line: 40 }) +
      QcvnDocx.blackBarXml(partB.title, isTeacher ? 'ĐÁP ÁN ĐỎ & CHÚ THÍCH FULL' : 'PHẦN NÂNG CẤP THEO KHỐI LỚP', SPEC.fullW);
    const szB = prof.szB || 14;
    const imgB = prof.imgB || 1.5;

    if (partB.mode === 'MATCH_EN' || partB.mode === 'MATCH_SYN') {
      const imgCells = partB.answers.map((ansObj, i) => {
        const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
        const m = mediaMap[ansObj.sign.code];
        const lbl = isTeacher
          ? P.pXml(P.runXml(`Câu ${ansObj.qNum} → ${ansObj.answerLetter}`, { bold: true, sz: szB, color: 'DC2626' }), { align: 'center', before: 4, after: 6, line: 175 })
          : P.pXml(P.runXml(`Câu ${ansObj.qNum}: _____`, { bold: true, sz: szB, color: '0F172A' }), { align: 'center', before: 4, after: 6, line: 175 });
        const viNote = isTeacher
          ? P.pXml(P.runXml(`[${ansObj.sign.code}] ${ansObj.sign.vi}`, { bold: true, sz: Math.max(11, szB - 2), color: '1D4ED8' }), { align: 'center', before: 3, after: 3, line: 160 })
          : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${lbl}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : ''}${viNote}</w:tc>`;
      }).join('');

      const bankText = partB.bank.map((b) => `${b.letter}. ${b.text}`).join('     |     ');
      const bankRow = `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="${n}"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
        P.pXml(P.runXml('NGÂN HÀNG NỐI:  ', { bold: true, sz: szB, color: '1E3A8A' }) + P.runXml(bankText, { bold: true, sz: szB, color: '0F172A' }), { before: 10, after: 10, line: 195 }) +
        (isTeacher ? P.pXml(P.runXml('Giải thích nhanh: ', { bold: true, sz: Math.max(12, szB - 1), color: '92400E' }) + P.runXml(partB.answers.map((a) => `C${a.qNum}(${a.answerLetter}): ${a.sign.vi}`).join(' · '), { sz: Math.max(12, szB - 1), color: '334155' }), { before: 2, after: 6, line: 170 }) : '') +
        '</w:tc></w:tr>';

      return bar +
        `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
        `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="32" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="32" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
        `<w:tblGrid>${gridCols}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${imgCells}</w:tr>${bankRow}</w:tbl>`;
    }

    if (partB.mode === 'REVERSE_IMG') {
      const imgCells = partB.bank.map((b, i) => {
        const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
        const m = mediaMap[b.sign.code];
        const hdr = P.pXml(P.runXml(`HÌNH [${b.letter}]` + (isTeacher ? ` · ${b.sign.code}` : ''), { bold: true, sz: szB, color: '1E3A8A' }), { align: 'center', before: 3, after: 5, line: 170 });
        const vi = isTeacher ? P.pXml(P.runXml(b.sign.vi, { bold: true, sz: Math.max(11, szB - 2), color: '1D4ED8' }), { align: 'center', before: 2, after: 2, line: 155 }) : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${hdr}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : ''}${vi}</w:tc>`;
      }).join('');

      const sitPs = partB.answers.map((a) => {
        const ansPart = isTeacher
          ? P.runXml(` → HÌNH [${a.answerLetter}] (${a.sign.code}: ${a.sign.vi})`, { bold: true, sz: szB, color: 'DC2626' })
          : P.runXml('  → Chọn Hình: [ ___ ]', { bold: true, sz: szB, color: '1E3A8A' });
        return P.pXml(P.runXml(`Câu ${a.qNum}. `, { bold: true, sz: szB, color: '0F172A' }) + P.runXml(a.situation, { sz: szB, color: '1F2937' }) + ansPart, { before: 5, after: 6, line: prof.ln - 8 });
      }).join('');

      return bar +
        `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
        `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="32" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="32" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
        `<w:tblGrid>${gridCols}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${imgCells}</w:tr>` +
        `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="${n}"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${sitPs}</w:tc></w:tr></w:tbl>`;
    }

    // RECALL_FILL (Grade 9)
    const cells = partB.answers.map((a, i) => {
      const w = i === n - 1 ? (SPEC.fullW - colW * (n - 1)) : colW;
      const m = mediaMap[a.sign.code];
      const top = P.pXml(P.runXml(`Câu ${a.qNum} (${a.wordCount} từ)` + (isTeacher ? ` · ${a.sign.code}` : ''), { bold: true, sz: szB, color: '0F172A' }), { align: 'center', before: 3, after: 5, line: 170 });
      const mid = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : '';
      const bot = isTeacher
        ? P.pXml(P.runXml(a.phrase, { bold: true, sz: szB, color: 'DC2626' }), { align: 'center', before: 5, after: 3, line: 165 }) +
          P.pXml(P.runXml(a.sign.vi, { bold: true, sz: Math.max(11, szB - 2), color: '1D4ED8' }), { align: 'center', before: 1, after: 2, line: 158 }) +
          P.pXml(P.runXml('ĐN: ' + (a.sign.syn || []).slice(0, 2).join(' · '), { italic: true, sz: Math.max(11, szB - 2), color: '334155' }), { align: 'center', before: 1, after: 2, line: 155 })
        : P.pXml(P.runXml(a.cue, { bold: true, sz: szB, color: '1E3A8A' }), { align: 'center', before: 7, after: 7, line: 175 }) +
          P.pXml(P.runXml('..............................', { sz: szB, color: '64748B' }), { align: 'center', before: 5, after: 5, line: 170 });
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${top}${mid}${bot}</w:tc>`;
    }).join('');

    return bar +
      `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="28" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="28" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid>${gridCols}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr></w:tbl>`;
  }

  function buildSummaryBoxXml(packet, isTeacher, brandText, writeLines) {
    const P = DocxXmlParts;
    const totalS = packet.allSigns.length;
    const totalD = packet.dicts.length * 2;
    const nLines = Math.max(3, Math.min(8, writeLines || 4));
    if (isTeacher) {
      const kA = packet.partA.map((s, i) => `${i + 1}-${s.ans}`).join(' · ');
      let kB = '';
      if (packet.partB.mode === 'PLAIN_MCQ') kB = packet.partB.signs.map((s, i) => `${10 + i}-${s.ans}`).join(' · ');
      else if (packet.partB.mode === 'RECALL_FILL') kB = packet.partB.answers.map((a) => `${a.qNum}: ${a.phrase}`).join(' · ');
      else kB = packet.partB.answers.map((a) => `${a.qNum}-${a.answerLetter}`).join(' · ');
      const dLines = [];
      let qn = 1;
      packet.dicts.forEach((e) => (e.q || []).forEach((q) => { dLines.push(`${qn}. ${q.a}`); qn++; }));

      return [
        P.pXml(P.runXml(`BẢNG CHẤM NHANH SIÊU TỐC — LỚP ${packet.grade} (${packet.tierInfo.shortName})`, { bold: true, sz: 17, color: 'DC2626' }), { before: 10, after: 16, line: 205, bottomRule: true }),
        P.pXml(P.runXml('Mặt 1 · Phần A (1–9): ', { bold: true, sz: 16 }) + P.runXml(kA, { bold: true, sz: 16, color: 'DC2626' }), { before: 8, after: 10, line: 200 }),
        P.pXml(P.runXml(`Mặt 1 · Phần B (10–${totalS}): `, { bold: true, sz: 16 }) + P.runXml(kB, { bold: true, sz: 16, color: 'DC2626' }), { before: 6, after: 14, line: 200 }),
        P.pXml(P.runXml(`Mặt 2 · Từ điển (${totalD} câu): `, { bold: true, sz: 16 }) + P.runXml(dLines.join('   |   '), { bold: true, sz: 16, color: 'DC2626' }), { before: 6, after: 14, line: 200 }),
        P.pXml(P.runXml(brandText ? ('Nội bộ GV: ' + brandText) : 'Giữ riêng trên bàn GV — Gửi 4 Ảnh Giải Zalo HD cho lớp cuối tuần.', { italic: true, sz: 14, color: '64748B' }), { before: 8, after: 6, line: 185 })
      ].join('');
    }

    const lineStr = '.'.repeat(118);
    const linesXml = [];
    for (let i = 1; i <= nLines; i++) {
      linesXml.push(P.pXml(P.runXml(`${i}. ${lineStr}`, { sz: 16, color: '64748B' }), { before: 12, after: 16, line: 215 }));
    }
    return [
      P.pXml(P.runXml('GÓC TỰ CHẤM ZALO & GHI CHÉP SỬA LỖI SAI', { bold: true, sz: 18, color: '1E3A8A' }), { before: 10, after: 16, line: 210, bottomRule: true }),
      P.pXml(P.runXml(`• Điểm Mặt 1 (Biển báo): ____ / ${totalS}     |     Điểm Mặt 2 (Từ điển): ____ / ${totalD}     |     Chữ ký GV kiểm tra: _______________`, { bold: true, sz: 17, color: '0F172A' }), { before: 8, after: 14, line: 210 }),
      P.pXml(P.runXml('• Hướng dẫn: Dùng bút đỏ đối chiếu 4 ảnh giải trên nhóm Zalo lớp, sau đó ghi lại Nghĩa Tiếng Việt + 2 từ đồng nghĩa (hoặc cụm 2–3 từ điển) của ĐÚNG các câu làm sai:', { italic: true, sz: 15, color: '334155' }), { before: 4, after: 14, line: 195 }),
      ...linesXml
    ].join('');
  }

  function buildPage2DictXml(packet, opts, isTeacher, docPrRef, mediaMap, brandText, overflowSigns, prof2, prof1) {
    const P = DocxXmlParts;
    const dicts = packet.dicts;
    const rows = [];
    let qNum = 1;

    if (prof2.cols === 1) {
      // 1-Column Classic Full-Width Oxford Layout (for 3-word weeks A & C -> fills 90-95% of Page 2!)
      dicts.forEach((e) => {
        const inner = OxDictDocx.buildOxfordCellInnerXml(e, qNum, opts, isTeacher, docPrRef, prof2);
        qNum += (e.q || []).length;
        rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/></w:tcPr>${inner}</w:tc></w:tr>`);
      });
      rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${buildSummaryBoxXml(packet, isTeacher, brandText, prof2.writeLines)}</w:tc></w:tr>`);

      return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:insideH w:val="single" w:sz="6" w:color="94A3B8"/><w:insideV w:val="none"/></w:tblBorders>' +
        `<w:tblCellMar><w:top w:w="${prof2.pad}" w:type="dxa"/><w:left w:w="95" w:type="dxa"/><w:bottom w:w="${prof2.pad}" w:type="dxa"/><w:right w:w="95" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
        `<w:tblGrid><w:gridCol w:w="${SPEC.fullW}"/></w:tblGrid>` +
        rows.join('') + '</w:tbl>';
    }

    // 2-Column 2x2 Balanced Grid (for 4-word weeks B -> fills 90-95% of Page 2!)
    const halfW = SPEC.col2W;
    for (let r = 0; r < dicts.length; r += 2) {
      const eL = dicts[r];
      const eR = dicts[r + 1] || null;
      const xmlL = OxDictDocx.buildOxfordCellInnerXml(eL, qNum, opts, isTeacher, docPrRef, prof2);
      qNum += (eL.q || []).length;
      const xmlR = eR ? OxDictDocx.buildOxfordCellInnerXml(eR, qNum, opts, isTeacher, docPrRef, prof2) : P.pXml('', { after: 0 });
      if (eR) qNum += (eR.q || []).length;
      rows.push(
        '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlL}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlR}</w:tc></w:tr>`
      );
    }
    rows.push(
      `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${buildSummaryBoxXml(packet, isTeacher, brandText, prof2.writeLines)}</w:tc></w:tr>`
    );

    let out = `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      `<w:tblCellMar><w:top w:w="${prof2.pad}" w:type="dxa"/><w:left w:w="62" w:type="dxa"/><w:bottom w:w="${prof2.pad}" w:type="dxa"/><w:right w:w="62" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${halfW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';

    if (overflowSigns && overflowSigns.length) {
      out += P.pXml('', { before: 0, after: 14, line: 40 }) +
        (isTeacher ? buildTeacherMcqGrid(overflowSigns, mediaMap, docPrRef, 13, prof1) : buildStudentMcqGrid(overflowSigns, mediaMap, docPrRef, 13, prof1));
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

    const isPlain = packet.partB.mode === 'PLAIN_MCQ';
    const page1PlainSigns = isPlain ? packet.allSigns.slice(0, 12) : [];
    const page2Overflow = isPlain ? packet.allSigns.slice(12) : [];

    // Dynamically pick the LARGEST font & image profile that strictly fits 2 A4 sides!
    const prof1 = WeeklyAutoFit.pickPage1Profile(packet, isTeacher);
    const prof2 = WeeklyAutoFit.pickPage2Profile(packet, isTeacher, page2Overflow.length > 0);

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(packet.allSigns, 260, onStep);
    const oxIcons = await OxIcons.getDocxIconPngs();
    mediaList.push(
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: oxIcons.key.bytes, w: oxIcons.key.w, h: oxIcons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: oxIcons.spk.bytes, w: oxIcons.spk.w, h: oxIcons.spk.h }
    );

    const docPrRef = { next: 1 };
    const body = [];
    const clsTxt = opts.classTag ? `LỚP ${String(opts.classTag).toUpperCase()}` : `KHỐI ${packet.grade}`;
    const tag = `TUẦN ${wk.weekInSem} (HK${wk.sem}) · UNIT ${wk.unit}${wk.part} — ${clsTxt}`;

    for (let ci = 0; ci < copies.length; ci++) {
      const seat = copies[ci];
      if (ci > 0) body.push(P.pageBreakXml());

      const h1 = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 1/2) · ${tag} — ${packet.tierInfo.shortName.toUpperCase()}`
        : `PHIẾU ${tag} · MẶT 1: ${packet.allSigns.length} BIỂN BÁO (${packet.tierInfo.shortName.toUpperCase()})`;
      const info1 = isTeacher
        ? `Đáp án IN ĐẬM ĐỎ · Tự co giãn kín 2 mặt A4 (${packet.allSigns.length} biển + ${packet.dicts.length} từ · Unit ${wk.unit}: A 3 + B 4 + C 3 = 10 từ)`
        : (seat
          ? `Bản riêng: ${seat}   |   Lớp: ${opts.classTag || '.......'}   |   Tự chấm Mặt 1: ___/${packet.allSigns.length}`
          : `Họ và tên: .............................................   Lớp: ${opts.classTag || '.......'}   Tự chấm Mặt 1: ___/${packet.allSigns.length}`);

      body.push(
        QcvnDocx.blackBarXml(h1, brandText, SPEC.fullW),
        P.pXml(P.runXml(info1, { bold: true, sz: 15, color: isTeacher ? 'DC2626' : '0F172A' }), { before: 10, after: 14, line: 190 })
      );

      if (isPlain) {
        body.push(isTeacher
          ? buildTeacherMcqGrid(page1PlainSigns, mediaMap, docPrRef, 1, prof1)
          : buildStudentMcqGrid(page1PlainSigns, mediaMap, docPrRef, 1, prof1));
      } else {
        body.push(
          isTeacher ? buildTeacherMcqGrid(packet.partA, mediaMap, docPrRef, 1, prof1) : buildStudentMcqGrid(packet.partA, mediaMap, docPrRef, 1, prof1),
          buildPartBBlock(packet.partB, mediaMap, docPrRef, isTeacher, prof1)
        );
      }

      body.push(P.pageBreakXml());

      const h2 = isTeacher
        ? `BẢN GIÁO VIÊN (MẶT 2/2) · ${tag} — ${packet.dicts.length} TỪ ĐIỂN OXFORD (${packet.dicts.length * 2} CÂU)`
        : `PHIẾU ${tag} · MẶT 2: ${packet.dicts.length} MỤC TỪ ĐIỂN OXFORD (${wk.partLabel.toUpperCase()})`;

      body.push(
        QcvnDocx.blackBarXml(h2, brandText, SPEC.fullW),
        P.pXml('', { before: 0, after: 16, line: 45 }),
        buildPage2DictXml(packet, { wordCountBlanks: opts.wordCountBlanks !== false }, isTeacher, docPrRef, mediaMap, brandText, page2Overflow, prof2, prof1)
      );
    }

    const hRef = hasHeader ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';
    body.push(`<w:sectPr>${hRef}<w:footerReference w:type="default" r:id="rIdFooter1"/>${SPEC.pgSz}${SPEC.pgMar}<w:cols w:num="1"/></w:sectPr>`);

    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_2MatA4' : 'PhieuHS_2MatA4';
    const fname = `Combo_Lop${packet.grade}_HK${wk.sem}_Tuan${wk.weekInSem}_U${wk.unit}${wk.part}_${role}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_COMBO_DOCX', `Đã xuất ${fname} [AutoFit P1:${prof1.name}, P2:${prof2.name}/${prof2.cols}cot] (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size, p1: prof1.name, p2: prof2.name };
  }

  return { exportWeeklySheetDocx };
})();

window.WeeklyDocx = WeeklyDocx;
