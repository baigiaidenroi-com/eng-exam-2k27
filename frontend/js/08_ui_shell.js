/**
 * 08_ui_shell.js - Core App State, Router, 100% Event Delegation, Focus-Safe Render & Custom Dialogs
 */

const AppShell = (function () {
  const state = {
    route: 'weekly',
    dataRev: 0,
    data: { signAssets: [], signQuestions: [], dictEntries: [], dictQuestions: [], vocabSyllabus: [], sourceHub: [] },
    qaMode: null,
    logFilter: 'ALL',
    modalOpen: false,
    updateInfo: null
  };

  const registry = { act: {}, inp: {}, chg: {} };
  const routeRenderers = {};

  function registerHandlers(spec) {
    if (spec.act) Object.assign(registry.act, spec.act);
    if (spec.inp) Object.assign(registry.inp, spec.inp);
    if (spec.chg) Object.assign(registry.chg, spec.chg);
  }

  function registerRoute(name, fn) { routeRenderers[name] = fn; }

  function toast(msg, kind) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.textContent = scrubSecrets(msg);
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function openModal(title, bodyHtml, footHtml) {
    const host = document.getElementById('modal-host');
    if (!host) return;
    state.modalOpen = true;
    host.innerHTML = `
      <div class="modal-backdrop" data-act="modal_backdrop_close">
        <div class="modal-box" data-act="modal_stop">
          <div class="modal-head">
            <strong>${escHtml(title)}</strong>
            <button type="button" class="btn btn-sm" data-act="close_modal">Đóng</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
        </div>
      </div>`;
  }

  function closeModal() {
    const host = document.getElementById('modal-host');
    if (host) host.innerHTML = '';
    state.modalOpen = false;
  }

  function confirmDialog(title, message) {
    return new Promise((resolve) => {
      const host = document.getElementById('confirm-host');
      if (!host) { resolve(false); return; }
      host.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box" style="max-width:420px">
            <div class="modal-head"><strong>${escHtml(title)}</strong></div>
            <div class="modal-body"><p style="margin:0">${escHtml(message)}</p></div>
            <div class="modal-foot">
              <button type="button" class="btn" id="cfm-no">Huy</button>
              <button type="button" class="btn btn-primary" id="cfm-yes">Dong y</button>
            </div>
          </div>
        </div>`;
      const done = (val) => { host.innerHTML = ''; resolve(val); };
      document.getElementById('cfm-no').addEventListener('click', () => done(false));
      document.getElementById('cfm-yes').addEventListener('click', () => done(true));
    });
  }

  function updateLogBadges() {
    const bAct = document.getElementById('badge-act');
    const bErr = document.getElementById('badge-err');
    if (bAct) {
      bAct.textContent = ObsLogger.state.unreadAct;
      bAct.classList.toggle('hidden', ObsLogger.state.unreadAct === 0);
    }
    if (bErr) {
      bErr.textContent = ObsLogger.state.errors.length;
      bErr.classList.toggle('hidden', ObsLogger.state.errors.length === 0);
    }
  }

  function renderActivityModal() {
    ObsLogger.markRead('act');
    const f = state.logFilter;
    const clientRows = ObsLogger.state.activities.map((a) => ({ time: a.time, scope: a.scope, title: a.action, msg: a.message, cls: 'act' }));
    const srvRows = ObsLogger.state.serverLogs.map((s) => ({
      time: s.time, scope: 'SERVER:' + s.channel, title: s.action, msg: s.message,
      cls: s.channel === 'ERROR' ? 'err' : 'srv'
    }));
    let list = clientRows.concat(srvRows);
    if (f === 'CLIENT') list = clientRows;
    if (f === 'SERVER') list = srvRows;
    list.sort((a, b) => parseGmt7Ms(b.time) - parseGmt7Ms(a.time));

    const body = `
      <div class="toolbar">
        <button type="button" class="btn btn-sm ${f === 'ALL' ? 'btn-primary' : ''}" data-act="log_filter" data-val="ALL">Tat ca (${clientRows.length + srvRows.length})</button>
        <button type="button" class="btn btn-sm ${f === 'CLIENT' ? 'btn-primary' : ''}" data-act="log_filter" data-val="CLIENT">Client (${clientRows.length})</button>
        <button type="button" class="btn btn-sm ${f === 'SERVER' ? 'btn-primary' : ''}" data-act="log_filter" data-val="SERVER">Server/Cron (${srvRows.length})</button>
      </div>
      <div class="log-list">
        ${list.length ? list.map((r) => `
          <div class="log-row ${r.cls}">
            <div class="log-time">[${escHtml(r.time)}] <strong>${escHtml(r.scope)}</strong> &middot; ${escHtml(r.title)}</div>
            <div>${escHtml(r.msg)}</div>
          </div>`).join('') : '<div class="kpi-sub">Chua co nhat ky hoat dong nao.</div>'}
      </div>`;
    openModal('Nhat Ky Hoat Dong (GMT+7)', body, '');
  }

  function renderErrorModal() {
    ObsLogger.markRead('err');
    const errs = ObsLogger.state.errors;
    const body = `
      <div class="toolbar">
        <button type="button" class="btn btn-primary btn-sm" data-act="copy_bug_report">Copy Bao Cao Bug Full</button>
        <button type="button" class="btn btn-sm" data-act="clear_err_logs">Xoa danh sach loi</button>
      </div>
      <div class="log-list">
        ${errs.length ? errs.map((e) => `
          <div class="log-row err">
            <div class="log-time">[${escHtml(e.time)}] <strong>${escHtml(e.source)}</strong></div>
            <div><strong>${escHtml(e.message)}</strong></div>
            ${e.stack ? `<div style="font-size:11px;color:#7f1d1d;margin-top:3px">${escHtml(e.stack)}</div>` : ''}
          </div>`).join('') : '<div class="chip chip-ok">0 loi duoc ghi nhan. He thong dang on dinh.</div>'}
      </div>`;
    openModal('Nhat Ky Loi & Truy Vet', body, '');
  }

  async function refreshFromStore() {
    state.data = await IDBStore.loadSnapshot();
    state.dataRev++;
    if (window.PerfCache) window.PerfCache.invalidate(state.dataRev);
    renderCurrentRoute();
  }

  function setRoute(name) {
    state.route = name;
    state.qaMode = null;
    document.querySelectorAll('[data-route-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-route-btn') === name);
    });
    renderCurrentRoute();
  }

  function renderCurrentRoute() {
    const main = document.getElementById('app-main');
    if (!main) return;
    const activeEl = document.activeElement;
    let savedFocus = null;
    if (activeEl && main.contains(activeEl) && activeEl.hasAttribute('data-in')) {
      savedFocus = {
        key: activeEl.getAttribute('data-in'),
        start: typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null,
        end: typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null
      };
    }

    const fn = routeRenderers[state.route];
    if (fn) fn(main, state);
    else main.innerHTML = '<div class="panel">Dang tai phan khu...</div>';

    if (savedFocus) {
      const nextEl = main.querySelector(`[data-in="${savedFocus.key}"]`);
      if (nextEl) {
        nextEl.focus();
        if (savedFocus.start !== null && typeof nextEl.setSelectionRange === 'function') {
          try { nextEl.setSelectionRange(savedFocus.start, savedFocus.end); } catch (err) { ObsLogger.logError('CARET_RESTORE', err); }
        }
      }
    }
  }

  function applyLayoutPref() {
    const cfg = loadLocalCfg();
    document.body.classList.toggle('full-width', Boolean(cfg.fullWidth));
    const btn = document.getElementById('btn-width-toggle');
    if (btn) btn.textContent = cfg.fullWidth ? 'Gon' : 'Full';
  }

  function bindGlobalDelegation() {
    document.addEventListener('click', (ev) => {
      const target = ev.target.closest('[data-act]');
      if (!target) return;
      const act = target.getAttribute('data-act');
      if (act === 'modal_stop') { ev.stopPropagation(); return; }
      if (act === 'modal_backdrop_close') { if (ev.target === target) closeModal(); return; }
      const fn = registry.act[act];
      if (!fn) { ObsLogger.logError('DELEGATION_MISS', 'Khong tim thay handler cho data-act=' + act); return; }
      Promise.resolve(fn(target, ev)).catch((err) => {
        ObsLogger.logError('ACT:' + act, err);
        toast('Loi: ' + scrubSecrets(err.message || err), 'err');
      });
    });

    document.addEventListener('input', (ev) => {
      const target = ev.target.closest('[data-in]');
      if (!target) return;
      const fn = registry.inp[target.getAttribute('data-in')];
      if (fn) fn(target, ev);
    });

    document.addEventListener('change', (ev) => {
      const target = ev.target.closest('[data-chg]');
      if (!target) return;
      const key = target.getAttribute('data-chg');
      const fn = registry.chg[key];
      if (!fn) return;
      Promise.resolve(fn(target, ev)).catch((err) => {
        ObsLogger.logError('CHG:' + key, err);
        toast('Loi: ' + scrubSecrets(err.message || err), 'err');
      });
    });
  }

  registerHandlers({
    act: {
      nav_go: (el) => setRoute(el.getAttribute('data-val')),
      toggle_width: () => { saveLocalCfg({ fullWidth: !loadLocalCfg().fullWidth }); applyLayoutPref(); },
      open_act_log: () => renderActivityModal(),
      open_err_log: () => renderErrorModal(),
      log_filter: (el) => { state.logFilter = el.getAttribute('data-val'); renderActivityModal(); },
      clear_err_logs: () => { ObsLogger.clearErrors(); renderErrorModal(); toast('Da xoa danh sach loi cuc bo.', 'ok'); },
      copy_bug_report: async () => {
        await navigator.clipboard.writeText(ObsLogger.buildFullBugReport({
          route: state.route,
          queue: (window.BatchEngine ? window.BatchEngine.getQueueStatus() : { active: false })
        }));
        toast('Da copy Bao cao Bug Full vao Clipboard!', 'ok');
      },
      close_modal: () => closeModal(),
      force_update_now: () => ApiSync.forceClearCacheAndReload(),
      quick_sync_now: async () => {
        toast('Dang dong bo Delta tu Google Sheets...', 'info');
        const res = await ApiSync.syncDelta(false);
        if (res.skipped) toast('Chua cau hinh GAS URL. Vao He Thong de ket noi.', 'warn');
        else { await refreshFromStore(); toast(`Dong bo xong: ${res.total_changed || 0} thay doi.`, 'ok'); }
      }
    }
  });

  return {
    state, registerHandlers, registerRoute, toast, openModal, closeModal, confirmDialog,
    updateLogBadges, refreshFromStore, setRoute, renderCurrentRoute, applyLayoutPref, bindGlobalDelegation
  };
})();

window.AppShell = AppShell;
