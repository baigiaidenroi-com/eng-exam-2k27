/**
 * 10g_ui_dict_lib.js - Thư viện Bài tập Từ điển Chuẩn Oxford (Global Success 6–9) v4.1
 * - 0 cần GAS / API Key · Tải lười JSON theo từng khối lớp (0 lag, 0 tràn RAM)
 * - Hiển thị 100% giống mẫu Oxford (MARRIED): Icon chìa khóa + tách âm tiết + BrE/NAmE + icon loa
 *   + nét nghĩa đánh số + ví dụ nghiêng/đậm nghiêng + → OPPOSITE/SYNONYM + 2 câu gạch chân đếm từ
 * - 3 Nút Xuất 1-Click: Đề Học Sinh (.DOCX), Bản Giáo Viên (.DOCX đáp án ĐẬM ĐỎ), Ảnh Giải Zalo (PNG HD).
 */

const UiDictLib = (function () {
  const PAGE_SZ = 10;
  const st = {
    manifest: null,
    cacheByGrade: {},
    loading: false,
    loadError: '',
    grade: 6,
    sem: '2',
    unit: 'ALL',
    level: 'ALL',
    q: '',
    page: 1,
    classroomMode: false,
    wordCountBlanks: true,
    selectedIds: new Set(),
    expCols: 1,
    classTag: '',
    autoRecPrint: true,
    excludeClass: 'NONE',
    exporting: false,
    exportMsg: ''
  };

  async function ensureLoaded() {
    if (st.loading) return;
    if (!st.manifest) {
      st.loading = true;
      st.loadError = '';
      try {
        const res = await fetch('./data/dict_manifest.json?v=' + APP_CONFIG.VERSION);
        if (!res.ok) throw new Error('Lỗi HTTP ' + res.status + ' khi tải dict_manifest.json');
        st.manifest = await res.json();
      } catch (err) {
        st.loadError = err.message || String(err);
        ObsLogger.logError('DICT_MANIFEST', err);
        st.loading = false;
        AppShell.renderCurrentRoute();
        return;
      }
    }

    const gObj = (st.manifest.grades || []).find((g) => g.grade === st.grade);
    if (gObj && gObj.ready && !st.cacheByGrade[st.grade]) {
      st.loading = true;
      try {
        const r = await fetch('./' + gObj.file + '?v=' + APP_CONFIG.VERSION);
        if (!r.ok) throw new Error('Lỗi HTTP ' + r.status + ' khi tải ' + gObj.file);
        st.cacheByGrade[st.grade] = await r.json();
      } catch (err) {
        st.loadError = err.message || String(err);
        ObsLogger.logError('DICT_LOAD_GRADE', err);
      } finally {
        st.loading = false;
        AppShell.renderCurrentRoute();
      }
      return;
    }
    st.loading = false;
  }

  function getGradeEntries() {
    return st.cacheByGrade[st.grade] || [];
  }

  function getFiltered() {
    const term = st.q.trim().toLowerCase();
    const excl = window.QcvnHistory ? QcvnHistory.getPrintedSet(st.excludeClass) : new Set();
    return getGradeEntries().filter((e) => {
      if (st.sem !== 'ALL' && String(e.sem) !== st.sem) return false;
      if (st.unit !== 'ALL' && String(e.unit) !== st.unit) return false;
      if (st.level !== 'ALL' && String(e.level) !== st.level) return false;
      if (excl.size && excl.has(e.id)) return false;
      if (term) {
        const hay = [
          e.id, e.word, e.vi, e.pos, e.xref || '',
          (e.q || []).map((x) => x.s + ' ' + x.a).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function getEffectiveEntries() {
    const all = getGradeEntries();
    const checked = all.filter((e) => st.selectedIds.has(e.id));
    if (checked.length) return { list: checked, autoPicked: false };
    return { list: getFiltered(), autoPicked: true };
  }

  function levelBadge(lv) {
    if (lv === 1) return '<span class="chip chip-ok">Mức 1 · Làm quen</span>';
    if (lv === 2) return '<span class="chip chip-warn">Mức 2 · Vận dụng</span>';
    return '<span class="chip chip-err">Mức 3 · Nâng cao</span>';
  }

  function renderOxfordCard(e) {
    const picked = st.selectedIds.has(e.id);
    const hide = st.classroomMode;
    return `
      <div class="item-card ox-card ${picked ? 'qcvn-picked' : ''}">
        <div class="item-meta">
          <div class="item-tags">
            <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-weight:800">
              <input type="checkbox" ${picked ? 'checked' : ''} data-chg="ox_toggle_pick" data-id="${escHtml(e.id)}" />
              <span class="chip chip-blue">${escHtml(e.id)}</span>
            </label>
            <span class="chip">Lớp ${e.grade} · HK${e.sem} · Unit ${e.unit}</span>
            ${levelBadge(e.level)}
          </div>
          ${!hide ? `<span class="chip" style="color:#1d4ed8;font-weight:700">${escHtml(e.vi)}</span>` : ''}
        </div>

        <div class="ox-entry">
          <div class="ox-prompt">
            Look up the entry of the word “${escHtml(e.word.toUpperCase())}” in a dictionary. Use what you can get from the entry to complete the sentences with two or three words.
          </div>
          <div class="ox-head">
            ${OxIcons.keySvgHtml()}
            <span class="ox-word">${escHtml(e.syl || e.word)}</span>
            <em class="ox-pos">${escHtml(e.pos)}</em>
          </div>
          <div class="ox-phon">BrE ${escHtml(e.bre)} ${OxIcons.spkSvgHtml(1)}</div>
          <div class="ox-phon">NAmE ${escHtml(e.name)} ${OxIcons.spkSvgHtml(1)}</div>

          ${(e.senses || []).map((sn, si) => `
            <div class="ox-sense">
              <div class="ox-sense-def"><strong>${si + 1}</strong> ${OxIcons.keySvgHtml()} ${escHtml(sn.def)}</div>
              <ul class="ox-ex-list">
                ${(sn.ex || []).map((exObj) => `
                  <li>
                    ${OxIcons.renderWebExample(exObj.t)}
                    ${exObj.spk ? OxIcons.spkSvgHtml(exObj.spk) : ''}
                  </li>`).join('')}
              </ul>
            </div>`).join('')}

          ${e.xref ? `<div class="ox-xref">→ <strong>${escHtml(e.xref)}</strong></div>` : ''}

          <div class="ox-q-list">
            ${(e.q || []).map((qObj, qi) => `
              <div class="ox-q-item">
                <div><strong>${qi === 0 ? 'a.' : 'b.'}</strong> ${OxIcons.renderWebSentence(qObj, st.wordCountBlanks, hide)}</div>
                ${!hide && qObj.n ? `<div class="kpi-sub" style="margin-left:16px"><strong>Giải thích:</strong> ${escHtml(qObj.n)}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderHtml() {
    if (!st.manifest && !st.loadError) {
      ensureLoaded();
      return '<div class="panel">Đang tải thư viện Từ điển Oxford (Global Success 6–9)...</div>';
    }
    if (st.loadError) {
      return `<div class="panel" style="border-color:var(--err)"><strong>Lỗi tải thư viện Từ điển:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="ox_retry_load">Thử lại</button></div>`;
    }

    const grades = st.manifest.grades || [];
    const curGObj = grades.find((g) => g.grade === st.grade) || grades[0];
    if (curGObj && curGObj.ready && !st.cacheByGrade[st.grade]) {
      ensureLoaded();
      return `<div class="panel">Đang tải 100 mục từ điển chuẩn ${escHtml(curGObj.name)}...</div>`;
    }

    const cfg = loadLocalCfg();
    const allInGrade = getGradeEntries();
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SZ));
    if (st.page > totalPages) st.page = totalPages;
    const slice = list.slice((st.page - 1) * PAGE_SZ, st.page * PAGE_SZ);
    const selCount = st.selectedIds.size;
    const expCount = selCount > 0 ? selCount : list.length;
    const classes = window.QcvnHistory ? QcvnHistory.getClassNames() : [];

    return `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Thư Viện Bài Tập Từ Điển Chuẩn Oxford (${escHtml(curGObj.name)} · ${allInGrade.length} từ = ${allInGrade.length * 2} câu)</h3>
            <div class="kpi-sub">Chuẩn 100% SGK Global Success (60 từ HK1 + 60 từ HK2 · 10 từ/Unit · 3 Cấp độ · 0 trùng lặp) · Đáp án đúng in ĐẬM ĐỎ</div>
          </div>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm ${st.classroomMode ? 'btn-primary' : ''}" data-act="ox_toggle_class">${st.classroomMode ? 'Đang Ẩn Đáp Án' : 'Chiếu lớp (Ẩn ĐA)'}</button>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.wordCountBlanks ? 'checked' : ''} data-chg="ox_toggle_wcblank" /> Gạch chân đếm số từ (___ ___)</label>
          </div>
        </div>

        <div class="qcvn-group-bar">
          ${grades.map((g) => {
            if (!g.ready) {
              return `<span class="qcvn-gpill disabled" title="Sẽ mở khóa trong ${escHtml(g.eta || '')}">${escHtml(g.name)} (${escHtml(g.eta || '')})</span>`;
            }
            return `<button type="button" class="qcvn-gpill ${st.grade === g.grade ? 'active' : ''}" data-act="ox_set_grade" data-val="${g.grade}">${escHtml(g.name)} (${g.count} từ)</button>`;
          }).join('')}
        </div>

        <div class="toolbar" style="margin-top:8px">
          <input class="input input-grow" placeholder="Tìm từ khóa (uniform, furniture, solar...), nghĩa tiếng Việt hoặc cụm đáp án..." value="${escHtml(st.q)}" data-in="ox_search" />
          <select class="select" data-chg="ox_flt_sem">
            <option value="ALL" ${st.sem === 'ALL' ? 'selected' : ''}>Cả năm (HK1 + HK2)</option>
            <option value="1" ${st.sem === '1' ? 'selected' : ''}>Học kỳ 1 (Unit 1–6 · 60 từ)</option>
            <option value="2" ${st.sem === '2' ? 'selected' : ''}>Học kỳ 2 (Unit 7–12 · 60 từ · Đang học)</option>
          </select>
          <select class="select" data-chg="ox_flt_unit">
            <option value="ALL" ${st.unit === 'ALL' ? 'selected' : ''}>Mọi Unit (1–12)</option>
            ${(curGObj.units || []).map((uLbl, idx) => `<option value="${idx + 1}" ${st.unit === String(idx + 1) ? 'selected' : ''}>Unit ${escHtml(uLbl)}</option>`).join('')}
          </select>
          <select class="select" data-chg="ox_flt_lvl">
            <option value="ALL" ${st.level === 'ALL' ? 'selected' : ''}>Mọi cấp độ</option>
            <option value="1" ${st.level === '1' ? 'selected' : ''}>Mức 1: Làm quen (3 từ/Unit)</option>
            <option value="2" ${st.level === '2' ? 'selected' : ''}>Mức 2: Vận dụng (4 từ/Unit)</option>
            <option value="3" ${st.level === '3' ? 'selected' : ''}>Mức 3: Nâng cao (3 từ/Unit)</option>
          </select>
        </div>

        <div class="qcvn-export-bar">
          <div class="toolbar" style="margin:0;gap:6px">
            <span class="chip chip-blue">
              ${selCount > 0 ? `Đã tick chọn: <strong>${selCount}</strong> mục từ (${selCount * 2} câu)` : `Sẵn sàng xuất: <strong>${list.length}</strong> mục từ đang lọc (${list.length * 2} câu)`}
            </span>
            <button type="button" class="btn btn-sm" data-act="ox_pick_filtered">Chọn tất cả đang lọc (${list.length})</button>
            ${selCount ? `<button type="button" class="btn btn-sm" data-act="ox_pick_clear">Bỏ chọn hết</button>` : ''}
            <select class="select" data-chg="ox_exp_cols">
              <option value="1" ${st.expCols === 1 ? 'selected' : ''}>1 Cột A4 chuẩn mẫu Oxford</option>
              <option value="2" ${st.expCols === 2 ? 'selected' : ''}>2 Cột A4 tiết kiệm giấy</option>
            </select>
          </div>
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <input class="input" style="flex:1 1 190px;padding:5px 8px;font-size:12.5px" placeholder="Thương hiệu chống photo (VD: Lớp Tiếng Anh Thầy Tiến...)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <input class="input" style="width:120px;padding:5px 7px;font-size:12px" placeholder="Tên lớp (VD: 6A1)" value="${escHtml(st.classTag)}" data-in="ox_class_tag" />
            <select class="select" data-chg="ox_excl_class">
              <option value="NONE" ${st.excludeClass === 'NONE' ? 'selected' : ''}>Hiện tất cả (không ẩn đã in)</option>
              ${classes.map((c) => `<option value="${escHtml(c)}" ${st.excludeClass === c ? 'selected' : ''}>Ẩn mục đã in lớp ${escHtml(c)}</option>`).join('')}
            </select>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.autoRecPrint ? 'checked' : ''} data-chg="ox_auto_rec" /> Tự lưu lịch sử in</label>
          </div>
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <button type="button" class="btn btn-primary btn-sm" data-act="ox_export_student" ${st.exporting ? 'disabled' : ''}>&#x2B07; Xuất Đề Học Sinh (${expCount} từ)</button>
            <button type="button" class="btn btn-err btn-sm" data-act="ox_export_teacher" ${st.exporting ? 'disabled' : ''}>&#x1F469;&#x200D;&#x1F3EB; Xuất Bản Giáo Viên (${expCount} từ)</button>
            <button type="button" class="btn btn-ok btn-sm" data-act="ox_export_zalo" ${st.exporting ? 'disabled' : ''}>&#x1F4F1; Xuất Ảnh Giải Zalo (${expCount} từ)</button>
          </div>
          ${st.exporting ? `<div class="kpi-sub" style="margin-top:5px;color:var(--primary)"><strong>${escHtml(st.exportMsg)}</strong></div>` : ''}
        </div>

        <div class="card-list" style="margin-top:10px">
          ${slice.length ? slice.map(renderOxfordCard).join('') : '<div class="kpi-sub">Không tìm thấy mục từ điển nào khớp bộ lọc.</div>'}
        </div>

        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="ox_page_prev" ${st.page <= 1 ? 'disabled' : ''}>Trang trước</button>
          <span class="kpi-sub">Trang ${st.page} / ${totalPages} (${list.length} mục từ)</span>
          <button type="button" class="btn btn-sm" data-act="ox_page_next" ${st.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`;
  }

  async function runExport(mode) {
    const eff = getEffectiveEntries();
    let picked = eff.list;
    if (!picked.length) { AppShell.toast('Không có mục từ điển nào để xuất.', 'warn'); return; }
    if (eff.autoPicked && picked.length > 25) {
      const ok = await AppShell.confirmDialog(
        'Xuất số lượng lớn',
        `Bạn chưa tick chọn riêng. Hệ thống sẽ xuất 25 mục từ đầu tiên (${25 * 2} câu) trong ${picked.length} từ đang lọc để file gọn nhẹ. Tiếp tục?`
      );
      if (!ok) return;
      picked = picked.slice(0, 25);
    } else if (eff.autoPicked) {
      AppShell.toast(`Tự động xuất ${picked.length} mục từ đang hiển thị!`, 'info');
    }

    const cfg = loadLocalCfg();
    const stamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];
    st.exporting = true;
    st.exportMsg = `Đang đóng gói ${picked.length} mục từ điển Oxford...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, msg) => {
        st.exportMsg = `${msg} (${i}/${tot})`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const opts = {
        columns: st.expCols,
        wordCountBlanks: st.wordCountBlanks,
        brandText: cfg.brandText || '',
        watermarkOn: Boolean(cfg.watermarkOn),
        seatStamps: stamps,
        classTag: st.classTag.trim()
      };
      if (mode === 'zalo') {
        const res = await OxDictZalo.exportZaloImages(picked, opts, onStep);
        AppShell.toast(`Đã tải ${res.count} ảnh giải Từ điển Zalo HD (${res.mode})!`, 'ok');
      } else if (mode === 'teacher') {
        const info = await OxDictDocx.exportTeacherDocx(picked, opts, onStep);
        AppShell.toast(`Đã tải Bản Giáo Viên ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      } else {
        const info = await OxDictDocx.exportStudentDocx(picked, opts, onStep);
        if (st.autoRecPrint && st.classTag.trim() && window.QcvnHistory) {
          QcvnHistory.recordPrinted(st.classTag.trim(), picked.map((x) => x.id));
        }
        AppShell.toast(`Đã tải Đề Học Sinh ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      }
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  AppShell.registerHandlers({
    inp: {
      ox_search: (el) => { st.q = el.value; st.page = 1; PerfCache.debounce('ox_search', () => AppShell.renderCurrentRoute(), 180); },
      ox_class_tag: (el) => { st.classTag = el.value; }
    },
    chg: {
      ox_flt_sem: (el) => { st.sem = el.value; st.unit = 'ALL'; st.page = 1; AppShell.renderCurrentRoute(); },
      ox_flt_unit: (el) => { st.unit = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      ox_flt_lvl: (el) => { st.level = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      ox_toggle_wcblank: (el) => { st.wordCountBlanks = el.checked; AppShell.renderCurrentRoute(); },
      ox_exp_cols: (el) => { st.expCols = Number(el.value) || 1; },
      ox_excl_class: (el) => { st.excludeClass = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      ox_auto_rec: (el) => { st.autoRecPrint = el.checked; },
      ox_toggle_pick: (el) => {
        const id = el.getAttribute('data-id');
        if (el.checked) st.selectedIds.add(id); else st.selectedIds.delete(id);
        AppShell.renderCurrentRoute();
      }
    },
    act: {
      ox_retry_load: () => { st.manifest = null; st.loadError = ''; AppShell.renderCurrentRoute(); },
      ox_set_grade: (el) => { st.grade = Number(el.getAttribute('data-val')) || 6; st.unit = 'ALL'; st.sem = 'ALL'; st.page = 1; AppShell.renderCurrentRoute(); },
      ox_toggle_class: () => { st.classroomMode = !st.classroomMode; AppShell.renderCurrentRoute(); },
      ox_pick_filtered: () => {
        const list = getFiltered();
        list.forEach((e) => st.selectedIds.add(e.id));
        AppShell.renderCurrentRoute();
        AppShell.toast(`Đã chọn ${list.length} mục từ vào danh sách xuất!`, 'ok');
      },
      ox_pick_clear: () => { st.selectedIds.clear(); AppShell.renderCurrentRoute(); },
      ox_export_student: () => runExport('student'),
      ox_export_teacher: () => runExport('teacher'),
      ox_export_zalo: () => runExport('zalo'),
      ox_page_prev: () => { if (st.page > 1) { st.page--; AppShell.renderCurrentRoute(); } },
      ox_page_next: () => { st.page++; AppShell.renderCurrentRoute(); }
    }
  });

  return { renderHtml, ensureLoaded };
})();

window.UiDictLib = UiDictLib;
