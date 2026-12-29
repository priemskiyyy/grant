import type { Held } from "src/types/Held";
import type { Plan } from "src/types/Plan";

/** Whether a role opens one side of a locked field. A role that somebody put together in the app opens none. */
export const opensField = (
  { roles, locks }: Plan,
  role: Held["role"],
  field: string,
  side: "read" | "write",
): boolean => {
  if (typeof role !== "string") {
    return false;
  }

  return (
    roles.get(role)?.isEverything === true ||
    locks.get(field)?.[side]?.includes(role) === true
  );
};
