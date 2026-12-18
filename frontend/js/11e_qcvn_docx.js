/**
 * 11e_qcvn_docx.js - Pro QCVN Quiz .DOCX Exporter (v3.3 FINAL)
 * - Brand-Lock Black Header Bars + optional #E2E8F0 diagonal Watermark (header1.xml)
 * - Personalized Student Seat Stamps (HS-01..HS-30 or custom list, rotating across 1-4 exam codes)
 * - Smart 2x2 horizontal options layout when all 4 options <= 32 chars (saves 30% paper)
 * - 3 Answer Modes: NONE (anti-leak), UPSIDE_DOWN (180deg PNG strip), SEPARATE_KEY (Teacher Key + Synonyms)
 */

const QcvnDocx = (function () {
  const PG_SZ = '<w:pgSz w:w="11906" w:h="16838"/>';
  const PG_MAR = '<w:pgMar w:top="620" w:right="680" w:bottom="620" w:left="680" w:header="300" w:footer="320" w:gutter="0"/>';
  const HEADER_REF = '<w:headerReference w:type="default" r:id="rIdHeader1"/>';
  const FOOTER_REF = '<w:footerReference w:type="default" r:id="rIdFooter1"/>';

  function sectPrXml(cols, continuous, withHeader) {
    const hRef = withHeader ? HEADER_REF : '';
    const typeTag = continuous ? '<w:type w:val="continuous"/>' : '';
    const colTag = cols === 2 ? '<w:cols w:num="2" w:space="340" w:sep="1"/>' : '<w:cols w:num="1"/>';
    return `<w:sectPr>${hRef}${FOOTER_REF}${typeTag}${PG_SZ}${PG_MAR}${colTag}</w:sectPr>`;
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
    const w = widthTwips || 10546;
    const leftW = rightBrand ? Math.round(w * 0.68) : w;
    const rightW = w - leftW;
    const cellL = `<w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="111827"/></w:tcPr>${P.pXml(P.runXml(leftTitle, { bold: true, sz: 19, color: 'FFFFFF' }), { before: 30, after: 30, line: 220 })}</w:tc>`;
    const cellR = rightBrand
      ? `<w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="111827"/></w:tcPr>${P.pXml(P.runXml(rightBrand, { italic: true, sz: 16, color: 'E2E8F0' }), { align: 'right', before: 30, after: 30, line: 220 })}</w:tc>`
      : '';
    return `<w:tbl><w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${leftW}"/>${rightBrand ? `<w:gridCol w:w="${rightW}"/>` : ''}</w:tblGrid>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cellL}${cellR}</w:tr></w:tbl>`;
  }

  function formulaBoxXml(formulaObj, brandText, guidedBlank) {
    if (!formulaObj) return '';
    const P = DocxXmlParts;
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
      P.pXml(P.runXml('NHAN DIEN: ', { bold: true, sz: 18 }) + P.runXml(formulaObj.visual || '', { sz: 18 }), { before: 20, after: 20, line: 230 })
    ];
    (formulaObj.structures || []).forEach((s) => {
      ps.push(P.pXml(P.runXml('• ' + maskLine(s), { sz: 18 }), { before: 10, after: 15, line: 225, indentLeft: 120 }));
    });
    if (formulaObj.trap_tip) {
      ps.push(P.pXml(P.runXml('LUU Y BAY: ', { bold: true, sz: 17 }) + P.runXml(formulaObj.trap_tip, { italic: true, sz: 17, color: '333333' }), { before: 20, after: 15, line: 225 }));
    }
    const inner = `<w:tbl><w:tblPr><w:tblW w:w="10546" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="6" w:color="111827"/><w:bottom w:val="single" w:sz="6" w:color="111827"/><w:right w:val="single" w:sz="6" w:color="111827"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="35" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="10546"/></w:tblGrid>' +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10546" w:type="dxa"/></w:tcPr>${ps.join('')}</w:tc></w:tr></w:tbl>`;
    return blackBarXml(formulaObj.title || 'CONG THUC NHAN DIEN', brandText, 10546) + inner + P.pXml('', { before: 0, after: 50, line: 120 });
  }

  async function rasterizeSequentially(signs, bwMode, pxSize, onStep) {
    const mediaMap = {};
    const mediaList = [];
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i];
      if (mediaMap[s.code]) continue;
      if (onStep) onStep(i + 1, signs.length, s.code);
      const png = await QcvnSvg.renderSignToPng(s, bwMode, pxSize || 280);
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
    return b ? (`Bien soan doc quyen: ${b}`) : 'ENG-EXAM STUDIO · QCVN 41:2024';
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

  async function exportQuizDocx(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Chua chon bien bao nao de xuat.');
    const P = DocxXmlParts;
    const cols = Number(opts.columns) === 1 ? 1 : 2;
    const colW = cols === 2 ? 5103 : 10546;
    const bwMode = opts.bwMode !== false;
    const codeCount = Math.max(1, Math.min(4, Number(opts.codeCount || 1)));
    const ansMode = opts.ansMode || 'NONE';
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const formulas = opts.formulas || null;
    const stamps = Array.isArray(opts.seatStamps) ? opts.seatStamps : [];

    const { mediaMap, mediaList } = await rasterizeSequentially(signs, bwMode, 280, onStep);
    const uniqueVariants = [];
    for (let c = 0; c < codeCount; c++) {
      uniqueVariants.push({
        code: String(101 + c),
        list: c === 0 ? signs.slice() : shuffleArr(signs).map(shuffleOneSign)
      });
    }

    // Build print copies: either 1 copy per unique code, or 1 personalized copy per student seat stamp (rotating codes!)
    const copies = stamps.length
      ? stamps.map((stLabel, idx) => ({ variant: uniqueVariants[idx % uniqueVariants.length], seat: stLabel }))
      : uniqueVariants.map((v) => ({ variant: v, seat: '' }));

    const upsideStripByCode = {};
    if (ansMode === 'UPSIDE_DOWN') {
      uniqueVariants.forEach((v, idx) => {
        const chunks = [];
        for (let k = 0; k < v.list.length; k += 10) {
          const row = v.list.slice(k, k + 10).map((item, j) => `${k + j + 1}-${item.ans}`).join('   |   ');
          chunks.push((k === 0 ? `DAP AN TU HOC (MA ${v.code}):  ` : '    ') + row);
        }
        const strip = QcvnSvg.renderUpsideDownKeyStrip(chunks);
        const rId = 'rIdUpside' + (idx + 1);
        mediaList.push({ rId, fileName: `upside_key_${idx + 1}.png`, bytes: strip.bytes, w: strip.w, h: strip.h });
        upsideStripByCode[v.code] = { rId, w: strip.w, h: strip.h };
      });
    }

    const docPrRef = { next: 1 };
    const body = [];
    const title = String(opts.title || 'PHIEU LUYEN DE TRAC NGHIEM BIEN BAO (QCVN 41:2024)').toUpperCase();
    const subParts = ['TIENG ANH THCS GLOBAL SUCCESS 6-9', bwMode ? 'BAN IN DEN-TRANG' : 'BAN IN MAU QCVN'];
    if (opts.classTag) subParts.push('LOP ' + String(opts.classTag).toUpperCase());
    if (brandText) subParts.push(brandText.toUpperCase());

    for (let ci = 0; ci < copies.length; ci++) {
      const v = copies[ci].variant;
      const seat = copies[ci].seat;
      if (ci > 0) body.push(P.pageBreakXml());

      const codeBadge = (uniqueVariants.length > 1 || seat)
        ? `   |   MA: ${v.code}${seat ? ('-' + seat) : ''}`
        : '';
      const infoLine = seat
        ? `Ban danh rieng cho: ${seat}   |   Lop: ${opts.classTag || '........'}   |   Diem: .........${codeBadge}`
        : `Ho va ten: .......................................................   Lop: ${opts.classTag || '..........'}   Diem: .........${codeBadge}`;

      body.push(
        P.pXml(P.runXml(title, { bold: true, sz: 23 }), { align: 'center', before: 0, after: 20, line: 235 }),
        P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 17, color: '333333' }), { align: 'center', before: 0, after: 45, line: 225 }),
        P.pXml(P.runXml(infoLine, { bold: true, sz: 19 }), { before: 0, after: 65, line: 235, bottomRule: true })
      );

      if (opts.includeFormula && formulas && formulas.groups) {
        const uniqGroups = Array.from(new Set(v.list.map((s) => s.group)));
        if (uniqGroups.length === 1 && formulas.groups[uniqGroups[0]]) {
          body.push(formulaBoxXml(formulas.groups[uniqGroups[0]], brandText, Boolean(opts.guidedBlank)));
        } else if (formulas.master) {
          const rowsXml = formulas.master.rows.map((r) =>
            P.pXml(P.runXml(`${r.shape} (${r.meaning}): `, { bold: true, sz: 17 }) + P.runXml(r.en_cue, { sz: 17 }), { before: 8, after: 12, line: 220 })
          ).join('');
          body.push(
            blackBarXml(formulas.master.title, brandText, 10546),
            `<w:tbl><w:tblPr><w:tblW w:w="10546" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="6" w:color="111827"/><w:bottom w:val="single" w:sz="6" w:color="111827"/><w:right w:val="single" w:sz="6" w:color="111827"/></w:tblBorders><w:tblCellMar><w:top w:w="25" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="25" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="10546"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10546" w:type="dxa"/></w:tcPr>${rowsXml}</w:tc></w:tr></w:tbl>`
          );
        }
      }

      body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(1, false, hasHeader) }));

      for (let i = 0; i < v.list.length; i++) {
        const s = v.list[i];
        const m = mediaMap[s.code];
        const block = [];
        block.push(P.pXml(
          P.runXml(`Question ${i + 1}. `, { bold: true, sz: 20 }) + P.runXml(s.stem || 'What does this traffic sign mean?', { sz: 20 }),
          { before: 15, after: 25, line: 242 }
        ));
        if (m) block.push(P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 2.75));

        const allShort = s.opts.every((o) => String(o || '').length <= 32);
        if (allShort) {
          block.push(
            P.pXml(P.runXml('A. ', { bold: true, sz: 19 }) + P.runXml((s.opts[0] || '') + '     ', { sz: 19 }) + P.runXml('B. ', { bold: true, sz: 19 }) + P.runXml(s.opts[1] || '', { sz: 19 }), { before: 8, after: 14, line: 238, indentLeft: 80 }),
            P.pXml(P.runXml('C. ', { bold: true, sz: 19 }) + P.runXml((s.opts[2] || '') + '     ', { sz: 19 }) + P.runXml('D. ', { bold: true, sz: 19 }) + P.runXml(s.opts[3] || '', { sz: 19 }), { before: 8, after: 18, line: 238, indentLeft: 80 })
          );
        } else {
          ['A', 'B', 'C', 'D'].forEach((k, idx) => {
            block.push(P.pXml(P.runXml(`${k}. `, { bold: true, sz: 19 }) + P.runXml(s.opts[idx] || '', { sz: 19 }), { before: 8, after: 14, line: 238, indentLeft: 80 }));
          });
        }
        body.push(P.atomicBlockTableXml(block.join(''), colW));
      }

      if (ansMode === 'UPSIDE_DOWN' && upsideStripByCode[v.code]) {
        const stp = upsideStripByCode[v.code];
        body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(cols, true, hasHeader) }));
        body.push(P.pXml(P.runXml('▼ Lat nguoc trang giay de doi chieu dap an tu hoc:', { italic: true, sz: 16, color: '666666' }), { before: 40, after: 15, line: 200 }));
        body.push(P.inlineImageParagraphXml(stp.rId, docPrRef.next++, stp.w, stp.h, 17.8));
        if (ci < copies.length - 1) body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(1, true, hasHeader) }));
      } else {
        const hasMore = (ci < copies.length - 1) || (ansMode === 'SEPARATE_KEY');
        if (hasMore) body.push(P.pXml('', { before: 0, after: 0, line: 40, sectPr: sectPrXml(cols, true, hasHeader) }));
      }
    }

    if (ansMode === 'SEPARATE_KEY') {
      body.push(P.pageBreakXml());
      body.push(blackBarXml('BANG DAP AN, DICH NGHIA SONG NGU & FULL SYNONYMS (BAN GIAO VIEN)', brandText, 10546));
      uniqueVariants.forEach((v) => {
        body.push(P.pXml(P.runXml(`MA DE ${v.code} (${v.list.length} CAU)`, { bold: true, sz: 20 }), { before: 65, after: 30, bottomRule: true }));
        v.list.forEach((s, idx) => {
          const synTxt = Array.isArray(s.syn) && s.syn.length ? ('  |  Synonyms: ' + s.syn.join(', ')) : '';
          body.push(P.pXml(
            P.runXml(`Q${idx + 1}: ${s.ans} `, { bold: true, sz: 19 }) +
            P.runXml(`[${s.code}] ${String(s.en || '').toUpperCase()} — `, { bold: true, sz: 18, color: '1e3a8a' }) +
            P.runXml(String(s.vi || '').toUpperCase(), { sz: 18 }) +
            P.runXml(synTxt, { italic: true, sz: 16, color: '333333' }),
            { before: 12, after: 18, line: 230 }
          ));
        });
      });
      body.push(sectPrXml(1, false, hasHeader));
    } else if (ansMode === 'UPSIDE_DOWN') {
      body.push(sectPrXml(1, true, hasHeader));
    } else {
      body.push(sectPrXml(cols, true, hasHeader));
    }

    const blob = packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const seatSuffix = stamps.length ? `_${stamps.length}HS` : '';
    const fname = `QCVN_DeThi_${signs.length}Bien${seatSuffix}_${ansMode}_${bwMode ? 'BW' : 'Mau'}_${stamp}.docx`;
    downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_QUIZ', `Xuat ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { blackBarXml, formulaBoxXml, rasterizeSequentially, downloadBlob, formatBrandFooter, packDocxBlob, sectPrXml, exportQuizDocx };
})();

window.QcvnDocx = QcvnDocx;
