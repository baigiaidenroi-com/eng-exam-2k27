/**
 * 07c_file_parsers.js - Low-RAM Client-Side Parsers for PDF, DOCX, Images & ZIP
 * - DOCX: Extracts original embedded images & clean XML text using ZipEngine (0 external libs)
 * - PDF: Lazy-loads pdf.js, filters text layer per page to skip irrelevant pages (>80% AI quota saved),
 *        renders 1 page at a time at 160 DPI then frees canvas memory immediately.
 */

const FileParsers = (function () {
  const PDFJS_VER = '3.11.174';
  const PDFJS_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VER}/pdf.min.js`;
  const PDFJS_WORKER = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VER}/pdf.worker.min.js`;
  let pdfJsPromise = null;

  const FILTER_KEYWORDS = [
    'sign say', 'sign mean', 'notice say', 'notice mean', 'this sign', 'the sign',
    'what does the notice', 'look at the sign', 'look at the entry', 'entry of the word',
    'from the entry', 'two or three words', 'dictionary', 'bien bao', 'thong bao', 'tu dien',
    'warning', 'caution', 'prohibited', 'keep off', 'out of order', 'no entry', 'no parking'
  ];

  function matchesTargetKeywords(text) {
    const low = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 0; i < FILTER_KEYWORDS.length; i++) {
      if (low.includes(FILTER_KEYWORDS[i])) return true;
    }
    return false;
  }

  function guessExt(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  function guessMime(ext) {
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'bmp') return 'image/bmp';
    return 'image/jpeg';
  }

  async function loadPdfJsLazy() {
    if (window.pdfjsLib) return window.pdfjsLib;
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.async = true;
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('pdf.js tai xong nhung khong khoi tao duoc pdfjsLib.'));
        }
      };
      s.onerror = () => {
        pdfJsPromise = null;
        reject(new Error('Khong tai duoc thu vien pdf.js tu CDN (kiem tra ket noi mang).'));
      };
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  async function expandDroppedFiles(fileList) {
    const supported = new Set(['pdf', 'docx', 'png', 'jpg', 'jpeg', 'webp']);
    const out = [];
    const arr = Array.from(fileList || []);

    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      const ext = guessExt(f.name);
      if (ext === 'zip') {
        const ab = await f.arrayBuffer();
        const entries = await ZipEngine.unzipBytes(new Uint8Array(ab), false);
        for (let j = 0; j < entries.length; j++) {
          const ent = entries[j];
          if (ent.path.includes('__MACOSX/')) continue;
          const eExt = guessExt(ent.path);
          if (!supported.has(eExt)) continue;
          const baseName = ent.path.split('/').pop();
          const hash = await sha256Hex(ent.bytes);
          out.push({
            name: f.name + ' :: ' + baseName,
            ext: eExt,
            bytes: ent.bytes,
            size: ent.bytes.length,
            hash: hash
          });
        }
      } else if (supported.has(ext)) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const hash = await sha256Hex(bytes);
        out.push({
          name: f.name,
          ext: ext,
          bytes: bytes,
          size: bytes.length,
          hash: hash
        });
      }
    }
    return out;
  }

  async function parseDocxBytes(bytes) {
    const entries = await ZipEngine.unzipBytes(bytes, false);
    const map = {};
    for (let i = 0; i < entries.length; i++) map[entries[i].path] = entries[i].bytes;

    const dec = new TextDecoder('utf-8');
    const docXml = map['word/document.xml'] ? dec.decode(map['word/document.xml']) : '';
    const relsXml = map['word/_rels/document.xml.rels'] ? dec.decode(map['word/_rels/document.xml.rels']) : '';
    if (!docXml) throw new Error('Tep DOCX khong chua word/document.xml hop le.');

    const relMap = {};
    const relRe = /Id="([^"]+)"[^>]*Target="([^"]+)"/g;
    let rm;
    while ((rm = relRe.exec(relsXml)) !== null) {
      relMap[rm[1]] = rm[2].replace(/^\/+/, '');
    }

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(docXml, 'application/xml');
    const paras = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));

    const images = [];
    const imgIndexByTarget = {};
    const textLines = [];

    for (let i = 0; i < paras.length; i++) {
      const p = paras[i];
      const tNodes = p.getElementsByTagNameNS('*', 't');
      let pText = '';
      for (let t = 0; t < tNodes.length; t++) pText += tNodes[t].textContent || '';

      const blips = p.getElementsByTagNameNS('*', 'blip');
      const imgTags = [];
      for (let b = 0; b < blips.length; b++) {
        const rid = blips[b].getAttribute('r:embed') || blips[b].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
        const target = rid && relMap[rid] ? ('word/' + relMap[rid].replace(/^word\//, '')) : '';
        if (target && map[target]) {
          const ext = guessExt(target);
          if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
            if (imgIndexByTarget[target] === undefined) {
              imgIndexByTarget[target] = images.length;
              const b64 = ZipEngine.bytesToBase64(map[target]);
              images.push({
                idx: images.length,
                name: target.split('/').pop(),
                dataUrl: `data:${guessMime(ext)};base64,${b64}`
              });
            }
            imgTags.push(`[IMAGE_${imgIndexByTarget[target]}]`);
          }
        }
      }

      const line = (pText.trim() + ' ' + imgTags.join(' ')).trim();
      if (line) textLines.push(line);
    }

    // Slice relevant window around sign/dict keywords to save AI tokens
    const fullText = textLines.join('\n');
    const keepLines = [];
    let activeWindow = 0;
    for (let i = 0; i < textLines.length; i++) {
      if (matchesTargetKeywords(textLines[i]) || /\[IMAGE_\d+\]/.test(textLines[i])) {
        const back = Math.max(0, i - 2);
        for (let k = back; k < i; k++) {
          if (!keepLines.includes(textLines[k])) keepLines.push(textLines[k]);
        }
        activeWindow = 14;
      }
      if (activeWindow > 0) {
        if (!keepLines.includes(textLines[i])) keepLines.push(textLines[i]);
        activeWindow--;
      }
    }

    const slicedText = keepLines.length ? keepLines.join('\n') : fullText.slice(0, 12000);
    return {
      text: slicedText,
      fullCharCount: fullText.length,
      slicedCharCount: slicedText.length,
      images: images.slice(0, 8),
      hasTargetHint: keepLines.length > 0 || images.length > 0
    };
  }

  async function inspectPdfDocument(bytes) {
    const pdfjs = await loadPdfJsLazy();
    const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    const totalPages = doc.numPages;
    const matchedPages = [];
    let totalTextChars = 0;

    for (let p = 1; p <= totalPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const pageText = tc.items.map((it) => it.str || '').join(' ');
      totalTextChars += pageText.trim().length;
      if (matchesTargetKeywords(pageText)) {
        matchedPages.push({ pageNum: p, text: pageText });
      }
      if (page.cleanup) page.cleanup();
    }

    const isScanned = totalTextChars < Math.max(30, totalPages * 15);
    const pagesToProcess = isScanned
      ? Array.from({ length: totalPages }, (_, i) => ({ pageNum: i + 1, text: '' }))
      : matchedPages;

    return { doc, totalPages, isScanned, pagesToProcess };
  }

  async function renderPdfPageToJpeg(pdfDoc, pageNum, maxWidth) {
    const page = await pdfDoc.getPage(pageNum);
    const baseVp = page.getViewport({ scale: 1 });
    const targetW = maxWidth || 1320;
    const scale = Math.min(2.2, Math.max(1.2, targetW / (baseVp.width || 600)));
    const vp = page.getViewport({ scale });

    const cv = document.createElement('canvas');
    cv.width = Math.round(vp.width);
    cv.height = Math.round(vp.height);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;

    const dataUrl = cv.toDataURL('image/jpeg', 0.86);
    cv.width = 0;
    cv.height = 0;
    if (page.cleanup) page.cleanup();
    return dataUrl;
  }

  function bytesToImageDataUrl(bytes, ext) {
    return `data:${guessMime(ext)};base64,${ZipEngine.bytesToBase64(bytes)}`;
  }

  return {
    matchesTargetKeywords,
    expandDroppedFiles,
    parseDocxBytes,
    inspectPdfDocument,
    renderPdfPageToJpeg,
    bytesToImageDataUrl
  };
})();

window.FileParsers = FileParsers;
