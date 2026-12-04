# Milestone 2 — Triển khai web và API cùng origin

Người dùng mở URL HTTPS mặc định của CloudFront. Distribution đọc file tĩnh từ S3 private và gửi `/api/*` tới một subdomain dành riêng cho EC2. Frontend dùng đường dẫn tương đối, nên cả hai chế độ nhập và liên kết Swagger đều dùng cùng hostname với trang web.

## 1. Đưa web lên S3 và mở URL HTTPS

1. Từ workspace V1.1, chạy `npm run build` với `VITE_API_URL` trống. Thư mục upload là `apps/web/dist/`. Bản checkout V1.0 trên EC2 chỉ dùng để chạy API.
2. Mở CloudFormation ở Singapore → **Create stack** → **Upload a template file**. Chọn [cloudfront.json](../infra/aws/cloudfront.json), đặt tên stack `asset-extractor-v11`. Lần đầu để trống cả `ApiDomain` và `OriginKey`. Template tạo một bucket, OAC, bucket policy và một CloudFront distribution tính phí theo mức sử dụng. Bucket policy chỉ cấp `s3:GetObject` cho distribution này. [AWS hướng dẫn OAC](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
3. Đợi stack ở trạng thái `CREATE_COMPLETE`. Trong **Outputs**, mở bucket có tên `WebBucketName`. Dùng **Upload** để đưa các file và thư mục **bên trong** `dist` lên bucket. Kiểm tra key `index.html` nằm ở gốc, thư mục `assets/` chứa JS và CSS. Giữ cả bốn tùy chọn Block Public Access bật.
4. Mở `WebUrl` từ Outputs khi upload xong. Trang phải hiển thị form và tải JS/CSS thành công. Dán Object URL của `index.html` từ S3 vào cửa sổ riêng tư để kiểm tra truy cập trực tiếp bị từ chối. Sau các lần cập nhật web, upload assets mới trước `index.html`, sau đó invalidate `/` và `/index.html` trên distribution.

## 2. Chuẩn bị HTTPS origin trên EC2

1. Chọn một subdomain còn trống, ví dụ `origin.example.com` (thay bằng domain thật trong mọi lệnh). Kiểm tra nameserver đang quản lý DNS. Nếu dùng Hostinger DNS, mở **Domains → DNS**, tạo bản ghi **A**, tên `origin`, giá trị là public IPv4 hiện tại của EC2. Giữ nguyên bản ghi của website chính và email. Nếu dùng IPv4 tự cấp, kiểm tra lại bản ghi sau mỗi lần stop/start instance. [Quản lý DNS tại Hostinger](https://www.hostinger.com/support/1583249-how-to-manage-dns-records-at-hostinger/)
2. Qua Session Manager trên EC2, cấp chứng chỉ công khai cho đúng subdomain. Ví dụ sau dùng DNS-01 để xác thực quyền sở hữu. Khi Certbot tạm dừng, thêm TXT theo giá trị hiển thị (thường tên bản ghi tại zone gốc là `_acme-challenge.origin`). Đợi TXT xuất hiện trong DNS công khai rồi tiếp tục. Với cách cấp thủ công này cần lặp lại xác thực để gia hạn và reload Nginx. [Hướng dẫn Certbot](https://eff-certbot.readthedocs.io/en/stable/using.html#manual)

```sh
api_domain=origin.example.com
sudo docker run --rm -it -v /etc/letsencrypt:/etc/letsencrypt \
  certbot/certbot certonly --manual --preferred-challenges dns -d "$api_domain"
```

3. Cài Nginx trên host bằng `sudo dnf install -y nginx`. Dùng `openssl rand -hex 32` để tạo khóa riêng cho origin. Lưu khóa trong trình quản lý mật khẩu để nhập lại ở bước cập nhật stack. Với `sudoedit /etc/nginx/conf.d/asset-extractor.conf`, thêm đoạn dưới và thay hostname, đường dẫn chứng chỉ cùng `REPLACE_WITH_64_HEX_DIGITS`. Dùng đúng đường dẫn Certbot vừa cấp. Giới hạn quyền đọc file bằng `sudo chmod 600 /etc/nginx/conf.d/asset-extractor.conf`.

```nginx
server {
    listen 443 ssl;
    server_name origin.example.com;
    ssl_certificate /etc/letsencrypt/live/origin.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/origin.example.com/privkey.pem;

    location /api/ {
        if ($http_x_origin_key != "REPLACE_WITH_64_HEX_DIGITS") { return 403; }
        client_max_body_size 5m;
        proxy_set_header X-Origin-Key "";
        proxy_pass http://127.0.0.1:3000;
    }
    location / { return 404; }
}
```

4. Chạy `sudo nginx -t && sudo systemctl enable --now nginx && sudo systemctl reload nginx`. Trong security group của EC2, thêm inbound **HTTPS TCP 443** từ AWS managed prefix list `com.amazonaws.global.cloudfront.origin-facing`. Giữ cổng 3000 trên loopback. CloudFront xác thực chuỗi chứng chỉ và hostname khi kết nối. [HTTPS tới custom origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-https-cloudfront-to-custom-origin.html)
5. Trong cùng phiên SSM, kiểm tra TLS và proxy qua loopback. Lệnh đầu phải trả 403, lệnh sau phải trả 200 với `status: ok`. Lệnh `read` nhập khóa ở chế độ ẩn.

```sh
curl --resolve "$api_domain:443:127.0.0.1" -sS -o /dev/null -w '%{http_code}\n' "https://$api_domain/api/v1/health"
read -rs -p "Origin key: " origin_key
printf '\n'
curl --resolve "$api_domain:443:127.0.0.1" -fsS -w '\n%{http_code}\n' \
  -H "X-Origin-Key: $origin_key" "https://$api_domain/api/v1/health"
unset origin_key
```

## 3. Bật API và nghiệm thu từ trình duyệt

1. CloudFormation → cùng stack → **Update stack** → dùng lại template. Nhập hostname vào `ApiDomain` (ví dụ `origin.example.com`) và khóa vào `OriginKey`. Xem change set rồi áp dụng. Distribution bổ sung origin HTTPS và behavior `/api/*` với POST, policy `CachingDisabled` và header `Content-Type`. Khóa chỉ dùng giữa CloudFront và Nginx. Giới hạn quyền đọc cấu hình distribution vì custom header nằm trong cấu hình origin. [CloudFront cache policies](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-cache-policies.html) · [Origin custom headers](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/add-origin-custom-headers.html)
2. Sau `UPDATE_COMPLETE`, mở `WebUrl/api/v1/health` và kiểm tra `status: ok`. Mở lại `WebUrl`, chọn **HTML SOURCE**, nhập `<img src="logo.png">` và base URL `https://example.org/page/`. Kiểm tra đúng một asset `https://example.org/page/logo.png`.
3. Chuyển sang chế độ URL, nhập `https://example.org/`. Trong DevTools → Network, kiểm tra cả hai request POST có URL `https://<distribution>.cloudfront.net/api/v1/extract`, HTTP 200, response JSON có `assets` và `metadata`. Ghi hostname, thời điểm và kết quả vào checklist sau khi chạy thật.

Nếu health trả 502, kiểm tra bản ghi A, chứng chỉ, prefix list và trạng thái Nginx. Nếu trả 403, đối chiếu khóa hai phía và origin của behavior. Nếu POST trả 400 trong khi health đạt, kiểm tra JSON và header `Content-Type`.

Để quay lại giai đoạn chỉ phục vụ web, cập nhật cùng stack với cả hai tham số trống. Khi kết thúc lab, lưu bản build cần giữ, làm trống đúng bucket do stack tạo rồi xóa stack. EC2 của Milestone 1 có vòng đời riêng.
