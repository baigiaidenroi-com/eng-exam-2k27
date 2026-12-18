# HANDOFF CONTINUITY - ENG-EXAM STUDIO v3.3.0 FINAL (FULL 428 SIGNS + ANTI-LEAK + FULL EXAM SUITE)

## 1. Trang thai Hien tai (HOAN TAT 100% TOAN BO LO TRINH v1.x -> v3.3.0 FINAL)
- **App:** `eng-exam-studio` (`baigiaidenroi-com/eng-exam-2k27`, live tai `eng-exam-2k27.vercel.app`).
- **Phien ban:** `3.3.0` | **Zero-Setup First:** Dung ngay 100% Thu vien 428 bien bao, Xuat .DOCX Pro, Lich su in cuc bo & Seat Stamp khong can cai GAS hay API Key.
- **Backend GAS:** 5 tep `backend/00..04*.gs` giu nguyen 100% (chi can neu muon dong bo Kho rieng/PDF AI).

## 2. Kien truc Kho 428 Bien Bao (Tai luoi 11 tep JSON trong `data/`, 0 lag / 0 tran RAM)
- `data/qcvn_manifest.json` (6 nhom + 36 Cap de nham) & `data/qcvn_formulas.json` (Bang Tong + 6 Cong thuc dau nhom).
- 228 FULL QCVN 41:2024: `qcvn_p.json` (60), `qcvn_w.json` (68), `qcvn_r.json` (42), `qcvn_i.json` (44), `qcvn_s.json` (14).
- 200 FULL PUB (10 tieu nhom x 20 bien): `qcvn_pub_1.json` (001-050), `qcvn_pub_2.json` (051-100), `qcvn_pub_3.json` (101-150), `qcvn_pub_4.json` (151-200).
- Dong co Vector SVG + ISO/OSHA (`09e_qcvn_glyphs.js`, `09e_qcvn_glyphs_w.js`, `09e_qcvn_glyphs_isp.js`, `09e_qcvn_glyphs_ext.js`, `09e_pub_renderer.js`, `09f_qcvn_svg.js`).
- Dong co Xuat `.DOCX` Pro & Chong Photo (`11c_docx_xml_parts.js`, `11e_qcvn_docx.js`, `11e2_qcvn_handbook.js`, `09i_qcvn_history.js`):
  * De Trac Nghiem (2 cot, 2x2 dap an ngan, 1-4 ma de, 3 che do Dap an gom ca anh 180°, Dinh danh HS-01..HS-40).
  * So Tay Sieu Toc (10-12 bien/mat, ☐☐☐, Khuyet tu khoa chong photo) & Cheat Sheet 36 Bien (1 to A4 2 mat).
  * Brand-Lock tu do + Watermark VML cheo `#E2E8F0` trong `word/header1.xml` + Lich su in cuc bo theo lop (`ees_qcvn_print_hist_v1`, sao luu trong Backup `.ZIP`).

## 3. Cac phan khu song song van hoat dong 100%
- Kho Suu tam & De cua toi (Tab 1 che do 2), Kho Tu dien 2-3 tu TP.HCM (Tab 2 - 240 tu Global Success 6-9), Nhap & Radar PDF/DOCX/AI (Tab 3), Xuat In 2 Cot Kho rieng (Tab 4), He Thong / Mobile 1-Click ZIP / Health Check / Backup-Restore (Tab 5).
