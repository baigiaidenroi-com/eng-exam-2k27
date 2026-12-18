/**
 * 02_obs_logger.js - Zero-Blindspot Activity Log & Error Log + Full Bug Report Export
 */

const ObsLogger = (function () {
  const MAX_CLIENT_ACT = 60;
  const MAX_CLIENT_ERR = 50;
  const state = {
    activities: [],
    serverLogs: [],
    errors: [],
    unreadErr: 0,
    unreadAct: 0,
    onUpdate: null
  };

  function notify() {
    if (typeof state.onUpdate === 'function') state.onUpdate(state);
  }

  function logActivity(action, message, scope) {
    state.activities.unshift({
      id: 'A_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      time: nowGmt7(),
      scope: scope || 'CLIENT',
      action: String(action || 'INFO'),
      message: scrubSecrets(message || '')
    });
    if (state.activities.length > MAX_CLIENT_ACT) state.activities.length = MAX_CLIENT_ACT;
    state.unreadAct++;
    notify();
  }

  function logError(source, errOrMsg, extra) {
    const msg = (errOrMsg && errOrMsg.message) ? errOrMsg.message : String(errOrMsg || 'Unknown error');
    const stack = (errOrMsg && errOrMsg.stack) ? String(errOrMsg.stack).slice(0, 400) : '';
    state.errors.unshift({
      id: 'E_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      time: nowGmt7(),
      source: String(source || 'RUNTIME'),
      message: scrubSecrets(msg),
      stack: scrubSecrets(stack),
      extra: scrubSecrets(extra ? JSON.stringify(extra) : '')
    });
    if (state.errors.length > MAX_CLIENT_ERR) state.errors.length = MAX_CLIENT_ERR;
    state.unreadErr++;
    notify();
  }

  function ingestServerPiggyback(logsDelta) {
    if (!Array.isArray(logsDelta) || !logsDelta.length) return;
    state.serverLogs = logsDelta.slice(0, 50).map((r) => ({
      id: r.Log_ID || '',
      time: r.Time_Gmt7 || '',
      channel: r.Channel || 'ACTIVITY',
      action: r.Action || '',
      message: scrubSecrets(r.Message || ''),
      meta: scrubSecrets(r.Meta_Json || '')
    }));
    for (let i = 0; i < state.serverLogs.length; i++) {
      const sl = state.serverLogs[i];
      if (sl.channel === 'ERROR') {
        const dup = state.errors.some((e) => e.id === 'SRV_' + sl.id);
        if (!dup) {
          state.errors.unshift({
            id: 'SRV_' + sl.id,
            time: sl.time,
            source: 'SERVER:' + sl.action,
            message: sl.message,
            stack: sl.meta,
            extra: ''
          });
          state.unreadErr++;
        }
      }
    }
    if (state.errors.length > MAX_CLIENT_ERR) state.errors.length = MAX_CLIENT_ERR;
    notify();
  }

  function markRead(kind) {
    if (kind === 'err') state.unreadErr = 0;
    if (kind === 'act') state.unreadAct = 0;
    notify();
  }

  function clearErrors() {
    state.errors = [];
    state.unreadErr = 0;
    notify();
  }

  function buildFullBugReport(contextInfo) {
    const ctx = contextInfo || {};
    const lines = [
      '=== ENG-EXAM STUDIO FULL BUG REPORT ===',
      'Thoi gian (GMT+7): ' + nowGmt7(),
      'Phien ban: ' + APP_CONFIG.VERSION + ' (' + APP_CONFIG.BUILD_LABEL + ')',
      'Man hinh hien tai: ' + (ctx.route || 'unknown'),
      'Viewport: ' + window.innerWidth + 'x' + window.innerHeight,
      'Online: ' + String(navigator.onLine),
      'Trang thai hang doi: ' + JSON.stringify(ctx.queue || { active: false }),
      '--- LOI CLIENT & SERVER (' + state.errors.length + ') ---'
    ];
    state.errors.slice(0, 20).forEach((e, idx) => {
      lines.push(`${idx + 1}. [${e.time}] (${e.source}) ${e.message}`);
      if (e.stack) lines.push('   Detail: ' + e.stack.replace(/\n/g, ' | '));
    });
    lines.push('--- 25 THAO TAC GAN NHAT ---');
    state.activities.slice(0, 25).forEach((a, idx) => {
      lines.push(`${idx + 1}. [${a.time}] [${a.scope}:${a.action}] ${a.message}`);
    });
    lines.push('--- SERVER LOGS GAN NHAT (' + state.serverLogs.length + ') ---');
    state.serverLogs.slice(0, 15).forEach((s, idx) => {
      lines.push(`${idx + 1}. [${s.time}] [${s.channel}:${s.action}] ${s.message}`);
    });
    return scrubSecrets(lines.join('\n'));
  }

  function installGlobalHandlers() {
    window.addEventListener('error', (ev) => {
      logError('WINDOW_ERROR', ev.error || ev.message || 'JS Error', { file: ev.filename, line: ev.lineno });
    });
    window.addEventListener('unhandledrejection', (ev) => {
      logError('UNHANDLED_PROMISE', ev.reason || 'Promise rejected');
    });
  }

  return {
    state, logActivity, logError, ingestServerPiggyback,
    markRead, clearErrors, buildFullBugReport, installGlobalHandlers
  };
})();

window.ObsLogger = ObsLogger;
