import type { EventEmitter } from 'node:events';

export interface PusherBroadcaster {
  trigger(channel: string, event: string, payload: unknown): Promise<void>;
}

export interface ChangeEventPayload {
  operationType: string;
  fullDocument?: {
    _id: { toString(): string } | string;
    roomId: string;
    senderUid: string;
    senderName: string;
    role: string;
    text: string;
    createdAt: Date | string;
  };
}

export function attachMessageChangeStream(deps: {
  watch: () => EventEmitter;
  pusher: PusherBroadcaster;
  onReconnect: (err: unknown) => void;
}) {
  const stream = deps.watch();

  stream.on('change', async (change: ChangeEventPayload) => {
    if (change.operationType !== 'insert' || !change.fullDocument) return;
    const doc = change.fullDocument;
    await deps.pusher.trigger(`room-${doc.roomId}`, 'chat-message', {
      _id: typeof doc._id === 'string' ? doc._id : doc._id.toString(),
      roomId: doc.roomId,
      senderUid: doc.senderUid,
      senderName: doc.senderName,
      role: doc.role,
      text: doc.text,
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : doc.createdAt,
    });
  });

  stream.on('error', (err: unknown) => {
    deps.onReconnect(err);
  });

  return stream;
}
