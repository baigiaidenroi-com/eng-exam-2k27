/**
 * 09c_sign_vault.js - Master Sign Vault (24 Print-Ready B&W Vector Signs -> PNG) &
 * Grammar Level Variant Generator (Tier 1 L6-7 / Tier 2 L7-8 / Tier 3 L8-9)
 */

const SignVault = (function () {
  function forbidSvg(inner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="42" fill="#fff" stroke="#000" stroke-width="8"/>${inner}<line x1="21" y1="21" x2="79" y2="79" stroke="#000" stroke-width="7"/></svg>`;
  }
  function warnSvg(inner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><polygon points="50,10 92,86 8,86" fill="#fff" stroke="#000" stroke-width="7" stroke-linejoin="round"/>${inner}</svg>`;
  }
  function infoSvg(inner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><rect x="8" y="8" width="84" height="84" rx="10" fill="#fff" stroke="#000" stroke-width="6"/>${inner}</svg>`;
  }

  const ICONS = [
    { id: 'NO_PARKING', cat: 'Traffic', meaning: 'No parking here', label: 'No Parking (P)', svg: forbidSvg('<text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="48">P</text>') },
    { id: 'NO_SMOKING', cat: 'Public', meaning: 'Smoking is prohibited here', label: 'No Smoking', svg: forbidSvg('<rect x="26" y="54" width="44" height="10" fill="#000"/><rect x="72" y="54" width="6" height="10" fill="#555"/><path d="M74,48 Q78,42 74,36" fill="none" stroke="#000" stroke-width="3"/>') },
    { id: 'NO_ENTRY', cat: 'Traffic', meaning: 'Do not enter this road', label: 'No Entry', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="42" fill="#000"/><rect x="20" y="42" width="60" height="16" fill="#fff"/></svg>' },
    { id: 'NO_UTURN', cat: 'Traffic', meaning: 'No U-turn allowed', label: 'No U-Turn', svg: forbidSvg('<path d="M62,72 V42 A12,12 0 0 0 38,42 V60" fill="none" stroke="#000" stroke-width="7"/><polygon points="38,68 29,54 47,54" fill="#000"/>') },
    { id: 'NO_LEFT', cat: 'Traffic', meaning: 'Do not turn left', label: 'No Left Turn', svg: forbidSvg('<path d="M60,72 V45 H34" fill="none" stroke="#000" stroke-width="7"/><polygon points="26,45 40,36 40,54" fill="#000"/>') },
    { id: 'NO_RIGHT', cat: 'Traffic', meaning: 'Do not turn right', label: 'No Right Turn', svg: forbidSvg('<path d="M40,72 V45 H66" fill="none" stroke="#000" stroke-width="7"/><polygon points="74,45 60,36 60,54" fill="#000"/>') },
    { id: 'NO_PHONES', cat: 'School', meaning: 'Do not use mobile phones', label: 'No Mobile Phones', svg: forbidSvg('<rect x="38" y="26" width="24" height="46" rx="4" fill="none" stroke="#000" stroke-width="5"/><circle cx="50" cy="65" r="2.5" fill="#000"/>') },
    { id: 'NO_CAMERA', cat: 'Public', meaning: 'No photography allowed', label: 'No Photos', svg: forbidSvg('<rect x="28" y="38" width="44" height="28" rx="4" fill="#000"/><circle cx="50" cy="52" r="8" fill="#fff"/><rect x="41" y="32" width="18" height="6" fill="#000"/>') },
    { id: 'NO_FOOD', cat: 'Public', meaning: 'No food or drink allowed', label: 'No Food & Drink', svg: forbidSvg('<rect x="32" y="44" width="14" height="24" fill="#000"/><path d="M56,42 H70 L66,68 H60 Z" fill="#000"/>') },
    { id: 'NO_LITTER', cat: 'Environment', meaning: 'Do not throw rubbish here', label: 'No Littering', svg: forbidSvg('<rect x="36" y="46" width="28" height="26" fill="none" stroke="#000" stroke-width="5"/><line x1="32" y1="46" x2="68" y2="46" stroke="#000" stroke-width="5"/><circle cx="50" cy="34" r="4" fill="#000"/>') },
    { id: 'NO_PETS', cat: 'Public', meaning: 'No dogs or pets allowed', label: 'No Pets', svg: forbidSvg('<text x="50" y="60" text-anchor="middle" font-family="Arial" font-weight="900" font-size="22">PETS</text>') },
    { id: 'NO_SWIM', cat: 'Safety', meaning: 'Swimming is forbidden here', label: 'No Swimming', svg: forbidSvg('<path d="M24,62 Q35,54 46,62 T68,62 T78,62" fill="none" stroke="#000" stroke-width="5"/><circle cx="48" cy="40" r="7" fill="#000"/>') },
    { id: 'NO_BIKE', cat: 'Traffic', meaning: 'No cycling allowed', label: 'No Bicycles', svg: forbidSvg('<circle cx="36" cy="60" r="10" fill="none" stroke="#000" stroke-width="4"/><circle cx="64" cy="60" r="10" fill="none" stroke="#000" stroke-width="4"/><polyline points="36,60 48,44 64,60" fill="none" stroke="#000" stroke-width="4"/>') },
    { id: 'SPEED_40', cat: 'Traffic', meaning: 'Maximum speed limit is 40 km/h', label: 'Speed Limit 40', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="42" fill="#fff" stroke="#000" stroke-width="8"/><text x="50" y="64" text-anchor="middle" font-family="Arial" font-weight="900" font-size="40">40</text></svg>' },
    { id: 'STOP', cat: 'Traffic', meaning: 'You must come to a full stop', label: 'STOP Sign', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><polygon points="31,8 69,8 92,31 92,69 69,92 31,92 8,69 8,31" fill="#fff" stroke="#000" stroke-width="7"/><text x="50" y="59" text-anchor="middle" font-family="Arial" font-weight="900" font-size="25">STOP</text></svg>' },
    { id: 'SCHOOL_ZONE', cat: 'Traffic', meaning: 'Slow down, school zone ahead', label: 'School Crossing', svg: warnSvg('<circle cx="44" cy="46" r="5" fill="#000"/><line x1="44" y1="51" x2="44" y2="68" stroke="#000" stroke-width="5"/><circle cx="58" cy="52" r="4" fill="#000"/><line x1="58" y1="56" x2="58" y2="70" stroke="#000" stroke-width="4"/>') },
    { id: 'SLIPPERY', cat: 'Safety', meaning: 'Caution: wet or slippery floor', label: 'Slippery Floor', svg: warnSvg('<text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14">WET</text><text x="50" y="80" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12">FLOOR</text>') },
    { id: 'HIGH_VOLT', cat: 'Safety', meaning: 'Danger: high voltage electricity', label: 'High Voltage', svg: warnSvg('<polygon points="54,32 39,58 50,58 45,78 63,52 51,52" fill="#000"/>') },
    { id: 'ROAD_WORKS', cat: 'Traffic', meaning: 'Road works ahead, drive carefully', label: 'Road Works', svg: warnSvg('<text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14">ROAD</text><text x="50" y="80" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12">WORKS</text>') },
    { id: 'DANGER_GEN', cat: 'Safety', meaning: 'General warning or danger ahead', label: 'Danger (!)', svg: warnSvg('<rect x="46" y="34" width="8" height="28" fill="#000"/><circle cx="50" cy="72" r="5" fill="#000"/>') },
    { id: 'RECYCLE', cat: 'Environment', meaning: 'Put recyclable waste in this bin', label: 'Recycle Bin', svg: infoSvg('<text x="50" y="48" text-anchor="middle" font-family="Arial" font-weight="900" font-size="14">RECYCLE</text><path d="M36,68 H64 L58,56" fill="none" stroke="#000" stroke-width="5"/>') },
    { id: 'QUIET', cat: 'School', meaning: 'Please keep quiet in this area', label: 'Keep Quiet', svg: infoSvg('<text x="50" y="46" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15">KEEP</text><text x="50" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15">QUIET</text>') },
    { id: 'EXIT', cat: 'Safety', meaning: 'Emergency exit way out', label: 'Emergency Exit', svg: infoSvg('<text x="50" y="50" text-anchor="middle" font-family="Arial" font-weight="900" font-size="22">EXIT</text><line x1="24" y1="68" x2="72" y2="68" stroke="#000" stroke-width="5"/><polygon points="78,68 66,60 66,76" fill="#000"/>') },
    { id: 'FREE_WIFI', cat: 'Public', meaning: 'Free Wi-Fi is available here', label: 'Free Wi-Fi', svg: infoSvg('<path d="M26,46 Q50,24 74,46" fill="none" stroke="#000" stroke-width="6"/><path d="M35,58 Q50,42 65,58" fill="none" stroke="#000" stroke-width="6"/><circle cx="50" cy="70" r="5" fill="#000"/>') }
  ];

  let targetReplaceAssetId = null;

  function renderSvgToPng(svgStr) {
    return new Promise((resolve, reject) => {
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = 320;
          cv.height = 320;
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 320, 320);
          ctx.drawImage(img, 0, 0, 320, 320);
          const pHash = computeImagePHashFromCanvas(cv);
          const dataUrl = cv.toDataURL('image/png');
          cv.width = 0;
          cv.height = 0;
          URL.revokeObjectURL(url);
          resolve({ dataUrl, pHash });
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Khong render duoc icon SVG.')); };
      img.src = url;
    });
  }

  function openVaultModal(replaceAssetId) {
    targetReplaceAssetId = replaceAssetId || null;
    const title = targetReplaceAssetId
      ? `Chuan hoa anh cho ${targetReplaceAssetId} (Chon icon Vector sieu net)`
      : 'Master Sign Vault (24 Icon Bien Bao Vector Chuan In An)';
    const body = `
      <div class="kpi-sub" style="margin-bottom:8px">
        ${targetReplaceAssetId
          ? 'Chon 1 icon ben duoi de thay the anh cat mo thanh icon Vector den-trang sac net (giu nguyen toan bo cau hoi lien ket).'
          : 'Bam vao bat ky icon nao de tao tai nguyen chuan + nho AI soan nhanh cau hoi Bien bao.'}
      </div>
      <div class="vault-grid">
        ${ICONS.map((ic) => `
          <div class="vault-card">
            <div class="vault-svg-box">${ic.svg}</div>
            <div class="vault-name">${escHtml(ic.label)}</div>
            <span class="chip">${escHtml(ic.cat)}</span>
            <button type="button" class="btn btn-sm btn-primary" data-act="vault_pick_icon" data-id="${escHtml(ic.id)}">
              ${targetReplaceAssetId ? 'Thay anh nay' : 'Dung Icon nay'}
            </button>
          </div>`).join('')}
      </div>`;
    AppShell.openModal(title, body, '<button type="button" class="btn" data-act="close_modal">Dong</button>');
  }

  async function pickVaultIcon(iconId) {
    const ic = ICONS.find((x) => x.id === iconId);
    if (!ic) return;
    AppShell.toast('Dang ket xuat icon Vector sac net...', 'info');
    const rendered = await renderSvgToPng(ic.svg);

    if (targetReplaceAssetId) {
      const asset = AppShell.state.data.signAssets.find((a) => a.Asset_ID === targetReplaceAssetId);
      if (!asset) return;
      const driveId = await ApiSync.uploadSignImage(rendered.dataUrl, `vault_${ic.id}.png`);
      const updated = Object.assign({}, asset, {
        Asset_Type: 'IMAGE_SIGN',
        Drive_Image_ID: driveId,
        Image_PHash: rendered.pHash,
        Is_Vault_Std: '1',
        Core_Meaning: asset.Core_Meaning || ic.meaning,
        Updated_At: nowGmt7()
      });
      await ApiSync.upsertAndCache('SIGN_ASSETS', [updated]);
      targetReplaceAssetId = null;
      AppShell.closeModal();
      await AppShell.refreshFromStore();
      AppShell.toast(`Da chuan hoa ${asset.Asset_ID} bang Master Icon ${ic.label}!`, 'ok');
      return;
    }

    const existing = AppShell.state.data.signAssets.find((a) => a.Is_Vault_Std === '1' && a.Core_Meaning === ic.meaning);
    let assetObj = existing;
    if (!assetObj) {
      const aId = uid('SA');
      const driveId = await ApiSync.uploadSignImage(rendered.dataUrl, `vault_${ic.id}.png`);
      assetObj = {
        Asset_ID: aId, Asset_Type: 'IMAGE_SIGN', Category: ic.cat,
        Drive_Image_ID: driveId, Notice_Title: '', Notice_Body: '',
        Core_Meaning: ic.meaning, Image_PHash: rendered.pHash,
        Is_Vault_Std: '1', Updated_At: nowGmt7(), Is_Deleted: '0',
        Meta_Json: JSON.stringify({ vault_icon: ic.id })
      };
      await ApiSync.upsertAndCache('SIGN_ASSETS', [assetObj]);
      await AppShell.refreshFromStore();
    }
    AppShell.closeModal();
    openVariantModal(assetObj.Asset_ID, null);
  }

  function openVariantModal(assetId, baseQId) {
    const asset = AppShell.state.data.signAssets.find((a) => a.Asset_ID === assetId);
    if (!asset) { AppShell.toast('Khong tim thay Bien bao goc.', 'warn'); return; }
    const baseQ = baseQId ? AppShell.state.data.signQuestions.find((q) => q.Q_ID === baseQId) : null;
    const body = `
      <form id="sign-variant-form" class="form-grid">
        <input type="hidden" name="Asset_ID" value="${escHtml(asset.Asset_ID)}" />
        <input type="hidden" name="Base_Q_ID" value="${escHtml(baseQ ? baseQ.Q_ID : '')}" />
        <div><strong>Bien bao goc:</strong> ${escHtml(asset.Core_Meaning || asset.Notice_Title || asset.Asset_ID)} <span class="chip">${escHtml(asset.Category)}</span></div>
        <div class="field"><label>Chon cap do ngu phap muon sinh bien the moi (gan cung Asset_ID)</label>
          <select class="select" name="Target_Tier">
            <option value="1">Muc 1 (Lop 6-7): can / can't / must / mustn't / don't</option>
            <option value="2" selected>Muc 2 (Lop 7-8): be allowed to / have to / avoid + V-ing</option>
            <option value="3">Muc 3 (Lop 8-9 / Thi 10): prohibited from / unless / only if / paraphrase cao cap</option>
          </select>
        </div>
        <div class="kpi-sub">Cau moi se luu o trang thai DRAFT va lien ket cung 1 tai nguyen goc de xoay de khong trung lap.</div>
      </form>`;
    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="sign_variant_run">AI Sinh Bien The Ngay</button>`;
    AppShell.openModal('Sinh Bien The Cap Do Cho Bien Bao', body, foot);
  }

  async function runVariantGenerator() {
    const form = document.getElementById('sign-variant-form');
    if (!form) return;
    const fd = new FormData(form);
    const asset = AppShell.state.data.signAssets.find((a) => a.Asset_ID === fd.get('Asset_ID'));
    const baseQ = AppShell.state.data.signQuestions.find((q) => q.Q_ID === fd.get('Base_Q_ID'));
    const tier = String(fd.get('Target_Tier') || '2');
    if (!asset) return;

    AppShell.toast(`Dang goi AI sinh bien the Muc ${tier}...`, 'info');
    const gen = await AiKeyHub.generateSignVariant(asset, tier, baseQ);
    const ans = ['A', 'B', 'C', 'D'].includes(String(gen.answer || '').toUpperCase()) ? String(gen.answer).toUpperCase() : 'A';
    const newQ = {
      Q_ID: uid('SQ'), Asset_ID: asset.Asset_ID, Level_Tier: tier,
      Stem: String(gen.stem || 'What does the sign say?').trim(),
      Opt_A: String(gen.opt_a || '').trim(), Opt_B: String(gen.opt_b || '').trim(),
      Opt_C: String(gen.opt_c || '').trim(), Opt_D: String(gen.opt_d || '').trim(),
      Answer: ans, Key_Trap: String(gen.key_trap || '').trim(),
      Verify_State: 'DRAFT', Printed_Tags: '', Source_Ref: 'AI_VARIANT_T' + tier,
      Updated_At: nowGmt7(), Is_Deleted: '0', Meta_Json: '{}'
    };
    await ApiSync.upsertAndCache('SIGN_QUESTIONS', [newQ]);
    AppShell.closeModal();
    await AppShell.refreshFromStore();
    AppShell.toast(`Da sinh bien the Muc ${tier} (${newQ.Q_ID}) thanh cong!`, 'ok');
  }

  AppShell.registerHandlers({
    act: {
      vault_open_browser: () => openVaultModal(null),
      vault_open_replace: (el) => openVaultModal(el.getAttribute('data-asset')),
      vault_pick_icon: (el) => pickVaultIcon(el.getAttribute('data-id')),
      sign_variant_open: (el) => openVariantModal(el.getAttribute('data-asset'), el.getAttribute('data-qid')),
      sign_variant_run: () => runVariantGenerator()
    }
  });

  return { ICONS, openVaultModal, openVariantModal };
})();

window.SignVault = SignVault;
