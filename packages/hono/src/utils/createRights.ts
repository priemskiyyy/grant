import type { Context, Next } from "hono";
import type { Desk } from "src/types/internal/Desk";
import type { LooseEnv } from "src/types/internal/LooseEnv";
import { askAgain } from "src/utils/askAgain";
import { refuse } from "src/utils/refuse";

/** Makes what stands in front of a route without an object, such as a list. */
export const createRights =
  ({ who, load, follow }: Desk) =>
  async (context: Context<LooseEnv>, next: Next) => {
    const trail = follow(context, ["rights"]);
    const person = await who(context);
    const outcome = await load(context, person);

    if (outcome.status === "unavailable") {
      return refuse(context, { status: "unavailable" });
    }

    const earlier = await askAgain({
      checks: trail.checks,
      person,
      outcome,
      load: (one) => load(context, one),
    });

    if (earlier !== null) {
      return refuse(context, earlier);
    }

    trail.names.add("rights");
    context.set("rights", outcome.rights);

    await next();
  };
