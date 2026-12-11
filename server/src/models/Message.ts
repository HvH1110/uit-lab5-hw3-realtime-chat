import { Schema, model, type InferSchemaType } from 'mongoose';

const messageSchema = new Schema(
  {
    roomId: {
      type: String,
      required: true,
      enum: ['community-appeal-hub', 'hen-ho-nhung-khong-yeu'],
      index: true,
    },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true, trim: true },
    role: {
      type: String,
      required: true,
      enum: ['player', 'moderator', 'community'],
    },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

messageSchema.index({ roomId: 1, createdAt: 1 });

export type MessageDoc = InferSchemaType<typeof messageSchema>;
export const MessageModel = model('Message', messageSchema);
