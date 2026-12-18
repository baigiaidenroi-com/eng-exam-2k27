/**
 * ENG-EXAM STUDIO v1.0 - Google Drive Sign Image Vault
 * Stores optimized B&W sign images in Drive & streams Base64 for IDB Blob Cache (0 CORS issues).
 */

function getOrCreateFolder_(parent, name) {
  var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent ? parent.createFolder(name) : DriveApp.createFolder(name);
}

function ensureDriveFolders_() {
  var props = PropertiesService.getScriptProperties();
  var rootId = props.getProperty('DRIVE_ROOT_ID');
  var signId = props.getProperty('DRIVE_SIGN_ID');
  var rawId = props.getProperty('DRIVE_RAW_ID');

  var rootFolder = null;
  if (rootId) {
    try { rootFolder = DriveApp.getFolderById(rootId); } catch (e) { rootFolder = null; }
  }
  if (!rootFolder) {
    rootFolder = getOrCreateFolder_(null, DRIVE_ROOT_NAME);
    props.setProperty('DRIVE_ROOT_ID', rootFolder.getId());
  }

  var signFolder = null;
  if (signId) {
    try { signFolder = DriveApp.getFolderById(signId); } catch (e) { signFolder = null; }
  }
  if (!signFolder) {
    signFolder = getOrCreateFolder_(rootFolder, DRIVE_SIGN_FOLDER);
    props.setProperty('DRIVE_SIGN_ID', signFolder.getId());
  }

  var rawFolder = null;
  if (rawId) {
    try { rawFolder = DriveApp.getFolderById(rawId); } catch (e) { rawFolder = null; }
  }
  if (!rawFolder) {
    rawFolder = getOrCreateFolder_(rootFolder, DRIVE_RAW_FOLDER);
    props.setProperty('DRIVE_RAW_ID', rawFolder.getId());
  }

  return { rootId: rootFolder.getId(), signId: signFolder.getId(), rawId: rawFolder.getId() };
}

function handleUploadImage_(payload) {
  var dataUrl = String((payload && payload.data_url) || '');
  var fileName = String((payload && payload.file_name) || ('sign_' + Date.now() + '.png'));
  var bucket = String((payload && payload.bucket) || 'sign');

  var match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) throw new Error('Dinh dang anh Base64 khong hop le.');
  var mimeType = match[1];
  var bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > 1500000) throw new Error('Anh qua lon (>1.5MB). Hay nen den trang truoc khi tai len.');

  var folders = ensureDriveFolders_();
  var targetFolder = DriveApp.getFolderById(bucket === 'raw' ? folders.rawId : folders.signId);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var file = targetFolder.createFile(blob);

  appendServerLog_('ACTIVITY', 'UPLOAD_IMG', 'Luu anh Drive: ' + fileName, { fileId: file.getId(), bytes: bytes.length });
  return { drive_image_id: file.getId(), file_name: fileName, mime_type: mimeType, bytes: bytes.length };
}

function handleGetImage_(payload) {
  var fileId = String((payload && payload.drive_image_id) || '').trim();
  if (!fileId) throw new Error('Thieu drive_image_id.');
  var file = DriveApp.getFileById(fileId);
  var blob = file.getBlob();
  var mimeType = blob.getContentType() || 'image/png';
  var b64 = Utilities.base64Encode(blob.getBytes());
  return { drive_image_id: fileId, mime_type: mimeType, data_url: 'data:' + mimeType + ';base64,' + b64 };
}
