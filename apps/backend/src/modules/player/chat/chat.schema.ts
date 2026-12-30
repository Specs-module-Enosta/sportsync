import { z } from "zod";

export const chatRoomIdSchema = z.uuid();
export const chatMessageIdSchema = z.uuid();

export const chatSendMessageSchema = z.strictObject({
  body: z.string().trim().min(1).max(1000),
});

export const chatMessagesQuerySchema = z.strictObject({
  after: z.iso.datetime().optional(),
  afterId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).refine((value) => !value.after || Boolean(value.afterId), {
  message: "afterId is required when after is set",
});

export type ChatMessagesQuery = z.infer<typeof chatMessagesQuerySchema>;
export type ChatSendMessageInput = z.infer<typeof chatSendMessageSchema>;
