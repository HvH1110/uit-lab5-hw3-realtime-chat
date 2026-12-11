import { z } from 'zod';

export const CHAT_ROOMS = [
  {
    id: 'community-appeal-hub',
    name: 'Community Appeal Hub',
    subtitle: '#JusticeForHimassTanVuu evidence verification',
  },
  {
    id: 'hen-ho-nhung-khong-yeu',
    name: 'Hen Ho Nhung Khong Yeu',
    subtitle: 'Khiem & Huong Giang tactical room',
  },
] as const;

export type RoomId = (typeof CHAT_ROOMS)[number]['id'];

export function isRoomId(value: string): value is RoomId {
  return CHAT_ROOMS.some((r) => r.id === value);
}

export const SendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message text is required').max(600),
  senderName: z.string().trim().min(2).max(40),
  role: z.enum(['player', 'moderator', 'community']),
});

export type SendMessageInput = z.infer<typeof SendMessageSchema>;

export const MessageSchema = z.object({
  _id: z.string().min(1),
  roomId: z.enum(['community-appeal-hub', 'hen-ho-nhung-khong-yeu']),
  senderUid: z.string().min(1),
  senderName: z.string().min(1),
  role: z.enum(['player', 'moderator', 'community']),
  text: z.string().min(1),
  createdAt: z.string().datetime(),
});

export type ChatMessageDto = z.infer<typeof MessageSchema>;
