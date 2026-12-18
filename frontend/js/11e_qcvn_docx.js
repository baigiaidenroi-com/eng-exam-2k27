/**
 * 11e_qcvn_docx.js - Direct QCVN 41:2024 .DOCX Exporter (Quiz A/B/C/D & Bilingual Reference Flash-Sheet)
 * Sequential 1-Canvas rasterization (0 RAM overflow), supports Ink-Saver B&W (default) & Full QCVN Color.
 */

const QcvnDocx = (function () {
  const PG_SZ = '<w:pgSz w:w="11906" w:h="16838"/>';
  const PG_MAR = '<w:pgMar w:top="680" w:right="720" w:bottom="680" w:left="720" w:header="360" w:footer="360" w:gutter="0"/>';
  const FOOTER_REF = '<w:footerReference w:type="default" r:id="rIdFooter1"/>';

  function sectPrXml(cols, continuous) {
    const typeTag = continuous ? '<w:type w:val="continuous"/>' : '';
    const colTag = cols === 2 ? '<w:cols w:num="2" w:space="368" w:sep="1"/>' : '<w:cols w:num="1"/>';
    return `<w:sectPr>${FOOTER_REF}${typeTag}${PG_SZ}${PG_MAR}${colTag}</w:sectPr>`;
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

  async function exportQuizDocx(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Chua chon bien bao nao de xuat.');
    const P = DocxXmlParts;
    const cols = Number(opts.columns) === 1 ? 1 : 2;
    const colW = cols === 2 ? 5049 : 10466;
    const bwMode = opts.bwMode !== false;
    const codeCount = Math.max(1, Math.min(4, Number(opts.codeCount || 1)));

    const { mediaMap, mediaList } = await rasterizeSequentially(signs, bwMode, 280, onStep);
    const variants = [];
    for (let c = 0; c < codeCount; c++) {
      variants.push({
        code: String(101 + c),
        list: c === 0 ? signs.slice() : shuffleArr(signs).map(shuffleOneSign)
      });
    }

    const docPrRef = { next: 1 };
    const body = [];
    const title = String(opts.title || 'BAI TAP TRAC NGHIEM BIEN BAO GIAO THONG (QCVN 41:2024)').toUpperCase();
    const sub = 'Tieng Anh THCS Global Success 6-9 · ' + (bwMode ? 'Ban In Den-Trang Tiet Kiem Muc' : 'Ban In Mau Chuan QCVN');

    for (let vi = 0; vi < variants.length; vi++) {
      const v = variants[vi];
      if (vi > 0) body.push(P.pageBreakXml());
      const codeTxt = variants.length > 1 ? `   |   MA DE: ${v.code}` : '';
      body.push(
        P.pXml(P.runXml(title, { bold: true, sz: 23 }), { align: 'center', before: 0, after: 25, line: 240 }),
        P.pXml(P.runXml(sub, { italic: true, sz: 18, color: '333333' }), { align: 'center', before: 0, after: 55, line: 240 }),
        P.pXml(P.runXml('Ho va ten: .......................................................   Lop: ..........   Diem: .........' + codeTxt, { bold: true, sz: 19 }), {
          before: 0, after: 80, line: 240, bottomRule: true, sectPr: sectPrXml(1, false)
        })
      );

      for (let i = 0; i < v.list.length; i++) {
        const s = v.list[i];
        const m = mediaMap[s.code];
        const block = [];
        block.push(P.pXml(
          P.runXml(`Question ${i + 1}. `, { bold: true, sz: 20 }) + P.runXml(s.stem || 'What does this traffic sign mean?', { sz: 20 }),
          { before: 20, after: 30, line: 248 }
        ));
        if (m) block.push(P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 3.0));
        ['A', 'B', 'C', 'D'].forEach((k, idx) => {
          block.push(P.pXml(
            P.runXml(`${k}. `, { bold: true, sz: 20 }) + P.runXml(s.opts[idx] || '', { sz: 20 }),
            { before: 10, after: 18, line: 248, indentLeft: 100 }
          ));
        });
        body.push(P.atomicBlockTableXml(block.join(''), colW));
      }

      body.push(P.pXml('', { before: 0, after: 0, sectPr: sectPrXml(cols, true) }));
    }

    // Answer Key + Bilingual Teacher Guide
    body.push(P.pageBreakXml());
    body.push(P.pXml(P.runXml('BANG DAP AN & DICH NGHIA SONG NGU (BAN GIAO VIEN)', { bold: true, sz: 22 }), { align: 'center', before: 20, after: 90 }));

    variants.forEach((v) => {
      body.push(P.pXml(P.runXml(`MA DE ${v.code} (${v.list.length} cau)`, { bold: true, sz: 20 }), { before: 70, after: 35, bottomRule: true }));
      v.list.forEach((s, idx) => {
        body.push(P.pXml(
          P.runXml(`Q${idx + 1}: ${s.ans} `, { bold: true, sz: 19 }) +
          P.runXml(`[${s.code}] ${s.en} — `, { bold: true, sz: 18, color: '1e3a8a' }) +
          P.runXml(`${s.vi}`, { sz: 18 }) +
          (s.trap ? P.runXml(` (${s.trap})`, { italic: true, sz: 17, color: '444444' }) : ''),
          { before: 12, after: 20, line: 235 }
        ));
      });
    });
    body.push(sectPrXml(1, false));

    const zipFiles = [
      { path: '[Content_Types].xml', text: P.buildContentTypesXml(false) },
      { path: '_rels/.rels', text: P.buildRootRelsXml() },
      { path: 'word/_rels/document.xml.rels', text: P.buildDocRelsXml(mediaList) },
      { path: 'word/styles.xml', text: P.buildStylesXml() },
      { path: 'word/footer1.xml', text: P.buildFooterXml('ENG-EXAM STUDIO · QCVN 41:2024') },
      { path: 'word/document.xml', text: P.wrapDocumentXml(body.join('')) }
    ];
    mediaList.forEach((m) => zipFiles.push({ path: 'word/media/' + m.fileName, bytes: m.bytes }));

    const blob = ZipEngine.buildStoreZip(zipFiles, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `QCVN_TracNghiem_${signs.length}Bien_${bwMode ? 'BW' : 'Mau'}_${cols}Cot_${stamp}.docx`;
    downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_QUIZ', `Xuat ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  async function exportBilingualFlashSheetDocx(signs, opts, onStep) {
    if (!signs || !signs.length) throw new Error('Chua chon bien bao nao de xuat Bang Tra Cuu.');
    const P = DocxXmlParts;
    const bwMode = opts.bwMode !== false;
    const { mediaMap, mediaList } = await rasterizeSequentially(signs, bwMode, 240, onStep);
    const docPrRef = { next: 1 };

    const title = String(opts.title || 'BANG TRA CUU BIEN BAO GIAO THONG SONG NGU ANH - VIET (QCVN 41:2024)').toUpperCase();
    const sub = `Tong so: ${signs.length} bien bao chuan QCVN 41:2024/BGTVT · Phieu hoc thuoc tiet kiem giay 2 cot`;

    const body = [
      P.pXml(P.runXml(title, { bold: true, sz: 22 }), { align: 'center', before: 0, after: 25, line: 235 }),
      P.pXml(P.runXml(sub, { italic: true, sz: 18, color: '333333' }), { align: 'center', before: 0, after: 70, line: 235 })
    ];

    // 4-column compact table (2 signs per row: Img 1500 | Text 3733 | Img 1500 | Text 3733 = 10466 dxa)
    const rows = [];
    const hdrCell = (txt, w) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/></w:tcPr>${P.pXml(P.runXml(txt, { bold: true, sz: 18 }), { align: 'center', before: 20, after: 20, line: 220 })}</w:tc>`;
    rows.push(
      '<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' +
      hdrCell('Hinh', 1500) + hdrCell('Ma · Tieng Anh · Dich Tieng Viet', 3733) +
      hdrCell('Hinh', 1500) + hdrCell('Ma · Tieng Anh · Dich Tieng Viet', 3733) +
      '</w:tr>'
    );

    const makeSignCells = (s) => {
      if (!s) {
        return `<w:tc><w:tcPr><w:tcW w:w="1500" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>` +
          `<w:tc><w:tcPr><w:tcW w:w="3733" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`;
      }
      const m = mediaMap[s.code];
      const imgP = m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 2.2) : P.pXml('', { after: 0 });
      const stars = s.freq === 3 ? ' [Hay thi]' : '';
      const txtPs = [
        P.pXml(P.runXml(s.code + stars, { bold: true, sz: 18, color: '1e3a8a' }), { before: 15, after: 15, line: 220 }),
        P.pXml(P.runXml(s.en, { bold: true, sz: 19 }), { before: 10, after: 20, line: 230 }),
        P.pXml(P.runXml(s.vi, { italic: true, sz: 18, color: '333333' }), { before: 10, after: 15, line: 230 })
      ].join('');
      return `<w:tc><w:tcPr><w:tcW w:w="1500" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${imgP}</w:tc>` +
        `<w:tc><w:tcPr><w:tcW w:w="3733" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${txtPs}</w:tc>`;
    };

    for (let i = 0; i < signs.length; i += 2) {
      rows.push('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + makeSignCells(signs[i]) + makeSignCells(signs[i + 1] || null) + '</w:tr>');
    }

    body.push(
      '<w:tbl><w:tblPr><w:tblW w:w="10466" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="333333"/><w:left w:val="single" w:sz="6" w:color="333333"/>' +
      '<w:bottom w:val="single" w:sz="6" w:color="333333"/><w:right w:val="single" w:sz="6" w:color="333333"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:color="999999"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="55" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="55" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="1500"/><w:gridCol w:w="3733"/><w:gridCol w:w="1500"/><w:gridCol w:w="3733"/></w:tblGrid>' +
      rows.join('') + '</w:tbl>'
    );
    body.push(sectPrXml(1, false));

    const zipFiles = [
      { path: '[Content_Types].xml', text: P.buildContentTypesXml(false) },
      { path: '_rels/.rels', text: P.buildRootRelsXml() },
      { path: 'word/_rels/document.xml.rels', text: P.buildDocRelsXml(mediaList) },
      { path: 'word/styles.xml', text: P.buildStylesXml() },
      { path: 'word/footer1.xml', text: P.buildFooterXml('ENG-EXAM STUDIO · Bang Tra Cuu Song Ngu QCVN 41:2024') },
      { path: 'word/document.xml', text: P.wrapDocumentXml(body.join('')) }
    ];
    mediaList.forEach((m) => zipFiles.push({ path: 'word/media/' + m.fileName, bytes: m.bytes }));

    const blob = ZipEngine.buildStoreZip(zipFiles, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `QCVN_BangTraCuu_SongNgu_${signs.length}Bien_${bwMode ? 'BW' : 'Mau'}_${stamp}.docx`;
    downloadBlob(blob, fname);
    ObsLogger.logActivity('QCVN_DOCX_FLASH', `Xuat ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportQuizDocx, exportBilingualFlashSheetDocx };
})();

window.QcvnDocx = QcvnDocx;
