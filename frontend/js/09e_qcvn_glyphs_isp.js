/**
 * 09e_qcvn_glyphs_isp.js - High-Contrast Vector Glyphs for QCVN Groups I (Informational),
 * S (Supplementary Panels) & PUB (Public/School/International Safety Signs).
 */

const QcvnGlyphsISP = (function () {
  function fitF(t, maxPx, maxSz, minSz) {
    const s = String(t || '');
    const len = Math.max(1, s.length);
    const fac = /^[0-9./\-\s←→]+$/.test(s) ? 0.65 : 0.74;
    return Math.max(minSz || 7, Math.min(maxSz, Number((maxPx / (len * fac)).toFixed(1))));
  }

  function whiteCard(inner) {
    return `<rect x="20" y="20" width="60" height="60" rx="4" fill="#fff"/>` + inner;
  }

  function getGlyph(name, param, pal) {
    const ink = pal.ink;
    const red = pal.red;
    const white = pal.white;
    const blue = pal.blue;
    const green = pal.green;
    const p = String(param || '');

    switch (name) {
      /* === GROUP I: INFORMATIONAL & EXPRESSWAY === */
      case 'i_dead_right':
        return `<line x1="36" y1="78" x2="36" y2="24" stroke="${white}" stroke-width="11"/><line x1="36" y1="50" x2="66" y2="50" stroke="${white}" stroke-width="9"/><rect x="65" y="38" width="9" height="24" fill="${red}"/>`;
      case 'i_dead_up':
        return `<line x1="50" y1="80" x2="50" y2="34" stroke="${white}" stroke-width="12"/><rect x="30" y="24" width="40" height="11" fill="${red}"/>`;
      case 'i_prio_narrow':
        return `<path d="M62,76 V34" stroke="${white}" stroke-width="9"/><polygon points="62,22 50,37 74,37" fill="${white}"/><path d="M36,26 V64" stroke="${red}" stroke-width="7"/><polygon points="36,75 27,61 45,61" fill="${red}"/>`;
      case 'i_one_way':
        return `<line x1="50" y1="80" x2="50" y2="36" stroke="${white}" stroke-width="12"/><polygon points="50,18 32,40 68,40" fill="${white}"/>`;
      case 'i_parking':
        return `<text x="50" y="69" text-anchor="middle" font-family="Arial" font-weight="900" font-size="56" fill="${white}">${p || 'P'}</text>`;
      case 'i_uturn':
        return `<path d="M64,76 V42 A14,14 0 0 0 36,42 V60" fill="none" stroke="${white}" stroke-width="8.5"/><polygon points="36,74 24,57 48,57" fill="${white}"/>`;
      case 'i_crosswalk':
        return `<polygon points="50,18 82,78 18,78" fill="#fff"/><circle cx="50" cy="40" r="4.5" fill="${ink}"/><path d="M50,45 L48,59 L42,69 M48,59 L55,69 M49,49 L41,56 M49,49 L57,55" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/><g fill="${ink}"><rect x="30" y="72" width="7" height="3.5"/><rect x="41" y="72" width="7" height="3.5"/><rect x="52" y="72" width="7" height="3.5"/><rect x="63" y="72" width="7" height="3.5"/></g>`;
      case 'i_footbridge':
        return whiteCard(`<path d="M24,68 H34 V58 H44 V48 H56 V58 H66 V68 H76" fill="none" stroke="${ink}" stroke-width="4.5"/><circle cx="50" cy="30" r="4.5" fill="${ink}"/><path d="M50,35 L48,47 M50,38 L42,43 M50,38 L58,43" stroke="${ink}" stroke-width="3.8" fill="none"/>`);
      case 'i_underpass_ped':
        return whiteCard(`<path d="M24,36 H34 V46 H44 V56 H56 V46 H66 V36 H76" fill="none" stroke="${ink}" stroke-width="4.5"/><circle cx="50" cy="63" r="4" fill="${ink}"/><path d="M50,67 V76 M44,72 H56" stroke="${ink}" stroke-width="3.5" fill="none"/>`);
      case 'i_hospital':
        return `<text x="50" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="24" fill="${white}">H</text><rect x="24" y="54" width="52" height="10" rx="2" fill="${white}"/><rect x="24" y="46" width="8" height="26" fill="${white}"/><rect x="68" y="56" width="8" height="16" fill="${white}"/><circle cx="38" cy="49" r="4" fill="${white}"/><rect x="47" y="42" width="6" height="12" fill="${red}"/><rect x="44" y="45" width="12" height="6" fill="${red}"/>`;
      case 'i_firstaid':
        return whiteCard(`<rect x="43" y="28" width="14" height="44" fill="${red}"/><rect x="28" y="43" width="44" height="14" fill="${red}"/>`);
      case 'i_repair':
        return whiteCard(`<path d="M36,68 L62,42 A11,11 0 1 0 56,36 L30,62 A6,6 0 1 0 36,68 Z" fill="${ink}"/><circle cx="64" cy="34" r="4" fill="#fff"/>`);
      case 'i_fuel':
        return whiteCard(`<rect x="31" y="30" width="26" height="42" rx="3" fill="${ink}"/><rect x="35" y="34" width="18" height="12" fill="#fff"/><path d="M57,38 H65 V62 A4,4 0 0 1 57,62" fill="none" stroke="${ink}" stroke-width="4"/><rect x="27" y="70" width="34" height="4" fill="${ink}"/>`);
      case 'i_carwash':
        return whiteCard(`<path d="M30,58 L35,47 H65 L70,58 H73 V67 H27 V58 Z" fill="${ink}"/><rect x="37" y="50" width="26" height="6" fill="#fff"/><g stroke="${blue}" stroke-width="2.5" stroke-dasharray="4,3"><line x1="36" y1="26" x2="36" y2="43"/><line x1="50" y1="24" x2="50" y2="43"/><line x1="64" y1="26" x2="64" y2="43"/></g>`);
      case 'i_phone':
        return whiteCard(`<path d="M36,28 C28,36 28,64 36,72 L45,65 L41,57 C39,53 39,47 41,43 L45,35 Z" fill="${ink}"/><path d="M52,42 Q60,50 52,58 M58,36 Q70,50 58,64" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`);
      case 'i_food':
        return whiteCard(`<path d="M36,27 V46 M40,27 V46 M44,27 V46 M36,46 Q40,51 44,46 M40,50 V73" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M60,27 V73 M60,27 Q67,38 60,50" fill="${ink}" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`);
      case 'i_hotel':
        return whiteCard(`<rect x="25" y="42" width="5" height="28" fill="${ink}"/><rect x="70" y="50" width="5" height="20" fill="${ink}"/><rect x="25" y="56" width="50" height="7" fill="${ink}"/><circle cx="36" cy="50" r="4.5" fill="${ink}"/><rect x="43" y="48" width="25" height="7" rx="3" fill="${ink}"/>`);
      case 'i_busstop':
        return whiteCard(`<rect x="28" y="34" width="44" height="24" rx="4" fill="${ink}"/><rect x="32" y="38" width="9" height="8" fill="#fff"/><rect x="44" y="38" width="9" height="8" fill="#fff"/><rect x="56" y="38" width="12" height="8" fill="#fff"/><circle cx="37" cy="61" r="4.5" fill="${ink}"/><circle cx="63" cy="61" r="4.5" fill="${ink}"/>`);
      case 'i_wc':
        return whiteCard(`<text x="50" y="60" text-anchor="middle" font-family="Arial" font-weight="900" font-size="28" fill="${ink}">WC</text>`);
      case 'i_expressway':
        return `<polygon points="24,80 42,24 47,24 38,80" fill="${white}"/><polygon points="76,80 58,24 53,24 62,80" fill="${white}"/><rect x="20" y="42" width="60" height="8" fill="${white}"/><rect x="20" y="44" width="60" height="4" fill="${green}"/><line x1="50" y1="54" x2="50" y2="78" stroke="${white}" stroke-width="3" stroke-dasharray="5,4"/>`;
      case 'i_etc':
        return `<text x="50" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="24" fill="${white}">${p || 'ETC'}</text><path d="M32,60 Q50,48 68,60 M39,69 Q50,60 61,69" fill="none" stroke="${white}" stroke-width="4" stroke-linecap="round"/>`;
      case 'i_sos':
        return `<text x="50" y="48" text-anchor="middle" font-family="Arial" font-weight="900" font-size="26" fill="${white}">${p || 'SOS'}</text><text x="50" y="70" text-anchor="middle" font-family="Arial" font-weight="800" font-size="11" fill="${white}">KHẨN CẤP</text>`;
      case 'i_exit_hwy':
        return `<text x="46" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="19" fill="${white}">${p || 'EXIT'}</text><path d="M30,74 L66,46" stroke="${white}" stroke-width="8" stroke-linecap="round"/><polygon points="76,38 56,42 68,57" fill="${white}"/>`;

      /* === GROUP S: SUPPLEMENTARY PANELS === */
      case 's_scope':
        return `<line x1="20" y1="74" x2="20" y2="30" stroke="${ink}" stroke-width="4"/><polygon points="20,22 14,32 26,32" fill="${ink}"/><line x1="80" y1="74" x2="80" y2="30" stroke="${ink}" stroke-width="4"/><polygon points="80,22 74,32 86,32" fill="${ink}"/><text x="50" y="57" text-anchor="middle" font-family="Arial" font-weight="900" font-size="16" fill="${ink}">${p || '500m'}</text>`;
      case 's_dist':
        return `<text x="50" y="59" text-anchor="middle" font-family="Arial" font-weight="900" font-size="26" fill="${ink}">${p || '200m'}</text>`;
      case 's_arr_right':
        return `<line x1="22" y1="50" x2="66" y2="50" stroke="${ink}" stroke-width="9"/><polygon points="80,50 61,36 61,64" fill="${ink}"/>`;
      case 's_arr_both':
        return `<line x1="30" y1="50" x2="70" y2="50" stroke="${ink}" stroke-width="8"/><polygon points="18,50 34,38 34,62" fill="${ink}"/><polygon points="82,50 66,38 66,62" fill="${ink}"/>`;
      case 's_lane_down':
        return `<line x1="50" y1="24" x2="50" y2="64" stroke="${ink}" stroke-width="10"/><polygon points="50,78 34,58 66,58" fill="${ink}"/>`;
      case 's_only_truck':
        return `<rect x="22" y="36" width="36" height="24" rx="2" fill="${ink}"/><path d="M60,44 H73 L79,53 V60 H60 Z" fill="${ink}"/><rect x="63" y="47" width="8" height="6" fill="#fff"/><circle cx="33" cy="63" r="5.5" fill="${ink}"/><circle cx="69" cy="63" r="5.5" fill="${ink}"/>`;
      case 's_prio_course':
        return `<path d="M50,78 V50 H78" fill="none" stroke="${ink}" stroke-width="10" stroke-linejoin="round"/><path d="M50,24 V50 H24" fill="none" stroke="${ink}" stroke-width="3.5"/>`;
      case 's_chevron':
        return `<g fill="${red}"><polygon points="22,22 36,22 50,50 36,78 22,78 36,50"/><polygon points="50,22 64,22 78,50 64,78 50,78 64,50"/></g>`;
      case 's_time':
        return `<text x="50" y="44" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13.5" fill="${ink}">06h - 09h</text><text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13.5" fill="${ink}">16h - 19h</text>`;
      case 's_text':
        const tSTx = p || 'AN TOÀN 4.5m'; const szSTx = fitF(tSTx, 68, 11.5, 7.5); return `<text x="50" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="11" fill="${ink}">CHIỀU CAO</text><text x="50" y="65" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${szSTx}" fill="${ink}">${tSTx}</text>`;

      /* === GROUP PUB: PUBLIC, SCHOOL & INTERNATIONAL SAFETY === */
      case 'pub_no_smoke':
        return `<rect x="24" y="54" width="44" height="10" fill="${ink}"/><rect x="70" y="54" width="6" height="10" fill="${red}"/><path d="M72,48 Q77,42 72,36 M66,48 Q70,42 66,37" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
      case 'pub_no_phone':
        return `<rect x="37" y="25" width="26" height="48" rx="4" fill="none" stroke="${ink}" stroke-width="5"/><rect x="42" y="32" width="16" height="28" fill="${ink}" opacity="0.2"/><circle cx="50" cy="66" r="2.8" fill="${ink}"/>`;
      case 'pub_no_food':
        return `<path d="M28,44 H48 L45,68 H31 Z" fill="${ink}"/><line x1="38" y1="32" x2="43" y2="44" stroke="${ink}" stroke-width="3.5"/><path d="M55,50 Q64,38 73,50 Z" fill="${ink}"/><rect x="54" y="53" width="20" height="5" rx="2" fill="${ink}"/><rect x="55" y="61" width="18" height="6" rx="2" fill="${ink}"/>`;
      case 'pub_no_cam':
        return `<rect x="26" y="39" width="48" height="28" rx="4" fill="${ink}"/><rect x="40" y="32" width="20" height="7" rx="2" fill="${ink}"/><circle cx="50" cy="53" r="9" fill="#fff"/><circle cx="50" cy="53" r="5" fill="${ink}"/>`;
      case 'pub_no_litter':
        return `<rect x="44" y="48" width="24" height="24" fill="none" stroke="${ink}" stroke-width="4.5"/><circle cx="34" cy="34" r="5" fill="${ink}"/><path d="M34,40 L34,58 L28,72 M34,58 L40,72 M34,44 L48,46" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="56" cy="40" r="3" fill="${ink}"/>`;
      case 'pub_no_pets':
        return `<g fill="${ink}"><rect x="34" y="48" width="28" height="14" rx="4"/><circle cx="64" cy="42" r="7"/><polygon points="62,34 67,38 60,40"/><path d="M38,62 V74 M44,62 V74 M54,62 V74 M60,62 V74 M34,50 L26,44" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></g>`;
      case 'pub_no_swim':
        return `<path d="M22,64 Q32,56 42,64 T62,64 T78,64" fill="none" stroke="${ink}" stroke-width="5"/><circle cx="58" cy="40" r="6.5" fill="${ink}"/><path d="M32,54 L48,46 L62,55" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
      case 'pub_no_grass':
        return `<path d="M28,70 L32,52 L38,70 L44,50 L50,70 L56,50 L62,70 L68,52 L72,70" fill="none" stroke="${ink}" stroke-width="3.5"/><path d="M36,36 C46,32 58,36 60,44 C56,48 42,48 34,44 Z" fill="${ink}"/>`;
      case 'pub_no_touch':
        return `<g fill="${ink}"><rect x="36" y="46" width="28" height="24" rx="6"/><rect x="36" y="29" width="5.5" height="20" rx="2.5"/><rect x="43.5" y="25" width="5.5" height="23" rx="2.5"/><rect x="51" y="27" width="5.5" height="21" rx="2.5"/><rect x="58.5" y="32" width="5.5" height="17" rx="2.5"/></g>`;
      case 'pub_staff':
        return `<rect x="14" y="20" width="72" height="24" fill="${red}"/><text x="50" y="37" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="#fff">NO ENTRY</text><text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">STAFF</text><text x="50" y="76" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${ink}">ONLY</text>`;
      case 'pub_wet_floor':
        return `<circle cx="52" cy="40" r="4.5" fill="${ink}"/><path d="M50,45 L46,59 L34,72 M46,59 L60,70 M49,49 L38,53 M49,49 L62,51" fill="none" stroke="${ink}" stroke-width="4.2" stroke-linecap="round"/><ellipse cx="50" cy="77" rx="22" ry="3.5" fill="${ink}"/>`;
      case 'pub_high_volt':
        return `<polygon points="54,34 39,58 49,58 45,78 63,52 52,52" fill="${ink}"/>`;
      case 'pub_fire':
        return `<path d="M50,36 C60,48 64,58 61,68 C58,76 42,76 39,68 C36,59 42,50 45,46 C46,52 48,54 50,36 Z" fill="${ink}"/><path d="M50,55 C55,61 54,70 50,72 C46,70 45,61 50,55 Z" fill="#fff"/>`;
      case 'pub_exit':
        return `<rect x="18" y="22" width="24" height="54" fill="${white}"/><circle cx="56" cy="34" r="6" fill="${white}"/><path d="M54,42 L48,56 L38,68 M50,54 L64,66 M52,45 L68,48 M52,45 L40,48" fill="none" stroke="${white}" stroke-width="5" stroke-linecap="round"/><text x="68" y="28" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="${white}">EXIT</text>`;
      case 'pub_extinguisher':
        return `<rect x="38" y="38" width="24" height="40" rx="6" fill="${white}"/><rect x="46" y="28" width="8" height="10" fill="${white}"/><path d="M40,30 H62 L68,38" fill="none" stroke="${white}" stroke-width="4"/><rect x="43" y="48" width="14" height="14" fill="${red}"/>`;
      case 'pub_cctv':
        return `<rect x="24" y="34" width="38" height="18" rx="3" fill="${white}" transform="rotate(14,43,43)"/><polygon points="62,43 76,48 72,58 58,52" fill="${white}"/><path d="M36,52 V68 H24" fill="none" stroke="${white}" stroke-width="4.5"/><text x="50" y="80" text-anchor="middle" font-family="Arial" font-weight="900" font-size="13" fill="${white}">CCTV 24/7</text>`;
      case 'pub_helmet':
        return `<path d="M26,56 A24,24 0 0 1 74,56 Z" fill="${white}"/><rect x="21" y="54" width="58" height="7" rx="3" fill="${white}"/><rect x="46" y="29" width="8" height="16" rx="2" fill="${white}"/>`;
      case 'pub_fragile':
        return `<path d="M36,24 H64 L61,44 A11,11 0 0 1 39,44 Z" fill="${ink}"/><path d="M50,24 L47,33 L53,37 L49,44" fill="none" stroke="#fff" stroke-width="2.5"/><line x1="50" y1="53" x2="50" y2="70" stroke="${ink}" stroke-width="5"/><line x1="37" y1="70" x2="63" y2="70" stroke="${ink}" stroke-width="5"/><text x="50" y="82" text-anchor="middle" font-family="Arial" font-weight="900" font-size="10" fill="${ink}">FRAGILE</text>`;
      case 'pub_toxic':
        return `<circle cx="50" cy="52" r="10" fill="${ink}"/><circle cx="46" cy="51" r="2.2" fill="#fff"/><circle cx="54" cy="51" r="2.2" fill="#fff"/><line x1="35" y1="68" x2="65" y2="78" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/><line x1="65" y1="68" x2="35" y2="78" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`;
      case 'pub_quiet':
        return `<circle cx="50" cy="36" r="13" fill="${white}"/><rect x="47" y="40" width="6" height="22" rx="3" fill="${blue}" stroke="${white}" stroke-width="2"/><text x="50" y="79" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" fill="${white}">QUIET</text>`;
      case 'pub_wifi':
        return `<path d="M22,44 Q50,20 78,44" fill="none" stroke="${white}" stroke-width="6.5" stroke-linecap="round"/><path d="M32,55 Q50,38 68,55" fill="none" stroke="${white}" stroke-width="6.5" stroke-linecap="round"/><path d="M41,65 Q50,56 59,65" fill="none" stroke="${white}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="75" r="4.5" fill="${white}"/>`;
      case 'pub_recycle':
        return `<g fill="none" stroke="${white}" stroke-width="6" stroke-linecap="round"><line x1="36" y1="36" x2="64" y2="36"/><line x1="68" y1="42" x2="54" y2="68"/><line x1="46" y1="68" x2="32" y2="42"/></g><polygon points="70,36 58,29 58,43" fill="${white}"/><polygon points="50,74 62,68 51,60" fill="${white}"/><polygon points="29,36 28,49 40,42" fill="${white}"/>`;
      case 'pub_disabled':
        return `<circle cx="48" cy="28" r="6" fill="${white}"/><path d="M48,36 V54 H64 L70,70" fill="none" stroke="${white}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38,48 A14,14 0 1 0 58,64" fill="none" stroke="${white}" stroke-width="5.5"/>`;
      case 'pub_broken':
        return `<rect x="14" y="20" width="72" height="24" fill="${red}"/><text x="50" y="37" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14" fill="#fff">OUT OF</text><text x="50" y="61" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" fill="${ink}">ORDER</text><text x="50" y="76" text-anchor="middle" font-family="Arial" font-weight="700" font-size="10" fill="${ink}">SORRY</text>`;
      case 'pub_wash':
        return `<path d="M30,28 H58 V38 H50 V34 H30 Z" fill="${white}"/><circle cx="54" cy="45" r="3" fill="${white}"/><circle cx="54" cy="54" r="3" fill="${white}"/><path d="M26,64 Q42,58 58,64 L74,60 V70 L56,74 Q40,74 26,70 Z" fill="${white}"/>`;
      case 'pub_power_off':
        return `<circle cx="50" cy="46" r="19" fill="none" stroke="${white}" stroke-width="6.5" stroke-dasharray="92 28" transform="rotate(-68,50,46)"/><line x1="50" y1="24" x2="50" y2="46" stroke="${white}" stroke-width="6.5" stroke-linecap="round"/><text x="50" y="80" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="${white}">TURN OFF</text>`;
      default:
        return null;
    }
  }

  return { getGlyph };
})();

window.QcvnGlyphsISP = QcvnGlyphsISP;
