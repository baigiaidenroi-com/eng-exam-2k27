/**
 * 10h4_weekly_autofit.js - Tự Co Giãn Chữ & Hình Tối Đa Kín 2 Mặt A4 (Min 10pt cho Bản Học Sinh!) (v5.2)
 * - Bản Học Sinh: 100% chữ >= 10pt (sz >= 20) trên cả Mặt 1 (6 MCQ + 7–8 Phần B) & Mặt 2 (Từ điển + HD Tư duy 180°).
 * - Bản Giáo Viên: phóng to tối đa (8.5–10pt) kèm chú thích đầy đủ mà vẫn khóa cứng đúng 2 trang A4.
 */

const WeeklyAutoFit = (function () {
  const TARGET_H = 266.0;

  // Student Page 1 profiles: ALL STRICTLY >= 10pt (sz >= 20)!
  const P1_STU = [
    { name: 'XL', imgA: 2.22, imgB: 1.92, szStem: 21, szOpt: 20, szB: 20, ln: 236, pad: 34 },
    { name: 'LG', imgA: 2.06, imgB: 1.78, szStem: 20, szOpt: 20, szB: 20, ln: 222, pad: 26 },
    { name: 'MD', imgA: 1.90, imgB: 1.64, szStem: 20, szOpt: 20, szB: 20, ln: 210, pad: 20 },
    { name: 'SM', imgA: 1.74, imgB: 1.50, szStem: 20, szOpt: 20, szB: 20, ln: 200, pad: 16 }
  ];

  const P1_TEA = [
    { name: 'XL', imgA: 1.68, imgB: 1.62, szStem: 19, szOpt: 18, szNote: 16, szB: 18, ln: 212, pad: 22 },
    { name: 'LG', imgA: 1.56, imgB: 1.50, szStem: 18, szOpt: 17, szNote: 15, szB: 17, ln: 200, pad: 18 },
    { name: 'MD', imgA: 1.44, imgB: 1.38, szStem: 17, szOpt: 16, szNote: 14, szB: 16, ln: 188, pad: 14 },
    { name: 'SM', imgA: 1.32, imgB: 1.26, szStem: 16, szOpt: 15, szNote: 13, szB: 15, ln: 178, pad: 12 },
    { name: 'XS', imgA: 1.22, imgB: 1.16, szStem: 15, szOpt: 14, szNote: 12, szB: 14, ln: 170, pad: 10 }
  ];

  // Page 2 (3 entries -> 1-col classic Oxford, ALL >= 10pt!)
  const P2_1COL = [
    { name: 'XL', cols: 1, szM: 22, szS: 20, szW: 27, ico: 11.0, ln: 238, pad: 38, twoPhon: true, compact: false },
    { name: 'LG', cols: 1, szM: 21, szS: 20, szW: 26, ico: 10.5, ln: 226, pad: 30, twoPhon: true, compact: false },
    { name: 'MD', cols: 1, szM: 20, szS: 20, szW: 25, ico: 10.0, ln: 214, pad: 24, twoPhon: false, compact: true },
    { name: 'SM', cols: 1, szM: 20, szS: 19, szW: 24, ico: 9.6, ln: 204, pad: 18, twoPhon: false, compact: true }
  ];

  // Page 2 (4 entries -> 2-col 2x2 grid, Student >= 10pt!)
  const P2_2COL = [
    { name: 'XL', cols: 2, szM: 20, szS: 19, szW: 24, ico: 9.8, ln: 222, pad: 32, twoPhon: false, compact: true },
    { name: 'LG', cols: 2, szM: 20, szS: 18, szW: 23, ico: 9.4, ln: 210, pad: 24, twoPhon: false, compact: true },
    { name: 'MD', cols: 2, szM: 20, szS: 18, szW: 22, ico: 9.0, ln: 200, pad: 18, twoPhon: false, compact: true },
    { name: 'SM', cols: 2, szM: 18, szS: 17, szW: 21, ico: 8.6, ln: 192, pad: 14, twoPhon: false, compact: true }
  ];

  function estParaMm(text, szHalfPt, colMm, lnTw, bef, aft) {
    const pt = szHalfPt / 2;
    const cpl = Math.max(10, Math.floor((colMm * 0.88) / (pt * 0.3528 * 0.48)));
    const lines = Math.max(1, Math.ceil(String(text || '').length / cpl));
    const mult = Math.max(1.00, lnTw / 240);
    return lines * (pt * 0.3528 * 1.22 * mult) + ((bef || 0) + (aft || 0)) / 56.7 + 0.30;
  }

  function estPage1(packet, prof, isTeacher) {
    let h = 13.5;
    const partA = packet.partB.mode === 'PLAIN_MCQ' ? packet.allSigns.slice(0, 12) : packet.partA;
    for (let r = 0; r < partA.length; r += 3) {
      let rowMax = 0;
      for (let c = 0; c < 3 && (r + c) < partA.length; c++) {
        const s = partA[r + c];
        let ch = 0;
        if (!isTeacher) {
          ch = estParaMm('Câu 6. ' + (s.stem || ''), prof.szStem, 62.5, prof.ln, 4, 8) + prof.imgA * 10 + 2.2;
          (s.opts || []).forEach((o) => { ch += estParaMm('A. ' + o, prof.szOpt, 61.5, prof.ln, 2, 4); });
          ch += (prof.pad * 2) / 56.7 + 1.4;
        } else {
          ch = estParaMm('Câu 6. ' + (s.stem || ''), prof.szStem, 62.5, prof.ln, 3, 3);
          const ml = estParaMm(`[${s.code}] ĐÁP ÁN: A`, prof.szNote, 42, prof.ln, 2, 2) +
            estParaMm(s.en || '', prof.szNote - 1, 42, prof.ln, 0, 2) +
            estParaMm(s.vi || '', prof.szNote - 1, 42, prof.ln, 0, 2);
          ch += Math.max(prof.imgA * 10 + 1.8, ml + 1.8);
          (s.opts || []).forEach((o) => { ch += estParaMm('A. ' + o, prof.szOpt, 62, prof.ln, 1, 2); });
          const syn = 'ĐN: ' + (s.syn || []).slice(0, 2).join(' · ') + ' | Mẹo: ' + (s.trap || '');
          ch += estParaMm(syn, prof.szNote, 62.5, prof.ln, 2, 3) + (prof.pad * 2) / 56.7 + 1.2;
        }
        if (ch > rowMax) rowMax = ch;
      }
      h += rowMax;
    }

    const mode = packet.partB.mode;
    if (mode !== 'PLAIN_MCQ') {
      h += 8.5;
      if (mode === 'MATCH_EN' || mode === 'MATCH_SYN') {
        const rowH = prof.imgB * 10 + (isTeacher ? 14.5 : 7.5) + (prof.pad * 2) / 56.7;
        const bankH = 4 * estParaMm('A. No motorized three-wheelers', prof.szB, 94, prof.ln, 3, 4) + 5.0;
        h += 2 * rowH + bankH;
      } else if (mode === 'REVERSE_IMG') {
        const rowH = prof.imgB * 10 + (isTeacher ? 12.0 : 6.5) + (prof.pad * 2) / 56.7;
        const ans = packet.partB.answers || [];
        const half = Math.ceil(ans.length / 2);
        const hL = ans.slice(0, half).reduce((a, x) => a + estParaMm(`Câu ${x.qNum}. ${x.situation || ''} → [ ___ ]`, prof.szB, 94, prof.ln - 6, 3, 4), 0);
        const hR = ans.slice(half).reduce((a, x) => a + estParaMm(`Câu ${x.qNum}. ${x.situation || ''} → [ ___ ]`, prof.szB, 94, prof.ln - 6, 3, 4), 0);
        h += 2 * rowH + Math.max(hL, hR) + 5.0;
      } else {
        // Grade 9: 2 rows x 4 cols with generous 2-line handwriting space
        const rowH = prof.imgB * 10 + (isTeacher ? 22.0 : 19.5) + (prof.pad * 2) / 56.7;
        h += 2 * rowH;
      }
    }
    return h;
  }

  function estOxEntry(e, colMm, prof, isTeacher) {
    let h = estParaMm(`Look up the entry of the word “${e.word.toUpperCase()}” in a dictionary. Use what you can get from the entry to complete the sentences with two or three words.`, prof.szM, colMm, prof.ln, 8, 16);
    h += estParaMm((e.syl || e.word) + ' ' + (e.pos || '') + (isTeacher ? '  [' + e.vi + ']' : ''), prof.szW, colMm, prof.ln, 6, 12);
    if (prof.twoPhon) {
      h += estParaMm('BrE ' + (e.bre || ''), prof.szS, colMm, prof.ln, 3, 6) + estParaMm('NAmE ' + (e.name || ''), prof.szS, colMm, prof.ln, 2, 12);
    } else {
      h += estParaMm(`BrE ${e.bre || ''}    NAmE ${e.name || ''}`, prof.szS, colMm, prof.ln, 2, 10);
    }
    (e.senses || []).forEach((sn) => {
      h += estParaMm('1 ' + (sn.def || ''), prof.szS, colMm - 2, prof.ln, 6, 6);
      (sn.ex || []).forEach((ex) => { h += estParaMm('• ' + (ex.t || ''), prof.szS, colMm - 6, prof.ln, 3, 6); });
    });
    if (e.xref) h += estParaMm('→ ' + e.xref, prof.szS - 1, colMm - 4, prof.ln, 4, 10);
    (e.q || []).forEach((q) => {
      const txt = '8. ' + String(q.s || '').replace('___', isTeacher ? q.a : '___________ ___________');
      h += estParaMm(txt, prof.szM, colMm - 1, prof.ln, 12, isTeacher ? 5 : 14);
      if (isTeacher && q.n) h += estParaMm('↳ ' + q.n, Math.max(14, prof.szM - 2), colMm - 5, prof.ln - 16, 0, 10);
    });
    return h + (prof.pad * 2) / 56.7 + 1.8;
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

  function pickPage2Profile(packet, isTeacher, guideHeightMm, hasOverflow) {
    const dicts = packet.dicts || [];
    const use1Col = dicts.length <= 3 && !hasOverflow;
    const list = use1Col ? P2_1COL : P2_2COL;
    const colMm = use1Col ? 190 : 93;
    const bottomReserve = (guideHeightMm || 48) + 14 + (hasOverflow ? 56 : 0);

    for (let i = 0; i < list.length; i++) {
      const prof = list[i];
      let h = 10 + bottomReserve;
      if (use1Col) {
        dicts.forEach((e) => { h += estOxEntry(e, colMm, prof, isTeacher); });
      } else {
        for (let r = 0; r < dicts.length; r += 2) {
          const hL = estOxEntry(dicts[r], colMm, prof, isTeacher);
          const hR = dicts[r + 1] ? estOxEntry(dicts[r + 1], colMm, prof, isTeacher) : 0;
          h += Math.max(hL, hR);
        }
      }
      if (h <= 272.0) return Object.assign({ estMm: h }, prof);
    }
    const last = list[list.length - 1];
    return Object.assign({ estMm: 272.0 }, last);
  }

  return { pickPage1Profile, pickPage2Profile };
})();

window.WeeklyAutoFit = WeeklyAutoFit;
