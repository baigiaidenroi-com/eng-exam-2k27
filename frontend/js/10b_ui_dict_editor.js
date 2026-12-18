/**
 * 10b_ui_dict_editor.js - Dictionary Entry/Question Editor Modal, Live 4-Layer Validator & AI Draft
 */

const UiDictEditor = (function () {
  function updateLiveValidationPreview() {
    const form = document.getElementById('dict-edit-form');
    const out = document.getElementById('dict-live-val');
    if (!form || !out) return;
    const fd = new FormData(form);
    const senses = String(fd.get('Senses_Text') || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const eObj = {
      Headword: String(fd.get('Headword') || ''),
      Ipa: String(fd.get('Ipa') || ''),
      Entry_Body_Json: JSON.stringify({ label: String(fd.get('Label') || ''), senses })
    };
    const qObj = { Ans_A: String(fd.get('Ans_A') || ''), Ans_B: String(fd.get('Ans_B') || '') };
    const v = DictValidator.validate(eObj, qObj);
    out.innerHTML = v.ok
      ? '<span class="chip chip-ok">DAT CHUAN 4 LOP TP.HCM (2-3 tu, khop Entry, IPA sach)</span>'
      : `<span class="chip chip-err">${escHtml(v.code)}</span> <span style="font-size:12px;color:var(--err)">${escHtml(v.details.join(' | '))}</span>`;
  }

  function openEditorModal(dqId) {
    const data = AppShell.state.data;
    const q = dqId ? data.dictQuestions.find((x) => x.DQ_ID === dqId) : null;
    const e = q ? data.dictEntries.find((x) => x.Entry_ID === q.Entry_ID) : null;
    const b = UiDict.parseBody(e);

    const body = `
      <form id="dict-edit-form" class="form-grid">
        <input type="hidden" name="DQ_ID" value="${escHtml(q ? q.DQ_ID : '')}" />
        <input type="hidden" name="Entry_ID" value="${escHtml(e ? e.Entry_ID : '')}" />
        <div class="form-grid cols-3">
          <div class="field"><label>Tu khoa (Headword)</label><input class="input" name="Headword" value="${escHtml(e ? e.Headword : '')}" placeholder="VD: habit" data-in="dict_live_val" /></div>
          <div class="field"><label>Tu loai</label>
            <select class="select" name="Pos">
              ${['noun', 'verb', 'adjective', 'adverb'].map((p) => `<option value="${p}" ${(e && e.Pos === p) ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Phien am IPA</label><input class="input" name="Ipa" value="${escHtml(e ? e.Ipa : '')}" placeholder="/ˈhæbɪt/" data-in="dict_live_val" /></div>
        </div>
        <div class="form-grid cols-3">
          <div class="field"><label>Khoi lop Global Success</label>
            <select class="select" name="Grade">
              ${['6', '7', '8', '9'].map((g) => `<option value="${g}" ${(q ? q.Grade === g : g === '9') ? 'selected' : ''}>Lop ${g}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Unit (1-12)</label>
            <select class="select" name="Unit">
              ${Array.from({ length: 12 }, (_, i) => String(i + 1)).map((u) => `<option value="${u}" ${(q && String(q.Unit) === u) ? 'selected' : ''}>Unit ${u}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Nhan tu dien ([C]/[U])</label><input class="input" name="Label" value="${escHtml(b.label)}" placeholder="[C, U]" /></div>
        </div>
        <div>
          <button type="button" class="btn btn-sm btn-primary" data-act="dict_ai_draft">AI Ho tro soan nhap chuan TP.HCM</button>
          <span class="kpi-sub" style="margin-left:6px">Nhap Tu khoa + Lop + Unit roi bam nut nay</span>
        </div>
        <div class="field"><label>Cac net nghia trong khung (Moi dong 1 nghia; **in dam** collocation, *in nghieng* vi du)</label>
          <textarea class="textarea" name="Senses_Text" data-in="dict_live_val">${escHtml(b.senses.join('\n'))}</textarea>
        </div>
        <div class="field"><label>Cau (a) - dung ________ cho cho trong</label><input class="input" name="Sent_A" value="${escHtml(q ? q.Sent_A : '')}" /></div>
        <div class="field"><label>Dap an (a) - bat buoc 2-3 tu (nhieu phuong an cach bang dau |)</label><input class="input" name="Ans_A" value="${escHtml(q ? q.Ans_A : '')}" data-in="dict_live_val" /></div>
        <div class="field"><label>Cau (b) - dung ________ cho cho trong</label><input class="input" name="Sent_B" value="${escHtml(q ? q.Sent_B : '')}" /></div>
        <div class="field"><label>Dap an (b) - bat buoc 2-3 tu, khac collocation voi (a)</label><input class="input" name="Ans_B" value="${escHtml(q ? q.Ans_B : '')}" data-in="dict_live_val" /></div>
        <div class="form-grid cols-2">
          <div class="field"><label>Trang thai</label>
            <select class="select" name="Verify_State">
              <option value="DRAFT" ${(!q || q.Verify_State === 'DRAFT') ? 'selected' : ''}>DRAFT (Nhap)</option>
              <option value="VERIFIED" ${(q && q.Verify_State === 'VERIFIED') ? 'selected' : ''}>VERIFIED (Da duyet)</option>
            </select>
          </div>
          <div class="field"><label>Nguon</label><input class="input" name="Source_Ref" value="${escHtml(q ? q.Source_Ref : 'THU_CONG')}" /></div>
        </div>
        <div id="dict-live-val"></div>
      </form>`;

    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="dict_save_form">Luu Muc Tu Dien</button>`;
    AppShell.openModal(q ? 'Sua Muc Tu Dien' : 'Them Muc Tu Dien Moi', body, foot);
    updateLiveValidationPreview();
  }

  async function aiDraftIntoForm() {
    const form = document.getElementById('dict-edit-form');
    if (!form) return;
    const hw = form.elements.Headword.value.trim();
    if (!hw) { AppShell.toast('Hay nhap Tu khoa (Headword) truoc khi goi AI.', 'warn'); return; }
    AppShell.toast('Dang goi AI Key Hub soan nhap muc Tu dien...', 'info');
    const draft = await AiKeyHub.draftHcmcDictItem(hw, form.elements.Pos.value, form.elements.Grade.value, form.elements.Unit.value);
    if (draft.ipa) form.elements.Ipa.value = draft.ipa;
    if (draft.label) form.elements.Label.value = draft.label;
    if (Array.isArray(draft.senses)) form.elements.Senses_Text.value = draft.senses.join('\n');
    if (draft.sent_a) form.elements.Sent_A.value = draft.sent_a;
    if (draft.ans_a) form.elements.Ans_A.value = draft.ans_a;
    if (draft.sent_b) form.elements.Sent_B.value = draft.sent_b;
    if (draft.ans_b) form.elements.Ans_B.value = draft.ans_b;
    form.elements.Source_Ref.value = 'AI_GEN_GS';
    updateLiveValidationPreview();
    AppShell.toast('AI da soan xong! Hay kiem tra ket qua 4 lop truoc khi luu.', 'ok');
  }

  async function saveForm() {
    const form = document.getElementById('dict-edit-form');
    if (!form) return;
    const fd = new FormData(form);
    const hw = String(fd.get('Headword') || '').trim().toLowerCase();
    if (!hw) { AppShell.toast('Thieu Tu khoa (Headword).', 'warn'); return; }

    const entryId = String(fd.get('Entry_ID') || '').trim() || uid('DE');
    const dqId = String(fd.get('DQ_ID') || '').trim() || uid('DQ');
    const senses = String(fd.get('Senses_Text') || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const ts = nowGmt7();

    const entryObj = {
      Entry_ID: entryId, Headword: hw, Pos: String(fd.get('Pos') || 'noun'),
      Ipa: String(fd.get('Ipa') || '').trim(), Grade: String(fd.get('Grade') || '9'), Unit: String(fd.get('Unit') || '1'),
      Entry_Body_Json: JSON.stringify({ label: String(fd.get('Label') || '').trim(), senses }),
      Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
    };
    const qObj = {
      DQ_ID: dqId, Entry_ID: entryId, Grade: entryObj.Grade, Unit: entryObj.Unit,
      Sent_A: String(fd.get('Sent_A') || '').trim(), Ans_A: String(fd.get('Ans_A') || '').trim(),
      Sent_B: String(fd.get('Sent_B') || '').trim(), Ans_B: String(fd.get('Ans_B') || '').trim(),
      Colloc_Key: (String(fd.get('Ans_A') || '') + '|' + String(fd.get('Ans_B') || '')).toLowerCase(),
      Validator_Flags: 'OK', Verify_State: String(fd.get('Verify_State') || 'DRAFT'),
      Printed_Tags: '', Source_Ref: String(fd.get('Source_Ref') || 'THU_CONG').trim(),
      Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
    };
    const v = DictValidator.validate(entryObj, qObj);
    qObj.Validator_Flags = v.code;

    await ApiSync.upsertAndCache('DICT_ENTRIES', [entryObj]);
    await ApiSync.upsertAndCache('DICT_QUESTIONS', [qObj]);
    AppShell.closeModal();
    await AppShell.refreshFromStore();
    AppShell.toast(v.ok ? 'Da luu muc Tu dien dat chuan!' : 'Da luu (co canh bao: ' + v.code + ')', v.ok ? 'ok' : 'warn');
  }

  AppShell.registerHandlers({
    inp: { dict_live_val: () => updateLiveValidationPreview() },
    act: {
      dict_open_add: () => openEditorModal(null),
      dict_open_edit: (el) => openEditorModal(el.getAttribute('data-id')),
      dict_ai_draft: () => aiDraftIntoForm(),
      dict_save_form: () => saveForm()
    }
  });

  return { openEditorModal };
})();

window.UiDictEditor = UiDictEditor;
