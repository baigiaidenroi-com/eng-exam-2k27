/**
 * 09f_qcvn_svg.js - Official QCVN 41:2024/BGTVT Appendix M Full-Color SVG Engine (v4.0)
 * Exact Ministry of Public Security / QCVN colors:
 *   Red #ED1C24 | Yellow #FFDE00 | Blue #0052A5 | Green #008B45 | Ink #111827
 * Authentic rounded triangles, white outer rims & single-canvas sequential PNG rasterizer.
 */

const QcvnSvg = (function () {
  const OFFICIAL_PAL = {
    red: '#ED1C24',
    blue: '#0052A5',
    yellow: '#FFDE00',
    green: '#008B45',
    ink: '#111827',
    white: '#FFFFFF',
    gray: '#4B5563'
  };

  function resolveGlyph(name, param, pal) {
    const n = String(name || 'empty');
    if (n.startsWith('ico_') && window.PubRenderer) {
      return `<g transform="translate(27,37) scale(1.15)">${PubRenderer.getMiniIcon(n, pal.ink)}</g>`;
    }
    if (window.QcvnGlyphsExt2) {
      const e2 = QcvnGlyphsExt2.getGlyph(n, param, pal);
      if (e2 !== null) return e2;
    }
    if (window.QcvnGlyphsExt) {
      const eg = QcvnGlyphsExt.getGlyph(n, param, pal);
      if (eg !== null) return eg;
    }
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

  function renderSvg(sign) {
    const pal = OFFICIAL_PAL;
    const tpl = sign.tpl || 'P_CIRCLE';
    const inner = resolveGlyph(sign.glyph || 'empty', sign.param || '', pal);
    let body = '';

    if (tpl.startsWith('ISO_') && window.PubRenderer) {
      body = PubRenderer.renderFrame(sign, pal, false);
    } else if (tpl === 'P_CIRCLE') {
      body = `<circle cx="50" cy="50" r="46" fill="#fff" stroke="#cbd5e1" stroke-width="1"/>` +
        `<circle cx="50" cy="50" r="43" fill="#fff" stroke="${pal.red}" stroke-width="8.8"/>` +
        inner + `<line x1="21" y1="21" x2="79" y2="79" stroke="${pal.red}" stroke-width="7.8"/>`;
    } else if (tpl === 'P_CIRCLE_NO_SLASH') {
      body = `<circle cx="50" cy="50" r="46" fill="#fff" stroke="#cbd5e1" stroke-width="1"/>` +
        `<circle cx="50" cy="50" r="43" fill="#fff" stroke="${pal.red}" stroke-width="8.8"/>` + inner;
    } else if (tpl === 'P_NO_ENTRY') {
      body = `<circle cx="50" cy="50" r="46" fill="${pal.red}"/>` +
        `<circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="1.4"/>` + inner;
    } else if (tpl === 'P_NIGHT_SPEED') {
      body = `<circle cx="50" cy="50" r="43" fill="#111827" stroke="${pal.red}" stroke-width="8.8"/>` + inner;
    } else if (tpl === 'P_LANE_SPD') {
      body = `<rect x="7" y="9" width="86" height="82" rx="7" fill="${pal.blue}"/><rect x="11" y="13" width="78" height="74" rx="4" fill="none" stroke="#fff" stroke-width="2"/>` + inner;
    } else if (tpl === 'P_ZONE_BOX') {
      body = `<rect x="8" y="6" width="84" height="88" rx="6" fill="#fff" stroke="#111827" stroke-width="3.5"/>` + inner;
    } else if (tpl === 'P_STOP_PARK') {
      const g = sign.glyph;
      let marks = '';
      if (g === 'slash_odd') marks = '<rect x="46" y="28" width="8" height="44" fill="#fff"/>';
      if (g === 'slash_even') marks = '<rect x="38" y="28" width="7" height="44" fill="#fff"/><rect x="55" y="28" width="7" height="44" fill="#fff"/>';
      const slash1 = `<line x1="21" y1="21" x2="79" y2="79" stroke="${pal.red}" stroke-width="8.5"/>`;
      const slash2 = g === 'cross' ? `<line x1="79" y1="21" x2="21" y2="79" stroke="${pal.red}" stroke-width="8.5"/>` : '';
      body = `<circle cx="50" cy="50" r="43" fill="${pal.blue}" stroke="${pal.red}" stroke-width="8.8"/>${marks}${slash1}${slash2}`;
    } else if (tpl === 'P_END') {
      body = `<circle cx="50" cy="50" r="44" fill="#fff" stroke="#111827" stroke-width="3.5"/>` +
        `<g stroke="#111827" stroke-width="2.2" opacity="0.55"><line x1="18" y1="74" x2="74" y2="18"/><line x1="23" y1="79" x2="79" y2="23"/><line x1="28" y1="84" x2="84" y2="28"/></g>` +
        inner;
    } else if (tpl === 'R_STOP') {
      body = `<polygon points="31,7 69,7 93,31 93,69 69,93 31,93 7,69 7,31" fill="${pal.red}"/>` +
        `<polygon points="33,12 67,12 88,33 88,67 67,88 33,88 12,67 12,33" fill="none" stroke="#fff" stroke-width="2.6"/>` + inner;
    } else if (tpl === 'R_CIRCLE') {
      body = `<circle cx="50" cy="50" r="46" fill="${pal.blue}"/><circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="2"/>` + inner;
    } else if (tpl === 'R_CIRCLE_END') {
      body = `<circle cx="50" cy="50" r="46" fill="${pal.blue}"/><circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + `<line x1="20" y1="80" x2="80" y2="20" stroke="${pal.red}" stroke-width="8"/>`;
    } else if (tpl === 'R_RECT' || tpl === 'R_RECT_END' || tpl === 'I_RECT' || tpl === 'PUB_INFO') {
      body = `<rect x="7" y="7" width="86" height="86" rx="7" fill="${pal.blue}"/><rect x="11.5" y="11.5" width="77" height="77" rx="4.5" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + (tpl === 'R_RECT_END' ? `<line x1="16" y1="84" x2="84" y2="16" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'I_GREEN' || tpl === 'I_GREEN_END' || tpl === 'PUB_GREEN') {
      body = `<rect x="7" y="7" width="86" height="86" rx="7" fill="${pal.green}"/><rect x="11.5" y="11.5" width="77" height="77" rx="4.5" fill="none" stroke="#fff" stroke-width="2"/>` +
        inner + (tpl === 'I_GREEN_END' ? `<line x1="16" y1="84" x2="84" y2="16" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'PUB_RED') {
      body = `<rect x="7" y="7" width="86" height="86" rx="7" fill="${pal.red}"/><rect x="11.5" y="11.5" width="77" height="77" rx="4.5" fill="none" stroke="#fff" stroke-width="2"/>` + inner;
    } else if (tpl === 'I_DIAMOND' || tpl === 'I_DIAMOND_END') {
      body = `<polygon points="50,5 95,50 50,95 5,50" fill="#fff" stroke="#111827" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<polygon points="50,17 83,50 50,83 17,50" fill="${pal.yellow}" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>` +
        (tpl === 'I_DIAMOND_END' ? `<g stroke="#111827" stroke-width="3.5"><line x1="25" y1="71" x2="71" y2="25"/><line x1="30" y1="76" x2="76" y2="30"/></g>` : '');
    } else if (tpl === 'R_ZONE' || tpl === 'R_ZONE_END' || tpl === 'S_PANEL' || tpl === 'PUB_NOTICE') {
      body = `<rect x="7" y="11" width="86" height="78" rx="5" fill="#fff" stroke="#111827" stroke-width="3.8"/>` +
        inner + (tpl === 'R_ZONE_END' ? `<line x1="12" y1="80" x2="88" y2="20" stroke="${pal.red}" stroke-width="8"/>` : '');
    } else if (tpl === 'W_TRI') {
      body = `<polygon points="50,8 93,86 7,86" fill="${pal.yellow}" stroke="${pal.red}" stroke-width="8.5" stroke-linejoin="round"/>` +
        `<polygon points="50,5 96,88 4,88" fill="none" stroke="#cbd5e1" stroke-width="0.9" stroke-linejoin="round"/>` + inner;
    } else if (tpl === 'W_YIELD') {
      body = `<polygon points="7,14 93,14 50,90" fill="${pal.yellow}" stroke="${pal.red}" stroke-width="8.5" stroke-linejoin="round"/>` + inner;
    } else if (tpl === 'W_CROSS' || tpl === 'W_CROSS2') {
      body = `<g stroke="${pal.red}" stroke-width="16"><line x1="16" y1="16" x2="84" y2="68"/><line x1="84" y1="16" x2="16" y2="68"/></g>` +
        `<g stroke="#ffffff" stroke-width="9"><line x1="18" y1="18" x2="82" y2="66"/><line x1="82" y1="18" x2="18" y2="66"/></g>` +
        (tpl === 'W_CROSS2' ? `<polyline points="18,86 50,68 82,86" fill="none" stroke="${pal.red}" stroke-width="11"/><polyline points="18,86 50,68 82,86" fill="none" stroke="#fff" stroke-width="5"/>` : '');
    } else if (tpl === 'W_COUNTDOWN') {
      body = `<rect x="28" y="6" width="44" height="88" rx="3" fill="#fff" stroke="#111827" stroke-width="3.5"/>` + inner;
    } else {
      body = `<rect x="8" y="14" width="84" height="72" rx="5" fill="#fff" stroke="#111827" stroke-width="4"/>` + inner;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#ffffff"/>${body}</svg>`;
  }

  let sharedCanvas = null;

  function renderSignToPng(sign, pxSize) {
    const size = pxSize || 280;
    const svgStr = renderSvg(sign);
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
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không kết xuất được PNG cho biển ' + (sign.code || ''))); };
      img.src = url;
    });
  }

  function renderUpsideDownKeyStrip(lines) {
    const w = 1280;
    const lineH = 28;
    const h = Math.max(54, lines.length * lineH + 26);
    if (!sharedCanvas) sharedCanvas = document.createElement('canvas');
    sharedCanvas.width = w;
    sharedCanvas.height = h;
    const ctx = sharedCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 17px "Times New Roman", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const startY = -((lines.length - 1) * lineH) / 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], -w / 2 + 18, startY + i * lineH);
    }
    ctx.restore();

    const dataUrl = sharedCanvas.toDataURL('image/png');
    const bytes = ZipEngine.base64ToBytes(dataUrl.split(',')[1] || '');
    sharedCanvas.width = 0;
    sharedCanvas.height = 0;
    return { bytes, w, h };
  }

  return { renderSvg, renderSignToPng, renderUpsideDownKeyStrip };
})();

window.QcvnSvg = QcvnSvg;
