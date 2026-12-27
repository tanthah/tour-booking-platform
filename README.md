# TourGo — Nền tảng Đặt và Quản lý Tour Du lịch

**TourGo** là hệ thống web đặt và quản lý tour du lịch toàn diện theo kiến trúc **Modular Monolith** (Node.js/Express + MongoDB + Socket.IO) kết hợp ứng dụng **React SPA** duy nhất phục vụ đồng thời hai phân hệ độc lập:

- **Website Khách hàng (`/*`):** tìm kiếm tour, xem lịch khởi hành theo chỗ trống thực tế, giỏ tour, đặt tour, thanh toán trực tuyến ZaloPay, theo dõi hành trình GPS thời gian thực, album ảnh cá nhân và thiệp điện tử kỷ niệm.
- **Website Quản trị (`/admin/*`):** quản lý tour, đợt khởi hành, đơn hàng, giao dịch, quy trình duyệt hủy/hoàn tiền 2 bước, điều phối hành trình & hướng dẫn viên, chiến dịch email, tin tức CMS, phân quyền RBAC v2.0 theo phòng ban và nhật ký kiểm toán.

---

## Mục lục

- [Tính năng nổi bật](#tính-năng-nổi-bật)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Kiến trúc & Cấu trúc thư mục](#kiến-trúc--cấu-trúc-thư-mục)
- [Quy tắc nghiệp vụ & Bảo mật cốt lõi](#quy-tắc-nghiệp-vụ--bảo-mật-cốt-lõi)
- [Hướng dẫn cài đặt & Khởi chạy](#hướng-dẫn-cài-đặt--khởi-chạy)
- [Cấu hình biến môi trường](#cấu-hình-biến-môi-trường)
- [Tổng quan API & Realtime](#tổng-quan-api--realtime)
- [Kiểm thử & Build](#kiểm-thử--build)

---

## Tính năng nổi bật

### 1. Phân hệ Khách hàng (`/*`)
- **Tài khoản & Xác thực:** Đăng ký, xác thực OTP 6 chữ số qua email, đăng nhập, quên/đổi mật khẩu dạng modal; quản lý hồ sơ đa tab (thông tin cá nhân, đổi mật khẩu, đơn hàng, hành trình, thiệp & ảnh kỷ niệm, yêu thích, thông báo).
- **Khám phá & Đánh giá Tour:** Trang chủ động (banner, điểm đến nổi bật, tour nổi bật), lọc/tìm kiếm tour, xem lịch khởi hành theo số chỗ còn lại, danh sách yêu thích (Wishlist), đánh giá kèm tải ảnh.
- **Giỏ tour, Khuyến mãi & Đặt tour:** Giỏ tour lưu theo tài khoản, gợi ý & áp dụng mã giảm giá, đặt tour kiểm soát sức chứa thực tế và giữ chỗ tạm trong 30 phút.
- **Thanh toán ZaloPay:** Hỗ trợ đặt cọc **30%**, thanh toán phần còn lại hoặc thanh toán **100%** với mã QR có bộ đếm ngược **15 phút** và đối soát trạng thái tự động.
- **Hủy tour & Hoàn tiền:** Ước tính phí hủy tự động theo số ngày còn lại trước khởi hành, gửi yêu cầu hủy và theo dõi tiến trình hoàn tiền (SLA 7 ngày).
- **Hành trình thực tế (GPS/Bản đồ):** Theo dõi tiến độ các điểm dừng trên bản đồ Leaflet (OpenStreetMap) và nhận thông báo cập nhật lịch trình thời gian thực qua Socket.IO.
- **Album ảnh & Thiệp điện tử:** Chỉ xem và tải (đơn lẻ hoặc file ZIP) những ảnh được nhân viên gắn riêng cho mình; xem thiệp kỷ niệm sau chuyến đi.
- **Tin tức, Hỗ trợ & Thông báo:** Đọc tin tức du lịch, trang thông tin CMS (Markdown), FAQ, gửi liên hệ hỗ trợ, đăng ký nhận bản tin (Newsletter) và chuông thông báo realtime kèm âm thanh.

### 2. Phân hệ Quản trị (`/admin/*`)
- **Dashboard:** Thống kê tổng quan doanh thu, biểu đồ doanh thu, đơn hàng, khách hàng và tour.
- **Quản lý Tour & Lịch khởi hành:** CRUD tour, danh mục, lịch trình chi tiết, quản lý đợt khởi hành, theo dõi tiến độ chỗ ngồi và cảnh báo gần hết chỗ.
- **Vận hành Đơn hàng & Tài chính:** Quản lý đơn đặt tour, hồ sơ khách hàng, đối soát/đồng bộ giao dịch ZaloPay, duyệt hủy tour 2 bước (nhân viên kiểm tra → quản trị duyệt & xử lý hoàn tiền).
- **Khuyến mãi, Đánh giá & Nội dung:** Tạo mã giảm giá theo phạm vi/lô, báo cáo & xuất CSV; kiểm duyệt/phản hồi đánh giá; quản lý tin tức (quy trình gửi duyệt → duyệt → xuất bản + so sánh phiên bản); quản lý banner, điểm đến nổi bật, FAQ, trang hỗ trợ CMS và liên hệ.
- **Điều phối Hành trình & Hướng dẫn viên:** Gán hướng dẫn viên, cập nhật trạng thái điểm dừng, tìm kiếm địa điểm (Photon Geocoding), kéo thả sắp xếp điểm dừng (`@dnd-kit`), bắt buộc nhập lý do & lưu nhật ký khi điều chỉnh lịch trình.
- **Album & Thiệp kỷ niệm:** Tải ảnh theo đợt khởi hành, gắn ảnh riêng cho từng khách, tạo → duyệt → xuất bản thiệp điện tử và gửi email thông báo.
- **Chiến dịch Email & Bản tin:** Soạn thảo, xem trước trực tiếp, gửi thử, chạy chiến dịch gửi hàng loạt qua hàng đợi worker theo lô kèm Quota Guard, sổ cái log gửi email và quản lý người đăng ký Newsletter.
- **Nhân sự, RBAC v2.0 & Kiểm toán:** Quản lý nhân viên, gửi link đặt mật khẩu 48h, quản lý phòng ban với **67 khóa quyền** (trần quyền phòng ban, gói gợi ý, ngoại lệ `ALLOW`/`DENY`), giao diện Trưởng phòng quản lý nhóm và Nhật ký kiểm toán bất biến (Audit Logs).

### 3. Tác vụ nền tự động (Scheduler — 8 Job)
Backend tích hợp bộ lập lịch nội bộ tại `backend/src/infrastructure/scheduler/`:
1. `expire-payment`: Hết hạn mã QR quá 15 phút, giải phóng chỗ giữ tạm, hoàn mã giảm giá và thông báo khách.
2. `expire-order`: Chuyển các đơn quá hạn thanh toán sang trạng thái xử lý phù hợp và thông báo nhân viên.
3. `remind-balance-payment`: Nhắc khách thanh toán phần tiền còn lại trước mốc hạn D-16.
4. `remind-departure`: Nhắc lịch khởi hành trước chuyến đi (T-48h → T-24h) qua email & thông báo web.
5. `departure-alert`: Cảnh báo đợt khởi hành gần hết chỗ hoặc sắp khởi hành (< 48h) nhưng chưa có HDV/hành trình.
6. `hide-past-departures`: Tự động đóng các lịch khởi hành đã qua thời gian xuất phát.
7. `open-journey`: Tự động mở trạng thái hành trình vào ngày khởi hành.
8. `email-campaign-worker`: Xử lý hàng đợi gửi chiến dịch email theo lô trên MongoDB.

---

## Công nghệ sử dụng

| Lớp | Công nghệ & Thư viện chính |
| :--- | :--- |
| **Backend** | Node.js, Express (`^4.21`), MongoDB & Mongoose (`^8.7`), Socket.IO (`^4.8`), JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `multer`, `archiver`, `dotenv`, `cors` |
| **Frontend** | React (`^19.2`), Vite (`^8.3`), React Router (`^7.18`), Bootstrap & React-Bootstrap (`^5.3`), Axios, Socket.IO Client, Leaflet & React-Leaflet (`^5.0`), `@dnd-kit`, `lucide-react` |
| **Kiểm thử & Lint** | Node.js Test Runner tự xây dựng (20 suite Backend), Vitest (`^5.1`) + React Testing Library + jsdom (21 file test Frontend), Oxlint (`^1.81`) |
| **Dịch vụ bên ngoài** | **MongoDB** (Local/Atlas), **Cloudinary** (lưu trữ ảnh & âm thanh thông báo), **Resend** (gửi email transactional & hàng loạt qua HTTPS), **ZaloPay OpenAPI** (thanh toán/truy vấn/hoàn tiền/webhook), **OpenStreetMap & Photon Geocoding** (bản đồ & tìm địa điểm) |

---

## Kiến trúc & Cấu trúc thư mục

```text
tourgo/
├── backend/                          # REST API + Socket.IO + Scheduler (Modular Monolith)
│   ├── server.js                     # Entry wrapper gọi src/server.js
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── server.js                 # Khởi động HTTP Server, Socket.IO, MongoDB & Scheduler
│   │   ├── app.js                    # Cấu hình Express, mount /api/*, /api/v1/* & /health
│   │   ├── routes.js                 # Router tổng hợp (/api/*)
│   │   ├── config/                   # Cấu hình hệ thống, hằng số nghiệp vụ & validate env
│   │   ├── common/                   # Middlewares (auth, role, permission, rateLimit, validate), constants, utils
│   │   ├── infrastructure/           # database, mailer (Resend), storage (Cloudinary), zalopay, scheduler, realtime
│   │   └── modules/                  # 25 module nghiệp vụ độc lập
│   │       ├── admin/                ├── albums/               ├── audit/
│   │       ├── auth/                 ├── bookings/             ├── cancellations/
│   │       ├── cart/                 ├── customers/            ├── dashboard/
│   │       ├── departures/           ├── emails/               ├── home/
│   │       ├── journeys/             ├── news/                 ├── notifications/
│   │       ├── payments/             ├── promotions/           ├── rbac/
│   │       ├── reviews/              ├── settings/             ├── staff/
│   │       ├── support/              ├── tours/                ├── upload/
│   │       └── wishlist/
│   └── tests/                        # 20 suite kiểm thử tự động (Unit, Architecture, RBAC, Integration, Concurrency)
│       ├── run_all_tests.js
│       └── setup_tourgo_test.js
│
├── frontend/                         # Ứng dụng React + Vite chứa 2 phân hệ độc lập
│   ├── package.json
│   ├── vite.config.js
│   ├── vitest.config.js
│   ├── vercel.json                   # Cấu hình SPA rewrite khi deploy Vercel
│   ├── .env.example
│   ├── public/                       # Tài nguyên tĩnh & âm thanh thông báo mặc định
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                   # Tách nạp 2 phân hệ bằng React.lazy (/admin/* và /*)
│       ├── config/env.js             # Đọc VITE_API_URL và VITE_SOCKET_URL
│       ├── admin/                    # Phân hệ Quản trị (app, layouts, features, shared, styles, __tests__)
│       ├── customer/                 # Phân hệ Khách hàng (app, layouts, features, shared, styles, __tests__)
│       └── shared/                   # Thành phần dùng chung thuần (Toast UI, utils, __tests__)
│
└── .gitignore
```

---

## Quy tắc nghiệp vụ & Bảo mật cốt lõi

### Quy tắc nghiệp vụ (tập trung tại `backend/src/config/business.config.js`)
- **Đặt tour & Giữ chỗ:** Mỗi đơn chứa tối đa **1 tour**; giữ chỗ tạm **30 phút** cho đơn chưa thanh toán; chặn đặt tour trong vòng **≤ 5 ngày** trước ngày khởi hành.
- **Chính sách thanh toán:**
  - Khởi hành từ **≥ 19 ngày:** cho phép đặt cọc **30%**, hạn thanh toán phần còn lại trước ngày khởi hành **16 ngày (D-16)**.
  - Khởi hành từ **6 – 18 ngày:** bắt buộc thanh toán **100%**.
  - Mã QR ZaloPay có hiệu lực **15 phút**.
- **Biểu phí hủy tour (SLA hoàn tiền 7 ngày):**
  - Trên 20 ngày: **3%** | 16–20 ngày: **25%** | 11–15 ngày: **50%** | 6–10 ngày: **75%** | ≤ 5 ngày: **100%**.
- **Xác thực OTP:** Mã OTP gồm **6 chữ số**, hiệu lực **2 phút**, áp dụng Rate Limiting riêng cho Auth và OTP.

### Bảo mật & Cô lập phân hệ
- **Phân quyền 2 lớp (Default-Deny):** Toàn bộ endpoint `/api/v1/admin/*` đi qua chuỗi `auth.middleware` → `role.middleware` → `permission.middleware`; Frontend Admin dùng `ProtectedRoute`, `PermissionRoute` và `<Can>` đồng bộ với bộ 67 khóa quyền ở Backend.
- **Chống IDOR:** Mọi API dữ liệu riêng tư dưới `/api/v1/customer/*` (đơn hàng, giỏ tour, giao dịch, hành trình, ảnh album cá nhân, thiệp điện tử, thông báo) đều lọc theo `req.user.id` từ JWT đã xác thực.
- **Cô lập phiên & giao diện:** Tách khóa token riêng (`tourgo_customer_token` và `tourgo_admin_token`) khi chạy cùng origin; tách phạm vi CSS (`.customer-root` / `--cust-*` và `.admin-root` / `--admin-*`), không import chéo giữa `admin/` và `customer/`.
- **Webhook ZaloPay:** Không dùng JWT; bắt buộc xác minh chữ ký HMAC bằng `ZALOPAY_KEY2` trước khi cập nhật giao dịch/đơn hàng.

---

## Hướng dẫn cài đặt & Khởi chạy

### Yêu cầu môi trường
- **Node.js** (khuyến nghị phiên bản LTS ≥ 18) và `npm`.
- **MongoDB** (cài đặt cục bộ hoặc MongoDB Atlas).
- Tài khoản & khóa API cho các dịch vụ tích hợp: **Cloudinary**, **Resend**, và **ZaloPay Sandbox** (cần thiết để vượt qua bước kiểm tra biến môi trường fail-fast khi khởi động Backend).

### Bước 1: Clone repository

```bash
git clone https://github.com/tanthah/tour-booking-platform.git
cd tour-booking-platform
```

### Bước 2: Cài đặt và chạy Backend

```bash
cd backend
npm install
```

Tạo file `.env` từ mẫu `.env.example` và điền đầy đủ thông tin:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Khởi chạy server Backend:

```bash
# Chế độ phát triển (tự reload với node --watch)
npm run dev

# Hoặc chạy production
npm start
```

Server mặc định chạy tại `http://localhost:5000`. Kiểm tra trạng thái hoạt động qua endpoint:

```text
GET http://localhost:5000/health
```

### Bước 3: Cài đặt và chạy Frontend

Mở terminal mới tại thư mục gốc dự án:

```bash
cd frontend
npm install
```

Tạo file `.env` từ mẫu `.env.example`:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Khởi chạy Frontend (Vite):

```bash
npm run dev
```

### Địa chỉ truy cập cục bộ
- **Trang Khách hàng:** `http://localhost:5173`
- **Trang Quản trị (Admin / Nhân viên):** `http://localhost:5173/admin`
- **Backend Health Check:** `http://localhost:5000/health`

---

## Cấu hình biến môi trường

### Backend (`backend/.env`)

Server thực hiện kiểm tra **fail-fast** (`backend/src/config/env.validation.js`) khi khởi động và sẽ dừng nếu thiếu các nhóm biến bắt buộc sau:

| Biến môi trường | Bắt buộc | Mô tả |
| :--- | :---: | :--- |
| `PORT` | Không | Cổng HTTP Server (mặc định `5000`) |
| `NODE_ENV` | Không | Môi trường chạy (`development` / `production`) |
| `APP_TIMEZONE` | Không | Múi giờ hệ thống (mặc định `Asia/Ho_Chi_Minh`) |
| `FRONTEND_URL` | **Có** | URL Frontend phục vụ CORS & liên kết trong email (VD: `http://localhost:5173`) |
| `MONGO_URI` | **Có** | Chuỗi kết nối MongoDB |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | **Có** (`JWT_SECRET`) | Khóa ký JWT và thời hạn token (VD: `7d`) |
| `MAIL_PASS` *(hoặc `RESEND_API_KEY`)*, `MAIL_FROM` | **Có** | API key Resend và địa chỉ người gửi |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | **Có** | Thông tin xác thực Cloudinary lưu ảnh/âm thanh |
| `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2`, `ZALOPAY_CALLBACK_URL` | **Có** | Thông tin cổng thanh toán ZaloPay & URL nhận callback |
| `ZALOPAY_CREATE_ENDPOINT`, `ZALOPAY_QUERY_ENDPOINT`, `ZALOPAY_REFUND_ENDPOINT` | Khuyến nghị | Endpoint API ZaloPay (Sandbox hoặc Production) |
| `MAIL_DAILY_LIMIT`, `MAIL_BULK_DAILY_CAP`, `MAIL_RESERVED_FOR_TRANSACTIONAL` | Không | Cấu hình Quota Guard bảo vệ hạn mức email |
| `LEGACY_STAFF_FALLBACK` | Không | Cờ tương thích ngược khi migrate RBAC (`false`) |

> Chi tiết đầy đủ các biến tùy chọn (Rate Limit, TTL log email, thời hạn link mời nhân viên...) xem tại [`backend/.env.example`](backend/.env.example).

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Tổng quan API & Realtime

### REST API
Backend hỗ trợ bộ đường dẫn chuẩn hóa `/api/v1/*` song song với tiền tố tương thích `/api/*`:

| Tiền tố Endpoint | Nhóm chức năng |
| :--- | :--- |
| `/health` | Kiểm tra trạng thái sống của server |
| `/api/v1/auth/*` | Đăng ký, xác thực OTP, đăng nhập, quên/đổi mật khẩu, đặt mật khẩu nhân viên |
| `/api/v1/customer/*` | Hồ sơ, tour, lịch khởi hành, giỏ tour, đặt tour, thanh toán, hủy tour, khuyến mãi, tin tức, đánh giá, hành trình, album, thông báo, yêu thích, hỗ trợ, newsletter |
| `/api/v1/admin/*` | Dashboard, tour, lịch khởi hành, đơn hàng, khách hàng, thanh toán, hủy tour, khuyến mãi, đánh giá, hành trình, hướng dẫn viên, album/thiệp, tin tức, hỗ trợ, phòng ban, quyền, nhân sự, nhóm, audit logs, email, thông báo |
| `/api/v1/categories`, `/api/v1/settings`, `/api/v1/home-banners`, `/api/v1/page-banners`, `/api/v1/featured-destinations`, `/api/v1/upload` | Nhóm tài nguyên dùng chung / tải tệp lên Cloudinary |
| `/api/v1/webhooks/zalopay` | Webhook callback từ ZaloPay (xác minh chữ ký HMAC) |

### Realtime (Socket.IO)
- Xác thực tập trung qua JWT/RBAC middleware duy nhất tại `backend/src/infrastructure/realtime/socket.js`.
- **Notifications Gateway:** Đẩy thông báo tức thời tới từng khách hàng và nhân viên/quản trị viên.
- **Journey Gateway:** Quản lý phòng theo hành trình (`journey:join` / `journey:leave`) để cập nhật trạng thái điểm dừng và tọa độ GPS theo thời gian thực.

---

## Kiểm thử & Build

### Backend (`cd backend`)

```bash
# Chạy 6 suite unit & kiểm tra kiến trúc/API (chạy offline, không cần MongoDB)
npm run test:unit

# Chạy toàn bộ 20 suite (6 unit + 14 integration test cần MongoDB)
npm test
```

Một số script kiểm thử chuyên biệt theo module:

```bash
npm run test:api-v1         # Kiến trúc & định tuyến API v1
npm run test:rbac           # Phân quyền RBAC theo phòng ban
npm run test:order          # Luồng đặt tour & đơn hàng
npm run test:journey        # Luồng hành trình & GPS
npm run test:souvenir       # Album ảnh & thiệp điện tử
npm run test:review         # Đánh giá tour & upload ảnh
npm run test:departure      # Tour & lịch khởi hành
npm run test:edge           # Các trường hợp biên (edge cases)
```

### Frontend (`cd frontend`)

```bash
# Chạy toàn bộ 21 file test Vitest + React Testing Library (kèm bảng tổng hợp)
npm test

# Chạy test ở chế độ watch
npm run test:watch

# Kiểm tra chất lượng mã nguồn với Oxlint
npm run lint

# Build production (tạo thư mục dist/)
npm run build

# Xem trước bản build production
npm run preview
```
