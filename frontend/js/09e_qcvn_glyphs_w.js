/**
 * 09e_qcvn_glyphs_w.js - High-Contrast Vector Glyphs for QCVN 41:2024 Group W (W.201-W.247)
 * Fitted cleanly inside the equilateral triangle (50,8 - 93,86 - 7,86).
 */

const QcvnGlyphsW = (function () {
  function miniCar(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.42}) translate(-50,-50)" fill="${c}">
      <path d="M25,54 L32,38 H68 L75,54 H80 V66 H73 V72 H63 V66 H37 V72 H27 V66 H20 V54 Z"/>
      <rect x="35" y="42" width="30" height="10" rx="2" fill="#fff"/>
    </g>`;
  }

  function getGlyph(name, param, pal) {
    const ink = pal.ink;
    const red = pal.red;
    const p = String(param || '');

    switch (name) {
      case 'w_bend_left':
        return `<path d="M56,80 V56 L42,42" fill="none" stroke="${ink}" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/><polygon points="34,34 49,38 38,49" fill="${ink}"/>`;
      case 'w_bend_right':
        return `<path d="M44,80 V56 L58,42" fill="none" stroke="${ink}" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round"/><polygon points="66,34 62,49 51,38" fill="${ink}"/>`;
      case 'w_double_left':
        return `<path d="M57,80 V66 L43,54 V40" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linejoin="round"/><polygon points="43,31 35,43 51,43" fill="${ink}"/>`;
      case 'w_double_right':
        return `<path d="M43,80 V66 L57,54 V40" fill="none" stroke="${ink}" stroke-width="6.5" stroke-linejoin="round"/><polygon points="57,31 49,43 65,43" fill="${ink}"/>`;
      case 'w_narrow_both':
        return `<path d="M37,80 V64 L44,54 V36 M63,80 V64 L56,54 V36" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>`;
      case 'w_narrow_left':
        return `<path d="M36,80 V64 L44,54 V36 M60,80 V36" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>`;
      case 'w_narrow_right':
        return `<path d="M40,80 V36 M64,80 V64 L56,54 V36" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>`;
      case 'w_two_way':
        return `<line x1="41" y1="78" x2="41" y2="48" stroke="${ink}" stroke-width="5.5"/><polygon points="41,38 33,50 49,50" fill="${ink}"/><line x1="59" y1="42" x2="59" y2="70" stroke="${ink}" stroke-width="5.5"/><polygon points="59,80 51,68 67,68" fill="${ink}"/>`;
      case 'w_two_way_cross':
        return `<line x1="35" y1="54" x2="67" y2="54" stroke="${ink}" stroke-width="5"/><polygon points="75,54 64,47 64,61" fill="${ink}"/><line x1="65" y1="70" x2="33" y2="70" stroke="${ink}" stroke-width="5"/><polygon points="25,70 36,63 36,77" fill="${ink}"/>`;
      case 'w_slope_down':
        return `<polygon points="24,80 76,80 24,54" fill="${ink}"/><text x="56" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${ink}">${p || '10%'}</text>`;
      case 'w_slope_up':
        return `<polygon points="24,80 76,80 76,54" fill="${ink}"/><text x="44" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${ink}">${p || '10%'}</text>`;
      case 'w_bumpy':
        return `<path d="M22,76 H30 Q39,58 48,76 Q57,58 66,76 H78 V80 H22 Z" fill="${ink}"/>`;
      case 'w_hump':
        return `<path d="M24,76 H36 Q50,55 64,76 H76 V80 H24 Z" fill="${ink}"/>`;
      case 'w_slippery':
        return miniCar(ink, 50, 48, 0.45) + `<path d="M39,60 Q32,68 42,76 M61,60 Q54,68 64,76" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
      case 'w_shoulder':
        return `<path d="M22,78 H54 L70,82 H78" fill="none" stroke="${ink}" stroke-width="4"/>` + `<g transform="rotate(14,52,62)">${miniCar(ink, 52, 60, 0.48)}</g>`;
      case 'w_dual_start':
        return `<path d="M39,80 V62 L44,50 V40 M61,80 V62 L56,50 V40" fill="none" stroke="${ink}" stroke-width="4.5"/><rect x="47" y="42" width="6" height="18" rx="3" fill="${ink}"/>`;
      case 'w_dual_end':
        return `<path d="M44,80 V66 L39,54 V40 M56,80 V66 L61,54 V40" fill="none" stroke="${ink}" stroke-width="4.5"/><rect x="47" y="62" width="6" height="17" rx="3" fill="${ink}"/>`;
      case 'w_cross_4':
        return `<line x1="50" y1="38" x2="50" y2="79" stroke="${ink}" stroke-width="7.5"/><line x1="30" y1="59" x2="70" y2="59" stroke="${ink}" stroke-width="7.5"/>`;
      case 'w_side_right':
        return `<line x1="45" y1="38" x2="45" y2="79" stroke="${ink}" stroke-width="7.5"/><line x1="45" y1="59" x2="68" y2="59" stroke="${ink}" stroke-width="7.5"/>`;
      case 'w_side_left':
        return `<line x1="55" y1="38" x2="55" y2="79" stroke="${ink}" stroke-width="7.5"/><line x1="32" y1="59" x2="55" y2="59" stroke="${ink}" stroke-width="7.5"/>`;
      case 'w_t_junc':
        return `<line x1="50" y1="54" x2="50" y2="80" stroke="${ink}" stroke-width="7.5"/><line x1="28" y1="54" x2="72" y2="54" stroke="${ink}" stroke-width="7.5"/>`;
      case 'w_y_junc':
        return `<path d="M50,80 V60 L35,44 M50,60 L65,44" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`;
      case 'w_roundabout':
        return `<g fill="none" stroke="${ink}" stroke-width="4.2"><path d="M50,43 A16,16 0 0 1 64,53"/><path d="M64,64 A16,16 0 0 1 46,75"/><path d="M36,66 A16,16 0 0 1 42,46"/></g><polygon points="66,56 59,51 67,48" fill="${ink}"/><polygon points="42,75 49,71 48,79" fill="${ink}"/><polygon points="44,43 37,46 42,51" fill="${ink}"/>`;
      case 'w_minor_cross':
        return `<line x1="50" y1="42" x2="50" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="50,32 42,44 58,44" fill="${ink}"/><line x1="32" y1="60" x2="68" y2="60" stroke="${ink}" stroke-width="4"/>`;
      case 'w_lights':
        return `<rect x="42" y="38" width="16" height="41" rx="3" fill="${ink}"/><circle cx="50" cy="46" r="4" fill="${red}"/><circle cx="50" cy="58.5" r="4" fill="#facc15"/><circle cx="50" cy="71" r="4" fill="#16a34a"/>`;
      case 'w_rail_gate':
        return `<g stroke="${ink}" stroke-width="4"><line x1="28" y1="56" x2="72" y2="56"/><line x1="28" y1="70" x2="72" y2="70"/><line x1="34" y1="49" x2="34" y2="77"/><line x1="45" y1="49" x2="45" y2="77"/><line x1="55" y1="49" x2="55" y2="77"/><line x1="66" y1="49" x2="66" y2="77"/></g>`;
      case 'w_rail_train':
        return `<g fill="${ink}"><rect x="30" y="55" width="38" height="15" rx="2"/><rect x="33" y="45" width="14" height="10"/><rect x="57" y="46" width="6" height="9"/><circle cx="37" cy="74" r="4.5"/><circle cx="50" cy="74" r="4.5"/><circle cx="62" cy="74" r="4.5"/><circle cx="61" cy="39" r="3.5" opacity="0.5"/><circle cx="67" cy="34" r="4" opacity="0.35"/></g>`;
      case 'w_tram':
        return `<rect x="37" y="47" width="26" height="27" rx="3" fill="${ink}"/><rect x="41" y="51" width="18" height="9" fill="#fff"/><path d="M50,47 L44,39 L56,39 Z" fill="none" stroke="${ink}" stroke-width="2.5"/><line x1="40" y1="77" x2="60" y2="77" stroke="${ink}" stroke-width="3"/>`;
      case 'w_zebra':
        return `<circle cx="50" cy="40" r="4.5" fill="${ink}"/><path d="M50,46 L48,60 L41,72 M48,60 L56,72 M49,50 L40,57 M49,50 L58,56" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><g fill="${ink}"><rect x="26" y="75" width="8" height="4"/><rect x="39" y="75" width="8" height="4"/><rect x="53" y="75" width="8" height="4"/><rect x="66" y="75" width="8" height="4"/></g>`;
      case 'w_children':
        return `<circle cx="42" cy="47" r="4.5" fill="${ink}"/><path d="M42,52 L41,66 L35,78 M41,66 L48,78 M41,56 L34,62 M42,56 L51,60" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="52" r="4" fill="${ink}"/><path d="M58,57 L57,68 L52,78 M57,68 L63,78 M57,60 L51,60" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>`;
      case 'w_cyclist':
        return `<g fill="none" stroke="${ink}" stroke-width="3.4"><circle cx="38" cy="69" r="8"/><circle cx="62" cy="69" r="8"/><polyline points="38,69 49,56 60,56 50,69 38,69"/><line x1="58" y1="51" x2="62" y2="69"/></g>`;
      case 'w_cattle':
        return `<g fill="${ink}"><rect x="35" y="55" width="28" height="13" rx="3"/><circle cx="66" cy="54" r="5.5"/><path d="M68,49 L73,45 M65,49 L62,45" stroke="${ink}" stroke-width="2.5"/><path d="M38,68 V79 M44,68 V79 M55,68 V79 M61,68 V79" stroke="${ink}" stroke-width="3.5"/></g>`;
      case 'w_deer':
        return `<g fill="${ink}"><path d="M35,64 L54,56 L62,46 L68,47 L63,56 L59,66 L66,78 L61,78 L54,67 L42,68 L34,78 L29,78 Z"/><path d="M62,46 L59,37 M64,46 L67,38 M60,41 L55,40" stroke="${ink}" stroke-width="2.5"/></g>`;
      case 'w_parked_car':
        return `<text x="50" y="53" text-anchor="middle" font-family="Arial" font-weight="900" font-size="18" fill="${ink}">P</text>` + miniCar(ink, 50, 70, 0.44);
      case 'w_narrow_bridge':
        return `<path d="M35,44 L42,50 V68 L35,76 M65,44 L58,50 V68 L65,76" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`;
      case 'w_temp_bridge':
        return `<line x1="25" y1="74" x2="75" y2="74" stroke="${ink}" stroke-width="4.5"/><path d="M30,74 L40,56 L50,74 L60,56 L70,74 M40,56 H60" fill="none" stroke="${ink}" stroke-width="3.5"/>`;
      case 'w_drawbridge':
        return `<rect x="22" y="69" width="22" height="6" fill="${ink}"/><rect x="58" y="69" width="20" height="6" fill="${ink}"/><line x1="42" y1="69" x2="62" y2="48" stroke="${ink}" stroke-width="5"/><path d="M24,79 Q37,75 50,79 T76,79" fill="none" stroke="${ink}" stroke-width="2.5"/>`;
      case 'w_river_bank':
        return `<rect x="22" y="66" width="24" height="12" fill="${ink}"/>` + `<g transform="rotate(24,55,58)">${miniCar(ink, 55, 58, 0.42)}</g>` + `<path d="M46,77 Q54,73 62,77 T78,77" fill="none" stroke="${ink}" stroke-width="3"/>`;
      case 'w_cliff_right':
        return `<polygon points="24,78 52,78 52,58 24,58" fill="${ink}"/>` + `<g transform="rotate(20,56,50)">${miniCar(ink, 56, 50, 0.36)}</g>` + `<path d="M54,77 Q62,73 70,77 T78,77" fill="none" stroke="${ink}" stroke-width="3"/>`;
      case 'w_ford':
        return miniCar(ink, 50, 56, 0.46) + `<path d="M24,70 Q33,66 42,70 T60,70 T76,70 M24,77 Q33,73 42,77 T60,77 T76,77" fill="none" stroke="${ink}" stroke-width="3"/>`;
      case 'w_ferry':
        return miniCar(ink, 50, 52, 0.36) + `<polygon points="28,63 72,63 66,73 34,73" fill="${ink}"/><path d="M24,78 Q37,74 50,78 T76,78" fill="none" stroke="${ink}" stroke-width="3"/>`;
      case 'w_underpass':
        return `<path d="M28,78 V52 H72 V78 H62 V62 A12,12 0 0 0 38,62 V78 Z" fill="${ink}"/>`;
      case 'w_cliff_wall':
        return `<polygon points="24,79 24,42 46,42 38,56 44,68 38,79" fill="${ink}"/>` + miniCar(ink, 60, 70, 0.36);
      case 'w_roadworks':
        return `<circle cx="48" cy="43" r="4.5" fill="${ink}"/><path d="M47,48 L43,62 L37,76 M44,62 L51,76 M46,52 L58,61" fill="none" stroke="${ink}" stroke-width="4.2" stroke-linecap="round"/><line x1="52" y1="56" x2="64" y2="73" stroke="${ink}" stroke-width="3.2"/><polygon points="56,78 73,78 66,65" fill="${ink}"/>`;
      case 'w_rocks':
        return `<polygon points="56,79 76,79 76,42 62,56" fill="${ink}"/><circle cx="51" cy="54" r="3.5" fill="${ink}"/><circle cx="44" cy="64" r="4" fill="${ink}"/><circle cx="52" cy="70" r="3.5" fill="${ink}"/><circle cx="38" cy="74" r="4.5" fill="${ink}"/>`;
      case 'w_gravel':
        return miniCar(ink, 42, 58, 0.48) + `<circle cx="62" cy="58" r="2.8" fill="${ink}"/><circle cx="67" cy="64" r="3" fill="${ink}"/><circle cx="60" cy="69" r="2.5" fill="${ink}"/><circle cx="69" cy="73" r="3" fill="${ink}"/>`;
      case 'w_plane':
        return `<g fill="${ink}" transform="rotate(-22,50,60)"><path d="M26,60 L44,57 L52,42 L57,42 L53,57 L68,55 L73,50 L76,50 L73,58 L76,65 L73,65 L68,61 L53,63 L57,78 L52,78 L44,63 Z"/></g>`;
      case 'w_wind':
        return `<line x1="33" y1="45" x2="33" y2="79" stroke="${ink}" stroke-width="4"/><polygon points="35,47 68,54 68,61 35,58" fill="${red}" stroke="${ink}" stroke-width="2"/><line x1="46" y1="49" x2="46" y2="59" stroke="#fff" stroke-width="4"/><line x1="58" y1="52" x2="58" y2="60" stroke="#fff" stroke-width="4"/>`;
      case 'w_exclaim':
        return `<rect x="46" y="38" width="8" height="26" rx="3" fill="${ink}"/><circle cx="50" cy="73" r="5" fill="${ink}"/>`;
      case 'w_volt':
        return `<polygon points="54,36 39,60 49,60 45,79 62,54 51,54" fill="${ink}"/>`;
      case 'w_tunnel':
        return `<path d="M26,79 V58 A24,24 0 0 1 74,58 V79 H62 V61 A12,12 0 0 0 38,61 V79 Z" fill="${ink}"/><path d="M40,79 L45,65 H55 L60,79 Z" fill="${ink}" opacity="0.35"/>`;
      case 'w_jam':
        return miniCar(ink, 36, 68, 0.34) + miniCar(ink, 50, 60, 0.34) + miniCar(ink, 64, 52, 0.34);
      case 'w_accident':
        return `<g transform="rotate(14,40,65)">${miniCar(ink, 40, 65, 0.36)}</g><g transform="rotate(-14,61,65)">${miniCar(ink, 61, 65, 0.36)}</g><polygon points="50,42 53,51 61,48 55,55 60,60 50,56 40,60 45,55 39,48 47,51" fill="${red}"/>`;
      case 'w_slow':
        return `<text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">ĐI</text><text x="50" y="76" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">CHẬM</text>`;
      case 'w_obs_both':
        return `<rect x="44" y="42" width="12" height="12" rx="2" fill="${ink}"/><path d="M50,79 V64 L36,56 M50,64 L64,56" fill="none" stroke="${ink}" stroke-width="4.5"/><polygon points="29,52 40,51 35,61" fill="${ink}"/><polygon points="71,52 65,61 60,51" fill="${ink}"/>`;
      default:
        return null;
    }
  }

  return { getGlyph };
})();

window.QcvnGlyphsW = QcvnGlyphsW;
