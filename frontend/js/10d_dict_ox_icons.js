/**
 * 10d_dict_ox_icons.js - Crisp Oxford 3000 Key & Audio Speaker Vector Icons (Web SVG + Tiny .DOCX PNG)
 * Guarantees 100% identical display on MS Word & LibreOffice Writer with zero missing Emoji fonts.
 */

const OxIcons = (function () {
  const KEY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="15" height="15">
    <circle cx="12" cy="12" r="11" fill="#1f2937"/>
    <circle cx="8.5" cy="12" r="3.2" fill="none" stroke="#ffffff" stroke-width="2.1"/>
    <line x1="11.5" y1="12" x2="19.5" y2="12" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>
    <line x1="16.5" y1="12" x2="16.5" y2="15.2" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <line x1="19" y1="12" x2="19" y2="14.6" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

  const SPK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14">
    <polygon points="3,9 8,9 14,4 14,20 8,15 3,15" fill="#1f2937"/>
    <path d="M16.5,8.2 Q19.5,12 16.5,15.8" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
    <path d="M19,5.5 Q23.2,12 19,18.5" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

  let cachedPngs = null;

  function svgToPngBytes(svgStr, px) {
    return new Promise((resolve, reject) => {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = px;
          cv.height = px;
          const ctx = cv.getContext('2d');
          ctx.clearRect(0, 0, px, px);
          ctx.drawImage(im, 0, 0, px, px);
          const dataUrl = cv.toDataURL('image/png');
          const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
          cv.width = 0;
          cv.height = 0;
          URL.revokeObjectURL(url);
          resolve({ bytes, w: px, h: px });
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Lỗi vẽ icon Oxford PNG.')); };
      im.src = url;
    });
  }

  async function getDocxIconPngs() {
    if (cachedPngs) return cachedPngs;
    const [keyPng, spkPng] = await Promise.all([
      svgToPngBytes(KEY_SVG, 48),
      svgToPngBytes(SPK_SVG, 48)
    ]);
    cachedPngs = { key: keyPng, spk: spkPng };
    return cachedPngs;
  }

  function buildBlankStr(ans, wordCountBlanks) {
    if (!wordCountBlanks) return '_______________________';
    const wc = Math.max(2, Math.min(3, String(ans || '').trim().split(/\s+/).filter(Boolean).length));
    return Array(wc).fill('___________').join(' ');
  }

  function renderWebExample(text) {
    const tokens = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    return tokens.map((tk) => {
      if (tk.startsWith('**') && tk.endsWith('**') && tk.length > 4) {
        return `<strong><em>${escHtml(tk.slice(2, -2))}</em></strong>`;
      }
      return `<em>${escHtml(tk)}</em>`;
    }).join('');
  }

  function renderWebSentence(qObj, wordCountBlanks, hideAns) {
    const parts = String(qObj.s || '').split('___');
    const left = escHtml(parts[0] || '');
    const right = escHtml(parts.slice(1).join('___'));
    if (hideAns) {
      return `${left}<span class="ox-blank">${escHtml(buildBlankStr(qObj.a, wordCountBlanks))}</span>${right}`;
    }
    return `${left}<span class="ox-ans-red">${escHtml(qObj.a)}</span>${right}`;
  }

  return {
    keySvgHtml: () => `<span class="ox-ico">${KEY_SVG}</span>`,
    spkSvgHtml: (n) => `<span class="ox-ico">${SPK_SVG}</span>`.repeat(n || 1),
    getDocxIconPngs,
    buildBlankStr,
    renderWebExample,
    renderWebSentence
  };
})();

window.OxIcons = OxIcons;
