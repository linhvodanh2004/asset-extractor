# V2.0 — Serverless Migration

Mục tiêu là phục vụ API đồng bộ bằng API Gateway HTTP API và Lambda, giữ hợp đồng HTTP của V1.1, rồi nghiệm thu qua URL CloudFront đang dùng. Mốc xuất phát là tag `v1.1.0` tại `85c3fcc`. SQS, DynamoDB và Playwright worker thuộc V3.

| Milestone | Điều kiện nghiệm thu | Trạng thái kickoff |
| --- | --- | --- |
| 1. Handler và gói deploy | Lambda nhận event HTTP API payload 2.0, trả đúng health, HTML, URL và các lỗi validation. ZIP chứa đủ dependency và tài nguyên Swagger. | Đã kiểm tra local, gồm gọi URL công khai trong runtime Linux Node.js 24 của Lambda. |
| 2. API thử ở Singapore | Deploy stack riêng, gọi ba request qua endpoint AWS bằng SigV4 và tìm được request trong CloudWatch. | Đạt nghiệm thu chức năng ngày 08/12/2026, theo kết quả CloudShell và access log bên dưới. |
| 3. Chuyển traffic và đóng bản | Nối behavior `/api/*` với API mới, chặn đường gọi ngoài ý muốn, chạy lại bộ nghiệm thu V1.1 từ trình duyệt và thử rollback về EC2. | Chủ lab xác nhận ngày 10/12/2026 rằng cutover qua CloudFront và rollback về EC2 đều thành công. CloudWatch ghi bốn request 200 và một request 400. SHA-256 ZIP đã triển khai là `3e0936f2bf266da203937759298454e0f97a5d15dca8526672a0cfdf3fec424d`; backend hiện phục vụ là EC2. Xem [biên bản Milestone 3](v2-cutover.md#kết-quả-nghiệm-thu-aws). |

## Build và kiểm tra local

Từ root repo với Node.js 24 và các dependency trong lockfile:

```sh
npm ci
npm run test:lambda
```

Lệnh này build các workspace cần thiết, tạo `dist/releases/asset-extractor-lambda.zip`, giải nén ZIP vào thư mục tạm rồi gọi handler. Nhánh EC2 dùng `server.ts`; nhánh Lambda dùng [lambda.ts](../apps/api/src/lambda.ts). Cả hai dùng cùng Express app, validation, URL fetcher và extraction engine. Lambda tái sử dụng app giữa các lần gọi trong cùng execution environment.

## Deploy stack thử ở Singapore

1. Lấy SHA-256 bằng `Get-FileHash dist/releases/asset-extractor-lambda.zip` trên PowerShell. Trong S3 ở Singapore, dùng bucket private dành cho artifact. Upload ZIP vào key `lambda/<sha256>/asset-extractor-lambda.zip`. Dùng bucket riêng với bucket web để CloudFront chỉ phục vụ các file frontend.
2. Mở CloudFormation tại `ap-southeast-1`, tạo **stack mới** tên `asset-extractor-v2-lab` từ [serverless-api.yaml](../infra/aws/serverless-api.yaml). Điền tên bucket vào `ArtifactBucket` và key đầy đủ vào `ArtifactKey`. Xem change set và xác nhận tạo IAM role cho Lambda ghi log. Với một ZIP mới, cập nhật stack bằng key có SHA mới.
3. Sau `CREATE_COMPLETE`, xem Outputs để lấy `ApiEndpoint`, `AccessLogGroup` và `FunctionLogGroup`. Stack dùng HTTP API với stage `$default`, route `ANY /api/{proxy+}`, Lambda 512 MiB, timeout 25 giây và log retention 7 ngày. Lambda dùng mạng mặc định để tải trang công khai. Chi phí lab phụ thuộc số request API Gateway, thời gian chạy Lambda, dung lượng log và artifact lưu ở S3.

### Thử ba request qua API Gateway

Route của stack lab dùng AWS IAM. Dùng CloudShell với danh tính có quyền `execute-api:Invoke` trên API lab. Các lệnh sau dành cho Bash; nhập endpoint HTTPS lấy từ Outputs khi được hỏi. Credentials tạm thời và lệnh gọi nằm trong subshell của phiên CloudShell.

```sh
(
  set -e
  read -rp 'ApiEndpoint: ' endpoint
  eval "$(aws configure export-credentials --format env)"
  signed_request() {
    curl --silent --show-error --fail-with-body \
      --aws-sigv4 'aws:amz:ap-southeast-1:execute-api' \
      --user "$AWS_ACCESS_KEY_ID:$AWS_SECRET_ACCESS_KEY" \
      -H "x-amz-security-token: $AWS_SESSION_TOKEN" \
      -w '\nHTTP %{http_code}\n' "$@"
  }
  signed_request "${endpoint%/}/api/v1/health"
  signed_request "${endpoint%/}/api/v1/extract" -H 'Content-Type: application/json' \
    -d '{"inputType":"HTML","baseUrl":"https://example.org/page/","html":"<img src=\"logo.png\">"}'
  signed_request "${endpoint%/}/api/v1/extract" -H 'Content-Type: application/json' \
    -d '{"inputType":"URL","url":"https://example.org/"}'
)
```

Cả ba request phải trả HTTP 200. Health có `status: ok`, ca HTML có đúng một asset `https://example.org/page/logo.png`. Ca URL có `metadata.sourceUrl` và danh sách asset tương ứng nội dung nguồn tại thời điểm gọi. Kiểm tra thêm HTML rỗng trả 400. Trong CloudWatch Logs, tra thời điểm, request ID, status và latency trong log của gateway, đối chiếu với lần invoke ở log Lambda. Ghi endpoint, SHA của ZIP và kết quả thực tế trước khi đánh dấu milestone 2 đạt.

### Kết quả trên AWS

Khoảng 00:31:44 ngày 08/12/2026 (UTC+7), chủ lab đã gửi ba request ký SigV4 từ CloudShell tới `https://ltprvx7mx8.execute-api.ap-southeast-1.amazonaws.com`.

| Phép thử | HTTP | Kết quả |
| --- | --- | --- |
| Health | 200 | `status: ok`, service `asset-extractor-api` |
| HTML với base URL | 200 | Một ảnh `https://example.org/page/logo.png`, 19 ms, không có cảnh báo |
| URL công khai | 200 | Một script `https://example.org/s.js`, 247 ms, không có cảnh báo |

Stream `ltprvx7mx8_.default-2026-12-07-17-31` trong nhóm `/aws/apigateway/asset-extractor-v2-lab` ghi ba request trên route `ANY /api/{proxy+}`. Cả ba có status 200, với latency lần lượt 727, 94 và 295 ms theo thứ tự log. Mỗi bản ghi có request ID và integration request ID riêng. SHA của ZIP đang deploy, log của function và ca HTML rỗng trả 400 chưa được đối chiếu trong phiên này.

## Vận hành và dọn lab

- Stack lab mặc định dùng SigV4. Khi điền `GatewayOriginKey`, route chuyển sang Lambda authorizer kiểm tra header do CloudFront thêm. Cập nhật stack lab và kiểm tra quyền truy cập trước khi đổi behavior trên distribution. [Runbook Milestone 3](v2-cutover.md)
- Kiểm tra kích thước payload trên đường truyền. Lambda đồng bộ có giới hạn 6 MB cho mỗi chiều, tính cả phần event hoặc response được đóng gói. Chuỗi JSON có nhiều ký tự cần escape hoặc body base64 có thể chạm quota trước giới hạn 5 MiB của Express. Khi thử các payload gần ngưỡng, ghi nhận cả lỗi của hạ tầng và lỗi do ứng dụng trả. [Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) · [HTTP API payload 2.0](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html)
- Giữ EC2 sẵn sàng trong cửa sổ rollback. Nếu cần rollback, khôi phục origin và behavior API V1.1 rồi thử lại health và cả hai chế độ nhập qua CloudFront. [Nghiệm thu V1.1](v1.1-cloud.md)
- Khi muốn dọn lab, xóa đúng stack `asset-extractor-v2-lab`. Hai log group thuộc stack cũng được xóa; lưu kết quả nghiệm thu trước khi dọn. Dọn riêng các ZIP đã hết nhu cầu trong bucket artifact.
