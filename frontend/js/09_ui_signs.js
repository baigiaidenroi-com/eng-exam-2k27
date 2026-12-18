/**
 * 09_ui_signs.js - Signs & Notices Manager (PerfCache 10K+, Master Vault, Merge Queue, Variants & Rapid QA)
 */

const UiSigns = (function () {
  const flt = { q: '', cat: 'ALL', level: 'ALL', state: 'ALL', type: 'ALL', page: 1, mode: 'qcvn' };
  let qaIdx = 0;

  function parseMeta(str) {
    try { return JSON.parse(str || '{}'); } catch (e) { return {}; }
  }

  function getFiltered(data) {
    const aMap = PerfCache.getAssetMap(data);
    const sIdx = PerfCache.getSignSearchIndex(data);
    const term = flt.q.trim().toLowerCase();
    return data.signQuestions.filter((q) => {
      const a = aMap[q.Asset_ID] || {};
      if (flt.cat !== 'ALL' && a.Category !== flt.cat) return false;
      if (flt.level !== 'ALL' && String(q.Level_Tier) !== flt.level) return false;
      if (flt.state !== 'ALL' && q.Verify_State !== flt.state) return false;
      if (flt.type !== 'ALL' && a.Asset_Type !== flt.type) return false;
      if (term && !(sIdx[q.Q_ID] || '').includes(term)) return false;
      return true;
    }).sort((x, y) => parseGmt7Ms(y.Updated_At) - parseGmt7Ms(x.Updated_At));
  }

  function hydrateImages(container) {
    container.querySelectorAll('img[data-drive-img]').forEach((imgEl) => {
      const id = imgEl.getAttribute('data-drive-img');
      if (!id) return;
      ApiSync.resolveImageDataUrl(id).then((url) => { if (url) imgEl.src = url; })
        .catch((err) => ObsLogger.logError('SIGN_IMG_LOAD', err));
    });
  }

  function renderAssetVisual(asset) {
    if (!asset) return '<div class="kpi-sub">Thieu tai nguyen</div>';
    if (asset.Asset_Type === 'IMAGE_SIGN') {
      return `<div class="sign-thumb"><img data-drive-img="${escHtml(asset.Drive_Image_ID)}" alt="Sign" /></div>`;
    }
    return `
      <div class="notice-box">
        ${asset.Notice_Title ? `<div class="notice-title">${escHtml(asset.Notice_Title)}</div>` : ''}
        <div>${escHtml(asset.Notice_Body || '')}</div>
      </div>`;
  }

  function renderQaStage(main, data) {
    const drafts = data.signQuestions.filter((q) => q.Verify_State !== 'VERIFIED');
    if (!drafts.length) {
      AppShell.state.qaMode = null;
      AppShell.toast('Tat ca cau Bien bao da duoc duyet!', 'ok');
      render(main, AppShell.state);
      return;
    }
    if (qaIdx >= drafts.length) qaIdx = 0;
    const q = drafts[qaIdx];
    const a = PerfCache.getAssetMap(data)[q.Asset_ID];
    const aMeta = a ? parseMeta(a.Meta_Json) : {};
    const qMeta = parseMeta(q.Meta_Json);
    const canRecrop = a && a.Asset_Type === 'IMAGE_SIGN' && aMeta.raw_page_id;

    main.innerHTML = `
      <div class="panel qa-stage">
        <div class="panel-head">
          <h3 class="panel-title">Duyet Nhanh Bien Bao (${qaIdx + 1}/${drafts.length})</h3>
          <button type="button" class="btn btn-sm" data-act="sign_qa_exit">Thoat che do duyet</button>
        </div>
        ${q.Verify_State === 'CONFLICT' ? `<div class="chip chip-err" style="margin-bottom:8px">LECH DAP AN: Nguon=${escHtml(qMeta.answer_source || '?')} vs AI=${escHtml(q.Answer)}</div>` : ''}
        ${qMeta.near_dup ? `<div class="chip chip-warn" style="margin-bottom:8px">Nghi trung anh: ${escHtml(qMeta.near_dup)}</div>` : ''}
        <div class="sign-body">
          ${renderAssetVisual(a)}
          <div style="flex:1">
            <div><strong>${escHtml(q.Stem)}</strong> <span class="chip chip-blue">Muc ${escHtml(q.Level_Tier)}</span></div>
            <div class="opts-grid" style="margin-top:6px">
              ${['A', 'B', 'C', 'D'].map((k) => `<div class="${q.Answer === k ? 'opt-correct' : ''}">${k}. ${escHtml(q['Opt_' + k])}</div>`).join('')}
            </div>
            ${q.Key_Trap ? `<div class="kpi-sub" style="margin-top:6px">Bay tu vung: ${escHtml(q.Key_Trap)}</div>` : ''}
          </div>
        </div>
        <div class="toolbar" style="margin-top:12px">
          <button type="button" class="btn btn-ok" data-act="sign_qa_approve" data-id="${escHtml(q.Q_ID)}">Duyet (Phim Phai)</button>
          <button type="button" class="btn" data-act="sign_qa_skip">Bo qua tam (Space)</button>
          <button type="button" class="btn" data-act="sign_open_edit" data-id="${escHtml(q.Q_ID)}">Sua nhanh (E)</button>
          ${canRecrop ? `<button type="button" class="btn btn-primary" data-act="sign_quick_recrop" data-asset="${escHtml(a.Asset_ID)}">Cat lai anh 2s (C)</button>` : ''}
          ${a && a.Asset_Type === 'IMAGE_SIGN' ? `<button type="button" class="btn" data-act="vault_open_replace" data-asset="${escHtml(a.Asset_ID)}">Doi Icon Vault net</button>` : ''}
          <button type="button" class="btn btn-err" data-act="sign_delete" data-id="${escHtml(q.Q_ID)}">Xoa (Phim Trai)</button>
        </div>
        <div class="qa-keys-bar">
          <span><span class="kbd">&rarr;</span> Duyet</span><span><span class="kbd">&larr;</span> Xoa</span>
          <span><span class="kbd">E</span> Sua</span><span><span class="kbd">C</span> Cat lai anh</span><span><span class="kbd">Esc</span> Thoat</span>
        </div>
      </div>`;
    hydrateImages(main);
  }

  function renderModeBar(myTotal) {
    return `
      <div class="toolbar" style="margin-bottom:10px">
        <button type="button" class="btn ${flt.mode === 'qcvn' ? 'btn-primary' : ''}" data-act="sign_switch_mode" data-val="qcvn">&#x1F4DA; Thư viện Biển báo QCVN 41:2024 (485 biển · Dùng ngay)</button>
        <button type="button" class="btn ${flt.mode === 'mine' ? 'btn-primary' : ''}" data-act="sign_switch_mode" data-val="mine">&#x1F4C2; Kho Sưu tầm &amp; Đề của tôi (${myTotal})</button>
        <button type="button" class="btn btn-ok" data-act="sign_open_weekly">&#x1F4C5; Xuất Combo Tuần HK2 (1 Tờ A4 = 2 Mặt)</button>
      </div>`;
  }

  function render(main, appState) {
    const data = appState.data;
    if (appState.qaMode === 'signs') { renderQaStage(main, data); return; }
    if (flt.mode === 'qcvn' && window.UiQcvnLib) {
      main.innerHTML = renderModeBar(data.signQuestions.length) + UiQcvnLib.renderHtml();
      return;
    }
    const total = data.signQuestions.length;
    const verified = data.signQuestions.filter((q) => q.Verify_State === 'VERIFIED').length;
    const conflicts = data.signQuestions.filter((q) => q.Verify_State === 'CONFLICT').length;
    const drafts = total - verified;
    const imgCount = data.signAssets.filter((a) => a.Asset_Type === 'IMAGE_SIGN').length;
    const nearDupCount = PerfCache.getNearDupPairsCached(data).length;

    const list = getFiltered(data);
    const totalPages = Math.max(1, Math.ceil(list.length / APP_CONFIG.PAGE_SIZE));
    if (flt.page > totalPages) flt.page = totalPages;
    const slice = list.slice((flt.page - 1) * APP_CONFIG.PAGE_SIZE, flt.page * APP_CONFIG.PAGE_SIZE);
    const aMap = PerfCache.getAssetMap(data);
    const variantsCount = PerfCache.getSignVariantsCount(data);

    main.innerHTML = renderModeBar(total) + `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Tong cau Bien bao</div><div class="kpi-val">${total}</div><div class="kpi-sub">${data.signAssets.length} tai nguyen goc</div></div>
        <div class="kpi-card"><div class="kpi-label">Da duyet (San in)</div><div class="kpi-val" style="color:var(--ok)">${verified}</div><div class="kpi-sub">Dat chuan kiem dinh</div></div>
        <div class="kpi-card"><div class="kpi-label">Hang cho / Lech DA</div><div class="kpi-val" style="color:var(--warn)">${drafts} / ${conflicts}</div><div class="kpi-sub">Can duyet nhanh</div></div>
        <div class="kpi-card"><div class="kpi-label">Bien hinh / Notice</div><div class="kpi-val">${imgCount} / ${data.signAssets.length - imgCount}</div><div class="kpi-sub">${nearDupCount} cap nghi trung</div></div>
      </div>
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">Kho Bai Tap Bien Bao &amp; Thong Bao</h3>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-primary" data-act="sign_open_add">+ Them Bien bao</button>
            <button type="button" class="btn" data-act="vault_open_browser">Master Vault (24 Icon)</button>
            <button type="button" class="btn ${nearDupCount ? 'btn-err' : ''}" data-act="sign_merge_open">Phan xu trung (${nearDupCount})</button>
            <button type="button" class="btn" data-act="sign_qa_start">Duyet nhanh (${drafts})</button>
          </div>
        </div>
        <div class="toolbar">
          <input class="input input-grow" placeholder="Tim noi dung bien bao, dap an, nguon..." value="${escHtml(flt.q)}" data-in="sign_search" />
          <select class="select" data-chg="sign_flt_type">
            <option value="ALL" ${flt.type === 'ALL' ? 'selected' : ''}>Moi loai</option>
            <option value="IMAGE_SIGN" ${flt.type === 'IMAGE_SIGN' ? 'selected' : ''}>Bien hinh anh</option>
            <option value="TEXT_NOTICE" ${flt.type === 'TEXT_NOTICE' ? 'selected' : ''}>Thong bao chu</option>
          </select>
          <select class="select" data-chg="sign_flt_cat">
            <option value="ALL" ${flt.cat === 'ALL' ? 'selected' : ''}>Moi chu de</option>
            ${['Traffic', 'Safety', 'School', 'Public', 'Environment', 'Notice_SMS', 'Label'].map((c) => `<option value="${c}" ${flt.cat === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <select class="select" data-chg="sign_flt_lvl">
            <option value="ALL" ${flt.level === 'ALL' ? 'selected' : ''}>Moi muc</option>
            <option value="1" ${flt.level === '1' ? 'selected' : ''}>Muc 1 (L6-7)</option>
            <option value="2" ${flt.level === '2' ? 'selected' : ''}>Muc 2 (L7-8)</option>
            <option value="3" ${flt.level === '3' ? 'selected' : ''}>Muc 3 (L8-9)</option>
          </select>
          <select class="select" data-chg="sign_flt_state">
            <option value="ALL" ${flt.state === 'ALL' ? 'selected' : ''}>Moi trang thai</option>
            <option value="VERIFIED" ${flt.state === 'VERIFIED' ? 'selected' : ''}>Da duyet</option>
            <option value="DRAFT" ${flt.state === 'DRAFT' ? 'selected' : ''}>Nhap</option>
            <option value="CONFLICT" ${flt.state === 'CONFLICT' ? 'selected' : ''}>Lech dap an (${conflicts})</option>
          </select>
        </div>
        <div class="card-list two-col">
          ${slice.length ? slice.map((q) => {
            const a = aMap[q.Asset_ID];
            const aMeta = a ? parseMeta(a.Meta_Json) : {};
            const vCnt = variantsCount[q.Asset_ID] || 1;
            const stCls = q.Verify_State === 'VERIFIED' ? 'chip-ok' : (q.Verify_State === 'CONFLICT' ? 'chip-err' : 'chip-warn');
            const canRecrop = a && a.Asset_Type === 'IMAGE_SIGN' && aMeta.raw_page_id;
            return `
              <div class="item-card">
                <div class="item-meta">
                  <div class="item-tags">
                    <span class="chip ${stCls}">${escHtml(q.Verify_State)}</span>
                    <span class="chip chip-blue">Muc ${escHtml(q.Level_Tier)}</span>
                    <span class="chip">${escHtml(a ? a.Category : '')}</span>
                    ${a && a.Is_Vault_Std === '1' ? '<span class="chip chip-ok">Vault</span>' : ''}
                    ${vCnt > 1 ? `<span class="chip">${vCnt} bien the</span>` : ''}
                  </div>
                  <div class="toolbar" style="margin:0;gap:4px">
                    ${q.Verify_State !== 'VERIFIED' ? `<button type="button" class="btn btn-sm btn-ok" data-act="sign_quick_verify" data-id="${escHtml(q.Q_ID)}">Duyet</button>` : ''}
                    <button type="button" class="btn btn-sm" data-act="sign_variant_open" data-asset="${escHtml(q.Asset_ID)}" data-qid="${escHtml(q.Q_ID)}">+ Bien the</button>
                    ${canRecrop ? `<button type="button" class="btn btn-sm" data-act="sign_quick_recrop" data-asset="${escHtml(a.Asset_ID)}">Cat lai</button>` : ''}
                    ${a && a.Asset_Type === 'IMAGE_SIGN' && a.Is_Vault_Std !== '1' ? `<button type="button" class="btn btn-sm" data-act="vault_open_replace" data-asset="${escHtml(a.Asset_ID)}">Chuan hoa</button>` : ''}
                    <button type="button" class="btn btn-sm" data-act="sign_open_edit" data-id="${escHtml(q.Q_ID)}">Sua</button>
                    <button type="button" class="btn btn-sm" data-act="sign_delete" data-id="${escHtml(q.Q_ID)}">Xoa</button>
                  </div>
                </div>
                <div class="sign-body">
                  ${renderAssetVisual(a)}
                  <div style="flex:1;min-width:0">
                    <div><strong>${escHtml(q.Stem)}</strong></div>
                    <div class="opts-grid" style="margin-top:4px">
                      ${['A', 'B', 'C', 'D'].map((k) => `<div class="${q.Answer === k ? 'opt-correct' : ''}">${k}. ${escHtml(q['Opt_' + k])}</div>`).join('')}
                    </div>
                  </div>
                </div>
                <div class="kpi-sub">Nguon: ${escHtml(q.Source_Ref || 'Thu cong')} &middot; Cap nhat: ${escHtml(q.Updated_At || '')}</div>
              </div>`;
          }).join('') : '<div class="kpi-sub">Chua co cau Bien bao nao khop bo loc. Bam "+ Them Bien bao", "Master Vault" hoac sang "Nhap &amp; Radar".</div>'}
        </div>
        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="sign_page_prev" ${flt.page <= 1 ? 'disabled' : ''}>Trang truoc</button>
          <span class="kpi-sub">Trang ${flt.page} / ${totalPages} (${list.length} cau)</span>
          <button type="button" class="btn btn-sm" data-act="sign_page_next" ${flt.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`;
    hydrateImages(main);
  }

  async function quickVerify(qId) {
    const q = AppShell.state.data.signQuestions.find((x) => x.Q_ID === qId);
    if (!q) return;
    await ApiSync.upsertAndCache('SIGN_QUESTIONS', [Object.assign({}, q, { Verify_State: 'VERIFIED', Updated_At: nowGmt7() })]);
    await AppShell.refreshFromStore();
    AppShell.toast('Da duyet cau ' + qId, 'ok');
  }

  async function removeQuestion(qId) {
    const ok = await AppShell.confirmDialog('Xoa cau Bien bao', 'Ban chac chan muon xoa mem cau ' + qId + '?');
    if (!ok) return;
    await ApiSync.softDeleteAndCache('SIGN_QUESTIONS', 'Q_ID', qId);
    await AppShell.refreshFromStore();
    AppShell.toast('Da xoa cau ' + qId, 'ok');
  }

  AppShell.registerRoute('signs', render);
  AppShell.registerHandlers({
    inp: {
      sign_search: (el) => {
        flt.q = el.value;
        flt.page = 1;
        PerfCache.debounce('sign_search', () => AppShell.renderCurrentRoute(), 180);
      }
    },
    chg: {
      sign_flt_type: (el) => { flt.type = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      sign_flt_cat: (el) => { flt.cat = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      sign_flt_lvl: (el) => { flt.level = el.value; flt.page = 1; AppShell.renderCurrentRoute(); },
      sign_flt_state: (el) => { flt.state = el.value; flt.page = 1; AppShell.renderCurrentRoute(); }
    },
    act: {
      sign_switch_mode: (el) => { flt.mode = el.getAttribute('data-val') || 'qcvn'; AppShell.renderCurrentRoute(); },
      sign_open_weekly: () => { if (window.UiDict && UiDict.setFilter) UiDict.setFilter({ mode: 'weekly' }); AppShell.setRoute('dict'); },
      sign_quick_verify: (el) => quickVerify(el.getAttribute('data-id')),
      sign_delete: (el) => removeQuestion(el.getAttribute('data-id')),
      sign_page_prev: () => { if (flt.page > 1) { flt.page--; AppShell.renderCurrentRoute(); } },
      sign_page_next: () => { flt.page++; AppShell.renderCurrentRoute(); },
      sign_qa_start: () => { qaIdx = 0; AppShell.state.qaMode = 'signs'; AppShell.renderCurrentRoute(); },
      sign_qa_exit: () => { AppShell.state.qaMode = null; AppShell.renderCurrentRoute(); },
      sign_qa_approve: (el) => quickVerify(el.getAttribute('data-id')),
      sign_qa_skip: () => { qaIdx++; AppShell.renderCurrentRoute(); }
    }
  });

  return {
    setFilter: (patch) => { Object.assign(flt, { page: 1, mode: 'mine' }, patch || {}); },
    handleKey: (ev) => {
      if (AppShell.state.qaMode !== 'signs' || AppShell.state.modalOpen) return;
      const drafts = AppShell.state.data.signQuestions.filter((q) => q.Verify_State !== 'VERIFIED');
      const cur = drafts[qaIdx];
      if (!cur) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); quickVerify(cur.Q_ID); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); removeQuestion(cur.Q_ID); }
      else if (ev.key === 'e' || ev.key === 'E') { ev.preventDefault(); UiSignsEditor.openEditorModal(cur.Q_ID); }
      else if (ev.key === 'c' || ev.key === 'C') { ev.preventDefault(); ImgProcessor.openQuickRecropModal(cur.Asset_ID); }
      else if (ev.key === ' ') { ev.preventDefault(); qaIdx++; AppShell.renderCurrentRoute(); }
      else if (ev.key === 'Escape') { AppShell.state.qaMode = null; AppShell.renderCurrentRoute(); }
    }
  };
})();

window.UiSigns = UiSigns;
