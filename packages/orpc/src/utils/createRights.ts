import type { Desk } from "src/types/internal/Desk";
import type { LooseCall } from "src/types/internal/LooseCall";
import { askAgain } from "src/utils/askAgain";
import { refuse } from "src/utils/refuse";

/** Makes what stands in front of a procedure without an object, such as a list. */
export const createRights =
  ({ who, load, follow, hand }: Desk) =>
  async (call: LooseCall) => {
    const trail = follow(call, ["rights"]);
    const person = await who(call.context);
    const outcome = await load(call, person);

    if (outcome.status === "unavailable") {
      return refuse(call.context, { status: "unavailable" });
    }

    const earlier = await askAgain({
      checks: trail.checks,
      person,
      outcome,
      load: (one) => load(call, one),
    });

    if (earlier !== null) {
      return refuse(call.context, earlier);
    }

    return call.next({
      context: { ...hand(trail), rights: outcome.rights },
    });
  };
