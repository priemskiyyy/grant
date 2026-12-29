type ForbiddenByRule<Rule extends string> = [Rule] extends [never]
  ? never
  : { status: "forbidden"; because: "never"; rule: Rule };

type ForbiddenFields<Field extends string> = [Field] extends [never]
  ? never
  : { status: "forbidden"; because: "field"; fields: Field[] };

/**
 * What a server says to somebody who may not. It tells nobody that there is something they may not see.
 *
 * - `unavailable`: the rights could not be loaded. That is no "no". 503.
 * - `notFound`: it is not there, or this person may not read it. Nobody can tell which. 404.
 * - `forbidden`: they may read it, and not do this. 403. `because` says why, as a decision does.
 *
 * @example
 * ```ts
 * const say = (refusal: Refusal) =>
 *   match(refusal)
 *     .with({ status: "unavailable" }, () => "Try again in a moment")
 *     .with({ status: "notFound" }, () => "There is nothing here")
 *     .with({ because: "role" }, () => "Ask an admin")
 *     .with({ because: "row" }, () => "This one is not yours")
 *     .with({ because: "never" }, ({ rule }) => explain(rule))
 *     .with({ because: "field" }, ({ fields }) => mark(fields))
 *     .exhaustive();
 * ```
 */
export type Refusal<
  Rule extends string = string,
  Field extends string = string,
> =
  | { status: "unavailable" }
  | { status: "notFound" }
  | { status: "forbidden"; because: "role" }
  | { status: "forbidden"; because: "row" }
  | ForbiddenByRule<Rule>
  | ForbiddenFields<Field>;
