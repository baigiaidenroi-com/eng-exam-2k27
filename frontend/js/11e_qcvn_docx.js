/**
 * 11e_qcvn_docx.js - Full-Color QCVN 41:2024 Student & Teacher Mirror .DOCX Builder (v4.0)
 * - 100% Full Color (Official QCVN Appendix M palette, zero B&W mode)
 * - Default 3-Column A4 Portrait (4-5 signs/col = 12-15 signs/page) + 3-Col Landscape + 2-Col Portrait
 * - Teacher Edition mirrors exact Student layout with BOLD RED (#DC2626) answers + FULL notes beside sign & below item
 * - Flat 2-column gridSpan tables (0 nested tables -> 100% identical on MS Word & LibreOffice Writer)
 */

const QcvnDocx = (function () {
  const HEADER_REF = '<w:headerReference w:type="default" r:id="rIdHeader1"/>';
  const FOOTER_REF = '<w:footerReference w:type="default" r:id="rIdFooter1"/>';

  function getLayoutSpec(layoutKey) {
    if (layoutKey === '3L') {
      return {
        key: '3L', cols: 3, landscape: true,
        pgSz: '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>',
        pgMar: '<w:pgMar w:top="454" w:right="454" w:bottom="454" w:left="454" w:header="240" w:footer="240" w:gutter="0"/>',
        fullW: 15930, colSpace: 240, colW: 5150, imgCm: 2.0, szStem: 18, szOpt: 17, line: 214,
        label: '3 Cột A4 Ngang'
      };
    }
    if (layoutKey === '2P') {
      return {
        key: '2P', cols: 2, landscape: false,
        pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
        pgMar: '<w:pgMar w:top="567" w:right="567" w:bottom="567" w:left="567" w:header="260" w:footer="260" w:gutter="0"/>',
        fullW: 10772, colSpace: 280, colW: 5246, imgCm: 2.3, szStem: 19, szOpt: 18, line: 226,
        label: '2 Cột A4 Dọc'
      };
    }
    // Default 3P: 3 Columns A4 Portrait -> 4-5 signs/column = 12-15 signs/page
    return {
      key: '3P', cols: 3, landscape: false,
      pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
      pgMar: '<w:pgMar w:top="454" w:right="454" w:bottom="454" w:left="454" w:header="240" w:footer="240" w:gutter="0"/>',
      fullW: 10998, colSpace: 226, colW: 3515, imgCm: 1.78, szStem: 17, szOpt: 16, line: 204,
      label: '3 Cột A4 Dọc'
    };
  }

  function sectPrXml(cols, continuous, withHeader, spec) {
    const sp = spec || getLayoutSpec('3P');
    const hRef = withHeader ? HEADER_REF : '';
    const typeTag = continuous ? '<w:type w:val="continuous"/>' : '';
    const colTag = cols > 1
      ? `<w:cols w:num="${cols}" w:space="${sp.colSpace}" w:sep="1"/>`
      : '<w:cols w:num="1"/>';
    return `<w:sectPr>${hRef}${FOOTER_REF}${typeTag}${sp.pgSz}${sp.pgMar}${colTag}</w:sectPr>`;
  }

  function shuffleArr(arr) {
    const cp = arr.slice();
    for (let i = cp.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = cp[i]; cp[i] = cp[j]; cp[j] = t;
    }
    return cp;
  }

  function shuffleOneSign(s) {
    const keys = ['A', 'B', 'C', 'D'];
    const pairs = keys.map((k, i) => ({ text: s.opts[i] || '', ok: s.ans === k }));
    const mixed = shuffleArr(pairs);
    let newAns = 'A';
    const newOpts = mixed.map((p, idx) => {
      if (p.ok) newAns = keys[idx];
      return p.text;
    });
    return Object.assign({}, s, { opts: newOpts, ans: newAns });
  }

  function blackBarXml(leftTitle, rightBrand, widthTwips) {
    const P = DocxXmlParts;
    const w = widthTwips || 10998;
    const leftW = rightBrand ? Math.round(w * 0.68) : w;
    const rightW = w - leftW;
    const cellL = `<w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="0F172A"/></w:tcPr>${P.pXml(P.runXml(leftTitle, { bold: true, sz: 18, color: 'FFFFFF' }), { before: 22, after: 22, line: 210 })}</w:tc>`;
    const cellR = rightBrand
      ? `<w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="0F172A"/></w:tcPr>${P.pXml(P.runXml(rightBrand, { italic: true, sz: 15, color: 'E2E8F0' }), { align: 'right', before: 22, after: 22, line: 210 })}</w:tc>`
      : '';
    return `<w:tbl><w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblCellMar><w:top w:w="22" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="22" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${leftW}"/>${rightBrand ? `<w:gridCol w:w="${rightW}"/>` : ''}</w:tblGrid>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cellL}${cellR}</w:tr></w:tbl>`;
  }

  function formulaBoxXml(formulaObj, brandText, guidedBlank, fullW) {
    if (!formulaObj) return '';
    const P = DocxXmlParts;
    const w = fullW || 10998;
    const maskLine = (txt) => {
      if (!guidedBlank || !Array.isArray(formulaObj.blank_keywords)) return txt;
      let out = txt;
      formulaObj.blank_keywords.forEach((kw) => {
        const re = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        out = out.replace(re, '__________');
      });
      return out;
    };
    const ps = [
      P.pXml(P.runXml('NHẬN DIỆN: ', { bold: true, sz: 17 }) + P.runXml(formulaObj.visual || '', { sz: 17 }), { before: 14, after: 14, line: 215 })
    ];
    (formulaObj.structures || []).forEach((s) => {
      ps.push(P.pXml(P.runXml('• ' + maskLine(s), { sz: 17 }), { before: 6, after: 10, line: 210, indentLeft: 100 }));
    });
    if (formulaObj.trap_tip) {
      ps.push(P.pXml(P.runXml('MẸO NHỚ: ', { bold: true, sz: 16, color: 'B45309' }) + P.runXml(formulaObj.trap_tip, { italic: true, sz: 16, color: '333333' }), { before: 12, after: 12, line: 210 }));
    }
    const inner = `<w:tbl><w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="6" w:color="0F172A"/><w:bottom w:val="single" w:sz="6" w:color="0F172A"/><w:right w:val="single" w:sz="6" w:color="0F172A"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="22" w:type="dxa"/><w:left w:w="75" w:type="dxa"/><w:bottom w:w="24" w:type="dxa"/><w:right w:w="75" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${w}"/></w:tblGrid>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${ps.join('')}</w:tc></w:tr></w:tbl>`;
    return blackBarXml(formulaObj.title || 'CÔNG THỨC NHẬN DIỆN', brandText, w) + inner + P.pXml('', { before: 0, after: 35, line: 80 });
  }

  async function rasterizeSequentially(signs, pxSize, onStep) {
    const mediaMap = {};
    const mediaList = [];
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i];
      if (mediaMap[s.code]) continue;
      if (onStep) onStep(i + 1, signs.length, s.code);
      const png = await QcvnSvg.renderSignToPng(s, pxSize || 280);
      const rId = 'rIdQ' + (mediaList.length + 1);
      const fileName = `qcvn_${mediaList.length + 1}.png`;
      const entry = { rId, fileName, bytes: png.bytes, w: png.w, h: png.h };
      mediaMap[s.code] = entry;
      mediaList.push(entry);
    }
    return { mediaMap, mediaList };
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  function formatBrandFooter(brandText) {
    const b = String(brandText || '').trim();
    return b ? (`Biên soạn độc quyền: ${b}`) : 'ENG-EXAM STUDIO · QCVN 41:2024';
  }

  function packDocxBlob(bodyXml, mediaList, brandText, watermarkOn) {
    const P = DocxXmlParts;
    const hasHeader = Boolean(String(brandText || '').trim() || watermarkOn);
    const zipFiles = [
      { path: '[Content_Types].xml', text: P.buildContentTypesXml(false, hasHeader) },
      { path: '_rels/.rels', text: P.buildRootRelsXml() },
      { path: 'word/_rels/document.xml.rels', text: P.buildDocRelsXml(mediaList, hasHeader) },
      { path: 'word/styles.xml', text: P.buildStylesXml() },
      { path: 'word/footer1.xml', text: P.buildFooterXml(formatBrandFooter(brandText)) },
      { path: 'word/document.xml', text: P.wrapDocumentXml(bodyXml) }
    ];
    if (hasHeader) {
      zipFiles.push({ path: 'word/header1.xml', text: P.buildHeaderXml(brandText, Boolean(watermarkOn)) });
    }
    mediaList.forEach((m) => zipFiles.push({ path: 'word/media/' + m.fileName, bytes: m.bytes }));
    return ZipEngine.buildStoreZip(zipFiles, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }

  function buildStudentBlock(s, idx, m, docPrRef, sp) {
    const P = DocxXmlParts;
    const parts = [
      P.pXml(
        P.runXml(`Câu ${idx + 1}. `, { bold: true, sz: sp.szStem, color: '0F172A' }) +
        P.runXml(s.stem || 'What does this sign mean?', { sz: sp.szStem }),
        { before: 10, after: 16, line: sp.line }
      )
    ];
    if (m) parts.push(P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, sp.imgCm));
    ['A', 'B', 'C', 'D'].forEach((k, oi) => {
      parts.push(P.pXml(
        P.runXml(`${k}. `, { bold: true, sz: sp.szOpt }) + P.runXml(s.opts[oi] || '', { sz: sp.szOpt }),
        { before: 4, after: 8, line: sp.line, indentLeft: 40 }
      ));
    });
    return P.atomicBlockTableXml(parts.join(''), sp.colW);
  }

  function buildTeacherMirrorBlock(s, idx, m, docPrRef, sp) {
    const P = DocxXmlParts;
    const leftW = sp.key === '3P' ? 1140 : 1360;
    const rightW = sp.colW - leftW;
    const noteSz = sp.key === '3P' ? 14 : 16;

    const r1 = `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${sp.colW}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>` +
      P.pXml(P.runXml(`Câu ${idx + 1}. `, { bold: true, sz: sp.szStem, color: '0F172A' }) + P.runXml(s.stem || '', { sz: sp.szStem }), { before: 8, after: 10, line: sp.line, keepNext: true }) +
      '</w:tc></w:tr>';

    const imgCell = `<w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
      (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, sp.key === '3P' ? 1.65 : 1.95) : P.pXml('', { after: 0 })) +
      '</w:tc>';
    const sideCell = `<w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
      P.pXml(P.runXml(`[${s.code}] · ĐÁP ÁN: ${s.ans}`, { bold: true, sz: noteSz, color: 'DC2626' }), { before: 4, after: 6, line: 190, keepNext: true }) +
      P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: noteSz, color: '0F172A' }), { before: 2, after: 6, line: 190, keepNext: true }) +
      P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: noteSz, color: '1D4ED8' }), { before: 2, after: 4, line: 190, keepNext: true }) +
      '</w:tc>';
    const r2 = `<w:tr><w:trPr><w:cantSplit/></w:trPr>${imgCell}${sideCell}</w:tr>`;

    const optPs = ['A', 'B', 'C', 'D'].map((k, oi) => {
      const isRight = s.ans === k;
      return P.pXml(
        P.runXml(`${k}. `, { bold: true, sz: sp.szOpt, color: isRight ? 'DC2626' : '0F172A' }) +
        P.runXml(s.opts[oi] || '', { bold: isRight, sz: sp.szOpt, color: isRight ? 'DC2626' : '0F172A' }),
        { before: 4, after: 6, line: sp.line, indentLeft: 30, keepNext: oi === 3 }
      );
    }).join('');
    const r3 = `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${sp.colW}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${optPs}</w:tc></w:tr>`;

    const synStr = Array.isArray(s.syn) && s.syn.length ? s.syn.join(' · ') : '';
    const notePs = [
      synStr ? P.pXml(P.runXml('Đồng nghĩa: ', { bold: true, sz: noteSz, color: '1E3A8A' }) + P.runXml(synStr, { italic: true, sz: noteSz, color: '334155' }), { before: 4, after: 6, line: 188 }) : '',
      s.trap ? P.pXml(P.runXml('Giải thích: ', { bold: true, sz: noteSz, color: '92400E' }) + P.runXml(s.trap, { sz: noteSz, color: '1F2937' }), { before: 4, after: 6, line: 188 }) : ''
    ].join('');
    const r4 = `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${sp.colW}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/></w:tcPr>${notePs || P.pXml('', { after: 0 })}</w:tc></w:tr>`;

    return `<w:tbl><w:tblPr><w:tblW w:w="${sp.colW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="18" w:type="dxa"/><w:left w:w="32" w:type="dxa"/><w:bottom w:w="22" w:type="dxa"/><w:right w:w="32" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${leftW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>` +
      r1 + r2 + r3 + r4 + '</w:tbl>' + P.pXml('', { before: 0, after: 28, line: 60 });
  }

  async function exportExamDocx(signs, opts, isTeacher, onStep) {
    if (!signs || !signs.length) throw new Error('Không có biển báo nào để xuất.');
    const P = DocxXmlParts;
    const sp = getLayoutSpec(opts.layout || '3P');
    const codeCount = isTeacher ? Math.max(1, Math.min(4, Number(opts.codeCount || 1))) : Math.max(1, Math.min(4, Number(opts.codeCount || 1)));
    const ansMode = isTeacher ? 'TEACHER_INLINE' : (opts.ansMode || 'NONE');
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const formulas = opts.formulas || null;
    const stamps = (!isTeacher && Array.isArray(opts.seatStamps)) ? opts.seatStamps : [];

    const { mediaMap, mediaList } = await rasterizeSequentially(signs, 280, onStep);
    const uniqueVariants = [];
    for (let c = 0; c < codeCount; c++) {
      uniqueVariants.push({
        code: String(101 + c),
        list: c === 0 ? signs.slice() : shuffleArr(signs).map(shuffleOneSign)
      });
    }

    const copies = stamps.length
      ? stamps.map((stLabel, idx) => ({ variant: uniqueVariants[idx % uniqueVariants.length], seat: stLabel }))
      : uniqueVariants.map((v) => ({ variant: v, seat: '' }));

    const upsideStripByCode = {};
    if (ansMode === 'UPSIDE_DOWN') {
      uniqueVariants.forEach((v, idx) => {
        const chunks = [];
        for (let k = 0; k < v.list.length; k += 10) {
          const row = v.list.slice(k, k + 10).map((item, j) => `${k + j + 1}-${item.ans}`).join('   |   ');
          chunks.push((k === 0 ? `ĐÁP ÁN TỰ HỌC (MÃ ${v.code}):  ` : '    ') + row);
        }
        const strip = QcvnSvg.renderUpsideDownKeyStrip(chunks);
        const rId = 'rIdUpside' + (idx + 1);
        mediaList.push({ rId, fileName: `upside_key_${idx + 1}.png`, bytes: strip.bytes, w: strip.w, h: strip.h });
        upsideStripByCode[v.code] = { rId, w: strip.w, h: strip.h };
      });
    }

    const docPrRef = { next: 1 };
    const body = [];
    const baseTitle = isTeacher
      ? 'BẢN GIÁO VIÊN (ĐÁP ÁN ĐỎ & CHÚ THÍCH FULL) — BIỂN BÁO GIAO THÔNG QCVN 41:2024'
      : 'PHIẾU BÀI TẬP BIỂN BÁO GIAO THÔNG (QCVN 41:2024)';
    const subParts = ['TIẾNG ANH THCS GLOBAL SUCCESS 6–9', sp.label.toUpperCase() + ' · IN MÀU'];
    if (opts.classTag) subParts.push('LỚP ' + String(opts.classTag).toUpperCase());
    if (brandText) subParts.push(brandText.toUpperCase());

    for (let ci = 0; ci < copies.length; ci++) {
      const v = copies[ci].variant;
      const seat = copies[ci].seat;
      if (ci > 0) body.push(P.pageBreakXml());

      const codeBadge = (uniqueVariants.length > 1 || seat) ? `   |   MÃ: ${v.code}${seat ? ('-' + seat) : ''}` : '';
      const infoLine = isTeacher
        ? `Bản lưu hành nội bộ Giáo viên · Tổng ${v.list.length} câu${codeBadge} · Đáp án đúng IN ĐẬM MÀU ĐỎ`
        : (seat
          ? `Bản dành riêng cho: ${seat}   |   Lớp: ${opts.classTag || '........'}   |   Tự chấm: ___/${v.list.length}${codeBadge}`
          : `Họ và tên: ..................................................   Lớp: ${opts.classTag || '........'}   Điểm tự chấm: ___/${v.list.length}${codeBadge}`);

      body.push(
        P.pXml(P.runXml(baseTitle, { bold: true, sz: 21, color: isTeacher ? 'DC2626' : '0F172A' }), { align: 'center', before: 0, after: 14, line: 220 }),
        P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 16, color: '334155' }), { align: 'center', before: 0, after: 30, line: 210 }),
        P.pXml(P.runXml(infoLine, { bold: true, sz: 17 }), { before: 0, after: 45, line: 215, bottomRule: true })
      );

      if (opts.includeFormula && formulas && formulas.groups) {
        const uniqGroups = Array.from(new Set(v.list.map((s) => s.group)));
        if (uniqGroups.length === 1 && formulas.groups[uniqGroups[0]]) {
          body.push(formulaBoxXml(formulas.groups[uniqGroups[0]], brandText, Boolean(!isTeacher && opts.guidedBlank), sp.fullW));
        }
      }

      body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(1, false, hasHeader, sp) }));

      for (let i = 0; i < v.list.length; i++) {
        const s = v.list[i];
        const m = mediaMap[s.code];
        body.push(isTeacher ? buildTeacherMirrorBlock(s, i, m, docPrRef, sp) : buildStudentBlock(s, i, m, docPrRef, sp));
      }

      if (!isTeacher) {
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(sp.cols, true, hasHeader, sp) }));
        body.push(P.pXml(
          P.runXml('GÓC TỰ CHẤM ZALO & SỬA LỖI SAI: ', { bold: true, sz: 16, color: '1E3A8A' }) +
          P.runXml('Các câu sai (ghi Nghĩa Tiếng Việt + 2 từ đồng nghĩa): ..........................................................................................................', { italic: true, sz: 16, color: '475569' }),
          { before: 20, after: 25, line: 210, boxBorder: true, boxSz: '4' }
        ));
        if (ansMode === 'UPSIDE_DOWN' && upsideStripByCode[v.code]) {
          const stp = upsideStripByCode[v.code];
          body.push(P.inlineImageParagraphXml(stp.rId, docPrRef.next++, stp.w, stp.h, sp.landscape ? 25.0 : 18.2));
        }
        if (ci < copies.length - 1) body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(1, true, hasHeader, sp) }));
      } else if (ci < copies.length - 1) {
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(sp.cols, true, hasHeader, sp) }));
      }
    }

    body.push(sectPrXml(isTeacher ? sp.cols : 1, true, hasHeader, sp));

    const blob = packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const roleTag = isTeacher ? 'BanGV_FullChuThich' : 'DeHS';
    const seatSuffix = stamps.length ? `_${stamps.length}HS` : '';
    const fname = `BienBao_${roleTag}_${signs.length}Cau_${sp.key}${seatSuffix}_${stamp}.docx`;
    downloadBlob(blob, fname);
    ObsLogger.logActivity(isTeacher ? 'DOCX_TEACHER' : 'DOCX_STUDENT', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  function sectPrNextPageXml(cols, withHeader, spec) {
    const sp = spec || getLayoutSpec('3P');
    const hRef = withHeader ? HEADER_REF : '';
    const colTag = cols > 1 ? `<w:cols w:num="${cols}" w:space="${sp.colSpace}" w:sep="1"/>` : '<w:cols w:num="1"/>';
    return `<w:sectPr>${hRef}${FOOTER_REF}<w:type w:val="nextPage"/>${sp.pgSz}${sp.pgMar}${colTag}</w:sectPr>`;
  }

  return {
    getLayoutSpec, blackBarXml, formulaBoxXml, rasterizeSequentially,
    downloadBlob, formatBrandFooter, packDocxBlob, sectPrXml, sectPrNextPageXml,
    buildStudentBlock, buildTeacherMirrorBlock,
    exportStudentQuizDocx: (signs, opts, onStep) => exportExamDocx(signs, opts, false, onStep),
    exportTeacherQuizDocx: (signs, opts, onStep) => exportExamDocx(signs, opts, true, onStep)
  };
})();

window.QcvnDocx = QcvnDocx;
