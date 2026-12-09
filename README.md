# Real Estate Exchange

Nền tảng giao dịch bất động sản full-stack: tìm kiếm/đăng tin, quản lý dự án, ví điện tử, gói VIP và khu vực quản trị.

> **Live demo:** https://real-estate-exchange-two.vercel.app  
> **Backend API:** https://real-estate-api-4r8u.onrender.com  
> **Tài khoản demo:** xem mục [Tài khoản demo](#tài-khoản-demo)
>
> Backend chạy trên Render Free nên có thể sleep; request đầu tiên có thể chậm ~50 giây.

---

## Tính năng chính

### Người dùng
- Đăng ký / đăng nhập bằng JWT, phân quyền CUSTOMER / HOME_SELLER / ADMIN.
- Tìm kiếm bất động sản theo từ khóa, loại, nhu cầu, tỉnh/huyện/xã/đường, khoảng giá và diện tích.
- Xem chi tiết, thêm vào giỏ hàng, đăng tin và chỉnh sửa tin của mình.
- Quản lý tin đã đăng, thùng rác (xóa mềm), hồ sơ cá nhân.
- Ví tiền: nạp tiền, mua gói VIP, xem lịch sử giao dịch.
- Thông báo khi tin/dự án được duyệt hoặc bị từ chối.
- Responsive trên mobile, tablet và desktop.

### Quản trị
- Dashboard, quản lý bất động sản và duyệt tin.
- Quản lý dự án, khách hàng, nhân viên, danh mục địa lý.
- Quản lý ví, giao dịch, gói VIP và subscription.
- Quản lý tin nhắn liên hệ, thùng rác.

---

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, Bootstrap 5 |
| Backend | Java 17, Spring Boot 4, Spring Security, JWT, JPA/Hibernate |
| Database | MySQL 8 / TiDB Cloud Starter (MySQL-compatible) |
| Thanh toán | VNPay sandbox |
| Deploy | Vercel (frontend), Render (backend), TiDB Cloud/Railway (database) |

---

## Kiến trúc

```
React SPA (Vercel)
        │  HTTPS + JWT
        ▼
Spring Boot REST API (Render)
        │
        ├── TiDB Cloud / MySQL (Aiven/Railway)
        └── Uploads (ảnh demo bundled trong Docker image)
```

---

## Ảnh demo

| Trang chủ | Danh sách bất động sản |
|---|---|
| ![Trang chủ](docs/screenshots/home.png) | ![Danh sách bất động sản](docs/screenshots/properties.png) |

![Quản trị bất động sản](docs/screenshots/admin.png)

---

## Chạy local

### 1. Database
```bash
docker compose up -d
mysql -h 127.0.0.1 -P 3309 -u root -p home_24h < home_24h.sql
mysql -h 127.0.0.1 -P 3309 -u root -p home_24h < database/search_collation.sql
```

### 2. Backend
```bash
cd real-estate-backend
export DB_PASSWORD=your-password
export JWT_SECRET=your-secret-at-least-32-bytes
export VNPAY_HASH_SECRET=your-vnpay-secret
./mvnw spring-boot:run
```
API chạy tại `http://localhost:8080`.

### 3. Frontend
```bash
cd real-estate-frontend
npm install
npm run dev
```
Mở `http://localhost:5173`.

> Có thể copy `.env.example` thành `.env` và chỉnh `VITE_API_URL` nếu backend chạy ở địa chỉ khác.

---

## Biến môi trường

Xem file [`.env.example`](./.env.example). Các biến quan trọng:

| Biến | Mô tả |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Kết nối MySQL |
| `JWT_SECRET` | Khóa ký JWT, tối thiểu 32 byte |
| `CORS_ALLOWED_ORIGINS` | Domain frontend được gọi API |
| `UPLOAD_DIR` | Thư mục lưu ảnh upload |
| `VNPAY_*` | Cấu hình VNPay sandbox |
| `VITE_API_URL` | Địa chỉ backend khi build frontend |

---

## Tài khoản demo

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| ADMIN | `andrew` | `1234` |
| HOME_SELLER | `janet` | `1234` |
| CUSTOMER | `nancy` | `1234` |

> Đổi mật khẩu hoặc tạo tài khoản riêng trước khi public nếu dữ liệu không phải demo.

---

## Cấu trúc thư mục

```
.
├── real-estate-frontend/   # React + Vite
├── real-estate-backend/    # Spring Boot
├── database/               # Script SQL bổ sung
├── docker-compose.yml      # MySQL local
└── DEPLOY.md               # Hướng dẫn deploy Vercel + Render
```

---

## API & Postman

- Backend có các nhóm API: auth, real-estates, projects, customers, employees, wallet, VIP, notifications, admin.
- Có thể import Postman collection và đăng nhập để lấy JWT trước khi gọi API admin.

---

## Hạn chế / hướng phát triển

- Nạp tiền demo và VNPay sandbox chỉ phục vụ mục đích học tập.
- Free tier backend có thể cold start chậm.
- Có thể bổ sung Redis cache, WebSocket thông báo realtime và CI/CD nâng cao.

---

## License

MIT
