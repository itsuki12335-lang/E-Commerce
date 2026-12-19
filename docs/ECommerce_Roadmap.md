# E-Commerce Backend MVP Roadmap

Lộ trình thực hành dự án Backend E-commerce đầu tay (1 shop, thanh toán COD giả lập), thiết kế từ đầu theo chuẩn thực chiến trước khi vibe-code Frontend ghép vào API thật.

## Stack & Phạm vi MVP (v1)
- **Runtime & Language:** Node.js, Express, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), `tsx watch`
- **Database & ORM:** PostgreSQL (Docker), Prisma ORM + Migration
- **Validation & Security:** Zod, `bcrypt` (hoặc `argon2`), JWT (Access Token), `cors`, `helmet`, `multer`
- **Phạm vi v1 (Không ôm đồm):** Chưa làm Variants (Size/Màu/SKU), Voucher, Flash Sale, thanh toán cổng bên thứ 3 (VNPay/Stripe), Multi-vendor.

## Cấu trúc thư mục mục tiêu (Module-based)

```text
src/
├── config/          # env.ts (validate bằng Zod), prisma.ts
├── middlewares/     # errorHandler.ts, validate.ts, authenticate.ts, authorize.ts, upload.ts
├── utils/           # AppError.ts, jwt.ts, password.ts
├── modules/
│   ├── auth/        # auth.route.ts | auth.controller.ts | auth.service.ts | auth.schema.ts
│   ├── categories/
│   ├── products/
│   ├── cart/
│   └── orders/
├── app.ts           # Cấu hình Express, middlewares, mount routes
└── server.ts        # Kết nối DB -> mở port -> graceful shutdown
```

---

## Milestone 0 — Nền móng & Hạ tầng (~1–2 buổi)

- [ ] Tạo repo mới tách biệt hoàn toàn, cấu hình TypeScript (`strict`, `noUncheckedIndexedAccess`), `tsx watch`, ESLint/Prettier (nếu cần).
- [ ] Viết `docker-compose.yml` chạy PostgreSQL local (volume lưu dữ liệu bền vững).
- [ ] Tách `app.ts` và `server.ts` (kết nối DB thành công mới `app.listen`, lỗi thì `process.exit(1)`, xử lý `SIGTERM`).
- [ ] Tạo `src/config/env.ts` đọc `.env` và validate bằng **Zod** ngay lúc boot (thiếu/sai biến → crash ngay).
- [ ] Xây `AppError` (custom error có `statusCode`), **Global Error Handler** `(err, req, res, next)`, middleware bắt route 404, và `GET /api/v1/health`.

**Kiến thức trọng tâm:** Fail-fast config, tách lớp bootstrap, xử lý lỗi tập trung (không lặp `try/catch` trả `500` rải rác).

**Tiêu chí hoàn thành:**
- Tắt container Postgres thì server không mở port.
- `GET /api/v1/health` trả `200 OK`.
- Gọi route không tồn tại trả `404` JSON đúng format thống nhất.

---

## Milestone 1 — Thiết kế ERD, Schema & Migration (~1–2 buổi)

- [ ] Cài Prisma và khởi tạo `prisma/schema.prisma` với 6 bảng chuẩn hóa:
  - `users`: `id`, `email` (`UNIQUE`), `passwordHash`, `fullName`, `role` (`USER | ADMIN`), `createdAt`, `updatedAt`.
  - `categories`: `id`, `name`, `slug` (`UNIQUE`), `deletedAt`, `createdAt`, `updatedAt`.
  - `products`: `id`, `categoryId` (`FK`), `name`, `slug` (`UNIQUE`), `description`, `price` (`INT` hoặc `DECIMAL`, `>= 0`, không dùng `FLOAT`), `stock` (`INT >= 0`), `imageUrl`, `deletedAt`, `createdAt`, `updatedAt`.
  - `cart_items`: `id`, `userId` (`FK`), `productId` (`FK`), `quantity` (`INT > 0`), `UNIQUE(userId, productId)`.
  - `orders`: `id`, `userId` (`FK`), `status` (`PENDING | CONFIRMED | SHIPPING | DELIVERED | CANCELLED`), `totalAmount`, `shippingAddress`, `phone`, `createdAt`, `updatedAt`.
  - `order_items`: `id`, `orderId` (`FK`), `productId` (`FK`), `productName` *(snapshot)*, `unitPrice` *(snapshot)*, `quantity`.
