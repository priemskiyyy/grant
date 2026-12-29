import { isLive } from "src/rights/isLive";
import { opensField } from "src/rights/opensField";
import { reach } from "src/rights/reach";
import { holds } from "src/trees/holds";
import type { FieldAccess } from "src/types/FieldAccess";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";

type Options = {
  plan: Plan;
  person: Person;
  now: () => number;
  /** For which action, because a new object is not there yet. */
  action?: string;
};

/** Answers what somebody may do with one field of one object. */
export const createLocks = ({ plan, person, now, action }: Options) => {
  const places = person.held.map((held) => ({
    held,
    here: reach(plan, held.on, action),
  }));

  const isOpen = (field: string, side: "read" | "write", row: object) => {
    const roles = plan.locks.get(field)?.[side] ?? null;

    if (roles === null) {
      return true;
    }

    const moment = now();

    return places.some(
      ({ held, here }) =>
        isLive(held, moment) &&
        opensField(plan, held.role, field, side) &&
        holds(here, row),
    );
  };

  return (field: string, row: object): FieldAccess => {
    if (!isOpen(field, "read", row)) {
      return "hidden";
    }

    if (!isOpen(field, "write", row)) {
      return "read";
    }

    return "write";
  };
};
