import { and, asc, desc, eq, gt, inArray, isNull, ne, or, sql } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import {
  matchParticipants, matchRooms, teamChatReads, teamMessages, users,
} from "../../../db/schema/index.js";

export type ChatRoom = { id: string; hostUserId: string; status: string };
export type ChatParticipantRow = { status: string; holdExpiresAt: Date | null };

export type ChatMessageRow = {
  id: string;
  senderUserId: string;
  senderName: string;
  body: string;
  createdAt: Date;
  deletedAt: Date | null;
};

export type ChatCursor = { after: Date; afterId: string };

const messageColumns = {
  id: teamMessages.id,
  senderUserId: teamMessages.senderUserId,
  senderName: users.displayName,
  body: teamMessages.body,
  createdAt: teamMessages.createdAt,
  deletedAt: teamMessages.deletedAt,
};

function withSender(db: Db) {
  return db.select(messageColumns).from(teamMessages)
    .innerJoin(users, eq(users.id, teamMessages.senderUserId));
}

export async function getRoomForChat(db: Db, roomId: string): Promise<ChatRoom | null> {
  const [room] = await db.select({
    id: matchRooms.id,
    hostUserId: matchRooms.hostUserId,
    status: matchRooms.status,
  }).from(matchRooms).where(eq(matchRooms.id, roomId));
  return room ?? null;
}

export async function findLatestParticipant(db: Db, roomId: string, userId: string): Promise<ChatParticipantRow | null> {
  const [row] = await db.select({
    status: matchParticipants.status,
    holdExpiresAt: matchParticipants.holdExpiresAt,
  }).from(matchParticipants)
    .where(and(eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, userId)))
    .orderBy(desc(matchParticipants.joinedAt)).limit(1);
  return row ?? null;
}

export async function listMessages(db: Db, roomId: string, cursor: ChatCursor | null, limit: number) {
  if (cursor) {
    const rows = await withSender(db)
      .where(and(
        eq(teamMessages.matchRoomId, roomId),
        or(
          gt(teamMessages.createdAt, cursor.after),
          and(eq(teamMessages.createdAt, cursor.after), gt(teamMessages.id, cursor.afterId)),
        ),
      ))
      .orderBy(asc(teamMessages.createdAt), asc(teamMessages.id))
      .limit(limit + 1);
    return { rows: rows.slice(0, limit), hasMore: rows.length > limit };
  }
  const rows = await withSender(db)
    .where(eq(teamMessages.matchRoomId, roomId))
    .orderBy(desc(teamMessages.createdAt), desc(teamMessages.id))
    .limit(limit + 1);
  return { rows: rows.slice(0, limit).reverse(), hasMore: rows.length > limit };
}

export async function createMessage(db: Db, roomId: string, senderUserId: string, body: string): Promise<ChatMessageRow> {
  const [created] = await db.insert(teamMessages).values({
    matchRoomId: roomId,
    senderUserId,
    body,
  }).returning({ id: teamMessages.id });
  const [row] = await withSender(db).where(eq(teamMessages.id, created.id));
  return row;
}

export async function getMessageForRoom(db: Db, roomId: string, messageId: string) {
  const [row] = await db.select({
    id: teamMessages.id,
    senderUserId: teamMessages.senderUserId,
    deletedAt: teamMessages.deletedAt,
  }).from(teamMessages)
    .where(and(eq(teamMessages.id, messageId), eq(teamMessages.matchRoomId, roomId)));
  return row ?? null;
}

export async function softDeleteMessage(db: Db, roomId: string, messageId: string, now = new Date()) {
  await db.update(teamMessages).set({ deletedAt: now })
    .where(and(
      eq(teamMessages.id, messageId),
      eq(teamMessages.matchRoomId, roomId),
      isNull(teamMessages.deletedAt),
    ));
}

export async function markRead(db: Db, roomId: string, userId: string, now = new Date()) {
  await db.insert(teamChatReads).values({ matchRoomId: roomId, userId, lastReadAt: now })
    .onConflictDoUpdate({
      target: [teamChatReads.matchRoomId, teamChatReads.userId],
      set: { lastReadAt: now },
    });
  return now;
}

export async function getTeamChatSummary(db: Db, roomId: string, userId: string) {
  const [read] = await db.select({ lastReadAt: teamChatReads.lastReadAt }).from(teamChatReads)
    .where(and(eq(teamChatReads.matchRoomId, roomId), eq(teamChatReads.userId, userId)));

  const unreadFilter = and(
    eq(teamMessages.matchRoomId, roomId),
    ne(teamMessages.senderUserId, userId),
    isNull(teamMessages.deletedAt),
    ...(read ? [gt(teamMessages.createdAt, read.lastReadAt)] : []),
  );
  const [unread] = await db.select({ value: sql<number>`count(*)::int` }).from(teamMessages)
    .where(unreadFilter);

  const [last] = await withSender(db)
    .where(and(eq(teamMessages.matchRoomId, roomId), isNull(teamMessages.deletedAt)))
    .orderBy(desc(teamMessages.createdAt), desc(teamMessages.id))
    .limit(1);

  return {
    unreadCount: unread?.value ?? 0,
    lastMessage: last ? {
      id: last.id,
      body: last.body,
      senderName: last.senderName,
      createdAt: last.createdAt.toISOString(),
    } : null,
  };
}

export async function getUnreadCounts(db: Db, roomIds: string[], userId: string) {
  if (roomIds.length === 0) return new Map<string, number>();
  const rows = await db.select({
    roomId: teamMessages.matchRoomId,
    value: sql<number>`count(*)::int`,
  }).from(teamMessages)
    .leftJoin(teamChatReads, and(
      eq(teamChatReads.matchRoomId, teamMessages.matchRoomId),
      eq(teamChatReads.userId, userId),
    ))
    .where(and(
      inArray(teamMessages.matchRoomId, roomIds),
      ne(teamMessages.senderUserId, userId),
      isNull(teamMessages.deletedAt),
      or(isNull(teamChatReads.lastReadAt), gt(teamMessages.createdAt, teamChatReads.lastReadAt)),
    ))
    .groupBy(teamMessages.matchRoomId);
  return new Map(rows.map((row) => [row.roomId, row.value]));
}
