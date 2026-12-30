const READ_ONLY_ROOM_STATUSES = new Set(["CANCELLED", "EXPIRED"]);

export type ChatParticipantState = {
  status: string;
  holdExpiresAt: Date | null;
};

// Hosts always have access; a participant is active while PAID or while a HOLD is still valid.
export function isActiveChatMember(participant: ChatParticipantState | null | undefined, now = new Date()) {
  if (!participant) return false;
  if (participant.status === "PAID") return true;
  return participant.status === "HOLD" && (!participant.holdExpiresAt || participant.holdExpiresAt > now);
}

export function isChatReadOnly(roomStatus: string) {
  return READ_ONLY_ROOM_STATUSES.has(roomStatus);
}
