import { GrantError } from "@priemskiyyy/grant";
import type { Check } from "src/types/internal/Check";

const readType = ({ action }: Check) => action.slice(0, action.indexOf("."));

const isSameObject = (one: Check, other: Check) => {
  if (one.row === other.row) {
    return true;
  }

  const id: unknown = Reflect.get(one.row, "id");

  return (
    // Two that nobody saved yet are not the same.
    id !== undefined &&
    id !== null &&
    id === Reflect.get(other.row, "id") &&
    readType(one) === readType(other)
  );
};

/** What was checked before, about the object that the procedure finds now. One name stands for one thing: with two objects under it, a procedure would delete the one that was only checked for reading. */
export const renew = (checks: Check[], next: Check) =>
  checks.map((check) => {
    if (check.name === next.name && !isSameObject(check, next)) {
      throw new GrantError(
        "name taken",
        `"${next.name}" is another object already, from an earlier check, and a procedure could not tell them apart. Give one of them another name: needs(action, find, { as: "found" }). When one procedure calls another one, give it a context without what was checked.`,
      );
    }

    if (
      check.changes !== undefined &&
      next.changes !== undefined &&
      check.changes !== next.changes
    ) {
      throw new GrantError(
        "name taken",
        `an earlier check has other "changes" already, and each of them was only asked about its own. Read them once, in a middleware in front of both.`,
      );
    }

    if (check.name !== next.name) {
      return check;
    }

    // Loaded a second time, and it may have changed since then.
    return { ...check, row: next.row };
  });
