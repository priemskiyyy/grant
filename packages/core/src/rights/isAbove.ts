import { holds } from "src/trees/holds";
import type { Place } from "src/types/Place";
import type { Plan } from "src/types/Plan";
import type { WayPlan } from "src/types/WayPlan";

type Options = {
  plans: Plan[];
  /** Where somebody has a role. */
  mine: Place;
  /** Where they want to give one: the resource, and the object. */
  plan: Plan;
  on: object | "everywhere";
  /** The resource that is asked about. A role there works on it. */
  inside: Plan;
};

/** The ways that may say where something is, and not who else has it. */
const listPlaces = ({ ways }: Plan, parent: string) =>
  (ways.get(parent) ?? []).filter(({ isShared }) => !isShared);

/** Whether something of one type can be in something of the other one, also in several steps. */
const canBeIn = (
  plans: Plan[],
  type: string,
  place: string,
  seen: string[] = [],
): boolean => {
  const plan = plans.find((one) => one.type === type);

  return [...(plan?.ways.keys() ?? [])].some(
    (parent) =>
      plan !== undefined &&
      listPlaces(plan, parent).length > 0 &&
      (parent === place ||
        (!seen.includes(parent) &&
          canBeIn(plans, parent, place, [...seen, parent]))),
  );
};

/**
 * The one way that says where something is, or `null` when nobody can tell:
 *
 * - One of several ways may only say who it is shared with. Those that say so with `shared` do not count.
 * - A list has everything that is around. When no team can be in a team, it has several that something is in at once.
 */
const findHome = (plans: Plan[], plan: Plan, parent: string) => {
  const [way, ...others] = listPlaces(plan, parent);

  if (way === undefined || others.length > 0) {
    return null;
  }

  if (way.op === "has" && !canBeIn(plans, parent, parent)) {
    return null;
  }

  return way;
};

/**
 * Whether my role works on this place and on everything in there. `inside` is one step and believes the row, so what is in there has to name mine as well, and nobody asks it here. It does so for sure in two cases:
 *
 * - It has the list of everything that is around it.
 * - It has the same field with one id as the place, and nothing of my type can be in between, such as a folder in my folder.
 */
export const isAbove = ({
  plans,
  mine,
  plan,
  on,
  inside,
}: Options): boolean => {
  if (mine === "everywhere") {
    return true;
  }

  if (on === "everywhere") {
    return false;
  }

  if (mine.type === plan.type && mine.id === `${Reflect.get(on, "id")}`) {
    return true;
  }

  const isIn = ({ field, op }: WayPlan) =>
    holds({ field, op, value: mine.id }, on);

  if (!plan.ways.get(mine.type)?.some(isIn)) {
    return false;
  }

  const into = inside.ways.get(plan.type);

  // Then it is only about the place itself.
  if (into === undefined) {
    return true;
  }

  const around = findHome(plans, plan, mine.type);
  const known = findHome(plans, inside, mine.type);

  // The place may be only shared with mine, and then what is in there is not.
  if (around === null || known === null || !isIn(around)) {
    return false;
  }

  // What is only shared with the place is somewhere else.
  if (
    into.some(({ isShared }) => isShared) ||
    findHome(plans, inside, plan.type) === null
  ) {
    return false;
  }

  if (known.op === "has") {
    return true;
  }

  return (
    known.field === around.field &&
    around.op === "is" &&
    !canBeIn(plans, mine.type, plan.type)
  );
};
