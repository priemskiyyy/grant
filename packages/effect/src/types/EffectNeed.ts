import type { FoundBy, Part, RefusalOf, Resources } from "@priemskiyyy/grant";
import type { Effect } from "effect";
import type { ErrorOf } from "src/types/ErrorOf";
import type { RightsFor } from "src/types/RightsFor";

/**
 * Asks for one thing, and gives the object back when it is allowed. `null` and `undefined` are an object that was not found.
 *
 * With `changes`, the object has to be allowed as it is and as it will be, and so does every field that changes.
 *
 * @example
 * ```ts
 * const folder = yield* needs.folder.delete(yield* findFolder(id));
 * ```
 */
export type EffectNeed<Rules extends Resources, Name extends string> = <
  Row extends FoundBy<Rules, Name>,
  Changes extends Part<FoundBy<Rules, Name>> = never,
>(
  row: Row | null | undefined,
  options?: { changes?: Changes },
) => Effect.Effect<
  Row,
  ErrorOf<RefusalOf<Rules, Name, Changes>>,
  RightsFor<Rules>
>;
