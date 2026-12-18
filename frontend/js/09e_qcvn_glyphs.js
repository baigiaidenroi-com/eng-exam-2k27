/**
 * 09e_qcvn_glyphs.js - High-Contrast Vector Glyph Library for QCVN 41:2024/BGTVT Road Signs
 * All coordinates normalized on a 100x100 viewBox for razor-sharp rendering at any print DPI.
 */

const QcvnGlyphs = (function () {
  function fitF(t, maxPx, maxSz, minSz) {
    const s = String(t || '');
    const len = Math.max(1, s.length);
    const fac = /^[0-9./\-\s←→]+$/.test(s) ? 0.65 : 0.74;
    return Math.max(minSz || 7, Math.min(maxSz, Number((maxPx / (len * fac)).toFixed(1))));
  }

  function carBody(c, yOff, scale) {
    const sc = scale || 1;
    const ty = yOff || 0;
    return `<g transform="translate(50,${50 + ty}) scale(${sc}) translate(-50,-50)" fill="${c}">
      <path d="M27,54 L33,38 H67 L73,54 H78 V66 H72 V71 H64 V66 H36 V71 H28 V66 H22 V54 Z"/>
      <rect x="35" y="42" width="30" height="10" rx="2" fill="#fff"/>
      <circle cx="31" cy="59" r="3" fill="#fff"/><circle cx="69" cy="59" r="3" fill="#fff"/>
    </g>`;
  }

  function truckBody(c, yOff, scale, label) {
    const sc = scale || 1;
    const ty = yOff || 0;
    return `<g transform="translate(50,${50 + ty}) scale(${sc}) translate(-50,-50)">
      <rect x="20" y="34" width="39" height="27" rx="2" fill="${c}"/>
      <path d="M61,42 H74 L80,52 V61 H61 Z" fill="${c}"/>
      <rect x="64" y="45" width="9" height="7" fill="#fff"/>
      <circle cx="32" cy="64" r="6" fill="${c}"/><circle cx="32" cy="64" r="2.5" fill="#fff"/>
      <circle cx="70" cy="64" r="6" fill="${c}"/><circle cx="70" cy="64" r="2.5" fill="#fff"/>
      ${label ? `<text x="39" y="52" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="#fff">${label}</text>` : ''}
    </g>`;
  }

  function motoBody(c, yOff, scale) {
    const sc = scale || 1;
    const ty = yOff || 0;
    return `<g transform="translate(50,${50 + ty}) scale(${sc}) translate(-50,-50)" fill="none" stroke="${c}">
      <circle cx="30" cy="62" r="9" stroke-width="4.5"/><circle cx="70" cy="62" r="9" stroke-width="4.5"/>
      <path d="M30,62 L44,44 H62 L70,62 M44,44 L54,60 H34" stroke-width="4.5" stroke-linejoin="round"/>
      <circle cx="50" cy="31" r="5" fill="${c}" stroke="none"/>
      <path d="M44,43 L52,36 L63,40" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  }

  function bikeBody(c, yOff, scale) {
    const sc = scale || 1;
    const ty = yOff || 0;
    return `<g transform="translate(50,${50 + ty}) scale(${sc}) translate(-50,-50)" fill="none" stroke="${c}">
      <circle cx="30" cy="60" r="10" stroke-width="4"/><circle cx="70" cy="60" r="10" stroke-width="4"/>
      <polyline points="30,60 46,42 66,42 50,60 30,60" stroke-width="3.8" stroke-linejoin="round"/>
      <line x1="63" y1="36" x2="70" y2="60" stroke-width="3.8"/><line x1="59" y1="36" x2="68" y2="36" stroke-width="3.8"/>
      <line x1="42" y1="40" x2="50" y2="40" stroke-width="4"/>
    </g>`;
  }

  function busBody(c, yOff, scale) {
    const sc = scale || 1;
    const ty = yOff || 0;
    return `<g transform="translate(50,${50 + ty}) scale(${sc}) translate(-50,-50)">
      <rect x="22" y="34" width="56" height="28" rx="4" fill="${c}"/>
      <rect x="26" y="39" width="11" height="10" fill="#fff"/><rect x="40" y="39" width="11" height="10" fill="#fff"/>
      <rect x="54" y="39" width="11" height="10" fill="#fff"/><rect x="68" y="39" width="7" height="13" fill="#fff"/>
      <circle cx="34" cy="64" r="5.5" fill="${c}"/><circle cx="34" cy="64" r="2.2" fill="#fff"/>
      <circle cx="66" cy="64" r="5.5" fill="${c}"/><circle cx="66" cy="64" r="2.2" fill="#fff"/>
    </g>`;
  }

  function pedBody(c) {
    return `<g fill="${c}" stroke="${c}">
      <circle cx="52" cy="26" r="6" stroke="none"/>
      <path d="M51,34 L48,54 L38,74 M49,54 L60,74 M50,38 L37,50 M51,38 L64,48" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  }

  function hornBody(c) {
    return `<g fill="${c}">
      <path d="M24,52 Q24,46 34,46 H50 L69,34 V66 L50,54 H34 Q24,54 24,52 Z"/>
      <path d="M35,54 Q40,66 52,62" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <path d="M74,42 Q79,50 74,58" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  }

  function getGlyph(name, param, pal) {
    const ink = pal.ink;
    const red = pal.red;
    const white = pal.white;
    const p = String(param || '');

    switch (name) {
      case 'empty': return '';
      case 'bar': return `<rect x="19" y="42" width="62" height="16" rx="2" fill="${white}"/>`;
      case 'car': return carBody(ink, 0, 1);
      case 'car_turn_right':
        return carBody(ink, 14, 0.62) + `<path d="M40,42 V30 H62" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><polygon points="72,30 59,22 59,38" fill="${ink}"/>`;
      case 'car_turn_left':
        return carBody(ink, 14, 0.62) + `<path d="M60,42 V30 H38" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><polygon points="28,30 41,22 41,38" fill="${ink}"/>`;
      case 'motorbike': return motoBody(ink, 0, 1);
      case 'car_and_moto': return carBody(ink, -13, 0.62) + motoBody(ink, 17, 0.62);
      case 'truck': return truckBody(ink, 0, 1, '');
      case 'truck_weight': return truckBody(ink, 0, 1, p || '2.5t');
      case 'truck_hazard':
        return truckBody(ink, 8, 0.85, '') + `<rect x="30" y="25" width="30" height="12" fill="${red}" stroke="${ink}" stroke-width="2"/><text x="45" y="34" text-anchor="middle" font-family="Arial" font-weight="900" font-size="9" fill="#fff">HAZ</text>`;
      case 'bus_truck': return busBody(ink, -14, 0.62) + truckBody(ink, 15, 0.62, '');
      case 'bus': return busBody(ink, 0, 1);
      case 'taxi':
        return carBody(ink, 4, 0.92) + `<rect x="39" y="28" width="22" height="9" rx="2" fill="${ink}"/><text x="50" y="35.5" text-anchor="middle" font-family="Arial" font-weight="900" font-size="7.5" fill="#fff">TAXI</text>`;
      case 'trailer':
        return `<rect x="18" y="38" width="28" height="20" fill="${ink}"/><line x1="46" y1="53" x2="53" y2="53" stroke="${ink}" stroke-width="4"/><rect x="53" y="42" width="22" height="16" fill="${ink}"/><path d="M75,46 H82 V58 H75 Z" fill="${ink}"/><circle cx="28" cy="62" r="5" fill="${ink}"/><circle cx="62" cy="62" r="5" fill="${ink}"/><circle cx="77" cy="62" r="5" fill="${ink}"/>`;
      case 'tractor':
        return `<g fill="${ink}"><rect x="38" y="34" width="18" height="18"/><rect x="56" y="42" width="18" height="14"/><rect x="65" y="31" width="4" height="12"/><circle cx="38" cy="60" r="11"/><circle cx="38" cy="60" r="5" fill="#fff"/><circle cx="68" cy="64" r="6.5"/><circle cx="68" cy="64" r="2.5" fill="#fff"/></g>`;
      case 'bicycle': return bikeBody(ink, 0, 1);
      case 'moped': return bikeBody(ink, 2, 0.95) + `<rect x="44" y="49" width="12" height="8" rx="2" fill="${ink}"/>`;
      case 'trike': return motoBody(ink, -2, 0.85) + `<rect x="18" y="45" width="16" height="13" fill="${ink}"/>`;
      case 'pedestrian': return pedBody(ink);
      case 'handcart':
        return `<path d="M26,44 H58 L54,58 H30 Z" fill="${ink}"/><line x1="58" y1="46" x2="72" y2="38" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="64" r="7" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="72" cy="30" r="4.5" fill="${ink}"/><path d="M72,36 L70,56 L64,70 M70,56 L77,70" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'animal_cart':
        return `<rect x="20" y="44" width="24" height="14" fill="${ink}"/><circle cx="32" cy="63" r="6" fill="none" stroke="${ink}" stroke-width="3.5"/><line x1="44" y1="52" x2="56" y2="48" stroke="${ink}" stroke-width="3.5"/><rect x="54" y="42" width="22" height="12" rx="3" fill="${ink}"/><circle cx="77" cy="40" r="5" fill="${ink}"/><path d="M57,54 V68 M63,54 V68 M71,54 V68 M75,54 V68" stroke="${ink}" stroke-width="3.5"/>`;
      case 'text_big':
        const szB = fitF(p, 64, 42, 20); return `<text x="50" y="${(50 + szB * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szB}" fill="${ink}">${p}</text>`;
      case 'axle_weight':
        const tA = p || '7t'; const szA = fitF(tA, 56, 32, 18); return `<text x="50" y="49" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szA}" fill="${ink}">${tA}</text><line x1="30" y1="67" x2="70" y2="67" stroke="${ink}" stroke-width="4"/><circle cx="30" cy="67" r="6" fill="${ink}"/><circle cx="70" cy="67" r="6" fill="${ink}"/>`;
      case 'limit_height':
        const tH = p || '3.5m'; const szH = fitF(tH, 64, 28, 16); return `<polygon points="50,14 42,24 58,24" fill="${ink}"/><polygon points="50,86 42,76 58,76" fill="${ink}"/><text x="50" y="${(50 + szH * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szH}" fill="${ink}">${tH}</text>`;
      case 'limit_width':
        const tW = p || '2.5m'; const szW = fitF(tW, 48, 24, 15); return `<polygon points="13,50 22,42 22,58" fill="${ink}"/><polygon points="87,50 78,42 78,58" fill="${ink}"/><text x="50" y="${(50 + szW * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szW}" fill="${ink}">${tW}</text>`;
      case 'limit_length':
        return truckBody(ink, -14, 0.66, '') + `<text x="50" y="68" text-anchor="middle" font-family="Arial" font-weight="900" font-size="20" fill="${ink}">${p || '10m'}</text><line x1="28" y1="76" x2="72" y2="76" stroke="${ink}" stroke-width="3"/><polygon points="24,76 32,71 32,81" fill="${ink}"/><polygon points="76,76 68,71 68,81" fill="${ink}"/>`;
      case 'limit_trailer_len':
        const tTL = p || '12m'; return `<rect x="22" y="29" width="24" height="14" fill="${ink}"/><rect x="52" y="31" width="22" height="12" fill="${ink}"/><line x1="46" y1="39" x2="52" y2="39" stroke="${ink}" stroke-width="3"/><text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="21" fill="${ink}">${tTL}</text><line x1="28" y1="75" x2="72" y2="75" stroke="${ink}" stroke-width="3"/><polygon points="24,75 32,70 32,80" fill="${ink}"/><polygon points="76,75 68,70 68,80" fill="${ink}"/>`;
      case 'min_dist':
        return carBody(ink, -21, 0.44) + carBody(ink, 21, 0.44) + `<text x="50" y="57" text-anchor="middle" font-family="Arial" font-weight="900" font-size="21" fill="${ink}">${p || '50m'}</text>`;
      case 'night_speed':
        const tNS = p || '60'; const szNS = fitF(tNS, 60, 38, 20); return `<text x="50" y="52" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szNS}" fill="${white}">${tNS}</text><text x="50" y="71" text-anchor="middle" font-family="Arial" font-weight="800" font-size="10.5" fill="${white}">22h-05h</text>`;
      case 'turn_left':
        return `<path d="M62,74 V44 H35" fill="none" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/><polygon points="24,44 40,32 40,56" fill="${ink}"/>`;
      case 'turn_right':
        return `<path d="M38,74 V44 H65" fill="none" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/><polygon points="76,44 60,32 60,56" fill="${ink}"/>`;
      case 'uturn_left':
        return `<path d="M64,74 V42 A14,14 0 0 0 36,42 V60" fill="none" stroke="${ink}" stroke-width="8.5"/><polygon points="36,72 25,56 47,56" fill="${ink}"/>`;
      case 'uturn_car':
        return `<path d="M66,76 V42 A14,14 0 0 0 38,42 V54" fill="none" stroke="${ink}" stroke-width="7"/><polygon points="38,63 29,50 47,50" fill="${ink}"/>` + carBody(ink, 18, 0.48);
      case 'no_left_uturn':
        return `<path d="M64,76 V42 A12,12 0 0 0 40,42 V58" fill="none" stroke="${ink}" stroke-width="6.5"/><polygon points="40,68 31,54 49,54" fill="${ink}"/><path d="M64,44 H32" fill="none" stroke="${ink}" stroke-width="6.5"/><polygon points="22,44 35,35 35,53" fill="${ink}"/>`;
      case 'no_right_uturn':
        return `<path d="M36,76 V42 A12,12 0 0 1 60,42 V58" fill="none" stroke="${ink}" stroke-width="6.5"/><polygon points="60,68 51,54 69,54" fill="${ink}"/><path d="M36,44 H68" fill="none" stroke="${ink}" stroke-width="6.5"/><polygon points="78,44 65,35 65,53" fill="${ink}"/>`;
      case 'no_overtake':
        return `<g transform="translate(-14,0)">${carBody(red, 2, 0.65)}</g><g transform="translate(15,0)">${carBody(ink, 2, 0.65)}</g>`;
      case 'no_truck_overtake':
        return `<g transform="translate(-15,0)">${truckBody(red, 2, 0.6, '')}</g><g transform="translate(16,0)">${carBody(ink, 2, 0.62)}</g>`;
      case 'horn': return hornBody(ink);
      case 'horn_white': return hornBody(white);
      case 'checkpoint':
        return `<line x1="20" y1="50" x2="80" y2="50" stroke="${ink}" stroke-width="5"/><text x="50" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${ink}">TRAM</text><text x="50" y="67" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${ink}">${p || 'STOP'}</text>`;
      case 'yield_narrow':
        return `<path d="M37,72 V34" stroke="${red}" stroke-width="8"/><polygon points="37,24 27,38 47,38" fill="${red}"/><path d="M63,28 V66" stroke="${ink}" stroke-width="8"/><polygon points="63,76 53,62 73,62" fill="${ink}"/>`;
      case 'end_overtake':
        return `<g opacity="0.55"><g transform="translate(-14,0)">${carBody(ink, 2, 0.62)}</g><g transform="translate(15,0)">${carBody(ink, 2, 0.62)}</g></g>`;
      case 'end_speed':
        const tES = p || '50'; if (tES.includes('/')) { const sp = tES.split('/'); return `<text x="36" y="44" text-anchor="middle" font-family="Arial" font-weight="900" font-size="27" fill="${ink}">${sp[0]}</text><text x="64" y="76" text-anchor="middle" font-family="Arial" font-weight="900" font-size="27" fill="${ink}">${sp[1]}</text>`; } const szES = fitF(tES, 64, 42, 22); return `<text x="50" y="${(50 + szES * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szES}" fill="${ink}">${tES}</text>`;
      case 'stop_text':
        const tST = p || 'STOP'; const szST = fitF(tST, 64, 24, 14); return `<text x="50" y="${(50 + szST * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szST}" fill="${white}">${tST}</text>`;
      case 'text_white':
        const tW2 = p || '60'; const szW2 = fitF(tW2, 64, 42, 22); return `<text x="50" y="${(50 + szW2 * 0.35).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szW2}" fill="${white}">${tW2}</text>`;
      case 'roundabout':
        return `<g fill="none" stroke="${white}" stroke-width="5.5" stroke-linecap="round"><path d="M50,24 A26,26 0 0 1 73,38"/><path d="M74,56 A26,26 0 0 1 46,76"/><path d="M30,66 A26,26 0 0 1 36,28"/></g><polygon points="76,42 66,35 76,29" fill="${white}"/><polygon points="41,76 52,70 50,82" fill="${white}"/><polygon points="39,24 28,28 36,36" fill="${white}"/>`;
      case 'arrow_up':
        return `<line x1="50" y1="76" x2="50" y2="34" stroke="${white}" stroke-width="10"/><polygon points="50,20 35,40 65,40" fill="${white}"/>`;
      case 'arrow_right':
        return `<line x1="24" y1="50" x2="66" y2="50" stroke="${white}" stroke-width="10"/><polygon points="80,50 60,35 60,65" fill="${white}"/>`;
      case 'arrow_left':
        return `<line x1="76" y1="50" x2="34" y2="50" stroke="${white}" stroke-width="10"/><polygon points="20,50 40,35 40,65" fill="${white}"/>`;
      case 'arrow_turn_right':
        return `<path d="M36,76 V46 H65" fill="none" stroke="${white}" stroke-width="9" stroke-linejoin="round"/><polygon points="78,46 61,34 61,58" fill="${white}"/>`;
      case 'arrow_turn_left':
        return `<path d="M64,76 V46 H35" fill="none" stroke="${white}" stroke-width="9" stroke-linejoin="round"/><polygon points="22,46 39,34 39,58" fill="${white}"/>`;
      case 'arrow_up_right':
        return `<line x1="38" y1="76" x2="38" y2="34" stroke="${white}" stroke-width="8"/><polygon points="38,22 27,38 49,38" fill="${white}"/><path d="M38,54 H66" stroke="${white}" stroke-width="8"/><polygon points="78,54 63,44 63,64" fill="${white}"/>`;
      case 'arrow_up_left':
        return `<line x1="62" y1="76" x2="62" y2="34" stroke="${white}" stroke-width="8"/><polygon points="62,22 51,38 73,38" fill="${white}"/><path d="M62,54 H34" stroke="${white}" stroke-width="8"/><polygon points="22,54 37,44 37,64" fill="${white}"/>`;
      case 'arrow_left_right':
        return `<path d="M50,76 V46 M32,46 H68" stroke="${white}" stroke-width="8"/><polygon points="20,46 35,36 35,56" fill="${white}"/><polygon points="80,46 65,36 65,56" fill="${white}"/>`;
      case 'arrow_down_right':
        return `<line x1="32" y1="32" x2="64" y2="64" stroke="${white}" stroke-width="9"/><polygon points="74,74 68,54 54,68" fill="${white}"/>`;
      case 'arrow_down_left':
        return `<line x1="68" y1="32" x2="36" y2="64" stroke="${white}" stroke-width="9"/><polygon points="26,74 46,68 32,54" fill="${white}"/>`;
      case 'arrow_down_both':
        return `<line x1="50" y1="28" x2="32" y2="64" stroke="${white}" stroke-width="7"/><polygon points="26,74 41,65 27,57" fill="${white}"/><line x1="50" y1="28" x2="68" y2="64" stroke="${white}" stroke-width="7"/><polygon points="74,74 73,57 59,65" fill="${white}"/>`;
      case 'overpass_left':
        return `<line x1="54" y1="76" x2="54" y2="32" stroke="${white}" stroke-width="6"/><polygon points="54,22 46,34 62,34" fill="${white}"/><path d="M54,60 C72,60 72,38 54,38 H32" fill="none" stroke="${white}" stroke-width="5.5"/><polygon points="22,38 35,31 35,45" fill="${white}"/>`;
      case 'bike_white': return bikeBody(white, 0, 1);
      case 'ped_white': return pedBody(white);
      case 'hazard_right':
        return truckBody(white, -12, 0.7, '') + `<line x1="28" y1="68" x2="64" y2="68" stroke="${white}" stroke-width="6"/><polygon points="76,68 61,59 61,77" fill="${white}"/>`;
      case 'rect_car': return carBody(white, 0, 0.95);
      case 'rect_bus': return busBody(white, 0, 0.95);
      case 'rect_car_moto': return carBody(white, -15, 0.62) + motoBody(white, 16, 0.62);
      case 'lanes_3':
        return `<g stroke="${white}" stroke-width="4.5" fill="none"><line x1="36" y1="20" x2="36" y2="80" stroke-dasharray="6,5"/><line x1="64" y1="20" x2="64" y2="80" stroke-dasharray="6,5"/><path d="M26,74 V46 H18"/><line x1="50" y1="74" x2="50" y2="34"/><path d="M74,74 V46 H82"/></g><polygon points="13,46 21,40 21,52" fill="${white}"/><polygon points="50,24 43,36 57,36" fill="${white}"/><polygon points="87,46 79,40 79,52" fill="${white}"/>`;
      case 'city_in':
        return `<g fill="${ink}"><rect x="16" y="48" width="14" height="24"/><rect x="33" y="34" width="16" height="38"/><polygon points="31,34 41,24 51,34"/><rect x="52" y="42" width="14" height="30"/><rect x="69" y="50" width="15" height="22"/><rect x="14" y="72" width="72" height="4"/></g>`;
      default:
        const tDef = p || name; const szDef = fitF(tDef, 56, 15, 8); return `<text x="50" y="55" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szDef}" fill="${ink}">${tDef}</text>`;
    }
  }

  return { getGlyph };
})();

window.QcvnGlyphs = QcvnGlyphs;
