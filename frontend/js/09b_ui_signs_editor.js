/**
 * 09b_ui_signs_editor.js - Sign Add/Edit Modal, Canvas B&W Processor & pHash Duplicate Warning
 */

const UiSignsEditor = (function () {
  let draftImg = { dataUrl: '', pHash: '', fileName: '' };

  function openEditorModal(qId) {
    const data = AppShell.state.data;
    const q = qId ? data.signQuestions.find((x) => x.Q_ID === qId) : null;
    const a = q ? data.signAssets.find((x) => x.Asset_ID === q.Asset_ID) : null;
    draftImg = { dataUrl: '', pHash: a ? a.Image_PHash : '', fileName: '' };
    const isImg = (a ? a.Asset_Type : 'TEXT_NOTICE') === 'IMAGE_SIGN';

    const body = `
      <form id="sign-edit-form" class="form-grid">
        <input type="hidden" name="Q_ID" value="${escHtml(q ? q.Q_ID : '')}" />
        <input type="hidden" name="Asset_ID" value="${escHtml(a ? a.Asset_ID : '')}" />
        <div class="form-grid cols-3">
          <div class="field"><label>Loai tai nguyen</label>
            <select class="select" name="Asset_Type" data-chg="sign_form_type_toggle">
              <option value="TEXT_NOTICE" ${!isImg ? 'selected' : ''}>Thong bao chu (Notice/SMS)</option>
              <option value="IMAGE_SIGN" ${isImg ? 'selected' : ''}>Bien bao hinh anh</option>
            </select>
          </div>
          <div class="field"><label>Chu de</label>
            <select class="select" name="Category">
              ${['Traffic', 'Safety', 'School', 'Public', 'Environment', 'Notice_SMS', 'Label'].map((c) =>
                `<option value="${c}" ${(a && a.Category === c) ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Cap do</label>
            <select class="select" name="Level_Tier">
              <option value="1" ${(q && q.Level_Tier === '1') ? 'selected' : ''}>Muc 1 (Lop 6-7)</option>
              <option value="2" ${(!q || q.Level_Tier === '2') ? 'selected' : ''}>Muc 2 (Lop 7-8)</option>
              <option value="3" ${(q && q.Level_Tier === '3') ? 'selected' : ''}>Muc 3 (Lop 8-9 / Thi 10)</option>
            </select>
          </div>
        </div>
        <div id="sign-img-group" class="${isImg ? '' : 'hidden'}">
          <div class="field"><label>Tai anh bien bao (Tu dong ep den-trang sac net + kiem tra trung pHash)</label>
            <input type="file" accept="image/*" class="input" data-chg="sign_file_pick" />
          </div>
          <div id="sign-img-preview" style="margin-top:6px"></div>
        </div>
        <div id="sign-txt-group" class="form-grid ${isImg ? 'hidden' : ''}">
          <div class="field"><label>Tieu de thong bao (tuy chon)</label>
            <input class="input" name="Notice_Title" value="${escHtml(a ? a.Notice_Title : '')}" placeholder="VD: LIBRARY NOTICE" />
          </div>
          <div class="field"><label>Noi dung thong bao sach</label>
            <textarea class="textarea" name="Notice_Body">${escHtml(a ? a.Notice_Body : '')}</textarea>
          </div>
        </div>
        <div class="field"><label>Y nghia cot loi (tieng Anh - de chong trung)</label>
          <input class="input" name="Core_Meaning" value="${escHtml(a ? a.Core_Meaning : '')}" placeholder="VD: Do not park here" />
        </div>
        <div class="field"><label>Cau dan</label>
          <input class="input" name="Stem" value="${escHtml(q ? q.Stem : 'What does the sign say?')}" />
        </div>
        <div class="form-grid cols-2">
          <div class="field"><label>Phuong an A</label><input class="input" name="Opt_A" value="${escHtml(q ? q.Opt_A : '')}" /></div>
          <div class="field"><label>Phuong an B</label><input class="input" name="Opt_B" value="${escHtml(q ? q.Opt_B : '')}" /></div>
          <div class="field"><label>Phuong an C</label><input class="input" name="Opt_C" value="${escHtml(q ? q.Opt_C : '')}" /></div>
          <div class="field"><label>Phuong an D</label><input class="input" name="Opt_D" value="${escHtml(q ? q.Opt_D : '')}" /></div>
        </div>
        <div class="form-grid cols-3">
          <div class="field"><label>Dap an dung</label>
            <select class="select" name="Answer">
              ${['A', 'B', 'C', 'D'].map((k) => `<option value="${k}" ${(q && q.Answer === k) ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Trang thai</label>
            <select class="select" name="Verify_State">
              <option value="DRAFT" ${(!q || q.Verify_State === 'DRAFT') ? 'selected' : ''}>DRAFT (Nhap)</option>
              <option value="VERIFIED" ${(q && q.Verify_State === 'VERIFIED') ? 'selected' : ''}>VERIFIED (Da duyet)</option>
            </select>
          </div>
          <div class="field"><label>Nguon de</label>
            <input class="input" name="Source_Ref" value="${escHtml(q ? q.Source_Ref : 'THU_CONG')}" />
          </div>
        </div>
        <div class="field"><label>Tu khoa bay / Giai thich ngan (Ban GV)</label>
          <input class="input" name="Key_Trap" value="${escHtml(q ? q.Key_Trap : '')}" />
        </div>
      </form>`;

    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="sign_save_form">Luu Bien bao</button>`;
    AppShell.openModal(q ? 'Sua Cau Bien Bao' : 'Them Cau Bien Bao Moi', body, foot);
  }

  async function saveForm() {
    const form = document.getElementById('sign-edit-form');
    if (!form) return;
    const fd = new FormData(form);
    const assetType = fd.get('Asset_Type');
    const qId = String(fd.get('Q_ID') || '').trim() || uid('SQ');
    const existingQ = AppShell.state.data.signQuestions.find((x) => x.Q_ID === qId);
    const assetId = String(fd.get('Asset_ID') || '').trim() || uid('SA');
    const existingA = AppShell.state.data.signAssets.find((x) => x.Asset_ID === assetId);

    if (!String(fd.get('Opt_A') || '').trim() || !String(fd.get('Opt_B') || '').trim()) {
      AppShell.toast('Vui long nhap day du cac phuong an A, B, C, D.', 'warn');
      return;
    }

    let driveImgId = existingA ? existingA.Drive_Image_ID : '';
    if (assetType === 'IMAGE_SIGN' && draftImg.dataUrl) {
      AppShell.toast('Dang tai anh bien bao len Drive/Cache...', 'info');
      driveImgId = await ApiSync.uploadSignImage(draftImg.dataUrl, assetId + '.png');
    }

    const ts = nowGmt7();
    const assetObj = {
      Asset_ID: assetId, Asset_Type: assetType, Category: String(fd.get('Category') || 'Traffic'),
      Drive_Image_ID: assetType === 'IMAGE_SIGN' ? driveImgId : '',
      Notice_Title: assetType === 'TEXT_NOTICE' ? String(fd.get('Notice_Title') || '').trim() : '',
      Notice_Body: assetType === 'TEXT_NOTICE' ? String(fd.get('Notice_Body') || '').trim() : '',
      Core_Meaning: String(fd.get('Core_Meaning') || '').trim(),
      Image_PHash: draftImg.pHash || (existingA ? existingA.Image_PHash : ''),
      Is_Vault_Std: existingA ? existingA.Is_Vault_Std : '0',
      Updated_At: ts, Is_Deleted: '0', Meta_Json: existingA ? existingA.Meta_Json : '{}'
    };
    const qObj = {
      Q_ID: qId, Asset_ID: assetId, Level_Tier: String(fd.get('Level_Tier') || '2'),
      Stem: String(fd.get('Stem') || 'What does the sign say?').trim(),
      Opt_A: String(fd.get('Opt_A') || '').trim(), Opt_B: String(fd.get('Opt_B') || '').trim(),
      Opt_C: String(fd.get('Opt_C') || '').trim(), Opt_D: String(fd.get('Opt_D') || '').trim(),
      Answer: String(fd.get('Answer') || 'A'), Key_Trap: String(fd.get('Key_Trap') || '').trim(),
      Verify_State: String(fd.get('Verify_State') || 'DRAFT'), Printed_Tags: existingQ ? existingQ.Printed_Tags : '',
      Source_Ref: String(fd.get('Source_Ref') || 'THU_CONG').trim(),
      Updated_At: ts, Is_Deleted: '0', Meta_Json: existingQ ? existingQ.Meta_Json : '{}'
    };

    await ApiSync.upsertAndCache('SIGN_ASSETS', [assetObj]);
    await ApiSync.upsertAndCache('SIGN_QUESTIONS', [qObj]);
    AppShell.closeModal();
    await AppShell.refreshFromStore();
    AppShell.toast('Da luu cau Bien bao thanh cong!', 'ok');
  }

  AppShell.registerHandlers({
    chg: {
      sign_form_type_toggle: (el) => {
        const isImg = el.value === 'IMAGE_SIGN';
        const gImg = document.getElementById('sign-img-group');
        const gTxt = document.getElementById('sign-txt-group');
        if (gImg) gImg.classList.toggle('hidden', !isImg);
        if (gTxt) gTxt.classList.toggle('hidden', isImg);
      },
      sign_file_pick: async (el) => {
        const file = el.files && el.files[0];
        if (!file) return;
        const res = await processSignImageToBw(file);
        draftImg = { dataUrl: res.dataUrl, pHash: res.pHash, fileName: file.name };
        let dupWarn = '';
        const assets = AppShell.state.data.signAssets;
        for (let i = 0; i < assets.length; i++) {
          const sim = phashSimilarity(res.pHash, assets[i].Image_PHash);
          if (sim >= 88) {
            dupWarn = `<div class="chip chip-warn" style="margin-top:6px">Canh bao trung anh ${sim}% voi ${escHtml(assets[i].Asset_ID)} (${escHtml(assets[i].Core_Meaning)})</div>`;
            break;
          }
        }
        const prev = document.getElementById('sign-img-preview');
        if (prev) prev.innerHTML = `<div class="sign-thumb"><img src="${res.dataUrl}" alt="Preview" /></div><div class="kpi-sub">pHash: ${res.pHash} (${res.width}x${res.height}px B&amp;W)</div>${dupWarn}`;
      }
    },
    act: {
      sign_open_add: () => openEditorModal(null),
      sign_open_edit: (el) => openEditorModal(el.getAttribute('data-id')),
      sign_save_form: () => saveForm()
    }
  });

  return { openEditorModal };
})();

window.UiSignsEditor = UiSignsEditor;
