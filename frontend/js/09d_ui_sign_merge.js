/**
 * 09d_ui_sign_merge.js - Side-by-Side Merge Queue (>=75% Near-Duplicates) with Scale-Up LSH Bucketing
 */

const UiSignMerge = (function () {
  function parseMeta(str) {
    try { return JSON.parse(str || '{}'); } catch (e) { return {}; }
  }

  function textJaccard(a, b) {
    const tok = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2));
    const sa = tok(a);
    const sb = tok(b);
    if (!sa.size || !sb.size) return 0;
    let inter = 0;
    sa.forEach((w) => { if (sb.has(w)) inter++; });
    return Math.round((inter / (sa.size + sb.size - inter)) * 100);
  }

  function buildCandidatePairs(assets) {
    const n = assets.length;
    if (n <= 400) {
      const out = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) out.push([i, j]);
      }
      return out;
    }
    // Scale-Up O(N) Multi-Band LSH Bucketing for 10K+ assets
    const buckets = {};
    const addBucket = (k, idx) => {
      if (!buckets[k]) buckets[k] = [];
      if (buckets[k].length < 40) buckets[k].push(idx);
    };
    for (let i = 0; i < n; i++) {
      const a = assets[i];
      if (a.Asset_Type === 'IMAGE_SIGN' && a.Image_PHash && a.Image_PHash.length === 16) {
        for (let b = 0; b < 4; b++) {
          addBucket('P' + b + '_' + a.Image_PHash.slice(b * 4, b * 4 + 4), i);
        }
      } else if (a.Asset_Type === 'TEXT_NOTICE') {
        const words = String((a.Notice_Title || '') + ' ' + (a.Notice_Body || ''))
          .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 5);
        for (let w = 0; w < Math.min(4, words.length); w++) addBucket('T_' + words[w], i);
      }
    }
    const seen = new Set();
    const pairs = [];
    Object.keys(buckets).forEach((k) => {
      const list = buckets[k];
      if (list.length < 2) return;
      for (let x = 0; x < list.length; x++) {
        for (let y = x + 1; y < list.length; y++) {
          const a = Math.min(list[x], list[y]);
          const b = Math.max(list[x], list[y]);
          const key = a + '_' + b;
          if (!seen.has(key)) { seen.add(key); pairs.push([a, b]); }
        }
      }
    });
    return pairs;
  }

  function findNearDuplicatePairs(data) {
    const assets = data.signAssets || [];
    const cand = buildCandidatePairs(assets);
    const pairs = [];
    for (let c = 0; c < cand.length; c++) {
      const a = assets[cand[c][0]];
      const b = assets[cand[c][1]];
      if (a.Asset_Type !== b.Asset_Type) continue;
      const metaA = parseMeta(a.Meta_Json);
      if (Array.isArray(metaA.not_dup) && metaA.not_dup.includes(b.Asset_ID)) continue;
      const metaB = parseMeta(b.Meta_Json);
      if (Array.isArray(metaB.not_dup) && metaB.not_dup.includes(a.Asset_ID)) continue;

      let sim = 0;
      let reason = '';
      if (a.Asset_Type === 'IMAGE_SIGN' && a.Image_PHash && b.Image_PHash) {
        sim = phashSimilarity(a.Image_PHash, b.Image_PHash);
        reason = 'pHash anh';
      } else if (a.Asset_Type === 'TEXT_NOTICE') {
        sim = textJaccard(a.Notice_Title + ' ' + a.Notice_Body, b.Notice_Title + ' ' + b.Notice_Body);
        reason = 'Noi dung Notice';
      }
      if (sim >= 75) pairs.push({ a, b, sim, reason });
    }
    return pairs.sort((x, y) => y.sim - x.sim);
  }

  function renderMiniAsset(asset, qCount) {
    const visual = asset.Asset_Type === 'IMAGE_SIGN'
      ? `<div class="sign-thumb"><img data-merge-img="${escHtml(asset.Drive_Image_ID)}" alt="Sign" /></div>`
      : `<div class="notice-box" style="max-width:220px"><div class="notice-title">${escHtml(asset.Notice_Title || 'NOTICE')}</div><div>${escHtml(String(asset.Notice_Body || '').slice(0, 120))}</div></div>`;
    return `
      <div class="merge-side">
        ${visual}
        <div style="flex:1;min-width:0;font-size:12px">
          <div><strong>${escHtml(asset.Asset_ID)}</strong> ${asset.Is_Vault_Std === '1' ? '<span class="chip chip-ok">Vault</span>' : ''}</div>
          <div>${escHtml(asset.Core_Meaning || '(Chua co mo ta)')}</div>
          <div class="kpi-sub">Chu de: ${escHtml(asset.Category)} &middot; ${qCount} cau hoi lien ket</div>
        </div>
      </div>`;
  }

  function openMergeModal() {
    const data = AppShell.state.data;
    const pairs = PerfCache.getNearDupPairsCached(data);
    const vCounts = PerfCache.getSignVariantsCount(data);
    const body = pairs.length ? `
      <div class="kpi-sub" style="margin-bottom:8px">Tim thay <strong>${pairs.length}</strong> cap tai nguyen Bien bao/Thong bao nghi trung (&ge;75%). Chon hanh dong phan xu 1-click:</div>
      ${pairs.slice(0, 15).map((p) => `
        <div class="merge-pair">
          <div style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="chip chip-warn">Giong ${p.sim}% (${escHtml(p.reason)})</span>
            <div class="toolbar" style="margin:0;gap:5px">
              <button type="button" class="btn btn-sm btn-primary" data-act="merge_keep_left" data-a="${escHtml(p.a.Asset_ID)}" data-b="${escHtml(p.b.Asset_ID)}">Gop giu Trai</button>
              <button type="button" class="btn btn-sm btn-ok" data-act="merge_keep_right" data-a="${escHtml(p.a.Asset_ID)}" data-b="${escHtml(p.b.Asset_ID)}">Gop giu Phai (Anh net hon)</button>
              <button type="button" class="btn btn-sm" data-act="merge_keep_both" data-a="${escHtml(p.a.Asset_ID)}" data-b="${escHtml(p.b.Asset_ID)}">Giu ca hai</button>
            </div>
          </div>
          ${renderMiniAsset(p.a, vCounts[p.a.Asset_ID] || 0)}
          ${renderMiniAsset(p.b, vCounts[p.b.Asset_ID] || 0)}
        </div>`).join('')}
    ` : '<div class="chip chip-ok">Kho Bien bao sach 100%! Khong phat hien cap nao nghi trung (&ge;75%).</div>';

    AppShell.openModal('Phan Xu Ca Nghi Trung Bien Bao (Side-by-Side Merge Queue)', body,
      '<button type="button" class="btn" data-act="close_modal">Dong</button>');

    document.querySelectorAll('img[data-merge-img]').forEach((imgEl) => {
      const id = imgEl.getAttribute('data-merge-img');
      if (!id) return;
      ApiSync.resolveImageDataUrl(id).then((u) => { if (u) imgEl.src = u; })
        .catch((err) => ObsLogger.logError('MERGE_IMG', err));
    });
  }

  async function executeMerge(keepId, dropId) {
    const data = AppShell.state.data;
    const ts = nowGmt7();
    const toRelink = data.signQuestions
      .filter((q) => q.Asset_ID === dropId)
      .map((q) => Object.assign({}, q, { Asset_ID: keepId, Updated_At: ts }));
    if (toRelink.length) await ApiSync.upsertAndCache('SIGN_QUESTIONS', toRelink);
    await ApiSync.softDeleteAndCache('SIGN_ASSETS', 'Asset_ID', dropId);
    ObsLogger.logActivity('SIGN_MERGE', `Gop ${dropId} -> ${keepId} (chuyen ${toRelink.length} cau hoi).`);
    await AppShell.refreshFromStore();
    AppShell.toast(`Da gop thanh cong vao ${keepId}!`, 'ok');
    openMergeModal();
  }

  async function markNotDuplicate(idA, idB) {
    const a = AppShell.state.data.signAssets.find((x) => x.Asset_ID === idA);
    if (!a) return;
    const meta = parseMeta(a.Meta_Json);
    const list = Array.isArray(meta.not_dup) ? meta.not_dup : [];
    if (!list.includes(idB)) list.push(idB);
    meta.not_dup = list;
    await ApiSync.upsertAndCache('SIGN_ASSETS', [Object.assign({}, a, { Meta_Json: JSON.stringify(meta), Updated_At: nowGmt7() })]);
    await AppShell.refreshFromStore();
    AppShell.toast('Da ghi nhan giu ca hai.', 'info');
    openMergeModal();
  }

  AppShell.registerHandlers({
    act: {
      sign_merge_open: () => openMergeModal(),
      merge_keep_left: (el) => executeMerge(el.getAttribute('data-a'), el.getAttribute('data-b')),
      merge_keep_right: (el) => executeMerge(el.getAttribute('data-b'), el.getAttribute('data-a')),
      merge_keep_both: (el) => markNotDuplicate(el.getAttribute('data-a'), el.getAttribute('data-b'))
    }
  });

  return { findNearDuplicatePairs, openMergeModal };
})();

window.UiSignMerge = UiSignMerge;
