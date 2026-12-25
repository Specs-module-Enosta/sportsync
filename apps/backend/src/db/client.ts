// neon-http does not currently support interactive transactions. 
// Booking a court, deducting from a wallet, or changing reputation points all require transactions, so db/client.ts must switch to drizzle-orm/neon-serverless.
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { HTTPException } from "hono/http-exception";

function createDb(pool: Pool) {
    return drizzle(pool);
}

export type Db = ReturnType<typeof createDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// Each call uses a separate pool and closes it when finished (required by Workers)
export async function withDb<T>(
    databaseUrl: string | undefined,
    run: (db: Db) => Promise<T>,
): Promise<T> {
    if (!databaseUrl) {
        throw new HTTPException(503, { message: "Database not configured" });
    }

    const pool = new Pool({ connectionString: databaseUrl });
    pool.on("error", (error: Error) => console.error("Database pool error", error));

    try {
        return await run(createDb(pool));
    } finally {
        await pool.end();
    }
}