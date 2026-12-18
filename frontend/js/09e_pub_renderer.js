/**
 * 09e_pub_renderer.js - Industrial ISO/OSHA + Typography + 64 Crisp Mini-Icons Renderer (v3.2)
 * Powers 6 authentic exam-style templates:
 *   ISO_DANGER, ISO_CAUTION, ISO_NOTICE, ISO_SAFETY, ISO_PROHIBIT_TXT, ISO_LABEL
 * Also provides mini-icons for W_TRI hazard signs (biohazard, radiation, corrosive, explosive, hot, laser).
 */

const PubRenderer = (function () {
  function escXml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fitSize(text, maxPx, baseSz) {
    const len = Math.max(1, String(text || '').length);
    return Math.max(6.2, Math.min(baseSz, Number((maxPx / (len * 0.74)).toFixed(1))));
  }

  function getMiniIcon(name, c) {
    switch (name) {
      case 'ico_mute':
        return `<polygon points="10,16 17,16 24,10 24,30 17,24 10,24" fill="${c}"/><line x1="27" y1="14" x2="35" y2="26" stroke="${c}" stroke-width="3"/><line x1="35" y1="14" x2="27" y2="26" stroke="${c}" stroke-width="3"/>`;
      case 'ico_book':
        return `<path d="M8,12 Q14,10 20,13 Q26,10 32,12 V30 Q26,28 20,31 Q14,28 8,30 Z" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="20" y1="13" x2="20" y2="31" stroke="${c}" stroke-width="2.4"/>`;
      case 'ico_calc':
        return `<rect x="11" y="7" width="18" height="26" rx="2.5" fill="none" stroke="${c}" stroke-width="2.6"/><rect x="14" y="10" width="12" height="6" fill="${c}"/><circle cx="16" cy="21" r="1.7" fill="${c}"/><circle cx="20" cy="21" r="1.7" fill="${c}"/><circle cx="24" cy="21" r="1.7" fill="${c}"/><circle cx="16" cy="27" r="1.7" fill="${c}"/><circle cx="20" cy="27" r="1.7" fill="${c}"/><circle cx="24" cy="27" r="1.7" fill="${c}"/>`;
      case 'ico_hand':
        return `<rect x="14" y="18" width="12" height="14" rx="4" fill="${c}"/><line x1="15" y1="19" x2="15" y2="9" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><line x1="18.5" y1="18" x2="18.5" y2="7" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><line x1="22" y1="18" x2="22" y2="8" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><line x1="25.5" y1="20" x2="25.5" y2="11" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'ico_run':
        return `<circle cx="23" cy="10" r="3.5" fill="${c}"/><path d="M21,15 L18,24 L11,31 M18,24 L25,31 M20,17 L13,19 M21,17 L28,19" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
      case 'ico_exam':
        return `<rect x="10" y="7" width="20" height="26" rx="2" fill="none" stroke="${c}" stroke-width="2.5"/><line x1="14" y1="14" x2="26" y2="14" stroke="${c}" stroke-width="2.2"/><line x1="14" y1="20" x2="26" y2="20" stroke="${c}" stroke-width="2.2"/><line x1="14" y1="26" x2="22" y2="26" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_bag':
        return `<rect x="10" y="14" width="20" height="18" rx="3" fill="${c}"/><path d="M15,14 V10 A5,5 0 0 1 25,10 V14" fill="none" stroke="${c}" stroke-width="2.8"/>`;
      case 'ico_trash':
        return `<rect x="13" y="14" width="14" height="18" rx="1.5" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="10" y1="14" x2="30" y2="14" stroke="${c}" stroke-width="2.8"/><rect x="17" y="10" width="6" height="4" fill="${c}"/><line x1="17" y1="18" x2="17" y2="28" stroke="${c}" stroke-width="2"/><line x1="23" y1="18" x2="23" y2="28" stroke="${c}" stroke-width="2"/>`;
      case 'ico_info':
        return `<circle cx="20" cy="20" r="13" fill="none" stroke="${c}" stroke-width="2.8"/><circle cx="20" cy="13.5" r="2.2" fill="${c}"/><rect x="18" y="18" width="4" height="10" rx="1" fill="${c}"/>`;
      case 'ico_ticket':
        return `<rect x="8" y="12" width="24" height="16" rx="2.5" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="15" y1="12" x2="15" y2="28" stroke="${c}" stroke-width="2" stroke-dasharray="2,2"/><line x1="19" y1="18" x2="28" y2="18" stroke="${c}" stroke-width="2.2"/><line x1="19" y1="23" x2="26" y2="23" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_stop_hand':
        return `<polygon points="14,7 26,7 33,14 33,26 26,33 14,33 7,26 7,14" fill="none" stroke="${c}" stroke-width="2.8"/><rect x="18.2" y="12" width="3.6" height="10" rx="1" fill="${c}"/><circle cx="20" cy="26.5" r="2.2" fill="${c}"/>`;
      case 'ico_clock':
        return `<circle cx="20" cy="20" r="13" fill="none" stroke="${c}" stroke-width="2.8"/><path d="M20,12 V20 L26,24" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'ico_flash':
        return `<polygon points="22,7 12,22 19,22 17,33 28,18 21,18" fill="${c}"/>`;
      case 'ico_vape':
        return `<rect x="9" y="19" width="20" height="7" rx="2" fill="${c}"/><rect x="29" y="20" width="4" height="5" fill="${c}"/><path d="M31,15 Q34,11 31,8" fill="none" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_skate':
        return `<rect x="8" y="19" width="24" height="4.5" rx="2" fill="${c}"/><circle cx="14" cy="27" r="3" fill="${c}"/><circle cx="26" cy="27" r="3" fill="${c}"/>`;
      case 'ico_spit':
        return `<circle cx="15" cy="14" r="5" fill="${c}"/><circle cx="26" cy="21" r="2" fill="${c}"/><circle cx="30" cy="27" r="2.4" fill="${c}"/>`;
      case 'ico_shoe':
        return `<path d="M10,27 H31 V22 L23,19 L19,12 H11 V27 Z" fill="${c}"/>`;
      case 'ico_cup':
        return `<path d="M12,11 H28 L25,30 H15 Z" fill="none" stroke="${c}" stroke-width="2.8"/><line x1="13" y1="18" x2="27" y2="18" stroke="${c}" stroke-width="2.4"/>`;
      case 'ico_plane_out':
        return `<g fill="${c}" transform="rotate(-24,20,20)"><path d="M7,20 L17,18 L21,9 L24,9 L22,18 L30,17 L33,14 L35,14 L33,20 L35,26 L33,26 L30,23 L22,22 L24,31 L21,31 L17,22 Z"/></g>`;
      case 'ico_plane_in':
        return `<g fill="${c}" transform="rotate(24,20,20)"><path d="M7,20 L17,18 L21,9 L24,9 L22,18 L30,17 L33,14 L35,14 L33,20 L35,26 L33,26 L30,23 L22,22 L24,31 L21,31 L17,22 Z"/></g>`;
      case 'ico_leaf':
        return `<path d="M10,30 C10,14 22,8 31,9 C31,20 24,30 10,30 Z" fill="${c}"/><path d="M10,30 L25,15" stroke="#fff" stroke-width="2"/>`;
      case 'ico_animal':
        return `<rect x="12" y="16" width="14" height="8" rx="3" fill="${c}"/><circle cx="27" cy="14" r="4" fill="${c}"/><path d="M14,24 V31 M18,24 V31 M22,24 V31 M25,24 V31" stroke="${c}" stroke-width="2.4"/>`;
      case 'ico_dive':
        return `<circle cx="26" cy="14" r="3" fill="${c}"/><path d="M10,12 L22,15 L29,24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M8,30 Q14,27 20,30 T32,30" fill="none" stroke="${c}" stroke-width="2.5"/>`;
      case 'ico_water':
        return `<path d="M8,16 Q14,12 20,16 T32,16 M8,24 Q14,20 20,24 T32,24 M8,31 Q14,27 20,31 T32,31" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'ico_fish':
        return `<path d="M12,20 Q20,11 29,20 Q20,29 12,20 Z" fill="${c}"/><polygon points="12,20 7,14 7,26" fill="${c}"/><circle cx="24" cy="18.5" r="1.5" fill="#fff"/>`;
      case 'ico_camp':
        return `<polygon points="20,9 32,30 8,30" fill="${c}"/><polygon points="20,19 25,30 15,30" fill="#fff"/>`;
      case 'ico_drop':
        return `<path d="M20,8 C20,8 10,19 10,25 A10,10 0 0 0 30,25 C30,19 20,8 20,8 Z" fill="${c}"/>`;
      case 'ico_cash':
        return `<rect x="7" y="12" width="26" height="16" rx="2" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="20" cy="20" r="4.5" fill="${c}"/>`;
      case 'ico_card':
        return `<rect x="7" y="11" width="26" height="18" rx="2.5" fill="none" stroke="${c}" stroke-width="2.6"/><rect x="7" y="15" width="26" height="4.5" fill="${c}"/><rect x="11" y="23" width="7" height="3" fill="${c}"/>`;
      case 'ico_sale':
        return `<path d="M9,19 L20,8 H31 V19 L20,30 Z" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="26" cy="13" r="2.2" fill="${c}"/><text x="19" y="23" text-anchor="middle" font-family="Arial" font-weight="900" font-size="10" fill="${c}">%</text>`;
      case 'ico_queue':
        return `<circle cx="12" cy="13" r="3" fill="${c}"/><rect x="9.5" y="17" width="5" height="13" rx="2" fill="${c}"/><circle cx="20" cy="13" r="3" fill="${c}"/><rect x="17.5" y="17" width="5" height="13" rx="2" fill="${c}"/><circle cx="28" cy="13" r="3" fill="${c}"/><rect x="25.5" y="17" width="5" height="13" rx="2" fill="${c}"/>`;
      case 'ico_cart':
        return `<polyline points="7,11 12,11 15,24 29,24 32,14 14,14" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="17" cy="29" r="2.6" fill="${c}"/><circle cx="27" cy="29" r="2.6" fill="${c}"/>`;
      case 'ico_passport':
        return `<rect x="10" y="7" width="20" height="26" rx="2.5" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="20" cy="18" r="5.5" fill="none" stroke="${c}" stroke-width="2"/><line x1="14.5" y1="18" x2="25.5" y2="18" stroke="${c}" stroke-width="1.8"/><line x1="14" y1="28" x2="26" y2="28" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_seat':
        return `<circle cx="16" cy="11" r="3.2" fill="${c}"/><path d="M15,16 V24 H25 L28,31" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'ico_train':
        return `<rect x="11" y="8" width="18" height="20" rx="3.5" fill="none" stroke="${c}" stroke-width="2.6"/><rect x="14" y="12" width="12" height="7" fill="${c}"/><circle cx="15" cy="24" r="1.8" fill="${c}"/><circle cx="25" cy="24" r="1.8" fill="${c}"/><line x1="12" y1="32" x2="28" y2="32" stroke="${c}" stroke-width="2.6"/>`;
      case 'ico_escalator':
        return `<path d="M8,28 H15 L26,14 H32" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="12" r="2.8" fill="${c}"/>`;
      case 'ico_bell':
        return `<path d="M20,9 A8,8 0 0 0 12,17 V24 L9,27 H31 L28,24 V17 A8,8 0 0 0 20,9 Z" fill="${c}"/><circle cx="20" cy="30" r="2.6" fill="${c}"/>`;
      /* === PHASE C NEW 27 MINI-ICONS (Safety, PPE, Medical, Packaging, Doors) === */
      case 'ico_boom':
        return `<circle cx="19" cy="23" r="6" fill="${c}"/><path d="M19,7 V14 M19,32 V36 M7,23 H11 M27,23 H34 M10,13 L14,17 M24,17 L30,11 M11,31 L14,28 M24,28 L29,33" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'ico_corrosive':
        return `<rect x="9" y="11" width="10" height="4" transform="rotate(28,14,13)" fill="${c}"/><rect x="21" y="11" width="10" height="4" transform="rotate(-28,26,13)" fill="${c}"/><circle cx="16" cy="21" r="2" fill="${c}"/><circle cx="24" cy="21" r="2" fill="${c}"/><rect x="8" y="27" width="11" height="5" fill="${c}"/><rect x="21" y="27" width="11" height="5" rx="2" fill="${c}"/>`;
      case 'ico_bio':
        return `<g fill="none" stroke="${c}" stroke-width="2.8"><circle cx="20" cy="14" r="6"/><circle cx="14" cy="24" r="6"/><circle cx="26" cy="24" r="6"/></g><circle cx="20" cy="21" r="3" fill="#fff"/>`;
      case 'ico_rad':
        return `<circle cx="20" cy="20" r="3.5" fill="${c}"/><path d="M20,14 L14,8 A12,12 0 0 1 26,8 Z M25,22 L32,20 A12,12 0 0 1 26,31 Z M15,22 L14,31 A12,12 0 0 1 8,20 Z" fill="${c}"/>`;
      case 'ico_hot':
        return `<path d="M13,26 Q10,20 13,14 Q16,10 13,8 M20,26 Q17,20 20,14 Q23,10 20,8 M27,26 Q24,20 27,14 Q30,10 27,8" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><line x1="9" y1="31" x2="31" y2="31" stroke="${c}" stroke-width="3"/>`;
      case 'ico_laser':
        return `<circle cx="14" cy="21" r="4" fill="${c}"/><line x1="14" y1="21" x2="33" y2="21" stroke="${c}" stroke-width="2.8"/><path d="M14,11 V31 M7,14 L21,28 M21,14 L7,28" stroke="${c}" stroke-width="2"/>`;
      case 'ico_door':
        return `<rect x="11" y="7" width="18" height="26" rx="1.5" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="25" cy="20" r="2" fill="${c}"/>`;
      case 'ico_stairs':
        return `<path d="M9,30 H16 V24 H22 V18 H28 V12 H33" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'ico_goggles':
        return `<rect x="7" y="14" width="11" height="10" rx="4" fill="none" stroke="${c}" stroke-width="2.8"/><rect x="22" y="14" width="11" height="10" rx="4" fill="none" stroke="${c}" stroke-width="2.8"/><line x1="18" y1="18" x2="22" y2="18" stroke="${c}" stroke-width="2.8"/>`;
      case 'ico_ear':
        return `<path d="M11,22 A9,9 0 0 1 29,22" fill="none" stroke="${c}" stroke-width="3"/><rect x="8" y="20" width="6" height="11" rx="3" fill="${c}"/><rect x="26" y="20" width="6" height="11" rx="3" fill="${c}"/>`;
      case 'ico_vest':
        return `<path d="M12,9 H16 L20,14 L24,9 H28 L31,15 L28,17 V31 H12 V17 L9,15 Z" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="12" y1="22" x2="28" y2="22" stroke="${c}" stroke-width="2.2"/><line x1="12" y1="27" x2="28" y2="27" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_head':
        return `<line x1="8" y1="10" x2="32" y2="10" stroke="${c}" stroke-width="3.5"/><circle cx="20" cy="22" r="7" fill="${c}"/><path d="M12,13 L15,17 M28,13 L25,17" stroke="${c}" stroke-width="2.4"/>`;
      case 'ico_forklift':
        return `<rect x="9" y="17" width="14" height="10" rx="2" fill="${c}"/><path d="M23,11 V27 H33" fill="none" stroke="${c}" stroke-width="3"/><circle cx="13" cy="29" r="3" fill="${c}"/><circle cx="21" cy="29" r="3" fill="${c}"/>`;
      case 'ico_mask':
        return `<rect x="11" y="14" width="18" height="12" rx="4" fill="${c}"/><path d="M11,17 Q6,20 11,23 M29,17 Q34,20 29,23" fill="none" stroke="${c}" stroke-width="2.4"/><line x1="15" y1="20" x2="25" y2="20" stroke="#fff" stroke-width="2"/>`;
      case 'ico_med':
        return `<rect x="16.5" y="9" width="7" height="22" rx="1" fill="${c}"/><rect x="9" y="16.5" width="22" height="7" rx="1" fill="${c}"/>`;
      case 'ico_heart':
        return `<path d="M20,31 C20,31 8,23 8,15 A6,6 0 0 1 20,13 A6,6 0 0 1 32,15 C32,23 20,31 20,31 Z" fill="${c}"/><polygon points="21,14 17,21 20,21 19,27 24,19 20.5,19" fill="#fff"/>`;
      case 'ico_up2':
        return `<line x1="14" y1="29" x2="14" y2="14" stroke="${c}" stroke-width="3"/><polygon points="14,8 9,16 19,16" fill="${c}"/><line x1="26" y1="29" x2="26" y2="14" stroke="${c}" stroke-width="3"/><polygon points="26,8 21,16 31,16" fill="${c}"/><line x1="9" y1="32" x2="31" y2="32" stroke="${c}" stroke-width="2.6"/>`;
      case 'ico_umbrella':
        return `<path d="M9,20 A11,11 0 0 1 31,20 Z" fill="${c}"/><path d="M20,20 V29 A3,3 0 0 1 14,29" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="13" cy="9" r="1.5" fill="${c}"/><circle cx="20" cy="7" r="1.5" fill="${c}"/><circle cx="27" cy="9" r="1.5" fill="${c}"/>`;
      case 'ico_snow':
        return `<g stroke="${c}" stroke-width="2.6" stroke-linecap="round"><line x1="20" y1="8" x2="20" y2="32"/><line x1="10" y1="14" x2="30" y2="26"/><line x1="30" y1="14" x2="10" y2="26"/></g><circle cx="20" cy="20" r="3" fill="#fff" stroke="${c}" stroke-width="2"/>`;
      case 'ico_sun':
        return `<circle cx="20" cy="20" r="6.5" fill="${c}"/><g stroke="${c}" stroke-width="2.4" stroke-linecap="round"><line x1="20" y1="7" x2="20" y2="11"/><line x1="20" y1="29" x2="20" y2="33"/><line x1="7" y1="20" x2="11" y2="20"/><line x1="29" y1="20" x2="33" y2="20"/><line x1="11" y1="11" x2="14" y2="14"/><line x1="26" y1="26" x2="29" y2="29"/><line x1="29" y1="11" x2="26" y2="14"/><line x1="14" y1="26" x2="11" y2="29"/></g>`;
      case 'ico_bottle':
        return `<rect x="17" y="7" width="6" height="6" rx="1" fill="${c}"/><path d="M14,13 H26 L28,18 V32 H12 V18 Z" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="14" y1="23" x2="26" y2="23" stroke="${c}" stroke-width="2"/>`;
      case 'ico_pill':
        return `<rect x="11" y="14" width="18" height="12" rx="6" transform="rotate(-35,20,20)" fill="none" stroke="${c}" stroke-width="2.8"/><line x1="16" y1="15" x2="24" y2="25" stroke="${c}" stroke-width="2.6"/>`;
      case 'ico_box':
        return `<rect x="10" y="13" width="20" height="18" rx="1.5" fill="none" stroke="${c}" stroke-width="2.6"/><line x1="10" y1="19" x2="30" y2="19" stroke="${c}" stroke-width="2.2"/><line x1="20" y1="13" x2="20" y2="19" stroke="${c}" stroke-width="2.2"/>`;
      case 'ico_wash_hand':
        return `<path d="M8,18 L11,30 H29 L32,18" fill="none" stroke="${c}" stroke-width="2.6"/><path d="M11,22 Q15,19 20,22 T29,22" fill="none" stroke="${c}" stroke-width="2"/><rect x="17" y="10" width="6" height="10" rx="2" fill="${c}"/>`;
      case 'ico_iron':
        return `<path d="M10,27 H31 L27,18 H15 Q11,18 10,27 Z" fill="${c}"/><path d="M15,18 Q18,12 26,13" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'ico_lock':
        return `<rect x="11" y="18" width="18" height="14" rx="2.5" fill="${c}"/><path d="M14,18 V14 A6,6 0 0 1 26,14 V18" fill="none" stroke="${c}" stroke-width="2.8"/><circle cx="20" cy="25" r="2.2" fill="#fff"/>`;
      case 'ico_paint':
        return `<rect x="12" y="10" width="16" height="8" rx="2" fill="${c}"/><path d="M28,14 H31 V20 H20 V31" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      default:
        return `<circle cx="20" cy="20" r="10" fill="none" stroke="${c}" stroke-width="2.8"/>`;
    }
  }

  function renderTextLines(lines, yStart, yStep, color, maxW, baseSz) {
    return lines.map((ln, idx) => {
      const sz = fitSize(ln, maxW, baseSz);
      return `<text x="50" y="${yStart + idx * yStep}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${sz}" fill="${color}">${escXml(ln)}</text>`;
    }).join('');
  }

  function renderFrame(sign, pal, bw) {
    const tpl = sign.tpl;
    const parts = String(sign.param || '').split('|').map((s) => s.trim()).filter(Boolean);
    const gl = String(sign.glyph || '');

    if (tpl === 'ISO_PROHIBIT_TXT') {
      const lbl = parts.join(' ') || String(sign.en || '').slice(0, 18);
      const sz = fitSize(lbl, 70, 10.5);
      let innerGlyph = '';
      if (gl.startsWith('ico_')) {
        innerGlyph = `<g transform="translate(30,17) scale(1.0)">${getMiniIcon(gl, pal.ink)}</g>`;
      } else if (window.QcvnGlyphsISP) {
        const gRaw = QcvnGlyphsISP.getGlyph(gl, '', pal) || '';
        innerGlyph = `<g transform="translate(50,37) scale(0.56) translate(-50,-50)">${gRaw}</g>`;
      }
      return `<rect x="6" y="6" width="88" height="88" rx="6" fill="#fff" stroke="#111827" stroke-width="3"/>` +
        `<circle cx="50" cy="37" r="25" fill="#fff" stroke="${pal.red}" stroke-width="5.5"/>` +
        innerGlyph +
        `<line x1="33" y1="20" x2="67" y2="54" stroke="${pal.red}" stroke-width="5"/>` +
        `<rect x="10" y="69" width="80" height="20" rx="3" fill="${pal.red}"/>` +
        `<text x="50" y="83" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${sz}" fill="#fff">${escXml(lbl)}</text>`;
    }

    const header = parts[0] || 'NOTICE';
    const lines = parts.length > 1 ? parts.slice(1) : [String(sign.en || '').slice(0, 16)];
    let hdrBg = pal.blue;
    let hdrTxt = '#ffffff';
    if (tpl === 'ISO_DANGER') { hdrBg = pal.red; hdrTxt = '#ffffff'; }
    else if (tpl === 'ISO_CAUTION') { hdrBg = bw ? '#111827' : pal.yellow; hdrTxt = bw ? '#ffffff' : '#111827'; }
    else if (tpl === 'ISO_SAFETY') { hdrBg = pal.green; hdrTxt = '#ffffff'; }
    else if (tpl === 'ISO_LABEL') { hdrBg = '#111827'; hdrTxt = '#ffffff'; }

    const hdrSz = fitSize(header, 70, 11.5);
    const iconColor = tpl === 'ISO_DANGER' ? pal.red : (tpl === 'ISO_SAFETY' ? pal.green : pal.ink);
    const iconSvg = gl.startsWith('ico_')
      ? `<g transform="translate(34,30) scale(0.78)">${getMiniIcon(gl, iconColor)}</g>`
      : (gl.startsWith('pub_') && window.QcvnGlyphsISP
        ? `<g transform="translate(50,45) scale(0.36) translate(-50,-50)">${QcvnGlyphsISP.getGlyph(gl, '', Object.assign({}, pal, { white: iconColor })) || ''}</g>`
        : '');

    const yBase = lines.length === 1 ? 78 : 71;
    const yStep = 14.5;
    return `<rect x="6" y="6" width="88" height="88" rx="6" fill="#fff" stroke="#111827" stroke-width="3.2"/>` +
      `<rect x="9" y="9" width="82" height="20" rx="3" fill="${hdrBg}"/>` +
      `<text x="50" y="23.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${hdrSz}" fill="${hdrTxt}">${escXml(header)}</text>` +
      iconSvg +
      renderTextLines(lines, yBase, yStep, pal.ink, 72, 11.5);
  }

  return { renderFrame, getMiniIcon };
})();

window.PubRenderer = PubRenderer;
