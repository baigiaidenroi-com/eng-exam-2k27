/**
 * 12_ui_system.js - Zero-Setup First System Tab:
 * Brand-Lock Anti-Photocopy, Mobile 1-Click ZIP Updater, Backup/Restore, Health Check,
 * and Collapsible Optional Advanced Setup (GAS + AI Key Hub).
 */

const UiSystem = (function () {
  let parsedZipState = null;

  function render(main, appState) {
    const cfg = loadLocalCfg();
    const keys = AiKeyHub.getKeys();
    const d = appState.data;

    main.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">1. Thương Hiệu Độc Quyền &amp; Chống Photocopy (Brand-Lock)</h3>
          <span class="chip chip-ok">Lưu riêng trên máy này · 0 lộ lên GitHub</span>
        </div>
        <div class="field">
          <label>Tên Thầy/Cô, Tên Lớp hoặc SĐT/Zalo (tự động in vào tiêu đề, chân trang .DOCX và ảnh Zalo)</label>
          <div class="toolbar" style="margin:0">
            <input class="input input-grow" id="sys-brand-text" value="${escHtml(cfg.brandText || '')}" placeholder="VD: Lop Tieng Anh Thay Tien - 09xx.xxx.xxx" />
            <button type="button" class="btn btn-primary" data-act="sys_save_brand">Lưu Thương Hiệu</button>
          </div>
          <label style="margin-top:6px;display:inline-flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" id="sys-wm-chk" ${cfg.watermarkOn ? 'checked' : ''} data-chg="sys_toggle_wm" />
            <span>Bật Watermark chữ chéo nhạt (#E2E8F0) trên nền mỗi trang .DOCX (êm mắt khi in, hiện đậm khi photocopy)</span>
          </label>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">2. Cập nhật 1-Click trên Điện thoại từ tệp .ZIP (Không cần giải nén)</h3>
          <span class="chip chip-ok">Phiên bản ${escHtml(APP_CONFIG.VERSION)}</span>
        </div>
        <div class="form-grid cols-3" style="margin-bottom:8px">
          <div class="field"><label>GitHub Owner</label><input class="input" id="cfg-gh-owner" value="${escHtml(cfg.ghOwner)}" placeholder="baigiaidenroi-com" /></div>
          <div class="field"><label>GitHub Repo</label><input class="input" id="cfg-gh-repo" value="${escHtml(cfg.ghRepo || 'eng-exam-2k27')}" /></div>
          <div class="field"><label>Nhanh (Branch)</label><input class="input" id="cfg-gh-branch" value="${escHtml(cfg.ghBranch || 'main')}" /></div>
        </div>
        <div class="form-grid cols-2" style="margin-bottom:8px">
          <div class="field"><label>Ma PIN trien khai (GH_DEPLOY_PIN tren Vercel)</label><input class="input" type="password" id="upd-deploy-pin" placeholder="Nhap PIN bao ve /api/deploy" /></div>
          <div class="field"><label>Token GitHub tam trong RAM (du phong)</label><input class="input" type="password" id="upd-temp-token" placeholder="Bo trong neu da cai GH_DEPLOY_TOKEN tren Vercel" /></div>
        </div>
        <div class="toolbar">
          <input type="file" accept=".zip" class="input input-grow" data-chg="sys_zip_pick" />
          <button type="button" class="btn btn-primary" data-act="sys_zip_deploy" ${parsedZipState ? '' : 'disabled'}>Đẩy 1 Commit lên GitHub</button>
        </div>
        <div id="zip-inspect-box">
          ${parsedZipState ? renderZipPreview(parsedZipState) : '<div class="kpi-sub">Chon tep .ZIP ban cap nhat moi de App tu giai nen trong RAM va day len Vercel.</div>'}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">3. Phiên bản PWA, Sao Luu &amp; Khoi Phuc (.ZIP)</h3>
          <span class="chip chip-blue">v${escHtml(APP_CONFIG.VERSION)}</span>
        </div>
        <div class="toolbar">
          <button type="button" class="btn" data-act="sys_check_ver">Kiểm tra bản mới</button>
          <button type="button" class="btn btn-err" data-act="force_update_now">Ép xóa Cache &amp; Tải bản mới</button>
          <button type="button" class="btn" data-act="sys_seed_demo">Nạp dữ liệu mẫu</button>
          <button type="button" class="btn" data-act="sys_clear_local">Xóa bộ đệm IndexedDB</button>
        </div>
        <div class="toolbar" style="margin-bottom:0;padding-top:8px;border-top:1px solid var(--border)">
          <label><input type="checkbox" id="chk-backup-imgs" checked /> Kèm ảnh biển báo offline</label>
          <button type="button" class="btn btn-primary" data-act="sys_backup_zip_full">Tải Sao Lưu Toàn Bộ (.ZIP)</button>
          <label class="btn" style="cursor:pointer">Khôi Phục Từ Tệp .ZIP
            <input type="file" accept=".zip" class="hidden" data-chg="sys_restore_pick" />
          </label>
        </div>
      </div>

      <details class="adv-details" ${(cfg.gasUrl || keys.length) ? '' : ''}>
        <summary>
          <span>&#x1F527; Cài Đặt Nâng Cao — Tùy Chọn (Chỉ cần bật nếu muốn tự nạp PDF/AI hoặc đồng bộ Google Sheets)</span>
          <span class="chip ${cfg.gasUrl ? 'chip-ok' : ''}">${cfg.gasUrl ? 'GAS Da noi' : 'Khong bat buoc'} &middot; ${keys.length} AI Key</span>
        </summary>
        <div class="adv-details-body">
          <div style="margin-bottom:14px">
            <h4 style="margin:0 0 8px">A. Ket noi Backend Google Apps Script (Dong bo Kho rieng PC &harr; Mobile)</h4>
            <div class="form-grid cols-2">
              <div class="field"><label>GAS Web App URL</label><input class="input" id="cfg-gas-url" value="${escHtml(cfg.gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" /></div>
              <div class="field"><label>Ma bao ve APP_KEY</label><input class="input" type="password" id="cfg-app-key" value="${escHtml(cfg.appKey)}" placeholder="Nhap APP_KEY da cai tren GAS" /></div>
            </div>
            <div class="toolbar" style="margin-top:8px">
              <button type="button" class="btn btn-primary" data-act="sys_save_gas">Luu ket noi</button>
              <button type="button" class="btn" data-act="sys_test_gas">Kiem tra Ping</button>
              <button type="button" class="btn" data-act="sys_init_db">Khoi tao 7 bang &amp; Drive</button>
              <button type="button" class="btn" data-act="sys_sync_full">Dong bo lai toan bo</button>
            </div>
            <div class="kpi-sub">Lan dong bo cuoi: ${escHtml(cfg.lastSyncTs || 'Chua dong bo')} &middot; Kho rieng: ${d.signQuestions.length} Bien bao, ${d.dictQuestions.length} Tu dien.</div>
          </div>

          <div style="padding-top:12px;border-top:1px solid var(--border)">
            <h4 style="margin:0 0 8px">B. AI Key Hub (Chi can khi boc de PDF/DOCX bang AI hoac tu sinh Tu dien)</h4>
            <div class="toolbar">
              <input class="input input-grow" type="password" id="cfg-new-aikey" placeholder="Dan Gemini API Key mien phi..." />
              <button type="button" class="btn btn-primary" data-act="sys_add_aikey">+ Them Key</button>
              <button type="button" class="btn" data-act="sys_probe_ai">Do Model song (${escHtml(cfg.aiPreferredModel || 'Auto')})</button>
            </div>
            <div class="toolbar" style="margin-bottom:0">
              ${keys.length ? keys.map((k, idx) => `
                <span class="chip">Key #${idx + 1}: ${escHtml(AiKeyHub.maskKey(k))}
                  <button type="button" class="btn btn-sm" style="padding:0 5px;margin-left:4px" data-act="sys_del_aikey" data-idx="${idx}">x</button>
                </span>`).join('') : '<span class="kpi-sub">Chua co Gemini API Key (Thu vien 254 bien bao QCVN van chay 100% khong can Key).</span>'}
            </div>
          </div>
          <div style="padding-top:12px;margin-top:12px;border-top:1px solid var(--border)">
            <h4 style="margin:0 0 8px">C. Công cụ Kho Sưu Tầm Riêng (Nhập PDF/AI &amp; Xuất Kho riêng)</h4>
            <div class="toolbar" style="margin:0">
              <button type="button" class="btn btn-sm" data-act="sys_open_my_signs">Kho Biển báo riêng (${d.signQuestions.length})</button>
              <button type="button" class="btn btn-sm" data-act="sys_open_my_dict">Kho Từ điển riêng (${d.dictQuestions.length})</button>
              <button type="button" class="btn btn-sm" data-act="nav_go" data-val="ingest">&#x26A1; Nhập PDF/DOCX &amp; Radar</button>
              <button type="button" class="btn btn-sm" data-act="nav_go" data-val="export">&#x1F5A8; Xuất In Kho riêng</button>
            </div>
          </div>
        </div>
      </details>

      ${window.HealthBackup ? HealthBackup.renderHealthHtml(d) : ''}`;
  }

  function renderZipPreview(st) {
    return `
      <div class="panel" style="background:var(--surface-alt);margin:6px 0 0">
        <div><strong>Tep da giai nen trong RAM:</strong> ${st.files.length} tep.</div>
        <div style="margin-top:4px">
          <span class="chip ${st.needsBackend ? 'chip-warn' : 'chip-ok'}">
            ${st.needsBackend ? 'CAN CAP NHAT BACKEND GAS THU CONG' : '100% XONG NGAY TREN MOBILE - KHONG CAN DUNG GAS'}
          </span>
        </div>
        ${st.guideExcerpt ? `<pre style="font-size:11.5px;white-space:pre-wrap;background:#fff;padding:8px;border:1px solid var(--border);border-radius:5px;max-height:150px;overflow:auto">${escHtml(st.guideExcerpt)}</pre>` : ''}
        <div id="zip-deploy-progress"></div>
      </div>`;
  }

  async function inspectSelectedZip(file) {
    const ab = await file.arrayBuffer();
    const rawFiles = await ZipEngine.unzipBytes(new Uint8Array(ab), true);
    const cleanFiles = rawFiles.filter((f) => f.path && !f.path.includes('__pycache__') && !f.path.endsWith('.zip') && !f.path.startsWith('.git/'));
    const guideFile = cleanFiles.find((f) => /^HUONG_DAN_UPDATE_.*\.txt$/i.test(f.path));
    let guideText = '';
    let needsBackend = false;
    if (guideFile) {
      guideText = new TextDecoder('utf-8').decode(guideFile.bytes);
      needsBackend = /\[BACKEND_REQUIRED:\s*YES\]/i.test(guideText);
    }
    parsedZipState = { fileName: file.name, files: cleanFiles, needsBackend, guideExcerpt: guideText.slice(0, 900) };
    ObsLogger.logActivity('ZIP_INSPECT', `Giai nen ${file.name}: ${cleanFiles.length} tep, backend=${needsBackend}`);
    AppShell.renderCurrentRoute();
  }

  async function deployZipToGithub() {
    if (!parsedZipState || !parsedZipState.files.length) return;
    const owner = document.getElementById('cfg-gh-owner').value.trim();
    const repo = document.getElementById('cfg-gh-repo').value.trim();
    const branch = document.getElementById('cfg-gh-branch').value.trim() || 'main';
    const pin = document.getElementById('upd-deploy-pin').value.trim();
    const tempToken = document.getElementById('upd-temp-token').value.trim();
    saveLocalCfg({ ghOwner: owner, ghRepo: repo, ghBranch: branch });

    const prog = document.getElementById('zip-deploy-progress');
    if (prog) prog.innerHTML = '<div class="kpi-sub">Dang gui 1 commit nguyen tu qua /api/deploy...</div><div class="progress-wrap"><div class="progress-fill" style="width:45%"></div></div>';

    const payloadFiles = parsedZipState.files.map((f) => ({ path: f.path, content_b64: ZipEngine.bytesToBase64(f.bytes) }));
    const res = await fetch('/api/deploy', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner, repo, branch, deploy_pin: pin, temp_token: tempToken, commit_message: 'Mobile 1-Click Update: ' + parsedZipState.fileName, files: payloadFiles })
    });
    const data = await res.json();
    if (!res.ok || data.status === 'error') throw new Error(data.message || ('HTTP ' + res.status));

    ObsLogger.logActivity('MOBILE_DEPLOY', `Day commit ${data.commit_sha.slice(0, 7)} (${data.files_count} tep)`);
    let sec = 35;
    const tick = () => {
      if (prog) {
        prog.innerHTML = `<div class="chip chip-ok">Commit thanh cong (${escHtml(data.commit_sha.slice(0, 7))})! Tu tai lai sau ${sec}s...</div>
          <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round(((35 - sec) / 35) * 100)}%"></div></div>`;
      }
      if (sec <= 0) { ApiSync.forceClearCacheAndReload(); return; }
      sec--;
      setTimeout(tick, 1000);
    };
    tick();
  }

  AppShell.registerRoute('system', render);
  AppShell.registerHandlers({
    chg: {
      sys_zip_pick: async (el) => { const f = el.files && el.files[0]; if (f) await inspectSelectedZip(f); },
      sys_toggle_wm: (el) => { saveLocalCfg({ watermarkOn: el.checked }); AppShell.toast(el.checked ? 'Đã bật Watermark chống photo!' : 'Đã tắt Watermark.', 'ok'); }
    },
    act: {
      sys_open_my_signs: () => { if (window.UiSigns && UiSigns.setFilter) UiSigns.setFilter({ mode: 'mine' }); AppShell.setRoute('signs'); },
      sys_open_my_dict: () => { if (window.UiDict && UiDict.setFilter) UiDict.setFilter({ mode: 'mine' }); AppShell.setRoute('dict'); },
      sys_save_brand: () => {
        const inp = document.getElementById('sys-brand-text');
        saveLocalCfg({ brandText: inp ? inp.value.trim() : '' });
        AppShell.toast('Đã lưu Thương hiệu Brand-Lock thành công!', 'ok');
      },
      sys_save_gas: () => {
        saveLocalCfg({ gasUrl: document.getElementById('cfg-gas-url').value.trim(), appKey: document.getElementById('cfg-app-key').value.trim() });
        ObsLogger.logActivity('CFG_SAVE', 'Da luu cau hinh GAS URL & APP_KEY');
        AppShell.toast('Da luu cau hinh ket noi!', 'ok');
        AppShell.renderCurrentRoute();
      },
      sys_test_gas: async () => {
        const r = await ApiSync.callGas('ping', {});
        AppShell.toast(`Ket noi OK! Bang tinh: ${r.data.spreadsheetName} (${r.data.server_time})`, 'ok');
      },
      sys_init_db: async () => {
        const r = await ApiSync.callGas('setup_db', {}, 45000);
        AppShell.toast('Khoi tao 7 bang & Drive thanh cong! ID: ' + r.data.spreadsheetId.slice(0, 10) + '...', 'ok');
      },
      sys_sync_full: async () => {
        const r = await ApiSync.syncDelta(true);
        await AppShell.refreshFromStore();
        AppShell.toast(`Dong bo toan bo xong: ${r.total_changed || 0} dong.`, 'ok');
      },
      sys_add_aikey: () => {
        const inp = document.getElementById('cfg-new-aikey');
        const k = inp ? inp.value.trim() : '';
        if (!k) { AppShell.toast('Hay dan Gemini API Key.', 'warn'); return; }
        const cur = AiKeyHub.getKeys();
        if (!cur.includes(k)) cur.push(k);
        saveLocalCfg({ aiKeys: cur });
        AppShell.toast('Da them API Key vao Key Pool!', 'ok');
        AppShell.renderCurrentRoute();
      },
      sys_del_aikey: (el) => {
        const cur = AiKeyHub.getKeys();
        cur.splice(Number(el.getAttribute('data-idx')), 1);
        saveLocalCfg({ aiKeys: cur });
        AppShell.renderCurrentRoute();
      },
      sys_probe_ai: async () => {
        const keys = AiKeyHub.getKeys();
        if (!keys.length) { AppShell.toast('Chua co API Key de do model.', 'warn'); return; }
        AppShell.toast('Dang do danh sach model Gemini song...', 'info');
        const models = await AiKeyHub.probeLiveModels(keys[0]);
        if (models.length) {
          saveLocalCfg({ aiPreferredModel: models[0] });
          AppShell.toast('Tim thay model song: ' + models.slice(0, 3).join(', '), 'ok');
          AppShell.renderCurrentRoute();
        } else AppShell.toast('Khong tim thay model generateContent phu hop.', 'warn');
      },
      sys_zip_deploy: () => deployZipToGithub(),
      sys_check_ver: async () => {
        const v = await ApiSync.checkAppVersion();
        AppShell.toast(v.updateAvailable ? ('Co ban moi: ' + v.remoteVersion) : ('Dang la ban moi nhat: ' + APP_CONFIG.VERSION), v.updateAvailable ? 'warn' : 'ok');
      },
      sys_seed_demo: async () => {
        await IDBStore.seedDemoData();
        await AppShell.refreshFromStore();
        AppShell.toast('Da nap du lieu mau vao kho cuc bo!', 'ok');
      },
      sys_clear_local: async () => {
        const ok = await AppShell.confirmDialog('Xóa bộ đệm IndexedDB', 'Xoa toan bo du lieu tam tren trinh duyet (du lieu tren Google Sheets van giu nguyen)?');
        if (!ok) return;
        await IDBStore.clearAllData();
        saveLocalCfg({ lastSyncTs: '' });
        await AppShell.refreshFromStore();
        AppShell.toast('Da xoa sach bo dem IndexedDB.', 'ok');
      }
    }
  });
})();
