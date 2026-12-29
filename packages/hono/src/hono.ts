import type { Resources } from "@priemskiyyy/grant";
import type { Env } from "hono";
import type { HonoGrant } from "src/types/HonoGrant";
import type { HonoGrantOptions } from "src/types/HonoGrantOptions";
import type { LooseOptions } from "src/types/internal/LooseOptions";
import { createFollow } from "src/utils/createFollow";
import { createLoad } from "src/utils/createLoad";
import { createNeeds } from "src/utils/createNeeds";
import { createRights } from "src/utils/createRights";

/**
 * Rights in Hono: `needs` in front of every route that does something with an object, and `rights` in front of a list.
 *
 * @example
 * ```ts
 * const { needs, rights } = hono({
 *   grant,
 *   who: (context: Context<Env>) => context.get("user")?.id ?? null,
 * });
 *
 * app
 *   .get("/folders", rights, listFolders)
 *   .delete("/folders/:id", needs("folder.delete", findFolder), removeFolder);
 * ```
 */
export function hono<Rules extends Resources, TEnv extends Env>(
  options: HonoGrantOptions<Rules, TEnv>,
): HonoGrant<Rules, TEnv>;

export function hono(options: LooseOptions): object {
  const desk = {
    who: options.who,
    load: createLoad(options),
    follow: createFollow(),
  };

  return { needs: createNeeds(desk), rights: createRights(desk) };
}
