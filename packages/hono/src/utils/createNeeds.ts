import { admit, GrantError } from "@priemskiyyy/grant";
import type { Context, Next } from "hono";
import type { Desk } from "src/types/internal/Desk";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import { askAgain } from "src/utils/askAgain";
import { hand } from "src/utils/hand";
import { refuse } from "src/utils/refuse";
import { renew } from "src/utils/renew";

type Found = object | null | undefined;

/** Makes what stands in front of a route. */
export const createNeeds =
  ({ who, load, follow }: Desk) =>
  (
    action: `${string}.${string}`,
    find: (context: Context<LooseEnv>) => Found | Promise<Found>,
    {
      as,
      changes: readChanges,
    }: {
      as?: string;
      changes?: (context: Context<LooseEnv>) => object | Promise<object>;
    } = {},
  ) => {
    const name = as ?? action.slice(0, action.indexOf("."));

    if (name === "rights" || name === "changes") {
      throw new GrantError(
        "name taken",
        `a route finds something else under "${name}". Give the object another name: needs("${action}", find, { as: "found" }).`,
      );
    }

    return async (context: Context<LooseEnv>, next: Next) => {
      const names = [
        name,
        "rights",
        ...(readChanges === undefined ? [] : ["changes"]),
      ];

      const trail = follow(context, names);
      const changes = await readChanges?.(context);
      const row = await find(context);

      // Last, because whoever sends the body decides how long that takes, and would keep the rights of the moment when they began. Also when there is no object, or the time would tell.
      const person = await who(context);
      const outcome = await load(context, person);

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
          load: (one) => load(context, one),
        })) ?? (await hand(context, check, who));

      if (refusal !== null) {
        return refuse(context, refusal);
      }

      // Only now, because a mistake that somebody catches has taken no name.
      trail.checks = [...checks, check];

      for (const one of names) {
        trail.names.add(one);
      }

      context.set("rights", admission.rights);

      if (changes !== undefined) {
        context.set("changes", changes);
      }

      await next();
    };
  };
