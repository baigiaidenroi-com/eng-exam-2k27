/**
 * ENG-EXAM STUDIO v1.0 - Immutable Schema & Core Helpers
 * Timezone: GMT+7 (Asia/Ho_Chi_Minh, dd/MM/yyyy HH:mm)
 */

var APP_TZ = 'Asia/Ho_Chi_Minh';
var DRIVE_ROOT_NAME = 'ENG_EXAM_STUDIO_VAULT';
var DRIVE_SIGN_FOLDER = 'Sign_Vault';
var DRIVE_RAW_FOLDER = 'Raw_Crop';
var SERVER_LOG_MAX_ROWS = 150;
var SERVER_LOG_PIGGYBACK = 45;

var COL_MAP = {
  SIGN_ASSETS: [
    'Asset_ID', 'Asset_Type', 'Category', 'Drive_Image_ID',
    'Notice_Title', 'Notice_Body', 'Core_Meaning', 'Image_PHash',
    'Is_Vault_Std', 'Updated_At', 'Is_Deleted', 'Meta_Json'
  ],
  SIGN_QUESTIONS: [
    'Q_ID', 'Asset_ID', 'Level_Tier', 'Stem',
    'Opt_A', 'Opt_B', 'Opt_C', 'Opt_D',
    'Answer', 'Key_Trap', 'Verify_State', 'Printed_Tags',
    'Source_Ref', 'Updated_At', 'Is_Deleted', 'Meta_Json'
  ],
  DICT_ENTRIES: [
    'Entry_ID', 'Headword', 'Pos', 'Ipa',
    'Grade', 'Unit', 'Entry_Body_Json',
    'Updated_At', 'Is_Deleted', 'Meta_Json'
  ],
  DICT_QUESTIONS: [
    'DQ_ID', 'Entry_ID', 'Grade', 'Unit',
    'Sent_A', 'Ans_A', 'Sent_B', 'Ans_B',
    'Colloc_Key', 'Validator_Flags', 'Verify_State', 'Printed_Tags',
    'Source_Ref', 'Updated_At', 'Is_Deleted', 'Meta_Json'
  ],
  VOCAB_SYLLABUS: [
    'Vocab_ID', 'Grade', 'Unit', 'Unit_Title',
    'Headword', 'Pos', 'Priority',
    'Updated_At', 'Is_Deleted', 'Meta_Json'
  ],
  SOURCE_HUB: [
    'Source_ID', 'Source_Hash', 'Source_Type', 'Title_Or_Name',
    'Url', 'Status', 'Extracted_Count', 'Updated_At', 'Meta_Json'
  ],
  SERVER_LOGS: [
    'Log_ID', 'Time_Gmt7', 'Channel', 'Action', 'Message', 'Meta_Json'
  ]
};

var ID_FIELD_MAP = {
  SIGN_ASSETS: 'Asset_ID',
  SIGN_QUESTIONS: 'Q_ID',
  DICT_ENTRIES: 'Entry_ID',
  DICT_QUESTIONS: 'DQ_ID',
  VOCAB_SYLLABUS: 'Vocab_ID',
  SOURCE_HUB: 'Source_ID',
  SERVER_LOGS: 'Log_ID'
};

function nowGmt7_() {
  return Utilities.formatDate(new Date(), APP_TZ, 'dd/MM/yyyy HH:mm');
}

function nowGmt7Full_() {
  return Utilities.formatDate(new Date(), APP_TZ, 'dd/MM/yyyy HH:mm:ss');
}

function parseGmt7ToMs_(str) {
  if (!str) return 0;
  var s = String(str).trim();
  var m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return 0;
  var d = new Date(
    Number(m[3]), Number(m[2]) - 1, Number(m[1]),
    Number(m[4]), Number(m[5]), Number(m[6] || 0)
  );
  return d.getTime();
}

function scrubSecrets_(input) {
  var s = String(input === undefined || input === null ? '' : input);
  s = s.replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[MASKED_GEMINI_KEY]');
  s = s.replace(/gh[pousr]_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_TOKEN]');
  s = s.replace(/github_pat_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_PAT]');
  s = s.replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[MASKED_API_KEY]');
  s = s.replace(/Bearer\s+[0-9A-Za-z\-_\.]+/gi, 'Bearer [MASKED]');
  return s;
}

function getAppSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) return SpreadsheetApp.openById(ssId);
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty('SPREADSHEET_ID', active.getId());
    return active;
  }
  var created = SpreadsheetApp.create('ENG_EXAM_STUDIO_DB');
  props.setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function ensureSheetSchema_(ss, sheetName) {
  var cols = COL_MAP[sheetName];
  if (!cols) throw new Error('Bang khong hop le: ' + sheetName);
  var sh = ss.getSheetByName(sheetName);
  if (!sh) sh = ss.insertSheet(sheetName);
  var lastCol = sh.getLastColumn();
  if (lastCol < cols.length || sh.getLastRow() === 0) {
    var hdr = sh.getRange(1, 1, 1, cols.length);
    hdr.setNumberFormat('@');
    hdr.setValues([cols]);
    hdr.setFontWeight('bold');
    hdr.setBackground('#1e293b');
    hdr.setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function setupDatabase() {
  var ss = getAppSpreadsheet_();
  var names = Object.keys(COL_MAP);
  for (var i = 0; i < names.length; i++) {
    ensureSheetSchema_(ss, names[i]);
  }
  var folders = ensureDriveFolders_();
  appendServerLog_('ACTIVITY', 'SETUP_DB', 'Khoi tao 7 bang va thu muc Drive thanh cong', {
    spreadsheetId: ss.getId(),
    rootFolderId: folders.rootId
  });
  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    sheets: names,
    driveFolders: folders
  };
}

function setAppKeyManual(newKey) {
  if (!newKey || String(newKey).trim().length < 4) {
    throw new Error('APP_KEY phai co it nhat 4 ky tu');
  }
  PropertiesService.getScriptProperties().setProperty('APP_KEY', String(newKey).trim());
  return 'Da luu APP_KEY thanh cong';
}

function rowToObject_(sheetName, rowArr) {
  var cols = COL_MAP[sheetName];
  var obj = {};
  for (var i = 0; i < cols.length; i++) {
    var val = rowArr[i];
    if (val instanceof Date) {
      obj[cols[i]] = Utilities.formatDate(val, APP_TZ, 'dd/MM/yyyy HH:mm');
    } else {
      obj[cols[i]] = (val === undefined || val === null) ? '' : String(val);
    }
  }
  return obj;
}

function objectToRow_(sheetName, obj) {
  var cols = COL_MAP[sheetName];
  var out = [];
  for (var i = 0; i < cols.length; i++) {
    var k = cols[i];
    var v = obj[k];
    out.push(v === undefined || v === null ? '' : String(v));
  }
  return out;
}
