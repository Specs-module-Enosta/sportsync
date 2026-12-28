# Chọn loại đấu khi thêm sân

- Nhánh/base: `feat/courts-match-formats` / `develop`.
- Yêu cầu: Chọn nhiều loại đấu bằng dấu tích sau khi chọn môn.
- Thay đổi: `src/pages/partner/PartnerAddVenue.tsx`, `src/lib/courts-api.ts`.
- Hành vi: Cầu lông/Pickleball có 1 vs 1 và 2 vs 2; bóng đá có 5 vs 5, 7 vs 7 và 11 vs 11. Đổi môn xóa lựa chọn cũ. Form đòi ít nhất một loại cho các môn đã cấu hình và gửi về API.
- Kiểm tra: `npm run typecheck`, `npm run lint`, `npm run build` đều đạt.
- Giới hạn: Chưa kiểm tra trực quan trong trình duyệt với tài khoản chủ sân; backend phải áp dụng migration trước khi sử dụng trường mới.
