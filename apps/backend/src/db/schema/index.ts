import { relations } from "drizzle-orm";
import { adminAuditLog, platformSettings, reputationAppeals, violationReports } from "./admin/admin.js";
import { bookingManualEvents, courtBookings } from "./venue/bookings.js";
import { teamChatReads, teamMessages } from "./player/chat.js";
import {
  matchAttendance,
  matchParticipants,
  matchReviews,
  matchRooms,
} from "./player/matches.js";
import { fcmDeviceTokens, notifications } from "./system/notifications.js";
import { matchAuditLog, matchPayments, matchPaymentWebhooks, matchRefunds } from "./player/payments.js";
import { urgentPlayerRequests } from "./player/player.js";
import { reputationEvents } from "./player/reputation.js";
import { sports } from "./public/sports.js";
import { playerSportProfiles, users } from "./system/users.js";
import { courts, courtSchedules, courtSlots, venues } from "./venue/venues.js";
import { walletTopupWebhooks, walletTopups, walletTransactions, wallets } from "./player/wallets.js";

export * from "./system/users.js";
export * from "./public/sports.js";
export * from "./venue/venues.js";
export * from "./venue/bookings.js";
export * from "./player/matches.js";
export * from "./player/payments.js";
export * from "./player/reputation.js";
export * from "./venue/revenue.js";
export * from "./player/wallets.js";
export * from "./system/notifications.js";
export * from "./system/auth.js";
export * from "./admin/admin.js";
export * from "./player/player.js";
export * from "./player/chat.js";

export const usersRelations = relations(users, ({ many, one }) => ({
  playerSportProfiles: many(playerSportProfiles),
  venues: many(venues),
  courtBookings: many(courtBookings),
  bookingManualEvents: many(bookingManualEvents),
  hostedMatchRooms: many(matchRooms),
  matchParticipants: many(matchParticipants),
  checkedMatchAttendance: many(matchAttendance),
  reputationEvents: many(reputationEvents, { relationName: "reputation_event_user" }),
  createdReputationEvents: many(reputationEvents, {
    relationName: "reputation_event_created_by_user",
  }),
  wallet: one(wallets),
  initiatedWalletTransactions: many(walletTransactions),
  walletTopups: many(walletTopups),
  notifications: many(notifications),
  fcmDeviceTokens: many(fcmDeviceTokens),
  matchPayments: many(matchPayments),
  matchRefunds: many(matchRefunds),
  matchAuditEntries: many(matchAuditLog),
}));

export const sportsRelations = relations(sports, ({ many }) => ({
  playerSportProfiles: many(playerSportProfiles),
  courts: many(courts),
}));

export const playerSportProfilesRelations = relations(playerSportProfiles, ({ one }) => ({
  user: one(users, {
    fields: [playerSportProfiles.userId],
    references: [users.id],
  }),
  sport: one(sports, {
    fields: [playerSportProfiles.sportId],
    references: [sports.id],
  }),
  lastAssessedByReview: one(matchReviews, {
    fields: [playerSportProfiles.lastAssessedByReviewId],
    references: [matchReviews.id],
  }),
}));

export const venuesRelations = relations(venues, ({ many, one }) => ({
  ownerUser: one(users, {
    fields: [venues.ownerUserId],
    references: [users.id],
  }),
  courts: many(courts),
}));

export const courtsRelations = relations(courts, ({ many, one }) => ({
  venue: one(venues, {
    fields: [courts.venueId],
    references: [venues.id],
  }),
  sport: one(sports, {
    fields: [courts.sportId],
    references: [sports.id],
  }),
  courtSlots: many(courtSlots),
  schedule: one(courtSchedules),
}));

export const courtSchedulesRelations = relations(courtSchedules, ({ one }) => ({
  court: one(courts, { fields: [courtSchedules.courtId], references: [courts.id] }),
}));

export const courtSlotsRelations = relations(courtSlots, ({ many, one }) => ({
  court: one(courts, {
    fields: [courtSlots.courtId],
    references: [courts.id],
  }),
  courtBookings: many(courtBookings),
}));

