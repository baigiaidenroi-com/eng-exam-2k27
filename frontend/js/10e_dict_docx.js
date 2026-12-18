/**
 * 10e_dict_docx.js - Oxford Learner's Dictionary Exam Builder (.DOCX) (v4.1)
 * 100% authentic MARRIED sample layout:
 * - Bold Times New Roman prompt line + Embedded ox_key.png & ox_spk.png (0 font errors)
 * - Syllable headword + italic POS + BrE/NAmE + numbered senses + italic/bold-italic examples + → OPPOSITE/SYNONYM
 * - Student edition: word-count blanks (______ ______) or single blank + self-check Zalo footer
 * - Teacher edition: exact mirror layout with BOLD RED (#DC2626) answers filled in + Vietnamese notes
 */

const OxDictDocx = (function () {
  function tinyInlineImgRun(rId, docPrId, ptSize) {
    const emu = Math.round((ptSize || 10.5) * 12700);
    return [
      '<w:r><w:drawing>',
      '<wp:inline distT="0" distB="0" distL="0" distR="0">',
      `<wp:extent cx="${emu}" cy="${emu}"/>`,
      '<wp:effectExtent l="0" t="0" r="0" b="0"/>',
      `<wp:docPr id="${docPrId}" name="OxIco_${docPrId}"/>`,
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>',
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">',
      '<pic:pic>',
      `<pic:nvPicPr><pic:cNvPr id="${docPrId + 5000}" name="OxIco_${docPrId}.png"/><pic:cNvPicPr/></pic:nvPicPr>`,
      `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`,
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu}" cy="${emu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`,
      '</pic:pic></a:graphicData></a:graphic>',
      '</wp:inline></w:drawing></w:r>'
    ].join('');
  }

  function exampleRunsXml(text, baseSz) {
    const P = DocxXmlParts;
    const tokens = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    return tokens.map((tk) => {
      if (!tk) return '';
      if (tk.startsWith('**') && tk.endsWith('**') && tk.length > 4) {
        return P.runXml(tk.slice(2, -2), { bold: true, italic: true, sz: baseSz, color: '0F172A' });
      }
      return P.runXml(tk, { italic: true, sz: baseSz, color: '1F2937' });
    }).join('');
  }

  function sentenceParagraphXml(qNum, qObj, opts, isTeacher, szBody) {
    const P = DocxXmlParts;
    const parts = String(qObj.s || '').split('___');
    const left = parts[0] || '';
    const right = parts.slice(1).join('___');
    const blankOrAns = isTeacher
      ? P.runXml(qObj.a, { bold: true, underline: true, sz: szBody, color: 'DC2626' })
      : P.runXml(OxIcons.buildBlankStr(qObj.a, opts.wordCountBlanks), { sz: szBody, color: '0F172A' });

    let xml = P.pXml(
      P.runXml(`${qNum}. `, { bold: true, sz: szBody, color: '0F172A' }) +
      P.runXml(left, { sz: szBody }) + blankOrAns + P.runXml(right, { sz: szBody }),
      { before: 24, after: isTeacher ? 10 : 32, line: 235, indentLeft: 60 }
    );
    if (isTeacher && qObj.n) {
      xml += P.pXml(
        P.runXml('↳ Giải thích: ', { bold: true, sz: szBody - 3, color: '1D4ED8' }) +
        P.runXml(qObj.n, { italic: true, sz: szBody - 3, color: '334155' }),
        { before: 0, after: 28, line: 205, indentLeft: 200 }
      );
    }
    return xml;
  }

  function buildOxfordEntryBlock(entry, startQNum, opts, isTeacher, docPrRef, colW, cols) {
    const P = DocxXmlParts;
    const szMain = cols === 2 ? 18 : 21;
    const szSub = cols === 2 ? 17 : 19;
    const icoPt = cols === 2 ? 9.5 : 11;
    const blocks = [];

    // 1. Prompt line matching MARRIED sample
    const promptTxt = `Look up the entry of the word “${entry.word.toUpperCase()}” in a dictionary. Use what you can get from the entry to complete the sentences with two or three words.`;
    blocks.push(P.pXml(P.runXml(promptTxt, { bold: true, sz: szMain, color: '0F172A' }), { before: 20, after: 45, line: 225, keepNext: true }));

    // 2. Headword line: [Key Icon] mar·ried adjective  (Teacher adds Vietnamese badge)
    const viBadge = isTeacher ? P.runXml(`   [${entry.vi} · Unit ${entry.unit} · Mức ${entry.level}]`, { bold: true, sz: szSub - 2, color: '1D4ED8' }) : '';
    blocks.push(P.pXml(
      tinyInlineImgRun('rIdOxKey', docPrRef.next++, icoPt + 1.5) +
      P.runXml(' ' + (entry.syl || entry.word) + ' ', { bold: true, sz: szMain + 5, color: '334155' }) +
      P.runXml(entry.pos || '', { italic: true, sz: szMain, color: '334155' }) + viBadge,
      { before: 15, after: 22, line: 225, keepNext: true }
    ));

    // 3. BrE & NAmE lines with speaker icons
    blocks.push(
      P.pXml(
        P.runXml(`BrE ${entry.bre || ''} `, { sz: szSub, color: '475569' }) +
        tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt),
        { before: 6, after: 14, line: 210, indentLeft: 60, keepNext: true }
      ),
      P.pXml(
        P.runXml(`NAmE ${entry.name || ''} `, { sz: szSub, color: '475569' }) +
        tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt),
        { before: 4, after: 30, line: 210, indentLeft: 60, keepNext: true }
      )
    );

    // 4. Numbered senses + bulleted examples
    (entry.senses || []).forEach((sn, si) => {
      blocks.push(P.pXml(
        P.runXml(`${si + 1} `, { bold: true, sz: szSub, color: '0F172A' }) +
        tinyInlineImgRun('rIdOxKey', docPrRef.next++, icoPt) +
        P.runXml(' ' + (sn.def || ''), { sz: szSub, color: '1F2937' }),
        { before: 18, after: 18, line: 220, indentLeft: 60, keepNext: true }
      ));
      (sn.ex || []).forEach((exObj) => {
        let spkRuns = '';
        if (exObj.spk >= 1) spkRuns += P.runXml(' ', { sz: szSub }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt - 0.5);
        if (exObj.spk >= 2) spkRuns += P.runXml(' ', { sz: szSub }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt - 0.5);
        blocks.push(P.pXml(
          P.runXml('•  ', { bold: true, sz: szSub, color: '64748B' }) +
          exampleRunsXml(exObj.t, szSub) + spkRuns,
          { before: 8, after: 14, line: 215, indentLeft: 260, keepNext: true }
        ));
      });
    });

    // 5. Optional → OPPOSITE / SYNONYM line
    if (entry.xref) {
      const spIdx = entry.xref.indexOf(' ');
      const tag = spIdx > 0 ? entry.xref.slice(0, spIdx) : entry.xref;
      const rest = spIdx > 0 ? entry.xref.slice(spIdx) : '';
      blocks.push(P.pXml(
        P.runXml('→ ' + tag, { bold: true, sz: szSub - 1, color: '475569' }) +
        P.runXml(rest, { bold: true, sz: szSub - 1, color: '64748B' }),
        { before: 14, after: 30, line: 210, indentLeft: 200, keepNext: true }
      ));
    }

    // 6. Cloze sentence pair
    (entry.q || []).forEach((qObj, qi) => {
      blocks.push(sentenceParagraphXml(startQNum + qi, qObj, opts, isTeacher, szMain));
    });

    // Divider bar below each entry
    blocks.push(P.pXml('', { before: 4, after: 45, line: 80, bottomRule: true }));
    return P.atomicBlockTableXml(blocks.join(''), colW);
  }

  async function exportDictDocx(entries, opts, isTeacher, onStep) {
    if (!entries || !entries.length) throw new Error('Không có mục từ điển nào để xuất.');
    const P = DocxXmlParts;
    const cols = Number(opts.columns) === 2 ? 2 : 1;
    const sp = QcvnDocx.getLayoutSpec(cols === 2 ? '2P' : '2P');
    const colW = cols === 2 ? sp.colW : sp.fullW;
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const stamps = (!isTeacher && Array.isArray(opts.seatStamps)) ? opts.seatStamps : [];
    const copies = stamps.length ? stamps : [''];

    if (onStep) onStep(1, 2, 'Đang tạo icon Oxford (chìa khóa & loa)...');
    const icons = await OxIcons.getDocxIconPngs();
    const mediaList = [
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: icons.key.bytes, w: icons.key.w, h: icons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: icons.spk.bytes, w: icons.spk.w, h: icons.spk.h }
    ];

    const docPrRef = { next: 1 };
    const body = [];
    const title = isTeacher
      ? `BẢN GIÁO VIÊN (ĐÁP ÁN ĐỎ & GIẢI THÍCH) — BÀI TẬP TỪ ĐIỂN OXFORD LỚP ${entries[0].grade || 6}`
      : `PHIẾU BÀI TẬP TỪ ĐIỂN OXFORD (ĐIỀN 2–3 TỪ) — TIẾNG ANH ${entries[0].grade || 6} GLOBAL SUCCESS`;
    const subParts = [`${entries.length} MỤC TỪ (${entries.length * 2} CÂU)`, cols === 2 ? '2 CỘT TIẾT KIỆM GIẤY' : '1 CỘT CHUẨN OXFORD'];
    if (opts.classTag) subParts.push('LỚP ' + String(opts.classTag).toUpperCase());
    if (brandText) subParts.push(brandText.toUpperCase());

    if (onStep) onStep(2, 2, `Đang đóng gói ${entries.length} mục từ điển...`);

    for (let ci = 0; ci < copies.length; ci++) {
      const seat = copies[ci];
      if (ci > 0) body.push(P.pageBreakXml());
      const infoLine = isTeacher
        ? `Bản lưu hành nội bộ Giáo viên · Tổng ${entries.length * 2} câu · Đáp án đúng IN ĐẬM MÀU ĐỎ`
        : (seat
          ? `Bản dành riêng cho: ${seat}   |   Lớp: ${opts.classTag || '........'}   |   Tự chấm: ___/${entries.length * 2}`
          : `Họ và tên: ..................................................   Lớp: ${opts.classTag || '........'}   Điểm tự chấm: ___/${entries.length * 2}`);

      body.push(
        P.pXml(P.runXml(title, { bold: true, sz: 21, color: isTeacher ? 'DC2626' : '0F172A' }), { align: 'center', before: 0, after: 14, line: 220 }),
        P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 16, color: '334155' }), { align: 'center', before: 0, after: 30, line: 210 }),
        P.pXml(P.runXml(infoLine, { bold: true, sz: 18 }), { before: 0, after: 55, line: 220, bottomRule: true })
      );

      if (cols === 2) {
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(1, false, hasHeader, sp) }));
      }

      let qCounter = 1;
      for (let i = 0; i < entries.length; i++) {
        body.push(buildOxfordEntryBlock(entries[i], qCounter, opts, isTeacher, docPrRef, colW, cols));
        qCounter += (entries[i].q || []).length;
      }

      if (!isTeacher) {
        if (cols === 2) body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(2, true, hasHeader, sp) }));
        body.push(P.pXml(
          P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI: ', { bold: true, sz: 16, color: '1E3A8A' }) +
          P.runXml('Ghi lại cụm 2–3 từ của các câu sai để ôn: ...................................................................................................', { italic: true, sz: 16, color: '475569' }),
          { before: 20, after: 25, line: 210, boxBorder: true, boxSz: '4' }
        ));
        if (ci < copies.length - 1) body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(1, true, hasHeader, sp) }));
      } else if (cols === 2 && ci < copies.length - 1) {
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: QcvnDocx.sectPrXml(2, true, hasHeader, sp) }));
      }
    }

    body.push(QcvnDocx.sectPrXml(isTeacher ? cols : 1, true, hasHeader, sp));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_DapAnDo' : 'DeHS';
    const fname = `TuDien_Oxford_Lop${entries[0].grade || 6}_${role}_${entries.length}Tu_${cols}Cot_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('DICT_OX_DOCX', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return {
    buildOxfordEntryBlock,
    exportStudentDocx: (entries, opts, onStep) => exportDictDocx(entries, opts, false, onStep),
    exportTeacherDocx: (entries, opts, onStep) => exportDictDocx(entries, opts, true, onStep)
  };
})();

window.OxDictDocx = OxDictDocx;
