import { describe, expect, it } from 'vitest';
import {
  CHAT_ROOMS,
  isRoomId,
  MessageSchema,
  SendMessageSchema,
} from '../chatContract';

describe('Lab 5 HW3 — Shared Multi-Room Chat Contract', () => {
  it('defines both required rooms: Community Appeal Hub and Hen Ho Nhung Khong Yeu', () => {
    const ids = CHAT_ROOMS.map((r) => r.id);
    expect(ids).toContain('community-appeal-hub');
    expect(ids).toContain('hen-ho-nhung-khong-yeu');
    expect(isRoomId('community-appeal-hub')).toBe(true);
    expect(isRoomId('unknown-room')).toBe(false);
  });

  it('validates SendMessageSchema and MessageSchema strictly', () => {
    expect(
      SendMessageSchema.safeParse({
        text: 'Frame 412 recoil vector matches natural mouse DPI.',
        senderName: 'Himass',
        role: 'player',
      }).success
    ).toBe(true);

    expect(
      SendMessageSchema.safeParse({ text: '', senderName: 'x', role: 'invalid' }).success
    ).toBe(false);

    expect(
      MessageSchema.safeParse({
        _id: 'msg-1',
        roomId: 'community-appeal-hub',
        senderUid: 'uid-1',
        senderName: 'Himass',
        role: 'player',
        text: 'Hello tribunal',
        createdAt: '2026-12-11T08:00:00.000Z',
      }).success
    ).toBe(true);
  });
});
