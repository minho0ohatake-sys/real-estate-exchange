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

## 2. Tạo database MySQL

Ví dụ với Aiven:

1. Tạo service MySQL 8 (plan Free).
2. Lấy `host`, `port`, `user`, `password`, database (Aiven thường là `defaultdb`).
3. Export database **hiện tại** từ máy local:

```bash
mysqldump -h 127.0.0.1 -P 3309 -u root -p \
  --single-transaction --quick --no-tablespaces \
  --default-character-set=utf8mb4 \
  home_24h > home_24h_current.sql
```

4. Import lên cloud:

```bash
mysql -h HOST -P PORT -u USER -p \
  --default-character-set=utf8mb4 \
  --ssl-mode=REQUIRED \
  DB_NAME < home_24h_current.sql

mysql -h HOST -P PORT -u USER -p \
  --ssl-mode=REQUIRED \
  DB_NAME < database/search_collation.sql
```

> Không dùng file `home_24h.sql` cũ trong repo: file đó là dump 2022, thiếu các bảng mới như `wallets`, `notifications`, `vip_packages` và các cột `approval_status`, `is_deleted`.

Ghi lại `DB_URL` dạng:

```
jdbc:mysql://HOST:PORT/DB_NAME?useSSL=true&requireSSL=true&serverTimezone=Asia/Ho_Chi_Minh&allowPublicKeyRetrieval=true
```

> File dump chứa dữ liệu khách hàng, không commit lên GitHub.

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
