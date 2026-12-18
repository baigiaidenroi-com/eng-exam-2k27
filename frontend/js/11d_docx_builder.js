/**
 * 11d_docx_builder.js - Binary OpenXML (.docx) 3-in-1 Print Pack Builder
 * Generates A4 2-Col (or 1-Col) paper-saver exam packs:
 * (1) Student Sheets for 1-4 Codes (atomic cantSplit blocks, 3.2cm B&W signs, bordered Notice/Dict)
 * (2) Compact Quick-Grading Answer Key Table for all Codes
 * (3) Optional Teacher Edition with Key Traps & Explanations
 */

const DocxBuilder = (function () {
  const PG_SZ = '<w:pgSz w:w="11906" w:h="16838"/>';
  const PG_MAR = '<w:pgMar w:top="680" w:right="720" w:bottom="680" w:left="720" w:header="360" w:footer="360" w:gutter="0"/>';
  const FOOTER_REF = '<w:footerReference w:type="default" r:id="rIdFooter1"/>';

  function sectPrXml(cols, continuous) {
    const typeTag = continuous ? '<w:type w:val="continuous"/>' : '';
    const colTag = cols === 2
      ? '<w:cols w:num="2" w:space="368" w:sep="1"/>'
      : '<w:cols w:num="1"/>';
    return `<w:sectPr>${FOOTER_REF}${typeTag}${PG_SZ}${PG_MAR}${colTag}</w:sectPr>`;
  }

  function buildStudentHeaderXml(opts, code, hasMultiCode) {
    const P = DocxXmlParts;
    const title = String(opts.title || 'PHIEU BAI TAP BIEN BAO & TU DIEN').toUpperCase();
    const sub = String(opts.subtitle || 'Tieng Anh THCS Global Success 6-9');
    const codeLabel = hasMultiCode ? `   |   MA DE: ${code}` : '';
    const infoLine = 'Ho va ten: .......................................................   Lop: ..........   Diem: .........' + codeLabel;

    return [
      P.pXml(P.runXml(title, { bold: true, sz: 24 }), { align: 'center', before: 0, after: 30, line: 240 }),
      P.pXml(P.runXml(sub, { italic: true, sz: 19, color: '333333' }), { align: 'center', before: 0, after: 60, line: 240 }),
      P.pXml(P.runXml(infoLine, { bold: true, sz: 19 }), { align: 'left', before: 0, after: 80, line: 240, bottomRule: true, sectPr: sectPrXml(1, false) })
    ].join('');
  }

  function buildSignQuestionBlock(item, qNum, mediaMap, docPrRef, colW) {
    const P = DocxXmlParts;
    const q = item.q;
    const a = item.asset;
    const parts = [];

    parts.push(P.pXml(
      P.runXml(`Question ${qNum}. `, { bold: true, sz: 20 }) + P.runXml(q.Stem || 'What does the sign say?', { sz: 20 }),
      { before: 20, after: 35, line: 250 }
    ));

    if (a && a.Asset_Type === 'IMAGE_SIGN' && a.Drive_Image_ID && mediaMap[a.Drive_Image_ID]) {
      const m = mediaMap[a.Drive_Image_ID];
      parts.push(P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 3.2));
    } else if (a && a.Asset_Type === 'TEXT_NOTICE') {
      if (a.Notice_Title) {
        parts.push(P.pXml(P.runXml(a.Notice_Title.toUpperCase(), { bold: true, sz: 19 }), {
          align: 'center', before: 25, after: 20, line: 240, boxBorder: true, boxSz: '6', indentLeft: 100, indentRight: 100
        }));
      }
      const lines = String(a.Notice_Body || '').split('\n').filter((x) => x.trim());
      (lines.length ? lines : ['(Notice)']).forEach((ln) => {
        parts.push(P.pXml(P.runXml(ln.trim(), { sz: 19 }), {
          align: 'left', before: 15, after: 20, line: 240, boxBorder: true, boxSz: '6', indentLeft: 100, indentRight: 100
        }));
      });
    } else {
      parts.push(P.pXml(P.runXml('[Hinh bien bao: ' + (a ? a.Core_Meaning || a.Asset_ID : 'N/A') + ']', { italic: true, sz: 18 }), { align: 'center', before: 20, after: 30 }));
    }

    ['A', 'B', 'C', 'D'].forEach((k) => {
      parts.push(P.pXml(
        P.runXml(`${k}. `, { bold: true, sz: 20 }) + P.runXml(q['Opt_' + k] || '', { sz: 20 }),
        { before: 10, after: 20, line: 250, indentLeft: 120 }
      ));
    });

    return P.atomicBlockTableXml(parts.join(''), colW);
  }

  function buildDictBlock(item, startQNum, colW) {
    const P = DocxXmlParts;
    const q = item.q;
    const e = item.entry || {};
    let bodyObj = { label: '', senses: [] };
    try { bodyObj = JSON.parse(e.Entry_Body_Json || '{}'); } catch (err) { ObsLogger.logError('DOCX_DICT_PARSE', err); }
    const senses = Array.isArray(bodyObj.senses) ? bodyObj.senses : [];
    const parts = [];

    parts.push(P.pXml(
      P.runXml(`Look at the entry of the word '${e.Headword || ''}'. Use what you can get from the entry to complete the sentences with `, { italic: true, sz: 19 }) +
      P.runXml('two or three words', { bold: true, italic: true, sz: 19 }) +
      P.runXml('.', { italic: true, sz: 19 }),
      { before: 20, after: 40, line: 248 }
    ));

    const headRuns = P.runXml(e.Headword || '', { bold: true, sz: 22 }) + ' ' +
      P.runXml(e.Pos || '', { italic: true, sz: 19 }) + ' ' +
      P.runXml(e.Ipa || '', { sz: 19 }) +
      (bodyObj.label ? P.runXml('  ' + bodyObj.label, { sz: 18, color: '333333' }) : '');

    parts.push(P.pXml(headRuns, {
      before: 25, after: 20, line: 245, boxBorder: true, boxSz: '4', boxSpace: '4', indentLeft: 80, indentRight: 80
    }));

    senses.forEach((s) => {
      parts.push(P.pXml(P.richRunsXml(s, { sz: 19 }), {
        before: 10, after: 20, line: 242, boxBorder: true, boxSz: '4', boxSpace: '4', indentLeft: 110, indentRight: 80
      }));
    });

    const fmtBlank = (sent) => String(sent || '').replace(/_{3,}/g, '________________');
    parts.push(P.pXml(
      P.runXml(`Question ${startQNum}. `, { bold: true, sz: 20 }) + P.runXml(fmtBlank(q.Sent_A), { sz: 20 }),
      { before: 50, after: 25, line: 255 }
    ));
    parts.push(P.pXml(
      P.runXml(`Question ${startQNum + 1}. `, { bold: true, sz: 20 }) + P.runXml(fmtBlank(q.Sent_B), { sz: 20 }),
      { before: 15, after: 35, line: 255 }
    ));

    return P.atomicBlockTableXml(parts.join(''), colW);
  }

  function buildAnswerKeyTableXml(variants) {
    const P = DocxXmlParts;
    const out = [
      P.pageBreakXml(),
      P.pXml(P.runXml('BANG DAP AN CHAM NHANH', { bold: true, sz: 24 }), { align: 'center', before: 40, after: 100 })
    ];

    variants.forEach((v) => {
      out.push(P.pXml(P.runXml(`MA DE ${v.code}`, { bold: true, sz: 21 }), { before: 80, after: 40, bottomRule: true }));
      const entries = [];
      let num = 1;
      v.signs.forEach((it) => entries.push({ num: num++, ans: it.q.Answer || '' }));
      v.dicts.forEach((it) => {
        entries.push({ num: num++, ans: String(it.q.Ans_A || '').replace(/\|/g, ' / ') });
        entries.push({ num: num++, ans: String(it.q.Ans_B || '').replace(/\|/g, ' / ') });
      });

      const half = Math.ceil(entries.length / 2);
      const rows = [];
      for (let r = 0; r < half; r++) {
        const left = entries[r];
        const right = entries[r + half];
        const cell = (txt, w, bold) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${P.pXml(P.runXml(txt, { bold, sz: 19 }), { before: 15, after: 15, line: 230 })}</w:tc>`;
        rows.push(
          '<w:tr><w:trPr><w:cantSplit/></w:trPr>' +
          cell(left ? `Q${left.num}` : '', 900, true) +
          cell(left ? left.ans : '', 4333, false) +
          cell(right ? `Q${right.num}` : '', 900, true) +
          cell(right ? right.ans : '', 4333, false) +
          '</w:tr>'
        );
      }

      out.push(
        '<w:tbl><w:tblPr><w:tblW w:w="10466" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
        '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="666666"/><w:left w:val="single" w:sz="4" w:color="666666"/>' +
        '<w:bottom w:val="single" w:sz="4" w:color="666666"/><w:right w:val="single" w:sz="4" w:color="666666"/>' +
        '<w:insideH w:val="single" w:sz="4" w:color="CCCCCC"/><w:insideV w:val="single" w:sz="4" w:color="CCCCCC"/></w:tblBorders>' +
        '<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        '<w:tblGrid><w:gridCol w:w="900"/><w:gridCol w:w="4333"/><w:gridCol w:w="900"/><w:gridCol w:w="4333"/></w:tblGrid>' +
        rows.join('') + '</w:tbl>'
      );
    });
    return out.join('');
  }

  function buildTeacherGuideXml(baseVariant) {
    const P = DocxXmlParts;
    const out = [
      P.pageBreakXml(),
      P.pXml(P.runXml(`BAN GIAO VIEN - GIAI THICH & TU KHOA BAY (MA DE ${baseVariant.code})`, { bold: true, sz: 22 }), { align: 'center', before: 40, after: 90 })
    ];
    let num = 1;
    baseVariant.signs.forEach((it) => {
      const q = it.q;
      const rightTxt = q['Opt_' + q.Answer] || '';
      out.push(P.pXml(
        P.runXml(`Question ${num++}: ${q.Answer}`, { bold: true, sz: 20 }) +
        P.runXml(` (${rightTxt})`, { sz: 19 }) +
        (q.Key_Trap ? P.runXml(`  --> Bay/Dong nghia: ${q.Key_Trap}`, { italic: true, sz: 19, color: '333333' }) : ''),
        { before: 20, after: 30, line: 245 }
      ));
    });
    baseVariant.dicts.forEach((it) => {
      const e = it.entry || {};
      let note = '';
      try { note = JSON.parse(e.Meta_Json || '{}').note_vi || ''; } catch (err) { note = ''; }
      out.push(P.pXml(
        P.runXml(`Question ${num++} & ${num++} (${e.Headword || ''} - L${it.q.Grade} U${it.q.Unit}): `, { bold: true, sz: 20 }) +
        P.runXml(`(a) ${it.q.Ans_A}  |  (b) ${it.q.Ans_B}`, { sz: 19 }) +
        (note ? P.runXml(`  [${note}]`, { italic: true, sz: 18, color: '444444' }) : ''),
        { before: 20, after: 30, line: 245 }
      ));
    });
    return out.join('');
  }

  async function collectMedia(variants) {
    const mediaMap = {};
    const mediaList = [];
    let hasJpg = false;
    let idx = 1;

    for (let v = 0; v < variants.length; v++) {
      const signs = variants[v].signs || [];
      for (let i = 0; i < signs.length; i++) {
        const a = signs[i].asset;
        if (!a || a.Asset_Type !== 'IMAGE_SIGN' || !a.Drive_Image_ID) continue;
        if (mediaMap[a.Drive_Image_ID]) continue;
        const dataUrl = await ApiSync.resolveImageDataUrl(a.Drive_Image_ID);
        const m = String(dataUrl || '').match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (!m) continue;
        const rawExt = m[1].toLowerCase();
        const ext = (rawExt === 'jpeg' || rawExt === 'jpg') ? 'jpeg' : 'png';
        if (ext === 'jpeg') hasJpg = true;
        const bytes = ZipEngine.base64ToBytes(m[2]);
        const dim = DocxXmlParts.readImageDimensions(bytes, ext);
        const rId = 'rIdImg' + idx;
        const fileName = `img${idx}.${ext}`;
        idx++;
        const entry = { rId, fileName, bytes, w: dim.w, h: dim.h };
        mediaMap[a.Drive_Image_ID] = entry;
        mediaList.push(entry);
      }
    }
    return { mediaMap, mediaList, hasJpg };
  }

  async function buildDocxBlob(variants, opts) {
    const P = DocxXmlParts;
    const cols = Number(opts.columns) === 1 ? 1 : 2;
    const colW = cols === 2 ? 5049 : 10466;
    const hasMulti = variants.length > 1;
    const { mediaMap, mediaList, hasJpg } = await collectMedia(variants);
    const docPrRef = { next: 1 };
    const bodyParts = [];

    for (let vi = 0; vi < variants.length; vi++) {
      const v = variants[vi];
      if (vi > 0) bodyParts.push(P.pageBreakXml());
      bodyParts.push(buildStudentHeaderXml(opts, v.code, hasMulti));

      let qNum = 1;
      if (v.signs.length) {
        bodyParts.push(P.pXml(P.runXml('PART I. SIGNS & NOTICES', { bold: true, sz: 21 }), { before: 40, after: 50, keepNext: true }));
        for (let i = 0; i < v.signs.length; i++) {
          bodyParts.push(buildSignQuestionBlock(v.signs[i], qNum++, mediaMap, docPrRef, colW));
        }
      }
      if (v.dicts.length) {
        bodyParts.push(P.pXml(P.runXml('PART II. DICTIONARY ENTRY (WRITE TWO OR THREE WORDS)', { bold: true, sz: 21 }), { before: 70, after: 50, keepNext: true }));
        for (let j = 0; j < v.dicts.length; j++) {
          bodyParts.push(buildDictBlock(v.dicts[j], qNum, colW));
          qNum += 2;
        }
      }

      const isLastSection = (vi === variants.length - 1) && !opts.includeKey && !opts.includeTeacher;
      if (!isLastSection) {
        bodyParts.push(P.pXml('', { before: 0, after: 0, sectPr: sectPrXml(cols, true) }));
      }
    }

    if (opts.includeKey || opts.includeTeacher) {
      if (opts.includeKey) bodyParts.push(buildAnswerKeyTableXml(variants));
      if (opts.includeTeacher && variants.length) bodyParts.push(buildTeacherGuideXml(variants[0]));
      bodyParts.push(sectPrXml(1, false));
    } else {
      bodyParts.push(sectPrXml(cols, true));
    }

    const zipFiles = [
      { path: '[Content_Types].xml', text: P.buildContentTypesXml(hasJpg) },
      { path: '_rels/.rels', text: P.buildRootRelsXml() },
      { path: 'word/_rels/document.xml.rels', text: P.buildDocRelsXml(mediaList) },
      { path: 'word/styles.xml', text: P.buildStylesXml() },
      { path: 'word/footer1.xml', text: P.buildFooterXml(opts.printTag ? ('ENG-EXAM STUDIO · ' + opts.printTag) : 'ENG-EXAM STUDIO') },
      { path: 'word/document.xml', text: P.wrapDocumentXml(bodyParts.join('')) }
    ];
    mediaList.forEach((m) => zipFiles.push({ path: 'word/media/' + m.fileName, bytes: m.bytes }));

    return ZipEngine.buildStoreZip(zipFiles, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }

  async function generateAndDownload(variants, opts) {
    const blob = await buildDocxBlob(variants, opts);
    const safeTag = String(opts.printTag || 'DeThi').replace(/[^a-zA-Z0-9_-]/g, '_');
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fileName = `EngExam_${safeTag}_${variants.length}MaDe_${opts.columns}Cot_${stamp}.docx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    ObsLogger.logActivity('DOCX_EXPORT', `Da xuat ${fileName} (${formatBytes(blob.size)}, ${variants.length} ma de, ${opts.columns} cot).`);
    return { fileName, bytes: blob.size };
  }

  return { buildDocxBlob, generateAndDownload };
})();

window.DocxBuilder = DocxBuilder;
