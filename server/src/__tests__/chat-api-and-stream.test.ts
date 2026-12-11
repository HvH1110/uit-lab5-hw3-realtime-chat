import { EventEmitter } from 'node:events';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { attachMessageChangeStream } from '../changeStream';
import { MessageModel } from '../models/Message';

describe('Lab 5 HW3 — Express 5 Bearer Guard, Mongoose 8 & Change Streams', () => {
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await MessageModel.init();
  }, 60_000);

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod?.stop();
  });

  it('blocks unauthenticated POSTs with HTTP 401 and persists verified messages to Mongoose 8', async () => {
    const broadcast = vi.fn(async () => {});
    const app = createApp({
      clientOrigin: 'http://localhost:5173',
      verifyToken: async (token) => {
        if (token === 'valid-google-id-token') {
          return { uid: 'uid-khiem', email: 'khiem@uit.edu.vn' };
        }
        throw new Error('Unauthorized');
      },
      broadcast,
    });

    const missing = await request(app)
      .post('/api/v2/rooms/community-appeal-hub/messages')
      .send({ text: 'Unauthorized post', senderName: 'Anon', role: 'community' });
    expect(missing.status).toBe(401);

    const forged = await request(app)
      .post('/api/v2/rooms/community-appeal-hub/messages')
      .set('Authorization', 'Bearer bad-token')
      .send({ text: 'Forged post', senderName: 'Anon', role: 'community' });
    expect(forged.status).toBe(401);

    const created = await request(app)
      .post('/api/v2/rooms/hen-ho-nhung-khong-yeu/messages')
      .set('Authorization', 'Bearer valid-google-id-token')
      .send({
        senderUid: 'spoofed-ignored',
        text: 'Khiem & Huong Giang tactical briefing started',
        senderName: 'Khiem',
        role: 'moderator',
      });
    expect(created.status).toBe(201);
    expect(created.body.senderUid).toBe('uid-khiem');
    expect(broadcast).toHaveBeenCalledWith(
      'room-hen-ho-nhung-khong-yeu',
      'chat-message',
      expect.objectContaining({ _id: created.body._id })
    );

    const list = await request(app).get('/api/v2/rooms/hen-ho-nhung-khong-yeu/messages');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);

    const badRoom = await request(app).get('/api/v2/rooms/not-a-room/messages');
    expect(badRoom.status).toBe(404);
  });

  it('pipes MongoDB Change Stream inserts to Pusher room channel and recovers on stream error', async () => {
    const fakeStream = new EventEmitter();
    const trigger = vi.fn(async () => {});
    const onReconnect = vi.fn();

    attachMessageChangeStream({
      watch: () => fakeStream,
      pusher: { trigger },
      onReconnect,
    });

    fakeStream.emit('change', {
      operationType: 'insert',
      fullDocument: {
        _id: { toString: () => '507f1f77bcf86cd799439011' },
        roomId: 'community-appeal-hub',
        senderUid: 'uid-himass',
        senderName: 'Himass',
        role: 'player',
        text: 'Change stream live ping',
        createdAt: new Date('2026-12-11T08:00:00.000Z'),
      },
    });

    await vi.waitFor(() => {
      expect(trigger).toHaveBeenCalledWith(
        'room-community-appeal-hub',
        'chat-message',
        expect.objectContaining({
          _id: '507f1f77bcf86cd799439011',
          text: 'Change stream live ping',
        })
      );
    });

    fakeStream.emit('error', new Error('ReplicaSet stepped down'));
    expect(onReconnect).toHaveBeenCalledTimes(1);
  });
});
