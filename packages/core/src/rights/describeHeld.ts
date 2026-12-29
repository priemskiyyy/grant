import type { Held } from "src/types/Held";

const describeRole = (role: Held["role"]) => {
  if (typeof role === "string") {
    return role;
  }

  return `${role.name} (${role.can.join(", ")})`;
};

const describePlace = (on: Held["on"]) => {
  if (on === "everywhere") {
    return on;
  }

  return `on ${on.type} ${on.id}`;
};

/** `Infinity` is an end too, and no date. */
const describeEnd = (until: Held["until"]) => {
  if (
    until === undefined ||
    until === null ||
    Number.isNaN(new Date(until).getTime())
  ) {
    return "";
  }

  return `, until ${new Date(until).toISOString()}`;
};

/**
 * One role of somebody in a few words, for a console or for a list of who may what.
 *
 * @example
 * ```ts
 * describeHeld({ role: "editor", on: { type: "folder", id: "f1" } });
 * // editor on folder f1
 * ```
 */
export const describeHeld = ({ role, on, until }: Held): string =>
  `${describeRole(role)} ${describePlace(on)}${describeEnd(until)}`;
