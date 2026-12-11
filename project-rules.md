# Lab 5 Homework 3 — Rules & Interface Contract

## 1. Rooms
- `community-appeal-hub`: Community Appeal Hub (`#JusticeForHimassTanVuu` evidence verification)
- `hen-ho-nhung-khong-yeu`: 'Hen Ho Nhung Khong Yeu' (Khiem & Huong Giang tactical room)

## 2. HTTP API (`server/src/app.ts`)
| Method & Path | Auth | Behavior |
|---|---|---|
| `GET /api/v2/rooms/:roomId/messages` | Public | Lists messages for valid `roomId` sorted `{ createdAt: 1 }` via `.lean()` (`404` for unknown room) |
| `POST /api/v2/rooms/:roomId/messages` | Bearer Token (`401`) | Validates `{ text, senderName, role }` via Zod, derives `senderUid` from verified token, saves to Mongoose 8 (`201`) and broadcasts via Pusher / Change Stream |
