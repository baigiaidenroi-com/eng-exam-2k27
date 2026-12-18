/**
 * 10i_ui_weekly_plan.js - Giao diện Lộ Trình Tuần 1 Tờ A4 (2 Mặt Màu: Mặt 1 Biển báo + Mặt 2 Từ điển)
 * Mặc định mở sẵn Học Kỳ 2 (Unit 7–12 · 12 Tuần) để phát ngay đầu kỳ 2; năm học sau chuyển 1-Click sang HK1!
 */

const UiWeeklyPlan = (function () {
  const st = {
    grade: 9,
    sem: 2, // Default HK2 right now!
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

  async function ensureDataLoaded() {
    if (st.loading) return;
    st.loading = true;
    st.loadError = '';
    try {
      if (!st.dictManifest) {
        const rm = await fetch('./data/dict_manifest.json?v=' + APP_CONFIG.VERSION);
        if (!rm.ok) throw new Error('Không tải được dict_manifest.json');
        st.dictManifest = await rm.json();
      }
      // Ensure all 6 sign groups are loaded for full-6-group weekly balance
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
      // Load active grade dictionary
      const gObj = (st.dictManifest.grades || []).find((x) => x.grade === st.grade);
      if (gObj && gObj.ready && !st.dictCache[st.grade]) {
        const rd = await fetch('./' + gObj.file + '?v=' + APP_CONFIG.VERSION);
        if (!rd.ok) throw new Error('Không tải được ' + gObj.file);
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
        return `<div class="panel" style="border-color:var(--err)"><strong>Lỗi tải Lộ trình Tuần:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="wk_retry">Thử lại</button></div>`;
      }
      return '<div class="panel">Đang chuẩn bị Lộ trình Tuần 1 Tờ A4 (2 Mặt: 15 Biển báo FULL 6 nhóm + 5 Từ điển Oxford)...</div>';
    }

    const cfg = loadLocalCfg();
    const grades = st.dictManifest.grades || [];
    const curGObj = grades.find((x) => x.grade === st.grade) || grades[0];
    const plan = WeeklyCombo.buildSemesterPlan(st.sem);
    const activeW = plan.find((p) => p.weekInSem === st.weekInSem) || plan[0];
    const signs = WeeklyCombo.pickWeeklySigns(st.signCache, activeW.globalWeekIdx);
    const dicts = WeeklyCombo.pickWeeklyDictEntries(st.dictCache[st.grade], activeW.unit, activeW.part);
    const unitTitle = (curGObj.units && curGObj.units[activeW.unit - 1]) || ('Unit ' + activeW.unit);

    return `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">&#x1F4C5; Lộ Trình Phát Phiếu Tuần — 1 Tờ A4 (2 Mặt Màu) · Học Kỳ ${st.sem}</h3>
            <div class="kpi-sub">Mỗi Unit (10 từ chuẩn Global Success) chia gọn 2 Tuần (5 từ/tuần) · Mặt 1: 15 Biển báo FULL 6 nhóm · Mặt 2: 5 Từ điển Oxford (10 câu)</div>
          </div>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm ${st.sem === 2 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="2">Học kỳ 2 (Unit 7–12 · Dùng ngay)</button>
            <button type="button" class="btn btn-sm ${st.sem === 1 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="1">Học kỳ 1 (Unit 1–6 · Năm sau)</button>
          </div>
        </div>

        <div class="qcvn-group-bar">
          ${grades.map((g) => {
            if (!g.ready) return `<span class="qcvn-gpill disabled">${escHtml(g.name)} (${escHtml(g.eta || '')})</span>`;
            return `<button type="button" class="qcvn-gpill ${st.grade === g.grade ? 'active' : ''}" data-act="wk_set_grade" data-val="${g.grade}">${escHtml(g.name)} (${g.count} từ)</button>`;
          }).join('')}
        </div>

        <div class="qcvn-group-bar" style="margin-top:6px">
          ${plan.map((w) => `
            <button type="button" class="btn btn-sm ${w.weekInSem === activeW.weekInSem ? 'btn-primary' : ''}" data-act="wk_set_week" data-val="${w.weekInSem}">
              Tuần ${w.weekInSem} (U${w.unit}${w.part})
            </button>`).join('')}
        </div>

        <div class="qcvn-export-bar" style="margin-top:8px">
          <div style="font-weight:800;color:#0f172a;margin-bottom:6px">
            Đang xem: Khối ${st.grade} · HK${st.sem} · Tuần ${activeW.weekInSem} — Unit ${escHtml(unitTitle)} (${escHtml(activeW.partLabel)})
          </div>
          <div class="toolbar" style="margin:0;gap:6px">
            <input class="input" style="flex:1 1 200px;padding:5px 8px;font-size:12.5px" placeholder="Thương hiệu chống photo (VD: Lớp Tiếng Anh Thầy Tiến...)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <input class="input" style="width:120px;padding:5px 7px;font-size:12px" placeholder="Tên lớp (VD: 7A1)" value="${escHtml(st.classTag)}" data-in="wk_class_tag" />
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.wordCountBlanks ? 'checked' : ''} data-chg="wk_wcblank" /> Gạch chân đếm từ</label>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${cfg.watermarkOn ? 'checked' : ''} data-chg="qcvn_exp_wm" /> Watermark nhạt</label>
          </div>
          <div class="toolbar" style="margin:7px 0 0;gap:6px">
            <button type="button" class="btn btn-primary btn-sm" data-act="wk_exp_student" ${st.exporting ? 'disabled' : ''}>&#x2B07; Xuất Phiếu HS 1 Tờ A4 (2 Mặt Màu)</button>
            <button type="button" class="btn btn-err btn-sm" data-act="wk_exp_teacher" ${st.exporting ? 'disabled' : ''}>&#x1F469;&#x200D;&#x1F3EB; Xuất Bản GV 1 Tờ A4 (Đáp Án Đỏ)</button>
            <button type="button" class="btn btn-ok btn-sm" data-act="wk_exp_zalo" ${st.exporting ? 'disabled' : ''}>&#x1F4F1; Xuất Ảnh Giải Zalo Tuần ${activeW.weekInSem} (4 Ảnh HD)</button>
          </div>
          ${st.exporting ? `<div class="kpi-sub" style="margin-top:5px;color:var(--primary)"><strong>${escHtml(st.exportMsg)}</strong></div>` : ''}
        </div>

        <div class="form-grid cols-2" style="margin-top:10px">
          <div class="panel" style="margin:0;background:#f8fafc">
            <h4 style="margin:0 0 8px;color:#0f172a">Mặt 1 · 15 Biển báo FULL 6 nhóm (3 Cột × 5 biển/cột)</h4>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
              ${signs.map((s, idx) => `
                <div style="background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center">
                  <div style="width:52px;height:52px;margin:0 auto">${QcvnSvg.renderSvg(s)}</div>
                  <div style="font-size:11px;font-weight:800;color:#1e3a8a;margin-top:3px">Câu ${idx + 1} · ${escHtml(s.code)}</div>
                  <div style="font-size:10.5px;color:#334155;line-height:1.25">${escHtml(s.vi)}</div>
                </div>`).join('')}
            </div>
          </div>

          <div class="panel" style="margin:0;background:#f8fafc">
            <h4 style="margin:0 0 8px;color:#0f172a">Mặt 2 · 5 Mục Từ điển Oxford Unit ${activeW.unit} (${activeW.part}) = 10 Câu</h4>
            <div class="card-list" style="gap:6px">
              ${dicts.map((e, idx) => `
                <div style="background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:7px 9px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <strong>${idx + 1}. ${escHtml(e.word.toUpperCase())} <em style="font-weight:400">(${escHtml(e.pos)})</em></strong>
                    <span class="chip ${e.level === 1 ? 'chip-ok' : (e.level === 2 ? 'chip-warn' : 'chip-err')}">Mức ${e.level}</span>
                  </div>
                  <div class="kpi-sub" style="color:#1d4ed8;font-weight:700">${escHtml(e.vi)} · BrE ${escHtml(e.bre)}</div>
                  ${(e.q || []).map((qObj, qi) => `<div style="font-size:12px;margin-top:3px"><strong>${idx * 2 + qi + 1}.</strong> ${OxIcons.renderWebSentence(qObj, st.wordCountBlanks, false)}</div>`).join('')}
                </div>`).join('')}
            </div>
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
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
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
        AppShell.toast(`Đã tải Phiếu HS 1 Tờ A4 (2 Mặt) ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      }
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  AppShell.registerHandlers({
    inp: { wk_class_tag: (el) => { st.classTag = el.value; } },
    chg: { wk_wcblank: (el) => { st.wordCountBlanks = el.checked; AppShell.renderCurrentRoute(); } },
    act: {
      wk_retry: () => { st.loadError = ''; ensureDataLoaded(); },
      wk_set_sem: (el) => { st.sem = Number(el.getAttribute('data-val')) || 2; st.weekInSem = 1; AppShell.renderCurrentRoute(); },
      wk_set_grade: (el) => { st.grade = Number(el.getAttribute('data-val')) || 7; st.weekInSem = 1; AppShell.renderCurrentRoute(); },
      wk_set_week: (el) => { st.weekInSem = Number(el.getAttribute('data-val')) || 1; AppShell.renderCurrentRoute(); },
      wk_exp_student: () => runWeeklyExport('student'),
      wk_exp_teacher: () => runWeeklyExport('teacher'),
      wk_exp_zalo: () => runWeeklyExport('zalo')
    }
  });

  return { renderHtml };
})();

window.UiWeeklyPlan = UiWeeklyPlan;
