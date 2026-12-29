import type {
  ActionNames,
  FoundBy,
  RefusalOf,
  Resources,
  Rights,
} from "@priemskiyyy/grant";
import type { Context, Env, MiddlewareHandler } from "hono";
import type { BlankInput } from "hono/types";
import type { Free } from "src/types/internal/Free";
import type { NameIn } from "src/types/internal/NameIn";
import type { Refused } from "src/types/internal/Refused";
import type { NeedsOptions } from "src/types/NeedsOptions";

type ChangesIn<Options> = Options extends {
  changes: (...given: never[]) => infer Changes;
}
  ? Awaited<Changes>
  : never;

/**
 * Stands in front of a route that does something with one object. It finds the object, checks it, and hands it on, so that nobody looks for it twice.
 *
 * It refuses with a `Refusal`: 404 when it is not there or may not be seen, 403 when this person may see it and not do this, and 503 when nobody knows.
 *
 * @example
 * ```ts
 * app.delete("/folders/:id", needs("folder.delete", findFolder), (context) => {
 *   const folder = context.get("folder");
 *
 *   return context.json(remove(folder));
 * });
 * ```
 */
export type HonoNeeds<Rules extends Resources, TEnv extends Env> = <
  const Name extends ActionNames<Rules>,
  Row extends FoundBy<Rules, Name>,
  const Options extends NeedsOptions<Rules, TEnv, Name>,
>(
  action: Name & Free<TEnv, Name, Options>,
  /** `null` and `undefined` when it is not there. */
  find: (
    context: Context<TEnv>,
  ) => Row | null | undefined | Promise<Row | null | undefined>,
  options?: Options,
) => MiddlewareHandler<
  {
    Variables: { [As in NameIn<Options, Name>]: Row } & {
      rights: Rights<Rules>;
    } & ([ChangesIn<Options>] extends [never]
        ? object
        : { changes: ChangesIn<Options> });
  },
  string,
  BlankInput,
  Refused<RefusalOf<Rules, Name, ChangesIn<Options>>>
>;
