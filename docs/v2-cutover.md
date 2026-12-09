# V2 Milestone 3 — Chuyển API sang Lambda và nghiệm thu qua CloudFront

Ngày 08/12/2026, trước khi chuyển traffic, health qua CloudFront trả `status: ok` và gọi trực tiếp endpoint lab thiếu chữ ký trả HTTP 403. Bộ kiểm tra local đã chạy cả ba chế độ trong bảng dưới đây và cả trường hợp rollback. Ngày 10/12/2026, chủ lab xác nhận cutover qua CloudFront và rollback về EC2 thành công. Log API Gateway được gửi trong phiên có bốn request 200 và một request 400.

| Tham số `ApiBackend` của stack web | `GET /api/v1/health` | `POST /api/v1/extract` |
| --- | --- | --- |
| `ec2` (mặc định) | EC2 | EC2 |
| `lambda-health` | API Gateway → Lambda | EC2 |
| `lambda` | API Gateway → Lambda | API Gateway → Lambda |

### 1. Cập nhật stack API thử ở Singapore

1. Chạy `npm run test:lambda` trong repo. ZIP mới gồm hai entry point: `index.handler` chạy API, `authorizer.handler` kiểm tra khóa origin. Trên PowerShell, lấy SHA bằng `(Get-FileHash dist/releases/asset-extractor-lambda.zip).Hash.ToLowerInvariant()`. Upload ZIP vào bucket artifact hiện tại với key `lambda/<sha256>/asset-extractor-lambda.zip`. Lưu key ZIP cũ trong lịch sử release.
2. Tạo khóa ngẫu nhiên 64 ký tự hex bằng `openssl rand -hex 32` trong CloudShell và lưu vào trình quản lý mật khẩu. Dùng khóa riêng cho API Gateway. Khóa `OriginKey` hiện có vẫn dành cho Nginx trên EC2.
3. Mở **CloudFormation → asset-extractor-v2-lab → Update stack → Replace existing template → Upload a template file**, chọn [serverless-api.yaml](../infra/aws/serverless-api.yaml). Giữ `ArtifactBucket`, đổi `ArtifactKey` sang ZIP mới, nhập khóa mới vào `GatewayOriginKey`. Trong change set, kiểm tra phần cập nhật code Lambda, authorizer, quyền invoke và route. Áp dụng rồi đợi `UPDATE_COMPLETE`. Hostname API và stage `$default` tiếp tục được sử dụng.
4. Route bây giờ xác thực bằng header `X-Origin-Key`. Request chỉ ký SigV4 của Milestone 2 sẽ không đủ để gọi route. Thử từ CloudShell trước khi sửa distribution. Nhập khóa khi shell hỏi; chỉ chia sẻ status, kết quả hoặc request ID.

```bash
(
  set -eu
  api=https://ltprvx7mx8.execute-api.ap-southeast-1.amazonaws.com
  read -rsp 'GatewayOriginKey: ' key
  printf '\n'
  curl -sS -o /dev/null -w 'missing key: %{http_code}\n' "$api/api/v1/health"
  curl -sS -o /dev/null -w 'wrong key: %{http_code}\n' -H 'X-Origin-Key: wrong' "$api/api/v1/health"
  curl -sS --fail-with-body -w '\nhealth: %{http_code}\n' -H "X-Origin-Key: $key" "$api/api/v1/health"
  curl -sS --fail-with-body -w '\nHTML: %{http_code}\n' -H "X-Origin-Key: $key" \
    -H 'Content-Type: application/json' "$api/api/v1/extract" \
    -d '{"inputType":"HTML","baseUrl":"https://example.org/page/","html":"<img src=\"logo.png\">"}'
)
```

Kỳ vọng lần lượt **401**, **403**, **200**, **200**; HTML phải trả đúng `https://example.org/page/logo.png`. API Gateway kiểm tra identity source trước khi gọi authorizer; authorizer từ chối khóa sai. Khóa chính xác chỉ nằm ở origin settings, Lambda authorizer và nơi lưu khóa của người vận hành. Người có quyền đọc cấu hình origin hoặc environment có thể đọc khóa. [AWS HTTP API Lambda authorizers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-lambda-authorizer.html) · [CloudFront origin headers](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/add-origin-custom-headers.html)

### 2. Chỉ chuyển health trên distribution hiện tại

1. Trong CloudFormation, mở stack web V1.1 có Output `WebUrl = https://d3syl7ot2kvf3j.cloudfront.net` (tên theo runbook là `asset-extractor-v11`). Dùng **Update stack → Replace existing template** với [cloudfront.json](../infra/aws/cloudfront.json).
2. Giữ giá trị trước đó cho **ApiDomain** và **OriginKey** của EC2. Đặt **ApiBackend** thành `lambda-health`, **GatewayDomain** thành `ltprvx7mx8.execute-api.ap-southeast-1.amazonaws.com` và **GatewayOriginKey** bằng khóa ở bước 1. Xem change set: distribution hiện tại được cập nhật tại chỗ, bucket và OAC tiếp tục được dùng. Nếu có replacement của bucket hoặc distribution, kiểm tra lại stack và template trước khi thực thi.
3. Đợi `UPDATE_COMPLETE` và distribution ở trạng thái `Deployed`. Gọi health qua CloudFront đúng đường dẫn, không thêm dấu `/` cuối. Lưu thời điểm, response headers và status:

