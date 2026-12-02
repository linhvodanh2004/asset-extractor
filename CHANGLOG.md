# Changelog

## v1.0.0 — Local Baseline

Ngày ghi nhận: 2026-12-02

Web Asset Extractor chạy cục bộ, nhận URL công khai hoặc mã HTML và trả danh sách tài nguyên tìm thấy trong mã nguồn tĩnh của trang.

### Tính năng

- Engine chuẩn hóa URL, phân loại tài nguyên và gộp các lần phát hiện cùng một URL. Mỗi kết quả giữ danh sách nguồn phát hiện để có thể truy ngược về HTML, script, JSON hoặc CSS.
- API Express cung cấp `GET /api/v1/health` và `POST /api/v1/extract`. API kiểm tra đầu vào bằng Zod, kiểm tra đích kết nối ở mỗi lần chuyển hướng để phòng SSRF và giới hạn thời gian, dung lượng tải. Swagger UI có tại `/api/docs/`. [Tài liệu API](docs/api.md)
- Giao diện React dùng Tailwind CSS 4, hỗ trợ nhập URL hoặc HTML, tìm kiếm, lọc theo loại, sao chép URL, xuất JSON/CSV và xem trước ảnh, âm thanh hoặc video.
- Monorepo TypeScript dùng npm workspaces với hai ứng dụng `web`, `api` và hai package `shared`, `extraction-core`. Có Dockerfile cho từng ứng dụng, Docker Compose để chạy cục bộ và workflow GitHub Actions cho CI.

### Sửa lỗi trích xuất

- Nhận diện đường dẫn tương đối trong JSON nhúng và chuỗi JavaScript nội tuyến, kể cả khi đường dẫn bắt đầu bằng tên thư mục như `images/logo.png`.
- Dùng `<base href>` đầu tiên để giải đường dẫn tương đối và loại chính khai báo đó khỏi danh sách tài nguyên.
- Đọc từng URL trong `srcset` của `img` và `source`, đồng thời gộp URL trùng giữa `src` và `srcset`.

### Kiểm chứng

- Build thành công cả bốn workspace, lint frontend đạt và 29/29 test tự động đạt, bao gồm các ca hồi quy trích xuất trên.
- Đã build và chạy hai service `web` và `api` bằng Docker Compose sau khi chuyển sang Tailwind CSS 4. Health check đạt, Swagger UI tải được OpenAPI và hiển thị endpoint trích xuất.
- Qua giao diện Compose, cả bốn ca HTML (JSON nhúng, script nội tuyến, `<base href>`, `srcset`) đều trả đúng danh sách URL mong đợi. Chế độ URL trả HTTP 200 và tìm thấy một asset trên `https://example.org/` tại thời điểm nghiệm thu.
- Đã kiểm tra bố cục kết quả trên Chrome ở chiều rộng 390 px và 1280 px, hiển thị ảnh preview, tìm kiếm, lọc theo loại, sao chép URL đã chọn và nội dung hai file tải xuống JSON/CSV.
