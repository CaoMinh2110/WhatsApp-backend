# Calls API

Tài liệu nhỏ cho frontend về các endpoint quản lý lịch sử cuộc gọi.

Base URL: `http://localhost:3000`

## Models / enums

- `Call.type`: `outgoing | incoming | missed`

Call example object:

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

## Endpoints

1) Create call

- Method: `POST`
- URL: `/calls`
- Body: `CreateCallDto`

```json
{
  "userId": 2,
  "type": "incoming",
  "phone": "+84901234567",
  "contactName": "Lan",
  "durationSeconds": 30,
  "note": "Missed then returned",
  "startedAt": "2026-08-12T09:00:00.000Z",
  "endedAt": "2026-08-12T09:00:30.000Z"
}
```

Response: created `Call` object (same shape as model example).

---

2) Get calls (filter by type and/or user)

- Method: `GET`
- URL: `/calls`
- Query params:
  - `type` (optional): `outgoing|incoming|missed` — nếu không gửi => trả tất cả.
  - `userId` (optional): user id để lấy lịch sử của user đó.

Example:

```
GET /calls?type=missed&userId=2
```

Response: `Call[]`, ordered newest first.

---

3) Clear calls

- Method: `DELETE`
- URL: `/calls`
- Query params:
  - `mode` (optional): `all` (mặc định) | `missed` — `all` xóa toàn bộ, `missed` chỉ xóa cuộc gọi loại missed.
  - `userId` (optional): nếu có thì chỉ xóa các bản ghi thuộc user đó.

Examples:

```
DELETE /calls?mode=all
DELETE /calls?mode=missed&userId=2
```

Response: `{ "ok": true }` on success.

Notes:
- `missed` thường không có `durationSeconds`.
- `phone` có thể là null (nếu call liên quan tới contact chưa đồng bộ).
- Endpoints chưa bảo mật — nếu cần, frontend nên gọi khi đã authenticate và token thực hiện server-side guard.

## FE usage tips

- Hiển thị tên người gọi: `displayName = [firstName, lastName].filter(Boolean).join(' ') || phone`.
- Khi xoá với `mode=missed`, chỉ những record `type === 'missed'` sẽ bị xóa.
- Nếu muốn tải lại danh sách sau xóa, gọi lại `GET /calls`.
