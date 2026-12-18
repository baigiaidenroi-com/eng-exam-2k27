/**
 * 11e2_qcvn_handbook.js - Full-Color Bilingual Mastery Handbook & 1-Page Cheat Sheet (36 Top Signs)
 */

const QcvnHandbook = (function () {
  const GROUP_ORDER = ['P', 'W', 'R', 'I', 'S', 'PUB'];

  function formatSynonymsLine(synArr, guidedBlank) {
    const arr = Array.isArray(synArr) ? synArr.filter(Boolean) : [];
    if (!arr.length) return '';
    if (guidedBlank && arr.length >= 2) {
      const cp = arr.slice();
      cp[cp.length - 1] = '______________';
      return 'Đồng nghĩa: ' + cp.join(' · ');
    }
    return 'Đồng nghĩa: ' + arr.join(' · ');
  }

  async function exportHandbookDocx(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Không có biển báo nào để xuất Sổ Tay Song Ngữ.');
    const P = DocxXmlParts;
    const guidedBlank = Boolean(opts.guidedBlank);
    const brandText = String(opts.brandText || '').trim();
    const formulas = opts.formulas || null;
    const sp = QcvnDocx.getLayoutSpec('2P');

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(signs, 240, onStep);
    const docPrRef = { next: 1 };

    const title = String(opts.title || 'SỔ TAY SIÊU TỐC BIỂN BÁO SONG NGỮ ANH – VIỆT (QCVN 41:2024)').toUpperCase();
    const subParts = [
      `TỔNG SỐ: ${signs.length} BIỂN BÁO (IN MÀU CHUẨN)`,
      guidedBlank ? 'BẢN KHUYẾT TỪ KHÓA (ĐIỀN TẠI LỚP)' : 'BẢN ĐẦY ĐỦ SONG NGỮ & TỪ ĐỒNG NGHĨA'
    ];
    if (brandText) subParts.push(brandText.toUpperCase());

    const body = [
      P.pXml(P.runXml(title, { bold: true, sz: 22, color: '0F172A' }), { align: 'center', before: 0, after: 18, line: 225 }),
      P.pXml(P.runXml(subParts.join('  ·  '), { italic: true, sz: 16, color: '334155' }), { align: 'center', before: 0, after: 55, line: 220 })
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
          `<w:tc><w:tcPr><w:tcW w:w="4026" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
      }
      const m = mediaMap[s.code];
      const imgP = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 2.0) : P.pXml('', { after: 0 });
      const freqMark = s.freq === 3 ? ' [★★★]' : (s.freq === 2 ? ' [★★]' : '');
      const synLine = formatSynonymsLine(s.syn, guidedBlank);

      const txtPs = [
        P.pXml(
          P.runXml(`${s.code}${freqMark}`, { bold: true, sz: 16, color: 'DC2626' }) +
          P.runXml('    ☐ ☐ ☐', { sz: 15, color: '64748B' }),
          { before: 10, after: 8, line: 205 }
        ),
        P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: 18, color: '0F172A' }), { before: 6, after: 10, line: 215 }),
        P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: 16, color: '1D4ED8' }), { before: 4, after: 10, line: 215 }),
        synLine ? P.pXml(P.runXml(synLine, { italic: true, sz: 15, color: '334155' }), { before: 4, after: 8, line: 205 }) : ''
      ].join('');

      return `<w:tc><w:tcPr><w:tcW w:w="1360" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${imgP}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="4026" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${txtPs}</w:tc>`;
    };

    activeGroups.forEach((gid) => {
      const list = byGroup[gid];
      const fObj = formulas && formulas.groups ? formulas.groups[gid] : null;
      if (fObj) body.push(QcvnDocx.formulaBoxXml(fObj, brandText, guidedBlank, sp.fullW));
      else body.push(QcvnDocx.blackBarXml(`NHÓM ${gid} (${list.length} BIỂN)`, brandText, sp.fullW));

      const rows = [];
      for (let i = 0; i < list.length; i += 2) {
        rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + makeSignCells(list[i]) + makeSignCells(list[i + 1] || null) + '</w:tr>');
      }

      body.push(
        `<w:tbl><w:tblPr><w:tblW w:w="${sp.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
        '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="0F172A"/><w:left w:val="single" w:sz="6" w:color="0F172A"/>' +
        '<w:bottom w:val="single" w:sz="6" w:color="0F172A"/><w:right w:val="single" w:sz="6" w:color="0F172A"/>' +
        '<w:insideH w:val="single" w:sz="4" w:color="94A3B8"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
        '<w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:left w:w="48" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="48" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        '<w:tblGrid><w:gridCol w:w="1360"/><w:gridCol w:w="4026"/><w:gridCol w:w="1360"/><w:gridCol w:w="4026"/></w:tblGrid>' +
        rows.join('') + '</w:tbl>'
      );

      body.push(P.pXml(
        P.runXml('MẸO GHI NHỚ LỚP HỌC: ...........................................................................................................................', { italic: true, sz: 16, color: '475569' }),
        { before: 22, after: 70, line: 210 }
      ));
    });

    const hasHeader = Boolean(brandText || opts.watermarkOn);
    body.push(QcvnDocx.sectPrXml(1, false, hasHeader, sp));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, Boolean(opts.watermarkOn));

    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `SoTay_SongNgu_${signs.length}Bien_${guidedBlank ? 'KhuyetTu' : 'Full'}_Mau_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_HANDBOOK', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  async function exportCheatSheetDocx(top36Signs, confusionPairs, opts, onStep) {
    if (!top36Signs || !top36Signs.length) throw new Error('Chưa tải đủ dữ liệu 36 biển đỉnh cao.');
    const P = DocxXmlParts;
    const brandText = String(opts.brandText || '').trim();
    const formulas = opts.formulas || null;
    const sp = QcvnDocx.getLayoutSpec('3P');

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(top36Signs, 220, onStep);
    const docPrRef = { next: 1 };
    const body = [
      QcvnDocx.blackBarXml('TỜ TÓM TẮT 36 BIỂN BÁO THI NHIỀU NHẤT (IN 2 MẶT MÀU = 1 TỜ A4)', brandText, sp.fullW)
    ];

    if (formulas && formulas.master && Array.isArray(formulas.master.rows)) {
      const fPs = formulas.master.rows.map((r) =>
        P.pXml(P.runXml(`${r.shape} = ${r.meaning}: `, { bold: true, sz: 15 }) + P.runXml(r.en_cue, { sz: 15 }), { before: 4, after: 5, line: 192 })
      ).join('');
      body.push(
        `<w:tbl><w:tblPr><w:tblW w:w="${sp.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="single" w:sz="4" w:color="0F172A"/><w:bottom w:val="single" w:sz="4" w:color="0F172A"/><w:right w:val="single" w:sz="4" w:color="0F172A"/></w:tblBorders><w:tblCellMar><w:top w:w="14" w:type="dxa"/><w:left w:w="55" w:type="dxa"/><w:bottom w:w="14" w:type="dxa"/><w:right w:w="55" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${sp.fullW}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${sp.fullW}" w:type="dxa"/></w:tcPr>${fPs}</w:tc></w:tr></w:tbl>`
      );
    }

    const cellW = Math.floor(sp.fullW / 3);
    const makeCell = (s) => {
      if (!s) return `<w:tc><w:tcPr><w:tcW w:w="${cellW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
      const m = mediaMap[s.code];
      const imgP = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 1.5) : '';
      const synShort = (s.syn || []).slice(0, 2).join(' / ');
      const ps = [
        imgP,
        P.pXml(P.runXml(`${s.code} · ${String(s.en || '').toUpperCase()}`, { bold: true, sz: 15, color: '0F172A' }), { align: 'center', before: 4, after: 5, line: 192 }),
        P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: 14, color: '1D4ED8' }), { align: 'center', before: 2, after: 5, line: 188 }),
        synShort ? P.pXml(P.runXml(synShort, { italic: true, sz: 13, color: '475569' }), { align: 'center', before: 0, after: 5, line: 182 }) : ''
      ].join('');
      return `<w:tc><w:tcPr><w:tcW w:w="${cellW}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${ps}</w:tc>`;
    };

    const rows = [];
    for (let i = 0; i < top36Signs.length; i += 3) {
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + makeCell(top36Signs[i]) + makeCell(top36Signs[i + 1]) + makeCell(top36Signs[i + 2]) + '</w:tr>');
    }
    body.push(
      P.pXml('', { before: 0, after: 25, line: 70 }),
      `<w:tbl><w:tblPr><w:tblW w:w="${cellW * 3}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="0F172A"/><w:left w:val="single" w:sz="6" w:color="0F172A"/>' +
      '<w:bottom w:val="single" w:sz="6" w:color="0F172A"/><w:right w:val="single" w:sz="6" w:color="0F172A"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="94A3B8"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="14" w:type="dxa"/><w:left w:w="32" w:type="dxa"/><w:bottom w:w="14" w:type="dxa"/><w:right w:w="32" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${cellW}"/><w:gridCol w:w="${cellW}"/><w:gridCol w:w="${cellW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>'
    );

    const topPairs = (confusionPairs || []).slice(0, 8);
    if (topPairs.length) {
      body.push(P.pXml('', { before: 0, after: 25, line: 70 }), QcvnDocx.blackBarXml('8 CẶP BIỂN DỄ NHẦM NHẤT PHẢI NHỚ TRƯỚC KHI VÀO PHÒNG THI', brandText, sp.fullW));
      topPairs.forEach((p, idx) => {
        body.push(P.pXml(
          P.runXml(`${idx + 1}. ${p.a} vs ${p.b}: `, { bold: true, sz: 15, color: 'DC2626' }) + P.runXml(p.note, { sz: 15 }),
          { before: 5, after: 7, line: 192 }
        ));
      });
    }

    const hasHeader = Boolean(brandText || opts.watermarkOn);
    body.push(QcvnDocx.sectPrXml(1, false, hasHeader, sp));
    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, Boolean(opts.watermarkOn));

    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `TomTat_36BienDinhCao_1ToA4_Mau_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_CHEATSHEET', `Đã xuất ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportHandbookDocx, exportCheatSheetDocx };
})();

window.QcvnHandbook = QcvnHandbook;
