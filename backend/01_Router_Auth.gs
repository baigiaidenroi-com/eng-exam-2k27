/**
 * ENG-EXAM STUDIO v1.0 - HTTP Router & Auth Guard
 * Zero silent catches. Always returns JSON with piggyback server logs.
 */

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyAppKey_(reqKey) {
  var props = PropertiesService.getScriptProperties();
  var savedKey = props.getProperty('APP_KEY');
  if (!savedKey) {
    return {
      ok: false,
      message: 'Chua cai dat APP_KEY trong Script Properties (chay setAppKeyManual hoac cai trong Project Settings).'
    };
  }
  if (!reqKey || String(reqKey).trim() !== String(savedKey).trim()) {
    return { ok: false, message: 'Sai APP_KEY truy cap.' };
  }
  return { ok: true };
}

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  if (params.action === 'health') {
    return jsonResponse_({
      status: 'ok',
      app: 'eng-exam-studio',
      version: '1.0.0',
      server_time: nowGmt7_()
    });
  }
  return jsonResponse_({
    status: 'ok',
    message: 'ENG-EXAM STUDIO GAS Backend is running. Use POST with APP_KEY.',
    server_time: nowGmt7_()
  });
}

function doPost(e) {
  var action = 'UNKNOWN';
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({
        status: 'error',
        message: 'Thieu noi dung JSON trong POST body.',
        server_time: nowGmt7_()
      });
    }
    var req = JSON.parse(e.postData.contents);
    action = String(req.action || 'UNKNOWN');

    var auth = verifyAppKey_(req.app_key);
    if (!auth.ok) {
      appendServerLog_('ERROR', 'AUTH_FAIL', auth.message, { action: action });
      return jsonResponse_({
        status: 'error',
        code: 'AUTH_FAIL',
        message: auth.message,
        server_time: nowGmt7_()
      });
    }

    var result = dispatchAction_(action, req.payload || {});
    var logsDelta = getRecentServerLogs_(SERVER_LOG_PIGGYBACK);
    return jsonResponse_({
      status: 'ok',
      action: action,
      data: result,
      logs_delta: logsDelta,
      server_time: nowGmt7_()
    });
  } catch (err) {
    var safeMsg = scrubSecrets_(err && err.message ? err.message : String(err));
    var safeStack = scrubSecrets_(err && err.stack ? String(err.stack).slice(0, 450) : '');
    try {
      appendServerLog_('ERROR', action, safeMsg, { stack: safeStack });
    } catch (logErr) {
      Logger.log('Khong ghi duoc SERVER_LOGS: ' + scrubSecrets_(logErr));
    }
    return jsonResponse_({
      status: 'error',
      action: action,
      message: safeMsg,
      server_time: nowGmt7_()
    });
  }
}

function dispatchAction_(action, payload) {
  switch (action) {
    case 'ping': return handlePing_();
    case 'setup_db': return setupDatabase();
    case 'sync_delta': return handleSyncDelta_(payload);
    case 'batch_upsert': return handleBatchUpsert_(payload);
    case 'soft_delete': return handleSoftDelete_(payload);
    case 'upload_image': return handleUploadImage_(payload);
    case 'get_image': return handleGetImage_(payload);
    case 'run_rss_radar': return runRssRadarManual_(payload);
    case 'save_rss_feeds': return handleSaveRssFeeds_(payload);
    case 'get_rss_feeds': return handleGetRssFeeds_();
    default: throw new Error('Hanh dong khong duoc ho tro: ' + action);
  }
}

function handlePing_() {
  var ss = getAppSpreadsheet_();
  var counts = {};
  var tables = [
    'SIGN_ASSETS', 'SIGN_QUESTIONS', 'DICT_ENTRIES',
    'DICT_QUESTIONS', 'VOCAB_SYLLABUS', 'SOURCE_HUB'
  ];
  for (var i = 0; i < tables.length; i++) {
    var sh = ss.getSheetByName(tables[i]);
    counts[tables[i]] = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
  }
  return {
    connected: true,
    spreadsheetName: ss.getName(),
    counts: counts,
    server_time: nowGmt7_()
  };
}
