import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import {
  courtBookings, courts, courtSlots, matchParticipants, matchReviews, matchRooms,
  reputationEvents, users, venues,
} from "../../../db/schema/index.js";
import { clampReputation } from "../../admin/admin/admin.policy.js";

function conflict(message: string): never {
  throw new HTTPException(409, { message });
}

export async function getMyReviews(db: Db, userId: string) {
  const myParticipations = await db.select({ id: matchParticipants.id, matchRoomId: matchParticipants.matchRoomId })
    .from(matchParticipants).where(eq(matchParticipants.userId, userId));
  const reviewerParticipant = alias(matchParticipants, "reviewer_participant");
  const revieweeParticipant = alias(matchParticipants, "reviewee_participant");
  const reviewerUser = alias(users, "reviewer_user");
  const revieweeUser = alias(users, "reviewee_user");

  const given = await db.select({
    id: matchReviews.id,
    matchRoomId: matchReviews.matchRoomId,
    rating: matchReviews.rating,
    comment: matchReviews.comment,
    recommendedLevel: matchReviews.recommendedLevel,
    createdAt: matchReviews.createdAt,
    moderationStatus: matchReviews.moderationStatus,
    revieweeParticipantId: matchReviews.revieweeParticipantId,
    revieweeName: revieweeUser.displayName,
    venueName: venues.name,
    startsAt: courtSlots.startsAt,
  }).from(matchReviews)
    .innerJoin(reviewerParticipant, eq(reviewerParticipant.id, matchReviews.reviewerParticipantId))
    .innerJoin(revieweeParticipant, eq(revieweeParticipant.id, matchReviews.revieweeParticipantId))
    .innerJoin(revieweeUser, eq(revieweeUser.id, revieweeParticipant.userId))
    .innerJoin(matchRooms, eq(matchRooms.id, matchReviews.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(eq(reviewerParticipant.userId, userId))
    .orderBy(desc(matchReviews.createdAt)).limit(100);

  const received = await db.select({
    id: matchReviews.id,
    matchRoomId: matchReviews.matchRoomId,
    rating: matchReviews.rating,
    comment: matchReviews.comment,
    recommendedLevel: matchReviews.recommendedLevel,
    createdAt: matchReviews.createdAt,
    moderationStatus: matchReviews.moderationStatus,
    venueName: venues.name,
    startsAt: courtSlots.startsAt,
  }).from(matchReviews)
    .innerJoin(reviewerParticipant, eq(reviewerParticipant.id, matchReviews.reviewerParticipantId))
    .innerJoin(reviewerUser, eq(reviewerUser.id, reviewerParticipant.userId))
    .innerJoin(revieweeParticipant, eq(revieweeParticipant.id, matchReviews.revieweeParticipantId))
    .innerJoin(matchRooms, eq(matchRooms.id, matchReviews.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(and(eq(revieweeParticipant.userId, userId), ne(matchReviews.moderationStatus, "HIDDEN")))
    .orderBy(desc(matchReviews.createdAt)).limit(100);

  const matchIds = [...new Set(myParticipations.map((item) => item.matchRoomId))];
  const myParticipantByMatch = new Map(myParticipations.map((item) => [item.matchRoomId, item.id]));
  if (matchIds.length === 0) return { eligible: [], given, received };

  const rows = await db.select({
    matchRoomId: revieweeParticipant.matchRoomId,
    revieweeParticipantId: revieweeParticipant.id,
    revieweeName: revieweeUser.displayName,
    venueName: venues.name,
    startsAt: courtSlots.startsAt,
  }).from(revieweeParticipant)
    .innerJoin(revieweeUser, eq(revieweeUser.id, revieweeParticipant.userId))
    .innerJoin(matchRooms, eq(matchRooms.id, revieweeParticipant.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(and(
      inArray(revieweeParticipant.matchRoomId, matchIds),
      ne(revieweeParticipant.userId, userId),
      inArray(revieweeParticipant.status, ["PAID", "HOLD"]),
    ))
    .orderBy(desc(courtSlots.startsAt)).limit(100);

  const reviewed = new Set(given.map((item) => `${item.matchRoomId}:${item.revieweeParticipantId}`));
  const eligible = rows
    .filter((row) => !reviewed.has(`${row.matchRoomId}:${row.revieweeParticipantId}`))
    .map((row) => ({
      ...row,
      reviewerParticipantId: myParticipantByMatch.get(row.matchRoomId) ?? null,
    }))
    .filter((row) => row.reviewerParticipantId);
  return { eligible, given, received };
}

export async function createReview(db: Db, actorId: string, input: {
  revieweeParticipantId: string;
  rating: number;
  comment?: string;
  recommendedLevel?: number | null;
}) {
  return db.transaction(async (tx) => {
    const [target] = await tx.select({
      id: matchParticipants.id,
      matchRoomId: matchParticipants.matchRoomId,
      userId: matchParticipants.userId,
    }).from(matchParticipants).where(eq(matchParticipants.id, input.revieweeParticipantId));
    if (!target) throw new HTTPException(404, { message: "Player not found in match" });
    if (target.userId === actorId) conflict("You cannot review yourself");

    const [reviewer] = await tx.select({ id: matchParticipants.id })
      .from(matchParticipants)
      .where(and(eq(matchParticipants.matchRoomId, target.matchRoomId), eq(matchParticipants.userId, actorId)));
    if (!reviewer) throw new HTTPException(403, { message: "You did not join this match" });

    const [match] = await tx.select({ startsAt: courtSlots.startsAt })
      .from(matchRooms)
      .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
      .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
      .where(eq(matchRooms.id, target.matchRoomId));
    if (!match || match.startsAt > new Date()) conflict("Match has not started yet");

    const [existing] = await tx.select({ id: matchReviews.id }).from(matchReviews)
      .where(and(
        eq(matchReviews.matchRoomId, target.matchRoomId),
        eq(matchReviews.reviewerParticipantId, reviewer.id),
        eq(matchReviews.revieweeParticipantId, target.id),
      ));
    if (existing) conflict("You already reviewed this player");

    const [review] = await tx.insert(matchReviews).values({
      matchRoomId: target.matchRoomId,
      reviewerParticipantId: reviewer.id,
      revieweeParticipantId: target.id,
      rating: input.rating,
      comment: input.comment?.trim() || null,
      recommendedLevel: input.recommendedLevel == null ? null : String(input.recommendedLevel),
      moderationStatus: "VISIBLE",
    }).returning();

    const delta = input.rating >= 4 ? 2 : input.rating <= 2 ? -3 : 0;
    if (delta !== 0) {
      const [user] = await tx.select({ score: users.reputationScore }).from(users).where(eq(users.id, target.userId));
      if (user) {
        const before = user.score;
        const after = clampReputation(before + delta);
        await tx.update(users).set({ reputationScore: after, reputationUpdatedAt: new Date(), updatedAt: new Date() })
          .where(eq(users.id, target.userId));
        await tx.insert(reputationEvents).values({
          userId: target.userId,
          matchReviewId: review.id,
          scoreDelta: after - before,
          reason: `Đánh giá ${input.rating}/5 từ trận đấu`,
          createdByUserId: actorId,
          matchParticipantId: target.id,
          eventType: "PEER_REVIEW",
          scoreBefore: before,
          scoreAfter: after,
          idempotencyKey: `review:${review.id}`,
        }).onConflictDoNothing({ target: reputationEvents.idempotencyKey });
      }
    }
    return review;
  });
}

export async function listPublicReviews(db: Db) {
  const revieweeParticipant = alias(matchParticipants, "reviewee_participant");
  const revieweeUser = alias(users, "reviewee_user");
  return db.select({
    id: matchReviews.id,
    rating: matchReviews.rating,
    comment: matchReviews.comment,
    recommendedLevel: matchReviews.recommendedLevel,
    createdAt: matchReviews.createdAt,
    revieweeName: revieweeUser.displayName,
    venueName: venues.name,
  }).from(matchReviews)
    .innerJoin(revieweeParticipant, eq(revieweeParticipant.id, matchReviews.revieweeParticipantId))
    .innerJoin(revieweeUser, eq(revieweeUser.id, revieweeParticipant.userId))
    .innerJoin(matchRooms, eq(matchRooms.id, matchReviews.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(inArray(matchReviews.moderationStatus, ["VISIBLE", "APPROVED"]))
    .orderBy(desc(matchReviews.createdAt)).limit(50);
}
