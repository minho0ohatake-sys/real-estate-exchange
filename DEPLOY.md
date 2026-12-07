# Deploy: Vercel + Render + MySQL

Hướng dẫn này dùng:

- **Frontend:** Vercel
- **Backend:** Render (Docker)
- **Database:** Aiven MySQL / Railway MySQL
- **Upload ảnh:** Render persistent disk hoặc Cloudinary

---

## 1. Chuẩn bị trước khi deploy

### 1.1. Kiểm tra secret
Không commit các file/giá trị sau:

- `.env`
- `DB_PASSWORD`
- `JWT_SECRET`
- `VNPAY_HASH_SECRET`

Kiểm tra nhanh:

```bash
git grep -n "DB_PASSWORD=.*[^ ]\|JWT_SECRET=.*[A-Za-z0-9]\{20\}"
```

Nếu secret đã nằm trong lịch sử Git, hãy tạo repo GitHub mới từ cây hiện tại hoặc dùng `git filter-repo`.

### 1.2. Build thử
```bash
cd real-estate-frontend && npm ci && npm run build
cd ../real-estate-backend && ./mvnw -B -DskipTests package
```

---

## 2. Tạo database MySQL-compatible (TiDB Cloud Starter)

TiDB Cloud Starter miễn phí 5 GiB, không cần thẻ, có endpoint public và tương thích giao thức MySQL. Phù hợp cho demo CV.

### 2.1. Tạo cluster

1. Vào https://tidbcloud.com/ → đăng nhập.
2. **Create Cluster** → chọn **Starter** (Serverless).
3. Region: **Singapore** (gần Việt Nam).
4. Tạo cluster, chờ trạng thái **Available**.

### 2.2. Lấy thông tin kết nối

Mở cluster → **Connect** → chọn **MySQL CLI** hoặc **General**.

Ghi lại:

```text
Host: gateway01.<region>.prod.aws.tidbcloud.com
Port: 4000
User: <prefix>.root
Password: ...
Database: home_24h (tự tạo)
```

### 2.3. Tạo database

```bash
mysql -h HOST -P 4000 -u USER -p \
  --ssl-mode=REQUIRED \
  -e "CREATE DATABASE IF NOT EXISTS home_24h CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2.4. Export database hiện tại

```bash
mysqldump -h 127.0.0.1 -P 3309 -u root -p \
  --single-transaction --quick --no-tablespaces \
  --skip-add-locks \
  --default-character-set=utf8mb4 \
  home_24h > home_24h_current.sql
```

Tạo bản tương thích TiDB (đổi collation MySQL 8 → `utf8mb4_unicode_ci`):

```bash
sed -e 's/utf8mb4_0900_ai_ci/utf8mb4_unicode_ci/g' \
    -e '/^LOCK TABLES /d' \
    -e '/^UNLOCK TABLES;/d' \
    -e '/DISABLE KEYS/d' \
    -e '/ENABLE KEYS/d' \
    home_24h_current.sql > home_24h_tidb.sql
```

### 2.5. Import lên TiDB

```bash
mysql -h HOST -P 4000 -u USER -p \
  --ssl-mode=REQUIRED \
  --default-character-set=utf8mb4 \
  home_24h < home_24h_tidb.sql

mysql -h HOST -P 4000 -u USER -p \
  --ssl-mode=REQUIRED \
  home_24h < database/search_collation_tidb.sql
```

Kiểm tra:

```bash
mysql -h HOST -P 4000 -u USER -p --ssl-mode=REQUIRED home_24h \
  -e "SHOW TABLES; SELECT COUNT(*) AS so_tin FROM realestate;"