export const courtBookingsRelations = relations(courtBookings, ({ many, one }) => ({
  courtSlot: one(courtSlots, {
    fields: [courtBookings.courtSlotId],
    references: [courtSlots.id],
  }),
  bookedByUser: one(users, {
    fields: [courtBookings.bookedByUserId],
    references: [users.id],
  }),
  matchRoom: one(matchRooms),
  manualEvents: many(bookingManualEvents),
  walletTransactions: many(walletTransactions),
  notifications: many(notifications),
}));

export const bookingManualEventsRelations = relations(bookingManualEvents, ({ one }) => ({
  booking: one(courtBookings, {
    fields: [bookingManualEvents.bookingId],
    references: [courtBookings.id],
  }),
  actorUser: one(users, {
    fields: [bookingManualEvents.actorUserId],
    references: [users.id],
  }),
}));

export const matchRoomsRelations = relations(matchRooms, ({ many, one }) => ({
  hostUser: one(users, {
    fields: [matchRooms.hostUserId],
    references: [users.id],
  }),
  courtBooking: one(courtBookings, {
    fields: [matchRooms.courtBookingId],
    references: [courtBookings.id],
  }),
  matchParticipants: many(matchParticipants),
  matchReviews: many(matchReviews),
  wallet: one(wallets),
  notifications: many(notifications),
  matchPayments: many(matchPayments),
  matchRefunds: many(matchRefunds),
  auditEntries: many(matchAuditLog),
  teamMessages: many(teamMessages),
  teamChatReads: many(teamChatReads),
}));

export const matchParticipantsRelations = relations(matchParticipants, ({ many, one }) => ({
  matchRoom: one(matchRooms, {
    fields: [matchParticipants.matchRoomId],
    references: [matchRooms.id],
  }),
  user: one(users, {
    fields: [matchParticipants.userId],
    references: [users.id],
  }),
  attendance: one(matchAttendance),
  reviewsGiven: many(matchReviews, { relationName: "match_review_reviewer" }),
  reviewsReceived: many(matchReviews, { relationName: "match_review_reviewee" }),
  reputationEvents: many(reputationEvents),
  walletTransactions: many(walletTransactions),
  matchPayments: many(matchPayments),
}));

export const matchAttendanceRelations = relations(matchAttendance, ({ one }) => ({
  matchParticipant: one(matchParticipants, {
    fields: [matchAttendance.matchParticipantId],
    references: [matchParticipants.id],
  }),
  checkedByUser: one(users, {
    fields: [matchAttendance.checkedByUserId],
    references: [users.id],
  }),
}));

export const matchReviewsRelations = relations(matchReviews, ({ many, one }) => ({
  matchRoom: one(matchRooms, {
    fields: [matchReviews.matchRoomId],
    references: [matchRooms.id],
  }),
  reviewerParticipant: one(matchParticipants, {
    fields: [matchReviews.reviewerParticipantId],
    references: [matchParticipants.id],
    relationName: "match_review_reviewer",
  }),
  revieweeParticipant: one(matchParticipants, {
    fields: [matchReviews.revieweeParticipantId],
    references: [matchParticipants.id],
    relationName: "match_review_reviewee",
  }),
  assessedProfile: one(playerSportProfiles),
  reputationEvents: many(reputationEvents),
}));

export const reputationEventsRelations = relations(reputationEvents, ({ one }) => ({
  user: one(users, {
    fields: [reputationEvents.userId],
    references: [users.id],
    relationName: "reputation_event_user",
  }),
  matchReview: one(matchReviews, {
    fields: [reputationEvents.matchReviewId],
    references: [matchReviews.id],
  }),
  createdByUser: one(users, {
    fields: [reputationEvents.createdByUserId],
    references: [users.id],
    relationName: "reputation_event_created_by_user",
  }),
  matchParticipant: one(matchParticipants, {
    fields: [reputationEvents.matchParticipantId],
    references: [matchParticipants.id],
  }),
}));

