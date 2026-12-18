/**
 * 09h_qcvn_modals.js - Hộp Công thức Đầu Nhóm, Bảng Công Thức Tổng, Cặp Dễ Nhầm & Lưu Kho Riêng
 */

const QcvnModals = (function () {
  function renderGroupFormulaBox(formulas, groupId) {
    if (!formulas || !formulas.groups || !formulas.groups[groupId]) return '';
    const f = formulas.groups[groupId];
    return `
      <div class="formula-box">
        <div class="formula-head">
          <span>&#x1F4CC; ${escHtml(f.title)}</span>
          <span class="chip" style="background:#1e293b;color:#93c5fd;border-color:#334155">Công thức chung đầu nhóm</span>
        </div>
        <div class="formula-body">
          <div><strong>Dấu hiệu nhận diện:</strong> ${escHtml(f.visual || '')}</div>
          <ul class="formula-list">
            ${(f.structures || []).map((s) => `<li><strong>${escHtml(s.split('(')[0].trim())}</strong>${s.includes('(') ? ' (' + escHtml(s.split('(').slice(1).join('(')) : ''}</li>`).join('')}
          </ul>
          ${f.trap_tip ? `<div class="formula-trap"><strong>Giải thích / Mẹo nhớ:</strong> ${escHtml(f.trap_tip)}</div>` : ''}
        </div>
      </div>`;
  }

  function openMasterFormulaModal(formulas) {
    if (!formulas || !formulas.master) {
      AppShell.toast('Đang tải dữ liệu công thức...', 'info');
      return;
    }
    const m = formulas.master;
    const body = `
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Hình dáng / Màu sắc</th><th>Ý nghĩa nhóm</th><th>Cấu trúc Tiếng Anh đặc trưng</th></tr></thead>
          <tbody>
            ${(m.rows || []).map((r) => `
              <tr>
                <td><strong>${escHtml(r.shape)}</strong></td>
                <td><strong>${escHtml(r.meaning)}</strong></td>
                <td>${escHtml(r.en_cue)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="kpi-sub" style="margin-top:8px">Chọn từng Nhóm bên ngoài (Cấm / Nguy hiểm / Hiệu lệnh / Chỉ dẫn / Biển phụ / Công cộng) để xem bảng công thức chi tiết đầu bài của riêng nhóm đó.</div>`;
    AppShell.openModal(m.title, body, '<button type="button" class="btn" data-act="close_modal">Đóng</button>');
  }

  function openCompareModal(manifest, getSignByCode, codeA, codeB) {
    const sa = getSignByCode(codeA);
    const sb = getSignByCode(codeB);
    const pairNote = ((manifest && manifest.confusion_pairs) || []).find(
      (p) => (p.a === codeA && p.b === codeB) || (p.a === codeB && p.b === codeA)
    );
    const renderOne = (s, code) => s ? `
      <div class="merge-side">
        <div class="qcvn-svg-wrap">${QcvnSvg.renderSvg(s)}</div>
        <div style="flex:1">
          <span class="chip chip-blue">${escHtml(s.code)}</span>
          <div class="qcvn-en" style="margin-top:4px">${escHtml(s.en)}</div>
          <div class="qcvn-vi">${escHtml(s.vi)}</div>
          <div class="kpi-sub" style="margin-top:4px">${escHtml(s.trap || '')}</div>
        </div>
      </div>` : `<div class="merge-side"><div class="kpi-sub">Chưa tải biển ${escHtml(code)}.</div></div>`;

    const body = `
      ${pairNote ? `<div class="panel" style="background:#fef3c7;border-color:#f59e0b;margin-bottom:10px"><strong>Điểm khác biệt cốt lõi:</strong> ${escHtml(pairNote.note)}</div>` : ''}
      <div class="merge-pair">${renderOne(sa, codeA)}${renderOne(sb, codeB)}</div>`;
    AppShell.openModal(`So Sánh Cặp Biển Dễ Nhầm: ${codeA} vs ${codeB}`, body, '<button type="button" class="btn" data-act="close_modal">Đóng</button>');
  }

  function openAllConfusionModal(manifest, getSignByCode) {
    const pairs = (manifest && manifest.confusion_pairs) || [];
    const body = pairs.map((p) => {
      const sa = getSignByCode(p.a);
      const sb = getSignByCode(p.b);
      return `
        <div class="merge-pair">
          <div style="grid-column:1/-1;font-size:12.5px"><strong>${escHtml(p.a)} vs ${escHtml(p.b)}:</strong> ${escHtml(p.note)}</div>
          <div class="merge-side">
            <div class="qcvn-svg-wrap" style="width:68px;min-width:68px;height:68px">${sa ? QcvnSvg.renderSvg(sa) : ''}</div>
            <div><strong>${escHtml(p.a)}</strong><div class="qcvn-en">${escHtml(sa ? sa.en : '')}</div><div class="qcvn-vi">${escHtml(sa ? sa.vi : '')}</div></div>
          </div>
          <div class="merge-side">
            <div class="qcvn-svg-wrap" style="width:68px;min-width:68px;height:68px">${sb ? QcvnSvg.renderSvg(sb) : ''}</div>
            <div><strong>${escHtml(p.b)}</strong><div class="qcvn-en">${escHtml(sb ? sb.en : '')}</div><div class="qcvn-vi">${escHtml(sb ? sb.vi : '')}</div></div>
          </div>
        </div>`;
    }).join('');
    AppShell.openModal(`Các Cặp Biển Báo Học Sinh THCS Cực Dễ Nhầm (${pairs.length} cặp)`, body, '<button type="button" class="btn" data-act="close_modal">Đóng</button>');
  }

  async function cloneToPersonalBank(s) {
    if (!s) return;
    AppShell.toast(`Đang lưu ${s.code} vào Kho riêng...`, 'info');
    const png = await QcvnSvg.renderSignToPng(s, 320);
    const driveId = await ApiSync.uploadSignImage(png.dataUrl, `qcvn_${s.code.replace(/[^a-zA-Z0-9]/g, '_')}.png`);
    const ts = nowGmt7();
    const aId = uid('SA');
    const assetObj = {
      Asset_ID: aId, Asset_Type: 'IMAGE_SIGN', Category: s.group === 'PUB' ? 'Public' : 'Traffic',
      Drive_Image_ID: driveId, Notice_Title: '', Notice_Body: '',
      Core_Meaning: `${s.en} (${s.vi})`, Image_PHash: '', Is_Vault_Std: '1',
      Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ qcvn_code: s.code, vi: s.vi, syn: s.syn || [] })
    };
    const qObj = {
      Q_ID: uid('SQ'), Asset_ID: aId, Level_Tier: String(s.level || 2),
      Stem: s.stem, Opt_A: s.opts[0], Opt_B: s.opts[1], Opt_C: s.opts[2], Opt_D: s.opts[3],
      Answer: s.ans, Key_Trap: `${s.code}: ${s.vi} — Đồng nghĩa: ${(s.syn || []).join(', ')}`,
      Verify_State: 'VERIFIED', Printed_Tags: '', Source_Ref: 'QCVN_41_2024_' + s.code,
      Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ qcvn_code: s.code })
    };
    await ApiSync.upsertAndCache('SIGN_ASSETS', [assetObj]);
    await ApiSync.upsertAndCache('SIGN_QUESTIONS', [qObj]);
    await AppShell.refreshFromStore();
    AppShell.toast(`Đã lưu ${s.code} vào Kho riêng!`, 'ok');
  }

  return { renderGroupFormulaBox, openMasterFormulaModal, openCompareModal, openAllConfusionModal, cloneToPersonalBank };
})();

window.QcvnModals = QcvnModals;
