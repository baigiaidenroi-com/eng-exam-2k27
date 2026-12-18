/**
 * 09e_qcvn_glyphs_ext.js - Extended Vector Glyphs for Complete QCVN 41:2024/BGTVT Coverage (v3.0)
 * Covers newly completed codes across Groups P, W, R, I & S.
 */

const QcvnGlyphsExt = (function () {
  function fitF(t, maxPx, maxSz, minSz) {
    const s = String(t || '');
    const len = Math.max(1, s.length);
    const fac = /^[0-9./\-\s←→]+$/.test(s) ? 0.65 : 0.74;
    return Math.max(minSz || 7, Math.min(maxSz, Number((maxPx / (len * fac)).toFixed(1))));
  }

  function miniTruck(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.48}) translate(-50,-50)">
      <rect x="18" y="34" width="42" height="26" rx="2" fill="${c}"/>
      <path d="M62,42 H76 L82,52 V60 H62 Z" fill="${c}"/>
      <circle cx="30" cy="64" r="6" fill="${c}"/><circle cx="70" cy="64" r="6" fill="${c}"/>
    </g>`;
  }

  function miniCar(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.45}) translate(-50,-50)" fill="${c}">
      <path d="M25,54 L32,38 H68 L75,54 H80 V66 H73 V72 H63 V66 H37 V72 H27 V66 H20 V54 Z"/>
      <rect x="35" y="42" width="30" height="10" rx="2" fill="#fff"/>
    </g>`;
  }

  function whiteBox(inner) {
    return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/>` + inner;
  }

  function getGlyph(name, param, pal) {
    const ink = pal.ink;
    const red = pal.red;
    const white = pal.white;
    const blue = pal.blue;
    const p = String(param || '');

    switch (name) {
      /* === EXTENDED P === */
      case 'p_semi_trailer':
        return `<rect x="16" y="34" width="42" height="22" fill="${ink}"/><rect x="61" y="42" width="18" height="14" fill="${ink}"/><path d="M74,42 L82,50 V56 H74 Z" fill="${ink}"/><circle cx="24" cy="61" r="5" fill="${ink}"/><circle cx="35" cy="61" r="5" fill="${ink}"/><circle cx="66" cy="61" r="5" fill="${ink}"/><circle cx="77" cy="61" r="5" fill="${ink}"/>`;
      case 'p_cargo_bike':
        return `<rect x="24" y="32" width="24" height="16" rx="2" fill="${ink}"/><circle cx="34" cy="62" r="9" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="68" cy="62" r="9" fill="none" stroke="${ink}" stroke-width="4"/><polyline points="34,62 50,48 68,62" fill="none" stroke="${ink}" stroke-width="4"/>`;
      case 'p_cyclo':
        return `<path d="M26,42 H48 L44,58 H26 Z" fill="${ink}"/><circle cx="34" cy="63" r="8" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="68" cy="63" r="8" fill="none" stroke="${ink}" stroke-width="4"/><line x1="46" y1="56" x2="68" y2="63" stroke="${ink}" stroke-width="4"/><circle cx="60" cy="36" r="5" fill="${ink}"/><path d="M60,42 L58,56 L66,62" stroke="${ink}" stroke-width="4" fill="none"/>`;
      case 'p_trike_cargo':
        return `<rect x="22" y="40" width="32" height="18" fill="${ink}"/><circle cx="30" cy="63" r="7" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="46" cy="63" r="7" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="72" cy="63" r="7" fill="none" stroke="${ink}" stroke-width="4"/><line x1="54" y1="54" x2="72" y2="63" stroke="${ink}" stroke-width="4"/>`;
      case 'p_lane_speed': {
        const parts = (p || '80|60').split('|');
        return `<line x1="50" y1="16" x2="50" y2="84" stroke="${white}" stroke-width="3" stroke-dasharray="5,4"/>
          <circle cx="30" cy="40" r="17" fill="#fff" stroke="${red}" stroke-width="3.8"/><text x="30" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="17" fill="${ink}">${parts[0] || '80'}</text>
          <circle cx="70" cy="40" r="17" fill="#fff" stroke="${red}" stroke-width="3.8"/><text x="70" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="17" fill="${ink}">${parts[1] || '60'}</text>
          <line x1="31" y1="78" x2="31" y2="62" stroke="${white}" stroke-width="4"/><polygon points="31,56 25,64 37,64" fill="${white}"/>
          <line x1="69" y1="78" x2="69" y2="62" stroke="${white}" stroke-width="4"/><polygon points="69,56 63,64 75,64" fill="${white}"/>`;
      }
      case 'p_veh_speed': {
        const parts = (p || '80|60').split('|');
        return `<line x1="50" y1="16" x2="50" y2="84" stroke="${white}" stroke-width="3" stroke-dasharray="5,4"/>
          <circle cx="30" cy="37" r="16.5" fill="#fff" stroke="${red}" stroke-width="3.6"/><text x="30" y="43" text-anchor="middle" font-family="Arial" font-weight="900" font-size="16" fill="${ink}">${parts[0] || '80'}</text>
          <circle cx="70" cy="37" r="16.5" fill="#fff" stroke="${red}" stroke-width="3.6"/><text x="70" y="43" text-anchor="middle" font-family="Arial" font-weight="900" font-size="16" fill="${ink}">${parts[1] || '60'}</text>
          ${miniCar(white, 31, 68, 0.36)}${miniTruck(white, 69, 68, 0.36)}`;
      }
      case 'p_no_straight':
        return `<line x1="50" y1="76" x2="50" y2="34" stroke="${ink}" stroke-width="9"/><polygon points="50,20 35,40 65,40" fill="${ink}"/>`;
      case 'p_no_lr':
        return `<path d="M50,76 V48 M30,48 H70" stroke="${ink}" stroke-width="8"/><polygon points="20,48 35,38 35,58" fill="${ink}"/><polygon points="80,48 65,38 65,58" fill="${ink}"/>`;
      case 'p_no_up_left':
        return `<line x1="58" y1="76" x2="58" y2="34" stroke="${ink}" stroke-width="8"/><polygon points="58,22 47,38 69,38" fill="${ink}"/><line x1="58" y1="54" x2="32" y2="54" stroke="${ink}" stroke-width="8"/><polygon points="20,54 35,44 35,64" fill="${ink}"/>`;
      case 'p_no_up_right':
        return `<line x1="42" y1="76" x2="42" y2="34" stroke="${ink}" stroke-width="8"/><polygon points="42,22 31,38 53,38" fill="${ink}"/><line x1="42" y1="54" x2="68" y2="54" stroke="${ink}" stroke-width="8"/><polygon points="80,54 65,44 65,64" fill="${ink}"/>`;
      case 'p_farm_cart':
        return `<rect x="22" y="42" width="32" height="16" fill="${ink}"/><rect x="57" y="47" width="18" height="11" fill="${ink}"/><line x1="54" y1="52" x2="57" y2="52" stroke="${ink}" stroke-width="4"/><circle cx="34" cy="63" r="8" fill="${ink}"/><circle cx="69" cy="64" r="6" fill="${ink}"/>`;

      /* === EXTENDED W === */
      case 'w_roll_left':
        return `<path d="M40,78 C36,64 40,56 54,50" fill="none" stroke="${ink}" stroke-width="4.5"/><g transform="rotate(26,56,64)">${miniTruck(ink, 56, 64, 0.42)}</g>`;
      case 'w_roll_right':
        return `<path d="M60,78 C64,64 60,56 46,50" fill="none" stroke="${ink}" stroke-width="4.5"/><g transform="rotate(-26,44,64)">${miniTruck(ink, 44, 64, 0.42)}</g>`;
      case 'w_rocks_left':
        return `<polygon points="44,79 24,79 24,42 38,56" fill="${ink}"/><circle cx="49" cy="54" r="3.5" fill="${ink}"/><circle cx="56" cy="64" r="4" fill="${ink}"/><circle cx="48" cy="70" r="3.5" fill="${ink}"/><circle cx="62" cy="74" r="4.5" fill="${ink}"/>`;
      case 'w_weak_road':
        return `<path d="M24,78 H38 L46,72 L54,79 L62,72 H76" fill="none" stroke="${ink}" stroke-width="4"/>${miniTruck(ink, 50, 58, 0.45)}`;
      case 'w_arch_bridge':
        return `<path d="M22,76 Q50,48 78,76" fill="none" stroke="${ink}" stroke-width="6"/><path d="M32,78 H68" stroke="${ink}" stroke-width="3" stroke-dasharray="5,4"/>`;
      case 'w_expr_ahead':
        return `<polygon points="36,78 44,44 47,44 43,78" fill="${ink}"/><polygon points="64,78 56,44 53,44 57,78" fill="${ink}"/><rect x="30" y="54" width="40" height="6" fill="${ink}"/>`;
      case 'w_clearance':
        const tC = p || '4.2m'; const szC = fitF(tC, 46, 18, 12); return `<polygon points="50,36 43,45 57,45" fill="${ink}"/><polygon points="50,79 43,70 57,70" fill="${ink}"/><text x="50" y="62" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szC}" fill="${ink}">${tC}</text>`;
      case 'w_rail_bars':
        return `<g fill="${red}"><polygon points="30,18 70,32 70,42 30,28"/><polygon points="30,42 70,56 70,66 30,52"/><polygon points="30,66 70,80 70,90 30,76"/></g>`;
      case 'w_slow_bi':
        return `<text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="8.5" fill="${ink}">ĐI CHẬM</text><text x="50" y="76" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11.5" fill="${ink}">${p || 'SLOW'}</text>`;
      case 'w_obs_left':
        return `<rect x="52" y="42" width="12" height="12" rx="2" fill="${ink}"/><path d="M52,79 V62 L38,54" fill="none" stroke="${ink}" stroke-width="5"/><polygon points="31,50 42,49 37,59" fill="${ink}"/>`;

      /* === EXTENDED R === */
      case 'r_overpass_right':
        return `<line x1="46" y1="76" x2="46" y2="32" stroke="${white}" stroke-width="6"/><polygon points="46,22 38,34 54,34" fill="${white}"/><path d="M46,60 C28,60 28,38 46,38 H68" fill="none" stroke="${white}" stroke-width="5.5"/><polygon points="78,38 65,31 65,45" fill="${white}"/>`;
      case 'r_hazard_up':
        return miniTruck(white, 50, 66, 0.6) + `<line x1="50" y1="48" x2="50" y2="26" stroke="${white}" stroke-width="6"/><polygon points="50,18 41,30 59,30" fill="${white}"/>`;
      case 'r_hazard_left':
        return miniTruck(white, 50, 38, 0.6) + `<line x1="72" y1="68" x2="36" y2="68" stroke="${white}" stroke-width="6"/><polygon points="24,68 39,59 39,77" fill="${white}"/>`;
      case 'r_sedan_only':
        return miniCar(white, 50, 50, 0.9);
      case 'r_lane_car':
        return miniCar(white, 50, 38, 0.68) + `<line x1="50" y1="78" x2="50" y2="62" stroke="${white}" stroke-width="6"/><polygon points="50,54 41,65 59,65" fill="${white}"/>`;
      case 'r_lane_truck':
        return miniTruck(white, 50, 38, 0.68) + `<line x1="50" y1="78" x2="50" y2="62" stroke="${white}" stroke-width="6"/><polygon points="50,54 41,65 59,65" fill="${white}"/>`;
      case 'r_lane_moto':
        return `<circle cx="38" cy="46" r="7" fill="none" stroke="${white}" stroke-width="3.5"/><circle cx="62" cy="46" r="7" fill="none" stroke="${white}" stroke-width="3.5"/><path d="M38,46 L48,34 H60 L62,46" fill="none" stroke="${white}" stroke-width="3.5"/><line x1="50" y1="78" x2="50" y2="62" stroke="${white}" stroke-width="6"/><polygon points="50,54 41,65 59,65" fill="${white}"/>`;
      case 'r_lane_bike':
        return `<circle cx="38" cy="46" r="7" fill="none" stroke="${white}" stroke-width="3"/><circle cx="62" cy="46" r="7" fill="none" stroke="${white}" stroke-width="3"/><polyline points="38,46 49,35 60,35 50,46 38,46" fill="none" stroke="${white}" stroke-width="3"/><line x1="50" y1="78" x2="50" y2="62" stroke="${white}" stroke-width="6"/><polygon points="50,54 41,65 59,65" fill="${white}"/>`;
      case 'r_lane_moto_bike':
        return `<text x="50" y="38" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${white}">MOTO</text><text x="50" y="54" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${white}">+ BIKE</text><line x1="50" y1="78" x2="50" y2="64" stroke="${white}" stroke-width="5"/><polygon points="50,58 43,66 57,66" fill="${white}"/>`;
      case 'r_lane_bus_end':
        return `<rect x="28" y="30" width="44" height="24" rx="4" fill="${white}"/><rect x="33" y="35" width="14" height="9" fill="${blue}"/><rect x="52" y="35" width="14" height="9" fill="${blue}"/><text x="50" y="72" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="${white}">END LANE</text>`;
      case 'r_gantry_lanes':
        return `<line x1="50" y1="16" x2="50" y2="84" stroke="${white}" stroke-width="3" stroke-dasharray="5,4"/>${miniCar(white, 31, 42, 0.44)}<circle cx="62" cy="46" r="5" fill="none" stroke="${white}" stroke-width="2.5"/><circle cx="76" cy="46" r="5" fill="none" stroke="${white}" stroke-width="2.5"/><line x1="31" y1="78" x2="31" y2="62" stroke="${white}" stroke-width="4"/><polygon points="31,56 26,64 36,64" fill="${white}"/><line x1="69" y1="78" x2="69" y2="62" stroke="${white}" stroke-width="4"/><polygon points="69,56 64,64 74,64" fill="${white}"/>`;

      /* === EXTENDED I === */
      case 'i_uturn_zone':
        return `<path d="M62,76 V42 A12,12 0 0 0 38,42 V58" fill="none" stroke="${white}" stroke-width="7"/><polygon points="38,70 28,56 48,56" fill="${white}"/><rect x="20" y="18" width="60" height="8" rx="2" fill="${white}" opacity="0.35"/>`;
      case 'i_ahead_bus':
        return `<line x1="20" y1="50" x2="80" y2="50" stroke="${white}" stroke-width="3" stroke-dasharray="6,4"/><line x1="30" y1="36" x2="70" y2="36" stroke="${white}" stroke-width="5"/><polygon points="78,36 66,29 66,43" fill="${white}"/><rect x="34" y="57" width="32" height="16" rx="3" fill="${white}"/>`;
      case 'i_dir_post':
        const tDP = p || 'HA NOI 15km'; const szDP = fitF(tDP, 66, 11.5, 7.5); return `<text x="50" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szDP}" fill="${white}">${tDP}</text><line x1="24" y1="62" x2="66" y2="62" stroke="${white}" stroke-width="6"/><polygon points="78,62 63,52 63,72" fill="${white}"/>`;
      case 'i_arrow_place':
        const tAP = (p || 'CENTER').replace(/\s*→\s*/g, '').trim(); const szAP = fitF(tAP, 44, 11, 7.5); return `<polygon points="18,36 64,36 82,50 64,64 18,64" fill="${white}"/><text x="45" y="54" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szAP}" fill="${blue}">${tAP}</text>`;
      case 'i_detour':
        return `<path d="M32,76 V60 H66 V36 H36" fill="none" stroke="${white}" stroke-width="7" stroke-linejoin="round"/><polygon points="24,36 39,27 39,45" fill="${white}"/><line x1="24" y1="50" x2="42" y2="50" stroke="${red}" stroke-width="6"/>`;
      case 'i_truck_dir':
        return miniTruck(white, 50, 38, 0.65) + `<line x1="24" y1="68" x2="66" y2="68" stroke="${white}" stroke-width="6"/><polygon points="78,68 63,59 63,77" fill="${white}"/>`;
      case 'i_no_turn_alt':
        return `<path d="M40,78 V48 H66 V30 H34" fill="none" stroke="${white}" stroke-width="6" stroke-linejoin="round"/><polygon points="22,30 36,22 36,38" fill="${white}"/><circle cx="38" cy="54" r="9" fill="#fff" stroke="${red}" stroke-width="3"/><line x1="33" y1="49" x2="43" y2="59" stroke="${red}" stroke-width="3"/>`;
      case 'i_heritage':
        return whiteBox(`<polygon points="50,26 72,42 28,42" fill="${ink}"/><rect x="32" y="44" width="6" height="24" fill="${ink}"/><rect x="47" y="44" width="6" height="24" fill="${ink}"/><rect x="62" y="44" width="6" height="24" fill="${ink}"/><rect x="26" y="68" width="48" height="6" fill="${ink}"/>`);
      case 'i_camp':
        return whiteBox(`<polygon points="50,28 74,70 26,70" fill="${ink}"/><polygon points="50,50 60,70 40,70" fill="#fff"/>`);
      case 'i_tramstop':
        return whiteBox(`<rect x="34" y="34" width="32" height="32" rx="4" fill="${ink}"/><rect x="39" y="39" width="22" height="11" fill="#fff"/><path d="M50,34 L43,25 H57 Z" fill="none" stroke="${ink}" stroke-width="3"/>`);
      case 'i_police':
        return whiteBox(`<circle cx="50" cy="40" r="10" fill="${ink}"/><text x="50" y="70" text-anchor="middle" font-family="Arial" font-weight="900" font-size="16" fill="${red}">${p || 'CSGT'}</text>`);
      case 'i_roadwork_info':
        return whiteBox(`<text x="50" y="45" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">ROAD</text><text x="50" y="63" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${red}">WORKS</text>`);
      case 'i_market':
        return whiteBox(`<path d="M28,44 H72 L66,68 H34 Z" fill="${ink}"/><path d="M38,44 Q50,26 62,44" fill="none" stroke="${ink}" stroke-width="4"/><text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="#fff">${p || 'CHỢ'}</text>`);
      case 'i_airport':
        return `<g fill="${white}" transform="rotate(-35,50,50)"><path d="M20,50 L43,46 L52,24 L59,24 L54,46 L72,44 L78,38 L82,38 L78,50 L82,62 L78,62 L72,56 L54,54 L59,76 L52,76 L43,54 Z"/></g>`;
      case 'i_interchange':
        return `<line x1="50" y1="20" x2="50" y2="80" stroke="${white}" stroke-width="7"/><line x1="20" y1="50" x2="80" y2="50" stroke="${white}" stroke-width="7"/><circle cx="50" cy="50" r="17" fill="none" stroke="${white}" stroke-width="4.5"/>`;
      case 'i_escape_lane':
        return `<line x1="36" y1="78" x2="36" y2="26" stroke="${white}" stroke-width="8"/><path d="M36,64 H64 V30" fill="none" stroke="${white}" stroke-width="7"/><rect x="57" y="22" width="14" height="14" fill="${red}"/><rect x="57" y="22" width="7" height="7" fill="#fff"/><rect x="64" y="29" width="7" height="7" fill="#fff"/>`;
      case 'i_street_name':
        const tSN = p || 'LE LOI ST.'; const szSN = fitF(tSN, 66, 11.5, 7.5); return `<text x="50" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="10.5" fill="${white}">ĐƯỜNG</text><text x="50" y="64" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szSN}" fill="${white}">${tSN}</text>`;
      case 'i_rest_area':
        const tRA = p || 'REST 2km'; const szRA = fitF(tRA, 66, 12.5, 8); return `<text x="50" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szRA}" fill="${white}">${tRA}</text><text x="50" y="67" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11.5" fill="${white}">P · WC · CAFE</text>`;

      /* === EXTENDED S === */
      case 's_bridge_wt':
        const tBW = p || '10t / 15t'; const szBW = fitF(tBW, 74, 16, 11); return miniTruck(ink, 50, 36, 0.5) + `<text x="50" y="69" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szBW}" fill="${ink}">${tBW}</text>`;
      case 's_axle_sub':
        const tAX = (p || '6t/trục').replace('truc', 'trục'); const szAX = fitF(tAX, 74, 16.5, 11); return `<line x1="28" y1="42" x2="72" y2="42" stroke="${ink}" stroke-width="4"/><circle cx="28" cy="42" r="6" fill="${ink}"/><circle cx="72" cy="42" r="6" fill="${ink}"/><text x="50" y="70" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szAX}" fill="${ink}">${tAX}</text>`;
      case 's_except':
        const tEX = p || 'EXCEPT BUSES'; const szEX = fitF(tEX, 68, 10.5, 7.5); return `<text x="50" y="44" text-anchor="middle" font-family="Arial" font-weight="900" font-size="10.5" fill="${red}">TRỪ XE BUÝT</text><text x="50" y="65" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szEX}" fill="${ink}">${tEX}</text>`;
      case 's_ice_fog':
        return `<g stroke="${ink}" stroke-width="4" stroke-linecap="round"><line x1="50" y1="24" x2="50" y2="76"/><line x1="27" y1="37" x2="73" y2="63"/><line x1="73" y1="37" x2="27" y2="63"/></g><circle cx="50" cy="50" r="5" fill="#fff" stroke="${ink}" stroke-width="3"/>`;
      default:
        return null;
    }
  }

  return { getGlyph };
})();

window.QcvnGlyphsExt = QcvnGlyphsExt;