export const walletsRelations = relations(wallets, ({ many, one }) => ({
  user: one(users, {
    fields: [wallets.userId],
    references: [users.id],
  }),
  matchRoom: one(matchRooms, {
    fields: [wallets.matchRoomId],
    references: [matchRooms.id],
  }),
  outgoingTransactions: many(walletTransactions, {
    relationName: "wallet_transaction_from_wallet",
  }),
  incomingTransactions: many(walletTransactions, {
    relationName: "wallet_transaction_to_wallet",
  }),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  fromWallet: one(wallets, {
    fields: [walletTransactions.fromWalletId],
    references: [wallets.id],
    relationName: "wallet_transaction_from_wallet",
  }),
  toWallet: one(wallets, {
    fields: [walletTransactions.toWalletId],
    references: [wallets.id],
    relationName: "wallet_transaction_to_wallet",
  }),
  initiatedByUser: one(users, {
    fields: [walletTransactions.initiatedByUserId],
    references: [users.id],
  }),
  matchParticipant: one(matchParticipants, {
    fields: [walletTransactions.matchParticipantId],
    references: [matchParticipants.id],
  }),
  courtBooking: one(courtBookings, {
    fields: [walletTransactions.courtBookingId],
    references: [courtBookings.id],
  }),
}));

export const walletTopupsRelations = relations(walletTopups, ({ many, one }) => ({
  user: one(users, {
    fields: [walletTopups.userId],
    references: [users.id],
  }),
  webhooks: many(walletTopupWebhooks),
}));

export const walletTopupWebhooksRelations = relations(walletTopupWebhooks, ({ one }) => ({
  topup: one(walletTopups, {
    fields: [walletTopupWebhooks.topupId],
    references: [walletTopups.id],
  }),
}));

export const matchPaymentsRelations = relations(matchPayments, ({ many, one }) => ({
  matchRoom: one(matchRooms, {
    fields: [matchPayments.matchRoomId],
    references: [matchRooms.id],
  }),
  user: one(users, {
    fields: [matchPayments.userId],
    references: [users.id],
  }),
  matchParticipant: one(matchParticipants, {
    fields: [matchPayments.matchParticipantId],
    references: [matchParticipants.id],
  }),
  webhooks: many(matchPaymentWebhooks),
  refund: one(matchRefunds),
}));

export const matchPaymentWebhooksRelations = relations(matchPaymentWebhooks, ({ one }) => ({
  payment: one(matchPayments, {
    fields: [matchPaymentWebhooks.paymentId],
    references: [matchPayments.id],
  }),
}));

export const matchRefundsRelations = relations(matchRefunds, ({ one }) => ({
  payment: one(matchPayments, {
    fields: [matchRefunds.paymentId],
    references: [matchPayments.id],
  }),
  matchRoom: one(matchRooms, {
    fields: [matchRefunds.matchRoomId],
    references: [matchRooms.id],
  }),
  user: one(users, {
    fields: [matchRefunds.userId],
    references: [users.id],
  }),
}));

export const matchAuditLogRelations = relations(matchAuditLog, ({ one }) => ({
  matchRoom: one(matchRooms, {
    fields: [matchAuditLog.matchRoomId],
    references: [matchRooms.id],
  }),
  actorUser: one(users, {
    fields: [matchAuditLog.actorUserId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  matchRoom: one(matchRooms, {
    fields: [notifications.matchRoomId],
    references: [matchRooms.id],
  }),
  courtBooking: one(courtBookings, {
    fields: [notifications.courtBookingId],
    references: [courtBookings.id],
  }),
}));

export const fcmDeviceTokensRelations = relations(fcmDeviceTokens, ({ one }) => ({
  user: one(users, {
    fields: [fcmDeviceTokens.userId],
    references: [users.id],
  }),
}));

export const teamMessagesRelations = relations(teamMessages, ({ one }) => ({
  matchRoom: one(matchRooms, {
    fields: [teamMessages.matchRoomId],
    references: [matchRooms.id],
  }),
  senderUser: one(users, {
    fields: [teamMessages.senderUserId],
    references: [users.id],
  }),
}));

export const teamChatReadsRelations = relations(teamChatReads, ({ one }) => ({
  matchRoom: one(matchRooms, {
    fields: [teamChatReads.matchRoomId],
    references: [matchRooms.id],
  }),
  user: one(users, {
    fields: [teamChatReads.userId],
    references: [users.id],
  }),
}));
