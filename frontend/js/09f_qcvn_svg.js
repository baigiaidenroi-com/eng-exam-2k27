/**
 * 09f_qcvn_svg.js - Parametric QCVN 41:2024/BGTVT & Public Safety SVG Renderer + 1-Canvas PNG Rasterizer
 * Supports full QCVN Color mode (screen/classroom) & High-Contrast B&W Ink-Saver mode (printing).
 */

const QcvnSvg = (function () {
  function getPalette(bwMode) {
    if (bwMode) {
      return {
        red: '#000000',
        blue: '#333333',
        yellow: '#ffffff',
        green: '#333333',
        ink: '#000000',
        white: '#ffffff',
        gray: '#555555'
      };
    }
    return {
      red: '#d91c1c',
      blue: '#0052a5',
      yellow: '#ffcf00',
      green: '#15803d',
      ink: '#111827',
      white: '#ffffff',
      gray: '#4b5563'
    };
  }

  function resolveGlyph(name, param, pal) {
    const n = String(name || 'empty');
    if (n.startsWith('w_') && window.QcvnGlyphsW) {
      const wg = QcvnGlyphsW.getGlyph(n, param, pal);
      if (wg !== null) return wg;
    }
    if ((n.startsWith('i_') || n.startsWith('s_') || n.startsWith('pub_')) && window.QcvnGlyphsISP) {
      const ig = QcvnGlyphsISP.getGlyph(n, param, pal);
      if (ig !== null) return ig;
    }
    return QcvnGlyphs.getGlyph(n, param || '', pal);
  }

  function renderSvg(sign, bwMode) {
    const bw = Boolean(bwMode);
    const pal = getPalette(bw);
    const tpl = sign.tpl || 'P_CIRCLE';
    const inner = resolveGlyph(sign.glyph || 'empty', sign.param || '', pal);
    let body = '';

    if (tpl === 'P_CIRCLE') {
      body = `<circle cx="50" cy="50" r="44" fill="#fff" stroke="${pal.red}" stroke-width="9"/>` +
        inner +
        `<line x1="20" y1="20" x2="80" y2="80" stroke="${pal.red}" stroke-width="8"/>`;
    } else if (tpl === 'P_CIRCLE_NO_SLASH') {
      body = `<circle cx="50" cy="50" r="44" fill="#fff" stroke="${pal.red}" stroke-width="9"/>` + inner;
    } else if (tpl === 'P_NO_ENTRY') {
      body = `<circle cx="50" cy="50" r="45" fill="${pal.red}" stroke="#000" stroke-width="${bw ? 2 : 0}"/>` + inner;
    } else if (tpl === 'P_NIGHT_SPEED') {
      body = `<circle cx="50" cy="50" r="44" fill="#111827" stroke="${pal.red}" stroke-width="9"/>` + inner;
    } else if (tpl === 'P_STOP_PARK') {
      const fillBg = bw ? '#4b5563' : pal.blue;
      const g = sign.glyph;
      let marks = '';
      if (g === 'slash_odd') marks = '<rect x="46" y="28" width="8" height="44" fill="#fff"/>';
      if (g === 'slash_even') marks = '<rect x="38" y="28" width="7" height="44" fill="#fff"/><rect x="55" y="28" width="7" height="44" fill="#fff"/>';
      const slash1 = `<line x1="21" y1="21" x2="79" y2="79" stroke="${pal.red}" stroke-width="8.5"/>`;
      const slash2 = g === 'cross' ? `<line x1="79" y1="21" x2="21" y2="79" stroke="${pal.red}" stroke-width="8.5"/>` : '';
      body = `<circle cx="50" cy="50" r="44" fill="${fillBg}" stroke="${pal.red}" stroke-width="9"/>${marks}${slash1}${slash2}`;
    } else if (tpl === 'P_END') {
      body = `<circle cx="50" cy="50" r="44" fill="#fff" stroke="#111827" stroke-width="3.5"/>` +
        inner +
        `<g stroke="#111827" stroke-width="3"><line x1="20" y1="73" x2="73" y2="20"/><line x1="25" y1="78" x2="78" y2="25"/><line x1="30" y1="83" x2="83" y2="30"/></g>`;
    } else if (tpl === 'R_STOP') {
      body = `<polygon points="31,7 69,7 93,31 93,69 69,93 31,93 7,69 7,31" fill="${pal.red}"/>` +
        `<polygon points="33,12 67,12 88,33 88,67 67,88 33,88 12,67 12,33" fill="none" stroke="#fff" stroke-width="2.5"/>` +
        inner;
    } else if (tpl === 'R_CIRCLE') {
      body = `<circle cx="50" cy="50" r="45" fill="${pal.blue}"/><circle cx="50" cy="50" r="41" fill="none" stroke="#fff" stroke-width="2"/>` + inner;
    } else if (tpl === 'R_CIRCLE_END') {
      body = `<circle cx="50" cy="50" r="45" fill="${pal.blue}"/><circle cx="50" cy="50" r="41" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + `<line x1="20" y1="80" x2="80" y2="20" stroke="${pal.red}" stroke-width="8"/>`;
    } else if (tpl === 'R_RECT' || tpl === 'R_RECT_END' || tpl === 'I_RECT' || tpl === 'PUB_INFO') {
      body = `<rect x="8" y="8" width="84" height="84" rx="7" fill="${pal.blue}"/><rect x="13" y="13" width="74" height="74" rx="4" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + (tpl === 'R_RECT_END' ? `<line x1="16" y1="84" x2="84" y2="16" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'I_GREEN' || tpl === 'I_GREEN_END' || tpl === 'PUB_GREEN') {
      body = `<rect x="8" y="8" width="84" height="84" rx="7" fill="${pal.green}"/><rect x="13" y="13" width="74" height="74" rx="4" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + (tpl === 'I_GREEN_END' ? `<line x1="16" y1="84" x2="84" y2="16" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'PUB_RED') {
      body = `<rect x="8" y="8" width="84" height="84" rx="7" fill="${pal.red}"/><rect x="13" y="13" width="74" height="74" rx="4" fill="none" stroke="#fff" stroke-width="2"/>` + inner;
    } else if (tpl === 'I_DIAMOND' || tpl === 'I_DIAMOND_END') {
      body = `<polygon points="50,6 94,50 50,94 6,50" fill="#fff" stroke="#111827" stroke-width="3.5"/>` +
        `<polygon points="50,18 82,50 50,82 18,50" fill="${pal.yellow}" stroke="#111827" stroke-width="2.5"/>` +
        (tpl === 'I_DIAMOND_END' ? `<g stroke="#111827" stroke-width="3.5"><line x1="25" y1="71" x2="71" y2="25"/><line x1="30" y1="76" x2="76" y2="30"/></g>` : '');
    } else if (tpl === 'R_ZONE' || tpl === 'R_ZONE_END' || tpl === 'S_PANEL' || tpl === 'PUB_NOTICE') {
      body = `<rect x="8" y="12" width="84" height="76" rx="5" fill="#fff" stroke="#111827" stroke-width="4"/>` +
        inner + (tpl === 'R_ZONE_END' ? `<line x1="12" y1="80" x2="88" y2="20" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'W_TRI') {
      body = `<polygon points="50,8 93,86 7,86" fill="${pal.yellow}" stroke="${pal.red}" stroke-width="8" stroke-linejoin="round"/>` + inner;
    } else if (tpl === 'W_YIELD') {
      body = `<polygon points="7,14 93,14 50,90" fill="${pal.yellow}" stroke="${pal.red}" stroke-width="8" stroke-linejoin="round"/>` + inner;
    } else if (tpl === 'W_CROSS') {
      body = `<g stroke="${pal.red}" stroke-width="18" stroke-linecap="butt"><line x1="16" y1="18" x2="84" y2="82"/><line x1="84" y1="18" x2="16" y2="82"/></g>` +
        `<g stroke="#ffffff" stroke-width="10" stroke-linecap="butt"><line x1="18" y1="20" x2="82" y2="80"/><line x1="82" y1="20" x2="18" y2="80"/></g>`;
    } else {
      body = `<rect x="8" y="14" width="84" height="72" rx="5" fill="#fff" stroke="#111827" stroke-width="4"/>` + inner;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#ffffff"/>${body}</svg>`;
  }

  let sharedCanvas = null;

  function renderSignToPng(sign, bwMode, pxSize) {
    const size = pxSize || 280;
    const svgStr = renderSvg(sign, bwMode);
    return new Promise((resolve, reject) => {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          if (!sharedCanvas) sharedCanvas = document.createElement('canvas');
          sharedCanvas.width = size;
          sharedCanvas.height = size;
          const ctx = sharedCanvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          const dataUrl = sharedCanvas.toDataURL('image/png');
          const b64 = dataUrl.split(',')[1] || '';
          const bytes = ZipEngine.base64ToBytes(b64);
          sharedCanvas.width = 0;
          sharedCanvas.height = 0;
          URL.revokeObjectURL(url);
          resolve({ bytes, dataUrl, w: size, h: size });
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Khong ket xuat duoc PNG cho bien ' + (sign.code || '')));
      };
      img.src = url;
    });
  }

  return { renderSvg, renderSignToPng };
})();

window.QcvnSvg = QcvnSvg;
