/**
 * 10i_ui_weekly_plan.js - TAB CHÍNH: Phát Bài Hàng Tuần — 1 Tờ A4 Hai Mặt Màu (v4.5)
 * Thiết kế trực quan 3 bước siêu gọn:
 *   Bước 1: Chọn Khối (6/7/8/9) · Học kỳ (HK2/HK1) · Thẻ Tuần (có dấu ✓ Đã in)
 *   Bước 2: Bấm 3 nút Xuất lớn (Phiếu HS 2 Mặt A4 · Bản GV Đỏ · 4 Ảnh Giải Zalo)
 *   Bước 3: Xem trước song song Mặt 1 (15 Biển FULL 6 nhóm) & Mặt 2 (5 Từ Oxford nửa Unit)
 */

const UiWeeklyPlan = (function () {
  const DONE_KEY = 'ees_weekly_done_v1';
  const st = {
    grade: 9,
    sem: 2,
    weekInSem: 1,
    classTag: '',
    wordCountBlanks: true,
    loading: false,
    loadError: '',
    signCache: {},
    dictCache: {},
    dictManifest: null,
    exporting: false,
    exportMsg: ''
  };

  function loadDoneMap() {
    try {
      const raw = localStorage.getItem(DONE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (err) {
      ObsLogger.logError('WK_DONE_LOAD', err);
      return {};
    }
  }

  function markWeekDone(grade, sem, weekInSem, val) {
    const m = loadDoneMap();
    const key = `G${grade}_S${sem}_W${weekInSem}`;
    if (val) m[key] = nowGmt7();
    else delete m[key];
    localStorage.setItem(DONE_KEY, JSON.stringify(m));
  }

  async function ensureDataLoaded() {
    if (st.loading) return;
    st.loading = true;
    st.loadError = '';
    try {
      if (!st.dictManifest) {
        const rm = await fetch('./data/dict_manifest.json?v=' + APP_CONFIG.VERSION);
        if (!rm.ok) throw new Error('Không tải được danh mục Từ điển');
        st.dictManifest = await rm.json();
      }
      if (!st.signCache.P || !st.signCache.PUB) {
        const rq = await fetch('./data/qcvn_manifest.json?v=' + APP_CONFIG.VERSION);
        const qm = await rq.json();
        for (let i = 0; i < qm.groups.length; i++) {
          const g = qm.groups[i];
          if (st.signCache[g.id]) continue;
          const flist = Array.isArray(g.files) && g.files.length ? g.files : [g.file];
          const all = [];
          for (let f = 0; f < flist.length; f++) {
            const rf = await fetch('./' + flist[f] + '?v=' + APP_CONFIG.VERSION);
            all.push(...(await rf.json()));
          }
          st.signCache[g.id] = all;
        }
      }
      const gObj = (st.dictManifest.grades || []).find((x) => x.grade === st.grade);
      if (gObj && gObj.ready && !st.dictCache[st.grade]) {
        const rd = await fetch('./' + gObj.file + '?v=' + APP_CONFIG.VERSION);
        if (!rd.ok) throw new Error('Không tải được dữ liệu Từ điển Lớp ' + st.grade);
        st.dictCache[st.grade] = await rd.json();
      }
    } catch (err) {
      st.loadError = err.message || String(err);
      ObsLogger.logError('WEEKLY_LOAD', err);
    } finally {
      st.loading = false;
      AppShell.renderCurrentRoute();
    }
  }

  function renderHtml() {
    if (!st.dictManifest || !st.signCache.P || !st.dictCache[st.grade]) {
      if (!st.loading && !st.loadError) ensureDataLoaded();
      if (st.loadError) {
        return `<div class="panel" style="border-color:var(--err)"><strong>Lỗi tải dữ liệu:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="wk_retry">Thử lại</button></div>`;
      }
      return '<div class="panel">Đang chuẩn bị Phiếu Phát Bài Tuần (1 Tờ A4 Hai Mặt Màu)...</div>';
    }

    const cfg = loadLocalCfg();
    const doneMap = loadDoneMap();
    const grades = st.dictManifest.grades || [];
    const curGObj = grades.find((x) => x.grade === st.grade) || grades[0];
    const plan = WeeklyCombo.buildSemesterPlan(st.sem);
    const activeW = plan.find((p) => p.weekInSem === st.weekInSem) || plan[0];
    const signs = WeeklyCombo.pickWeeklySigns(st.signCache, activeW.globalWeekIdx);
    const dicts = WeeklyCombo.pickWeeklyDictEntries(st.dictCache[st.grade], activeW.unit, activeW.part);
    const unitTitle = (curGObj.units && curGObj.units[activeW.unit - 1]) || ('Unit ' + activeW.unit);
    const activeKey = `G${st.grade}_S${st.sem}_W${activeW.weekInSem}`;
    const isDone = Boolean(doneMap[activeKey]);
    const stamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];

    return `
      <div class="panel wk-hero">
        <div class="wk-step-row">
          <div class="wk-step-badge">BƯỚC 1</div>
          <div style="flex:1">
            <div class="wk-step-title">Chọn Khối Lớp, Học Kỳ &amp; Tuần Phát Bài</div>
            <div class="kpi-sub">Mỗi Unit học 2–3 tuần được chia gọn thành 2 Phiếu (Phần A: 5 từ đầu · Phần B: 5 từ sau). Mỗi tuần in đúng <strong>1 tờ A4 (2 mặt màu)</strong>.</div>
          </div>
          <div class="toolbar" style="margin:0;gap:6px">
            <button type="button" class="btn btn-sm ${st.sem === 2 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="2">Học kỳ 2 (Unit 7–12)</button>
            <button type="button" class="btn btn-sm ${st.sem === 1 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="1">Học kỳ 1 (Unit 1–6)</button>
          </div>
        </div>

        <div class="wk-grade-bar">
          ${grades.map((g) => `
            <button type="button" class="wk-grade-btn ${st.grade === g.grade ? 'active' : ''}" data-act="wk_set_grade" data-val="${g.grade}">
              Lớp ${g.grade}
              <span>Global Success ${g.grade}</span>
            </button>`).join('')}
        </div>

        <div class="wk-grid">
          ${plan.map((w) => {
            const k = `G${st.grade}_S${st.sem}_W${w.weekInSem}`;
            const done = Boolean(doneMap[k]);
            const cur = w.weekInSem === activeW.weekInSem;
            return `
              <button type="button" class="wk-card ${cur ? 'active' : ''} ${done ? 'done' : ''}" data-act="wk_set_week" data-val="${w.weekInSem}">
                <div class="wk-card-top">
                  <strong>Tuần ${w.weekInSem}</strong>
                  ${done ? '<span class="wk-done-tag">&#x2713; Đã in</span>' : ''}
                </div>
                <div class="wk-card-sub">Unit ${w.unit} · Phần ${w.part}</div>
              </button>`;
          }).join('')}
        </div>
      </div>

      <div class="panel wk-action-panel">
        <div class="wk-step-row" style="margin-bottom:8px">
          <div class="wk-step-badge">BƯỚC 2</div>
          <div style="flex:1">
            <div class="wk-step-title">
              Khối ${st.grade} · HK${st.sem} · Tuần ${activeW.weekInSem} — Unit ${escHtml(unitTitle)} (Phần ${activeW.part})
            </div>
            <div class="kpi-sub">${escHtml(activeW.partLabel)} · Mặt 1: 12 Biển FULL 6 nhóm (khít 2 mặt A4) + Mặt 2: 5 Từ Oxford (10 câu)</div>
          </div>
          <button type="button" class="btn btn-sm ${isDone ? 'btn-ok' : ''}" data-act="wk_toggle_done">
            ${isDone ? '&#x2713; Đã phát tuần này' : 'Đánh dấu đã in'}
          </button>
        </div>

        <div class="wk-big-btns">
          <button type="button" class="wk-big-btn primary" data-act="wk_exp_student" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x2B07;</div>
            <div>
              <strong>1. Tải Phiếu Học Sinh (1 Tờ A4 · 2 Mặt Màu)</strong>
              <span>Mặt 1: 12 Biển báo (3 cột × 4 hàng) · Mặt 2: 5 Từ điển Oxford 2 cột</span>
            </div>
          </button>
          <button type="button" class="wk-big-btn teacher" data-act="wk_exp_teacher" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x1F469;&#x200D;&#x1F3EB;</div>
            <div>
              <strong>2. Tải Bản Giáo Viên (Đáp Án Đỏ Full)</strong>
              <span>Bố cục 2 mặt y hệt HS · Đáp án ĐỎ + Chú thích kế bên</span>
            </div>
          </button>
          <button type="button" class="wk-big-btn zalo" data-act="wk_exp_zalo" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x1F4F1;</div>
            <div>
              <strong>3. Tải 4 Ảnh Giải Zalo (Gửi Nhóm Lớp)</strong>
              <span>3 ảnh Biển báo + 1 ảnh Từ điển HD · Chống lộ đề</span>
            </div>
          </button>
        </div>

        ${st.exporting ? `<div class="kpi-sub" style="margin-top:8px;color:var(--primary)"><strong>${escHtml(st.exportMsg)}</strong></div>` : ''}

        <details class="adv-mini" style="margin-top:10px">
          <summary>&#x2699; Tùy chọn in &amp; Chống photocopy (Thương hiệu, Tên lớp, Watermark, Định danh HS)</summary>
          <div class="toolbar" style="margin:8px 0 0;gap:6px">
            <input class="input" style="flex:1 1 220px;padding:6px 8px;font-size:12.5px" placeholder="Thương hiệu in vào phiếu (VD: Lớp Tiếng Anh Thầy Tiến)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <input class="input" style="width:125px;padding:6px 8px;font-size:12.5px" placeholder="Tên lớp (VD: 9A1)" value="${escHtml(st.classTag)}" data-in="wk_class_tag" />
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.wordCountBlanks ? 'checked' : ''} data-chg="wk_wcblank" /> Gạch chân đếm từ (___ ___)</label>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${cfg.watermarkOn ? 'checked' : ''} data-chg="qcvn_exp_wm" /> Watermark chéo nhạt</label>
            <button type="button" class="btn btn-sm ${stamps.length ? 'btn-primary' : ''}" data-act="seat_open_modal">Định danh HS (${stamps.length})</button>
          </div>
        </details>
      </div>

      <div class="form-grid cols-2">
        <div class="panel" style="margin:0">
          <div class="panel-head" style="margin-bottom:8px">
            <h4 class="panel-title" style="font-size:14px">&#x1F6A7; MẶT 1 · 12 Biển báo FULL 6 nhóm (3 Cột × 4 hàng)</h4>
            <span class="chip chip-blue">2 Cấm · 2 Nguy hiểm · 2 Hiệu lệnh · 2 Chỉ dẫn · 1 Phụ · 3 Công cộng</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
            ${signs.map((s, idx) => `
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center">
                <div class="wk-sign-svg">${QcvnSvg.renderSvg(s)}</div>
                <div style="font-size:11px;font-weight:800;color:#1e3a8a;margin-top:3px">Câu ${idx + 1} · ${escHtml(s.code)}</div>
                <div style="font-size:10.5px;color:#334155;line-height:1.25">${escHtml(s.vi)}</div>
              </div>`).join('')}
          </div>
        </div>

        <div class="panel" style="margin:0">
          <div class="panel-head" style="margin-bottom:8px">
            <h4 class="panel-title" style="font-size:14px">&#x1F4D6; MẶT 2 · 5 Mục Từ điển Oxford Unit ${activeW.unit} (${activeW.part})</h4>
            <span class="chip chip-ok">10 câu điền 2–3 từ</span>
          </div>
          <div class="card-list" style="gap:7px">
            ${dicts.map((e, idx) => `
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong style="font-size:13.5px">${idx + 1}. ${escHtml(e.word.toUpperCase())} <em style="font-weight:400;color:#475569">(${escHtml(e.pos)})</em></strong>
                  <span class="chip ${e.level === 1 ? 'chip-ok' : (e.level === 2 ? 'chip-warn' : 'chip-err')}">Mức ${e.level}</span>
                </div>
                <div class="kpi-sub" style="color:#1d4ed8;font-weight:700">${escHtml(e.vi)} · BrE ${escHtml(e.bre)}</div>
                ${(e.q || []).map((qObj, qi) => `<div style="font-size:12.5px;margin-top:3px"><strong>${idx * 2 + qi + 1}.</strong> ${OxIcons.renderWebSentence(qObj, st.wordCountBlanks, false)}</div>`).join('')}
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  async function runWeeklyExport(mode) {
    const plan = WeeklyCombo.buildSemesterPlan(st.sem);
    const activeW = plan.find((p) => p.weekInSem === st.weekInSem) || plan[0];
    const signs = WeeklyCombo.pickWeeklySigns(st.signCache, activeW.globalWeekIdx);
    const dicts = WeeklyCombo.pickWeeklyDictEntries(st.dictCache[st.grade], activeW.unit, activeW.part);
    const cfg = loadLocalCfg();
    const stamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];

    st.exporting = true;
    st.exportMsg = 'Đang kết xuất Phiếu Tuần 1 Tờ A4...';
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, msg) => {
        st.exportMsg = `Đang xử lý ${i}/${tot} (${msg})...`;
        const el = document.querySelector('.wk-action-panel .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const opts = {
        brandText: cfg.brandText || '',
        watermarkOn: Boolean(cfg.watermarkOn),
        wordCountBlanks: st.wordCountBlanks,
        classTag: st.classTag.trim(),
        seatStamps: stamps
      };
      if (mode === 'zalo') {
        const res = await WeeklyCombo.exportWeeklyZaloPack(activeW, signs, dicts, opts, onStep);
        AppShell.toast(`Đã tải ${res.fileName} (${res.count} ảnh HD gửi thẳng Zalo)!`, 'ok');
      } else if (mode === 'teacher') {
        const info = await WeeklyCombo.exportWeeklySheetDocx(activeW, signs, dicts, opts, true, onStep);
        AppShell.toast(`Đã tải Bản Giáo Viên 2 Mặt ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      } else {
        const info = await WeeklyCombo.exportWeeklySheetDocx(activeW, signs, dicts, opts, false, onStep);
        markWeekDone(st.grade, st.sem, activeW.weekInSem, true);
        AppShell.toast(`Đã tải Phiếu HS 1 Tờ A4 (2 Mặt) ${info.fileName} & đánh dấu Đã in!`, 'ok');
      }
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  AppShell.registerRoute('weekly', (main) => { main.innerHTML = renderHtml(); });
  AppShell.registerHandlers({
    inp: { wk_class_tag: (el) => { st.classTag = el.value; } },
    chg: { wk_wcblank: (el) => { st.wordCountBlanks = el.checked; AppShell.renderCurrentRoute(); } },
    act: {
      wk_retry: () => { st.loadError = ''; ensureDataLoaded(); },
      wk_set_sem: (el) => { st.sem = Number(el.getAttribute('data-val')) || 2; st.weekInSem = 1; AppShell.renderCurrentRoute(); },
      wk_set_grade: (el) => { st.grade = Number(el.getAttribute('data-val')) || 9; st.weekInSem = 1; AppShell.renderCurrentRoute(); },
      wk_set_week: (el) => { st.weekInSem = Number(el.getAttribute('data-val')) || 1; AppShell.renderCurrentRoute(); },
      wk_toggle_done: () => {
        const m = loadDoneMap();
        const k = `G${st.grade}_S${st.sem}_W${st.weekInSem}`;
        markWeekDone(st.grade, st.sem, st.weekInSem, !m[k]);
        AppShell.renderCurrentRoute();
      },
      wk_exp_student: () => runWeeklyExport('student'),
      wk_exp_teacher: () => runWeeklyExport('teacher'),
      wk_exp_zalo: () => runWeeklyExport('zalo')
    }
  });

  return { renderHtml };
})();

window.UiWeeklyPlan = UiWeeklyPlan;
