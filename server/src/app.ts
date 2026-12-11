import cors from 'cors';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { ZodError } from 'zod';
import {
  createVerifyFirebaseToken,
  type TokenVerifier,
} from './middleware/verifyFirebaseToken.ts';
import { createRoomsRouter, type RoomBroadcaster } from './routes/rooms.ts';

export function createApp(deps: {
  clientOrigin: string;
  verifyToken: TokenVerifier;
  broadcast: RoomBroadcaster;
}) {
  const app = express();
  app.use(cors({ origin: deps.clientOrigin }));
  app.use(express.json({ limit: '16kb' }));

  const authGuard = createVerifyFirebaseToken(deps.verifyToken);

  app.get('/api/v2/health', (_req, res) => res.json({ ok: true }));
  app.use(
    '/api/v2/rooms',
    createRoomsRouter({ authGuard, broadcast: deps.broadcast })
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    void _next;
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'Validation failed',
        details: err.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
