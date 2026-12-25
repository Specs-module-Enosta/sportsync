import { z } from "zod";
import { TOPUP_MAX_AMOUNT, TOPUP_MIN_AMOUNT } from "./wallets.policy.js";

export const topupIdSchema = z.uuid();
export const createTopupSchema = z.object({
  amount: z.number().int().min(TOPUP_MIN_AMOUNT).max(TOPUP_MAX_AMOUNT),
}).strict();
