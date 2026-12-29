import type { Grant, Outcome, Resources, Rights } from "@priemskiyyy/grant";
import { Context, Effect } from "effect";
import { RightsUnavailable } from "src/errors/RightsUnavailable";
import type { EffectGrant } from "src/types/EffectGrant";
import type { RightsFor } from "src/types/RightsFor";
import { createKey } from "src/utils/createKey";
import { createNeed } from "src/utils/createNeed";

type LooseGrant = {
  list: () => { type: string; can: string[] }[];
  for: (
    who: string | null,
    options: { signal: AbortSignal },
  ) => Promise<Outcome<Resources>>;
};

/**
 * Rights in Effect. Every reason why somebody may not is an error with a tag, and TypeScript knows which ones an action has.
 *
 * `who` is the one who asks, from the session. `null` is a guest.
 *
 * @example
 * ```ts
 * export const { needs, Rights, provide } = effect(grant, {
 *   who: Effect.map(CurrentUser, ({ id }) => id),
 * });
 *
 * export const removeFolder = Effect.fn("removeFolder")(function* (id: string) {
 *   const folder = yield* needs.folder.delete(yield* findFolder(id));
 *
 *   yield* remove(folder);
 * });
 * ```
 */
export function effect<Rules extends Resources, WhoError, WhoNeeds>(
  grant: Grant<Rules>,
  options: { who: Effect.Effect<string | null, WhoError, WhoNeeds> },
): EffectGrant<Rules, WhoError, WhoNeeds>;

export function effect<WhoError, WhoNeeds>(
  grant: LooseGrant,
  { who }: { who: Effect.Effect<string | null, WhoError, WhoNeeds> },
): object {
  const Service = Context.Service<RightsFor<Resources>, Rights>(createKey());

  const load = Effect.gen(function* () {
    const person = yield* who;

    const outcome = yield* Effect.promise((signal) =>
      grant.for(person, { signal }),
    );

    if (outcome.status === "unavailable") {
      const error = new RightsUnavailable();

      error.cause = outcome.error;

      return yield* error;
    }

    return outcome.rights;
  });

  return {
    needs: Object.fromEntries(
      grant
        .list()
        .map(({ type, can }) => [
          type,
          Object.fromEntries(
            can.map((action) => [
              action,
              createNeed(`${type}.${action}`, Service),
            ]),
          ),
        ]),
    ),
    Rights: Service,
    provide: <Value, Error, Needs>(
      request: Effect.Effect<Value, Error, Needs>,
    ) => Effect.provideServiceEffect(request, Service, load),
  };
}
