import type { Held } from "src/types/Held";

/** What a role is called in a line of a test. */
export const nameRole = (role: Held["role"]): string => {
  if (typeof role === "string") {
    return role;
  }

  return role.name;
};
