/**
 * 10e_dict_docx.js - Oxford Learner's Dictionary Exam Builder (.DOCX) (v4.6)
 * - 100% authentic MARRIED sample layout with embedded ox_key.png & ox_spk.png
 * - Flat 2-column table layout (ZERO nested tables, ZERO LibreOffice section-break blank pages)
 */

const OxDictDocx = (function () {
  function tinyInlineImgRun(rId, docPrId, ptSize) {
    const emu = Math.round((ptSize || 9.5) * 12700);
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

  function sentenceParagraphXml(qNum, qObj, opts, isTeacher, szBody, compact) {
    const P = DocxXmlParts;
    const parts = String(qObj.s || '').split('___');
    const left = parts[0] || '';
    const right = parts.slice(1).join('___');
    const blankOrAns = isTeacher
      ? P.runXml(qObj.a, { bold: true, underline: true, sz: szBody, color: 'DC2626' })
      : P.runXml(OxIcons.buildBlankStr(qObj.a, opts.wordCountBlanks), { sz: szBody, color: '0F172A' });

    const ln = compact ? 185 : 225;
    let xml = P.pXml(
      P.runXml(`${qNum}. `, { bold: true, sz: szBody, color: '0F172A' }) +
      P.runXml(left, { sz: szBody }) + blankOrAns + P.runXml(right, { sz: szBody }),
      { before: compact ? 12 : 20, after: isTeacher ? 4 : (compact ? 14 : 26), line: ln, indentLeft: compact ? 20 : 50 }
    );
    if (isTeacher && qObj.n) {
      xml += P.pXml(
        P.runXml('↳ ', { bold: true, sz: szBody - 2, color: '1D4ED8' }) +
        P.runXml(qObj.n, { italic: true, sz: szBody - 2, color: '334155' }),
        { before: 0, after: compact ? 10 : 22, line: compact ? 175 : 200, indentLeft: compact ? 80 : 180 }
      );
    }
    return xml;
  }

  // Returns pure paragraphs XML (NO wrapper table) so it fits cleanly inside flat 2-col or 1-col tables
  function buildOxfordCellInnerXml(entry, startQNum, opts, isTeacher, docPrRef, compact) {
    const P = DocxXmlParts;
    const szMain = compact ? 15 : 20;
    const szSub = compact ? 14 : 18;
    const szWord = compact ? 19 : 25;
    const icoPt = compact ? 8.2 : 10.5;
    const ln = compact ? 185 : 220;
    const blocks = [];

    const promptTxt = `Look up the entry of “${entry.word.toUpperCase()}” in a dictionary. Complete the sentences with two or three words.`;
    blocks.push(P.pXml(P.runXml(promptTxt, { bold: true, sz: szMain, color: '0F172A' }), { before: 8, after: compact ? 16 : 36, line: ln }));

    const viBadge = isTeacher ? P.runXml(`  [${entry.vi} · U${entry.unit} · M${entry.level}]`, { bold: true, sz: szSub - 1, color: '1D4ED8' }) : '';
    blocks.push(P.pXml(
      tinyInlineImgRun('rIdOxKey', docPrRef.next++, icoPt + 1.2) +
      P.runXml(' ' + (entry.syl || entry.word) + ' ', { bold: true, sz: szWord, color: '334155' }) +
      P.runXml(entry.pos || '', { italic: true, sz: szMain, color: '334155' }) + viBadge,
      { before: 6, after: compact ? 10 : 18, line: ln }
    ));

    if (compact) {
      // 1 crisp line with BrE & NAmE to guarantee 100% fit on 1 A4 side for 5 entries
      blocks.push(P.pXml(
        P.runXml(`BrE ${entry.bre || ''} `, { sz: szSub, color: '475569' }) +
        tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt) +
        P.runXml(`    NAmE ${entry.name || ''} `, { sz: szSub, color: '475569' }) +
        tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt),
        { before: 2, after: 14, line: ln, indentLeft: 30 }
      ));
    } else {
      blocks.push(
        P.pXml(P.runXml(`BrE ${entry.bre || ''} `, { sz: szSub, color: '475569' }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt), { before: 4, after: 10, line: 205, indentLeft: 50 }),
        P.pXml(P.runXml(`NAmE ${entry.name || ''} `, { sz: szSub, color: '475569' }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt), { before: 2, after: 22, line: 205, indentLeft: 50 })
      );
    }

    (entry.senses || []).forEach((sn, si) => {
      blocks.push(P.pXml(
        P.runXml(`${si + 1} `, { bold: true, sz: szSub, color: '0F172A' }) +
        tinyInlineImgRun('rIdOxKey', docPrRef.next++, icoPt) +
        P.runXml(' ' + (sn.def || ''), { sz: szSub, color: '1F2937' }),
        { before: compact ? 8 : 14, after: compact ? 8 : 14, line: ln, indentLeft: compact ? 25 : 50 }
      ));
      (sn.ex || []).forEach((exObj) => {
        let spkRuns = '';
        if (exObj.spk >= 1) spkRuns += P.runXml(' ', { sz: szSub }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt - 0.5);
        if (exObj.spk >= 2) spkRuns += P.runXml(' ', { sz: szSub }) + tinyInlineImgRun('rIdOxSpk', docPrRef.next++, icoPt - 0.5);
        blocks.push(P.pXml(
          P.runXml('• ', { bold: true, sz: szSub, color: '64748B' }) +
          exampleRunsXml(exObj.t, szSub) + spkRuns,
          { before: compact ? 3 : 6, after: compact ? 6 : 12, line: ln, indentLeft: compact ? 130 : 220 }
        ));
      });
    });

    if (entry.xref) {
      blocks.push(P.pXml(
        P.runXml('→ ' + entry.xref, { bold: true, sz: szSub - 1, color: '475569' }),
        { before: compact ? 6 : 12, after: compact ? 12 : 24, line: ln, indentLeft: compact ? 90 : 180 }
      ));
    }

    (entry.q || []).forEach((qObj, qi) => {
      blocks.push(sentenceParagraphXml(startQNum + qi, qObj, opts, isTeacher, szMain, compact));
    });

    return blocks.join('');
  }

  async function exportDictDocx(entries, opts, isTeacher, onStep) {
    if (!entries || !entries.length) throw new Error('Không có mục từ điển nào để xuất.');
    const P = DocxXmlParts;
    const cols = Number(opts.columns) === 2 ? 2 : 1;
    const sp = QcvnDocx.getLayoutSpec('2P');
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
        P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 16, color: '334155' }), { align: 'center', before: 0, after: 28, line: 210 }),
        P.pXml(P.runXml(infoLine, { bold: true, sz: 18 }), { before: 0, after: 45, line: 220, bottomRule: true })
      );

      if (cols === 2) {
        const halfW = Math.floor(sp.fullW / 2);
        const rows = [];
        let qNum = 1;
        for (let i = 0; i < entries.length; i += 2) {
          const eL = entries[i];
          const eR = entries[i + 1] || null;
          const xmlL = buildOxfordCellInnerXml(eL, qNum, opts, isTeacher, docPrRef, true);
          qNum += (eL.q || []).length;
          const xmlR = eR ? buildOxfordCellInnerXml(eR, qNum, opts, isTeacher, docPrRef, true) : P.pXml('', { after: 0 });
          if (eR) qNum += (eR.q || []).length;
          rows.push(
            '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
            `<w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlL}</w:tc>` +
            `<w:tc><w:tcPr><w:tcW w:w="${sp.fullW - halfW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${xmlR}</w:tc>` +
            '</w:tr>'
          );
        }
        body.push(
          `<w:tbl><w:tblPr><w:tblW w:w="${sp.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
          '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/>' +
          '<w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/>' +
          '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders>' +
          '<w:tblCellMar><w:top w:w="35" w:type="dxa"/><w:left w:w="65" w:type="dxa"/><w:bottom w:w="35" w:type="dxa"/><w:right w:w="65" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
          `<w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${sp.fullW - halfW}"/></w:tblGrid>` +
          rows.join('') + '</w:tbl>'
        );
      } else {
        let qNum = 1;
        for (let i = 0; i < entries.length; i++) {
          const inner = buildOxfordCellInnerXml(entries[i], qNum, opts, isTeacher, docPrRef, false) + P.pXml('', { before: 4, after: 35, line: 80, bottomRule: true });
          body.push(P.atomicBlockTableXml(inner, sp.fullW));
          qNum += (entries[i].q || []).length;
        }
      }

      if (!isTeacher) {
        body.push(P.pXml(
          P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI: ', { bold: true, sz: 16, color: '1E3A8A' }) +
          P.runXml('Ghi lại cụm 2–3 từ của các câu sai để ôn: ...................................................................................................', { italic: true, sz: 16, color: '475569' }),
          { before: 28, after: 20, line: 210, boxBorder: true, boxSz: '4' }
        ));
      }
    }

    body.push(QcvnDocx.sectPrXml(1, false, hasHeader, sp));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const role = isTeacher ? 'BanGV_DapAnDo' : 'DeHS';
    const fname = `TuDien_Oxford_Lop${entries[0].grade || 6}_${role}_${entries.length}Tu_${cols}Cot_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('DICT_OX_DOCX', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return {
    buildOxfordCellInnerXml,
    exportStudentDocx: (entries, opts, onStep) => exportDictDocx(entries, opts, false, onStep),
    exportTeacherDocx: (entries, opts, onStep) => exportDictDocx(entries, opts, true, onStep)
  };
})();

window.OxDictDocx = OxDictDocx;
