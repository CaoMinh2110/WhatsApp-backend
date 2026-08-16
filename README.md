# WhatsApp Backend (NestJS)

Backend chat app realtime: lưu trữ tin nhắn (text + media), chat 1-1/group, đăng nhập bằng số điện thoại, realtime qua Socket.io, push notification cho Android qua Firebase Cloud Messaging (FCM). Dự án ở giai đoạn dev, **chưa có cơ chế bảo mật/authentication token**.

## Tech stack

- **Framework:** NestJS (TypeScript)
- **Database:** MariaDB (chạy qua Docker)
- **ORM:** TypeORM v1
- **Realtime:** Socket.io
- **Push notification:** Firebase Cloud Messaging (firebase-admin v14)

## Yêu cầu môi trường

- Node.js 18+
- Docker + Docker Compose
- 1 project Firebase đã bật Cloud Messaging (để lấy service account key)

## 1. Cài đặt

```bash
git clone <repo-url>
cd whatsapp-backend
npm install
```

## 2. Khởi động MariaDB bằng Docker

```bash
docker-compose up -d
```

Kiểm tra container đã chạy:

```bash
docker ps
```

## 3. Cấu hình biến môi trường

Tạo file `.env` ở thư mục gốc (copy từ `.env.example` nếu có):

```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=chat_user
DB_PASSWORD=chat_pass123
DB_DATABASE=chat_db

FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
```

## 4. Cấu hình Firebase (để push notification hoạt động)

1. Vào [Firebase Console](https://console.firebase.google.com) → chọn project → bật **Cloud Messaging**
2. **Project Settings → Service Accounts → Generate new private key** → tải file JSON về
3. Đặt file vào gốc project, đặt tên đúng theo `FIREBASE_SERVICE_ACCOUNT_PATH` trong `.env` (mặc định `firebase-service-account.json`)

## 5. Chạy dự án

```bash
npm run start:dev
```

Nếu chạy đúng, TypeORM sẽ tự động tạo toàn bộ bảng trong MariaDB (do `synchronize: true`, chỉ dùng cho môi trường dev).

Server chạy ở `http://localhost:3000`.
