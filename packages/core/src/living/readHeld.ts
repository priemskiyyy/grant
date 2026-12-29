import { refuseRights } from "src/living/refuseRights";
import type { Held } from "src/types/Held";
import type { Kept } from "src/types/Kept";
import { isRecord } from "src/utils/isRecord";
import { isString } from "src/utils/isString";
import { readMoment } from "src/utils/readMoment";

const readRole = (role: unknown, at: string): Held["role"] => {
  if (isString(role)) {
    return role;
  }

  if (
    isRecord(role) &&
    isString(role.name) &&
    Array.isArray(role.can) &&
    role.can.every(isString)
  ) {
    return { name: role.name, can: [...role.can] };
  }

  return refuseRights(
    `the role of ${at} is neither a name nor { name, can } with a list of actions.`,
  );
};

const readPlace = (on: unknown, at: string): Held["on"] => {
  if (on === "everywhere") {
    return on;
  }

  // An empty id would be on everything that has an empty one, too.
  if (isRecord(on) && isString(on.type) && isString(on.id) && on.id !== "") {
    return { type: on.type, id: on.id };
  }

  return refuseRights(
    `\`on\` of ${at} is neither "everywhere" nor { type, id } with text in both.`,
  );
};

const readEnd = (until: unknown, at: string): number => {
  const end = readMoment(until);

  if (!Number.isNaN(end)) {
    return end;
  }

  return refuseRights(
    `\`until\` of ${at} is no moment. Give a \`Date\` or the milliseconds, and null for a role that does not end. JSON makes a text of a \`Date\`, so send the milliseconds.`,
  );
};

/** Reads one role that somebody has. */
export const readHeld = (held: unknown, at: string): Kept => {
  if (!isRecord(held)) {
    return refuseRights(`${at} is no object with \`role\` and \`on\`.`);
  }

  const one = { role: readRole(held.role, at), on: readPlace(held.on, at) };

  if (held.until === undefined || held.until === null) {
    return one;
  }

  return { ...one, until: readEnd(held.until, at) };
};
