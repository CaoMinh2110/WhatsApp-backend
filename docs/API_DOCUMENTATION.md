# Frontend API Documentation

Tài liệu này dành cho frontend để tích hợp với backend WhatsApp-like API. Mục tiêu là giúp FE biết request/response chính xác, shape dữ liệu và flow xử lý.

## 1. Base URL

```text
http://localhost:3000
```

Nếu dùng environment khác, thay bằng domain tương ứng.

---

## 2. Response chuẩn

Hầu hết endpoint trả về:

- object đơn: `{ ... }`
- array: `[ { ... }, { ... } ]`
- hoặc lỗi dạng NestJS:

```json
{
  "message": "User không tồn tại",
  "error": "Not Found",
  "statusCode": 404
}
```

Lưu ý:

- `createdAt`, `updatedAt`, `lastMessageAt` thường là ISO datetime string.
- `null` có thể xuất hiện cho các field không bắt buộc.

---

## 3. User model

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "dob": "2000-01-15",
  "description": "Xin chào",
  "status": null,
  "country": "+84",
  "phone": "0987654321",
  "userType": "inactivate",
  "twoFactorEnabled": false,
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

### Ý nghĩa các trường

- `firstName`: tên của user
- `lastName`: họ / tên đệm
- `country`: mã quốc gia, ví dụ `+84`, `VN`
- `phone`: số điện thoại, unique với `country`
- `userType`: `'used' | 'guest' | 'inactivate'` — trạng thái user
  - `used`: user đã dùng app
  - `guest`: user được invite nhưng chưa tạo tài khoản
  - `inactivate`: user đã tạo tài khoản nhưng chưa xác thực
- `twoFactorEnabled`: bật xác thực 2 bước

---

## 4. Auth flow

### 4.1 Đăng ký user

Endpoint:

```http
POST /auth/register
```

Request body:

```json
{
  "firstName": "Nguyễn",
  "lastName": "An",
  "dob": "2000-01-15",
  "description": "Xin chào",
  "country": "+84",
  "phone": "0987654321"
}
```

Response thành công:

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "dob": "2000-01-15",
  "description": "Xin chào",
  "status": null,
  "country": "+84",
  "phone": "0987654321",
  "activate": false,
  "twoFactorEnabled": false,
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

Lỗi thường gặp:

```json
{
  "message": "User đã tồn tại",
  "error": "Bad Request",
  "statusCode": 400
}
```

---

**Frontend Integration: Conversations & Messages**

- **Base rules**:
  - All endpoints return JSON.
  - `createdAt` and `lastMessageAt` are ISO timestamps.
  - Conversation list is ordered by `lastMessageAt` DESC on backend.

- **Conversations**
  - GET /conversations?userId={userId}
    - Query: `userId` (required)
    - Returns: array of Conversation with `members` and `lastMessage` (if any).
    - Example request:
      ```bash
      curl "http://localhost:3000/conversations?userId=1"
      ```
    - Example response (one item):
      ```json
      {
        "id": 12,
        "isGroup": false,
        "groupName": null,
        "description": "Nhóm công việc",
        "lastMessageId": 100,
        "lastMessagePreview": "Đã gửi hình ảnh",
        "lastMessageAt": "2026-08-13T09:20:00.000Z",
        "createdAt": "2026-08-10T08:00:00.000Z",
        "members": [/* ConversationMember objects */]
      }
      ```

  - GET /conversations/:id
    - Params: `id` (conversation id)
    - Returns: Conversation object with `members` and `lastMessage` relation expanded.

  - POST /conversations
    - Body: use `CreateConversationDto` described earlier (supports `inviteToApp` and `stringSMS`).
    - Creates conversation, adds members and returns created conversation (includes members list).

  - POST /conversations/one-to-one
    - Body: `{ "userAId": x, "userBId": y }` — returns existing or newly created 1-1 conversation.

  - POST /conversations/:id/members
    - Body: `{ "userId": <id> }` — adds member and returns the ConversationMember object.

