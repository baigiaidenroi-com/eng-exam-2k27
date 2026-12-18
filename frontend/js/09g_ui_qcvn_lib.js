/**
 * 09g_ui_qcvn_lib.js - QCVN 41:2024/BGTVT Smart Sign Library UI
 * Lazy-loads JSON per group (0 RAM bloat), 20-card pagination, Color/B&W toggle,
 * Classroom Quiz Mode (Hide/Show Answer), Confusion Pairs Modal, Selection Basket & Direct .DOCX Export.
 */

const UiQcvnLib = (function () {
  const PAGE_SZ = 20;
  const st = {
    manifest: null,
    cacheByGroup: {},
    loading: false,
    loadError: '',
    group: 'ALL',
    sub: 'ALL',
    freq: 'ALL',
    level: 'ALL',
    q: '',
    page: 1,
    bwPreview: false,
    classroomMode: false,
    selectedCodes: new Set(),
    expBw: true,
    expCols: 2,
    expCodes: 1,
    exporting: false,
    exportMsg: ''
  };

  async function ensureLoaded() {
    if (st.loading) return;
    if (!st.manifest) {
      st.loading = true;
      st.loadError = '';
      try {
        const res = await fetch('./data/qcvn_manifest.json?v=' + APP_CONFIG.VERSION);
        if (!res.ok) throw new Error('HTTP ' + res.status + ' khi tai qcvn_manifest.json');
        st.manifest = await res.json();
      } catch (err) {
        st.loadError = err.message || String(err);
        ObsLogger.logError('QCVN_MANIFEST', err);
        st.loading = false;
        AppShell.renderCurrentRoute();
        return;
      }
    }

    const groupsToLoad = (st.manifest.groups || []).filter((g) => g.ready && !st.cacheByGroup[g.id]);
    const targets = st.group === 'ALL'
      ? groupsToLoad
      : groupsToLoad.filter((g) => g.id === st.group);

    if (targets.length) {
      st.loading = true;
      try {
        for (let i = 0; i < targets.length; i++) {
          const g = targets[i];
          const r = await fetch('./' + g.file + '?v=' + APP_CONFIG.VERSION);
          if (!r.ok) throw new Error('HTTP ' + r.status + ' khi tai ' + g.file);
          st.cacheByGroup[g.id] = await r.json();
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
    return getAllLoadedSigns().filter((s) => {
      if (st.group !== 'ALL' && s.group !== st.group) return false;
      if (st.sub !== 'ALL' && s.sub !== st.sub) return false;
      if (st.freq !== 'ALL' && String(s.freq) !== st.freq) return false;
      if (st.level !== 'ALL' && String(s.level) !== st.level) return false;
      if (term) {
        const hay = [s.code, s.vi, s.en, s.trap, (s.opts || []).join(' ')].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function getSelectedSignObjects() {
    const all = getAllLoadedSigns();
    return all.filter((s) => st.selectedCodes.has(s.code));
  }

  function starsText(freq) {
    if (freq === 3) return '★★★ Hay thi';
    if (freq === 2) return '★★ Hay gap';
    return '★ Mo rong';
  }

  function renderHtml() {
    if (!st.manifest && !st.loadError) {
      ensureLoaded();
      return '<div class="panel">Dang tai thu vien bien bao chuan QCVN 41:2024/BGTVT...</div>';
    }
    if (st.loadError) {
      return `<div class="panel" style="border-color:var(--err)"><strong>Loi tai du lieu QCVN:</strong> ${escHtml(st.loadError)} <button type="button" class="btn btn-sm" data-act="qcvn_retry_load">Thu lai</button></div>`;
    }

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
            <h3 class="panel-title">Thu Vien Bien Bao Giao Thong Viet Nam (${escHtml(st.manifest.standard)})</h3>
            <div class="kpi-sub">Da san sang <strong>${allLoaded.length} bien bao chuan</strong> (Hinh Vector sac net + Tieng Anh + Dich Tieng Viet + 4 dap an A/B/C/D)</div>
          </div>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm ${st.bwPreview ? 'btn-primary' : ''}" data-act="qcvn_toggle_bw">
              ${st.bwPreview ? 'Xem Den-Trang (In an)' : 'Xem Mau QCVN'}
            </button>
            <button type="button" class="btn btn-sm ${st.classroomMode ? 'btn-primary' : ''}" data-act="qcvn_toggle_class">
              ${st.classroomMode ? 'Dang An Dap An (Chieu lop)' : 'An Dap An (Chieu lop)'}
            </button>
            <button type="button" class="btn btn-sm" data-act="qcvn_open_confuse_all">Cap De Nham (${(st.manifest.confusion_pairs || []).length})</button>
          </div>
        </div>

        <div class="qcvn-group-bar">
          <button type="button" class="qcvn-gpill ${st.group === 'ALL' ? 'active' : ''}" data-act="qcvn_set_group" data-val="ALL">
            Tat ca san co (${allLoaded.length})
          </button>
          ${groups.map((g) => {
            const cnt = st.cacheByGroup[g.id] ? st.cacheByGroup[g.id].length : 0;
            if (!g.ready) {
              return `<span class="qcvn-gpill disabled" title="Se bo sung trong ${escHtml(g.eta || 'ban sau')}">${escHtml(g.name_vi)} (${escHtml(g.eta || '')})</span>`;
            }
            return `<button type="button" class="qcvn-gpill ${st.group === g.id ? 'active' : ''}" style="--gp-col:${escHtml(g.color)}" data-act="qcvn_set_group" data-val="${escHtml(g.id)}">
              ${escHtml(g.name_vi)} (${cnt})
            </button>`;
          }).join('')}
        </div>

        <div class="toolbar" style="margin-top:8px">
          <input class="input input-grow" placeholder="Tim ma bien (VD: P.130, R.301), ten tieng Viet hoac tieng Anh..." value="${escHtml(st.q)}" data-in="qcvn_search" />
          ${subs.length ? `
            <select class="select" data-chg="qcvn_flt_sub">
              <option value="ALL" ${st.sub === 'ALL' ? 'selected' : ''}>Moi phan nhom con</option>
              ${subs.map((sb) => `<option value="${escHtml(sb.id)}" ${st.sub === sb.id ? 'selected' : ''}>${escHtml(sb.label)}</option>`).join('')}
            </select>` : ''}
          <select class="select" data-chg="qcvn_flt_freq">
            <option value="ALL" ${st.freq === 'ALL' ? 'selected' : ''}>Moi tan suat thi</option>
            <option value="3" ${st.freq === '3' ? 'selected' : ''}>★★★ Rat hay thi THCS</option>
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
            <button type="button" class="btn btn-sm" data-act="qcvn_pick_top20">Chon nhanh 24 bien ★★★ (Hon hop 6 nhom)</button>
            <button type="button" class="btn btn-sm" data-act="qcvn_pick_filtered">Chon ca danh sach loc (${list.length})</button>
            ${selCount ? `<button type="button" class="btn btn-sm" data-act="qcvn_pick_clear">Bo chon het</button>` : ''}
          </div>
          <div class="toolbar" style="margin:6px 0 0;gap:6px">
            <label class="chip" style="cursor:pointer"><input type="checkbox" ${st.expBw ? 'checked' : ''} data-chg="qcvn_exp_bw" /> In Den-Trang tiet kiem muc (bo tick = In Mau)</label>
            <select class="select" data-chg="qcvn_exp_cols">
              <option value="2" ${st.expCols === 2 ? 'selected' : ''}>2 Cot A4</option>
              <option value="1" ${st.expCols === 1 ? 'selected' : ''}>1 Cot chu to</option>
            </select>
            <select class="select" data-chg="qcvn_exp_codes">
              ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${st.expCodes === n ? 'selected' : ''}>${n === 1 ? '1 Ma de' : `Tron ${n} Ma de`}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary btn-sm" data-act="qcvn_export_quiz" ${(selCount === 0 || st.exporting) ? 'disabled' : ''}>
              &#x2B07; Xuat De Trac Nghiem A/B/C/D (.DOCX)
            </button>
            <button type="button" class="btn btn-ok btn-sm" data-act="qcvn_export_flash" ${(selCount === 0 || st.exporting) ? 'disabled' : ''}>
              &#x1F4CB; Xuat Bang Tra Cuu Song Ngu (.DOCX)
            </button>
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
                  <button type="button" class="btn btn-sm" data-act="qcvn_clone_mine" data-code="${escHtml(s.code)}" title="Luu ban sao vao Kho rieng Google Sheets de tuy chinh/tao bien the AI">+ Luu Kho rieng</button>
                </div>

                <div class="sign-body">
                  <div class="qcvn-svg-wrap">${QcvnSvg.renderSvg(s, st.bwPreview)}</div>
                  <div style="flex:1;min-width:0">
                    ${hide
                      ? '<div class="chip chip-warn">Che do chieu lop: Dang an ten Anh-Viet &amp; dap an</div>'
                      : `<div class="qcvn-en">${escHtml(s.en)}</div><div class="qcvn-vi">${escHtml(s.vi)}</div>`}
                    <div style="margin-top:5px"><strong>${escHtml(s.stem)}</strong></div>
                    <div class="opts-grid" style="margin-top:3px">
                      ${['A', 'B', 'C', 'D'].map((k, idx) => `<div class="${(!hide && s.ans === k) ? 'opt-correct' : ''}">${k}. ${escHtml(s.opts[idx] || '')}</div>`).join('')}
                    </div>
                  </div>
                </div>
                ${!hide && s.trap ? `<div class="kpi-sub">Ghi chu / Bay tu vung: ${escHtml(s.trap)}</div>` : ''}
              </div>`;
          }).join('') : '<div class="kpi-sub">Khong tim thay bien bao nao khop tu khoa loc.</div>'}
        </div>

        <div class="pager">
          <button type="button" class="btn btn-sm" data-act="qcvn_page_prev" ${st.page <= 1 ? 'disabled' : ''}>Trang truoc</button>
          <span class="kpi-sub">Trang ${st.page} / ${totalPages} (${list.length} bien)</span>
          <button type="button" class="btn btn-sm" data-act="qcvn_page_next" ${st.page >= totalPages ? 'disabled' : ''}>Trang sau</button>
        </div>
      </div>`;
  }

  function openCompareModal(codeA, codeB) {
    const sa = getSignByCode(codeA);
    const sb = getSignByCode(codeB);
    const pairNote = ((st.manifest && st.manifest.confusion_pairs) || []).find(
      (p) => (p.a === codeA && p.b === codeB) || (p.a === codeB && p.b === codeA)
    );
    const renderOne = (s, code) => s ? `
      <div class="merge-side">
        <div class="qcvn-svg-wrap">${QcvnSvg.renderSvg(s, st.bwPreview)}</div>
        <div style="flex:1">
          <span class="chip chip-blue">${escHtml(s.code)}</span>
          <div class="qcvn-en" style="margin-top:4px">${escHtml(s.en)}</div>
          <div class="qcvn-vi">${escHtml(s.vi)}</div>
          <div class="kpi-sub" style="margin-top:4px">${escHtml(s.trap || '')}</div>
        </div>
      </div>` : `<div class="merge-side"><div class="kpi-sub">Bien ${escHtml(code)} se co trong dot cap nhat tiep theo.</div></div>`;

    const body = `
      ${pairNote ? `<div class="panel" style="background:#fef3c7;border-color:#f59e0b;margin-bottom:10px"><strong>Diem khac biet cot loi:</strong> ${escHtml(pairNote.note)}</div>` : ''}
      <div class="merge-pair">${renderOne(sa, codeA)}${renderOne(sb, codeB)}</div>`;
    AppShell.openModal(`So Sanh Cap Bien De Nham: ${codeA} vs ${codeB}`, body, '<button type="button" class="btn" data-act="close_modal">Dong</button>');
  }

  function openAllConfusionModal() {
    const pairs = (st.manifest && st.manifest.confusion_pairs) || [];
    const body = pairs.map((p) => {
      const sa = getSignByCode(p.a);
      const sb = getSignByCode(p.b);
      return `
        <div class="merge-pair">
          <div style="grid-column:1/-1;font-size:12.5px"><strong>${escHtml(p.a)} vs ${escHtml(p.b)}:</strong> ${escHtml(p.note)}</div>
          <div class="merge-side">
            <div class="qcvn-svg-wrap" style="width:68px;min-width:68px;height:68px">${sa ? QcvnSvg.renderSvg(sa, st.bwPreview) : ''}</div>
            <div><strong>${escHtml(p.a)}</strong><div class="qcvn-en">${escHtml(sa ? sa.en : '')}</div><div class="qcvn-vi">${escHtml(sa ? sa.vi : '')}</div></div>
          </div>
          <div class="merge-side">
            <div class="qcvn-svg-wrap" style="width:68px;min-width:68px;height:68px">${sb ? QcvnSvg.renderSvg(sb, st.bwPreview) : ''}</div>
            <div><strong>${escHtml(p.b)}</strong><div class="qcvn-en">${escHtml(sb ? sb.en : '')}</div><div class="qcvn-vi">${escHtml(sb ? sb.vi : '')}</div></div>
          </div>
        </div>`;
    }).join('');
    AppShell.openModal('Cac Cap Bien Bao Hoc Sinh THCS Cuc De Nham', body, '<button type="button" class="btn" data-act="close_modal">Dong</button>');
  }

  async function cloneToPersonalBank(code) {
    const s = getSignByCode(code);
    if (!s) return;
    AppShell.toast(`Dang luu ${s.code} vao Kho rieng...`, 'info');
    const png = await QcvnSvg.renderSignToPng(s, true, 320);
    const driveId = await ApiSync.uploadSignImage(png.dataUrl, `qcvn_${s.code.replace(/[^a-zA-Z0-9]/g, '_')}.png`);
    const ts = nowGmt7();
    const aId = uid('SA');
    const assetObj = {
      Asset_ID: aId, Asset_Type: 'IMAGE_SIGN', Category: 'Traffic',
      Drive_Image_ID: driveId, Notice_Title: '', Notice_Body: '',
      Core_Meaning: `${s.en} (${s.vi})`, Image_PHash: '', Is_Vault_Std: '1',
      Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ qcvn_code: s.code, vi: s.vi })
    };
    const qObj = {
      Q_ID: uid('SQ'), Asset_ID: aId, Level_Tier: String(s.level || 2),
      Stem: s.stem, Opt_A: s.opts[0], Opt_B: s.opts[1], Opt_C: s.opts[2], Opt_D: s.opts[3],
      Answer: s.ans, Key_Trap: `${s.code}: ${s.vi} — ${s.trap}`,
      Verify_State: 'VERIFIED', Printed_Tags: '', Source_Ref: 'QCVN_41_2024_' + s.code,
      Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ qcvn_code: s.code })
    };
    await ApiSync.upsertAndCache('SIGN_ASSETS', [assetObj]);
    await ApiSync.upsertAndCache('SIGN_QUESTIONS', [qObj]);
    await AppShell.refreshFromStore();
    AppShell.toast(`Da luu ${s.code} (${s.vi}) vao Kho rieng!`, 'ok');
  }

  async function runDocxExport(mode) {
    const picked = getSelectedSignObjects();
    if (!picked.length) { AppShell.toast('Hay chon it nhat 1 bien bao truoc khi xuat.', 'warn'); return; }
    st.exporting = true;
    st.exportMsg = `Dang ket xuat 0/${picked.length} hinh bien bao...`;
    AppShell.renderCurrentRoute();
    try {
      const onStep = (i, tot, code) => {
        st.exportMsg = `Dang ket xuat anh ${i}/${tot} (${code})...`;
        const el = document.querySelector('.qcvn-export-bar .kpi-sub strong');
        if (el) el.textContent = st.exportMsg;
      };
      const opts = { bwMode: st.expBw, columns: st.expCols, codeCount: st.expCodes };
      const info = mode === 'flash'
        ? await QcvnDocx.exportBilingualFlashSheetDocx(picked, opts, onStep)
        : await QcvnDocx.exportQuizDocx(picked, opts, onStep);
      AppShell.toast(`Da tai ${info.fileName} (${formatBytes(info.bytes)})!`, 'ok');
    } finally {
      st.exporting = false;
      st.exportMsg = '';
      AppShell.renderCurrentRoute();
    }
  }

  AppShell.registerHandlers({
    inp: {
      qcvn_search: (el) => {
        st.q = el.value;
        st.page = 1;
        PerfCache.debounce('qcvn_search', () => AppShell.renderCurrentRoute(), 180);
      }
    },
    chg: {
      qcvn_flt_sub: (el) => { st.sub = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_flt_freq: (el) => { st.freq = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_flt_lvl: (el) => { st.level = el.value; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_toggle_pick: (el) => {
        const c = el.getAttribute('data-code');
        if (el.checked) st.selectedCodes.add(c);
        else st.selectedCodes.delete(c);
        AppShell.renderCurrentRoute();
      },
      qcvn_exp_bw: (el) => { st.expBw = el.checked; },
      qcvn_exp_cols: (el) => { st.expCols = Number(el.value) || 2; },
      qcvn_exp_codes: (el) => { st.expCodes = Number(el.value) || 1; }
    },
    act: {
      qcvn_retry_load: () => { st.manifest = null; st.loadError = ''; AppShell.renderCurrentRoute(); },
      qcvn_set_group: (el) => { st.group = el.getAttribute('data-val'); st.sub = 'ALL'; st.page = 1; AppShell.renderCurrentRoute(); },
      qcvn_toggle_bw: () => { st.bwPreview = !st.bwPreview; AppShell.renderCurrentRoute(); },
      qcvn_toggle_class: () => { st.classroomMode = !st.classroomMode; AppShell.renderCurrentRoute(); },
      qcvn_pick_top20: () => {
        const quotas = { P: 5, W: 5, R: 4, I: 3, S: 2, PUB: 5 };
        const picked = [];
        Object.keys(quotas).forEach((gid) => {
          const arr = (st.cacheByGroup[gid] || []).filter((s) => s.freq === 3);
          arr.slice(0, quotas[gid]).forEach((s) => { st.selectedCodes.add(s.code); picked.push(s); });
        });
        AppShell.renderCurrentRoute();
        AppShell.toast(`Da chon ${picked.length} bien ★★★ hon hop du 6 nhom vao Gio xuat!`, 'ok');
      },
      qcvn_pick_filtered: () => {
        const list = getFiltered();
        list.forEach((s) => st.selectedCodes.add(s.code));
        AppShell.renderCurrentRoute();
        AppShell.toast(`Da them ${list.length} bien vao Gio xuat!`, 'ok');
      },
      qcvn_pick_clear: () => { st.selectedCodes.clear(); AppShell.renderCurrentRoute(); },
      qcvn_compare_pair: (el) => openCompareModal(el.getAttribute('data-a'), el.getAttribute('data-b')),
      qcvn_open_confuse_all: () => openAllConfusionModal(),
      qcvn_clone_mine: (el) => cloneToPersonalBank(el.getAttribute('data-code')),
      qcvn_export_quiz: () => runDocxExport('quiz'),
      qcvn_export_flash: () => runDocxExport('flash'),
      qcvn_page_prev: () => { if (st.page > 1) { st.page--; AppShell.renderCurrentRoute(); } },
      qcvn_page_next: () => { st.page++; AppShell.renderCurrentRoute(); }
    }
  });

  return { renderHtml, ensureLoaded };
})();

window.UiQcvnLib = UiQcvnLib;
