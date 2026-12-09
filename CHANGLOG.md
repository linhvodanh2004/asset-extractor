# Changelog

## v2.0.0 — Serverless Migration

Ngày nghiệm thu AWS: 2026-12-10

- API Express được đóng gói để chạy trên AWS Lambda sau API Gateway HTTP API tại Singapore; giữ hợp đồng `/api/v1/health` và `/api/v1/extract`.
- CloudFront hỗ trợ chuyển dần API từ EC2 sang Lambda, dùng origin key riêng; đã nghiệm thu cutover và rollback về EC2 theo xác nhận của chủ lab.
- CloudWatch ghi nhận bốn request thành công HTTP 200 và một request đầu vào không hợp lệ HTTP 400 trong đợt nghiệm thu. [Biên bản và request IDs](docs/v2-cutover.md#kết-quả-nghiệm-thu-aws) · [Hướng dẫn serverless](docs/v2-serverless.md)
- SHA-256 ZIP Lambda đã triển khai: `3e0936f2bf266da203937759298454e0f97a5d15dca8526672a0cfdf3fec424d`.
- Backend đang phục vụ sau nghiệm thu và rollback: EC2.

## v1.1.0 — First Cloud Deployment

Ngày nghiệm thu: 2026-12-05

- Giao diện React và API trích xuất dùng cùng một hostname HTTPS. Frontend gọi `/api/` theo origin của trang; Vite và Nginx trong Compose chuyển tiếp request khi chạy local.
- Có template CloudFormation cho S3 private, CloudFront OAC và HTTPS origin của API trên EC2. [Hướng dẫn triển khai](docs/milestone-2.md)
- Trên CloudFront, hai chế độ nhập và bốn ca hồi quy đã đạt. Đã kiểm tra lọc, tìm kiếm, clipboard, nội dung JSON/CSV và preview ảnh, audio, video. Năm file frontend trên distribution khớp SHA-256 của bản build local. [Kết quả nghiệm thu và quy trình rollback](docs/v1.1-cloud.md#milestone-3--nghiệm-thu-rollback-và-dọn-lab)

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
