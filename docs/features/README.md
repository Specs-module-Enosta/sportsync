# Feature Knowledge Base — SportSync

> Cơ sở tri thức tính năng (Feature KB) của monorepo SportSync: mô tả **WHAT / WHY / WHO / WHEN / HOW / FLOW / VALUE** cho từng tính năng đã được xác minh từ mã nguồn, kèm bằng chứng, phụ thuộc, lỗi, kiểm thử và khoảng trống tài liệu.
>
> Ngày lập / rà soát: **2026-12-30**. Phạm vi bằng chứng: `apps/backend`, `apps/frontend`, tài liệu hiện có trong `docs/technical/`, `docs/notifications.md`, `apps/backend/docs/match-payment.md`. Khi tài liệu và mã nguồn mâu thuẫn, **mã nguồn là căn cứ cuối cùng** và mâu thuẫn được ghi lại trong từng tài liệu tính năng cùng [documentation-gaps.md](./audit/documentation-gaps.md).

## 1. Mục đích và giới hạn

- **Mục đích**: giúp đội sản phẩm, kỹ thuật, QA và quản trị dự án hiểu một tính năng hoạt động thực tế ra sao, ai dùng, khi nào, luồng nào, dữ liệu/API nào, phụ thuộc gì, đã được kiểm chứng đến mức nào và còn thiếu gì.
- **Chỉ tài liệu hóa**: đợt này không sửa mã ứng dụng, schema, migration hay hợp đồng API. Mọi thay đổi chỉ nằm trong `docs/features/`.
- **Không thay thế tài liệu kỹ thuật**: các tài liệu tổng quan kiến trúc, mô hình dữ liệu, triển khai và thuật ngữ vẫn ở [docs/technical/](../technical/README.md). Feature KB tham chiếu chứ không sao chép toàn bộ.
- **Ngôn ngữ**: tiếng Việt (giữ nguyên thuật ngữ trạng thái và nhãn bằng chứng theo yêu cầu). Mã định danh, đường dẫn, tên API và tên bảng giữ nguyên tiếng Anh.

## 2. Cấu trúc thư mục

```text
docs/features/
├── README.md                     # Hướng dẫn, quy ước, mục lục tổng
├── PROGRESS.md                   # Theo dõi tiến độ xây dựng KB
├── feature-catalog.md            # Danh mục 36 tính năng, trạng thái, lối vào
├── feature-map.md                # Bản đồ miền, phụ thuộc, luồng giá trị
├── domains/
│   └── <domain>/
│       ├── overview.md           # Tổng quan miền
│       └── <feature-id>-<slug>.md
├── audit/
│   ├── feature-coverage.md       # Độ phủ miền / tính năng / API / trang
│   ├── undocumented-features.md  # Hành vi có trong mã nhưng thiếu tài liệu hoặc lệch
│   └── documentation-gaps.md     # Khoảng trống, mâu thuẫn, điểm chưa xác minh
└── domains/<domain>/...          # 10 miền, 36 tính năng
```

## 3. Danh mục miền

| Miền | Thư mục | Số tính năng | Tóm tắt |
| --- | --- | ---: | --- |
| Tài khoản & Truy cập | [accounts-access](./domains/accounts-access/overview.md) | 3 | Đăng ký, đăng nhập, phiên, mật khẩu, hồ sơ & trình độ người chơi |
| Khám phá sân & Đặt sân trực tiếp | [venue-discovery](./domains/venue-discovery/overview.md) | 3 | Sân công khai, bản đồ, đặt sân trực tiếp, đội & SOS công khai |
| Vận hành chủ sân | [venue-owner](./domains/venue-owner/overview.md) | 6 | Hồ sơ đối tác, cụm sân, sân con/bảng giá, lịch sinh khung giờ, khung giờ thủ công, lượt đặt của khách |
| Trận đấu, đội & cộng tác | [matches-teams](./domains/matches-teams/overview.md) | 6 | Tạo đội/trận, tham gia & danh sách chờ, đội trưởng & QR, hủy/rút lui, chat nhóm, SOS |
| Ví & Thanh toán | [wallet-payments](./domains/wallet-payments/overview.md) | 3 | Ví cá nhân, nạp ví PayOS, thanh toán/quyết toán/hoàn tiền trận |
| Doanh thu đối tác | [partner-revenue](./domains/partner-revenue/overview.md) | 2 | Bảng kê đối soát nửa tháng, xác nhận/khiếu nại/xử lý |
| Uy tín & Cộng đồng | [trust-community](./domains/trust-community/overview.md) | 3 | Đánh giá sau trận & kiểm duyệt, điểm uy tín & khiếu nại, báo cáo vi phạm |
| Thông báo & Nền tảng | [notifications-platform](./domains/notifications-platform/overview.md) | 3 | Trung tâm thông báo & FCM, cấu hình nền tảng/bảo trì/môn thể thao, broadcast |
| Quản trị hệ thống | [administration](./domains/administration/overview.md) | 4 | Tổng quan, người chơi/đội, giao dịch/hoàn tiền, duyệt cụm sân, nhật ký kiểm toán |
| Vận hành & Tích hợp | [operations-integrations](./domains/operations-integrations/overview.md) | 3 | Health/middleware/cron, dữ liệu & migration/seed, tích hợp ngoài & CI/CD |

