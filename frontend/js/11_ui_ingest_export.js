/**
 * 11_ui_ingest_export.js - Tab 4: Binary .DOCX 2-Col OpenXML Export, 1-Click Presets, Multi-Code Shuffler & Print Lock
 */

const UiExport = (function () {
  const expState = {
    title: 'PHIEU BAI TAP BIEN BAO & TU DIEN (GLOBAL SUCCESS)',
    subtitle: 'Chuan De Tuyen Sinh 10 So GD&DT TP.HCM · 2 Cot Tiet Kiem Giay',
    includeSigns: true,
    signLevel: 'ALL',
    signLimit: 20,
    includeDict: true,
    dictGrade: 'ALL',
    dictUnit: 'ALL',
    dictLimit: 10,
    onlyVerified: true,
    excludePrinted: false,
    excludeTag: '',
    printTag: '',
    codeCount: 1,
    columns: 2,
    includeKey: true,
    includeTeacher: true,
    autoMarkPrinted: false
  };

  function buildCleanWordPlainText(sel) {
    const out = [expState.title, 'Ngay xuat: ' + nowGmt7(), ''];
    let num = 1;
    if (sel.signs.length) {
      out.push('PART I. SIGNS & NOTICES');
      sel.signs.forEach((it) => {
        const a = it.asset || {};
        out.push(`Question ${num++}. ${it.q.Stem}`);
        out.push(a.Asset_Type === 'TEXT_NOTICE'
          ? `[${a.Notice_Title || 'NOTICE'}] ${a.Notice_Body || ''}`
          : `[SIGN IMAGE: ${a.Core_Meaning || a.Asset_ID}]`);
        out.push(`A. ${it.q.Opt_A}`, `B. ${it.q.Opt_B}`, `C. ${it.q.Opt_C}`, `D. ${it.q.Opt_D}`, '');
      });
    }
    if (sel.dicts.length) {
      out.push('PART II. DICTIONARY ENTRY (WRITE TWO OR THREE WORDS)');
      sel.dicts.forEach((it) => {
        const e = it.entry || {};
        let senses = [];
        try { senses = JSON.parse(e.Entry_Body_Json || '{}').senses || []; } catch (err) { senses = []; }
        out.push(`Entry: ${e.Headword || ''} (${e.Pos || ''}) ${e.Ipa || ''}`);
        senses.forEach((s) => out.push('  ' + s.replace(/[*]/g, '')));
        out.push(`Question ${num++}. ${it.q.Sent_A}`, `Question ${num++}. ${it.q.Sent_B}`, '');
      });
    }
    out.push('=== ANSWER KEY ===');
    let kNum = 1;
    sel.signs.forEach((it) => { out.push(`${kNum++}. ${it.q.Answer} (${it.q.Key_Trap || ''})`); });
    sel.dicts.forEach((it) => { out.push(`${kNum++}. ${it.q.Ans_A}`, `${kNum++}. ${it.q.Ans_B}`); });
    return out.join('\n');
  }

  async function markSelectedPrinted(sel) {
    const tag = expState.printTag.trim() || ('IN_' + nowGmt7().slice(0, 10));
    const addTag = (old, t) => {
      const arr = String(old || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (!arr.includes(t)) arr.push(t);
      return arr.join(', ');
    };
    const ts = nowGmt7();
    const sUp = sel.signs.map((x) => Object.assign({}, x.q, { Printed_Tags: addTag(x.q.Printed_Tags, tag), Updated_At: ts }));
    const dUp = sel.dicts.map((x) => Object.assign({}, x.q, { Printed_Tags: addTag(x.q.Printed_Tags, tag), Updated_At: ts }));
    if (sUp.length) await ApiSync.upsertAndCache('SIGN_QUESTIONS', sUp);
    if (dUp.length) await ApiSync.upsertAndCache('DICT_QUESTIONS', dUp);
    await AppShell.refreshFromStore();
    return { tag, total: sUp.length + dUp.length };
  }

  function renderExport(main, appState) {
    const sel = ExamShuffler.selectItems(appState.data, expState);
    const presets = ExamShuffler.getAllPresets();
    const totalQs = sel.signs.length + sel.dicts.length * 2;
    let qCounter = 1;

    main.innerHTML = `
      <div class="panel no-print">
        <div class="panel-head">
          <h3 class="panel-title">1. Kich Ban Xuat De 1-Click (Presets Luu San)</h3>
          <button type="button" class="btn btn-sm" data-act="exp_preset_save_open">+ Luu cau hinh thanh Preset</button>
        </div>
        <div class="preset-bar">
          ${presets.map((p) => `
            <span class="preset-pill" data-act="exp_preset_apply" data-id="${escHtml(p.id)}">
              <span>&#x26A1; ${escHtml(p.name)}</span>
              ${!p.builtin ? `<button type="button" class="btn btn-sm" style="padding:0 5px" data-act="exp_preset_del" data-id="${escHtml(p.id)}">x</button>` : ''}
            </span>`).join('')}
        </div>
      </div>

      <div class="panel no-print">
        <div class="panel-head">
          <h3 class="panel-title">2. Tuy Chinh Xuat File .DOCX Chuan Word &amp; LibreOffice Writer</h3>
          <span class="chip chip-ok">Dang chon: ${sel.signs.length} Bien bao + ${sel.dicts.length} Tu dien (${totalQs} cau)</span>
        </div>

        <div class="form-grid cols-2" style="margin-bottom:8px">
          <div class="field"><label>Tieu de phieu bai tap</label><input class="input" value="${escHtml(expState.title)}" data-in="exp_title" /></div>
          <div class="field"><label>Phu de / Lop / Hoc ky</label><input class="input" value="${escHtml(expState.subtitle)}" data-in="exp_subtitle" /></div>
        </div>

        <div class="toolbar">
          <label><input type="checkbox" ${expState.includeSigns ? 'checked' : ''} data-chg="exp_inc_signs" /> Bien bao</label>
          <select class="select" data-chg="exp_sign_lvl">
            <option value="ALL" ${expState.signLevel === 'ALL' ? 'selected' : ''}>Moi muc BB</option>
            <option value="1" ${expState.signLevel === '1' ? 'selected' : ''}>Muc 1 (L6-7)</option>
            <option value="1_2" ${expState.signLevel === '1_2' ? 'selected' : ''}>Muc 1-2</option>
            <option value="2" ${expState.signLevel === '2' ? 'selected' : ''}>Muc 2 (L7-8)</option>
            <option value="2_3" ${expState.signLevel === '2_3' ? 'selected' : ''}>Muc 2-3 (Thi 10)</option>
            <option value="3" ${expState.signLevel === '3' ? 'selected' : ''}>Muc 3 (L8-9)</option>
          </select>
          <label>Toi da BB:<input class="input" type="number" min="0" max="200" style="width:66px;margin-left:4px" value="${expState.signLimit}" data-in="exp_sign_lim" /></label>

          <label style="margin-left:8px"><input type="checkbox" ${expState.includeDict ? 'checked' : ''} data-chg="exp_inc_dict" /> Tu dien</label>
          <select class="select" data-chg="exp_grade">
            <option value="ALL" ${expState.dictGrade === 'ALL' ? 'selected' : ''}>Ca 4 khoi</option>
            <option value="6_7" ${expState.dictGrade === '6_7' ? 'selected' : ''}>Lop 6-7</option>
            <option value="8_9" ${expState.dictGrade === '8_9' ? 'selected' : ''}>Lop 8-9</option>
            ${['6', '7', '8', '9'].map((g) => `<option value="${g}" ${expState.dictGrade === g ? 'selected' : ''}>Lop ${g}</option>`).join('')}
          </select>
          <select class="select" data-chg="exp_unit">
            <option value="ALL" ${expState.dictUnit === 'ALL' ? 'selected' : ''}>Moi Unit</option>
            ${Array.from({ length: 12 }, (_, i) => String(i + 1)).map((u) => `<option value="${u}" ${expState.dictUnit === u ? 'selected' : ''}>U${u}</option>`).join('')}
          </select>
          <label>Toi da TD:<input class="input" type="number" min="0" max="100" style="width:66px;margin-left:4px" value="${expState.dictLimit}" data-in="exp_dict_lim" /></label>
        </div>

        <div class="toolbar">
          <label><input type="checkbox" ${expState.onlyVerified ? 'checked' : ''} data-chg="exp_only_ver" /> Chi Da duyet</label>
          <label><input type="checkbox" ${expState.excludePrinted ? 'checked' : ''} data-chg="exp_excl_prt" /> Bo moi cau da in</label>
          <input class="input" style="width:165px" placeholder="Hoac bo ma lop (VD: 9A)" value="${escHtml(expState.excludeTag)}" data-in="exp_excl_tag" />
          <select class="select" data-chg="exp_codes">
            ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${expState.codeCount === n ? 'selected' : ''}>${n === 1 ? '1 Ma de goc (101)' : `Tron ${n} Ma de (101-${100 + n})`}</option>`).join('')}
          </select>
          <select class="select" data-chg="exp_cols">
            <option value="2" ${expState.columns === 2 ? 'selected' : ''}>2 Cot tiet kiem giay (Mac dinh)</option>
            <option value="1" ${expState.columns === 1 ? 'selected' : ''}>1 Cot chu to (Lop 6-7)</option>
          </select>
        </div>

        <div class="toolbar">
          <label><input type="checkbox" ${expState.includeKey ? 'checked' : ''} data-chg="exp_inc_key" /> Kem Bang Dap An</label>
          <label><input type="checkbox" ${expState.includeTeacher ? 'checked' : ''} data-chg="exp_inc_gv" /> Kem Ban Giao Vien (Tu khoa bay)</label>
          <label><input type="checkbox" ${expState.autoMarkPrinted ? 'checked' : ''} data-chg="exp_auto_mark" /> Tu danh dau Da In khi xuat</label>
          <input class="input" style="width:155px" placeholder="Ma dot in (VD: 9A_GK1)" value="${escHtml(expState.printTag)}" data-in="exp_tag" />
        </div>

        <div class="toolbar" style="margin-bottom:0">
          <button type="button" class="btn btn-primary" data-act="exp_download_docx" ${totalQs === 0 ? 'disabled' : ''}>&#x2B07; Xuat File .DOCX 3-in-1 Ngay</button>
          <button type="button" class="btn" data-act="exp_print_now">In / Luu PDF</button>
          <button type="button" class="btn" data-act="exp_copy_word">Copy Van Ban Sach</button>
          <button type="button" class="btn btn-ok" data-act="exp_mark_printed">Danh dau Da In</button>
        </div>
      </div>

      <div class="${expState.columns === 2 ? 'print-sheet-2col' : 'print-sheet-1col'}">
        ${sel.signs.map((it) => `
          <div class="print-atomic">
            <div><strong>Question ${qCounter++}. ${escHtml(it.q.Stem)}</strong></div>
            ${it.asset && it.asset.Asset_Type === 'TEXT_NOTICE'
              ? `<div class="notice-box" style="margin:4px 0">${it.asset.Notice_Title ? `<div class="notice-title">${escHtml(it.asset.Notice_Title)}</div>` : ''}${escHtml(it.asset.Notice_Body)}</div>`
              : `<div style="text-align:center;margin:4px 0"><img data-print-img="${escHtml(it.asset ? it.asset.Drive_Image_ID : '')}" style="max-width:3.2cm;max-height:3.2cm" alt="Sign" /></div>`}
            <div>A. ${escHtml(it.q.Opt_A)}</div><div>B. ${escHtml(it.q.Opt_B)}</div>
            <div>C. ${escHtml(it.q.Opt_C)}</div><div>D. ${escHtml(it.q.Opt_D)}</div>
          </div>`).join('')}
        ${sel.dicts.map((it) => `
          <div class="print-atomic">
            <div style="font-style:italic;margin-bottom:3px">Look at the entry of the word '${escHtml(it.entry ? it.entry.Headword : '')}'. Use what you can get from the entry to complete the sentences with <strong>two or three words</strong>.</div>
            ${UiDict.renderDictBox(it.entry)}
            <div style="margin-top:4px"><strong>Question ${qCounter++}.</strong> ${escHtml(it.q.Sent_A)}</div>
            <div style="margin-top:3px"><strong>Question ${qCounter++}.</strong> ${escHtml(it.q.Sent_B)}</div>
          </div>`).join('')}
        ${(!sel.signs.length && !sel.dicts.length) ? '<div class="kpi-sub">Chua co cau nao khop bo loc xuat. Thu bo tick "Chi Da duyet" hoac nap du lieu mau.</div>' : ''}
      </div>`;

    main.querySelectorAll('img[data-print-img]').forEach((imgEl) => {
      const id = imgEl.getAttribute('data-print-img');
      if (!id) return;
      ApiSync.resolveImageDataUrl(id).then((u) => { if (u) imgEl.src = u; })
        .catch((err) => ObsLogger.logError('PRINT_IMG', err));
    });
  }

  AppShell.registerRoute('export', renderExport);
  AppShell.registerHandlers({
    inp: {
      exp_title: (el) => { expState.title = el.value; },
      exp_subtitle: (el) => { expState.subtitle = el.value; },
      exp_sign_lim: (el) => { expState.signLimit = Math.max(0, Number(el.value) || 0); AppShell.renderCurrentRoute(); },
      exp_dict_lim: (el) => { expState.dictLimit = Math.max(0, Number(el.value) || 0); AppShell.renderCurrentRoute(); },
      exp_excl_tag: (el) => { expState.excludeTag = el.value; AppShell.renderCurrentRoute(); },
      exp_tag: (el) => { expState.printTag = el.value; }
    },
    chg: {
      exp_inc_signs: (el) => { expState.includeSigns = el.checked; AppShell.renderCurrentRoute(); },
      exp_sign_lvl: (el) => { expState.signLevel = el.value; AppShell.renderCurrentRoute(); },
      exp_inc_dict: (el) => { expState.includeDict = el.checked; AppShell.renderCurrentRoute(); },
      exp_grade: (el) => { expState.dictGrade = el.value; AppShell.renderCurrentRoute(); },
      exp_unit: (el) => { expState.dictUnit = el.value; AppShell.renderCurrentRoute(); },
      exp_only_ver: (el) => { expState.onlyVerified = el.checked; AppShell.renderCurrentRoute(); },
      exp_excl_prt: (el) => { expState.excludePrinted = el.checked; AppShell.renderCurrentRoute(); },
      exp_codes: (el) => { expState.codeCount = Number(el.value) || 1; AppShell.renderCurrentRoute(); },
      exp_cols: (el) => { expState.columns = Number(el.value) || 2; AppShell.renderCurrentRoute(); },
      exp_inc_key: (el) => { expState.includeKey = el.checked; },
      exp_inc_gv: (el) => { expState.includeTeacher = el.checked; },
      exp_auto_mark: (el) => { expState.autoMarkPrinted = el.checked; }
    },
    act: {
      exp_preset_apply: (el) => {
        const p = ExamShuffler.getAllPresets().find((x) => x.id === el.getAttribute('data-id'));
        if (!p) return;
        Object.assign(expState, p.cfg);
        AppShell.renderCurrentRoute();
        AppShell.toast('Da ap dung Preset: ' + p.name, 'ok');
      },
      exp_preset_del: (el, ev) => {
        ev.stopPropagation();
        ExamShuffler.deleteCustomPreset(el.getAttribute('data-id'));
        AppShell.renderCurrentRoute();
        AppShell.toast('Da xoa Preset tuy chinh.', 'info');
      },
      exp_preset_save_open: () => {
        AppShell.openModal('Luu Kich Ban Xuat De 1-Click', `
          <div class="field"><label>Ten Preset (VD: On Tap Lop 8 HK1 - 2 Cot)</label>
            <input class="input" id="new-preset-name" placeholder="Nhap ten de nho..." />
          </div>`, `
          <button type="button" class="btn" data-act="close_modal">Huy</button>
          <button type="button" class="btn btn-primary" data-act="exp_preset_save_go">Luu Preset</button>`);
      },
      exp_preset_save_go: () => {
        const inp = document.getElementById('new-preset-name');
        ExamShuffler.saveCustomPreset(inp ? inp.value : '', expState);
        AppShell.closeModal();
        AppShell.renderCurrentRoute();
        AppShell.toast('Da luu Preset 1-Click thanh cong!', 'ok');
      },
      exp_download_docx: async () => {
        const sel = ExamShuffler.selectItems(AppShell.state.data, expState);
        if (!sel.signs.length && !sel.dicts.length) {
          AppShell.toast('Khong co cau hoi nao de xuat.', 'warn');
          return;
        }
        AppShell.toast(`Dang dong goi .DOCX (${expState.codeCount} ma de, ${expState.columns} cot)...`, 'info');
        const variants = ExamShuffler.buildExamVariants(sel, expState.codeCount);
        const info = await DocxBuilder.generateAndDownload(variants, expState);
        if (expState.autoMarkPrinted) {
          const mk = await markSelectedPrinted(sel);
          AppShell.toast(`Da tai ${info.fileName} & danh dau Da In (${mk.tag})!`, 'ok');
        } else {
          AppShell.toast(`Da tai ${info.fileName} (${formatBytes(info.bytes)})! Mo bang Word/LibreOffice de in.`, 'ok');
        }
      },
      exp_print_now: () => window.print(),
      exp_copy_word: async () => {
        const sel = ExamShuffler.selectItems(AppShell.state.data, expState);
        await navigator.clipboard.writeText(buildCleanWordPlainText(sel));
        AppShell.toast('Da copy van ban sach chuan Word/LibreOffice!', 'ok');
      },
      exp_mark_printed: async () => {
        const sel = ExamShuffler.selectItems(AppShell.state.data, expState);
        const mk = await markSelectedPrinted(sel);
        AppShell.toast(`Da danh dau da in (${mk.tag}) cho ${mk.total} muc.`, 'ok');
      }
    }
  });
})();
