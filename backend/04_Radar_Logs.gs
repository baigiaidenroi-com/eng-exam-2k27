/**
 * ENG-EXAM STUDIO v1.0 - Ring-Buffer Server Logs & Google Alerts RSS Radar
 * Uses Sheet-backed log buffer (0 reliance on 9KB PropertiesService) + separate RSS Lease Lock.
 */

function appendServerLog_(channel, action, message, metaObj) {
  var ss = getAppSpreadsheet_();
  var sh = ensureSheetSchema_(ss, 'SERVER_LOGS');
  var logId = 'L_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  var row = [
    logId, nowGmt7_(), String(channel || 'ACTIVITY'), String(action || 'INFO'),
    scrubSecrets_(message || ''), scrubSecrets_(metaObj ? JSON.stringify(metaObj) : '{}')
  ];
  var nextRow = sh.getLastRow() + 1;
  var rng = sh.getRange(nextRow, 1, 1, COL_MAP.SERVER_LOGS.length);
  rng.setNumberFormat('@');
  rng.setValues([row]);

  var totalDataRows = sh.getLastRow() - 1;
  if (totalDataRows > SERVER_LOG_MAX_ROWS) {
    sh.deleteRows(2, totalDataRows - SERVER_LOG_MAX_ROWS);
  }
}

function getRecentServerLogs_(limit) {
  var ss = getAppSpreadsheet_();
  var sh = ss.getSheetByName('SERVER_LOGS');
  if (!sh || sh.getLastRow() <= 1) return [];
  var total = sh.getLastRow() - 1;
  var count = Math.min(total, limit || SERVER_LOG_PIGGYBACK);
  var startRow = sh.getLastRow() - count + 1;
  var vals = sh.getRange(startRow, 1, count, COL_MAP.SERVER_LOGS.length).getValues();
  var out = [];
  for (var i = vals.length - 1; i >= 0; i--) out.push(rowToObject_('SERVER_LOGS', vals[i]));
  return out;
}

function acquireTaskLease_(taskName, ttlMs) {
  var props = PropertiesService.getScriptProperties();
  var key = 'LEASE_' + taskName;
  var now = Date.now();
  var cur = Number(props.getProperty(key) || '0');
  if (cur > now) return false;
  props.setProperty(key, String(now + (ttlMs || 180000)));
  return true;
}

function releaseTaskLease_(taskName) {
  PropertiesService.getScriptProperties().deleteProperty('LEASE_' + taskName);
}

function handleSaveRssFeeds_(payload) {
  var feeds = (payload && Array.isArray(payload.feeds)) ? payload.feeds : [];
  var cleaned = [];
  for (var i = 0; i < feeds.length; i++) {
    var u = String(feeds[i] || '').trim();
    if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) cleaned.push(u);
  }
  PropertiesService.getScriptProperties().setProperty('RSS_FEEDS_JSON', JSON.stringify(cleaned));
  appendServerLog_('CRON_RADAR', 'SAVE_RSS', 'Luu ' + cleaned.length + ' nguon RSS', {});
  return { count: cleaned.length, feeds: cleaned };
}

function handleGetRssFeeds_() {
  var raw = PropertiesService.getScriptProperties().getProperty('RSS_FEEDS_JSON') || '[]';
  var feeds = [];
  try { feeds = JSON.parse(raw); } catch (e) { feeds = []; }
  return { feeds: feeds };
}

function runRssRadarManual_(payload) {
  var feeds = (payload && Array.isArray(payload.feeds) && payload.feeds.length)
    ? payload.feeds : handleGetRssFeeds_().feeds;
  return executeRssRadar_(feeds);
}

function runRssRadarCron() {
  return executeRssRadar_(handleGetRssFeeds_().feeds);
}

function executeRssRadar_(feeds) {
  if (!feeds || !feeds.length) return { added: 0, scanned: 0, message: 'Chua cau hinh link Google Alerts RSS.' };
  if (!acquireTaskLease_('RSS_RADAR', 180000)) throw new Error('Tac vu RSS Radar dang chay o luong khac, vui long doi.');
  try {
    var ss = getAppSpreadsheet_();
    var sh = ensureSheetSchema_(ss, 'SOURCE_HUB');
    var existingHashes = {};
    var lastRow = sh.getLastRow();
    if (lastRow > 1) {
      var hVals = sh.getRange(2, 2, lastRow - 1, 1).getValues();
      for (var r = 0; r < hVals.length; r++) {
        var hv = String(hVals[r][0] || '').trim();
        if (hv) existingHashes[hv] = true;
      }
    }

    var newRows = [];
    var scanned = 0;
    var ts = nowGmt7_();

    for (var i = 0; i < feeds.length; i++) {
      var feedUrl = feeds[i];
      var resp = UrlFetchApp.fetch(feedUrl, { muteHttpExceptions: true });
      if (resp.getResponseCode() !== 200) {
        appendServerLog_('ERROR', 'RSS_HTTP', 'HTTP ' + resp.getResponseCode() + ' tai ' + feedUrl, {});
        continue;
      }
      var entries = parseRssOrAtomEntries_(resp.getContentText());
      scanned += entries.length;
      for (var j = 0; j < entries.length; j++) {
        var ent = entries[j];
        var hash = computeSimpleHash_(ent.url);
        if (existingHashes[hash]) continue;
        existingHashes[hash] = true;
        newRows.push([
          'SRC_' + Date.now() + '_' + newRows.length, hash, 'RSS_RADAR',
          ent.title.slice(0, 180), ent.url, 'RADAR_NEW', '0', ts, JSON.stringify({ feed: feedUrl })
        ]);
      }
    }

    if (newRows.length > 0) {
      var start = sh.getLastRow() + 1;
      var rng = sh.getRange(start, 1, newRows.length, COL_MAP.SOURCE_HUB.length);
      rng.setNumberFormat('@');
      rng.setValues(newRows);
    }

    appendServerLog_('CRON_RADAR', 'RSS_SCAN_DONE', 'Quet ' + scanned + ' muc, them ' + newRows.length + ' link de moi', {});
    return { added: newRows.length, scanned: scanned, server_time: ts };
  } finally {
    releaseTaskLease_('RSS_RADAR');
  }
}

function parseRssOrAtomEntries_(xmlText) {
  var items = [];
  var doc = XmlService.parse(xmlText);
  var root = doc.getRootElement();
  var ns = root.getNamespace();
  var atomEntries = root.getChildren('entry', ns);
  if (atomEntries && atomEntries.length) {
    for (var i = 0; i < atomEntries.length; i++) {
      var e = atomEntries[i];
      var title = (e.getChildText('title', ns) || '').replace(/<[^>]+>/g, '').trim();
      var linkEl = e.getChild('link', ns);
      var href = linkEl ? (linkEl.getAttribute('href') ? linkEl.getAttribute('href').getValue() : linkEl.getText()) : '';
      if (href) items.push({ title: title || href, url: href });
    }
    return items;
  }
  var channel = root.getChild('channel');
  if (channel) {
    var rssItems = channel.getChildren('item');
    for (var j = 0; j < rssItems.length; j++) {
      var it = rssItems[j];
      var t = (it.getChildText('title') || '').replace(/<[^>]+>/g, '').trim();
      var l = (it.getChildText('link') || '').trim();
      if (l) items.push({ title: t || l, url: l });
    }
  }
  return items;
}

function computeSimpleHash_(str) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str || ''));
  return digest.map(function(b) {
    var v = (b < 0) ? b + 256 : b;
    return (v < 16 ? '0' : '') + v.toString(16);
  }).join('');
}
