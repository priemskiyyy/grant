import type { Ref } from "src/types/Ref";

/**
 * A fact of the person who asks. When it is not known, a role gives nothing because of it, and a `never` forbids.
 *
 * @example
 * ```ts
 * support: { read: { region: my("regions") }, refund: { total: { lte: my("limit") } } }
 * ```
 */
export function my<const Name extends string>(fact: Name): Ref<Name>;

export function my(fact: string): Ref {
  return { my: fact };
}
