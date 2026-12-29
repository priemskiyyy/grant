import { admit } from "@priemskiyyy/grant";
import type { Resources, Rights } from "@priemskiyyy/grant";
import { Effect } from "effect";
import type { Context } from "effect";
import { RightsUnavailable } from "src/errors/RightsUnavailable";
import type { RightsFor } from "src/types/RightsFor";
import { createError } from "src/utils/createError";

/** Makes one question, such as `needs.folder.delete`. An object without a field that a rule looks at is a defect. */
export const createNeed =
  (
    action: `${string}.${string}`,
    service: Context.Key<RightsFor<Resources>, Rights>,
  ) =>
  (row: object | null | undefined, options: { changes?: object } = {}) =>
    Effect.flatMap(service, (rights) => {
      const admission = admit(
        { status: "ok", rights },
        { action, row, ...options },
      );

      if (admission.status === "yes") {
        return Effect.succeed(admission.row);
      }

      if (admission.status === "unavailable") {
        // `provide` waits for the rights, so somebody put other ones here by hand that were not loaded yet.
        return Effect.die(new RightsUnavailable());
      }

      return Effect.fail(createError(action, admission));
    });
