/**
 * 01_config_utils.js - App Constants, GMT+7 Time, Secret Scrubber, Hashing & Safe Render
 */

const APP_CONFIG = {
  APP_ID: 'eng-exam-studio',
  APP_NAME: 'ENG-EXAM STUDIO',
  VERSION: '5.5.0',
  BUILD_LABEL: 'v5.5.0 (Phân Tích Số Ít/Không Chia Thì · Chốt ⇒ CHỌN! · Loại Trực Tiếp A/B/C/D · Branding BaiGiaiDenRoi.com)',
  PAGE_SIZE: 30,
  STORAGE_KEY: 'ees_local_cfg_v1'
};

function nowGmt7() {
  return formatGmt7(new Date());
}

function formatGmt7(dateInput) {
  const d = (dateInput instanceof Date) ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(d);
    const map = {};
    for (let i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
    return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}`;
  } catch (err) {
    const utc = d.getTime() + d.getTimezoneOffset() * 60000;
    const vn = new Date(utc + 7 * 3600000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(vn.getDate())}/${pad(vn.getMonth() + 1)}/${vn.getFullYear()} ${pad(vn.getHours())}:${pad(vn.getMinutes())}`;
  }
}

function parseGmt7Ms(str) {
  if (!str) return 0;
  const m = String(str).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
  if (!m) return 0;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5])).getTime();
}

function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(2) + ' MB';
}

function formatEta(sec) {
  const s = Math.max(0, Math.round(Number(sec || 0)));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}p ${r}s`;
}

function scrubSecrets(input) {
  let s = String(input === undefined || input === null ? '' : input);
  s = s.replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[MASKED_GEMINI_KEY]');
  s = s.replace(/gh[pousr]_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_TOKEN]');
  s = s.replace(/github_pat_[0-9A-Za-z_]{20,}/g, '[MASKED_GH_PAT]');
  s = s.replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[MASKED_API_KEY]');
  s = s.replace(/Bearer\s+[0-9A-Za-z\-_\.]+/gi, 'Bearer [MASKED]');
  s = s.replace(/(app_key|deploy_pin|temp_token)["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, '$1:[MASKED]');
  return s;
}

function escHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid(prefix) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}_${y}${m}${d}_${r}`;
}

async function sha256Hex(textOrBytes) {
  const data = (textOrBytes instanceof Uint8Array)
    ? textOrBytes
    : new TextEncoder().encode(String(textOrBytes || ''));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loadLocalCfg() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return Object.assign({
      gasUrl: '', appKey: '', fullWidth: false,
      ghOwner: '', ghRepo: 'eng-exam-studio', ghBranch: 'main',
      aiKeys: [], aiPreferredModel: '', lastSyncTs: '',
      batchDelaySec: 4.5, skipDupFileHash: true, exportPresets: [], brandText: '', watermarkOn: false
    }, parsed);
  } catch (err) {
    if (window.ObsLogger) window.ObsLogger.logError('CFG_LOAD', err);
    return { gasUrl: '', appKey: '', fullWidth: false, aiKeys: [], batchDelaySec: 4.5, skipDupFileHash: true, exportPresets: [], brandText: '', watermarkOn: false };
  }
}

function saveLocalCfg(patch) {
  const next = Object.assign(loadLocalCfg(), patch || {});
  localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(next));
  return next;
}

function computeImagePHashFromCanvas(canvas) {
  const tmp = document.createElement('canvas');
  tmp.width = 8;
  tmp.height = 8;
  const ctx = tmp.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 8, 8);
  const img = ctx.getImageData(0, 0, 8, 8).data;
  const grays = [];
  let sum = 0;
  for (let i = 0; i < img.length; i += 4) {
    const g = 0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2];
    grays.push(g);
    sum += g;
  }
  const avg = sum / 64;
  let bits = '';
  for (let i = 0; i < 64; i++) bits += (grays[i] >= avg ? '1' : '0');
  let hex = '';
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  tmp.width = 0;
  tmp.height = 0;
  return hex;
}

function phashSimilarity(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 0;
  let diff = 0;
  for (let i = 0; i < 16; i++) {
    let x = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    while (x) { diff += x & 1; x >>= 1; }
  }
  return Math.round(((64 - diff) / 64) * 100);
}

function processSignImageToBw(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 360;
        const scale = Math.min(1, maxW / (img.width || 1));
        const w = Math.max(32, Math.round(img.width * scale));
        const h = Math.max(32, Math.round(img.height * scale));
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        for (let i = 0; i < px.length; i += 4) {
          let g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          g = (g - 128) * 1.35 + 128;
          if (g > 228) g = 255;
          if (g < 25) g = 0;
          px[i] = px[i + 1] = px[i + 2] = Math.max(0, Math.min(255, g));
        }
        ctx.putImageData(data, 0, 0);
        const pHash = computeImagePHashFromCanvas(cv);
        const dataUrl = cv.toDataURL('image/png');
        cv.width = 0;
        cv.height = 0;
        URL.revokeObjectURL(url);
        resolve({ dataUrl, pHash, width: w, height: h });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Khong doc duoc tep anh bien bao.'));
    };
    img.src = url;
  });
}

function renderInlineDictMarkup(text) {
  const safe = escHtml(text || '');
  return safe
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}