Tổng: **10 miền, 36 tính năng**. Xem chi tiết tại [feature-catalog.md](./feature-catalog.md) và [feature-map.md](./feature-map.md).

## 4. Mẫu tài liệu tính năng (17 mục bắt buộc)

Mỗi tệp `domains/<domain>/<id>-<slug>.md` dùng đúng thứ tự:

0. **Quick Overview** — bảng trạng thái, người dùng, lối vào, phụ thuộc.
1. **What** — tính năng làm gì.
2. **Why** — mục tiêu và giá trị, chỉ nêu giá trị suy ra từ hành vi/mã hoặc tài liệu.
3. **Who** — vai trò được phép và vai trò bị chặn.
4. **When** — thời điểm/điều kiện kích hoạt.
5. **UX/Usage** — đường dẫn giao diện, hành vi người dùng, trạng thái UI.
6. **Business Rules** — quy tắc bắt buộc, giới hạn, ràng buộc dữ liệu.
7. **End-to-End Workflow** — luồng chính, dùng Mermaid có chọn lọc khi luồng nhiều nhánh.
8. **Source Code Implementation** — bảng `Đường dẫn | Vai trò | Bằng chứng` + giải thích ngắn.
9. **Data Model / Information Flow** — bảng/diagram bảng & luồng thông tin.
10. **API / Events / Integrations** — endpoint, mã HTTP, sự kiện, dịch vụ ngoài.
11. **Exceptions / Edge Cases** — lỗi, giá trị biên, trường hợp đồng thời.
12. **Dependencies / Impact** — phụ thuộc trong/ngoài miền và tác động khi thay đổi.
13. **Testing / Verification** — kiểm thử hiện có và cách xác minh thủ công.
14. **Limitations / Future** — giới hạn đã biết, chưa triển khai, đề xuất (không phải cam kết).
15. **References** — liên kết tương đối tới mã, test, tài liệu kỹ thuật tính năng liên quan.
16. **Documentation Verification** — bảng tuyên bố chính | bằng chứng | trạng thái | ngày rà soát.

Quy ước trình bày:

- Liên kết nội bộ dùng đường dẫn tương đối, **không ghi số dòng** (số dòng dễ lỗi thời).
- Sơ đồ Mermaid chỉ dùng khi thực sự giúp hiểu luồng; không dùng cho luồng một bước.
- Bảng API nêu method + đường dẫn đầy đủ sau prefix mount trong `apps/backend/src/app.ts`.

## 5. Nhãn bằng chứng

| Nhãn | Ý nghĩa |
| --- | --- |
| `[VERIFIED]` | Đã đọc trực tiếp mã nguồn, schema, route, test hoặc tài liệu và đối chiếu được; hành vi có thể tái kiểm tra. |
| `[DOCUMENTED]` | Có trong tài liệu hiện có nhưng chưa/không thể đối chiếu đầy đủ với mã trong đợt này, hoặc mô tả dựa trên tài liệu. |
| `[INFERRED]` | Suy luận logic từ mã/tài liệu đã đọc; chưa có test hoặc bằng chứng trực tiếp cho toàn bộ hệ quả. |
| `[UNKNOWN]` | Chưa xác minh được (thiếu quyền truy cập, thiếu môi trường, hoặc hành vi phụ thuộc dữ liệu/cấu hình ngoài). |
| `[NOT IMPLEMENTED]` | Có dấu vết UI/tài liệu nhưng backend hoặc luồng thực tế chưa tồn tại. |
| `[NOT VERIFIED]` | Có bằng chứng mã nhưng chưa chạy kiểm thử end-to-end hoặc chưa kiểm tra môi trường thật. |

## 6. Thuật ngữ trạng thái

Mỗi feature ghi 3 trục độc lập:

- **Implementation**: `Implemented` / `Partially Implemented` / `In Progress` / `Planned` / `Deprecated` / `Unknown`.
- **Documentation**: `Not Documented` / `Draft` / `Documented` / `Reviewed`.
- **Verification**: `Verified` / `Partially Verified` / `Not Verified` / `Unknown`.

