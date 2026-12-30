import type { Context } from "hono";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { playerProfileSchema, userIdSchema } from "./users.schema.js";
import * as usersService from "./users.service.js";

export async function getUser(c: Context<AppEnv>) {
    const parsedId = userIdSchema.safeParse(c.req.param("id"));
    if (!parsedId.success) return c.json({ error: "Invalid id" }, 400);

    const viewer = c.get("authUser");
    const user = await withDb(c.env.DATABASE_URL, (db) =>
        usersService.getUser(db, parsedId.data, viewer),
    );
    return c.json(user);
}

// Inject the database runner in isolated API tests; production uses the same withDb as other routes.
export function createProfileControllers(runWithDb: typeof withDb = withDb) {
    return {
        async getOwnProfile(c: Context<AppEnv>) {
            const result = await runWithDb(c.env.DATABASE_URL, (db) =>
                usersService.getOwnProfile(db, c.get("authUser")),
            );
            return c.json(result);
        },
        async updateOwnProfile(c: Context<AppEnv>) {
            const input = playerProfileSchema.safeParse(await c.req.json().catch(() => null));
            if (!input.success) return c.json({ error: "Validation failed" }, 400);
            const result = await runWithDb(c.env.DATABASE_URL, (db) =>
                usersService.updateOwnProfile(db, c.get("authUser"), input.data),
            );
            return c.json(result);
        },
    };
}

export const { getOwnProfile, updateOwnProfile } = createProfileControllers();
