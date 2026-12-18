/**
 * 09i_qcvn_history.js - Zero-GAS Local Print History per Class & Personalized Student Seat Stamps (v3.3)
 * Prevents re-printing old signs to the same class & embeds discreet student IDs (HS-01..HS-30) against leaks.
 */

const QcvnHistory = (function () {
  const HIST_KEY = 'ees_qcvn_print_hist_v1';
  const MAX_STAMPS = 40;
  const stampState = {
    mode: 'NONE', // NONE | AUTO | CUSTOM
    autoPrefix: 'HS-',
    autoCount: 10,
    customRaw: ''
  };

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

  function saveHistory(obj) {
    localStorage.setItem(HIST_KEY, JSON.stringify(obj || {}));
  }

  function getClassNames() {
    return Object.keys(loadHistory()).sort();
  }

  function getPrintedSet(className) {
    if (!className || className === 'NONE') return new Set();
    const h = loadHistory();
    const rec = h[className];
    return new Set(rec && Array.isArray(rec.codes) ? rec.codes : []);
  }

  function recordPrinted(className, codes) {
    const cls = String(className || '').trim();
    if (!cls || !Array.isArray(codes) || !codes.length) return 0;
    const h = loadHistory();
    const prev = h[cls] && Array.isArray(h[cls].codes) ? h[cls].codes : [];
    const merged = Array.from(new Set(prev.concat(codes)));
    h[cls] = {
      codes: merged,
      updatedAt: nowGmt7(),
      exports: ((h[cls] && h[cls].exports) || 0) + 1
    };
    saveHistory(h);
    ObsLogger.logActivity('PRINT_HIST', `Ghi lich su da in lop ${cls}: +${codes.length} bien (tong ${merged.length}).`);
    return merged.length;
  }

  function clearClass(className) {
    const h = loadHistory();
    delete h[className];
    saveHistory(h);
  }

  function clearAll() {
    saveHistory({});
  }

  function getActiveStamps() {
    if (stampState.mode === 'NONE') return [];
    if (stampState.mode === 'AUTO') {
      const n = Math.max(1, Math.min(MAX_STAMPS, Number(stampState.autoCount) || 1));
      const pfx = String(stampState.autoPrefix || 'HS-').trim();
      const out = [];
      for (let i = 1; i <= n; i++) out.push(pfx + String(i).padStart(2, '0'));
      return out;
    }
    return String(stampState.customRaw || '')
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, MAX_STAMPS);
  }

  function openSeatStampModal() {
    const cur = getActiveStamps();
    const body = `
      <div class="kpi-sub" style="margin-bottom:8px">
        Dong dau ma dinh danh ca nhan vao goc moi ban in (toi da ${MAX_STAMPS} hoc sinh/luot) de hoc sinh co trach nhiem bao quan tai lieu, chong mang ra ngoai photo.
      </div>
      <div class="form-grid">
        <div class="field"><label>Che do dinh danh hoc sinh khi xuat De (.DOCX)</label>
          <select class="select" id="seat-mode-sel" data-chg="seat_mode_toggle">
            <option value="NONE" ${stampState.mode === 'NONE' ? 'selected' : ''}>Tat (Xuat theo Ma de thuong)</option>
            <option value="AUTO" ${stampState.mode === 'AUTO' ? 'selected' : ''}>Tu dong sinh ma HS-01 den HS-N</option>
            <option value="CUSTOM" ${stampState.mode === 'CUSTOM' ? 'selected' : ''}>Dan danh sach ten / ma hoc sinh cua lop</option>
          </select>
        </div>
        <div id="seat-auto-box" class="form-grid cols-2 ${stampState.mode === 'AUTO' ? '' : 'hidden'}">
          <div class="field"><label>Tien to ma (VD: 9A-HS)</label><input class="input" id="seat-auto-pfx" value="${escHtml(stampState.autoPrefix)}" /></div>
          <div class="field"><label>So luong hoc sinh (1-${MAX_STAMPS})</label><input class="input" type="number" min="1" max="${MAX_STAMPS}" id="seat-auto-cnt" value="${stampState.autoCount}" /></div>
        </div>
        <div id="seat-custom-box" class="field ${stampState.mode === 'CUSTOM' ? '' : 'hidden'}">
          <label>Danh sach hoc sinh (moi dong 1 em hoac cach nhau dau phay, VD: 01-Minh, 02-Lan, 03-Huy)</label>
          <textarea class="textarea" id="seat-custom-ta" placeholder="01-Nguyen Minh&#10;02-Tran Lan&#10;03-Le Huy">${escHtml(stampState.customRaw)}</textarea>
        </div>
        <div class="kpi-sub">Hien tai dang chon: <strong>${cur.length}</strong> ma dinh danh ${cur.length ? '(' + escHtml(cur.slice(0, 5).join(', ')) + (cur.length > 5 ? '...' : '') + ')' : '(Tat)'}.</div>
      </div>`;
    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="seat_save_cfg">Ap dung Dinh danh</button>`;
    AppShell.openModal('Ma Dinh Danh Hoc Sinh Chong Ro Ri (Seat Stamp)', body, foot);
  }

  function openHistoryModal() {
    const h = loadHistory();
    const classes = Object.keys(h).sort();
    const body = classes.length ? `
      <div class="kpi-sub" style="margin-bottom:8px">Lich su duoc luu cuc bo ngay tren trinh duyet (0 can Google Sheets). Khi loc "Bo bien da in", App se tu an cac bien lop do da hoc/thi.</div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Lop / Dot</th><th>So bien da in</th><th>Lan in cuoi</th><th>Thao tac</th></tr></thead>
          <tbody>
            ${classes.map((c) => `
              <tr>
                <td><strong>${escHtml(c)}</strong></td>
                <td>${(h[c].codes || []).length} bien (${h[c].exports || 1} dot)</td>
                <td>${escHtml(h[c].updatedAt || '')}</td>
                <td><button type="button" class="btn btn-sm btn-err" data-act="qhist_del_class" data-cls="${escHtml(c)}">Xoa lop</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="toolbar" style="margin-top:10px;margin-bottom:0">
        <button type="button" class="btn btn-sm btn-err" data-act="qhist_clear_all">Xoa toan bo lich su in</button>
      </div>
    ` : '<div class="chip chip-ok">Chua co lich su in cuc bo nao. Hay nhap ten Lop (VD: 9A) truoc khi bam Xuat .DOCX de tu dong luu vet.</div>';
    AppShell.openModal('Quan Ly Lich Su Da In Cuc Bo Theo Lop (0 Can GAS)', body, '<button type="button" class="btn" data-act="close_modal">Dong</button>');
  }

  function renderProtectionRowHtml(st, cfg) {
    const stamps = getActiveStamps();
    const classes = getClassNames();
    return `
      <div class="toolbar" style="margin:6px 0 0;gap:6px;padding-top:6px;border-top:1px dashed #7dd3fc">
        <input class="input" style="width:125px;padding:5px 7px;font-size:12px" placeholder="Ten lop (VD: 9A)" value="${escHtml(st.classTag)}" data-in="qcvn_class_tag" />
        <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.autoRecPrint ? 'checked' : ''} data-chg="qcvn_auto_rec" /> Tu luu lich su in</label>
        <select class="select" data-chg="qcvn_excl_class" title="Loc bo cac bien da tung in cho lop nay">
          <option value="NONE" ${st.excludeClass === 'NONE' ? 'selected' : ''}>Khong loc lich su in</option>
          ${classes.map((c) => `<option value="${escHtml(c)}" ${st.excludeClass === c ? 'selected' : ''}>Bo bien da in lop ${escHtml(c)} (${getPrintedSet(c).size})</option>`).join('')}
        </select>
        <label class="chip" style="cursor:pointer" title="Chen chu cheo nhat #E2E8F0 ten thuong hieu vao nen tai lieu"><input type="checkbox" ${cfg.watermarkOn ? 'checked' : ''} data-chg="qcvn_exp_wm" /> Watermark nhat</label>
        <button type="button" class="btn btn-sm ${stamps.length ? 'btn-primary' : ''}" data-act="seat_open_modal">Dinh danh HS (${stamps.length})</button>
        <button type="button" class="btn btn-sm" data-act="qhist_open_modal">Lich su in (${classes.length})</button>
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
        AppShell.toast(cnt ? `Da bat Dinh danh cho ${cnt} hoc sinh!` : 'Da tat che do Dinh danh hoc sinh.', 'ok');
      },
      qhist_open_modal: () => openHistoryModal(),
      qhist_del_class: (el) => {
        const cls = el.getAttribute('data-cls');
        clearClass(cls);
        AppShell.renderCurrentRoute();
        openHistoryModal();
        AppShell.toast('Da xoa lich su in lop ' + cls, 'info');
      },
      qhist_clear_all: async () => {
        const ok = await AppShell.confirmDialog('Xoa lich su in cuc bo', 'Xoa toan bo lich su da in cua tat ca cac lop tren may nay?');
        if (!ok) return;
        clearAll();
        AppShell.closeModal();
        AppShell.renderCurrentRoute();
        AppShell.toast('Da xoa sach lich su in cuc bo.', 'ok');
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
