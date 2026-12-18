/**
 * 10i_ui_weekly_plan.js - TAB CHÍNH: Phát Bài Tuần Liên Tục (36 Tuần/Năm · 0 Tuần Review · Xoắn Ốc 4 Tầng) (v5.0)
 * - Học kỳ 1: 18 tuần liên tục (U1A–U6C) · Học kỳ 2: 18 tuần liên tục (U7A–U12C) = 36 tuần/năm.
 * - Phủ 100% 485 Biển báo (gồm đủ 200 Nhóm 6) + 120 Từ điển Oxford riêng mỗi khối, KHÔNG tuần nào trùng nhau!
 * - Xoắn Ốc 4 Tầng: Lớp 6 (Nối Nghĩa gốc) · Lớp 7 (Nối Từ đồng nghĩa) · Lớp 8 (Tình huống → Hình) · Lớp 9 (Tự điền Từ khóa Thi 10).
 */

const UiWeeklyPlan = (function () {
  const DONE_KEY = 'ees_weekly_done_v2';
  const st = {
    grade: 9,
    sem: 2,
    weekInSem: 1,
    classTag: '',
    wordCountBlanks: true,
    forcePlainMcq: false,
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

  function renderPartBPreviewHtml(partB) {
    if (partB.mode === 'PLAIN_MCQ') {
      return `
        <div style="margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1">
          <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px">Phần B · ${partB.signs.length} Biển mở rộng (Trắc nghiệm thường)</div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
            ${partB.signs.map((s, i) => `
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center">
                <div class="wk-sign-svg">${QcvnSvg.renderSvg(s)}</div>
                <div style="font-size:11px;font-weight:800;color:#1e3a8a">Câu ${10 + i} · ${escHtml(s.code)}</div>
                <div style="font-size:10.5px;color:#334155">${escHtml(s.vi)}</div>
              </div>`).join('')}
          </div>
        </div>`;
    }
    return `
      <div style="margin-top:8px;padding-top:8px;border-top:1.5px dashed #2563eb">
        <div style="font-size:12px;font-weight:800;color:#1e3a8a;margin-bottom:6px">${escHtml(partB.title)}</div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px">
          ${partB.answers.map((a) => `
            <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:6px;padding:5px;text-align:center">
              <div class="wk-sign-svg" style="width:46px;height:46px">${QcvnSvg.renderSvg(a.sign)}</div>
              <div style="font-size:10.5px;font-weight:800;color:#dc2626">
                C${a.qNum}: ${escHtml(partB.mode === 'RECALL_FILL' ? a.phrase : (a.answerLetter + ' (' + a.sign.code + ')'))}
              </div>
              <div style="font-size:10px;color:#334155;line-height:1.2">${escHtml(a.sign.vi)}</div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function renderHtml() {
    if (!st.dictManifest || !st.signCache.P || !st.dictCache[st.grade]) {
      if (!st.loading && !st.loadError) ensureDataLoaded();
      if (st.loadError) {
        return `<div class="panel" style="border-color:var(--err)"><strong>Lỗi tải dữ liệu:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="wk_retry">Thử lại</button></div>`;
      }
      return '<div class="panel">Đang chuẩn bị Lộ trình 36 Tuần Liên Tục (485 Biển báo + 480 Từ điển Oxford)...</div>';
    }

    if (window.PedagogyEngine) PedagogyEngine.ensureGlossLoaded();
    const cfg = loadLocalCfg();
    const doneMap = loadDoneMap();
    const grades = st.dictManifest.grades || [];
    const curGObj = grades.find((x) => x.grade === st.grade) || grades[0];
    const plan = WeeklyEngine.buildSemesterPlan(st.sem);
    const packet = WeeklyEngine.getWeeklyPacket(st.grade, st.sem, st.weekInSem, st.signCache, st.dictCache[st.grade], st.forcePlainMcq);
    const wk = packet.weekInfo;
    const unitTitle = (curGObj.units && curGObj.units[wk.unit - 1]) || ('Unit ' + wk.unit);
    const activeKey = `G${st.grade}_S${st.sem}_W${wk.weekInSem}`;
    const isDone = Boolean(doneMap[activeKey]);
    const stamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];
    const pubCnt = packet.allSigns.filter((s) => s.group === 'PUB').length;

    return `
      <div class="panel wk-hero">
        <div class="wk-step-row">
          <div class="wk-step-badge">BƯỚC 1</div>
          <div style="flex:1">
            <div class="wk-step-title">Chọn Khối Lớp, Học Kỳ &amp; Tuần (36 Tuần Liên Tục · 0 Tuần Review)</div>
            <div class="kpi-sub">Mỗi Unit chia 3 tuần (<strong>A: 3 từ M1 + B: 4 từ M2 + C: 3 từ M3 = ĐỦ 10/10 từ/Unit</strong> · <strong>60/60 từ HK2 · 120/120 từ/năm</strong>) + <strong>485/485 Biển báo (200 Nhóm 6)</strong> · Tự phóng to chữ &amp; hình kín khít 2 mặt A4!</div>
          </div>
          <div class="toolbar" style="margin:0;gap:6px">
            <button type="button" class="btn btn-sm ${st.sem === 2 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="2">Học kỳ 2 (18 Tuần · U7–U12)</button>
            <button type="button" class="btn btn-sm ${st.sem === 1 ? 'btn-primary' : ''}" data-act="wk_set_sem" data-val="1">Học kỳ 1 (18 Tuần · U1–U6)</button>
          </div>
        </div>

        <div class="wk-grade-bar">
          ${grades.map((g) => {
            const tInfo = WeeklyEngine.TIERS[g.grade];
            return `
              <button type="button" class="wk-grade-btn ${st.grade === g.grade ? 'active' : ''}" data-act="wk_set_grade" data-val="${g.grade}">
                Lớp ${g.grade}
                <span>${escHtml(tInfo ? tInfo.shortName : '')}</span>
              </button>`;
          }).join('')}
        </div>

        <div class="wk-grid">
          ${plan.map((w) => {
            const k = `G${st.grade}_S${st.sem}_W${w.weekInSem}`;
            const done = Boolean(doneMap[k]);
            const cur = w.weekInSem === wk.weekInSem;
            return `
              <button type="button" class="wk-card ${cur ? 'active' : ''} ${done ? 'done' : ''}" data-act="wk_set_week" data-val="${w.weekInSem}">
                <div class="wk-card-top">
                  <strong>Tuần ${w.weekInSem}</strong>
                  ${done ? '<span class="wk-done-tag">&#x2713;</span>' : ''}
                </div>
                <div class="wk-card-sub">U${w.unit}${w.part} · Mức ${w.levelFocus} (${w.dictCount} từ)</div>
              </button>`;
          }).join('')}
        </div>
      </div>

      <div class="panel wk-action-panel">
        <div class="wk-step-row" style="margin-bottom:8px">
          <div class="wk-step-badge">BƯỚC 2</div>
          <div style="flex:1">
            <div class="wk-step-title">
              Lớp ${st.grade} · HK${st.sem} · Tuần ${wk.weekInSem}/18 — Unit ${escHtml(unitTitle)} (Phần ${wk.part})
            </div>
            <div class="kpi-sub">
              <strong>${escHtml(packet.tierInfo.shortName)}:</strong> ${escHtml(packet.tierInfo.desc)}
              · Mặt 1: <strong>${packet.allSigns.length} biển</strong> (${packet.allSigns.length - pubCnt} QCVN + ${pubCnt} Nhóm 6) · Mặt 2: <strong>${packet.dicts.length} từ</strong> (${packet.dicts.length * 2} câu)
            </div>
          </div>
          <button type="button" class="btn btn-sm ${isDone ? 'btn-ok' : ''}" data-act="wk_toggle_done">
            ${isDone ? '&#x2713; Đã phát tuần này' : 'Đánh dấu đã in'}
          </button>
        </div>

        <div class="wk-big-btns">
          <button type="button" class="wk-big-btn primary" data-act="wk_exp_student" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x2B07;</div>
            <div>
              <strong>1. Tải Phiếu Học Sinh (Khít 2 Mặt A4)</strong>
              <span>Chữ >= 10pt · Mặt 2 kèm Hướng Dẫn Tư Duy in ngược 180°</span>
            </div>
          </button>
          <button type="button" class="wk-big-btn teacher" data-act="wk_exp_teacher" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x1F469;&#x200D;&#x1F3EB;</div>
            <div>
              <strong>2. Tải Bản Giáo Viên (Thoải mái · Đủ 180°)</strong>
              <span>Trình bày rộng dễ nhìn (không ép 2 trang) · Không dính chữ</span>
            </div>
          </button>
          <button type="button" class="wk-big-btn zalo" data-act="wk_exp_zalo" ${st.exporting ? 'disabled' : ''}>
            <div class="wk-big-ico">&#x1F4F1;</div>
            <div>
              <strong>3. Tải Gói Ảnh Giải Zalo Chi Tiết (Chuẩn Tư Duy)</strong>
              <span>Công thức · Tư duy 4 bước · ④ Dịch (5–6 ảnh HD)</span>
            </div>
          </button>
        </div>

        ${st.exporting ? `<div class="kpi-sub" style="margin-top:8px;color:var(--primary)"><strong>${escHtml(st.exportMsg)}</strong></div>` : ''}

        <details class="adv-mini" style="margin-top:10px">
          <summary>&#x2699; Tùy chọn in &amp; Chống photocopy (Thương hiệu, Tên lớp, Watermark, Định danh HS, Tắt Xoắn Ốc)</summary>
          <div class="toolbar" style="margin:8px 0 0;gap:6px">
            <input class="input" style="flex:1 1 210px;padding:6px 8px;font-size:12.5px" placeholder="Thương hiệu in vào phiếu (VD: Lớp Tiếng Anh Thầy Tiến)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <input class="input" style="width:120px;padding:6px 8px;font-size:12.5px" placeholder="Tên lớp (VD: 9A1)" value="${escHtml(st.classTag)}" data-in="wk_class_tag" />
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.wordCountBlanks ? 'checked' : ''} data-chg="wk_wcblank" /> Gạch chân đếm từ</label>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${cfg.watermarkOn ? 'checked' : ''} data-chg="qcvn_exp_wm" /> Watermark nhạt</label>
            <label class="chip chip-warn" style="cursor:pointer" title="Nếu tick, toàn bộ biển sẽ xuất dạng Trắc nghiệm A/B/C/D như nhau cho mọi khối"><input type="checkbox" ${st.forcePlainMcq ? 'checked' : ''} data-chg="wk_plain_mcq" /> Tắt Xoắn Ốc (100% Trắc nghiệm)</label>
            <button type="button" class="btn btn-sm ${stamps.length ? 'btn-primary' : ''}" data-act="seat_open_modal">Định danh HS (${stamps.length})</button>
          </div>
        </details>
      </div>

      <div class="form-grid cols-2">
        <div class="panel" style="margin:0">
          <div class="panel-head" style="margin-bottom:8px">
            <h4 class="panel-title" style="font-size:14px">&#x1F6A7; MẶT 1 · Phần A (6 Trắc nghiệm) + Phần B (${packet.partB.signs.length} Biển Tầng ${packet.tierInfo.tier || 'Thường'})</h4>
            <span class="chip chip-blue">Gồm ${pubCnt} biển Nhóm 6</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
            ${packet.partA.map((s, idx) => `
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center">
                <div class="wk-sign-svg">${QcvnSvg.renderSvg(s)}</div>
                <div style="font-size:11px;font-weight:800;color:#1e3a8a">Câu ${idx + 1} · ${escHtml(s.code)}</div>
                <div style="font-size:10.5px;color:#334155;line-height:1.25">${escHtml(s.vi)}</div>
              </div>`).join('')}
          </div>
          ${renderPartBPreviewHtml(packet.partB)}
        </div>

        <div class="panel" style="margin:0">
          <div class="panel-head" style="margin-bottom:8px">
            <h4 class="panel-title" style="font-size:14px">&#x1F4D6; MẶT 2 · ${packet.dicts.length} Mục Từ điển Oxford Unit ${wk.unit} (${wk.part})</h4>
            <span class="chip chip-ok">Mức ${wk.levelFocus} · ${packet.dicts.length * 2} câu</span>
          </div>
          <div class="card-list" style="gap:7px">
            ${packet.dicts.map((e, idx) => `
              <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong style="font-size:13.5px">${idx + 1}. ${escHtml(e.word.toUpperCase())} <em style="font-weight:400;color:#475569">(${escHtml(e.pos)})</em></strong>
                  <span class="chip ${e.level === 1 ? 'chip-ok' : (e.level === 2 ? 'chip-warn' : 'chip-err')}">Mức ${e.level}</span>
                </div>
                <div class="kpi-sub" style="color:#1d4ed8;font-weight:700">${escHtml(e.vi)} · BrE ${escHtml(e.bre)}</div>
                ${(e.q || []).map((qObj, qi) => `<div style="font-size:12.5px;margin-top:3px"><strong>${idx * 2 + qi + 1}.</strong> ${OxIcons.renderWebSentence(qObj, st.wordCountBlanks, false)}</div>`).join('')}
              </div>`).join('')}
          </div>
          ${window.DictGuidePng ? `
            <div style="margin-top:8px;padding:7px 9px;background:#eff6ff;border:1px dashed #3b82f6;border-radius:6px;font-size:11.5px">
              <strong style="color:#1e3a8a">&#x1F504; Section Hướng Dẫn Tư Duy (Sẽ in chữ ngược 180° ở đáy Mặt 2 — Không có đáp án):</strong>
              ${packet.dicts.map((e, ei) => (e.q || []).map((qObj, qi) =>
                `<div style="margin-top:2px;color:#1e293b"><strong>Câu ${ei * 2 + qi + 1}:</strong> ${escHtml(DictGuidePng.buildQuestionHint(e, qObj))}</div>`
              ).join('')).join('')}
            </div>` : ''}
        </div>
      </div>`;
  }

  async function runWeeklyExport(mode) {
    const packet = WeeklyEngine.getWeeklyPacket(st.grade, st.sem, st.weekInSem, st.signCache, st.dictCache[st.grade], st.forcePlainMcq);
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
        const res = await WeeklyZalo.exportWeeklyZaloPack(packet, opts, onStep);
        AppShell.toast(`Đã tải ${res.fileName} (${res.count} ảnh HD đúng Tầng ${packet.tierInfo.tier || 'Thường'})!`, 'ok');
      } else if (mode === 'teacher') {
        const info = await WeeklyDocx.exportWeeklySheetDocx(packet, opts, true, onStep);
        AppShell.toast(`Đã tải Bản Giáo Viên 2 Mặt ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
      } else {
        const info = await WeeklyDocx.exportWeeklySheetDocx(packet, opts, false, onStep);
        markWeekDone(st.grade, st.sem, packet.weekInfo.weekInSem, true);
        AppShell.toast(`Đã tải Phiếu HS 2 Mặt A4 ${info.fileName} & đánh dấu ✓ Đã in!`, 'ok');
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
    chg: {
      wk_wcblank: (el) => { st.wordCountBlanks = el.checked; AppShell.renderCurrentRoute(); },
      wk_plain_mcq: (el) => { st.forcePlainMcq = el.checked; AppShell.renderCurrentRoute(); }
    },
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