- [ ] Bổ sung database constraints (`CHECK` cho `stock >= 0`, `price >= 0`, `quantity > 0` nếu cần qua SQL migration).
- [ ] Chạy migration đầu tiên (`prisma migrate dev`).
- [ ] Viết `prisma/seed.ts` nạp sẵn 1 tài khoản `ADMIN`, 1 tài khoản `USER`, vài `Category` và ~10 `Product` mẫu.

**Kiến thức trọng tâm:** Quan hệ SQL 1-n, Foreign Key, Composite Unique Key, Migration, kiểu dữ liệu tiền tệ an toàn.

**Tiêu chí hoàn thành:**
- Prisma Studio / DBeaver hiển thị đủ 6 bảng + dữ liệu seed.
- DB tự báo lỗi khi cố insert trùng `email` hoặc `categoryId` không tồn tại.

---

## Milestone 2 — Auth, Phân quyền (RBAC) & Validation Layer (~2–3 buổi)

- [ ] Viết middleware `validate(schema)` dùng **Zod** kiểm tra `body`, `query`, `params` trước khi vào Controller.
- [ ] Xây các utility `password.ts` (hash/compare bằng `bcrypt`/`argon2`) và `jwt.ts` (sign/verify Access Token).
- [ ] Triển khai Auth endpoints:
  - `POST /api/v1/auth/register` — hash password, tạo user role `USER`, trả `201` (ẩn `passwordHash`), trùng email trả `409 Conflict`.
  - `POST /api/v1/auth/login` — verify password, ký Access Token.
  - `GET /api/v1/auth/me` — trả profile user đang đăng nhập.
- [ ] Viết middleware `authenticate` (đọc `Authorization: Bearer <token>`, verify JWT, gắn `req.user` qua TypeScript Module Augmentation).
- [ ] Viết middleware `authorize(...roles)` (kiểm tra `req.user.role`, sai quyền trả `403 Forbidden`).

**Kiến thức trọng tâm:** Hash vs Encrypt, Stateless JWT, phân biệt `401 Unauthorized` vs `403 Forbidden`, mở rộng type `Express.Request` trong TS.

**Tiêu chí hoàn thành:**
- Sai email hoặc sai password đều trả cùng thông báo `401` (tránh user enumeration).
- Thiếu token / token hỏng / token hết hạn trả `401`.
- User thường (`USER`) gọi route cần quyền `ADMIN` trả `403`.

---

## Milestone 3 — Catalog (`Category` & `Product`), Filter & Upload Ảnh (~3–4 buổi)

- [ ] CRUD `Category`:
  - `GET /api/v1/categories` (Public, loại bỏ bản ghi đã soft delete).
  - `POST /api/v1/categories`, `PATCH /api/v1/categories/:id`, `DELETE /api/v1/categories/:id` (`ADMIN`, soft delete bằng `deletedAt`).
- [ ] CRUD `Product`:
  - `GET /api/v1/products` (Public): kết hợp `search`, `categoryId`, `minPrice`, `maxPrice`, `sort` (`price_asc`, `price_desc`, `newest`), `page`, `limit` + trả kèm `meta: { page, limit, total, totalPages }`.
  - `GET /api/v1/products/:id` (Public, trả kèm thông tin `category`).
  - `POST /api/v1/products`, `PATCH /api/v1/products/:id`, `DELETE /api/v1/products/:id` (`ADMIN`, soft delete).
- [ ] Upload ảnh sản phẩm:
  - `POST /api/v1/products/:id/image` (`ADMIN`) dùng `multer`: đổi tên UUID, whitelist `jpeg/png/webp`, giới hạn `fileSize`, serve static thư mục `uploads/`.
  - Tách interface lưu trữ gọn để sau này đổi sang S3/R2 không phải sửa Controller.

**Kiến thức trọng tâm:** Dynamic query builder trong Prisma (`where`, `orderBy`, `include`), `Promise.all` cho `findMany` + `count`, bảo mật upload file.

**Tiêu chí hoàn thành:**
- Lọc kết hợp nhiều điều kiện cùng lúc trả đúng `data` lẫn `meta.total`.
- Sản phẩm hoặc danh mục đã xóa mềm không xuất hiện ở public API.
- Upload file sai định dạng (`.exe`, `.svg`...) hoặc vượt dung lượng bị chặn `400`.

---

## Milestone 4 — Giỏ hàng (`Cart`) (~1–2 buổi)

