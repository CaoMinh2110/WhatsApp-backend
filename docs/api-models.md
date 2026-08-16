# Frontend Model Reference

Tài liệu này mô tả các model/entity chính mà frontend cần dùng khi tương tác với backend.

---

## 1. User

Table: `users`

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

Fields:

- `id: number`
- `firstName: string | null`
- `lastName: string | null`
- `dob: string | null` (ISO date)
- `description: string | null`
- `status: string | null`
- `country: string`
- `phone: string`
- `userType: 'used' | 'guest' | 'inactivate'` — trạng thái user
  - `used`: user đã dùng app
  - `guest`: user được invite nhưng chưa tạo tài khoản
  - `inactivate`: user đã tạo tài khoản nhưng chưa xác thực
- `twoFactorEnabled: boolean`
- `createdAt: string`

Relations:

- `messages: Message[]`
- `deviceTokens: DeviceToken[]`
- `conversationMembers: ConversationMember[]`
- `calls: Call[]`

---

## 2. Call

Table: `calls`

Enum type:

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

Fields:

- `id: number`
- `userId: number`
- `type: 'outgoing' | 'incoming' | 'missed'`
- `phone: string | null`
- `contactName: string | null`
- `durationSeconds: number | null`
- `note: string | null`
- `startedAt: string | null`
- `endedAt: string | null`
- `createdAt: string`

Frontend usage:

- Lọc theo `type` khi hiển thị lịch sử cuộc gọi
- `missed` thường không có `durationSeconds`
- `phone` có thể null

---

## 3. DeviceToken

Table: `device_tokens`

```json
{
  "id": 1,
  "userId": 12,
  "fcmToken": "abc123",
  "createdAt": "2026-08-12T10:00:00.000Z"
}
```

Fields:

- `id: number`
- `userId: number`
- `fcmToken: string`
- `createdAt: string`

---

## 4. Conversation

Table: `conversations`

```json
{
  "id": 5,
  "isGroup": false,
  "groupName": null,
  "lastMessageId": 120,
  "lastMessagePreview": "Chào bạn!",
  "lastMessageAt": "2026-08-12T10:05:00.000Z",
  "createdAt": "2026-08-12T09:50:00.000Z"
}
```

Fields:

- `id: number`
- `isGroup: boolean`
- `groupName: string | null`
- `lastMessageId: number | null`
- `lastMessagePreview: string | null`
- `lastMessageAt: string | null`
- `createdAt: string`

Relations:

- `members: ConversationMember[]`
- `messages: Message[]`
- `lastMessage: Message | null`

---

## 5. ConversationMember

Table: `conversation_members`

```json
{
  "id": 21,
  "conversationId": 5,
  "userId": 12,
  "lastReadMessageId": 100,
  "lastReadAt": "2026-08-12T10:03:00.000Z",
  "joinedAt": "2026-08-12T09:50:00.000Z"
}
```

Fields:

- `id: number`
- `conversationId: number`
- `userId: number`
- `lastReadMessageId: number | null`
- `lastReadAt: string | null`
- `joinedAt: string`

---

## 6. Message

Table: `messages`

```json
{
  "id": 121,
  "conversationId": 5,
  "senderId": 12,
  "content": "Hello",
  "mediaUrl": null,
  "mediaType": null,
  "createdAt": "2026-08-12T10:06:00.000Z"
}
```

Fields:

- `id: number`
- `conversationId: number`
- `senderId: number`
- `content: string | null`
- `mediaUrl: string | null`
- `mediaType: 'image' | 'video' | 'audio' | 'file' | null`
- `createdAt: string`

---

## 7. Status

Table: `statuses`

```json
{
  "id": 1,
  "userId": 12,
  "content": "Hôm nay ra biển",
  "mediaUrl": null,
  "mediaType": null,
  "createdAt": "2026-08-12T08:00:00.000Z"
}
```

Fields:

- `id: number`
- `userId: number`
- `content: string | null`
- `mediaUrl: string | null`
- `mediaType: 'image' | 'video' | 'audio' | 'file' | null`
- `createdAt: string`

---

## 8. Frontend naming convention

Không nên dùng `user.name` nữa. Nên build full name như sau:

```ts
const displayName =
  [user.firstName, user.lastName].filter(Boolean).join(' ') || user.phone;
```

Dùng cho:

- header người dùng
- danh sách chat
- notification title
- bản ghi call log

---

## 9. Frontend field notes

- `country` + `phone` là key để định danh user
- `activate` = `false` cho trường hợp pre-created user hoặc user mới chưa xác thực qua SMS
- `twoFactorEnabled` cho login step 2
- `type` của call phải là một trong 3 giá trị: `outgoing`, `incoming`, `missed`

---

## 10. Example payloads

### User login payload

```json
{
  "country": "+84",
  "phone": "0987654321"
}
```

### User registration payload

```json
{
  "firstName": "Nguyễn",
  "lastName": "An",
  "country": "+84",
  "phone": "0987654321",
  "dob": "2000-01-15",
  "description": "Xin chào"
}
```

### Find users by list

```json
{
  "users": [
    { "country": "+84", "phone": "0987654321" },
    { "country": "+84", "phone": "0912345678" }
  ]
}
```

---

Nếu cần frontend muốn dùng thêm cho UI chat/call/status, các model này là source của truth.
