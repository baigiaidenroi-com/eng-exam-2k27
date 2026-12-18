/**
 * 12b_health_backup.js - Bank Health Check Dashboard (Missing Img, Option Balance, Dup Opts, A/B/C/D Skew,
 * 4-Layer Dict & 3-Axis Level Fit) + Full .ZIP Backup & Chunked Restore (Merge / Replace)
 */

const HealthBackup = (function () {
  let restorePreview = null;

  function runHealthAudit(data) {
    const aMap = PerfCache.getAssetMap(data);
    const vMap = PerfCache.getDictValidationMap(data);
    const signs = data.signQuestions || [];
    const dicts = data.dictQuestions || [];

    const missingImg = [];
    const missingTrap = [];
    const conflicts = [];
    const dupOpts = [];
    const lenSkew = [];
    const dist = { A: 0, B: 0, C: 0, D: 0 };

    for (let i = 0; i < signs.length; i++) {
      const q = signs[i];
      const a = aMap[q.Asset_ID];
      if (a && a.Asset_Type === 'IMAGE_SIGN' && !a.Drive_Image_ID) missingImg.push(q.Q_ID);
      if (!String(q.Key_Trap || '').trim()) missingTrap.push(q.Q_ID);
      if (q.Verify_State === 'CONFLICT') conflicts.push(q.Q_ID);
      if (dist[q.Answer] !== undefined) dist[q.Answer]++;

      const opts = ['A', 'B', 'C', 'D'].map((k) => String(q['Opt_' + k] || '').trim());
      const normSet = new Set(opts.map((o) => o.toLowerCase()).filter(Boolean));
      if (normSet.size < 4) dupOpts.push(q.Q_ID);

      const ansIdx = ['A', 'B', 'C', 'D'].indexOf(q.Answer);
      if (ansIdx !== -1) {
        const rightLen = opts[ansIdx].length;
        const others = opts.filter((_, idx) => idx !== ansIdx).map((o) => o.length);
        const avgOther = others.reduce((s, n) => s + n, 0) / Math.max(1, others.length);
        if (rightLen > 32 && avgOther > 8 && rightLen > avgOther * 1.8) lenSkew.push(q.Q_ID);
      }
    }

    const dictInvalid = [];
    const dictOverLevel = [];
    const coveredSet = new Set();
    for (let j = 0; j < dicts.length; j++) {
      const dq = dicts[j];
      const v = vMap[dq.DQ_ID];
      if (v && !v.ok) dictInvalid.push(dq.DQ_ID);
      if (v && v.levelFit && !v.levelFit.fit) dictOverLevel.push(dq.DQ_ID);
      coveredSet.add(dq.Grade + '_' + dq.Unit);
    }

    const nearDups = PerfCache.getNearDupPairsCached(data).length;
    const totalSigns = signs.length;
    const distSkew = totalSigns >= 12 && ['A', 'B', 'C', 'D'].some((k) => {
      const pct = (dist[k] / totalSigns) * 100;
      return pct < 15 || pct > 35;
    });

    const criticalCount = missingImg.length + conflicts.length + dupOpts.length + dictInvalid.length;
    return {
      totalSigns, totalDicts: dicts.length, missingImg, missingTrap, conflicts,
      dupOpts, lenSkew, dist, distSkew, dictInvalid, dictOverLevel,
      coveredUnits: coveredSet.size, nearDups, criticalCount
    };
  }

  function renderHealthHtml(data) {
    const h = runHealthAudit(data);
    const cardCls = (n, severe) => n === 0 ? 'ok' : (severe ? 'err' : 'warn');
    return `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">5. Bang Kiem Tra Suc Khoe Kho De (Health Check)</h3>
          <span class="chip ${h.criticalCount === 0 ? 'chip-ok' : 'chip-err'}">
            ${h.criticalCount === 0 ? 'KHO SACH & SAN SANG IN' : (h.criticalCount + ' loi can xu ly')}
          </span>
        </div>

        <div class="hc-grid">
          <div class="hc-card ${cardCls(h.missingImg.length + h.dupOpts.length, true)}">
            <strong>Bien bao loi ky thuat</strong>
            <div class="kpi-sub">Thieu anh Drive: <strong>${h.missingImg.length}</strong> &middot; Trung phuong an A-D: <strong>${h.dupOpts.length}</strong></div>
            ${(h.missingImg.length + h.dupOpts.length) ? `<button type="button" class="btn btn-sm" data-act="hc_show_sign_issues" data-kind="tech">Xem &amp; Sua ngay</button>` : '<span class="chip chip-ok">0 loi</span>'}
          </div>
          <div class="hc-card ${cardCls(h.conflicts.length, true)}">
            <strong>Lech dap an Nguon vs AI</strong>
            <div class="kpi-sub">So cau CONFLICT cho phan xu: <strong>${h.conflicts.length}</strong></div>
            ${h.conflicts.length ? `<button type="button" class="btn btn-sm btn-err" data-act="hc_jump_conflict">Loc cau CONFLICT</button>` : '<span class="chip chip-ok">0 lech</span>'}
          </div>
          <div class="hc-card ${cardCls(h.lenSkew.length + h.missingTrap.length, false)}">
            <strong>Chat luong nhieu &amp; Ban GV</strong>
            <div class="kpi-sub">Dap an dung qua dai: <strong>${h.lenSkew.length}</strong> &middot; Thieu Key_Trap: <strong>${h.missingTrap.length}</strong></div>
            ${h.lenSkew.length ? `<button type="button" class="btn btn-sm" data-act="hc_show_sign_issues" data-kind="skew">Xem cau lech do dai</button>` : '<span class="chip chip-ok">Can bang tot</span>'}
          </div>
          <div class="hc-card ${cardCls(h.nearDups, false)}">
            <strong>Nghi trung Bien bao (&ge;75%)</strong>
            <div class="kpi-sub">So cap nghi trung: <strong>${h.nearDups}</strong></div>
            ${h.nearDups ? `<button type="button" class="btn btn-sm" data-act="sign_merge_open">Mo Phan xu trung</button>` : '<span class="chip chip-ok">0 trung lap</span>'}
          </div>
          <div class="hc-card ${cardCls(h.dictInvalid.length, true)}">
            <strong>Tu dien rot chuan 4 lop</strong>
            <div class="kpi-sub">Sai 2-3 tu / Khong khop Entry / Loi IPA: <strong>${h.dictInvalid.length}</strong></div>
            ${h.dictInvalid.length ? `<button type="button" class="btn btn-sm btn-err" data-act="hc_jump_dict_warn">Loc cau loi 4 lop</button>` : '<span class="chip chip-ok">100% dat chuan</span>'}
          </div>
          <div class="hc-card ${cardCls(h.dictOverLevel.length, false)}">
            <strong>Phu song &amp; Phan cap 6-9</strong>
            <div class="kpi-sub">Da phu: <strong>${h.coveredUnits}/48 Unit</strong> &middot; Canh bao vuot cap: <strong>${h.dictOverLevel.length}</strong></div>
            <button type="button" class="btn btn-sm" data-act="hc_jump_dict_matrix">Mo Ban do 48 Unit</button>
          </div>
        </div>

        <div style="margin-top:6px">
          <div class="kpi-label" style="margin-bottom:4px">
            Can bang ty le dap an A / B / C / D (${h.totalSigns} cau Bien bao)
            ${h.distSkew ? ' <span class="chip chip-warn">Lech ty le (&lt;15% hoac &gt;35%)</span>' : ''}
          </div>
          ${['A', 'B', 'C', 'D'].map((k) => {
            const cnt = h.dist[k];
            const pct = h.totalSigns ? Math.round((cnt / h.totalSigns) * 100) : 0;
            const warn = h.totalSigns >= 12 && (pct < 15 || pct > 35);
            return `<div class="dist-bar-row"><strong>${k}</strong><div class="dist-track"><div class="dist-fill ${warn ? 'warn' : ''}" style="width:${pct}%"></div></div><span>${cnt} (${pct}%)</span></div>`;
          }).join('')}
        </div>
      </div>`;
  }

  async function downloadFullBackupZip(includeImages) {
    const data = AppShell.state.data;
    const cfg = loadLocalCfg();
    const files = [
      {
        path: 'backup_meta.json',
        text: JSON.stringify({
          app: APP_CONFIG.APP_ID, version: APP_CONFIG.VERSION,
          exported_at: nowGmt7(), include_images: Boolean(includeImages)
        }, null, 2)
      },
      {
        path: 'eng_exam_studio_backup.json',
        text: JSON.stringify(Object.assign({}, data, { exportPresets: cfg.exportPresets || [], brandText: cfg.brandText || '', qcvnPrintHistory: window.QcvnHistory ? QcvnHistory.loadHistory() : {} }), null, 2)
      }
    ];
    if (includeImages) {
      const blobs = await IDBStore.getAll('IMAGE_BLOBS');
      files.push({ path: 'image_blobs.json', text: JSON.stringify(blobs) });
    }
    const blob = ZipEngine.buildStoreZip(files, 'application/zip');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eng-exam-studio-backup-${nowGmt7().replace(/[\/:\s]/g, '-')}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    ObsLogger.logActivity('BACKUP_ZIP', `Da xuat sao luu ZIP (${formatBytes(blob.size)}, anh=${includeImages}).`);
    AppShell.toast(`Da tai tep sao luu .ZIP (${formatBytes(blob.size)})!`, 'ok');
  }

  async function inspectRestoreZip(file) {
    const ab = await file.arrayBuffer();
    const entries = await ZipEngine.unzipBytes(new Uint8Array(ab), true);
    const mainEntry = entries.find((e) => e.path.endsWith('eng_exam_studio_backup.json'));
    if (!mainEntry) throw new Error('Tep ZIP khong chua eng_exam_studio_backup.json hop le.');
    const dec = new TextDecoder('utf-8');
    const payload = JSON.parse(dec.decode(mainEntry.bytes));
    const blobEntry = entries.find((e) => e.path.endsWith('image_blobs.json'));
    const blobs = blobEntry ? JSON.parse(dec.decode(blobEntry.bytes)) : [];
    restorePreview = { fileName: file.name, payload, blobs };

    const body = `
      <div><strong>Tep sao luu:</strong> ${escHtml(file.name)}</div>
      <div class="kpi-sub" style="margin:6px 0">
        Sign Assets: <strong>${(payload.signAssets || []).length}</strong> &middot;
        Sign Questions: <strong>${(payload.signQuestions || []).length}</strong> &middot;
        Dict Entries: <strong>${(payload.dictEntries || []).length}</strong> &middot;
        Dict Questions: <strong>${(payload.dictQuestions || []).length}</strong> &middot;
        Syllabus: <strong>${(payload.vocabSyllabus || []).length}</strong> &middot;
        Anh offline: <strong>${blobs.length}</strong>
      </div>
      <div class="form-grid" style="margin-top:8px">
        <div class="field"><label>Che do khoi phuc</label>
          <select class="select" id="restore-mode-sel">
            <option value="merge">Gop vao kho hien tai (An toan - giu ban moi hon)</option>
            <option value="replace">Ghi de sach kho cuc bo (Xoa du lieu tam truoc khi nap)</option>
          </select>
        </div>
        <label><input type="checkbox" id="restore-sync-gas" checked /> Tu dong day nguoc len Google Sheets (chia lo 50 dong/luot)</label>
      </div>`;
    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="sys_restore_commit">Thuc hien Khoi phuc</button>`;
    AppShell.openModal('Khoi Phuc Kho De Tu Tep .ZIP', body, foot);
  }

  async function commitRestore() {
    if (!restorePreview) return;
    const mode = document.getElementById('restore-mode-sel').value;
    const syncGas = document.getElementById('restore-sync-gas').checked;
    const p = restorePreview.payload;
    const blobs = restorePreview.blobs || [];

    const tablePairs = [
      ['SIGN_ASSETS', p.signAssets || []],
      ['SIGN_QUESTIONS', p.signQuestions || []],
      ['DICT_ENTRIES', p.dictEntries || []],
      ['DICT_QUESTIONS', p.dictQuestions || []],
      ['VOCAB_SYLLABUS', p.vocabSyllabus || []],
      ['SOURCE_HUB', p.sourceHub || []]
    ];

    if (mode === 'replace') {
      for (let i = 0; i < tablePairs.length; i++) await IDBStore.clearStore(tablePairs[i][0]);
    }
    for (let i = 0; i < tablePairs.length; i++) {
      const [tbl, rows] = tablePairs[i];
      if (!rows.length) continue;
      await IDBStore.putMany(tbl, rows);
      if (syncGas) {
        const cfg = loadLocalCfg();
        if (cfg.gasUrl && cfg.appKey) {
          for (let off = 0; off < rows.length; off += 50) {
            await ApiSync.callGas('batch_upsert', { table: tbl, items: rows.slice(off, off + 50) }, 45000);
          }
        }
      }
    }
    if (blobs.length) await IDBStore.putMany('IMAGE_BLOBS', blobs);
    if (Array.isArray(p.exportPresets) && p.exportPresets.length) saveLocalCfg({ exportPresets: p.exportPresets });
    if (p.brandText) saveLocalCfg({ brandText: p.brandText });
    if (p.qcvnPrintHistory && window.QcvnHistory) QcvnHistory.saveHistory(p.qcvnPrintHistory);

    restorePreview = null;
    AppShell.closeModal();
    await AppShell.refreshFromStore();
    ObsLogger.logActivity('RESTORE_ZIP', `Khoi phuc thanh cong (${mode}, syncGas=${syncGas}).`);
    AppShell.toast('Khoi phuc du lieu tu .ZIP thanh cong!', 'ok');
  }

  AppShell.registerHandlers({
    chg: {
      sys_restore_pick: async (el) => {
        const f = el.files && el.files[0];
        if (!f) return;
        await inspectRestoreZip(f);
        el.value = '';
      }
    },
    act: {
      hc_jump_conflict: () => { UiSigns.setFilter({ state: 'CONFLICT' }); AppShell.setRoute('signs'); },
      hc_jump_dict_warn: () => { UiDict.setFilter({ valid: 'WARN', view: 'list' }); AppShell.setRoute('dict'); },
      hc_jump_dict_matrix: () => { UiDict.setFilter({ view: 'matrix' }); AppShell.setRoute('dict'); },
      hc_show_sign_issues: (el) => {
        const kind = el.getAttribute('data-kind');
        const h = runHealthAudit(AppShell.state.data);
        const ids = kind === 'skew' ? h.lenSkew : h.missingImg.concat(h.dupOpts);
        const body = ids.length ? ids.slice(0, 30).map((id) => `
          <div class="toolbar" style="justify-content:space-between;border-bottom:1px solid var(--border);padding:4px 0;margin:0">
            <span><strong>${escHtml(id)}</strong></span>
            <button type="button" class="btn btn-sm btn-primary" data-act="sign_open_edit" data-id="${escHtml(id)}">Sua cau nay</button>
          </div>`).join('') : '<div class="chip chip-ok">Khong con cau loi nao.</div>';
        AppShell.openModal('Danh Sach Cau Bien Bao Can Sua', body, '<button type="button" class="btn" data-act="close_modal">Dong</button>');
      },
      sys_backup_zip_full: () => {
        const inc = document.getElementById('chk-backup-imgs');
        return downloadFullBackupZip(Boolean(inc && inc.checked));
      },
      sys_restore_commit: () => commitRestore()
    }
  });

  return { runHealthAudit, renderHealthHtml };
})();

window.HealthBackup = HealthBackup;
