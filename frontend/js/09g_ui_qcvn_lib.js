/**
 * 09g_ui_qcvn_lib.js - Thư viện 485 Biển báo Việt Nam (QCVN 41:2024 + Công cộng) v4.0
 * - 100% Tiếng Việt có dấu · 100% In Màu chuẩn QCVN · Đáp án đúng IN ĐẬM MÀU ĐỎ (#dc2626)
 * - Không bao giờ đơ nút Xuất: nếu chưa tick chọn riêng, tự động xuất toàn bộ danh sách đang lọc!
 * - 3 Đầu ra 1-Click: Đề Học Sinh (3 cột A4), Bản Giáo Viên (y hệt bố cục + Chú thích FULL), Ảnh Giải Zalo (PNG HD).
 */

const UiQcvnLib = (function () {
  const PAGE_SZ = 20;
  const st = {
    manifest: null, formulas: null, cacheByGroup: {},
    loading: false, loadError: '',
    group: 'ALL', sub: 'ALL', freq: 'ALL', level: 'ALL', q: '', page: 1,
    excludeClass: 'NONE', classTag: '', autoRecPrint: true,
    classroomMode: false, selectedCodes: new Set(),
    expLayout: '3P', expCodes: 1, expAnsMode: 'NONE',
    expFormula: true, expGuidedBlank: false, exporting: false, exportMsg: ''
  };

  async function ensureLoaded() {
    if (st.loading) return;
    if (!st.manifest) {
      st.loading = true;
      st.loadError = '';
      try {
        const [rM, rF] = await Promise.all([
          fetch('./data/qcvn_manifest.json?v=' + APP_CONFIG.VERSION),
          fetch('./data/qcvn_formulas.json?v=' + APP_CONFIG.VERSION)
        ]);
        if (!rM.ok) throw new Error('Lỗi HTTP ' + rM.status + ' khi tải danh mục biển báo');
        st.manifest = await rM.json();
        if (rF.ok) st.formulas = await rF.json();
      } catch (err) {
        st.loadError = err.message || String(err);
        ObsLogger.logError('QCVN_MANIFEST', err);
        st.loading = false;
        AppShell.renderCurrentRoute();
        return;
      }
    }

    const readyGroups = (st.manifest.groups || []).filter((g) => g.ready && !st.cacheByGroup[g.id]);
    const targets = st.group === 'ALL' ? readyGroups : readyGroups.filter((g) => g.id === st.group);
    if (targets.length) {
      st.loading = true;
      try {
        for (let i = 0; i < targets.length; i++) {
          const g = targets[i];
          const fileList = Array.isArray(g.files) && g.files.length ? g.files : [g.file];
          const combined = [];
          for (let f = 0; f < fileList.length; f++) {
            const r = await fetch('./' + fileList[f] + '?v=' + APP_CONFIG.VERSION);
            if (!r.ok) throw new Error('Lỗi HTTP ' + r.status + ' khi tải ' + fileList[f]);
            const arr = await r.json();
            if (Array.isArray(arr)) combined.push(...arr);
          }
          st.cacheByGroup[g.id] = combined;
        }
      } catch (err) {
        st.loadError = err.message || String(err);
        ObsLogger.logError('QCVN_LOAD_GROUP', err);
      } finally {
        st.loading = false;
        AppShell.renderCurrentRoute();
      }
      return;
    }
    st.loading = false;
  }

  function getAllLoadedSigns() {
    const out = [];
    if (!st.manifest) return out;
    (st.manifest.groups || []).forEach((g) => {
      if (st.cacheByGroup[g.id]) out.push(...st.cacheByGroup[g.id]);
    });
    return out;
  }

  function getSignByCode(code) {
    return getAllLoadedSigns().find((s) => s.code === code) || null;
  }

  function getFiltered() {
    const term = st.q.trim().toLowerCase();
    const exclSet = window.QcvnHistory ? QcvnHistory.getPrintedSet(st.excludeClass) : new Set();
    return getAllLoadedSigns().filter((s) => {
      if (st.group !== 'ALL' && s.group !== st.group) return false;
      if (st.sub !== 'ALL' && s.sub !== st.sub) return false;
      if (st.freq !== 'ALL' && String(s.freq) !== st.freq) return false;
      if (st.level !== 'ALL' && String(s.level) !== st.level) return false;
      if (exclSet.size && exclSet.has(s.code)) return false;
      if (term) {
        const hay = [s.code, s.vi, s.en, (s.syn || []).join(' '), s.trap, (s.opts || []).join(' ')].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function getEffectiveExportSigns() {
    const checked = getAllLoadedSigns().filter((s) => st.selectedCodes.has(s.code));
    if (checked.length) return { list: checked, autoPicked: false };
    const filtered = getFiltered();
    return { list: filtered, autoPicked: true };
  }

  function starsText(freq) {
    return freq === 3 ? '★★★ Rất hay thi' : (freq === 2 ? '★★ Hay gặp' : '★ Mở rộng');
  }

  function renderHtml() {
    if (!st.manifest && !st.loadError) {
      ensureLoaded();
      return '<div class="panel">Đang tải thư viện 485 biển báo chuẩn QCVN 41:2024 &amp; Công cộng...</div>';
    }
    if (st.loadError) {
      return `<div class="panel" style="border-color:var(--err)"><strong>Lỗi tải dữ liệu biển báo:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="qcvn_retry_load">Thử lại</button></div>`;
    }

    const cfg = loadLocalCfg();
    const groups = st.manifest.groups || [];
    const activeGroupObj = groups.find((g) => g.id === st.group);
    if (st.group !== 'ALL' && activeGroupObj && activeGroupObj.ready && !st.cacheByGroup[st.group]) {
      ensureLoaded();
      return `<div class="panel">Đang tải ${escHtml(activeGroupObj.name_vi)}...</div>`;
    }

    const allLoaded = getAllLoadedSigns();
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SZ));
    if (st.page > totalPages) st.page = totalPages;
    const slice = list.slice((st.page - 1) * PAGE_SZ, st.page * PAGE_SZ);
    const selCount = st.selectedCodes.size;
    const exportCount = selCount > 0 ? selCount : list.length;
    const subs = activeGroupObj ? (activeGroupObj.subs || []) : [];

    return `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Thư Viện Biển Báo Việt Nam (${escHtml(st.manifest.standard)} &middot; ${allLoaded.length} biển)</h3>
            <div class="kpi-sub">100% In Màu chuẩn QCVN · Đủ Hình Vector + TIẾNG ANH IN ĐẬM + TIẾNG VIỆT + Từ đồng nghĩa + 4 Đáp án (Đáp án đúng in ĐỎ)</div>
          </div>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm btn-primary" data-act="qcvn_open_master_formula">&#x1F4D8; Bảng Công Thức Tổng</button>
            <button type="button" class="btn btn-sm ${st.classroomMode ? 'btn-primary' : ''}" data-act="qcvn_toggle_class">${st.classroomMode ? 'Đang Ẩn Đáp Án' : 'Chiếu lớp (Ẩn ĐA)'}</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_open_confuse_all">Cặp Dễ Nhầm (${(st.manifest.confusion_pairs || []).length})</button>
          </div>
        </div>

        <div class="qcvn-group-bar">
          <button type="button" class="qcvn-gpill ${st.group === 'ALL' ? 'active' : ''}" data-act="qcvn_set_group" data-val="ALL">Tất cả (${allLoaded.length})</button>
          ${groups.map((g) => {
            const cnt = st.cacheByGroup[g.id] ? st.cacheByGroup[g.id].length : 0;
            return `<button type="button" class="qcvn-gpill ${st.group === g.id ? 'active' : ''}" style="--gp-col:${escHtml(g.color)}" data-act="qcvn_set_group" data-val="${escHtml(g.id)}">${escHtml(g.name_vi)} (${cnt})</button>`;
          }).join('')}
        </div>

        ${st.group !== 'ALL' ? QcvnModals.renderGroupFormulaBox(st.formulas, st.group) : ''}

        <div class="toolbar" style="margin-top:8px">
          <input class="input input-grow" placeholder="Tìm mã biển (P.136, I.408a, PUB.063...), tiếng Việt, tiếng Anh hoặc từ đồng nghĩa..." value="${escHtml(st.q)}" data-in="qcvn_search" />
          ${subs.length ? `<select class="select" data-chg="qcvn_flt_sub">
            <option value="ALL" ${st.sub === 'ALL' ? 'selected' : ''}>Mọi phân nhóm con</option>
            ${subs.map((sb) => `<option value="${escHtml(sb.id)}" ${st.sub === sb.id ? 'selected' : ''}>${escHtml(sb.label)}</option>`).join('')}
          </select>` : ''}
          <select class="select" data-chg="qcvn_flt_freq">
            <option value="ALL" ${st.freq === 'ALL' ? 'selected' : ''}>Mọi tần suất</option>
            <option value="3" ${st.freq === '3' ? 'selected' : ''}>★★★ Rất hay thi</option>
            <option value="2" ${st.freq === '2' ? 'selected' : ''}>★★ Hay gặp</option>
            <option value="1" ${st.freq === '1' ? 'selected' : ''}>★ Mở rộng</option>
          </select>
          <select class="select" data-chg="qcvn_flt_lvl">
            <option value="ALL" ${st.level === 'ALL' ? 'selected' : ''}>Mọi cấp độ</option>
            <option value="1" ${st.level === '1' ? 'selected' : ''}>Mức 1 (Lớp 6–7)</option>
            <option value="2" ${st.level === '2' ? 'selected' : ''}>Mức 2 (Lớp 7–8)</option>
            <option value="3" ${st.level === '3' ? 'selected' : ''}>Mức 3 (Lớp 8–9)</option>
          </select>
        </div>

        <div class="qcvn-export-bar">
          <div class="toolbar" style="margin:0;gap:6px">
            <span class="chip chip-blue">
              ${selCount > 0 ? `Đã tick chọn: <strong>${selCount}</strong> biển` : `Sẵn sàng xuất: <strong>${list.length}</strong> biển đang hiển thị`}
            </span>
            <button type="button" class="btn btn-sm" data-act="qcvn_pick_filtered">Chọn tất cả đang hiện (${list.length})</button>
            ${selCount ? `<button type="button" class="btn btn-sm" data-act="qcvn_pick_clear">Bỏ chọn hết</button>` : ''}
            <button type="button" class="btn btn-sm" data-act="qcvn_export_cheatsheet" ${st.exporting ? 'disabled' : ''}>&#x1F525; Tóm Tắt 36 Biển (1 Tờ A4 Màu)</button>
          </div>
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <input class="input" style="flex:1 1 200px;padding:5px 8px;font-size:12.5px" placeholder="Thương hiệu chống photo (VD: Lớp Tiếng Anh Thầy Tiến - 09xx...)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <select class="select" data-chg="qcvn_exp_layout" title="Chọn bố cục cột khi xuất Đề HS & Bản GV">
              <option value="3P" ${st.expLayout === '3P' ? 'selected' : ''}>3 Cột A4 Dọc (4–5 biển/cột · Mặc định)</option>
              <option value="3L" ${st.expLayout === '3L' ? 'selected' : ''}>3 Cột A4 Ngang (Chữ to, rộng)</option>
              <option value="2P" ${st.expLayout === '2P' ? 'selected' : ''}>2 Cột A4 Dọc</option>
            </select>
            <select class="select" data-chg="qcvn_exp_codes">
              ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${st.expCodes === n ? 'selected' : ''}>${n === 1 ? '1 Mã đề' : `Trộn ${n} Mã đề`}</option>`).join('')}
            </select>
            <select class="select" data-chg="qcvn_exp_ansmode">
              <option value="NONE" ${st.expAnsMode === 'NONE' ? 'selected' : ''}>Tờ HS: Không in đáp án (Chống lộ)</option>
              <option value="UPSIDE_DOWN" ${st.expAnsMode === 'UPSIDE_DOWN' ? 'selected' : ''}>Tờ HS: Đáp án chữ ngược 180° cuối trang</option>
            </select>
          </div>
          ${window.QcvnHistory ? QcvnHistory.renderProtectionRowHtml(st, cfg) : ''}
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.expFormula ? 'checked' : ''} data-chg="qcvn_exp_formula" /> Kèm Hộp Công thức đầu bài</label>
            <label class="chip chip-warn" style="cursor:pointer"><input type="checkbox" ${st.expGuidedBlank ? 'checked' : ''} data-chg="qcvn_exp_blank" /> Khuyết từ khóa (Sổ tay)</label>
            <button type="button" class="btn btn-primary btn-sm" data-act="qcvn_export_student" ${st.exporting ? 'disabled' : ''}>&#x2B07; Xuất Đề Học Sinh (${exportCount})</button>
            <button type="button" class="btn btn-err btn-sm" data-act="qcvn_export_teacher" ${st.exporting ? 'disabled' : ''}>&#x1F469;&#x200D;&#x1F3EB; Xuất Bản Giáo Viên (${exportCount})</button>
            <button type="button" class="btn btn-ok btn-sm" data-act="qcvn_export_zalo" ${st.exporting ? 'disabled' : ''}>&#x1F4F1; Xuất Ảnh Giải Zalo (${exportCount})</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_export_flash" ${st.exporting ? 'disabled' : ''}>&#x1F4CB; Xuất Sổ Tay Song Ngữ</button>
          </div>
          ${st.exporting ? `<div class="kpi-sub" style="margin-top:5px;color:var(--primary)"><strong>${escHtml(st.exportMsg)}</strong></div>` : ''}
        </div>

        <div class="card-list two-col" style="margin-top:10px">
          ${slice.length ? slice.map((s) => {
            const picked = st.selectedCodes.has(s.code);
            const hide = st.classroomMode;
            return `
              <div class="item-card ${picked ? 'qcvn-picked' : ''}">
                <div class="item-meta">
                  <div class="item-tags">
                    <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-weight:800">
                      <input type="checkbox" ${picked ? 'checked' : ''} data-chg="qcvn_toggle_pick" data-code="${escHtml(s.code)}" />
                      <span class="chip chip-blue">${escHtml(s.code)}</span>
                    </label>
                    <span class="chip ${s.freq === 3 ? 'chip-err' : (s.freq === 2 ? 'chip-warn' : '')}">${starsText(s.freq)}</span>
                    <span class="chip">Mức ${escHtml(s.level)}</span>
                    ${(s.confuse && s.confuse.length) ? `<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px" data-act="qcvn_compare_pair" data-a="${escHtml(s.code)}" data-b="${escHtml(s.confuse[0])}">Dễ nhầm: ${escHtml(s.confuse[0])}</button>` : ''}
                  </div>
                  <button type="button" class="btn btn-sm" data-act="qcvn_clone_mine" data-code="${escHtml(s.code)}">+ Lưu Kho riêng</button>
                </div>
                <div class="sign-body">
                  <div class="qcvn-svg-wrap">${QcvnSvg.renderSvg(s)}</div>
                  <div style="flex:1;min-width:0">
                    ${hide
                      ? '<div class="chip chip-warn">Chế độ chiếu lớp: Đang ẩn nghĩa, từ đồng nghĩa &amp; đáp án</div>'
                      : `<div class="qcvn-en">${escHtml(s.en)}</div>
                         <div class="qcvn-vi">${escHtml(s.vi)}</div>
                         ${(s.syn && s.syn.length) ? `<div class="syn-row">${s.syn.map((x) => `<span class="syn-tag">${escHtml(x)}</span>`).join('')}</div>` : ''}`}
                    <div style="margin-top:5px"><strong>${escHtml(s.stem)}</strong></div>
                    <div class="opts-grid" style="margin-top:3px">
                      ${['A', 'B', 'C', 'D'].map((k, idx) => `<div class="${(!hide && s.ans === k) ? 'opt-correct' : ''}">${k}. ${escHtml(s.opts[idx] || '')}</div>`).join('')}
                    </div>
                  </div>
                </div>
                ${!hide && s.trap ? `<div class="kpi-sub"><strong>Giải thích / Mẹo nhớ:</strong> ${escHtml(s.trap)}</div>` : ''}
              </div>`;
          }).join('') : '<div class="kpi-sub">Không tìm thấy biển báo nào khớp bộ lọc (hoặc tất cả đã được ẩn theo lịch sử in lớp).</div>'}
        </div>

        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="qcvn_page_prev" ${st.page <= 1 ? 'disabled' : ''}>Trang trước</button>
          <span class="kpi-sub">Trang ${st.page} / ${totalPages} (${list.length} biển)</span>
          <button type="button" class="btn btn-sm" data-act="qcvn_page_next" ${st.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`;
  }

  async function runExport(mode) {
    const eff = getEffectiveExportSigns();
    let picked = eff.list;
    if (!picked.length) { AppShell.toast('Không có biển báo nào trong danh sách hiện tại để xuất.', 'warn'); return; }
    if (eff.autoPicked && picked.length > 60) {
      const ok = await AppShell.confirmDialog(
        'Xuất số lượng lớn',
        `Bạn chưa tick chọn riêng từng biển. Hệ thống sẽ lấy 60 biển đầu tiên trong ${picked.length} biển đang hiển thị để tránh nặng máy. Tiếp tục?`
      );
      if (!ok) return;
      picked = picked.slice(0, 60);
    } else if (eff.autoPicked) {
      AppShell.toast(`Chưa tick chọn riêng — Tự động xuất ${picked.length} biển đang hiển thị!`, 'info');
    }

    const cfg = loadLocalCfg();
    const seatStamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];
    st.exporting = true;
    st.exportMsg = `Đang kết xuất 0/${picked.length} biển báo...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, code) => {
        st.exportMsg = `Đang xử lý ${i}/${tot} (${code})...`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const opts = {
        layout: st.expLayout, codeCount: st.expCodes,
        ansMode: st.expAnsMode, includeFormula: st.expFormula,
        guidedBlank: st.expGuidedBlank, brandText: cfg.brandText || '',
        watermarkOn: Boolean(cfg.watermarkOn), seatStamps: seatStamps,
        classTag: st.classTag.trim(), formulas: st.formulas
      };

      if (mode === 'zalo') {
        const res = await ZaloExporter.exportZaloKeyImages(picked, opts, onStep);
        AppShell.toast(`Đã tải ${res.count} ảnh giải Zalo HD (${res.mode}) sẵn sàng gửi vào nhóm lớp!`, 'ok');
      } else if (mode === 'teacher') {
        const info = await QcvnDocx.exportTeacherQuizDocx(picked, opts, onStep);
        AppShell.toast(`Đã tải Bản Giáo Viên ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      } else if (mode === 'flash') {
        const info = await QcvnHandbook.exportHandbookDocx(picked, opts, onStep);
        AppShell.toast(`Đã tải Sổ Tay Màu ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      } else {
        const info = await QcvnDocx.exportStudentQuizDocx(picked, opts, onStep);
        if (st.autoRecPrint && st.classTag.trim() && window.QcvnHistory) {
          QcvnHistory.recordPrinted(st.classTag.trim(), picked.map((x) => x.code));
        }
        AppShell.toast(`Đã tải Đề Học Sinh ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      }
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  async function runCheatSheetExport() {
    const cfg = loadLocalCfg();
    const topCodes = [
      'P.101', 'P.102', 'P.103a', 'P.110a', 'P.112', 'P.123a', 'P.124a', 'P.125', 'P.127', 'P.130', 'P.131a',
      'W.208', 'W.210', 'W.211a', 'W.222a', 'W.224', 'W.225', 'W.227',
      'R.122', 'R.301a', 'R.303', 'R.306', 'I.407a', 'S.501',
      'PUB.001', 'PUB.021', 'PUB.022', 'PUB.025', 'PUB.041', 'PUB.063',
      'PUB.090', 'PUB.101', 'PUB.110', 'PUB.127', 'PUB.161', 'PUB.172'
    ];
    const picked = topCodes.map(getSignByCode).filter(Boolean);
    if (picked.length < 18) {
      AppShell.toast('Hãy bấm nút "Tất cả" để tải đủ 6 nhóm trước khi xuất Tờ Tóm Tắt 36 Biển.', 'warn');
      return;
    }
    st.exporting = true;
    st.exportMsg = `Đang đóng gói Tờ Tóm Tắt 36 Biển (${picked.length} biển)...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, code) => {
        st.exportMsg = `Tờ Tóm Tắt ${i}/${tot} (${code})...`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const info = await QcvnHandbook.exportCheatSheetDocx(
        picked, (st.manifest && st.manifest.confusion_pairs) || [],
        { brandText: cfg.brandText || '', watermarkOn: Boolean(cfg.watermarkOn), formulas: st.formulas },
        onStep
      );
      AppShell.toast(`Đã tải ${info.fileName} (${formatBytes(info.bytes)}) — in 2 mặt màu = 1 tờ A4!`, 'ok');
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  AppShell.registerHandlers({
    inp: {
      qcvn_search: (el) => { st.q = el.value; st.page = 1; PerfCache.debounce('qcvn_search', () => AppShell.renderCurrentRoute(), 180); },
      qcvn_brand_input: (el) => { saveLocalCfg({ brandText: el.value }); },
      qcvn_class_tag: (el) => { st.classTag = el.value; }
    },
    chg: {
      qcvn_flt_sub: (el) => { st.sub = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_flt_freq: (el) => { st.freq = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_flt_lvl: (el) => { st.level = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_excl_class: (el) => { st.excludeClass = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_auto_rec: (el) => { st.autoRecPrint = el.checked; },
      qcvn_exp_wm: (el) => { saveLocalCfg({ watermarkOn: el.checked }); },
      qcvn_toggle_pick: (el) => {
        const c = el.getAttribute('data-code');
        if (el.checked) st.selectedCodes.add(c); else st.selectedCodes.delete(c);
        AppShell.renderCurrentRoute();
      },
      qcvn_exp_layout: (el) => { st.expLayout = el.value; },
      qcvn_exp_codes: (el) => { st.expCodes = Number(el.value) || 1; },
      qcvn_exp_ansmode: (el) => { st.expAnsMode = el.value; },
      qcvn_exp_formula: (el) => { st.expFormula = el.checked; },
      qcvn_exp_blank: (el) => { st.expGuidedBlank = el.checked; }
    },
    act: {
      qcvn_retry_load: () => { st.manifest = null; st.loadError = ''; AppShell.renderCurrentRoute(); },
      qcvn_set_group: (el) => { st.group = el.getAttribute('data-val'); st.sub = 'ALL'; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_toggle_class: () => { st.classroomMode = !st.classroomMode; AppShell.renderCurrentRoute(); },
      qcvn_open_master_formula: () => QcvnModals.openMasterFormulaModal(st.formulas),
      qcvn_export_cheatsheet: () => runCheatSheetExport(),
      qcvn_pick_filtered: () => {
        const list = getFiltered();
        list.forEach((s) => st.selectedCodes.add(s.code));
        AppShell.renderCurrentRoute();
        AppShell.toast(`Đã chọn ${list.length} biển vào danh sách xuất!`, 'ok');
      },
      qcvn_pick_clear: () => { st.selectedCodes.clear(); AppShell.renderCurrentRoute(); },
      qcvn_compare_pair: (el) => QcvnModals.openCompareModal(st.manifest, getSignByCode, el.getAttribute('data-a'), el.getAttribute('data-b')),
      qcvn_open_confuse_all: () => QcvnModals.openAllConfusionModal(st.manifest, getSignByCode),
      qcvn_clone_mine: (el) => QcvnModals.cloneToPersonalBank(getSignByCode(el.getAttribute('data-code'))),
      qcvn_export_student: () => runExport('student'),
      qcvn_export_teacher: () => runExport('teacher'),
      qcvn_export_zalo: () => runExport('zalo'),
      qcvn_export_flash: () => runExport('flash'),
      qcvn_page_prev: () => { if (st.page > 1) { st.page--; AppShell.renderCurrentRoute(); } },
      qcvn_page_next: () => { st.page++; AppShell.renderCurrentRoute(); }
    }
  });

  return { renderHtml, ensureLoaded };
})();

window.UiQcvnLib = UiQcvnLib;
