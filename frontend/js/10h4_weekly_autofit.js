/**
 * 10h4_weekly_autofit.js - Động cơ Tự Co Giãn Chữ + Hình Tối Đa Kín Trang A4 (v5.1)
 * Đo chiều cao từng câu theo mô hình hiệu chuẩn thực tế của LibreOffice Writer & MS Word:
 * - Luôn chọn cỡ chữ + cỡ hình TO NHẤT mà vẫn đảm bảo <= 262mm / 281mm (không bao giờ tràn trang 3).
 * - Mặt 2 (3 từ): dùng bố cục 1 cột Oxford chuẩn đề thi (10–11.5pt) kín trang.
 * - Mặt 2 (4 từ): dùng bố cục 2 cột 2x2 cân đối (9–10.5pt) kín trang.
 */

const WeeklyAutoFit = (function () {
  const TARGET_H = 262.0;

  const P1_STU = [
    { name: 'XL', imgA: 2.30, imgB: 1.98, szStem: 19, szOpt: 18, szB: 16, ln: 236, pad: 44 },
    { name: 'LG', imgA: 2.12, imgB: 1.82, szStem: 18, szOpt: 17, szB: 15, ln: 224, pad: 36 },
    { name: 'MD', imgA: 1.94, imgB: 1.66, szStem: 17, szOpt: 16, szB: 15, ln: 212, pad: 28 },
    { name: 'SM', imgA: 1.76, imgB: 1.50, szStem: 16, szOpt: 15, szB: 14, ln: 200, pad: 22 },
    { name: 'XS', imgA: 1.55, imgB: 1.35, szStem: 15, szOpt: 14, szB: 13, ln: 188, pad: 16 }
  ];

  const P1_TEA = [
    { name: 'XL', imgA: 1.66, imgB: 1.66, szStem: 16, szOpt: 15, szNote: 14, szB: 14, ln: 208, pad: 24 },
    { name: 'LG', imgA: 1.52, imgB: 1.52, szStem: 15, szOpt: 14, szNote: 13, szB: 14, ln: 196, pad: 18 },
    { name: 'MD', imgA: 1.40, imgB: 1.40, szStem: 15, szOpt: 14, szNote: 12, szB: 13, ln: 184, pad: 14 },
    { name: 'SM', imgA: 1.28, imgB: 1.30, szStem: 14, szOpt: 13, szNote: 12, szB: 13, ln: 172, pad: 12 },
    { name: 'XS', imgA: 1.15, imgB: 1.20, szStem: 13, szOpt: 12, szNote: 11, szB: 12, ln: 164, pad: 10 }
  ];

  // 3-entry weeks -> 1-column full-width Oxford (192mm inner width)
  const P2_1COL = [
    { name: 'XL', cols: 1, szM: 23, szS: 21, szW: 29, ico: 11.5, ln: 252, pad: 58, twoPhon: true, compact: false },
    { name: 'LG', cols: 1, szM: 22, szS: 20, szW: 27, ico: 11.0, ln: 240, pad: 46, twoPhon: true, compact: false },
    { name: 'MD', cols: 1, szM: 20, szS: 18, szW: 25, ico: 10.2, ln: 226, pad: 36, twoPhon: true, compact: false },
    { name: 'SM', cols: 1, szM: 19, szS: 17, szW: 23, ico: 9.6, ln: 212, pad: 28, twoPhon: false, compact: true },
    { name: 'XS', cols: 1, szM: 17, szS: 16, szW: 21, ico: 9.0, ln: 198, pad: 22, twoPhon: false, compact: true }
  ];

  // 4-entry weeks -> 2-column 2x2 grid (93mm inner width)
  const P2_2COL = [
    { name: 'XXL', cols: 2, szM: 21, szS: 19, szW: 26, ico: 10.2, ln: 242, pad: 50, twoPhon: true, compact: false },
    { name: 'XL', cols: 2, szM: 20, szS: 18, szW: 25, ico: 9.8, ln: 232, pad: 42, twoPhon: true, compact: true },
    { name: 'LG', cols: 2, szM: 19, szS: 17, szW: 23, ico: 9.4, ln: 220, pad: 34, twoPhon: false, compact: true },
    { name: 'MD', cols: 2, szM: 18, szS: 16, szW: 22, ico: 9.0, ln: 208, pad: 28, twoPhon: false, compact: true },
    { name: 'SM', cols: 2, szM: 16, szS: 15, szW: 20, ico: 8.5, ln: 196, pad: 22, twoPhon: false, compact: true },
    { name: 'XS', cols: 2, szM: 15, szS: 14, szW: 19, ico: 8.0, ln: 186, pad: 18, twoPhon: false, compact: true }
  ];

  function estParaMm(text, szHalfPt, colMm, lnTw, bef, aft) {
    const pt = szHalfPt / 2;
    const cpl = Math.max(10, Math.floor((colMm * 0.88) / (pt * 0.3528 * 0.48)));
    const lines = Math.max(1, Math.ceil(String(text || '').length / cpl));
    const mult = Math.max(1.02, lnTw / 240);
    return lines * (pt * 0.3528 * 1.24 * mult) + ((bef || 0) + (aft || 0)) / 56.7 + 0.35;
  }

  function estPage1(packet, prof, isTeacher) {
    let h = 14.0;
    const partA = packet.partB.mode === 'PLAIN_MCQ' ? packet.allSigns.slice(0, 12) : packet.partA;
    for (let r = 0; r < partA.length; r += 3) {
      let rowMax = 0;
      for (let c = 0; c < 3 && (r + c) < partA.length; c++) {
        const s = partA[r + c];
        let ch = 0;
        if (!isTeacher) {
          ch = estParaMm('Câu 9. ' + (s.stem || ''), prof.szStem, 62.5, prof.ln, 6, 10) + prof.imgA * 10 + 2.5;
          (s.opts || []).forEach((o) => { ch += estParaMm('A. ' + o, prof.szOpt, 61.5, prof.ln, 3, 6); });
          ch += (prof.pad * 2) / 56.7 + 1.6;
        } else {
          ch = estParaMm('Câu 9. ' + (s.stem || ''), prof.szStem, 62.5, prof.ln, 4, 4);
          const ml = estParaMm(`[${s.code}] ĐÁP ÁN: A`, prof.szNote, 44, prof.ln, 2, 3) +
            estParaMm(s.en || '', prof.szNote - 1, 44, prof.ln, 0, 2) +
            estParaMm(s.vi || '', prof.szNote - 1, 44, prof.ln, 0, 2);
          ch += Math.max(prof.imgA * 10 + 2.0, ml + 2.0);
          (s.opts || []).forEach((o) => { ch += estParaMm('A. ' + o, prof.szOpt, 62, prof.ln, 2, 3); });
          const syn = 'ĐN: ' + (s.syn || []).slice(0, 3).join(' · ') + ' | Mẹo: ' + (s.trap || '');
          ch += estParaMm(syn, prof.szNote, 62.5, prof.ln, 3, 4) + (prof.pad * 2) / 56.7 + 1.6;
        }
        if (ch > rowMax) rowMax = ch;
      }
      h += rowMax;
    }

    const mode = packet.partB.mode;
    if (mode !== 'PLAIN_MCQ') {
      const nB = (packet.partB.answers || []).length;
      if (mode === 'MATCH_EN' || mode === 'MATCH_SYN') {
        h += 9.5 + prof.imgB * 10 + (isTeacher ? 42 : 33);
      } else if (mode === 'REVERSE_IMG') {
        const sitH = (packet.partB.answers || []).reduce((acc, a) => {
          const txt = `Câu ${a.qNum}. ${a.situation || ''} ` + (isTeacher ? `→ HÌNH [A] (${a.sign.code}: ${a.sign.vi})` : '→ Chọn Hình: [ ___ ]');
          return acc + estParaMm(txt, prof.szB, 192, prof.ln, 4, 5);
        }, 0);
        h += 9.5 + prof.imgB * 10 + (isTeacher ? 15 : 9) + sitH;
      } else {
        h += 9.5 + prof.imgB * 10 + (isTeacher ? 32 : 21);
      }
      if (nB === 0) h -= 9.5;
    }
    return h;
  }

  function estOxEntry(e, colMm, prof, isTeacher) {
    let h = estParaMm(`Look up the entry of the word “${e.word.toUpperCase()}” in a dictionary. Use what you can get from the entry to complete the sentences with two or three words.`, prof.szM, colMm, prof.ln, 10, 20);
    h += estParaMm((e.syl || e.word) + ' ' + (e.pos || '') + (isTeacher ? '  [' + e.vi + ']' : ''), prof.szW, colMm, prof.ln, 8, 14);
    if (prof.twoPhon) {
      h += estParaMm('BrE ' + (e.bre || ''), prof.szS, colMm, prof.ln, 4, 8) + estParaMm('NAmE ' + (e.name || ''), prof.szS, colMm, prof.ln, 2, 16);
    } else {
      h += estParaMm(`BrE ${e.bre || ''}    NAmE ${e.name || ''}`, prof.szS, colMm, prof.ln, 2, 14);
    }
    (e.senses || []).forEach((sn) => {
      h += estParaMm('1 ' + (sn.def || ''), prof.szS, colMm - 2, prof.ln, 8, 8);
      (sn.ex || []).forEach((ex) => { h += estParaMm('• ' + (ex.t || ''), prof.szS, colMm - 6, prof.ln, 4, 8); });
    });
    if (e.xref) h += estParaMm('→ ' + e.xref, prof.szS - 1, colMm - 4, prof.ln, 6, 14);
    (e.q || []).forEach((q) => {
      const txt = '8. ' + String(q.s || '').replace('___', isTeacher ? q.a : '___________ ___________');
      h += estParaMm(txt, prof.szM, colMm - 1, prof.ln, 14, isTeacher ? 6 : 18);
      if (isTeacher && q.n) h += estParaMm('↳ ' + q.n, Math.max(13, prof.szM - 2), colMm - 5, prof.ln - 16, 0, 12);
    });
    return h + (prof.pad * 2) / 56.7 + 2.0;
  }

  function pickPage1Profile(packet, isTeacher) {
    const list = isTeacher ? P1_TEA : P1_STU;
    for (let i = 0; i < list.length; i++) {
      const h = estPage1(packet, list[i], isTeacher);
      if (h <= TARGET_H) return Object.assign({ estMm: h }, list[i]);
    }
    const last = list[list.length - 1];
    return Object.assign({ estMm: estPage1(packet, last, isTeacher) }, last);
  }

  function pickPage2Profile(packet, isTeacher, hasOverflow) {
    const dicts = packet.dicts || [];
    const use1Col = dicts.length <= 3 && !hasOverflow;
    const list = use1Col ? P2_1COL : P2_2COL;
    const colMm = use1Col ? 190 : 93;
    const overflowReserve = hasOverflow ? 58 : 0;
    const baseBoxH = 36;

    for (let i = 0; i < list.length; i++) {
      const prof = list[i];
      let h = 10 + overflowReserve + baseBoxH;
      if (use1Col) {
        dicts.forEach((e) => { h += estOxEntry(e, colMm, prof, isTeacher); });
      } else {
        for (let r = 0; r < dicts.length; r += 2) {
          const hL = estOxEntry(dicts[r], colMm, prof, isTeacher);
          const hR = dicts[r + 1] ? estOxEntry(dicts[r + 1], colMm, prof, isTeacher) : 0;
          h += Math.max(hL, hR);
        }
      }
      if (h <= TARGET_H) {
        const spareMm = Math.max(0, TARGET_H - h);
        const extraLines = Math.min(5, Math.floor(spareMm / 7.5));
        return Object.assign({ estMm: h, writeLines: 3 + extraLines }, prof);
      }
    }
    const last = list[list.length - 1];
    return Object.assign({ estMm: TARGET_H, writeLines: 3 }, last);
  }

  return { pickPage1Profile, pickPage2Profile };
})();

window.WeeklyAutoFit = WeeklyAutoFit;
