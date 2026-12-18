/**
 * 10h2b_weekly_teacher_docx.js - Bản Giáo Viên .DOCX Thoáng Rộng, Dễ Đọc (Không Ép 2 Trang) (v5.3)
 * - Bản GV dùng để xem/dạy/chấm (không in phát), ưu tiên RÕ RÀNG, KHÔNG BAO GIỜ DÍNH CHỮ:
 *   * Cỡ chữ 10–11pt (sz 20–22), giãn dòng 1.1–1.15x (line 264–276), lề ô rộng rãi (top/bottom 75–90 twips).
 *   * Phần A & Phần B: lưới 2 cột rộng (9.8 cm/cột), hình màu 2.0 cm, Đáp án ĐỎ + Công thức + Dịch + Mẹo + Đồng nghĩa.
 *   * Từ điển Oxford: bố cục 1 cột toàn khổ (19.6 cm) điền sẵn Đáp án Đậm Đỏ + Hộp Phân tích Tư duy 4 bước (①→②→③→④ Dịch).
 *   * Đính kèm Bảng Chấm Nhanh GV + nguyên khung Chữ Ngược 180° giống hệt Bản Học Sinh!
 */

const WeeklyTeacherDocx = (function () {
  const SPEC = {
    pgSz: '<w:pgSz w:w="11906" w:h="16838"/>',
    pgMar: '<w:pgMar w:top="510" w:right="454" w:bottom="510" w:left="454" w:header="200" w:footer="220" w:gutter="0"/>',
    fullW: 10998,
    col2W: 5499
  };

  function buildSignCardPairRow(itemL, itemR, mediaMap, docPrRef, mode) {
    const P = DocxXmlParts;
    const cw = SPEC.col2W;
    const imgW = 1480;
    const txtW = cw - imgW;

    const makeCells = (it) => {
      if (!it) {
        return {
          r1: `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`,
          r2: `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc><w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`,
          r3: `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/></w:tcPr>${P.pXml('', { after: 0 })}</w:tc>`
        };
      }
      const s = it.sign;
      const m = mediaMap[s.code];
      const ped = window.SignPedagogy ? SignPedagogy.analyzeSignFull(s) : { visualFormula: '', wrongReasons: [], chunkGloss: '', memoryTip: s.trap || '', synEq: '' };

      // Row 1: Question header bar
      let headTxt = `Câu ${it.qNum}. ` + (s.stem || 'What does this sign mean?');
      if (mode === 'MATCH_EN' || mode === 'MATCH_SYN') headTxt = `Câu ${it.qNum}. Nối [${it.answerLetter}]: ${it.answerText}`;
      else if (mode === 'REVERSE_IMG') headTxt = `Câu ${it.qNum}. Tình huống → Chọn Hình [${it.answerLetter}]`;
      else if (mode === 'RECALL_FILL') headTxt = `Câu ${it.qNum} (${it.wordCount} từ) — Tự điền Từ khóa`;

      const r1 = `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="EFF6FF"/></w:tcPr>` +
        P.pXml(P.runXml(headTxt, { bold: true, sz: 20, color: '0F172A' }), { before: 40, after: 40, line: 264, keepNext: true }) + '</w:tc>';

      // Row 2: Crisp 2.0 cm sign icon (left) + Answer / EN / VI (right, generous spacing!)
      let ansBadge = `[${s.code}] · ĐÁP ÁN: ${s.ans}`;
      if (mode === 'MATCH_EN' || mode === 'MATCH_SYN') ansBadge = `[${s.code}] · NỐI: ${it.answerLetter}`;
      else if (mode === 'REVERSE_IMG') ansBadge = `[${s.code}] · HÌNH [${it.answerLetter}]`;
      else if (mode === 'RECALL_FILL') ansBadge = `[${s.code}] · ${it.phrase}`;

      const cImg = `<w:tc><w:tcPr><w:tcW w:w="${imgW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
        (m ? P.inlineImageParagraphXml(m.rId, docPrRef.next++, m.w, m.h, 2.0) : P.pXml('', { after: 0 })) + '</w:tc>';
      const cTxt = `<w:tc><w:tcPr><w:tcW w:w="${txtW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>` +
        P.pXml(P.runXml(ansBadge, { bold: true, sz: 21, color: 'DC2626' }), { before: 20, after: 30, line: 264 }) +
        P.pXml(P.runXml(String(s.en || '').toUpperCase(), { bold: true, sz: 19, color: '0F172A' }), { before: 10, after: 30, line: 260 }) +
        P.pXml(P.runXml(String(s.vi || '').toUpperCase(), { bold: true, sz: 19, color: '1D4ED8' }), { before: 10, after: 20, line: 260 }) + '</w:tc>';
      const r2 = cImg + cTxt;

      // Row 3: Options (for MCQ) or Situation (for REVERSE_IMG) + FULL comfortable Pedagogical Box
      const detailPs = [];
      if (mode === 'MCQ') {
        ['A', 'B', 'C', 'D'].forEach((k, oi) => {
          const ok = s.ans === k;
          detailPs.push(P.pXml(
            P.runXml(`${k}. `, { bold: true, sz: 19, color: ok ? 'DC2626' : '0F172A' }) +
            P.runXml(s.opts[oi] || '', { bold: ok, sz: 19, color: ok ? 'DC2626' : '1F2937' }),
            { before: 16, after: 18, line: 260, indentLeft: 30 }
          ));
        });
      } else if (mode === 'REVERSE_IMG' && it.situation) {
        detailPs.push(P.pXml(
          P.runXml('Tình huống: ', { bold: true, sz: 19, color: '0F172A' }) +
          P.runXml(it.situation, { italic: true, sz: 19, color: '1F2937' }),
          { before: 16, after: 24, line: 262 }
        ));
      }

      if (ped.visualFormula) {
        detailPs.push(P.pXml(
          P.runXml('Công thức: ', { bold: true, sz: 18, color: '1E3A8A' }) +
          P.runXml(ped.visualFormula, { sz: 18, color: '1E293B' }),
          { before: 22, after: 16, line: 258 }
        ));
      }

      let glossTxt = ped.chunkGloss;
      if (mode === 'REVERSE_IMG' && it.situation && window.PedagogyEngine) {
        glossTxt = PedagogyEngine.glossChunkSentence(it.situation, '', '');
      } else if (mode === 'RECALL_FILL' && window.PedagogyEngine) {
        glossTxt = PedagogyEngine.glossChunkSentence(it.phrase, it.phrase, String(s.vi || '').toLowerCase());
      }
      if (glossTxt) {
        detailPs.push(P.pXml(
          P.runXml('Dịch: ', { bold: true, sz: 18, color: '065F46' }) +
          P.runXml(glossTxt, { sz: 18, color: '064E3B' }),
          { before: 16, after: 18, line: 258 }
        ));
      }
      if (ped.wrongReasons && ped.wrongReasons.length) {
        ped.wrongReasons.forEach((wr) => {
          detailPs.push(P.pXml(
            P.runXml(wr.line, { sz: 18, color: 'B45309' }),
            { before: 10, after: 10, line: 254 }
          ));
        });
      }
      if (Array.isArray(s.syn) && s.syn.length) {
        detailPs.push(P.pXml(
          P.runXml('Đồng nghĩa: ', { bold: true, sz: 18, color: '1E3A8A' }) +
          P.runXml(s.syn.join(' = '), { italic: true, sz: 18, color: '334155' }),
          { before: 12, after: 12, line: 254 }
        ));
      }
      if (s.trap) {
        detailPs.push(P.pXml(
          P.runXml('Mẹo nhớ: ', { bold: true, sz: 18, color: '92400E' }) +
          P.runXml(s.trap, { sz: 18, color: '1F2937' }),
          { before: 12, after: 18, line: 254 }
        ));
      }

      const r3 = `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:gridSpan w:val="2"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${detailPs.join('')}</w:tc>`;
      return { r1, r2, r3 };
    };

    const L = makeCells(itemL);
    const R = makeCells(itemR);
    return (
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${L.r1}${R.r1}</w:tr>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${L.r2}${R.r2}</w:tr>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${L.r3}${R.r3}</w:tr>`
    );
  }

  function buildSignCardsTable(items, mediaMap, docPrRef, mode) {
    const imgW = 1480;
    const txtW = SPEC.col2W - imgW;
    const rows = [];
    for (let i = 0; i < items.length; i += 2) {
      rows.push(buildSignCardPairRow(items[i], items[i + 1] || null, mediaMap, docPrRef, mode));
    }
    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="64748B"/><w:left w:val="single" w:sz="6" w:color="64748B"/>' +
      '<w:bottom w:val="single" w:sz="6" w:color="64748B"/><w:right w:val="single" w:sz="6" w:color="64748B"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="6" w:color="64748B"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="85" w:type="dxa"/><w:bottom w:w="75" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/><w:gridCol w:w="${imgW}"/><w:gridCol w:w="${txtW}"/></w:tblGrid>` +
      rows.join('') + '</w:tbl>';
  }

  function buildSpaciousDictCardXml(entry, startQNum, opts, docPrRef) {
    const P = DocxXmlParts;
    const prof = { szM: 21, szS: 20, szW: 26, ico: 10.8, ln: 266, twoPhon: true, compact: false };
    const entryXml = OxDictDocx.buildOxfordCellInnerXml(entry, startQNum, opts, true, docPrRef, prof);

    // Full 4-Step Socratic Analysis Box underneath each Dictionary Entry!
    const stepPs = [
      P.pXml(P.runXml(`PHÂN TÍCH TƯ DUY 4 BƯỚC — ${entry.word.toUpperCase()} (${entry.vi})`, { bold: true, sz: 19, color: '1E3A8A' }), { before: 20, after: 20, line: 260, bottomRule: true })
    ];
    (entry.q || []).forEach((qObj, qi) => {
      const qn = startQNum + qi;
      const ped = window.PedagogyEngine ? PedagogyEngine.analyzeDictPedagogy(entry, qObj, false) : { step1: '', step2: '', step3: qObj.a, step4: '' };
      stepPs.push(P.pXml(P.runXml(`▸ Câu ${qn}:`, { bold: true, sz: 19, color: '0F172A' }), { before: 26, after: 12, line: 256 }));
      if (ped.step1) stepPs.push(P.pXml(P.runXml('① Nhìn thấy & Dự đoán: ', { bold: true, sz: 18, color: '1E3A8A' }) + P.runXml(ped.step1, { sz: 18, color: '1E293B' }), { before: 8, after: 10, line: 256, indentLeft: 120 }));
      if (ped.step2) stepPs.push(P.pXml(P.runXml('② Loại bỏ: ', { bold: true, sz: 18, color: 'B45309' }) + P.runXml(ped.step2, { sz: 18, color: '1E293B' }), { before: 8, after: 10, line: 256, indentLeft: 120 }));
      stepPs.push(P.pXml(P.runXml('③ Chốt đáp án: ', { bold: true, sz: 19, color: 'DC2626' }) + P.runXml(ped.step3, { bold: true, sz: 19, color: 'DC2626' }), { before: 8, after: 12, line: 258, indentLeft: 120 }));
      if (ped.step4) stepPs.push(P.pXml(P.runXml('④ Dịch: ', { bold: true, sz: 19, color: '065F46' }) + P.runXml(ped.step4, { sz: 19, color: '064E3B' }), { before: 8, after: 18, line: 260, indentLeft: 120 }));
    });

    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:color="64748B"/><w:left w:val="single" w:sz="6" w:color="64748B"/>' +
      '<w:bottom w:val="single" w:sz="6" w:color="64748B"/><w:right w:val="single" w:sz="6" w:color="64748B"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="none"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${SPEC.fullW}"/></w:tblGrid>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/></w:tcPr>${entryXml}</w:tc></w:tr>` +
      `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/></w:tcPr>${stepPs.join('')}</w:tc></w:tr>` +
      '</w:tbl>' + P.pXml('', { before: 0, after: 80, line: 120 });
  }

  function buildQuickKeyBoxXml(packet, brandText) {
    const P = DocxXmlParts;
    const totalS = packet.allSigns.length;
    const totalD = packet.dicts.length * 2;
    const kA = packet.partA.map((s, i) => `${i + 1}-${s.ans}`).join('  ·  ');
    let kB = '';
    if (packet.partB.mode === 'PLAIN_MCQ') kB = packet.partB.signs.map((s, i) => `${packet.partA.length + 1 + i}-${s.ans}`).join('  ·  ');
    else if (packet.partB.mode === 'RECALL_FILL') kB = packet.partB.answers.map((a) => `C${a.qNum}: ${a.phrase}`).join('  ·  ');
    else kB = packet.partB.answers.map((a) => `C${a.qNum}-${a.answerLetter}`).join('  ·  ');

    const dLines = [];
    let qn = 1;
    packet.dicts.forEach((e) => (e.q || []).forEach((q) => { dLines.push(`C${qn}: ${q.a}`); qn++; }));

    const inner = [
      P.pXml(P.runXml(`BẢNG CHẤM NHANH SIÊU TỐC — LỚP ${packet.grade} (${packet.tierInfo.shortName})`, { bold: true, sz: 21, color: 'DC2626' }), { before: 20, after: 35, line: 264, bottomRule: true }),
      P.pXml(P.runXml(`• Biển báo Phần A (1–${packet.partA.length}):  `, { bold: true, sz: 20 }) + P.runXml(kA, { bold: true, sz: 20, color: 'DC2626' }), { before: 18, after: 22, line: 264 }),
      P.pXml(P.runXml(`• Biển báo Phần B (${packet.partA.length + 1}–${totalS}):  `, { bold: true, sz: 20 }) + P.runXml(kB, { bold: true, sz: 20, color: 'DC2626' }), { before: 16, after: 24, line: 264 }),
      P.pXml(P.runXml(`• Từ điển Oxford (${totalD} câu):  `, { bold: true, sz: 20 }) + P.runXml(dLines.join('   |   '), { bold: true, sz: 20, color: 'DC2626' }), { before: 16, after: 28, line: 264 }),
      P.pXml(P.runXml((brandText ? ('Nội bộ GV: ' + brandText + '  ·  ') : '') + '▼ Bên dưới là nguyên khung Hướng Dẫn Tư Duy Chữ Ngược 180° y hệt Bản Học Sinh:', { italic: true, sz: 18, color: '1D4ED8' }), { before: 12, after: 16, line: 256 })
    ].join('');

    return `<w:tbl><w:tblPr><w:tblW w:w="${SPEC.fullW}" w:type="dxa"/><w:tblLayout w:type="fixed"/>` +
      '<w:tblBorders><w:top w:val="single" w:sz="8" w:color="DC2626"/><w:left w:val="single" w:sz="8" w:color="DC2626"/><w:bottom w:val="single" w:sz="8" w:color="DC2626"/><w:right w:val="single" w:sz="8" w:color="DC2626"/></w:tblBorders>' +
      '<w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      `<w:tblGrid><w:gridCol w:w="${SPEC.fullW}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${SPEC.fullW}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="FEF2F2"/></w:tcPr>${inner}</w:tc></w:tr></w:tbl>`;
  }

  async function exportTeacherDocx(packet, opts, onStep) {
    if (window.PedagogyEngine) await PedagogyEngine.ensureGlossLoaded();
    const P = DocxXmlParts;
    const brandText = String(opts.brandText || '').trim();
    const watermarkOn = Boolean(opts.watermarkOn);
    const hasHeader = Boolean(brandText || watermarkOn);
    const wk = packet.weekInfo;

    const { mediaMap, mediaList } = await QcvnDocx.rasterizeSequentially(packet.allSigns, 280, onStep);
    const oxIcons = await OxIcons.getDocxIconPngs();
    mediaList.push(
      { rId: 'rIdOxKey', fileName: 'ox_key.png', bytes: oxIcons.key.bytes, w: oxIcons.key.w, h: oxIcons.key.h },
      { rId: 'rIdOxSpk', fileName: 'ox_spk.png', bytes: oxIcons.spk.bytes, w: oxIcons.spk.w, h: oxIcons.spk.h }
    );

    let guidePngInfo = null;
    if (window.DictGuidePng) {
      const gp = DictGuidePng.renderUpsideDownGuidePng(packet.dicts, { brandText });
      guidePngInfo = Object.assign({ rId: 'rIdOxGuide180', fileName: 'ox_guide_180.png' }, gp);
      mediaList.push({ rId: guidePngInfo.rId, fileName: guidePngInfo.fileName, bytes: guidePngInfo.bytes, w: guidePngInfo.w, h: guidePngInfo.h });
    }

    const docPrRef = { next: 1 };
    const clsTxt = opts.classTag ? `LỚP ${String(opts.classTag).toUpperCase()}` : `KHỐI ${packet.grade}`;
    const tag = `TUẦN ${wk.weekInSem} (HK${wk.sem}) · UNIT ${wk.unit}${wk.part} — ${clsTxt}`;

    const partAItems = packet.partA.map((s, i) => ({ qNum: i + 1, sign: s }));
    const isPlain = packet.partB.mode === 'PLAIN_MCQ';
    const partBItems = isPlain
      ? packet.partB.signs.map((s, i) => ({ qNum: packet.partA.length + 1 + i, sign: s }))
      : packet.partB.answers;

    const body = [
      QcvnDocx.blackBarXml(`BẢN GIÁO VIÊN (TRÌNH BÀY THOÁNG ĐỂ DẠY & CHẤM) · ${tag}`, brandText, SPEC.fullW),
      P.pXml(
        P.runXml(`Tầng: ${packet.tierInfo.shortName}  ·  Đáp án đúng IN ĐẬM ĐỎ  ·  Không ép 2 trang để chữ rõ, thoáng, tuyệt đối không dính dòng  ·  Đủ khung Chữ Ngược 180° y hệt Bản HS.`, { italic: true, sz: 19, color: '334155' }),
        { before: 30, after: 60, line: 264 }
      ),
      QcvnDocx.blackBarXml(`PHẦN A BIỂN BÁO (CÂU 1–${partAItems.length}): TRẮC NGHIỆM + CÔNG THỨC + DỊCH + MẸO NHỚ`, 'ĐÁP ÁN ĐỎ', SPEC.fullW),
      buildSignCardsTable(partAItems, mediaMap, docPrRef, 'MCQ'),
      P.pXml('', { before: 0, after: 80, line: 120 }),
      QcvnDocx.blackBarXml(packet.partB.title, 'ĐÁP ÁN ĐỎ & PHÂN TÍCH ĐẦY ĐỦ', SPEC.fullW),
      buildSignCardsTable(partBItems, mediaMap, docPrRef, isPlain ? 'MCQ' : packet.partB.mode),
      P.pageBreakXml(),
      QcvnDocx.blackBarXml(`PHẦN TỪ ĐIỂN OXFORD (${packet.dicts.length} MỤC = ${packet.dicts.length * 2} CÂU) · PHÂN TÍCH TƯ DUY 4 BƯỚC`, brandText, SPEC.fullW),
      P.pXml('', { before: 0, after: 60, line: 100 })
    ];

    let qNum = 1;
    packet.dicts.forEach((e) => {
      body.push(buildSpaciousDictCardXml(e, qNum, { wordCountBlanks: opts.wordCountBlanks !== false }, docPrRef));
      qNum += (e.q || []).length;
    });

    body.push(buildQuickKeyBoxXml(packet, brandText));
    if (guidePngInfo) {
      body.push(DictGuidePng.exactBannerImageParagraphXml(guidePngInfo.rId, docPrRef.next++, 19.4, Number(((guidePngInfo.h / guidePngInfo.w) * 19.4).toFixed(2))));
    }

    const hRef = hasHeader ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';
    body.push(`<w:sectPr>${hRef}<w:footerReference w:type="default" r:id="rIdFooter1"/>${SPEC.pgSz}${SPEC.pgMar}<w:cols w:num="1"/></w:sectPr>`);

    const blob = QcvnDocx.packDocxBlob(body.join(''), mediaList, brandText, watermarkOn);
    const stamp = nowGmt7().slice(0, 10).replace(/\//g, '-');
    const fname = `Combo_Lop${packet.grade}_HK${wk.sem}_Tuan${wk.weekInSem}_U${wk.unit}${wk.part}_BanGV_ThoangDep_${stamp}.docx`;
    QcvnDocx.downloadBlob(blob, fname);
    ObsLogger.logActivity('WEEKLY_TEACHER_DOCX', `Đã xuất Bản GV thoáng đẹp ${fname} (${formatBytes(blob.size)})`);
    return { fileName: fname, bytes: blob.size };
  }

  return { exportTeacherDocx };
})();

window.WeeklyTeacherDocx = WeeklyTeacherDocx;
