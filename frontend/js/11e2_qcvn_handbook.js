/**
 * 11e2_qcvn_handbook.js - Ultra-Dense Bilingual Mastery Handbook (.DOCX) & 1-Page Cheat Sheet (36 Top Signs)
 * - Mastery Handbook: 10-12 signs/A4 page, Black Header Bars, Group Formula Box, ☐☐☐ boxes, Guided Blanks
 * - 1-Page Cheat Sheet (2-sided A4): 36 highest-frequency exam signs (3-col ultra-compact) + 8 Confusion Pairs
 */

const QcvnHandbook = (function () {
  const GROUP_ORDER = ['P', 'W', 'R', 'I', 'S', 'PUB'];

  function formatSynonymsLine(synArr, guidedBlank) {
    const arr = Array.isArray(synArr) ? synArr.filter(Boolean) : [];
    if (!arr.length) return '';
    if (guidedBlank && arr.length >= 2) {
      const cp = arr.slice();
      cp[cp.length - 1] = '______________';
      return 'Syn: ' + cp.join(' · ');
    }
    return 'Syn: ' + arr.join(' · ');
  }

  async function exportHandbookDocx(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Chua chon bien bao nao de xuat So Tay Song Ngu.');
    const P = DocxXmlParts;
    const bwMode = opts.bwMode !== false;
    const guidedBlank = Boolean(opts.guidedBlank);
    const brandText = String(opts.brandText || '').trim();
    const formulas = opts.formulas || null;

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(signs, bwMode, 240, onStep);
    const docPrRef = { next: 1 };

    const title = String(opts.title || 'SO TAY SIEU TOC BIEN BAO SONG NGU ANH - VIET (QCVN 41:2024)').toUpperCase();
    const subParts = [
      `TONG SO: ${signs.length} BIEN BAO`,
      guidedBlank ? 'BAN KHUYET TU KHOA (DIEN TAI LOP)' : 'BAN DAY DU SONG NGU & SYNONYMS'
    ];
    if (brandText) subParts.push(brandText.toUpperCase());

    const body = [
      P.pXml(P.runXml(title, { bold: true, sz: 22 }), { align: 'center', before: 0, after: 20, line: 230 }),
      P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 17, color: '333333' }), { align: 'center', before: 0, after: 60, line: 225 })
    ];

    const byGroup = {};
    signs.forEach((s) => {
      if (!byGroup[s.group]) byGroup[s.group] = [];
      byGroup[s.group].push(s);
    });
    const activeGroups = GROUP_ORDER.filter((gid) => byGroup[gid] && byGroup[gid].length);

    const makeSignCells = (s) => {
      if (!s) {
        return `<w:tc><w:tcPr><w:tcW w:w="1360" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>` +
          `<w:tc><w:tcPr><w:tcW w:w="3913" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
      }
      const m = mediaMap[s.code];
      const imgP = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 2.0) : P.pXml('', { after: 0 });
      const freqMark = s.freq === 3 ? ' [★★★]' : (s.freq === 2 ? ' [★★]' : '');
      const synLine = formatSynonymsLine(s.syn, guidedBlank);

      const txtPs = [
        P.pXml(
          P.runXml(`${s.code}${freqMark}`, { bold: true, sz: 16, color: '1e3a8a' }) +
          P.runXml('    ☐ ☐ ☐', { sz: 15, color: '666666' }),
          { before: 10, after: 10, line: 205 }
        ),
        P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: 18 }), { before: 8, after: 12, line: 215 }),
        P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { sz: 17, color: '222222' }), { before: 6, after: 12, line: 215 }),
        synLine ? P.pXml(P.runXml(synLine, { italic: true, sz: 16, color: '334155' }), { before: 4, after: 10, line: 205 }) : ''
      ].join('');

      return `<w:tc><w:tcPr><w:tcW w:w="1360" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${imgP}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="3913" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${txtPs}</w:tc>`;
    };

    activeGroups.forEach((gid) => {
      const list = byGroup[gid];
      const fObj = formulas && formulas.groups ? formulas.groups[gid] : null;
      if (fObj) body.push(QcvnDocx.formulaBoxXml(fObj, brandText, guidedBlank));
      else body.push(QcvnDocx.blackBarXml(`NHOM ${gid} (${list.length} BIEN)`, brandText, 10546));

      const rows = [];
      for (let i = 0; i < list.length; i += 2) {
        rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + makeSignCells(list[i]) + makeSignCells(list[i + 1] || null) + '</w:tr>');
      }

      body.push(
        '<w:tbl><w:tblPr><w:tblW w:w="10546" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
        '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="111827"/><w:left w:val="single" w:sz="6" w:color="111827"/>' +
        '<w:bottom w:val="single" w:sz="6" w:color="111827"/><w:right w:val="single" w:sz="6" w:color="111827"/>' +
        '<w:insideH w:val="single" w:sz="4" w:color="94A3B8"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
        '<w:tblCellMar><w:top w:w="22" w:type="dxa"/><w:left w:w="48" w:type="dxa"/><w:bottom w:w="22" w:type="dxa"/><w:right w:w="48" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        '<w:tblGrid><w:gridCol w:w="1360"/><w:gridCol w:w="3913"/><w:gridCol w:w="1360"/><w:gridCol w:w="3913"/></w:tblGrid>' +
        rows.join('') + '</w:tbl>'
      );

      body.push(P.pXml(
        P.runXml('MEO GHI NHO LOP HOC: ...........................................................................................................................', { italic: true, sz: 16, color: '475569' }),
        { before: 25, after: 75, line: 210 }
      ));
    });

    const hasHeader = Boolean(brandText || opts.watermarkOn);
    body.push(QcvnDocx.sectPrXml(1, false, hasHeader));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, Boolean(opts.watermarkOn));
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `QCVN_SoTay_${signs.length}Bien_${guidedBlank ? 'KhuyetTu' : 'Full'}_${bwMode ? 'BW' : 'Mau'}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_HANDBOOK', `Xuat ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  async function exportCheatSheetDocx(top36Signs, confusionPairs, opts, onStep) {
    if (!top36Signs || !top36Signs.length) throw new Error('Chua tai du du lieu 36 bien dinh cao.');
    const P = DocxXmlParts;
    const bwMode = opts.bwMode !== false;
    const brandText = String(opts.brandText || '').trim();
    const formulas = opts.formulas || null;

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(top36Signs, bwMode, 200, onStep);
    const docPrRef = { next: 1 };
    const body = [
      QcvnDocx.blackBarXml('1-PAGE CHEAT SHEET: 36 BIEN BAO THI NHIEU NHAT MOI THOI DAI (IN 2 MAT = 1 TO A4)', brandText, 10546)
    ];

    if (formulas && formulas.master && Array.isArray(formulas.master.rows)) {
      const fPs = formulas.master.rows.map((r) =>
        P.pXml(P.runXml(`${r.shape} = ${r.meaning}: `, { bold: true, sz: 15 }) + P.runXml(r.en_cue, { sz: 15 }), { before: 4, after: 6, line: 195 })
      ).join('');
      body.push(
        `<w:tbl><w:tblPr><w:tblW w:w="10546" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="111827"/><w:bottom w:val="single" w:sz="4" w:color="111827"/><w:right w:val="single" w:sz="4" w:color="111827"/></w:tblBorders><w:tblCellMar><w:top w:w="15" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="15" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="10546"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10546" w:type="dxa"/></w:tcPr>${fPs}</w:tc></w:tr></w:tbl>`
      );
    }

    // Ultra-compact 3-column grid (10546 / 3 = 3515 dxa per cell: 1.55cm icon + bold EN + VI)
    const makeCell = (s) => {
      if (!s) return `<w:tc><w:tcPr><w:tcW w:w="3515" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
      const m = mediaMap[s.code];
      const imgP = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.45) : '';
      const synShort = (s.syn || []).slice(0, 2).join(' / ');
      const ps = [
        imgP,
        P.pXml(P.runXml(`${s.code} · ${String(s.en || '').toUpperCase()}`, { bold: true, sz: 15 }), { align: 'center', before: 4, after: 6, line: 195 }),
        P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { sz: 14, color: '222222' }), { align: 'center', before: 2, after: 6, line: 190 }),
        synShort ? P.pXml(P.runXml(synShort, { italic: true, sz: 13, color: '475569' }), { align: 'center', before: 0, after: 6, line: 185 }) : ''
      ].join('');
      return `<w:tc><w:tcPr><w:tcW w:w="3515" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${ps}</w:tc>`;
    };

    const rows = [];
    for (let i = 0; i < top36Signs.length; i += 3) {
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + makeCell(top36Signs[i]) + makeCell(top36Signs[i + 1]) + makeCell(top36Signs[i + 2]) + '</w:tr>');
    }
    body.push(
      P.pXml('', { before: 0, after: 30, line: 80 }),
      '<w:tbl><w:tblPr><w:tblW w:w="10546" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="111827"/><w:left w:val="single" w:sz="6" w:color="111827"/>' +
      '<w:bottom w:val="single" w:sz="6" w:color="111827"/><w:right w:val="single" w:sz="6" w:color="111827"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="94A3B8"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="15" w:type="dxa"/><w:left w:w="35" w:type="dxa"/><w:bottom w:w="15" w:type="dxa"/><w:right w:w="35" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="3515"/><w:gridCol w:w="3515"/><w:gridCol w:w="3515"/></w:tblGrid>' +
      rows.join('') + '</w:tbl>'
    );

    const topPairs = (confusionPairs || []).slice(0, 8);
    if (topPairs.length) {
      body.push(P.pXml('', { before: 0, after: 30, line: 80 }), QcvnDocx.blackBarXml('8 CAP BIEN DE NHAM NHAT PHAI NHO TRUOC KHI VAO PHONG THI', brandText, 10546));
      topPairs.forEach((p, idx) => {
        body.push(P.pXml(
          P.runXml(`${idx + 1}. ${p.a} vs ${p.b}: `, { bold: true, sz: 15 }) + P.runXml(p.note, { sz: 15 }),
          { before: 6, after: 8, line: 195 }
        ));
      });
    }
    const hasHeader = Boolean(brandText || opts.watermarkOn);
    body.push(QcvnDocx.sectPrXml(1, false, hasHeader));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, Boolean(opts.watermarkOn));
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `CheatSheet_36BienDinhCao_1ToA4_${bwMode ? 'BW' : 'Mau'}_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_CHEATSHEET', `Xuat ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportHandbookDocx, exportCheatSheetDocx };
})();

window.QcvnHandbook = QcvnHandbook;
