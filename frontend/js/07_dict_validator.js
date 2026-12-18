/**
 * 07_dict_validator.js - Hard 4-Layer HCMC Validator + 3-Axis Grade Leveling Filter (Grades 6-9)
 * 4 Hard Layers: (1) Exact 2-3 words, (2) Exists in Entry, (3) Pair Diversity a != b, (4) Clean Unicode IPA
 * 3-Axis Level Fit: (1) Headword syllabus grade, (2) Collocation complexity, (3) Sentence length & grammar ceiling
 */

const DictValidator = (function () {
  const MAX_SENT_WORDS = { '6': 14, '7': 16, '8': 19, '9': 24 };
  const ADV_GRAMMAR_RE = /\b(although|despite|however|nevertheless|furthermore|consequently|whereas|had\s+been|would\s+have|being\s+[a-z]+ed|prohibited|inevitable|substantial)\b/i;

  function countWords(phrase) {
    const cleaned = String(phrase || '').replace(/[.,!?;:"()]/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function normalizeText(str) {
    return String(str || '').toLowerCase().replace(/[*_`~]/g, '')
      .replace(/[^a-z0-9'\-\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function splitAlts(ansStr) {
    return String(ansStr || '').split('|').map((s) => s.trim()).filter(Boolean);
  }

  function extractEntryPlainText(entryObj) {
    let body = { label: '', senses: [] };
    if (entryObj && entryObj.Entry_Body_Json) {
      if (typeof entryObj.Entry_Body_Json === 'string') {
        try { body = JSON.parse(entryObj.Entry_Body_Json); } catch (e) { body = { senses: [entryObj.Entry_Body_Json] }; }
      } else {
        body = entryObj.Entry_Body_Json;
      }
    }
    return normalizeText([
      entryObj ? entryObj.Headword : '',
      body.label || '',
      Array.isArray(body.senses) ? body.senses.join(' ') : ''
    ].join(' '));
  }

  function checkPhraseInEntry(phrase, normEntryText) {
    const normP = normalizeText(phrase);
    if (!normP) return false;
    if (normEntryText.includes(normP)) return true;
    const tokens = normP.split(' ').filter((w) => w.length > 2);
    if (!tokens.length) return false;
    let hits = 0;
    for (let i = 0; i < tokens.length; i++) {
      const stem = tokens[i].replace(/(ies|es|ed|ing|s)$/, '');
      if (stem.length >= 3 && normEntryText.includes(stem)) hits++;
    }
    return hits === tokens.length;
  }

  function evaluateLevelFit(entryObj, qObj) {
    const grade = String((qObj && qObj.Grade) || (entryObj && entryObj.Grade) || '9');
    const maxW = MAX_SENT_WORDS[grade] || 22;
    const sentA = String((qObj && qObj.Sent_A) || '');
    const sentB = String((qObj && qObj.Sent_B) || '');
    const lenA = countWords(sentA.replace(/_+/g, ' x '));
    const lenB = countWords(sentB.replace(/_+/g, ' x '));
    const warns = [];

    if (lenA > maxW || lenB > maxW) {
      warns.push(`Cau hoi dai (${Math.max(lenA, lenB)} tu > nguong Lop ${grade} la ${maxW} tu)`);
    }
    if ((grade === '6' || grade === '7') && (ADV_GRAMMAR_RE.test(sentA) || ADV_GRAMMAR_RE.test(sentB))) {
      warns.push(`Ngu phap/tu vung cau ngu canh hoi nang so voi Lop ${grade}`);
    }

    let suggestedGrade = grade;
    if (warns.length && Number(grade) < 9) {
      suggestedGrade = String(Math.min(9, Number(grade) + 1));
    }
    return { fit: warns.length === 0, warns, suggestedGrade };
  }

  function validate(entryObj, qObj) {
    const flags = [];
    const details = [];

    const ipa = String((entryObj && entryObj.Ipa) || '').trim();
    if (!ipa || !ipa.startsWith('/') || !ipa.endsWith('/') || /[□?]/.test(ipa)) {
      flags.push('IPA_ERR');
      details.push('Phien am IPA chua chuan /.../ hoac co ky tu loi.');
    }

    const altsA = splitAlts(qObj && qObj.Ans_A);
    const altsB = splitAlts(qObj && qObj.Ans_B);
    if (!altsA.length || !altsB.length) {
      flags.push('EMPTY_ANS');
      details.push('Thieu dap an cho cau (a) hoac cau (b).');
    }

    const badCountA = altsA.filter((p) => { const c = countWords(p); return c < 2 || c > 3; });
    const badCountB = altsB.filter((p) => { const c = countWords(p); return c < 2 || c > 3; });
    if (badCountA.length || badCountB.length) {
      flags.push('WORD_COUNT');
      details.push('Dap an phai dung 2 hoac 3 tu (loi: ' + badCountA.concat(badCountB).join(', ') + ').');
    }

    const normEntry = extractEntryPlainText(entryObj);
    const missA = altsA.filter((p) => !checkPhraseInEntry(p, normEntry));
    const missB = altsB.filter((p) => !checkPhraseInEntry(p, normEntry));
    if (missA.length || missB.length) {
      flags.push('NOT_IN_ENTRY');
      details.push('Cum dap an khong thay ro trong khung Tu dien: ' + missA.concat(missB).join(', '));
    }

    const setA = new Set(altsA.map(normalizeText));
    if (altsB.some((p) => setA.has(normalizeText(p)))) {
      flags.push('DUP_PAIR');
      details.push('Cau (a) va cau (b) dang trung cum collocation dap an.');
    }

    const levelFit = evaluateLevelFit(entryObj, qObj);
    return {
      ok: flags.length === 0,
      code: flags.length === 0 ? 'OK' : flags.join(','),
      flags,
      details,
      levelFit
    };
  }

  return { countWords, validate, evaluateLevelFit };
})();

window.DictValidator = DictValidator;
