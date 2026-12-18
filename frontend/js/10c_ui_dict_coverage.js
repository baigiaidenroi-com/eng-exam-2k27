/**
 * 10c_ui_dict_coverage.js - Global Success 6-9 Coverage Matrix (4 Grades x 12 Units) &
 * Throttled Auto-Generator for Missing Units (with 1 auto-retry on 4-layer validator failure)
 */

const UiDictCoverage = (function () {
  const genRt = { running: false, stopped: false, done: 0, total: 0, label: '' };

  function buildCounts(data) {
    const grid = {};
    ['6', '7', '8', '9'].forEach((g) => {
      grid[g] = {};
      for (let u = 1; u <= 12; u++) grid[g][String(u)] = 0;
    });
    (data.dictQuestions || []).forEach((q) => {
      const g = String(q.Grade || '');
      const u = String(q.Unit || '');
      if (grid[g] && grid[g][u] !== undefined) grid[g][u]++;
    });
    return grid;
  }

  function renderMatrixHtml(data) {
    const counts = buildCounts(data);
    const sylCount = (data.vocabSyllabus || []).length;
    let coveredUnits = 0;
    ['6', '7', '8', '9'].forEach((g) => {
      for (let u = 1; u <= 12; u++) if (counts[g][String(u)] > 0) coveredUnits++;
    });

    return `
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">Ban Do Phu Song Global Success 6-9 (${coveredUnits}/48 Unit da co de)</h3>
          <div class="toolbar" style="margin:0">
            <button type="button" class="btn btn-sm ${sylCount >= 240 ? '' : 'btn-primary'}" data-act="cov_seed_syllabus">
              ${sylCount >= 240 ? `Khung tu vung: ${sylCount} tu (OK)` : 'Nap 240 tu khung Global Success 6-9'}
            </button>
          </div>
        </div>
        <div class="kpi-sub" style="margin-bottom:8px">
          Bam vao bat ky o Unit nao de xem danh sach tu khung &amp; bam 1 nut <strong>Tu sinh bu</strong>. Mau: <span class="chip chip-err">0 muc</span> <span class="chip chip-warn">1-2 muc</span> <span class="chip chip-ok">&ge;3 muc</span>
        </div>
        ${genRt.running ? `
          <div class="batch-box" style="margin-bottom:10px">
            <div class="panel-head" style="margin-bottom:4px">
              <strong>Dang tu sinh Tu dien chuan TP.HCM (${genRt.done}/${genRt.total})</strong>
              <button type="button" class="btn btn-sm btn-err" data-act="cov_gen_stop">Dung lai</button>
            </div>
            <div class="progress-wrap"><div class="progress-fill" style="width:${Math.round((genRt.done / Math.max(1, genRt.total)) * 100)}%"></div></div>
            <div class="kpi-sub">${escHtml(genRt.label)}</div>
          </div>` : ''}
        <div style="overflow-x:auto">
          <table class="cov-table">
            <thead>
              <tr>
                <th>Khoi</th>
                ${Array.from({ length: 12 }, (_, i) => `<th>U${i + 1}</th>`).join('')}
                <th>Bu nhanh</th>
              </tr>
            </thead>
            <tbody>
              ${['6', '7', '8', '9'].map((g) => `
                <tr>
                  <th>Lop ${g}</th>
                  ${Array.from({ length: 12 }, (_, i) => {
                    const u = String(i + 1);
                    const c = counts[g][u];
                    const cls = c === 0 ? 'cov-zero' : (c < 3 ? 'cov-low' : 'cov-ok');
                    const meta = SyllabusData.getUnitMeta(g, u);
                    return `<td><button type="button" class="cov-cell ${cls}" title="${escHtml(meta.title)}" data-act="cov_open_unit" data-grade="${g}" data-unit="${u}"><span>${c}</span></button></td>`;
                  }).join('')}
                  <td><button type="button" class="btn btn-sm" data-act="cov_fill_grade" data-grade="${g}" ${genRt.running ? 'disabled' : ''}>Bu +3 o</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function getMissingWordsForUnit(data, grade, unit) {
    const existingHeads = new Set(
      (data.dictEntries || [])
        .filter((e) => String(e.Grade) === String(grade) && String(e.Unit) === String(unit))
        .map((e) => String(e.Headword || '').toLowerCase())
    );
    const fromStore = (data.vocabSyllabus || []).filter((v) => String(v.Grade) === String(grade) && String(v.Unit) === String(unit));
    const unitMeta = SyllabusData.getUnitMeta(grade, unit);
    const list = fromStore.length
      ? fromStore.map((v) => ({ headword: v.Headword, pos: v.Pos }))
      : unitMeta.words;
    return {
      title: unitMeta.title,
      all: list,
      existingHeads,
      missing: list.filter((w) => !existingHeads.has(w.headword.toLowerCase()))
    };
  }

  function openUnitModal(grade, unit) {
    const info = getMissingWordsForUnit(AppShell.state.data, grade, unit);
    const body = `
      <div style="margin-bottom:8px"><strong>Global Success Lop ${escHtml(grade)} - Unit ${escHtml(unit)}:</strong> ${escHtml(info.title)}</div>
      <div class="kpi-sub" style="margin-bottom:8px">Cac tu trong tam ra de Tu dien cua Unit nay (da co ${info.all.length - info.missing.length}/${info.all.length} tu):</div>
      <div class="toolbar">
        ${info.all.map((w) => {
          const done = info.existingHeads.has(w.headword.toLowerCase());
          return `<span class="chip ${done ? 'chip-ok' : 'chip-warn'}">${escHtml(w.headword)} (${escHtml(w.pos)}) ${done ? '✓' : ''}</span>`;
        }).join('')}
      </div>
      <div class="toolbar" style="margin-top:10px">
        <button type="button" class="btn btn-primary" data-act="cov_gen_unit" data-grade="${escHtml(grade)}" data-unit="${escHtml(unit)}" data-count="2" ${(!info.missing.length || genRt.running) ? 'disabled' : ''}>Tu sinh +2 tu thieu (Chuan TP.HCM)</button>
        <button type="button" class="btn" data-act="cov_gen_unit" data-grade="${escHtml(grade)}" data-unit="${escHtml(unit)}" data-count="${info.missing.length}" ${(!info.missing.length || genRt.running) ? 'disabled' : ''}>Sinh du ca Unit (${info.missing.length} tu)</button>
      </div>`;
    AppShell.openModal(`Phu Song Tu Dien - Lop ${grade} Unit ${unit}`, body,
      '<button type="button" class="btn" data-act="close_modal">Dong</button>');
  }

  async function generateAndSaveWord(grade, unit, unitTitle, wordObj) {
    let draft = await AiKeyHub.draftHcmcDictItem(wordObj.headword, wordObj.pos, grade, unit, unitTitle, '');
    const buildObjs = (d) => {
      const ts = nowGmt7();
      const eId = uid('DE');
      const eObj = {
        Entry_ID: eId, Headword: String(d.headword || wordObj.headword).trim().toLowerCase(),
        Pos: String(d.pos || wordObj.pos).trim(), Ipa: String(d.ipa || '').trim(),
        Grade: String(grade), Unit: String(unit),
        Entry_Body_Json: JSON.stringify({ label: String(d.label || '').trim(), senses: Array.isArray(d.senses) ? d.senses : [] }),
        Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ note_vi: d.note_vi || '', curriculum: 'Global Success' })
      };
      const qObj = {
        DQ_ID: uid('DQ'), Entry_ID: eId, Grade: String(grade), Unit: String(unit),
        Sent_A: String(d.sent_a || '').trim(), Ans_A: String(d.ans_a || '').trim(),
        Sent_B: String(d.sent_b || '').trim(), Ans_B: String(d.ans_b || '').trim(),
        Colloc_Key: (String(d.ans_a || '') + '|' + String(d.ans_b || '')).toLowerCase(),
        Validator_Flags: 'OK', Verify_State: 'DRAFT', Printed_Tags: '',
        Source_Ref: `AI_SYLLABUS_L${grade}_U${unit}`, Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
      };
      return { eObj, qObj, val: DictValidator.validate(eObj, qObj) };
    };

    let built = buildObjs(draft);
    if (!built.val.ok || !built.val.levelFit.fit) {
      const fb = built.val.details.concat(built.val.levelFit.warns).join('; ');
      draft = await AiKeyHub.draftHcmcDictItem(wordObj.headword, wordObj.pos, grade, unit, unitTitle, fb);
      built = buildObjs(draft);
    }

    built.qObj.Validator_Flags = built.val.code;
    await ApiSync.upsertAndCache('DICT_ENTRIES', [built.eObj]);
    await ApiSync.upsertAndCache('DICT_QUESTIONS', [built.qObj]);
    return built.val.ok;
  }

  async function runGenerationQueue(tasks) {
    if (genRt.running || !tasks.length) return;
    const cfg = loadLocalCfg();
    const delayMs = Math.max(2500, Math.round((Number(cfg.batchDelaySec) || 4.5) * 1000));
    genRt.running = true;
    genRt.stopped = false;
    genRt.done = 0;
    genRt.total = tasks.length;
    let okCount = 0;

    AppShell.closeModal();
    AppShell.renderCurrentRoute();

    for (let i = 0; i < tasks.length; i++) {
      if (genRt.stopped) break;
      const t = tasks[i];
      genRt.label = `Dang sinh Lop ${t.grade} U${t.unit}: "${t.word.headword}" (${t.word.pos})...`;
      AppShell.renderCurrentRoute();
      try {
        const clean = await generateAndSaveWord(t.grade, t.unit, t.title, t.word);
        if (clean) okCount++;
      } catch (err) {
        ObsLogger.logError('COV_GEN', err, { word: t.word.headword, grade: t.grade, unit: t.unit });
        AppShell.toast(`Loi sinh tu "${t.word.headword}": ${err.message}`, 'err');
      }
      genRt.done++;
      await AppShell.refreshFromStore();
      if (i < tasks.length - 1 && !genRt.stopped) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }

    genRt.running = false;
    AppShell.renderCurrentRoute();
    ObsLogger.logActivity('COV_GEN_DONE', `Da tu sinh ${genRt.done} muc Tu dien (${okCount} dat chuan 4 lop ngay).`);
    AppShell.toast(`Tu sinh xong ${genRt.done} muc Tu dien (${okCount} dat chuan 4 lop OK)!`, 'ok');
  }

  AppShell.registerHandlers({
    act: {
      cov_seed_syllabus: async () => {
        const r = await SyllabusData.seedSyllabusToStore();
        await AppShell.refreshFromStore();
        AppShell.toast(r.added ? `Da nap ${r.added} tu khung Global Success 6-9!` : 'Da co du 240 tu khung Global Success 6-9.', 'ok');
      },
      cov_open_unit: (el) => openUnitModal(el.getAttribute('data-grade'), el.getAttribute('data-unit')),
      cov_gen_unit: (el) => {
        const g = el.getAttribute('data-grade');
        const u = el.getAttribute('data-unit');
        const cnt = Number(el.getAttribute('data-count')) || 2;
        const info = getMissingWordsForUnit(AppShell.state.data, g, u);
        const tasks = info.missing.slice(0, cnt).map((w) => ({ grade: g, unit: u, title: info.title, word: w }));
        return runGenerationQueue(tasks);
      },
      cov_fill_grade: (el) => {
        const g = el.getAttribute('data-grade');
        const counts = buildCounts(AppShell.state.data)[g];
        const tasks = [];
        for (let u = 1; u <= 12 && tasks.length < 3; u++) {
          if (counts[String(u)] === 0) {
            const info = getMissingWordsForUnit(AppShell.state.data, g, String(u));
            if (info.missing.length) tasks.push({ grade: g, unit: String(u), title: info.title, word: info.missing[0] });
          }
        }
        if (!tasks.length) { AppShell.toast(`Tat ca 12 Unit Lop ${g} deu da co du lieu!`, 'ok'); return; }
        return runGenerationQueue(tasks);
      },
      cov_gen_stop: () => { genRt.stopped = true; AppShell.toast('Dang dung sau tu hien tai...', 'info'); }
    }
  });

  return { renderMatrixHtml };
})();

window.UiDictCoverage = UiDictCoverage;
