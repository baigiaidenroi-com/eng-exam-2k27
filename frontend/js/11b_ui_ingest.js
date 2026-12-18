/**
 * 11b_ui_ingest.js - Tab 3: Bulk Drop-Zone (PDF/DOCX/Images/ZIP), Checkpoint Progress,
 * Error Quarantine, Web Clipper Bookmarklet, Google Dorks 1-Click & RSS Radar
 */

const UiIngest = (function () {
  const DORK_PRESETS = [
    {
      title: 'San Bien bao PDF/DOCX (Lop 8-9 Global Success)',
      query: '("What does the sign say" OR "What does the notice say") ("Global Success" OR "tieng anh 9" OR "tieng anh 8") (filetype:pdf OR filetype:docx)'
    },
    {
      title: 'San Bien bao kho VnDoc / VietJack / Loigiaihay',
      query: '("What does the sign say" OR "What does this sign mean") (site:vndoc.com OR site:vietjack.com OR site:loigiaihay.com)'
    },
    {
      title: 'San Tu dien TP.HCM 2-3 tu (PDF/DOCX)',
      query: '("Look at the entry of the word" OR "Use what you can get from the entry") ("two or three words" OR "tieng anh 9") (filetype:pdf OR filetype:docx)'
    },
    {
      title: 'San kho Google Drive Giao vien THCS',
      query: 'site:drive.google.com ("bien bao" OR "tu dien" OR "entry of the word") ("tieng anh 9" OR "tuyen sinh 10")'
    }
  ];

  const BOOKMARKLET_SNIPPET = "javascript:(function(){var t=(window.getSelection().toString()||document.body.innerText||'').slice(0,12000);navigator.clipboard.writeText('SOURCE: '+location.href+'\\n'+t).then(function(){alert('Da hut '+t.length+' ky tu de thi! Dan vao ENG-EXAM STUDIO -> Nhap & Radar.');});})();";

  let pendingResume = null;
  let quarantineCache = [];

  function renderProgressInner(st) {
    if (!st || (!st.running && st.phase === 'IDLE')) {
      return '<div class="kpi-sub">Hang doi dang ranh. Tha file PDF, DOCX, Anh hoac ZIP vao khung tren de bat dau.</div>';
    }
    return `
      <div class="batch-box">
        <div class="panel-head" style="margin-bottom:4px">
          <strong>Tien trinh Lo ${escHtml(st.activeJobId || '')} &middot; <span class="chip chip-blue">${escHtml(st.phase)}</span></strong>
          <span><strong>${st.pct}%</strong> (${st.done}/${st.total} muc)</span>
        </div>
        <div class="progress-wrap"><div class="progress-fill" style="width:${st.pct}%"></div></div>
        <div class="batch-stats">
          <span>Dung luong: <strong>${formatBytes(st.totalBytes)}</strong></span>
          <span>ETA: <strong>${st.etaSec > 0 ? formatEta(st.etaSec) : '--'}</strong></span>
          <span>${escHtml(st.lastItemNote || '')}</span>
        </div>
        ${st.running ? `
          <div class="toolbar" style="margin:8px 0 0">
            ${st.paused
              ? `<button type="button" class="btn btn-sm btn-ok" data-act="batch_resume_active">Tiep tuc</button>`
              : `<button type="button" class="btn btn-sm" data-act="batch_pause">Tam dung</button>`}
            <button type="button" class="btn btn-sm btn-err" data-act="batch_stop">Dung han</button>
          </div>` : ''}
      </div>`;
  }

  function updateLiveProgressDom(st) {
    const host = document.getElementById('batch-progress-host');
    if (host) host.innerHTML = renderProgressInner(st);
  }

  function bindDropZoneEvents(main) {
    const dz = main.querySelector('#bulk-drop-zone');
    const fi = main.querySelector('#bulk-file-input');
    if (!dz || !fi) return;

    dz.addEventListener('dragover', (ev) => { ev.preventDefault(); dz.classList.add('drag-over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dz.classList.remove('drag-over');
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
        BatchEngine.enqueueDroppedFiles(ev.dataTransfer.files).catch((err) => {
          ObsLogger.logError('DROP_ENQUEUE', err);
          AppShell.toast('Loi nap tep: ' + err.message, 'err');
        });
      }
    });
  }

  async function refreshAuxiliaryState() {
    pendingResume = await BatchEngine.checkPendingResume();
    quarantineCache = await IDBStore.getAll('QUARANTINE');
  }

  function render(main, appState) {
    const cfg = loadLocalCfg();
    const sources = appState.data.sourceHub || [];
    const st = BatchEngine.getQueueStatus();

    main.innerHTML = `
      ${pendingResume && !st.running ? `
        <div class="panel" style="border-color:#f59e0b;background:#fffbeb">
          <div class="panel-head" style="margin-bottom:4px">
            <strong>Phat hien Lo Checkpoint do dang: ${escHtml(pendingResume.job.job_id)}</strong>
            <div class="toolbar" style="margin:0">
              <button type="button" class="btn btn-sm btn-primary" data-act="batch_resume_saved" data-id="${escHtml(pendingResume.job.job_id)}">Tiep tuc (${pendingResume.remaining}/${pendingResume.total} muc con lai)</button>
              <button type="button" class="btn btn-sm" data-act="batch_discard_saved" data-id="${escHtml(pendingResume.job.job_id)}">Bo lo cu</button>
            </div>
          </div>
          <div class="kpi-sub">Tao luc ${escHtml(pendingResume.job.created_at)} &middot; Da boc ${pendingResume.job.extracted_signs || 0} Bien bao, ${pendingResume.job.extracted_dicts || 0} Tu dien.</div>
        </div>` : ''}

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">1. Hop Tha Da Dinh Dang (Bulk Drop-Zone &middot; RAM Thap)</h3>
          <span class="chip chip-ok">PDF / DOCX / PNG / JPG / ZIP</span>
        </div>
        <div class="drop-zone" id="bulk-drop-zone" data-act="dropzone_trigger_pick">
          <div class="drop-zone-title">Keo tha 1 hoac nhieu file De thi vao day (hoac Bam de chon)</div>
          <div class="drop-zone-sub">PDF tu loc trang chua tu khoa (tiet kiem &gt;80% quota AI) &middot; DOCX trich anh goc sac net &middot; Tu dong cat B&amp;W + chong trung pHash</div>
          <input type="file" id="bulk-file-input" class="hidden" multiple accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.zip" data-chg="dropzone_files_picked" />
        </div>
        <div class="toolbar" style="margin-top:8px">
          <label><input type="checkbox" ${cfg.skipDupFileHash ? 'checked' : ''} data-chg="batch_cfg_skipdup" /> Tu dong chan file trung van tay SHA-256</label>
          <label>Nhip nghi AI chong 429:
            <select class="select" data-chg="batch_cfg_delay">
              ${[3, 4.5, 6, 8].map((s) => `<option value="${s}" ${Number(cfg.batchDelaySec || 4.5) === s ? 'selected' : ''}>${s} giay/muc</option>`).join('')}
            </select>
          </label>
        </div>
        <div id="batch-progress-host">${renderProgressInner(st)}</div>
      </div>

      ${quarantineCache.length ? `
        <div class="panel" style="border-color:#fca5a5">
          <div class="panel-head">
            <h3 class="panel-title" style="color:var(--err)">Khu Cach Ly Loi Rieng (${quarantineCache.length} muc)</h3>
            <div class="toolbar" style="margin:0">
              <button type="button" class="btn btn-sm btn-primary" data-act="batch_retry_quarantine">Chay lai tat ca muc loi</button>
              <button type="button" class="btn btn-sm" data-act="batch_clear_quarantine">Xoa khu cach ly</button>
            </div>
          </div>
          ${quarantineCache.map((q) => `
            <div class="quarantine-row">
              <div><strong>${escHtml(q.label)}</strong> <span class="kpi-sub">(${escHtml(q.time)})</span><div style="color:var(--err)">${escHtml(q.error)}</div></div>
            </div>`).join('')}
        </div>` : ''}

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">2. Dan Nhanh Tu Web / Facebook &amp; Web Clipper 1-Click</h3>
          <button type="button" class="btn btn-sm" data-act="clip_copy_bm">Copy ma Bookmarklet 1-Click</button>
        </div>
        <div class="field">
          <textarea class="textarea" id="quick-clip-text" placeholder="Dan doan de thi copy tu Web/Facebook (co cau Bien bao/Thong bao hoac Tu dien) -> AI Smart Slicer tu loc sach 2 dang bai..."></textarea>
        </div>
        <div class="toolbar" style="margin-top:8px;margin-bottom:0">
          <input class="input input-grow" id="quick-clip-src" placeholder="Ten nguon (VD: De thi Thu Duc 2026)" />
          <button type="button" class="btn btn-primary" data-act="clip_run_ai">AI Boc tach ngay</button>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">3. Bang Phong Google Dorks 1-Click &amp; Radar RSS (0 Dong)</h3>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm" data-act="rss_config_open">Cau hinh RSS</button>
            <button type="button" class="btn btn-sm btn-primary" data-act="rss_run_now">Quet RSS ngay</button>
          </div>
        </div>
        <div class="dork-grid" style="margin-bottom:10px">
          ${DORK_PRESETS.map((d, idx) => `
            <div class="dork-card">
              <strong>${escHtml(d.title)}</strong>
              <div class="dork-query">${escHtml(d.query)}</div>
              <div class="toolbar" style="margin:0">
                <button type="button" class="btn btn-sm btn-primary" data-act="dork_open" data-idx="${idx}">Mo Google Search</button>
                <button type="button" class="btn btn-sm" data-act="dork_copy" data-idx="${idx}">Copy</button>
              </div>
            </div>`).join('')}
        </div>
        <div style="overflow-x:auto">
          <table class="data-table">
            <thead><tr><th>Thoi gian</th><th>Nguon / Tep da xu ly</th><th>Loai</th><th>Ket qua</th><th>Link</th></tr></thead>
            <tbody>
              ${sources.length ? sources.slice(0, 20).map((s) => `
                <tr>
                  <td>${escHtml(s.Updated_At)}</td><td>${escHtml(s.Title_Or_Name)}</td>
                  <td><span class="chip">${escHtml(s.Source_Type)}</span></td>
                  <td><span class="chip chip-blue">${escHtml(s.Status)} (${escHtml(s.Extracted_Count || '0')})</span></td>
                  <td>${s.Url ? `<a href="${escHtml(s.Url)}" target="_blank" rel="noopener">Mo</a>` : '-'}</td>
                </tr>`).join('') : '<tr><td colspan="5" class="kpi-sub">Chua co lich su nguon nao.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    bindDropZoneEvents(main);
    refreshAuxiliaryState().then(() => {
      const hasChange = (pendingResume && !main.textContent.includes(pendingResume.job.job_id)) ||
        (quarantineCache.length > 0 && !main.textContent.includes('Khu Cach Ly Loi'));
      if (hasChange && AppShell.state.route === 'ingest') render(main, AppShell.state);
    }).catch((err) => ObsLogger.logError('INGEST_AUX', err));
  }

  BatchEngine.setOnProgress((st) => {
    updateLiveProgressDom(st);
    if (!st.running && AppShell.state.route === 'ingest') {
      refreshAuxiliaryState().then(() => AppShell.renderCurrentRoute())
        .catch((err) => ObsLogger.logError('INGEST_RELOAD', err));
    }
  });

  AppShell.registerRoute('ingest', render);
  AppShell.registerHandlers({
    chg: {
      dropzone_files_picked: async (el) => {
        if (el.files && el.files.length) {
          await BatchEngine.enqueueDroppedFiles(el.files);
          el.value = '';
        }
      },
      batch_cfg_skipdup: (el) => saveLocalCfg({ skipDupFileHash: el.checked }),
      batch_cfg_delay: (el) => saveLocalCfg({ batchDelaySec: Number(el.value) || 4.5 })
    },
    act: {
      dropzone_trigger_pick: () => {
        const fi = document.getElementById('bulk-file-input');
        if (fi) fi.click();
      },
      batch_pause: () => BatchEngine.pause(),
      batch_resume_active: () => BatchEngine.resumeJob(BatchEngine.getQueueStatus().activeJobId),
      batch_stop: () => BatchEngine.stop(),
      batch_resume_saved: (el) => BatchEngine.resumeJob(el.getAttribute('data-id')),
      batch_discard_saved: async (el) => {
        await BatchEngine.discardPendingJob(el.getAttribute('data-id'));
        pendingResume = null;
        AppShell.renderCurrentRoute();
        AppShell.toast('Da bo lo Checkpoint cu.', 'info');
      },
      batch_retry_quarantine: () => BatchEngine.retryQuarantineAll(),
      batch_clear_quarantine: async () => {
        await BatchEngine.clearQuarantine();
        quarantineCache = [];
        AppShell.renderCurrentRoute();
        AppShell.toast('Da xoa sach khu cach ly loi.', 'ok');
      },
      clip_copy_bm: async () => {
        await navigator.clipboard.writeText(BOOKMARKLET_SNIPPET);
        AppShell.toast('Da copy ma Bookmarklet! Tao dau trang moi tren trinh duyet va dan vao o URL.', 'ok');
      },
      clip_run_ai: async () => {
        const ta = document.getElementById('quick-clip-text');
        const src = document.getElementById('quick-clip-src');
        await BatchEngine.enqueueQuickText(ta ? ta.value : '', src && src.value.trim() ? src.value.trim() : 'WEB_CLIP');
      },
      dork_open: (el) => {
        const d = DORK_PRESETS[Number(el.getAttribute('data-idx'))];
        if (d) window.open('https://www.google.com/search?q=' + encodeURIComponent(d.query), '_blank', 'noopener');
      },
      dork_copy: async (el) => {
        const d = DORK_PRESETS[Number(el.getAttribute('data-idx'))];
        if (!d) return;
        await navigator.clipboard.writeText(d.query);
        AppShell.toast('Da copy cau lenh Google Dork!', 'ok');
      },
      rss_config_open: async () => {
        let curFeeds = [];
        try { const r = await ApiSync.callGas('get_rss_feeds', {}); curFeeds = (r.data && r.data.feeds) || []; }
        catch (err) { AppShell.toast('Chua tai duoc RSS tu GAS: ' + err.message, 'warn'); }
        AppShell.openModal('Cau hinh Link Google Alerts RSS', `
          <div class="field"><label>Moi dong 1 link RSS (lay tu google.com/alerts -> Deliver to: RSS feed)</label>
            <textarea class="textarea" id="rss-feeds-ta" style="min-height:140px">${escHtml(curFeeds.join('\n'))}</textarea>
          </div>`, `
          <button type="button" class="btn" data-act="close_modal">Huy</button>
          <button type="button" class="btn btn-primary" data-act="rss_save_feeds">Luu RSS len GAS</button>`);
      },
      rss_save_feeds: async () => {
        const ta = document.getElementById('rss-feeds-ta');
        const feeds = (ta ? ta.value : '').split('\n').map((s) => s.trim()).filter(Boolean);
        await ApiSync.callGas('save_rss_feeds', { feeds });
        AppShell.closeModal();
        AppShell.toast('Da luu ' + feeds.length + ' link RSS len GAS!', 'ok');
      },
      rss_run_now: async () => {
        AppShell.toast('Dang quet Google Alerts RSS tren GAS...', 'info');
        const r = await ApiSync.callGas('run_rss_radar', {}, 45000);
        await ApiSync.syncDelta(false);
        await AppShell.refreshFromStore();
        AppShell.toast(`Quet xong ${r.data.scanned || 0} muc, them ${r.data.added || 0} link moi.`, 'ok');
      }
    }
  });
})();
