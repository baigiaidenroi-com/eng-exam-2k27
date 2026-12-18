/**
 * 10h2_weekly_docx.js - Xuất Phiếu Tuần 2 Mặt A4 (Min 10pt HS · 2x3 + 2x4 · HD Tư Duy Chữ Ngược 180°) (v5.2)
 * - Mặt 1: 6 Trắc nghiệm (2x3) + 7–8 Biển Phần B (2x4 rộng rãi 49mm/ô), hình to tới 2.2cm, chữ HS >= 10pt.
 *   * Lớp 9 (Tự điền từ khóa): Bỏ hoàn toàn dòng chấm ..... thừa; chia 1–2 dòng cách rộng rãi (line 360) để viết tay thoải mái.
 * - Mặt 2: 3–4 Mục Từ điển Oxford (>= 10pt) + dải điểm tự chấm +
 *   SECTION RIÊNG bên dưới in ảnh 300 DPI xoay ngược 180° "HƯỚNG DẪN TƯ DUY SUY LUẬN (KHÔNG ĐÁP ÁN)" cỡ chữ TO 10–10.5pt!
 */

const WeeklyDocx = (function () {
  const SPEC = {
    pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
    pgMar: '<w:pgMar w:top="310" w:right="397" w:bottom="310" w:left="397" w:header="130" w:footer="160" w:gutter="0"/>',
    fullW: 11112,
    col3W: 3704,
    col4W: 2778,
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
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: prof.szStem, color: '0F172A' }) + P.runXml(s.stem || 'What does this sign mean?', { sz: prof.szStem }), { before: 4, after: 8, line: prof.ln }),
          m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, prof.imgA) : '',
          ...['A', 'B', 'C', 'D'].map((k, oi) =>
            P.pXml(P.runXml(`${k}. `, { bold: true, sz: prof.szOpt }) + P.runXml(s.opts[oi] || '', { sz: prof.szOpt }), { before: 2, after: 4, line: prof.ln - 4, indentLeft: 20 })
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
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="42" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="42" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildTeacherMcqGrid(signs, mediaMap, docPrRef, startNum, prof) {
    const P = DocxXmlParts;
    const cw = SPEC.col3W;
    const imgW = Math.round(prof.imgA * 567 + 150);
    const txtW = cw - imgW;
    const rows = [];

    for (let r = 0; r < signs.length; r += 3) {
      const grp = [0, 1, 2].map((c) => ({ idx: r + c, s: signs[r + c] || null }));

      const rStem = grp.map(({ idx, s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>` +
          P.pXml(P.runXml(`Câu ${startNum + idx}. `, { bold: true, sz: prof.szStem, color: '0F172A' }) + P.runXml(s.stem || '', { sz: prof.szStem }), { before: 3, after: 3, line: prof.ln - 8 }) + '</w:tc>';
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rStem + '</w:tr>');

      const rMid = grp.map(({ s }) => {
        if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc><w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[s.code];
        const cImg = `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, prof.imgA) : P.pXml('', { after: 0 })) + '</w:tc>';
        const cTxt = `<w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
          P.pXml(P.runXml(`[${s.code}] ĐÁP ÁN: ${s.ans}`, { bold: true, sz: prof.szNote, color: 'DC2626' }), { before: 2, after: 2, line: prof.ln - 14 }) +
          P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: Math.max(12, prof.szNote - 1), color: '0F172A' }), { before: 0, after: 2, line: prof.ln - 18 }) +
          P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: Math.max(12, prof.szNote - 1), color: '1D4ED8' }), { before: 0, after: 2, line: prof.ln - 18 }) + '</w:tc>';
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
            { before: 1, after: 2, line: prof.ln - 10, indentLeft: 12 }
          );
        }).join('');
        const synTxt = Array.isArray(s.syn) && s.syn.length ? s.syn.slice(0, 2).join(' · ') : '';
        const noteP = P.pXml(
          (synTxt ? P.runXml('ĐN: ', { bold: true, sz: prof.szNote, color: '1E3A8A' }) + P.runXml(synTxt + ' | ', { italic: true, sz: prof.szNote, color: '334155' }) : '') +
          (s.trap ? P.runXml('Mẹo: ', { bold: true, sz: prof.szNote, color: '92400E' }) + P.runXml(s.trap, { sz: prof.szNote, color: '1F2937' }) : ''),
          { before: 2, after: 3, line: prof.ln - 16 }
        );
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${optPs}${noteP}</w:tc>`;
      }).join('');
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + rBot + '</w:tr>');
    }

    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/>' +
      '<w:insideH w:val="single" w:sz="2" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="26" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="26" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  // Part B: 7–8 signs cleanly arranged in a spacious 2 rows x 4 columns grid (49mm per cell!)
  function buildPartBBlock(partB, mediaMap, docPrRef, isTeacher, prof) {
    const P = DocxXmlParts;
    const n = (partB.signs || []).length;
    if (!n) return '';
    const cw = SPEC.col4W;
    const grid4 = `<w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/>`;
    const wrap4 = (rXml, lr) => `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders><w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="${lr}" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="${lr}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid4}</w:tblGrid>${rXml}</w:tbl>`;
    const bar = P.pXml('', { before: 0, after: 14, line: 40 }) +
      QcvnDocx.blackBarXml(partB.title, isTeacher ? 'ĐÁP ÁN ĐỎ & CHÚ THÍCH FULL' : 'PHẦN NÂNG CẤP THEO KHỐI LỚP', SPEC.fullW);
    const szB = prof.szB || 20;
    const imgB = prof.imgB || 1.75;

    if (partB.mode === 'MATCH_EN' || partB.mode === 'MATCH_SYN') {
      const rows = [];
      for (let r = 0; r < partB.answers.length; r += 4) {
        const cells = [0, 1, 2, 3].map((c) => {
          const a = partB.answers[r + c];
          if (!a) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
          const m = mediaMap[a.sign.code];
          const lbl = isTeacher
            ? P.pXml(P.runXml(`Câu ${a.qNum} → ${a.answerLetter}`, { bold: true, sz: szB, color: 'DC2626' }), { align: 'center', before: 3, after: 4, line: 190 })
            : P.pXml(P.runXml(`Câu ${a.qNum}: _____`, { bold: true, sz: szB, color: '0F172A' }), { align: 'center', before: 3, after: 4, line: 190 });
          const vi = isTeacher ? P.pXml(P.runXml(`[${a.sign.code}] ${a.sign.vi}`, { bold: true, sz: Math.max(12, szB - 3), color: '1D4ED8' }), { align: 'center', before: 2, after: 2, line: 165 }) : '';
          return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${lbl}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : ''}${vi}</w:tc>`;
        }).join('');
        rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`);
      }

      const half = Math.ceil(partB.bank.length / 2);
      const colL = partB.bank.slice(0, half).map((b) => P.pXml(P.runXml(`${b.letter}. `, { bold: true, sz: szB, color: '1E3A8A' }) + P.runXml(b.text, { bold: true, sz: szB, color: '0F172A' }), { before: 3, after: 4, line: prof.ln - 8 })).join('');
      const colR = partB.bank.slice(half).map((b) => P.pXml(P.runXml(`${b.letter}. `, { bold: true, sz: szB, color: '1E3A8A' }) + P.runXml(b.text, { bold: true, sz: szB, color: '0F172A' }), { before: 3, after: 4, line: prof.ln - 8 })).join('');
      rows.push(
        '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        `<w:tc><w:tcPr><w:tcW w:w="${SPEC.col2W}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${colL}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="${SPEC.col2W}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${colR}</w:tc></w:tr>`
      );

      return bar + wrap4(rows.join(''), 30);
    }

    if (partB.mode === 'REVERSE_IMG') {
      const rows = [];
      for (let r = 0; r < partB.bank.length; r += 4) {
        const cells = [0, 1, 2, 3].map((c) => {
          const b = partB.bank[r + c];
          if (!b) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
          const m = mediaMap[b.sign.code];
          const hdr = P.pXml(P.runXml(`HÌNH [${b.letter}]` + (isTeacher ? ` · ${b.sign.code}` : ''), { bold: true, sz: szB, color: '1E3A8A' }), { align: 'center', before: 2, after: 4, line: 185 });
          const vi = isTeacher ? P.pXml(P.runXml(b.sign.vi, { bold: true, sz: Math.max(12, szB - 3), color: '1D4ED8' }), { align: 'center', before: 2, after: 2, line: 160 }) : '';
          return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${hdr}${m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : ''}${vi}</w:tc>`;
        }).join('');
        rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`);
      }

      const half = Math.ceil(partB.answers.length / 2);
      const mkSit = (a) => {
        const tail = isTeacher
          ? P.runXml(` → [${a.answerLetter}] (${a.sign.code})`, { bold: true, sz: szB - 1, color: 'DC2626' })
          : P.runXml(' → [ ___ ]', { bold: true, sz: szB - 1, color: '1E3A8A' });
        return P.pXml(P.runXml(`C${a.qNum}. `, { bold: true, sz: szB - 1, color: '0F172A' }) + P.runXml(a.situation, { sz: szB - 1, color: '1F2937' }) + tail, { before: 3, after: 4, line: prof.ln - 10 });
      };
      const sL = partB.answers.slice(0, half).map(mkSit).join('');
      const sR = partB.answers.slice(half).map(mkSit).join('');
      rows.push(
        '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        `<w:tc><w:tcPr><w:tcW w:w="${SPEC.col2W}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${sL}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="${SPEC.col2W}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${sR}</w:tc></w:tr>`
      );

      return bar + wrap4(rows.join(''), 30);
    }

    // RECALL_FILL (Grade 9 — 2 rows x 4 spacious cols, ZERO redundant dots, generous 2-line spacing!)
    const rows = [];
    for (let r = 0; r < partB.answers.length; r += 4) {
      const cells = [0, 1, 2, 3].map((c) => {
        const a = partB.answers[r + c];
        if (!a) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
        const m = mediaMap[a.sign.code];
        const top = P.pXml(P.runXml(`Câu ${a.qNum} (${a.wordCount} từ)` + (isTeacher ? ` · ${a.sign.code}` : ''), { bold: true, sz: szB - 1, color: '0F172A' }), { align: 'center', before: 2, after: 4, line: 185 });
        const mid = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, imgB) : '';
        let bot = '';
        if (isTeacher) {
          bot = P.pXml(P.runXml(a.phrase, { bold: true, sz: szB - 1, color: 'DC2626' }), { align: 'center', before: 5, after: 3, line: 175 }) +
            P.pXml(P.runXml(a.sign.vi, { bold: true, sz: Math.max(12, szB - 3), color: '1D4ED8' }), { align: 'center', before: 1, after: 2, line: 160 }) +
            P.pXml(P.runXml('ĐN: ' + (a.sign.syn || []).slice(0, 2).join(' · '), { italic: true, sz: Math.max(12, szB - 3), color: '334155' }), { align: 'center', before: 1, after: 2, line: 155 });
        } else {
          // Generous 2-line handwriting space directly on the first-letter blanks — NO redundant dots!
          const lines = (a.cueLines && a.cueLines.length) ? a.cueLines : [a.cue];
          bot = lines.map((ln, li) =>
            P.pXml(P.runXml(ln, { bold: true, sz: szB, color: '1E3A8A' }), {
              align: 'center',
              before: li === 0 ? 75 : 95,
              after: li === lines.length - 1 ? 45 : 35,
              line: 260
            })
          ).join('');
        }
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${top}${mid}${bot}</w:tc>`;
      }).join('');
      rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`);
    }

    return bar +
      `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
      `<w:tblCellMar><w:top w:w="${prof.pad}" w:type="dxa"/><w:left w:w="26" w:type="dxa"/><w:bottom w:w="${prof.pad}" w:type="dxa"/><w:right w:w="26" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
      `<w:tblGrid>${grid4}</w:tblGrid>${rows.join('')}</w:tbl>`;
  }

  function buildTeacherQuickKeyXml(packet, brandText) {
    const P = DocxXmlParts;
    const totalS = packet.allSigns.length;
    const totalD = packet.dicts.length * 2;
    const kA = packet.partA.map((s, i) => `${i + 1}-${s.ans}`).join(' · ');
    let kB = '';
    if (packet.partB.mode === 'PLAIN_MCQ') kB = packet.partB.signs.map((s, i) => `${packet.partA.length + 1 + i}-${s.ans}`).join(' · ');
    else if (packet.partB.mode === 'RECALL_FILL') kB = packet.partB.answers.map((a) => `${a.qNum}: ${a.phrase}`).join(' · ');
    else kB = packet.partB.answers.map((a) => `${a.qNum}-${a.answerLetter}`).join(' · ');
    const dLines = [];
    let qn = 1;
    packet.dicts.forEach((e) => (e.q || []).forEach((q) => { dLines.push(`${qn}. ${q.a}`); qn++; }));

    const inner = [
      P.pXml(P.runXml(`BẢNG CHẤM NHANH SIÊU TỐC — LỚP ${packet.grade} (${packet.tierInfo.shortName})`, { bold: true, sz: 19, color: 'DC2626' }), { before: 8, after: 14, line: 215, bottomRule: true }),
      P.pXml(P.runXml(`Mặt 1 · Phần A (1–${packet.partA.length}): `, { bold: true, sz: 18 }) + P.runXml(kA, { bold: true, sz: 18, color: 'DC2626' }), { before: 8, after: 10, line: 210 }),
      P.pXml(P.runXml(`Mặt 1 · Phần B (${packet.partA.length + 1}–${totalS}): `, { bold: true, sz: 18 }) + P.runXml(kB, { bold: true, sz: 18, color: 'DC2626' }), { before: 6, after: 12, line: 210 }),
      P.pXml(P.runXml(`Mặt 2 · Từ điển (${totalD} câu): `, { bold: true, sz: 18 }) + P.runXml(dLines.join('   |   '), { bold: true, sz: 18, color: 'DC2626' }), { before: 6, after: 12, line: 210 }),
      P.pXml(P.runXml(brandText ? ('Nội bộ GV: ' + brandText) : 'Gửi 4 Ảnh Giải Zalo HD cho lớp tự chấm cuối tuần.', { italic: true, sz: 15, color: '64748B' }), { before: 6, after: 4, line: 190 })
    ].join('');

    return P.pXml('', { before: 0, after: 18, line: 45 }) +
      `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="DC2626"/><w:left w:val="single" w:sz="6" w:color="DC2626"/><w:bottom w:val="single" w:sz="6" w:color="DC2626"/><w:right w:val="single" w:sz="6" w:color="DC2626"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="36" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="36" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${SPEC.fullW}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="FEF2F2"/></w:tcPr>${inner}</w:tc></w:tr></w:tbl>`;
  }

  function buildPage2DictXml(packet, opts, isTeacher, docPrRef, mediaMap, brandText, overflowSigns, prof2, prof1, guidePngInfo) {
    const P = DocxXmlParts;
    const dicts = packet.dicts;
    const rows = [];
    let qNum = 1;
    let dictTbl = '';

    if (prof2.cols === 1) {
      dicts.forEach((e) => {
        const inner = OxDictDocx.buildOxfordCellInnerXml(e, qNum, opts, isTeacher, docPrRef, prof2);
        qNum += (e.q || []).length;
        rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/></w:tcPr>${inner}</w:tc></w:tr>`);
      });
      dictTbl = `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:insideH w:val="single" w:sz="6" w:color="94A3B8"/><w:insideV w:val="none"/></w:tblBorders>' +
        `<w:tblCellMar><w:top w:w="${prof2.pad}" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="${prof2.pad}" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
        `<w:tblGrid><w:gridCol w:w="${SPEC.fullW}"/></w:tblGrid>${rows.join('')}</w:tbl>`;
    } else {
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
      dictTbl = `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
        '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
        `<w:tblCellMar><w:top w:w="${prof2.pad}" w:type="dxa"/><w:left w:w="58" w:type="dxa"/><w:bottom w:w="${prof2.pad}" w:type="dxa"/><w:right w:w="58" w:type="dxa"/></w:tblCellMar></w:tblPr>` +
        `<w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${halfW}"/></w:tblGrid>${rows.join('')}</w:tbl>`;
    }

    let extra = '';
    if (overflowSigns && overflowSigns.length) {
      extra += P.pXml('', { before: 0, after: 14, line: 40 }) +
        (isTeacher ? buildTeacherMcqGrid(overflowSigns, mediaMap, docPrRef, 13, prof1) : buildStudentMcqGrid(overflowSigns, mediaMap, docPrRef, 13, prof1));
    }

    if (isTeacher) {
      return dictTbl + extra + buildTeacherQuickKeyXml(packet, brandText);
    }

    // STUDENT PAGE 2: Slim Score Strip + SEPARATE Upside-Down 180° Thinking Guide Section (NO KEY!)
    const scoreStrip = P.pXml(
      P.runXml(`TỰ CHẤM ZALO · Mặt 1: ___/${packet.allSigns.length}   |   Mặt 2: ___/${dicts.length * 2}   |   Chữ ký GV: ______________   `, { bold: true, sz: 18, color: '0F172A' }) +
      P.runXml('▼ Lật ngược 180° xem Gợi ý Tư duy bên dưới (không đáp án)', { italic: true, sz: 17, color: '1D4ED8' }),
      { align: 'center', before: 45, after: 20, line: 210, bottomRule: true }
    );
    const guideImg = guidePngInfo
      ? DictGuidePng.exactBannerImageParagraphXml(guidePngInfo.rId, docPrRef.next++, guidePngInfo.printWcm, guidePngInfo.printHcm)
      : '';
    return dictTbl + extra + scoreStrip + guideImg;
  }

  async function exportWeeklySheetDocx(packet, opts, isTeacher, onStep) {
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
    if (isTeacher && window.WeeklyTeacherDocx) {
      return WeeklyTeacherDocx.exportTeacherDocx(packet, opts, onStep);
    }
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

    // Pre-render the 180° Upside-Down Thinking Guide PNG for Student Edition so AutoFit knows its exact height in mm!
    let guidePngInfo = null;
    if (!isTeacher && window.DictGuidePng) {
      const gp = DictGuidePng.renderUpsideDownGuidePng(packet.dicts, { brandText });
      guidePngInfo = Object.assign({ rId: 'rIdOxGuide180', fileName: 'ox_guide_180.png' }, gp);
    }

    const prof1 = WeeklyAutoFit.pickPage1Profile(packet, isTeacher);
    const guideMm = guidePngInfo ? (guidePngInfo.printHcm * 10) : 48;
    const prof2 = WeeklyAutoFit.pickPage2Profile(packet, isTeacher, guideMm, page2Overflow.length > 0);

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(packet.allSigns, 280, onStep);
    const oxIcons = await OxIcons.getDocxIconPngs();
    mediaList.push(
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: oxIcons.key.bytes, w: oxIcons.key.w, h: oxIcons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: oxIcons.spk.bytes, w: oxIcons.spk.w, h: oxIcons.spk.h }
    );
    if (guidePngInfo) {
      mediaList.push({ rId: guidePngInfo.rId, fileName: guidePngInfo.fileName, bytes: guidePngInfo.bytes, w: guidePngInfo.w, h: guidePngInfo.h });
    }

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
        ? `Đáp án IN ĐẬM ĐỎ · Chú thích FULL · Khít đúng 2 mặt A4 (${packet.allSigns.length} biển + ${packet.dicts.length} từ)`
        : (seat
          ? `Bản riêng: ${seat}   |   Lớp: ${opts.classTag || '.......'}   |   Tự chấm Mặt 1: ___/${packet.allSigns.length}`
          : `Họ và tên: .............................................   Lớp: ${opts.classTag || '.......'}   Tự chấm Mặt 1: ___/${packet.allSigns.length}`);

      body.push(
        QcvnDocx.blackBarXml(h1, brandText, SPEC.fullW),
        P.pXml(P.runXml(info1, { bold: true, sz: 18, color: isTeacher ? 'DC2626' : '0F172A' }), { before: 8, after: 12, line: 205 })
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
        P.pXml('', { before: 0, after: 14, line: 45 }),
        buildPage2DictXml(packet, { wordCountBlanks: opts.wordCountBlanks !== false }, isTeacher, docPrRef, mediaMap, brandText, page2Overflow, prof2, prof1, guidePngInfo)
      );
    }

    const hRef = hasHeader ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';
    body.push(`<w:sectPr>${hRef}<w:footerReference w:type="default" r:id="rIdFooter1"/>${SPEC.pgSz}${SPEC.pgMar}<w:cols w:num="1"/></w:sectPr>`);

    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_2MatA4' : 'PhieuHS_2MatA4';
    const fname = `Combo_Lop${packet.grade}_HK${wk.sem}_Tuan${wk.weekInSem}_U${wk.unit}${wk.part}_${role}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_COMBO_DOCX', `Đã xuất ${fname} [P1:${prof1.name} >=10pt, P2:${prof2.name}/${prof2.cols}cot + Guide180] (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportWeeklySheetDocx };
})();

window.WeeklyDocx = WeeklyDocx;
