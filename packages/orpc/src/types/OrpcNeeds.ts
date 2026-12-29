import type {
  ActionNames,
  FoundBy,
  Resources,
  Rights,
} from "@priemskiyyy/grant";
import type { Free } from "src/types/internal/Free";
import type { NameIn } from "src/types/internal/NameIn";
import type { NeedsOptions } from "src/types/NeedsOptions";
import type { OrpcCall } from "src/types/OrpcCall";
import type { OrpcMiddleware } from "src/types/OrpcMiddleware";

type ChangesIn<Options> = Options extends {
  changes: (...given: never[]) => infer Changes;
}
  ? { changes: Awaited<Changes> }
  : object;

/**
 * Stands in front of a procedure that does something with one object. It finds the object, checks it, and hands it on, so that nobody looks for it twice.
 *
 * It fails with a `Refusal` as the data of the error: `NOT_FOUND` when it is not there or may not be seen, `FORBIDDEN` when this person may see it and not do this, and `SERVICE_UNAVAILABLE` when nobody knows.
 *
 * @example
 * ```ts
 * const removeFolder = os
 *   .errors(refusals<typeof resources, "folder.delete">())
 *   .input(z.object({ id: z.string() }))
 *   .use(needs("folder.delete", ({ input }) => findFolder(input.id)))
 *   .handler(({ context }) => remove(context.folder));
 * ```
 */
export type OrpcNeeds<Rules extends Resources, Context> = <
  const Name extends ActionNames<Rules>,
  Row extends FoundBy<Rules, Name>,
  Input,
  Current extends Context,
  const Options extends NeedsOptions<Rules, Name, Current, Input>,
>(
  action: Name & Free<Context, Name, Options>,
  /** `null` and `undefined` when it is not there. */
  find: (
    call: OrpcCall<Current, Input>,
  ) => Row | null | undefined | Promise<Row | null | undefined>,
  options?: Options,
) => OrpcMiddleware<
  Current,
  { [As in NameIn<Options, Name>]: Row } & {
    rights: Rights<Rules>;
  } & ChangesIn<Options>,
  Input
>;
