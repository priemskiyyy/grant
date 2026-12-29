import type { Resources, Rights } from "@priemskiyyy/grant";
import type { MiddlewareHandler } from "hono";
import type { BlankInput } from "hono/types";
import type { Refused } from "src/types/internal/Refused";

/**
 * Loads the rights, and refuses nobody. The route has to ask.
 *
 * @example
 * ```ts
 * app.get("/folders", rights, async (context) => {
 *   const { folder } = context.get("rights");
 *
 *   return context.json(
 *     await db.select().from(folders).where(drizzle(folder.read, folders)),
 *   );
 * });
 * ```
 */
export type HonoRights<Rules extends Resources> = MiddlewareHandler<
  { Variables: { rights: Rights<Rules> } },
  string,
  BlankInput,
  Refused<{ status: "unavailable" }>
>;
