/**
 * 09g_ui_qcvn_lib.js - Full 428-Sign QCVN 41:2024 + Public Library UI (v3.3 FINAL)
 * Features: 6 Groups + 10 PUB Sub-Categories, Group Formula Box, UPPERCASE EN/VI + Full Synonyms,
 * Zero-GAS Local Print History per Class, Personalized Student Seat Stamps, Watermark & 1-Page Cheat Sheet.
 */

const UiQcvnLib = (function () {
  const PAGE_SZ = 20;
  const st = {
    manifest: null, formulas: null, cacheByGroup: {},
    loading: false, loadError: '',
    group: 'ALL', sub: 'ALL', freq: 'ALL', level: 'ALL', q: '', page: 1,
    excludeClass: 'NONE', classTag: '', autoRecPrint: true,
    bwPreview: false, classroomMode: false, selectedCodes: new Set(),
    expBw: true, expCols: 2, expCodes: 1, expAnsMode: 'NONE',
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
        if (!rM.ok) throw new Error('HTTP ' + rM.status + ' khi tai qcvn_manifest.json');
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
            if (!r.ok) throw new Error('HTTP ' + r.status + ' khi tai ' + fileList[f]);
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

  function getSelectedSignObjects() {
    return getAllLoadedSigns().filter((s) => st.selectedCodes.has(s.code));
  }

  function starsText(freq) {
    return freq === 3 ? '★★★ Hay thi' : (freq === 2 ? '★★ Hay gap' : '★ Mo rong');
  }

  function renderHtml() {
    if (!st.manifest && !st.loadError) {
      ensureLoaded();
      return '<div class="panel">Dang tai thu vien 428 bien bao QCVN 41:2024 &amp; Cong cong...</div>';
    }
    if (st.loadError) {
      return `<div class="panel" style="border-color:var(--err)"><strong>Loi tai du lieu QCVN:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="qcvn_retry_load">Thu lai</button></div>`;
    }

    const cfg = loadLocalCfg();
    const groups = st.manifest.groups || [];
    const activeGroupObj = groups.find((g) => g.id === st.group);
    if (st.group !== 'ALL' && activeGroupObj && activeGroupObj.ready && !st.cacheByGroup[st.group]) {
      ensureLoaded();
      return `<div class="panel">Dang tai ${escHtml(activeGroupObj.name_vi)}...</div>`;
    }

    const allLoaded = getAllLoadedSigns();
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SZ));
    if (st.page > totalPages) st.page = totalPages;
    const slice = list.slice((st.page - 1) * PAGE_SZ, st.page * PAGE_SZ);
    const selCount = st.selectedCodes.size;
    const subs = activeGroupObj ? (activeGroupObj.subs || []) : [];

    return `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Thu Vien Bien Bao Viet Nam (${escHtml(st.manifest.standard)} &middot; ${allLoaded.length} bien)</h3>
            <div class="kpi-sub">1-Click dung ngay 0 can GAS &middot; Hinh Vector + TIENG ANH IN DAM + TIENG VIET + Full Synonyms + 4 Dap An</div>
          </div>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm btn-primary" data-act="qcvn_open_master_formula">&#x1F4D8; Bang Cong Thuc Tong</button>
            <button type="button" class="btn btn-sm ${st.bwPreview ? 'btn-primary' : ''}" data-act="qcvn_toggle_bw">${st.bwPreview ? 'Den-Trang' : 'Mau QCVN'}</button>
            <button type="button" class="btn btn-sm ${st.classroomMode ? 'btn-primary' : ''}" data-act="qcvn_toggle_class">${st.classroomMode ? 'Dang An DA' : 'Chieu lop (An DA)'}</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_open_confuse_all">Cap De Nham (${(st.manifest.confusion_pairs || []).length})</button>
          </div>
        </div>

        <div class="qcvn-group-bar">
          <button type="button" class="qcvn-gpill ${st.group === 'ALL' ? 'active' : ''}" data-act="qcvn_set_group" data-val="ALL">Tat ca (${allLoaded.length})</button>
          ${groups.map((g) => {
            const cnt = st.cacheByGroup[g.id] ? st.cacheByGroup[g.id].length : 0;
            return `<button type="button" class="qcvn-gpill ${st.group === g.id ? 'active' : ''}" style="--gp-col:${escHtml(g.color)}" data-act="qcvn_set_group" data-val="${escHtml(g.id)}">${escHtml(g.name_vi)} (${cnt})</button>`;
          }).join('')}
        </div>

        ${st.group !== 'ALL' ? QcvnModals.renderGroupFormulaBox(st.formulas, st.group) : ''}

        <div class="toolbar" style="margin-top:8px">
          <input class="input input-grow" placeholder="Tim ma (P.136, PUB.063...), tieng Viet, tieng Anh hoac Synonym..." value="${escHtml(st.q)}" data-in="qcvn_search" />
          ${subs.length ? `<select class="select" data-chg="qcvn_flt_sub">
            <option value="ALL" ${st.sub === 'ALL' ? 'selected' : ''}>Moi phan nhom con</option>
            ${subs.map((sb) => `<option value="${escHtml(sb.id)}" ${st.sub === sb.id ? 'selected' : ''}>${escHtml(sb.label)}</option>`).join('')}
          </select>` : ''}
          <select class="select" data-chg="qcvn_flt_freq">
            <option value="ALL" ${st.freq === 'ALL' ? 'selected' : ''}>Moi tan suat</option>
            <option value="3" ${st.freq === '3' ? 'selected' : ''}>★★★ Rat hay thi</option>
            <option value="2" ${st.freq === '2' ? 'selected' : ''}>★★ Hay gap</option>
            <option value="1" ${st.freq === '1' ? 'selected' : ''}>★ Mo rong</option>
          </select>
          <select class="select" data-chg="qcvn_flt_lvl">
            <option value="ALL" ${st.level === 'ALL' ? 'selected' : ''}>Moi cap do</option>
            <option value="1" ${st.level === '1' ? 'selected' : ''}>Muc 1 (L6-7)</option>
            <option value="2" ${st.level === '2' ? 'selected' : ''}>Muc 2 (L7-8)</option>
            <option value="3" ${st.level === '3' ? 'selected' : ''}>Muc 3 (L8-9)</option>
          </select>
        </div>

        <div class="qcvn-export-bar">
          <div class="toolbar" style="margin:0;gap:6px">
            <span class="chip chip-blue">Gio xuat .DOCX: <strong>${selCount}</strong> bien</span>
            <button type="button" class="btn btn-sm btn-primary" data-act="qcvn_pick_top20">Chon 24 bien chuan Ma tran Thi 10</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_export_cheatsheet" ${st.exporting ? 'disabled' : ''}>&#x1F525; Xuat Cheat Sheet 36 Bien (1 To A4)</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_pick_filtered">Chon muc dang loc (${list.length})</button>
            ${selCount ? `<button type="button" class="btn btn-sm" data-act="qcvn_pick_clear">Bo chon het</button>` : ''}
          </div>
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <input class="input" style="flex:1 1 200px;padding:5px 8px;font-size:12.5px" placeholder="Thuong hieu chong photo (VD: Lop Tieng Anh Thay Tien - 09xx...)" value="${escHtml(cfg.brandText || '')}" data-in="qcvn_brand_input" />
            <select class="select" data-chg="qcvn_exp_ansmode">
              <option value="NONE" ${st.expAnsMode === 'NONE' ? 'selected' : ''}>Khong in dap an (Chong photo)</option>
              <option value="UPSIDE_DOWN" ${st.expAnsMode === 'UPSIDE_DOWN' ? 'selected' : ''}>Dap an chu nguoc 180° cuoi trang</option>
              <option value="SEPARATE_KEY" ${st.expAnsMode === 'SEPARATE_KEY' ? 'selected' : ''}>Tach trang Dap an + Synonyms (Ban GV)</option>
            </select>
            <select class="select" data-chg="qcvn_exp_cols">
              <option value="2" ${st.expCols === 2 ? 'selected' : ''}>2 Cot A4</option>
              <option value="1" ${st.expCols === 1 ? 'selected' : ''}>1 Cot</option>
            </select>
            <select class="select" data-chg="qcvn_exp_codes">
              ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${st.expCodes === n ? 'selected' : ''}>${n === 1 ? '1 Ma de' : `Tron ${n} Ma`}</option>`).join('')}
            </select>
          </div>
          ${window.QcvnHistory ? QcvnHistory.renderProtectionRowHtml(st, cfg) : ''}
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.expBw ? 'checked' : ''} data-chg="qcvn_exp_bw" /> In Den-Trang</label>
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.expFormula ? 'checked' : ''} data-chg="qcvn_exp_formula" /> Kem Hop Cong thuc</label>
            <label class="chip chip-warn" style="cursor:pointer"><input type="checkbox" ${st.expGuidedBlank ? 'checked' : ''} data-chg="qcvn_exp_blank" /> Khuyet tu khoa (Chong photo)</label>
            <button type="button" class="btn btn-primary btn-sm" data-act="qcvn_export_quiz" ${(selCount === 0 || st.exporting) ? 'disabled' : ''}>&#x2B07; Xuat De Trac Nghiem (.DOCX)</button>
            <button type="button" class="btn btn-ok btn-sm" data-act="qcvn_export_flash" ${(selCount === 0 || st.exporting) ? 'disabled' : ''}>&#x1F4CB; Xuat So Tay Song Ngu (.DOCX)</button>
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
                    <span class="chip">Muc ${escHtml(s.level)}</span>
                    ${(s.confuse && s.confuse.length) ? `<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px" data-act="qcvn_compare_pair" data-a="${escHtml(s.code)}" data-b="${escHtml(s.confuse[0])}">De nham: ${escHtml(s.confuse[0])}</button>` : ''}
                  </div>
                  <button type="button" class="btn btn-sm" data-act="qcvn_clone_mine" data-code="${escHtml(s.code)}">+ Luu Kho rieng</button>
                </div>
                <div class="sign-body">
                  <div class="qcvn-svg-wrap">${QcvnSvg.renderSvg(s, st.bwPreview)}</div>
                  <div style="flex:1;min-width:0">
                    ${hide
                      ? '<div class="chip chip-warn">Che do chieu lop: Dang an nghia, Synonyms &amp; dap an</div>'
                      : `<div class="qcvn-en">${escHtml(s.en)}</div>
                         <div class="qcvn-vi">${escHtml(s.vi)}</div>
                         ${(s.syn && s.syn.length) ? `<div class="syn-row">${s.syn.map((x) => `<span class="syn-tag">${escHtml(x)}</span>`).join('')}</div>` : ''}`}
                    <div style="margin-top:5px"><strong>${escHtml(s.stem)}</strong></div>
                    <div class="opts-grid" style="margin-top:3px">
                      ${['A', 'B', 'C', 'D'].map((k, idx) => `<div class="${(!hide && s.ans === k) ? 'opt-correct' : ''}">${k}. ${escHtml(s.opts[idx] || '')}</div>`).join('')}
                    </div>
                  </div>
                </div>
                ${!hide && s.trap ? `<div class="kpi-sub">Bay tu vung: ${escHtml(s.trap)}</div>` : ''}
              </div>`;
          }).join('') : '<div class="kpi-sub">Khong tim thay bien bao nao khop bo loc (hoac tat ca da duoc in cho lop nay).</div>'}
        </div>

        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="qcvn_page_prev" ${st.page <= 1 ? 'disabled' : ''}>Trang truoc</button>
          <span class="kpi-sub">Trang ${st.page} / ${totalPages} (${list.length} bien)</span>
          <button type="button" class="btn btn-sm" data-act="qcvn_page_next" ${st.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`;
  }

  async function runDocxExport(mode) {
    const picked = getSelectedSignObjects();
    if (!picked.length) { AppShell.toast('Hay chon it nhat 1 bien bao truoc khi xuat.', 'warn'); return; }
    const cfg = loadLocalCfg();
    const seatStamps = window.QcvnHistory ? QcvnHistory.getActiveStamps() : [];
    st.exporting = true;
    st.exportMsg = `Dang ket xuat 0/${picked.length} bien bao...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, code) => {
        st.exportMsg = `Dang ket xuat anh ${i}/${tot} (${code})...`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const opts = {
        bwMode: st.expBw, columns: st.expCols, codeCount: st.expCodes,
        ansMode: st.expAnsMode, includeFormula: st.expFormula,
        guidedBlank: st.expGuidedBlank, brandText: cfg.brandText || '',
        watermarkOn: Boolean(cfg.watermarkOn), seatStamps: seatStamps,
        classTag: st.classTag.trim(), formulas: st.formulas
      };
      const info = mode === 'flash'
        ? await QcvnHandbook.exportHandbookDocx(picked, opts, onStep)
        : await QcvnDocx.exportQuizDocx(picked, opts, onStep);

      if (st.autoRecPrint && st.classTag.trim() && window.QcvnHistory) {
        QcvnHistory.recordPrinted(st.classTag.trim(), picked.map((x) => x.code));
      }
      AppShell.toast(`Da tai ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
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
      AppShell.toast('Hay bam "Tat ca" de tai du 6 nhom truoc khi xuat Cheat Sheet.', 'warn');
      return;
    }
    st.exporting = true;
    st.exportMsg = `Dang dong goi 1-Page Cheat Sheet (${picked.length} bien)...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, code) => {
        st.exportMsg = `Cheat Sheet ${i}/${tot} (${code})...`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const info = await QcvnHandbook.exportCheatSheetDocx(
        picked, (st.manifest && st.manifest.confusion_pairs) || [],
        { bwMode: st.expBw, brandText: cfg.brandText || '', watermarkOn: Boolean(cfg.watermarkOn), formulas: st.formulas },
        onStep
      );
      AppShell.toast(`Da tai ${info.fileName} (${formatBytes(info.bytes)}) — in 2 mat = 1 to A4!`, 'ok');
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
      qcvn_exp_bw: (el) => { st.expBw = el.checked; },
      qcvn_exp_cols: (el) => { st.expCols = Number(el.value) || 2; },
      qcvn_exp_codes: (el) => { st.expCodes = Number(el.value) || 1; },
      qcvn_exp_ansmode: (el) => { st.expAnsMode = el.value; },
      qcvn_exp_formula: (el) => { st.expFormula = el.checked; },
      qcvn_exp_blank: (el) => { st.expGuidedBlank = el.checked; }
    },
    act: {
      qcvn_retry_load: () => { st.manifest = null; st.loadError = ''; AppShell.renderCurrentRoute(); },
      qcvn_set_group: (el) => { st.group = el.getAttribute('data-val'); st.sub = 'ALL'; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_toggle_bw: () => { st.bwPreview = !st.bwPreview; AppShell.renderCurrentRoute(); },
      qcvn_toggle_class: () => { st.classroomMode = !st.classroomMode; AppShell.renderCurrentRoute(); },
      qcvn_open_master_formula: () => QcvnModals.openMasterFormulaModal(st.formulas),
      qcvn_pick_top20: () => {
        st.selectedCodes.clear();
        const excl = window.QcvnHistory ? QcvnHistory.getPrintedSet(st.excludeClass) : new Set();
        const qQuotas = { P: 3, W: 3, R: 2, I: 1, S: 1 };
        const picked = [];
        Object.keys(qQuotas).forEach((gid) => {
          const arr = (st.cacheByGroup[gid] || []).filter((s) => s.freq === 3 && !excl.has(s.code));
          arr.slice(0, qQuotas[gid]).forEach((s) => { st.selectedCodes.add(s.code); picked.push(s); });
        });
        const pubAll = (st.cacheByGroup.PUB || []).filter((s) => s.freq === 3 && !excl.has(s.code));
        const pubSubs = { school_exam: 2, prohibit_pub: 2, park_env: 2, shop_dining: 1, transit_airport: 1, safety_hazard: 2, packaging_label: 2, door_office: 2 };
        Object.keys(pubSubs).forEach((sb) => {
          pubAll.filter((s) => s.sub === sb).slice(0, pubSubs[sb]).forEach((s) => { st.selectedCodes.add(s.code); picked.push(s); });
        });
        AppShell.renderCurrentRoute();
        AppShell.toast(`Da chon ${picked.length} bien ★★★ chuan Ma tran Thi 10!`, 'ok');
      },
      qcvn_export_cheatsheet: () => runCheatSheetExport(),
      qcvn_pick_filtered: () => {
        const list = getFiltered();
        list.forEach((s) => st.selectedCodes.add(s.code));
        AppShell.renderCurrentRoute();
        AppShell.toast(`Da them ${list.length} bien vao Gio xuat!`, 'ok');
      },
      qcvn_pick_clear: () => { st.selectedCodes.clear(); AppShell.renderCurrentRoute(); },
      qcvn_compare_pair: (el) => QcvnModals.openCompareModal(st.manifest, getSignByCode, st.bwPreview, el.getAttribute('data-a'), el.getAttribute('data-b')),
      qcvn_open_confuse_all: () => QcvnModals.openAllConfusionModal(st.manifest, getSignByCode, st.bwPreview),
      qcvn_clone_mine: (el) => QcvnModals.cloneToPersonalBank(getSignByCode(el.getAttribute('data-code'))),
      qcvn_export_quiz: () => runDocxExport('quiz'),
      qcvn_export_flash: () => runDocxExport('flash'),
      qcvn_page_prev: () => { if (st.page > 1) { st.page--; AppShell.renderCurrentRoute(); } },
      qcvn_page_next: () => { st.page++; AppShell.renderCurrentRoute(); }
    }
  });

  return { renderHtml, ensureLoaded };
})();

window.UiQcvnLib = UiQcvnLib;
