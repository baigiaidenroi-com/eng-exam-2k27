/**
 * 07d_ingest_saver.js - Saves AI-Extracted Signs & Dicts with pHash Canonical Linking,
 * Semantic Answer Dedup, Conflict Flagging & 4-Layer HCMC Dict Validation.
 */

const IngestSaver = (function () {
  async function recordSourceHub(hash, title, status, count, metaObj) {
    const rec = {
      Source_ID: uid('SRC'),
      Source_Hash: hash,
      Source_Type: 'FILE_UPLOAD',
      Title_Or_Name: String(title || '').slice(0, 180),
      Url: '',
      Status: status,
      Extracted_Count: String(count || 0),
      Updated_At: nowGmt7(),
      Meta_Json: JSON.stringify(metaObj || {})
    };
    await ApiSync.upsertAndCache('SOURCE_HUB', [rec]);
  }

  async function processAndSaveItem(it) {
    let images = [];
    let rawPageDataUrl = '';
    if (it.kind === 'PAGE_IMAGE' && it.raw_page_id) {
      const rec = await IDBStore.getByKey('RAW_PAGES', it.raw_page_id);
      if (!rec || !rec.data_url) throw new Error('Mat anh trang tam trong RAW_PAGES.');
      rawPageDataUrl = rec.data_url;
      images = [{ dataUrl: rawPageDataUrl }];
    } else if (it.kind === 'DOCX_PACK' && Array.isArray(it.docx_images)) {
      images = it.docx_images.map((x) => ({ dataUrl: x.dataUrl }));
    }

    const extracted = await AiKeyHub.extractExamFromPage({
      textContext: it.text_context || '',
      images: images
    });

    const ts = nowGmt7();
    const newAssets = [];
    const newSignQs = [];
    const newDictEntries = [];
    const newDictQs = [];

    const existingAssets = AppShell.state.data.signAssets.slice();
    const existingSignQs = AppShell.state.data.signQuestions.slice();
    const existingDictQs = AppShell.state.data.dictQuestions.slice();

    for (let i = 0; i < extracted.signs.length; i++) {
      const s = extracted.signs[i];
      if (!s.opt_a || !s.opt_b) continue;
      let assetType = (s.asset_type === 'IMAGE_SIGN') ? 'IMAGE_SIGN' : 'TEXT_NOTICE';
      let linkedAssetId = '';
      let pHash = '';
      let nearDupAsset = '';

      if (assetType === 'IMAGE_SIGN') {
        let processed = null;
        if (it.kind === 'PAGE_IMAGE' && rawPageDataUrl) {
          processed = await ImgProcessor.cropAndEnhanceBbox(rawPageDataUrl, s.bbox, 0.015);
        } else if (it.kind === 'DOCX_PACK' && Number(s.image_idx) >= 0 && it.docx_images[s.image_idx]) {
          processed = await ImgProcessor.enhanceDataUrlToBw(it.docx_images[s.image_idx].dataUrl);
        }
        if (processed) {
          pHash = processed.pHash;
          for (let a = 0; a < existingAssets.length; a++) {
            const sim = phashSimilarity(pHash, existingAssets[a].Image_PHash);
            if (sim >= 90) { linkedAssetId = existingAssets[a].Asset_ID; break; }
            if (sim >= 75 && !nearDupAsset) nearDupAsset = `${existingAssets[a].Asset_ID} (${sim}%)`;
          }
          if (!linkedAssetId) {
            const aId = uid('SA');
            const driveImgId = await ApiSync.uploadSignImage(processed.dataUrl, aId + '.png');
            const assetObj = {
              Asset_ID: aId, Asset_Type: 'IMAGE_SIGN', Category: s.category || 'Traffic',
              Drive_Image_ID: driveImgId, Notice_Title: '', Notice_Body: '',
              Core_Meaning: String(s.core_meaning || '').trim(), Image_PHash: pHash,
              Is_Vault_Std: '0', Updated_At: ts, Is_Deleted: '0',
              Meta_Json: JSON.stringify({
                raw_page_id: it.raw_page_id || '',
                bbox: s.bbox || null,
                near_dup: nearDupAsset
              })
            };
            newAssets.push(assetObj);
            existingAssets.push(assetObj);
            linkedAssetId = aId;
          }
        } else {
          assetType = 'TEXT_NOTICE';
        }
      }

      if (assetType === 'TEXT_NOTICE' && !linkedAssetId) {
        const bodyNorm = String(s.notice_body || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const foundNotice = existingAssets.find((a) =>
          a.Asset_Type === 'TEXT_NOTICE' &&
          String(a.Notice_Body || '').toLowerCase().replace(/\s+/g, ' ').trim() === bodyNorm
        );
        if (foundNotice && bodyNorm) {
          linkedAssetId = foundNotice.Asset_ID;
        } else {
          const aId = uid('SA');
          const assetObj = {
            Asset_ID: aId, Asset_Type: 'TEXT_NOTICE', Category: s.category || 'Notice_SMS',
            Drive_Image_ID: '', Notice_Title: String(s.notice_title || '').trim(),
            Notice_Body: String(s.notice_body || '').trim(), Core_Meaning: String(s.core_meaning || '').trim(),
            Image_PHash: '', Is_Vault_Std: '0', Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
          };
          newAssets.push(assetObj);
          existingAssets.push(assetObj);
          linkedAssetId = aId;
        }
      }

      const ansKey = ['A', 'B', 'C', 'D'].includes(String(s.answer_ai || '').toUpperCase())
        ? String(s.answer_ai).toUpperCase() : 'A';
      const correctTxt = String(s['opt_' + ansKey.toLowerCase()] || '').toLowerCase().trim();
      const dupQ = existingSignQs.some((q) =>
        q.Asset_ID === linkedAssetId &&
        String(q['Opt_' + q.Answer] || '').toLowerCase().trim() === correctTxt
      );
      if (dupQ) continue;

      const qObj = {
        Q_ID: uid('SQ'), Asset_ID: linkedAssetId,
        Level_Tier: ['1', '2', '3'].includes(String(s.level_tier)) ? String(s.level_tier) : '2',
        Stem: String(s.stem || 'What does the sign say?').trim(),
        Opt_A: String(s.opt_a || '').trim(), Opt_B: String(s.opt_b || '').trim(),
        Opt_C: String(s.opt_c || '').trim(), Opt_D: String(s.opt_d || '').trim(),
        Answer: ansKey, Key_Trap: String(s.key_trap || '').trim(),
        Verify_State: s.conflict ? 'CONFLICT' : 'DRAFT', Printed_Tags: '',
        Source_Ref: it.source_name, Updated_At: ts, Is_Deleted: '0',
        Meta_Json: JSON.stringify({
          answer_source: s.answer_source || '',
          ai_model: extracted.model,
          near_dup: nearDupAsset
        })
      };
      newSignQs.push(qObj);
      existingSignQs.push(qObj);
    }

    for (let j = 0; j < extracted.dicts.length; j++) {
      const d = extracted.dicts[j];
      if (!d.headword || !d.sent_a || !d.sent_b) continue;
      const collocKey = (String(d.ans_a || '') + '|' + String(d.ans_b || '')).toLowerCase().trim();
      const dupD = existingDictQs.some((q) =>
        String(q.Colloc_Key || '').toLowerCase() === collocKey && collocKey.length > 3
      );
      if (dupD) continue;

      const eId = uid('DE');
      const grade = ['6', '7', '8', '9'].includes(String(d.grade)) ? String(d.grade) : '9';
      const unit = String(Math.max(1, Math.min(12, Number(d.unit) || 1)));
      const entryObj = {
        Entry_ID: eId, Headword: String(d.headword).trim().toLowerCase(),
        Pos: String(d.pos || 'noun').trim(), Ipa: String(d.ipa || '').trim(),
        Grade: grade, Unit: unit,
        Entry_Body_Json: JSON.stringify({
          label: String(d.label || '').trim(),
          senses: Array.isArray(d.senses) ? d.senses : []
        }),
        Updated_At: ts, Is_Deleted: '0', Meta_Json: JSON.stringify({ ai_model: extracted.model })
      };
      const dqObj = {
        DQ_ID: uid('DQ'), Entry_ID: eId, Grade: grade, Unit: unit,
        Sent_A: String(d.sent_a || '').trim(), Ans_A: String(d.ans_a || '').trim(),
        Sent_B: String(d.sent_b || '').trim(), Ans_B: String(d.ans_b || '').trim(),
        Colloc_Key: collocKey, Validator_Flags: 'OK', Verify_State: 'DRAFT',
        Printed_Tags: '', Source_Ref: it.source_name, Updated_At: ts, Is_Deleted: '0', Meta_Json: '{}'
      };
      dqObj.Validator_Flags = DictValidator.validate(entryObj, dqObj).code;
      newDictEntries.push(entryObj);
      newDictQs.push(dqObj);
      existingDictQs.push(dqObj);
    }

    if (newAssets.length) await ApiSync.upsertAndCache('SIGN_ASSETS', newAssets);
    if (newSignQs.length) await ApiSync.upsertAndCache('SIGN_QUESTIONS', newSignQs);
    if (newDictEntries.length) await ApiSync.upsertAndCache('DICT_ENTRIES', newDictEntries);
    if (newDictQs.length) await ApiSync.upsertAndCache('DICT_QUESTIONS', newDictQs);
    return { signs: newSignQs.length, dicts: newDictQs.length };
  }

  return { recordSourceHub, processAndSaveItem };
})();

window.IngestSaver = IngestSaver;
