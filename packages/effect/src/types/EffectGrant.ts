import type { Resources, Rights } from "@priemskiyyy/grant";
import type { Context, Effect } from "effect";
import type { RightsUnavailable } from "src/errors/RightsUnavailable";
import type { EffectNeed } from "src/types/EffectNeed";
import type { RightsFor } from "src/types/RightsFor";

/** What `effect()` gives you. */
export type EffectGrant<Rules extends Resources, WhoError, WhoNeeds> = {
  /** Every action of your rules, such as `needs.folder.delete(folder)`. */
  needs: {
    [Type in keyof Rules & string]: {
      [Action in Rules[Type]["can"][number]]: EffectNeed<
        Rules,
        `${Type}.${Action}`
      >;
    };
  };
  /**
   * The rights of whoever asks, for a list or a screen.
   *
   * @example
   * ```ts
   * const { folder } = yield* Rights;
   *
   * return yield* db.select().from(folders).where(drizzle(folder.read, folders));
   * ```
   */
  Rights: Context.Service<RightsFor<Rules>, Rights<Rules>>;
  /**
   * Loads the rights of whoever asks, once, and gives them to one request. Put it around each request, and never around your whole server.
   *
   * There is no layer of it, and please make none: a layer is built once for everybody, and then all of them have the rights of the first one.
   *
   * @example
   * ```ts
   * removeFolder(id).pipe(provide);
   * ```
   */
  provide: <Value, Error, Needs>(
    request: Effect.Effect<Value, Error, Needs>,
  ) => Effect.Effect<
    Value,
    Error | RightsUnavailable | WhoError,
    Exclude<Needs, RightsFor<Rules>> | WhoNeeds
  >;
};
