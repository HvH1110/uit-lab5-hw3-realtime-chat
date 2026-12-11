import { Router, type Request, type RequestHandler, type Response } from 'express';
import { isRoomId, SendMessageSchema } from '@lab5-hw3/shared';
import type { AuthenticatedRequest } from '../middleware/verifyFirebaseToken.ts';
import { MessageModel } from '../models/Message.ts';

export type RoomBroadcaster = (
  channel: string,
  event: string,
  payload: unknown
) => Promise<void>;

export function createRoomsRouter(deps: {
  authGuard: RequestHandler;
  broadcast: RoomBroadcaster;
}) {
  const router = Router();

  router.get('/:roomId/messages', async (req: Request, res: Response) => {
    const rawId = req.params.roomId;
    const roomId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!roomId || !isRoomId(roomId)) {
      res.status(404).json({ error: 'Unknown chat room' });
      return;
    }

    const docs = await MessageModel.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    res.json(
      docs.map((d) => ({
        _id: String(d._id),
        roomId: d.roomId,
        senderUid: d.senderUid,
        senderName: d.senderName,
        role: d.role,
        text: d.text,
        createdAt:
          d.createdAt instanceof Date
            ? d.createdAt.toISOString()
            : new Date().toISOString(),
      }))
    );
  });

  router.post(
    '/:roomId/messages',
    deps.authGuard,
    async (req: AuthenticatedRequest, res: Response) => {
      const rawId = req.params.roomId;
      const roomId = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!roomId || !isRoomId(roomId)) {
        res.status(404).json({ error: 'Unknown chat room' });
        return;
      }

      const parsed = SendMessageSchema.parse(req.body);
      const senderUid = req.user?.uid;
      if (!senderUid) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const created = await MessageModel.create({
        roomId,
        senderUid,
        senderName: parsed.senderName,
        role: parsed.role,
        text: parsed.text,
      });

      const dto = {
        _id: String(created._id),
        roomId: created.roomId,
        senderUid: created.senderUid,
        senderName: created.senderName,
        role: created.role,
        text: created.text,
        createdAt:
          created.createdAt instanceof Date
            ? created.createdAt.toISOString()
            : new Date().toISOString(),
      };

      await deps.broadcast(`room-${roomId}`, 'chat-message', dto);
      res.status(201).json(dto);
    }
  );

  return router;
}
