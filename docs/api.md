# Web Asset Extractor API v1

Khi API chạy local, mở [Swagger UI](http://localhost:3000/api/docs/) để chọn một ví dụ và gửi request bằng **Try it out**. Client có thể đọc [OpenAPI 3.1](http://localhost:3000/api/v1/openapi.json). API trả JSON, xử lý đồng bộ và không yêu cầu xác thực.

## GET /api/v1/health

Kiểm tra tiến trình Express có nhận request hay không. HTTP 200 trả về `status` bằng `ok`, `service` bằng `asset-extractor-api` và `timestamp` dạng ISO 8601 UTC. Endpoint này không kiểm tra kết nối ra Internet.

## POST /api/v1/extract

Gửi body với `Content-Type: application/json`. Chọn chế độ bằng trường bắt buộc `inputType`.

| Chế độ | Trường | Cách xử lý |
| --- | --- | --- |
| URL | `url` bắt buộc, tối đa 2.048 ký tự | API tải một trang HTTP(S) công khai. URL cuối sau chuyển hướng dùng để giải các đường dẫn tương đối. |
| HTML | `html` bắt buộc, từ 1 đến 5.000.000 đơn vị UTF-16 | API phân tích trực tiếp chuỗi HTML. |
| HTML | `baseUrl` tùy chọn, URL HTTP(S) tối đa 2.048 ký tự | URL của trang dùng để giải đường dẫn tương đối. Nếu có `<base href>`, engine giải khai báo đầu tiên theo URL trang rồi dùng kết quả HTTP(S) làm gốc cho các asset. Một `<base href>` tuyệt đối cũng hoạt động khi thiếu `baseUrl`. |

Toàn bộ body JSON chịu giới hạn riêng 5 MiB. Ở chế độ URL, API kiểm tra đích kết nối, chấp nhận cổng 80 và 443, từ chối thông tin đăng nhập trong URL và kiểm tra từng bước chuyển hướng. Tối đa 3 chuyển hướng, 15 giây cho cả chuỗi fetch và 5 MiB cho nội dung trang sau giải nén. Engine đọc nguồn tĩnh, gồm thuộc tính HTML, script, JSON nhúng và CSS. Một trang tải tài nguyên qua JavaScript lúc chạy có thể trả danh sách rỗng.

### Ví dụ chạy trong PowerShell

```powershell
$body = @{
  inputType = 'HTML'
  html = '<img src="/logo.png">'
  baseUrl = 'https://example.org/'
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/v1/extract' -ContentType 'application/json' -Body $body
```

Để tải trang từ Internet, dùng body sau với cùng endpoint.

```json
{ "inputType": "URL", "url": "https://example.org/" }
```

### Kết quả HTTP 200 cho ví dụ HTML

```json
{
  "assets": [{
    "id": "asset_268fb3127ffa",
    "url": "https://example.org/logo.png",
    "originalUrl": "/logo.png",
    "name": "logo.png",
    "type": "IMAGE",
    "extension": "png",
    "mimeType": "image/png",
    "sources": ["HTML_ATTRIBUTE", "RAW_SOURCE"]
  }],
  "metadata": {
    "totalAssets": 1,
    "durationMs": 3,
    "sourceUrl": "https://example.org/",
    "extractedAt": "2026-12-01T00:00:00.000Z"
  },
  "warnings": []
}
```

Mỗi URL chuẩn hóa xuất hiện một lần. Engine bỏ fragment, giữ query string và gộp các nguồn phát hiện trong `sources`. MIME được suy ra từ phần mở rộng. `extension` và `mimeType` có thể là `null`; tài nguyên thiếu căn cứ phân loại có loại `UNKNOWN`. `sourceUrl` là URL cuối hoặc base URL đã truyền, có thể là `null` ở chế độ HTML. `durationMs` và `extractedAt` thay đổi theo lần chạy. Cảnh báo không làm thay đổi mã 200.

### Phản hồi lỗi

| HTTP | Nguyên nhân | Cách xử lý phía client |
| --- | --- | --- |
| 400 | JSON sai cú pháp, trường không hợp lệ hoặc đích bị chặn | Kiểm tra inputType, trường tương ứng và URL. |
| 413 | Body JSON hoặc nội dung trang vượt giới hạn byte | Gửi đoạn HTML nhỏ hơn. |
| 502 | Lỗi DNS, kết nối, HTTP từ máy chủ nguồn hoặc chuỗi chuyển hướng | Kiểm tra trang nguồn và thử lại khi nguồn sẵn sàng. |
| 504 | Hết thời gian tải trang | Thử lại sau hoặc gửi HTML trực tiếp. |
| 500 | Lỗi xử lý ngoài dự kiến | Kiểm tra log API. |

Lỗi có trường chuỗi `error`. Lỗi kiểm tra schema có thêm `details.formErrors` và `details.fieldErrors` để giao diện hiển thị theo trường. Ví dụ với HTML rỗng, API trả 400.

## CORS

Biến môi trường `CORS_ORIGIN` nhận danh sách origin cách nhau bằng dấu phẩy, gồm scheme, host và port. Mặc định cho phép `http://localhost:5173` và `http://localhost:8080`. CORS điều khiển quyền đọc phản hồi từ trình duyệt. Client máy chủ vẫn có thể gọi endpoint.
