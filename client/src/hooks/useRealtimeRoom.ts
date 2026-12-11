import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { MessageSchema, type RoomId } from '@lab5-hw3/shared';
import { useChatDispatch } from '../context/ChatProvider';

export interface PusherChannelLike {
  bind(event: string, cb: (data: unknown) => void): void;
  unbind_all(): void;
}

export interface PusherClientLike {
  subscribe(channelName: string): PusherChannelLike;
  unsubscribe(channelName: string): void;
  disconnect(): void;
}

function createDefaultPusherClient(): PusherClientLike | null {
  const key = import.meta.env.VITE_PUSHER_KEY?.trim();
  const cluster = import.meta.env.VITE_PUSHER_CLUSTER?.trim();
  if (!key || !cluster) return null;
  return new Pusher(key, { cluster });
}

/**
 * Leak-free Pusher room subscription hook.
 * Dependency array is strictly [roomId, dispatch, createClient] — NEVER [messages] —
 * guaranteeing exactly 1 active WebSocket across 20+ incoming messages.
 */
export function useRealtimeRoom(
  roomId: RoomId,
  createClient?: () => PusherClientLike
) {
  const dispatch = useChatDispatch();

  useEffect(() => {
    const pusher = createClient ? createClient() : createDefaultPusherClient();
    if (!pusher) return undefined;

    const channelName = `room-${roomId}`;
    const channel = pusher.subscribe(channelName);

    const handleIncoming = (rawData: unknown) => {
      const parsed = MessageSchema.safeParse(rawData);
      if (!parsed.success) return;
      dispatch({ type: 'APPEND_MESSAGE', payload: parsed.data });
    };

    channel.bind('chat-message', handleIncoming);
    channel.bind('new-message', handleIncoming);

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [roomId, dispatch, createClient]);
}
