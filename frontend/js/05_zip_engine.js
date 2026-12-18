/**
 * 05_zip_engine.js - Zero-Dependency Pure JS ZIP Reader & Writer
 * Uses native DecompressionStream('deflate-raw') + STORE writer (powers Mobile Updater, DOCX Read & DOCX Write).
 */

const ZipEngine = (function () {
  const crcTable = (function () {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  async function inflateRaw(compressed) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Trinh duyet khong ho tro DecompressionStream(deflate-raw).');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressed]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }

  async function unzipBytes(inputBytes, stripSingleRoot) {
    const bytes = (inputBytes instanceof Uint8Array) ? inputBytes : new Uint8Array(inputBytes);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    let eocdOffset = -1;
    const minOff = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOff; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
    }
    if (eocdOffset === -1) throw new Error('Tep ZIP khong hop le (khong tim thay EOCD).');

    const totalEntries = dv.getUint16(eocdOffset + 10, true);
    let cdOffset = dv.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder('utf-8');
    const rawFiles = [];

    for (let idx = 0; idx < totalEntries; idx++) {
      if (dv.getUint32(cdOffset, true) !== 0x02014b50) throw new Error('Cau truc Central Directory ZIP bi hong.');
      const method = dv.getUint16(cdOffset + 10, true);
      const compSize = dv.getUint32(cdOffset + 20, true);
      const nameLen = dv.getUint16(cdOffset + 28, true);
      const extraLen = dv.getUint16(cdOffset + 30, true);
      const commentLen = dv.getUint16(cdOffset + 32, true);
      const localOff = dv.getUint32(cdOffset + 42, true);

      const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith('/')) continue;
      if (dv.getUint32(localOff, true) !== 0x04034b50) throw new Error('Local File Header ZIP bi hong tai: ' + name);

      const lNameLen = dv.getUint16(localOff + 26, true);
      const lExtraLen = dv.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const compData = bytes.subarray(dataStart, dataStart + compSize);

      let outData;
      if (method === 0) outData = new Uint8Array(compData);
      else if (method === 8) outData = await inflateRaw(compData);
      else throw new Error('Phuong thuc nen ZIP khong ho tro (' + method + '): ' + name);
      rawFiles.push({ path: name.replace(/\\/g, '/'), bytes: outData });
    }

    if (stripSingleRoot && rawFiles.length > 0) {
      const firstSegs = new Set(rawFiles.map((f) => f.path.split('/')[0]));
      if (firstSegs.size === 1 && rawFiles.every((f) => f.path.includes('/'))) {
        const prefix = Array.from(firstSegs)[0] + '/';
        return rawFiles.map((f) => ({ path: f.path.slice(prefix.length), bytes: f.bytes }));
      }
    }
    return rawFiles;
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(String(b64 || ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function buildStoreZip(fileEntries, mimeType) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (let i = 0; i < fileEntries.length; i++) {
      const entry = fileEntries[i];
      const nameBytes = encoder.encode(entry.path);
      const dataBytes = (entry.bytes instanceof Uint8Array) ? entry.bytes : encoder.encode(String(entry.text || ''));
      const crc = crc32(dataBytes);

      const lh = new Uint8Array(30 + nameBytes.length);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, dataBytes.length, true);
      ldv.setUint32(22, dataBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, dataBytes.length, true);
      cdv.setUint32(24, dataBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + dataBytes.length;
    }

    const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, fileEntries.length, true);
    edv.setUint16(10, fileEntries.length, true);
    edv.setUint32(12, cdSize, true);
    edv.setUint32(16, offset, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: mimeType || 'application/zip' });
  }

  return { unzipBytes, bytesToBase64, base64ToBytes, buildStoreZip };
})();

window.ZipEngine = ZipEngine;
