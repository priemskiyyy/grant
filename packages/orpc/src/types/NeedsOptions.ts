import type { FoundBy, Part, Resources } from "@priemskiyyy/grant";
import type { OrpcCall } from "src/types/OrpcCall";

/** What else a procedure can say about what it needs. */
export type NeedsOptions<
  Rules extends Resources,
  Name extends string,
  Context,
  Input,
> = {
  /** The name under which the procedure finds the object. Without it, that is the name of the resource. */
  as?: string;
  /**
   * What they want to change. The object has to be allowed as it is and as it will be, and so does every field that changes. The procedure gets it as `changes`.
   *
   * @example
   * ```ts
   * needs("ticket.edit", ({ input }) => findTicket(input.id), {
   *   changes: ({ input }) => input.changes,
   * });
   * ```
   */
  changes?: (
    call: OrpcCall<Context, Input>,
  ) => Part<FoundBy<Rules, Name>> | Promise<Part<FoundBy<Rules, Name>>>;
};
