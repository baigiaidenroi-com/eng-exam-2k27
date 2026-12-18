# HANDOFF CONTINUITY - ENG-EXAM STUDIO v1.4.1 (FINAL - FULL 5 PHASES COMPLETE)

## 1. Tong quan Du an & Ha tang
- **Ten ma:** `eng-exam-studio` | **Phien ban hien tai:** `1.4.1` (Hoan tat 100% 5 Giai doan).
- **Tang ha tang:** **Tier B (0 Dong Ben Vung)**: PWA Client + Vercel + IndexedDB v2 SWR + `/api/deploy.js` (PIN-protected) + Google Apps Script (5 tep `backend/00..04*.gs`, 7 bang `COL_MAP` + `Meta_Json`) + Google Drive Vault.
- **Quy tac bat bien:** Moi tep nguon cot loi `<= 420` dong; GMT+7 `dd/MM/yyyy HH:mm`; 100% Event Delegation (`data-act`/`data-in`/`data-chg`); 0 native `alert/confirm/prompt`; 0 silent `catch`; PASS 100% 6 chot `scripts/qa_auditor.py`.

## 2. Tong hop Toan bo 5 Giai doan da Hoan thanh
1. **Giai doan 1 (v1.0.0) — Khung nen Bat tu & MVP 2 Phan khu Song song:**
   - Backend GAS 7 bang bat bien (`SIGN_ASSETS`, `SIGN_QUESTIONS`, `DICT_ENTRIES`, `DICT_QUESTIONS`, `VOCAB_SYLLABUS`, `SOURCE_HUB`, `SERVER_LOGS`), Delta Sync + Soft Delete, Drive Media Vault (Base64 cache 0 CORS), RSS Radar Cron Lease Lock, Piggyback 45 Server Logs.
   - PC 1-Click Deploy (`1_CLICK_DAY_LEN_GITHUB.bat` + `deploy_github.ps1`) & Mobile 1-Click Update tu `.ZIP` qua `/api/deploy.js` (`DecompressionStream('deflate-raw')` thuan JS).
   - AI Key Hub xoay vong nhieu Gemini Key + tu do model song; Observability 0 diem mu (`🔔` Hoat dong + `🐞` Loi + Copy Bug Report Full).
2. **Giai doan 2 (v1.1.0) — Nhap Lieu Hang Loat, AI Smart Slicer & Checkpoint:**
   - `07b_img_processor.js`, `07c_file_parsers.js`, `07d_ingest_saver.js`, `07e_batch_engine.js`, `11b_ui_ingest.js`.
   - Bulk Drop-Zone (PDF/DOCX/PNG/JPG/WEBP/ZIP), loc trang PDF theo tu khoa tiet kiem >80% quota AI, render 1 trang/luot 160 DPI giai phong RAM ngay, doc anh goc trong lõi `.docx`, AI Vision Smart Slicer + tu giai xac minh dap an (`CONFLICT`), Quick Re-Crop 2s (`C`), Hang doi Checkpoint ben vung + Auto-Resume + Khu Cach Ly Loi, Web Clipper Bookmarklet & Google Dorks 1-Click.
3. **Giai doan 3 (v1.2.0) — Khung Global Success 6-9, Master Vault & Merge Queue:**
   - `07f_syllabus_data.js` (240 tu khung 48 Unit), `10c_ui_dict_coverage.js` (Ban do Phu song 4x12 Unit + Tu sinh bu + auto-retry 1 luot), Bo loc phan cap 3 truc (`07_dict_validator.js`), `09c_sign_vault.js` (Master Sign Vault 24 Icon Vector SVG->PNG + Sinh bien the Muc 1/2/3), `09d_ui_sign_merge.js` (Phan xu Ca Nghi Trung >=75%).
4. **Giai doan 4 (v1.3.0) — Xuat File Nhi Phan `.DOCX` 2 Cot OpenXML:**
   - `11a_exam_shuffler.js` (3 Preset san + Preset rieng, Tron 1-4 Ma de co khoa shuffle cho "All are correct"), `11c_docx_xml_parts.js` + `11d_docx_builder.js` (OpenXML thuan JS 0 thu vien ngoai, 0 bang long bang, 0 textbox noi, `w:cantSplit`, A4 le 1.27cm, 2 cot co duong ke giua / 1 cot, anh 3.2cm sac net, 3-in-1 De HS + Bang Dap An + Ban GV, khoa lich su da in).
5. **Giai doan 5 (v1.4.1) — Health Check, Restore `.ZIP` & Scale-Up 10K+:**
   - `08b_perf_cache.js`: Memoization Cache (`assetMap`, `entryMap`, `signSearchIndex`, `dictSearchIndex`, `dictValMap`, `nearDupPairs`) tu dong invalidate theo `dataRev`, giu Focus/Caret khi go tim kiem + Debounce 180ms + LSH Bucketing O(N) trong `09d_ui_sign_merge.js` cho >400 tai nguyen.
   - `12b_health_backup.js`: Bang Kiem Tra Suc Khoe Kho De (thieu anh, trung phuong an A-D, lech dap an `CONFLICT`, dap an dung qua dai, thieu `Key_Trap`, ty le phan bo A/B/C/D, Tu dien rot 4 lop, vuot cap 3 truc, phu song 48 Unit) kem nut nhay 1-click sua ngay; Sao luu `.ZIP` kem anh offline & Khoi phuc (Merge / Replace + dong bo chia lo 50 dong/luot len GAS).

## 3. Huong mo rong tuong lai (neu nguoi dung can sau khi van hanh thuc te)
- Bo sung them icon vao `SignVault.ICONS` hoac tu vung bo sung vao `VOCAB_SYLLABUS`.
- Xuat de dang PDF Vector truc tiep hoac tich hop thong ke ket qua cham bai lop hoc.

## 4. Hotfix v1.4.1
- Sua triet de loi TDZ load-order tai `07b_img_processor.js` (defer `ImgProcessor.registerHandlers()` sang `13_app_boot.js`), them Failsafe Boot Guard vao `index.html` va Gate 2b vao `qa_auditor.py`.
