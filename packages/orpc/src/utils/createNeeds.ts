import { admit, GrantError } from "@priemskiyyy/grant";
import type { Desk } from "src/types/internal/Desk";
import type { LooseCall } from "src/types/internal/LooseCall";
import type { LooseContext } from "src/types/internal/LooseContext";
import { askAgain } from "src/utils/askAgain";
import { refuse } from "src/utils/refuse";
import { renew } from "src/utils/renew";
import { verifyPerson } from "src/utils/verifyPerson";

type Found = object | null | undefined;
type Asked = { context: LooseContext; input: unknown };

/** Makes what stands in front of a procedure. */
export const createNeeds =
  ({ who, load, follow, hand }: Desk) =>
  (
    action: `${string}.${string}`,
    find: (asked: Asked) => Found | Promise<Found>,
    {
      as,
      changes: readChanges,
    }: {
      as?: string;
      changes?: (asked: Asked) => object | Promise<object>;
    } = {},
  ) => {
    const name = as ?? action.slice(0, action.indexOf("."));

    if (name === "rights" || name === "changes") {
      throw new GrantError(
        "name taken",
        `a procedure finds something else under "${name}". Give the object another name: needs("${action}", find, { as: "found" }).`,
      );
    }

    return async (call: LooseCall, input: unknown) => {
      const { context, next } = call;

      const trail = follow(call, [
        name,
        "rights",
        ...(readChanges === undefined ? [] : ["changes"]),
      ]);

      const changes = await readChanges?.({ context, input });
      const row = await find({ context, input });

      // Last, because an input can be a stream. Whoever sends it decides how long that takes, and would keep the rights of the moment when they began. Also when there is no object, or the time would tell.
      const person = await who(context);
      const outcome = await load(call, person);

      const admission = admit(outcome, {
        action,
        row,
        ...(changes !== undefined && { changes }),
      });

      if (admission.status !== "yes") {
        return refuse(context, admission);
      }

      const check = {
        person,
        name,
        action,
        row: admission.row,
        ...(changes !== undefined && { changes }),
      };

      const checks = renew(trail.checks, check);

      const refusal =
        (await askAgain({
          checks,
          person,
          outcome,
          load: (one) => load(call, one),
        })) ?? (await verifyPerson(context, check, who));

      if (refusal !== null) {
        return refuse(context, refusal);
      }

      return next({
        context: {
          ...hand({ ...trail, checks: [...checks, check] }),
          [name]: admission.row,
          rights: admission.rights,
          ...(changes !== undefined && { changes }),
        },
      });
    };
  };
