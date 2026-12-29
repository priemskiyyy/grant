import type { Resources, Rights } from "@priemskiyyy/grant";
import type { OrpcMiddleware } from "src/types/OrpcMiddleware";

/**
 * Loads the rights, and refuses nobody. The procedure has to ask.
 *
 * @example
 * ```ts
 * const listFolders = os.use(rights).handler(({ context }) => {
 *   const { folder } = context.rights;
 *
 *   return db.select().from(folders).where(drizzle(folder.read, folders));
 * });
 * ```
 */
export type OrpcRights<Rules extends Resources, Context> = OrpcMiddleware<
  Context,
  { rights: Rights<Rules> },
  unknown
>;
