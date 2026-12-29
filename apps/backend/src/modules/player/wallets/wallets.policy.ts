export const TOPUP_MIN_AMOUNT = 10_000;
export const TOPUP_MAX_AMOUNT = 10_000_000;
export const TOPUP_LINK_TTL_MS = 15 * 60_000;

export function topupDescription(orderCode: number) {
  return `SS${orderCode % 10_000_000}`;
}

export type TopupCreditDecision = "CREDIT" | "NEEDS_RECONCILIATION" | "NOT_PENDING";

export function evaluateTopupPayment(input: {
  topup: { amount: number; status: string; checkoutUrl: string | null };
  order: { amount: number; currency: string; paymentLinkId: string; reference: string; amountPaid?: number };
}): TopupCreditDecision {
  let providerLinkMatches = Boolean(input.topup.checkoutUrl);
  if (input.topup.checkoutUrl) {
    try {
      providerLinkMatches = new URL(input.topup.checkoutUrl).pathname.split("/").at(-1) === input.order.paymentLinkId;
    } catch {
      providerLinkMatches = false;
    }
  }
  const alreadySettled = ["PAID", "REFUNDED"].includes(input.topup.status);
  if (input.topup.amount !== input.order.amount || input.order.currency !== "VND" ||
      (input.order.amountPaid !== undefined && input.order.amountPaid !== input.topup.amount) ||
      !input.order.paymentLinkId || !input.order.reference || !providerLinkMatches || alreadySettled) {
    return "NEEDS_RECONCILIATION";
  }
  return ["PENDING", "EXPIRED"].includes(input.topup.status) ? "CREDIT" : "NOT_PENDING";
}
