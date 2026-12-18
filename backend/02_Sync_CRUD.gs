/**
 * ENG-EXAM STUDIO v1.0 - Delta Sync & Safe Batch CRUD
 * Enforces COL_MAP, plain-text '@' format, GMT+7 timestamps, soft delete.
 */

var SYNCABLE_TABLES = [
  'SIGN_ASSETS', 'SIGN_QUESTIONS', 'DICT_ENTRIES',
  'DICT_QUESTIONS', 'VOCAB_SYLLABUS', 'SOURCE_HUB'
];

function handleSyncDelta_(payload) {
  var ss = getAppSpreadsheet_();
  var sinceTs = payload && payload.since_ts ? String(payload.since_ts) : '';
  var sinceMs = parseGmt7ToMs_(sinceTs);
  var requested = (payload && Array.isArray(payload.tables) && payload.tables.length)
    ? payload.tables : SYNCABLE_TABLES;

  var out = {};
  var totalChanged = 0;

  for (var i = 0; i < requested.length; i++) {
    var tbl = requested[i];
    if (SYNCABLE_TABLES.indexOf(tbl) === -1) continue;
    var sh = ensureSheetSchema_(ss, tbl);
    var lastRow = sh.getLastRow();
    var cols = COL_MAP[tbl];
    var changed = [];

    if (lastRow > 1) {
      var vals = sh.getRange(2, 1, lastRow - 1, cols.length).getValues();
      for (var r = 0; r < vals.length; r++) {
        var obj = rowToObject_(tbl, vals[r]);
        var idKey = ID_FIELD_MAP[tbl];
        if (!obj[idKey]) continue;
        if (sinceMs > 0) {
          var rowMs = parseGmt7ToMs_(obj.Updated_At);
          if (rowMs > 0 && rowMs < sinceMs) continue;
        }
        changed.push(obj);
      }
    }
    out[tbl] = changed;
    totalChanged += changed.length;
  }

  return { sync_ts: nowGmt7_(), total_changed: totalChanged, tables: out };
}

function handleBatchUpsert_(payload) {
  var tbl = String((payload && payload.table) || '');
  if (SYNCABLE_TABLES.indexOf(tbl) === -1) throw new Error('Bang khong duoc phep ghi: ' + tbl);
  var items = (payload && Array.isArray(payload.items)) ? payload.items : [];
  if (!items.length) return { table: tbl, inserted: 0, updated: 0, server_time: nowGmt7_() };

  var lock = LockService.getDocumentLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_();
    var sh = ensureSheetSchema_(ss, tbl);
    var cols = COL_MAP[tbl];
    var idField = ID_FIELD_MAP[tbl];
    var idColIdx = cols.indexOf(idField);
    var lastRow = sh.getLastRow();
    var existingMap = {};

    if (lastRow > 1) {
      var idVals = sh.getRange(2, idColIdx + 1, lastRow - 1, 1).getValues();
      for (var r = 0; r < idVals.length; r++) {
        var k = String(idVals[r][0] || '').trim();
        if (k) existingMap[k] = r + 2;
      }
    }

    var ts = nowGmt7_();
    var toAppend = [];
    var updated = 0;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var idVal = String(item[idField] || '').trim();
      if (!idVal) continue;
      item.Updated_At = ts;
      if (cols.indexOf('Is_Deleted') !== -1 && (item.Is_Deleted === undefined || item.Is_Deleted === '')) {
        item.Is_Deleted = '0';
      }
      if (cols.indexOf('Meta_Json') !== -1 && typeof item.Meta_Json === 'object' && item.Meta_Json !== null) {
        item.Meta_Json = JSON.stringify(item.Meta_Json);
      }

      var rowArr = objectToRow_(tbl, item);
      if (existingMap[idVal]) {
        var targetRow = existingMap[idVal];
        var rng = sh.getRange(targetRow, 1, 1, cols.length);
        rng.setNumberFormat('@');
        rng.setValues([rowArr]);
        updated++;
      } else {
        toAppend.push(rowArr);
        existingMap[idVal] = lastRow + toAppend.length;
      }
    }

    if (toAppend.length > 0) {
      var startRow = sh.getLastRow() + 1;
      var appendRng = sh.getRange(startRow, 1, toAppend.length, cols.length);
      appendRng.setNumberFormat('@');
      appendRng.setValues(toAppend);
    }

    appendServerLog_('ACTIVITY', 'UPSERT_' + tbl, 'Them ' + toAppend.length + ', Cap nhat ' + updated + ' dong', { table: tbl });
    return { table: tbl, inserted: toAppend.length, updated: updated, server_time: ts };
  } finally {
    lock.releaseLock();
  }
}

function handleSoftDelete_(payload) {
  var tbl = String((payload && payload.table) || '');
  var idVal = String((payload && payload.id) || '').trim();
  if (SYNCABLE_TABLES.indexOf(tbl) === -1 || !idVal) throw new Error('Thieu table hoac id de xoa mem');
  var cols = COL_MAP[tbl];
  var delIdx = cols.indexOf('Is_Deleted');
  var updIdx = cols.indexOf('Updated_At');
  var idIdx = cols.indexOf(ID_FIELD_MAP[tbl]);
  if (delIdx === -1) throw new Error('Bang khong ho tro xoa mem: ' + tbl);

  var lock = LockService.getDocumentLock();
  lock.waitLock(15000);
  try {
    var ss = getAppSpreadsheet_();
    var sh = ensureSheetSchema_(ss, tbl);
    var lastRow = sh.getLastRow();
    if (lastRow <= 1) return { deleted: false, id: idVal };
    var idVals = sh.getRange(2, idIdx + 1, lastRow - 1, 1).getValues();
    var ts = nowGmt7_();
    for (var r = 0; r < idVals.length; r++) {
      if (String(idVals[r][0] || '').trim() === idVal) {
        var rowNum = r + 2;
        var cDel = sh.getRange(rowNum, delIdx + 1);
        cDel.setNumberFormat('@');
        cDel.setValue('1');
        var cUpd = sh.getRange(rowNum, updIdx + 1);
        cUpd.setNumberFormat('@');
        cUpd.setValue(ts);
        appendServerLog_('ACTIVITY', 'SOFT_DELETE', 'Xoa mem ' + tbl + ':' + idVal, {});
        return { deleted: true, id: idVal, server_time: ts };
      }
    }
    return { deleted: false, id: idVal, server_time: ts };
  } finally {
    lock.releaseLock();
  }
}