- **Messages**
  - POST /messages
    - Body: `CreateMessageDto` { `conversationId`, `senderId`, `content?`, `mediaUrl?`, `mediaType?` }
    - On success backend returns saved Message and updates Conversation denormalized fields (`lastMessageId`, `lastMessagePreview`, `lastMessageAt`).
    - Example request:
      ```bash
      curl -X POST http://localhost:3000/messages \
        -H "Content-Type: application/json" \
        -d '{"conversationId":12,"senderId":1,"content":"Hello"}'
      ```

  - GET /messages?conversationId={id}&limit={n}&beforeId={id}
    - Query params:
      - `conversationId` (required)
      - `limit` optional (default 30)
      - `beforeId` optional — return messages with `id < beforeId` (used for "load more").
    - Response: array of messages ordered from oldest→newest (server returns ascending time).
    - Example:
      ```bash
      curl "http://localhost:3000/messages?conversationId=12&limit=50"
      ```

  - POST /messages/seen
    - Body: `MarkSeenDto` { `conversationId`, `userId`, `lastMessageId?` }
    - Marks messages as seen for the user (updates ConversationMember.lastReadMessageId and lastReadAt), returns updated ConversationMember.

- **Realtime notes (recommended for FE)**
  - The repository contains a `chat-gateway` for WebSocket; use it to receive real-time incoming messages and presence updates.
  - Use REST endpoints above for initial data load and pagination; rely on WebSocket events for live updates and to update UI immediately.

- **Pagination & ordering**
  - Always render conversations ordered by `lastMessageAt` (backend already orders lists this way).
  - For message history implement "infinite scroll" using `beforeId` and `limit`. The API returns messages in chronological order (old → new), so append to top when loading older messages.

- **Error handling**
  - 400: validation error — read `message` field for details.
  - 404: resource not found.
  - 500: server error.

If you want, tôi có thể tách phần này ra file riêng `docs/messages-conversations.md` và thêm curl snippets để FE copy-paste nhanh.

### 4.2 Đăng nhập / authenticate

Endpoint:

```http
POST /auth/authenticate
```

Request body:

```json
{
  "country": "+84",
  "phone": "0987654321"
}
```

Response khi 2FA đang tắt:

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "dob": "2000-01-15",
  "description": "Xin chào",
  "status": null,
  "country": "+84",
  "phone": "0987654321",
  "activate": false,
  "twoFactorEnabled": false,
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

Response khi 2FA đang bật:

```json
{
  "twoFactorRequired": true,
  "expiresAt": "2026-08-12T10:15:30.000Z"
}
```

Nếu không tìm thấy user:

```json
{
  "message": "User không tồn tại",
  "error": "Not Found",
  "statusCode": 404
}
```

---

### 4.3 Tìm user theo country + phone

Endpoint:

```http
POST /auth/find-user
```

Body:

```json
{
  "country": "+84",
  "phone": "0987654321"
}
```

Response:

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "country": "+84",
  "phone": "0987654321",
  "activate": false,
  "twoFactorEnabled": false,
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

Hoặc `null` nếu chưa có user.

---

### 4.4 Tìm nhiều user cùng lúc

Endpoint:

```http
POST /auth/find-users
```

Body:

```json
{
  "users": [
    { "country": "+84", "phone": "0987654321" },
    { "country": "+84", "phone": "0912345678" }
  ]
}
```

Response:

```json
[
  {
    "id": 1,
    "firstName": "Nguyễn",
    "lastName": "An",
    "country": "+84",
    "phone": "0987654321",
    "activate": false,
    "twoFactorEnabled": false
  },
  {
    "id": 2,
    "firstName": "Lê",
    "lastName": "Bình",
    "country": "+84",
    "phone": "0912345678",
    "activate": false,
    "twoFactorEnabled": false
  }
]
```

---

### 4.5 Xác thực mã 2FA

Endpoint:

```http
POST /auth/verify-2fa
```

Body:

```json
{
  "userId": 1,
  "code": "123456"
}
```

