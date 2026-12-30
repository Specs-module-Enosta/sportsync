import { HTTPException } from "hono/http-exception";
import type { ErrorHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { AppError } from "../errors.js";
import type { AppEnv } from "../types.js";

export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ error: error.message }, error.status);
  }
  if (error instanceof AppError) {
    return c.json({ error: error.message }, error.status as ContentfulStatusCode);
  }
  const cause = (error as { cause?: { name?: string; message?: string; code?: string; detail?: string } }).cause;
  console.error(error);
  if (cause) {
    console.error("Error cause:", `${cause.name ?? "Error"}: ${cause.message ?? "unknown"} | code=${cause.code ?? ""} | detail=${cause.detail ?? ""}`);
  }
  return c.json({ error: "Internal server error" }, 500);
};
