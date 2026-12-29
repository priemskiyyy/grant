import { joinOr } from "src/trees/joinOr";
import type { Place } from "src/types/Place";
import type { Plan } from "src/types/Plan";
import type { Tree } from "src/types/Tree";
import { ALL } from "src/trees/ALL";

/** Where a role works, as a rule about the object. For an action, that is one step narrower when the action is `create`: what is new is not there yet, so nobody has a role on it. */
export const reach = (
  { type, ways }: Plan,
  on: Place,
  action?: string,
): Tree => {
  if (on === "everywhere") {
    return ALL;
  }

  const inside = (ways.get(on.type) ?? []).map(({ field, op }): Tree => ({
    field,
    op,
    value: on.id,
  }));

  if (on.type !== type || action === "create") {
    return joinOr(inside);
  }

  // A folder can be inside a folder.
  return joinOr([{ field: "id", op: "is", value: on.id }, ...inside]);
};
