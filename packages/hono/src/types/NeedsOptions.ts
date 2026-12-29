import type { FoundBy, Part, Resources } from "@priemskiyyy/grant";
import type { Context, Env } from "hono";

/** What else a route can say about what it needs. */
export type NeedsOptions<
  Rules extends Resources,
  TEnv extends Env,
  Name extends string,
> = {
  /** The name under which the route finds the object. Without it, that is the name of the resource. */
  as?: string;
  /**
   * What they want to change, through your schema. The object has to be allowed as it is and as it will be, and so does every field that changes. The route gets it as `changes`.
   *
   * @example
   * ```ts
   * needs("ticket.edit", findTicket, {
   *   changes: async ({ req }) => TicketChanges.parse(await req.json()),
   * });
   * ```
   */
  changes?: (
    context: Context<TEnv>,
  ) => Part<FoundBy<Rules, Name>> | Promise<Part<FoundBy<Rules, Name>>>;
};
