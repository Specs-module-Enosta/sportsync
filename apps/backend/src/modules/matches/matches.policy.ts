export function cutoffDecision(input: {
  bookingStatus: string;
  paidPlayers: number;
  minPlayers: number;
  confirmedFunds: number;
  courtPrice: number;
}): "VENUE_NOT_APPROVED" | "NOT_ENOUGH_PAID_PLAYERS" | "CONFIRMED" | "PENDING_SETTLEMENT" {
  if (input.bookingStatus !== "APPROVED") return "VENUE_NOT_APPROVED";
  if (input.paidPlayers < input.minPlayers) return "NOT_ENOUGH_PAID_PLAYERS";
  if (input.confirmedFunds > input.courtPrice) {
    throw new Error("Match fund exceeds court price");
  }
  return input.confirmedFunds === input.courtPrice ? "CONFIRMED" : "PENDING_SETTLEMENT";
}
