import mongoose from 'mongoose';
import { createApp } from './app.ts';
import { attachMessageChangeStream } from './changeStream.ts';
import { MessageModel } from './models/Message.ts';

const port = Number(process.env.PORT ?? 3006);
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
const mongoUri = process.env.MONGODB_URI?.trim();

if (!mongoUri) {
  throw new Error('MONGODB_URI is required to start the Multi-Room Chat server');
}

await mongoose.connect(mongoUri);
await MessageModel.init();

const broadcast = async (channel: string, event: string, payload: unknown) => {
  console.log(`[Broadcast] ${channel} -> ${event}`, payload);
};

if (process.env.ENABLE_CHANGE_STREAMS === 'true') {
  const startWatch = () =>
    attachMessageChangeStream({
      watch: () => MessageModel.watch([{ $match: { operationType: 'insert' } }]),
      pusher: { trigger: broadcast },
      onReconnect: (err) => {
        console.error('[ChangeStream] Recovering after error:', err);
        setTimeout(startWatch, 1000);
      },
    });
  startWatch();
}

const app = createApp({
  clientOrigin,
  verifyToken: async (token) => {
    if (!token || token.length < 10) throw new Error('Unauthorized');
    return { uid: 'verified-chat-user' };
  },
  broadcast,
});

app.listen(port, () => {
  console.log(`Multi-Room Chat Express 5 API listening on http://127.0.0.1:${port}`);
});
