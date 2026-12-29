import type { No } from "src/types/No";
import type { Unknown } from "src/types/Unknown";
import type { Yes } from "src/types/Yes";

/**
 * The answer, with the reason. Not every "not yes" is a "no".
 *
 * @example
 * ```ts
 * match(rights.ticket.reply(ticket))
 *   .with({ status: "yes" }, () => send())
 *   .with({ status: "unknown", because: "rights" }, () => wait())
 *   .with({ status: "unknown", because: "fields" }, ({ fields }) => report(fields))
 *   .with({ status: "no", because: "role" }, ({ needs }) => askFor(needs))
 *   .with({ status: "no", because: "row" }, () => say("This one is not yours"))
 *   .with({ status: "no", because: "never" }, ({ rule }) => explain(rule))
 *   .with({ status: "no", because: "field" }, ({ fields }) => mark(fields))
 *   .exhaustive();
 * ```
 */
export type Decision<
  Rule extends string = string,
  RoleName extends string = string,
  Field extends string = string,
> = Yes | Unknown<Field> | No<Rule, RoleName, Field>;
