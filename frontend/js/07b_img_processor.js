/**
 * 07b_img_processor.js - Canvas Auto-Crop by Normalized BBox [ymin,xmin,ymax,xmax],
 * Print-Ready B&W Enhancer (removes yellow/gray scan noise) & Interactive 2-Second Quick Re-Crop Modal
 */

const ImgProcessor = (function () {
  function loadImgEl(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Khong tai duoc du lieu anh de xu ly Canvas.'));
      img.src = dataUrl;
    });
  }

  function applyBwPrintFilter(ctx, w, h) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const px = imgData.data;
    for (let i = 0; i < px.length; i += 4) {
      let g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      g = (g - 128) * 1.42 + 128;
      if (g > 224) g = 255;
      if (g < 28) g = 0;
      const v = Math.max(0, Math.min(255, g));
      px[i] = px[i + 1] = px[i + 2] = v;
      px[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  async function cropAndEnhanceBbox(sourceDataUrl, bboxNorm, padRatio) {
    const img = await loadImgEl(sourceDataUrl);
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;

    let ymin = 0, xmin = 0, ymax = 1000, xmax = 1000;
    if (Array.isArray(bboxNorm) && bboxNorm.length === 4) {
      ymin = Math.max(0, Math.min(1000, Number(bboxNorm[0]) || 0));
      xmin = Math.max(0, Math.min(1000, Number(bboxNorm[1]) || 0));
      ymax = Math.max(0, Math.min(1000, Number(bboxNorm[2]) || 1000));
      xmax = Math.max(0, Math.min(1000, Number(bboxNorm[3]) || 1000));
    }
    if (ymax <= ymin + 15 || xmax <= xmin + 15) {
      ymin = 0; xmin = 0; ymax = 1000; xmax = 1000;
    }

    const pad = Number(padRatio || 0.015);
    const sx = Math.max(0, Math.floor((xmin / 1000 - pad) * iw));
    const sy = Math.max(0, Math.floor((ymin / 1000 - pad) * ih));
    const ex = Math.min(iw, Math.ceil((xmax / 1000 + pad) * iw));
    const ey = Math.min(ih, Math.ceil((ymax / 1000 + pad) * ih));
    const sw = Math.max(24, ex - sx);
    const sh = Math.max(24, ey - sy);

    const maxOutW = 380;
    const scale = Math.min(1, maxOutW / sw);
    const outW = Math.max(32, Math.round(sw * scale));
    const outH = Math.max(32, Math.round(sh * scale));

    const cv = document.createElement('canvas');
    cv.width = outW;
    cv.height = outH;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    applyBwPrintFilter(ctx, outW, outH);

    const pHash = computeImagePHashFromCanvas(cv);
    const dataUrl = cv.toDataURL('image/png');
    cv.width = 0;
    cv.height = 0;
    return { dataUrl, pHash, width: outW, height: outH };
  }

  async function enhanceDataUrlToBw(sourceDataUrl) {
    return cropAndEnhanceBbox(sourceDataUrl, [0, 0, 1000, 1000], 0);
  }

  let recropCtx = null;

  async function openQuickRecropModal(assetId) {
    const asset = AppShell.state.data.signAssets.find((a) => a.Asset_ID === assetId);
    if (!asset) { AppShell.toast('Khong tim thay tai nguyen bien bao.', 'warn'); return; }
    let meta = {};
    try { meta = JSON.parse(asset.Meta_Json || '{}'); } catch (e) { meta = {}; }
    if (!meta.raw_page_id) {
      AppShell.toast('Cau nay khong co anh trang goc trong bo dem (chi ho tro anh boc tu Giai doan 2).', 'warn');
      return;
    }
    const rawRec = await IDBStore.getByKey('RAW_PAGES', meta.raw_page_id);
    if (!rawRec || !rawRec.data_url) {
      AppShell.toast('Anh trang goc da het han bo dem tam. Hay tai anh moi trong muc Sua.', 'warn');
      return;
    }

    const body = `
      <div class="kpi-sub" style="margin-bottom:8px">Keo chuot (hoac ngon tay) tren anh trang de de khoanh dung hinh bien bao -> bam Ap dung (2 giay).</div>
      <div class="recrop-stage" id="recrop-stage"><canvas id="recrop-canvas"></canvas></div>
      <div class="recrop-preview-row">
        <div class="sign-thumb" id="recrop-live-thumb"><span class="kpi-sub">Xem truoc</span></div>
        <div id="recrop-live-info" class="kpi-sub">Chua keo vung cat moi.</div>
      </div>`;
    const foot = `
      <button type="button" class="btn" data-act="close_modal">Huy</button>
      <button type="button" class="btn btn-primary" data-act="recrop_apply">Ap dung anh cat moi</button>`;
    AppShell.openModal('Quick Re-Crop 2 Giay - ' + asset.Asset_ID, body, foot);

    const img = await loadImgEl(rawRec.data_url);
    const cv = document.getElementById('recrop-canvas');
    if (!cv) return;
    const dispW = Math.min(620, img.naturalWidth || img.width);
    const ratio = dispW / (img.naturalWidth || img.width);
    const dispH = Math.round((img.naturalHeight || img.height) * ratio);
    cv.width = dispW;
    cv.height = dispH;

    const initBox = Array.isArray(meta.bbox) && meta.bbox.length === 4 ? meta.bbox : [100, 100, 450, 450];
    recropCtx = {
      asset, meta, rawDataUrl: rawRec.data_url, img, cv, dispW, dispH,
      dragging: false, startX: 0, startY: 0,
      rect: {
        x: (initBox[1] / 1000) * dispW, y: (initBox[0] / 1000) * dispH,
        w: ((initBox[3] - initBox[1]) / 1000) * dispW, h: ((initBox[2] - initBox[0]) / 1000) * dispH
      },
      latestCrop: null
    };

    const drawOverlay = () => {
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, dispW, dispH);
      ctx.drawImage(img, 0, 0, dispW, dispH);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.fillRect(0, 0, dispW, dispH);
      const r = recropCtx.rect;
      if (r.w > 4 && r.h > 4) {
        ctx.drawImage(img, (r.x / dispW) * img.width, (r.y / dispH) * img.height,
          (r.w / dispW) * img.width, (r.h / dispH) * img.height, r.x, r.y, r.w, r.h);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
    };

    const refreshPreview = async () => {
      const r = recropCtx.rect;
      if (r.w < 10 || r.h < 10) return;
      const bbox = [
        Math.round((r.y / dispH) * 1000),
        Math.round((r.x / dispW) * 1000),
        Math.round(((r.y + r.h) / dispH) * 1000),
        Math.round(((r.x + r.w) / dispW) * 1000)
      ];
      recropCtx.bbox = bbox;
      const res = await cropAndEnhanceBbox(rawRec.data_url, bbox, 0);
      recropCtx.latestCrop = res;
      const thumb = document.getElementById('recrop-live-thumb');
      const info = document.getElementById('recrop-live-info');
      if (thumb) thumb.innerHTML = `<img src="${res.dataUrl}" alt="Recrop" />`;
      if (info) info.textContent = `Da loc den-trang: ${res.width}x${res.height}px | pHash: ${res.pHash}`;
    };

    const getPos = (ev) => {
      const box = cv.getBoundingClientRect();
      const pt = ev.touches ? ev.touches[0] : ev;
      return {
        x: Math.max(0, Math.min(dispW, (pt.clientX - box.left) * (dispW / box.width))),
        y: Math.max(0, Math.min(dispH, (pt.clientY - box.top) * (dispH / box.height)))
      };
    };

    const onDown = (ev) => {
      ev.preventDefault();
      const p = getPos(ev);
      recropCtx.dragging = true;
      recropCtx.startX = p.x;
      recropCtx.startY = p.y;
      recropCtx.rect = { x: p.x, y: p.y, w: 0, h: 0 };
      drawOverlay();
    };
    const onMove = (ev) => {
      if (!recropCtx || !recropCtx.dragging) return;
      ev.preventDefault();
      const p = getPos(ev);
      recropCtx.rect = {
        x: Math.min(recropCtx.startX, p.x), y: Math.min(recropCtx.startY, p.y),
        w: Math.abs(p.x - recropCtx.startX), h: Math.abs(p.y - recropCtx.startY)
      };
      drawOverlay();
    };
    const onUp = () => {
      if (!recropCtx || !recropCtx.dragging) return;
      recropCtx.dragging = false;
      refreshPreview().catch((err) => ObsLogger.logError('RECROP_PREV', err));
    };

    cv.addEventListener('mousedown', onDown);
    cv.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp, { once: false });
    cv.addEventListener('touchstart', onDown, { passive: false });
    cv.addEventListener('touchmove', onMove, { passive: false });
    cv.addEventListener('touchend', onUp);

    drawOverlay();
    await refreshPreview();
  }

  async function applyRecrop() {
    if (!recropCtx || !recropCtx.latestCrop) {
      AppShell.toast('Hay keo chon vung hinh bien bao truoc khi ap dung.', 'warn');
      return;
    }
    const { asset, meta, latestCrop, bbox } = recropCtx;
    AppShell.toast('Dang luu anh bien bao cat lai...', 'info');
    const newDriveId = await ApiSync.uploadSignImage(latestCrop.dataUrl, asset.Asset_ID + '_rc.png');
    const nextMeta = Object.assign({}, meta, { bbox: bbox });
    const updated = Object.assign({}, asset, {
      Drive_Image_ID: newDriveId,
      Image_PHash: latestCrop.pHash,
      Updated_At: nowGmt7(),
      Meta_Json: JSON.stringify(nextMeta)
    });
    await ApiSync.upsertAndCache('SIGN_ASSETS', [updated]);
    recropCtx = null;
    AppShell.closeModal();
    await AppShell.refreshFromStore();
    AppShell.toast('Da cap nhat anh cat lai sac net!', 'ok');
  }

  function registerHandlers() {
    AppShell.registerHandlers({
      act: {
        sign_quick_recrop: (el) => openQuickRecropModal(el.getAttribute('data-asset')),
        recrop_apply: () => applyRecrop()
      }
    });
  }

  return { cropAndEnhanceBbox, enhanceDataUrlToBw, openQuickRecropModal, registerHandlers };
})();

window.ImgProcessor = ImgProcessor;
