import type { Db } from "../../../db/client.js";
import { AppError } from "../../../errors.js";
import { isActiveChatMember, isChatReadOnly } from "./chat.policy.js";
import * as repository from "./chat.repository.js";
import type { ChatMessagesQuery, ChatSendMessageInput } from "./chat.schema.js";

export type ChatActor = { id: string; role: string };

function assertPlayer(actor: ChatActor) {
  if (actor.role !== "PLAYER") throw new AppError(403, "Forbidden");
}

export async function assertTeamChatAccess(db: Db, roomId: string, userId: string) {
  const room = await repository.getRoomForChat(db, roomId);
  if (!room) throw new AppError(404, "Team not found");
  if (room.hostUserId === userId) return room;
  const participant = await repository.findLatestParticipant(db, roomId, userId);
  if (!isActiveChatMember(participant)) throw new AppError(403, "Permission denied");
  return room;
}

function toMessage(row: repository.ChatMessageRow, actorId: string) {
  const deleted = row.deletedAt !== null;
  return {
    id: row.id,
    sender: { id: row.senderUserId, displayName: row.senderName },
    body: deleted ? null : row.body,
    createdAt: row.createdAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
    mine: row.senderUserId === actorId,
  };
}

export async function listMessages(db: Db, actor: ChatActor, roomId: string, query: ChatMessagesQuery) {
  assertPlayer(actor);
  const room = await assertTeamChatAccess(db, roomId, actor.id);
  const cursor = query.after && query.afterId
    ? { after: new Date(query.after), afterId: query.afterId }
    : null;
  const { rows, hasMore } = await repository.listMessages(db, roomId, cursor, query.limit);
  return {
    messages: rows.map((row) => toMessage(row, actor.id)),
    hasMore,
    canSend: !isChatReadOnly(room.status),
  };
}

export async function sendMessage(db: Db, actor: ChatActor, roomId: string, input: ChatSendMessageInput) {
  assertPlayer(actor);
  const room = await assertTeamChatAccess(db, roomId, actor.id);
  if (isChatReadOnly(room.status)) throw new AppError(409, "Team chat is closed");
  const row = await repository.createMessage(db, roomId, actor.id, input.body);
  return { message: toMessage(row, actor.id) };
}

export async function markChatRead(db: Db, actor: ChatActor, roomId: string) {
  assertPlayer(actor);
  await assertTeamChatAccess(db, roomId, actor.id);
  const readAt = await repository.markRead(db, roomId, actor.id);
  return { readAt: readAt.toISOString() };
}

export async function deleteMessage(db: Db, actor: ChatActor, roomId: string, messageId: string) {
  assertPlayer(actor);
  const room = await assertTeamChatAccess(db, roomId, actor.id);
  const message = await repository.getMessageForRoom(db, roomId, messageId);
  if (!message) throw new AppError(404, "Message not found");
  if (message.senderUserId !== actor.id && room.hostUserId !== actor.id) {
    throw new AppError(403, "Permission denied");
  }
  if (!message.deletedAt) await repository.softDeleteMessage(db, roomId, messageId);
  return { id: messageId, deleted: true };
}
