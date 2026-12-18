/**
 * 09e_qcvn_glyphs_ext2.js - Extended Vector Glyphs Part 2 (Full 285 QCVN 41:2024 & 600-Q Bo Cong An)
 */

const QcvnGlyphsExt2 = (function () {
  function fitF(t, maxPx, maxSz, minSz) {
    const s = String(t || '');
    const len = Math.max(1, s.length);
    const fac = /^[0-9./\-\s←→]+$/.test(s) ? 0.65 : 0.74;
    return Math.max(minSz || 7, Math.min(maxSz, Number((maxPx / (len * fac)).toFixed(1))));
  }

  function miniCar(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.45}) translate(-50,-50)" fill="${c}">
      <path d="M25,54 L32,38 H68 L75,54 H80 V66 H73 V72 H63 V66 H37 V72 H27 V66 H20 V54 Z"/>
      <rect x="35" y="42" width="30" height="10" rx="2" fill="#fff"/>
    </g>`;
  }

  function miniTruck(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.48}) translate(-50,-50)">
      <rect x="18" y="34" width="42" height="26" rx="2" fill="${c}"/>
      <path d="M62,42 H76 L82,52 V60 H62 Z" fill="${c}"/>
      <circle cx="30" cy="64" r="6" fill="${c}"/><circle cx="70" cy="64" r="6" fill="${c}"/>
    </g>`;
  }

  function miniMoto(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.52}) translate(-50,-50)" fill="none" stroke="${c}">
      <circle cx="30" cy="62" r="9" stroke-width="4.5"/><circle cx="70" cy="62" r="9" stroke-width="4.5"/>
      <path d="M30,62 L44,44 H62 L70,62 M44,44 L54,60 H34" stroke-width="4.5"/>
      <circle cx="50" cy="31" r="5" fill="${c}" stroke="none"/>
    </g>`;
  }

  function miniBike(c, tx, ty, sc) {
    return `<g transform="translate(${tx},${ty}) scale(${sc || 0.52}) translate(-50,-50)" fill="none" stroke="${c}">
      <circle cx="30" cy="60" r="10" stroke-width="4"/><circle cx="70" cy="60" r="10" stroke-width="4"/>
      <polyline points="30,60 46,42 66,42 50,60 30,60" stroke-width="4"/>
    </g>`;
  }

  function getGlyph(name, param, pal) {
    const ink = pal.ink;
    const red = pal.red;
    const white = pal.white;
    const blue = pal.blue;
    const p = String(param || '');

    switch (name) {
      /* === P EXTRA === */
      case 'p2_heavy_trailer':
        return `<rect x="15" y="36" width="24" height="20" fill="${ink}"/><rect x="42" y="36" width="24" height="20" fill="${ink}"/><path d="M68,42 H79 L84,50 V56 H68 Z" fill="${ink}"/><circle cx="22" cy="61" r="4.5" fill="${ink}"/><circle cx="34" cy="61" r="4.5" fill="${ink}"/><circle cx="50" cy="61" r="4.5" fill="${ink}"/><circle cx="75" cy="61" r="4.5" fill="${ink}"/>`;
      case 'p2_car_no_lu':
        return `<path d="M66,56 V36 A11,11 0 0 0 44,36 V48 M66,38 H32" fill="none" stroke="${ink}" stroke-width="5.5"/><polygon points="22,38 35,30 35,46" fill="${ink}"/><polygon points="44,56 36,44 52,44" fill="${ink}"/>` + miniCar(ink, 52, 72, 0.45);
      case 'p2_car_no_ru':
        return `<path d="M34,56 V36 A11,11 0 0 1 56,36 V48 M34,38 H68" fill="none" stroke="${ink}" stroke-width="5.5"/><polygon points="78,38 65,30 65,46" fill="${ink}"/><polygon points="56,56 48,44 64,44" fill="${ink}"/>` + miniCar(ink, 48, 72, 0.45);
      case 'p2_lane_ban':
        return `<line x1="50" y1="16" x2="50" y2="84" stroke="${white}" stroke-width="3" stroke-dasharray="5,4"/>
          <circle cx="31" cy="39" r="15" fill="#fff" stroke="${red}" stroke-width="4"/>${miniTruck(ink, 31, 40, 0.25)}<line x1="21" y1="29" x2="41" y2="49" stroke="${red}" stroke-width="3"/>
          <line x1="31" y1="78" x2="31" y2="62" stroke="${white}" stroke-width="4"/><polygon points="31,56 26,64 36,64" fill="${white}"/>
          ${miniCar(white, 69, 40, 0.36)}<line x1="69" y1="78" x2="69" y2="62" stroke="${white}" stroke-width="4"/><polygon points="69,56 64,64 74,64" fill="${white}"/>`;
      case 'p2_zone_nopark':
        return `<circle cx="50" cy="44" r="24" fill="${blue}" stroke="${red}" stroke-width="5.5"/><line x1="34" y1="28" x2="66" y2="60" stroke="${red}" stroke-width="5"/><text x="50" y="84" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${ink}">${p || 'ZONE'}</text>`;
      case 'p2_zone_30':
        return `<circle cx="50" cy="44" r="24" fill="#fff" stroke="${red}" stroke-width="5.5"/><text x="50" y="51" text-anchor="middle" font-family="Arial" font-weight="900" font-size="22" fill="${ink}">${p || '30'}</text><text x="50" y="84" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">ZONE</text>`;

      /* === W EXTRA === */
      case 'w2_minor_right':
        return `<line x1="46" y1="42" x2="46" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="46,32 38,44 54,44" fill="${ink}"/><line x1="46" y1="60" x2="68" y2="60" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_minor_left':
        return `<line x1="54" y1="42" x2="54" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="54,32 46,44 62,44" fill="${ink}"/><line x1="32" y1="60" x2="54" y2="60" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_stag_rl':
        return `<line x1="50" y1="41" x2="50" y2="79" stroke="${ink}" stroke-width="7.5"/><polygon points="50,31 42,43 58,43" fill="${ink}"/><line x1="50" y1="66" x2="69" y2="66" stroke="${ink}" stroke-width="4"/><line x1="31" y1="53" x2="50" y2="53" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_stag_lr':
        return `<line x1="50" y1="41" x2="50" y2="79" stroke="${ink}" stroke-width="7.5"/><polygon points="50,31 42,43 58,43" fill="${ink}"/><line x1="31" y1="66" x2="50" y2="66" stroke="${ink}" stroke-width="4"/><line x1="50" y1="53" x2="69" y2="53" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_merge_right':
        return `<line x1="46" y1="41" x2="46" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="46,31 38,43 54,43" fill="${ink}"/><line x1="48" y1="56" x2="67" y2="75" stroke="${ink}" stroke-width="4.5"/>`;
      case 'w2_merge_left':
        return `<line x1="54" y1="41" x2="54" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="54,31 46,43 62,43" fill="${ink}"/><line x1="52" y1="56" x2="33" y2="75" stroke="${ink}" stroke-width="4.5"/>`;
      case 'w2_angle_right':
        return `<line x1="46" y1="41" x2="46" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="46,31 38,43 54,43" fill="${ink}"/><line x1="48" y1="66" x2="66" y2="48" stroke="${ink}" stroke-width="4.5"/>`;
      case 'w2_angle_left':
        return `<line x1="54" y1="41" x2="54" y2="79" stroke="${ink}" stroke-width="8"/><polygon points="54,31 46,43 62,43" fill="${ink}"/><line x1="52" y1="66" x2="34" y2="48" stroke="${ink}" stroke-width="4.5"/>`;
      case 'w2_curve_junc_r':
        return `<path d="M44,79 V56 L62,44" fill="none" stroke="${ink}" stroke-width="7.5" stroke-linejoin="round"/><line x1="44" y1="56" x2="32" y2="56" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_curve_junc_l':
        return `<path d="M56,79 V56 L38,44" fill="none" stroke="${ink}" stroke-width="7.5" stroke-linejoin="round"/><line x1="56" y1="56" x2="68" y2="56" stroke="${ink}" stroke-width="4"/>`;
      case 'w2_cliff_left':
        return `<polygon points="76,78 48,78 48,58 76,58" fill="${ink}"/><g transform="rotate(-20,44,50)">${miniCar(ink, 44, 50, 0.36)}</g><path d="M22,77 Q30,73 38,77 T48,77" fill="none" stroke="${ink}" stroke-width="3"/>`;
      case 'w2_flash_flood':
        return miniCar(ink, 50, 52, 0.42) + `<path d="M22,66 Q31,60 40,66 T58,66 T78,66 M22,74 Q31,68 40,74 T58,74 T78,74" fill="none" stroke="${blue}" stroke-width="3.2"/>`;
      case 'w2_cliff_wall_r':
        return `<polygon points="76,79 76,42 54,42 62,56 56,68 62,79" fill="${ink}"/>` + miniCar(ink, 40, 70, 0.36);
      case 'w2_rail_bars2':
        return `<g fill="${red}"><polygon points="30,28 70,42 70,52 30,38"/><polygon points="30,54 70,68 70,78 30,64"/></g>`;
      case 'w2_rail_bars1':
        return `<g fill="${red}"><polygon points="30,42 70,56 70,66 30,52"/></g>`;
      case 'w2_obs_right':
        return `<rect x="36" y="42" width="12" height="12" rx="2" fill="${ink}"/><path d="M48,79 V62 L62,54" fill="none" stroke="${ink}" stroke-width="5"/><polygon points="69,50 58,49 63,59" fill="${ink}"/>`;

      /* === R EXTRA === */
      case 'r2_island_dir':
        return `<circle cx="34" cy="56" r="9" fill="#fff" opacity="0.45"/><line x1="54" y1="78" x2="54" y2="30" stroke="${white}" stroke-width="7"/><polygon points="54,20 44,34 64,34" fill="${white}"/><path d="M54,54 H72" stroke="${white}" stroke-width="7"/><polygon points="82,54 69,45 69,63" fill="${white}"/>`;
      case 'r2_road_moto':
        return miniMoto(white, 50, 50, 0.92);
      case 'r2_road_bike':
        return miniBike(white, 50, 50, 0.92);
      case 'r2_lane_truck_bus':
        return miniTruck(white, 34, 42, 0.45) + `<rect x="52" y="32" width="28" height="18" rx="3" fill="${white}"/><line x1="50" y1="78" x2="50" y2="62" stroke="${white}" stroke-width="5"/><polygon points="50,55 42,65 58,65" fill="${white}"/>`;
      case 'r2_reg_zone':
        return `<circle cx="50" cy="44" r="22" fill="none" stroke="${white}" stroke-width="4"/><text x="50" y="51" text-anchor="middle" font-family="Arial" font-weight="900" font-size="22" fill="${white}">${p || '50'}</text><text x="50" y="80" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11" fill="${white}">ZONE</text>`;

      /* === I EXTRA === */
      case 'i2_dead_left':
        return `<line x1="64" y1="78" x2="64" y2="24" stroke="${white}" stroke-width="11"/><line x1="64" y1="50" x2="34" y2="50" stroke="${white}" stroke-width="9"/><rect x="26" y="38" width="9" height="24" fill="${red}"/>`;
      case 'i2_oneway_r':
        return `<line x1="20" y1="50" x2="64" y2="50" stroke="${white}" stroke-width="12"/><polygon points="82,50 60,32 60,68" fill="${white}"/>`;
      case 'i2_oneway_l':
        return `<line x1="80" y1="50" x2="36" y2="50" stroke="${white}" stroke-width="12"/><polygon points="18,50 40,32 40,68" fill="${white}"/>`;
      case 'i2_park_curb':
        return `<text x="50" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="26" fill="${white}">P</text><rect x="20" y="64" width="32" height="14" fill="${white}"/><line x1="52" y1="76" x2="80" y2="76" stroke="${white}" stroke-width="4"/>${miniCar(white, 54, 58, 0.45)}`;
      case 'i2_bus_left':
        return `<path d="M58,76 V42 H32" fill="none" stroke="${white}" stroke-width="7" stroke-linejoin="round"/><polygon points="22,42 35,33 35,51" fill="${white}"/><rect x="46" y="56" width="30" height="16" rx="3" fill="${white}"/>`;
      case 'i2_bus_right':
        return `<path d="M42,76 V42 H68" fill="none" stroke="${white}" stroke-width="7" stroke-linejoin="round"/><polygon points="78,42 65,33 65,51" fill="${white}"/><rect x="24" y="56" width="30" height="16" rx="3" fill="${white}"/>`;
      case 'i2_cross_r':
        return `<polygon points="50,18 82,78 18,78" fill="#fff"/><circle cx="52" cy="40" r="4.5" fill="${ink}"/><path d="M52,45 L50,59 L43,69 M50,59 L58,69" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/><g fill="${ink}"><rect x="30" y="72" width="8" height="3.5"/><rect x="46" y="72" width="8" height="3.5"/><rect x="62" y="72" width="8" height="3.5"/></g>`;
      case 'i2_bridge_r':
        return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/><path d="M24,68 H36 V56 H48 V44 H76" fill="none" stroke="${ink}" stroke-width="4.5"/><circle cx="56" cy="30" r="4.5" fill="${ink}"/><path d="M56,35 V44" stroke="${ink}" stroke-width="3.8"/>`;
      case 'i2_subway_r':
        return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/><path d="M24,36 H36 V48 H48 V60 H76" fill="none" stroke="${ink}" stroke-width="4.5"/><circle cx="56" cy="46" r="4.5" fill="${ink}"/><path d="M56,51 V60" stroke="${ink}" stroke-width="3.8"/>`;
      case 'i2_weigh':
        return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/>${miniTruck(ink, 50, 44, 0.45)}<text x="50" y="72" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="${ink}">${p || 'CÂN XE'}</text>`;
      case 'i2_metro_stop':
        return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/><rect x="32" y="26" width="36" height="30" rx="4" fill="${blue}"/><rect x="37" y="31" width="26" height="12" fill="#fff"/><text x="50" y="73" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="${blue}">${p || 'METRO'}</text>`;
      case 'i2_bridge_name':
        const tBN = p || 'CẦU SÀI GÒN'; const szBN = fitF(tBN, 66, 10.5, 7.5); return `<text x="50" y="45" text-anchor="middle" font-family="Arial" font-weight="900" font-size="10.5" fill="${white}">TÊN CẦU</text><text x="50" y="64" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szBN}" fill="${white}">${tBN}</text>`;
      case 'i2_work_500':
        return `<polygon points="50,20 74,56 26,56" fill="#ffde00" stroke="${red}" stroke-width="4"/><text x="50" y="76" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" fill="${white}">${p || '500m'}</text>`;
      case 'i2_park_disabled':
        return `<text x="34" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="30" fill="${white}">P</text><circle cx="62" cy="40" r="5" fill="${white}"/><path d="M62,46 V58 H73 L77,70" fill="none" stroke="${white}" stroke-width="4.5" stroke-linecap="round"/><path d="M55,54 A10,10 0 1 0 69,66" fill="none" stroke="${white}" stroke-width="4"/>`;
      case 'i2_hwy_spd': {
        const parts = (p || '120|60').split('|');
        return `<circle cx="50" cy="34" r="16" fill="#fff" stroke="${red}" stroke-width="4.5"/><text x="50" y="39" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11.5" fill="${ink}">${parts[0] || '120'}</text>
          <circle cx="50" cy="69" r="15" fill="${blue}" stroke="#fff" stroke-width="2"/><text x="50" y="74" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="#fff">${parts[1] || '60'}</text>`;
      }
      case 'i2_hwy_gap':
        return `${miniCar(white, 30, 38, 0.34)}${miniCar(white, 70, 38, 0.34)}<line x1="34" y1="62" x2="66" y2="62" stroke="${white}" stroke-width="4"/><text x="50" y="79" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="${white}">${p || '100m'}</text>`;
      case 'i2_hwy_merge':
        return `<line x1="40" y1="78" x2="40" y2="28" stroke="${white}" stroke-width="8"/><polygon points="40,18 30,32 50,32" fill="${white}"/><path d="M70,78 L46,48" stroke="${white}" stroke-width="6.5" stroke-linecap="round"/>`;

      /* === S EXTRA === */
      case 's2_arr_left':
        return `<line x1="78" y1="50" x2="34" y2="50" stroke="${ink}" stroke-width="9"/><polygon points="20,50 39,36 39,64" fill="${ink}"/>`;
      case 's2_arr_up':
        return `<line x1="50" y1="78" x2="50" y2="34" stroke="${ink}" stroke-width="9"/><polygon points="50,20 35,38 65,38" fill="${ink}"/>`;
      case 's2_arr_down':
        return `<line x1="50" y1="22" x2="50" y2="66" stroke="${ink}" stroke-width="9"/><polygon points="50,80 35,62 65,62" fill="${ink}"/>`;
      case 's2_prio_left':
        return `<path d="M50,78 V50 H22" fill="none" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/><path d="M50,24 V50 H76" fill="none" stroke="${ink}" stroke-width="3.5"/>`;
      case 's2_only_car':
        return miniCar(ink, 50, 50, 0.88);
      default:
        return null;
    }
  }

  return { getGlyph };
})();

window.QcvnGlyphsExt2 = QcvnGlyphsExt2;
