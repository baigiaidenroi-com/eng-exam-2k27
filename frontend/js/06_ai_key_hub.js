/**
 * 06_ai_key_hub.js - Rotating Gemini Key Pool, Live-Model Probing, Multimodal Vision,
 * Smart Exam Slicer, Grade-Strict HCMC Dict Generator & Sign Level Variant Generator
 */

const AiKeyHub = (function () {
  const CANDIDATE_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash'];
  let keyCursor = 0;

  function getKeys() {
    const cfg = loadLocalCfg();
    return Array.isArray(cfg.aiKeys) ? cfg.aiKeys.filter((k) => k && k.trim()) : [];
  }

  function maskKey(k) {
    const s = String(k || '');
    if (s.length <= 10) return '****';
    return s.slice(0, 6) + '...' + s.slice(-4);
  }

  async function probeLiveModels(apiKey) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey);
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) throw new Error(scrubSecrets((data.error && data.error.message) || ('HTTP ' + res.status)));
    const available = (data.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''));
    const prioritized = CANDIDATE_MODELS.filter((m) => available.includes(m));
    const extras = available.filter((m) => m.includes('flash') && !prioritized.includes(m));
    return prioritized.concat(extras).slice(0, 6);
  }

  async function callGeminiParts(apiKey, model, parts, expectJson) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ role: 'user', parts: parts }],
      generationConfig: { temperature: 0.25 }
    };
    if (expectJson) body.generationConfig.responseMimeType = 'application/json';
    const res = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(scrubSecrets((data.error && data.error.message) || ('Gemini HTTP ' + res.status)));
      err.httpStatus = res.status;
      throw err;
    }
    const respParts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = respParts.map((p) => p.text || '').join('\n').trim();
    if (!text) throw new Error('Gemini tra ve noi dung rong.');
    return text;
  }

  async function generateWithParts(parts, expectJson) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Chua them Gemini API Key nao trong muc He Thong > AI Key Hub.');
    const cfg = loadLocalCfg();
    const modelsToTry = [];
    if (cfg.aiPreferredModel) modelsToTry.push(cfg.aiPreferredModel);
    CANDIDATE_MODELS.forEach((m) => { if (!modelsToTry.includes(m)) modelsToTry.push(m); });

    let lastErr = null;
    for (let kTry = 0; kTry < keys.length; kTry++) {
      const idx = (keyCursor + kTry) % keys.length;
      const key = keys[idx];
      for (let mTry = 0; mTry < modelsToTry.length; mTry++) {
        const model = modelsToTry[mTry];
        try {
          const out = await callGeminiParts(key, model, parts, expectJson);
          keyCursor = (idx + 1) % keys.length;
          if (cfg.aiPreferredModel !== model) saveLocalCfg({ aiPreferredModel: model });
          return { text: out, model: model, keyMasked: maskKey(key) };
        } catch (err) {
          lastErr = err;
          if (err.httpStatus === 404 || String(err.message).toLowerCase().includes('not found')) continue;
          if (err.httpStatus === 429 || err.httpStatus === 403 || err.httpStatus === 400) break;
        }
      }
    }
    ObsLogger.logError('AI_KEY_HUB', lastErr || 'Tat ca API Key deu that bai');
    throw lastErr || new Error('Khong goi duoc AI voi dan Key hien co.');
  }

  function generateText(promptText, expectJson) {
    return generateWithParts([{ text: promptText }], expectJson);
  }

  function parseJsonResponse(rawText) {
    const cleaned = String(rawText || '').replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  }

  async function generateMultimodal(promptText, imageList, expectJson) {
    const parts = [{ text: promptText }];
    (imageList || []).forEach((img) => {
      if (!img || !img.dataUrl) return;
      const m = String(img.dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
    });
    return generateWithParts(parts, expectJson);
  }

  async function draftHcmcDictItem(headword, pos, grade, unit, unitTitle, retryFeedback) {
    const g = String(grade || '9');
    const levelRules = {
      '6': 'Trinh do A1 (Lop 6): cau toi da 12 tu, chi dung Present Simple/Continuous/can/should, khong dung bi dong hay menh de quan he phuc tap.',
      '7': 'Trinh do A1-A2 (Lop 7): cau toi da 14 tu, dung Past Simple/Future Simple/should/used to, tu vung quen thuoc.',
      '8': 'Trinh do A2+ (Lop 8): cau toi da 16 tu, duoc dung cau dieu kien loai 1, Past Continuous, Comparative.',
      '9': 'Trinh do B1 (Lop 9 thi vao 10 TP.HCM): cau 12-18 tu, collocation tu nhien chuan de tuyen sinh 10.'
    };
    const prompt = [
      'Ban la chuyen gia ra de Tieng Anh THCS Global Success tai TP.HCM.',
      `Tao 1 muc Tu dien chuan Oxford Learner's va 2 cau dien 2-3 tu cho tu "${headword}" (${pos || 'noun'}), Lop ${g} - Unit ${unit}${unitTitle ? ' (' + unitTitle + ')' : ''}.`,
      'BO LOC 3 TRUC BAT BUOC:',
      '1) Entry gon 2-3 net nghia, dung **in dam** cho cum collocation va *in nghieng* cho cau vi du. IPA chuan Unicode /.../.',
      '2) Ca ans_a va ans_b bat buoc phai co CHINH XAC 2 hoac 3 tu tieng Anh, khac cum collocation nhau.',
      '3) Ca ans_a va ans_b phai xuat hien ro rang NGUYEN VAN trong khung senses phia tren (de hoc sinh nhin entry dien duoc).',
      '4) ' + (levelRules[g] || levelRules['9']) + ' Dung dung dau ________ cho cho trong.',
      retryFeedback ? ('SUA LOI LAN TRUOC: ' + retryFeedback) : '',
      'Tra ve JSON duy nhat:',
      '{"headword":"","pos":"","ipa":"","label":"[C]","senses":["1. ...","2. ..."],"sent_a":"","ans_a":"","sent_b":"","ans_b":"","note_vi":""}'
    ].filter(Boolean).join('\n');
    const res = await generateText(prompt, true);
    return parseJsonResponse(res.text);
  }

  async function generateSignVariant(assetObj, targetTier, baseQ) {
    const tierDesc = {
      '1': 'Muc 1 (Lop 6-7): dung cau truc don gian can, can\'t, must, mustn\'t, don\'t, should.',
      '2': 'Muc 2 (Lop 7-8): dung be allowed to, have to, remember to, careful with, avoid + V-ing.',
      '3': 'Muc 3 (Lop 8-9 / Thi vao 10 TP.HCM): dung paraphrase cao cap be prohibited from, unless, only if, fail to, incur, unauthorized, bay phu dinh.'
    };
    const context = assetObj.Asset_Type === 'TEXT_NOTICE'
      ? `Thong bao chu: "${assetObj.Notice_Title || ''} - ${assetObj.Notice_Body || ''}"`
      : `Bien bao hinh anh co y nghia cot loi: "${assetObj.Core_Meaning || ''}" (Chu de: ${assetObj.Category || 'Traffic'})`;
    const prompt = [
      'Ban la giao vien ra de Tieng Anh THCS Global Success.',
      context,
      baseQ ? (`Cau hoi goc da co (HAY VIET BIEN THE KHAC DIEN DAT): Dap an dung goc = "${baseQ['Opt_' + baseQ.Answer]}"`) : '',
      'Hay tao 1 cau hoi trac nghiem A/B/C/D moi cho bien bao nay theo dung yeu cau cap do: ' + (tierDesc[String(targetTier)] || tierDesc['2']),
      'QUY TAC: 4 phuong an co do dai tuong duong nhau (tranh dap an dung qua dai), chi 1 dap an dung tuyet doi, khong dung "All are correct".',
      'Tra ve JSON duy nhat:',
      '{"stem":"What does the sign say?","opt_a":"","opt_b":"","opt_c":"","opt_d":"","answer":"A","key_trap":""}'
    ].filter(Boolean).join('\n');
    const res = await generateText(prompt, true);
    return parseJsonResponse(res.text);
  }

  async function extractExamFromPage(opts) {
    const prompt = [
      'Ban la Smart Exam Slicer chuyen boc tach de thi Tieng Anh THCS Viet Nam (Global Success 6-9 / Tuyen sinh 10 TP.HCM).',
      'NHIEM VU: CHI trich xuat 2 dang bai sau va BO QUA toan bo phan ngu am, ngu phap, doc hieu, viet lai cau:',
      '  (1) BIEN BAO / THONG BAO (Signs & Notices): hinh bien bao HOAC khung thong bao chu (Notice, SMS, Email, Label).',
      '  (2) TU DIEN (Dictionary Entry): khung muc tu dien + 2 cau dien 2-3 tu (a, b).',
      'QUY TAC: Xoa so cau cu, watermark. Notice chu -> asset_type="TEXT_NOTICE", bbox=null. Bien hinh -> asset_type="IMAGE_SIGN", bbox [ymin,xmin,ymax,xmax] thang 0..1000 (hoac image_idx neu la DOCX).',
      'Tu giai doc lap xac minh dap an (conflict=true neu answer_source khac answer_ai). Tu dien dung lai khung sach Unicode IPA + **bold** collocation + *italic* example.',
      opts.textContext ? ('VAN BAN TRANG DE:\n' + String(opts.textContext).slice(0, 12000)) : '',
      'Tra ve JSON duy nhat:',
      '{"signs":[{"asset_type":"IMAGE_SIGN|TEXT_NOTICE","category":"Traffic|Safety|School|Public|Environment|Notice_SMS|Label","notice_title":"","notice_body":"","core_meaning":"","level_tier":"1|2|3","stem":"What does the sign say?","opt_a":"","opt_b":"","opt_c":"","opt_d":"","answer_source":"","answer_ai":"A","conflict":false,"key_trap":"","bbox":[0,0,0,0],"image_idx":-1}],"dicts":[{"headword":"","pos":"noun","ipa":"/.../","label":"[C]","grade":"9","unit":"1","senses":["1. ..."],"sent_a":"","ans_a":"","sent_b":"","ans_b":""}]}'
    ].filter(Boolean).join('\n');

    const res = (opts.images && opts.images.length)
      ? await generateMultimodal(prompt, opts.images, true)
      : await generateText(prompt, true);
    const parsed = parseJsonResponse(res.text);
    return {
      signs: Array.isArray(parsed.signs) ? parsed.signs : [],
      dicts: Array.isArray(parsed.dicts) ? parsed.dicts : [],
      model: res.model
    };
  }

  return {
    getKeys, maskKey, probeLiveModels, generateText,
    generateMultimodal, draftHcmcDictItem, generateSignVariant, extractExamFromPage
  };
})();

window.AiKeyHub = AiKeyHub;