> Mọi route đều yêu cầu `authenticate`; luôn lấy `userId` từ `req.user`, tuyệt đối không tin `userId` trong body.

- [ ] `GET /api/v1/cart` — trả danh sách item kèm giá/tên sản phẩm mới nhất và tổng tiền tạm tính.
- [ ] `POST /api/v1/cart/items` (`{ productId, quantity }`) — thêm mới hoặc cộng dồn số lượng (`upsert` theo `UNIQUE(userId, productId)`); chặn nếu sản phẩm không tồn tại/đã xóa mềm hoặc tổng số lượng vượt `stock`.
- [ ] `PATCH /api/v1/cart/items/:productId` — cập nhật số lượng (kiểm tra `stock`).
- [ ] `DELETE /api/v1/cart/items/:productId` và `DELETE /api/v1/cart` — xóa 1 món hoặc dọn sạch giỏ.

**Kiến thức trọng tâm:** `upsert` theo composite unique key, nguyên tắc Ownership (chống lỗi bảo mật IDOR).

**Tiêu chí hoàn thành:**
- Thêm/sửa số lượng vượt `stock` trả `400`.
- User A không thể xem hay tác động vào giỏ hàng của User B.

---

## Milestone 5 — Đặt hàng, Transaction & Vòng đời đơn hàng (~3–4 buổi)

> Trọng tâm của toàn bộ dự án.

- [ ] `POST /api/v1/orders` (User Checkout): chỉ nhận `shippingAddress`, `phone` từ client (**không nhận `price` hay `totalAmount` từ client**). Gói toàn bộ vào **1 `prisma.$transaction`**:
  1. Đọc `cart_items` của user (rỗng → trả `400`).
  2. Trừ kho có điều kiện cho từng sản phẩm (`where: { id, deletedAt: null, stock: { gte: qty } }`, `decrement: qty`). Nếu bất kỳ món nào `count === 0` → throw lỗi để **rollback toàn bộ transaction**.
  3. Tạo `orders` + `order_items` (lưu **snapshot** `productName`, `unitPrice` tại thời điểm đặt hàng).
  4. Xóa sạch `cart_items` của user.
- [ ] Xem & hủy đơn (User):
  - `GET /api/v1/orders` — danh sách đơn của chính mình (có phân trang).
  - `GET /api/v1/orders/:id` — kiểm tra đúng chủ đơn (hoặc `ADMIN`).
  - `PATCH /api/v1/orders/:id/cancel` — chỉ cho hủy khi đang `PENDING`; gói trong transaction để đổi status → `CANCELLED` + **hoàn lại `stock`**.
- [ ] Quản lý đơn (Admin):
  - `GET /api/v1/admin/orders` — lọc theo `status`, phân trang.
  - `PATCH /api/v1/admin/orders/:id/status` — kiểm tra bảng chuyển trạng thái hợp lệ (`PENDING → CONFIRMED → SHIPPING → DELIVERED`, chặn nhảy cóc/quay ngược; nếu hủy từ `PENDING`/`CONFIRMED` phải hoàn kho).

**Kiến thức trọng tâm:** Database Transaction (ACID), chống race condition (bán âm kho), Snapshot dữ liệu tài chính, State Machine.

**Tiêu chí hoàn thành:**
- Đặt hàng xong: giỏ trống, `stock` giảm đúng; sau đó sửa giá sản phẩm trong DB thì đơn cũ vẫn giữ nguyên giá lúc mua.
- Giỏ có 2 món, món 2 vượt `stock` → checkout thất bại và **món 1 không bị trừ kho**.
- Hủy đơn `PENDING` → `stock` hoàn lại đủ; cố hủy lại lần 2 hoặc hủy đơn đã `DELIVERED` → bị chặn `400`.

---

## Milestone 6 — Đóng gói & Chuẩn bị ghép Frontend (~1 buổi)

- [ ] Cấu hình `cors` đúng origin Frontend (không để `*` kèm credentials), thêm `helmet` và request logger.
- [ ] Viết file `docs/API_CONTRACT.md` ghi rõ từng endpoint, headers, request body/query mẫu, response mẫu và các status code trả về.
- [ ] Chạy kiểm thử lại trọn bộ 1 luồng từ Register → Login → Browse/Filter → Add to Cart → Checkout → Cancel/Update Status trên Postman không lỗi.
- [ ] Chuyển sang giai đoạn vibe-code Frontend gọi trực tiếp vào API thật.
