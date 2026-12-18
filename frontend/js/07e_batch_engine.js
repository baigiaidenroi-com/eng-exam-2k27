/**
 * 07e_batch_engine.js - Durable Checkpoint Queue, Throttled AI Loop, Auto-Resume & Error Quarantine
 * Survives 429 quota limits, network drop, or browser restart with 100% per-item checkpointing in IDB.
 */

const BatchEngine = (function () {
  const rt = {
    running: false, paused: false, stopped: false,
    activeJobId: null, phase: 'IDLE',
    done: 0, total: 0, totalBytes: 0,
    startedMs: 0, lastItemNote: '', onProgress: null
  };

  function emitProgress() {
    if (typeof rt.onProgress === 'function') rt.onProgress(getQueueStatus());
  }

  function getQueueStatus() {
    const pct = rt.total > 0 ? Math.min(100, Math.round((rt.done / rt.total) * 100)) : 0;
    let etaSec = 0;
    if (rt.running && rt.done > 0 && rt.total > rt.done) {
      const elapsedSec = (Date.now() - rt.startedMs) / 1000;
      etaSec = (elapsedSec / rt.done) * (rt.total - rt.done);
    }
    return {
      running: rt.running, paused: rt.paused, activeJobId: rt.activeJobId,
      phase: rt.phase, done: rt.done, total: rt.total, pct: pct,
      totalBytes: rt.totalBytes, etaSec: etaSec, lastItemNote: rt.lastItemNote
    };
  }

  function sleepInterruptible(ms) {
    return new Promise((resolve) => {
      const step = 250;
      let left = ms;
      const t = () => {
        if (rt.stopped || left <= 0) { resolve(); return; }
        left -= step;
        setTimeout(t, Math.min(step, left));
      };
      setTimeout(t, Math.min(step, left));
    });
  }

  async function checkPendingResume() {
    const jobs = await IDBStore.getAll('BATCH_JOBS');
    const pending = jobs.filter((j) => j.status === 'RUNNING' || j.status === 'PAUSED');
    if (!pending.length) return null;
    pending.sort((a, b) => (b.created_ms || 0) - (a.created_ms || 0));
    const job = pending[0];
    const items = (await IDBStore.getAll('BATCH_ITEMS')).filter((x) => x.job_id === job.job_id);
    const left = items.filter((x) => x.status === 'PENDING').length;
    if (left === 0) {
      job.status = 'DONE';
      await IDBStore.putMany('BATCH_JOBS', [job]);
      return null;
    }
    return { job, remaining: left, total: items.length };
  }

  async function enqueueDroppedFiles(fileList, opts) {
    if (rt.running) {
      AppShell.toast('Dang co 1 lo dang chay. Hay doi hoac bam Dung truoc khi nap lo moi.', 'warn');
      return null;
    }
    const options = opts || {};
    const cfg = loadLocalCfg();
    const skipDup = options.skipDup !== undefined ? options.skipDup : Boolean(cfg.skipDupFileHash);

    rt.phase = 'SCAN_FILES';
    rt.lastItemNote = 'Dang giai nen & tinh van tay SHA-256 tep...';
    emitProgress();

    const expanded = await FileParsers.expandDroppedFiles(fileList);
    if (!expanded.length) {
      rt.phase = 'IDLE';
      emitProgress();
      AppShell.toast('Khong tim thay tep PDF, DOCX, Anh hoac ZIP hop le.', 'warn');
      return null;
    }

    const existingHashes = new Set((AppShell.state.data.sourceHub || []).map((s) => s.Source_Hash));
    const jobId = uid('JOB');
    const batchItems = [];
    let skippedDupCount = 0;
    let totalBytes = 0;

    for (let i = 0; i < expanded.length; i++) {
      const f = expanded[i];
      if (skipDup && existingHashes.has(f.hash)) {
        skippedDupCount++;
        ObsLogger.logActivity('DEDUP_FILE', 'Bo qua tep trung van tay: ' + f.name);
        continue;
      }
      totalBytes += f.size;

      if (f.ext === 'pdf') {
        rt.lastItemNote = 'Loc trang PDF tiet kiem quota: ' + f.name;
        emitProgress();
        const pdfInfo = await FileParsers.inspectPdfDocument(f.bytes);
        if (!pdfInfo.pagesToProcess.length) {
          ObsLogger.logActivity('PDF_FILTER', `${f.name}: 0/${pdfInfo.totalPages} trang khop tu khoa -> bo qua (tiet kiem 100% quota).`);
          await IngestSaver.recordSourceHub(f.hash, f.name, 'SKIPPED', 0, { totalPages: pdfInfo.totalPages });
          if (pdfInfo.doc.destroy) await pdfInfo.doc.destroy();
          continue;
        }
        ObsLogger.logActivity('PDF_FILTER', `${f.name}: Chon ${pdfInfo.pagesToProcess.length}/${pdfInfo.totalPages} trang (${pdfInfo.isScanned ? 'Scan' : 'Text'}).`);
        for (let p = 0; p < pdfInfo.pagesToProcess.length; p++) {
          const pg = pdfInfo.pagesToProcess[p];
          const jpegUrl = await FileParsers.renderPdfPageToJpeg(pdfInfo.doc, pg.pageNum, 1320);
          const rawPageId = uid('PG');
          await IDBStore.putMany('RAW_PAGES', [{
            page_id: rawPageId, data_url: jpegUrl, source: f.name, page: pg.pageNum, created_ms: Date.now()
          }]);
          batchItems.push({
            item_id: uid('BI'), job_id: jobId, kind: 'PAGE_IMAGE', status: 'PENDING',
            label: `${f.name} (Trang ${pg.pageNum}/${pdfInfo.totalPages})`,
            source_name: f.name, source_hash: f.hash, raw_page_id: rawPageId,
            text_context: pg.text.slice(0, 6000), bytes_est: Math.round(f.size / Math.max(1, pdfInfo.pagesToProcess.length))
          });
        }
        if (pdfInfo.doc.destroy) await pdfInfo.doc.destroy();
      } else if (f.ext === 'docx') {
        rt.lastItemNote = 'Trich anh goc & van ban DOCX: ' + f.name;
        emitProgress();
        const docx = await FileParsers.parseDocxBytes(f.bytes);
        batchItems.push({
          item_id: uid('BI'), job_id: jobId, kind: 'DOCX_PACK', status: 'PENDING',
          label: `${f.name} (${docx.images.length} anh goc)`,
          source_name: f.name, source_hash: f.hash, raw_page_id: '',
          text_context: docx.text, docx_images: docx.images, bytes_est: f.size
        });
      } else {
        const dataUrl = FileParsers.bytesToImageDataUrl(f.bytes, f.ext);
        const rawPageId = uid('PG');
        await IDBStore.putMany('RAW_PAGES', [{
          page_id: rawPageId, data_url: dataUrl, source: f.name, page: 1, created_ms: Date.now()
        }]);
        batchItems.push({
          item_id: uid('BI'), job_id: jobId, kind: 'PAGE_IMAGE', status: 'PENDING',
          label: f.name, source_name: f.name, source_hash: f.hash,
          raw_page_id: rawPageId, text_context: '', bytes_est: f.size
        });
      }
    }

    if (!batchItems.length) {
      rt.phase = 'IDLE';
      emitProgress();
      AppShell.toast(skippedDupCount > 0 ? `Da bo qua ${skippedDupCount} tep trung cu.` : 'Khong co trang nao chua Bien bao hoac Tu dien.', 'warn');
      return null;
    }

    await IDBStore.putMany('BATCH_JOBS', [{
      job_id: jobId, status: 'RUNNING', created_at: nowGmt7(), created_ms: Date.now(),
      total_items: batchItems.length, done_items: 0, total_bytes: totalBytes,
      extracted_signs: 0, extracted_dicts: 0
    }]);
    await IDBStore.putMany('BATCH_ITEMS', batchItems);
    await IDBStore.pruneRawPages(40);
    ObsLogger.logActivity('BATCH_START', `Bat dau lo ${jobId}: ${batchItems.length} muc (bo qua trung ${skippedDupCount} tep).`);
    runJobLoop(jobId);
    return jobId;
  }

  async function enqueueQuickText(rawText, sourceLabel) {
    if (rt.running) { AppShell.toast('Dang co lo dang chay, vui long doi.', 'warn'); return; }
    const txt = String(rawText || '').trim();
    if (txt.length < 20) { AppShell.toast('Noi dung dan qua ngan (<20 ky tu).', 'warn'); return; }
    const hash = await sha256Hex(txt);
    const jobId = uid('JOB');
    const item = {
      item_id: uid('BI'), job_id: jobId, kind: 'CLIP_TEXT', status: 'PENDING',
      label: sourceLabel || 'Web Clipper / Dan nhanh', source_name: sourceLabel || 'WEB_CLIP',
      source_hash: hash, raw_page_id: '', text_context: txt.slice(0, 12000), bytes_est: txt.length
    };
    await IDBStore.putMany('BATCH_JOBS', [{
      job_id: jobId, status: 'RUNNING', created_at: nowGmt7(), created_ms: Date.now(),
      total_items: 1, done_items: 0, total_bytes: txt.length, extracted_signs: 0, extracted_dicts: 0
    }]);
    await IDBStore.putMany('BATCH_ITEMS', [item]);
    runJobLoop(jobId);
  }

  async function runJobLoop(jobId) {
    if (rt.running) return;
    const job = await IDBStore.getByKey('BATCH_JOBS', jobId);
    if (!job) return;
    const allItems = (await IDBStore.getAll('BATCH_ITEMS')).filter((x) => x.job_id === jobId);
    const cfg = loadLocalCfg();
    const delayMs = Math.max(2500, Math.round((Number(cfg.batchDelaySec) || 4.5) * 1000));

    rt.running = true;
    rt.paused = false;
    rt.stopped = false;
    rt.activeJobId = jobId;
    rt.total = allItems.length;
    rt.done = allItems.filter((x) => x.status === 'DONE' || x.status === 'FAILED').length;
    rt.totalBytes = job.total_bytes || 0;
    rt.startedMs = Date.now();
    rt.phase = 'AI_EXTRACT';
    emitProgress();

    const perHashCount = {};
    for (let i = 0; i < allItems.length; i++) {
      const it = allItems[i];
      if (it.status !== 'PENDING') continue;
      while (rt.paused && !rt.stopped) {
        rt.phase = 'PAUSED';
        job.status = 'PAUSED';
        await IDBStore.putMany('BATCH_JOBS', [job]);
        emitProgress();
        await sleepInterruptible(400);
      }
      if (rt.stopped) break;

      rt.phase = 'AI_EXTRACT';
      rt.lastItemNote = `Dang boc tach AI: ${it.label}`;
      emitProgress();

      try {
        const res = await IngestSaver.processAndSaveItem(it);
        it.status = 'DONE';
        it.updated_at = nowGmt7();
        await IDBStore.putMany('BATCH_ITEMS', [it]);

        job.done_items = (job.done_items || 0) + 1;
        job.extracted_signs = (job.extracted_signs || 0) + res.signs;
        job.extracted_dicts = (job.extracted_dicts || 0) + res.dicts;
        await IDBStore.putMany('BATCH_JOBS', [job]);

        perHashCount[it.source_hash] = (perHashCount[it.source_hash] || 0) + res.signs + res.dicts;
        rt.done++;
        rt.lastItemNote = `Xong ${it.label}: +${res.signs} Bien bao, +${res.dicts} Tu dien`;
        emitProgress();
      } catch (err) {
        ObsLogger.logError('BATCH_ITEM', err, { item: it.label });
        it.status = 'FAILED';
        it.error_msg = scrubSecrets(err.message || String(err));
        await IDBStore.putMany('BATCH_ITEMS', [it]);
        await IDBStore.putMany('QUARANTINE', [{
          q_id: it.item_id, job_id: jobId, label: it.label,
          error: it.error_msg, time: nowGmt7(), item_snapshot: it
        }]);
        rt.done++;
        rt.lastItemNote = `Cach ly loi: ${it.label}`;
        emitProgress();
      }

      const hasMorePending = allItems.slice(i + 1).some((x) => x.status === 'PENDING');
      if (hasMorePending && !rt.stopped) {
        rt.phase = 'COOLDOWN';
        emitProgress();
        await sleepInterruptible(delayMs);
      }
    }

    const hashes = Object.keys(perHashCount);
    for (let h = 0; h < hashes.length; h++) {
      const found = allItems.find((x) => x.source_hash === hashes[h]);
      await IngestSaver.recordSourceHub(hashes[h], found ? found.source_name : 'BATCH', 'PROCESSED', perHashCount[hashes[h]], { jobId });
    }

    job.status = rt.stopped ? 'STOPPED' : (rt.paused ? 'PAUSED' : 'DONE');
    await IDBStore.putMany('BATCH_JOBS', [job]);
    rt.running = false;
    rt.phase = job.status;
    emitProgress();
    await AppShell.refreshFromStore();
    AppShell.toast(`Lo ${jobId} ${job.status}: +${job.extracted_signs} Bien bao, +${job.extracted_dicts} Tu dien.`, 'ok');
  }

  async function retryQuarantineAll() {
    if (rt.running) { AppShell.toast('Dang co lo dang chay.', 'warn'); return; }
    const qList = await IDBStore.getAll('QUARANTINE');
    if (!qList.length) { AppShell.toast('Khu cach ly dang trong.', 'info'); return; }
    const jobId = uid('JOB');
    const items = [];
    for (let i = 0; i < qList.length; i++) {
      const snap = Object.assign({}, qList[i].item_snapshot, { job_id: jobId, status: 'PENDING', error_msg: '' });
      items.push(snap);
      await IDBStore.deleteByKey('QUARANTINE', qList[i].q_id);
    }
    await IDBStore.putMany('BATCH_JOBS', [{
      job_id: jobId, status: 'RUNNING', created_at: nowGmt7(), created_ms: Date.now(),
      total_items: items.length, done_items: 0, total_bytes: 0, extracted_signs: 0, extracted_dicts: 0
    }]);
    await IDBStore.putMany('BATCH_ITEMS', items);
    runJobLoop(jobId);
  }

  async function clearQuarantine() {
    await IDBStore.clearStore('QUARANTINE');
    ObsLogger.logActivity('QUARANTINE_CLEAR', 'Da xoa sach khu cach ly loi.');
  }

  async function discardPendingJob(jobId) {
    const job = await IDBStore.getByKey('BATCH_JOBS', jobId);
    if (job) {
      job.status = 'STOPPED';
      await IDBStore.putMany('BATCH_JOBS', [job]);
    }
  }

  return {
    getQueueStatus,
    setOnProgress: (fn) => { rt.onProgress = fn; },
    checkPendingResume,
    enqueueDroppedFiles,
    enqueueQuickText,
    resumeJob: (jobId) => { rt.paused = false; if (!rt.running) runJobLoop(jobId); else emitProgress(); },
    pause: () => { rt.paused = true; emitProgress(); },
    stop: () => { rt.stopped = true; rt.paused = false; emitProgress(); },
    retryQuarantineAll,
    clearQuarantine,
    discardPendingJob
  };
})();

window.BatchEngine = BatchEngine;
