# HANDOFF CONTINUITY - ENG-EXAM STUDIO v5.5.0 FINAL (COMPLETE EDITION)

## 1. Trạng thái Hoàn thiện 100% (v5.5.0 FINAL)
- **App:** `eng-exam-studio` (`baigiaidenroi-com/eng-exam-2k27`, live tại `eng-exam-2k27.vercel.app`).
- **Phiên bản:** `5.5.0` | **Zero-Setup First:** Dùng 100% không cần GAS hay API Key; 5 tệp `backend/*.gs` giữ nguyên 100%.
- **Giao diện:** 100% Tiếng Việt có dấu chuẩn chỉnh, 100% In Màu chuẩn Phụ lục M QCVN 41:2024, Đáp án đúng IN ĐẬM MÀU ĐỎ (`#DC2626`).

## 2. Toàn bộ Kho Dữ liệu Tải Lười JSON (`data/` — 0 lag, 0 tràn RAM)
- **485 Biển báo Màu QCVN + Công cộng:** `qcvn_p.json` (66), `qcvn_w.json` (84), `qcvn_r.json` (55), `qcvn_i.json` (61), `qcvn_s.json` (19), `qcvn_pub_1..4.json` (200), `qcvn_manifest.json` (40 Cặp Dễ Nhầm), `qcvn_formulas.json` (6 Công thức đầu nhóm).
- **480 Mục Từ điển Oxford Global Success 6–9 (960 câu điền 2–3 từ, 0 trùng lặp xuyên 4 khối):**
  - `dict_g6.json` (120), `dict_g7.json` (120), `dict_g8.json` (120), `dict_g9.json` (120), `dict_manifest.json` (4/4 khối đã mở khóa).
  - Mỗi Unit (48 Unit) chuẩn 10 từ: 3 Mức 1 + 4 Mức 2 + 3 Mức 3 (60 từ HK1 + 60 từ HK2/khối).

## 3. Hệ thống Xuất Kiềng 3 Chân & Bảo mật Chất xám
- **Biển báo (`11e_qcvn_docx.js`, `11e2_qcvn_handbook.js`, `11e3_zalo_exporter.js`):** Đề HS 3 cột A4 Dọc (4–5 biển/cột), Bản GV 3 cột Y Hệt (chú thích kế bên hình + nền xám dưới câu, tùy chọn A4 Ngang), Ảnh Giải Zalo HD 1080px (tách đôi không kèm phương án nhiễu), Sổ Tay Màu & Tờ Tóm Tắt 36 Biển.
- **Từ điển Oxford (`10d_dict_ox_icons.js`, `10e_dict_docx.js`, `10f_dict_zalo.js`, `10g_ui_dict_lib.js`):** Chuẩn mẫu `MARRIED` với 2 mini-icon PNG nhúng (`ox_key.png`, `ox_spk.png`), gạch chân đếm số từ, 3 đầu ra Đề HS / Bản GV Đáp án Đỏ / Ảnh Zalo HD.
- **Lộ Trình Tuần HK2 — 1 Tờ A4 Hai Mặt (`10h_weekly_combo.js`, `10i_ui_weekly_plan.js`):** Mặt 1 = 15 Biển báo FULL 6 nhóm (3 cột) + Mặt 2 = 5 Từ điển Oxford nửa Unit (2 cột) + Gói 4 Ảnh Giải Zalo Tuần HD + Brand-Lock + Watermark + Seat Stamp + Lịch sử in cục bộ.

## 4. Cải tiến UX & Hotfix v5.5.0
- Tinh gọn thanh menu còn 4 tab (`Phát Bài Tuần`, `Kho 485 Biển Báo`, `Kho 480 Từ Điển`, `Hệ Thống`); đặt `weekly` làm trang chủ mặc định 3 bước trực quan có theo dõi `✓ Đã in` từng tuần.
- Gập gọn các tùy chọn in nâng cao bằng `<details class="adv-mini">` để giao diện sạch mắt.
- Vá lỗi xuất PNG biển `P.120` (đổi `&larr;/&rarr;` sang `← →`) + thêm Chốt 2d trong `qa_auditor.py`.

## 5. Hotfix v5.5.0
- Chuyển toàn bộ Phiếu Tuần 2 Mặt (`10h_weekly_combo.js`) & Từ điển 2 cột (`10e_dict_docx.js`) sang kiến trúc **1-Section bảng phẳng** (0 section break lỗi trên LibreOffice Writer), khóa cứng **12 biển FULL 6 nhóm (3 cột × 4 hàng) ở Mặt 1 + 5 từ Oxford + Ô số 6 ở Mặt 2** -> đảm bảo 100% đúng **2 trang A4 (không lố trang 3)** cho cả Bản HS lẫn Bản GV.
- Vá lỗi tràn SVG xem trước trên Web bằng `.wk-sign-svg`.

## 6. Nâng cấp v5.5.0 (36 Tuần Liên Tục 0 Review + Xoắn Ốc 4 Tầng)
- Thay thế `10h_weekly_combo.js` bằng 3 mô-đun sạch: `10h_weekly_engine.js` (phân hoạch 485 biển vào 36 tuần liên tục 13–14 biển/tuần + song ánh riêng từng khối + 4 tầng Xoắn Ốc + 18 tuần/học kỳ không review), `10h2_weekly_docx.js` (1-Section bảng phẳng khít 2 mặt A4 cho cả 4 tầng HS & GV), `10h3_weekly_zalo.js` (4 ảnh Zalo HD đúng tầng).

