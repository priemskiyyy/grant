import { isAbove } from "src/rights/isAbove";
import { isLive } from "src/rights/isLive";
import { listMissing } from "src/rights/listMissing";
import { listOffers } from "src/rights/listOffers";
import { listStrangers } from "src/rights/listStrangers";
import { reach } from "src/rights/reach";
import { isNothing } from "src/trees/isNothing";
import type { Give } from "src/types/Give";
import type { Held } from "src/types/Held";
import type { Person } from "src/types/Person";
import type { Place } from "src/types/Place";
import type { Plan } from "src/types/Plan";
import { readMoment } from "src/utils/readMoment";

type Options = {
  plan: Plan;
  plans: Plan[];
  person: Person | null;
  now: number;
  role: Held["role"];
  on: object | "everywhere";
  /** When the new role ends, or `undefined` for never. It may come from a form, and there a type is only a hope. */
  until: unknown;
};

const readPlace = (type: string, on: object | "everywhere"): Place => {
  if (on === "everywhere") {
    return on;
  }

  return { type, id: `${Reflect.get(on, "id")}` };
};

const listParents = ({ ways }: Plan) =>
  [...ways.values()].flat().map(({ field }) => field);

/** Nothing at all is for ever, and whatever is no moment is later than every end. */
const readEnd = (until: unknown) => {
  if (until === undefined || until === null) {
    return Infinity;
  }

  return readMoment(until);
};

/** Whether somebody would give more than they have, or for longer. */
export const give = (options: Options): Give => {
  const { plan, plans, person, now, role, on, until } = options;

  if (person === null) {
    return { status: "unknown", because: "rights" };
  }

  const missing =
    on === "everywhere" ? [] : listMissing(["id", ...listParents(plan)], on);

  if (missing.length > 0) {
    return { status: "unknown", because: "fields", fields: missing };
  }

  const place = readPlace(plan.type, on);
  const mine = person.held.filter((held) => isLive(held, now));

  // A role on a folder works on the folder, and on everything that is inside one.
  const reached = plans.filter((inside) => !isNothing(reach(inside, place)));

  const offers = reached.flatMap((inside) =>
    listOffers(inside, role).map(({ name, isCoveredBy }) => ({
      name,
      ends: mine.flatMap((held) => {
        const isHere = isAbove({ plans, mine: held.on, plan, on, inside });

        if (!isHere || !isCoveredBy(held)) {
          return [];
        }

        return [held.until ?? Infinity];
      }),
    })),
  );

  const actions = [
    ...listStrangers(plans, reached, role),
    ...offers.flatMap(({ name, ends }) => {
      if (ends.length > 0) {
        return [];
      }

      return [name];
    }),
  ];

  if (actions.length > 0) {
    return { status: "no", because: "more than yours", actions };
  }

  const end = Math.min(...offers.map(({ ends }) => Math.max(...ends)));

  // Written this way round, so that `NaN` is no yes.
  if (readEnd(until) <= end) {
    return { status: "yes" };
  }

  return { status: "no", because: "longer than yours", until: end };
};
