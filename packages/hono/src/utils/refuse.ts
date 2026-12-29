import type { Refusal } from "@priemskiyyy/grant";
import type { Context } from "hono";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import type { RefusalStatus } from "src/types/internal/RefusalStatus";

const STATUS: RefusalStatus = {
  unavailable: 503,
  notFound: 404,
  forbidden: 403,
};

/** A cache in between may keep a 404, and show it to whoever may see it. */
const FRESH = { "cache-control": "no-store" };

/** Says no, with the status that belongs to it. */
export const refuse = (context: Context<LooseEnv>, refusal: Refusal) =>
  context.json(refusal, STATUS[refusal.status], FRESH);
