/**
 * 09i_qcvn_history.js - Lịch Sử Đã In Cục Bộ Theo Lớp (0 cần GAS) & Mã Định Danh Học Sinh (Seat Stamp)
 */

const QcvnHistory = (function () {
  const HIST_KEY = 'ees_qcvn_print_hist_v1';
  const MAX_STAMPS = 40;
  const stampState = { mode: 'NONE', autoPrefix: 'HS-', autoCount: 10, customRaw: '' };

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (err) {
      ObsLogger.logError('HIST_LOAD', err);
      return {};
    }
  }

  function saveHistory(obj) { localStorage.setItem(HIST_KEY, JSON.stringify(obj || {})); }
  function getClassNames() { return Object.keys(loadHistory()).sort(); }

  function getPrintedSet(className) {
    if (!className || className === 'NONE') return new Set();
    const rec = loadHistory()[className];
    return new Set(rec && Array.isArray(rec.codes) ? rec.codes : []);
  }

  function recordPrinted(className, codes) {
    const cls = String(className || '').trim();
    if (!cls || !Array.isArray(codes) || !codes.length) return 0;
    const h = loadHistory();
    const prev = h[cls] && Array.isArray(h[cls].codes) ? h[cls].codes : [];
    const merged = Array.from(new Set(prev.concat(codes)));
    h[cls] = { codes: merged, updatedAt: nowGmt7(), exports: ((h[cls] && h[cls].exports) || 0) + 1 };
    saveHistory(h);
    ObsLogger.logActivity('PRINT_HIST', `Ghi lịch sử đã in lớp ${cls}: +${codes.length} biển (tổng ${merged.length}).`);
    return merged.length;
  }

  function clearClass(className) { const h = loadHistory(); delete h[className]; saveHistory(h); }
  function clearAll() { saveHistory({}); }

  function getActiveStamps() {
    if (stampState.mode === 'NONE') return [];
    if (stampState.mode === 'AUTO') {
      const n = Math.max(1, Math.min(MAX_STAMPS, Number(stampState.autoCount) || 1));
      const pfx = String(stampState.autoPrefix || 'HS-').trim();
      const out = [];
      for (let i = 1; i <= n; i++) out.push(pfx + String(i).padStart(2, '0'));
      return out;
    }
    return String(stampState.customRaw || '').split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean).slice(0, MAX_STAMPS);
  }

  function openSeatStampModal() {
    const cur = getActiveStamps();
    const body = `
      <div class="kpi-sub" style="margin-bottom:8px">
        Đóng dấu mã định danh cá nhân vào góc mỗi bản in (tối đa ${MAX_STAMPS} học sinh/lượt) để học sinh có trách nhiệm giữ tài liệu, chống mang ra ngoài photocopy.
      </div>
      <div class="form-grid">
        <div class="field"><label>Chế độ định danh học sinh khi xuất Đề (.DOCX)</label>
          <select class="select" id="seat-mode-sel" data-chg="seat_mode_toggle">
            <option value="NONE" ${stampState.mode === 'NONE' ? 'selected' : ''}>Tắt (Xuất theo Mã đề thường)</option>
            <option value="AUTO" ${stampState.mode === 'AUTO' ? 'selected' : ''}>Tự động sinh mã HS-01 đến HS-N</option>
            <option value="CUSTOM" ${stampState.mode === 'CUSTOM' ? 'selected' : ''}>Dán danh sách tên / mã học sinh của lớp</option>
          </select>
        </div>
        <div id="seat-auto-box" class="form-grid cols-2 ${stampState.mode === 'AUTO' ? '' : 'hidden'}">
          <div class="field"><label>Tiền tố mã (VD: 9A-HS)</label><input class="input" id="seat-auto-pfx" value="${escHtml(stampState.autoPrefix)}" /></div>
          <div class="field"><label>Số lượng học sinh (1–${MAX_STAMPS})</label><input class="input" type="number" min="1" max="${MAX_STAMPS}" id="seat-auto-cnt" value="${stampState.autoCount}" /></div>
        </div>
        <div id="seat-custom-box" class="field ${stampState.mode === 'CUSTOM' ? '' : 'hidden'}">
          <label>Danh sách học sinh (mỗi dòng 1 em hoặc cách nhau dấu phẩy, VD: 01-Minh, 02-Lan)</label>
          <textarea class="textarea" id="seat-custom-ta" placeholder="01-Nguyễn Minh&#10;02-Trần Lan&#10;03-Lê Huy">${escHtml(stampState.customRaw)}</textarea>
        </div>
        <div class="kpi-sub">Hiện đang chọn: <strong>${cur.length}</strong> mã định danh ${cur.length ? '(' + escHtml(cur.slice(0, 5).join(', ')) + (cur.length > 5 ? '...' : '') + ')' : '(Đang tắt)'}.</div>
      </div>`;
    const foot = `
      <button type="button" class="btn" data-act="close_modal">Hủy</button>
      <button type="button" class="btn btn-primary" data-act="seat_save_cfg">Áp dụng Định danh</button>`;
    AppShell.openModal('Mã Định Danh Học Sinh Chống Rò Rỉ', body, foot);
  }

  function openHistoryModal() {
    const h = loadHistory();
    const classes = Object.keys(h).sort();
    const body = classes.length ? `
      <div class="kpi-sub" style="margin-bottom:8px">Lịch sử lưu cục bộ ngay trên trình duyệt (không cần Google Sheets). Chọn lớp ở ô lọc để ẩn các biển lớp đó đã từng in.</div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Lớp / Đợt</th><th>Số biển đã in</th><th>Lần in cuối</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${classes.map((c) => `
              <tr>
                <td><strong>${escHtml(c)}</strong></td>
                <td>${(h[c].codes || []).length} biển (${h[c].exports || 1} đợt)</td>
                <td>${escHtml(h[c].updatedAt || '')}</td>
                <td><button type="button" class="btn btn-sm btn-err" data-act="qhist_del_class" data-cls="${escHtml(c)}">Xóa lớp</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="toolbar" style="margin-top:10px;margin-bottom:0">
        <button type="button" class="btn btn-sm btn-err" data-act="qhist_clear_all">Xóa toàn bộ lịch sử in</button>
      </div>
    ` : '<div class="chip chip-ok">Chưa có lịch sử in nào. Nhập tên Lớp (VD: 9A1) trước khi bấm Xuất Đề Học Sinh để tự động lưu vết.</div>';
    AppShell.openModal('Quản Lý Lịch Sử Đã In Theo Lớp', body, '<button type="button" class="btn" data-act="close_modal">Đóng</button>');
  }

  function renderProtectionRowHtml(st, cfg) {
    const stamps = getActiveStamps();
    const classes = getClassNames();
    return `
      <div class="toolbar" style="margin:6px 0 0;gap:6px;padding-top:6px;border-top:1px dashed #7dd3fc">
        <input class="input" style="width:125px;padding:5px 7px;font-size:12px" placeholder="Tên lớp (VD: 9A1)" value="${escHtml(st.classTag)}" data-in="qcvn_class_tag" />
        <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.autoRecPrint ? 'checked' : ''} data-chg="qcvn_auto_rec" /> Tự lưu lịch sử in</label>
        <select class="select" data-chg="qcvn_excl_class" title="Chọn lớp để ẩn các biển đã từng in cho lớp đó">
          <option value="NONE" ${st.excludeClass === 'NONE' ? 'selected' : ''}>Hiện tất cả (không ẩn biển đã in)</option>
          ${classes.map((c) => `<option value="${escHtml(c)}" ${st.excludeClass === c ? 'selected' : ''}>Ẩn biển đã in lớp ${escHtml(c)} (${getPrintedSet(c).size})</option>`).join('')}
        </select>
        <label class="chip" style="cursor:pointer" title="Chèn chữ chéo nhạt tên thương hiệu vào nền tài liệu"><input type="checkbox" ${cfg.watermarkOn ? 'checked' : ''} data-chg="qcvn_exp_wm" /> Watermark nhạt</label>
        <button type="button" class="btn btn-sm ${stamps.length ? 'btn-primary' : ''}" data-act="seat_open_modal">Định danh HS (${stamps.length})</button>
        <button type="button" class="btn btn-sm" data-act="qhist_open_modal">Lịch sử in (${classes.length})</button>
      </div>`;
  }

  AppShell.registerHandlers({
    chg: {
      seat_mode_toggle: (el) => {
        const m = el.value;
        const ab = document.getElementById('seat-auto-box');
        const cb = document.getElementById('seat-custom-box');
        if (ab) ab.classList.toggle('hidden', m !== 'AUTO');
        if (cb) cb.classList.toggle('hidden', m !== 'CUSTOM');
      }
    },
    act: {
      seat_open_modal: () => openSeatStampModal(),
      seat_save_cfg: () => {
        const ms = document.getElementById('seat-mode-sel');
        const ap = document.getElementById('seat-auto-pfx');
        const ac = document.getElementById('seat-auto-cnt');
        const ct = document.getElementById('seat-custom-ta');
        stampState.mode = ms ? ms.value : 'NONE';
        if (ap) stampState.autoPrefix = ap.value.trim() || 'HS-';
        if (ac) stampState.autoCount = Math.max(1, Math.min(MAX_STAMPS, Number(ac.value) || 10));
        if (ct) stampState.customRaw = ct.value;
        const cnt = getActiveStamps().length;
        AppShell.closeModal();
        AppShell.renderCurrentRoute();
        AppShell.toast(cnt ? `Đã bật Định danh cho ${cnt} học sinh!` : 'Đã tắt chế độ Định danh học sinh.', 'ok');
      },
      qhist_open_modal: () => openHistoryModal(),
      qhist_del_class: (el) => {
        const cls = el.getAttribute('data-cls');
        clearClass(cls);
        AppShell.renderCurrentRoute();
        openHistoryModal();
        AppShell.toast('Đã xóa lịch sử in lớp ' + cls, 'info');
      },
      qhist_clear_all: async () => {
        const ok = await AppShell.confirmDialog('Xóa lịch sử in cục bộ', 'Xóa toàn bộ lịch sử đã in của tất cả các lớp trên máy này?');
        if (!ok) return;
        clearAll();
        AppShell.closeModal();
        AppShell.renderCurrentRoute();
        AppShell.toast('Đã xóa sạch lịch sử in cục bộ.', 'ok');
      }
    }
  });

  return {
    loadHistory, saveHistory, getClassNames, getPrintedSet,
    recordPrinted, clearClass, clearAll, getActiveStamps,
    renderProtectionRowHtml, openHistoryModal, openSeatStampModal
  };
})();

window.QcvnHistory = QcvnHistory;