```

Ghi lại `DB_URL`:

```text
jdbc:mysql://HOST:4000/home_24h?sslMode=REQUIRED&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true
```

> Không dùng file `home_24h.sql` cũ trong repo: file đó là dump 2022, thiếu các bảng mới như `wallets`, `notifications`, `vip_packages` và các cột `approval_status`, `is_deleted`.
>
> File dump chứa dữ liệu khách hàng, không commit lên GitHub.

### Phương án thay thế

- **Railway MySQL**: MySQL thật, free plan dùng $5 credit/tháng, dễ nhất nếu cần tương thích MySQL 100%.
- **Aiven**: MySQL đã bỏ free tier từ 06/11/2026; chỉ còn Developer $5/tháng.


---

## 3. Deploy backend lên Render

1. Push code lên GitHub.
2. Render → **New → Web Service** → chọn repo.
3. Cấu hình:
   - **Root Directory:** `real-estate-backend`
   - **Runtime:** Docker
   - **Dockerfile Path:** `Dockerfile`
4. Thêm Environment Variables:

| Biến | Giá trị |
|---|---|
| `DB_URL` | `jdbc:mysql://...` |
| `DB_USERNAME` | user MySQL |
| `DB_PASSWORD` | password MySQL |
| `JWT_SECRET` | chuỗi random ≥ 32 byte |
| `CORS_ALLOWED_ORIGINS` | `https://your-app.vercel.app` |
| `UPLOAD_DIR` | `/var/data/uploads` nếu dùng disk |
| `VNPAY_TMN_CODE` | mã VNPay sandbox |
| `VNPAY_HASH_SECRET` | secret VNPay sandbox |
| `VNPAY_RETURN_URL` | `https://your-backend.onrender.com/api/wallet/vnpay/return` |
| `VNPAY_FRONTEND_RESULT_URL` | `https://your-app.vercel.app/account/wallet/vnpay-result` |

5. Nếu cần giữ ảnh upload: thêm **Persistent Disk**, mount tại `/var/data`, và đặt `UPLOAD_DIR=/var/data/uploads`.
6. Health check path gợi ý: `/api/provinces`.
7. Deploy và kiểm tra `https://your-backend.onrender.com/api/provinces`.

---

## 4. Deploy frontend lên Vercel

1. Vercel → **Add New Project** → import repo GitHub.
2. Cấu hình:
   - **Root Directory:** `real-estate-frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Thêm Environment Variable:

| Biến | Giá trị |
|---|---|
| `VITE_API_URL` | `https://your-backend.onrender.com` |

4. Deploy.
5. Lấy domain Vercel, quay lại Render cập nhật `CORS_ALLOWED_ORIGINS` rồi redeploy backend.

> Nếu dùng Preview Deployment của Vercel, có thể thêm `https://*.vercel.app` vào `CORS_ALLOWED_ORIGINS`.

---

## 5. Kiểm tra sau deploy

- [ ] Mở frontend, đăng nhập được cả 3 role.
- [ ] Tìm kiếm, lọc giá, phân trang hoạt động.
- [ ] Upload ảnh và ảnh hiển thị sau khi redeploy (nếu dùng disk/Cloudinary).
- [ ] Tạo tin → duyệt tin ở admin.
- [ ] Ví tiền, mua gói VIP.
- [ ] Nạp tiền VNPay sandbox (nếu cấu hình).
- [ ] Không có lỗi CORS trong Console.
- [ ] Responsive mobile.

---

## 6. Lỗi thường gặp

| Lỗi | Nguyên nhân | Cách xử lý |
|---|---|---|
| 403 khi gọi API admin | Thiếu JWT hoặc sai role | Đăng nhập ADMIN, gửi `Authorization: Bearer <token>` |
| CORS error | Domain frontend chưa có trong `CORS_ALLOWED_ORIGINS` | Cập nhật env và redeploy backend |
| Ảnh upload mất sau redeploy | Render xóa filesystem tạm | Dùng persistent disk hoặc Cloudinary |
| Backend cold start | Free tier Render sleep | Chờ 30–60 giây hoặc dùng gói trả phí |
| VNPay lỗi chữ ký | Sai `VNPAY_HASH_SECRET` | Kiểm tra lại sandbox secret |