```bash
web=https://d3syl7ot2kvf3j.cloudfront.net
date -u
curl -si "$web/api/v1/health"
```

4. Mở log group `/aws/apigateway/asset-extractor-v2-lab` và tìm request vừa gửi. So với `apigw-requestid` trong response headers nếu có. Để dễ đối chiếu theo thời gian, tạm ngưng các request trực tiếp tới API lab trong phép thử. Health phải có HTTP 200 và bản ghi gateway tương ứng. Nội dung `status: ok` xuất hiện ở cả hai backend, nên chỉ nhìn body chưa đủ để chứng minh traffic đã đi qua Lambda.

### 3. Chuyển extraction, nghiệm thu và rollback

1. Sau khi health đạt, cập nhật **cùng stack web**, dùng lại template và các tham số hiện tại, chỉ đổi `ApiBackend=lambda`. Behavior `/api/*` chuyển sang gateway, cho phép POST, forward Content-Type và tắt cache. Trang và bundle frontend vẫn dùng S3.
2. Đợi distribution deploy xong. Qua form trên URL CloudFront, thử URL công khai rồi chạy đủ bốn payload JSON nhúng, script, base href và srcset trong [biên bản V1.1](v1.1-cloud.md#milestone-3--nghiệm-thu-rollback-và-dọn-lab). Kiểm tra cả response JSON, URL hiển thị, tìm kiếm/lọc, clipboard, nội dung JSON/CSV và preview. Đối chiếu request POST trong access log gateway. Thử body HTML rỗng, xác nhận HTTP 400 và phản hồi JSON. Ghi nhận riêng các ca gần quota payload Lambda nêu trong [kế hoạch V2](v2-serverless.md).
3. **Rollback traffic:** cập nhật stack web về `ApiBackend=ec2`, giữ hostname và khóa EC2 đã lưu. Đợi triển khai rồi thử lại health và HTML qua CloudFront; xác nhận request extraction tương ứng trong log của container EC2. Thao tác rollback vẫn cần thời gian để CloudFront phân phối cấu hình ra edge. Ghi thời điểm và request ID cho mỗi lần chuyển. Khi thử lại Lambda, có thể đi qua `lambda-health` trước.
4. **Hoàn nguyên stack lab nếu cần:** sau khi CloudFront đã quay về EC2, đặt `GatewayOriginKey` về chuỗi rỗng để phục hồi route IAM và chạy lại smoke test SigV4 của M2. Nếu cần hoàn nguyên cả code, chọn lại `ArtifactKey` cũ trong cùng update này.
5. Chốt khi bản Lambda đã được nghiệm thu qua CloudFront, rollback đã diễn tập và trạng thái phục vụ cuối cùng đã được ghi rõ. Lưu SHA của ZIP đã deploy, commit và kết quả CloudWatch trước khi gắn tag `v2.0.0`. Giữ EC2 cho đến khi kết thúc cửa sổ rollback đã chọn.

## Kết quả nghiệm thu AWS

Ngày 10/12/2026, chủ lab xác nhận việc chuyển API qua CloudFront sang Lambda và rollback traffic về EC2 đều thành công. Log API Gateway được cung cấp cho đợt nghiệm thu ghi nhận năm request trên route `ANY /api/{proxy+}`:

| Request ID | HTTP | Integration request ID |
| --- | ---: | --- |
| `IIHNQjvsyQ0EPsg=` | 200 | `bdd69e21-0283-4b2f-b04a-c1e442fa004d` |
| `IIHLfh7vSQ0EPsw=` | 200 | `c3160d2f-f770-4a51-8bf8-ebfdda7c03f9` |
| `IIHQtiDnSQ0EPxw=` | 200 | `9acd946b-e4a8-4b4e-8c89-3d9a624b4629` |
| `IIHOuj6SyQ0EPIw=` | 200 | `fe4c1984-a1b2-4ef2-abd9-5d9e7dca311e` |
| `IIHguht0SQ0EJDA=` | 400 | `887c6d78-862a-4d17-82a5-dd6cfc6f8c0f` |

Latencies reported were 52, 1273, 37, 75, and 39 ms, respectively. The 400 is recorded as the expected invalid-input response from the acceptance run. The deployed Lambda ZIP SHA-256 is `3e0936f2bf266da203937759298454e0f97a5d15dca8526672a0cfdf3fec424d`. After the rollback exercise, the final live backend is EC2.
