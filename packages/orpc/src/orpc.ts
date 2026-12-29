import type { Resources } from "@priemskiyyy/grant";
import type { LooseOptions } from "src/types/internal/LooseOptions";
import type { OrpcGrant } from "src/types/OrpcGrant";
import type { OrpcGrantOptions } from "src/types/OrpcGrantOptions";
import { createLoad } from "src/utils/createLoad";
import { createNeeds } from "src/utils/createNeeds";
import { createRights } from "src/utils/createRights";
import { createTrails } from "src/utils/createTrails";

/**
 * Rights in oRPC: `needs` in front of every procedure that does something with an object, and `rights` in front of a list.
 *
 * @example
 * ```ts
 * const { needs, rights } = orpc({
 *   grant,
 *   who: (context: Context) => context.user?.id ?? null,
 * });
 *
 * const removeFolder = os
 *   .$context<Context>()
 *   .errors(refusals<typeof resources, "folder.delete">())
 *   .input(z.object({ id: z.string() }))
 *   .use(needs("folder.delete", ({ input }) => findFolder(input.id)))
 *   .handler(({ context }) => remove(context.folder));
 * ```
 */
export function orpc<Rules extends Resources, Context>(
  options: OrpcGrantOptions<Rules, Context>,
): OrpcGrant<Rules, Context>;

export function orpc(options: LooseOptions): object {
  const desk = {
    who: options.who,
    load: createLoad(options),
    ...createTrails(),
  };

  return { needs: createNeeds(desk), rights: createRights(desk) };
}
