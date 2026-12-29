import { app } from "./app.js";
import { generateScheduledCourtSlots } from "./modules/venue/courts/courts.service.js";
import { closeDue } from "./modules/player/matches/matches.service.js";
import { dispatchPendingNotifications } from "./modules/system/notifications/fcm.service.js";
import type { AppEnv } from "./types.js";

export const DAILY_SLOT_GENERATION_CRON = "10 17 * * *"; // 00:10 Asia/Ho_Chi_Minh

function logFailure(job: string, error: unknown) {
  console.error(`Scheduled job failed: ${job}`, error instanceof Error ? error.name : "UnknownError");
}

// Each job is isolated so one database/configuration failure does not skip the others.
export async function runScheduledJobs(
  event: { cron?: string } | undefined,
  env: AppEnv["Bindings"],
  now = new Date(),
) {
  try {
    await closeDue(env);
  } catch (error) {
    logFailure("closeDue", error);
  }
  if (event?.cron === DAILY_SLOT_GENERATION_CRON) {
    try {
      await generateScheduledCourtSlots(env, now);
    } catch (error) {
      logFailure("generateScheduledCourtSlots", error);
    }
  }
  // Dispatch already isolates failures, but guard the overall task as well.
  try {
    await dispatchPendingNotifications(env);
  } catch (error) {
    logFailure("dispatchPendingNotifications", error);
  }
}

export default {
  fetch: (request: Request, env: AppEnv["Bindings"], context: NonNullable<Parameters<typeof app.fetch>[2]>) =>
    app.fetch(request, env, context),
  scheduled: (
    event: { cron?: string } | undefined,
    env: AppEnv["Bindings"],
    context: { waitUntil(promise: Promise<unknown>): void },
  ) => {
    context.waitUntil(runScheduledJobs(event, env));
  },
};
