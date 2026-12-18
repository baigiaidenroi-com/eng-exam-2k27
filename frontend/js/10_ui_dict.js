/**
 * 10_ui_dict.js - HCMC Grade 10 Dictionary Format Manager (PerfCache 10K+, Coverage Matrix & Rapid QA)
 */

const UiDict = (function () {
  const flt = { q: '', grade: 'ALL', unit: 'ALL', state: 'ALL', valid: 'ALL', page: 1, view: 'list', mode: 'oxford' };
  let qaIdx = 0;

  function parseBody(entry) {
    if (!entry || !entry.Entry_Body_Json) return { label: '', senses: [] };
    try {
      const p = JSON.parse(entry.Entry_Body_Json);
      return { label: p.label || '', senses: Array.isArray(p.senses) ? p.senses : [] };
    } catch (e) {
      return { label: '', senses: [String(entry.Entry_Body_Json)] };
    }
  }

  function renderDictBox(entry) {
    if (!entry) return '<div class="kpi-sub">Thieu muc Tu dien</div>';
    const b = parseBody(entry);
    return `
      <div class="dict-box">
        <div class="dict-head">
          <strong>${escHtml(entry.Headword)}</strong>
          <em>${escHtml(entry.Pos)}</em>
          <span class="dict-ipa">${escHtml(entry.Ipa)}</span>
          ${b.label ? `<span style="margin-left:5px;font-size:12px">${escHtml(b.label)}</span>` : ''}
        </div>
        <ul class="dict-senses">
          ${b.senses.map((s) => `<li>${renderInlineDictMarkup(s)}</li>`).join('')}
        </ul>
      </div>`;
  }

  function getFiltered(data) {
    const vMap = PerfCache.getDictValidationMap(data);
    const dIdx = PerfCache.getDictSearchIndex(data);
    const term = flt.q.trim().toLowerCase();
    return data.dictQuestions.filter((q) => {
      if (flt.grade !== 'ALL' && String(q.Grade) !== flt.grade) return false;
      if (flt.unit !== 'ALL' && String(q.Unit) !== flt.unit) return false;
      if (flt.state !== 'ALL' && q.Verify_State !== flt.state) return false;
      const v = vMap[q.DQ_ID] || { ok: true };
      if (flt.valid === 'OK' && !v.ok) return false;
      if (flt.valid === 'WARN' && v.ok) return false;
      if (term && !(dIdx[q.DQ_ID] || '').includes(term)) return false;
      return true;
    }).sort((x, y) => parseGmt7Ms(y.Updated_At) - parseGmt7Ms(x.Updated_At));
  }

  function renderQaStage(main, data) {
    const drafts = data.dictQuestions.filter((q) => q.Verify_State !== 'VERIFIED');
    if (!drafts.length) {
      AppShell.state.qaMode = null;
      AppShell.toast('Tat ca cau Tu dien da duoc duyet!', 'ok');
      render(main, AppShell.state);
      return;
    }
    if (qaIdx >= drafts.length) qaIdx = 0;
    const q = drafts[qaIdx];
    const e = PerfCache.getEntryMap(data)[q.Entry_ID];
    const v = PerfCache.getDictValidationMap(data)[q.DQ_ID] || DictValidator.validate(e, q);

    main.innerHTML = `
      <div class="panel qa-stage">
        <div class="panel-head">
          <h3 class="panel-title">Duyet Nhanh Tu Dien (${qaIdx + 1}/${drafts.length})</h3>
          <button type="button" class="btn btn-sm" data-act="dict_qa_exit">Thoat che do duyet</button>
        </div>
        <div class="item-tags" style="margin-bottom:8px">
          <span class="chip chip-blue">Lop ${escHtml(q.Grade)} &middot; Unit ${escHtml(q.Unit)}</span>
          <span class="chip ${v.ok ? 'chip-ok' : 'chip-err'}">${v.ok ? 'CHUAN 4 LOP TP.HCM' : v.code}</span>
          ${!v.levelFit.fit ? `<span class="chip chip-warn">Vuot cap -> Goi y Lop ${escHtml(v.levelFit.suggestedGrade)}</span>` : ''}
        </div>
        ${renderDictBox(e)}
        <div class="dict-q-pair" style="margin-top:8px">
          <div><strong>a.</strong> ${escHtml(q.Sent_A)} <span class="dict-ans-pill">${escHtml(q.Ans_A)}</span></div>
          <div style="margin-top:5px"><strong>b.</strong> ${escHtml(q.Sent_B)} <span class="dict-ans-pill">${escHtml(q.Ans_B)}</span></div>
        </div>
        ${(!v.ok || !v.levelFit.fit) ? `<div style="color:var(--err);font-size:12px;margin-top:6px">${escHtml(v.details.concat(v.levelFit.warns).join(' | '))}</div>` : ''}
        <div class="toolbar" style="margin-top:12px">
          <button type="button" class="btn btn-ok" data-act="dict_qa_approve" data-id="${escHtml(q.DQ_ID)}">Duyet (Phim Phai)</button>
          <button type="button" class="btn" data-act="dict_qa_skip">Bo qua tam (Space)</button>
          <button type="button" class="btn" data-act="dict_open_edit" data-id="${escHtml(q.DQ_ID)}">Sua nhanh (E)</button>
          <button type="button" class="btn btn-err" data-act="dict_delete" data-id="${escHtml(q.DQ_ID)}">Xoa (Phim Trai)</button>
        </div>
      </div>`;
  }

  function renderModeBar(myTotal) {
    return `
      <div class="toolbar" style="margin-bottom:10px">
        <button type="button" class="btn ${flt.mode === 'weekly' ? 'btn-primary' : ''}" data-act="dict_switch_mode" data-val="weekly">&#x1F4C5; Lộ Trình Tuần HK2 (1 Tờ A4 = 2 Mặt)</button>
        <button type="button" class="btn ${flt.mode === 'oxford' ? 'btn-primary' : ''}" data-act="dict_switch_mode" data-val="oxford">&#x1F4DA; Thư viện Từ điển Oxford (120 từ/khối)</button>
        <button type="button" class="btn ${flt.mode === 'mine' ? 'btn-primary' : ''}" data-act="dict_switch_mode" data-val="mine">&#x1F4C2; Kho Sưu tầm &amp; Tự sinh AI (${myTotal})</button>
      </div>`;
  }

  function render(main, appState) {
    const data = appState.data;
    if (appState.qaMode === 'dict') { renderQaStage(main, data); return; }
    if (flt.mode === 'weekly' && window.UiWeeklyPlan) {
      main.innerHTML = renderModeBar(data.dictQuestions.length) + UiWeeklyPlan.renderHtml();
      return;
    }
    if (flt.mode === 'oxford' && window.UiDictLib) {
      main.innerHTML = renderModeBar(data.dictQuestions.length) + UiDictLib.renderHtml();
      return;
    }
    const eMap = PerfCache.getEntryMap(data);
    const vMap = PerfCache.getDictValidationMap(data);
    const byGrade = { '6': 0, '7': 0, '8': 0, '9': 0 };
    let verified = 0;
    data.dictQuestions.forEach((q) => {
      if (byGrade[q.Grade] !== undefined) byGrade[q.Grade]++;
      if (q.Verify_State === 'VERIFIED') verified++;
    });
    const drafts = data.dictQuestions.length - verified;
    const list = getFiltered(data);
    const totalPages = Math.max(1, Math.ceil(list.length / APP_CONFIG.PAGE_SIZE));
    if (flt.page > totalPages) flt.page = totalPages;
    const slice = list.slice((flt.page - 1) * APP_CONFIG.PAGE_SIZE, flt.page * APP_CONFIG.PAGE_SIZE);

    main.innerHTML = renderModeBar(total) + `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Tong muc Tu dien</div><div class="kpi-val">${data.dictQuestions.length}</div><div class="kpi-sub">${data.dictQuestions.length * 2} cau dien 2-3 tu</div></div>
        <div class="kpi-card"><div class="kpi-label">Phan bo Lop 6/7/8/9</div><div class="kpi-val">${byGrade['6']}/${byGrade['7']}/${byGrade['8']}/${byGrade['9']}</div><div class="kpi-sub">Global Success 6-9</div></div>
        <div class="kpi-card"><div class="kpi-label">Da duyet (San in)</div><div class="kpi-val" style="color:var(--ok)">${verified}</div><div class="kpi-sub">Kiem dinh cung 4 lop</div></div>
        <div class="kpi-card"><div class="kpi-label">Hang cho Nhap</div><div class="kpi-val" style="color:var(--warn)">${drafts}</div><div class="kpi-sub">Can duyet nhanh</div></div>
      </div>

      <div class="toolbar">
        <button type="button" class="btn ${flt.view === 'list' ? 'btn-primary' : ''}" data-act="dict_view_mode" data-val="list">Danh sach cau hoi</button>
        <button type="button" class="btn ${flt.view === 'matrix' ? 'btn-primary' : ''}" data-act="dict_view_mode" data-val="matrix">Ban do Phu song 6-9 (48 Unit)</button>
        <button type="button" class="btn btn-primary" data-act="dict_open_add">+ Them Muc Tu Dien</button>
        <button type="button" class="btn" data-act="dict_qa_start">Duyet nhanh (${drafts})</button>
      </div>

      ${flt.view === 'matrix' && window.UiDictCoverage ? UiDictCoverage.renderMatrixHtml(data) : `
      <div class="panel">
        <div class="toolbar">
          <input class="input input-grow" placeholder="Tim tu khoa, cum collocation, cau..." value="${escHtml(flt.q)}" data-in="dict_search" />
          <select class="select" data-chg="dict_flt_grade">
            <option value="ALL" ${flt.grade === 'ALL' ? 'selected' : ''}>Ca 4 khoi</option>
            ${['6', '7', '8', '9'].map((g) => `<option value="${g}" ${flt.grade === g ? 'selected' : ''}>Lop ${g}</option>`).join('')}
          </select>
          <select class="select" data-chg="dict_flt_unit">
            <option value="ALL" ${flt.unit === 'ALL' ? 'selected' : ''}>Moi Unit</option>
            ${Array.from({ length: 12 }, (_, i) => String(i + 1)).map((u) => `<option value="${u}" ${flt.unit === u ? 'selected' : ''}>Unit ${u}</option>`).join('')}
          </select>
          <select class="select" data-chg="dict_flt_state">
            <option value="ALL" ${flt.state === 'ALL' ? 'selected' : ''}>Moi trang thai</option>
            <option value="VERIFIED" ${flt.state === 'VERIFIED' ? 'selected' : ''}>Da duyet</option>
            <option value="DRAFT" ${flt.state === 'DRAFT' ? 'selected' : ''}>Nhap</option>
          </select>
          <select class="select" data-chg="dict_flt_valid">
            <option value="ALL" ${flt.valid === 'ALL' ? 'selected' : ''}>Kiem dinh 4 lop</option>
            <option value="OK" ${flt.valid === 'OK' ? 'selected' : ''}>Dat chuan OK</option>
            <option value="WARN" ${flt.valid === 'WARN' ? 'selected' : ''}>Co canh bao</option>
          </select>
        </div>
        <div class="card-list two-col">
          ${slice.length ? slice.map((q) => {
            const e = eMap[q.Entry_ID];
            const v = vMap[q.DQ_ID] || DictValidator.validate(e, q);
            return `
              <div class="item-card">
                <div class="item-meta">
                  <div class="item-tags">
                    <span class="chip ${q.Verify_State === 'VERIFIED' ? 'chip-ok' : 'chip-warn'}">${escHtml(q.Verify_State)}</span>
                    <span class="chip chip-blue">L${escHtml(q.Grade)} &middot; U${escHtml(q.Unit)}</span>
                    <span class="chip ${v.ok ? 'chip-ok' : 'chip-err'}">${v.ok ? '4-Lop OK' : escHtml(v.code)}</span>
                    ${!v.levelFit.fit ? `<span class="chip chip-warn">Vuot cap L${escHtml(q.Grade)}</span>` : ''}
                  </div>
                  <div class="toolbar" style="margin:0;gap:4px">
                    ${q.Verify_State !== 'VERIFIED' ? `<button type="button" class="btn btn-sm btn-ok" data-act="dict_quick_verify" data-id="${escHtml(q.DQ_ID)}">Duyet</button>` : ''}
                    <button type="button" class="btn btn-sm" data-act="dict_open_edit" data-id="${escHtml(q.DQ_ID)}">Sua</button>
                    <button type="button" class="btn btn-sm" data-act="dict_delete" data-id="${escHtml(q.DQ_ID)}">Xoa</button>
                  </div>
                </div>
                ${renderDictBox(e)}
                <div class="dict-q-pair">
                  <div><strong>a.</strong> ${escHtml(q.Sent_A)} <span class="dict-ans-pill">${escHtml(q.Ans_A)}</span></div>
                  <div style="margin-top:4px"><strong>b.</strong> ${escHtml(q.Sent_B)} <span class="dict-ans-pill">${escHtml(q.Ans_B)}</span></div>
                </div>
                ${(!v.ok || !v.levelFit.fit) ? `<div style="font-size:11.5px;color:var(--err)">${escHtml(v.details.concat(v.levelFit.warns).join(' | '))}</div>` : ''}
              </div>`;
          }).join('') : '<div class="kpi-sub">Chua co muc Tu dien nao khop bo loc. Bam "Ban do Phu song 6-9" de tu sinh bu theo Unit!</div>'}
        </div>
        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="dict_page_prev" ${flt.page <= 1 ? 'disabled' : ''}>Trang truoc</button>
          <span class="kpi-sub">Trang ${flt.page} / ${totalPages} (${list.length} muc)</span>
          <button type="button" class="btn btn-sm" data-act="dict_page_next" ${flt.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`}`;
  }

  async function quickVerify(dqId) {
    const q = AppShell.state.data.dictQuestions.find((x) => x.DQ_ID === dqId);
    if (!q) return;
    await ApiSync.upsertAndCache('DICT_QUESTIONS', [Object.assign({}, q, { Verify_State: 'VERIFIED', Updated_At: nowGmt7() })]);
    await AppShell.refreshFromStore();
    AppShell.toast('Da duyet muc Tu dien ' + dqId, 'ok');
  }

  async function removeQuestion(dqId) {
    const ok = await AppShell.confirmDialog('Xoa muc Tu dien', 'Ban chac chan muon xoa mem muc ' + dqId + '?');
    if (!ok) return;
    await ApiSync.softDeleteAndCache('DICT_QUESTIONS', 'DQ_ID', dqId);
    await AppShell.refreshFromStore();
    AppShell.toast('Da xoa ' + dqId, 'ok');
  }

  AppShell.registerRoute('dict', render);
  AppShell.registerHandlers({
    inp: {
      dict_search: (el) => {
        flt.q = el.value;
        flt.page = 1;
        PerfCache.debounce('dict_search', () => AppShell.renderCurrentRoute(), 180);
      }
    },
    chg: {
      dict_flt_grade: (el) => { flt.grade = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      dict_flt_unit: (el) => { flt.unit = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      dict_flt_state: (el) => { flt.state = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      dict_flt_valid: (el) => { flt.valid = el.value; flt.page = 1; AppShell.renderCurrentRoute(); }
    },
    act: {
      dict_switch_mode: (el) => { flt.mode = el.getAttribute('data-val') || 'oxford'; AppShell.renderCurrentRoute(); },
      dict_view_mode: (el) => { flt.view = el.getAttribute('data-val') || 'list'; AppShell.renderCurrentRoute(); },
      dict_quick_verify: (el) => quickVerify(el.getAttribute('data-id')),
      dict_delete: (el) => removeQuestion(el.getAttribute('data-id')),
      dict_page_prev: () => { if (flt.page > 1) { flt.page--; AppShell.renderCurrentRoute(); } },
      dict_page_next: () => { flt.page++; AppShell.renderCurrentRoute(); },
      dict_qa_start: () => { qaIdx = 0; AppShell.state.qaMode = 'dict'; AppShell.renderCurrentRoute(); },
      dict_qa_exit: () => { AppShell.state.qaMode = null; AppShell.renderCurrentRoute(); },
      dict_qa_approve: (el) => quickVerify(el.getAttribute('data-id')),
      dict_qa_skip: () => { qaIdx++; AppShell.renderCurrentRoute(); }
    }
  });

  return {
    parseBody, renderDictBox,
    setFilter: (patch) => { Object.assign(flt, { page: 1, mode: 'mine' }, patch || {}); },
    handleKey: (ev) => {
      if (AppShell.state.qaMode !== 'dict' || AppShell.state.modalOpen) return;
      const drafts = AppShell.state.data.dictQuestions.filter((q) => q.Verify_State !== 'VERIFIED');
      const cur = drafts[qaIdx];
      if (!cur) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); quickVerify(cur.DQ_ID); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); removeQuestion(cur.DQ_ID); }
      else if (ev.key === 'e' || ev.key === 'E') { ev.preventDefault(); UiDictEditor.openEditorModal(cur.DQ_ID); }
      else if (ev.key === ' ') { ev.preventDefault(); qaIdx++; AppShell.renderCurrentRoute(); }
      else if (ev.key === 'Escape') { AppShell.state.qaMode = null; AppShell.renderCurrentRoute(); }
    }
  };
})();

window.UiDict = UiDict;