Response thành công:

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "country": "+84",
  "phone": "0987654321",
  "twoFactorEnabled": true
}
```

Lỗi:

```json
{
  "message": "Mã 2FA không hợp lệ",
  "error": "Bad Request",
  "statusCode": 400
}
```

---

### 4.6 Bật / tắt 2FA

Endpoint:

```http
PATCH /auth/two-factor
```

Body:

```json
{
  "userId": 1,
  "enabled": true
}
```

Response:

```json
{
  "id": 1,
  "firstName": "Nguyễn",
  "lastName": "An",
  "twoFactorEnabled": true
}
```

---

## 5. Users endpoints

### 5.1 Tạo user trực tiếp

```http
POST /users
```

Body:

```json
{
  "firstName": "Nguyễn",
  "lastName": "An",
  "country": "+84",
  "phone": "0909090909",
  "dob": "2000-01-01",
  "description": "Frontend user"
}
```

Response:

```json
{
  "id": 10,
  "firstName": "Nguyễn",
  "lastName": "An",
  "country": "+84",
  "phone": "0909090909",
  "activate": false,
  "twoFactorEnabled": false,
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

### 5.2 Lấy tất cả user

```http
GET /users
```

### 5.3 Lấy user theo id

```http
GET /users/:id
```

---

## 6. Device token

### 6.1 Đăng ký FCM token

```http
POST /device-tokens
```

Body:

```json
{
  "userId": 1,
  "fcmToken": "abcd1234"
}
```

### 6.2 Xóa token

```http
DELETE /device-tokens/:token
```

---

## 7. Conversations

### 7.1 Tạo conversation

```http
POST /conversations
```

Body:

```json
{
  "isGroup": false,
  "groupName": null,
  "memberIds": [1, 2],
  "creatorId": 1
}
```

### 7.2 Tạo hoặc lấy 1-1 chat

```http
POST /conversations/one-to-one
```

Body:

```json
{
  "userAId": 1,
  "userBId": 2
}
```

### 7.3 Lấy conversations của user

```http
GET /conversations?userId=1
```

### 7.4 Lấy chi tiết conversation

```http
GET /conversations/:id
```

### 7.5 Thêm thành viên vào conversation

```http
POST /conversations/:id/members
```

Body:

```json
{
  "userId": 3
}
```

---

## 8. Messages

### 8.1 Gửi tin nhắn

```http
POST /messages
```

Body:

```json
{
  "conversationId": 1,
  "senderId": 2,
  "content": "Xin chào!",
  "mediaUrl": null,
  "mediaType": null
}
```

Response:

```json
{
  "id": 12,
  "conversationId": 1,
  "senderId": 2,
  "content": "Xin chào!",
  "mediaUrl": null,
  "mediaType": null,
  "createdAt": "2026-08-12T10:04:00.000Z"
}
```

### 8.2 Lấy tin nhắn theo conversation

```http
GET /messages?conversationId=1&limit=30&beforeId=120
```

### 8.3 Đánh dấu đã xem

```http
POST /messages/seen
```

Body:

```json
{
  "conversationId": 1,
  "userId": 2,
  "lastMessageId": 12
}
```

---

## 9. Call history model

Entity `Call` có 3 loại:

- `outgoing`
- `incoming`
- `missed`

```json
{
  "id": 1,
  "userId": 2,
  "type": "outgoing",
  "phone": "+84987654321",
  "contactName": "Nguyễn An",
  "durationSeconds": 120,
  "note": "Call from app",
  "startedAt": "2026-08-12T09:00:00.000Z",
  "endedAt": "2026-08-12T09:02:00.000Z",
  "createdAt": "2026-08-12T09:00:00.000Z"
}
```

Lưu ý cho FE:

- `type` dùng để filter lịch sử cuộc gọi
- `phone` có thể null nếu gọi tới số lưu trong danh bạ chưa đồng bộ
- `missed` thường không có `durationSeconds`

---

## 10. Frontend notes

### Luồng login đầu tiên

Khi người dùng đăng nhập lần đầu và gửi danh sách số điện thoại, FE có thể dùng flow này:

1. Gửi `POST /auth/find-users` với mảng `{ country, phone }`
2. Với mỗi số chưa tồn tại trong hệ thống, tạo user mới theo logic backend
3. User mới được tạo với:

- `userType = 'guest'` (pre-created) hoặc `userType = 'inactivate'` (đăng ký nhưng chưa xác thực)
- `firstName = phone`
- `lastName = ''`

4. Sau đó FE cho phép user điền thông tin cá nhân thực tế; khi hoàn tất đăng ký/kích hoạt, backend sẽ set `userType = 'used'`.

### Tên hiển thị

Không dùng `user.name` nữa. Tên hiển thị nên build như sau:

```ts
const displayName =
  [user.firstName, user.lastName].filter(Boolean).join(' ') || user.phone;
```

### 2FA

Khi `authenticate` trả về `{ twoFactorRequired: true, expiresAt }`, FE phải route sang màn hình nhập mã OTP.

---

## 11. Quick examples

### Login with phone number

```ts
const payload = {
  country: '+84',
  phone: '0987654321',
};

const res = await fetch(`${baseUrl}/auth/authenticate`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
```

### Build display name

```ts
const user = {
  firstName: 'Nguyễn',
  lastName: 'An',
  phone: '0987654321',
};

const displayName =
  [user.firstName, user.lastName].filter(Boolean).join(' ') || user.phone;
```

---

Nếu cần, FE có thể tiếp tục tham khảo thêm file `docs/api-models.md` để xem detail các entity và mối quan hệ dữ liệu.