Quy ước dùng trong KB này:

- `Implemented`: luồng chính có đủ route/UI/dữ liệu và đã đọc mã xác nhận.
- `Partially Implemented`: luồng chính chạy được nhưng thiếu một phần rõ ràng (ví dụ quên/đặt lại mật khẩu chưa có API; đặt sân trực tiếp chưa thu tiền online; onboarding chủ sân chỉ còn trang chuyển hướng).
- `Documented`: đã có tài liệu 17 mục; `Reviewed` chỉ dùng sau khi có người rà soát độc lập (hiện chưa có).
- `Verified`: đã đối chiếu mã + test hiện có; `Partially Verified`: mã đã đọc nhưng phụ thuộc dịch vụ ngoài/chưa chạy live hoặc test chỉ phủ một phần.

## 7. Quy tắc bảo trì

Khi mã nguồn thay đổi, thực hiện chuỗi bước sau:

1. **Xác định thay đổi nguồn**: file/route/service/schema/test/trang UI nào đổi; ghi rõ commit hoặc mô tả thay đổi.
2. **Tìm tính năng bị ảnh hưởng**: tra ngược từ [feature-catalog.md](./feature-catalog.md) và [feature-map.md](./feature-map.md) theo đường dẫn mã, endpoint, bảng dữ liệu hoặc route UI.
3. **Cập nhật đúng mục**: tối thiểu các mục 0, 6, 8, 10, 11, 12, 13, 16; cập nhật sơ đồ ở mục 7 và bảng dữ liệu ở mục 9 nếu luồng/dữ liệu đổi.
4. **Cập nhật liên kết & phụ thuộc**: rà các feature doc cùng miền và khác miền có tham chiếu; cập nhật `feature-map.md`, `feature-catalog.md` nếu thêm/xóa/đổi tên tính năng.
5. **Cập nhật audit**: ghi thay đổi vào `audit/feature-coverage.md` hoặc `audit/documentation-gaps.md` nếu có khoảng trống/mâu thuẫn mới hoặc được khắc phục.
6. **Báo cáo thông tin không xác minh được**: không suy đoán; đánh dấu `[UNKNOWN]`/`[NOT VERIFIED]` và ghi rõ thiếu bằng gì (quyền truy cập, môi trường, dữ liệu thật, hợp đồng đối tác).
7. **Kiểm tra liên kết**: mọi liên kết tương đối phải trỏ tới tệp/thư mục tồn tại; không ghi số dòng trong liên kết mã.

## 8. Tài liệu liên quan

- [Tài liệu kỹ thuật hệ thống](../technical/README.md) — tổng quan, kiến trúc, mô hình dữ liệu, API, tích hợp, triển khai, kiểm thử, thuật ngữ.
- [Tổng quan hệ thống](../technical/01-tong-quan-he-thong.md)
- [Kiến trúc codebase](../technical/02-kien-truc-codebase.md)
- [Tính năng theo vai trò](../technical/03-tinh-nang-theo-vai-tro.md)
- [Mô hình dữ liệu](../technical/04-mo-hinh-du-lieu.md)
- [API, xác thực & phân quyền](../technical/05-api-xac-thuc-va-phan-quyen.md)
- [Tích hợp bên ngoài](../technical/06-tich-hop-ben-ngoai.md)
- [Triển khai, vận hành & CI/CD](../technical/07-trien-khai-van-hanh-ci-cd.md)
- [Kiểm thử, chất lượng & rủi ro](../technical/08-kiem-thu-chat-luong-va-rui-ro.md)
- [Thuật ngữ & FAQ](../technical/09-thuat-ngu-va-faq.md)
- [Thông báo & FCM](../notifications.md)
- [Tài liệu thanh toán trận (backend)](../../apps/backend/docs/match-payment.md)

## 9. Tóm tắt chất lượng hiện tại

- 36/36 tính năng có tài liệu theo mẫu 17 mục; 0 tài liệu ở mức `Reviewed` (chưa có rà soát độc lập).
- 33 tính năng `Implemented`, 3 tính năng `Partially Implemented` (ACC-02 quản lý mật khẩu; VD-02 đặt sân trực tiếp; VO-01 onboarding chủ sân), một số giới hạn chức năng được ghi trong mục 14 của từng tài liệu.
- Điểm chưa xác minh chính: kiểm thử trình duyệt thật với phiên cookie cross-origin, PayOS/FCM/Cloudinary/Nominatim live, dữ liệu production, hiệu lực pháp lý của điều khoản/chính sách. Chi tiết ở [audit/documentation-gaps.md](./audit/documentation-gaps.md).