## 7. Nâng cấp v5.5.0 (AutoFit Kín 2 Mặt A4 + Vá Tràn Chữ 485 Biển)
- Thêm `10h4_weekly_autofit.js` tự co giãn cỡ hình & cỡ chữ tối đa cho Mặt 1 (tới 2.3cm / 9.5pt) & Mặt 2 (1 cột Oxford 10–11.5pt cho tuần 3 từ, 2 cột 9–10.5pt cho tuần 4 từ + giãn dòng kẻ tự chấm) -> kín 88–95% cả 2 mặt A4, 0 trang trắng thừa.
- Áp dụng `fitF()` & hệ số `0.74` cho toàn bộ 485 biển SVG (vá triệt để `P.127d` `80/60`, `P.120`, `W.245b`, `IE.454`, 170+ biển `ISO_*` Nhóm 6).

## 8. Nâng cấp v5.5.0 (Min 10pt HS + Biển Số To Rõ + HD Tư Duy In Ngược 180°)
- Phóng to toàn bộ 35 biển QCVN có số (riêng `P.127d` xếp chéo 80/60 cỡ 27, gạch chéo nằm sau số).
- Đổi Mặt 1 thành `6 MCQ (2x3) + 7–8 Phần B (2x4)` để khóa cứng cỡ chữ HS `>= 10pt` (hình tới `2.22cm`), xóa dòng `.....` thừa ở Phần B Lớp 9 & giãn 2 dòng viết tay rộng rãi.
- Thêm `10h5_dict_guide_png.js`: tự sinh Hướng Dẫn Tư Duy Suy Luận (0 lộ đáp án trên 960 câu) và kết xuất PNG 300 DPI xoay ngược 180° ở cỡ chữ lớn `10–10.5pt` vào section riêng đáy Mặt 2.

## 9. Nâng cấp v5.5.0 (Bản GV Thoáng Đẹp Không Ép 2 Trang + Đủ 180° + Zalo Tư Duy 4 Bước & ④ Dịch)
- Thêm `data/gloss_vi.json` (371 cụm + 1.402 từ), `frontend/js/10c2_pedagogy_engine.js` (phân tích công thức Biển báo & 4 bước Từ điển), `frontend/js/10h2b_weekly_teacher_docx.js` (Bản GV thoáng đẹp 2 cột Biển báo + 1 cột Từ điển + 4 bước phân tích + Bảng chấm nhanh + đủ khung 180°, `line >= 254` toàn bộ, 0 dính chữ).
- Đổi nhãn `④ Ngắt cụm & Dịch` -> `④ Dịch:` (`10f_dict_zalo.js`, `10h3_weekly_zalo.js`, `11e3_zalo_exporter.js`).
- Nâng giãn dòng thoáng ở `11e_qcvn_docx.js` & `10e_dict_docx.js` cho bản GV lẻ.

## 10. Nâng cấp v5.5.0 (Word-Form Chi Tiết + Dịch Cụm Bị Loại + Biển Báo Loại Đích Danh A/B/C/D & Đồng Nghĩa =)
- Nâng cấp `data/gloss_vi.json` lên 1.410 cụm từ (tự rút 891 nghĩa cụm đã duyệt + vá toàn bộ lỗi dịch máy `on the coach`, `has quickly become`, `after six hours`).
- Viết lại `10c2_pedagogy_engine.js`: nhận diện chính xác công thức Word-Form/Ngữ pháp (không báo nhầm V2/ed cho Cụm Danh từ), phân biệt đúng KHÁC TỪ LOẠI vs CÙNG TỪ LOẠI SAI NGỮ CẢNH kèm dịch nghĩa từng cụm bị loại.
- Thêm `10c3_sign_pedagogy.js`: loại bỏ câu chung chung, trích cụm sai đích danh + nghĩa + lý do cho từng câu sai A/B/C/D, chuẩn hóa dấu bằng `=` cho toàn bộ Đồng nghĩa.

## 11. Nâng cấp v5.5.0 (Giải Thích Tận Gốc Số Ít/Không Chia Thì + ⇒ CHỌN! + Loại Trực Tiếp A/B/C/D + BaiGiaiDenRoi.com)
- `10c2_pedagogy_engine.js`: giải thích nhanh vì sao số ít/nhiều/không đếm được & vì sao không chia thì; thêm `extractSmartAnchor()` ưu tiên manh mối ngữ nghĩa thật; chốt ③ bằng `⇒ CHỌN!`.
- `10c3_sign_pedagogy.js` & `10h3_weekly_zalo.js`: bỏ sạch `Bẫy sai hay gặp` & `nói`, in thẳng `❌ A/B/C/D` đúng thứ tự đề với lý do sai cụ thể.
- `10h_weekly_engine.js`: sửa `extractPrimaryPhrase` ưu tiên cụm `syn` 2–4 từ hoàn chỉnh khi `en` > 4 từ.
- Toàn bộ 3 bộ xuất Zalo (`11e3`, `10f`, `10h3`): xóa sạch `chống lộ đề`, Header = `Tiếng Anh Thầy Tiến`, Footer = `BaiGiaiDenRoi.com`.
